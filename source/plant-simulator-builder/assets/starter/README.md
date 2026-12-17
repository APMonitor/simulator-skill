# Starter kit

A small, dependency-free platform for browser control simulators. It is the
reference implementation of the app contract in `references/app-contract.md`.
Copy this folder into a new project when the project has no simulator platform
of its own. When the project already has one, read this kit as an executable
description of the contract and port the ideas, not the files.

Requires Node 18 or newer. No install step. The browser test is optional and
needs Playwright and a Chromium-family browser.

## Layout

```
framework/core/   numeric.js  pid.js  historian.js  metrics.js  engine.js
framework/ui/     app.js  app.css  draw.js          (the shell every app shares)
apps/<id>/        index.html  src/  checks/         (one folder per simulator)
tests/            run.mjs  loadpath.mjs  runs.mjs  sweep.mjs  browser.mjs  shot.mjs
serve.mjs         static server for local preview
```

`apps/tank-heater` is a complete worked example with a synthetic parameter
set: model, instruments, controller, nine scenarios, briefings, a model
dialog, a challenge, app tests, and a measurement script.

## Commands

| Command | What it proves |
| --- | --- |
| `node serve.mjs 5173` | Serves the kit. Open `http://localhost:5173/apps/tank-heater/`. |
| `node tests/run.mjs <id>` | Contract checks plus the app's own tests. Must end "all N checks passed". |
| `node tests/loadpath.mjs <id>` | Each scenario gives the same run when loaded first, from the dropdown, and after Reset. |
| `node tests/runs.mjs <id> --save f` | Fingerprints every scenario's CSV. `--compare f` proves a later edit moved no run. |
| `node tests/runs.mjs <id> suggested` | Same, with each scenario's suggested settings applied. |
| `node tests/sweep.mjs <id> 30` | Challenge over 31 noise seeds at native and half step, shipped and suggested. |
| `node apps/<id>/checks/measure.mjs` | Prints every number the app text quotes. `--write` saves `benchmark.json`. |
| `PLAYWRIGHT=<path to playwright index.mjs> CHROME=<browser> node tests/browser.mjs <id> --shots <dir>` | Six viewports, light and dark: paints, fits, reflows, touch targets, Reset and reload semantics, CSV, console errors. |
| `node tests/shot.mjs <id> <scenario> <time> --out f.png [--set k=v] [--suggested] [--size WxH] [--theme t]` | Captures the app at a named case and instant, for a paper figure. Same Playwright variables. |

## Starting a new app

1. Copy `apps/tank-heater` to `apps/<new-id>` and delete its scenarios and text.
2. Write `model.js` first, with `derivatives` pure, and prove the open-loop
   behavior with a ten-line script before anything else exists.
3. Add `sensors.js` so the controller only ever sees a measurement packet.
4. Add `controller.js`, then the scene, then scenarios, then the text.
5. Write `checks/measure.mjs` alongside the scenarios. No number goes into
   prose until that script prints it.
6. Run every command above. Save a `runs.mjs` baseline before the reviews.

## What the suite is known to catch

The suite was tested by planting seven defects in a copy of the example. All
seven are caught: no manual tracking in the PID, instrument history surviving
a reset, the controller reading a plant parameter directly, impure
derivatives, wrong controller action, an unseeded feedforward bias, and a
broken manual follow. Repeat that exercise whenever the suite changes. A check
that has never failed has not been shown to work.
