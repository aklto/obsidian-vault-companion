import { describe, expect, it } from "vitest";
import { LANGUAGE_NAMES, stringsFor, type Language } from "../src/strings";

const CYRILLIC = /[Ѐ-ӿ]/;

/** Sample arguments for every string that is a function, keyed by its path. */
const SAMPLE_ARGS: Record<string, unknown[]> = {
  "dashboard.more": [7],
  "setup.foldersCreated": [["Inbox", "Concepts"]],
  "setup.problems": [["graph.json: EACCES", "Inbox: EPERM"]],
  "setup.occupiedByFile": ["Inbox"],
};

/** Every leaf of a string set as [path, rendered text]. */
function leaves(node: unknown, path = ""): Array<[string, string]> {
  if (typeof node === "string") {
    return [[path, node]];
  }
  if (typeof node === "function") {
    const args = SAMPLE_ARGS[path];
    if (!args) {
      throw new Error(`no sample arguments for ${path}`);
    }
    return [[path, String((node as (...a: unknown[]) => unknown)(...args))]];
  }
  if (node && typeof node === "object") {
    return Object.entries(node).flatMap(([key, value]) =>
      leaves(value, path ? `${path}.${key}` : key),
    );
  }
  throw new Error(`unexpected value at ${path}`);
}

const LANGUAGES: Language[] = ["en", "ru"];

describe("string sets", () => {
  it("define exactly the same keys in both languages", () => {
    const en = leaves(stringsFor("en")).map(([path]) => path).sort();
    const ru = leaves(stringsFor("ru")).map(([path]) => path).sort();
    expect(ru).toEqual(en);
  });

  it("never leave a string empty", () => {
    for (const language of LANGUAGES) {
      for (const [path, text] of leaves(stringsFor(language))) {
        expect(text.trim(), `${language}.${path}`).not.toBe("");
      }
    }
  });

  it("keep Russian out of the English set", () => {
    for (const [path, text] of leaves(stringsFor("en"))) {
      expect(CYRILLIC.test(text), `en.${path}: ${text}`).toBe(false);
    }
  });

  it("translate every string rather than copying the English one", () => {
    const en = new Map(leaves(stringsFor("en")));
    for (const [path, text] of leaves(stringsFor("ru"))) {
      expect(text, `ru.${path}`).not.toBe(en.get(path));
    }
  });

  it("put the arguments into the sentences that take them", () => {
    for (const language of LANGUAGES) {
      const s = stringsFor(language);
      expect(s.dashboard.more(7)).toContain("7");
      expect(s.setup.foldersCreated(["Inbox", "Concepts"])).toContain("Inbox, Concepts");
      expect(s.setup.problems(["graph.json: EACCES", "Inbox: EPERM"])).toContain(
        "graph.json: EACCES; Inbox: EPERM",
      );
      expect(s.setup.occupiedByFile("Inbox")).toContain("Inbox");
    }
  });

  it("use a date locale for each language", () => {
    expect(stringsFor("en").dateLocale).toBe("en-GB");
    expect(stringsFor("ru").dateLocale).toBe("ru-RU");
  });

  it("name each language in that language", () => {
    expect(LANGUAGE_NAMES).toEqual({ en: "English", ru: "Русский" });
  });
});
