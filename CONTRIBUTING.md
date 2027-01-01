# Contributing to SnufflePig

Use Node.js 22 or later and a trusted checkout. There are no package dependencies.

```sh
node --test test/*.test.mjs
node snuffle.mjs run pear
```

## Add a product example

1. Choose one user action and one response. Start with a small local fixture. Keep product-specific behavior in your own project.
2. Copy [the pear plan](examples/plans/pear.json) and [adapter](examples/adapters/pear.mjs) under the same new base name in their respective directories, using lowercase letters, digits or hyphens. Keep the plan declarative. SnufflePig imports matching adapter modules as trusted JavaScript.
3. Export `description` with the product, scope, scenario, setup, checks, inputs, limits and exclusions. In `resolveCase`, validate units and ranges, then return the scenario parameters and setup. Preview it with `node snuffle.mjs plan NAME`.
4. In `run(root, request)`, start with fresh state, supply the inputs, observe the actual outputs and apply the named rules. Return the trace, result, source and observed signal names. The [recording contract](BLUEPRINT.md#recordings) describes each field.
5. Test a good response, a bad one and incomplete evidence. Include the smallest case that reveals a difference. Run `node snuffle.mjs run NAME` and read its output with `brief` or `inspect`.

## Use your own project

Keep `plans/` and `adapters/` together in a trusted directory, for example `../my-product/testing/`. Add `testing/runs/` to that project’s `.gitignore` before running. Every adapter is executable code. Previewing a plan imports the adapter too.

```sh
node snuffle.mjs --project ../my-product/testing describe all
node snuffle.mjs --project ../my-product/testing plan all
node snuffle.mjs --project ../my-product/testing run all
```

The default product root is the parent of the chosen directory. Each run writes its own folder in `testing/runs/`. Open `report.html` there or use `node snuffle.mjs brief RUN_FOLDER --json`. A project can also call `runCLI` from [the CLI module](src/cli.mjs) with a directory URL ending in `/`.

## Keep an existing scenario library

For projects with their own scenario writer, import `runPlan` from `snufflepig` in the project’s development tools. Pin the Git dependency to a reviewed commit. Use the existing scenario library to create a plan with the same fields as [the example](examples/plans/pear.json).

```js
import { runPlan } from 'snufflepig'
import * as adapter from './adapter.mjs'

const { runFolder, results } = await runPlan({
  root: process.cwd(),
  directory: 'testing',
  name: 'squeeze',
  plan: { product: 'pear', scenario: 'continuous-squeeze', setup: 'simulated-pressure', cases: [{ dipKPa: 0.7 }] },
  adapter
})
```

`root` is the product checkout. `directory` contains the local `runs/` folder. Each `adapter.run(root, request, { runFolder })` receives a fresh copy of its case. Use the optional third argument for local media or other evidence. A rejected promise means the run could not complete. Inspect every returned status before reporting success.

## Before opening a pull request

- Describe the question, the change and what someone can run to check it. Include a test for any rule you changed.
- Prefer reusable checks justified by two examples. Leave the scenario vocabulary and display choices with the product.
- Use synthetic data. Keep credentials, private code, identifiable transcripts, device identifiers and raw run folders out of issues and commits.
- For a potential security issue, use a private reporting channel with the maintainers. Keep sensitive details out of public issues.

See the [agent guide](docs/agent-guide.md) for the same workflow from a coding agent’s perspective.

## Connect the Studio

Connect a project when you want to run one scenario or a whole set from the browser. For example, after changing a toy’s behavior, rerun the same squeezes and compare the saved commands. Your project supplies the inputs, decisions and checks. Studio supplies the picker, review screen and run history. You can keep using a standalone simulator for hands-on play.

For a free offline plan, export a `studio` object from the adapter as in [the pear](examples/adapters/pear.mjs). Supply `paid: false`, a product name, a configuration and a `describe(attempt)` function that returns a label, detail and optional group. Start with `node snuffle.mjs studio pear`. Only trusted local adapters should run. A setup describes the actual path and what the checks exclude.

For a product with its own executor, import `createStudioServer` and `historyPage` from `snufflepig/studio`. Bind the server to `127.0.0.1`. Open `/new` to select cases. The server accepts four functions.

- `catalog()` returns the product, scenarios with distinct string IDs, configuration and a required boolean `paid`. Supply stable JSON data. Studio checks the displayed catalog again at review and start. A changed catalog requires a page reload. Keep credentials out of the catalog.
- `preview(selection)` returns a summary of the batch, an optional reason in `blocked` and any server-side data needed to verify the exact plan. Include input hashes, costs, limits and provider choices. This function must be deterministic and free.
- `execute(batch)` runs the approved selection and returns a local results path. Validate the inputs again at the point of use. The product enforces its limits and stores the configuration with its evidence.
- `review(request, response)` serves read-only history and evidence. Supply trusted local links to `historyPage`. Omit the first three functions for a read-only server.

The server accepts same-origin JSON submissions. A review expires after five minutes or a new preview. Paid execution requires explicit consent and an unchanged proposal. Only one batch runs at a time. The host machine and local processes must be trusted.
