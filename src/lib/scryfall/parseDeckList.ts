import type { Finish, ParsedCard, ScryfallCard } from "./types";

const SECTION_HEADERS: Record<string, string> = {
  sideboard: "sideboard",
  sb: "sideboard",
  commander: "commander",
  companion: "companion",
  deck: "main",
  maindeck: "main",
  "main deck": "main",
};

// Arena / Moxfield: "4 Lightning Bolt (STA) 62", optionally "*F*" (foil) or "*E*" (etched)
const ARENA_RE = /^(\d+)x?\s+(.+?)\s+\((\w+)\)\s+(\S+)(?:\s+\*([FE])\*)?$/i;

// MTGO / plain: "4 Lightning Bolt" or "4x Lightning Bolt"
const SIMPLE_RE = /^(\d+)x?\s+(.+)$/;

const FINISH_MARKERS: Record<string, Finish> = { F: "usd_foil", E: "usd_etched" };

export function parseDeckList(input: string): ParsedCard[] {
  const lines = input.split(/\r?\n/);
  const cards: ParsedCard[] = [];
  let currentSection = "main";

  lines.forEach((raw, lineIndex) => {
    const line = raw.trim();
    if (!line) return;

    const lower = line.toLowerCase().replace(/:$/, "");
    if (SECTION_HEADERS[lower] !== undefined) {
      currentSection = SECTION_HEADERS[lower];
      return;
    }

    const arenaMatch = line.match(ARENA_RE);
    if (arenaMatch) {
      cards.push({
        quantity: parseInt(arenaMatch[1], 10),
        name: arenaMatch[2],
        set: arenaMatch[3].toLowerCase(),
        collectorNumber: arenaMatch[4],
        finish: arenaMatch[5] ? FINISH_MARKERS[arenaMatch[5].toUpperCase()] : undefined,
        section: currentSection,
        line: lineIndex,
      });
      return;
    }

    const simpleMatch = line.match(SIMPLE_RE);
    if (simpleMatch) {
      cards.push({
        quantity: parseInt(simpleMatch[1], 10),
        name: simpleMatch[2],
        section: currentSection,
        line: lineIndex,
      });
    }
    // Unrecognized lines (comments, etc.) are skipped.
  });

  return cards;
}

/** One decklist line naming an exact printing, in Arena/Moxfield syntax. */
export function formatDeckLine(
  quantity: number,
  name: string,
  printing: Pick<ScryfallCard, "set" | "collector_number">,
  finish: Finish
): string {
  const marker = finish === "usd_foil" ? " *F*" : finish === "usd_etched" ? " *E*" : "";
  return `${quantity} ${name} (${printing.set.toUpperCase()}) ${printing.collector_number}${marker}`;
}

/** Rewrite a parsed card's source line to name a specific printing. */
export function setLinePrinting(
  decklist: string,
  card: ParsedCard,
  printing: Pick<ScryfallCard, "set" | "collector_number">,
  finish: Finish
): string {
  const lines = decklist.split(/\r?\n/);
  if (card.line < 0 || card.line >= lines.length) return decklist;
  lines[card.line] = formatDeckLine(card.quantity, card.name, printing, finish);
  return lines.join("\n");
}
