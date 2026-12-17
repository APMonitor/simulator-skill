# Paper kit

| File | Purpose |
| --- | --- |
| `main.tex` | Section skeleton with "TEMPLATE" notes, filled in as a short worked example about the starter kit's `tank-heater` app |
| `simpaper.sty` | Title block, unit macros, figure colors, TikZ styles for vessels, streams, signals, instruments, valves and coils |
| `refs.bib` | Sample bibliography, every entry verified with `scripts/verify_refs.py` |
| `figures/app-screenshot.png` | Captured by recipe (below) |

Working files for a new paper are in `assets/templates/paper/`: `NOTES.md`
and `REVIEW.md`.

## Build

```
latexmk -pdf main.tex
```

or `tectonic main.tex`. The style file uses only packages found in every TeX
distribution. Build in a scratch copy when several papers build at once.

## The worked example

Every number in `main.tex` comes from
`assets/starter/apps/tank-heater/checks/benchmark.json`, except the three
values in the Model section computed from the closed-form gain and time
constant. The screenshot recipe is:

```
node tests/shot.mjs tank-heater low-flow 1500 --set Kc=12 --size 1366x768 --theme light --out <paper>/figures/app-screenshot.png
```

For a new paper, keep the skeleton and replace every sentence. The example's
prose must not be reused. The n-gram scan will find it.

## Author block

`\simauthor`, `\simcontact` are placeholders. The owner supplies real values.
