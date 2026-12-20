# Meeting Notes – Week 11

- **Dates:** 2026-12-07 – 2026-12-13
- **Format:** Online – team WhatsApp group (2026-12-11)
- **Attendees:** Ahmet Alp, Okan Can Nazlı, Mehmet Belen
- **Sprint:** Sprint 5 (2026-12-07 – 2026-12-20), goal: bug fixes, coverage ≥ 60%, E2E per module, final report, PMP-5, PMP-6 (v1.0)

## Previous action items

| Action | Owner | Status |
|---|---|---|
| Plan Sprint 5 (v1.0) | Ahmet | Done (started 2026-12-07) |
| E2E tests for the critical flows | Mehmet | Open, carried over |
| PMP-4 | Mehmet | Open, carried over |

## 1. Progress

- Sprint 5 started on 2026-12-07.
- Finished epics moved to Done in Jira.
- Project check against the assignment (2026-12-11):
  - Branch coverage: server 86.9%, client 87.0% (target ≥ 60% met).
  - Open items for v1.0: tags `v0.1`, `v0.2`, `v1.0`; E2E tests per module; PMP-4/5/6; final report; SDD API status column.
  - Weekly notes, kept in the team group so far, are moved into `docs/meetings/`.
  - One server test depends on the current date; the fix is on branch `SCRUM-50-fix-today-test`.

## 2. Decisions

- Epics do not close automatically when their tasks are done; each owner moves their epics to Done.
- Work split for the final phase:
  - Ahmet: PMP-4, PMP-5, PMP-6, final report, meeting notes, board screenshots, Jira tasks.
  - Mehmet: E2E tests for M1 – M8, including starting the backend in the Playwright config.
  - Okan: CI fix, coverage threshold, SDD API table, tags and release, README install check.
- The presentation is prepared together for the Week 13 evaluation.

## 3. Action items

| Action | Owner | Jira | Due |
|---|---|---|---|
| Merge the date-dependent test fix | Okan | SCRUM-50 | 2026-12-12 |
| PMP-5 | Ahmet | SCRUM-9 | 2026-12-13 |
| E2E tests for M1 – M8 | Mehmet | – | 2026-12-20 |
| Final report and PMP-6 | Ahmet | SCRUM-38, SCRUM-10 | 2026-12-20 |
| Tags `v0.1`, `v0.2`, `v1.0` | Okan | – | 2026-12-20 |
| Presentation | All | – | Week 13 |
