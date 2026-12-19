# Meeting Notes – Week 6

- **Dates:** 2026-11-02 – 2026-11-08
- **Format:** In person at the lab (2026-11-02); follow-up in the team WhatsApp group and GitHub pull requests
- **Attendees:** Ahmet Alp, Mehmet Belen; Okan Can Nazlı joined later (course clash, the instructor was informed)
- **Sprint:** Sprint 2 closed (2026-11-02); Sprint 3 started (2026-11-02 – 2026-11-22), goal: M1–M4, first end-to-end test, PMP-3 (v0.1)

## Previous action items

| Action | Owner | Status |
|---|---|---|
| Review CI and the code | Mehmet | Done; CI follow-ups merged in PR #7 |
| Meet at the lab to plan Sprint 3 | All | Done (2026-11-02) |

## 1. Progress

- Sprint 2 closed: schema and seed, walking skeleton, CI and README, SRS and SDD final, login.
- SQLite database file removed from version control and ignored (2026-11-02).
- M3: add event, weekly view, upcoming events for the child (SCRUM-49 – SCRUM-51, PR #10).
- M1: authenticate and requireRole middleware, `GET /api/auth/me`, auth API tests, logout (SCRUM-41 – SCRUM-43, PR #13).
- M4: assign task, weekly task list and mark done (SCRUM-52, SCRUM-53, PR #12).
- M2: link specialist endpoint and requireChildAccess middleware (SCRUM-44, PR #14).

## 2. Decisions

- Sprint 3 work follows the Jira assignees: Ahmet M1/M2, Okan M3/M4, Mehmet Playwright and coverage setup.
- Every feature branch is updated from main before its PR is merged.
- The generated database (`server/data/*.db`) is never committed; each member runs `npm run seed`.

## 3. Action items

| Action | Owner | Jira | Due |
|---|---|---|---|
| M2 remaining tasks | Ahmet | SCRUM-45 – SCRUM-48 | 2026-11-22 |
| M4 assigner status screen | Okan | SCRUM-54 | 2026-11-22 |
| Playwright and coverage setup | Mehmet | SCRUM-37 | 2026-11-15 |
