# App selection and specification

How to choose an app-sized problem from the plant-data sheet and write the
specification (`assets/templates/app-spec.md`) that a builder can work from
without seeing the source documents.

## Contents

1. What "app-sized" means
2. Finding candidates in the pack
3. The candidate table
4. One lesson per app
5. Fidelity and assumptions
6. Writing the specification
7. Scope classes
8. What the specification must not do

## 1. What "app-sized" means

One simulator teaches one idea on one piece of process, in a session of ten
to thirty minutes. In practice:

- **One to three controlled variables**, up to about ten states.
- **One screen** on a desktop, with the drawing, trends and controls visible
  together.
- **An interesting run lasts two to ten minutes of wall time.** Slow
  processes are run faster than real time. Pick the speed options so that the
  default scenario shows its point within about a minute of pressing Run.
- **A learner with no manual can do something meaningful in the first minute.**

A whole unit is not one app. A distillation train becomes a pressure app, a
level and inventory app, a composition app, and perhaps a constraint-pushing
app, each simple enough to understand.

## 2. Finding candidates in the pack

Look for these signals on the plant-data sheet:

| Signal in the documents | Lesson it suggests |
| --- | --- |
| Loop operators keep in manual | Why this loop is hard: dead time, nonlinearity, interaction |
| Dead time comparable to time constant | Limits of PID, tuning for delay, model-based control |
| Gain or time constant varies with rate | Gain scheduling, tuning for the worst case |
| Cascade on the P&ID | Why the inner loop exists, tuning order |
| Override or selector | Constraint handling, tracking, windup |
| Ratio or feedforward | Rejecting a measured disturbance before it shows |
| Two loops on one vessel | Interaction, pairing, decoupling |
| Split range | Static nonlinearity at the hand-over point |
| Recycle or heat integration | Slow modes, snowballing, inverse response |
| Analyzer with a long cycle | Inferential control, estimation |
| Trip that has happened | Operating near a limit, margin against variability |
| Batch step with a ramp | Trajectory tracking, exotherm management |
| Economic statement ("maximize throughput subject to") | Constraint pushing, optimization, MPC |
| Startup procedure with a hold | Sequencing, permissives |

## 3. The candidate table

List five to ten candidates before choosing:

| Candidate | Lesson (one sentence) | Sources | Dynamics known? | Distinct from | Scope | Public-safe? |
| --- | --- | --- | --- | --- | --- | --- |

"Distinct from" names the nearest existing app and the difference. Two apps
that teach the same lesson on different equipment are one app too many,
unless the audience needs both pieces of equipment.

Rank by: clarity of the lesson, strength of the sources, and whether the
lesson can be *seen* in a trend within a minute. Take the table to the owner
for the choice when the owner wants to choose. Otherwise choose and log it.

## 4. One lesson per app

Write the lesson as a sentence a learner could say afterward:

> "A loop tuned at full rate oscillates at low rate because the dead time and
> the process gain both grow as the flow falls."

Then test it against three questions:

1. **Can it be seen?** Name the trend and the feature: an oscillation that
   grows, an offset that does not close, a valve pinned at its limit.
2. **Can the learner cause it?** Name the control they move.
3. **Can the learner fix it?** Name the change and the measured improvement.

If any answer is weak, the lesson is not ready. Scenarios then build toward
it: observe the process, meet the problem, try the obvious fix, see why it
fails, apply the right fix, then face the challenge. See
`scenarios-and-learning.md`.

## 5. Fidelity and assumptions

Choose the *minimum model that shows the lesson honestly*. Honesty means the
qualitative behavior is right for the right reason, and the numbers are of
plausible size.

For each physical effect in the real unit, decide: **keep** (the lesson needs
it), **simplify** (a lumped or linear version is enough), or **omit** (state
it as an assumption). Write the decisions in the spec. Typical choices:

- Perfect mixing in vessels, unless a gradient is the lesson.
- Constant physical properties, unless a property change is the lesson.
- Algebraic (fast) hydraulics and pressure where the lesson is thermal or
  compositional.
- First-order actuators with rate limits. Never instantaneous valves.
- Real instruments: range, noise, lag, and delay. Never perfect measurements,
  since most control lessons are about what the instrument does not tell you.

Every omission that a practitioner would notice goes in the model dialog's
assumptions and in the paper's limitations.

## 6. Writing the specification

Use `assets/templates/app-spec.md`. The sections, and what belongs in each:

- **Identity.** Id (kebab-case), title, one-line tagline for a catalog.
- **Lesson.** The sentence from section 4.
- **Distinct from.** Nearest sibling apps and the difference.
- **Audience and prerequisites.**
- **Experience.** Two or three sentences on what the learner does and sees in
  the first minute and by the end.
- **Source family.** Register IDs and the general concepts retained. In
  public mode this section contains nothing identifying.
- **Content boundary.** What is synthetic, what label appears on screen.
- **Minimum model.** States, inputs, disturbances, outputs, the balances in
  words or equations, the parameter table with units and proposed values, and
  the keep, simplify, omit decisions.
- **Instruments.** What is measured, where, with what range, noise, lag and
  delay. What is *not* measured.
- **Control layers.** Loops with measured and manipulated variables, action,
  initial tuning, modes. Any cascade, override, feedforward, estimator or MPC,
  and the fair-comparison rule if the app compares strategies.
- **Scene.** What the drawing shows, what animates and which model quantity
  drives each animation, the badges, the status messages.
- **Controls and disturbances.** Each with kind, range, step, default, units,
  and whether it is primary or advanced.
- **Scenarios.** At least eight plus a challenge. For each: title, what
  happens, what the learner should notice, the completion rule. Include one
  honestly infeasible case, where the right answer is that the setpoint cannot
  be met and the learner must recognize it.
- **Challenge.** The task, the pass criteria as numbers, the shipped settings
  that fail, the suggested settings that pass, and why each part of the
  suggestion is needed.
- **Timing.** Physics step, controller period, log period, speed options, run
  lengths.
- **Checks.** App-specific tests beyond the contract: conservation, signs,
  steady states, limiting cases, trip behavior.
- **Review focus.** What each reviewer should look hardest at.
- **Reference anchors.** Three to six public references for the model and the
  control method, for the model dialog and the paper.
- **Catalog entry.** Category, keywords, difficulty.
- **Scope class.** See section 7.

All numbers in a spec are proposals. The build measures. The spec is updated
to the as-built values at the end, with departures listed.

## 7. Scope classes

| Class | Typical content | Build effort relative to M |
| --- | --- | --- |
| S | One loop, two or three states, PID only | 0.5 |
| M | One or two loops, up to six states, one advanced feature (feedforward, cascade, override) | 1 |
| L | Interacting loops or an estimator, up to ten states, constraint logic | 2 |
| XL | MPC or optimization layer, stiff or property-heavy model, several operating modes | 3 or more |

Build an S or M app first on a new platform or with a new company. It
exercises every stage of the method at low cost.

## 8. What the specification must not do

- Contain anything from the deny list (public mode). The spec is read by
  builders and reviewers who may never see the documents.
- Promise numbers. Write "about", and let the build measure.
- Specify the interface layout. The shared shell owns that.
- Combine two lessons. Split the app.
