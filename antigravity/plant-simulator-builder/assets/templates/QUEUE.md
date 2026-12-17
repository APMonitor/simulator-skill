# Queue: `<round name>`

The single source of state. Update a cell when a stage starts and when it
ends, in the same step as the work. Cell values: `todo`, `running <who>
<start>`, `done <date>`, `failed <date>`, `blocked <reason>`.

| App | Spec | A Build | B Usability | C Graphics | D Technical | E Paper | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `<id>` | done | todo | todo | todo | todo | todo | |

## Log

Newest last. One line per event, absolute dates and times.

- `<YYYY-MM-DD HH:MM>` round opened.
