# The technical paper

How to write the companion article. The template is `assets/paper/main.tex`
with `simpaper.sty`. Working files come from `assets/templates/paper/`.

## Contents

1. What the paper is
2. Who writes it and what they may touch
3. Before writing
4. Structure
5. Three models, kept apart
6. Figures
7. Tables
8. Measured results
9. References
10. Style
11. Independence
12. Working files: NOTES, REVIEW, change
13. Build
14. Revision after an app change
15. Paper gate

## 1. What the paper is

An independent scholarly article about a control problem, which uses the app
as its experimental apparatus. It is not a user guide and not an
advertisement. A reader who never opens the app should learn the process, the
model, the control design and what the experiments show. A reader who does
open it should be able to reproduce every number.

Target: 8 to 14 pages in a two-column article format, 12 to 18 references.

In public mode the paper describes the synthetic model and says so. It does
not describe the source plant, name the company, or cite internal documents.

## 2. Who writes it and what they may touch

The paper is written by someone other than the builder, after the technical
review has locked the app's behavior. **The paper writer does not edit the
app.** Writing the paper is the most careful reading the app will ever get,
and it finds defects. Those go in the app's `change.md` in the standard form
with a "Paper impact" line. The owner or a fix stage decides. This rule keeps
the paper's measurements tied to a fixed app, and stops a writer from
adjusting the apparatus to suit the story.

## 3. Before writing

1. Run the app's gate. If it fails, stop and report.
2. Save or confirm the fingerprint baseline.
3. Run `checks/measure.mjs`. Add any quantity the paper will need (do this in
   a scratch copy if the writer may not edit the app, and note it).
4. Read the model, controller and scenario source in full. The paper
   describes the code as it is, not the spec as it was.
5. Search the literature for the process, the control problem, and the method.
   Collect candidate references with DOIs.
6. Start `NOTES.md` from the template: the verification checklist, the
   measurement log, the figure recipes.

## 4. Structure

| Section | Content |
| --- | --- |
| Title | The control problem and the process. Not the app's name alone. |
| Abstract | 150 to 200 words. Problem, model, controller, the main measured results with numbers, and what the work is for. No citations. |
| 1. Introduction | The industrial problem and why it is hard, a short history of how it has been handled with citations specific to this process, the gap, and the last paragraph: "The purpose of this paper is to" followed by a roadmap of the sections. |
| 2. Process description | The equipment and its duty. **Figure 1**: a schematic drawn for the paper showing equipment, streams, instruments and loops. |
| 3. Model | Variable table (symbol, meaning, unit). Balances as numbered equations. Constitutive relations. Parameter table with values, units and source or basis. Numbered assumptions. Steady state and linearization at the design point. |
| 4. Measurement and actuation | Instruments: delay, lag, noise, range. Actuator: lag, limits. The truth and measurement boundary. |
| 5. Control | The controller **as implemented**: algorithm form, equations, anti-windup, modes, tracking, feedforward law, estimator or MPC formulation with every weight and limit, sample time. Tuning and how it was obtained. |
| 6. Simulation study | Scenario table (case, what changes, when, what it tests). Timing and numerical method. Metrics with their windows. |
| 7. Results | Measured results table. A full-width screenshot of the app at a named case and instant. Trend figures where a number alone does not carry the point. Discussion tied to each result. Include the infeasible case and any negative result. |
| 8. Limitations | What the model omits, where it is not valid, what was not validated. Robustness boundaries from the sweep. |
| 9. Conclusion | What was shown, with the key numbers, and what follows. No new material. |
| Availability | Where the app and data are, the license, the model version string. |
| References | |

## 5. Three models, kept apart

A simulator paper involves three models, and confusing them is the most
common technical error in drafts:

1. **The plant model**: the nonlinear equations the simulator integrates.
   This is "the process" for the purposes of the study.
2. **The controller's model**: what the feedforward, estimator or MPC
   believes. Usually a simplification or linearization with nominal
   parameters. State exactly how it differs.
3. **The identification model**: what a step test on the plant model yields
   (gain, time constant, dead time) and what tuning was based on.

Use distinct symbols or subscripts. When a result depends on mismatch between
them, say which mismatch.

And one thing that is not a model: the real plant. The paper never claims
agreement with a real plant unless validation data is presented.

## 6. Figures

- **Figure 1 is a schematic drawn for the paper** in TikZ (or the project's
  vector tool), using the style file's equipment, stream and instrument
  styles. It is not a screenshot and not a copy of any source drawing.
- **One full-width screenshot** of the app, captured by the recipe in
  `interface-and-graphics.md`. The caption names the case, the settings and
  the time, and the recipe is in `NOTES.md`.
- **Trend figures** are plotted from the app's CSV export of the named run,
  not redrawn by hand. Axes have units. Setpoint, measurement and output use
  the same line styles in every figure.
- Every figure is cited in the text before it appears, and the text says
  what to see in it.
- Captions are self-contained: a reader looking only at the figure
  understands what is shown and under what conditions.
- Check in the built PDF that no label overlaps, no text is below about 7
  pt, and the figure reads in grayscale.

## 7. Tables

Standard set: variables, parameters, scenarios, results. Three horizontal
rules, no vertical rules. Units in the header row. Numbers aligned on the
decimal point, with the same number of digits in a column. Every table is
cited in the text.

The parameter table's "basis" column is where the public-mode statement
lives: "illustrative", "typical, [ref]", "from energy balance".

## 8. Measured results

- **Every number is measured from the app**, by a command recorded in
  `NOTES.md`, on the fingerprinted version.
- **An integral metric needs its window.** "IAE of 240 °C·s over 0 to 600 s."
  Without the window the number cannot be reproduced or compared.
- **State the conditions**: scenario, seed, settings, model version.
- **Precision matches the measurement.** Do not print five digits from a
  noisy run. Do not round away the difference being discussed.
- **Comparisons** follow the fair-comparison rules in `control.md`, and the
  text states them.
- **Report what happened.** If the advanced controller did not beat the
  simple one in a case, the table shows it and the discussion explains it. A
  negative result is a result. Do not select cases after seeing outcomes.
- **Sweep results** (how many seeds pass) support any robustness claim.
- Run `scripts/claims.py main.tex --benchmark <app>/checks/benchmark.json`
  and resolve every unmeasured number.

## 9. References

- 12 to 18, specific to this process and method: the original papers for the
  method, a standard text for the unit operation, recent work on this control
  problem, and the benchmark if one exists. Not a generic list reused across
  papers.
- **Verify every entry field by field** against the registry record:
  authors, title, venue, year, volume, pages, DOI.
  `python3 scripts/verify_refs.py refs.bib` does this through Crossref.
- **An entry that cannot be confirmed is dropped**, along with the sentence
  that needed it, or the sentence is rewritten to stand without it. Never
  cite from memory. Never invent a DOI.
- Books, standards and reports without a DOI are confirmed against the
  publisher's or standards body's page by hand, and noted in `NOTES.md`.
- Registry records for some older journals carry a successor journal's name.
  Record such a mismatch in `NOTES.md` and keep the name the article was
  published under.
- **Read what is cited**, at least the abstract and the part relied on. The
  sentence in the paper must be supported by the source.
- **Privacy.** Reference lookups send bibliographic data only, under a
  generic client name. No e-mail address, author identity or project name in
  any request. Do not use services that require an e-mail parameter.

## 10. Style

Set in the project profile and enforced by `scripts/prose_lint.py`. The
defaults the method was developed under:

- Third person or passive where natural. No first person.
- Past tense for what was done and measured, present for what the model is.
- No em dashes and no semicolons. Two sentences are clearer.
- One spelling variant throughout.
- No filler and no hype: no "very", "clearly", "novel", "state-of-the-art". <!-- lint-ok -->
- Define every symbol at first use, and keep it. One symbol, one meaning.
- Units by the SI conventions: a space between number and unit, upright
  units, italic variables. Use the template's `\unit` and `\qty` macros.
- Equations are part of sentences and are punctuated.
- Paragraphs open with their point.

## 11. Independence

Each paper is written from scratch. Papers in a series share a template and a
platform description, and the temptation is to share paragraphs.

- Describe the platform in this paper's own words, briefly, in the context of
  this study.
- Run `python3 scripts/ngram.py main.tex <other papers> <source text>`.
  Zero shared eight-word runs, apart from a declared boilerplate file
  (license line, availability statement).
- The introduction's history is specific to this process. If it could be
  moved to a sibling paper unchanged, it is too generic.
- Nothing is paraphrased sentence by sentence from the company documents or
  from a reference.

## 12. Working files

Kept beside `main.tex`:

- **`NOTES.md`**: the verification checklist, the measurement log (quantity,
  value, command, date, model version), figure recipes, reference checks,
  and decisions made while writing.
- **`REVIEW.md`**: a self-referee report written after the draft is complete,
  in the voice of a critical reviewer. Summary, major concerns, minor
  concerns, checks performed, and the response to each concern. Every major
  concern is resolved in the text before the gate.
- **`change.md`** (in the app's folder): defects found in the app while
  writing, in the standard form.

## 13. Build

- Build with a standard engine (`pdflatex` with `latexmk`, or `tectonic`).
  The template depends only on widely available packages.
- **Build in a scratch copy** when several papers are built in parallel or
  when the build tree is shared, then copy the PDF back. Parallel builds in
  one folder corrupt auxiliary files.
- The log has no undefined references or citations, no overfull boxes wider
  than a few points, and no missing characters.
- Open the PDF and read it. Check every figure and table on the page.

## 14. Revision after an app change

When an approved fix moves a run:

1. Save a new fingerprint baseline and rerun `measure.mjs`.
2. Diff the old and new `benchmark.json`. Every changed value is a place the
   paper may be wrong.
3. Update tables, then figures (recapture by recipe), then prose. Search the
   text for each old value.
4. Re-read the discussion. A conclusion may no longer hold.
5. Rerun the claims ledger and the build. Log the revision in `NOTES.md`.

## 15. Paper gate

- [ ] Builds clean. PDF read end to end.
- [ ] Abstract 150 to 200 words with the main numbers.
- [ ] Introduction ends with the purpose sentence and a roadmap.
- [ ] Figure 1 is a drawn schematic. One screenshot with a recipe.
- [ ] Variable, parameter, scenario and results tables present and cited.
- [ ] Controller described as implemented, checked against the code.
- [ ] Plant, controller and identification models distinguished.
- [ ] Every number measured and logged. Windows stated. Claims ledger clean.
- [ ] Limitations section states omissions and validation status.
- [ ] Every reference verified. None unresolved.
- [ ] Prose lint clean. N-gram scan at zero.
- [ ] Leak scan clean on the paper folder, including figures and file names.
- [ ] `REVIEW.md` has no open major concern.
- [ ] Author block filled by the owner, not guessed.
