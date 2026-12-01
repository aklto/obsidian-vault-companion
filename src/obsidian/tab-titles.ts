/**
 * Frontmatter titles on tab headers.
 *
 * A tab header prints `view.getDisplayText()`, which for a markdown view is the
 * file's base name. Rather than patch that -- it feeds the window title, the
 * quick switcher and more -- the header's own text element is written directly
 * and re-written whenever the layout or the metadata changes.
 */

import { MarkdownView, type App, type WorkspaceLeaf } from "obsidian";
import { getTabTitleElement, setElementText } from "./internals";
import type { TitleResolver } from "./title-resolver";

export class TabTitles {
  private running = false;

  constructor(
    private readonly app: App,
    private readonly resolver: TitleResolver,
  ) {}

  start(): void {
    this.running = true;
    this.refresh();
  }

  refresh(): void {
    if (!this.running) {
      return;
    }
    for (const leaf of this.markdownLeaves()) {
      const path = this.pathOf(leaf);
      if (path === null) {
        continue;
      }
      const title = this.resolver.resolve(path);
      if (title === null) {
        continue;
      }
      setElementText(getTabTitleElement(leaf), title);
    }
  }

  stop(): void {
    this.running = false;
    for (const leaf of this.markdownLeaves()) {
      const basename = this.resolver.basename(this.pathOf(leaf));
      if (basename !== null) {
        setElementText(getTabTitleElement(leaf), basename);
      }
    }
  }

  private markdownLeaves(): WorkspaceLeaf[] {
    try {
      return this.app.workspace.getLeavesOfType("markdown");
    } catch {
      return [];
    }
  }

  private pathOf(leaf: WorkspaceLeaf): string | null {
    const view = leaf.view;
    if (!(view instanceof MarkdownView)) {
      return null;
    }
    return view.file?.path ?? null;
  }
}
