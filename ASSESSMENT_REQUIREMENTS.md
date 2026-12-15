# Thinkbridge Assignment 1 coverage

Source: `AI_Hiring_Intelligence_Challenge_Brief.docx`, reviewed from the assessment file supplied in Downloads. The challenge contains two assignments. This submission covers the Hiring Intelligence / MI Report Generator. Assignment 2 and the in-session team split, presenter nomination and optional consultation are outside this solo product submission.

**Verified** indicates a completed feature checked through the backend tests or HTTP run. **Implemented, browser pending** indicates code or tests are present and the browser build still needs verification. **Pending external access** means the provider credential, deployment or external data is needed.

| Challenge requirement | Implementation | Status |
| --- | --- | --- |
| Accept a natural-language brief, including vague or incomplete inputs | [Request schema](backend/app/schemas/requests.py), [request form](frontend/src/features/hiring-request/request-form.tsx), [sample briefs](backend/app/fixtures/sample_requests.json) | Verified API, browser pending |
| Validate first and identify missing context, ambiguous terms, competing priorities and risky assumptions | [Analyzer](backend/app/services/requirement_analyzer.py), [typed health check](backend/app/schemas/health_check.py), [health cards](frontend/src/features/health-check/health-panel.tsx) | Verified API, browser pending |
| Ask focused questions, avoid redundant questions and record assumptions when answers are absent | [Analyzer](backend/app/services/requirement_analyzer.py), [health fixtures](backend/app/fixtures/sample_health_checks.json), [clarification panel](frontend/src/features/clarification/clarification-panel.tsx) | Verified for sample API cases, browser pending |
| Recommend title, seniority, employment type, business outcome, scope, responsibilities, must-have and good-to-have skills, experience, location and interview stages | [Role definition](backend/app/schemas/hiring_report.py), [report generator](backend/app/services/report_generator.py) | Verified six-section API payload |
| Include success measures and a role definition usable by a recruiter | [Report generator](backend/app/services/report_generator.py), [demo output](examples/detailed.json) | Verified API |
| Define ideal and minimum viable profiles, transferable skills, adjacent titles, source-company categories, industry backgrounds and talent pools | [Role fixtures](backend/app/fixtures/sample_reports.json), [candidate schema](backend/app/schemas/hiring_report.py) | Verified API |
| Provide LinkedIn, general Boolean and job-board searches, source channels and alternate sourcing strategies | [Sourcing schema](backend/app/schemas/hiring_report.py), [Boolean validation](backend/app/services/validation_service.py), [report UI](frontend/src/features/hiring-report/report-panel.tsx) | Verified API and exports, browser copy pending |
| Show a real shortlist only if supplied a genuine data source; avoid invented candidates and search claims | [Sourcing notice](backend/app/config.py), [report prompts](backend/app/prompts/report_generator.py) | Verified strategy-only output; no data source supplied |
| Provide resume filters, justified knockouts, screening questions, an interview scorecard, work sample, rubric and red flags | [Selection schema](backend/app/schemas/hiring_report.py), [generator](backend/app/services/report_generator.py) | Verified API |
| Use 30/25/20/15/10 scoring and tie criteria to an outcome, skill or responsibility | [Weights](backend/app/schemas/hiring_report.py), [mapping validation](backend/app/services/validation_service.py) | Verified exact weights and rejection of invalid mappings |
| Include salary range where defensible, geography, level, niche factors, employment, positioning and rationale | [Compensation schema](backend/app/schemas/hiring_report.py), [generator](backend/app/services/report_generator.py) | Verified user-budget labeling and unavailable state |
| State salary sources, confidence and caveats, with no fabricated market precision | [Validation](backend/app/services/validation_service.py), [compensation report UI](frontend/src/features/hiring-report/report-panel.tsx) | Verified API guardrail; no market source supplied |
| Include all six required sections and explain knowns, unknowns, ambiguity, contradictions and assumptions | [Report schema](backend/app/schemas/hiring_report.py), [exports](backend/app/services/export_service.py) | Verified API and both downloads |
| Protect candidate privacy, exclude protected traits and preserve human responsibility | [Fairness checks](backend/app/services/validation_service.py), [prompt policy](backend/app/prompts/health_check.py), [disclaimer](backend/app/config.py) | Verified tested fairness examples and disclaimer; review needed for untested phrasings |
| Separate evidence from inference and mark uncertainties | [Evidence types](backend/app/schemas/requests.py), [source checks](backend/app/services/validation_service.py), [evidence drawers](frontend/src/components/evidence.tsx) | Verified quote matching and rejection of fabricated quotes; browser pending |
| Use supplied model API, show chosen model and explain why | [Adapter](backend/app/services/llm_client.py), [README](README.md), [model badge](frontend/src/pages/workspace.tsx) | Provider contract documented and mock-tested; authenticated call pending external access |
| Use schema/validated JSON, guarded prompts and clear errors for missing key, malformed provider response and timeout | [Provider](backend/app/services/llm_client.py), [API errors](backend/app/main.py), [workflow tests](backend/tests/test_workflow.py) | Verified backend |
| Use sample or consented data and avoid logging sensitive input | [Demo fixtures](backend/app/fixtures), [logging](backend/app/utils/logging.py), [architecture](ARCHITECTURE.md) | Verified sample data and sanitized errors |
| Clear input, visible processing, readable output and live or recorded ten-minute demonstration | [Workspace](frontend/src/pages/workspace.tsx), [feedback](frontend/src/components/feedback.tsx), [demo script](DEMO_SCRIPT.md) | Implemented, browser pending |
| Retain sample input and output, model rationale, limitations and runnable source | [Samples](examples), [README](README.md), [technical Q&A](DEMO_SCRIPT.md), [test results](TEST_RESULTS.md) | Source, actual API recordings and documentation present |

## Requested submission extensions

| Extension | Implementation and check |
| --- | --- |
| CORS, stateless request signatures and stale-state invalidation | [FastAPI setup](backend/app/main.py), [signed analysis](backend/app/api/routes.py), [workspace invalidation](frontend/src/pages/workspace.tsx). Backend 409 tested. Browser test pending. |
| Offline demo with visible model and mode | [Fixtures](backend/app/fixtures), [backend tests](backend/tests/test_workflow.py), [workspace badges](frontend/src/pages/workspace.tsx). Mode and synthetic model verified in API. |
| JSON, Markdown and print / PDF | [Exports](backend/app/services/export_service.py), [report interface](frontend/src/features/hiring-report/report-panel.tsx), [print CSS](frontend/src/index.css). JSON and Markdown tested. Browser printing pending. |
| Robust error states, skeleton, retry and prevention of duplicate runs | [Provider handling](backend/app/services/llm_client.py), [workspace](frontend/src/pages/workspace.tsx), [feedback](frontend/src/components/feedback.tsx). Backend checks passed and browser tests are included. |
| Automated backend and frontend workflow tests | [Backend tests](backend/tests), [browser tests](frontend/tests), [actual results](TEST_RESULTS.md). |

