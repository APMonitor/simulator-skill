# Source register

One row per document in the pack. The register may be shared with builders
and reviewers only if the title column is generic. Keep an unredacted copy
with the documents.

| ID | Type | Title or description | Rev / date | Confidentiality | Good for | General concept retained (public vocabulary) | Read status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S01 | PFD | `<generic description>` | | | Topology, design balance | | read in full `<date>` |
| S02 | P&ID | | | | Instruments, loops, protection | | |
| S03 | Control narrative | | | | Control intent, overrides | | |
| S04 | Operating manual | | | | Ranges, procedures, upsets | | |
| S05 | Cause and effect chart | | | | Trips | | |
| S06 | Datasheets | | | | Holdups, curves | | |
| S07 | Trend export | | | | Dynamics, noise | | |
| L01 | Literature | `<citation>` | | public | Model form, typical values | | |

Types: PFD, heat and material balance, P&ID, process description, control
narrative, cause and effect chart, operating manual, procedure, equipment
datasheet, instrument datasheet, alarm list, tuning list, trend export,
training material, incident report, literature.

## Gaps

| Missing | Why it matters | Plan |
| --- | --- | --- |
| | | ask the expert / literature value / assume and flag |

## Deny list

Location of `deny.txt` (never in the deliverable tree): `<path>`

Families covered by patterns: `<tag format, drawing number format, ...>`
