# Scenarios and learning design

How to turn one lesson into eight or more scenarios and a challenge that a
learner can complete without a teacher in the room. The example is
`assets/starter/apps/tank-heater/src/scenarios.js`.

## Contents

1. The arc
2. Anatomy of a scenario
3. The briefing
4. Predict, then explain
5. Completion rules
6. The honestly infeasible case
7. The challenge
8. Numbers in the text
9. Writing style
10. Scoring and protection
11. Audiences
12. Scenario review questions

## 1. The arc

Order the scenarios so each needs only what came before:

| Step | Purpose | Example (steam-heated tank) |
| --- | --- | --- |
| 1 | **Meet the process** in manual. One move, watch. | Step the steam valve by hand |
| 2 | **Meet the disturbance** with no control. | The feed halves and nobody touches the valve |
| 3 | **Simplest control**, and its limit. | Proportional only: the offset that will not close |
| 4 | **The standard answer.** | PI control removes the offset |
| 5 | **A real-world complication.** | Sensor noise and the filter trade |
| 6 | **The lesson itself**: where the standard answer breaks. | The same tuning at low flow |
| 7 | **A limit no tuning fixes.** | A setpoint out of reach |
| 8 | **The better structure.** | Feedforward from the feed flow |
| 9 | **Challenge**: combine it all against numbers. | Hold the band through a feed sequence |

The first scenario must be runnable by someone who has read nothing. Number
the names so the order is obvious in the menu.

Each scenario isolates **one** new idea. If a scenario needs two new ideas to
make sense, insert a scenario.

## 2. Anatomy of a scenario

A scenario is: starting settings, scripted events on the simulated clock, a
briefing, a prediction and an explanation, and a completion rule. Field names
are in `app-contract.md`.

Scripted events make the lesson reproducible. The upset happens at the same
time for every learner, the marker on the trend says what it was, and the
measured numbers in the text match what they see. Leave thirty to sixty
seconds of quiet before the first event so the learner sees the steady state
and the checks have a clean window.

## 3. The briefing

Four parts, shown before the run:

- **What.** What is about to happen, in two sentences, in plain words.
- **Why it matters.** The link to real practice: when an engineer or operator
  meets this.
- **What to do.** Numbered steps. Name the exact control and the exact thing
  to watch. "Raise the gain to 12 and watch the valve trend" and not "explore
  the tuning".
- **For the practicing engineer.** One paragraph with the quantitative point:
  the measured numbers, the rule of thumb, the caveat.

Followed by **To complete:** the completion requirement in one line.

The briefing sets up the experiment. It must not give away the answer to the
prediction question. The suite checks that the two do not share their key
sentence. A human reviewer checks the sense.

## 4. Predict, then explain

- **Predict** is asked before Run. A good prediction question has a wrong
  answer that many learners will give: "Will the temperature come back to
  setpoint?" before proportional-only control.
- **Explain** is read after. It states what happened *with the measured
  numbers*, why, and what it means outside this app.
- **Try it** suggests a variation. **Hints** are graded, the first a nudge,
  the second nearly the answer.

Writing the explanation is a test of the scenario. If the explanation cannot
cite a number from the run that makes the point, the scenario does not show
its lesson.

## 5. Completion rules

A completion rule is the learning outcome made checkable.

- **`outcome`**: "Read a gain, a time constant and a dead time from an
  open-loop step test." A sentence that could appear in a syllabus.
- **`require`**: what the learner must do, stated to the learner.
- **`done(engine)`**: decides from the engine's state and history.
- **`walk(engine)`**: a scripted learner who does exactly what `require` says.

Rules for the rule:

- **Selecting the scenario earns nothing.** Neither does pressing Run and
  waiting, unless watching is the requirement and the required duration is
  stated.
- **Doing what `require` says must earn it.** The suite plays `walk` and
  asserts `done`.
- **Require the action that shows understanding**, not a hidden trick: make
  the change, run long enough to see the result, reach a measurable state.
- **Tolerances are generous** for experiments and strict for the challenge.
- A rule may require a *comparison*: run once as shipped and once with a
  change. The engine's record of learner-originated settings supports this.

Progress is stored locally. A certificate or badge, if the platform has one,
depends only on completion rules.

## 6. The honestly infeasible case

Include one scenario where the task as posed cannot be met: a setpoint beyond
the actuator, a throughput beyond the equipment, a disturbance faster than
the loop. The right response is to **recognize** it: the valve is pinned, the
"valve needed" readout exceeds 100 percent, the status line says the setpoint
is out of reach.

Why it earns its place: real operation is full of such moments, tuning does
not help, and learners who have only seen solvable problems keep turning
knobs. The scenario then shows what good behavior looks like at the limit
(no windup, quick recovery when the demand eases) and what the options are
(lower the setpoint, reduce the load).

The explanation says plainly that the case is infeasible and by how much.

## 7. The challenge

The challenge is a task with numeric pass criteria over a fixed window, for
example: in band at least 95 percent of the time, with valve travel under a
limit, and no trip.

Requirements, each verified by the suite or the sweep:

- **Shipped settings fail**, for a reason the earlier scenarios taught.
- **Suggested settings pass**, with margin: on every seed in the sweep, at the
  native time step and at half.
- **Each part of the suggestion is necessary.** If the suggestion is new
  tuning plus feedforward, show that the best tuning alone fails and that
  feedforward with the shipped tuning fails. Otherwise the challenge teaches
  that either would do.
- **More than one metric.** Error alone invites maximum gain. Add effort
  (valve travel) or a constraint so there is a trade.
- **Criteria are computed from the log** by one exported function, used by the
  scorecard, the completion rule, the tests and the measurement script alike.
- **The result is shown live**, with what has been achieved so far and what
  is still needed.
- The suggestion is hidden until the learner asks for it.

Other good answers will exist. The challenge passes any settings that meet
the criteria.

## 8. Numbers in the text

Every number in a briefing, an explanation, a hint or a guide is a claim
about the model. The procedure:

1. Write the scenario with placeholders.
2. Extend `checks/measure.mjs` to compute each quantity from a run of that
   scenario at the default seed.
3. Run it, write `benchmark.json`, and fill in the text at the precision the
   measurement supports.
4. Run `scripts/claims.py <src> --benchmark checks/benchmark.json`. Every
   number is either measured or a listed constant.
5. Any later change to the model, controller, timing, seed or events moves
   the numbers. Rerun and correct the text.

Guard against window artifacts. A metric window that includes the row where a
setpoint changes will report the old setpoint's error. State windows in the
script and start them after the event row.

Use words that match the measurement. "Nearly doubles" for a factor of 1.9.
"About 2.4 times" and not "2.5 times" for 2.4.

## 9. Writing style

- Second person, present tense, active voice, short sentences.
- Name controls exactly as labeled. Bold the label on first mention in steps.
- One idea per paragraph. No lecture before the first run.
- Use the audience's vocabulary (profile). Define a term on first use.
- Units on every number, with a space.
- No hype, no jokes that will not translate, no references to the builder.
- The project's house style applies (`scripts/prose_lint.py --js`).

## 10. Scoring and protection

- **Score what matters in practice**: time in band, peak deviation, control
  effort, constraint violations, trips, and where relevant cost or product
  lost.
- **A trip is not just a bad score.** It ends or changes the run, latches a
  flag, shows a message, and fails the scenario's completion.
- **Score the process on truth**, the operator on what they could see.
- **Show the window** with every integrated metric.
- **Do not reward sitting still.** A metric that is best when nothing happens
  needs a production or tracking term beside it.

## 11. Audiences

| Audience | Emphasis |
| --- | --- |
| Students | Concepts, the model dialog, prediction questions, tuning rules |
| New operators | Recognizing states, responding to upsets, what each control does, staying off the trip. Less tuning. |
| Experienced operators | Unusual upsets, constraint handling, the infeasible case, why the automation does what it does |
| Engineers | Tuning, structure choice, model mismatch, the engineer's note, data export |

For operators, a beginner view that hides tuning entirely may be right. That
is a profile decision, and the faceplate parity rule then applies to the
engineer view.

## 12. Scenario review questions

Ask of every scenario, with the app running:

1. Within a minute at default speed, does the trend show the point?
2. Is the point visible without reading the explanation?
3. Does following the steps exactly earn completion?
4. Does every number in the text match what is on screen?
5. Does any control mentioned do nothing?
6. After Reset, does the same thing happen?
7. Would a practitioner say "yes, that is what it does"?
