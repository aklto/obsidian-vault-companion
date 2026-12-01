import { describe, expect, it } from "vitest";
import { buildDashboard, type VaultSnapshot } from "../src/core/dashboard";

/** A vault shaped like the one this plugin was written for. */
const snapshot: VaultSnapshot = {
  notes: [
    {
      path: "Inbox/2026-12-01 1856 ya-lyublyu-sosiski.md",
      basename: "2026-12-01 1856 ya-lyublyu-sosiski",
      frontmatter: {
        title: "Люблю сосиски",
        created: "2026-12-01T18:56:28.283246+04:00",
        tg_message_id: 30,
      },
    },
    {
      path: "Inbox/2026-12-01 1856 ya-hochu-sosisok-zavtra.md",
      basename: "2026-12-01 1856 ya-hochu-sosisok-zavtra",
      frontmatter: {
        title: "Хочу сосисок завтра",
        created: "2026-12-01T18:56:40.000000+04:00",
        tg_message_id: 31,
      },
    },
    {
      path: "Concepts/Сосиски.md",
      basename: "Сосиски",
      frontmatter: { title: "Сосиски" },
    },
    {
      path: "Concepts/Автоматизация.md",
      basename: "Автоматизация",
      frontmatter: { title: "Автоматизация" },
    },
    // A hand-written note: no frontmatter at all, and nothing links to it.
    { path: "Journal/Прогулка.md", basename: "Прогулка" },
  ],
  outbound: {
    "Inbox/2026-12-01 1856 ya-lyublyu-sosiski.md": [
      "Inbox/2026-12-01 1856 ya-hochu-sosisok-zavtra.md",
      "Concepts/Сосиски.md",
    ],
    "Inbox/2026-12-01 1856 ya-hochu-sosisok-zavtra.md": [],
    "Concepts/Сосиски.md": [],
    "Concepts/Автоматизация.md": [],
    "Journal/Прогулка.md": [],
  },
};

describe("buildDashboard", () => {
  it("lists the most recent notes newest first, by their frontmatter title", () => {
    const data = buildDashboard(snapshot);
    expect(data.recent.map((n) => n.title)).toEqual([
      "Хочу сосисок завтра",
      "Люблю сосиски",
    ]);
  });

  it("honours the recency limit", () => {
    expect(buildDashboard(snapshot, { recentLimit: 1 }).recent).toHaveLength(1);
  });

  it("lists every note under the concepts folder, by title", () => {
    const data = buildDashboard(snapshot);
    expect(data.concepts.map((n) => n.path)).toEqual([
      "Concepts/Автоматизация.md",
      "Concepts/Сосиски.md",
    ]);
  });

  it("can be pointed at another concepts folder", () => {
    const data = buildDashboard(snapshot, { conceptsFolder: "Journal" });
    expect(data.concepts.map((n) => n.title)).toEqual(["Прогулка"]);
  });

  it("finds the notes with no links in either direction", () => {
    const data = buildDashboard(snapshot);
    expect(data.isolated.map((n) => n.path)).toEqual([
      "Concepts/Автоматизация.md",
      "Journal/Прогулка.md",
    ]);
    expect(data.isolatedTotal).toBe(2);
  });

  it("caps the isolated list but still reports the total", () => {
    const data = buildDashboard(snapshot, { isolatedLimit: 1 });
    expect(data.isolated).toHaveLength(1);
    expect(data.isolatedTotal).toBe(2);
  });

  it("falls back to the file name for notes without a title", () => {
    const data = buildDashboard(snapshot);
    const handWritten = data.isolated.find((n) => n.path === "Journal/Прогулка.md");
    expect(handWritten?.title).toBe("Прогулка");
  });

  it("reports the parsed creation time alongside each note", () => {
    const data = buildDashboard(snapshot);
    expect(data.recent[0].createdAt).toBe(Date.UTC(2026, 11, 1, 14, 56, 40));
    expect(data.concepts[0].createdAt).toBeNull();
  });

  it("leaves out notes that have no readable creation time", () => {
    const data = buildDashboard(snapshot);
    expect(data.recent.map((n) => n.path)).not.toContain("Journal/Прогулка.md");
  });

  it("survives a broken snapshot", () => {
    const empty = { recent: [], concepts: [], isolated: [], isolatedTotal: 0 };
    expect(buildDashboard(undefined as never)).toEqual(empty);
    expect(buildDashboard({ notes: undefined, outbound: undefined } as never)).toEqual(empty);
    expect(
      buildDashboard({ notes: [null, { basename: "x" }], outbound: null } as never),
    ).toEqual(empty);
  });

  it("survives a note whose frontmatter is not an object", () => {
    const data = buildDashboard({
      notes: [{ path: "a.md", basename: "a", frontmatter: "title: x" as never }],
      outbound: {},
    });
    expect(data.isolated.map((n) => n.title)).toEqual(["a"]);
  });
});
