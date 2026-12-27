import { expect, it } from "vitest";
import { FLAGS_INVALID_CONFIG, FlagsError, defineFlags, readFlag } from "./index.ts";

it("re-exports the definition and the reader", () => {
  expect(readFlag(defineFlags({ beta: true }), "beta")).toBe(true);
  expect(new FlagsError(FLAGS_INVALID_CONFIG, "bad").code).toBe(FLAGS_INVALID_CONFIG);
});
