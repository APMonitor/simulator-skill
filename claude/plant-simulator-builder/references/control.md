# Control layers

How to implement the controllers so they behave like the real thing: the PID
algorithm, mode handling, structures built from PID, estimators, MPC, and the
rules for comparing strategies fairly. The reference code is
`assets/starter/framework/core/pid.js` and
`assets/starter/apps/tank-heater/src/controller.js`.

## Contents

1. The controller object
2. PID in velocity form
3. Anti-windup
4. Manual, auto and bumpless transfer
5. Controller action and units
6. Measurement filtering and derivative
7. Feedforward and ratio
8. Cascade
9. Override and selectors
10. Split range and gain scheduling
11. Estimators
12. Model predictive control
13. Fair comparisons
14. Initial tuning
15. Controller tests

## 1. The controller object

The controller is created on every reset and holds all controller state: PID
objects, filters, estimator state, the last command, and the **nominal model**
it was designed with. It is called once per controller period with the
measurement packet and the learner's settings, and it returns commands in
percent. It never reads the plant's state or parameters. See the truth audit
in `modeling.md`.

Expose for the interface and the log: the command, each PID's terms, the
saturation flag, and any internal estimate. If the learner cannot see what the
controller is thinking, they cannot learn from it.

## 2. PID in velocity form

Use the velocity (incremental) form everywhere. Each scan computes a *change*
in output from the change in error, the error, and the second difference of
the measurement, and adds it to the previous output:

```
du = Kc * [ (e_k - e_k-1) + (dt/tauI) * e_k - (tauD/dt) * (pv_k - 2 pv_k-1 + pv_k-2) ]
```

Reasons:

- Changing a tuning value mid-run causes no bump. The new gain applies to
  future changes only.
- Returning from manual needs no special initialization. The output
  continues from where the manual station left it.
- Integral time of zero means "integral off" without a divide.

Implementation rules, each learned from a defect:

- **Derivative acts on the measurement**, not the error, so a setpoint step
  gives no derivative kick.
- **Keep an unclamped proportional-plus-derivative sum and a separate
  integral accumulator.** The emitted output is their sum plus bias, clamped.
- **Clamp only the emitted output and the integral.** Never clamp the running
  sum that the next increment builds on, or the controller forgets where it
  was and recovers slowly from saturation.
- The **saturation flag** is computed from the *demand* (before the clamp).
- `reset(u0)` sets the output and clears the history so the first scan
  produces no jump.

## 3. Anti-windup

When the output saturates, stop the integral from growing in the saturated
direction. Use back-calculation on the integral term only: after computing
the demand, if it exceeds a limit, pull the integral back by the excess. Then
when the error changes sign the output leaves the limit immediately.

A scenario where the setpoint is unreachable, then becomes reachable, tests
this visibly. Measure the time to come back into band and the undershoot, with
and without anti-windup if the app offers the switch.

## 4. Manual, auto and bumpless transfer

- In **manual**, the learner's slider is the command. The PID must **track**:
  every scan, tell it the manual output so its internal state follows.
  Skipping the track call is the single most common controller defect. The
  symptom is a jump on return to auto.
- In **auto**, the manual slider **follows** the controller's command, so that
  a switch to manual starts from the current output. It follows the
  *requested* value, not a value capped by some later limit, but never above a
  protective override.
- **Setpoint tracking** in manual (setpoint follows measurement) is a project
  choice. Decide in the profile and be consistent.
- Test: run in auto, switch to manual, move the output by ten percent of
  range, switch back. The output at the switch must not jump. Do this before
  the first scripted event of the scenario, or the event hides the result.

## 5. Controller action and units

- **Action.** Reverse acting: output falls when measurement rises (heating
  with a fail-closed valve). Direct acting: output rises with measurement
  (cooling, or level by outflow). Derive it from the process gain sign and the
  valve fail position. Test it: a measurement above setpoint must move the
  output the right way.
- **Gain units.** Decide and label: percent output per engineering unit, or
  dimensionless on percent of span. The label on the tuning control states it.
- **Integral and derivative times** in seconds internally. Display in the
  audience's unit.
- **Algorithm form.** State in the model dialog whether the form is ideal
  (non-interacting), series, or parallel, since tuning rules differ.

## 6. Measurement filtering and derivative

Sensor noise passes through the proportional term to the valve. Without a
filter the valve travel is dominated by noise and every metric built on it is
meaningless. Give each loop a first-order measurement filter with an exposed
time constant. A sensible default is a small fraction of the loop's time
scale. Make the trade a scenario: more filtering, less valve wear, slower and
more oscillatory response. Measure travel and peak error at three settings.

Derivative needs the filter even more. Limit derivative gain or filter the
derivative term.

## 7. Feedforward and ratio

Feedforward computes the output that the nominal model says is needed for the
measured disturbance and setpoint, and adds it as the PID's bias.

- Compute it from the **controller's nominal model and the measured
  disturbance**, never from plant truth.
- **Seed the bias before resetting the PID** at creation. Otherwise the
  feedforward is added on top of an output that already includes it, and the
  loop starts with a large error.
- **Switching feedforward on or off must be bumpless.** Absorb the change in
  bias into the integral term on the scan where the switch happens.
- Dynamic compensation (lead and lag) only where the disturbance path and the
  manipulated path differ enough to matter. Static feedforward plus feedback
  trim is the default.
- Show model mismatch: a scenario where the plant differs from the nominal
  model, so feedforward helps but feedback still has work to do.

Ratio control is feedforward on a flow: the setpoint of one flow is a ratio
times another measured flow, with the ratio as the learner's or an outer
controller's handle.

## 8. Cascade

The outer controller's output is the inner controller's setpoint.

- The inner loop must be several times faster than the outer.
- **Tune inside out.** Offer scenarios in that order.
- When the inner loop is in manual or saturated, the outer loop must track
  the inner loop's measurement, or it winds up.
- Scale the outer output to the inner setpoint range in one place.
- The lesson of cascade is disturbance rejection inside the inner loop. Show
  the same disturbance with the cascade open and closed.

## 9. Override and selectors

Two controllers compete for one valve through a low or high select.

- The **unselected** controller must track the selected output, or it winds
  up and takes over late or not at all.
- Indicate on the scene which controller has the valve.
- Hold the indication for a minimum time so it does not flicker at the
  crossover.

## 10. Split range and gain scheduling

- **Split range.** One output drives two final elements over different parts
  of its range. Make the map explicit and drawable. The process gain usually
  differs between the halves, which is the lesson. Avoid a gap or an overlap
  at the hand-over unless that is the lesson.
- **Gain scheduling.** Tuning as a function of a measured scheduling variable
  such as throughput. The schedule comes from the nominal model. Changing the
  scheduled gain is bumpless in velocity form.

## 11. Estimators

When a needed variable is unmeasured or measured late:

- **Start simple.** A first-order filter with bias update from an occasional
  lab or analyzer sample is often what plants use.
- **Kalman filter or moving-horizon estimation** when the lesson is
  estimation. The estimator uses the nominal model and the packet only.
- Log the estimate, the truth, and the innovation. Show the estimate
  converging after a deliberately wrong initial guess.
- A scenario with model mismatch shows a biased estimate. That is a result,
  not a defect. Say so.
- Initialization: an estimator that starts at the truth teaches nothing and
  hides bugs. Start from the measurement, as a real one must.

## 12. Model predictive control

Add MPC when the lesson needs constraints, interaction, dead time or
economics handled explicitly.

- **Model.** A linear model from step tests of the nominal nonlinear model, or
  the linearization, stated with its operating point. The plant in the
  simulator stays nonlinear, so mismatch is real.
- **Formulation.** State it fully: prediction and control horizons, sample
  time, weights with units, move suppression, input and rate limits, output
  limits as soft constraints with a stated penalty, and how offset is removed
  (disturbance model or bias update).
- **Solver.** A small dense QP solved in the browser every controller scan is
  practical for a few inputs and a horizon of tens of steps. Bound the
  iteration count. Detect and log infeasibility or a failed solve, and fall
  back to holding the last move.
- **Mode handling.** In manual, the MPC tracks the plant as PID does.
  Switching between PID and MPC is bumpless: initialize the incoming
  controller from the current output.
- **Computation cost is wall-clock noise.** Never put solve time into a
  logged column that fingerprints compare.
- **Show the plan.** Draw the predicted trajectory and planned moves when the
  interface allows. It is the clearest teaching aid MPC has.

## 13. Fair comparisons

Any claim that strategy A beats strategy B requires:

- The **same plant, seed, disturbance and scenario**.
- The **same information.** If MPC gets the disturbance measurement, so does
  the PID's feedforward, or the difference is stated as the point.
- **Each tuned with comparable effort.** Record how each was tuned. A
  well-tuned MPC against a default PID proves nothing.
- The **same limits** on the actuator.
- **Metrics over a stated window**, including a cost of control effort, not
  only error.
- **Report cases where the simpler controller wins or ties.** They exist and
  they are part of the lesson.

## 14. Initial tuning

Derive shipped tuning from the spike's step test with a named rule (for
example an internal model control rule with a stated closed-loop time
constant) and record it. Then:

- The **default** tuning of ordinary scenarios should work acceptably, since
  the learner is studying something else there.
- The **challenge's shipped** tuning must fail its criteria, for a
  teachable reason (too slow, no feedforward, tuned for the wrong rate).
- The **suggested** tuning must pass with margin across seeds.

## 15. Controller tests

Beyond the model tests in `modeling.md`:

- Direction of action.
- Bumpless auto, manual, auto with a moved manual station.
- Bumpless feedforward on and off, and bumpless switching between strategies.
- Windup recovery time bounded after a saturating case.
- Unselected controllers in a cascade or override track.
- Truth boundary: a hidden plant change does not move the output before a
  measurement could reveal it.
- The suite itself is mutation tested. See `verification.md`.
