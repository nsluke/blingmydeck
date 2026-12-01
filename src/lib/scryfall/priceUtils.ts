import type { Finish, ScryfallCard } from "./types";
import { TCGPLAYER_AFFILIATE_ID } from "../constants";

export type { Finish };

export const FINISH_LABELS: Record<Finish, string> = {
  usd: "Non-foil",
  usd_foil: "Foil",
  usd_etched: "Etched",
};

/** Finishes this printing physically exists in, as price keys. */
export function availableFinishes(card: ScryfallCard): Finish[] {
  const out: Finish[] = [];
  if (card.finishes.includes("nonfoil")) out.push("usd");
  if (card.finishes.includes("foil")) out.push("usd_foil");
  if (card.finishes.includes("etched")) out.push("usd_etched");
  return out.length > 0 ? out : ["usd"];
}

/** Highest price across finishes, or null when none is priced. */
export function maxPrice(card: ScryfallCard): number | null {
  return getBestPrice(card)?.price ?? null;
}

export function getPrice(card: ScryfallCard, finish: Finish): number | null {
  const val = card.prices[finish];
  if (val == null) return null;
  const num = parseFloat(val);
  return isNaN(num) ? null : num;
}

export function getBestPrice(card: ScryfallCard): {
  price: number;
  finish: Finish;
} | null {
  const options: Array<{ price: number; finish: Finish }> = [];

  for (const finish of ["usd", "usd_foil", "usd_etched"] as Finish[]) {
    const p = getPrice(card, finish);
    if (p != null && p > 0) {
      options.push({ price: p, finish });
    }
  }

  if (options.length === 0) return null;
  options.sort((a, b) => b.price - a.price);
  return options[0];
}

export function getNonFoilPrice(card: ScryfallCard): number | null {
  return getPrice(card, "usd");
}

export function formatPrice(price: number | null): string {
  if (price == null) return "N/A";
  return `$${price.toFixed(2)}`;
}

export function getCardImage(card: ScryfallCard): string | null {
  if (card.image_uris?.normal) return card.image_uris.normal;
  if (card.card_faces?.[0]?.image_uris?.normal) {
    return card.card_faces[0].image_uris.normal;
  }
  return null;
}

/**
 * Wrap a TCGPlayer URL in our Impact affiliate redirect. TCGPlayer's old
 * `?partner=` parameter is ignored now; only Impact links credit a partner.
 */
export function tcgplayerAffiliateUrl(target: string): string {
  return `https://partner.tcgplayer.com/c/${TCGPLAYER_AFFILIATE_ID}/1830156/21018?u=${encodeURIComponent(target)}`;
}

export function getTcgPlayerUrl(card: ScryfallCard): string | null {
  const scryfallLink = card.purchase_uris?.tcgplayer;
  if (!scryfallLink) return null;
  // Scryfall's link is Scryfall's own Impact redirect; unwrap the product
  // URL from its `u` parameter so the click is credited to us instead.
  try {
    const product = new URL(scryfallLink).searchParams.get("u");
    return tcgplayerAffiliateUrl(product ?? scryfallLink);
  } catch {
    return tcgplayerAffiliateUrl(scryfallLink);
  }
}
