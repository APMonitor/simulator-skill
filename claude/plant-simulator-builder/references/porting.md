# Porting the method

How to use this skill on a different platform, with a different company, or
in a different domain. The method is the transferable part. The starter kit
is one implementation of it.

## Contents

1. What is method and what is implementation
2. Using the starter kit as the platform
3. Mapping to an existing platform
4. Minimum platform capabilities
5. Other languages and runtimes
6. Adapting to a new company
7. Adapting to a new domain
8. Internal training simulators
9. Scaling up
10. First-week plan

## 1. What is method and what is implementation

**Method (keep):**

- Profile, content boundary, source register, plant-data sheet with
  provenance.
- One lesson per app, a written spec, a model spike first.
- Truth and measurement kept apart. Controllers with a nominal model.
- Velocity-form PID with tracking, anti-windup and bumpless transfers.
- Seeded, repeatable runs. Reset and reload semantics.
- Scenario arc, briefings, predict and explain, completion rules, one
  infeasible case, a challenge that fails shipped and passes suggested.
- Measured text, claims ledger.
- Gate: contract, load path, fingerprints, sweep, browser, leak, lint.
- Three independent reviews, then a paper by a non-builder.
- Queue, briefs, records, decision log, final report.

**Implementation (replace freely):**

- JavaScript, the canvas shell, the file layout, the names of spec fields.
- The test runner, the fingerprint hash, the browser automation library.
- The paper template's class and style.

## 2. Using the starter kit as the platform

Copy `assets/starter` into the project. It has no dependencies and runs from
a static server. Then:

1. Run every command in its README on the example to confirm the host works.
2. Set the theme tokens in `framework/ui/app.css` to the company's palette
   (roles, not literal colors in apps).
3. Add the header link or logo the profile calls for, in the shell.
4. Decide unit systems and add display conversions at the control level.
5. Build the first app by copying the example's folder.

Extend the shell as needs arise (unit switch, progress panel, alternate
views, printing). Each extension goes in the shared layer with a contract
check, never in one app.

## 3. Mapping to an existing platform

Build a mapping table before writing any app:

| Contract concept | Starter kit | Your platform |
| --- | --- | --- |
| Pure derivative function | `derivatives(t, y, dy, ctx)` | |
| Post-step events | `postStep` | |
| Three clocks | `timing.dt / ctrlDt / logDt` | |
| Controller lifecycle | `createController`, `control` | |
| Manual follow | `manualFollow` | |
| Measurement packet | `sensors.js` | |
| Declared controls | `controls` with `kind` | |
| Scripted events | `scenario.events` | |
| Reset versus reload | `restart()` versus `selectScenario()` | |
| Seeded noise | `engine.rng` | |
| Log and export | `sample`, `csv` | |
| Completion rules | `scenario.completion` | |
| Headless run | `new Engine(spec)` in Node | |

Every empty cell is work to do on the platform before the round starts.
The two that matter most are a **headless run** (the engine must run without
a browser, or nothing can be measured or tested) and **deterministic replay**
(same scenario, same bytes).

Then port the generic suite: read `assets/starter/tests/run.mjs` as a list of
assertions and reimplement each against your platform. Mutation test the
result (`verification.md`).

## 4. Minimum platform capabilities

A platform can host this method if it provides:

1. A fixed-step integrator with a pure right-hand side.
2. A controller scan on its own period, on simulated time.
3. A single seeded random source.
4. Full state rebuild on reset.
5. Headless execution with a data export.
6. A declarative description of controls and scenarios.
7. A log with stable column names.

If the platform is a commercial process simulator or an operator training
system with its own solver, items 1 to 4 are usually present but may not be
exposed. Find out whether runs are bit-repeatable. If they are only
approximately repeatable, replace fingerprints with tolerance comparison of
key outputs, and state the tolerance in every record.

## 5. Other languages and runtimes

The reference code is small (about a thousand lines for the core). Porting it
to Python, C#, or another language is a few days. Port in this order and test
each against the reference by running the example model in both and comparing
CSV output:

1. Numeric helpers and the seeded generator. Match the generator exactly so
   noise sequences agree.
2. PID. Compare step by step against the reference on a recorded sequence of
   setpoint and measurement.
3. Engine: clocks, events, priming, reset.
4. Historian and metrics.
5. The example app's model, instruments and controller.
6. The suite.

Agreement to the last printed digit with the reference on the example is the
acceptance test for the port. For desktop or notebook delivery, the interface
rules still apply in spirit: one screen, stable numbers, drawing driven by
the model.

## 6. Adapting to a new company

Start with the profile and a short meeting with the owner
(`intake-and-confidentiality.md`, section 7). Then adjust:

- **Vocabulary and units** to the site's usage (internal) or the textbook's
  (public).
- **House style** in the profile and the lint rules.
- **Symbols** in the drawing: the company may follow a particular drawing
  standard. In public mode use generic shapes regardless.
- **Review roster**: add the company's subject matter expert to the technical
  review. Their sign-off is recorded.
- **Approval path** for release, and where records must be kept.
- **Paper**: authorship, affiliation, acknowledgment and clearance procedure
  come from the owner. Many companies require publication clearance. Plan
  for it and do not submit anything.

Build one small app end to end before planning a round. It calibrates the
effort, tests the document flow, and gives the owner something to react to.

## 7. Adapting to a new domain

The method came from process control and has been used for machines,
vehicles, energy systems, physiology, economics and laboratory devices. To
move domains:

- **The source documents change name, not role.** Schematics, wiring
  diagrams, hydraulic circuits, control block diagrams, service manuals and
  test reports play the parts of P&IDs, narratives and trends.
- **The model still comes from conservation laws** and constitutive
  relations. Fast electromechanical systems need smaller steps and shorter
  runs. Check the three clocks.
- **Speed options** follow the time scale: slower than real time for fast
  dynamics, much faster for slow ones.
- **The instrument layer still matters.** Encoders quantize, cameras delay,
  lab assays arrive late.
- **Domain reviewers**: the technical review needs someone who knows the
  domain's practice.
- **Safety framing**: for anything medical, automotive, or safety-critical,
  state on screen and in the paper that the simulator is educational and not
  for clinical or operational decisions.

## 8. Internal training simulators

When the goal is training on a specific unit:

- Authorization in writing, kept with the profile.
- Real tags, ranges and alarm limits. The audience must see their own unit.
- Parameters fitted to plant data, with a validation section in the record.
- Scenarios from the unit's actual upset history and procedures, written with
  the operators.
- An on-screen statement of validation range.
- Access control and hosting per company policy. The app, its records and its
  data exports are confidential.
- No paper, or an internal report in the paper's structure. A public paper
  would need a separate synthetic model.
- A review by operations before use, recorded.

## 9. Scaling up

Beyond a handful of apps:

- **A catalog** with categories, keywords and difficulty, generated from the
  specs.
- **Shared helpers move to the core** once three apps need them (analyzers,
  bias updates, a QP solver, an estimator), each with tests.
- **A batch gate** that runs every app's suite and compares every
  fingerprint, run before any shared change is accepted.
- **Rounds of six to twelve apps** by theme, each with its plan and report.
- **A standing truth audit**: any app touched again is audited again.
- **Periodic consistency rounds**: re-measure every paper against the current
  app, recapture screenshots, and correct drift.
- **Derived products**: quizzes, lecture slides and course text draw their
  numbers from the same benchmark files, by script.

## 10. First-week plan

| Day | Work | Result |
| --- | --- | --- |
| 1 | Profile, owner questions, source register, deny list | Mode and boundary fixed |
| 2 | Read the pack, fill the plant-data sheet, list expert questions | Structured data with provenance |
| 2 | Candidate table, choose one S or M app, write the spec | Agreed spec |
| 3 | Platform check (starter kit or mapping), model spike, vertical slice | Lesson proven in numbers |
| 4 | Controllers, scene, scenarios with measured text, tests, gate | Stage A done |
| 5 | Three reviews, fixes, locked baseline | Stages B to D done |
| 6 | Paper draft with measured results, verified references | Stage E draft |
| 7 | Self-review, final gate, report, list for the owner | First app and paper closed, method calibrated |

After that, plan the round with real effort numbers.
