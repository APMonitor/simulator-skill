# Paper notes: `<app id>`

The working record behind the paper. Anyone should be able to reproduce
every number, figure and reference check from this file.

## 1. Version measured

- App fingerprint baseline: `<file>`, compared identical on `<date>`.
- Model version string:
- Gate result on `<date>`:

## 2. Verification checklist

- [ ] Gate passed and fingerprints match the locked baseline
- [ ] Model section checked against `model.js` term by term
- [ ] Instrument section checked against `sensors.js`
- [ ] Controller section checked against `controller.js` line by line
- [ ] Parameter table equals the code's defaults
- [ ] Scenario table equals `scenarios.js` (times, sizes, settings)
- [ ] Every number in the text is in section 3 below
- [ ] Every integral metric states its window
- [ ] Plant, controller and identified models distinguished throughout
- [ ] Figure 1 drawn for the paper. Screenshot captured by recipe.
- [ ] Every figure and table cited before it appears
- [ ] References verified field by field. None unresolved.
- [ ] Claims ledger: no unmeasured number
- [ ] Prose lint clean. N-gram scan zero. Leak scan clean.
- [ ] PDF read end to end. No undefined references, no overfull boxes of note.
- [ ] Author block left for the owner

## 3. Measurement log

| # | Quantity | Value | Case, seed, settings | Window | Command | Date | Used in |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M1 | | | | | `node ...` | | Table 4, Sec. 7 |

## 4. Figure recipes

| Figure | Kind | Recipe |
| --- | --- | --- |
| 1 | TikZ schematic | drawn from the spec, styles from the style file |
| n | Screenshot | scenario `<id>`, settings `<...>`, run to `<t>`, viewport `<w x h>`, theme `<light>`, command `<...>` |
| n | Trend plot | CSV of scenario `<id>`, columns `<...>`, script `<...>` |

## 5. Reference checks

`python3 scripts/verify_refs.py refs.bib` on `<date>`: `<result>`.

| Key | Status | Note |
| --- | --- | --- |
| | ok / manual check (publisher page, date) / dropped (reason) | |

## 6. Defects reported

Entries appended to the app's `change.md`: `<titles>`. Results left out
because of them:

## 7. Decisions while writing

- 

## 8. Revision log

| Date | Why | What changed |
| --- | --- | --- |
