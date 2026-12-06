import type { LibraryEntry } from "../schema";
import { github } from "./github";
import { slack } from "./slack";
import { google } from "./google";
import { zoom } from "./zoom";
import { x } from "./x";

/** Ordered from least to most friction, so the index reads as a scale. */
export const library: LibraryEntry[] = [github, slack, google, zoom, x];

export function bySlug(slug: string) {
  return library.find((g) => g.slug === slug);
}

/** Match a free-text query ("Gmail", "https://slack.com") to a curated guide. */
export function matchLibrary(query: string): LibraryEntry | undefined {
  const q = query
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
  if (!q) return undefined;
  return library.find((g) => g.slug === q || g.aliases.some((a) => a === q));
}
