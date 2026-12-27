import { FLAGS_INVALID_CONFIG, FLAGS_UNKNOWN_FLAG, FlagsError } from "./errors.ts";

/** Flags by name. Only an explicit `true` turns a flag on. */
export type FlagMap<Name extends string = string> = Readonly<Record<Name, boolean>>;

/**
 * Declares the flags of an application and their values. Everything that reads a flag takes this
 * object and a name, so that a misspelled name does not compile.
 */
export function defineFlags<Name extends string>(flags: FlagMap<Name>): FlagMap<Name> {
  return flagMap(flags);
}

/**
 * Whether `name` is on. A name that `flags` does not have throws `FLAGS_UNKNOWN_FLAG`: as "off"
 * it would hide a misspelled kill switch. This function does not read the network.
 */
export function readFlag<Name extends string>(flags: FlagMap<Name>, name: NoInfer<Name>): boolean {
  // Own keys only: names such as "constructor" or "__proto__" must not read the prototype.
  if (!Object.hasOwn(flags, name)) {
    throw new FlagsError(FLAGS_UNKNOWN_FLAG, `There is no flag "${name}".`);
  }
  return flags[name] === true;
}

/** Copies a plain object of booleans, or throws `FLAGS_INVALID_CONFIG`. */
export function flagMap(flags: FlagMap | null | undefined): FlagMap {
  if (flags === null || flags === undefined || typeof flags !== "object" || Array.isArray(flags)) {
    throw invalid("flags must be an object of booleans.");
  }
  // A null prototype keeps a "__proto__" flag as a plain key instead of dropping it.
  const copy: Record<string, boolean> = Object.create(null) as Record<string, boolean>;
  for (const [key, value] of Object.entries(flags)) {
    if (typeof value !== "boolean") throw invalid(`Flag "${key}" must be a boolean.`);
    copy[key] = value;
  }
  return copy;
}

function invalid(message: string): FlagsError {
  return new FlagsError(FLAGS_INVALID_CONFIG, message);
}
