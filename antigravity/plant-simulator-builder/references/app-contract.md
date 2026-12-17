# The app contract

The agreement between one simulator app and the shared platform. An app
supplies a model, instruments, a controller, a scene, content and scenarios,
assembled into one `spec` object. The platform supplies the simulation
engine, the PID, the historian, the metrics, the interface shell, and the test
suite. Nothing in an app draws a button or writes a CSV.

The reference implementation is `assets/starter`. This guide names its fields.
A project with its own platform maps each field to its equivalent
(`porting.md`).

## Contents

1. File layout
2. The spec at a glance
3. Model fields
4. Timing
5. Controller fields
6. Controls
7. Disturbances and events
8. Scenarios
9. Reset and reload
10. Loops, trends and the scorecard
11. The log and CSV export
12. Scene
13. Content: learn card, model dialog, guides
14. Tests and the `check` block
15. Contract checklist

## 1. File layout

```
apps/<id>/
  index.html            loads the shell stylesheet and src/main.js
  src/main.js           createApp(spec)
  src/index.js          assembles and exports the spec
  src/model.js          parameters, states, init, derivatives, steady-state helpers
  src/sensors.js        instruments and the measurement packet
  src/controller.js     nominal model, createController, control, manualFollow
  src/scene.js          draw, badges, status
  src/scenarios.js      eight or more cases and the challenge
  src/challenge.js      the challenge's criteria and result function
  src/content.js        learn defaults, model dialog, guides, instructions
  src/tests.js          app-specific tests
  checks/measure.mjs    prints every number the text quotes
  checks/benchmark.json the saved output of measure.mjs
```

One concern per file. A reviewer looking for the controller's model reads one
file. The split also keeps the truth boundary visible: `controller.js` imports
nothing from the plant except helper functions it evaluates on its own
nominal parameters.

## 2. The spec at a glance

```js
export const spec = {
  id, title, tagline, modelVersion, seed, defaultMode,
  states, params, init, derivatives, postStep, outputs,      // model
  createController, control, manualFollow, isSaturated,      // controller
  timing, controls, disturbances,                            // operation
  loops, csv, sample, stopWhen, extraMetrics,                // record
  scene, learn, model, guides, instructions,                 // presentation
  scenarios, tests, check,                                   // lessons and proof
};
```

## 3. Model fields

| Field | Contract |
| --- | --- |
| `states` | Ordered list of state names. The engine builds an index map `engine.S`. |
| `params` | Object of parameters, each `{ value, unit, label, sym, digits }`, plus `min`, `max`, `step` for those the advanced view may edit and `hidden: true` for those it may not. |
| `init(p, ctx)` | Returns the initial state vector, normally the steady state for the scenario's settings. `ctx` carries the state index map, controls, disturbances and the scenario. |
| `derivatives(t, y, dy, ctx)` | Pure. Reads the state, and from `ctx` the inputs, disturbances and parameters. Writes only `dy`. |
| `postStep(engine, dt)` | Once per physics step after integration: step instruments, clamp states, latch events. Returns early when `dt` is zero (priming). |
| `outputs(engine)` | Returns derived quantities for the scene, the log and the tests. No side effects. |
| `stopWhen(engine)` | Optional. True ends the run, for example on a trip. |

## 4. Timing

```js
timing: { dt, ctrlDt, logDt, timeUnit, unitsPerSecond, speeds, defaultSpeed, trendWindow }
```

`ctrlDt` and `logDt` are whole multiples of `dt` (checked). All three run on
simulated time. `speeds` multiply steps per frame and never change `dt`. The
default speed is chosen so the default scenario shows its point within about a
minute of wall time. `trendWindow` is the span of the trend plot in simulated
time.

## 5. Controller fields

| Field | Contract |
| --- | --- |
| `createController(engine)` | Builds every controller object fresh: PIDs, filters, estimator, instruments, the nominal model. Called on every reset. |
| `control(engine, dt)` | Called every `ctrlDt`. Reads the measurement packet and controls, writes actuator commands. In manual it calls each PID's `track`. `engine.priming` is true on the time-zero call. |
| `manualFollow(engine)` | Returns the value each manual control should show while in auto, so a switch to manual is bumpless. Returns the *requested* command. |
| `isSaturated(engine)` | True when the command is at a limit, judged from demand. |
| `defaultMode` | `'auto'` or `'manual'`. A scenario may override it. |

Rules for the content of these functions are in `control.md`.

## 6. Controls

Every learner-adjustable item is declared, never built by hand:

```js
T_sp: { kind: 'setpoint', label, unit, min, max, step, digits, value },
v_manual: { kind: 'manual', label, unit: '%', scale: 100, min: 0, max: 100, step, digits, value: 0.571 },
Kc: { kind: 'tuning', ... },
ff: { kind: 'option', type: 'segmented', options: [{ value, label }], value, advanced: true },
```

- **`kind`** is one of `setpoint`, `manual`, `tuning`, `option`. The shell
  groups by kind. In manual mode setpoints and tuning stay visible. In auto
  the manual station is disabled and follows.
- **Storage is SI or fraction.** `scale` and the unit apply only at the
  display boundary. `min`, `max` and `step` are in display units.
- **Faceplate parity.** Every loop gets a complete faceplate in the beginner
  view: setpoint, manual output, and tuning. `advanced: true` is only for
  secondary switches (feedforward, filter, strategy options) and never hides a
  loop's basic handles.
- **Every control changes the run.** A control with no effect is a defect.
  The reviews test each one.
- **Options that hide other controls** (a strategy switch that makes PID
  tuning irrelevant) declare it, so the shell hides what does not apply.

## 7. Disturbances and events

```js
disturbances: { feedFlow: { kind: 'slider', label, unit, min, max, step, digits, value }, ... }
```

`kind: 'slider'` for a level the learner holds, `kind: 'event'` for a button
that fires a one-time upset. Disturbances are drawn apart from controls with
a distinct marker, since they belong to the world, not the operator.

A scenario scripts changes with `events`:

```js
events: [{ t: 60, disturbance: 'feedFlow', value: 2.5, label: 'feed flow halves' }]
```

An event may set a control, a disturbance, a parameter or the mode. It fires
at simulated time `t` on the same step every run, and it is marked on the
trends with its label. A learner's own change after an event stands. An event
does not fight the learner.

## 8. Scenarios

```js
{
  id, name,                       // name starts with its number: '3 · Proportional only'
  mode,                           // optional override of defaultMode
  controls, disturbances, params, // overrides of defaults at load
  seed,                           // optional override
  events: [...],
  info: { what, why, how: [...], pro },
  learn: { predict, explain, tryIt?, hints? },
  completion: { kind, outcome, require, done(engine), walk(engine) },
  challenge?: true, target?, suggested?,
}
```

- **At least eight teaching scenarios and one challenge** (checked).
- **`info`** is the briefing behind the information button: what happens,
  why it matters, how to run it (numbered steps), and a note for the
  practicing engineer. It must not answer the predict question (checked).
- **`learn`** has a prediction asked before the run and an explanation worth
  reading after it.
- **`completion`** says what earns credit. `kind` is the type of activity
  (`experiment`, `tuning`, `diagnosis`, `challenge`). `outcome` is the
  learning outcome as a sentence. `require` tells the learner what to do.
  `done(engine)` decides. `walk(engine)` is a scripted learner that does what
  `require` says, used by the suite to prove the rule can be met. Selecting a
  scenario earns nothing (checked).
- **The challenge** carries `target` (the criteria in words) and `suggested`
  (settings that pass, hidden until revealed). As shipped it fails. With
  `suggested` it passes (both checked).

Lesson design is covered in `scenarios-and-learning.md`.

## 9. Reset and reload

Two different actions, and the difference matters to learners:

- **Reset** restarts the current scenario at time zero and **keeps the
  learner's settings**. A learner who changed the gain and wants to see the
  same upset again presses Reset.
- **Reload** (and choosing a scenario from the menu) restores the scenario's
  own settings and discards the learner's.

The engine tracks the origin of every setting (`scenario`, `learner`,
`suggested`, `system`) to make this work. A consequence: a scenario must give
the same run whether it is the first one loaded, selected after another, or
restarted, and a setting changed before Run must act the same as one carried
through Reset. `tests/loadpath.mjs` checks all of these.

## 10. Loops, trends and the scorecard

```js
loops: [{
  id, label, band,
  sp: { column }, pv: { column, unit, digits }, aux: [{ column, label }],
  mv: { column, unit, min, max, satColumn, aux: [...] },
}]
```

Each loop gets a trend pair (setpoint and measurement above, output below)
and a row of metrics: integral absolute error **with its time window**, peak
error, output travel, fraction of time saturated. Everything plotted is a
logged column (checked), so the trend and the CSV cannot disagree.
`extraMetrics(engine)` adds app-specific tiles, for example the challenge
result.

## 11. The log and CSV export

`sample(engine)` returns one row. `csv.columns` lists the columns in order.
The two must agree exactly (checked).

- **First column is time**, with its unit in the name.
- **Units in every column name.**
- **`truth_` prefix** for model truth the operator could not see.
- **Settings are repeated on every row**: tuning, mode, scenario id,
  disturbance values, edited parameters, model version. A CSV file must be
  interpretable alone, months later.
- **String columns are declared**, and no string cell contains a comma.
- **No wall-clock quantities.** Nothing that differs between two runs of the
  same scenario, or fingerprints break.
- Values are written with enough digits (twelve significant) that a
  fingerprint is a meaningful identity.

## 12. Scene

`scene.draw(g, w, h, engine)` paints the process drawing on a canvas of any
size. `scene.badges(engine)` returns the key readouts. `scene.status(engine)`
returns one message or null. The scene reads the engine and changes nothing.
Rules are in `interface-and-graphics.md`.

## 13. Content

- **`learn`**: default predict, try-it, hints and explanation, overridden per
  scenario.
- **`model`**: the Model dialog. At least three equations, four variables
  with live values, and three assumptions (checked). In public mode it also
  carries the synthetic-model statement. The Model button is always visible.
- **`guides`**: short how-to cards for first-time users.
- **`instructions`**: the longer written guide, also the source for any
  printed handout.

## 14. Tests and the `check` block

`tests` is a list of `{ name, run() }` returning `{ pass, value }`. The
generic suite runs them after its own contract checks. `check` tells the
generic suite which windows to use:

```js
check: { equilibriumScenario: 'pi', equilibriumColumn: 'truth_temp_C', bumplessAt: 30, challengeSpan: 1500 }
```

`bumplessAt` must fall before the first scripted event of the scenario
(checked), or a scripted move reads as a bump.

## 15. Contract checklist

- [ ] Spec declares every field in section 2.
- [ ] `derivatives` is pure. Hard events are in `postStep`.
- [ ] Storage is SI. Display conversion is declared on the control.
- [ ] The controller sees only the measurement packet and its nominal model.
- [ ] PID tracks in manual. The manual station follows in auto.
- [ ] Every loop has a full faceplate in the beginner view.
- [ ] Eight or more scenarios plus a challenge, each with briefing, learn
      text and completion rule.
- [ ] The challenge fails as shipped and passes as suggested.
- [ ] Reset keeps learner settings. Reload restores the scenario's.
- [ ] Every plotted series is a logged column. CSV columns match the sample.
- [ ] Model dialog has equations, live variables, assumptions, and the
      model-status statement.
- [ ] `checks/measure.mjs` reproduces every number in the text.
- [ ] `node tests/run.mjs <id>` ends "all N checks passed".
