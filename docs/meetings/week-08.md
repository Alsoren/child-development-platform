# Meeting Notes – Week 8

- **Dates:** 2026-11-16 – 2026-11-22
- **Format:** Online – team WhatsApp group and GitHub pull request reviews
- **Attendees:** Ahmet Alp, Okan Can Nazlı, Mehmet Belen
- **Sprint:** Sprint 3 (2026-11-02 – 2026-11-22)

## Previous action items

| Action | Owner | Status |
|---|---|---|
| Finish M3/M4 screens | Okan | Done (PR #18, 2026-11-22) |
| Unlink specialist and API rejection | Ahmet | Done (SCRUM-46, 2026-11-22) |
| Prepare the checkpoint demo | All | In progress |

## 1. Progress

- Schedule and task screens for parent, specialist and child (M3, M4; SCRUM-54, PR #18).
- AI module (SCRUM-69 – SCRUM-71, PR #19):
  - one backend module, provider selected with `AI_PROVIDER` (`mock` or `gemini`);
  - separate prompts for parent and specialist, with no-diagnosis and no-treatment rules;
  - the API key is read only by the backend and never sent to the client;
  - a provider failure returns 502 instead of crashing the request.
- M1 – M4 complete for v0.1: login and roles, linking specialists, weekly schedule, tasks.
- Unlink specialist and reject unlinked specialists in the API (SCRUM-46).

## 2. Decisions

- Ahmet reviews and merges Okan’s PRs #18 and #19 before the sprint ends.
- The AI module is built ahead of plan, because it does not depend on M5 – M7.
- Checkpoint slot assigned by the instructor: 2026-11-23, 11:45 – 12:00. All members attend.

## 3. Action items

| Action | Owner | Jira | Due |
|---|---|---|---|
| Review PRs #18 and #19 | Ahmet | SCRUM-54, SCRUM-70 | 2026-11-22 |
| Merge SCRUM-46 | Okan (review) | SCRUM-46 | 2026-11-23 |
| Checkpoint demo | All | – | 2026-11-23 |
