# src

covers: src/
fingerprint: src/=d4a9599a00401a0601f3e4cd6690abb4dcce5e67
last-confirmed: codex-kit-release-20

The root command `snuffle.mjs` calls the shared runner with the example project as its default.

- `src/cli.mjs`: Resolves plans, runs adapters and saves each attempt. Reads saved runs for inspection and comparison.

- `src/recording.mjs`: Records ordered events and validates each result against its evidence.

- `src/report.mjs`: Renders the saved results and event links as an offline HTML page.
