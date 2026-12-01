import { describe, expect, it } from "vitest";
import { selectRecentNotes } from "../src/core/recent";

const notes = [
  { path: "Inbox/b.md", created: "2026-12-01T10:00:00Z" },
  { path: "Inbox/c.md", created: "2026-12-01T12:00:00Z" },
  { path: "Inbox/a.md", created: "2026-11-30T23:59:59Z" },
];

describe("selectRecentNotes", () => {
  it("returns the newest first", () => {
    expect(selectRecentNotes(notes, 10).map((n) => n.path)).toEqual([
      "Inbox/c.md",
      "Inbox/b.md",
      "Inbox/a.md",
    ]);
  });

  it("keeps at most the requested number", () => {
    expect(selectRecentNotes(notes, 2).map((n) => n.path)).toEqual([
      "Inbox/c.md",
      "Inbox/b.md",
    ]);
  });

  it("drops notes whose created property is missing or unreadable", () => {
    const mixed = [
      ...notes,
      { path: "Hand written.md" },
      { path: "Broken.md", created: "вчера" },
      { path: "Null.md", created: null },
    ];
    expect(selectRecentNotes(mixed, 10).map((n) => n.path)).toEqual([
      "Inbox/c.md",
      "Inbox/b.md",
      "Inbox/a.md",
    ]);
  });

  it("breaks ties by path so the result never depends on input order", () => {
    const sameInstant = [
      { path: "Inbox/z.md", created: "2026-12-01T10:00:00Z" },
      { path: "Inbox/a.md", created: "2026-12-01T10:00:00Z" },
      { path: "Inbox/m.md", created: "2026-12-01T10:00:00Z" },
    ];
    expect(selectRecentNotes(sameInstant, 10).map((n) => n.path)).toEqual([
      "Inbox/a.md",
      "Inbox/m.md",
      "Inbox/z.md",
    ]);
    expect(selectRecentNotes(sameInstant.slice().reverse(), 10).map((n) => n.path)).toEqual([
      "Inbox/a.md",
      "Inbox/m.md",
      "Inbox/z.md",
    ]);
  });

  it("does not mutate its input", () => {
    const input = notes.slice();
    selectRecentNotes(input, 10);
    expect(input.map((n) => n.path)).toEqual(["Inbox/b.md", "Inbox/c.md", "Inbox/a.md"]);
  });

  it("returns nothing for a limit that asks for nothing", () => {
    expect(selectRecentNotes(notes, 0)).toEqual([]);
    expect(selectRecentNotes(notes, -5)).toEqual([]);
    expect(selectRecentNotes(notes, Number.NaN)).toEqual([]);
  });

  it("survives broken input", () => {
    expect(selectRecentNotes(undefined as never, 10)).toEqual([]);
    expect(
      selectRecentNotes([null, undefined, { created: "2026-12-01" }] as never, 10),
    ).toEqual([]);
  });
});
