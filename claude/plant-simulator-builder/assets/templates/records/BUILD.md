# Build record: `<app id>`

`<date>`, builder `<who>`. Paste outputs. Do not summarize them.

## 1. What was built

One paragraph. Scenario count, loops, special features.

## 2. Model spike

Command: `node apps/<id>/checks/measure.mjs`

| Quantity | Hand estimate (spec) | Measured | Comment |
| --- | --- | --- | --- |
| Steady state at design | | | |
| Process gain | | | |
| Time to 63 % | | | |
| Apparent dead time | | | |
| The lesson's key number | | | |

Lesson visible in the spike: yes / no. Evidence:

## 3. As-built tables

**Parameters**

| Symbol | Value | Unit | Basis |
| --- | --- | --- | --- |

**Tuning**

| Loop | Default | Challenge shipped | Suggested | How obtained |
| --- | --- | --- | --- | --- |

**Timing:** dt, ctrlDt, logDt, speeds.

## 4. Departures from the spec

| Spec | Built | Reason | Decision |
| --- | --- | --- | --- |

## 5. Scenario measurements

| # | Scenario | Key measured numbers quoted in its text |
| --- | --- | --- |

## 6. Gate output

```
<final lines of: run.mjs, loadpath.mjs, runs.mjs --save, sweep.mjs,
 browser.mjs, leak_scan.py, claims.py, prose_lint.py, each with its command>
```

Baseline file:

## 7. Known limits and things for reviewers

- 

## 8. Shared platform observations

Defects or gaps in the platform, with minimal reproductions. Not fixed here.
