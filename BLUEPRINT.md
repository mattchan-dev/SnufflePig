# SnufflePig blueprint

[Quick guide](README.md) · [Case studies](docs/case-studies.md) · [Connect a product](CONTRIBUTING.md)

**A proving ground for your product.** A person asks a question. Their coding agent finds an experiment that might challenge an assumption. SnufflePig runs it and preserves enough evidence for someone else to check the answer.

This is the design behind the framework. It uses CrochetBot and PressZero as case studies. All commands here run against the standalone example unless marked as future work.

| Available in this repository | Design goals |
| --- | --- |
| A local Node.js runner, adapter example and editable plan | Project setup guided by the developer’s existing coding agent |
| A virtual clock and two cases in a toy controller | Product-specific models, simulated users, devices and real components |
| A validated recording, compact brief and offline report with event links | A reusable dashboard starter and comparisons across builds |
| An illustrated walkthrough of the example | Views built and maintained by each product’s coding agent |

## 1. Who does what?

**You set the goal. The agent chooses what to try next. SnufflePig makes each experiment repeatable.** The agent works in your editor. Once the plan is ready, a developer or an automated build can run it again without an AI session.

| Who | What they own | One continuous squeeze |
| --- | --- | --- |
| Product team | Decide what matters, which requirements apply and what the agent may run. | “A hug can last up to four seconds. Could I get two hugs without letting go?” |
| Coding agent | Connect the project, write scenarios, question assumptions and choose the next experiment. Propose a fix when the evidence supports one. | “I’ll hold contact constant and change one pressure reading. If the code mistakes that dip for a release, I expect a second hug.” |
| SnufflePig framework | Show available tests, validate the plan, launch the adapter within limits and return the recorded inputs, events, checks and open questions. | Both attempts passed the first-hug timing rule. One recorded a second request. The framework can show exactly when. |
| Product adapter | Run the selected product code or model. Supply inputs, manage timing, capture responses and apply the project’s evaluation rules. | Feed a reading to the real C++ behavior every 20 ms. Record the arm commands. Physical movement remains outside this test. |

**Who writes the adapter?** The agent can write it during setup. The product repository keeps it alongside scenarios and evaluation rules. On later runs SnufflePig calls that same adapter. The next agent can explore new cases using the same setup.

### What makes this AI-first?

Ask your agent to **find a way the product could disappoint someone while every existing check passes**. SnufflePig gives it enough information to do that work and gives you a way to check its conclusions.

1. **Discover what is possible.** The agent reads the change and the intended behavior. SnufflePig describes the available inputs, units, limits, assumptions and observable outputs. The agent can see when a setup cannot answer the question.
2. **Try to disprove an assumption.** The agent states a prediction, keeps a control case and varies one condition. SnufflePig runs the selected cases. A sweep can run without the agent choosing every value. The agent uses the results to choose the next question.
3. **Keep the test honest.** An agent may edit both code and tests. For a verification run, the framework should compare the actual setup, cases and rules with the approved baseline. If any changed, show the difference and withhold the claim that the original issue was fixed.
4. **Hand the investigation to a fresh session.** A person and an agent can inspect the same evidence. Each works within its own permissions. A person can read the timeline. An agent can start with a short structured brief and follow event numbers into that same recording. Neither needs the previous chat.

The framework needs no hosted model or account. The developer’s chosen agent supplies the reasoning.

### How could an agent fool itself?

Suppose a hug command lasted 4,020 ms against a 4,000 ms limit. For the proposed verification workflow, preserve the failing example, build, setup, rule and original recording. Let the agent propose a change and rerun the case. Have SnufflePig report the differences before the agent draws a conclusion.

- **Code changed.** If the real behavior now stops at 4,000 ms under the same conditions, the evidence supports a fix for that case.
- **Rule changed.** A 4,100 ms limit would turn the original result green. The request still exceeds the approved limit.
- **Product replaced.** A stand-in can stop perfectly on time. The real behavior remains unverified.

A team can approve a new rule or setup separately. Preserve the original result so the next agent can see which question each test answered.

## 2. The test plan

### Five decisions in a test plan

| Question | Term | Pear example |
| --- | --- | --- |
| Which part of the product are we evaluating? | Test scope | The C++ behavior that decides when to start and stop a hug. |
| What situation should the product handle? | Scenario | Someone squeezes the pear, keeps holding it, then lets go. |
| What runs, what do we simulate, and which assumptions and settings apply? | Test setup | Run the C++ behavior with simulated readings every 20 ms. State whether we inject noise or delay. Record arm commands. |
| What do we measure and what counts as success? | Evaluation | Measure how long the hug request lasts and count repeats. Limit the first hug to four seconds. Report repeats as observations. |
| Which test cases should we try and how do we generate more? | Exploration plan | Start with a six-second hold. Sweep the release time across the cutoff. Try a new scenario with a pat during the hold. |

A **scenario** describes a situation. A **test case** fixes the details for one example of it, such as a 6,000 ms hold starting at 100 ms. An **attempt** runs that case once with a specific setup and build. The same case can run with clean or noisy readings. A **run** groups the attempts.

An **evaluation** can contain both **metrics** and **checks**. A metric is a measurement, such as 4,020 ms. A check applies a rule, such as “at most 4,000 ms.” A team can explore a metric before deciding on a limit. SnufflePig shows measurements without agreed limits as observations and makes no pass claim for them.

### What the developer controls

The developer sets the goal, acceptable behavior and permissions. The coding agent can propose criteria, choose cases, write fixtures and explain results. Approved criteria live in the product repository with their source and version. Changing them is a separate reviewable decision. A proposed fix must face the same rules that found the problem.

The agent handles the setup and explains any choices that affect what we can conclude. The developer can change the defaults, challenge an assumption or ask for another setup. A remaining uncertainty only blocks conclusions that depend on it.

### Who writes scenarios?

**SnufflePig should give people and coding agents a common way to write scenarios.** Each product supplies its own actions, constraints and examples. A person can also bring a scenario they already have and skip the writing step.

**The framework supplies the workflow.** Start from a goal, find a similar example, draft a variation, check it and preview what will run. The first release can do this with a short writing guide and the existing project description and plan preview. If a draft is invalid, point to the offending field or step and explain how to correct it.

**The product supplies the vocabulary.** During setup the coding agent connects the product’s existing guide, examples and checker. For a new project, it starts with one working example and the inputs the adapter actually accepts. The writer can be a developer, their coding agent or a specialized tool such as PressZero’s script writer.

**The writer leaves the outcome open.** “Someone squeezes the pear for six seconds” is a scenario. A pressure dip belongs to the test setup. Whether a second hug is acceptable belongs to the evaluation. The writer can suggest a rule for review.

| Stage | CrochetBot | PressZero |
| --- | --- | --- |
| Brief | Keep holding the pear after a hug ends. | Choose a case seed with a goal, a business, a member and possible complications. |
| Draft | Set the hold duration in the case. In the setup, vary one pressure reading. For an arm study, choose the geometry and load. | Use the existing scenario guide to describe the business steps, member reactions and expected outcomes. |
| Validate | Reject unsupported units, timing or combinations. Distinguish replay of a stored solution from a new solve. | Reuse the native checker. Verify that the scenario still matches the checked version. |
| Review | Check that the simulated contact stays continuous and the decision is observable. | Walk through what each participant could see or hear, including one bad path. Check for unreachable cues. |
| Preserve | Keep the inputs, setup, assumptions and evidence with the proposed test. | Preserve the scenario revision. Keep a participant’s private information out of the other participant’s instructions. |

A scenario writer may use a model to draft a conversation, a script to generate variations or a person’s example. The resulting scenario has to pass the same product checks. Scenario authoring is optional at runtime. A saved scenario should run independently of the writer.

## 3. A small shared core

```text
Developer, coding agent or CI
            |
      describe / plan / run
            |
      Product adapter  <-->  Chosen product components
            |                         +
            |                 Simulated surroundings
            v
      Attempt folder   -->   Reader   -->   Brief or project dashboard
```

### Three interfaces to settle early

| Interface | What the framework needs to know | What can change independently |
| --- | --- | --- |
| Project description and test plan | Which test scopes, scenarios, setups, parameters, assumptions and evaluations are available. Which concrete cases the developer selected. | A coding agent can write the plan, a developer can edit it, or a generator can supply more cases. |
| Product adapter | Accept one resolved request and an empty output directory. Run within declared limits, then report what actually ran. | An adapter can drive a C++ executable, a phone app, a simulator or a bench fixture. The product owns its timing and feedback loop. |
| Attempt recording | Capture the resolved inputs, versions, assumptions, ordered observations, measurements, verdicts and references to evidence. | A CLI, a coding agent, CI and a future dashboard can read the same files without launching the product. |

The current CLI resolves the plan, loads a trusted adapter module and writes its return value to a fresh folder. The adapter owns the fast feedback loop. Ticks, sensor reads, audio frames and device deadlines stay local to the product. An AI model need not make a decision on every sample.

### What should SnufflePig provide for adapters?

**Every run needs an adapter. A scenario can have any author.** An adapter translates one test case into actions the product understands and turns the product’s responses into evidence. The agent can write it once during setup. From then on the same adapter works for a developer, another agent or an automated build.

**SnufflePig supplies a working example and a way to test it.** Ship one small adapter, a sample request, an example recording and reusable checks for missing events, invalid results and cleanup. The framework can verify file structure, evidence references and declared limits. It needs a product reference to tell whether a recorded event is faithful.

**The coding agent connects the real product.** Reuse the project’s existing test entry point and map its inputs and outputs. Keep the adapter and a small reference case in the product repository. Let each product keep its own simulation clock and programming language.

**Two checks tell us different things.** A well-formed file can still be wrong. For CrochetBot, the bridge may return “Hug” for the 260 ms input while the adapter records it at 280 ms. A reference case catches that shift. For PressZero, compare the call room’s hangup event with the saved recording. Neither check decides whether the user liked the hug or resolved a dispute.

**Keep the first release small.** One request in, one recording out. Wrap an existing runner when possible. If two integrations need the same helper, move it into the framework.

### When the product does not exist yet

Give the adapter an independent fixture with a known answer. If a fake controller sends “Hug” at 260 ms and the saved event says 280 ms, the recorder is off by one step. No product code is required to find this problem. Then run a separate integration case through the real controller. Each test establishes something different.

## 4. Choose what to run

**Test scope** is the part of the product we want to evaluate. **Fidelity** is how closely each surrounding component represents its real counterpart. A single-component test can use detailed sensor recordings. An end-to-end software test can run in a simplified world. A single realism score hides that difference.

### Assumptions and parameters

An **assumption** is something we take to be true for this test. A **parameter** is a value we can set. For example, the ideal sensor model assumes pressure readings arrive immediately. Its delivery delay is 0 ms. We can challenge that assumption by trying 40 ms while keeping the same squeeze.

For the runnable pear, the user holds on for six seconds. We assume immediate delivery of one pressure reading every 20 milliseconds. Only the simulated reading at 4,500 ms changes. The product sees pressure. The evaluator can also see the continuous contact.

### One crossing, several test boundaries

Imagine a cyclist entering a crossing in a simulated town. The agent can vary arrival time, visibility and speed. To explore the planner cheaply, it supplies objects directly. To test perception, it uses labeled images. To look for failures caused by interactions, it runs the integrated path on a selection of both surprising and ordinary cases.

```text
World → Sensor frames → Perception → Object list → Planner → Control
  ↑                                                             |
  └──────────── Simulated vehicle motion and feedback ────────────┘
```

| Question | What actually runs | What we supply or replace | What the result covers |
| --- | --- | --- | --- |
| Can perception find the cyclist? | Production perception | Rendered frames or labeled recordings. Stop at the object list. | Detection, location and timing against independent labels on those inputs. |
| How does the planner behave with accurate information? | Production planner | Supply ideal object lists directly. No images or detector required. | Decisions given those objects. Perception remains untested. |
| How robust is the planner? | Same planner | Add a specified delay, error or missed observation to the supplied objects. | Response to that particular disturbance. Its frequency in real use is unknown. |
| How do the parts interact? | Production perception, planning and control | Simulate sensors and vehicle physics. Feed actions back into the next scene. | Integrated software behavior in that world. Physical hardware remains outside the test. |

A test setup can also replace a middle stage. For example, real perception can feed a scripted planner that sends commands to the real controller. That can isolate controller behavior. The scripted planner breaks the production path, so the report names it as a substitute. We reserve **end-to-end software** for a connected run through every production stage in the declared path. An injected fault on that path must also be visible in the label.

### Where to substitute a component

The adapter replaces a component at the interface its consumer already uses. A planner that consumes object lists should see the same fields, units, coordinate frame, identities, observation times and update cadence from the real detector and the substitute. Supply any additional inputs it needs, such as vehicle state. If the software exposes no such interface, the adapter cannot claim to test that slice until the product provides one.

| Implementation | Role |
| --- | --- |
| Product code | Run the specified build of that component. |
| Ideal substitute | Provide the agreed output from known world state, respecting the declared visibility and timing assumptions. |
| Simplified model | Approximate the component’s response to changing inputs, such as a detector with limited range. |
| Recording | Deliver an existing signal at its recorded times. A fixed sequence cannot react to a changed trajectory. |
| Omitted | Leave a component out when nothing under test needs its output. |

**Fault injection is an independent choice.** Place it on a connection. The same delay can affect either an ideal feed or output from production perception. Keep the original observation timestamp and the actual delivery time. For a missed observation, define whether the consumer receives an empty list or receives no message. Those exercise different behaviors.

### Keep three accounts of what happened

Suppose a cyclist is visible at 2,000 ms and an ideal object update is delayed by 200 ms. These times illustrate the experiment.

| Record | Example | Who can read it |
| --- | --- | --- |
| World truth | Cyclist present at 2,000 ms | Simulator and evaluator |
| Delivered observation | Object captured at 2,000 ms, delivered at 2,200 ms | Planner through its normal input |
| Product response | Plan and command with their own timestamps | Recorder and evaluator |

The software sees only its normal inputs. The evaluator can measure delay from visibility to delivery separately from delay between delivery and a decision. When production perception runs, also capture its unmodified output before injecting errors. That distinguishes a detection miss from an injected omission. A seeded disturbance is part of the case. Accidental data loss by the recorder is a test fault.

### Two setups test the same pear behavior

**Both the ideal-input test and the current Playground evaluate behavior only.** They run the same C++ decision code. The difference is how we create the inputs and show the outputs.

| Test scope | Test setup | Inputs and outputs | What we can evaluate |
| --- | --- | --- | --- |
| Behavior only | Ideal inputs | Supply exact pressure values. Record the C++ arm commands directly. | When the code requests a hug or rest and whether it repeats. |
| Behavior only | Playground | Convert touches and movement into simulated readings. Animate the arms toward the C++ targets over time. | How the same decisions respond to a person’s gestures and modeled readings. |
| Controller | Simulated devices | Run portable sensor processing and control code with synthetic device readings and a simple pump model. | Control transitions and fault handling. |
| Controller | Pneumatics model | Run the same firmware with coupled models of air, valves, pressure and arms. | Response to modeled leaks and actuator delays. |
| Target firmware | Board in the loop | A fixture supplies inputs and observes outputs on a Teensy. | Target execution and the connected I/O paths. |
| Assembled product | Physical bench | Instruments measure the board, sensors and actuators during controlled interactions. | Physical behavior under recorded bench conditions. |

These rows describe possible product setups. The packaged example uses an independent JavaScript controller and a simulated pressure signal. It has no device or firmware dependency.

## 5. The two case studies

### CrochetBot

A simulated squeeze exercised the actual behavior code. Each first hug met its duration limit, while changing one reading produced a second command. The product question is whether a brief dip should count as release. Timing the command alone cannot establish how a physical arm moved.

An arm study asks a different question. Inspecting an exported 3D shape can reveal geometry problems. A mechanical solver can estimate grip for a given suction. Replaying stored results can compare earlier designs. Each requires its own adapter or setup, and none measures the release time of a real arm.

### PressZero

A scripted caller disputed a bank charge. The real application and server ran against local substitutes for the phone service and participants. The hangup and saved result confirmed a working call lifecycle. Determining whether the caller achieved their goal would require evidence about the outcome of the conversation.

An integration should preserve the product’s script writer, checker and role boundaries. A business participant gets the information it could see or hear. The evaluator can read the goals of both sides without giving a participant the answer.

[Read the examples and their limits](docs/case-studies.md). The original project code, drawings and raw recordings are outside this repository.

### Recordings

**One attempt is one execution of a test case with a specific test setup, build, seed and initial state.** A run groups attempts for convenience. Its ID comes from the parent directory. A run can repeat a case or compare builds or test setups. Each attempt must be readable on its own.

```text
runs/<run-id>/<attempt-id>/
  attempt.json       Identity, inputs, versions and test boundary
  trace.jsonl        Ordered events, one JSON object per line
  result.json        Metrics, check outcomes and evidence references
  media/             Optional recording or image
```

The current runner writes the three required files inside each attempt folder and a `run.json` index for the completed run. Media is a future extension. An attempt’s identity comes from the resolved request. A reader must match it to the ID from the index.

| File | What it tells us |
| --- | --- |
| `attempt.json` | Product, build, scenario, scope, adapter version, settings, assumptions, required checks and exclusions. Git revision and tracked changes are best-effort metadata. |
| `trace.jsonl` | One event per line. `seq` starts at 1, `atMs` never decreases, `source` identifies the observer, `kind` names the signal and `data` holds its value. Events can share a time. |
| `result.json` | Overall status, executed components, checks, open questions and links back to events by sequence number. A check states what it evaluated, expected and observed. |

For the toy, a recorded event looks like this.

```json
{"seq":5,"atMs":4500,"source":"adapter","kind":"pressure","data":{"kPa":0.7}}
```

Event 6 restores normal pressure. Event 7 requests a second hug. Event 8 is the first release of the user’s hands. The adjacent 0.8 kPa case has no second hug command. The check only considers the first hug’s duration. Reporting the repeat as an open question keeps the evidence separate from the team’s decision.

The reference reader checks sequence numbers, event order, required results, declared coverage and evidence references. A syntactically valid recording can still misrepresent product behavior. Test the adapter against an independent example. A Git revision alone cannot recover untracked changes, dependencies or an external model.

## 6. How to use the prototype

```sh
node snuffle.mjs describe pear
node snuffle.mjs plan pear
node snuffle.mjs run pear
```

Use the printed run folder in place of `RUN_FOLDER`.

```sh
node snuffle.mjs brief RUN_FOLDER --json
node snuffle.mjs inspect RUN_FOLDER --json
node snuffle.mjs report RUN_FOLDER > review.html
```

`describe` shows what the adapter accepts. `plan` resolves all selected cases before product execution. `run` starts a fresh attempt for each case. `brief` groups the results and `inspect` returns each full attempt. The runner imports trusted project modules during discovery and planning. A plan preview skips product execution but still loads adapter code.

Each new run includes a standalone `report.html`. The `report` command can recreate it from an existing recording without loading an adapter. Use [`--project`](CONTRIBUTING.md#use-your-own-project) to run trusted adapters kept outside the framework.

The example plan is [editable JSON](examples/plans/pear.json). The [adapter](examples/adapters/pear.mjs) supplies a virtual clock, and the [toy controller](examples/pear.mjs) is unaware of the expected answer. [The framework](src/cli.mjs) handles discovery, execution and storage.

### Proposed process boundary

As integrations grow, support one explicitly trusted executable per adapter. Supply a resolved request file and an empty output folder. The product can use an existing script, native executable or test harness. Validate required inputs and declared permissions first. Give the adapter a bounded lifetime, close resources on interruption and keep partial output separate from completed runs.

### Time, randomness and memory

Use a virtual clock for deterministic product loops. The adapter supplies time and a seeded random source where the product supports them. Keep separate seeds for changing the world and changing the product’s own behavior. Log their resolved values when used. The exploration plan can fix one while varying the other.

Use real time for a physical board, streaming audio and live services. Never promise an identical rerun from a seed when outside services participate. A repeat is a new observation. A known random seed helps reproduce generated actions, while a recording preserves what actually happened.

Default to a fresh fixture for each attempt. For relationship tests, keep a sequence of sessions in one case. Explicitly power-cycle between sessions, preserve only the intended persistent memory, and record elapsed time while powered down. Restore a copy of the starting snapshot for the next attempt. Skip idle time only when the product defines an equivalent advance operation.

## 7. Find a new case

A developer can start with an interaction that usually works. The coding agent looks at the change, the product’s requirements and the gaps in previous runs. It can then suggest where a variation might reveal a problem. The exploration plan makes those choices visible and limits how far to go.

| Method | What changes | Example |
| --- | --- | --- |
| Select a test case | Choose a known example. | Hold for six seconds, then release. |
| Sweep a parameter | Vary one value systematically within a scenario. | Move the release time across the expected cutoff in 20 ms steps. |
| Generate variations | Sample valid combinations using a recorded seed. | Vary squeeze strength, hold time and release speed within the supported ranges. |
| Propose a new scenario | Change the sequence of actions or the user’s goal. | What if someone pats the pear while still squeezing it? |
| Change the test setup | Keep the case and change how a component behaves. | Repeat the same hold with delayed pressure readings. |

A new scenario may require an additional input or evaluation rule. The agent checks what the adapter supports first. It can propose a small addition to the product repository when needed. If the expected outcome is uncertain, it can collect measurements and flag the open question.

**Report what the product actually experienced.** For example, a short release might never reach the behavior code because the simulated pressure stayed above the release threshold. Record both the intended action and the delivered reading. A case that never exercised the intended condition leaves a coverage gap. Use separate random streams so changing sensor noise leaves the scripted user’s actions intact.

### Outcomes and evidence

| Outcome | Meaning | How we use it |
| --- | --- | --- |
| Pass | At least one required check was defined and all required checks ran with adequate evidence and passed. | Include in valid results. |
| Fail | A valid observation violated a required product rule. | Open a finding with expected, observed and evidence. |
| Invalid | A setup, simulated user, simulator or recorder fault broke the test. | Repair the test. Keep it out of the product pass rate. |
| Inconclusive | The run completed but the evidence cannot decide a required question. | Keep visible and request better evidence. |
| Unavailable | An optional check has no matching observation in this setup. | Exclude that check and show the coverage gap. |

Use the first four outcomes for attempts. “Unavailable” applies only to optional checks. A broken setup invalidates the attempt. Otherwise a demonstrated failure takes priority over an inconclusive check. Any unresolved required check prevents a pass. A metrics-only attempt has an inconclusive verdict with the reason “no acceptance rule” and retains its measurements. Keep other findings even if an attempt becomes invalid. An independently confirmed critical violation still blocks the run.

For CI, reserve exit 0 for a nonempty selection of passing attempts, 1 for a demonstrated product failure and 2 for a configuration, execution or evidence problem. Report every outcome in the run summary. Never retry a product failure into a pass. Record retries as separate attempts and show failures, invalid attempts and inconclusives beside the valid pass rate.

### Who evaluates the result?

- Product code reports what it decided. The environment records what actually reached the other side. A requested gesture is a claim about intent. A simulated pressure reading is evidence about a model. Neither is a bench measurement.
- Deterministic checks decide observable limits, timing, privacy and regression gates. Record the check version, the observation window and evidence for each decision.
- An optional AI or human review can assess qualities such as whether a gesture felt repetitive or a call sounded natural. Save the rubric, reviewer or model version and supporting events. Advice cannot erase a failed hard check. A later review gets its own record pointing to the original.
- Record the likely fault owner separately from severity. A simulated PressZero caller that missed a card is different from the app failing to display the card. If the trace cannot distinguish them, keep the finding unassigned.

## 8. The project’s dashboard

**SnufflePig supplies the starting point.** The reader validates saved attempts and the local HTML report links to their events. The proposed dashboard starter adds run selection, comparison controls and sample recordings for checking the display. Opening a saved result must never start a new test.

**The project’s coding agent builds and maintains the view.** It starts with the first useful question, connects the reader and chooses the representation. A 3D arm view belongs with a mechanical project. A call timeline belongs with the call application. Both should make a claim traceable to the exact event, setting and build.

| Shared view | Pear | PressZero |
| --- | --- | --- |
| Run list | Build, case, setup, outcome | Same, with optional recorded spend |
| Playback | Recorded pose or video, when available | Call video and audio |
| Timeline | User input, sensor reading, decision, command and observation | Member actions, conversation, hold, handoff and line output |
| Inspector | Requested curl versus observed movement, reasons when logged | What the phone assistant said versus what the other party heard |
| Findings | Missed deadline with elapsed time and state | Rule violation with the relevant line events |

Test the view with a known event. Change that event, verify the visible value changes, then remove the observation and verify the view shows a gap. When a user hands a finding to another agent, share the run, attempt and event numbers together with the question. Include private text or media only when explicitly permitted.

Three actions need distinct names.

- **Replay** reads an existing recording. It never starts the product or calls a provider. When a renderer reconstructs a pose, label it as reconstructed and identify the renderer version.
- **Re-run** starts the product with the captured inputs or the same scenario policy. It creates a new attempt. A recorded environment may ignore changed product actions. A responsive world should recompute consequences from the new actions.
- **Compare** aligns two attempts by a shared landmark, such as the confirmed hug, and shows the first meaningful divergence. Show raw times as well. Compare common observations across test setups. Reserve “regression” for equivalent cases, checks, fixtures and setups where the relevant change is the build.

## 9. Boundaries and failure handling

The following are design requirements for broader deployments. Today’s prototype reads trusted local files and runs trusted local code. It does not sandbox adapters, validate arbitrary downloaded recordings, enforce provider budgets or operate physical devices.

| Risk | Design decision | Verification |
| --- | --- | --- |
| A recording contains instructions addressed to an AI | Treat transcripts, filenames, logs and event text as untrusted evidence. Restrict commands and permissions independently of the model. | A fake instruction in a transcript cannot authorize another run or change a rule. |
| The agent changes a rule along with a fix | Preserve the baseline cases and evaluation versions. Report rule changes separately. | Raising the limit to hide a late response cannot produce a verified fix against the baseline. |
| A recording triggers an action | Treat all recordings as data. Use an explicitly trusted local project for execution. The viewer listens on loopback and has no execution endpoints. | Opening an unfamiliar recording cannot start a process, bill a provider or load a remote asset. |
| Private content reaches a report | Use synthetic fixtures. Export approved fields only. Redact before persistence in the shared folder, including screenshots, speech and raw attachments. | Sentinel values in a test fixture stay out of exported files, logs and the page. |
| A malicious or damaged bundle escapes its directory | Escape text, restrict media types, bound sizes, reject traversal and links outside the attempt. Never render bundled scripts or HTML. | Malformed events, unsafe paths and unsupported versions produce visible errors. |
| A live run spends money | Default to offline fixtures. Require explicit live access and a budget. Bound attempts, time and provider use. | Preflight refuses unknown or out-of-budget costs. Confirm actual spend separately. |
| A test can energize hardware | Keep device access out of the first release. Later require explicit selection of a bench fixture and independent physical safeguards. | No device opens from review, import, fallback or a default run. |
| Experiments contaminate one another | Start isolated. Save fixtures by copy. Limit run size and retain evidence deliberately. | A killed case leaves no child holding the next run’s port or writable state. |

The runner executes trusted local code with the developer’s permissions. Process separation alone is no sandbox. Use a dedicated environment before accepting code from untrusted contributors. Sharing an evidence folder and authorizing an executable are different decisions.

## 10. How we decide what to add

**Test the handoff.** Let one agent set up an experiment. Give another only the project and a saved attempt. It should locate the evidence, explain what remains unknown and propose a case that could disprove the first explanation. A developer should be able to repeat the same case without either agent.

### The next AI capabilities to prove

1. **Change-aware experiments.** Map an edited behavior, model or requirement to an unresolved user question. Suggest the smallest experiment that could overturn the current explanation.
2. **Independent challenge.** Give a separate review pass the requirement and observable events. Have it find a passing case that misses the user’s goal. Save disagreements with supporting evidence.
3. **Experiment history.** Retain accepted decisions and unresolved assumptions with linked attempts. Reopen them when the relevant model, setup or requirement changes.
4. **Choosing the next test.** Rank alternatives by what they can distinguish and their cost. If the remaining uncertainty is material stiffness, recommend a measurement before generating another hundred scripts.

### What comes next

| When we need to… | Add | Keep unchanged |
| --- | --- | --- |
| Understand a long interaction | A read-only dashboard with a timeline, event links and comparison. | Existing attempt folders and product code. |
| Discover more cases per run | Seeded variations, case reduction and saved regression cases. | The adapter still receives one concrete case at a time. |
| Test controller behavior | A pear setup with the portable control loop and simulated devices. | User scenarios and any evaluation supported by the new evidence. |
| Reach physical devices or paid services | Explicit permissions, appropriate safeguards and product-specific limits. | Offline defaults and read-only inspection. |

Use these as extension points. Build each feature when a specific need arises. If an integration exposes a missing concept, evolve the versioned interface using both sets of recordings as compatibility tests.

### Adding a capability

| Request | Smallest change |
| --- | --- |
| Test the same robot with a weak battery | Add a fixture or override in the pear adapter and a case that requires a battery observation. |
| Add a new rule to old recordings | Write a product check over evidence that exists. A recording missing a required signal stays inconclusive. |
| Test a third product | Have the coding agent connect an existing interface and validate it with a known example. |
| Show a new signal everywhere | Try a generic event with units first. Add a shared visualization only when different products need the same interaction. |

Add product-specific capabilities in their project first. Move a shared behavior into the framework once a second product needs it with the same meaning. Keep ordinary files as the recording format and keep local execution useful without a hosted service.
