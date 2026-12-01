import { describe, expect, it } from "vitest";
import { parseTimestamp } from "../src/core/time";

describe("parseTimestamp", () => {
  it("reads the microsecond ISO form with a UTC offset that the note writer emits", () => {
    // 2026-12-01T18:56:28.283+04:00 is 2026-12-01T14:56:28.283Z
    expect(parseTimestamp("2026-12-01T18:56:28.283246+04:00")).toBe(1796136988283);
  });

  it("reads a Z-suffixed timestamp", () => {
    expect(parseTimestamp("2026-12-01T14:56:28.283Z")).toBe(1796136988283);
  });

  it("applies negative offsets in the right direction", () => {
    const utc = parseTimestamp("2026-12-01T12:00:00Z") as number;
    expect(parseTimestamp("2026-12-01T07:00:00-05:00")).toBe(utc);
  });

  it("accepts an offset written without a colon", () => {
    expect(parseTimestamp("2026-12-01T18:56:28+0400")).toBe(1796136988000);
  });

  it("truncates sub-millisecond precision rather than rounding it", () => {
    expect(parseTimestamp("2026-12-01T00:00:00.2Z")).toBe(
      (parseTimestamp("2026-12-01T00:00:00Z") as number) + 200,
    );
    expect(parseTimestamp("2026-12-01T00:00:00.9999Z")).toBe(
      (parseTimestamp("2026-12-01T00:00:00Z") as number) + 999,
    );
  });

  it("reads a date without a time as UTC midnight", () => {
    expect(parseTimestamp("2026-12-01")).toBe(Date.UTC(2026, 11, 1));
  });

  it("reads a timestamp with no offset as UTC, independent of the machine time zone", () => {
    expect(parseTimestamp("2026-12-01 18:56")).toBe(Date.UTC(2026, 11, 1, 18, 56));
  });

  it("orders two offsets of the same instant identically", () => {
    expect(parseTimestamp("2026-12-01T18:56:28+04:00")).toBe(
      parseTimestamp("2026-12-01T16:56:28+02:00"),
    );
  });

  it("rejects a day that does not exist instead of rolling it over", () => {
    expect(parseTimestamp("2026-02-30")).toBeNull();
    expect(parseTimestamp("2026-13-01")).toBeNull();
    expect(parseTimestamp("2026-00-10")).toBeNull();
    expect(parseTimestamp("2026-12-32")).toBeNull();
  });

  it("rejects out-of-range times and offsets", () => {
    expect(parseTimestamp("2026-12-01T24:00:00Z")).toBeNull();
    expect(parseTimestamp("2026-12-01T12:60:00Z")).toBeNull();
    expect(parseTimestamp("2026-12-01T12:00:00+25:00")).toBeNull();
  });

  it("rejects text that is not a timestamp", () => {
    expect(parseTimestamp("")).toBeNull();
    expect(parseTimestamp("вчера")).toBeNull();
    expect(parseTimestamp("1 December 2026")).toBeNull();
    expect(parseTimestamp("2026-12-01T18:56:28.283246+04:00 (MSK)")).toBeNull();
  });

  it("reads epoch numbers, in seconds or milliseconds", () => {
    expect(parseTimestamp(1796136988)).toBe(1796136988000);
    expect(parseTimestamp(1796136988283)).toBe(1796136988283);
    expect(parseTimestamp(0)).toBe(0);
  });

  it("reads Date instances", () => {
    expect(parseTimestamp(new Date(1796136988283))).toBe(1796136988283);
    expect(parseTimestamp(new Date("not a date"))).toBeNull();
  });

  it("rejects everything else", () => {
    expect(parseTimestamp(undefined)).toBeNull();
    expect(parseTimestamp(null)).toBeNull();
    expect(parseTimestamp(true)).toBeNull();
    expect(parseTimestamp(Number.NaN)).toBeNull();
    expect(parseTimestamp(["2026-12-01"])).toBeNull();
    expect(parseTimestamp({})).toBeNull();
  });
});
