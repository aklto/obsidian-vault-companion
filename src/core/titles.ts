/**
 * Title resolution.
 *
 * Notes written by an automated writer carry an ASCII file name derived from a
 * timestamp and a slug, so the file name is machinery and not meant to be read.
 * The human-readable title lives in the `title` frontmatter property instead.
 * Hand-written notes have no frontmatter at all, so the file name has to stay
 * the fallback.
 *
 * This module is intentionally free of Obsidian imports: it is pure logic.
 */

/** Collapse all whitespace runs (including newlines) into single spaces. */
function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Resolve the title to display for a note.
 *
 * @param raw      the value of the `title` frontmatter property, as parsed by
 *                 the YAML frontmatter reader: anything at all, including
 *                 `undefined`, numbers, arrays or nested objects.
 * @param fallback the file's base name, used whenever `raw` carries no usable
 *                 text.
 * @returns always a string; never empty unless `fallback` itself is empty.
 */
export function resolveTitle(raw: unknown, fallback: string): string {
  const safeFallback = typeof fallback === "string" ? fallback : "";

  if (typeof raw === "string") {
    const collapsed = collapseWhitespace(raw);
    return collapsed.length > 0 ? collapsed : safeFallback;
  }

  // `title: 2026` parses as a number; displaying it is more useful than
  // falling back to the file name.
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return String(raw);
  }

  // Booleans, arrays, objects, null and undefined carry no title we can trust.
  return safeFallback;
}

/**
 * True when the resolved title differs from the file name, i.e. when a
 * substitution is worth performing at all.
 */
export function isSubstitution(title: string, fallback: string): boolean {
  return title.length > 0 && title !== fallback;
}
