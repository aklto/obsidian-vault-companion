import { describe, expect, it } from "vitest";
import type { App } from "obsidian";
import { MAINTAINED_COLOR_GROUPS } from "../src/core/graph-config";
import { REQUIRED_FOLDERS, setUpVault } from "../src/obsidian/setup-vault";
import { FakeApp } from "./stubs/fake-app";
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
    const report = await setUpVault(app as unknown as App);
    expect(report.createdFolders).toEqual([...REQUIRED_FOLDERS]);
  });

  it("leaves folders that already exist alone", async () => {
    const app = new FakeApp();
    for (const folder of REQUIRED_FOLDERS) {
      app.folders.set(folder, new TFolder(folder));
    }
    const report = await setUpVault(app as unknown as App);
    expect(report.createdFolders).toEqual([]);
    expect(app.createdFolders).toEqual([]);
  });

  it("reports a folder name that is taken by a file instead of overwriting it", async () => {
    const app = new FakeApp([{ path: "Inbox" }]);
    const report = await setUpVault(app as unknown as App);
    expect(report.problems.join(" ")).toContain("Inbox");
    expect(report.createdFolders).toEqual(["Concepts"]);
  });

  it("writes the colour groups into graph.json", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, existingGraphJson);

    const report = await setUpVault(app as unknown as App);
    expect(report.graphChanged).toBe(true);

    const written = JSON.parse(app.diskFiles.get(GRAPH_PATH) as string);
    expect(written.colorGroups).toEqual(MAINTAINED_COLOR_GROUPS);
  });

  it("keeps every other graph setting untouched", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, existingGraphJson);
    await setUpVault(app as unknown as App);

    const written = JSON.parse(app.diskFiles.get(GRAPH_PATH) as string);
    expect(written.scale).toBe(1.9);
    expect(written["collapse-filter"]).toBe(true);
    expect(written.search).toBe("");
  });

  it("is idempotent: a second run changes nothing and writes nothing", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, existingGraphJson);

    await setUpVault(app as unknown as App);
    const writesAfterFirst = app.writes.length;
    const contentAfterFirst = app.diskFiles.get(GRAPH_PATH);

    const second = await setUpVault(app as unknown as App);
    expect(second.graphChanged).toBe(false);
    expect(second.createdFolders).toEqual([]);
    expect(second.problems).toEqual([]);
    expect(app.writes.length).toBe(writesAfterFirst);
    expect(app.diskFiles.get(GRAPH_PATH)).toBe(contentAfterFirst);
  });

  it("creates graph.json when the vault has none", async () => {
    const app = new FakeApp();
    const report = await setUpVault(app as unknown as App);
    expect(report.graphChanged).toBe(true);
    const written = JSON.parse(app.diskFiles.get(GRAPH_PATH) as string);
    expect(written.colorGroups).toHaveLength(3);
  });

  it("replaces a graph.json that is not valid JSON, and says so", async () => {
    const app = new FakeApp();
    app.diskFiles.set(GRAPH_PATH, "{ not json");
    const report = await setUpVault(app as unknown as App);
    expect(report.graphChanged).toBe(true);
    expect(report.problems.join(" ")).toContain("graph.json");
    expect(JSON.parse(app.diskFiles.get(GRAPH_PATH) as string).colorGroups).toHaveLength(3);
  });

  it("reports, rather than throws, when graph.json cannot be written", async () => {
    const app = new FakeApp();
    app.vault.adapter.write = async () => {
      throw new Error("EACCES");
    };
    const report = await setUpVault(app as unknown as App);
    expect(report.graphChanged).toBe(false);
    expect(report.problems.join(" ")).toContain("EACCES");
  });

  it("notes that the running graph plugin was not reachable", async () => {
    const app = new FakeApp();
    const report = await setUpVault(app as unknown as App);
    expect(report.graphAppliedLive).toBe(false);
  });

  it("hands the groups to the running graph plugin when it is reachable", async () => {
    const app = new FakeApp();
    const options: Record<string, unknown> = { colorGroups: [] };
    let saved = 0;
    (app as unknown as Record<string, unknown>).internalPlugins = {
      getPluginById: (id: string) =>
        id === "graph"
          ? {
              instance: {
                options,
                saveOptions: () => {
                  saved += 1;
                },
              },
            }
          : null,
    };

    const report = await setUpVault(app as unknown as App);
    expect(report.graphAppliedLive).toBe(true);
    expect(options.colorGroups).toEqual(MAINTAINED_COLOR_GROUPS);
    expect(saved).toBe(1);
  });
});
