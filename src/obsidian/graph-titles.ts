/**
 * Frontmatter titles in the graph and local graph.
 *
 * Graph nodes are not DOM elements -- they are drawn on a canvas -- so the only
 * way in is the method a node uses to produce its own label. That method lives
 * on a prototype shared by every node, which is reachable only through a node
 * that already exists; nodes appear asynchronously after a graph view opens, so
 * patching is retried a few times and then left to the next layout change.
 *
 * If the shape is ever missing, the graph keeps printing file names and nothing
 * else about the plugin is affected.
 */

import type { App } from "obsidian";
import {
  GRAPH_NODE_LABEL_METHOD,
  getGraphNodes,
  getGraphViews,
  getGraphNodePrototype,
  patchMethod,
  redrawGraph,
} from "./internals";
import type { TitleResolver } from "./title-resolver";

/** How long to keep looking for a node after a graph view shows up. */
const RETRY_DELAYS_MS = [200, 600, 1500];

type TimerId = ReturnType<typeof setTimeout>;

export class GraphTitles {
  private restore: (() => void) | null = null;
  private readonly timers = new Set<TimerId>();
  private running = false;

  constructor(
    private readonly app: App,
    private readonly resolver: TitleResolver,
  ) {}

  start(): void {
    this.running = true;
    this.tryPatch();
  }

  /** Called on layout changes: a graph view may have just opened. */
  onLayoutChange(): void {
    if (this.running && !this.isPatched()) {
      this.tryPatch();
    }
  }

  isPatched(): boolean {
    return this.restore !== null;
  }

  /**
   * Redraw graphs showing a given note. Redrawing is expensive, so it only
   * happens when a graph is actually open and actually holds that node.
   */
  refreshPath(path: string): void {
    if (!this.running || !this.isPatched()) {
      return;
    }
    for (const view of getGraphViews(this.app)) {
      const shows = getGraphNodes(view).some((node) => node.id === path);
      if (shows) {
        redrawGraph(view);
      }
    }
  }

  /** Redraw every open graph. */
  refresh(): void {
    if (!this.running) {
      return;
    }
    for (const view of getGraphViews(this.app)) {
      redrawGraph(view);
    }
  }

  stop(): void {
    this.running = false;
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    this.timers.clear();

    const restore = this.restore;
    this.restore = null;
    if (restore) {
      restore();
      // Make the graph print file names again straight away.
      for (const view of getGraphViews(this.app)) {
        redrawGraph(view);
      }
    }
  }

  private tryPatch(): void {
    if (!this.running || this.isPatched()) {
      return;
    }

    const prototype = getGraphNodePrototype(this.app);
    if (!prototype) {
      if (getGraphViews(this.app).length > 0) {
        this.scheduleRetries();
      }
      return;
    }

    const resolver = this.resolver;
    this.restore = patchMethod(prototype, GRAPH_NODE_LABEL_METHOD, (original) => {
      return function (this: { id?: unknown }, ...args: unknown[]): unknown {
        try {
          const title = resolver.resolve(this?.id);
          if (title !== null) {
            return title;
          }
        } catch {
          /* fall through to the original label */
        }
        return original.apply(this, args);
      };
    });

    if (this.restore) {
      this.refresh();
    }
  }

  private scheduleRetries(): void {
    if (this.timers.size > 0) {
      return;
    }
    for (const delay of RETRY_DELAYS_MS) {
      const timer: TimerId = setTimeout(() => {
        this.timers.delete(timer);
        this.tryPatch();
      }, delay);
      this.timers.add(timer);
    }
  }
}
