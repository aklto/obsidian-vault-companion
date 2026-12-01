/**
 * Dashboard assembly.
 *
 * Takes a plain snapshot of the vault -- the notes, their frontmatter and their
 * outbound links -- and produces the three lists the dashboard shows. Keeping
 * this pure means the whole report can be tested without Obsidian; the metadata
 * cache is read in a thin adapter instead (see `src/obsidian/snapshot.ts`).
 */

import { findIsolatedNotes, type OutboundLinks } from "./links";
import { isUnderFolder } from "./paths";
import { selectRecentNotes } from "./recent";
import { parseTimestamp } from "./time";
import { resolveTitle } from "./titles";

export interface SnapshotNote {
  /** Vault-relative path, including the extension. */
  path: string;
  /** File name without the extension. */
  basename: string;
  /** Parsed frontmatter, or undefined for a note without any. */
  frontmatter?: Record<string, unknown> | undefined;
}

export interface VaultSnapshot {
  notes: readonly SnapshotNote[];
  /** Outbound links per note path, resolved and unresolved alike. */
  outbound: OutboundLinks;
}

export interface NoteSummary {
  path: string;
  /** The frontmatter title, or the file name when there is none. */
  title: string;
  /** Epoch milliseconds, or null when the note has no readable `created`. */
  createdAt: number | null;
}

export interface DashboardOptions {
  /** How many of the most recent notes to list. Default 10. */
  recentLimit?: number;
  /** The folder whose notes form the concepts list. Default `Concepts`. */
  conceptsFolder?: string;
  /** Upper bound on the isolated list, so a broken vault cannot hang the view. Default 50. */
  isolatedLimit?: number;
}

export interface DashboardData {
  /** The most recently created notes, newest first. */
  recent: NoteSummary[];
  /** Every note under the concepts folder, by title. */
  concepts: NoteSummary[];
  /** Notes with neither inbound nor outbound links, capped at `isolatedLimit`. */
  isolated: NoteSummary[];
  /** How many isolated notes there are in total, including those not listed. */
  isolatedTotal: number;
}

export const DEFAULT_RECENT_LIMIT = 10;
export const DEFAULT_CONCEPTS_FOLDER = "Concepts";
export const DEFAULT_ISOLATED_LIMIT = 50;

interface InternalNote extends NoteSummary {
  /** Raw `created` value, kept so the recency selector does its own parsing. */
  created: unknown;
}

function byTitle(a: NoteSummary, b: NoteSummary): number {
  const byLabel = a.title.localeCompare(b.title, "ru");
  if (byLabel !== 0) {
    return byLabel;
  }
  return a.path === b.path ? 0 : a.path < b.path ? -1 : 1;
}

function summary(note: InternalNote): NoteSummary {
  return { path: note.path, title: note.title, createdAt: note.createdAt };
}

export function buildDashboard(
  snapshot: VaultSnapshot,
  options: DashboardOptions = {},
): DashboardData {
  const recentLimit = options.recentLimit ?? DEFAULT_RECENT_LIMIT;
  const conceptsFolder = options.conceptsFolder ?? DEFAULT_CONCEPTS_FOLDER;
  const isolatedLimit = options.isolatedLimit ?? DEFAULT_ISOLATED_LIMIT;

  const rawNotes = Array.isArray(snapshot?.notes) ? snapshot.notes : [];
  const outbound: OutboundLinks =
    snapshot?.outbound !== null && typeof snapshot?.outbound === "object"
      ? snapshot.outbound
      : {};

  const notes: InternalNote[] = [];
  for (const note of rawNotes) {
    if (!note || typeof note.path !== "string") {
      continue;
    }
    const frontmatter =
      note.frontmatter !== null && typeof note.frontmatter === "object"
        ? note.frontmatter
        : undefined;
    const basename = typeof note.basename === "string" ? note.basename : note.path;
    const created = frontmatter?.created;
    notes.push({
      path: note.path,
      title: resolveTitle(frontmatter?.title, basename),
      createdAt: parseTimestamp(created),
      created,
    });
  }

  const byPath = new Map(notes.map((note) => [note.path, note] as const));

  const recent = selectRecentNotes(notes, recentLimit).map(summary);

  const concepts = notes
    .filter((note) => isUnderFolder(note.path, conceptsFolder))
    .sort(byTitle)
    .map(summary);

  const isolatedPaths = findIsolatedNotes(
    notes.map((note) => note.path),
    outbound,
  );
  const isolatedAll = isolatedPaths
    .map((path) => byPath.get(path))
    .filter((note): note is InternalNote => note !== undefined)
    .sort(byTitle);

  const cap = Number.isFinite(isolatedLimit) && isolatedLimit > 0 ? Math.floor(isolatedLimit) : 0;

  return {
    recent,
    concepts,
    isolated: isolatedAll.slice(0, cap).map(summary),
    isolatedTotal: isolatedAll.length,
  };
}
