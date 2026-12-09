/**
 * The "set up vault" command.
 *
 * It applies the configuration that would otherwise be hand-edited JSON:
 * the folders the vault expects, and the graph's colour groups. It is safe to
 * run repeatedly -- a second run reports that there was nothing to do.
 */

import { TFolder, normalizePath, type App } from "obsidian";
import { MAINTAINED_COLOR_GROUPS, withColorGroups } from "../core/graph-config";
import { emptyReport, type SetupReport } from "../core/setup-report";
import type { Strings } from "../strings";
import { updateLiveGraphColorGroups } from "./internals";

/** Folders the vault is expected to have. */
export const REQUIRED_FOLDERS = ["Inbox", "Concepts"] as const;


async function ensureFolder(
  app: App,
  name: string,
  report: SetupReport,
  strings: Strings,
): Promise<void> {
  const path = normalizePath(name);
  const existing = app.vault.getAbstractFileByPath(path);

  if (existing instanceof TFolder) {
    return;
  }
  if (existing) {
    report.problems.push(strings.setup.occupiedByFile(path));
    return;
  }

  try {
    await app.vault.createFolder(path);
    report.createdFolders.push(path);
  } catch (error) {
    // Another client (or a sync pulling in the background) may have created it
    // between the check and the call; that is a success, not a failure.
    if (app.vault.getAbstractFileByPath(path) instanceof TFolder) {
      return;
    }
    report.problems.push(`${path}: ${describe(error)}`);
  }
}

async function applyColorGroups(app: App, report: SetupReport, strings: Strings): Promise<void> {
  const path = normalizePath(`${app.vault.configDir}/graph.json`);
  let current: unknown = {};

  try {
    if (await app.vault.adapter.exists(path)) {
      const raw = await app.vault.adapter.read(path);
      try {
        current = JSON.parse(raw);
      } catch {
        // A corrupt file is replaced rather than merged into; the colour groups
        // are the only thing in it this plugin claims to own, and Obsidian
        // rewrites the rest from memory anyway.
        report.problems.push(strings.setup.graphUnreadable);
        current = {};
      }
    }
  } catch (error) {
    report.problems.push(`graph.json: ${describe(error)}`);
    return;
  }

  const merged = withColorGroups(current, MAINTAINED_COLOR_GROUPS);
  if (!merged.changed) {
    return;
  }

  try {
    await app.vault.adapter.write(path, `${JSON.stringify(merged.config, null, 2)}\n`);
    report.graphChanged = true;
  } catch (error) {
    report.problems.push(`graph.json: ${describe(error)}`);
    return;
  }

  // Obsidian keeps the graph settings in memory -- in the graph plugin and in
  // every open graph view -- and writes them back over the file. Handing the
  // groups to the running app both prevents the write we just made from being
  // undone and makes the colours visible without a restart.
  report.graphAppliedLive = updateLiveGraphColorGroups(app, merged.colorGroups).instanceUpdated;
}

function describe(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return String(error);
}

export async function setUpVault(app: App, strings: Strings): Promise<SetupReport> {
  const report: SetupReport = emptyReport();

  for (const folder of REQUIRED_FOLDERS) {
    await ensureFolder(app, folder, report, strings);
  }
  await applyColorGroups(app, report, strings);

  return report;
}
