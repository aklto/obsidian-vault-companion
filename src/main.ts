/**
 * Vault Companion.
 *
 * Three things, each replacing a piece of configuration or a third-party plugin
 * the companion vault used to depend on:
 *
 *   1. the `title` frontmatter property is shown instead of the file name, in
 *      the file explorer, on tab headers and in the graph;
 *   2. a dashboard view lists recent notes, concepts and isolated notes;
 *   3. a command applies the vault's folder and graph configuration.
 *
 * The file names in this vault are ASCII and derived from a timestamp and a
 * slug, which keeps them stable and safe to sync, but leaves them unreadable.
 * The human-readable title lives in frontmatter instead, and this plugin is
 * what puts it on screen.
 */

import { Notice, Plugin, debounce } from "obsidian";
import { formatSetupReport } from "./core/setup-report";
import { UI } from "./strings";
import {
  DASHBOARD_ICON,
  DASHBOARD_VIEW_TYPE,
  DashboardView,
} from "./obsidian/dashboard-view";
import { ExplorerTitles } from "./obsidian/explorer-titles";
import { GraphTitles } from "./obsidian/graph-titles";
import { setUpVault } from "./obsidian/setup-vault";
import { TabTitles } from "./obsidian/tab-titles";
import { TitleResolver } from "./obsidian/title-resolver";

export default class VaultCompanionPlugin extends Plugin {
  private resolver!: TitleResolver;
  private explorer!: ExplorerTitles;
  private tabs!: TabTitles;
  private graph!: GraphTitles;

  override async onload(): Promise<void> {
    this.resolver = new TitleResolver(this.app);
    this.explorer = new ExplorerTitles(this.app, this.resolver);
    this.tabs = new TabTitles(this.app, this.resolver);
    this.graph = new GraphTitles(this.app, this.resolver);

    this.registerView(DASHBOARD_VIEW_TYPE, (leaf) => new DashboardView(leaf));

    this.addCommand({
      id: "open-dashboard",
      name: UI.commands.openDashboard,
      callback: () => void this.openDashboard(),
    });

    this.addCommand({
      id: "set-up-vault",
      name: UI.commands.setUpVault,
      callback: () => void this.runSetup(),
    });

    this.addCommand({
      id: "refresh-titles",
      name: UI.commands.refreshTitles,
      callback: () => {
        this.refreshAll();
        new Notice(UI.titlesRefreshed);
      },
    });

    this.addRibbonIcon(DASHBOARD_ICON, UI.dashboard.title, () => void this.openDashboard());

    // The explorer and the graph only exist once the workspace is built.
    this.app.workspace.onLayoutReady(() => {
      this.explorer.start();
      this.tabs.start();
      this.graph.start();
      this.registerRefreshEvents();
    });
  }

  override onunload(): void {
    // Leave every surface the way Obsidian would draw it on its own.
    this.explorer?.stop();
    this.tabs?.stop();
    this.graph?.stop();
  }

  private registerRefreshEvents(): void {
    const refreshAll = debounce(() => this.refreshAll(), 150, false);

    // A note's frontmatter changed: only that note's title can have changed.
    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        this.explorer.refresh(file.path);
        this.tabs.refresh();
        this.graph.refreshPath(file.path);
      }),
    );

    // The whole cache was rebuilt, e.g. after a sync pulled a batch of notes.
    this.registerEvent(this.app.metadataCache.on("resolved", refreshAll));

    this.registerEvent(this.app.vault.on("create", refreshAll));
    this.registerEvent(this.app.vault.on("delete", refreshAll));
    this.registerEvent(this.app.vault.on("rename", refreshAll));

    // New leaves (an explorer pane reopened, a graph opened) need attaching to.
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        this.explorer.refresh();
        this.tabs.refresh();
        this.graph.onLayoutChange();
      }),
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.tabs.refresh();
        this.graph.onLayoutChange();
      }),
    );
  }

  private refreshAll(): void {
    this.explorer.refresh();
    this.tabs.refresh();
    this.graph.refresh();
  }

  private async openDashboard(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(DASHBOARD_VIEW_TYPE);
    if (existing.length > 0) {
      await this.app.workspace.revealLeaf(existing[0]);
      return;
    }

    const leaf = this.app.workspace.getRightLeaf(false);
    if (!leaf) {
      return;
    }
    await leaf.setViewState({ type: DASHBOARD_VIEW_TYPE, active: true });
    await this.app.workspace.revealLeaf(leaf);
  }

  private async runSetup(): Promise<void> {
    try {
      const report = await setUpVault(this.app);
      new Notice(formatSetupReport(report), 8000);
      this.refreshAll();
    } catch (error) {
      new Notice(UI.setup.problems([String(error)]), 8000);
    }
  }
}
