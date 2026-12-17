# Stage B brief: usability review of `{{APP_ID}}`

You are reviewing an app you did not build, as a learner from its stated
audience would meet it. You have no memory of earlier work.

## Goal

Every scenario can be completed by following its briefing, the text is
correct and clear, and every control does something sensible.

## Read first

1. `output/{{ROUND}}/ROUND.md`
2. `specs/{{APP_ID}}.md` (audience, lesson, scenarios)
3. Skill references: `reviews.md` sections 2, 3, 7, 8, then
   `scenarios-and-learning.md`
4. Do **not** read `BUILD.md` until you have finished your own pass. Form
   your own view first.

## Method

1. Open the app in a real browser at a laptop size. Without reading anything
   else, try to do something meaningful in one minute. Note what was unclear.
2. For each scenario in order: read the briefing, answer the prediction to
   yourself, follow the steps exactly, read the explanation. Record:
   whether the point was visible, whether completion was earned, any number
   in the text that did not match the screen, any step that could not be
   followed as written.
3. Try to earn each completion by doing nothing, and by doing the wrong
   thing.
4. Move every control across its range in a scenario where it should matter.
5. Test Reset and reload, a trip and recovery, mode switches, the highest
   speed.
6. Read every piece of text once more for style, vocabulary and units. Run
   the prose lint.
7. Attempt the challenge without the suggestion, then with it.

## Rules

- Fix defects in text, scenario settings, completion rules, control ranges
  and labels directly. Re-measure any number affected.
- Do not change model equations or controller logic. Log those in
  `apps/{{APP_ID}}/change.md`.
- Rerun the gate after your fixes. Behavior may have moved: save
  `baseline-B.json` and say so.
- Never weaken a check.

## Write scope

May write: `apps/{{APP_ID}}/src/scenarios.js`, `content.js`, control and
disturbance metadata in `index.js`, `challenge.js` criteria wording,
`checks/**`, `change.md`, your record, your queue cell.
Must not write: `model.js`, `sensors.js`, `controller.js` logic,
`framework/**`, `tests/**`.

## Record

`output/{{ROUND}}/{{APP_ID}}/USABILITY.md` from `records/review-record.md`.

## Report back

Verdict, findings by severity, fixes made, defects logged, gate output,
whether runs moved, and anything the graphics and technical reviewers should
know.
