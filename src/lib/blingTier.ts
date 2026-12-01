/** Celebration level for a deck's bling factor (percent price increase). */
export type BlingTier = "none" | "sparkle" | "fireworks" | "flames" | "lasers" | "montage";

/**
 * 50–100% sparkles, 100–500% fireworks, 500–2000% flames,
 * 2000–10000% lasers, above 10000% (or infinite) the full montage.
 */
export function blingTier(pct: number): BlingTier {
  if (Number.isNaN(pct) || pct < 50) return "none";
  if (pct < 100) return "sparkle";
  if (pct < 500) return "fireworks";
  if (pct < 2000) return "flames";
  if (pct <= 10000) return "lasers";
  return "montage";
}

export const TIER_LABELS: Record<Exclude<BlingTier, "none">, string> = {
  sparkle: "✨ Sparkly",
  fireworks: "🎆 Fireworks tier",
  flames: "🔥 On fire",
  lasers: "⚡ Laser tier",
  montage: "😎 Montage tier",
};

/** Tiers that play for a while and then settle, with a replay button. */
export const TIMED_TIERS: ReadonlySet<BlingTier> = new Set(["fireworks", "lasers", "montage"]);

export const TIER_DURATION_MS: Partial<Record<BlingTier, number>> = {
  fireworks: 7000,
  lasers: 6000,
  montage: 12000,
};
