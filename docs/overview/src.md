# src

covers: src/
fingerprint: src/=4c83eb9ce080f7f8aca852f492c5808dbdb14663
last-confirmed: codex-shared-workbench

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
