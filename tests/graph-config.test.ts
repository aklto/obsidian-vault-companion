import { describe, expect, it } from "vitest";
import {
  MAINTAINED_COLOR_GROUPS,
  isColorGroup,
  withColorGroups,
} from "../src/core/graph-config";

/** The shape Obsidian itself writes, trimmed to the keys that matter here. */
const existingConfig = {
  "collapse-filter": true,
  search: "",
  showOrphans: true,
  scale: 1.9,
};

describe("withColorGroups", () => {
  it("adds every maintained group, in order, to a config that has none", () => {
    const result = withColorGroups(existingConfig);
    expect(result.changed).toBe(true);
    expect(result.colorGroups).toEqual([
      { query: "path:Concepts", color: { a: 1, rgb: 15251548 } },
      { query: "[tg_message_id]", color: { a: 1, rgb: 7317724 } },
      { query: "-[tg_message_id] -path:Concepts", color: { a: 1, rgb: 8831082 } },
    ]);
  });

  it("keeps every other key of the config untouched", () => {
    const result = withColorGroups(existingConfig);
    expect(result.config["collapse-filter"]).toBe(true);
    expect(result.config.scale).toBe(1.9);
    expect(result.config.showOrphans).toBe(true);
  });

  it("does not modify the config it was given", () => {
    const input = { ...existingConfig } as Record<string, unknown>;
    withColorGroups(input);
    expect(input.colorGroups).toBeUndefined();
  });

  it("reports no change when run on its own output, so the command is idempotent", () => {
    const first = withColorGroups(existingConfig);
    const second = withColorGroups(first.config);
    expect(second.changed).toBe(false);
    expect(second.colorGroups).toEqual(first.colorGroups);
  });

  it("corrects the colour of a maintained group without moving it", () => {
    const config = {
      colorGroups: [
        { query: "[tg_message_id]", color: { a: 1, rgb: 0xff0000 } },
        { query: "path:Concepts", color: { a: 1, rgb: 15251548 } },
      ],
    };
    const result = withColorGroups(config);
    expect(result.changed).toBe(true);
    expect(result.colorGroups[0]).toEqual({
      query: "[tg_message_id]",
      color: { a: 1, rgb: 7317724 },
    });
    expect(result.colorGroups[1].query).toBe("path:Concepts");
    expect(result.colorGroups[2].query).toBe("-[tg_message_id] -path:Concepts");
  });

  it("leaves a group the plugin does not maintain exactly where it is", () => {
    const mine = { query: "tag:#important", color: { a: 1, rgb: 0x123456 } };
    const result = withColorGroups({ colorGroups: [mine] });
    expect(result.colorGroups[0]).toEqual(mine);
    expect(result.colorGroups).toHaveLength(4);
  });

  it("drops entries Obsidian could not read", () => {
    const result = withColorGroups({
      colorGroups: [
        { query: "", color: { a: 1, rgb: 1 } },
        { query: "tag:#ok", color: { a: 2, rgb: 1 } },
        { query: "tag:#ok2", color: { a: 1, rgb: 0x1000000 } },
        { query: "tag:#ok3", color: { a: 1, rgb: 1.5 } },
        { query: "tag:#ok4" },
        "nonsense",
        null,
      ],
    });
    expect(result.changed).toBe(true);
    expect(result.colorGroups.map((g) => g.query)).toEqual(
      MAINTAINED_COLOR_GROUPS.map((g) => g.query),
    );
  });

  it("starts from scratch when the config is not an object", () => {
    for (const broken of [null, undefined, "{}", 7, []]) {
      const result = withColorGroups(broken);
      expect(result.changed).toBe(true);
      expect(result.colorGroups).toHaveLength(3);
    }
  });

  it("replaces a colorGroups key that is not a list", () => {
    const result = withColorGroups({ colorGroups: "amber" });
    expect(result.changed).toBe(true);
    expect(result.colorGroups).toHaveLength(3);
  });

  it("merges only the groups it was asked for", () => {
    const desired = [{ query: "tag:#one", color: { a: 1, rgb: 0x010203 } }];
    const result = withColorGroups({}, desired);
    expect(result.colorGroups).toEqual(desired);
  });
});

describe("isColorGroup", () => {
  it("accepts what Obsidian writes", () => {
    expect(isColorGroup({ query: "path:Concepts", color: { a: 1, rgb: 15251548 } })).toBe(true);
  });

  it("rejects malformed entries", () => {
    expect(isColorGroup({ query: "x" })).toBe(false);
    expect(isColorGroup({ query: "x", color: { a: 1 } })).toBe(false);
    expect(isColorGroup({ query: "x", color: { a: 1, rgb: -1 } })).toBe(false);
    expect(isColorGroup({ color: { a: 1, rgb: 1 } })).toBe(false);
    expect(isColorGroup(null)).toBe(false);
  });
});
