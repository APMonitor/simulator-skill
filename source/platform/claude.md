
## Platform notes: Claude

- **Fresh reviewers.** Run each stage (build, the three reviews, the paper)
  as a separate subagent started from its brief in `assets/templates/briefs/`.
  Give the subagent the brief, the spec and the app. Do not give it the
  previous stage's conclusions. Run one stage at a time unless the user asks
  for more.
- **Write scopes.** State the stage's write scope in the subagent prompt. A
  subagent that reports it could not edit a file outside its scope has
  behaved correctly: log the defect in `change.md` and decide.
- **Looking at the app.** Use the browser or preview tools when present to
  open the app and read screenshots. `tests/browser.mjs` and `tests/shot.mjs`
  need Playwright. Without either, mark interface checks as manual.
- **Long work.** Keep `QUEUE.md` current so the work survives context
  compaction and new sessions. Resume by reading `ROUND.md` and `QUEUE.md`.
- **Reference files** are loaded on demand. Read the one for the current
  phase, in full, before starting that phase.
