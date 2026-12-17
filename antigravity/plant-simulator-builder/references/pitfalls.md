# Pitfalls

Defects that recurred across several hundred simulators and papers. Each has
a symptom, a cause, a fix, and the check that catches it. Read before the
first build and again before the first review.

## Contents

1. Model
2. Instruments and the truth boundary
3. Controllers
4. Engine, timing and reset
5. Scenarios and text
6. Interface
7. Verification itself
8. Papers
9. Process and orchestration
10. Confidentiality

## 1. Model

**Side effects in the derivative function.** *Symptom:* results change with
the integrator or the step in ways that do not converge. A latch trips early.
*Cause:* the integrator evaluates derivatives at trial points, so a write
there happens four times a step at states the system never visits. *Fix:*
derivatives are pure, events move to the post-step hook. *Check:* purity
test, step-halving test.

**Mixed units inside the model.** *Symptom:* a gain off by 60, 100 or 1000.
*Cause:* percent and fraction, minutes and seconds, kilo and base units mixed.
*Fix:* SI storage, conversion at the display boundary only. *Check:* hand
linearization against the measured step.

**Tuning the plant to rescue the lesson.** *Symptom:* a parameter no real
equipment would have. *Fix:* stop and report, change the lesson or the
equipment. *Check:* parameter plausibility in the technical review.

**The lesson is a numerical artifact.** *Symptom:* an oscillation that
disappears at half step, or that comes from a rate limit rather than the
stated cause. *Check:* step halving, and the reviewer explaining the
mechanism from the equations.

**States that leave physical bounds.** Negative level, fraction above one,
temperature below absolute zero after a large disturbance. *Fix:* clamp in
post-step with a consistent derivative. *Check:* extreme slider positions.

**A design point at a valve limit.** *Symptom:* the loop can only correct in
one direction, and ordinary scenarios saturate. *Fix:* size so the design
point sits at 40 to 70 percent.

**An infeasible case that is infeasible by rounding.** A different seed or a
small parameter edit makes it feasible, and the text is then false. *Fix:* a
clear margin, stated.

## 2. Instruments and the truth boundary

**Controller reads plant truth.** *Symptom:* feedforward or MPC performs
perfectly under a parameter change it was never told about. *Cause:* the
controller imports the live parameter object or reads the state. *Fix:* a
nominal copy held by the controller, and inputs only through the measurement
packet. *Check:* hidden-parameter test run for longer than one controller
scan and shorter than the measurement delay.

**Instrument state survives reset.** *Symptom:* the first seconds after Reset
differ from a fresh load. *Cause:* a delay line or filter created once at
module load. *Fix:* build instruments in `createController`. *Check:* load
path, exact replay.

**No dead time anywhere.** *Symptom:* any gain works, the tuning lessons are
flat. *Cause:* the sensor was modeled at the vessel. *Fix:* put the
measurement where the plant has it and model the transport delay.

**Delay that does not vary with flow.** A fixed delay where pipe transport
makes it inversely proportional to flow removes the low-rate lesson. *Fix:* a
variable delay line driven by flow.

**Noise-free measurements.** Valve travel metrics become meaningless, and
derivative action looks free. *Fix:* seeded sensor noise and an exposed
filter.

**Score computed from the measurement when the process is what matters**, or
the reverse. Decide per metric, and prefix truth columns.

## 3. Controllers

**No tracking in manual.** *Symptom:* a jump on return to auto. *Check:* the
bumpless test with the manual station moved.

**Clamping the running output in velocity form.** *Symptom:* slow recovery
from saturation, or drift at a limit. *Fix:* clamp only the emitted output
and the integral.

**Saturation judged from the delivered position.** *Symptom:* the indicator
flickers or never shows while the valve lags. *Fix:* judge from demand.

**Feedforward double counted.** *Symptom:* the loop with feedforward starts
with a large error or performs worse than without. *Cause:* the PID was
initialized at the full output and the feedforward bias was added on top.
*Fix:* seed the bias before resetting the PID. *Check:* equilibrium hold with
feedforward on.

**Feedforward switch bumps.** *Fix:* absorb the bias change into the integral
on the switching scan.

**Wrong action.** *Symptom:* the loop runs to a limit. *Check:* direction
test.

**Manual follow returns a capped value.** *Symptom:* switching to manual at a
limit jumps, or the slider shows a value the controller did not ask for.
*Fix:* follow the requested command, never above a protective override.

**Derivative on error.** A setpoint step kicks the valve. *Fix:* derivative
on measurement.

**Unselected controller winds up** in cascade or override. *Fix:* tracking.

**Estimator initialized at truth.** It appears perfect and hides sign errors.
*Fix:* start from the measurement or a deliberately wrong guess.

**Unfair comparison.** The advanced controller is given a measurement the
simple one is denied, or is tuned carefully against a default. *Fix:* the
fair-comparison rules.

**Solver time in the log.** Fingerprints differ on every run. *Fix:* keep
wall-clock values out of logged columns.

## 4. Engine, timing and reset

**First-load, menu and Reset paths differ.** The most persistent defect
class. Something is initialized on one path only. *Check:* load path A, B, C
and D after every change near reset.

**Setting changed at time zero acts differently from the same setting after
Reset.** *Cause:* the controller was primed before the learner's change and
not re-primed. *Fix:* re-prime on a learner change before the first step.

**Events on wall time or frame count.** Runs differ with speed. *Fix:* events
on simulated time with a step-relative tolerance.

**Speed changes the step.** Results differ at 200 times. *Fix:* speed changes
steps per frame only.

**Controller called every physics step** when it should scan at its own
period. Tuning then depends on the physics step.

**Reset wipes the learner's settings**, or Reload keeps them. Learners lose
work or cannot get back to the start. *Fix:* origin tracking.

**The platform's random function.** No two runs agree. *Fix:* one seeded
generator, reseeded on reset.

**Log rate treated as accuracy.** Logging faster does not improve the
simulation and slows drawing. Decimate drawing instead of capping the log.

## 5. Scenarios and text

**A number in the text that nobody measured.** Often plausible and wrong.
*Check:* measurement script and claims ledger.

**Numbers left stale after a fix.** *Fix:* rerun the measurement after any
behavior change and diff the benchmark.

**Window artifact in a metric.** The window includes the row where the
setpoint changed. *Fix:* start the window after the event row, and state it.

**The scenario does not show its lesson at default speed in a minute.** The
learner leaves. *Fix:* move the event earlier or raise the default speed.

**Completion by selection**, or completion impossible by following the
steps. *Check:* the scripted learner.

**The briefing answers the prediction.**

**The challenge passes as shipped on some seeds, or the suggestion fails on
some.** *Check:* the sweep.

**A redundant part in the suggested answer.** The learner concludes the wrong
thing mattered. *Check:* necessity tests for each part.

**A control that does nothing in this scenario** but is live. *Fix:* hide or
disable it.

**Loose wording for a measured ratio.** "Doubles" for 1.9, "2.5 times" for
2.4.

## 6. Interface

**Panel cards shrink and overlap** when the panel is a column with a fixed
height. *Fix:* the panel scrolls, cards do not shrink.

**Null children passed to DOM replacement calls** render as the text "null"
or throw, so a dialog opens empty. *Fix:* one helper that flattens and
filters.

**Horizontal scroll on phones** from a select or button row with a large
intrinsic width. *Fix:* allow shrink and wrap, ellipsize.

**Touch sizing keyed on width.** A narrow desktop window gets huge controls,
a large tablet gets tiny ones. *Fix:* key on pointer type.

**Scene minimum height on desktop** pushes the page past one screen.

**Flicker at thresholds**, numbers changing every frame, layout shifting
when a message appears. *Fix:* holds, a one-second scan, reserved space.

**Literal colors** break dark mode. *Fix:* tokens.

**Animation not tied to the model.**

**A browser check passes and the drawing is still illegible.** Look at the
screenshots.

## 7. Verification itself

**A check that cannot fail.** A truth test that ran for less than one
controller scan. A bumpless test whose tolerance was inflated by a scripted
step inside its window. *Fix:* mutation test the suite.

**A check weakened to pass.** *Rule:* fix the app or log the defect.

**Fingerprints of empty runs.** A run that stopped at time zero is perfectly
repeatable. *Check:* row counts.

**"All passed" with fewer checks than last time.** Record the count.

**Checking the config file exists instead of the behavior.** Verify the
outcome: run it, read the output.

**Reporting a stage's claim as fact.** Rerun the gate yourself.

## 8. Papers

**Describing the spec instead of the code.** The controller section must be
checked against the source, line by line.

**The three models blurred.** Plant, controller model, identification model.

**IAE without its window.**

**A screenshot that does not match its caption.** Capture by recipe.

**References from memory.** Wrong year, wrong volume, or a paper that does
not exist. *Fix:* verify every field, drop what cannot be confirmed.

**Shared paragraphs across a series.** *Check:* n-gram scan.

**The paper writer fixes the app.** The measurements no longer correspond to
anything reviewed. *Rule:* log in `change.md`.

**A run-moving fix after measurement** with the paper not updated.

**Claims about the real plant** from a synthetic model.

**Suppressing a negative result.**

**Parallel LaTeX builds in one folder.** Build in scratch copies.

**Missing package on the build host.** Keep the template to common packages,
and test the build where it will run.

## 9. Process and orchestration

**The builder reviews their own app.** It passes.

**A review brief that states the expected finding.** It is confirmed.

**Stopping to ask what could have been decided.** Work stalls for a day on a
label. *Fix:* decide, log, continue.

**Deciding what only the owner can decide.** Release, mode, architecture.

**Two writers on one file.** Scope and sequence.

**Reverting an unexpected edit** made by a parallel session. Trace it first.

**Queue not updated with the work.** A resumed session repeats or skips a
stage.

**Personal data in outside requests.** An e-mail address in a reference
lookup's client string. *Fix:* generic client name, stated in every brief.

**Records that summarize instead of quoting.** Nobody can tell later what was
actually run.

## 10. Confidentiality

**Rescaled real values.** Ratios survive.

**A tag in a comment, a file name, a commit message, or image metadata.**
The scan reads text files. Check the rest by hand.

**A screenshot of the source HMI used as a reference image** in the
repository.

**The drawing redrawn faithfully.** A new drawing that reproduces the real
arrangement line for line is still the plant's drawing. Simplify and
generalize.

**The deny list committed with the deliverable.**

**A distinctive phrase from a manual in a briefing.** *Check:* n-gram scan
against extracted source text.

**Searching the web for a phrase or tag from the documents.** The query
itself is a disclosure.
