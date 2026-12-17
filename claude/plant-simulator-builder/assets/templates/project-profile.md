# Project profile

Fill this before opening any source document for content. Items marked
(owner) are answered by the owner. Everything else is decided by the team and
may be changed by a logged decision.

## Ownership and mode

| Item | Value |
| --- | --- |
| Owner (owner) | `<name or role of the one person who decides>` |
| Mode (owner) | `public` or `internal` |
| Written authorization for internal data (owner) | `<reference, or "not applicable">` |
| Who will see the result (owner) | |
| Topics that must not appear (owner) | |
| Subject matter expert | `<name or role, or "none available">` |
| Where source documents are kept | `<path outside the deliverable tree>` |
| What happens to working extracts at the end (owner) | |

## Audience

| Item | Value |
| --- | --- |
| Primary audience | students / new operators / experienced operators / engineers |
| Prerequisites assumed | |
| What they should be able to do afterward | |
| Language and spelling variant | |
| Unit system | SI / US customary / both with a switch |
| Decimal and thousands style | |

## Platform

| Item | Value |
| --- | --- |
| Platform | starter kit copy / existing platform `<name>` |
| App folder | `apps/<id>/` |
| Paper folder | `papers/<id>/` |
| Records folder | `output/<round>/` |
| Node and Python versions | |
| Browser automation available | yes (`<tool>`) / no, manual checks |
| LaTeX engine | |

## On-screen statements

| Item | Text |
| --- | --- |
| Model status line (public) | "Synthetic educational model. Parameters are illustrative and do not describe any operating facility." |
| Model status line (internal) | "Validated against plant data for `<range>`. Indicative only outside it." |
| Safety or use disclaimer, if any | |

## House style

| Rule | Setting |
| --- | --- |
| Em dashes and en dashes as sentence breaks | banned / allowed |
| Semicolons in prose | banned / allowed |
| First person in papers | banned / allowed |
| Filler and hype words | banned / allowed |
| Heading case | sentence / title |
| Lint command | `python3 scripts/prose_lint.py --js --off <rules switched off> ...` |

## Papers

| Item | Value |
| --- | --- |
| Papers wanted (owner) | yes / no |
| Authors, affiliations, contact (owner) | `<supplied by the owner, never inferred>` |
| Acknowledgment and funding text (owner) | |
| Publication clearance procedure (owner) | |
| License for apps | |
| License for papers | |

## Review roster

| Stage | Who |
| --- | --- |
| Build | |
| Usability review | |
| Graphics review | |
| Technical review | |
| Paper | |
| Release approval (owner) | |

## Privacy rules for outside services

- Reference lookups send bibliographic data only, with the client name
  `paper-reference-check/1.0`. No e-mail address or personal identifier.
- No source-document text, tag, or site name in any outside request.
