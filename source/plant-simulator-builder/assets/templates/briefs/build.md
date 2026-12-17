# Stage A brief: build `{{APP_ID}}`

You are building one simulator app from its specification. You have no
memory of earlier work on this project. Everything you need is in the files
named here.

## Goal

A complete app `apps/{{APP_ID}}/` that meets the app contract, shows the
lesson in its spec, passes the gate, and has a build record.

## Read first, in this order

1. `output/{{ROUND}}/ROUND.md` (rules, commands, folders)
2. `specs/{{APP_ID}}.md` (what to build)
3. Skill references: `modeling.md`, `control.md`, `app-contract.md`,
   `scenarios-and-learning.md`, `interface-and-graphics.md`, `pitfalls.md`
4. The example app `apps/tank-heater/` in full, as the pattern to follow

You do not have and do not need the source documents. Do not ask for them.

## Method

1. **Model spike.** Write `src/model.js` and `checks/measure.mjs`. Print the
   steady state, the open-loop step (gain, time to 63 %, dead time), each
   disturbance response, and the numbers that show the lesson. Compare with
   the spec's hand estimates.
   **If the lesson does not appear at plausible parameters, stop and report.**
   Do not adjust the plant until it appears.
2. **Vertical slice.** Instruments, one loop, a minimal scene, one scenario,
   running in the shell.
3. **Controllers.** All loops and modes, tracking, anti-windup, feedforward
   or other structures, with the controller's own nominal model.
4. **Scene.** Full drawing, animation tied to model quantities, badges,
   status.
5. **Scenarios.** Eight or more and the challenge, in the arc of the spec.
   Write each text with placeholders, extend `measure.mjs`, then fill in
   measured numbers.
6. **Content.** Model dialog, guides, instructions.
7. **Tests.** App tests per the spec's check list, including the truth
   boundary, each protection, the infeasible case, and the challenge's
   fail, pass and necessity tests.
8. **Gate and record.**

## Rules

- `derivatives` is pure. Hard events go in `postStep`.
- SI storage. Units in every exported column name.
- The controller reads only the measurement packet, the learner's settings,
  and its nominal model.
- PID is the shared velocity-form PID. It tracks in manual.
- All randomness from the engine's seeded generator.
- Every number in prose is printed by `measure.mjs`. Spec numbers are
  proposals.
- The challenge fails as shipped and passes as suggested, and each part of
  the suggestion is necessary.
- One honestly infeasible case, infeasible by a clear margin.
- Theme tokens only in the scene. No names, tags or layouts from any company
  source. Generic labels.
- The project's house style applies to all learner-visible text.

## Write scope

May write: `apps/{{APP_ID}}/**`, `output/{{ROUND}}/{{APP_ID}}/**`, your rows
in `QUEUE.md`, entries in `DECISIONS.md` and `NEEDS-DECISION.md`.
Must not write: `framework/**`, `tests/**`, other apps, other records. If the
shared platform seems wrong, record it in your report with a minimal
reproduction.

## Gate

Run every command in `ROUND.md` section 6. All must pass. Save the
fingerprint baseline as `output/{{ROUND}}/{{APP_ID}}/baseline-A.json`.

## Record

Fill `output/{{ROUND}}/{{APP_ID}}/BUILD.md` from `records/BUILD.md`. Paste
tool outputs. Update the spec's section 19 with as-built departures.

## Report back

- Verdict: pass / fail / stopped at spike.
- Check counts and sweep result.
- Departures from the spec, with reasons.
- Decisions logged (numbers) and owner questions raised.
- What the reviewers should look at hardest.
