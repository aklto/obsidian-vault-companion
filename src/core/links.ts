/**
 * Isolated-note detection for the dashboard. Pure logic: no Obsidian imports.
 */

/**
 * Outbound links per note: the keys are note paths, the values are the paths
 * (or, for unresolved links, the link targets) that note points at.
 */
export type OutboundLinks = Readonly<Record<string, readonly string[]>>;

/**
 * Notes that neither link anywhere nor are linked to from anywhere.
 *
 * A note linking to itself does not count as linked, in either direction: a
 * self-link says nothing about how the note sits in the vault. Unresolved
 * outbound links (pointing at a note that does not exist yet) still count as
 * outbound links, because the note's author did write one.
 *
 * @param paths    every note to consider, i.e. the universe of the report.
 * @param outbound outbound links, which may mention targets outside `paths`.
 * @returns the isolated subset of `paths`, sorted by path.
 */
export function findIsolatedNotes(
  paths: readonly string[],
  outbound: OutboundLinks,
): string[] {
  if (!Array.isArray(paths)) {
    return [];
  }
  const links: OutboundLinks =
    outbound !== null && typeof outbound === "object" ? outbound : {};

  const linkedTo = new Set<string>();
  for (const source of Object.keys(links)) {
    const targets = links[source];
    if (!Array.isArray(targets)) {
      continue;
    }
    for (const target of targets) {
      if (typeof target === "string" && target !== source) {
        linkedTo.add(target);
      }
    }
  }

  const isolated: string[] = [];
  for (const path of paths) {
    if (typeof path !== "string") {
      continue;
    }
    if (linkedTo.has(path)) {
      continue;
    }
    const targets = links[path];
    const hasOutbound =
      Array.isArray(targets) &&
      targets.some((target) => typeof target === "string" && target !== path);
    if (hasOutbound) {
      continue;
    }
    isolated.push(path);
  }

  isolated.sort((a, b) => (a === b ? 0 : a < b ? -1 : 1));
  return isolated;
}
