"use client";

import { useState, useCallback } from "react";
import type { BlingResult, ScryfallCard } from "@/lib/scryfall/types";
import { formatPrice, getTcgPlayerUrl } from "@/lib/scryfall/priceUtils";
import CardPreview from "./CardPreview";
import type { PickSide } from "./BlingResults";

interface CardRowProps {
  result: BlingResult;
  index: number;
  onPick: (side: PickSide) => void;
}

function PickButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="ml-1.5 inline-flex h-6 w-6 flex-none items-center justify-center rounded-md text-gray-500 align-middle transition-colors hover:bg-gold/15 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
    >
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
        <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function finishLabel(finish: string): string {
  switch (finish) {
    case "usd_foil":
      return "Foil";
    case "usd_etched":
      return "Etched";
    default:
      return "";
  }
}

function setLabel(card: ScryfallCard): string {
  return `${card.set_name} (#${card.collector_number})`;
}

export default function CardRow({ result, index, onPick }: CardRowProps) {
  const [preview, setPreview] = useState<{
    card: ScryfallCard;
    pos: { x: number; y: number };
  } | null>(null);

  const handleMouseEnter = useCallback(
    (card: ScryfallCard, e: React.MouseEvent) => {
      setPreview({ card, pos: { x: e.clientX, y: e.clientY } });
    },
    []
  );

  const handleMouseLeave = useCallback(() => {
    setPreview(null);
  }, []);

  const { card, original, blinged, originalPrice, blingedPrice, selectedFinish, originalFinish, originalPinned, blingedPinned } = result;
  const isUpgrade = original.id !== blinged.id;
  const tcgUrl = getTcgPlayerUrl(blinged);
  const finish = finishLabel(selectedFinish);

  return (
    <>
      <tr
        className={`border-b border-gray-800/50 ${
          index % 2 === 0 ? "bg-navy-dark/30" : "bg-navy-dark/60"
        } hover:bg-gold/5 transition-colors`}
      >
        {/* Quantity */}
        <td className="px-3 py-2 text-center text-gray-400 text-sm tabular-nums">
          {card.quantity}
        </td>

        {/* Card Name — clickable to Scryfall */}
        <td className="px-3 py-2">
          <a
            href={blinged.scryfall_uri}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-200 font-medium hover:text-gold transition-colors"
            onMouseEnter={(e) => handleMouseEnter(blinged, e)}
            onMouseLeave={handleMouseLeave}
          >
            {card.name}
          </a>
          <div className="mt-0.5 flex items-center text-xs text-gray-500 md:hidden">
            <span className="truncate">From {original.set.toUpperCase()} #{original.collector_number}</span>
            <PickButton label={`Change your printing of ${card.name}`} onClick={() => onPick("original")} />
          </div>
        </td>

        {/* Original Printing */}
        <td className="px-3 py-2 text-sm hidden md:table-cell">
          <a
            href={original.scryfall_uri}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-500 hover:text-gray-300 transition-colors"
            onMouseEnter={(e) => handleMouseEnter(original, e)}
            onMouseLeave={handleMouseLeave}
          >
            {setLabel(original)}
            {finishLabel(originalFinish) && (
              <span className="ml-1 text-xs text-gray-600">({finishLabel(originalFinish)})</span>
            )}
          </a>
          {originalPinned && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-gray-600">yours</span>}
          <PickButton label={`Change your printing of ${card.name}`} onClick={() => onPick("original")} />
        </td>

        {/* Blinged Printing */}
        <td className="px-3 py-2 text-sm">
          <a
            href={blinged.scryfall_uri}
            target="_blank"
            rel="noopener noreferrer"
            className={`hover:underline transition-colors ${isUpgrade ? "text-gold hover:text-gold/80" : "text-gray-400 hover:text-gray-300"}`}
            onMouseEnter={(e) => handleMouseEnter(blinged, e)}
            onMouseLeave={handleMouseLeave}
          >
            {setLabel(blinged)}
            {finish && (
              <span className="ml-1 text-xs text-gold/60">({finish})</span>
            )}
          </a>
          {blingedPinned && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-gold/60">your pick</span>}
          <PickButton label={`Choose the blinged printing of ${card.name}`} onClick={() => onPick("blinged")} />
        </td>

        {/* Price */}
        <td className="px-3 py-2 text-right text-sm tabular-nums">
          <span className="text-gray-500">{formatPrice(originalPrice)}</span>
          <span className="text-gray-600 mx-1">→</span>
          <span className={isUpgrade ? "text-gold font-medium" : "text-gray-400"}>
            {formatPrice(blingedPrice)}
          </span>
        </td>

        {/* Buy Link */}
        <td className="px-3 py-2 text-center">
          {tcgUrl ? (
            <a
              href={tcgUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-400 hover:text-blue-300 underline underline-offset-2"
            >
              Buy
            </a>
          ) : (
            <span className="text-xs text-gray-600">—</span>
          )}
        </td>
      </tr>

      {preview && (
        <CardPreview
          card={preview.card}
          position={preview.pos}
          onClose={() => setPreview(null)}
        />
      )}
    </>
  );
}
