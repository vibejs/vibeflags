import { describe, expect, it } from "vitest";
import { FLAGS_INVALID_CONFIG, FLAGS_UNKNOWN_FLAG } from "./errors.ts";
import { defineFlags, flagMap, readFlag } from "./read.ts";

describe("readFlag", () => {
  const flags = defineFlags({ beta: true, killPayments: false });

  it("reads a declared flag", () => {
    expect(readFlag(flags, "beta")).toBe(true);
    expect(readFlag(flags, "killPayments")).toBe(false);
  });

  it("refuses a name that is not declared", () => {
    // @ts-expect-error -- a misspelled name does not compile
    expect(() => readFlag(flags, "killPaymnts")).toThrow(
      expect.objectContaining({ code: FLAGS_UNKNOWN_FLAG }),
    );
    const names: Record<string, boolean> = flags;
    for (const name of ["killPaymnts", "constructor", "toString"]) {
      expect(() => readFlag(names, name)).toThrow(name);
    }
  });
});

describe("defineFlags", () => {
  it("copies the flags and refuses values that are not booleans", () => {
    const source = { beta: true };
    const flags = defineFlags(source);
    source.beta = false;
    expect(flags).toEqual({ beta: true });
    // @ts-expect-error -- a flag is a boolean
    expect(() => defineFlags({ beta: "yes" })).toThrow(/beta/);
  });
});

describe("flagMap", () => {
  it("copies a boolean map and ignores later edits", () => {
    const source: Record<string, boolean> = { beta: true };
    const copy = flagMap(source);
    source.beta = false;
    expect(copy).toEqual({ beta: true });
    expect(flagMap({})).toEqual({});
  });

  it("keeps a flag named __proto__ as an own key", () => {
    const copy = flagMap(
      JSON.parse('{"__proto__": true, "beta": true}') as Record<string, boolean>,
    );
    expect(Object.keys(copy)).toEqual(["__proto__", "beta"]);
    expect(readFlag(copy, "__proto__")).toBe(true);
    expect(JSON.parse(JSON.stringify(copy))).toEqual(
      JSON.parse('{"__proto__": true, "beta": true}'),
    );
  });

  it("rejects values that are not a plain boolean map", () => {
    expect(() => flagMap(undefined)).toThrow(
      expect.objectContaining({ code: FLAGS_INVALID_CONFIG }),
    );
    expect(() => flagMap(null)).toThrow(expect.objectContaining({ code: FLAGS_INVALID_CONFIG }));
    expect(() => flagMap(["no"] as unknown as Record<string, boolean>)).toThrow(
      expect.objectContaining({ code: FLAGS_INVALID_CONFIG }),
    );
    expect(() => flagMap({ beta: "yes" as unknown as boolean })).toThrow(/beta/);
    expect(() => flagMap(1 as unknown as Record<string, boolean>)).toThrow(
      expect.objectContaining({ code: FLAGS_INVALID_CONFIG }),
    );
  });
});
