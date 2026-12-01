"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BlingFilter, FILTER_LABELS, LandFilter, LAND_FILTER_LABELS } from "@/lib/constants";
import { decodeDeckList } from "@/lib/sharing";
import { useBling } from "@/hooks/useBling";
import DeckInput from "@/components/DeckInput";
import BlingOptions from "@/components/BlingOptions";
import BlingResults from "@/components/BlingResults";
import LoadingState from "@/components/LoadingState";
import ShareButton from "@/components/ShareButton";
import AdSlot from "@/components/AdSlot";
import ChoosePrintingsDialog from "@/components/ChoosePrintingsDialog";
import { setLinePrinting } from "@/lib/scryfall/parseDeckList";
import type { BlingResult, Finish, ScryfallCard } from "@/lib/scryfall/types";

/** The exact inputs a finished run used, so results and share links don't drift if toggles change afterwards. */
interface RunInputs {
  decklist: string;
  filters: Set<BlingFilter>;
  landFilters: Set<LandFilter>;
}

function BlingApp() {
  const searchParams = useSearchParams();
  const [decklist, setDecklist] = useState("");
  const [filters, setFilters] = useState<Set<BlingFilter>>(new Set());
  const [landFilters, setLandFilters] = useState<Set<LandFilter>>(new Set());
  const [lastRun, setLastRun] = useState<RunInputs | null>(null);
  const { state, runBling, setOriginal, setBlinged, reset } = useBling();
  const [choosingPrintings, setChoosingPrintings] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const isLoading = state.status === "loading";

  const start = (run: RunInputs) => {
    setLastRun(run);
    runBling(run.decklist, run.filters, run.landFilters);
  };

  // Load a shared deck from URL params on mount
  useEffect(() => {
    const shared = decodeDeckList(searchParams);
    if (shared) {
      setDecklist(shared.decklist);
      setFilters(shared.filters);
      setLandFilters(shared.landFilters);
      setTimeout(() => start(shared), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = () => {
    if (!decklist.trim() || isLoading) return;
    start({ decklist, filters: new Set(filters), landFilters: new Set(landFilters) });
  };

  // Bring the results (and the bling factor) into view when a run finishes
  useEffect(() => {
    if (state.status === "done") resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state.status]);

  /**
   * "I own a different printing": update the row, and write the printing into
   * the decklist so share links and re-runs keep it. The textarea is only
   * touched if it still holds the list that produced these results.
   */
  const handleOriginalChange = (result: BlingResult, printing: ScryfallCard, finish: Finish) => {
    if (!lastRun || !state.results) return;
    setOriginal(result.card.line, printing, finish, lastRun.filters);
    // Split land rows carry quantity 1 each; the source line needs the total.
    const quantity = state.results
      .filter((r) => r.card.line === result.card.line)
      .reduce((n, r) => n + r.card.quantity, 0);
    const rewritten = setLinePrinting(lastRun.decklist, { ...result.card, quantity }, printing, finish);
    if (decklist === lastRun.decklist) setDecklist(rewritten);
    setLastRun({ ...lastRun, decklist: rewritten });
  };

  /**
   * A printing chosen in the "Choose your printings" dialog. If the results on
   * screen came from this exact decklist, update them too (same line numbers),
   * so the before price and bling factor follow along without re-blinging.
   */
  const handleDialogOriginalChange = (
    nextDecklist: string,
    line: number,
    printing: ScryfallCard,
    finish: Finish | null
  ) => {
    if (lastRun && state.results && decklist === lastRun.decklist) {
      setOriginal(line, printing, finish, lastRun.filters);
      setLastRun({ ...lastRun, decklist: nextDecklist });
    }
    setDecklist(nextDecklist);
  };

  const handleBlingedChange = (result: BlingResult, printing: ScryfallCard, finish: Finish) =>
    setBlinged(result.id, printing, finish);

  const activeLabels = lastRun
    ? [
        ...[...lastRun.filters].map((f) => FILTER_LABELS[f]),
        ...[...lastRun.landFilters].map((f) => LAND_FILTER_LABELS[f]),
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      {/* Hero */}
      <div className="space-y-3 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold/70">
          For Magic: The Gathering
        </p>
        <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
          <span className="bg-gradient-to-b from-gold-light via-gold to-[#9c7a2a] bg-clip-text text-transparent">
            Bling Out
          </span>{" "}
          <span className="text-gray-100">My Deck</span>
        </h1>
        <p className="mx-auto max-w-xl text-base text-gray-400 md:text-lg">
          Paste a decklist and we&apos;ll find the flashiest printing of every
          card — or the flashiest one you can actually sleeve up for Friday
          Night Magic.
        </p>
      </div>

      <AdSlot slot="header-leaderboard" format="horizontal" className="flex justify-center" />

      {/* Input panel */}
      <section
        aria-label="Deck and options"
        className="rounded-2xl border border-gold/15 bg-navy-dark/60 p-4 shadow-xl shadow-black/20 backdrop-blur-sm md:p-6"
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <DeckInput
            value={decklist}
            onChange={setDecklist}
            onSubmit={handleSubmit}
            onChoosePrintings={() => setChoosingPrintings(true)}
            disabled={isLoading}
          />
          <BlingOptions
            filters={filters}
            onFiltersChange={setFilters}
            landFilters={landFilters}
            onLandFiltersChange={setLandFilters}
            disabled={isLoading}
          />
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-3 border-t border-gray-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-xs text-gray-500 sm:block">
            <kbd className="rounded border border-gray-700 px-1.5 py-0.5 font-mono text-[10px] text-gray-400">⌘/Ctrl</kbd>{" "}
            +{" "}
            <kbd className="rounded border border-gray-700 px-1.5 py-0.5 font-mono text-[10px] text-gray-400">Enter</kbd>{" "}
            to bling
          </p>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || !decklist.trim()}
            className="bling-button rounded-lg bg-gold px-10 py-3 text-lg font-bold text-navy-dark shadow-lg shadow-gold/20 transition-all hover:bg-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2 focus-visible:ring-offset-navy-dark disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {isLoading ? "Blinging…" : "✨ Bling It ✨"}
          </button>
        </div>
      </section>

      {state.status === "loading" && state.progress && (
        <LoadingState progress={state.progress} />
      )}

      {state.status === "error" && state.error && (
        <div role="alert" className="rounded-xl border border-red-800 bg-red-900/20 p-4 text-sm text-red-300">
          {state.error}
        </div>
      )}

      {state.status === "done" && state.results && lastRun && (
        <div ref={resultsRef} className="scroll-mt-20 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-gray-500">Blinged with:</span>
              {activeLabels.length === 0 ? (
                <span className="rounded-full border border-gray-700 px-2.5 py-0.5 text-gray-400">
                  No filters — max bling
                </span>
              ) : (
                activeLabels.map((label) => (
                  <span key={label} className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-gold-light">
                    {label}
                  </span>
                ))
              )}
            </div>
            <div className="flex items-center gap-4">
              <ShareButton
                decklist={lastRun.decklist}
                filters={lastRun.filters}
                landFilters={lastRun.landFilters}
              />
              <button
                type="button"
                onClick={reset}
                className="text-sm text-gray-500 transition-colors hover:text-gray-300"
              >
                Start over
              </button>
            </div>
          </div>

          {state.notFound.length > 0 && (
            <p role="status" className="rounded-lg border border-amber-800/60 bg-amber-900/20 px-3 py-2 text-sm text-amber-200">
              Couldn&apos;t find {state.notFound.length === 1 ? "this card" : "these cards"}:{" "}
              {state.notFound.join(", ")}. Check the spelling and bling again.
            </p>
          )}

          <BlingResults
            results={state.results}
            onChangeOriginal={handleOriginalChange}
            onChangeBlinged={handleBlingedChange}
          />

          <AdSlot slot="mid-results" format="rectangle" className="flex justify-center" />
        </div>
      )}

      {choosingPrintings && (
        <ChoosePrintingsDialog
          decklist={decklist}
          onOriginalChange={handleDialogOriginalChange}
          onDecklistChange={setDecklist}
          onClose={() => setChoosingPrintings(false)}
        />
      )}

      <AdSlot slot="footer-leaderboard" format="horizontal" className="flex justify-center" />
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 text-center text-gray-500">
          Loading...
        </div>
      }
    >
      <BlingApp />
    </Suspense>
  );
}
