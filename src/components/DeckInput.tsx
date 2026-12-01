"use client";

import { parseDeckList } from "@/lib/scryfall/parseDeckList";
import { SAMPLE_DECKS, randomSampleDeck } from "@/data/sampleDecks";

interface DeckInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onChoosePrintings: () => void;
  disabled: boolean;
}

export default function DeckInput({
  value,
  onChange,
  onSubmit,
  onChoosePrintings,
  disabled,
}: DeckInputProps) {
  const cards = value.trim() ? parseDeckList(value) : [];
  const chosen = cards.filter((c) => c.set && c.collectorNumber).length;
  // Derived, not stored: editing the list by hand simply stops it being "a sample"
  const sample = SAMPLE_DECKS.find((d) => d.list === value);
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="decklist" className="text-sm font-semibold text-gray-200">
          Your decklist
        </label>
        {!disabled && (!value.trim() || sample) && (
          <div className="flex min-w-0 items-baseline gap-2 text-xs" aria-live="polite">
            {sample && (
              <span className="truncate text-gray-500">
                Sample: <span className="text-gray-300">{sample.format} {sample.name}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange(randomSampleDeck(sample).list)}
              className="flex-none py-1 text-gold/80 underline-offset-2 hover:text-gold hover:underline"
            >
              {sample ? "Another one ↻" : "🎲 Try a sample deck"}
            </button>
          </div>
        )}
      </div>
      <textarea
        id="decklist"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`4 Lightning Bolt\n4 Lightning Bolt (STA) 62\n4x Lightning Bolt\n\nSideboard\n2 Pyroblast`}
        aria-describedby="decklist-hint"
        className="min-h-56 w-full flex-1 resize-y rounded-lg border border-gray-700 bg-navy-dark/80 px-4 py-3 font-mono text-base text-gray-100 sm:text-sm placeholder-gray-600 focus:border-gold/50 focus:outline-none focus:ring-1 focus:ring-gold/30 disabled:opacity-60"
        disabled={disabled}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onSubmit();
          }
        }}
      />
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <p id="decklist-hint" className="max-w-sm text-xs text-gray-500">
          MTGO, Arena, and plain-text lists all work. Add{" "}
          <code className="text-gray-400">(SET) 123</code> to name the printing you own. Want this
          week&apos;s meta? Copy a list from{" "}
          <a
            href="https://www.mtggoldfish.com/metagame"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 underline underline-offset-2 hover:text-gold"
          >
            MTGGoldfish
          </a>
          .
        </p>
        <button
          type="button"
          onClick={onChoosePrintings}
          disabled={disabled || cards.length === 0}
          className="flex items-center gap-1.5 rounded-lg border border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:border-gold/40 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
            <rect x="3" y="4" width="9" height="13" rx="1.5" />
            <path d="M8 3.5h7.5A1.5 1.5 0 0117 5v10" />
          </svg>
          Choose your printings
          {chosen > 0 && <span className="rounded-full bg-gold/20 px-1.5 text-[10px] text-gold-light">{chosen}</span>}
        </button>
      </div>
    </div>
  );
}
