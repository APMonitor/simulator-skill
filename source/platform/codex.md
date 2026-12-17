
## Platform notes: Codex

- **Fresh reviewers.** Run each stage (build, the three reviews, the paper)
  in its own task or thread started from its brief in
  `assets/templates/briefs/`, so the reviewer does not inherit the builder's
  context. Where subagents are available, use one per stage. Otherwise start
  a new session per stage and pass only the brief, the spec and the app.
- **Project instructions.** Add the short block from `AGENTS-snippet.md`
  (shipped beside this skill) to the repository's `AGENTS.md`, so every
  session knows the round folder, the gate commands and the write scopes.
- **Sandbox.** The gate needs Node and Python. Reference verification needs
  network access to the bibliographic registry only. Nothing else in the
  method needs the network.
- **Looking at the app.** `tests/browser.mjs` and `tests/shot.mjs` need
  Playwright and a Chromium-family browser. Read the saved screenshots as
  images. Without a browser, mark interface checks as manual.
- **Long work.** Keep `QUEUE.md` current. Resume by reading `ROUND.md` and
  `QUEUE.md`.
