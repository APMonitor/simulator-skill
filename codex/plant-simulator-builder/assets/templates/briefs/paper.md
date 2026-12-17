# Stage E brief: paper for `{{APP_ID}}`

You are writing an independent technical article about the control problem
that the app `{{APP_ID}}` simulates. You did not build the app and you may
not edit it. You have no memory of earlier work.

## Goal

`papers/{{APP_ID}}/main.pdf`: 8 to 14 pages, with a drawn schematic, the
model, the controller as implemented, measured results, limitations, and 12
to 18 verified references. Plus `NOTES.md` and `REVIEW.md`.

## Read first

1. `output/{{ROUND}}/ROUND.md`
2. Skill reference `paper.md` in full, then `pitfalls.md` section 8
3. `specs/{{APP_ID}}.md` and `output/{{ROUND}}/{{APP_ID}}/TECHNICAL.md`
4. The app source in full. The paper describes the code as it is.
5. The paper template: `main.tex`, `simpaper.sty`, `refs.bib`
6. Do not read sibling papers. Yours must be independent.

## Method

1. Run the app's gate and compare fingerprints with `baseline-locked.json`.
   If either fails, stop and report.
2. Run `checks/measure.mjs`. For quantities the paper needs that it does not
   print, write your own script in the paper folder that imports the app and
   measures them. Do not edit the app's script.
3. Start `NOTES.md`. Log every measurement with its command.
4. Literature: find sources specific to this process, this control problem
   and the methods used. Verify every entry with
   `scripts/verify_refs.py`. Drop what cannot be confirmed.
5. Draw Figure 1 in TikZ with the style file's styles.
6. Capture the screenshot by script at a named case and time. Log the
   recipe.
7. Write in the structure of `paper.md` section 4. Check the controller
   section against `controller.js` line by line.
8. Build in a scratch copy. Read the PDF.
9. Run the claims ledger, prose lint, n-gram scan (against other papers and
   the declared boilerplate), and leak scan on the paper folder.
10. Write `REVIEW.md` as a critical referee. Resolve every major concern.
11. Run the paper gate in `paper.md` section 15.

## Rules

- **You do not edit the app.** Defects go in `apps/{{APP_ID}}/change.md`
  (append only) in the standard form with a Paper impact line. If a defect
  makes a result untrustworthy, leave that result out, say why in
  `NOTES.md`, and report it.
- Every number is measured on the locked version, with its window and
  conditions.
- Keep the plant model, the controller's model and the identified model
  apart.
- No claim about any real plant. In public mode the model is described as
  synthetic and illustrative.
- Report negative results.
- References are verified, never recalled. Lookups use the generic client
  name and carry no e-mail address or personal identifier.
- The author block stays as placeholders for the owner.
- House style per the profile. Nothing from the deny list.
- Build only in your paper folder or a scratch copy.

## Write scope

May write: `papers/{{APP_ID}}/**`, append to `apps/{{APP_ID}}/change.md`,
your queue cell, decision files.
Must not write: anything else under `apps/`, `framework/**`, `tests/**`,
other papers.

## Report back

Verdict, page and reference counts, the main measured results, defects
logged in `change.md` with their paper impact, references dropped and why,
anything in the paper that depends on an open decision.
