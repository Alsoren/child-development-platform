# Meeting Notes – Week 5

- **Dates:** 2026-10-26 – 2026-11-01
- **Format:** Online – team WhatsApp group and GitHub pull requests
- **Attendees:** Ahmet Alp, Okan Can Nazlı, Mehmet Belen
- **Sprint:** Sprint 2 (2026-10-27 – 2026-11-08), goal: PMP-2, SQLite schema and seed, walking skeleton (v0.0), SRS and SDD final, M1 start

## Previous action items

| Action | Owner | Status |
|---|---|---|
| Review and merge the document PRs | Ahmet | Done (PR #1, PR #3, 2026-10-25) |
| Create Sprint 2 in Jira | Ahmet | Done (started 2026-10-27) |
| Start login and authentication | Ahmet | Done (SCRUM-39, 2026-10-28) |

## 1. Progress

- Login page and role-based pages with protected routes and logout (SCRUM-39, SCRUM-40).
- M1 – M4 tables and seed script (SCRUM-23).
- Register flow removed (accounts come from the seed script) and walking skeleton added (SCRUM-24); tag `v0.0`.
- CI runs server tests and client build; README written (SCRUM-25).
- PR #4 (auth and skeleton) reviewed and merged by Okan (2026-10-31).
- Review follow-ups by Okan: CHECK constraints in the schema, client tests in CI, `AI_PROVIDER` documented (PRs #5, #7).
- SDD finalized and aligned with the code, schema and API status (SCRUM-36, PR #6).

## 2. Decisions

- Remaining Sprint 2 items on 2026-10-31: SCRUM-23, SCRUM-25 and SCRUM-36. To meet the Monday deadline, Ahmet took SCRUM-23; Okan finished the documents and checked the database against them.
- No registration screen: all accounts are created by the seed script, as the assignment requires.
- SCRUM-25 was finished before Mehmet started it; Mehmet moves on to the next tasks and reviews CI and the code.
- Because of the deadline, Sprint 2 tasks were taken over by whoever was available. From Sprint 3, each member works on their own Jira assignments.

## 3. Action items

| Action | Owner | Jira | Due |
|---|---|---|---|
| Review CI and the code | Mehmet | SCRUM-25 | 2026-11-02 |
| Meet at the lab to plan Sprint 3 | All | – | 2026-11-02 |
