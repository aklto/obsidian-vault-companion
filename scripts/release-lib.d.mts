export interface Manifest {
  version: string;
  minAppVersion: string;
  [key: string]: unknown;
}

export interface PackageJson {
  version: string;
  [key: string]: unknown;
}

export type Versions = Record<string, string>;

export function releaseNotes(changelog: string, version: string): string | null;

export function releaseProblems(input: {
  tag: string;
  manifest: Manifest;
  pkg: PackageJson;
  versions: Versions;
  changelog: string;
}): string[];

export function bumpedFiles(
  manifest: Manifest,
  versions: Versions,
  version: string,
): { manifest: Manifest; versions: Versions };
