import { describe, expect, it } from "vitest";
import type { App } from "obsidian";
import { MAINTAINED_COLOR_GROUPS } from "../src/core/graph-config";
import { REQUIRED_FOLDERS, setUpVault } from "../src/obsidian/setup-vault";
import { stringsFor } from "../src/strings";
import { FakeApp, createGraphNodeClass } from "./stubs/fake-app";
import { TFolder } from "./stubs/obsidian";

const GRAPH_PATH = ".obsidian/graph.json";

/** The shape Obsidian writes, with keys the plugin must not disturb. */
const existingGraphJson = JSON.stringify(
  {
    "collapse-filter": true,
    search: "",
    showOrphans: true,
    scale: 1.9,
  },
  null,
  2,
);

describe("setUpVault", () => {
  it("creates the folders the vault expects", async () => {
    const app = new FakeApp();
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.createdFolders).toEqual([...REQUIRED_FOLDERS]);
  });

  it("leaves folders that already exist alone", async () => {
    const app = new FakeApp();
    for (const folder of REQUIRED_FOLDERS) {
      app.folders.set(folder, new TFolder(folder));
    }
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.createdFolders).toEqual([]);
    expect(app.createdFolders).toEqual([]);
  });

  it("reports a folder name that is taken by a file instead of overwriting it", async () => {
    const app = new FakeApp([{ path: "Inbox" }]);
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.problems.join(" ")).toContain("Inbox");
    expect(report.createdFolders).toEqual(["Concepts"]);
  });

  it("words a problem in the language it is given", async () => {
    const app = new FakeApp([{ path: "Inbox" }]);
    const en = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(en.problems.join(" ")).toContain("Inbox is taken by a file");

    const otherApp = new FakeApp([{ path: "Inbox" }]);
    const ru = await setUpVault(otherApp as unknown as App, stringsFor("ru"));
    expect(ru.problems.join(" ")).toContain("Inbox занято файлом");
  });

  it("writes the colour groups into graph.json", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, existingGraphJson);

    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.graphChanged).toBe(true);

    const written = JSON.parse(app.diskFiles.get(GRAPH_PATH) as string);
    expect(written.colorGroups).toEqual(MAINTAINED_COLOR_GROUPS);
  });

  it("keeps every other graph setting untouched", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, existingGraphJson);
    await setUpVault(app as unknown as App, stringsFor("en"));

    const written = JSON.parse(app.diskFiles.get(GRAPH_PATH) as string);
    expect(written.scale).toBe(1.9);
    expect(written["collapse-filter"]).toBe(true);
    expect(written.search).toBe("");
  });

  it("is idempotent: a second run changes nothing and writes nothing", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, existingGraphJson);

    await setUpVault(app as unknown as App, stringsFor("en"));
    const writesAfterFirst = app.writes.length;
    const contentAfterFirst = app.diskFiles.get(GRAPH_PATH);

    const second = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(second.graphChanged).toBe(false);
    expect(second.createdFolders).toEqual([]);
    expect(second.problems).toEqual([]);
    expect(app.writes.length).toBe(writesAfterFirst);
    expect(app.diskFiles.get(GRAPH_PATH)).toBe(contentAfterFirst);
  });

  it("creates graph.json when the vault has none", async () => {
    const app = new FakeApp();
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.graphChanged).toBe(true);
    const written = JSON.parse(app.diskFiles.get(GRAPH_PATH) as string);
    expect(written.colorGroups).toHaveLength(3);
  });

  it("replaces a graph.json that is not valid JSON, and says so", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, "{ not json");
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.graphChanged).toBe(true);
    expect(report.problems.join(" ")).toContain("graph.json");
    expect(JSON.parse(app.diskFiles.get(GRAPH_PATH) as string).colorGroups).toHaveLength(3);
  });

  it("reports, rather than throws, when graph.json cannot be written", async () => {
    const app = new FakeApp();
    app.vault.adapter.write = async () => {
      throw new Error("EACCES");
    };
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.graphChanged).toBe(false);
    expect(report.problems.join(" ")).toContain("EACCES");
  });

  it("notes that the running graph plugin was not reachable", async () => {
    const app = new FakeApp();
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.graphAppliedLive).toBe(false);
  });

  it("hands the groups to the running graph plugin when it is reachable", async () => {
    const app = new FakeApp().withGraphPlugin();
    const report = await setUpVault(app as unknown as App, stringsFor("en"));

    expect(report.graphAppliedLive).toBe(true);
    expect(app.graphPluginOptions?.colorGroups).toEqual(MAINTAINED_COLOR_GROUPS);
    expect(app.liveGraphCalls).toContain("save");
  });

  it("brings an open graph view up to date, not only the file", async () => {
    // An open graph holds its own copy of the options and writes it back over
    // the plugin's, so leaving it stale would undo the whole command.
    const Node = createGraphNodeClass();
    const app = new FakeApp().withGraph([new Node("a.md")]).withGraphPlugin();

    await setUpVault(app as unknown as App, stringsFor("en"));

    expect(app.engineOptions).toHaveLength(1);
    expect(app.engineOptions[0].colorGroups).toEqual(MAINTAINED_COLOR_GROUPS);
    expect(app.graphEngine?.options.colorGroups).toEqual(MAINTAINED_COLOR_GROUPS);
  });

  it("hands the view only the colour groups, leaving its other settings alone", async () => {
    const Node = createGraphNodeClass();
    const app = new FakeApp().withGraph([new Node("a.md")]).withGraphPlugin();

    await setUpVault(app as unknown as App, stringsFor("en"));

    expect(Object.keys(app.engineOptions[0])).toEqual(["colorGroups"]);
    expect(app.graphEngine?.options.scale).toBe(1.9);
    expect(app.graphEngine?.options.showOrphans).toBe(true);
  });

  it("updates the open view before saving the plugin's copy", async () => {
    const Node = createGraphNodeClass();
    const app = new FakeApp().withGraph([new Node("a.md")]).withGraphPlugin();

    await setUpVault(app as unknown as App, stringsFor("en"));

    expect(app.liveGraphCalls).toEqual(["engine", "save"]);
  });

  it("succeeds with no graph open at all", async () => {
    const app = new FakeApp().withGraphPlugin();
    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.graphAppliedLive).toBe(true);
    expect(app.engineOptions).toEqual([]);
  });

  it("still reaches the plugin when an open graph has no data engine", async () => {
    const Node = createGraphNodeClass();
    const app = new FakeApp()
      .withGraph([new Node("a.md")], "graph", false)
      .withGraphPlugin();

    const report = await setUpVault(app as unknown as App, stringsFor("en"));

    expect(report.graphAppliedLive).toBe(true);
    expect(app.engineOptions).toEqual([]);
  });

  it("reports failure, not a throw, when the data engine itself breaks", async () => {
    const Node = createGraphNodeClass();
    const app = new FakeApp().withGraph([new Node("a.md")]).withGraphPlugin();
    app.graphEngine!.setOptions = () => {
      throw new Error("boom");
    };

    const report = await setUpVault(app as unknown as App, stringsFor("en"));
    expect(report.graphAppliedLive).toBe(true);
  });
});
