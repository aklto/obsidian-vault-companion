import { describe, expect, it } from "vitest";
import { patchMethod, removeOwnProperty, setElementText } from "../src/obsidian/internals";

/** An element that reports how often its text was actually written. */
function countingElement(initial: string) {
  const state = { value: initial, writes: 0 };
  const element = {
    get textContent(): string {
      return state.value;
    },
    set textContent(next: string) {
      state.writes += 1;
      state.value = next;
    },
  };
  return { element, state };
}

describe("setElementText", () => {
  it("writes the text", () => {
    const { element, state } = countingElement("old");
    expect(setElementText(element, "new")).toBe(true);
    expect(state.value).toBe("new");
    expect(state.writes).toBe(1);
  });

  it("does not write text that is already there", () => {
    // The explorer is watched for changes, so a needless write would be seen as
    // a change, trigger another pass, and loop.
    const { element, state } = countingElement("same");
    expect(setElementText(element, "same")).toBe(false);
    expect(state.writes).toBe(0);
  });

  it("does nothing for something that is not an element", () => {
    expect(setElementText(null, "x")).toBe(false);
    expect(setElementText(undefined, "x")).toBe(false);
    expect(setElementText({}, "x")).toBe(false);
    expect(setElementText("a string", "x")).toBe(false);
  });

  it("reports failure instead of throwing when the write is refused", () => {
    const frozen = Object.freeze({ textContent: "old" });
    expect(() => setElementText(frozen, "new")).not.toThrow();
  });
});

describe("patchMethod", () => {
  function target() {
    return {
      calls: [] as string[],
      greet(this: { calls: string[] }, name: string) {
        this.calls.push(name);
        return `hello ${name}`;
      },
    };
  }

  it("wraps the method and keeps the original reachable", () => {
    const object = target();
    const restore = patchMethod(object, "greet", (original) => {
      return function (this: unknown, ...args: unknown[]) {
        return `[${original.apply(this, args)}]`;
      };
    });

    expect(restore).not.toBeNull();
    expect(object.greet("мир")).toBe("[hello мир]");
    expect(object.calls).toEqual(["мир"]);
  });

  it("puts the original back", () => {
    const object = target();
    const restore = patchMethod(object, "greet", () => () => "patched");
    restore?.();
    expect(object.greet("мир")).toBe("hello мир");
  });

  it("is safe to restore twice", () => {
    const object = target();
    const restore = patchMethod(object, "greet", () => () => "patched");
    restore?.();
    restore?.();
    expect(object.greet("мир")).toBe("hello мир");
  });

  it("refuses to patch the same method twice", () => {
    const object = target();
    const first = patchMethod(object, "greet", () => () => "first");
    const second = patchMethod(object, "greet", () => () => "second");

    expect(first).not.toBeNull();
    expect(second).toBeNull();
    expect(object.greet("мир")).toBe("first");

    first?.();
    expect(object.greet("мир")).toBe("hello мир");
  });

  it("does not clobber a wrapper that someone else installed over ours", () => {
    const object = target();
    const restore = patchMethod(object, "greet", () => () => "ours");
    // Another plugin patching the same method afterwards owns it now.
    (object as unknown as Record<string, unknown>).greet = () => "theirs";
    restore?.();
    expect(object.greet("мир")).toBe("theirs");
  });

  it("refuses anything there is no method to patch on", () => {
    expect(patchMethod(target(), "missing", () => () => null)).toBeNull();
    expect(patchMethod(null, "greet", () => () => null)).toBeNull();
    expect(patchMethod(undefined, "greet", () => () => null)).toBeNull();
    expect(patchMethod(42, "greet", () => () => null)).toBeNull();
    expect(patchMethod({ greet: "not a function" }, "greet", () => () => null)).toBeNull();
  });

  it("refuses a wrapper that cannot be built", () => {
    const object = target();
    const restore = patchMethod(object, "greet", () => {
      throw new Error("no");
    });
    expect(restore).toBeNull();
    expect(object.greet("мир")).toBe("hello мир");
  });

  it("patches a prototype, covering instances made later", () => {
    class Node {
      constructor(public id: string) {}
      label(): string {
        return this.id;
      }
    }
    const restore = patchMethod(Node.prototype, "label", () => () => "patched");
    expect(new Node("a").label()).toBe("patched");
    restore?.();
    expect(new Node("a").label()).toBe("a");
  });
});

describe("removeOwnProperty", () => {
  it("lets a prototype method show through again", () => {
    class Row {
      updateTitle(): string {
        return "from prototype";
      }
    }
    const row = new Row();
    (row as unknown as Record<string, unknown>).updateTitle = () => "own";
    expect(row.updateTitle()).toBe("own");
    removeOwnProperty(row, "updateTitle");
    expect(row.updateTitle()).toBe("from prototype");
  });

  it("does nothing for a non-object", () => {
    expect(() => removeOwnProperty(null, "x")).not.toThrow();
    expect(() => removeOwnProperty(7, "x")).not.toThrow();
  });
});
