import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, parseSettings, resolveLanguage } from "../src/core/language";

describe("resolveLanguage", () => {
  it("follows Obsidian when the setting is auto", () => {
    expect(resolveLanguage("auto", "ru")).toBe("ru");
    expect(resolveLanguage("auto", "en")).toBe("en");
  });

  it("treats the language code case-insensitively and accepts a region", () => {
    expect(resolveLanguage("auto", "RU")).toBe("ru");
    expect(resolveLanguage("auto", " ru ")).toBe("ru");
    expect(resolveLanguage("auto", "ru-RU")).toBe("ru");
  });

  it("does not hand Russian to speakers of other languages", () => {
    // Obsidian's codes for Ukrainian, Belarusian and Kazakh are not a request
    // for Russian; English is the neutral fallback.
    for (const code of ["uk", "be", "kk", "de", "zh", "zh-TW", "pt-BR", "rus", "ru_RU"]) {
      expect(resolveLanguage("auto", code)).toBe("en");
    }
  });

  it("falls back to English when Obsidian reports nothing", () => {
    expect(resolveLanguage("auto", "")).toBe("en");
    expect(resolveLanguage("auto", null)).toBe("en");
    expect(resolveLanguage("auto", undefined)).toBe("en");
  });

  it("lets an explicit setting win over Obsidian's language", () => {
    expect(resolveLanguage("en", "ru")).toBe("en");
    expect(resolveLanguage("ru", "en")).toBe("ru");
  });
});

describe("parseSettings", () => {
  it("defaults to following Obsidian", () => {
    expect(DEFAULT_SETTINGS.language).toBe("auto");
    expect(parseSettings(undefined)).toEqual({ language: "auto" });
    expect(parseSettings(null)).toEqual({ language: "auto" });
    expect(parseSettings({})).toEqual({ language: "auto" });
  });

  it("keeps every value it knows", () => {
    expect(parseSettings({ language: "auto" })).toEqual({ language: "auto" });
    expect(parseSettings({ language: "en" })).toEqual({ language: "en" });
    expect(parseSettings({ language: "ru" })).toEqual({ language: "ru" });
  });

  it("drops a value it does not know instead of trusting it", () => {
    expect(parseSettings({ language: "de" })).toEqual({ language: "auto" });
    expect(parseSettings({ language: 5 })).toEqual({ language: "auto" });
    expect(parseSettings({ language: "RU" })).toEqual({ language: "auto" });
    expect(parseSettings("ru")).toEqual({ language: "auto" });
    expect(parseSettings([])).toEqual({ language: "auto" });
  });

  it("returns a fresh object, so changing it cannot change the defaults", () => {
    const settings = parseSettings(undefined);
    settings.language = "ru";
    expect(DEFAULT_SETTINGS.language).toBe("auto");
  });
});
