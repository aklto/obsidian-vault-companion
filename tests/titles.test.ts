import { describe, expect, it } from "vitest";
import { isSubstitution, resolveTitle } from "../src/core/titles";

const FILE_NAME = "2026-12-01 1856 ya-lyublyu-sosiski";

describe("resolveTitle", () => {
  it("prefers the frontmatter title over the file name", () => {
    expect(resolveTitle("Люблю сосиски", FILE_NAME)).toBe("Люблю сосиски");
  });

  it("trims surrounding whitespace", () => {
    expect(resolveTitle("  Люблю сосиски \t", FILE_NAME)).toBe("Люблю сосиски");
  });

  it("collapses inner newlines so a multi-line title cannot break the UI", () => {
    expect(resolveTitle("Первая\nвторая   третья", FILE_NAME)).toBe(
      "Первая вторая третья",
    );
  });

  it("falls back to the file name for an empty title", () => {
    expect(resolveTitle("", FILE_NAME)).toBe(FILE_NAME);
  });

  it("falls back to the file name for a whitespace-only title", () => {
    expect(resolveTitle("   \n ", FILE_NAME)).toBe(FILE_NAME);
  });

  it("falls back to the file name when there is no frontmatter at all", () => {
    expect(resolveTitle(undefined, "Hand written note")).toBe("Hand written note");
    expect(resolveTitle(null, "Hand written note")).toBe("Hand written note");
  });

  it("accepts a numeric title", () => {
    expect(resolveTitle(2026, FILE_NAME)).toBe("2026");
    expect(resolveTitle(0, FILE_NAME)).toBe("0");
  });

  it("rejects non-finite numbers", () => {
    expect(resolveTitle(Number.NaN, FILE_NAME)).toBe(FILE_NAME);
    expect(resolveTitle(Number.POSITIVE_INFINITY, FILE_NAME)).toBe(FILE_NAME);
  });

  it("rejects values that are not text", () => {
    expect(resolveTitle(true, FILE_NAME)).toBe(FILE_NAME);
    expect(resolveTitle(["Люблю сосиски"], FILE_NAME)).toBe(FILE_NAME);
    expect(resolveTitle({ ru: "Люблю сосиски" }, FILE_NAME)).toBe(FILE_NAME);
  });

  it("never returns a non-string, even for a broken fallback", () => {
    expect(resolveTitle(undefined, undefined as unknown as string)).toBe("");
  });
});

describe("isSubstitution", () => {
  it("is true only when the title actually differs from the file name", () => {
    expect(isSubstitution("Люблю сосиски", FILE_NAME)).toBe(true);
    expect(isSubstitution(FILE_NAME, FILE_NAME)).toBe(false);
    expect(isSubstitution("", "")).toBe(false);
  });
});
