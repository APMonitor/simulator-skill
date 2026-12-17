# App specification: `<id>`

All numbers are proposals. The build measures, and this file is updated to
the as-built values at the end with departures listed in section 19.

## 1. Identity

- **Id:** `<kebab-case>`
- **Title:**
- **Tagline (one line for a catalog):**
- **Scope class:** S / M / L / XL

## 2. Lesson

One sentence the learner could say afterward:

> 

Seen in: `<which trend, which feature>`. Caused by: `<which control>`.
Fixed by: `<which change, what measured improvement>`.

## 3. Distinct from

| Nearest app | Difference |
| --- | --- |

## 4. Audience and prerequisites

## 5. Experience

What the learner does and sees in the first minute, and by the end.

## 6. Source family and content boundary

| Register ID | General concept retained |
| --- | --- |

Mode: public / internal. Synthetic elements: diagram, parameter set, tags.
On-screen model status line:

## 7. Minimum model

**States**

| Symbol | Meaning | Unit | Initial |
| --- | --- | --- | --- |

**Inputs, disturbances, outputs**

| Symbol | Kind | Meaning | Unit | Range |
| --- | --- | --- | --- | --- |

**Balances** (words or equations):

**Constitutive relations:**

**Parameters**

| Symbol | Meaning | Proposed value | Unit | Basis | Learner-editable? |
| --- | --- | --- | --- | --- | --- |

**Keep / simplify / omit**

| Effect | Decision | Reason |
| --- | --- | --- |

**Assumptions** (numbered, go to the model dialog and the paper):

1. 

**Hand estimates:** gain, time constant, dead time at the design point and at
the far operating point.

## 8. Instruments

| Measurement | Where | Range | Delay | Lag | Noise | Other |
| --- | --- | --- | --- | --- | --- | --- |

Not measured:

## 9. Control layers

| Loop | PV | MV | Action | Algorithm | Initial tuning (basis) | Modes |
| --- | --- | --- | --- | --- | --- | --- |

Structures (cascade, override, feedforward, ratio, split range):

Estimator / MPC (formulation, horizons, weights, limits, model, offset removal):

Fair-comparison rule, if strategies are compared:

## 10. Protection and hard events

| Condition | Action | Latch | Effect on score |
| --- | --- | --- | --- |

## 11. Scene

Drawing contents, what animates and the model quantity behind each, badges,
status messages.

## 12. Controls and disturbances

| Key | Kind | Label | Unit | Min | Max | Step | Default | Advanced? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

## 13. Scenarios

| # | Title | Mode | What happens (events) | What to notice | Completion rule |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |
| 6 | | | | | |
| 7 | | | | | |
| 8 | | | | | |

Honestly infeasible case: # `<n>`, infeasible because `<physics>`, by `<margin>`.

## 14. Challenge

- **Task:**
- **Window:**
- **Pass criteria (numbers):**
- **Shipped settings (must fail because):**
- **Suggested settings (must pass):**
- **Why each part of the suggestion is needed:**

## 15. Timing

| dt | ctrlDt | logDt | Speeds | Default speed | Typical run length | Trend window |
| --- | --- | --- | --- | --- | --- | --- |

## 16. App-specific checks

- [ ] Equilibrium at the design point
- [ ] Signs of each input and disturbance
- [ ] Conservation of `<mass / energy>`
- [ ] Step halving
- [ ] Truth boundary for `<hidden parameter>`
- [ ] Each protection
- [ ] Infeasible case
- [ ] Challenge: shipped fails, suggested passes, each part necessary
- [ ] 

## 17. Review focus

- Usability:
- Graphics:
- Technical:

## 18. Reference anchors and catalog entry

| Reference (public) | Used for |
| --- | --- |

Category: . Keywords: . Difficulty: .

## 19. As-built departures

| Spec said | Built | Why | Decision # |
| --- | --- | --- | --- |
