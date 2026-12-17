<!-- Paste into the repository's AGENTS.md and fill the placeholders. -->

## Simulator rounds

This repository builds process-control simulator apps and companion papers
with the `plant-simulator-builder` skill.

- Round plan and live state: `output/<round>/ROUND.md`, `output/<round>/QUEUE.md`.
  Read both before any work. Update the queue when a stage starts and ends.
- Stages: build, usability review, graphics review, technical review, paper.
  Each stage has a brief in `output/<round>/briefs/` and is done in a fresh
  session that did not do the previous stage.
- Write scopes are in each brief. Never edit `framework/` or `tests/` during
  a round. The paper stage never edits an app: it appends to
  `apps/<id>/change.md`.
- Gate commands (all must pass before reporting a stage done):
  - `node tests/run.mjs <id>`
  - `node tests/loadpath.mjs <id>`
  - `node tests/runs.mjs <id> --compare output/<round>/<id>/<baseline>.json`
  - `node tests/sweep.mjs <id> 30`
  - `python3 <skill>/scripts/leak_scan.py --deny <secure>/deny.txt --allow allow.txt apps/<id>`
  - `python3 <skill>/scripts/claims.py apps/<id>/src --benchmark apps/<id>/checks/benchmark.json`
- Every number in learner-visible text or a paper is printed by
  `apps/<id>/checks/measure.mjs`. Re-measure after any behavior change.
- Source documents are confidential and live outside this repository. Nothing
  from them (names, tags, values, text, drawings) appears here.
- Outside requests carry no personal data. Reference lookups use the client
  name `paper-reference-check/1.0`.
- Decide what you can and log it in `output/<round>/DECISIONS.md`. Put
  owner-only questions in `NEEDS-DECISION.md` with a recommendation and keep
  working.
