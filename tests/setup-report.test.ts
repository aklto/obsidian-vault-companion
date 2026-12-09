import { describe, expect, it } from "vitest";
import { emptyReport, formatSetupReport } from "../src/core/setup-report";
import { stringsFor } from "../src/strings";

describe("formatSetupReport", () => {
  it("names the folders it created", () => {
    const message = formatSetupReport(
      { ...emptyReport(), createdFolders: ["Inbox", "Concepts"] },
      stringsFor("ru"),
    );
    expect(message).toContain("Inbox, Concepts");
  });

  it("says so when there was nothing to do", () => {
    const message = formatSetupReport(emptyReport(), stringsFor("ru"));
    expect(message).toContain("уже на месте");
    expect(message).toContain("уже настроены");
  });

  it("asks for a restart only when the running graph did not take the change", () => {
    const applied = formatSetupReport({
      ...emptyReport(),
      graphChanged: true,
      graphAppliedLive: true,
    }, stringsFor("ru"));
    expect(applied).not.toContain("Перезапустите");

    const notApplied = formatSetupReport({
      ...emptyReport(),
      graphChanged: true,
      graphAppliedLive: false,
    }, stringsFor("ru"));
    expect(notApplied).toContain("Перезапустите");
  });

  it("never asks for a restart when nothing was written", () => {
    const message = formatSetupReport({ ...emptyReport(), graphAppliedLive: false }, stringsFor("ru"));
    expect(message).not.toContain("Перезапустите");
  });

  it("reports problems last", () => {
    const message = formatSetupReport({
      ...emptyReport(),
      problems: ["graph.json: EACCES"],
    }, stringsFor("ru"));
    const lines = message.split("\n");
    expect(lines[lines.length - 1]).toContain("graph.json: EACCES");
  });

  it("survives a malformed report", () => {
    expect(() => formatSetupReport({} as never, stringsFor("ru"))).not.toThrow();
    expect(() => formatSetupReport(null as never, stringsFor("ru"))).not.toThrow();
  });

  it("speaks the language it is given", () => {
    const en = formatSetupReport(
      { ...emptyReport(), graphChanged: true, graphAppliedLive: false },
      stringsFor("en"),
    );
    expect(en).toContain("Folders are already in place");
    expect(en).toContain("Restart Obsidian");
    expect(/[Ѐ-ӿ]/.test(en)).toBe(false);
  });
});
