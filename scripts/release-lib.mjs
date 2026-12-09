/**
 * Release bookkeeping, kept free of I/O so it can be tested.
 *
 * Obsidian finds a plugin's files by the release tag, checks the tag against
 * `manifest.json`, and uses `versions.json` to offer an older build to users of
 * an older app. If any of these disagree, the release looks fine on GitHub and
 * fails on someone's machine, so the release workflow refuses to publish until
 * they agree.
 */

const VERSION = /^\d+\.\d+\.\d+$/;

/**
 * The changelog section for `version`, without its heading.
 *
 * A section starts at a level-two heading whose first word is the version and
 * ends at the next level-two heading. Returns null when there is no such
 * section or it is empty.
 */
export function releaseNotes(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const heading = new RegExp(`^##\\s+${escaped}(\\s|$)`);
  const start = lines.findIndex((line) => heading.test(line));
  if (start === -1) {
    return null;
  }
  let end = lines.findIndex((line, index) => index > start && /^##\s/.test(line));
  if (end === -1) {
    end = lines.length;
  }
  const body = lines
    .slice(start + 1, end)
    .join("\n")
    .trim();
  return body === "" ? null : body;
}

/** Everything that must agree before `tag` may be published. Empty means go. */
export function releaseProblems({ tag, manifest, pkg, versions, changelog }) {
  const problems = [];
  if (!VERSION.test(tag)) {
    problems.push(`tag "${tag}" is not X.Y.Z; Obsidian expects the bare version, no "v"`);
  }
  if (manifest.version !== tag) {
    problems.push(`manifest.json says ${manifest.version}, the tag says ${tag}`);
  }
  if (pkg.version !== tag) {
    problems.push(`package.json says ${pkg.version}, the tag says ${tag}`);
  }
  if (versions[tag] !== manifest.minAppVersion) {
    problems.push(
      `versions.json maps ${tag} to ${versions[tag] ?? "nothing"}, ` +
        `manifest.json requires Obsidian ${manifest.minAppVersion}`,
    );
  }
  if (releaseNotes(changelog, tag) === null) {
    problems.push(`CHANGELOG.md has no notes for ${tag}`);
  }
  return problems;
}

/** `manifest.json` and `versions.json` as they should be once the version is `version`. */
export function bumpedFiles(manifest, versions, version) {
  return {
    manifest: { ...manifest, version },
    versions: { ...versions, [version]: manifest.minAppVersion },
  };
}
