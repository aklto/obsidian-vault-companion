/**
 * Recency ordering for the dashboard. Pure logic: no Obsidian imports.
 */

import { parseTimestamp } from "./time";

export interface TimestampedNote {
  /** Vault-relative path, used as a stable tie-breaker. */
  path: string;
  /** Raw value of the `created` frontmatter property, if any. */
  created?: unknown;
}

/**
 * The newest notes first.
 *
 * Notes whose `created` property is missing or unreadable are dropped rather
 * than sorted to the end: the dashboard section is "recent notes", and a note
 * with no timestamp has no place in a list ordered by one. Ties are broken by
 * path so the output never depends on the input order.
 */
export function selectRecentNotes<T extends TimestampedNote>(
  notes: readonly T[],
  limit: number,
): T[] {
  if (!Array.isArray(notes)) {
    return [];
  }
  if (!Number.isFinite(limit) || limit < 1) {
    return [];
  }

  const dated: Array<{ note: T; at: number }> = [];
  for (const note of notes) {
    if (!note || typeof note.path !== "string") {
      continue;
    }
    const at = parseTimestamp(note.created);
    if (at === null) {
      continue;
    }
    dated.push({ note, at });
  }

  dated.sort((a, b) => {
    if (a.at !== b.at) {
      return b.at - a.at;
    }
    if (a.note.path === b.note.path) {
      return 0;
    }
    return a.note.path < b.note.path ? -1 : 1;
  });

  return dated.slice(0, Math.floor(limit)).map((entry) => entry.note);
}
