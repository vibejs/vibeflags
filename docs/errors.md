# Error codes

These codes belong to `@usevibejs/flags`. The `VIBE` series belongs to the vibe.js monorepo and is not used here.

| Code                   | Meaning                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `FLAGS_INVALID_CONFIG` | Thrown while configuring a flag map that is not an object of booleans, or a bad `expose`.                  |
| `FLAGS_UNKNOWN_FLAG`   | Thrown when a flag is read or exposed that the configured map does not have.                               |
| `FLAGS_NO_PLUGIN`      | Thrown by `useFlag` when the application does not use `createFlagsPlugin`.                                 |
| `FLAGS_LOAD_FAILED`    | Reported when `load` rejects or returns something other than booleans by name. Every flag keeps its value. |
