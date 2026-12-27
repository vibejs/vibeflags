import { expect, it } from "vitest";
import { FLAGS_INVALID_CONFIG, FlagsError, defineFlags, readFlag } from "./index.ts";

it("re-exports the definition and the reader", () => {
  expect(readFlag(defineFlags({ beta: true }), "beta")).toBe(true);
  expect(String(new FlagsError(FLAGS_INVALID_CONFIG, "bad"))).toBe(
    "FlagsError: [FLAGS_INVALID_CONFIG] bad",
  );
});
