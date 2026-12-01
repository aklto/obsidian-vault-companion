/**
 * Reads the metadata cache into the plain snapshot the dashboard is built from.
 *
 * Nothing here parses a file: Obsidian has already done that, and re-reading
 * notes would both be slower and disagree with what the rest of the app shows.
 */

import type { App } from "obsidian";
import type { VaultSnapshot } from "../core/dashboard";

/** Link targets a note points at, resolved and unresolved alike. */
function outboundLinks(app: App): Record<string, string[]> {
  const resolved = app.metadataCache.resolvedLinks ?? {};
  const unresolved = app.metadataCache.unresolvedLinks ?? {};
  const outbound: Record<string, string[]> = {};

  for (const source of new Set([...Object.keys(resolved), ...Object.keys(unresolved)])) {
    const targets = new Set<string>([
      ...Object.keys(resolved[source] ?? {}),
      // An unresolved link still means its author linked somewhere, so the note
      // is not isolated. The target is link text rather than a path, which is
      // fine: it only ever has to be different from the source.
      ...Object.keys(unresolved[source] ?? {}),
    ]);
    outbound[source] = [...targets];
  }

  return outbound;
}

export function captureVault(app: App): VaultSnapshot {
  const notes = app.vault.getMarkdownFiles().map((file) => ({
    path: file.path,
    basename: file.basename,
    frontmatter: app.metadataCache.getFileCache(file)?.frontmatter as
      | Record<string, unknown>
      | undefined,
  }));

  return { notes, outbound: outboundLinks(app) };
}
