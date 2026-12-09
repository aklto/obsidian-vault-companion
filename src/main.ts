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
 *
 * The interface speaks English or Russian, following Obsidian's language unless a setting says otherwise.
 */

import { Notice, Plugin, debounce, getLanguage } from "obsidian";
import { formatSetupReport } from "./core/setup-report";
import {
  DEFAULT_SETTINGS,
  parseSettings,
  resolveLanguage,
  type LanguageSetting,
  type Settings,
} from "./core/language";
import { stringsFor, type Strings } from "./strings";
import {
  DASHBOARD_ICON,
  DASHBOARD_VIEW_TYPE,
  DashboardView,
} from "./obsidian/dashboard-view";
import { ExplorerTitles } from "./obsidian/explorer-titles";
import { GraphTitles } from "./obsidian/graph-titles";
import { VaultCompanionSettingTab } from "./obsidian/settings-tab";
import { setUpVault } from "./obsidian/setup-vault";
import { TabTitles } from "./obsidian/tab-titles";
import { TitleResolver } from "./obsidian/title-resolver";

export default class VaultCompanionPlugin extends Plugin {
  private resolver!: TitleResolver;
  private explorer!: ExplorerTitles;
  private tabs!: TabTitles;
  private graph!: GraphTitles;
  private settings: Settings = { ...DEFAULT_SETTINGS };
  strings!: Strings;

  override async onload(): Promise<void> {
    this.settings = parseSettings(await this.loadData());
    // Decided once per load: command names cannot be renamed after they are
    // registered, so everything else follows the same choice until a reload.
    this.strings = stringsFor(resolveLanguage(this.settings.language, getLanguage()));

    this.resolver = new TitleResolver(this.app);
    this.explorer = new ExplorerTitles(this.app, this.resolver);
    this.tabs = new TabTitles(this.app, this.resolver);
    this.graph = new GraphTitles(this.app, this.resolver);

    this.registerView(DASHBOARD_VIEW_TYPE, (leaf) => new DashboardView(leaf, this.strings));

    this.addCommand({
      id: "open-dashboard",
      name: this.strings.commands.openDashboard,
      callback: () => void this.openDashboard(),
    });

    this.addCommand({
      id: "set-up-vault",
      name: this.strings.commands.setUpVault,
      callback: () => void this.runSetup(),
    });

    this.addCommand({
      id: "refresh-titles",
      name: this.strings.commands.refreshTitles,
      callback: () => {
        this.refreshAll();
        new Notice(this.strings.titlesRefreshed);
      },
    });

    this.addRibbonIcon(DASHBOARD_ICON, this.strings.dashboard.title, () => void this.openDashboard());

    this.addSettingTab(new VaultCompanionSettingTab(this.app, this));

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

  getLanguageSetting(): LanguageSetting {
    return this.settings.language;
  }

  async setLanguageSetting(value: LanguageSetting): Promise<void> {
    // Passed through the parser so a value the dropdown should never produce
    // still cannot end up in the saved file.
    this.settings = parseSettings({ ...this.settings, language: value });
    await this.saveData(this.settings);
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
      const report = await setUpVault(this.app, this.strings);
      new Notice(formatSetupReport(report, this.strings), 8000);
      this.refreshAll();
    } catch (error) {
      new Notice(this.strings.setup.problems([String(error)]), 8000);
    }
  }
}
