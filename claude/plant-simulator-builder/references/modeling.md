# Modeling

How to derive, implement and prove the dynamic model. The worked example is
`assets/starter/apps/tank-heater/src/model.js` and `sensors.js`.

## Contents

1. The model spike
2. Deriving the model
3. Units and scaling
4. Implementation rules
5. Hard events and protection
6. Actuators
7. The sensor model and the truth boundary
8. Choosing parameters
9. Numerical integration and timing
10. Noise and repeatability
11. Model self-checks
12. When the spike fails

## 1. The model spike

Before any interface, write the model as a pure function and a short script
that integrates it and prints numbers. The spike must show:

- The steady state at the design point, matching the hand calculation.
- An open-loop step in each manipulated variable: gain, time to 63 percent,
  apparent dead time.
- The response to each disturbance.
- **The lesson.** Whatever the app is meant to teach must already be visible
  in these numbers. If the lesson is "the loop oscillates at low rate", the
  spike shows the gain and dead time growing as the rate falls.

Keep the script. It becomes `checks/measure.mjs`, the source of every number
the app and the paper quote.

## 2. Deriving the model

Work in this order and write each step in the build record:

1. **Control volumes.** Draw the boundary of each. One per inventory that
   matters to the lesson.
2. **Conservation laws.** Mass, component, energy, and momentum where
   needed, as accumulation equals in minus out plus generation.
3. **Constitutive relations.** Valve flow, heat transfer, reaction rate,
   equilibrium, pump curve, each with its source and range of validity.
4. **States.** The minimum set whose derivatives the balances give. Prefer
   conserved quantities (mass, energy, moles) or their intensive equivalents.
5. **Inputs, disturbances, outputs.** Inputs are what a controller or the
   learner moves. Disturbances are what the world moves. Outputs are what an
   instrument could report plus quantities the scene draws.
6. **Degrees of freedom.** Equations equal unknowns. Every remaining unknown
   is an input, a disturbance or a parameter.
7. **Steady-state solution** in closed form if possible. It gives the initial
   condition, the feedforward law, and a test.
8. **Linearization at the design point**, at least numerically: gain and time
   constant for each input and output pair. This predicts what the spike
   should show and gives a starting point for tuning.

State the assumptions as a numbered list as they are made. The list goes into
the model dialog and the paper unchanged.

## 3. Units and scaling

- **Store SI.** Kelvin or Celsius consistently, kilograms, seconds, pascals,
  joules, watts, moles. Convert only at the display boundary, with a `scale`
  and offset on the control or a unit-system switch. Mixed units inside a
  model are the most common source of wrong gains.
- **Controller outputs are in percent** at the boundary and fractions (0 to
  1) inside the model. Convert in exactly one place.
- **Time is seconds** in the model even when the display shows minutes or
  hours.
- **Put the unit in every name** that leaves the model: `temp_C`,
  `feed_flow_kgps`. A CSV column without a unit is a defect.

## 4. Implementation rules

- **`derivatives(x, u, d, p)` is pure.** It returns the derivative vector and
  touches nothing else: no writes to state, no latches, no logging, no random
  numbers, no clock. Integrators call it several times per step at trial
  points. Any side effect there happens the wrong number of times. The test
  suite calls it twice with the same arguments and compares.
- **Smooth where possible.** Replace hard `if` branches in the derivative
  with smooth limits where the physics is continuous. Reserve true
  discontinuities for events.
- **Guard physical limits in the model, not the display.** A level cannot go
  below empty, a fraction stays in 0 to 1, a flow through a closed valve is
  zero. Clamp states after the step in `postStep`, and make the derivative
  consistent with the clamp (no outflow from an empty tank).
- **No hidden state.** Everything that affects the future is in the state
  vector, the controller object, the instrument objects, or a named latch.
  All of it is rebuilt on reset.
- **Helpers are exported.** Steady-state functions, the static gain, the
  delay: the controller's nominal model, the scene and the tests all need
  them, and they must not be copied.

## 5. Hard events and protection

Trips, relief, ruptures, phase appearance, tank empty or overflow: handle in
`postStep`, once per physics step, after integration.

- A trip sets a **latched flag**. It stays set until Reset. The status line
  shows it. The scenario's completion rule and the score see it.
- Protective action overrides the controller. A trip that closes a valve
  closes it regardless of mode. Manual follow must never lift a command above
  a protective override.
- `stopWhen` may end a run on a terminal event. The run ends cleanly, with the
  event in the log.
- Every protection has a test: drive the model into the condition and assert
  the flag, the action, and the stop.

## 6. Actuators

A valve is not its command. Model at least:

- **A first-order lag** of a few seconds.
- **Limits** at 0 and 100 percent.
- Where the lesson needs it: a **rate limit**, **stiction** or **deadband**,
  the **installed characteristic** (linear, equal percentage), and the fail
  position.

Keep three signals apart and log all three: the controller's *demand* (may
exceed limits internally), the *command* sent (clamped), and the *delivered*
position (lagged). Saturation is judged from the command, not the delivered
position, or a lagging valve reads as "not saturated" while the controller is
pinned.

## 7. The sensor model and the truth boundary

The model's state is the truth. Controllers, estimators and the learner's
main readouts see **measurements**. Build an explicit instrument layer:

- Each instrument takes a truth value and returns a reading after **transport
  delay** (a delay line sized from pipe volume and flow), **lag** (sensor time
  constant), **noise** (seeded), **range clamp**, and where needed
  **quantization**, **sample and hold** (analyzers), **bias** or **drift**.
- Instruments have state (delay lines, filters, held samples). Build them
  fresh on every reset, and step them in `postStep`.
- A **measurement packet** is the only thing the controller receives:
  a plain object of readings with a time stamp. List its keys in one place.
  A test asserts the packet has exactly those keys.

**The truth audit.** A controller that reads a plant parameter directly, for
example the live maximum duty to compute a feedforward, will behave perfectly
when that parameter is changed, which is exactly when a real controller would
struggle. Test it: change a plant parameter the controller is not told about,
run a few seconds (shorter than the measurement delay), and assert the
controller output is unchanged. The controller keeps its own **nominal**
copy of the model, set at design time. Any app developed further gets this
audit again.

Log both sides. Truth columns carry a `truth_` prefix so nobody mistakes them
for what the operator saw. Scoring that judges the *process* uses truth.
Scoring that judges what the *operator could know* uses measurements.

## 8. Choosing parameters

- **Public mode:** synthetic values from public handbooks, round numbers, a
  different scale from the source plant, and dependent values computed from
  balances so the set is self-consistent. See
  `intake-and-confidentiality.md`.
- **Internal mode:** the plant-data sheet's A and B values, then fit the
  remaining ones to trend data. Report the fit.
- **Sanity checks on any set:** residence times, heat-transfer coefficients,
  velocities, and valve openings at design all fall in ordinary engineering
  ranges. The design point sits at 40 to 70 percent valve opening so the loop
  has room both ways. The infeasible case is infeasible by a clear margin, not
  by rounding.
- **Do not tune the plant to rescue a lesson.** If the lesson needs a dead
  time that the equipment would not have, the lesson belongs to a different
  piece of equipment.

Parameters the learner may edit are exposed in the advanced view with ranges.
Changing one re-derives everything that depends on it.

## 9. Numerical integration and timing

Three clocks, all in simulated time:

| Clock | Typical | Rule |
| --- | --- | --- |
| Physics step `dt` | 1/20 of the fastest time constant or less | Fixed. RK4 by default. |
| Controller period `ctrlDt` | 1 s, or the real scan rate | A multiple of `dt`. The controller holds its output between scans. |
| Log period `logDt` | 1 s or slower | A multiple of `dt`. Sets file size and drawing cost, not accuracy. |

- **Step-halving test.** Run each scenario at `dt` and `dt/2`. Key outputs
  agree within a stated tolerance. If not, the step is too large or an event
  is step-dependent.
- **Stiff models.** If the fastest mode is irrelevant to the lesson, make it
  algebraic. Otherwise sub-step inside the physics step or use an implicit
  method for that part. Do not shrink the global step until the browser
  struggles.
- **Speed** multiplies the number of physics steps per frame. It never
  changes `dt`. A run at 200 times speed is bit-identical to one at 1.
- **Events fire on simulated time** with a small tolerance relative to `dt`,
  so a step scheduled at 60 s happens on the same step every run.
- **Priming.** At time zero the controller is called once so that outputs and
  logged values are consistent before the first step. Mark that call so
  nothing integrates or filters during it.

## 10. Noise and repeatability

- All randomness comes from **one seeded generator** owned by the engine and
  reseeded on reset. Never call the platform's random function.
- A scenario fixes its seed. The same scenario gives the same bytes on every
  run, machine and browser. This is what makes fingerprints and measured
  numbers possible.
- Use filtered (colored) noise for disturbances that have a time scale, white
  noise for sensors.
- Do not make a lesson depend on a lucky seed. The seed sweep checks.

## 11. Model self-checks

Each app carries tests, in the pattern of
`assets/starter/apps/tank-heater/src/tests.js`:

- **Equilibrium.** At the steady-state input, derivatives are zero to
  tolerance, and a long run does not drift.
- **Conservation.** Integrate the balance over a run. Accumulation equals in
  minus out to a small relative error.
- **Signs.** More heating raises temperature, more outflow lowers level. One
  assertion per input and disturbance.
- **Limits.** Zero flow, full flow, empty, full: finite, physical, no NaN.
- **Purity** of the derivative function.
- **Step halving.**
- **Linear check.** Small-step gain and time constant match the hand
  linearization.
- **Truth boundary** and **packet keys** (section 7).
- **Protection** (section 5).

## 12. When the spike fails

If the lesson does not appear at plausible parameters:

1. Check the derivation and the units.
2. Check that the instrument, not the process, was expected to create the
   effect (dead time usually lives in the measurement).
3. Consider whether the lesson belongs to a different operating point of the
   same equipment.
4. If it still does not appear, **stop and report**. Record what was tried and
   the numbers. Propose a different lesson that the model does show, or a
   different piece of equipment. Changing the plant until the lesson appears
   produces an app that teaches something false.
