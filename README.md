# <img src="docs/images/snufflepig.svg" width="35" alt=""> SnufflePig

<!-- kit:badge -->
`kit: compliant`
<!-- /kit:badge -->

**A proving ground for your product.** *Sniff out issues before your users do.*

SnufflePig is a local testing framework for developers and AI coding agents. Try a situation someone might encounter, run the parts of your product you care about and simulate the rest. Save the evidence so someone else can check what happened.

## Try this in your project

**Copy this into your coding agent.** Open your project, fill in the brackets and write **unsure** for anything you want help with.

```text
Help me explore my product with SnufflePig. Read my project's instructions
and https://github.com/mattchan-dev/SnufflePig/blob/main/docs/agent-guide.md

What is someone trying to do? [A situation or goal]
What do I want to learn? [My question or decision]
What should change? [Designs, versions or actions to try]
What must stay the same? [Starting conditions, inputs or limits]
What should we measure? [The outcome I care about]

Inspect my project. Suggest a typical case and two variations I might
overlook. Explain what would run, what we'd simulate and what we'd
assume. Show a blank results table and flag anything we can't measure.
Stop before editing files or running tests.
```

The two pear examples use the same plush robot, CrochetBot. One tests how the code responds to a pat. The other compares two designs for the same arm.

<details>
<summary><strong>See a filled-in example with PressZero</strong></summary>

```text
Plan a SnufflePig experiment. Read my project's instructions
and https://github.com/mattchan-dev/SnufflePig/blob/main/docs/agent-guide.md

What is someone trying to do? Get help from a bank, airline or pharmacy by phone.
What do I want to learn? Where does PressZero struggle when calls go off script?
What should change? The goal, the business's replies and the timing of surprises.
What must stay the same? The current app build, settings and simulated services.
What should we measure? Goal completion, recovery and accuracy of the call summary.

Identify the current build and read the existing scenarios. For each
goal, plan a routine call and a version with one curveball. Try a
dropped transfer, a wrong date or a request to speak to the caller.
Suggest two more surprises based on the app's code. Look for problems
even when the call checks pass. Show a blank results table and flag
what a fixed script can't test.
Stop before editing files, placing calls or running tests.
```

</details>

<details>
<summary><strong>See a filled-in example with the pear’s behavior</strong></summary>

```text
Plan a SnufflePig experiment. Read my project's instructions
and https://github.com/mattchan-dev/SnufflePig/blob/main/docs/agent-guide.md

What is someone trying to do? Pat CrochetBot while hugging the pear.
What do I want to learn? When does a pat change the pear's response?
What should change? Pat during the hug, at release or just after release.
What must stay the same? C++ build, starting state, squeeze and pat strength.
What should we measure? The gesture and when each arm command changes.

Use Pear Playground to plan the same squeeze with three pat timings.
Show the sensor reading and both arm commands in a blank results table.
Explain what we'd still need to measure on a physical pear.
Stop before editing files or running tests.
```

</details>

<details>
<summary><strong>See a filled-in example with the pear’s arm design</strong></summary>

```text
Plan a SnufflePig experiment. Read my project's instructions
and https://github.com/mattchan-dev/SnufflePig/blob/main/docs/agent-guide.md

What is someone trying to do? Get a stronger hug from the same plush pear.
What do I want to learn? Which arm design squeezes harder for the same air use?
What should change? Only the shape of CrochetBot's pneumatic arm, A or B.
What must stay the same? Material, mount, load, starting pose and pressure steps.
What should we measure? Predicted squeeze force, curl angle and air use.

Check which measurements the model supports. Two shapes can use different
amounts of air at the same pressure. Show how to compare them at equal
air use, or explain why we can't. Show a blank comparison table.
Stop before editing files or running simulations.
```

</details>

<details>
<summary><strong>Try the pear example without a project</strong></summary>

Use a fresh workspace with Node.js 22 or later.

```text
Clone https://github.com/mattchan-dev/SnufflePig into this workspace.
Read docs/agent-guide.md. From the SnufflePig folder, run
node snuffle.mjs run pear --json
Inspect the saved events. Which checks passed? Why did one squeeze
lead to two hugs? Show me the first different reading, the first
different command and the path to the report.
```

</details>

<details>
<summary><strong>Run the plan once you agree on it</strong></summary>

```text
Use the plan we agreed on and the project instructions. Read
https://github.com/mattchan-dev/SnufflePig/blob/main/docs/agent-guide.md
Connect SnufflePig to the existing code or model in my project.
Keep the setup and recordings here. Run the approved cases locally
without physical devices or paid services. Record the version and inputs
for each case. Show the results side by side and link to the evidence.
If the results don't settle my question, explain what remains unknown.
```

</details>

A fair comparison holds other conditions steady so you can tell what made a difference. It can still end without a clear winner.

[Watch a PressZero replay](docs/demos.md#replay-a-saved-call) · [Explore Pear Playground](docs/demos.md#pear-playground) · [Try it yourself](#try-it) · [Quick guide (PDF)](docs/quick-guide.pdf) · [Blueprint](BLUEPRINT.md) · [Agent guide](docs/agent-guide.md) · [MIT](LICENSE)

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

To choose a batch in your browser, run `node snuffle.mjs studio pear` and open the local address it prints. Select one pressure dip or both. Check the diagram, choose **Review run**, then **Start run**. Open a result in **Runs** to see the commands. The example runs locally for free.

**Runs** shows the active batch, waiting batches and saved results. Use **New run** to review another batch while work continues. Batches run one at a time in approval order. Remove waiting batches or cancel an active batch when the adapter supports it. The local plan runner checks cancellation between scenarios. Leaving the page keeps the queue running. Stopping Studio drops waiting batches.

**Prefer a visual walkthrough?** [Download the project](https://github.com/mattchan-dev/snufflepig/archive/refs/heads/main.zip), unzip it and open `docs/quick-guide.html` in your browser. Try both pressure readings.

## Who does what?

![An engineer sets a goal, a coding agent connects the product and SnufflePig inspects the recording.](docs/images/who-does-what.jpg)

- **You set the goal.** “Find a way the pear might annoy someone. Keep the tests offline.” You decide which surprises need a fix.
- **Your coding agent investigates.** It connects the product, writes scenarios and tries new cases even after a test passes.
- **SnufflePig runs the tests.** It checks the plan and records what happened. You or a new agent can follow the evidence without the original chat.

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

**PressZero** can explore many calls on the same app build. What happens when a bank drops a transfer, an airline offers the wrong date or a pharmacist asks for the caller? Compare the call timeline with what the app tells the caller.

The [shared Studio](CONTRIBUTING.md#connect-the-studio) handles selection, setup diagrams, batch review and searchable history. Each project supplies its own scenarios, checks and specialized replay.

### Where does the code live?

| What you want to try | Where it lives | Available here |
| --- | --- | --- |
| SnufflePig and the JavaScript pear | [Framework](src/) and [example](examples/) | [Run it locally](#try-it) |
| CrochetBot’s Pear Playground | The private CrochetBot project owns the simulator, C++ behavior and tools to record and replay gestures. | [Walkthrough and screenshots](docs/demos.md#pear-playground) |
| PressZero call review | The private PressZero app owns the call adapter and viewer. It reads older Bug Hunt calls in place. | [Call list](docs/demos.md#presszero-call-review) · [Replay and verdict](docs/demos.md#replay-a-saved-call) |

The public checkout includes the framework and example. The two product dashboards are private. The walkthrough shows them with synthetic inputs. For your own product, commit the adapter and plans [in your project](CONTRIBUTING.md#use-your-own-project) and keep recordings out of Git.

[Read both case studies](docs/case-studies.md) · [Explore the design](BLUEPRINT.md)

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
