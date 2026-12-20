# Meeting Notes – Week 10

- **Dates:** 2026-11-30 – 2026-12-06
- **Format:** Online – team WhatsApp group and GitHub pull request reviews
- **Attendees:** Ahmet Alp, Okan Can Nazlı, Mehmet Belen
- **Sprint:** Sprint 4 (2026-11-24 – 2026-12-06), goal: M5–M8, coverage ≥ 40%, E2E for 3 critical flows, PMP-4 (v0.2)

## Previous action items

| Action | Owner | Status |
|---|---|---|
| M5 – Specialist entries | Mehmet | Done (PRs #27, #28, #31) |
| M6 – Documents | Mehmet | Done (PRs #30, #31) |
| M7 – Weekly statistics | Ahmet | Done (PRs #32 – #34) |
| M8 – Entries in the summary | Okan | Done (PR #29) |

## 1. Progress

| Jira | Work | Owner | PR |
|---|---|---|---|
| SCRUM-55 | M5 – Add dated observation | Mehmet | #27 |
| SCRUM-56 – 58 | M5 – Edit with “edited” mark, read entries, hidden from child | Mehmet | #28, #31 |
| SCRUM-59 – 62 | M6 – Upload, list, view/download, hidden from child | Mehmet | #30, #31 |
| SCRUM-63 – 65 | M7 – Weekly rate, rate by area, access check | Ahmet | #32 – #34 |
| SCRUM-72 | M8 – Week’s entries in the summary | Okan | #29 |

Sprint 4 closed on 2026-12-07 with all tasks merged.

## 2. Review feedback

- SCRUM-55 (#27) approved by Okan.
- SCRUM-56 (#28): Okan requested changes; Mehmet fixed them. Entries are shown read-only to the parent and limited to 2000 characters.
- M6 (#30): no edit or delete for uploaded documents, because the SRS does not require it.
- M7 PRs (#32 – #34) reviewed by Okan and Mehmet.

## 3. Decisions

- The M5 and M6 PRs were stacked on each other. #28 and #30 were merged into their base branches instead of main, because the base branches were not deleted. Fix: a new PR from `SCRUM-56-edit-entry-edited-mark` to main (#31), approved by Mehmet.
- From now on, PRs target main, or the base branch is deleted right after merging so that GitHub retargets the next PR.
- All PRs were reviewed and merged before the sprint deadline.

## 4. Action items

| Action | Owner | Jira | Due |
|---|---|---|---|
| Plan Sprint 5 (v1.0) | Ahmet | – | 2026-12-07 |
| E2E tests for the critical flows | Mehmet | – | Sprint 5 |
| PMP-4 | Mehmet | SCRUM-8 | Sprint 5 |
