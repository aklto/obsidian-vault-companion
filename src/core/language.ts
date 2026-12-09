/**
 * Which language the interface speaks, and the saved settings that decide it.
 *
 * Pure: the caller passes in Obsidian's own interface language, so the rule can
 * be tested without the app.
 */

import type { Language } from "../strings";

export type LanguageSetting = "auto" | Language;

export interface Settings {
  language: LanguageSetting;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({ language: "auto" });

/**
 * Russian when asked for, or when Obsidian itself runs in Russian; English
 * otherwise.
 *
 * Only the code `ru` (with or without a region) counts. Obsidian's codes for
 * Ukrainian, Belarusian or Kazakh are not a request for Russian, and presuming
 * otherwise would be wrong; English is the neutral fallback.
 */
export function resolveLanguage(
  setting: LanguageSetting,
  obsidianLanguage: string | null | undefined,
): Language {
  if (setting === "en" || setting === "ru") {
    return setting;
  }
  const code = (obsidianLanguage ?? "").trim().toLowerCase();
  return code === "ru" || code.startsWith("ru-") ? "ru" : "en";
}

function isLanguageSetting(value: unknown): value is LanguageSetting {
  return value === "auto" || value === "en" || value === "ru";
}

/**
 * Reads what `loadData` returned. Anything missing, malformed or unknown falls
 * back to the default: a settings file edited by hand or written by a future
 * version must not stop the plugin from loading.
 */
export function parseSettings(raw: unknown): Settings {
  const language =
    raw !== null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as { language?: unknown }).language
      : undefined;
  return { language: isLanguageSetting(language) ? language : DEFAULT_SETTINGS.language };
}
