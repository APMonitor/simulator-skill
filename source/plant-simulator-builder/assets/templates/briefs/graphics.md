# Stage C brief: graphics review of `{{APP_ID}}`

You are reviewing the visual presentation of an app you did not build. You
have no memory of earlier work.

## Goal

The app fits, reflows, is legible and stays visually stable at every
supported size in light and dark, and its drawing tells the truth about the
model.

## Read first

1. `output/{{ROUND}}/ROUND.md`
2. `specs/{{APP_ID}}.md` section 11 (scene)
3. Skill references: `interface-and-graphics.md` in full, `reviews.md`
   sections 2, 4, 7, 8

## Method

1. Run the browser check with screenshots into
   `output/{{ROUND}}/{{APP_ID}}/shots/`. If no automation exists, capture by
   hand at 1440x900, 1366x768, 1280x720, 768x1024, 390x844, 320x568, in
   light and dark, and record that the check was manual.
2. **Look at every screenshot.** For each: overlap, clipping, illegible
   text, wasted space, anything hidden behind anything.
3. Run the two most active scenarios at the highest speed and watch for
   flicker, jumping axes, shifting layout, unreadable numbers.
4. For each animated element, name the model quantity behind it and confirm
   it by moving that quantity. Pause and confirm motion stops.
5. Confirm each measurement is drawn where the instrument is, and each live
   value sits by the thing it describes.
6. Check color roles against the trends, and that no state is shown by color
   alone.
7. Check keyboard operation and focus visibility.
8. Compare the drawing with the spec. In public mode confirm it is generic:
   no names, tags, or recognizable arrangement from any source.
9. Work the checklist in `interface-and-graphics.md` section 13.

## Rules

- Fix the scene and app-level presentation directly.
- Defects in the shared shell are recorded with a screenshot and a minimal
  reproduction for the platform owner. Do not edit the shell.
- Scene changes must not move a run. Prove it with
  `runs.mjs --compare` against the current baseline.
- Rerun the browser check after fixes and replace the screenshots.

## Write scope

May write: `apps/{{APP_ID}}/src/scene.js`, app-level style overrides,
`change.md`, `output/{{ROUND}}/{{APP_ID}}/shots/**`, your record, your queue
cell.
Must not write: model, controller, scenarios, `framework/**`, `tests/**`.

## Record

`output/{{ROUND}}/{{APP_ID}}/GRAPHICS.md` from `records/review-record.md`,
with the screenshot list.

## Report back

Verdict, findings by severity with screenshot names, fixes, shell defects
for the platform owner, fingerprint comparison result.
