import { beforeEach, describe, expect, it } from "vitest";
import { ExplorerTitles } from "../src/obsidian/explorer-titles";
import { TitleResolver } from "../src/obsidian/title-resolver";
import { FakeApp, FakeExplorerItem } from "./stubs/fake-app";
import type { App } from "obsidian";

const NOTE = "Inbox/2026-12-01 1856 ya-lyublyu-sosiski.md";
const PLAIN = "Journal/Прогулка.md";

function setUp() {
  const app = new FakeApp([
    { path: NOTE, frontmatter: { title: "Люблю сосиски" } },
    { path: PLAIN },
  ]);
  const titled = new FakeExplorerItem({ path: NOTE });
  const plain = new FakeExplorerItem({ path: PLAIN });
  app.withExplorer([titled, plain]);

  const feature = new ExplorerTitles(
    app as unknown as App,
    new TitleResolver(app as unknown as App),
  );
  return { app, titled, plain, feature };
}

describe("ExplorerTitles", () => {
  let fixture: ReturnType<typeof setUp>;

  beforeEach(() => {
    fixture = setUp();
  });

  it("prints the frontmatter title on the row", () => {
    fixture.feature.start();
    expect(fixture.titled.innerEl.textContent).toBe("Люблю сосиски");
  });

  it("leaves a note without a title showing its file name", () => {
    fixture.feature.start();
    expect(fixture.plain.innerEl.textContent).toBe("Прогулка");
  });

  it("re-applies the title when the explorer re-prints the row", () => {
    fixture.feature.start();
    // This is what Obsidian does on a re-sort or a file change.
    fixture.titled.updateTitle();
    expect(fixture.titled.innerEl.textContent).toBe("Люблю сосиски");
  });

  it("puts the file name back before the rename box opens", () => {
    fixture.feature.start();
    fixture.titled.startRename();
    expect(fixture.titled.renamedWith).toEqual(["2026-12-01 1856 ya-lyublyu-sosiski"]);
  });

  it("restores the row and leaves no own properties behind when stopped", () => {
    fixture.feature.start();
    fixture.feature.stop();
    expect(fixture.titled.innerEl.textContent).toBe("2026-12-01 1856 ya-lyublyu-sosiski");
    expect(Object.prototype.hasOwnProperty.call(fixture.titled, "updateTitle")).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(fixture.titled, "startRename")).toBe(false);
  });

  it("does not stack wrappers when started again or refreshed repeatedly", () => {
    let calls = 0;
    const item = fixture.titled;
    const original = item.updateTitle.bind(item);
    Object.getPrototypeOf(item).updateTitle = function (this: FakeExplorerItem) {
      calls += 1;
      original.call(this);
    };

    fixture.feature.start();
    fixture.feature.refresh();
    fixture.feature.refresh();
    calls = 0;
    item.updateTitle();
    expect(calls).toBe(1);
  });

  it("picks up a title that appears after the row was drawn", () => {
    fixture.feature.start();
    fixture.app.frontmatter.set(PLAIN, { title: "Прогулка у реки" });
    fixture.feature.refresh(PLAIN);
    expect(fixture.plain.innerEl.textContent).toBe("Прогулка у реки");
  });

  it("refreshing one path leaves the other rows alone", () => {
    // The other row must have a title of its own, otherwise there is nothing
    // for a too-wide refresh to overwrite and the test proves nothing.
    fixture.app.frontmatter.set(PLAIN, { title: "Прогулка у реки" });
    fixture.feature.start();
    fixture.plain.innerEl.textContent = "untouched";
    fixture.feature.refresh(NOTE);
    expect(fixture.plain.innerEl.textContent).toBe("untouched");
    fixture.feature.refresh(PLAIN);
    expect(fixture.plain.innerEl.textContent).toBe("Прогулка у реки");
  });

  it("does nothing at all when there is no explorer", () => {
    const app = new FakeApp([{ path: NOTE, frontmatter: { title: "Люблю сосиски" } }]);
    const feature = new ExplorerTitles(
      app as unknown as App,
      new TitleResolver(app as unknown as App),
    );
    expect(() => {
      feature.start();
      feature.refresh();
      feature.stop();
    }).not.toThrow();
  });

  it("survives an explorer whose rows have no methods to patch", () => {
    const app = new FakeApp([{ path: NOTE, frontmatter: { title: "Люблю сосиски" } }]);
    const bare = { file: { path: NOTE }, innerEl: { textContent: "" } };
    app.leaves["file-explorer"] = [{ view: { fileItems: { [NOTE]: bare } } }];
    const feature = new ExplorerTitles(
      app as unknown as App,
      new TitleResolver(app as unknown as App),
    );
    feature.start();
    // No updateTitle to wrap, but the title still lands.
    expect(bare.innerEl.textContent).toBe("Люблю сосиски");
    expect(() => feature.stop()).not.toThrow();
  });
});
