import { describe, expect, it } from "vitest";
import { findIsolatedNotes } from "../src/core/links";

describe("findIsolatedNotes", () => {
  it("finds the note that neither links out nor is linked to", () => {
    const paths = ["a.md", "b.md", "lonely.md"];
    const outbound = { "a.md": ["b.md"], "b.md": [], "lonely.md": [] };
    expect(findIsolatedNotes(paths, outbound)).toEqual(["lonely.md"]);
  });

  it("does not call a note isolated when something links to it", () => {
    const paths = ["a.md", "target.md"];
    const outbound = { "a.md": ["target.md"] };
    expect(findIsolatedNotes(paths, outbound)).toEqual([]);
  });

  it("counts an unresolved outbound link as a link", () => {
    const paths = ["a.md"];
    const outbound = { "a.md": ["Does not exist yet"] };
    expect(findIsolatedNotes(paths, outbound)).toEqual([]);
  });

  it("ignores self-links in both directions", () => {
    const paths = ["self.md"];
    const outbound = { "self.md": ["self.md"] };
    expect(findIsolatedNotes(paths, outbound)).toEqual(["self.md"]);
  });

  it("treats a note missing from the link map as having no outbound links", () => {
    expect(findIsolatedNotes(["orphan.md"], {})).toEqual(["orphan.md"]);
  });

  it("sorts the result by path", () => {
    const paths = ["z.md", "a.md", "Concepts/m.md"];
    expect(findIsolatedNotes(paths, {})).toEqual(["Concepts/m.md", "a.md", "z.md"]);
  });

  it("only reports notes from the universe it was given", () => {
    const outbound = { "outside.md": ["outside.md"] };
    expect(findIsolatedNotes(["inside.md"], outbound)).toEqual(["inside.md"]);
  });

  it("survives broken input", () => {
    expect(findIsolatedNotes(undefined as never, {})).toEqual([]);
    expect(findIsolatedNotes(["a.md"], null as never)).toEqual(["a.md"]);
    expect(findIsolatedNotes(["a.md"], { "a.md": "b.md" } as never)).toEqual(["a.md"]);
    expect(findIsolatedNotes(["a.md"], { "a.md": [null, 7] } as never)).toEqual(["a.md"]);
  });
});
