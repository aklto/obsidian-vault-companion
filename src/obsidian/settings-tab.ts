/**
 * The plugin's settings page: one choice, the interface language.
 *
 * The choice is saved immediately but applied at the next load. Command names
 * are registered once, when the plugin loads, and Obsidian offers no way to
 * rename a registered command; switching the rest of the interface live while
 * the commands kept the old language would be worse than switching nothing.
 */

import { Notice, PluginSettingTab, Setting, type App, type Plugin } from "obsidian";
import type { LanguageSetting } from "../core/language";
import { LANGUAGE_NAMES, type Strings } from "../strings";

/** What the settings page needs from the plugin. */
export interface SettingsHost {
  readonly strings: Strings;
  getLanguageSetting(): LanguageSetting;
  setLanguageSetting(value: LanguageSetting): Promise<void>;
}

export class VaultCompanionSettingTab extends PluginSettingTab {
  private readonly host: SettingsHost;

  constructor(app: App, plugin: Plugin & SettingsHost) {
    super(app, plugin);
    this.host = plugin;
  }

  override display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.host.strings.settings;

    new Setting(containerEl)
      .setName(s.language)
      .setDesc(s.languageDescription)
      .addDropdown((dropdown) =>
        dropdown
          .addOption("auto", s.languageAuto)
          .addOption("en", LANGUAGE_NAMES.en)
          .addOption("ru", LANGUAGE_NAMES.ru)
          .setValue(this.host.getLanguageSetting())
          .onChange(async (value) => {
            await this.host.setLanguageSetting(value as LanguageSetting);
            new Notice(s.languageApplied);
          }),
      );
  }
}
