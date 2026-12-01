/**
 * Vault path helpers. Pure logic: no Obsidian imports.
 */

/** Strip leading and trailing slashes so callers can pass `Concepts` or `/Concepts/`. */
function trimSlashes(value: string): string {
  return value.replace(/^\/+/, "").replace(/\/+$/, "");
}

/**
 * True when `path` lies inside `folder` (at any depth).
 *
 * The folder itself is not a member of itself, and a sibling whose name merely
 * starts with the folder's name (`Conceptsarium/a.md` for `Concepts`) is not a
 * member either.
 */
export function isUnderFolder(path: string, folder: string): boolean {
  if (typeof path !== "string" || typeof folder !== "string") {
    return false;
  }
  const prefix = trimSlashes(folder);
  if (prefix === "") {
    // The vault root contains everything.
    return trimSlashes(path).length > 0;
  }
  return trimSlashes(path).startsWith(`${prefix}/`);
}
