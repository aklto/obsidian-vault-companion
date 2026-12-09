/**
 * The dashboard: a sidebar view with three lists.
 *
 *   - the most recently created notes, by their `created` property;
 *   - every note under the concepts folder;
 *   - notes with neither inbound nor outbound links.
 *
 * All three come from the metadata cache, so they agree with the rest of the
 * app and need no file reading of their own.
 */

import { ItemView, Keymap, debounce, type App, type WorkspaceLeaf } from "obsidian";
import { buildDashboard, type DashboardData, type NoteSummary } from "../core/dashboard";
import type { Strings } from "../strings";
import { captureVault } from "./snapshot";

export const DASHBOARD_VIEW_TYPE = "vault-companion-dashboard";
export const DASHBOARD_ICON = "layout-dashboard";

function formatCreated(epochMillis: number | null, locale: string): string {
  if (epochMillis === null) {
    return "";
  }
  try {
    return new Date(epochMillis).toLocaleString(locale, {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export class DashboardView extends ItemView {
  private readonly scheduleRender: () => void;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly strings: Strings,
  ) {
    super(leaf);
    // Reindexing a vault fires a burst of events; render once when it settles.
    this.scheduleRender = debounce(() => this.render(), 400, false);
  }

  override getViewType(): string {
    return DASHBOARD_VIEW_TYPE;
  }

  override getDisplayText(): string {
    return this.strings.dashboard.title;
  }

  override getIcon(): string {
    return DASHBOARD_ICON;
  }

  override async onOpen(): Promise<void> {
    const app: App = this.app;
    this.registerEvent(app.metadataCache.on("resolved", this.scheduleRender));
    this.registerEvent(app.metadataCache.on("changed", this.scheduleRender));
    this.registerEvent(app.vault.on("create", this.scheduleRender));
    this.registerEvent(app.vault.on("delete", this.scheduleRender));
    this.registerEvent(app.vault.on("rename", this.scheduleRender));
    this.render();
  }

  /** Rebuild the lists from the metadata cache. */
  render(): void {
    const container = this.containerEl.children[1] ?? this.containerEl;
    container.empty();
    container.addClass("vault-companion-dashboard");

    let data: DashboardData;
    try {
      data = buildDashboard(captureVault(this.app));
    } catch {
      // A dashboard that says nothing is better than one that breaks the pane.
      data = { recent: [], concepts: [], isolated: [], isolatedTotal: 0 };
    }

    const root = container.createDiv({ cls: "vc-root" });

    const header = root.createDiv({ cls: "vc-header" });
    header.createEl("h3", { text: this.strings.dashboard.title, cls: "vc-heading" });
    const refresh = header.createEl("button", {
      text: this.strings.dashboard.refresh,
      cls: "vc-refresh",
    });
    refresh.addEventListener("click", () => this.render());

    this.renderSection(root, this.strings.dashboard.recent, data.recent, true);
    this.renderSection(root, this.strings.dashboard.concepts, data.concepts, false);
    this.renderSection(root, this.strings.dashboard.isolated, data.isolated, false);

    const hidden = data.isolatedTotal - data.isolated.length;
    if (hidden > 0) {
      root.createDiv({ cls: "vc-more", text: this.strings.dashboard.more(hidden) });
    }
  }

  private renderSection(
    parent: HTMLElement,
    heading: string,
    notes: readonly NoteSummary[],
    withDate: boolean,
  ): void {
    const section = parent.createDiv({ cls: "vc-section" });
    section.createEl("h4", { text: heading, cls: "vc-section-heading" });

    if (notes.length === 0) {
      section.createDiv({ cls: "vc-empty", text: this.strings.dashboard.empty });
      return;
    }

    const list = section.createEl("ul", { cls: "vc-list" });
    for (const note of notes) {
      const row = list.createEl("li", { cls: "vc-row" });
      const link = row.createEl("a", {
        cls: "vc-link",
        text: note.title,
        // The file name is machinery, but it is still what identifies the note
        // on disk, so it goes in the tooltip.
        attr: { "aria-label": note.path, href: "#" },
      });
      link.addEventListener("click", (event: MouseEvent) => {
        event.preventDefault();
        void this.app.workspace.openLinkText(note.path, "", Keymap.isModEvent(event));
      });
      if (withDate) {
        const created = formatCreated(note.createdAt, this.strings.dateLocale);
        if (created !== "") {
          row.createSpan({ cls: "vc-date", text: created });
        }
      }
    }
  }
}
