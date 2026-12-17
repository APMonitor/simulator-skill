# Orchestration

How to run the work as stages, with a queue, briefs, records and a decision
log. Use this for any round of more than one app, and whenever subagents or
several people share the work. Templates are in `assets/templates`.

## Contents

1. The round
2. Stages
3. The queue
4. Briefs
5. Write scopes
6. Concurrency
7. Decisions
8. Records
9. Resuming after an interruption
10. Shared platform changes
11. The final report
12. Adapting to the agent platform

## 1. The round

A round is a set of apps and papers built to one plan. It has a folder of
records (`output/<round>/`) separate from the deliverables:

```
output/<round>/
  ROUND.md            the plan: apps, order, rules, tools, the gate
  QUEUE.md            live state of every app at every stage
  DECISIONS.md        decisions taken, with reasons
  NEEDS-DECISION.md   items only the owner can decide
  briefs/             one brief per stage, shared by all apps
  <app-id>/           BUILD.md, USABILITY.md, GRAPHICS.md, TECHNICAL.md,
                      baseline fingerprints, screenshots
  final/REPORT.md     the closing report
```

`ROUND.md` is written once at the start from the template and changes only by
logged decision. It lists the apps with their scope class and order, the
stage definitions, the tools and exact commands, the write scopes, and the
rules that apply to every stage.

Order the apps so the first is small (class S or M). The first app through
all five stages exposes problems in the platform, the briefs and the tools at
the lowest cost. Fix those before starting the rest.

## 2. Stages

| Stage | Who | Input | Output | Gate |
| --- | --- | --- | --- | --- |
| A. Build | Builder | Spec | App, `BUILD.md`, baseline | Contract suite, load path, sweep, leak scan |
| B. Usability | Reviewer 1 | App, spec | Fixes, `USABILITY.md` | Gate green, no open major |
| C. Graphics | Reviewer 2 | App, spec | Fixes, `GRAPHICS.md`, screenshots | Browser check, gate green |
| D. Technical | Reviewer 3 | App, spec | Fixes, `TECHNICAL.md`, locked baseline | Full gate, sweep, claims ledger |
| E. Paper | Writer | Locked app | `main.pdf`, `NOTES.md`, `REVIEW.md`, `change.md` | Paper gate |

Each stage is done by someone who did not do the previous one. With agents
this means a **fresh agent per stage**, given the brief, the spec and the app,
and not the previous agent's summary of how good it is.

Stage A follows this internal order, and reports at each step:

1. Model spike and measurement script. **Stop and report if the lesson does
   not appear.**
2. Vertical slice: model, instruments, one loop, a minimal scene, one
   scenario, running in the shell.
3. Remaining controllers and modes.
4. Full scene.
5. All scenarios and the challenge, with measured text.
6. Model dialog, guides, instructions.
7. Tests, gate, baseline, build record.

## 3. The queue

`QUEUE.md` is a table with one row per app and one column per stage. Each
cell is `todo`, `running <who> <start time>`, `done <date>`, `failed`, or
`blocked <reason>`. It is the single source of state. Update it at the start
and end of every stage, in the same step as the work. An orchestrator reads it
to decide what to launch. A resumed session reads it to learn where things
stand.

Below the table keep a dated log: one line per event (stage started, stage
finished with verdict, decision taken, tool changed).

## 4. Briefs

A brief is the complete instruction for one stage, written once per round and
reused for every app. A good brief contains:

- **Goal** of the stage in one paragraph.
- **Read first**: the exact files, in order (round plan, spec, the relevant
  references of this skill, the app).
- **Method**: the steps.
- **Rules**: the disciplines that apply, stated as rules with their reasons.
- **Write scope**: the paths this stage may change, and those it must not.
- **Tools**: exact commands and expected final lines.
- **Record**: the template to fill and where to save it.
- **Gate**: what must hold before reporting done.
- **Report format**: what to send back. Ask for verdict, counts, defects
  fixed and logged, decisions taken, and anything the next stage must know.
- **Privacy and boundary rules**: no confidential terms, no personal data in
  outside requests, generic client name for lookups.

Write the brief so that someone with no memory of the project can do the
stage. That is exactly the position a fresh agent is in. Do not put your
expected findings in a review brief. A reviewer handed a hypothesis tends to
confirm it.

## 5. Write scopes

| Stage | May write | Must not write |
| --- | --- | --- |
| Build | `apps/<id>/**`, its records | Shared platform, other apps |
| Usability | `apps/<id>/src` text, scenarios, controls metadata, its record | Model equations, shared platform |
| Graphics | `apps/<id>/src/scene.js`, app styles, its record | Model, controller, shared shell |
| Technical | `apps/<id>/**`, its record | Shared platform |
| Paper | `papers/<id>/**`, and `apps/<id>/change.md` (append only) | Anything else in the app |

Shared platform files are changed only by the orchestrator or a dedicated
platform stage, one change at a time, with every app's gate rerun. Make
shared files read-only during a round if the environment allows.

Nobody deletes or overwrites another stage's record. Nobody reverts an edit
they did not make without first finding out who made it. Other sessions may
be at work in the same tree.

## 6. Concurrency

- **Default to one stage at a time.** It is slower and it avoids every class
  of collision.
- When running in parallel, parallelize **across apps**, never two stages of
  one app, and never two writers on the same files.
- Limit parallel work to what the reviewer of the results (the orchestrator
  or the owner) can actually check. Two is a comfortable default.
- Paper builds run in scratch copies.
- Long tool runs go in the background. Never fabricate or predict a pending
  stage's result.
- A stage's report is a claim. The orchestrator checks the gate output and
  the record before marking the stage done.

## 7. Decisions

Work stalls when every question waits for the owner. The rule:

- **The owner decides**: authorization and mode, audience, release, anything
  that changes all apps or the platform architecture, and any run-moving fix
  after a paper is measured.
- **The builder, reviewer or orchestrator decides everything else**, takes
  the best option, and logs it in `DECISIONS.md`: date, context, options
  considered, choice, reason, how to reverse it.
- Stage agents send their open questions back with a recommendation. The
  orchestrator resolves them and does not pass them up unless they are the
  owner's kind.
- Owner items go in `NEEDS-DECISION.md` with the question, the options, a
  recommendation, and what was done in the meantime. Work continues on
  everything that does not depend on the answer.

## 8. Records

- **`BUILD.md`**: what was built, the spike's numbers, departures from the
  spec and why, as-built parameter and tuning tables, gate output, the
  baseline file name, known limits.
- **Review records**: see `reviews.md`.
- **`change.md`** per app: defects in the standard form.
- **Paper `NOTES.md` and `REVIEW.md`**: see `paper.md`.

Records hold evidence, not narrative. Outputs are pasted, not summarized.
Dates are absolute.

## 9. Resuming after an interruption

Sessions end, context is lost, agents fail. To resume:

1. Read `ROUND.md`, then `QUEUE.md` and its log.
2. For any cell marked `running`, inspect the app and its record to see how
   far the stage got. Do not assume it finished. Do not assume it did not
   start.
3. Rerun the gate on any app whose state is unclear.
4. Continue from the first incomplete stage.

Because every stage leaves a record and the queue is updated with the work,
nothing needs to be remembered.

## 10. Shared platform changes

A defect in the engine, the PID or the shell affects every app. Handle it as
its own small project:

1. Record the defect and which apps it could move.
2. Save fingerprints for all apps.
3. Make the change. Rerun every app's gate.
4. Compare fingerprints. Each moved run is listed with its app and, if a
   paper exists, its paper impact.
5. Re-measure text and papers for moved runs, or make the fix opt-in so
   existing runs are byte-identical and only new apps use it.

## 11. The final report

`final/REPORT.md` from the template:

- What was built: the apps and papers, with scope and page counts.
- Final gate results for every app, in one table.
- The seed sweep for every challenge, and documented robustness boundaries.
- Departures from the plan.
- Defect counts by status, from the `change.md` files.
- Decisions taken, by reference, and the list awaiting the owner.
- What was not done or not verified, plainly.
- What the owner must do next: review, release, deployment.

State the status truthfully. "Not deployed" and "not committed" are facts the
owner needs.

## 12. Adapting to the agent platform

The method needs four capabilities, however the platform names them:

| Need | Typical mechanism |
| --- | --- |
| A fresh worker with a brief | Subagent, task, background agent, or a new session |
| Shared files | A workspace all workers can read, with scoped writes |
| Running commands | A shell with Node and Python |
| Looking at the app | A browser automation tool or screenshot capability |

Without subagents, do the stages in sequence yourself and enforce
independence by procedure: finish and close the stage, then start the next
from its brief and the files only, as a reviewer who must run everything
again. Without a browser, mark interface checks as manual and ask the owner
or a person to do them. Say so in the record.
