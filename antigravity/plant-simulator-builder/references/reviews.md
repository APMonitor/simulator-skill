# Reviews

Three independent reviews sit between the build and the paper: usability,
graphics, and technical accuracy. Each is done by a reviewer who did not build
the app, each fixes what it finds within its scope, and each leaves a record.

## Contents

1. Why separate reviews
2. Rules common to all reviews
3. Usability review
4. Graphics review
5. Technical accuracy and scenario viability review
6. The truth audit
7. Defect records
8. Severity
9. When behavior may change
10. Review record and gate

## 1. Why separate reviews

A builder reads their own scenario and sees what they meant. A fresh reader
sees what is on the screen. The three reviews look for different things and a
single reviewer asked to do all three does the first well and skims the rest.
With agents, use a fresh agent per stage with a brief that contains the app
and the spec, not the builder's conclusions.

Order matters. Usability first, since it may change text and flow. Graphics
second, since it may change layout and the drawing. Technical last, since it
measures final behavior and locks it before the paper.

## 2. Rules common to all reviews

- **Run the app.** A review from reading code alone is not a review. Use a
  real browser where one is available.
- **Start as the learner would**: default scenario, no documentation.
- **Fix within scope, log the rest.** A reviewer fixes defects in their area
  directly and records each fix. Anything that changes the lesson, the model
  structure or the shared platform is logged for a decision.
- **Rerun the gate after every fix.** Fingerprints will move when behavior
  changes. Save a new baseline and say so in the record.
- **Re-measure the text** after any behavior change.
- **Never weaken a check to pass it.**
- **Write the record as you go**, with evidence: the number, the screenshot,
  the command.

## 3. Usability review

The reviewer plays a learner from the stated audience and completes every
scenario by following its briefing exactly.

Look for:

- **First minute.** Is it obvious what to press? Does something meaningful
  happen at the default speed within a minute?
- **Briefings.** Are the steps exact and in order? Does each named control
  exist under that label? Is anything asked that the interface does not
  allow?
- **Completion.** Does following the steps earn it? Can it be earned by doing
  nothing? Is the requirement stated?
- **Prediction and explanation.** Does the briefing give the prediction away?
  Does the explanation match what just happened on screen?
- **Controls.** Does each one do something visible? Are ranges sensible, so
  the interesting values are not crammed at one end? Are steps fine enough?
- **Dead ends.** After a trip, is it clear what happened and how to continue?
- **Reset and reload.** Do they do what a learner expects?
- **Vocabulary.** Any term undefined for this audience? Any internal jargon?
- **Speed and length.** Is any scenario tediously long at the offered speeds,
  or over before it can be read?
- **Text quality.** House style, units, spelling, consistent names.
- **The challenge.** Is the goal clear? Is progress visible? Is the suggested
  answer discoverable from the earlier scenarios?

## 4. Graphics review

Work through the checklist in `interface-and-graphics.md` at every viewport,
in both themes, with screenshots. In particular:

- Fit and reflow at the six audit viewports.
- Drawing legibility at the smallest size.
- Animation follows the model, and stops when paused.
- No flicker or layout shift during a run at the highest speed.
- Color roles consistent between drawing and trends.
- No resemblance to the source documents' graphics.

The graphics reviewer may change the scene and the app's use of the shell.
Changes to the shared shell itself are logged for the owner of the platform,
since they affect every app.

## 5. Technical accuracy and scenario viability review

The reviewer is a control engineer checking that the simulator is true.

**Model.**
- Re-derive the balances from the spec and compare with the code.
- Check units term by term.
- Reproduce the steady state and the open-loop step by an independent
  calculation: a hand linearization, or a separate short script.
- Check parameter plausibility against public ranges.
- Check each assumption in the model dialog is actually what the code does.

**Controller.**
- Action, units of gain, algorithm form as documented.
- Bumpless transfers, windup recovery, tracking of unselected controllers.
- The truth audit (section 6).
- Timing: controller period, hold between scans, events on simulated time.

**Scenarios.**
- Each shows its lesson, for the stated reason. An oscillation caused by a
  numerical artifact or a limit cycle of a rate limiter is not the lesson of
  "gain too high".
- Each number in the text reproduces from `measure.mjs`.
- The infeasible case is infeasible by physics, with a clear margin.
- The challenge: shipped fails, suggested passes, each part necessary, across
  the sweep.
- Any comparison between strategies meets the fair-comparison rules in
  `control.md`.

**Practice.**
- Would an operator or engineer recognize the behavior? Are the magnitudes
  and time scales of the right order?
- Is anything shown that would be unsafe advice on a real unit? If the
  simulator rewards an action that a real plant forbids, fix the scoring or
  add the constraint.

**Robustness.**
- Run the sweep. Try extreme slider positions. Try the highest speed for a
  long run. Try rapid mode switching. Nothing should produce NaN, a frozen
  page, or a nonsensical state.

At the end of this review the behavior is **locked**: save the fingerprint
baseline that the paper will be measured against.

## 6. The truth audit

For every controller, estimator and score, list each quantity it reads and
classify it: measurement packet, learner setting, nominal design value, or
plant truth. Any plant truth is a defect unless it is a score that is meant to
judge the process.

Practical method: search the controller file for references to the plant's
parameter object, state vector and outputs. Each hit must go through the
packet or the nominal copy. Then run the hidden-parameter test. Any app that
is developed further gets this audit again before its gate.

## 7. Defect records

Every defect that is not fixed on the spot, and every defect found by someone
not allowed to edit the file, goes in the app's `change.md` in this form:

```
## <short title>
File: src/controller.js:88
Severity: major
Symptom: On return to AUTO after a manual move the valve jumps 12 %.
Cause: The PID is not tracked while in MANUAL.
Suggested fix: Call pid.track(sp, pv, uManual, dt) on every manual scan.
Paper impact: None before measurement. After: Table 3 rows 2 and 4 move.
Status: open
```

`Status` is one of `open`, `fixed <date>`, `accepted <date> <reason>`,
`needs decision`. Count the status lines in the final report.

## 8. Severity

| Severity | Meaning | Action |
| --- | --- | --- |
| Blocker | Wrong physics, a confidential leak, a crash, a lesson that is false | Stop. Fix before anything else. |
| Major | A scenario that does not show its lesson, a wrong number in text, a completion rule that cannot be met, a control with no effect | Fix in this review. |
| Minor | Wording, a label, an awkward range, a cosmetic layout issue | Fix if in scope, else log. |
| Note | An idea for later | Log. |

## 9. When behavior may change

- **Before the technical review ends**: freely, with the gate rerun and text
  re-measured each time.
- **Between the technical review and the paper's measurement**: only for
  defects, with a new baseline.
- **After the paper is measured**: only changes that leave every fingerprint
  identical (text, layout, comments, refactors proven by `runs.mjs`). A
  run-moving fix goes to the owner with its paper impact. If approved, the
  paper is re-measured and its tables, figures and prose updated together.

## 10. Review record and gate

Each review writes its record from `assets/templates/records/review-record.md`:
scope, method, environment, findings with severity and evidence, fixes made,
defects logged, gate output after fixes, and a one-line verdict: pass, pass
with logged items, or fail.

A stage passes when no blocker or major item is open and the gate is green.
The next stage does not start on a failed stage.
