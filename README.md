# HiringLens AI

HiringLens AI turns an incomplete or contradictory hiring brief into a structured, recruiter-ready hiring plan. It checks the brief for gaps, conflicts, and fairness issues first, lets the recruiter resolve clarifications and assumptions, and then generates a six-section report with grounded evidence, sourcing queries, an interview roadmap, and compensation guidance.

## How the workflow works

```mermaid
flowchart LR
    UI["React workspace"] -->|"1. POST /api/v1/hiring/analyze"| Analyze["Requirement health check"]
    Analyze -->|"Readiness, issues, questions, HMAC token"| Clarify["2. Recruiter clarifications & assumptions"]
    Clarify -->|"3. POST /api/v1/hiring/generate-report"| Generate["Report generator + validation"]
    Generate -->|"Live mode"| Market["ESCO + JSearch + Tavily"]
    Generate -->|"4. Validated envelope"| Export["Web dashboard, PDF, JSON, Markdown"]
```

1. **Analyze the brief (`POST /api/v1/hiring/analyze`):** Evaluates the hiring request (and optional location, employment type, budget, and business context) to extract known facts, surface missing context or contradictions, flag fairness/prompt-injection issues, and produce 0 or 3–6 targeted clarification questions plus suggested assumptions.
2. **Clarify & confirm:** Recruiters answer or skip questions and accept, edit, or reject AI assumptions. Downstream edits automatically invalidate stale analyses/reports.
3. **Generate the report (`POST /api/v1/hiring/generate-report`):** Verifies the signed `analysis_token`, resolves any structured or clarified planning budget, optionally enriches with live market intelligence (ESCO occupation data, JSearch postings/salary estimates, Tavily research), and validates a six-section report:
   - **A. Requirement Health Check**
   - **B. Recommended Role Definition** (including 30/60/90-day milestones)
   - **C. Candidate Target** (ideal vs. minimum viable profiles, adjacent titles, transferable skills)
   - **D. Discovery and Sourcing Plan** (LinkedIn, General Boolean, and Job-board search strings)
   - **E. Selection and Evaluation Plan** (5-dimension scorecard with fixed `30/25/20/15/10` weights, knockouts, work sample, interview roadmap)
   - **F. Compensation View** (user planning budget vs. observed employer pay cohorts when available)
4. **Export:** Revalidates the report via `POST /api/v1/hiring/export` for JSON or Markdown downloads, or renders an Executive / Detailed A4 PDF in the browser.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Radix Dialog, Lucide icons, Recharts, `@react-pdf/renderer`, and `pdf-lib`.
- **Backend:** Python 3.11+ (3.12 in Docker), FastAPI, Pydantic v2, HTTPX, and `python-dotenv`.
- **Modes:** Offline **Demo mode** (deterministic rules and fixtures, no external calls) and **Live mode** (Microsoft SystemOne Decision API or OpenAI-compatible Chat Completions).

## Quick start with Docker

Requires Docker and Docker Compose 2.24+:

```sh
docker compose up --build
```

- Opens at [http://localhost:8080](http://localhost:8080) (override port with `HIRINGLENS_PORT`).
- Starts in **demo mode** if `backend/.env` is not present.
- Nginx serves `frontend/dist` and proxies `/api/` to FastAPI (`backend:8000`).

For live inference with Docker, copy `backend/.env.example` to `backend/.env`, set `DEMO_MODE=false` and your provider credentials, then run `docker compose up --build`.

## Local development (without Docker)

Prerequisites: **Python 3.11+** and **Node.js 22.12+**. Run the backend and frontend in separate terminals.

### 1. Backend (demo mode)

**Windows PowerShell:**

```powershell
cd backend
py -3 -m venv .venv
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DEMO_MODE = 'true'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

**macOS / Linux:**

```sh
cd backend
python3 -m venv .venv
cp .env.example .env
.venv/bin/python -m pip install -r requirements.txt
DEMO_MODE=true .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

### 2. Frontend

```sh
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://127.0.0.1:8000` by default.

## Configuration

Copy `backend/.env.example` to `backend/.env` and set `DEMO_MODE=false` for live inference.

### Backend environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DEMO_MODE` | `false` (`true` in Docker without `.env`) | Use deterministic synthetic fixtures instead of calling external LLM/market APIs |
| `LLM_PROVIDER` | `systemone` | `systemone` (Microsoft Decision endpoint) or `chat` (Chat Completions) |
| `LLM_API_KEY` | `""` | Provider API key (backend only) |
| `LLM_ENDPOINT` | Azure SystemOne URL | Complete HTTPS endpoint URL for the configured provider |
| `LLM_MODEL` | `""` | Model or deployment name |
| `LLM_AUTH` | `api-key` | Chat auth header mode: `api-key` or `bearer` (`systemone` always uses `api-key`) |
| `LLM_RESPONSE_FORMAT` | `json_object` | Chat response format: `json_object`, `json_schema`, or `prompt` |
| `LLM_TIMEOUT_SECONDS` | `90` | Per-attempt HTTP timeout (`0.1`–`300`) |
| `LLM_MAX_RETRIES` | `2` | Bounded retries for transient errors/rate limits (`0`–`4`) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins |
| `ANALYSIS_SIGNING_KEY` | Random per-process secret | Shared HMAC-SHA256 key for `analysis_token` (required for multi-worker deployments) |
| `JSEARCH_API_KEY` | `""` | Optional OpenWeb Ninja JSearch API key for job postings and salary estimates |
| `JSEARCH_RAPIDAPI_KEY` | `""` | Optional RapidAPI JSearch key (used if `JSEARCH_API_KEY` is unset) |
| `TAVILY_API_KEY` | `""` | Optional Tavily API key for allowlisted labor market, interview, and salary research |

### Frontend / Compose environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `HIRINGLENS_PORT` | `8080` | Host port exposed by `compose.yaml` |
| `API_PROXY_TARGET` | `http://127.0.0.1:8000` | Vite dev/preview proxy target for `/api` |
| `PYTHON_EXECUTABLE` | `python` | Python binary path used by Playwright's backend `webServer` |
| `PLAYWRIGHT_CHROMIUM_CHANNEL` | Browser default | Optional Chromium channel override for Playwright |

### Provider examples

**Groq (`openai/gpt-oss-20b`):**

```dotenv
DEMO_MODE=false
LLM_PROVIDER=chat
LLM_ENDPOINT=https://api.groq.com/openai/v1/chat/completions
LLM_MODEL=openai/gpt-oss-20b
LLM_AUTH=bearer
LLM_RESPONSE_FORMAT=json_object
LLM_API_KEY=your-groq-key
```

> Note: For `openai/gpt-oss-20b` on Groq, the backend uses compact signal extraction and composes report prose from validated role templates and user evidence, with optional LLM interview roadmap generation. On Groq `gpt-oss-20b` / `gpt-oss-120b`, strict `json_schema` is tried first with fallback to `json_object` if rejected.

**OpenRouter (`nvidia/nemotron-3-ultra-550b-a55b`):**

```dotenv
DEMO_MODE=false
LLM_PROVIDER=chat
LLM_ENDPOINT=https://openrouter.ai/api/v1/chat/completions
LLM_MODEL=nvidia/nemotron-3-ultra-550b-a55b
LLM_AUTH=bearer
LLM_RESPONSE_FORMAT=json_object
LLM_API_KEY=your-openrouter-key
```

### Live market & occupation research

In live mode (`DEMO_MODE=false`), report generation automatically runs:
- **ESCO occupation lookup:** Queries the public European Commission ESCO API (`ec.europa.eu/esco/api`) with a generic occupation title (no API key required).
- **JSearch & Tavily (if configured):** Fetches comparable job postings, provider salary estimates, and allowlisted web research (government/labor stats and official company career pages). Identical queries are cached in-memory for 15 minutes per process.
- **Pay cohort rule:** Observed market salary ranges are computed only when at least **5 comparable, dated, full-time disclosures** from at least **3 distinct employers** share the same city, seniority band, currency, and pay basis (`base` or `total`).

## Guardrails & trust boundaries

- **Fairness blocking:** Regex rules (`FAIRNESS`) and model fairness signals detect discriminatory screening criteria (age, gender, caste/religion/race/marital status, photo, nationality, disability/parental status), mark readiness as `blocked`, and reject report generation with HTTP `422`.
- **Prompt-injection isolation:** System prompts treat all user inputs and fetched web excerpts as untrusted data; inputs are sent in a separate `user` message and injection-like phrases are flagged as `risky_assumption`.
- **Grounded evidence & anti-fabrication:** Every quoted `EvidenceReference` must match an exact contiguous substring of the original request, clarification answer, or accepted assumption. Report validation blocks fabricated numeric salary figures, ungrounded URLs, invented market demand percentages, candidate-discovery claims, invalid Boolean syntax, and scorecard criteria that do not map to `role` fields.
- **Tamper & privacy controls:** `/api/v1/hiring/analyze` signs the request and health check with HMAC-SHA256 (`analysis_token`); `/api/v1/hiring/export` revalidates the full envelope before exporting. All `/api` responses set `Cache-Control: no-store`, unhandled errors are sanitized, and `httpx` logging is capped at `WARNING`.

## API endpoints

| Method & Path | Description |
| --- | --- |
| `GET /api/health` | Runtime mode (`demo` / `live`), provider, model label, and config error status |
| `GET /api/v1/examples` | Three sample hiring briefs (`vague`, `contradictory`, `detailed`) |
| `POST /api/v1/hiring/analyze` | Stage 1 requirement health check and signed `analysis_token` |
| `POST /api/v1/hiring/generate-report` | Stage 2 six-section report envelope, budget resolution, and market/ESCO research |
| `POST /api/v1/hiring/export` | Revalidates and downloads the report as `json` or `markdown` |

Interactive OpenAPI docs are available at `http://127.0.0.1:8000/docs` when the backend is running.

## Tests & utilities

**Backend tests** (run from `backend/`):

```sh
python -m unittest discover -s tests -v
# or
python -m pytest -q
```

**Opt-in live provider smoke test** (requires `DEMO_MODE=false` and valid keys in `backend/.env`):

```sh
RUN_LIVE_LLM_TESTS=1 python -m pytest tests/test_live.py -q
```

**Frontend tests & build** (run from `frontend/`):

```sh
npm run test:state
npm run build
# On restricted Windows environments, if Vite config loading fails:
npm run build -- --configLoader runner
```

**Browser E2E tests** (run from `frontend/`):

```sh
npx playwright install chromium
npm test
```

**Regenerate demo fixtures** (run from `backend/`):

```sh
python scripts/record_demo.py
```

## Project structure

```text
├── backend/
│   ├── app/
│   │   ├── api/routes.py               # FastAPI endpoints & HMAC token signing
│   │   ├── config.py                   # Env settings, notices, disclaimers
│   │   ├── fixtures/                   # Sample briefs, health rules, role templates
│   │   ├── prompts/                    # System prompts & signal predicates
│   │   ├── schemas/                    # Strict Pydantic v2 contracts
│   │   ├── services/                   # Analyzer, LLM client, market, budget, validation, export
│   │   └── utils/                      # Typed errors and sanitized logging
│   ├── scripts/record_demo.py          # Generates JSON snapshots in examples/
│   └── tests/                          # Workflow, market, and opt-in live tests
├── frontend/
│   ├── src/
│   │   ├── components/                 # Shared UI primitives, evidence drawers, feedback
│   │   ├── features/
│   │   │   ├── hiring-request/         # Brief entry form & optional context chips
│   │   │   ├── health-check/           # Readiness & issue summary view
│   │   │   ├── clarification/          # Guided Q&A, assumption review, conflict checks
│   │   │   └── hiring-report/          # 6-section dashboard, charts, roadmap, PDF export
│   │   ├── pages/workspace.tsx         # Top-level workflow shell & abort handling
│   │   └── services/api.ts             # Typed REST client
│   ├── tests/                          # Playwright E2E and PDF verification specs
│   └── workflow-tests/                 # Node unit tests for workflow state & review utils
├── examples/                           # Recorded demo API outputs
├── ARCHITECTURE.md                     # Detailed lifecycle and integrity notes
├── ASSESSMENT_REQUIREMENTS.md          # Challenge requirements traceability
└── TEST_RESULTS.md                     # Recorded verification log
```

## Known limitations

- **In-memory session:** The frontend stores workflow state in React state only; reloading the browser resets the session.
- **Single-process defaults:** Without `ANALYSIS_SIGNING_KEY` set, `analysis_token` validation fails (`409 stale_analysis`) across multiple backend workers, and `MarketQueryCache` is per-process.
- **Template vs. generative paths:** `DEMO_MODE`, `systemone`, and Groq `openai/gpt-oss-20b` compose report copy from role templates and user evidence rather than open-ended prose.
- **Human review required:** Automated fairness checks and quote matching do not replace human recruiter and legal/HR review.
