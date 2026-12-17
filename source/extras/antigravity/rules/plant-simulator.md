# Plant simulator guardrails

These rules apply to all work on simulator apps and their papers in this
workspace.

- Company source documents are confidential. Nothing from them (names, tags,
  drawing numbers, values, text, layouts) is written into the workspace
  deliverables. Never search the web for a phrase or tag taken from them.
- The controller code reads only the measurement packet, the learner's
  settings and its own nominal model. It never reads plant state or plant
  parameters.
- Every number in learner-visible text or a paper comes from the app's
  measurement script. After any behavior change, re-measure and correct.
- Do not weaken or delete a check to make it pass.
- Do not edit the shared platform (`framework/`, `tests/`) while working on
  one app. Record the problem instead.
- The paper stage does not edit the app. It appends defects to
  `apps/<id>/change.md`.
- Stay inside the write scope in the stage brief. Do not revert or overwrite
  work you did not make.
- Outside requests carry no personal data. Reference lookups use the client
  name `paper-reference-check/1.0` and no e-mail address.
- Update `QUEUE.md` when a stage starts and when it ends.
