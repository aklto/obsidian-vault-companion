import { afterEach, describe, expect, it } from "vitest";
import { GraphTitles } from "../src/obsidian/graph-titles";
import { TitleResolver } from "../src/obsidian/title-resolver";
import { FakeApp, createGraphNodeClass } from "./stubs/fake-app";
import type { App } from "obsidian";

const NOTE = "Inbox/2026-12-01 1856 ya-lyublyu-sosiski.md";
const PLAIN = "Journal/Прогулка.md";

function setUp(nodeIds: string[] = [NOTE, PLAIN, "#тег"]) {
  const app = new FakeApp([
    { path: NOTE, frontmatter: { title: "Люблю сосиски" } },
    { path: PLAIN },
  ]);
  const Node = createGraphNodeClass();
  const nodes = nodeIds.map((id) => new Node(id));
  app.withGraph(nodes);
  const feature = new GraphTitles(
    app as unknown as App,
    new TitleResolver(app as unknown as App),
  );
  return { app, nodes, feature, Node };
}

describe("GraphTitles", () => {
  const started: GraphTitles[] = [];

  function track(feature: GraphTitles): GraphTitles {
    started.push(feature);
    return feature;
  }

  // A patch left in place would leak into the next test through the prototype.
  afterEach(() => {
    while (started.length > 0) {
      started.pop()?.stop();
    }
  });

  it("makes a node report its frontmatter title", () => {
    const { nodes, feature } = setUp();
    track(feature);
    feature.start();
    expect(nodes[0].getDisplayText()).toBe("Люблю сосиски");
  });

  it("leaves a note without a title reporting its file name", () => {
    const { nodes, feature } = setUp();
    track(feature);
    feature.start();
    expect(nodes[1].getDisplayText()).toBe(PLAIN);
  });

  it("leaves nodes that are not notes alone", () => {
    const { nodes, feature } = setUp();
    track(feature);
    feature.start();
    expect(nodes[2].getDisplayText()).toBe("#тег");
  });

  it("covers nodes created after the patch, since the prototype is patched", () => {
    const { feature, Node } = setUp();
    track(feature);
    feature.start();
    expect(new Node(NOTE).getDisplayText()).toBe("Люблю сосиски");
  });

  it("asks the graph to redraw once patched", () => {
    const { app, feature } = setUp();
    track(feature);
    feature.start();
    expect(app.redrawn.length).toBeGreaterThan(0);
  });

  it("restores the original label method when stopped", () => {
    const { nodes, feature } = setUp();
    track(feature);
    feature.start();
    feature.stop();
    expect(nodes[0].getDisplayText()).toBe(NOTE);
    expect(feature.isPatched()).toBe(false);
  });

  it("does not patch twice", () => {
    const { nodes, feature } = setUp();
    track(feature);
    feature.start();
    feature.onLayoutChange();
    feature.start();
    feature.stop();
    expect(nodes[0].getDisplayText()).toBe(NOTE);
  });

  it("only redraws for a note the open graph actually shows", () => {
    const { app, feature } = setUp([NOTE]);
    track(feature);
    feature.start();
    app.redrawn.length = 0;
    feature.refreshPath("Inbox/somewhere-else.md");
    expect(app.redrawn).toEqual([]);
    feature.refreshPath(NOTE);
    expect(app.redrawn).toEqual(["graph"]);
  });

  it("stays unpatched, and silent, when no graph is open", () => {
    const app = new FakeApp([{ path: NOTE, frontmatter: { title: "Люблю сосиски" } }]);
    const feature = track(
      new GraphTitles(app as unknown as App, new TitleResolver(app as unknown as App)),
    );
    feature.start();
    expect(feature.isPatched()).toBe(false);
    expect(() => {
      feature.refresh();
      feature.refreshPath(NOTE);
      feature.stop();
    }).not.toThrow();
  });

  it("gives up quietly when the nodes have no label method to patch", () => {
    const app = new FakeApp([{ path: NOTE, frontmatter: { title: "Люблю сосиски" } }]);
    app.leaves.graph = [{ view: { renderer: { nodes: [{ id: NOTE }] } } }];
    const feature = track(
      new GraphTitles(app as unknown as App, new TitleResolver(app as unknown as App)),
    );
    feature.start();
    expect(feature.isPatched()).toBe(false);
    feature.stop();
  });

  it("refuses to patch a prototype a second time, whatever order they stop in", () => {
    const { app, nodes, feature } = setUp([NOTE]);
    track(feature);
    const second = track(
      new GraphTitles(app as unknown as App, new TitleResolver(app as unknown as App)),
    );

    feature.start();
    second.start();
    expect(second.isPatched()).toBe(false);

    // Stopping out of order must still leave the prototype as it was found;
    // stacked wrappers could not guarantee that.
    feature.stop();
    second.stop();
    expect(nodes[0].getDisplayText()).toBe(NOTE);
  });

  it("works on the local graph too", () => {
    const app = new FakeApp([{ path: NOTE, frontmatter: { title: "Люблю сосиски" } }]);
    const Node = createGraphNodeClass();
    const node = new Node(NOTE);
    app.withGraph([node], "localgraph");
    const feature = track(
      new GraphTitles(app as unknown as App, new TitleResolver(app as unknown as App)),
    );
    feature.start();
    expect(node.getDisplayText()).toBe("Люблю сосиски");
    feature.stop();
    expect(node.getDisplayText()).toBe(NOTE);
  });
});
