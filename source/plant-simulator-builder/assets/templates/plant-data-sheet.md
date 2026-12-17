# Plant-data sheet: `<unit, generic name>`

The structured extraction that every later phase works from. Every row has a
source (register ID and page or zone, or `assumed`, or `literature`) and a
confidence: A stated or measured, B derived from A, C typical from
literature, D assumed. In public mode the "real value" columns stay in the
secure copy and the shared copy carries only the public columns.

## 1. Purpose and duty

One paragraph in general terms: what goes in, what comes out, why.

## 2. Equipment

| Item (generic) | Role | Key size (holdup, area, duty) | Source | Conf. | Public value and basis |
| --- | --- | --- | --- | --- | --- |

## 3. Streams and design balance

| Stream | From | To | Phase | Flow | T | P | Key composition | Source | Conf. |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

Balance check: mass in `<>` = mass out `<>`. Energy: `<>`. Discrepancies:

## 4. Degrees of freedom

| Manipulated (valve, drive) | Acts on | Limits | Fail position |
| --- | --- | --- | --- |

| Must be held | Why | Held by |
| --- | --- | --- |

Left over for optimization or fixed:

## 5. Instruments

| Measurement | Location | Range | Response (lag, delay, cycle) | Noise | Source | Conf. |
| --- | --- | --- | --- | --- | --- | --- |

Not measured but wanted:

## 6. Control loops

| Loop | PV | MV | Action | Structure (single, cascade, ratio, override, feedforward, split) | Normal mode | Normal SP range | Tuning as found | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

Loops usually in manual, and why:

## 7. Protection

| Initiator | Setting | Delay / voting | Action | Reset | Independent of control? | Source |
| --- | --- | --- | --- | --- | --- | --- |

## 8. Operating envelope

| Variable | Normal range | Alarm low / high | Trip low / high | Constraint and reason | Source |
| --- | --- | --- | --- | --- | --- |

## 9. Procedures and sequences worth simulating

| Procedure | Steps that matter | Completion conditions | Typical mistakes |
| --- | --- | --- | --- |

## 10. Disturbances

| Disturbance | Size | Speed or period | Measured? | Usual response | Source |
| --- | --- | --- | --- | --- | --- |

## 11. Dynamics estimates

| Loop | Process gain | Time constant (basis) | Dead time (basis) | Dead time / time constant | Variation with operating point | Conf. |
| --- | --- | --- | --- | --- | --- | --- |

## 12. Contradictions between sources

| Item | Source A says | Source B says | Chosen | Reason |
| --- | --- | --- | --- | --- |

## 13. Rules of thumb and operator knowledge

- 

## 14. Questions for the subject matter expert

| # | Question | Why it matters | Answer / date |
| --- | --- | --- | --- |

## 15. Candidate lessons seen while reading

- 
