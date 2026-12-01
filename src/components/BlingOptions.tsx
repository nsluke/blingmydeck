"use client";

import {
  BlingFilter,
  BLING_FILTERS,
  FILTER_LABELS,
  FILTER_DESCRIPTIONS,
  LandFilter,
  LAND_FILTERS,
  LAND_FILTER_LABELS,
  LAND_FILTER_DESCRIPTIONS,
  TOURNAMENT_PRESET,
} from "@/lib/constants";

interface BlingOptionsProps {
  filters: ReadonlySet<BlingFilter>;
  onFiltersChange: (filters: Set<BlingFilter>) => void;
  landFilters: ReadonlySet<LandFilter>;
  onLandFiltersChange: (filters: Set<LandFilter>) => void;
  disabled: boolean;
}

function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function sameSet<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
  return a.size === b.size && [...a].every((v) => b.has(v));
}

/** Plain-English sentence describing what the current combination will pick. */
export function describeFilters(filters: ReadonlySet<BlingFilter>): string {
  const adjectives: string[] = [];
  if (filters.has(BlingFilter.PREFER_OLD_BORDER)) adjectives.push("old-border");
  if (filters.has(BlingFilter.NO_FOIL)) adjectives.push("non-foil");
  if (filters.has(BlingFilter.NO_SERIALIZED)) adjectives.push("unnumbered");

  const noun = filters.has(BlingFilter.PREFER_OLDEST)
    ? "printing, favoring the oldest when prices are close"
    : "printing";
  const base = `The most expensive ${[...adjectives, noun].join(" ")}`;
  return filters.has(BlingFilter.PREFER_OLD_BORDER)
    ? `${base} (modern frames only when no old border exists).`
    : `${base}.`;
}

function OptionToggle({
  label,
  description,
  pressed,
  onToggle,
  disabled,
}: {
  label: string;
  description: string;
  pressed: boolean;
  onToggle: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={pressed}
      onClick={onToggle}
      disabled={disabled}
      className={`group flex items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 disabled:cursor-not-allowed disabled:opacity-50 ${
        pressed
          ? "border-gold/50 bg-gold/10"
          : "border-gray-700/80 bg-navy-dark/60 hover:border-gray-500"
      }`}
    >
      <span
        aria-hidden
        className={`mt-0.5 flex h-4 w-4 flex-none items-center justify-center rounded border transition-colors ${
          pressed ? "border-gold bg-gold text-navy-dark" : "border-gray-600 bg-transparent"
        }`}
      >
        {pressed && (
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path d="M2.5 6.5l2.2 2.2L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="min-w-0">
        <span className={`block text-sm font-medium ${pressed ? "text-gold-light" : "text-gray-200"}`}>
          {label}
        </span>
        <span className="block text-xs leading-snug text-gray-500">{description}</span>
      </span>
    </button>
  );
}

export default function BlingOptions({
  filters,
  onFiltersChange,
  landFilters,
  onLandFiltersChange,
  disabled,
}: BlingOptionsProps) {
  const tournamentActive = sameSet(filters, TOURNAMENT_PRESET);
  const anyActive = filters.size > 0 || landFilters.size > 0;

  return (
    <div className="space-y-5">
      <fieldset className="space-y-3" disabled={disabled}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-sm font-semibold text-gray-200">
            Printing options
            <span className="ml-2 text-xs font-normal text-gray-500">mix &amp; match</span>
          </legend>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-pressed={tournamentActive}
              onClick={() => onFiltersChange(tournamentActive ? new Set() : new Set(TOURNAMENT_PRESET))}
              title="Old border + no foils: flashy but flat, perfect for sleeving up at an event"
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 ${
                tournamentActive
                  ? "border-gold bg-gold text-navy-dark"
                  : "border-gold/40 text-gold hover:bg-gold/10"
              }`}
            >
              🏆 Tournament-ready
            </button>
            {anyActive && (
              <button
                type="button"
                onClick={() => {
                  onFiltersChange(new Set());
                  onLandFiltersChange(new Set());
                }}
                className="text-xs text-gray-500 underline-offset-2 hover:text-gray-300 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {BLING_FILTERS.map((f) => (
            <OptionToggle
              key={f}
              label={FILTER_LABELS[f]}
              description={FILTER_DESCRIPTIONS[f]}
              pressed={filters.has(f)}
              onToggle={() => onFiltersChange(toggled(filters, f))}
              disabled={disabled}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3" disabled={disabled}>
        <legend className="text-sm font-semibold text-gray-200">Basic lands</legend>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {LAND_FILTERS.map((f) => (
            <OptionToggle
              key={f}
              label={LAND_FILTER_LABELS[f]}
              description={LAND_FILTER_DESCRIPTIONS[f]}
              pressed={landFilters.has(f)}
              onToggle={() => onLandFiltersChange(toggled(landFilters, f))}
              disabled={disabled}
            />
          ))}
        </div>
      </fieldset>

      <p className="rounded-lg border border-gray-800 bg-black/20 px-3 py-2 text-xs text-gray-400" aria-live="polite">
        <span className="font-semibold text-gray-300">We&apos;ll pick: </span>
        {describeFilters(filters)}
      </p>
    </div>
  );
}
