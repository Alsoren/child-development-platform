# Project Management Plan (PMP)

> Each section is one Jira epic (PMP-1 … PMP-6); mark the epic Done when the section is complete.
> Screenshots are saved in `docs/img/`.

| Section | Content | Required by |
|---|---|---|
| PMP-1 | Project, Jira setup, team and roles | Week 4 |
| PMP-2 | Work packages (epics) and sprint plan | Week 5 |
| PMP-3 | Progress review: mid-term (v0.1) | Week 7 |
| PMP-4 | Progress review: v0.2 | Week 9 |
| PMP-5 | Progress review: final (v1.0) | Week 11 |
| PMP-6 | Retrospective | Week 12 |

---

## PMP-1. Project and Team

### Project and Jira Setup

**Team name:** Kardeşler Software  
**Project in one sentence:** A web-based decision support platform that brings parents, specialists and the child together around one shared schedule, task list and record of observations, with an AI summary of the week written for each role (the AI supports decisions and never makes them).  
**Jira project key:** SCRUM  
**Jira board link:** https://ahmetalp.atlassian.net/jira/software/projects/SCRUM/boards/1  
**Team repository:** https://github.com/Alsoren/child-development-platform  
**CI pipeline:** https://github.com/Alsoren/child-development-platform/blob/main/.github/workflows/ci.yml  

### Team and Roles

| Name | Jira / GitHub username | Role |
|---|---|---|
| Ahmet Alp Keleş | Alsoren | Full stack |
| Okan Can Nazlı | okan-can-nazli | Full stack |
| Mehmet Belen | Mehmetbln | Full stack |

---

## PMP-2. Plan

### Work Packages (Epics)

The owner is responsible for the feature end to end (screen, API, data and tests).

| Epic | Owner | Number of tasks | Planned sprint(s) |
|---|---|---|---|
| M1 – Login and roles | Ahmet Alp Keleş | 6 | Sprint 2, 3 |
| M2 – Linking specialists | Ahmet Alp Keleş | 5 | Sprint 3 |
| M3 – Weekly schedule | Okan Can Nazlı | 3 | Sprint 3 |
| M4 – Tasks | Okan Can Nazlı | 3 | Sprint 3 |
| M5 – Specialist entries | Mehmet Belen | 4 | Sprint 4 |
| M6 – Documents | Mehmet Belen | 4 | Sprint 4 |
| M7 – Weekly statistics | Ahmet Alp Keleş | 3 | Sprint 4 |
| M8 – Role-based AI summary | Okan Can Nazlı | 6 | Sprint 4, 5 |

### Sprint Plan

Two-week sprints that follow the assignment calendar (weeks 3–13).

| Sprint | Weeks | Sprint goal | Ends with |
|---|---|---|---|
| Sprint 1 | 3–4 | Team, repository, Jira and CI set up; requirements specification draft; PMP-1 | SRS draft and PMP-1, Week 4 |
| Sprint 2 | 5–6 | Walking skeleton (SQLite, Express, React, one task end to end); start M1; PMP-2; SRS and design document final | Walking skeleton (v0.0), Week 5; SRS and SDD final, Week 6 |
| Sprint 3 | 7–8 | Complete M1–M4 (login and roles, linking specialists, weekly schedule, tasks); first end-to-end test in CI; PMP-3 | Release v0.1, Week 8 |
| Sprint 4 | 9–10 | M5–M8 (entries, documents, statistics, AI summary with mock mode); branch coverage ≥ 40%; end-to-end tests for the 3 critical flows; PMP-4 | Release v0.2, Week 10 |
| Sprint 5 | 11–12 | Bug fixing and polish; branch coverage ≥ 60%; an end-to-end test for each of M1–M8; final report; PMP-5 and PMP-6 | Release v1.0, Week 12 |

Week 13 is used for the presentation and live demo.

---

## PMP-3. Progress Review: Mid-term (v0.1)

**Jira board screenshot:** `docs/img/board-v0.1.png`  

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M1 – Login and roles | Email and password login, role-based screens, API rejects unauthorized requests | Done. Login, JWT with expiry, `requireRole` and `requireChildAccess`, role-based pages and route guard are merged and tested. |
| M2 – Linking specialists | Parent links and unlinks a specialist by email; unlinked specialist rejected in the API | Done. Link, unlink, list and the linked-children list are merged; the unlinked specialist is rejected on every child endpoint, and only the owning parent manages the links (SCRUM-48, covered by tests). |
| M3 – Weekly schedule | Parent and linked specialists add events; weekly view | Done. Add event, weekly view and upcoming events for the child are merged, with the screens (SCRUM-54). |
| M4 – Tasks | Assign tasks, child marks done, assigner sees status | Done. Assign task, child marks done, assigner sees the status, with the screens (SCRUM-54). |

**Changes to the plan (if any):**

- v0.1 was late. It was planned for week 8 and was completed on 2026-11-24, when SCRUM-48 (M2) was merged. The first end-to-end test is in place: Playwright runs in CI (SCRUM-37) with a smoke test that opens the login page. The end-to-end tests for the three critical flows are planned for v0.2.
- M8 started earlier than planned. The AI module (prompt builders, mock and Gemini providers, error handling), the summary endpoint and the summary card with label, sources and feedback were built while M2 was still open, because they did not depend on M5 to M7. M8 moves from "Sprint 4, 5" to "Sprint 3, 4". The summary uses tasks only for now; entries are added after M5 is merged.
- The real Gemini call has not been tested with a key yet. Tests and CI use the mock provider.
- Sprint 4 (M5 to M8, PMP-4, v0.2) is planned from 2026-11-23 to 2026-12-06.

---

## PMP-4. Progress Review: v0.2

**Jira board screenshot:** `docs/img/board-v0.2.png`  

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M5 – Specialist entries | Dated observations, "edited" mark, hidden from the child | Done. Add, edit (with the "edited" mark and an author-only rule), parent read-only view and hiding from the child are merged (SCRUM-55 to SCRUM-58) and covered by API and component tests. |
| M6 – Documents | Upload, list and download PDF or image files, hidden from the child | Done. Upload with type, content and 5 MB checks, list, view and download, and hiding from the child are merged (SCRUM-59 to SCRUM-62). Deleting a document is not a requirement and was not built. |
| M7 – Weekly statistics | Completion rate for a selected week, in total and by development area | Done. Weekly completion rate and rate by area, with access limited to the parent and linked specialists (SCRUM-63 to SCRUM-65). |
| M8 – Role-based AI summary | Summary for parent and specialist, "AI-generated" label, source records, mock mode | Done. Role-based prompts, mock and Gemini providers, label, sources and feedback are merged; the summary also uses the specialist entries since SCRUM-72. |

Quality targets at this point: branch coverage ≥ 40%, end-to-end tests for the 3 critical flows.

- Branch coverage: reached. The last local coverage runs (measured after v0.2, with M5 and M6 included) give 86.6% of branches on the server (285 of 329) and 86.4% on the client (236 of 273).
- End-to-end tests for the 3 critical flows: **not reached at v0.2**. Only the smoke test (the login page opens) existed. See the changes below.

**Changes to the plan (if any):**

- v0.2 was one day late. It was planned for the end of week 10 (2026-12-06) and was tagged on 2026-12-07, at the merge of PR #34 (SCRUM-65). Sprint 4 (2026-11-24 to 2026-12-06) was closed with all its tickets (SCRUM-55 to SCRUM-72) in Done.
- The PMP-4 review itself was not written in week 9. It was written late, together with PMP-5.
- The end-to-end tests for the 3 critical flows were moved to Sprint 5. They could not run before the Playwright configuration started the backend as well as the client, because every flow needs a login. This was fixed in SCRUM-73 (PR #36, 2026-12-11). The tests for all eight requirements were completed in Sprint 5 (see PMP-5).
- M5 and M6 were built as stacked pull requests (each one opened on the branch of the previous one), which made the merge order important. After a team discussion the merge order was fixed (SCRUM-55, then SCRUM-56 to SCRUM-58, then M6).

---

## PMP-5. Progress Review: Final (v1.0)

**Jira board screenshot:** `docs/img/board-v1.0.png`  

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M1 – M4 | Stable, covered by an end-to-end test each | Done. Features are stable (merged since v0.1; a failing date-dependent test in SCRUM-50 was fixed in PR #35). End-to-end tests for M1 (8 tests), M2 (7), M3 (6) and M4 (6) are written and pass. |
| M5 – M8 | Stable, covered by an end-to-end test each | Done. End-to-end tests for M5 (5 tests), M6 (7), M7 (4) and M8 (6) are written and pass; M5 and M6 were merged with SCRUM-73, the others with SCRUM-38. |
| Quality and documentation | Branch coverage ≥ 60%, README install check, final report | Branch coverage: reached (86.6% on the server, 86.4% on the client, last local runs); the CI does not yet fail below a threshold. End-to-end tests: 50 tests pass in two runs in a row (one smoke test and at least one file for each of M1 to M8). Final report: written (`docs/final-report.md`, SCRUM-38). README install check: not yet confirmed from a clean clone. |

**Changes to the plan (if any):**

- The requirement "an end-to-end test for each of M1–M8" is met late. M5 and M6 were done first (SCRUM-73); M1 to M4, M7 and M8 were written on the last day of the sprint together with this review (SCRUM-38). The Playwright configuration starts the backend (seed, mock AI) and runs the tests one after another because they share one SQLite database; there is one test file per module.
- The weekly meeting notes with the test team and the board screenshots were not committed during the project. They are added in SCRUM-74.
- A coverage threshold (60% branches) is not enforced in the CI yet. The measured values are well above the target.
- The v1.0 tag must be placed on the final commit of `main`, after the last merged pull request.

---

## PMP-6. Retrospective

- What worked well in using Jira:
  - The structure of epics, sprints and tickets (SCRUM-nn) gave every branch and pull request a clear link to a requirement. Branch names, commit messages and pull request titles carry the ticket key, so a change can be traced from the board to the code.
  - Sprint goals matched the assignment calendar, and the epic owners (one person per requirement, end to end) made it clear who answers for which feature.
  - Splitting each requirement into small tickets (add, edit, read, hide from the child) kept pull requests small and made review easier.
- What we would do differently:
  - Keep Jira and the repository in step during the sprint. Several epics (M5, M6) stayed in To Do after all their tickets were Done, and the tickets for the end-to-end tests, the coverage threshold and the meeting notes were created only at the end of the project.
  - Write the meeting notes and the PMP reviews every week, as the assignment asks, and not at the end from memory.
  - Build the end-to-end test infrastructure (Playwright starting the backend, a shared login helper) in the first sprint after v0.1, not in the last one. It blocked all login-based tests until PR #36.
  - Avoid stacked pull requests; open every pull request on `main` and merge in small steps.
  - Make tests independent of the current date (a date-dependent test in SCRUM-50 turned the CI red) and decide on a coverage threshold in the CI from the start.
  - Declare AI assistance in every pull request description from the beginning (it is described in the final report).


---
