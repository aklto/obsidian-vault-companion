/**
 * Graph colour groups.
 *
 * Obsidian keeps the graph's colour groups in `graph.json` inside the vault's
 * configuration folder, as a list of `{ query, color: { a, rgb } }` entries
 * where `rgb` is a 24-bit integer. This module merges a desired set of groups
 * into whatever is already there, without touching any other key of the file
 * and without reordering or dropping groups the user added themselves.
 *
 * Pure logic: no Obsidian imports.
 */

export interface GraphColor {
  /** Alpha, 0..1. */
  a: number;
  /** Colour as a 24-bit integer, 0xRRGGBB. */
  rgb: number;
}

export interface ColorGroup {
  /** An Obsidian search query, e.g. `path:Concepts`. */
  query: string;
  color: GraphColor;
}

/**
 * The groups this plugin maintains:
 *   - notes under `Concepts/`                       amber  (#e8b85c)
 *   - notes carrying a `tg_message_id` property     blue   (#6fa8dc)
 *   - everything else                               green  (#86c06a)
 *
 * The order matters to Obsidian, so the broad "everything else" query comes
 * last.
 */
export const MAINTAINED_COLOR_GROUPS: readonly ColorGroup[] = [
  { query: "path:Concepts", color: { a: 1, rgb: 0xe8b85c } },
  { query: "[tg_message_id]", color: { a: 1, rgb: 0x6fa8dc } },
  { query: "-[tg_message_id] -path:Concepts", color: { a: 1, rgb: 0x86c06a } },
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGraphColor(value: unknown): value is GraphColor {
  if (!isPlainObject(value)) {
    return false;
  }
  const { a, rgb } = value;
  return (
    typeof a === "number" &&
    Number.isFinite(a) &&
    a >= 0 &&
    a <= 1 &&
    typeof rgb === "number" &&
    Number.isInteger(rgb) &&
    rgb >= 0 &&
    rgb <= 0xffffff
  );
}

/** True for an entry Obsidian itself would accept. */
export function isColorGroup(value: unknown): value is ColorGroup {
  return (
    isPlainObject(value) &&
    typeof value.query === "string" &&
    value.query.length > 0 &&
    isGraphColor(value.color)
  );
}

function sameColor(a: GraphColor, b: GraphColor): boolean {
  return a.a === b.a && a.rgb === b.rgb;
}

export interface MergeResult {
  /** The configuration to write back. */
  config: Record<string, unknown>;
  /** The merged group list, for callers that also update Obsidian in memory. */
  colorGroups: ColorGroup[];
  /** False when the input already said exactly this, so nothing need be written. */
  changed: boolean;
}

/**
 * Merge `desired` colour groups into a parsed `graph.json`.
 *
 * Groups are matched by query: a maintained query that is already present keeps
 * its position and only has its colour corrected, a missing one is appended,
 * and a group the plugin does not maintain is left exactly where it is.
 * Malformed entries are dropped, since Obsidian would choke on them.
 *
 * Running this on its own output never reports a change, which is what makes
 * the setup command safe to run twice.
 */
export function withColorGroups(
  config: unknown,
  desired: readonly ColorGroup[] = MAINTAINED_COLOR_GROUPS,
): MergeResult {
  const base: Record<string, unknown> = isPlainObject(config) ? { ...config } : {};
  const original = base.colorGroups;
  const existing: ColorGroup[] = Array.isArray(original)
    ? original.filter(isColorGroup).map((group) => ({
        query: group.query,
        color: { a: group.color.a, rgb: group.color.rgb },
      }))
    : [];

  const merged = existing.slice();
  for (const want of desired) {
    if (!isColorGroup(want)) {
      continue;
    }
    const index = merged.findIndex((group) => group.query === want.query);
    if (index === -1) {
      merged.push({ query: want.query, color: { ...want.color } });
    } else if (!sameColor(merged[index].color, want.color)) {
      merged[index] = { query: want.query, color: { ...want.color } };
    }
  }

  base.colorGroups = merged;
  const changed = JSON.stringify(original) !== JSON.stringify(merged);
  return { config: base, colorGroups: merged, changed };
}
