# Verification

What "checked" means, which tool checks it, and how to read the result. The
tools are in `assets/starter/tests` and `scripts/`.

## Contents

1. Layers of verification
2. The contract suite
3. App tests
4. Load-path independence
5. Fingerprints and bit identity
6. The seed and step sweep
7. The measurement script and the claims ledger
8. Browser checks
9. Leak scan and prose lint
10. Mutation testing the suite
11. Validation against plant data
12. What to record

## 1. Layers of verification

| Layer | Question | Tool |
| --- | --- | --- |
| Contract | Does the app keep the platform's rules? | `tests/run.mjs` |
| Physics and control | Is the model right and does the controller behave? | the app's `tests.js` |
| Repeatability | Does the same scenario always give the same run? | `tests/loadpath.mjs`, `tests/runs.mjs` |
| Robustness | Does the challenge hold across noise and step size? | `tests/sweep.mjs` |
| Claims | Is every number in the text true? | `checks/measure.mjs`, `scripts/claims.py` |
| Interface | Does it render and behave at every size? | `tests/browser.mjs`, then eyes |
| Boundary | Does anything confidential ship? | `scripts/leak_scan.py` |
| Style | Does the prose follow house style? | `scripts/prose_lint.py` |
| Judgment | Is it usable, clear, and true to practice? | the three reviews |

Automated checks find what was anticipated. Reviews find the rest. Both are
required.

## 2. The contract suite

`node tests/run.mjs <id>` checks, for any app:

- The spec declares every required field. Periods are multiples of the step.
- CSV columns equal the sample row. Time is first. No comma in string cells.
- Every plotted series is a logged column.
- Every control has a kind. The beginner view has a setpoint, a manual
  station and tuning.
- Scenario count, briefings, predict and explain text, the challenge's target
  and suggestion, the Model dialog's minimum content and live values.
- The steady scenario holds its equilibrium up to its first event.
- Auto to manual and manual to auto transfer without a jump, with the manual
  station actually moved in between.
- All scenarios run with no NaN, no actuator out of bounds.
- A fresh engine reproduces a run exactly.
- CSV values equal what the trends plot.
- Completion rules: declared, not earned by selecting, earned by the scripted
  learner, and the challenge not met as shipped.

The run must end "all N checks passed". Record the count. A falling count
between runs means a check was removed.

## 3. App tests

Each app adds tests for its own physics and logic. The minimum set:

- Equilibrium at the design point.
- Sign of every input and disturbance effect.
- Controller direction.
- Purity of the derivative function.
- Conservation of mass or energy over a run.
- Step halving agreement.
- Measurement packet keys.
- Truth boundary: a hidden parameter change does not move the controller
  output before a measurement could carry it.
- Each protection: the trip latches, acts, and stops the run.
- The infeasible case is infeasible, by a stated margin.
- Challenge: shipped fails, suggested passes, each part of the suggestion is
  necessary.

Give each test a name that states the claim: "more steam raises the
temperature", not "test 3".

## 4. Load-path independence

A scenario must behave the same however the learner arrived at it:

- **A**: first scenario loaded in a fresh page.
- **B**: selected from the menu after running a different scenario.
- **C**: after Reset.
- **D**: a setting changed before Run, compared with the same setting carried
  through Reset.

`node tests/loadpath.mjs <id>` compares the full CSV on each path. A
difference means state survived that should have been rebuilt: an instrument
delay line, a filter, a latch, a controller bias, a random stream. This class
of defect is invisible in casual use and recurs. Run the check after every
change to reset logic, instruments or controllers.

## 5. Fingerprints and bit identity

`node tests/runs.mjs <id> --save baseline.json` stores an MD5 of every
scenario's CSV and its row count. `--compare baseline.json` proves a later
edit moved nothing. Add `suggested` to fingerprint the runs with suggested
settings applied.

Use it three ways:

- **Refactoring.** Any change described as "no behavior change" must compare
  identical.
- **After the paper.** The paper's numbers came from specific runs. Once the
  paper is measured, a fix that moves a fingerprint invalidates the paper.
  Such fixes are either made byte-identical, or they go to the owner with the
  list of numbers that would change.
- **Cross-machine.** The same fingerprints on another machine or browser
  engine show the result does not depend on the host.

Check that row counts are greater than one. A run that stopped at time zero
has a stable fingerprint too.

## 6. The seed and step sweep

`node tests/sweep.mjs <id> 30` runs the challenge on 31 noise seeds, at the
native step and at half step, with shipped and with suggested settings.
Required result: shipped passes on none, suggested passes on all.

When a seed breaks the rule:

- If suggested fails on a few seeds, the margin is too thin. Improve the
  suggestion or relax the criterion, then re-measure everything.
- If the failure is a real feature of the problem (a noise realization that
  no reasonable tuning survives), document it as a **robustness boundary** in
  the final report with the seeds and the reason. Do not hide it by choosing
  the shipped seed carefully.
- If results differ between native and half step, an event or a limit is
  step-dependent. Fix the model.

## 7. The measurement script and the claims ledger

`checks/measure.mjs` runs each scenario headlessly and prints every quantity
the text quotes, then writes `benchmark.json`. It is part of the app and is
rerun whenever a run could have moved.

`python3 scripts/claims.py <src> --benchmark checks/benchmark.json` lists
every number-with-unit in the app's text as measured, constant, or
unmeasured. Review the unmeasured list by hand: each is a design constant
stated in the spec (a setpoint, a parameter, a criterion) or a defect. Pass a
constants file to mark the first kind. The matcher is deliberately lenient
(it accepts a benchmark value that rounds to the prose value, and common unit
factors), so "measured" means "a matching measurement exists", and a reviewer
still reads each sentence against its source once.

For the paper, run the same script over `main.tex`.

## 8. Browser checks

`tests/browser.mjs` drives a real browser over six viewports in light and
dark. It asserts: the clock advances, both canvases paint, the page fits one
screen on desktops, no horizontal scroll, touch targets on touch devices, the
Model dialog opens with equations, Reset keeps a learner setting, reload
restores it, the CSV has its header, and the console is free of errors.

Then **look at every screenshot**. The automated checks did not notice a
briefing card drawn behind the controls or a label running through the tank.
A person did, in seconds.

If no browser automation is available, do the same by hand at the same
viewports and record it as a manual check. Do not report it as passed by
automation.

## 9. Leak scan and prose lint

```
python3 scripts/leak_scan.py --deny <secure>/deny.txt --allow allow.txt <app> <paper>
python3 scripts/prose_lint.py --js <app>/src <paper>/main.tex
python3 scripts/ngram.py <paper>/main.tex <sibling papers> <extracted source text>
```

Zero deny-list hits. Every pattern warning explained or allow-listed. Lint
clean under the profile's rules. Zero shared eight-word runs with sibling
documents and with source text.

## 10. Mutation testing the suite

A check that has never failed has not been shown to work. Before trusting a
suite on a new platform, and whenever the suite changes, plant known defects
in a scratch copy of an app and confirm each is caught:

| Mutation | Should be caught by |
| --- | --- |
| Remove the PID's tracking call in manual | Manual to auto transfer |
| Keep an instrument's delay line across reset | Load path, exact replay |
| Let the controller read a plant parameter | Truth boundary test |
| Write to state inside `derivatives` | Purity test |
| Reverse the controller action | Controller direction |
| Skip seeding the feedforward bias | Equilibrium hold, challenge |
| Break manual follow | Auto to manual transfer |
| Use the platform random function for noise | Exact replay |
| Make an event fire on wall time | Fingerprint comparison |

When a mutation escapes, fix the *test*, then re-run all mutations. Two
escapes found this way in the reference suite: a truth test that ran for less
than one controller scan, and a bumpless test whose comparison window
included a scripted setpoint step that inflated its tolerance.

## 11. Validation against plant data

Internal mode only, with authorization. Compare the model with plant trends
for at least: one steady operating point, one step or setpoint change per key
loop, and one disturbance. Report gain, time constant and dead time errors.
State the range of conditions covered. Put a statement in the model dialog:
what was compared, over what range, and that outside it the simulator is
indicative only.

A public teaching model is not validated against a plant, and says so.

## 12. What to record

In the build record, paste the final lines of each tool's output with the
date and the command. For a failure that was accepted, record why. A gate
recorded as "passed" without output is not evidence.
