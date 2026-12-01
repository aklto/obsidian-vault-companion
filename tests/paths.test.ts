import { describe, expect, it } from "vitest";
import { isUnderFolder } from "../src/core/paths";

describe("isUnderFolder", () => {
  it("matches a direct child", () => {
    expect(isUnderFolder("Concepts/idea.md", "Concepts")).toBe(true);
  });

  it("matches a note nested deeper", () => {
    expect(isUnderFolder("Concepts/sub/idea.md", "Concepts")).toBe(true);
  });

  it("does not match a sibling folder that starts with the same letters", () => {
    expect(isUnderFolder("Conceptsarium/idea.md", "Concepts")).toBe(false);
  });

  it("does not match a note of the same name at the root", () => {
    expect(isUnderFolder("Concepts.md", "Concepts")).toBe(false);
  });

  it("does not match a note in another folder", () => {
    expect(isUnderFolder("Inbox/idea.md", "Concepts")).toBe(false);
  });

  it("is case sensitive, like vault paths are", () => {
    expect(isUnderFolder("concepts/idea.md", "Concepts")).toBe(false);
  });

  it("accepts the folder written with slashes", () => {
    expect(isUnderFolder("Concepts/idea.md", "/Concepts/")).toBe(true);
  });

  it("treats the empty folder as the whole vault", () => {
    expect(isUnderFolder("Inbox/idea.md", "")).toBe(true);
    expect(isUnderFolder("", "")).toBe(false);
  });

  it("survives broken input", () => {
    expect(isUnderFolder(undefined as never, "Concepts")).toBe(false);
    expect(isUnderFolder("Concepts/idea.md", undefined as never)).toBe(false);
  });
});
