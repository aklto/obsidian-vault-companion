import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  bumpedFiles,
  releaseNotes,
  releaseProblems,
  type Manifest,
  type PackageJson,
  type Versions,
} from "../scripts/release-lib.mjs";

const CHANGELOG = `# Changelog

## 1.0.10 — 2027-01-02

- Ten.

## 1.0.1

- One.
- Another line.

## 1.0.0 — 2026-12-09

First release.

## 0.9.0

`;

interface ReleaseInput {
  tag: string;
  manifest: Manifest;
  pkg: PackageJson;
  versions: Versions;
  changelog: string;
}

// Typed explicitly: the tests below replace fields with values of a different
// shape (a versions map missing an entry), which an inferred literal type
// would reject at compile time.
const clean = (): ReleaseInput => ({
  tag: "1.0.1",
  manifest: { id: "vault-companion", version: "1.0.1", minAppVersion: "1.11.0" },
  pkg: { name: "obsidian-vault-companion", version: "1.0.1" },
  versions: { "1.0.0": "1.11.0", "1.0.1": "1.11.0" },
  changelog: CHANGELOG,
});

describe("releaseNotes", () => {
  it("returns the body of the section, without its heading", () => {
    expect(releaseNotes(CHANGELOG, "1.0.1")).toBe("- One.\n- Another line.");
  });

  it("accepts a date after the version in the heading", () => {
    expect(releaseNotes(CHANGELOG, "1.0.0")).toBe("First release.");
  });

  it("does not mistake one version for a longer one that starts the same", () => {
    expect(releaseNotes(CHANGELOG, "1.0.1")).not.toContain("Ten.");
    expect(releaseNotes(CHANGELOG, "1.0.10")).toBe("- Ten.");
  });

  it("returns null for a missing or empty section", () => {
    expect(releaseNotes(CHANGELOG, "2.0.0")).toBeNull();
    expect(releaseNotes(CHANGELOG, "0.9.0")).toBeNull();
  });

  it("treats the dots in a version literally", () => {
    expect(releaseNotes("## 1x0x1\n\n- Wrong.\n", "1.0.1")).toBeNull();
  });
});

describe("releaseProblems", () => {
  it("finds nothing wrong when everything agrees", () => {
    expect(releaseProblems(clean())).toEqual([]);
  });

  it("rejects a tag with a v prefix, which Obsidian's catalogue does not accept", () => {
    expect(releaseProblems({ ...clean(), tag: "v1.0.1" }).join("\n")).toContain("v1.0.1");
  });

  it("catches a manifest that was not bumped", () => {
    const input = clean();
    input.manifest.version = "1.0.0";
    expect(releaseProblems(input).join("\n")).toContain("manifest.json");
  });

  it("catches a package.json that was not bumped", () => {
    const input = clean();
    input.pkg.version = "1.0.0";
    expect(releaseProblems(input).join("\n")).toContain("package.json");
  });

  it("catches a version missing from versions.json", () => {
    const input = clean();
    input.versions = { "1.0.0": "1.11.0" };
    expect(releaseProblems(input).join("\n")).toContain("versions.json");
  });

  it("catches versions.json disagreeing with the manifest's minimum app version", () => {
    const input = clean();
    input.versions = { ...input.versions, "1.0.1": "1.10.0" };
    expect(releaseProblems(input).join("\n")).toContain("versions.json");
  });

  it("refuses to release without changelog notes", () => {
    expect(releaseProblems({ ...clean(), changelog: "# Changelog\n" }).join("\n")).toContain(
      "CHANGELOG.md",
    );
  });
});

describe("bumpedFiles", () => {
  it("moves the manifest to the new version and records its minimum app version", () => {
    const manifest = { id: "vault-companion", version: "1.0.0", minAppVersion: "1.11.0" };
    const versions = { "1.0.0": "1.11.0" };
    const next = bumpedFiles(manifest, versions, "1.1.0");
    expect(next.manifest).toEqual({ ...manifest, version: "1.1.0" });
    expect(next.versions).toEqual({ "1.0.0": "1.11.0", "1.1.0": "1.11.0" });
  });

  it("leaves its inputs untouched", () => {
    const manifest = { id: "vault-companion", version: "1.0.0", minAppVersion: "1.11.0" };
    const versions = { "1.0.0": "1.11.0" };
    bumpedFiles(manifest, versions, "1.1.0");
    expect(manifest.version).toBe("1.0.0");
    expect(versions).toEqual({ "1.0.0": "1.11.0" });
  });
});

describe("this repository", () => {
  // The repository must be releasable at its current version at all times, so a
  // tag is never the first place a mismatch shows up.
  it("is ready to release the version its manifest declares", () => {
    const read = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
    const manifest = JSON.parse(read("manifest.json"));
    expect(
      releaseProblems({
        tag: manifest.version,
        manifest,
        pkg: JSON.parse(read("package.json")),
        versions: JSON.parse(read("versions.json")),
        changelog: read("CHANGELOG.md"),
      }),
    ).toEqual([]);
  });
});
