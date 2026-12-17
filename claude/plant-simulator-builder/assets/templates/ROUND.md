# Round plan: `<round name>`

Written once at the start. Changes only by a decision logged in
`DECISIONS.md`. Every stage brief tells its reader to read this file first.

## 1. Goal

`<What this round delivers, for whom, in two or three sentences.>`

## 2. Apps

| Order | Id | Title | Lesson | Scope | Spec |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | S or M first | `specs/<id>.md` |

## 3. Folders

| What | Where |
| --- | --- |
| Apps | `apps/<id>/` |
| Shared platform (read-only during the round) | `framework/`, `tests/` |
| Papers | `papers/<id>/` |
| Round records | `output/<round>/` |
| Source documents and deny list | `<secure path, never copied>` |
| Scratch | `<scratch path>` |

## 4. Stages

| Stage | Brief | Record | Done by |
| --- | --- | --- | --- |
| A. Build | `briefs/build.md` | `<id>/BUILD.md` | builder |
| B. Usability review | `briefs/usability.md` | `<id>/USABILITY.md` | not the builder |
| C. Graphics review | `briefs/graphics.md` | `<id>/GRAPHICS.md` | not B's reviewer |
| D. Technical review | `briefs/technical.md` | `<id>/TECHNICAL.md` | not the builder |
| E. Paper | `briefs/paper.md` | `papers/<id>/NOTES.md`, `REVIEW.md` | not the builder, cannot edit the app |

A stage starts only when the previous stage's record says pass.

## 5. Rules for every stage

1. Read this file, the app's spec, and your brief before anything else.
2. Stay inside your write scope (brief). Never edit the shared platform.
3. Plan numbers are proposals. Measure, and correct the text.
4. Every number in prose comes from `checks/measure.mjs`.
5. Rerun the gate after every change. Paste outputs into your record.
6. Decide what you can, log it in `DECISIONS.md` with the reason. Send only
   owner-level questions to `NEEDS-DECISION.md`, with a recommendation, and
   keep working.
7. Nothing from the deny list, no source text, no personal data in any
   outside request.
8. Do not revert or overwrite work you did not make. Report it.
9. Update `QUEUE.md` when you start and when you finish.
10. Report failures as failures.

## 6. Tools and commands

```
node tests/run.mjs <id>                         # ends: all N checks passed
node tests/loadpath.mjs <id>                    # ends: all N scenarios load the same way on every path
node tests/runs.mjs <id> --save output/<round>/<id>/baseline.json
node tests/runs.mjs <id> --compare output/<round>/<id>/baseline.json
node tests/sweep.mjs <id> 30
node apps/<id>/checks/measure.mjs --write
PLAYWRIGHT=<path> CHROME=<path> node tests/browser.mjs <id> --shots output/<round>/<id>/shots
python3 <skill>/scripts/leak_scan.py --deny <secure>/deny.txt --allow allow.txt apps/<id> papers/<id>
python3 <skill>/scripts/prose_lint.py --js apps/<id>/src
python3 <skill>/scripts/claims.py apps/<id>/src --benchmark apps/<id>/checks/benchmark.json
```

## 7. The gate

`<Copy the gate from SKILL.md and add project-specific lines.>`

## 8. Behavior lock

Behavior is locked at the end of stage D. After a paper is measured, only
byte-identical changes are made without the owner. Run-moving fixes go to
`NEEDS-DECISION.md` with their paper impact.

## 9. Concurrency

`<One stage at a time / up to N apps in parallel, never two stages of one app.>`

## 10. Closing

When every app has passed stage E: final sweep on all apps, final gate table,
`final/REPORT.md`.
