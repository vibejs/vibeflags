import { createClient } from "@usevibejs/contract";
import { JsonLogger, Module } from "@usevibejs/server";
import { VibeFactory } from "@usevibejs/server";
import { expect, it } from "vitest";
import { flagsContract } from "./contract.ts";
import { FLAGS_INVALID_CONFIG, FLAGS_UNKNOWN_FLAG } from "./errors.ts";
import { defineFlags } from "./read.ts";
import { FLAGS, FlagsModule } from "./server.ts";

async function boot(flags: Record<string, boolean>) {
  @Module({ imports: [FlagsModule.forRoot({ flags, expose: true })] })
  class AppModule {}
  return VibeFactory.create(AppModule, { logger: new JsonLogger({ level: "silent" }) });
}

it("serves the configured flags and refuses unknown names", async () => {
  const defined = defineFlags({ beta: true, old: false });
  const app = await boot(defined);
  const api = createClient({ flags: flagsContract }, { baseUrl: "", fetch: app.fetch });
  expect(await api.flags.list()).toMatchObject({ ok: true, data: { beta: true, old: false } });
  const flags = app.get(FLAGS);
  expect(flags.enabled(defined, "beta")).toBe(true);
  expect(flags.enabled(defined, "old")).toBe(false);
  // @ts-expect-error -- a misspelled name does not compile
  expect(() => flags.enabled(defined, "odl")).toThrow(
    expect.objectContaining({ code: FLAGS_UNKNOWN_FLAG }),
  );
  await app.close();
});

it("starts closed when no flags are configured", async () => {
  const app = await VibeFactory.create(
    (() => {
      @Module({ imports: [FlagsModule.forRoot({ expose: true })] })
      class AppModule {}
      return AppModule;
    })(),
    { logger: new JsonLogger({ level: "silent" }) },
  );
  const response = await app.request("/flags");
  expect(await response.json()).toEqual({});
  await app.close();
});

it("does not start when forRoot() is missing", async () => {
  @Module({ imports: [FlagsModule] })
  class AppModule {}
  await expect(
    VibeFactory.create(AppModule, { logger: new JsonLogger({ level: "silent" }) }),
  ).rejects.toMatchObject({ code: expect.stringMatching(/9311$/) });
});

it("does not serve the flags by default", async () => {
  const app = await VibeFactory.create(
    (() => {
      @Module({ imports: [FlagsModule.forRoot({ flags: { killPayments: true } })] })
      class AppModule {}
      return AppModule;
    })(),
    { logger: new JsonLogger({ level: "silent" }) },
  );
  expect((await app.request("/flags")).status).toBe(404);
  expect(app.get(FLAGS).all).toEqual({ killPayments: true });
  await app.close();
});

it("serves only the exposed flags, or no route", async () => {
  const visible = await VibeFactory.create(
    (() => {
      @Module({
        imports: [FlagsModule.forRoot({ flags: { beta: true, kill: false }, expose: ["beta"] })],
      })
      class AppModule {}
      return AppModule;
    })(),
    { logger: new JsonLogger({ level: "silent" }) },
  );
  expect(await (await visible.request("/flags")).json()).toEqual({ beta: true });
  expect(visible.get(FLAGS).all).toEqual({ beta: true, kill: false });
  await visible.close();

  const hidden = await VibeFactory.create(
    (() => {
      @Module({ imports: [FlagsModule.forRoot({ flags: { beta: true }, expose: false })] })
      class AppModule {}
      return AppModule;
    })(),
    { logger: new JsonLogger({ level: "silent" }) },
  );
  expect((await hidden.request("/flags")).status).toBe(404);
  expect(hidden.get(FLAGS).all).toEqual({ beta: true });
  await hidden.close();
});

it("rejects an expose value that is not a list of names", () => {
  for (const expose of ["beta", [1]] as unknown as boolean[]) {
    expect(() => FlagsModule.forRoot({ flags: { beta: true }, expose })).toThrow(
      expect.objectContaining({ code: FLAGS_INVALID_CONFIG }),
    );
  }
});

it("refuses to expose a name that is not a flag", () => {
  // @ts-expect-error -- a misspelled name does not compile
  expect(() => FlagsModule.forRoot({ flags: { beta: true }, expose: ["bta"] })).toThrow(
    expect.objectContaining({ code: FLAGS_UNKNOWN_FLAG }),
  );
});

it("rejects a non-boolean flag at configuration", () => {
  expect(() => FlagsModule.forRoot({ flags: { beta: 1 as unknown as boolean } })).toThrow(
    expect.objectContaining({ code: FLAGS_INVALID_CONFIG, name: "FlagsError" }),
  );
});
