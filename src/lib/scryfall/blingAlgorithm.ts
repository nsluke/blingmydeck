import { BlingFilter, LandFilter, BASIC_LAND_NAMES } from "../constants";
import type { ScryfallCard, BlingResult, ParsedCard } from "./types";
import { getBestPrice, getNonFoilPrice, getPrice, type Finish } from "./priceUtils";

function isSerialized(card: ScryfallCard): boolean {
  if (card.promo_types?.includes("serialized")) return true;
  if (card.security_stamp === "triangle") return true;
  return false;
}

function isOldBorder(card: ScryfallCard): boolean {
  return card.frame === "1993" || card.frame === "1997";
}

function hasNonFoilFinish(card: ScryfallCard): boolean {
  return card.finishes.includes("nonfoil");
}

function isGuruLand(card: ScryfallCard): boolean {
  return card.set.toLowerCase() === "pgru";
}

function isFullArt(card: ScryfallCard): boolean {
  return card.full_art === true;
}

interface ScoredPrinting {
  card: ScryfallCard;
  price: number;
  finish: Finish;
}

/**
 * Price every printing under the active exclusions. With NO_FOIL only the
 * non-foil price counts; otherwise the best finish wins.
 */
function scorePrintings(
  printings: ScryfallCard[],
  filters: ReadonlySet<BlingFilter>
): ScoredPrinting[] {
  const scored: ScoredPrinting[] = [];
  const noFoil = filters.has(BlingFilter.NO_FOIL);

  for (const p of printings) {
    if (filters.has(BlingFilter.NO_SERIALIZED) && isSerialized(p)) continue;

    if (noFoil) {
      if (!hasNonFoilFinish(p)) continue;
      const price = getNonFoilPrice(p);
      if (price != null && price > 0) {
        scored.push({ card: p, price, finish: "usd" });
      }
    } else {
      const best = getBestPrice(p);
      if (best) scored.push({ card: p, price: best.price, finish: best.finish });
    }
  }
  return scored;
}

/** Narrow to old-border printings when the preference is on and any exist. */
function applyOldBorderPreference(
  scored: ScoredPrinting[],
  filters: ReadonlySet<BlingFilter>
): ScoredPrinting[] {
  if (!filters.has(BlingFilter.PREFER_OLD_BORDER)) return scored;
  const oldBorder = scored.filter((s) => isOldBorder(s.card));
  return oldBorder.length > 0 ? oldBorder : scored;
}

/** Sort most-expensive first; with PREFER_OLDEST, earliest within 10% of the top. */
function rank(
  scored: ScoredPrinting[],
  filters: ReadonlySet<BlingFilter>
): ScoredPrinting[] {
  const byPrice = [...scored].sort((a, b) => b.price - a.price);
  if (!filters.has(BlingFilter.PREFER_OLDEST) || byPrice.length === 0) {
    return byPrice;
  }
  const threshold = byPrice[0].price * 0.9;
  const released = (s: ScoredPrinting) => new Date(s.card.released_at).getTime();
  const topTier = byPrice
    .filter((s) => s.price >= threshold)
    .sort((a, b) => released(a) - released(b));
  const rest = byPrice.filter((s) => s.price < threshold);
  return [...topTier, ...rest];
}

export function selectBlingPrinting(
  printings: ScryfallCard[],
  filters: ReadonlySet<BlingFilter>
): ScoredPrinting | null {
  const scored = applyOldBorderPreference(scorePrintings(printings, filters), filters);
  return rank(scored, filters)[0] ?? null;
}

/** Price of the default printing, measured the same way as the blinged one. */
export function originalPrice(
  original: ScryfallCard,
  filters: ReadonlySet<BlingFilter>
): { price: number; finish: Finish } | null {
  if (filters.has(BlingFilter.NO_FOIL)) {
    const price = getNonFoilPrice(original);
    return price ? { price, finish: "usd" } : null;
  }
  return getBestPrice(original);
}

/**
 * Select bling printings for basic lands, respecting land-specific filters.
 * When ALL_DIFFERENT is active, picks a unique printing per copy.
 */
function selectLandBlingPrintings(
  printings: ScryfallCard[],
  quantity: number,
  filters: ReadonlySet<BlingFilter>,
  landFilters: ReadonlySet<LandFilter>
): ScoredPrinting[] {
  let scored = scorePrintings(printings, filters);

  // Apply land-specific filters
  if (landFilters.has(LandFilter.NO_GURU)) {
    scored = scored.filter((s) => !isGuruLand(s.card));
  }

  if (scored.length === 0) return [];

  if (landFilters.has(LandFilter.PREFER_FULL_ART)) {
    const fullArt = scored.filter((s) => isFullArt(s.card));
    if (fullArt.length > 0) {
      scored = fullArt;
    }
  }

  scored = rank(applyOldBorderPreference(scored, filters), filters);

  if (landFilters.has(LandFilter.ALL_DIFFERENT)) {
    // Pick unique printings for each copy, most expensive first
    const selected: ScoredPrinting[] = [];
    const usedIds = new Set<string>();

    for (const s of scored) {
      if (selected.length >= quantity) break;
      if (!usedIds.has(s.card.id)) {
        usedIds.add(s.card.id);
        selected.push(s);
      }
    }

    // If we don't have enough unique printings, repeat from the top
    while (selected.length < quantity && scored.length > 0) {
      selected.push(scored[selected.length % scored.length]);
    }

    return selected;
  }

  // Default: return the single most expensive for all copies
  return Array(quantity).fill(scored[0]);
}

/**
 * Baseline for a line. A printing the user named is priced at the finish they
 * named (non-foil by default); otherwise the default printing is measured the
 * same way the blinged pick is.
 */
function resolveOriginal(
  card: ParsedCard,
  original: ScryfallCard,
  filters: ReadonlySet<BlingFilter>
): { price: number | null; finish: Finish; pinned: boolean } {
  if (card.set && card.collectorNumber && original.set === card.set) {
    const finish = card.finish ?? "usd";
    const price = getPrice(original, finish);
    if (price != null || card.finish) return { price, finish, pinned: true };
    const best = getBestPrice(original);
    return { price: best?.price ?? null, finish: best?.finish ?? "usd", pinned: true };
  }
  const best = originalPrice(original, filters);
  return { price: best?.price ?? null, finish: best?.finish ?? "usd", pinned: false };
}

export function blingDeck(
  cards: ParsedCard[],
  originalsByLine: ReadonlyMap<number, ScryfallCard>,
  allPrintings: ReadonlyMap<string, ScryfallCard[]>,
  filters: ReadonlySet<BlingFilter>,
  landFilters: ReadonlySet<LandFilter> = new Set()
): BlingResult[] {
  const results: BlingResult[] = [];

  for (const card of cards) {
    const original = originalsByLine.get(card.line);
    if (!original) continue;

    const orig = resolveOriginal(card, original, filters);
    const base = {
      original,
      originalFinish: orig.finish,
      originalPinned: orig.pinned,
      originalPrice: orig.price,
      blingedPinned: false,
    };
    const keepOriginal = (): BlingResult => ({
      ...base,
      id: `${card.line}`,
      card,
      blinged: original,
      blingedPrice: orig.price,
      selectedFinish: orig.finish,
    });

    const printings = allPrintings.get(original.oracle_id);
    if (!printings || printings.length === 0) {
      results.push(keepOriginal());
      continue;
    }

    const isBasicLand = BASIC_LAND_NAMES.has(original.name);
    const hasLandFilters = isBasicLand && landFilters.size > 0;

    if (hasLandFilters && landFilters.has(LandFilter.ALL_DIFFERENT)) {
      // One row per copy, each a different printing
      const picks = selectLandBlingPrintings(printings, card.quantity, filters, landFilters);
      if (picks.length === 0) {
        results.push(keepOriginal());
        continue;
      }
      for (let i = 0; i < card.quantity; i++) {
        const pick = picks[i] ?? picks[0];
        results.push({
          ...base,
          id: `${card.line}-${i}`,
          card: { ...card, quantity: 1 },
          blinged: pick.card,
          blingedPrice: pick.price,
          selectedFinish: pick.finish,
        });
      }
      continue;
    }

    const pick = hasLandFilters
      ? selectLandBlingPrintings(printings, card.quantity, filters, landFilters)[0] ?? null
      : selectBlingPrinting(printings, filters);

    results.push(
      pick
        ? {
            ...base,
            id: `${card.line}`,
            card,
            blinged: pick.card,
            blingedPrice: pick.price,
            selectedFinish: pick.finish,
          }
        : keepOriginal()
    );
  }

  return results;
}
