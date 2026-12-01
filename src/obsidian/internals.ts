/**
 * Every access to a part of Obsidian that is not in the public API lives here.
 *
 * The public API offers no way to change what the file explorer, the tab
 * headers or the graph print for a file, so those three surfaces have to be
 * reached through internals. The rules for this module:
 *
 *   - nothing here throws: every function returns null, false or an empty
 *     result when the shape it expects is missing, so a future Obsidian
 *     version degrades the plugin to "no substitution" instead of breaking it;
 *   - nothing outside this module touches an undocumented property;
 *   - every patch is reversible, so unloading the plugin leaves no trace.
 *
 * Verified against Obsidian 1.11.x.
 */

import type { App, View, WorkspaceLeaf } from "obsidian";

type UnknownRecord = Record<string, unknown>;

/** A value we can read properties off without risking a throw. */
function asRecord(value: unknown): UnknownRecord | null {
  if (value === null || value === undefined) {
    return null;
  }
  const type = typeof value;
  if (type !== "object" && type !== "function") {
    return null;
  }
  return value as UnknownRecord;
}

function asFunction(value: unknown): ((...args: unknown[]) => unknown) | null {
  return typeof value === "function" ? (value as (...args: unknown[]) => unknown) : null;
}

/** Marks a function this plugin installed, so it is never wrapped twice. */
const PATCH_MARKER = "__vaultCompanionPatched";

/**
 * Replace a method with a wrapper, returning a function that puts the original
 * back. Returns null when there is nothing safe to patch.
 *
 * @param target the object or prototype carrying the method.
 * @param name   the method name.
 * @param wrap   receives the original method and returns the replacement.
 */
export function patchMethod(
  target: unknown,
  name: string,
  wrap: (original: (...args: unknown[]) => unknown) => (...args: unknown[]) => unknown,
): (() => void) | null {
  const holder = asRecord(target);
  if (!holder) {
    return null;
  }
  const original = asFunction(holder[name]);
  if (!original) {
    return null;
  }
  const marked = asRecord(original);
  if (marked && marked[PATCH_MARKER] === true) {
    // Already ours: patching again would stack wrappers.
    return null;
  }

  let replacement: (...args: unknown[]) => unknown;
  try {
    replacement = wrap(original);
  } catch {
    return null;
  }
  if (typeof replacement !== "function") {
    return null;
  }

  try {
    Object.defineProperty(replacement, PATCH_MARKER, { value: true });
    holder[name] = replacement;
  } catch {
    return null;
  }

  let restored = false;
  return () => {
    if (restored) {
      return;
    }
    restored = true;
    try {
      if (holder[name] === replacement) {
        holder[name] = original;
      }
    } catch {
      /* nothing we can do; the plugin is unloading anyway */
    }
  };
}

/** Delete an own property so a prototype method shows through again. */
export function removeOwnProperty(target: unknown, name: string): void {
  const holder = asRecord(target);
  if (!holder) {
    return;
  }
  try {
    delete holder[name];
  } catch {
    /* ignore */
  }
}

/** Set an element's text, but only when it would actually change. */
export function setElementText(element: unknown, text: string): boolean {
  const el = element as HTMLElement | null | undefined;
  if (!el || typeof el !== "object" || typeof el.textContent !== "string") {
    return false;
  }
  if (el.textContent === text) {
    return false;
  }
  try {
    el.textContent = text;
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ explorer */

/** One row of the file explorer tree. */
export interface ExplorerItem {
  file?: { path?: string } | undefined;
  /** The element holding the printed name. */
  innerEl?: HTMLElement;
  /** Re-prints the name from the file; present on the item's prototype. */
  updateTitle?: () => void;
  /** Opens the inline rename input. */
  startRename?: () => void;
  [key: string]: unknown;
}

export const FILE_EXPLORER_VIEW_TYPE = "file-explorer";

/** Every file explorer view currently in the workspace. */
export function getExplorerViews(app: App): View[] {
  try {
    return app.workspace
      .getLeavesOfType(FILE_EXPLORER_VIEW_TYPE)
      .map((leaf) => leaf.view)
      .filter((view): view is View => Boolean(view));
  } catch {
    return [];
  }
}

/** The explorer's rows, keyed by vault path. */
export function getExplorerItems(view: View): ExplorerItem[] {
  const items = asRecord(asRecord(view)?.fileItems);
  if (!items) {
    return [];
  }
  try {
    return Object.values(items).filter(
      (item): item is ExplorerItem => asRecord(item) !== null,
    );
  } catch {
    return [];
  }
}

/** The element an explorer row prints its name into. */
export function getExplorerItemLabel(item: ExplorerItem): HTMLElement | null {
  const candidate = (item.innerEl ?? (item as UnknownRecord).titleInnerEl) as
    | HTMLElement
    | undefined;
  return candidate && typeof candidate === "object" ? candidate : null;
}

/** The container to watch for rows appearing as folders are expanded. */
export function getViewContainer(view: View): HTMLElement | null {
  const container = asRecord(view)?.containerEl as HTMLElement | undefined;
  return container && typeof container === "object" ? container : null;
}

/* ---------------------------------------------------------------------- tabs */

/** The element a tab header prints the view's title into. */
export function getTabTitleElement(leaf: WorkspaceLeaf): HTMLElement | null {
  const element = asRecord(leaf)?.tabHeaderInnerTitleEl as HTMLElement | undefined;
  return element && typeof element === "object" ? element : null;
}

/* --------------------------------------------------------------------- graph */

export const GRAPH_VIEW_TYPES = ["graph", "localgraph"] as const;

/** A graph node, as the renderer holds it. */
export interface GraphNode {
  /** The vault path for file nodes; a tag or link text otherwise. */
  id?: unknown;
  [key: string]: unknown;
}

interface GraphRenderer {
  nodes?: unknown;
  onIframeLoad?: () => void;
}

function getRenderer(view: View): GraphRenderer | null {
  const renderer = asRecord(asRecord(view)?.renderer);
  return renderer as GraphRenderer | null;
}

/** Every graph and local-graph view currently in the workspace. */
export function getGraphViews(app: App): View[] {
  const views: View[] = [];
  for (const type of GRAPH_VIEW_TYPES) {
    try {
      for (const leaf of app.workspace.getLeavesOfType(type)) {
        if (leaf.view) {
          views.push(leaf.view);
        }
      }
    } catch {
      /* ignore this view type */
    }
  }
  return views;
}

/** The nodes of a graph view, or an empty list. */
export function getGraphNodes(view: View): GraphNode[] {
  const nodes = getRenderer(view)?.nodes;
  if (!Array.isArray(nodes)) {
    return [];
  }
  return nodes.filter((node): node is GraphNode => asRecord(node) !== null);
}

/**
 * Ask a graph view to re-read its node labels.
 *
 * The renderer caches the text it draws, so changing what a node reports is not
 * enough; this is the only hook that makes it redraw.
 */
export function redrawGraph(view: View): void {
  const reload = asFunction(getRenderer(view)?.onIframeLoad);
  if (!reload) {
    return;
  }
  try {
    reload.call(getRenderer(view));
  } catch {
    /* a graph that refuses to redraw is better than a crash */
  }
}

/**
 * The prototype that graph nodes share, provided it carries the method that
 * produces a node's label. Patching the prototype rather than each node means
 * nodes created later are covered too.
 */
export function getGraphNodePrototype(app: App): object | null {
  for (const view of getGraphViews(app)) {
    for (const node of getGraphNodes(view)) {
      const prototype = Object.getPrototypeOf(node);
      if (prototype && asFunction(asRecord(prototype)?.getDisplayText)) {
        return prototype as object;
      }
    }
  }
  return null;
}

export const GRAPH_NODE_LABEL_METHOD = "getDisplayText";

/* ------------------------------------------------------- graph colour groups */

/**
 * Push colour groups into the running graph plugin, so they take effect without
 * a restart and survive Obsidian rewriting `graph.json` from memory on exit.
 *
 * @returns true when the running instance accepted them.
 */
export function updateLiveGraphColorGroups(app: App, groups: unknown): boolean {
  try {
    const internalPlugins = asRecord(asRecord(app)?.internalPlugins);
    const getPluginById = asFunction(internalPlugins?.getPluginById);
    if (!internalPlugins || !getPluginById) {
      return false;
    }
    const plugin = asRecord(getPluginById.call(internalPlugins, "graph"));
    const instance = asRecord(plugin?.instance);
    const options = asRecord(instance?.options);
    if (!instance || !options) {
      return false;
    }
    options.colorGroups = groups;
    const saveOptions = asFunction(instance.saveOptions);
    if (saveOptions) {
      saveOptions.call(instance);
    }
    return true;
  } catch {
    return false;
  }
}
