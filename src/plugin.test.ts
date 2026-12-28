// @vitest-environment jsdom
import { createApp, nextTick } from "@usevibejs/ui";
import { flushPromises } from "@usevibejs/ui/testing";
import { expect, it, vi } from "vitest";
import {
  FLAGS_INVALID_CONFIG,
  FLAGS_LOAD_FAILED,
  FLAGS_NO_PLUGIN,
  FLAGS_UNKNOWN_FLAG,
} from "./errors.ts";
import { createFlagsPlugin, useFlag } from "./plugin.ts";
import { defineFlags } from "./read.ts";

const Root = { render: () => document.createTextNode("") };
const defined = defineFlags({ beta: false, killPayments: true });

it("reads the flags it was given and ignores later edits", () => {
  const flags = { ...defined, beta: true };
  const app = createApp(Root).use(createFlagsPlugin({ flags }));
  const beta = app.runWithContext(() => useFlag(defined, "beta"));
  flags.beta = false;
  expect(beta.value).toBe(true);
});

it("fails without the plugin", () => {
  expect(() => createApp(Root).runWithContext(() => useFlag(defined, "beta"))).toThrow(
    expect.objectContaining({ code: FLAGS_NO_PLUGIN }),
  );
});

it("fails for a name that the plugin does not have", () => {
  const app = createApp(Root).use(createFlagsPlugin({ flags: defined }));
  // @ts-expect-error -- a misspelled name does not compile
  const misspelled = app.runWithContext(() => useFlag(defined, "killPaymnts"));
  expect(() => misspelled.value).toThrow(expect.objectContaining({ code: FLAGS_UNKNOWN_FLAG }));
});

it("starts from the given map and takes over the values of load", async () => {
  const app = createApp(Root).use(
    createFlagsPlugin({ flags: defined, load: async () => ({ beta: true }) }),
  );
  const [beta, kill] = app.runWithContext(() => [
    useFlag(defined, "beta"),
    useFlag(defined, "killPayments"),
  ]);
  expect(beta.value).toBe(false);
  await flushPromises();
  await nextTick();
  expect([beta.value, kill.value]).toEqual([true, true]);
});

it("keeps every value and reports the error when load fails", async () => {
  const load = vi.fn<() => Promise<Record<string, boolean>>>();
  const offline = new Error("offline");
  load.mockRejectedValueOnce(offline);
  for (const value of [null, ["beta"], { beta: "yes" }]) {
    load.mockResolvedValueOnce(value as unknown as Record<string, boolean>);
  }
  const invalid = expect.objectContaining({ code: FLAGS_INVALID_CONFIG });
  for (const cause of [offline, invalid, invalid, invalid]) {
    const errorHandler = vi.fn<(error: unknown) => void>();
    const app = createApp(Root);
    app.config.errorHandler = errorHandler;
    app.use(createFlagsPlugin({ flags: defined, load }));
    const kill = app.runWithContext(() => useFlag(defined, "killPayments"));
    await flushPromises();
    await nextTick();
    expect(kill.value).toBe(true);
    expect(errorHandler).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ code: FLAGS_LOAD_FAILED, cause }),
      null,
      "flags load",
    );
  }
});

it("logs a failed load without an error handler", async () => {
  const log = vi.spyOn(console, "error").mockReturnValue();
  createApp(Root).use(createFlagsPlugin({ load: () => Promise.reject(new Error("offline")) }));
  await flushPromises();
  expect(log).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code: FLAGS_LOAD_FAILED }));
  log.mockRestore();
});

it("does not call fetch", () => {
  const fetchSpy = vi.spyOn(globalThis, "fetch");
  createApp(Root).use(createFlagsPlugin());
  expect(fetchSpy).not.toHaveBeenCalled();
  fetchSpy.mockRestore();
});
