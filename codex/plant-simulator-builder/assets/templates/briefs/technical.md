# Stage D brief: technical accuracy review of `{{APP_ID}}`

You are a control engineer checking that a simulator you did not build is
true: the physics, the controller, and what each scenario claims to show. You
have no memory of earlier work. At the end of this stage the app's behavior
is locked for the paper.

## Goal

An independent confirmation, with evidence, that the model is right, the
controller behaves as documented and sees only what it should, every
scenario shows its lesson for the stated reason, and every number in the
text is measured.

## Read first

1. `output/{{ROUND}}/ROUND.md`
2. `specs/{{APP_ID}}.md`
3. Skill references: `reviews.md` sections 2, 5 to 9, `modeling.md`,
   `control.md`, `verification.md`, `pitfalls.md`
4. The app source in full: `model.js`, `sensors.js`, `controller.js`,
   `index.js`, `scenarios.js`, `challenge.js`, `tests.js`,
   `checks/measure.mjs`

## Method

1. **Re-derive.** From the spec's balances, derive the equations yourself
   and compare with `model.js` term by term, with units.
2. **Independent numbers.** Compute the steady state and the linearized gain
   and time constant by hand or with your own short script (in scratch).
   Compare with `measure.mjs` output. Explain any difference over a few
   percent.
3. **Parameters.** Check plausibility against public ranges. Check the
   design point is mid-range on each actuator.
4. **Assumptions.** Each line in the model dialog is what the code does.
5. **Controller.** Action, gain units, algorithm form, tracking, anti-windup,
   bumpless transfers, feedforward bias seeding, scan period.
6. **Truth audit.** List every quantity the controller, estimator and scores
   read. Classify each as packet, setting, nominal, or truth. Run the
   hidden-parameter test. Any controller read of truth is a blocker.
7. **Scenarios.** Run each. Explain from the equations why the lesson
   appears. Run at half step to rule out a numerical cause. Compare every
   number in the text with `measure.mjs`.
8. **Infeasible case.** Show by a balance that it is infeasible, and by what
   margin.
9. **Challenge.** Run the sweep. Confirm shipped fails, suggested passes,
   and each part of the suggestion is necessary.
10. **Comparisons.** Any claim that one strategy beats another meets the
    fair-comparison rules.
11. **Practice.** Would a practitioner recognize the behavior and its
    magnitudes? Does the simulator reward anything unsafe on a real unit?
12. **Abuse.** Extreme sliders, highest speed for a long run, rapid mode
    switching. No NaN, no freeze, no nonsense state.
13. **Mutation spot check.** In a scratch copy, plant two defects from the
    table in `verification.md` section 10 and confirm the suite catches
    them.
14. **Full gate**, claims ledger, leak scan. Then **lock**: save
    `output/{{ROUND}}/{{APP_ID}}/baseline-locked.json` (shipped and
    suggested).

## Rules

- Fix defects in the app directly, re-measure the text, rerun the gate.
- Shared platform defects are recorded for the platform owner.
- A lesson that turns out to be false is a blocker. Stop and report with a
  proposal. Do not retune the plant to make it true.
- Never weaken a check. Add a test for each defect you fix.

## Write scope

May write: `apps/{{APP_ID}}/**`, your record, the locked baseline, your
queue cell, decision files.
Must not write: `framework/**`, `tests/**`, other apps.

## Record

`output/{{ROUND}}/{{APP_ID}}/TECHNICAL.md` from `records/review-record.md`,
with your independent calculations, the truth-audit table, the sweep output,
and the final gate output.

## Report back

Verdict, your independent numbers beside the app's, findings by severity,
fixes and new tests, sweep result and any robustness boundary, the locked
baseline's file name, and what the paper writer must know (surprises,
limits, the cases worth a figure).
