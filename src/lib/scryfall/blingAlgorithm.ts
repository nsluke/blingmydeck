import { BlingFilter, LandFilter, BASIC_LAND_NAMES } from "../constants";
import type { ScryfallCard, BlingResult, ParsedCard } from "./types";
import { getBestPrice, getNonFoilPrice, type Finish } from "./priceUtils";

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
function originalPrice(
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

export function blingDeck(
  cards: ParsedCard[],
  originals: Map<string, ScryfallCard>,
  allPrintings: Map<string, ScryfallCard[]>,
  filters: ReadonlySet<BlingFilter>,
  landFilters: ReadonlySet<LandFilter> = new Set()
): BlingResult[] {
  const results: BlingResult[] = [];

  for (const card of cards) {
    const original = originals.get(card.name);
    if (!original) continue;

    const printings = allPrintings.get(original.oracle_id ?? card.name);
    const isBasicLand = BASIC_LAND_NAMES.has(card.name);
    const hasLandFilters = isBasicLand && landFilters.size > 0;

    if (!printings || printings.length === 0) {
      const origBest = getBestPrice(original);
      results.push({
        card,
        original,
        blinged: original,
        originalPrice: origBest?.price ?? null,
        blingedPrice: origBest?.price ?? null,
        selectedFinish: origBest?.finish ?? "usd",
      });
      continue;
    }

    if (hasLandFilters && landFilters.has(LandFilter.ALL_DIFFERENT)) {
      // Special path: expand each land copy into separate results
      const landResults = selectLandBlingPrintings(
        printings,
        card.quantity,
        filters,
        landFilters
      );

      const origBest = originalPrice(original, filters);

      if (landResults.length > 0) {
        // Create one result per copy with quantity 1
        for (let i = 0; i < card.quantity; i++) {
          const blinged = landResults[i] ?? landResults[0];
          results.push({
            card: { ...card, quantity: 1 },
            original,
            blinged: blinged.card,
            originalPrice: origBest?.price ?? null,
            blingedPrice: blinged.price,
            selectedFinish: blinged.finish,
          });
        }
      } else {
        results.push({
          card,
          original,
          blinged: original,
          originalPrice: origBest?.price ?? null,
          blingedPrice: origBest?.price ?? null,
          selectedFinish: origBest?.finish ?? "usd",
        });
      }
      continue;
    }

    // Standard path (non-land or no land filters)
    let blingedResult: ScoredPrinting | null;

    if (hasLandFilters) {
      // Land with filters but not ALL_DIFFERENT
      const landResults = selectLandBlingPrintings(
        printings,
        card.quantity,
        filters,
        landFilters
      );
      blingedResult = landResults.length > 0 ? landResults[0] : null;
    } else {
      blingedResult = selectBlingPrinting(printings, filters);
    }

    const origBest = originalPrice(original, filters);

    if (blingedResult) {
      results.push({
        card,
        original,
        blinged: blingedResult.card,
        originalPrice: origBest?.price ?? null,
        blingedPrice: blingedResult.price,
        selectedFinish: blingedResult.finish,
      });
    } else {
      results.push({
        card,
        original,
        blinged: original,
        originalPrice: origBest?.price ?? null,
        blingedPrice: origBest?.price ?? null,
        selectedFinish: origBest?.finish ?? "usd",
      });
    }
  }

  return results;
}
