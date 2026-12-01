/**
 * Independent printing filters. Any combination can be active at once;
 * an empty set means "pick the most expensive printing, no questions asked".
 * Exclusions (no serialized, no foil) narrow the pool first, then
 * preferences (old border, oldest) pick within what's left.
 */
export enum BlingFilter {
  NO_SERIALIZED = "no_serialized",
  NO_FOIL = "no_foil",
  PREFER_OLD_BORDER = "old_border",
  PREFER_OLDEST = "oldest",
}

export const BLING_FILTERS: readonly BlingFilter[] = [
  BlingFilter.PREFER_OLD_BORDER,
  BlingFilter.NO_FOIL,
  BlingFilter.NO_SERIALIZED,
  BlingFilter.PREFER_OLDEST,
];

export const FILTER_LABELS: Record<BlingFilter, string> = {
  [BlingFilter.NO_SERIALIZED]: "No Serialized",
  [BlingFilter.PREFER_OLD_BORDER]: "Prefer Old Border",
  [BlingFilter.NO_FOIL]: "No Foils",
  [BlingFilter.PREFER_OLDEST]: "Prefer Oldest Printing",
};

export const FILTER_DESCRIPTIONS: Record<BlingFilter, string> = {
  [BlingFilter.NO_SERIALIZED]: "Skip numbered collector cards",
  [BlingFilter.PREFER_OLD_BORDER]: "Pick a 1993/1997 frame when one exists",
  [BlingFilter.NO_FOIL]: "Non-foil only — flat, sleeve-friendly cards",
  [BlingFilter.PREFER_OLDEST]: "Among near-top prices, take the earliest",
};

/** One-click combination for players who actually sleeve these up. */
export const TOURNAMENT_PRESET: ReadonlySet<BlingFilter> = new Set([
  BlingFilter.PREFER_OLD_BORDER,
  BlingFilter.NO_FOIL,
]);

export enum LandFilter {
  NO_GURU = "no_guru",
  ALL_DIFFERENT = "all_different",
  PREFER_FULL_ART = "prefer_full_art",
}

export const LAND_FILTERS: readonly LandFilter[] = [
  LandFilter.NO_GURU,
  LandFilter.ALL_DIFFERENT,
  LandFilter.PREFER_FULL_ART,
];

export const LAND_FILTER_LABELS: Record<LandFilter, string> = {
  [LandFilter.NO_GURU]: "No Guru Lands",
  [LandFilter.ALL_DIFFERENT]: "All Different Printings",
  [LandFilter.PREFER_FULL_ART]: "Prefer Full Art",
};

export const LAND_FILTER_DESCRIPTIONS: Record<LandFilter, string> = {
  [LandFilter.NO_GURU]: "Skip the pricey Guru promo lands",
  [LandFilter.ALL_DIFFERENT]: "A different printing for every copy",
  [LandFilter.PREFER_FULL_ART]: "Pick full-art lands when available",
};

export const BASIC_LAND_NAMES = new Set([
  "Plains",
  "Island",
  "Swamp",
  "Mountain",
  "Forest",
  "Wastes",
]);

export const TCGPLAYER_AFFILIATE_ID = "6033214";

export const FEATURE_REQUEST_EMAIL = {
  user: "solomora+blingoutmydeck",
  domain: "gmail.com",
};
