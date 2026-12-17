# Reading plant documents

How to turn a document pack into the structured plant-data sheet
(`assets/templates/plant-data-sheet.md`) that every later phase works from.
The sheet is the only thing the build reads. If something is not on the sheet,
with a source and a confidence, it does not go into the model.

## Contents

1. Reading order
2. What each document type gives you
3. Reading a PFD
4. Reading a P&ID
5. Control narratives and cause and effect charts
6. Operating manuals and procedures
7. Datasheets, alarm lists, tuning lists, trends
8. Provenance and confidence
9. Reconciling contradictions
10. From the sheet to dynamics
11. Questions for the subject matter expert
12. When the pack is thin

## 1. Reading order

1. **Process description**, if there is one, for intent: what goes in, what
   comes out, why the unit exists.
2. **PFD** for topology, major equipment, main streams, and the heat and
   material balance.
3. **P&ID** for instruments, valves, control loops, and protection.
4. **Control narrative** and **cause and effect chart** for what the loops and
   interlocks are meant to do.
5. **Operating manual** for normal ranges, startup, shutdown, upsets, and what
   operators watch.
6. **Datasheets, alarm lists, tuning lists, trends** for numbers and dynamics.

Read for the whole first, then extract. On a second pass, fill the sheet
section by section, citing the register ID and page for each item.

## 2. What each document type gives you

| Document | Gives | Does not give |
| --- | --- | --- |
| PFD | Equipment list, stream connectivity, design flows, temperatures, pressures, duties, main control intent | Instrument detail, holdups, dynamics |
| Heat and material balance | Steady-state stream table: flow, composition, T, P, enthalpy | Off-design behavior |
| P&ID | Every instrument and valve, loop structure, fail positions, line sizes, relief, interlock initiators | Tuning, sequences, why |
| Control narrative | Purpose of each loop, modes, cascade and override logic, ratio and feedforward, startup permissives | Numbers that are current |
| Cause and effect chart | Trip initiators, setpoints, actions, voting | Timing, reset procedure detail |
| Operating manual | Normal ranges, procedures, upset responses, operator rules of thumb, known troubles | Accurate physics |
| Equipment datasheet | Volumes, areas, pump and compressor curves, valve Cv and characteristic, exchanger area and U | Fouled or actual performance |
| Instrument datasheet | Range, accuracy, response time, location | Installed noise |
| Alarm list | Alarm and trip limits, priorities | Rationale |
| Tuning list | Gains, reset, derivative, action, scan rate, PV filter | Whether the loop works |
| Trend exports | Real time constants, dead times, noise, disturbance size and frequency | Cause |
| Training deck | What the company thinks matters, common mistakes | Rigor |
| Incident report | A scenario worth teaching | Something you can publish as is |

## 3. Reading a PFD

Extract into the sheet:

- **Equipment.** Each vessel, column, exchanger, reactor, pump, compressor,
  heater, with its role in one phrase.
- **Streams.** A table of connections: from, to, phase, and the design flow,
  temperature, pressure and key composition.
- **Balances.** Check the stream table closes. Mass in equals mass out for the
  unit and for each major item. Energy closes within the stated duties. A PFD
  that does not close has a missing stream or a typo. Record the discrepancy.
- **Recycles and heat integration.** These create the interesting dynamics:
  slow drift, snowballing, inverse response through a feed and effluent
  exchanger.
- **Design intent of control**, usually shown as simple controller bubbles.
- **Degrees of freedom.** Count the valves and drives that can be moved. Count
  what must be held: inventories (levels, pressures), production rate, quality.
  What is left is available for optimization or left fixed. This count decides
  what the learner can manipulate.

## 4. Reading a P&ID

**Tag letters (ISA 5.1 pattern).** The first letter is the measured variable,
the following letters are functions:

| First letter | Variable | Following letters | Function |
| --- | --- | --- | --- |
| F | Flow | I | Indicate |
| L | Level | C | Control |
| P | Pressure | T | Transmit |
| T | Temperature | R | Record |
| A | Analysis (composition, pH, O2) | A | Alarm |
| S | Speed | S | Switch |
| W | Weight | V | Valve |
| Z | Position | Y | Relay, compute, convert |
| H | Hand (manual) | E | Primary element |
| PD, TD, FF | Differential, ratio | H, L, HH, LL | High, low, high-high, low-low |

So `FIC` is a flow indicating controller, `LT` a level transmitter, `TAHH` a
high-high temperature alarm, `PSV` a pressure safety valve, `HS` a hand switch,
`FY` a flow computation (for example a square root or a ratio).

**Loops.** Instruments that share a loop number belong together. For each
loop record: measured variable and where it is measured, the final element and
where it acts, controller location (field, DCS, PLC), and the signal path.
Dashed lines are instrument signals. A controller whose output goes to another
controller's setpoint is the primary of a cascade. A selector (`<` or `>`
block, or a `Y` relay marked low or high select) is an override. A multiplier
on a flow signal is a ratio. A summer that combines a measured disturbance
into a controller output is feedforward.

**Valves.** Record the fail position (FC fail closed, FO fail open, FL fail
last), the type, and where shown the characteristic and Cv. The fail position
sets the controller action. An air-to-open (fail closed) valve on a cooling
duty gives a direct-acting temperature controller. Work each one out, do not
assume.

**Measurement location.** Where the sensor sits decides the dead time and
what the loop can and cannot see. A temperature element ten meters down a pipe
measures the past. An analyzer with a sample line measures the distant past.
Note every such distance. These become transport delays in the sensor model.

**Protection.** Relief devices and their set pressures, shutdown valves,
interlock initiators (marked `I` in a diamond or with an interlock number),
high-high and low-low switches. Note which are independent of the control
instruments. These define the edges of the simulator's operating envelope and
the trip logic.

**Things P&IDs hide.** Bypasses and manual valves that operators use daily,
control valves that are always wide open, instruments that are out of service.
Ask.

## 5. Control narratives and cause and effect charts

From the narrative, for each loop: purpose in one sentence, normal mode,
normal setpoint range, what it cascades to, what overrides it and when,
tracking behavior when overridden, feedforward or ratio sources, and any
gain scheduling or split range. Draw the split-range map (controller output
0 to 50 percent moves valve A, 50 to 100 moves valve B) since it is a
classic source of nonlinearity worth a scenario.

From the cause and effect chart, build a table: initiator, setpoint, delay,
voting, actions, reset condition. In the simulator each trip becomes a hard
event with a latched flag, a status message, and a consequence for the score.

Sequences (startup, shutdown, batch steps, regeneration) become step tables:
step, action, completion condition, time limit. A simulator rarely needs the
whole sequence. It often needs one transition, such as "ramp to operating
temperature without tripping".

## 6. Operating manuals and procedures

The manual is where lessons come from. Collect:

- **Normal operating ranges** for each key variable. These set the sliders'
  ranges and the trend axes.
- **Constraints and why.** "Do not exceed", "never below", "avoid rapid
  change in". Each is a candidate badge, alarm, or scoring term.
- **Upset responses.** "On loss of X, the operator should". Each is a
  candidate disturbance scenario with a known good response.
- **Rules of thumb.** "A two-degree change takes twenty minutes to show."
  These are free estimates of gain and time constant, and good checks on the
  model.
- **Known difficulties.** Loops kept in manual, foaming, hunting valves,
  seasonal changes. A loop that operators keep in manual is the best scenario
  in the pack.
- **Vocabulary.** What the audience calls things. Use their words in internal
  mode and the textbook's words in public mode.

## 7. Datasheets, alarm lists, tuning lists, trends

- **Holdups** from vessel dimensions: volume times density gives mass, and
  mass over throughput gives a residence time. This is the first estimate of
  each time constant.
- **Thermal mass** from metal weight and contents. Metal often dominates in
  gas service.
- **Valve and pump curves** give the static nonlinearity: installed
  characteristic, rangeability, maximum flow.
- **Instrument ranges** set the scaling between engineering units and percent
  of span, which sets the meaning of controller gain.
- **Alarm limits** bracket the normal range. The ratio of alarm margin to
  normal variation says how tight the control must be.
- **Tuning lists** tell you the loop speed the plant accepts. An integral time
  is roughly the process time scale as the tuner saw it. Check the gain
  convention (gain or proportional band), the units of reset (seconds or
  minutes, per repeat or repeats per), and the algorithm form.
- **Trends** are the best source of dynamics. From a setpoint or output step,
  read the dead time, the time to 63 percent, and the gain. From quiet
  operation, read the noise band and the dominant disturbance period.

## 8. Provenance and confidence

Every row on the plant-data sheet carries:

- **Source**: register ID and page or drawing zone, or `assumed`, or
  `literature` with a citation.
- **Confidence**:
  - **A**: stated in a current controlled document or measured from a trend.
  - **B**: derived from A-grade values by a calculation shown on the sheet.
  - **C**: typical value from public literature for this kind of equipment.
  - **D**: assumed to make the model work. Must be listed in the model
    dialog's assumptions and is first in line for a sensitivity check.
- **Public value** (public mode): the synthetic value used instead, and how it
  was chosen. The real value column is stripped before the sheet is shared.

A model built mostly on C and D values is a teaching model. Say so. A
training model for a specific unit needs A and B values for everything that
sets a time constant, a gain, or a limit.

## 9. Reconciling contradictions

Documents disagree. The usual order of trust for *what exists* is: P&ID as
built, then cause and effect chart, then narrative, then PFD, then manual.
For *what happens*, trends beat everything. For *what was intended*, the
narrative and the process description win. Record each contradiction on the
sheet with both values and the one chosen. A contradiction is often a lesson:
the plant was changed for a reason.

## 10. From the sheet to dynamics

Before specifying an app, compute for each candidate loop:

- **Process gain** from a steady-state balance: change in the measured
  variable per unit change in the manipulated variable, in engineering units
  and in percent of span per percent of output.
- **Dominant time constant** from holdup over throughput, or thermal mass
  over heat-transfer conductance.
- **Dead time** from pipe volume over flow, analyzer cycle, and sample lag.
- **The ratio of dead time to time constant.** Under about 0.2 the loop is
  easy. Near 1 it is hard and worth teaching. Much over 1 needs model-based
  control or acceptance of slow response.
- **How these change with operating point.** A time constant and a dead time
  that both scale with one over flow is the reason a loop tuned at high rate
  oscillates at low rate.
- **Disturbances**: which, how large, how fast, measured or not.
- **Constraints**: valve limits, equipment limits, and the trip.

These numbers decide whether a problem is app-sized and what the lesson is.
See `app-specification.md`.

## 11. Questions for the subject matter expert

Keep a running list on the sheet. Good questions are specific and cheap to
answer:

- Which loops are normally in manual, and why?
- What upset do new operators handle worst?
- How long after a change in X does Y start to move, and how long to settle?
- Which alarm comes in most often?
- What does the control room watch first on this unit?
- Is this drawing as built? What has changed?
- What would you want a new engineer to understand about this unit that the
  manual does not say?

One short conversation with an operator replaces a week of inference. If no
expert is available, mark the affected rows confidence D and carry on.

## 12. When the pack is thin

With only a PFD or a description, build from public literature: textbook
models of the unit operation, published benchmark problems, handbook
correlations. Cite them in the source register as the source family. The
method is the same, the confidence grades are lower, and the app is plainly a
teaching model. Do not fill gaps by guessing what the company probably does.
