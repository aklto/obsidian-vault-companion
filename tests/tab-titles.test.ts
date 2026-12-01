import { describe, expect, it } from "vitest";
import type { App } from "obsidian";
import { TabTitles } from "../src/obsidian/tab-titles";
import { TitleResolver } from "../src/obsidian/title-resolver";
import { FakeApp } from "./stubs/fake-app";
// The stub is what the plugin's modules get at run time, so the instanceof
// check inside the feature only recognises this class.
import { MarkdownView } from "./stubs/obsidian";

const NOTE = "Inbox/2026-12-01 1856 ya-lyublyu-sosiski.md";
const BASENAME = "2026-12-01 1856 ya-lyublyu-sosiski";
const PLAIN = "Journal/Прогулка.md";

/** A tab, carrying the markdown view and the element the header prints into. */
function fakeLeaf(app: FakeApp, path: string | null) {
  const view = new MarkdownView();
  view.file = path === null ? null : (app.files.get(path) ?? null);
  return { view, tabHeaderInnerTitleEl: { textContent: path === null ? "" : path } };
}

function setUp() {
  const app = new FakeApp([
    { path: NOTE, frontmatter: { title: "Люблю сосиски" } },
    { path: PLAIN },
  ]);
  const titled = fakeLeaf(app, NOTE);
  const plain = fakeLeaf(app, PLAIN);
  titled.tabHeaderInnerTitleEl.textContent = BASENAME;
  plain.tabHeaderInnerTitleEl.textContent = "Прогулка";
  app.leaves.markdown = [titled, plain] as never;
  const feature = new TabTitles(
    app as unknown as App,
    new TitleResolver(app as unknown as App),
  );
  return { app, titled, plain, feature };
}

describe("TabTitles", () => {
  it("prints the frontmatter title on the tab", () => {
    const { titled, feature } = setUp();
    feature.start();
    expect(titled.tabHeaderInnerTitleEl.textContent).toBe("Люблю сосиски");
  });

  it("leaves a note without a title showing its file name", () => {
    const { plain, feature } = setUp();
    feature.start();
    expect(plain.tabHeaderInnerTitleEl.textContent).toBe("Прогулка");
  });

  it("puts the file name back when stopped", () => {
    const { titled, feature } = setUp();
    feature.start();
    feature.stop();
    expect(titled.tabHeaderInnerTitleEl.textContent).toBe(BASENAME);
  });

  it("does nothing after being stopped", () => {
    const { titled, feature } = setUp();
    feature.start();
    feature.stop();
    titled.tabHeaderInnerTitleEl.textContent = "untouched";
    feature.refresh();
    expect(titled.tabHeaderInnerTitleEl.textContent).toBe("untouched");
  });

  it("picks up a title that appears later", () => {
    const { app, plain, feature } = setUp();
    feature.start();
    app.frontmatter.set(PLAIN, { title: "Прогулка у реки" });
    feature.refresh();
    expect(plain.tabHeaderInnerTitleEl.textContent).toBe("Прогулка у реки");
  });

  it("ignores a tab holding no file, and a tab that is not a markdown view", () => {
    const { app, feature } = setUp();
    app.leaves.markdown = [
      fakeLeaf(app, null),
      { view: { file: app.files.get(NOTE) }, tabHeaderInnerTitleEl: { textContent: "x" } },
    ] as never;
    expect(() => {
      feature.start();
      feature.stop();
    }).not.toThrow();
  });

  it("survives a tab with no title element", () => {
    const { app, feature } = setUp();
    app.leaves.markdown = [{ view: fakeLeaf(app, NOTE).view }] as never;
    expect(() => {
      feature.start();
      feature.stop();
    }).not.toThrow();
  });
});
