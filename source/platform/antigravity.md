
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
