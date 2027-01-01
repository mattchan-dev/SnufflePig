# <img src="docs/images/snufflepig.svg" width="35" alt=""> SnufflePig

<!-- kit:badge -->
`kit: compliant`
<!-- /kit:badge -->

**A proving ground for your product.** *Sniff out issues before your users do.*

SnufflePig is a local testing framework for developers and AI coding agents. Try a situation someone might encounter, run the parts of your product you care about and simulate the rest. Save the evidence so someone else can check what happened.

[Try it](#try-it) · [Quick guide (PDF)](docs/quick-guide.pdf) · [Blueprint](BLUEPRINT.md) · [Agent guide](docs/agent-guide.md) · [MIT](LICENSE)

## One squeeze, two hugs

CrochetBot is a plush pear that hugs back. What happens if you keep holding it?

![The pear hugs for four seconds, rests, then hugs again before the person lets go.](docs/images/double-hug.jpg)

We tried the same six-second squeeze twice. We changed just one pressure reading for 20 milliseconds.

![A dip to 0.8 kPa produces one hug command. At 0.7 kPa a second hug starts during the same squeeze.](docs/images/hug-timeline.png)

**Both tests passed.** The first hug stopped within four seconds each time. At 0.7 kPa the controller mistook the dip for a release and asked for another hug. Should it wait until someone actually lets go?

## Try it

The example reproduces that surprise with a small [JavaScript toy](examples/pear.mjs). You only need Node.js 22 or later. It works offline without an account, hardware or model access.

```sh
git clone https://github.com/mattchan-dev/snufflepig.git
cd snufflepig
node snuffle.mjs run pear
```

You’ll see two passing checks, one hug in the first case and two in the second. Open the printed `report.html` path in a browser. Select a case and follow its evidence links to see when each command changed. Each run has its own folder. Change a pressure in [the plan](examples/plans/pear.json) and run it again.

**Prefer a visual walkthrough?** [Download the project](https://github.com/mattchan-dev/snufflepig/archive/refs/heads/main.zip), unzip it and open `docs/quick-guide.html` in your browser. Try both pressure readings.

## Who does what?

![An engineer sets a goal, a coding agent connects the product and SnufflePig inspects the recording.](docs/images/who-does-what.jpg)

- **You set the goal.** “Find a way the pear might annoy someone. Keep the tests offline.” You decide which surprises need a fix.
- **Your coding agent investigates.** It connects the product, writes scenarios and tries new cases even after a test passes.
- **SnufflePig runs the tests.** It checks the plan and records what happened. You or a new agent can follow the evidence without the original chat.

Try asking your coding agent to investigate.

> Read `docs/agent-guide.md`. Run the pear example. Which input changed first? Which command changed next? Cite the events and suggest a test that could disprove your explanation.

## Do I need a finished product?

No. Choose the question, then decide what needs to run.

| What you have | What you can learn |
| --- | --- |
| No product yet | Send a pretend “Hug” at 260 ms. If the recorder logs 280 ms, fix the recorder. |
| Behavior code | Feed in simulated pressure. When does the code ask for a hug? |
| Firmware | With simulated sensors and pumps, can the controller handle a delayed reading? |
| Physical robot | How long do the arms actually take to open after the stop command? |

## Two products, two dashboards

**CrochetBot** needs a timeline of pressure readings and hug commands. Its designers also want to compare predicted grip and air use before building an arm.

**PressZero** needs a call timeline. The app saved a result when a simulated bank call ended. That still left a question open. Did the caller resolve the dispute?

The framework supplies an offline report and a recording reader. Your project’s agent can use it to build the right view. A reusable dashboard starter and automatic comparisons of proposed fixes are planned.

[Read both case studies](docs/case-studies.md) · [Connect a product](CONTRIBUTING.md) · [Explore the design](BLUEPRINT.md)

**Status** · Early prototype. This repository contains the standalone toy and case summaries. Each project keeps its own integration private.

## How a test runs

```mermaid
flowchart LR
    Plan[Scenario and setup] --> CLI[SnufflePig CLI]
    CLI --> Adapter[Product adapter]
    Adapter <--> Product[Product under test]
    Adapter --> Recording[Saved events and checks]
    Recording --> Report[Offline report]
    Recording --> Brief[Agent brief]
```
