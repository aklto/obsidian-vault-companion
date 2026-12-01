/**
 * Every string the user sees, in one place.
 *
 * The vault this plugin was written for is kept in Russian, so the interface is
 * Russian while the code around it stays English.
 */

export const UI = {
  dashboard: {
    title: "Дашборд хранилища",
    recent: "Последние заметки",
    concepts: "Концепты",
    isolated: "Заметки без связей",
    empty: "Пока ничего",
    refresh: "Обновить",
    more: (count: number) => `…и ещё ${count}`,
  },
  commands: {
    openDashboard: "Открыть дашборд",
    setUpVault: "Настроить хранилище",
    refreshTitles: "Обновить заголовки",
  },
  setup: {
    foldersCreated: (names: readonly string[]) => `Созданы папки: ${names.join(", ")}`,
    foldersAlreadyThere: "Папки уже на месте",
    graphChanged: "Цветовые группы графа обновлены",
    graphUnchanged: "Цветовые группы графа уже настроены",
    graphNeedsRestart: "Перезапустите Obsidian, чтобы граф перечитал настройки",
    problems: (problems: readonly string[]) => `Не всё удалось: ${problems.join("; ")}`,
  },
  titlesRefreshed: "Заголовки обновлены",
} as const;
