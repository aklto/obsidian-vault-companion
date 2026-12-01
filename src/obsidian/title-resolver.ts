/**
 * The one place that answers "what should be printed for this file?".
 *
 * All three display features ask this, so they cannot disagree with each other.
 */

import { TFile, type App } from "obsidian";
import { isSubstitution, resolveTitle } from "../core/titles";

export class TitleResolver {
  constructor(private readonly app: App) {}

  /**
   * The title to print for a vault path, or null when the file name should be
   * left alone -- because the path is not a note, because it has no `title`
   * property, or because the property says exactly what the file name says.
   */
  resolve(path: unknown): string | null {
    const file = this.fileFor(path);
    if (!file) {
      return null;
    }
    try {
      const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
      const title = resolveTitle(frontmatter?.title, file.basename);
      return isSubstitution(title, file.basename) ? title : null;
    } catch {
      return null;
    }
  }

  /** The file name Obsidian would print, for restoring a surface we changed. */
  basename(path: unknown): string | null {
    return this.fileFor(path)?.basename ?? null;
  }

  private fileFor(path: unknown): TFile | null {
    if (typeof path !== "string" || path.length === 0) {
      return null;
    }
    try {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile) || file.extension !== "md") {
        return null;
      }
      return file;
    } catch {
      return null;
    }
  }
}
