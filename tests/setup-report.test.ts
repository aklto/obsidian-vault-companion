import { describe, expect, it } from "vitest";
import { emptyReport, formatSetupReport } from "../src/core/setup-report";

describe("formatSetupReport", () => {
  it("names the folders it created", () => {
    const message = formatSetupReport({ ...emptyReport(), createdFolders: ["Inbox", "Concepts"] });
    expect(message).toContain("Inbox, Concepts");
  });

  it("says so when there was nothing to do", () => {
    const message = formatSetupReport(emptyReport());
    expect(message).toContain("уже на месте");
    expect(message).toContain("уже настроены");
  });

  it("asks for a restart only when the running graph did not take the change", () => {
    const applied = formatSetupReport({
      ...emptyReport(),
      graphChanged: true,
      graphAppliedLive: true,
    });
    expect(applied).not.toContain("Перезапустите");

    const notApplied = formatSetupReport({
      ...emptyReport(),
      graphChanged: true,
      graphAppliedLive: false,
    });
    expect(notApplied).toContain("Перезапустите");
  });

  it("never asks for a restart when nothing was written", () => {
    const message = formatSetupReport({ ...emptyReport(), graphAppliedLive: false });
    expect(message).not.toContain("Перезапустите");
  });

  it("reports problems last", () => {
    const message = formatSetupReport({
      ...emptyReport(),
      problems: ["graph.json: EACCES"],
    });
    const lines = message.split("\n");
    expect(lines[lines.length - 1]).toContain("graph.json: EACCES");
  });

  it("survives a malformed report", () => {
    expect(() => formatSetupReport({} as never)).not.toThrow();
    expect(() => formatSetupReport(null as never)).not.toThrow();
  });
});
