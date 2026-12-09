/**
 * Every string the user sees, in one place, in both languages.
 *
 * The two sets share one interface, so a key that exists in one language and
 * not the other is a compile error rather than a blank line in the interface.
 * Nothing else in the plugin may contain user-facing text.
 */

export type Language = "en" | "ru";

export interface Strings {
  /** Locale for dates on the dashboard. */
  dateLocale: string;
  dashboard: {
    title: string;
    recent: string;
    concepts: string;
    isolated: string;
    empty: string;
    refresh: string;
    more: (count: number) => string;
  };
  commands: {
    openDashboard: string;
    setUpVault: string;
    refreshTitles: string;
  };
  setup: {
    foldersCreated: (names: readonly string[]) => string;
    foldersAlreadyThere: string;
    graphChanged: string;
    graphUnchanged: string;
    graphNeedsRestart: string;
    problems: (problems: readonly string[]) => string;
    occupiedByFile: (path: string) => string;
    graphUnreadable: string;
  };
  settings: {
    language: string;
    languageDescription: string;
    languageAuto: string;
    languageApplied: string;
  };
  titlesRefreshed: string;
}

const en: Strings = {
  // en-GB rather than en-US: a 24-hour clock and day-before-month read the
  // same way to most of the world.
  dateLocale: "en-GB",
  dashboard: {
    title: "Vault dashboard",
    recent: "Recent notes",
    concepts: "Concepts",
    isolated: "Notes without links",
    empty: "Nothing yet",
    refresh: "Refresh",
    more: (count) => `…and ${count} more`,
  },
  commands: {
    openDashboard: "Open dashboard",
    setUpVault: "Set up vault",
    refreshTitles: "Refresh titles",
  },
  setup: {
    foldersCreated: (names) => `Created folders: ${names.join(", ")}`,
    foldersAlreadyThere: "Folders are already in place",
    graphChanged: "Graph colour groups updated",
    graphUnchanged: "Graph colour groups are already set up",
    graphNeedsRestart: "Restart Obsidian so the graph picks up its new settings",
    problems: (problems) => `Not everything worked: ${problems.join("; ")}`,
    occupiedByFile: (path) => `${path} is taken by a file`,
    graphUnreadable: "graph.json is not valid JSON and will be rewritten",
  },
  settings: {
    language: "Language",
    languageDescription: "Language of the dashboard, the commands and the notices.",
    languageAuto: "Same as Obsidian",
    languageApplied: "Restart Obsidian, or switch the plugin off and on, to change the language.",
  },
  titlesRefreshed: "Titles refreshed",
};

const ru: Strings = {
  dateLocale: "ru-RU",
  dashboard: {
    title: "Дашборд хранилища",
    recent: "Последние заметки",
    concepts: "Концепты",
    isolated: "Заметки без связей",
    empty: "Пока ничего",
    refresh: "Обновить",
    more: (count) => `…и ещё ${count}`,
  },
  commands: {
    openDashboard: "Открыть дашборд",
    setUpVault: "Настроить хранилище",
    refreshTitles: "Обновить заголовки",
  },
  setup: {
    foldersCreated: (names) => `Созданы папки: ${names.join(", ")}`,
    foldersAlreadyThere: "Папки уже на месте",
    graphChanged: "Цветовые группы графа обновлены",
    graphUnchanged: "Цветовые группы графа уже настроены",
    graphNeedsRestart: "Перезапустите Obsidian, чтобы граф перечитал настройки",
    problems: (problems) => `Не всё удалось: ${problems.join("; ")}`,
    occupiedByFile: (path) => `${path} занято файлом`,
    graphUnreadable: "graph.json не читается как JSON, он будет перезаписан",
  },
  settings: {
    language: "Язык",
    languageDescription: "Язык дашборда, команд и уведомлений.",
    languageAuto: "Как в Obsidian",
    languageApplied: "Язык сменится после перезапуска Obsidian или после выключения и включения плагина.",
  },
  titlesRefreshed: "Заголовки обновлены",
};

const BY_LANGUAGE: Record<Language, Strings> = { en, ru };

export function stringsFor(language: Language): Strings {
  return BY_LANGUAGE[language];
}

/** Each language named in itself, as language pickers conventionally show them. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  ru: "Русский",
};
