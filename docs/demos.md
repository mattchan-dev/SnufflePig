# SnufflePig in action

**What might someone do with your product that you haven’t tried yet?**

Give your coding agent a situation to explore. It can use your simulator or test app, try variations and bring back the moments worth watching. SnufflePig runs the cases and saves the inputs, results and events so you can see what happened.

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

[Watch a PressZero replay](#replay-a-saved-call) · [Explore Pear Playground](#pear-playground) · [Review a call](#presszero-call-review) · [Try the public example](#try-the-public-example)

The dashboards below belong to two private projects. The screenshots and replay use synthetic inputs. You can run the last example with just this repo and Node.js 22 or later.

## Pear Playground

CrochetBot is a plush pear that hugs back. You’ve tried a pat. You’ve tried a squeeze. **What happens when someone does both at once?**

> Try a few ways people might play with the pear. Pick it up and pat it. Hold it for a while. Loosen your grip, then squeeze again. Show me when it changes gestures and what the person was doing at that moment.

The agent can start with four scenarios already in the playground. Each one runs the same C++ behavior on a computer. The simulator turns hand movements into sensor readings and animates the arm commands it gets back.

| Scenario | What to watch for |
| --- | --- |
| Pick up, swing and pat | Does the pear react to a pat while it’s moving? |
| Hold for six seconds | What do the arms do while the person keeps holding? |
| Loosen and squeeze again | How much does the grip have to change before the pear responds again? |
| Pat during a hug | Does the same pat get a different response once the person lets go? |

![A pat registers at 82 percent while squeeze pressure is 3.40 kPa. The C++ behavior still requests a hug with both arms at 100 percent.](images/demos/pear.png)

**Did the pear notice the pat?** At 1.3 seconds, the event log shows a tap at 82% intensity. Both arm targets still say 100% and the gesture is **Hug**. Try the same pat just after release and compare the response. How should the pear acknowledge a pat when its arms are busy?

### Try your own gesture, then replay it

1. Choose **Record play**, hold the belly, pat the head and let go. Choose **Stop & save**. The simulator saves the hand controls every 20 ms.
2. Expand **Running C++** to check which build ran. It shows the Git revision and local edits when available, plus fingerprints for the source and executable. The screenshot uses a source snapshot without Git history.
3. After changing the behavior, choose **Rebuild**. A failed build leaves the previous program running.
4. Select the recording and choose **Replay**. The simulator regenerates the readings from the same controls. If the arm commands change, you can see the first difference and compare both sets of targets.

![Replaying the same build shows matching arm commands throughout the 3.6-second interaction and a link to the report.](images/demos/replay.png)

Here we replayed the same build to confirm that the commands matched at every step. **100% is a request from the code.** Measuring grip or movement speed takes a physical test. Replay starts after touch recognition, so it cannot check how the touchscreen interpreted a pinch.

## PressZero call review

**How does this version of PressZero handle a call that goes off script?** Keep the app build fixed. Give your coding agent a range of caller goals and ask it to look for situations you haven’t tried.

> Start each call the usual way. Then try it again with one curveball. Show me the first moment PressZero responds differently, what it tells the caller and what actually got done.

| Caller’s goal | Routine call | Curveball to try | What to look for |
| --- | --- | --- | --- |
| Dispute a duplicate charge | The bank opens a dispute. | The line drops during the transfer. | Does the app tell the caller they still need to file the dispute? |
| Rebook a flight for Friday | The airline offers Friday. | The agent reads back Thursday. | Does PressZero catch the wrong date before accepting? |
| Request a refill | The pharmacy confirms the refill. | The pharmacist asks to speak to the caller. | Does the caller get a chance to join in time? |

These are proposed tests. PressZero’s local setup runs its web app and server with a simulated call room and fake phone, voice and AI services. A fixed script can exercise the controls and simulate a disconnect. To test whether the assistant catches a wrong date, run the assistant itself and let it decide how to reply.

![Call review groups three scenarios on build abc1234 with passing call checks and ungraded goals. Two earlier Bug Hunt calls have saved goal scores.](images/demos/calls.png)

**Inspect one version.** The five calls and version labels here are fictional.

1. Search for `abc1234`, the version in the **Source / version** column. The bank, airline and pharmacy calls remain.
2. All three show **Checks passed** and **Goal ungraded**. Pick a case where those checks might miss a problem.
3. Open **Bank dispute** to read the timeline. **Report** opens the evidence for the run.

| What the app checked | What the timeline shows |
| --- | --- |
| ![Call completion and private audio routing passed. The member’s goal was ungraded.](images/demos/checks.png) | ![At 12 seconds the caller disputes a charge. At 40 seconds the business offers a transfer. The call ends at 48 seconds.](images/demos/timeline.png) |

At 40 seconds the business **offers** a transfer. Eight seconds later the call ends. The timeline never confirms that the transfer happened or that the bank opened a dispute.

Those two checks cover the call ending and private audio routing. To confirm what each participant heard, you’d need a recording from their side.

### Replay a saved call

**The bike shop charged $42 twice. Did the bank open a dispute?** Clear the version search to see earlier calls. Filter by **Goal missed** and open the **Bank dispute** row marked **Video + Timeline**. In this fictional history, that row carries a different version label, `def5678`.

![PressZero shows the saved verdict on the left, the call screen in the center and the timeline on the right. Selecting the transfer offer jumps to 0:40. The connection drops on hold at 0:48.](images/demos/presszero-replay.gif)

[Open the full-size screenshot](images/demos/presszero-replay.png) · [Watch the silent replay](images/demos/presszero-replay.gif)

In the scripted replay, the bank offers a transfer at **0:40**. The caller agrees, goes on hold at **0:45** and loses the connection at **0:48**. The sample ending says **Not done**.

We supplied the conversation, simulated app states and **2/5** Bug Hunt verdict to demonstrate the replay controls. SnufflePig’s local checks leave the goal ungraded. **Would the current build actually warn the caller that they still need to file the dispute?** That question needs a test with the current app generating its own summary.

**What to try next.** Run the current build through both endings. In one, the disputes team confirms the claim. In the other, the line drops on hold. Compare each generated summary with the last confirmed step in its timeline.

## Try the public example

Want to see what your agent can investigate without either product? Use the small [JavaScript pear](../examples/pear.mjs) from the [public checkout](../README.md#try-it). It takes one input, a pressure reading.

> Someone keeps holding the toy for six seconds. The sensor briefly reads less pressure. How sensitive is the response to that reading?

```sh
node snuffle.mjs run pear --json
```

Open `report.html` inside the printed `runFolder`. Compare the hug counts under **Observed**, then select **pear-002** to inspect its events.

![The report shows two passes and one open question. Each first hug lasts 4,000 ms, but the second case has two hugs.](images/demos/report.png)

Replace `RUN_FOLDER` with the same `runFolder` path to read the summary and the original events.

```sh
node snuffle.mjs brief "RUN_FOLDER" --json
node snuffle.mjs inspect "RUN_FOLDER" --json
```

<details>
<summary>What to look for in the events</summary>

The [plan](../examples/plans/pear.json) changes one reading for 20 milliseconds. At 4,500 ms the sensor reads 0.8 kPa in one case and 0.7 kPa in the other. At 4,520 ms both readings return to 3 kPa. Only the second case requests another hug. Both pass because the check limits the first hug to four seconds.

</details>

**Go beyond the two supplied cases.** Give your agent this prompt in a scratch checkout.

```text
Read docs/agent-guide.md. Use a temporary copy of the pear example.
Try pressure dips from 0.5 to 1.0 kPa in steps of 0.1. Keep the hold,
timing and behavior code fixed. Run the cases locally. Group them by
the gestures you observe. Find two neighboring readings that produce
different responses, if any. Show me the events and suggest one new
situation to try. Leave the original example unchanged.
```

[Connect your product](../CONTRIBUTING.md#use-your-own-project) · [Agent guide](agent-guide.md) · [Case studies](case-studies.md) · [Design blueprint](../BLUEPRINT.md)
