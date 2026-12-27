import {
  computed,
  inject,
  shallowRef,
  type InjectionKey,
  type Plugin,
  type Ref,
  type ShallowRef,
} from "@usevibejs/ui";
import { FLAGS_LOAD_FAILED, FLAGS_NO_PLUGIN, FlagsError } from "./errors.ts";
import { flagMap, readFlag, type FlagMap } from "./read.ts";

const FLAGS: InjectionKey<ShallowRef<FlagMap>> = Symbol("flags");

export interface FlagsPluginOptions {
  /** The result of `defineFlags()`, or the same names with other values. */
  readonly flags?: FlagMap;
  /**
   * Optional in-process loader. The plugin does not fetch. Its values replace those of `flags`,
   * and a name that it leaves out keeps its value. When it rejects, or returns something other
   * than booleans by name, all flags keep their values and `app.config.errorHandler` gets a
   * `FLAGS_LOAD_FAILED` error. Without a handler, the console gets it.
   */
  readonly load?: () => Promise<FlagMap>;
}

/** Provides flags to `useFlag`. There is no network call. */
export function createFlagsPlugin(options: FlagsPluginOptions = {}): Plugin {
  const initial = { ...(options.flags ?? {}) };
  return (app) => {
    const state = shallowRef<FlagMap>({ ...initial });
    app.provide(FLAGS, state);
    const load = options.load;
    if (!load) return;
    void Promise.resolve()
      .then(load)
      .then((flags) => {
        state.value = { ...initial, ...flagMap(flags) };
      })
      .catch((cause: unknown) => {
        const message = "The flags could not be loaded. Every flag keeps its value.";
        const error = new FlagsError(FLAGS_LOAD_FAILED, message, { cause });
        if (app.config.errorHandler) app.config.errorHandler(error, null, "flags load");
        else console.error(error);
      });
  };
}

/** Whether `name` is on. `flags` is the result of `defineFlags()` and declares the names. */
export function useFlag<Name extends string>(
  flags: FlagMap<Name>,
  name: NoInfer<Name>,
): Readonly<Ref<boolean>> {
  const state = inject(FLAGS, null);
  if (!state) {
    const message = "useFlag() needs the flags plugin. Call app.use(createFlagsPlugin({ flags })).";
    throw new FlagsError(FLAGS_NO_PLUGIN, message);
  }
  return computed(() => readFlag(state.value, name));
}
