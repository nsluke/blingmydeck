#!/usr/bin/env node
// Validate src/data/sampleDecks.ts against Scryfall: every card name must
// resolve, each main deck must be 60 cards, and every card must be legal in
// the deck's format. Usage: node scripts/check-sample-decks.mjs
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/data/sampleDecks.ts", import.meta.url), "utf8");
const decks = [...source.matchAll(/name: "([^"]+)",\s*format: "([^"]+)",\s*list: `([^`]+)`/g)].map(
  ([, name, format, list]) => ({
    name,
    format,
    cards: list.trim().split("\n").map((line) => {
      const [, qty, card] = line.trim().match(/^(\d+)\s+(.+)$/);
      return { qty: Number(qty), card };
    }),
  })
);

const names = [...new Set(decks.flatMap((d) => d.cards.map((c) => c.card)))];
const found = new Map();
for (let i = 0; i < names.length; i += 75) {
  const res = await fetch("https://api.scryfall.com/cards/collection", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "blingmydeck-sample-check/1.0" },
    body: JSON.stringify({ identifiers: names.slice(i, i + 75).map((name) => ({ name })) }),
  });
  if (!res.ok) throw new Error(`Scryfall ${res.status}`);
  const body = await res.json();
  // Key double-faced, split and adventure cards by their front face too
  for (const card of body.data) {
    found.set(card.name.toLowerCase(), card);
    found.set(card.name.split(" // ")[0].toLowerCase(), card);
  }
  for (const nf of body.not_found) console.warn("  Scryfall has no card named", nf.name);
  await new Promise((r) => setTimeout(r, 120));
}

let problems = 0;
for (const deck of decks) {
  const total = deck.cards.reduce((n, c) => n + c.qty, 0);
  const issues = [];
  if (total !== 60) issues.push(`${total} cards (expected 60)`);
  for (const { card } of deck.cards) {
    const hit = found.get(card.toLowerCase());
    if (!hit) issues.push(`not found: ${card}`);
    else if (hit.legalities[deck.format.toLowerCase()] !== "legal") {
      issues.push(`${card} is ${hit.legalities[deck.format.toLowerCase()] ?? "unknown"} in ${deck.format}`);
    }
  }
  problems += issues.length;
  console.log(`${issues.length ? "✗" : "✓"} ${deck.format} ${deck.name}${issues.length ? "\n    " + issues.join("\n    ") : ""}`);
}
process.exit(problems ? 1 : 0);
