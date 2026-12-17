# Interface and graphics

Rules for what the learner sees. The shared shell
(`assets/starter/framework/ui`) implements the layout rules once. Each app
supplies only its scene. The rules below are the ones reviews found broken
most often.

## Contents

1. Layout
2. The header
3. The process drawing
4. Animation
5. Color and theme
6. Badges, status and alarms
7. Stability: no flicker, no shift
8. Trends
9. Controls
10. Responsive behavior and touch
11. Accessibility
12. Screenshots for the paper
13. Graphics review checklist

## 1. Layout

- **One screen on every desktop.** At 1280 by 720 and up, the drawing, the
  trends, the scorecard and the primary controls are visible together with no
  page scroll. The side panel may scroll within itself. Its cards never
  shrink to fit. A fixed minimum height on the drawing is for phones only.
- **Left: what the process is doing** (drawing, trends, scorecard).
  **Right: what the learner can do and read** (briefing, controls,
  disturbances, learn card).
- **Below about 900 px wide, one column**: header, drawing, trends,
  scorecard, briefing, controls, learn. The page scrolls. Nothing scrolls
  sideways.
- The shell owns layout. An app never positions shell elements.

## 2. The header

Title, scenario menu, information button (briefing), reload, Run or Pause,
Reset, speed, clock, mode switch, view switch (beginner or advanced), Model,
CSV, theme. The Model button never folds away at any width. Buttons that do
not fit wrap to a new row. They do not shrink below touch size or overflow.

## 3. The process drawing

- **Drawn new for this app.** Never traced from a company drawing or HMI. In
  public mode it uses a simplified arrangement and generic labels.
- **Recognizable to the audience.** Use the conventional symbol shapes for
  vessels, exchangers, pumps and valves, and instrument circles for
  measurements. Flow runs left to right or top to bottom.
- **Shows the control structure.** Where the measurement is taken, what the
  controller moves. The measurement point is drawn where it physically is,
  since dead time lives in that distance.
- **Carries live values** beside the things they belong to: the measured
  value at the instrument, the valve opening at the valve, the setpoint near
  the controlled variable.
- **Scales to its canvas.** All positions are computed from width and height.
  Provide a lean mode for short canvases and a narrow mode for phones that
  shortens labels. Text never overlaps text or equipment at any supported
  size. Check at 320 px.
- **No decoration** that carries no information.
- **No maker names, logos or trade dress.** Generic equipment, generic colors.

## 4. Animation

Every moving thing is driven by a model quantity:

| Visual | Driven by |
| --- | --- |
| Liquid level | The level state |
| Fill color or glow | Temperature, composition |
| Arrow or stream width, flow dashes | Flow rate |
| Valve stem or bar | Delivered valve position, not the command |
| Flame, coil, heater bar | Duty |
| Rotation | Speed |

Motion that does not follow the model (a pump that spins when stopped, flow
dashes on a closed line) teaches something false and is a defect. When the
simulation is paused, animation stops.

## 5. Color and theme

- **Theme tokens only.** No literal colors in a scene. The palette is a small
  set of named roles: ink, dim, background, card, track, line, accent,
  setpoint, measurement, manipulated variable, stream, warm, cool, good,
  warn, alarm.
- **Light and dark both work**, checked by screenshot in both.
- **Fixed meaning for signal colors** across every app: setpoint one color,
  measurement another, output a third, in the drawing and the trends alike.
- **Alarm color is for alarms.** Not for emphasis, not for a hot fluid.
- **Never color alone.** A state shown by color also has text or shape.
- Contrast: body text at least 4.5 to 1 against its background in both themes.

## 6. Badges, status and alarms

- **Badges** are the three to six numbers the learner should watch, each with
  a label, a value with unit, and an optional state (good, warn, alarm).
- **One status line** with reserved height, so a message appearing or
  clearing never moves the drawing. It shows the most important current
  condition: a trip, a saturated valve with an unreachable setpoint, a
  constraint.
- **Alarm cards overlay** the layout. They do not push content.
- **Trips latch** and stay shown until Reset.
- **Wording**: say what is happening and, where it helps, what it means.
  "SETPOINT OUT OF REACH AT THIS FEED", not "WARNING 3".

## 7. Stability: no flicker, no shift

- **Hold a status at least 2.5 s** once shown, even if the condition clears.
- **Badge colors step up at once and step down after 2 s** of the lower
  state, so a value hovering at a threshold does not flash.
- **Numbers update on a 1 s scan**, not every frame. A digit that changes
  sixty times a second cannot be read.
- **Fixed digit counts and tabular figures.** A value changing from 9.9 to
  10.0 must not move its neighbors.
- **No element changes size** with its content during a run.

## 8. Trends

- Setpoint, measurement and (where useful) truth on one axis. Output on a
  second plot below with the same time axis.
- Event markers with labels at the simulated time of each scripted event.
- **Axes that do not jump.** Autoscale with padding and hysteresis, or use
  fixed ranges from the control's limits. The output axis is fixed 0 to 100.
- **Draw at most one minimum and maximum pair per pixel column.** Long logs
  at high speed otherwise cost more to draw than to simulate. Find the visible
  window with a binary search, not a scan.
- The band around the setpoint is drawn when the score uses one.
- Units on the axis title. Time in the audience's unit.

## 9. Controls

- Slider plus number field for every continuous control. Either changes the
  other. Values clamp to range and snap to step.
- The label states the unit. Tuning labels state the gain's unit.
- **A control that does not apply is disabled or hidden**, never live and
  inert: the manual station in auto follows and is disabled, PID tuning is
  hidden when a strategy switch makes it irrelevant.
- A saturation marker beside an output at its limit.
- Disturbances are visually distinct from controls.
- A setting the learner changed can be told from a scenario default (the
  engine tracks origin).

## 10. Responsive behavior and touch

- **Reflow keys on width. Touch sizing keys on the pointer.** A narrow
  desktop window gets the one-column layout with ordinary control sizes. A
  large tablet gets the two-column layout with 44 px touch targets. Use a
  width media query for the first and a coarse-pointer query for the second.
- **Touch targets at least 44 by 44 px** on coarse pointers, including
  summary rows and sliders.
- **No horizontal scroll** at 320 px. Long menus ellipsize. Button rows wrap.
- **Audit at these viewports** in light and dark: 1440x900, 1366x768,
  1280x720, 768x1024, 390x844, 320x568. `tests/browser.mjs` does this and
  saves screenshots. Look at the screenshots. A passing metric does not prove
  the drawing is legible.

## 11. Accessibility

- Every control has a label. The canvas has a text alternative naming the
  drawing, and the badges repeat its key values as text.
- Full keyboard operation, visible focus.
- Respect reduced-motion preferences for decorative motion.
- Text is real text, never an image. Minimum 11 px on canvas, 12 px in the
  panel.
- Language attribute set. Units and decimal style per the profile.

## 12. Screenshots for the paper

A figure caption that says "the low-flow case at 900 s" must be a capture of
that case at that instant. Capture by script: load the scenario, apply any
named settings, run to the named time, pause, capture at a fixed size and
theme. Record the recipe (scenario, settings, time, viewport, theme) in the
paper's `NOTES.md`. Recapture after any change that moves a run or the
interface.

## 13. Graphics review checklist

- [ ] One screen at 1280x720, 1366x768, 1440x900. No page scroll.
- [ ] One column, no sideways scroll, at 768, 390 and 320 px.
- [ ] Drawing legible at every size: no overlapping or clipped text.
- [ ] Light and dark both correct. No literal colors.
- [ ] Every animation follows a model quantity and stops when paused.
- [ ] Measurement points are drawn where the instrument is.
- [ ] Status line and badges hold. Nothing flickers or shifts during a run.
- [ ] Numbers readable at the highest speed.
- [ ] Trend axes steady. Event markers present and labeled.
- [ ] Touch targets 44 px on coarse pointers.
- [ ] No names, logos, tags or layouts from the source documents.
