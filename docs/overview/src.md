# src

covers: src/
fingerprint: src/=d4a9599a00401a0601f3e4cd6690abb4dcce5e67
last-confirmed: codex-kit-release-20

The root command `snuffle.mjs` calls the shared runner with the example project as its default.

- `src/cli.mjs`: Resolves plans, runs adapters and saves each attempt. Reads saved runs for inspection and comparison.

- `src/history.mjs` lists saved runs and renders grouped results with search, filters and links to evidence.

- `src/plan-studio.mjs` connects an offline plan to the browser and reuses the command line runner.

- `src/recording.mjs`: Records ordered events and validates each result against its evidence.

- `src/report.mjs`: Renders the saved results and event links as an offline HTML page.

- `src/selection.js` handles selection, preview, approval and progress in the browser.

- `src/studio.css` styles the shared setup and history pages.

- `src/studio.mjs` serves the loopback interface and checks one-use approvals against a fresh preview before launching a batch.

- `src/view.mjs` draws the configuration, scenario selector and review dialog.
