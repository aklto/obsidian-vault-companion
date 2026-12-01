/**
 * Frontmatter titles in the file explorer.
 *
 * The explorer prints a row's name in `updateTitle()` and re-prints it whenever
 * the file changes or the tree is re-sorted, so setting the text once is not
 * enough. Each row's `updateTitle` is wrapped instead: the original runs first,
 * then the title is applied on top. `startRename` is wrapped too -- the rename
 * box must contain the real file name, otherwise accepting it would rename the
 * file to its display title.
 */

import { debounce, type App, type View } from "obsidian";
import {
  getExplorerItemLabel,
  getExplorerItems,
  getExplorerViews,
  getViewContainer,
  patchMethod,
  removeOwnProperty,
  setElementText,
  type ExplorerItem,
} from "./internals";
import type { TitleResolver } from "./title-resolver";

export class ExplorerTitles {
  private readonly restorers = new Map<ExplorerItem, () => void>();
  private readonly observers = new Map<HTMLElement, MutationObserver>();
  private readonly scheduleAttach: () => void;
  private running = false;

  constructor(
    private readonly app: App,
    private readonly resolver: TitleResolver,
  ) {
    // Rows are created lazily as folders are expanded, and no public event
    // reports that, so the tree is watched and re-attached to after it changes.
    // Applying a title only when the text differs keeps this from looping.
    this.scheduleAttach = debounce(() => this.attach(), 100, false);
  }

  start(): void {
    this.running = true;
    this.attach();
  }

  /** Re-apply titles; pass a path to limit the work to one row. */
  refresh(path?: string): void {
    if (!this.running) {
      return;
    }
    this.attach(path);
  }

  stop(): void {
    this.running = false;
    for (const observer of this.observers.values()) {
      try {
        observer.disconnect();
      } catch {
        /* ignore */
      }
    }
    this.observers.clear();

    for (const [item, restore] of this.restorers) {
      restore();
      // Let the explorer print the file name again.
      try {
        item.updateTitle?.();
      } catch {
        /* ignore */
      }
    }
    this.restorers.clear();
  }

  private attach(onlyPath?: string): void {
    if (!this.running) {
      return;
    }
    const live = new Set<ExplorerItem>();

    for (const view of getExplorerViews(this.app)) {
      this.observe(view);
      for (const item of getExplorerItems(view)) {
        live.add(item);
        const path = item.file?.path;
        if (typeof path !== "string") {
          continue;
        }
        if (onlyPath !== undefined && path !== onlyPath) {
          continue;
        }
        this.patch(item);
        this.apply(item);
      }
    }

    // Rows for deleted files are gone from the explorer; stop holding them.
    if (onlyPath === undefined) {
      for (const item of [...this.restorers.keys()]) {
        if (!live.has(item)) {
          this.restorers.get(item)?.();
          this.restorers.delete(item);
        }
      }
    }
  }

  private observe(view: View): void {
    const container = getViewContainer(view);
    if (!container || this.observers.has(container)) {
      return;
    }
    try {
      const observer = new MutationObserver(() => this.scheduleAttach());
      observer.observe(container, { childList: true, subtree: true });
      this.observers.set(container, observer);
    } catch {
      /* without an observer, titles still land on every event we listen to */
    }
  }

  private patch(item: ExplorerItem): void {
    if (this.restorers.has(item)) {
      return;
    }

    const restoreUpdate = patchMethod(item, "updateTitle", (original) => {
      return (...args: unknown[]) => {
        const result = original.apply(item, args);
        this.apply(item);
        return result;
      };
    });

    const restoreRename = patchMethod(item, "startRename", (original) => {
      return (...args: unknown[]) => {
        // The rename box reads whatever is on screen, so put the file name
        // back before it opens.
        const basename = this.resolver.basename(item.file?.path);
        if (basename !== null) {
          setElementText(getExplorerItemLabel(item), basename);
        }
        return original.apply(item, args);
      };
    });

    if (!restoreUpdate && !restoreRename) {
      // Nothing to patch on this Obsidian version: fall back to printing the
      // title once, which every refresh event will repeat.
      return;
    }

    this.restorers.set(item, () => {
      restoreUpdate?.();
      restoreRename?.();
      // The wrappers were own properties; drop them so the prototype shows
      // through even if something replaced them meanwhile.
      if (typeof Object.getPrototypeOf(item)?.updateTitle === "function") {
        removeOwnProperty(item, "updateTitle");
      }
      if (typeof Object.getPrototypeOf(item)?.startRename === "function") {
        removeOwnProperty(item, "startRename");
      }
    });
  }

  private apply(item: ExplorerItem): void {
    const title = this.resolver.resolve(item.file?.path);
    if (title === null) {
      return;
    }
    setElementText(getExplorerItemLabel(item), title);
  }
}
