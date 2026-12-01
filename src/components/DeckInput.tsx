"use client";

interface DeckInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
}

const EXAMPLE_DECK = `4 Lightning Bolt
4 Goblin Guide
4 Monastery Swiftspear
4 Eidolon of the Great Revel
4 Lava Spike
4 Rift Bolt
4 Searing Blaze
4 Skullcrack
2 Light Up the Stage
2 Shard Volley
4 Inspiring Vantage
4 Sacred Foundry
2 Sunbaked Canyon
10 Mountain`;

export default function DeckInput({
  value,
  onChange,
  onSubmit,
  disabled,
}: DeckInputProps) {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="decklist" className="text-sm font-semibold text-gray-200">
          Your decklist
        </label>
        {!value.trim() && !disabled && (
          <button
            type="button"
            onClick={() => onChange(EXAMPLE_DECK)}
            className="text-xs text-gold/80 underline-offset-2 hover:text-gold hover:underline"
          >
            Try an example deck
          </button>
        )}
      </div>
      <textarea
        id="decklist"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`4 Lightning Bolt\n4 Lightning Bolt (STA) 62\n4x Lightning Bolt\n\nSideboard\n2 Pyroblast`}
        aria-describedby="decklist-hint"
        className="min-h-56 w-full flex-1 resize-y rounded-lg border border-gray-700 bg-navy-dark/80 px-4 py-3 font-mono text-sm text-gray-100 placeholder-gray-600 focus:border-gold/50 focus:outline-none focus:ring-1 focus:ring-gold/30 disabled:opacity-60"
        disabled={disabled}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onSubmit();
          }
        }}
      />
      <p id="decklist-hint" className="text-xs text-gray-500">
        MTGO, Arena, and plain-text lists all work. Sideboard and Commander
        headers are detected.
      </p>
    </div>
  );
}
