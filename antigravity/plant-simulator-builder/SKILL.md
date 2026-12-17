---
name: plant-simulator-builder
description: Turn a company's technical documents (P&IDs, PFDs, process descriptions, control narratives, operator manuals, datasheets, alarm lists, training material) into an interactive browser process-control simulator and a companion technical paper. Use when asked to build a process, plant, equipment or control-loop simulator, an operator-training or teaching app, a digital practice rig, or a paper that documents one. Also use when asked to plan a round of several simulators, to review or audit an existing simulator for technical accuracy, to check that a simulator leaks no confidential plant data, or to port this build method to a new platform or company. Covers document intake and confidentiality, model derivation, PID, estimation and MPC layers, scenario and lesson design, interface rules, verification gates, independent reviews, the LaTeX paper, and multi-agent orchestration.
---

# Plant simulator builder

This skill turns a pack of plant documents into two deliverables:

1. **A simulator app.** A browser application with a first-principles dynamic
   model, realistic instruments, working controllers, a live process drawing,
   trends, a scorecard, and eight or more guided scenarios plus a challenge.
2. **A technical paper.** An independent scholarly article that states the
   model, the controller as implemented, and measured results from the app.

The method was developed over several hundred simulators and papers. Its core
is a short list of disciplines that are easy to state and easy to skip. Skipping
them is what makes a simulator wrong in ways nobody notices until a student or
an operator does.

## The eight disciplines

1. **Decide the content boundary before reading for content.** Know whether
   the result is public or internal, and what may leave the document pack.
   In public mode, redraw everything and use a synthetic parameter set.
   Rescaling real numbers is not anonymizing.
2. **Every item traces to a source or is marked as an assumption.** Keep a
   source register and a plant-data sheet. Gaps become questions for a subject
   matter expert, not silent guesses.
3. **Model spike first.** Prove the open-loop physics in a ten-line script
   before any interface exists. If the lesson does not appear at plausible
   parameters, stop and report. Do not tune the plant until the lesson appears.
4. **Truth and measurement stay apart.** The controller sees only what an
   instrument reports. A change to a plant parameter must reach the controller
   only through a measurement.
5. **Every number in prose is a claim about the model.** A measurement script
   produces it, or it does not appear. Every scenario is a claim that the
   learner can see the lesson, so run it and look.
6. **The challenge must fail as shipped and pass as suggested.** Both, over a
   sweep of noise seeds and at half the time step. Each part of the suggested
   answer must be necessary.
7. **The builder does not review their own work.** Usability, graphics, and
   technical accuracy are each reviewed by someone who did not build the app.
   The paper is written by someone who cannot edit the app.
8. **After the paper, runs do not move.** Fingerprint every scenario. A fix
   that changes a fingerprint after the paper is measured goes to the owner.

## Workflow

Work through the phases in order. Each phase names the reference to read
before starting it and the artifact that closes it. Read a reference when you
reach its phase, not all at once.

| Phase | Do | Read first | Closes with |
| --- | --- | --- | --- |
| 0. Profile | Fix platform, house style, authorship, public or internal mode, who the owner is | `references/intake-and-confidentiality.md` | `PROFILE.md` from `assets/templates/project-profile.md` |
| 1. Intake | Register every document, set the content boundary, build the deny list | `references/intake-and-confidentiality.md` | `SOURCES.md`, `deny.txt` kept outside the deliverable tree |
| 2. Extraction | Read the drawings and manuals into a structured plant-data sheet | `references/reading-plant-documents.md` | `PLANT-DATA.md`, open questions list |
| 3. Selection | Choose app-sized problems, one lesson each | `references/app-specification.md` | candidate table agreed with the owner |
| 4. Specification | Write the per-app spec | `references/app-specification.md` | `SPEC.md` per app |
| 5. Build | Spike, model, instruments, controllers, scene, scenarios, text, checks | `references/modeling.md`, `references/control.md`, `references/app-contract.md`, `references/scenarios-and-learning.md`, `references/interface-and-graphics.md` | app, `BUILD.md`, gate passes |
| 6. Verify | Contract suite, load paths, fingerprints, seed sweep, browser, leak scan, claims ledger | `references/verification.md` | gate output saved in the build record |
| 7. Review | Usability, graphics, technical accuracy, each by a different reviewer | `references/reviews.md` | three review records, defects fixed or logged |
| 8. Paper | Independent article with measured results | `references/paper.md` | `main.pdf`, `NOTES.md`, `REVIEW.md`, `change.md` |
| 9. Close | Final sweep, report, decisions for the owner | `references/orchestration.md` | `REPORT.md` |

For more than one app, or when subagents are available, read
`references/orchestration.md` before phase 5. It covers the queue, the stage
briefs, write scopes, and the decision log. Read `references/pitfalls.md`
before the first build and again before the first review. Read
`references/porting.md` when the project has its own simulator platform or
when adapting the method to a new company.

## Starting points by request

- **"Here are our documents, build a simulator."** Start at phase 0. Do not
  open the documents for content until the profile says what mode applies.
- **"Build a simulator of X"** with no documents. Phases 0, 3 to 9. Use public
  literature as the source family and say so in the model dialog.
- **"Write the paper for this app."** Phase 8 only. First run the app's
  checks and measurement script. The paper writer does not edit the app.
- **"Review this simulator."** Phase 7 with `references/reviews.md` and
  `references/pitfalls.md`. Report defects in the `change.md` format.
- **"Plan a round of N apps."** Phases 0 to 4 for all, then
  `references/orchestration.md`.
- **"Set this method up on our platform."** `references/porting.md`.

## What ships with this skill

```
references/        fourteen guides, one per phase or concern
assets/templates/  profile, source register, plant-data sheet, app spec,
                   round, queue, stage briefs, records, change log, paper notes,
                   referee review, decisions, final report
assets/paper/      LaTeX article template, style file, sample bibliography
assets/starter/    runnable reference platform and one complete example app
scripts/           leak_scan.py  prose_lint.py  ngram.py  verify_refs.py  claims.py
```

`assets/starter` is a dependency-free implementation of the app contract:
simulation engine, velocity-form PID, historian, metrics, a shared interface
shell, a test suite, and a worked example (`apps/tank-heater`). When the
project has no platform, copy it and build on it. When the project has one,
treat it as the executable definition of the contract. See its `README.md`.

Script usage, all standard-library Python 3:

```
python3 scripts/leak_scan.py --deny deny.txt --allow allow.txt <app dir> <paper dir>
python3 scripts/prose_lint.py --js <app src dir> <paper>/main.tex
python3 scripts/claims.py <app src dir> --benchmark <app>/checks/benchmark.json
python3 scripts/ngram.py <paper>/main.tex <other papers dir> <extracted source text dir>
python3 scripts/verify_refs.py <paper>/refs.bib
```

## The gate

An app is not done until every line below holds. Paste the outputs into the
build record. Do not summarize them.

- Contract suite passes, including the app's own tests.
- Every scenario gives the same run when loaded first, selected from the
  menu, and after Reset.
- Scenario fingerprints are saved, and a second run reproduces them.
- The challenge fails as shipped and passes as suggested on every seed of the
  sweep, at the native step and at half step. Any seed that does not is a
  documented robustness boundary, with the reason.
- Browser check passes at every viewport in light and dark, with no console
  errors.
- Leak scan shows no deny-list hit. Every pattern warning is explained.
- Claims ledger has no unmeasured number that is not a listed constant.
- Prose lint is clean under the project's house style.

A paper is not done until it builds with no undefined reference or citation,
every bibliography entry is confirmed, the n-gram scan against sibling papers
and source text is at zero, every reported number appears in `NOTES.md` with
the command that produced it, and the self-review in `REVIEW.md` has no open
major item.

## Working rules

- **Ask the owner only what only the owner can answer.** Authorization, the
  public or internal mode, the audience, and anything architectural. Decide
  everything else, and log the decision with its reason in `DECISIONS.md`.
- **Plan numbers are proposals.** A spec may say "settles in about five
  minutes". The app says what it measures. When they differ, the text changes,
  unless the lesson is lost, in which case the spec changes and the decision is
  logged.
- **Report failures as failures.** One honestly infeasible case per app is a
  feature. A negative result in a paper is a result.
- **Never paste source text.** Read, close the document, write from the
  plant-data sheet. The n-gram scan checks this.
- **Send nothing personal to outside services.** Reference lookups carry
  bibliographic data and a generic client name only.
- **State the simulator's limits where the user will see them.** The model
  dialog lists assumptions. The paper has a limitations section. A training
  simulator that has not been validated against plant data says so on screen.

## Platform notes: Antigravity

- **Fresh reviewers.** Use the Agent Manager to run each stage (build, the
  three reviews, the paper) as its own agent conversation started from its
  brief in `assets/templates/briefs/`. Do not continue a review in the
  builder's conversation.
- **Artifacts.** Treat the spec, the build record, each review record and the
  final report as the artifacts a person reviews. Keep them as files in the
  round folder, not only as conversation artifacts, so later stages can read
  them.
- **Looking at the app.** Use the browser agent to open the app at the audit
  viewports, in light and dark, and to capture screenshots and recordings.
  `tests/browser.mjs` and `tests/shot.mjs` give the same checks from the
  terminal when Playwright is installed.
- **Workflow and rule.** The files `workflows/build-plant-simulator.md` and
  `rules/plant-simulator.md` shipped beside this skill give a slash-command
  entry point and always-on guardrails. Install them with the skill.
- **Terminal policy.** The gate runs Node and Python scripts from the
  workspace. Reference verification needs network access to the
  bibliographic registry only.
- **Long work.** Keep `QUEUE.md` current. Resume by reading `ROUND.md` and
  `QUEUE.md`.
