/** Stable codes owned by `@usevibejs/flags`. They are not vibe.js `VIBE` codes. */
export const FLAGS_INVALID_CONFIG = "FLAGS_INVALID_CONFIG";
export const FLAGS_UNKNOWN_FLAG = "FLAGS_UNKNOWN_FLAG";
export const FLAGS_NO_PLUGIN = "FLAGS_NO_PLUGIN";
export const FLAGS_LOAD_FAILED = "FLAGS_LOAD_FAILED";

/** A flags configuration or usage error. `code` is stable. */
export class FlagsError extends Error {
  override readonly name = "FlagsError";
  readonly code: string;

  constructor(code: string, message: string, options?: ErrorOptions) {
    super(`[${code}] ${message}`, options);
    this.code = code;
  }
}
