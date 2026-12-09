/**
 * What the "set up vault" command did, and how to say it.
 *
 * Pure logic: the command itself talks to Obsidian, the wording lives here so
 * it can be tested.
 */

import type { Strings } from "../strings";

export interface SetupReport {
  /** Folders that did not exist and were created. */
  createdFolders: string[];
  /** True when `graph.json` had to be rewritten. */
  graphChanged: boolean;
  /** True when the running graph plugin took the new groups without a restart. */
  graphAppliedLive: boolean;
  /** Anything that did not work, in the user's language. */
  problems: string[];
}

export function emptyReport(): SetupReport {
  return { createdFolders: [], graphChanged: false, graphAppliedLive: false, problems: [] };
}

/** A multi-line summary suitable for a notice. */
export function formatSetupReport(report: SetupReport, strings: Strings): string {
  const s = strings.setup;
  const lines: string[] = [];
  const created = Array.isArray(report?.createdFolders) ? report.createdFolders : [];
  const problems = Array.isArray(report?.problems) ? report.problems : [];

  lines.push(created.length > 0 ? s.foldersCreated(created) : s.foldersAlreadyThere);

  if (report?.graphChanged) {
    lines.push(s.graphChanged);
    if (!report.graphAppliedLive) {
      // The file is right but the running instance still holds the old groups,
      // and would write them back over ours when Obsidian exits.
      lines.push(s.graphNeedsRestart);
    }
  } else {
    lines.push(s.graphUnchanged);
  }

  if (problems.length > 0) {
    lines.push(s.problems(problems));
  }

  return lines.join("\n");
}
