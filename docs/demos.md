# SnufflePig in action

Start with a puzzle you can [run locally](#one-squeeze-two-hugs). Then see how two teams use the same framework to [replay a gesture](#pear-playground) and [review a call](#presszero-call-review).

The public example runs offline with Node.js 22 or later. The two product dashboards live in private projects. All screenshots use synthetic inputs.

## One squeeze, two hugs

**Can both cases pass if the toy hugs twice?** From the [SnufflePig checkout](../README.md#try-it), run the [JavaScript pear](../examples/pear.mjs).

```sh
node snuffle.mjs run pear --json
```

Open `report.html` inside the printed `runFolder`. Compare the hug counts under **Observed**, then select **pear-002** to inspect its events.

![The report shows two passes and one open question. Each first hug lasts 4,000 ms, but the second case has two hugs.](images/demos/report.png)

The simulated hands hold the pear for six seconds in both cases. The code only sees a pressure reading. The [plan](../examples/plans/pear.json) changes a single reading for 20 milliseconds.

| Time | pear-001 | pear-002 |
| --- | --- | --- |
| 0 ms | Hug starts | Hug starts |
| 4,000 ms | First hug ends | First hug ends |
| 4,500 ms | Pressure dips to 0.8 kPa | Pressure dips to 0.7 kPa |
| 4,520 ms | Back to 3 kPa. Arms stay at rest. | Back to 3 kPa. Another hug starts. |
| 6,000 ms | Hands let go | Hands let go |

The toy treats pressure **below** 0.8 kPa as a release. Both cases passed because the rule only limits the first hug. A separate question remains for the designer. Should a brief dip let the toy hug again?

**Try it with an agent.** Replace `RUN_FOLDER` with the same `runFolder` path. The first command summarizes the result. The second shows the readings and commands behind it.

```sh
node snuffle.mjs brief "RUN_FOLDER" --json
node snuffle.mjs inspect "RUN_FOLDER" --json
```

```text
Use the saved events to explain why the two cases diverged. Cite the
first different reading and the first different command. Propose a
follow-up case where the person actually lets go. What evidence would
let us tell that apart from a brief sensor dip?
```

## Pear Playground

**Does a pat interrupt a hug?** CrochetBot’s simulator runs the product’s C++ behavior on a computer. A person can drag, squeeze and pat the pear. The simulator turns those actions into sensor readings and animates the arm commands it gets back.

![A pat registers at 82 percent while squeeze pressure is 3.40 kPa. The C++ behavior still requests a hug with both arms at 100 percent.](images/demos/pear.png)

In **Pat during a hug**, the first pat lands while the pear is being squeezed. At 1.3 seconds the tap has registered and the hug continues. The second pat comes after release and makes one arm wiggle.

### Compare the same interaction across builds

1. Choose **Record play**, hold the belly, pat the head and let go. Choose **Stop & save**. The simulator saves the hand controls every 20 ms.
2. Expand **Running C++** to check which build ran. It shows the Git revision and local edits when available, plus fingerprints for the source and executable. This screenshot uses a source snapshot without Git history.
3. After changing the behavior, choose **Rebuild**. Check the running version again. A failed build leaves the previous program running.
4. Select the recording and choose **Replay**. The simulator regenerates the readings from the saved controls. If the commands differ, compare the first changed time and the two sets of arm targets.

![Replaying the same build shows matching arm commands throughout the 3.6-second interaction and a link to the report.](images/demos/replay.png)

Here the same build produced the same arm commands at every step. **100% is a request from the code.** Measuring actual grip or movement speed requires physical evidence. Replay also starts after touch recognition, so it cannot tell you whether a touchscreen recognized a pinch correctly.

## PressZero call review

**The call ended. Did the caller get help?** PressZero shows new SnufflePig runs alongside older Bug Hunt results. This example uses four fictional calls and sample version labels.

![Call review lists two new bank dispute runs with passing checks and two older calls with saved goal scores.](images/demos/calls.png)

1. Search for **Bank dispute**. Three calls match. The **Source / version** column shows where each result came from.
2. Filter by **SnufflePig** to compare desktop and phone. Both calls lasted 48 seconds. Both passed the call checks. Neither has a grade for the caller’s goal.
3. Open the desktop call to read the timeline. **Report** opens the evidence for the run.

| What the app checked | What the timeline shows |
| --- | --- |
| ![Call completion and private audio routing passed. The member’s goal was ungraded.](images/demos/checks.png) | ![At 12 seconds the caller disputes a charge. At 40 seconds the business offers a transfer. The call ends at 48 seconds.](images/demos/timeline.png) |

At 40 seconds the business **offers** a transfer. Eight seconds later the call ends. The timeline never confirms that the transfer happened or that the bank opened a dispute.

Switch back to **All sources** and select **Goal missed**. The older Bank dispute call has a score of 2/5. The viewer reads that saved grade in place. A newer passing call check alone tells us nothing about whether the caller’s outcome improved.

## Try this in your project

Start with [a fill-in prompt](../README.md#start-with-an-ai-agent). Tell your agent what to vary, what to hold steady and what outcome matters. Ask it to [connect the product](../CONTRIBUTING.md#use-your-own-project) and show the first difference in the saved events. A custom dashboard can come later.

[Agent guide](agent-guide.md) · [Case studies](case-studies.md) · [Design blueprint](../BLUEPRINT.md)
