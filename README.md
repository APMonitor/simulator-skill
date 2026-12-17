# Plant simulator builder: an agent skill

A skill that teaches an AI coding agent to turn a company's technical
documents (P&IDs, PFDs, control narratives, operating manuals, datasheets)
into an interactive process-control simulator and a companion technical
paper, with the checks and reviews that make the result trustworthy.

It packages the method developed in this archive so that it can be repeated
on another platform or with another company. It contains no content from this
archive's apps, papers or source material: the reference platform and the
worked example in it were written for the skill, with a synthetic model.

## Layout

```
skill/
  source/                       edit here only
    plant-simulator-builder/    the skill: SKILL.md, references/, assets/, scripts/
    platform/                   notes appended to SKILL.md per platform
    extras/                     small platform-specific files
  claude/                       generated, self-contained, for Claude
  codex/                        generated, for OpenAI Codex (+ AGENTS-snippet.md)
  antigravity/                  generated, for Google Antigravity (+ workflows/, rules/)
  dist/                         one zip per platform
  build.sh                      regenerates claude/, codex/, antigravity/, dist/
  install.sh                    copies a package to where the agent looks for it
```

The three packages share one body. They differ in a short "Platform notes"
section at the end of `SKILL.md` and in the extras: `agents/openai.yaml` and
an `AGENTS.md` snippet for Codex, a workflow and a rule file for Antigravity.

## What is inside the skill

| Part | Content |
| --- | --- |
| `SKILL.md` | Eight disciplines, the ten-phase workflow, the gate, working rules |
| `references/` (14 guides) | Intake and confidentiality, reading plant documents, app specification, modeling, control, the app contract, scenarios and learning design, interface and graphics, verification, reviews, the paper, orchestration, pitfalls, porting |
| `assets/templates/` (19 files) | Project profile, source register, plant-data sheet, app spec, round plan, queue, five stage briefs, build and review records, change log, paper notes and self-review, decisions, final report |
| `assets/paper/` | LaTeX template and style file with a worked example paper and verified sample references |
| `assets/starter/` | A dependency-free reference platform (engine, PID, historian, metrics, interface shell), a complete example app, and the test tools: contract suite, load-path check, fingerprints, seed sweep, browser audit, scripted screenshot |
| `scripts/` | `leak_scan.py`, `prose_lint.py`, `claims.py`, `ngram.py`, `verify_refs.py` |

## Install

Run `./build.sh` after any edit to `source/`. Then:

| Agent | Project install | User install |
| --- | --- | --- |
| Claude Code | `./install.sh claude --project <repo>` puts it in `<repo>/.claude/skills/` | `./install.sh claude --user` puts it in `~/.claude/skills/` |
| Claude apps | Upload `dist/plant-simulator-builder-claude.zip` in the skills section of the settings | |
| OpenAI Codex | `./install.sh codex --project <repo>` puts it in `<repo>/.agents/skills/`. Then paste `codex/AGENTS-snippet.md` into the repository's `AGENTS.md`. | `./install.sh codex --user` puts it in `~/.codex/skills/` |
| Google Antigravity | `./install.sh antigravity --project <repo>` puts it in `<repo>/.agents/skills/` and adds `.agent/workflows/build-plant-simulator.md` and `.agent/rules/plant-simulator.md` | `./install.sh antigravity --user` puts it in `~/.gemini/antigravity/skills/` |

Skill folders have moved between product versions, and the three products'
documents do not always agree with each other. If the agent does not list the
skill after installing, check the product's current documentation and pass
the right folder with `--dest <dir>`. The paths above were taken from the
vendors' documentation in December 2026:

- Claude: the Agent Skills pages of the Claude Code documentation
- Codex: <https://developers.openai.com/codex/skills>
- Antigravity: <https://antigravity.google/docs/skills>

Codex and Antigravity use the same project folder (`.agents/skills`). In a
repository used with both, install either package once. The body is the same.

## Use

Ask the agent for the outcome. For example:

- "Here is our document pack for the feed preheat section. Build a training
  simulator and a paper. The result will be public."
- "Plan a round of six simulators from these P&IDs and the operating manual."
- "Review this simulator for technical accuracy."
- "Write the paper for the app in `apps/<id>`."

The agent starts by filling a project profile and asking the few questions
only the owner can answer: public or internal, the audience, authorization,
authorship. It then works through intake, extraction, specification, build,
verification, three independent reviews, the paper, and a closing report,
leaving a record at every stage.

## Requirements

- Node 18 or newer for the reference platform and its checks.
- Python 3.8 or newer for the scripts. Standard library only.
- Optional: Playwright and a Chromium-family browser for the browser audit
  and scripted screenshots.
- Optional: a LaTeX engine (`latexmk` with `pdflatex`, or `tectonic`).
- Network access is needed only by `verify_refs.py`, which sends
  bibliographic data to the Crossref registry under a generic client name
  and nothing else.

## Checking the skill itself

```bash
cd source/plant-simulator-builder/assets/starter && node tests/run.mjs tank-heater
```

```bash
cd source/plant-simulator-builder/assets/starter && node tests/loadpath.mjs tank-heater
```

```bash
cd source/plant-simulator-builder/assets/starter && node tests/sweep.mjs tank-heater 30
```

```bash
python3 source/plant-simulator-builder/scripts/prose_lint.py --off firstperson,future --js source
```

Expected: all 42 checks passed, all 9 scenarios identical on every load
path, shipped passes 0 of 31 and suggested 31 of 31 at both step sizes, and
no lint violations.

## Adapting it

- **House style, units, audience, authorship:** per project, in the profile
  template. Nothing personal is built into the skill.
- **A different simulator platform:** `references/porting.md` has the mapping
  table and the minimum capabilities.
- **A different domain:** the same guide, section 7.
- **Stricter or looser confidentiality:** `references/intake-and-confidentiality.md`
  defines the public and internal modes. Extend the patterns in
  `scripts/leak_scan.py` for the company's tag and drawing-number formats.
