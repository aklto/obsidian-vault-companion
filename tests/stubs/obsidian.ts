/**
 * A stand-in for the `obsidian` module, covering only what this plugin imports.
 *
 * It exists so the Obsidian-facing classes can be driven in a test: the risky
 * part of this plugin is how it patches the explorer, the tab headers and the
 * graph, and that logic is worth testing even though the app itself cannot be
 * loaded here. The shapes it mimics were read off a running Obsidian 1.11.x.
 */

export class TAbstractFile {
  constructor(public path: string) {}
}

export class TFile extends TAbstractFile {
  constructor(
    path: string,
    public basename: string,
    public extension: string,
  ) {
    super(path);
  }
}

export class TFolder extends TAbstractFile {}

export class MarkdownView {
  file: TFile | null = null;
}

export class ItemView {}

export class Notice {
  constructor(public message: string) {}
}

export class Plugin {}

export const Keymap = {
  isModEvent: () => false,
};

export function normalizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");
}

/**
 * Runs the callback straight away instead of waiting, so a test never has to
 * sleep. The debounce only exists to batch bursts of events; batching is not
 * what the tests are checking.
 */
export function debounce<T extends (...args: never[]) => unknown>(fn: T): T {
  return fn;
}
