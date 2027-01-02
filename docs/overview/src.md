# src

covers: src/
fingerprint: src/=9ff4c5012eafbee03b40506c8244ae74d7df532e
last-confirmed: codex-studio-run-queue

The root command `snuffle.mjs` calls the shared runner with the example project as its default.

- `src/activity.js`: Updates progress, controls and results in Runs.

- `src/cli.mjs`: Resolves plans, runs adapters and saves each attempt. Reads saved runs for inspection and comparison.

- `src/history.mjs`: Lists saved runs and renders grouped results with search, filters and links to evidence.

- `src/plan-studio.mjs`: Connects an offline plan to the browser and reuses the command line runner.

- `src/queue.mjs`: Runs approved batches in order and signals cancellation.

- `src/recording.mjs`: Records ordered events and validates each result against its evidence.

- `src/report.mjs`: Renders the saved results and event links as an offline HTML page.

- `src/selection.js`: Handles selection, preview, approval and progress in the browser.

- `src/studio.css`: Styles the shared setup and history pages.

- `src/studio.mjs`: Serves the loopback interface. Checks the displayed catalog at review and start, then compares the approved batch with a fresh preview.

- `src/view.mjs`: Draws the configuration, scenario selector and review dialog.
