# test

covers: test/
fingerprint: test/=b9b1009e9f0fe18062441c25e172a633ef34d66a
last-confirmed: codex-kit-release-20

The Node test suite uses synthetic data. Kit also runs the command line example to collect evidence.

- `test/cli.test.mjs`: Exercises offline runs and error handling in a temporary checkout.

- `test/docs.test.mjs`: Verifies links and images in the public guides.

- `test/pear-proof.sh`: Runs the public pear plan and compares the saved hug times and questions.

- `test/pear.test.mjs`: Checks toy behavior, adapter inputs and recording integrity.

- `test/project.test.mjs`: Exercises the project API and offline report generation.

- `test/studio-proof.mjs`: Opens the local pear interface and checks the selected recording. It can also capture browser evidence.

- `test/studio.test.mjs`: Checks offline execution, result links, escaping and paid approval with synthetic cases.
