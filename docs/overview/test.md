# test

covers: test/
fingerprint: test/=449834aa6b59e4ef2997fd11546e6ce8b6f5362d
last-confirmed: codex-shared-workbench

The Node test suite uses synthetic data. Kit also runs the command line example to collect evidence.

- `test/cli.test.mjs`: Exercises offline runs and error handling in a temporary checkout.

- `test/docs.test.mjs`: Verifies links and images in the public guides.

- `test/pear-proof.sh`: Runs the public pear plan and compares the saved hug times and questions.

- `test/pear.test.mjs`: Checks toy behavior, adapter inputs and recording integrity.

- `test/project.test.mjs`: Exercises the project API and offline report generation.

- `test/studio-proof.mjs`: Runs one and both pressure cases and checks both report links. Chromium also checks stale pages, filtering, approval and retrying available failures from a saved synthetic batch.

- `test/studio.test.mjs`: Checks offline execution, result links, escaping, paid approval, queue order and cancellation with synthetic cases.
