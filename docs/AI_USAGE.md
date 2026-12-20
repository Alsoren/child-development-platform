## AI Tool Usage Declaration

**Team members:** Mehmet Belen, Ahmet Alp Keleş, Okan Can Nazlı

### Tools used
- Claude (Anthropic), used as a general-purpose coding, planning and writing assistant.

### How AI was used
| Area | Description |
|---|---|
| Task planning | We described each member's skills and strengths to the assistant and used its suggestions as input when splitting work packages and Jira tasks. The final split was decided by the team. |
| Debugging | Error messages and failing tests were discussed with the assistant to find likely causes. Fixes were applied and verified by the member who owned the code. |
| Code explanation | The assistant explained unfamiliar code logic, libraries and patterns so that members could understand modules outside their own area. |
| Module and system understanding | We used the assistant to clarify how modules M1–M8 fit together across frontend, API and database. |
| SRS consistency | Implementation ideas and design decisions were checked against the SRS acceptance criteria to avoid behaviour that conflicts with the requirements. The SRS remained the authoritative source. |
| Documentation (SRS, SDD, PMP) | The team made all decisions (requirements, architecture, data model, work packages, sprint plan, estimates) and gave them to the assistant, which helped write and structure the text of the SRS, SDD and PMP. Members reviewed and corrected the drafts before they were committed through pull requests. |

### What AI was not used for
AI did not decide requirements, design choices, priorities or the project plan. These decisions were made by the team; the assistant only supported their implementation and documentation.

### Review and accountability
All AI-assisted code and documents went through the same pull request review as other work. Code was also covered by the same testing as any other code (Jest/Supertest, Vitest, Playwright, CI). Each member can explain the code and documents they are responsible for.
