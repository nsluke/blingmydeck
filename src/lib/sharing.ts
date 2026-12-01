import pako from "pako";
import { BlingFilter, LandFilter } from "./constants";

export interface SharedDeck {
  decklist: string;
  filters: Set<BlingFilter>;
  landFilters: Set<LandFilter>;
}

function parseList<T extends string>(raw: string | null, allowed: readonly T[]): Set<T> {
  if (!raw) return new Set();
  return new Set(
    raw.split(",").filter((v): v is T => (allowed as readonly string[]).includes(v))
  );
}

export function encodeDeckList(
  decklist: string,
  filters: ReadonlySet<BlingFilter>,
  landFilters: ReadonlySet<LandFilter>
): string {
  const compressed = pako.deflate(new TextEncoder().encode(decklist));
  const base64 = btoa(String.fromCharCode(...compressed))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const params = new URLSearchParams();
  params.set("d", base64);
  // `f` is comma-separated; old links carry a single value, which still parses.
  if (filters.size > 0) params.set("f", [...filters].join(","));
  if (landFilters.size > 0) params.set("l", [...landFilters].join(","));
  return `?${params.toString()}`;
}

export function decodeDeckList(searchParams: URLSearchParams): SharedDeck | null {
  const encoded = searchParams.get("d");
  if (!encoded) return null;

  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const decklist = new TextDecoder().decode(pako.inflate(bytes));

    return {
      decklist,
      filters: parseList(searchParams.get("f"), Object.values(BlingFilter)),
      landFilters: parseList(searchParams.get("l"), Object.values(LandFilter)),
    };
  } catch {
    return null;
  }
}
