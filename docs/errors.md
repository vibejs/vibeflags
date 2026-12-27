# Error codes

These codes belong to `@usevibejs/flags`. The `VIBE` codes belong to vibe.js.

## `FLAGS_INVALID_CONFIG`

The flags or `expose` have the wrong form. The flags are booleans by name.

- Pass the result of `defineFlags({ beta: true })`, or the same names with other values.
- `expose` is a boolean or a list of flag names.

## `FLAGS_UNKNOWN_FLAG`

There is no flag with this name. An unknown name does not count as off.

- Correct the name. TypeScript finds a wrong name when you pass the result of `defineFlags()`.
- Give `FlagsModule.forRoot()` and `createFlagsPlugin()` a value for every flag, for example `{ ...flags, beta: true }`.

## `FLAGS_NO_PLUGIN`

`useFlag()` found no flags. The application does not use the flags plugin.

- Call `app.use(createFlagsPlugin({ flags }))` before you mount the application.
- Install the plugin in the tests of a component that calls `useFlag()` too.

## `FLAGS_LOAD_FAILED`

`load` failed. Every flag keeps its value.

- The `cause` is the error of `load`, or it says what is wrong with the result.
- `load` returns booleans by name. For an API call, return the `data` of the result.
