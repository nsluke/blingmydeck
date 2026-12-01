"use client";

import { useEffect, useMemo, useState } from "react";
import { getAllPrintings } from "@/lib/scryfall/client";
import {
  FINISH_LABELS,
  availableFinishes,
  formatPrice,
  getCardImage,
  getPrice,
  maxPrice,
} from "@/lib/scryfall/priceUtils";
import type { Finish, ScryfallCard } from "@/lib/scryfall/types";

type Sort = "price" | "newest" | "oldest";
type Loadable<T> = { status: "loading" } | { status: "loaded"; value: T } | { status: "failed"; message: string };

interface PrintingPickerProps {
  /** Any printing of the card; used to look up all of them. */
  card: ScryfallCard;
  selected: { id: string; finish: Finish } | null;
  onSelect: (printing: ScryfallCard, finish: Finish) => void;
}

const PAGE = 48;

function isOldBorder(c: ScryfallCard) {
  return c.frame === "1993" || c.frame === "1997";
}

export default function PrintingPicker({ card, selected, onSelect }: PrintingPickerProps) {
  const [printings, setPrintings] = useState<Loadable<ScryfallCard[]>>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("price");
  const [oldBorderOnly, setOldBorderOnly] = useState(false);
  const [nonFoilOnly, setNonFoilOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    // Callers mount a fresh picker per card, so the initial "loading" state suffices.
    let live = true;
    getAllPrintings(card).then(
      (value) => live && setPrintings({ status: "loaded", value }),
      (e: unknown) => live && setPrintings({ status: "failed", message: e instanceof Error ? e.message : "Couldn't load printings." })
    );
    return () => {
      live = false;
    };
  }, [card]);

  const visible = useMemo(() => {
    if (printings.status !== "loaded") return [];
    const q = query.trim().toLowerCase();
    const list = printings.value.filter(
      (p) =>
        (!q ||
          p.set_name.toLowerCase().includes(q) ||
          p.set.toLowerCase() === q ||
          p.collector_number.toLowerCase() === q ||
          p.released_at.startsWith(q)) &&
        (!oldBorderOnly || isOldBorder(p)) &&
        (!nonFoilOnly || p.finishes.includes("nonfoil"))
    );
    const date = (p: ScryfallCard) => new Date(p.released_at).getTime();
    list.sort((a, b) =>
      sort === "price"
        ? (maxPrice(b) ?? -1) - (maxPrice(a) ?? -1)
        : sort === "newest"
          ? date(b) - date(a)
          : date(a) - date(b)
    );
    // Keep the current pick at the front so it's always visible
    if (selected) {
      const i = list.findIndex((p) => p.id === selected.id);
      if (i > 0) list.unshift(...list.splice(i, 1));
    }
    return list;
  }, [printings, query, sort, oldBorderOnly, nonFoilOnly, selected]);

  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
      on ? "border-gold/50 bg-gold/15 text-gold-light" : "border-gray-700 text-gray-400 hover:border-gray-500"
    }`;

  return (
    <div>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-gray-800 bg-[#121a30]/95 px-4 py-3 backdrop-blur sm:px-6">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Search set, code or year"
          aria-label="Search printings"
          className="min-w-0 flex-1 basis-48 rounded-lg border border-gray-700 bg-navy-dark px-3 py-1.5 text-base text-gray-100 placeholder-gray-600 sm:text-sm focus:border-gold/50 focus:outline-none"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          aria-label="Sort printings"
          className="rounded-lg border border-gray-700 bg-navy-dark px-2 py-1.5 text-base text-gray-200 sm:text-sm"
        >
          <option value="price">Priciest first</option>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <button type="button" aria-pressed={oldBorderOnly} onClick={() => setOldBorderOnly((v) => !v)} className={chip(oldBorderOnly)}>
          Old border
        </button>
        <button type="button" aria-pressed={nonFoilOnly} onClick={() => setNonFoilOnly((v) => !v)} className={chip(nonFoilOnly)}>
          Has non-foil
        </button>
      </div>

      <div className="px-4 py-4 sm:px-6">
        {printings.status === "loading" && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6" aria-busy="true" aria-label="Loading printings">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="aspect-[488/680] animate-pulse rounded-lg bg-gray-800/60" />
            ))}
          </div>
        )}

        {printings.status === "failed" && (
          <p role="alert" className="rounded-lg border border-red-800 bg-red-900/20 p-3 text-sm text-red-300">
            {printings.message} Close this and try again in a moment.
          </p>
        )}

        {printings.status === "loaded" && (
          <>
            <p className="mb-3 text-xs text-gray-500" aria-live="polite">
              {visible.length} of {printings.value.length} printings
            </p>
            {visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-500">No printings match those filters.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {visible.slice(0, limit).map((p) => {
                  const isCurrent = selected?.id === p.id;
                  const image = getCardImage(p);
                  return (
                    <li
                      key={p.id}
                      className={`flex flex-col overflow-hidden rounded-lg border ${
                        isCurrent ? "border-gold bg-gold/10" : "border-gray-800 bg-navy-dark/60"
                      }`}
                    >
                      <div className="relative aspect-[488/680] bg-gray-900">
                        {image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                        <div className="absolute left-1 top-1 flex flex-wrap gap-1">
                          {isCurrent && <span className="rounded bg-gold px-1.5 text-[10px] font-bold text-navy-dark">CURRENT</span>}
                          {isOldBorder(p) && <span className="rounded bg-black/70 px-1.5 text-[10px] text-amber-200">Old border</span>}
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5 p-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-gray-200" title={p.set_name}>
                            {p.set_name}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {p.set.toUpperCase()} #{p.collector_number} · {p.released_at.slice(0, 4)}
                          </p>
                        </div>
                        <div className="mt-auto flex flex-col gap-1">
                          {availableFinishes(p).map((f) => {
                            const on = isCurrent && selected?.finish === f;
                            return (
                              <button
                                key={f}
                                type="button"
                                onClick={() => onSelect(p, f)}
                                aria-label={`${p.set_name} #${p.collector_number}, ${FINISH_LABELS[f]}, ${formatPrice(getPrice(p, f))}`}
                                className={`flex items-center justify-between rounded-md px-2 py-2 text-[11px] sm:py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 ${
                                  on ? "bg-gold font-semibold text-navy-dark" : "bg-gray-800/80 text-gray-300 hover:bg-gold/20 hover:text-gold-light"
                                }`}
                              >
                                <span>{FINISH_LABELS[f]}</span>
                                <span className="tabular-nums">{formatPrice(getPrice(p, f))}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {visible.length > limit && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + PAGE)}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:border-gold/40 hover:text-gold"
                >
                  Show {Math.min(PAGE, visible.length - limit)} more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
