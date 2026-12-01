"use client";

import { useState } from "react";
import { encodeDeckList } from "@/lib/sharing";
import { BlingFilter, LandFilter } from "@/lib/constants";

interface ShareButtonProps {
  decklist: string;
  filters: ReadonlySet<BlingFilter>;
  landFilters: ReadonlySet<LandFilter>;
}

export default function ShareButton({ decklist, filters, landFilters }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const queryString = encodeDeckList(decklist, filters, landFilters);
    const url = `${window.location.origin}${window.location.pathname}${queryString}`;

    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-300 transition-all hover:border-gold/40 hover:text-gold"
    >
      <span aria-live="polite">{copied ? "Copied!" : "Copy share link"}</span>
    </button>
  );
}
