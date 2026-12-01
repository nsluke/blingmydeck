import type {
  ParsedCard,
  ScryfallCard,
  ScryfallCollectionResponse,
  ScryfallList,
} from "./types";

const BASE_URL = "https://api.scryfall.com";
const MIN_DELAY_MS = 150; // Conservative to account for CORS preflights

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// Sequential queue ensures only one request at a time with proper spacing
let requestPromise: Promise<void> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const result = requestPromise.then(async () => {
    await sleep(MIN_DELAY_MS);
    return fn();
  });
  // Update the chain so next request waits for this one
  requestPromise = result.then(() => {}, () => {});
  return result;
}

const MAX_RETRIES = 3;

async function fetchWithRetry(url: string, init?: RequestInit): Promise<Response> {
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, init);

      if (res.status === 429) {
        const backoff = Math.pow(2, attempt + 1) * 1000; // 2s, 4s, 8s
        await sleep(backoff);
        continue;
      }

      return res;
    } catch (err) {
      // Network error — retry with backoff
      if (attempt < MAX_RETRIES - 1) {
        const backoff = Math.pow(2, attempt + 1) * 1000;
        await sleep(backoff);
        continue;
      }
      throw err;
    }
  }
  throw new Error("Max retries exceeded for Scryfall request");
}

async function scryfallGet<T>(url: string): Promise<T> {
  return enqueue(async () => {
    // No Content-Type on GET to avoid CORS preflight
    const res = await fetchWithRetry(url);
    if (!res.ok) throw new Error(`Scryfall error: ${res.status}`);
    return res.json();
  });
}

async function scryfallPost<T>(url: string, body: unknown): Promise<T> {
  return enqueue(async () => {
    const res = await fetchWithRetry(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Scryfall error: ${res.status}`);
    return res.json();
  });
}

/**
 * Look up cards by name or set+collector_number in batches of up to 75.
 */
export async function fetchCollection(
  identifiers: Array<
    { name: string } | { set: string; collector_number: string }
  >
): Promise<ScryfallCollectionResponse> {
  if (identifiers.length <= 75) {
    return scryfallPost<ScryfallCollectionResponse>(
      `${BASE_URL}/cards/collection`,
      { identifiers }
    );
  }

  // Batch into groups of 75
  const allData: ScryfallCard[] = [];
  const allNotFound: ScryfallCollectionResponse["not_found"] = [];

  for (let i = 0; i < identifiers.length; i += 75) {
    const batch = identifiers.slice(i, i + 75);
    const res = await scryfallPost<ScryfallCollectionResponse>(
      `${BASE_URL}/cards/collection`,
      { identifiers: batch }
    );
    allData.push(...res.data);
    allNotFound.push(...res.not_found);
  }

  return { object: "list", data: allData, not_found: allNotFound };
}

/**
 * Fetch all printings for a card using its prints_search_uri.
 * Handles pagination automatically.
 * For basic lands (hundreds of printings), caps to maxPages to avoid excessive requests.
 */
export async function fetchAllPrintings(
  printSearchUri: string,
  maxPages: number = 0 // 0 = unlimited
): Promise<ScryfallCard[]> {
  const cards: ScryfallCard[] = [];
  let url: string | undefined = printSearchUri;
  let page = 0;

  while (url) {
    page++;
    if (maxPages > 0 && page > maxPages) break;
    const res: ScryfallList = await scryfallGet<ScryfallList>(url);
    cards.push(...res.data);
    url = res.has_more ? res.next_page : undefined;
  }

  return cards;
}

/**
 * Fetch printings for basic lands using Scryfall search ordered by price desc.
 * This avoids fetching all 800+ printings and gets the most expensive ones first.
 */
export async function fetchLandPrintings(
  cardName: string
): Promise<ScryfallCard[]> {
  const query = encodeURIComponent(`!"${cardName}" unique:prints`);
  const url = `${BASE_URL}/cards/search?q=${query}&order=usd&dir=desc`;

  // Just fetch first 2 pages (up to 350 printings) — more than enough for bling selection
  const cards: ScryfallCard[] = [];
  let currentUrl: string | undefined = url;
  let page = 0;

  while (currentUrl && page < 2) {
    page++;
    const res: ScryfallList = await scryfallGet<ScryfallList>(currentUrl);
    cards.push(...res.data);
    currentUrl = res.has_more ? res.next_page : undefined;
  }

  return cards;
}

// ---------------------------------------------------------------------------
// Session caches, shared by the bling run and the printing picker so opening a
// picker after blinging (or re-blinging after picking) costs no extra requests.

const BASIC_LANDS = new Set(["Plains", "Island", "Swamp", "Mountain", "Forest", "Wastes"]);
const allPrintingsCache = new Map<string, Promise<ScryfallCard[]>>();
const topLandPrintingsCache = new Map<string, Promise<ScryfallCard[]>>();

function cached(
  cache: Map<string, Promise<ScryfallCard[]>>,
  key: string,
  load: () => Promise<ScryfallCard[]>
): Promise<ScryfallCard[]> {
  let hit = cache.get(key);
  if (!hit) {
    hit = load();
    cache.set(key, hit);
    hit.catch(() => cache.delete(key)); // let a failed load retry
  }
  return hit;
}

/** Every printing of a card (all pages). Used by the picker. */
export function getAllPrintings(card: ScryfallCard): Promise<ScryfallCard[]> {
  return cached(allPrintingsCache, card.oracle_id, () => fetchAllPrintings(card.prints_search_uri));
}

/**
 * Printings the bling algorithm considers. Basic lands have 800+ printings,
 * so unless the picker already loaded them all, take the 350 priciest.
 */
export function getBlingCandidates(card: ScryfallCard): Promise<ScryfallCard[]> {
  const full = allPrintingsCache.get(card.oracle_id);
  if (full) return full;
  if (BASIC_LANDS.has(card.name)) {
    return cached(topLandPrintingsCache, card.oracle_id, () => fetchLandPrintings(card.name));
  }
  return getAllPrintings(card);
}

function nameMatches(card: ScryfallCard, wanted: string): boolean {
  const w = wanted.trim().toLowerCase();
  const n = card.name.toLowerCase();
  return n === w || n.startsWith(`${w} // `) || (card.card_faces?.some((f) => f.name.toLowerCase() === w) ?? false);
}

/**
 * Resolve each decklist line to a Scryfall card: the exact printing when the
 * line names one ("(SET) 123"), otherwise Scryfall's default printing.
 * Lines naming a printing that doesn't exist fall back to a name lookup.
 */
export async function resolveOriginals(cards: ParsedCard[]): Promise<{
  byLine: Map<number, ScryfallCard>;
  notFound: string[];
}> {
  const byLine = new Map<number, ScryfallCard>();

  const exact = cards.filter((c) => c.set && c.collectorNumber);
  if (exact.length > 0) {
    const keys = [...new Set(exact.map((c) => `${c.set}|${c.collectorNumber}`))];
    const res = await fetchCollection(
      keys.map((k) => {
        const [set, collector_number] = k.split("|");
        return { set, collector_number };
      })
    );
    for (const c of exact) {
      const hit = res.data.find(
        (d) => d.set === c.set && d.collector_number.toLowerCase() === c.collectorNumber!.toLowerCase()
      );
      if (hit) byLine.set(c.line, hit);
    }
  }

  const byName = cards.filter((c) => !byLine.has(c.line));
  if (byName.length > 0) {
    const names = [...new Set(byName.map((c) => c.name.trim().toLowerCase()))];
    const res = await fetchCollection(names.map((name) => ({ name })));
    for (const c of byName) {
      const hit = res.data.find((d) => nameMatches(d, c.name));
      if (hit) byLine.set(c.line, hit);
    }
  }

  const notFound = [...new Set(cards.filter((c) => !byLine.has(c.line)).map((c) => c.name))];
  return { byLine, notFound };
}
