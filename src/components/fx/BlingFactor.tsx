"use client";

import { useEffect, useRef, useState } from "react";
import { blingTier, TIER_DURATION_MS, TIER_LABELS, TIMED_TIERS } from "@/lib/blingTier";
import { Fireworks, Flames, Lasers, Montage, Sparkles, usePrefersReducedMotion } from "./effects";

const TEXT_CLASS = {
  none: "text-gold-light",
  sparkle: "text-gold-light fx-text-sparkle",
  fireworks: "text-gold-light fx-text-fireworks",
  flames: "fx-text-flames",
  lasers: "fx-text-lasers",
  montage: "fx-text-montage",
} as const;

export function formatPct(pct: number): string {
  return Number.isFinite(pct) ? Math.round(pct).toLocaleString("en-US") : "∞";
}

/**
 * The bling factor number, dressed up by tier. Timed tiers (fireworks,
 * lasers, montage) play once per tier change and can be replayed. Reduced
 * motion shows only the tier label.
 */
export default function BlingFactor({ pct }: { pct: number }) {
  const tier = blingTier(pct);
  const reduced = usePrefersReducedMotion();
  const anchor = useRef<HTMLSpanElement>(null);
  const [replays, setReplays] = useState(0);
  const playKey = `${tier}:${replays}`;
  const [finished, setFinished] = useState<string | null>(null);
  const timed = TIMED_TIERS.has(tier);
  const playing = timed && !reduced && finished !== playKey;

  useEffect(() => {
    if (!timed || reduced) return;
    const t = setTimeout(() => setFinished(playKey), TIER_DURATION_MS[tier] ?? 6000);
    return () => clearTimeout(t);
  }, [playKey, timed, reduced, tier]);

  const label = `${pct < 0 ? "" : "+"}${formatPct(pct)}%`;

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="relative inline-block px-1">
        {!reduced && tier === "flames" && <Flames />}
        <span ref={anchor} className={`relative z-10 ${TEXT_CLASS[tier]}`}>
          {label}
        </span>
        {!reduced && tier === "sparkle" && <Sparkles />}
      </span>

      {tier !== "none" && (
        <span className="flex items-center gap-2 text-[11px] font-medium text-gray-400">
          {TIER_LABELS[tier]}
          {timed && !reduced && !playing && (
            <button
              type="button"
              onClick={() => setReplays((n) => n + 1)}
              className="rounded border border-gray-700 px-1.5 text-[10px] text-gray-300 hover:border-gold/40 hover:text-gold"
            >
              Replay
            </button>
          )}
        </span>
      )}

      {playing && tier === "fireworks" && <Fireworks key={playKey} anchor={anchor} />}
      {playing && tier === "lasers" && <Lasers key={playKey} anchor={anchor} />}
      {playing && tier === "montage" && (
        <Montage key={playKey} anchor={anchor} pctLabel={formatPct(pct)} onStop={() => setFinished(playKey)} />
      )}
    </div>
  );
}
