#!/usr/bin/env node
/**
 * The release workflow's two questions, answered from the repository's files:
 *
 *   node scripts/release.mjs check <version>   exits non-zero and says why if
 *                                               <version> cannot be released
 *   node scripts/release.mjs notes <version>   prints that version's changelog
 */

import { readFileSync } from "node:fs";
import { releaseNotes, releaseProblems } from "./release-lib.mjs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

const [command, version] = process.argv.slice(2);
if (!version || (command !== "check" && command !== "notes")) {
  console.error("usage: node scripts/release.mjs check|notes <version>");
  process.exit(2);
}

const changelog = read("CHANGELOG.md");

if (command === "check") {
  const problems = releaseProblems({
    tag: version,
    manifest: JSON.parse(read("manifest.json")),
    pkg: JSON.parse(read("package.json")),
    versions: JSON.parse(read("versions.json")),
    changelog,
  });
  for (const problem of problems) {
    console.error(`- ${problem}`);
  }
  process.exit(problems.length === 0 ? 0 : 1);
}

const notes = releaseNotes(changelog, version);
if (notes === null) {
  console.error(`CHANGELOG.md has no notes for ${version}`);
  process.exit(1);
}
process.stdout.write(`${notes}\n`);
