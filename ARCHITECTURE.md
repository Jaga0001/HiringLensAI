# Architecture

## Entry points

The React workspace mounts from `frontend/src/main.tsx`. Feature components render request entry, requirement health, clarification decisions, and the report. The workspace owns current input, stage, provider state and results. A single active abort controller prevents duplicate runs and ignores stale responses. No workflow is stored after reload.

FastAPI starts from `backend/app/main.py`. Routes validate request DTOs before passing them to the requirement analyzer, report generator, or exporter. Typed errors contain a public code, a human-readable message and a recovery step. Unhandled exceptions produce a sanitized response and only the exception type is logged.

| Component | Responsibility |
| --- | --- |
| `schemas/requests.py` | Hiring input, explanation, budget and provenance types |
| `schemas/health_check.py` | Issue, readiness, known evidence and clarification contracts |
| `schemas/hiring_report.py` | Six-section report, mappings, scorecard and export schemas |
| `services/requirement_analyzer.py` | Stage-one health check and fairness flags |
| `services/llm_client.py` | Exact URL routing, provider contracts, error normalization, retries and repair |
| `services/report_generator.py` | Stage-two authoring or bounded composition, recruiter facts and report metadata |
| `services/validation_service.py` | Provenance, Boolean syntax, salary, fairness and role mapping checks |
| `services/export_service.py` | Markdown and JSON rendering from the validated envelope |

## Request lifecycle

```mermaid
sequenceDiagram
    actor R as Recruiter
    participant U as React
    participant A as FastAPI
    participant P as Live provider or demo composer
    R->>U: Enter hiring brief
    U->>A: POST analyze
    A->>P: Requirement validation
    P-->>A: Typed decisions or validated JSON
    A-->>U: Health check and signed analysis token
    R->>U: Record clarifications and assumptions
    U->>A: POST generate-report
    A->>A: Verify signature and decisions
    A->>P: Generate or select report direction
    P-->>A: Decisions or report draft
    A->>A: Validate evidence, Boolean, salary and scorecard
    A-->>U: Validated report envelope
    R->>U: Export or print
```

## Data integrity

FastAPI signs the canonical hiring input and health check together with HMAC-SHA256. The client returns both plus the signature at step four. Mixed briefs, amended health checks and stale signatures produce HTTP 409. Recruiter clarifications and assumption decisions are intentionally editable. Their IDs must match the signed questions and suggestions exactly. An unanswered clarification must carry an explicit status and null answer. An ephemeral signing key keeps setup simple. A deployment with multiple workers needs the same backend-only `ANALYSIS_SIGNING_KEY` in each.

The only quoted evidence accepted is a contiguous substring of the relevant input, clarification, or accepted assumption. The engine distinguishes sourced facts and inferred recommendations. This proves origin, while substantive relevance is still a human review task. Export revalidates core report invariants and evidence. Export is a standalone renderer for a supplied report, rather than a signed archive or audit system.

## Provider behavior and failure boundaries

The native route accepts typed predicates. The adapter validates finite values between zero and one and uses fixed internal routing thresholds. The report retains qualitative confidence. For chat, the caller chooses JSON object, JSON schema or prompt-only mode based on deployment compatibility. Chat gets one repair request with field paths and validation messages, keeping raw invalid content out of feedback. A malformed native envelope can be retried once with the same typed request.

Transport attempts are individually time-bound. Rate limits and transient transport/server failures have bounded exponential retry. Authentication, unsupported routes, and nontransient request errors fail immediately. Pending browser requests show a skeleton and can be canceled by starting a new analysis.

A report is emitted only after all six sections, scope mappings, Boolean syntax and evidence validate. The server sets compensation provenance and verification status. The work sample and evaluation dimensions require job-relevant evidence and human review. No prompts, credentials, candidate references or provider internals belong in exports.

## Deployment considerations

Serve static assets from `frontend/dist` and route `/api` to FastAPI. Keep keys in the host’s secret manager, configure backend origins and signing key, set an upstream request timeout that matches the chosen retry policy, and disable access logs where they are unnecessary. Isolation, auth, abuse limits, provider data terms and tenancy requirements would need review before offering a public service.

