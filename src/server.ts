// oxlint-disable typescript/no-extraneous-class -- module classes are containers
import {
  Controller,
  Handle,
  Module,
  inject,
  token,
  type DynamicModule,
  type Token,
} from "@usevibejs/server";
import { flagsContract } from "./contract.ts";
import { FLAGS_INVALID_CONFIG, FlagsError } from "./errors.ts";
import { flagMap, readFlag, type FlagMap } from "./read.ts";

/** The flags configured for this process. */
export interface Flags {
  readonly all: FlagMap;
  enabled(name: string): boolean;
}

/** Inject this to read flags on the server. Unknown names are off. */
export const FLAGS: Token<Flags> = token<Flags>("FLAGS");

export interface FlagsModuleOptions {
  /** Explicit toggles. Omitted and unknown names are off. */
  readonly flags?: FlagMap;
  /**
   * What `GET /flags` returns to any caller: a list of names, or `true` for every flag. The route
   * does not exist without this option. Keep kill switches and internal flags out of it.
   */
  readonly expose?: boolean | readonly string[];
}

/** The part of `flags` that `expose` allows a client to see. */
function exposed(flags: FlagMap, expose: true | readonly string[]): FlagMap {
  if (expose === true) return flags;
  if (!Array.isArray(expose) || expose.some((name) => typeof name !== "string")) {
    throw new FlagsError(FLAGS_INVALID_CONFIG, "expose must be a boolean or a list of flag names.");
  }
  const visible: Record<string, boolean> = Object.create(null) as Record<string, boolean>;
  for (const name of expose) if (Object.hasOwn(flags, name)) visible[name] = flags[name];
  return visible;
}

/** The map `GET /flags` serves. */
const EXPOSED: Token<FlagMap> = token<FlagMap>("FLAGS_EXPOSED");

class FlagsReader implements Flags {
  readonly all: FlagMap;

  constructor(flags: FlagMap) {
    this.all = flags;
  }

  enabled(name: string): boolean {
    return readFlag(this.all, name);
  }
}

@Controller(flagsContract)
class FlagsController {
  private readonly visible = inject(EXPOSED);

  @Handle(flagsContract.list)
  list(): FlagMap {
    return this.visible;
  }
}

/**
 * Serves `GET /flags` from memory, limited by `expose`. The module never calls the network.
 * Import `FlagsModule.forRoot({ flags })`.
 */
@Module({})
export class FlagsModule {
  static forRoot(options: FlagsModuleOptions = {}): DynamicModule {
    const flags = flagMap(options.flags ?? {});
    const expose = options.expose ?? false;
    const serve = expose !== false;
    return {
      module: FlagsModule,
      global: true,
      controllers: serve ? [FlagsController] : [],
      providers: [
        { provide: FLAGS, useValue: new FlagsReader(flags) },
        ...(serve ? [{ provide: EXPOSED, useValue: exposed(flags, expose) }] : []),
      ],
      exports: [FLAGS],
    };
  }
}
