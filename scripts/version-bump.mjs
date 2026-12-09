/**
 * Run by `npm version` after it has changed package.json: brings manifest.json
 * and versions.json to the same version, so the three can never be bumped
 * separately.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { bumpedFiles } from "./release-lib.mjs";

const version = process.env.npm_package_version;
if (!version) {
  console.error("run this through `npm version <version>`, which sets npm_package_version");
  process.exit(1);
}

const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const versions = JSON.parse(readFileSync("versions.json", "utf8"));
const next = bumpedFiles(manifest, versions, version);

writeFileSync("manifest.json", `${JSON.stringify(next.manifest, null, 2)}\n`);
writeFileSync("versions.json", `${JSON.stringify(next.versions, null, 2)}\n`);
