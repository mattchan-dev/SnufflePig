# Two projects, two different questions

[Quick guide](../README.md) · [Design blueprint](../BLUEPRINT.md)

These are summaries of separate product experiments. The runnable [pear example](../examples/pear.mjs) is a small teaching model. It demonstrates the same failure mode with its own timing and code. The [demo guide](demos.md) shows synthetic examples. Both projects keep their source code, raw recordings and engineering files private.

## CrochetBot

### Can a plush pear hug twice without being released?

In a test of the pear’s behavior code, simulated hands held it for six seconds. A single pressure reading dipped for 20 milliseconds. The hold itself never changed.

Both trials met the first hug’s four-second limit. A slightly deeper dip caused the software to request another hug. The test had captured something the timing rule missed.

**What we learned.** A user action and the reading delivered to the software can disagree. A useful dashboard should put them on separate tracks and align both with the arm commands. The command tells us what the controller requested. To know what the arms did we would need a physical measurement.

**What to test next.** Compare brief sensor dips during uninterrupted contact with actual short releases. Ask the team how the toy should respond if the readings are indistinguishable.

### Which arm should we build first?

A separate design experiment checked 3D part exports and compared predicted squeeze force and air use at the same suction. The strongest design in the model needed less than half the air of one alternative.

This is a different kind of test. Each point describes a predicted equilibrium at a particular pressure. Connecting points into an animation could imply a movement speed that the model never measured. A useful view pairs the shape with a force and air comparison. A bench test can then challenge the prediction.

## PressZero

### The call ended. Did the caller get what they needed?

A saved bank-dispute scenario ran through the web app and server. The test used a local call room, scripted participants and simulated speech and phone services.

The app handled the hangup and saved the call result. That is evidence about the call lifecycle. We still need a separate evaluation to know whether the dispute was resolved.

**What to test next.** Try a caller who misses a prompt. Compare that with an app that never showed the prompt. The user’s goal may go unmet in both cases, but the evidence points to different fixes.

**What the dashboard should show.** Align what the caller could see, what each side heard and which events the app saved. Keep each participant’s private instructions out of the other participant’s script.

## What carries across projects?

Each product supplies its own scenario vocabulary, adapter and evaluation rules. A common recording lets an agent inspect either experiment in the same way. A project-specific dashboard lets a person see the evidence that matters.
