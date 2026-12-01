"use client";

import { useState, useCallback, useRef } from "react";
import { BlingFilter, LandFilter } from "@/lib/constants";
import { parseDeckList } from "@/lib/scryfall/parseDeckList";
import { getBlingCandidates, resolveOriginals } from "@/lib/scryfall/client";
import { blingDeck, originalPrice, selectBlingPrinting } from "@/lib/scryfall/blingAlgorithm";
import { getCardImage, getBestPrice, getPrice } from "@/lib/scryfall/priceUtils";
import type { BlingResult, Finish, ScryfallCard } from "@/lib/scryfall/types";

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export interface BlingProgress {
  current: number;
  total: number;
  cardName: string;
  originalImageUri?: string;
  blingedImageUri?: string;
  originalPrice?: number | null;
  blingedPrice?: number | null;
  phase: "lookup" | "blinging";
}

export interface BlingState {
  status: "idle" | "loading" | "done" | "error";
  progress: BlingProgress | null;
  results: BlingResult[] | null;
  /** Names Scryfall couldn't match; shown so cards don't vanish silently. */
  notFound: string[];
  error: string | null;
}

const IDLE: BlingState = { status: "idle", progress: null, results: null, notFound: [], error: null };

export function useBling() {
  const [state, setState] = useState<BlingState>(IDLE);
  const abortRef = useRef(false);

  const runBling = useCallback(
    async (
      decklistText: string,
      filters: ReadonlySet<BlingFilter>,
      landFilters: ReadonlySet<LandFilter> = new Set()
    ) => {
      abortRef.current = false;
      setState({
        ...IDLE,
        status: "loading",
        progress: { current: 0, total: 0, cardName: "Looking up cards...", phase: "lookup" },
      });

      try {
        const cards = parseDeckList(decklistText);
        if (cards.length === 0) {
          setState({ ...IDLE, status: "error", error: "No cards found in decklist. Check the format and try again." });
          return;
        }

        const { byLine, notFound } = await resolveOriginals(cards);
        if (abortRef.current) return;

        // One printings fetch per distinct card, however many lines name it
        const distinct = new Map<string, ScryfallCard>();
        for (const c of byLine.values()) if (!distinct.has(c.oracle_id)) distinct.set(c.oracle_id, c);

        const allPrintings = new Map<string, ScryfallCard[]>();
        let completed = 0;
        for (const card of distinct.values()) {
          if (abortRef.current) return;

          const originalImage = getCardImage(card) ?? undefined;
          const originalPrice = getBestPrice(card)?.price ?? null;
          const progress = {
            total: distinct.size,
            cardName: card.name,
            originalImageUri: originalImage,
            originalPrice,
            phase: "blinging" as const,
          };
          setState((s) => ({ ...s, progress: { ...progress, current: completed } }));

          const printings = await getBlingCandidates(card);
          allPrintings.set(card.oracle_id, printings);

          const blinged = selectBlingPrinting(printings, filters);
          completed++;
          setState((s) => ({
            ...s,
            progress: {
              ...progress,
              current: completed,
              blingedImageUri: blinged ? getCardImage(blinged.card) ?? undefined : undefined,
              blingedPrice: blinged?.price ?? null,
            },
          }));

          // Brief pause so the user can see the blinged result before moving on
          await sleep(400);
        }

        if (abortRef.current) return;
        const results = blingDeck(cards, byLine, allPrintings, filters, landFilters);
        setState({ status: "done", progress: null, results, notFound, error: null });
      } catch (err) {
        setState({
          ...IDLE,
          status: "error",
          error: err instanceof Error ? err.message : "Something went wrong. Please try again.",
        });
      }
    },
    []
  );

  /**
   * The user names the printing they own for a decklist line (`finish`), or
   * goes back to the default printing (`finish: null`), which is priced the
   * same way a fresh run would price it under `filters`.
   */
  const setOriginal = useCallback(
    (line: number, card: ScryfallCard, finish: Finish | null, filters: ReadonlySet<BlingFilter>) => {
      const fallback = finish === null ? originalPrice(card, filters) : null;
      const originalFinish = finish ?? fallback?.finish ?? "usd";
      const price = finish === null ? fallback?.price ?? null : getPrice(card, finish);
      setState((s) =>
        s.results
          ? {
              ...s,
              results: s.results.map((r) =>
                r.card.line === line
                  ? {
                      ...r,
                      original: card,
                      originalFinish,
                      originalPinned: finish !== null,
                      originalPrice: price,
                      card:
                        finish === null
                          ? { ...r.card, set: undefined, collectorNumber: undefined, finish: undefined }
                          : { ...r.card, set: card.set, collectorNumber: card.collector_number, finish },
                    }
                  : r
              ),
            }
          : s
      );
    },
    []
  );

  /** The user overrides the algorithm's pick for one row. */
  const setBlinged = useCallback((id: string, card: ScryfallCard, finish: Finish) => {
    setState((s) =>
      s.results
        ? {
            ...s,
            results: s.results.map((r) =>
              r.id === id
                ? { ...r, blinged: card, selectedFinish: finish, blingedPinned: true, blingedPrice: getPrice(card, finish) }
                : r
            ),
          }
        : s
    );
  }, []);

  const reset = useCallback(() => {
    abortRef.current = true;
    setState(IDLE);
  }, []);

  return { state, runBling, setOriginal, setBlinged, reset };
}
