# Vibe Flags

**Feature flags for vibe.js. Closed by default, with no network.**

> **Experimental.** For now this library only gets security fixes, fixes for data loss, and support for new vibe.js versions.

The package name is `@usevibejs/flags`.

## Install

> **Not on npm yet.** The first version comes with vibe.js 0.2, and the commands below work from then on.

```bash
pnpm add @usevibejs/flags @usevibejs/ui @usevibejs/server @usevibejs/contract
```

## Quick start

Flags are a map in the process. `createFlagsPlugin` does not fetch, and `FlagsModule` does not call a flag service.

Declare the flags in a file that the server and the browser import:

```ts
// flags.ts
import { defineFlags } from "@usevibejs/flags";

export const flags = defineFlags({ beta: true, killPayments: false });
```

Everything that reads a flag takes this object and a name. A misspelled name does not compile, and at run time it throws `FLAGS_UNKNOWN_FLAG` instead of counting as off.

On the server:

```ts
import { FLAGS, FlagsModule } from "@usevibejs/flags/server";
import { Module, inject } from "@usevibejs/server";
import { flags } from "./flags.ts";

class Payments {
  private readonly flags = inject(FLAGS);

  open() {
    return !this.flags.enabled(flags, "killPayments");
  }
}

@Module({ imports: [FlagsModule.forRoot({ flags })], providers: [Payments] })
export class AppModule {}
```

In the browser:

```ts
import { createFlagsPlugin, useFlag } from "@usevibejs/flags/ui";
import { flags } from "./flags.ts";

app.use(createFlagsPlugin({ flags }));

// In a component
const beta = useFlag(flags, "beta");
```

`useFlag` throws `FLAGS_NO_PLUGIN` when the application does not use the plugin.

To give a flag another value when the process starts, keep the type of `flags`. The compiler then checks the names here too:

```ts
const values: typeof flags = { ...flags, killPayments: process.env.KILL_PAYMENTS === "1" };
FlagsModule.forRoot({ flags: values });
```

Pass `load` only when the application already has the map. The plugin never opens a connection. When `load` fails, every flag keeps its value, and `app.config.errorHandler` gets a `FLAGS_LOAD_FAILED` error. Without a handler, the console gets it.

`GET /flags` answers any caller, without authentication, so the route does not exist by default. Pass `expose` with the names that a browser may see, or `true` for every flag:

```ts
FlagsModule.forRoot({ flags: { beta: true, killPayments: false }, expose: ["beta"] });
```

## Error codes

See [docs/errors.md](docs/errors.md).

## Local development

```bash
pnpm install
pnpm check
```

`pnpm check` formats, lints, typechecks, and runs tests at 100% per-file coverage.

## Releases

Releases use changesets. A maintainer runs the Release workflow from main. Only the first version is published by hand, because npm accepts a trusted publisher only for a package that exists.

## License

MIT. See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
