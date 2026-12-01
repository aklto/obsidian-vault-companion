/**
 * A minimal fake of the parts of the Obsidian app this plugin reads.
 *
 * Only the shapes the plugin actually touches are modelled; anything it would
 * guard against is left out on purpose, so the guards get exercised too.
 */

import { TFile, TFolder } from "./obsidian";

export interface FakeNote {
  path: string;
  frontmatter?: Record<string, unknown>;
}

/** One row of the fake file explorer, with the methods the real rows have. */
export class FakeExplorerItem {
  innerEl = { textContent: "" };

  constructor(public file: { path: string }) {
    this.updateTitle();
  }

  /** The real explorer prints the file name here. */
  updateTitle(): void {
    const name = this.file.path.split("/").pop() ?? this.file.path;
    this.innerEl.textContent = name.replace(/\.md$/, "");
  }

  startRename(): void {
    this.renamedWith.push(this.innerEl.textContent);
  }

  readonly renamedWith: string[] = [];
}

/** A graph node: the label method lives on a prototype shared by all nodes. */
export interface FakeGraphNode {
  id: string;
  getDisplayText(): string;
}

/**
 * A fresh node class, and so a fresh prototype, per test. Sharing one would let
 * a patch installed by one test leak into the next.
 */
export function createGraphNodeClass(): new (id: string) => FakeGraphNode {
  return class {
    constructor(public id: string) {}

    getDisplayText(): string {
      return this.id;
    }
  };
}

export class FakeApp {
  readonly files = new Map<string, TFile>();
  readonly folders = new Map<string, TFolder>();
  readonly frontmatter = new Map<string, Record<string, unknown>>();
  readonly writes: Array<{ path: string; data: string }> = [];
  readonly createdFolders: string[] = [];
  readonly diskFiles = new Map<string, string>();
  readonly redrawn: string[] = [];
  /** Option objects handed to an open graph view's data engine. */
  readonly engineOptions: Array<Record<string, unknown>> = [];
  /** The order in which the live graph update touched things. */
  readonly liveGraphCalls: string[] = [];

  leaves: Record<string, Array<{ view: unknown }>> = {};
  configDir = ".obsidian";

  constructor(notes: readonly FakeNote[] = []) {
    for (const note of notes) {
      const basename = (note.path.split("/").pop() ?? note.path).replace(/\.md$/, "");
      this.files.set(note.path, new TFile(note.path, basename, "md"));
      if (note.frontmatter) {
        this.frontmatter.set(note.path, note.frontmatter);
      }
    }
  }

  readonly vault = {
    getAbstractFileByPath: (path: string) =>
      this.files.get(path) ?? this.folders.get(path) ?? null,
    getMarkdownFiles: () => [...this.files.values()],
    createFolder: async (path: string) => {
      this.createdFolders.push(path);
      this.folders.set(path, new TFolder(path));
    },
    on: () => ({}),
    get configDir() {
      return ".obsidian";
    },
    adapter: {
      exists: async (path: string) => this.diskFiles.has(path),
      read: async (path: string) => {
        const data = this.diskFiles.get(path);
        if (data === undefined) {
          throw new Error(`ENOENT: ${path}`);
        }
        return data;
      },
      write: async (path: string, data: string) => {
        this.diskFiles.set(path, data);
        this.writes.push({ path, data });
      },
    },
  };

  readonly metadataCache = {
    getFileCache: (file: TFile) => {
      const frontmatter = this.frontmatter.get(file.path);
      return frontmatter ? { frontmatter } : {};
    },
    resolvedLinks: {} as Record<string, Record<string, number>>,
    unresolvedLinks: {} as Record<string, Record<string, number>>,
    on: () => ({}),
  };

  readonly workspace = {
    getLeavesOfType: (type: string) => this.leaves[type] ?? [],
  };

  /** Register a fake file explorer holding the given rows. */
  withExplorer(items: FakeExplorerItem[], containerEl?: unknown): this {
    const fileItems: Record<string, FakeExplorerItem> = {};
    for (const item of items) {
      fileItems[item.file.path] = item;
    }
    this.leaves["file-explorer"] = [{ view: { fileItems, containerEl } }];
    return this;
  }

  /**
   * Register a fake graph view holding the given nodes.
   *
   * The data engine mirrors the real one: it merges the keys it is handed
   * rather than replacing the view's options wholesale.
   */
  withGraph(nodes: FakeGraphNode[], type = "graph", withEngine = true): this {
    const name = type;
    const engine = {
      options: { scale: 1.9, showOrphans: true } as Record<string, unknown>,
      setOptions: (options: Record<string, unknown>) => {
        this.engineOptions.push(options);
        this.liveGraphCalls.push("engine");
        Object.assign(engine.options, options);
      },
    };
    this.leaves[type] = [
      {
        view: {
          renderer: {
            nodes,
            onIframeLoad: () => {
              this.redrawn.push(name);
            },
          },
          ...(withEngine ? { dataEngine: engine } : {}),
        },
      },
    ];
    this.graphEngine = withEngine ? engine : null;
    return this;
  }

  graphEngine: {
    options: Record<string, unknown>;
    setOptions: (options: Record<string, unknown>) => void;
  } | null = null;

  /** Register a graph plugin instance, as `app.internalPlugins` exposes it. */
  withGraphPlugin(options: Record<string, unknown> = { scale: 1.9 }): this {
    const instance = {
      options,
      saveOptions: () => {
        this.liveGraphCalls.push("save");
        this.diskFiles.set(".obsidian/graph.json", JSON.stringify(options, null, 2));
      },
    };
    (this as unknown as Record<string, unknown>).internalPlugins = {
      getPluginById: (id: string) => (id === "graph" ? { instance } : null),
    };
    this.graphPluginOptions = options;
    return this;
  }

  graphPluginOptions: Record<string, unknown> | null = null;
}
