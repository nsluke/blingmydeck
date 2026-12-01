"use client";
import { useState } from "react";
import type { BlingResult, Finish, ScryfallCard } from "@/lib/scryfall/types";
import PriceSummary from "./PriceSummary";
import Modal from "./Modal";
import PrintingPicker from "./PrintingPicker";
import CardRow from "./CardRow";
import AddToCartButton from "./AddToCartButton";
import ExportDecklistButton from "./ExportDecklistButton";
import DownloadImagesButton from "./DownloadImagesButton";

export type PickSide = "original" | "blinged";

interface BlingResultsProps {
  results: BlingResult[];
  onChangeOriginal: (result: BlingResult, printing: ScryfallCard, finish: Finish) => void;
  onChangeBlinged: (result: BlingResult, printing: ScryfallCard, finish: Finish) => void;
}

export default function BlingResults({ results, onChangeOriginal, onChangeBlinged }: BlingResultsProps) {
  const [picking, setPicking] = useState<{ side: PickSide; id: string } | null>(null);
  const pickingResult = picking ? results.find((r) => r.id === picking.id) : undefined;

  // Group by section
  const sections = new Map<string, BlingResult[]>();
  for (const r of results) {
    const section = r.card.section;
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section)!.push(r);
  }

  const sectionOrder = ["commander", "companion", "main", "sideboard"];
  const sortedSections = [...sections.entries()].sort(
    (a, b) => sectionOrder.indexOf(a[0]) - sectionOrder.indexOf(b[0])
  );

  const sectionLabels: Record<string, string> = {
    main: "Main Deck",
    sideboard: "Sideboard",
    commander: "Commander",
    companion: "Companion",
  };

  return (
    <div className="space-y-6">
      <PriceSummary results={results} />

      <div className="flex flex-wrap justify-center gap-3">
        <AddToCartButton results={results} />
        <ExportDecklistButton results={results} />
        <DownloadImagesButton results={results} />
      </div>

      {sortedSections.map(([section, sectionResults]) => (
        <div key={section}>
          {sortedSections.length > 1 && (
            <h3 className="text-sm font-medium text-gray-400 mb-2 uppercase tracking-wider">
              {sectionLabels[section] ?? section}
            </h3>
          )}
          <div className="overflow-x-auto rounded-lg border border-gray-800">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-navy-dark/80 text-xs text-gray-500 uppercase tracking-wider">
                  <th className="hidden w-12 px-3 py-2 text-center sm:table-cell">#</th>
                  <th className="py-2 pl-3 pr-2 sm:px-3">Card</th>
                  <th className="px-3 py-2 hidden md:table-cell">Original</th>
                  <th className="px-2 py-2 sm:px-3">Blinged</th>
                  <th className="py-2 pl-2 pr-3 text-right sm:px-3">Price</th>
                  <th className="hidden w-12 px-3 py-2 text-center sm:table-cell">Buy</th>
                </tr>
              </thead>
              <tbody>
                {sectionResults.map((result, i) => (
                  <CardRow
                    key={result.id}
                    result={result}
                    index={i}
                    onPick={(side) => setPicking({ side, id: result.id })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {picking && pickingResult && (
        <Modal
          title={picking.side === "original" ? `Your ${pickingResult.card.name}` : `Bling ${pickingResult.card.name}`}
          subtitle={
            picking.side === "original"
              ? "Which printing do you own? This sets the before price."
              : "Pick any printing and finish; totals update instantly."
          }
          onClose={() => setPicking(null)}
        >
          <PrintingPicker
            card={pickingResult.original}
            selected={
              picking.side === "original"
                ? { id: pickingResult.original.id, finish: pickingResult.originalFinish }
                : { id: pickingResult.blinged.id, finish: pickingResult.selectedFinish }
            }
            onSelect={(printing, finish) => {
              (picking.side === "original" ? onChangeOriginal : onChangeBlinged)(pickingResult, printing, finish);
              setPicking(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
