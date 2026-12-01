"use client";

import { useEffect, useState } from "react";
import Modal from "./Modal";
import PrintingPicker from "./PrintingPicker";
import { parseDeckList, setLinePrinting } from "@/lib/scryfall/parseDeckList";
import { resolveOriginals } from "@/lib/scryfall/client";
import { FINISH_LABELS, formatPrice, getCardImage, getPrice } from "@/lib/scryfall/priceUtils";
import type { Finish, ParsedCard, ScryfallCard } from "@/lib/scryfall/types";

interface ChoosePrintingsDialogProps {
  decklist: string;
  /**
   * One printing changed: the rewritten decklist plus what changed, so the
   * page can update results already on screen. `finish: null` = default printing.
   */
  onOriginalChange: (decklist: string, line: number, printing: ScryfallCard, finish: Finish | null) => void;
  /** Decklist rewritten without a known printing (lookup failed). */
  onDecklistChange: (decklist: string) => void;
  onClose: () => void;
}

type Lookup =
  | { status: "loading" }
  | { status: "failed"; message: string }
  | { status: "loaded"; byLine: Map<number, ScryfallCard>; notFound: string[] };

/** Before blinging: tell us which printings you own, so the baseline price is yours. */
export default function ChoosePrintingsDialog({ decklist, onOriginalChange, onDecklistChange, onClose }: ChoosePrintingsDialogProps) {
  const [lookup, setLookup] = useState<Lookup>({ status: "loading" });
  const [editing, setEditing] = useState<ParsedCard | null>(null);
  const cards = parseDeckList(decklist);

  // Resolve once on open; later picks patch the map locally instead of refetching.
  useEffect(() => {
    let live = true;
    resolveOriginals(parseDeckList(decklist)).then(
      ({ byLine, notFound }) => live && setLookup({ status: "loaded", byLine, notFound }),
      (e: unknown) => live && setLookup({ status: "failed", message: e instanceof Error ? e.message : "Lookup failed." })
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (card: ParsedCard, printing: ScryfallCard, finish: Finish) => {
    onOriginalChange(setLinePrinting(decklist, card, printing, finish), card.line, printing, finish);
    if (lookup.status === "loaded") {
      setLookup({ ...lookup, byLine: new Map(lookup.byLine).set(card.line, printing) });
    }
    setEditing(null);
  };

  const resetToDefault = (card: ParsedCard) => {
    const lines = decklist.split(/\r?\n/);
    lines[card.line] = `${card.quantity} ${card.name}`;
    const next = lines.join("\n");
    setLookup({ status: "loading" });
    // Look up the default printing first so the decklist and any results change together
    resolveOriginals(parseDeckList(next)).then(
      ({ byLine, notFound }) => {
        const fallback = byLine.get(card.line);
        if (fallback) onOriginalChange(next, card.line, fallback, null);
        else onDecklistChange(next);
        setLookup({ status: "loaded", byLine, notFound });
      },
      () => {
        onDecklistChange(next);
        setLookup({ status: "failed", message: "Lookup failed." });
      }
    );
  };

  if (editing && lookup.status === "loaded") {
    const current = lookup.byLine.get(editing.line);
    if (current) {
      return (
        <Modal
          title={`Your ${editing.name}`}
          subtitle="Pick the printing and finish you own"
          onClose={onClose}
          headerAction={
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-gray-700 px-3 py-1 text-xs text-gray-300 hover:border-gray-500"
            >
              ← Back to deck
            </button>
          }
        >
          <PrintingPicker
            card={current}
            selected={editing.set ? { id: current.id, finish: editing.finish ?? "usd" } : null}
            onSelect={(p, f) => choose(editing, p, f)}
          />
        </Modal>
      );
    }
  }

  return (
    <Modal
      title="Your printings"
      subtitle="Optional: tell us which printings you own so the before price is yours. Untouched cards use Scryfall's default printing."
      onClose={onClose}
      headerAction={
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg bg-gold px-3 py-1 text-xs font-semibold text-navy-dark hover:bg-gold-light"
        >
          Done
        </button>
      }
    >
      {lookup.status === "loading" && (
        <ul className="divide-y divide-gray-800" aria-busy="true" aria-label="Looking up cards">
          {cards.slice(0, 8).map((c) => (
            <li key={c.line} className="flex items-center gap-3 px-4 py-3 sm:px-6">
              <div className="h-14 w-10 animate-pulse rounded bg-gray-800" />
              <div className="h-4 w-48 animate-pulse rounded bg-gray-800" />
            </li>
          ))}
        </ul>
      )}

      {lookup.status === "failed" && (
        <p role="alert" className="m-6 rounded-lg border border-red-800 bg-red-900/20 p-3 text-sm text-red-300">
          {lookup.message} Close this and try again.
        </p>
      )}

      {lookup.status === "loaded" && (
        <>
          {lookup.notFound.length > 0 && (
            <p className="mx-4 mt-4 rounded-lg border border-amber-800/60 bg-amber-900/20 px-3 py-2 text-xs text-amber-200 sm:mx-6">
              Couldn&apos;t find: {lookup.notFound.join(", ")}. Check the spelling in your list.
            </p>
          )}
          <ul className="divide-y divide-gray-800">
            {cards.map((c) => {
              const printing = lookup.byLine.get(c.line);
              if (!printing) return null;
              const pinned = Boolean(c.set && c.collectorNumber);
              const finish = c.finish ?? "usd";
              const image = getCardImage(printing);
              return (
                <li key={c.line} className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt="" loading="lazy" className="h-14 w-10 flex-none rounded object-cover" />
                  ) : (
                    <div className="h-14 w-10 flex-none rounded bg-gray-800" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-100">
                      <span className="mr-1.5 tabular-nums text-gray-500">{c.quantity}×</span>
                      {c.name}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {pinned ? (
                        <span className="text-gold-light">
                          {printing.set_name} #{printing.collector_number} · {FINISH_LABELS[finish]} ·{" "}
                          {formatPrice(getPrice(printing, finish))}
                        </span>
                      ) : (
                        <>Default printing · {printing.set_name}</>
                      )}
                    </p>
                  </div>
                  {pinned && (
                    <button
                      type="button"
                      onClick={() => resetToDefault(c)}
                      className="flex-none py-2 text-xs text-gray-500 hover:text-gray-300"
                    >
                      Use default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditing(c)}
                    className="flex-none rounded-lg border border-gray-700 px-3 py-2 text-xs font-medium sm:py-1.5 text-gray-300 hover:border-gold/40 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
                    aria-label={`Choose printing for ${c.name}`}
                  >
                    {pinned ? "Change" : "Choose"}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Modal>
  );
}
