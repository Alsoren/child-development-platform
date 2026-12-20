# Final Report: Child Development Platform (v1.0)

**Course:** SENG 383 Software Project III, Fall 2026  
**Team:** Kardeşler Software (Ahmet Alp Keleş, Okan Can Nazlı, Mehmet Belen)  
**Repository:** https://github.com/Alsoren/child-development-platform  
**Release:** v1.0

---

## 1. Summary

The Child Development Platform is a web-based decision support platform that brings a child's parents and specialists (teacher, psychologist, doctor and others) around one shared schedule, task list and record of observations. The parent owns the child's data and links specialists by email. A specialist sees only the children linked to them. The child sees only their own tasks and schedule. An AI component writes a weekly summary for each reader according to their role. The AI supports decisions and never makes them: every summary is labelled "AI-generated" and links to the records it is based on.

All eight mandatory requirements (M1 to M8) are implemented. The application runs locally by following the README. It uses only synthetic data created by the seed script.

## 2. Requirements and status

| ID | Requirement | Status | Notes |
|---|---|---|---|
| M1 | Login and roles | Done | Email and password login, JWT with expiry, three roles with their own screens. |
| M2 | Linking specialists | Done | Link and unlink by email. An unlinked specialist is rejected by the API on every child endpoint, because the link is checked in the database on every request. |
| M3 | Weekly schedule | Done | Parent and linked specialists add events; weekly view; upcoming events for the child. |
| M4 | Tasks | Done | Assign a task with a development area and due date; the child marks it done; the assigner sees the status. |
| M5 | Specialist entries | Done | Dated entries by a linked specialist; only the author can edit an entry and an edited entry is marked "edited"; the parent reads the entries (read-only); the child cannot see them. |
| M6 | Documents | Done | Upload, list, view and download PDF, PNG or JPEG files up to 5 MB; the content is checked, not only the file name; the child cannot see them. |
| M7 | Weekly statistics | Done | Task completion rate for a selected week, in total and by development area. |
| M8 | Role-based AI summary | Done | Separate prompts for parent and specialist, "AI-generated" label, source records, helpful/incorrect feedback, mock provider for tests and CI. |

Assumption A5 (SRS): documents are PDF or image (PNG or JPEG), at most 5 MB (5 × 1024 × 1024 bytes) each. Deleting a document is not a requirement and was not built.

## 3. Architecture and design

The system is a three-tier web application.

- **Frontend:** React 19 (Vite), React Router and Tailwind CSS 4. The pages are `ParentPage`, `SpecialistPage` and `ChildPage`, built from section components (schedule, tasks, entries, documents, statistics, AI summary).
- **Backend:** Node.js 22 and Express 5, in layers: routes, controllers, services (business rules) and repositories (SQL), with one set of files per module. Authentication uses JWT; passwords are hashed with bcrypt; file upload uses multer.
- **Database:** SQLite (better-sqlite3). The schema is in `server/src/db/schema.sql`. The seed script creates synthetic demo data and resets the database.
- **AI:** one backend module (`summaryService` with `aiClient`) is the only place that calls the provider. `AI_PROVIDER=mock` returns a fixed sample answer and is used in all tests and CI; `gemini` calls the Gemini API with a key that only the backend reads.

Design rules that shape the system:

1. **Identity and permission are separate.** The token says who the user is. For every request about a child, middleware (`requireChildAccess`) checks the current parent or specialist link in the database. Unlinking a specialist takes effect at once. "No such child" and "not your child" give the same answer, so ids cannot be probed.
2. **The AI gets only allowed records.** The backend selects the records the reader may see and sends only those. A sentence in a prompt is not access control. The prompts also forbid diagnosis and treatment advice.
3. **The application works without the AI.** Tasks, schedule and statistics are ordinary code.

The detailed design is in `docs/SDD.md` and the requirements are in `docs/SRS.md`.

## 4. Testing and quality

| Measure | Result |
|---|---|
| Server tests | Jest and Supertest: authentication, access rules for every role, and each module's API, with coverage. |
| Client tests | Vitest and Testing Library: components, pages, API helpers. |
| Branch coverage, server | 86.6% (285 of 329 branches), line coverage 98.4% (last local run). |
| Branch coverage, client | 86.4% (236 of 273 branches), line coverage 85.0% (last local run). |
| End-to-end tests (Playwright) | 50 tests pass (two runs in a row): the login-page smoke test and one file per module: M1 8 tests, M2 7, M3 6, M4 6, M5 5, M6 7, M7 4, M8 6. |
| Continuous integration | GitHub Actions runs the server tests, the client tests, the client build and the end-to-end tests on every push and pull request, with the mock AI provider. |

The target of branch coverage of at least 60% is reached on both sides. The coverage values above come from the coverage reports of the last local runs; the CI does not yet fail below a threshold.

Access control is tested at the API level for every module: the child, a specialist who is not linked and a parent of another child receive `403` on entries and documents, and the same kind of checks (child and unlinked specialist rejected) run in the end-to-end tests of M2 to M8.

### Known limitations

- The real Gemini provider is not called by the automated tests, by design (they use the mock). The mock and the real provider share the same prompt and parsing code.
- The 5 MB limit follows assumption A5; documents cannot be deleted.
- A coverage threshold is not enforced in the CI.

## 5. Process

- **Jira:** the project SCRUM with one epic per work package (M1 to M8 and PMP-1 to PMP-6) and five two-week sprints that follow the assignment calendar. Almost every branch, commit and pull request carries its ticket key (for example `SCRUM-59-documents`).
- **Pull requests and review:** every change went into `main` through a pull request with a review by a team member. The review comments led to real changes, for example the decision to show entries to the parent as read-only and to limit entry text to 2000 characters (PR #28).
- **Releases:** v0.0 (walking skeleton), v0.1 (M1 to M4), v0.2 (M1 to M8) and v1.0. v0.1 and v0.2 were each one to two days late (see PMP-3 and PMP-4).
- **Test team and meetings:** the weekly meetings with the test team are documented in `docs/meetings/` (SCRUM-74, added together with the board screenshots).
- The Project Management Plan (`docs/PMP.md`) records the plan, the progress reviews and the retrospective.

## 6. Use of AI coding assistants (declaration)

Coding assistants were used in this project. Following the assignment policy, the use is declared here, AI-generated code went through the same pull request review and CI as all other code, and every team member can explain the code they are responsible for.

| Member | Tool | Used for |
|---|---|---|
| Mehmet Belen | Claude (Anthropic): chat and Claude Code | Support while implementing M5 (entries) and M6 (documents) on the server and the client, including their unit and component tests; help with writing and debugging the Playwright end-to-end tests (M1 to M8) and the Playwright configuration change (SCRUM-73); a second look at the boundary cases of the upload rules; help with reviewing a teammate's pull request; help with drafting the PMP-4 to PMP-6 sections and this report. The output was read, run and corrected by the author before it was committed. |
| Ahmet Alp Keleş | Claude Sonnet 5.5 (Anthropic) | Reviewing and revising code written for the project, mainly as a second pass to verify correctness and catch issues before pull requests; obtaining alternative ideas and approaches during implementation; optimisation suggestions for existing code; and support in tracking project progress and planning the work. The majority of the usage consisted of code review and verification rather than generation. |
| Okan Can Nazlı | Claude Sonnet 5.5 (Anthropic) | Support while implementing M3 (schedule: add event, weekly view, upcoming events), M4 (tasks: assign, weekly list, mark done, schedule and task screens) and M8 (AI module with mock mode, prompts and key safeguards, parent and specialist summary endpoints, label, sources and feedback, entries of the week in the summary), including debugging errors and failing tests; explanations of code logic, the modules and the overall system, so that code outside their own area could be understood; help with splitting the work into tasks according to each member's skills; checking implementation ideas against the SRS acceptance criteria to avoid conflicts with the requirements; help with writing and structuring the SRS, SDD and PMP text from decisions made by the team. The output was read, run and corrected by the author before it was committed. |

How the output was checked:

- The author ran the full test suites locally (server, client, build, end-to-end) and the CI ran them again on every pull request. Code written with the assistant was read by the author before it was committed, and reviewed by a teammate in the pull request. The end-to-end test pull request (#36) says in its description that the assistant was used.
- Facts in the documents (numbers, dates, ticket keys) were checked against the repository and Jira, not taken from the assistant's memory.
- The assistant could not push to the team's repository (it had at most read-only access to the public repository), and it never saw real personal data; the project contains only synthetic data.

## 7. Team contributions

| Member | Main responsibility |
|---|---|
| Ahmet Alp Keleş | M1 login and roles, M2 linking specialists, M7 weekly statistics (epic ownership in PMP-2). |
| Okan Can Nazlı | M3 weekly schedule, M4 tasks, M8 role-based AI summary (epic ownership in PMP-2); code review of team pull requests. |
| Mehmet Belen | M5 specialist entries, M6 documents, end-to-end tests for M1 to M8, PMP-4 to PMP-6 and this report. |

## 8. Lessons learned (short)

The full retrospective is in PMP-6. In short: the ticket-based workflow (epic, ticket, branch, pull request) made changes easy to trace and review. What we would change is the timing: the end-to-end test infrastructure, the weekly meeting notes and the weekly PMP reviews should have been done in the sprint they belong to and not at the end, and pull requests should go straight to `main` and not be stacked on each other.

## 9. How to run

See `README.md`: install the server and the client, run `npm run seed`, start both with `npm run dev`, and open http://localhost:5173. Demo accounts and their password are listed in the README. The end-to-end tests start the backend and the client themselves: `cd e2e && npm install && npx playwright install chromium && npm test`.
