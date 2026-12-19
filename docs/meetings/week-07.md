# Meeting Notes – Week 7

- **Dates:** 2026-11-09 – 2026-11-15
- **Format:** Online – team WhatsApp group and GitHub pull request reviews
- **Attendees:** Ahmet Alp, Okan Can Nazlı, Mehmet Belen
- **Sprint:** Sprint 3 (2026-11-02 – 2026-11-22)

## Previous action items

| Action | Owner | Status |
|---|---|---|
| M2 remaining tasks | Ahmet | In progress; SCRUM-45 merged (PR #16) |
| M4 assigner status screen | Okan | In progress (SCRUM-54) |
| Playwright and coverage setup | Mehmet | Done (PR #17, 2026-11-14) |

## 1. Progress

- Playwright E2E setup and coverage reporting (SCRUM-37, Mehmet, PR #17, merged 2026-11-14); the first end-to-end test now runs in CI.
- List linked specialists and the parent’s linked specialists screen (SCRUM-45, Ahmet, PR #16, merged 2026-11-14).

## 2. Review feedback (PR #17)

Raised by Ahmet, all fixed by Mehmet in a follow-up commit:

- The `/api` proxy in `client/vite.config.js` must stay; without it the frontend cannot reach the backend.
- The `e2e/` folder belongs at the repository root, not inside `client/`.
- `test-results/` and `playwright-report/` are added to `.gitignore`.
- E2E tests are added to the CI workflow.

## 3. Decisions

- PR #16 was updated from main after #17 and approved by Mehmet.
- Mid-term checkpoint: section 1 presents this week, our section next week.
- Mehmet picks further Sprint 3 work from the board.

## 4. Action items

| Action | Owner | Jira | Due |
|---|---|---|---|
| Finish M3/M4 screens | Okan | SCRUM-54 | 2026-11-22 |
| Unlink specialist and API rejection | Ahmet | SCRUM-46 | 2026-11-22 |
| Prepare the checkpoint demo | All | – | Week 9 |
