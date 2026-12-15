# HiringLens AI

HiringLens AI turns an unclear hiring request into a recruiter-ready plan. It checks the brief first, gives the recruiter a chance to resolve gaps, and produces a six-section report that preserves the hiring team's evidence and uncertainty.

This repository implements Assignment 1 of the Thinkbridge **AI Hiring Intelligence Challenge** for the AI Native Product Engineer – Generalist assessment.

## What recruiters can do

- Analyze a vague, contradictory or detailed hiring brief in one field.
- Review exact input excerpts, readiness, priorities and hiring risks.
- Review one clarification at a time. Pick a suggested answer, choose **Other** to type an alternative, or skip the question. Then review assumptions and edit, accept or reject them.
- Review the executive summary, numbered interview rounds, role, candidate targets, Boolean sourcing queries, evaluation scorecard and compensation guidance.
- Live reports include sourced duties and skills when the European Commission’s ESCO catalog returns a close occupation match. The catalog receives a generic occupation title. Employer-specific details still come from the brief and clarifications. [ESCO web-service API](https://esco.ec.europa.eu/en/use-esco/use-esco-services-api/esco-web-service-api)
- Inspect the basis for recommendations, copy search queries, export JSON or Markdown, and print to PDF.
- Run an explicitly labeled offline demo with synthetic fixtures or configure live inference.

## Stack and architecture

React, TypeScript, Vite, Tailwind CSS, local shadcn/ui components, Lucide, React Hook Form and Zod. Python 3.11+, FastAPI, Pydantic v2, HTTPX, python-dotenv and Pytest-compatible tests. Playwright covers the browser workflow against the demo API.

```mermaid
flowchart LR
    UI["React workspace"]
    API["FastAPI REST"]
    A["1. Validate hiring brief"]
    C["2. Refine with recruiter input"]
    R["3. Generate report"]
    V["Validation and provenance"]
    E["JSON / Markdown export"]
    P["Provider adapter"]
    L["SystemOne or generative chat"]
    D["Offline synthetic fixtures"]
    UI <--> API
    API --> A --> C --> R --> V --> E
    A --> P
    R --> P
    P --> L
    A -. demo .-> D
    R -. demo .-> D
```

## Run with Docker

With Docker running and Docker Compose 2.24 or newer installed, run this from the project root:

```sh
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). The first build downloads base images and dependencies. Compose starts in **demo mode** when `backend/.env` is absent. The frontend serves the production build and proxies `/api` to FastAPI over the Compose network.

For live inference, copy `backend/.env.example` to `backend/.env`, set `DEMO_MODE=false`, and fill in the backend provider settings below. Run the same command to apply the configuration. Compose passes that file to FastAPI at runtime. The Docker build contexts exclude environment files.

Stop the stack with `docker compose down`. To choose a different local port, set `HIRINGLENS_PORT` in your shell before starting.

## Start in demo mode without Docker

Prerequisites are Python 3.11 or newer and Node.js 22.12 or newer. Use two terminals from the project root. The frontend proxies `/api` to `http://127.0.0.1:8000`.

### Windows PowerShell · backend

```powershell
cd backend
py -3 -m venv .venv
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DEMO_MODE = 'true'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

If your Windows Python installation uses the `python` command without the launcher, use `python -m venv .venv` in the first step.

### macOS and Linux · backend

```sh
cd backend
python3 -m venv .venv
cp .env.example .env
.venv/bin/python -m pip install -r requirements.txt
DEMO_MODE=true .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

### Windows, macOS and Linux · frontend

```sh
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, select **Vague request**, and run the analysis. Exercise both report generation options. **Demo mode** and **Synthetic fixtures** are visible in the navigation. To build, run `npm run build`; for local built-asset preview, run `npm run preview` while the backend is running. A deployment should serve the build and reverse-proxy `/api` to FastAPI under the same origin.

## Configure live inference

1. Copy the values from `backend/.env.example` into `backend/.env`. Set the API key on the backend only.
2. Set `LLM_MODEL` to the actual deployment name from the provider.
3. Set `DEMO_MODE=false` and remove any existing `DEMO_MODE=true` shell override. Restart FastAPI.
4. Verify the local `/api/health` configuration status, then run the opt-in smoke test below. A healthy configuration does not certify access to the deployment.

| Variable | Purpose |
| --- | --- |
| `LLM_API_KEY` | Backend-only deployment credential |
| `LLM_ENDPOINT` | Exact complete endpoint. The example uses the employer URL. |
| `LLM_MODEL` | Deployment name, as supplied by the provider |
| `LLM_PROVIDER` | `systemone` by default, or `chat` for a verified generative deployment |
| `LLM_AUTH` | Chat authentication as `api-key` or `bearer`. SystemOne uses `api-key`. |
| `LLM_RESPONSE_FORMAT` | For chat, `json_object`, `json_schema` or `prompt`, depending on deployment support |
| `LLM_TIMEOUT_SECONDS` | Per-attempt timeout, default 90 seconds |
| `LLM_MAX_RETRIES` | Bounded transient retries, default 2 |
| `DEMO_MODE` | Explicit offline synthetic mode |
| `CORS_ORIGINS` | Comma-separated allowed browser origins for cross-origin deployments |
| `ANALYSIS_SIGNING_KEY` | Optional shared secret for analysis integrity across backend workers. Defaults to a random per-process key. |
| `API_PROXY_TARGET` | Optional Vite-side API proxy override. The browser still uses relative `/api` routes. |

### Groq · GPT-OSS 20B

In `backend/.env`, set the existing values below. Use a Groq API key for `LLM_API_KEY`.

```dotenv
LLM_API_KEY=your-groq-key
LLM_ENDPOINT=https://api.groq.com/openai/v1/chat/completions
LLM_MODEL=openai/gpt-oss-20b
LLM_PROVIDER=chat
LLM_AUTH=bearer
LLM_RESPONSE_FORMAT=json_object
DEMO_MODE=false
```

Run `docker compose up --build -d`, or restart FastAPI for a direct install. GPT-OSS 20B returns short decisions for the health check and classifies the confirmed scope for the report. The backend assembles the questions and composes all six report sections from role templates and recorded evidence. For Groq GPT-OSS 20B and 120B, the app requests a strict response schema in the existing structured output modes. If Groq explicitly rejects the schema, the app retries in JSON Object Mode. Local validation checks evidence, questions, and report consistency. [Groq GPT-OSS 20B model card](https://console.groq.com/docs/model/openai/gpt-oss-20b) · [Groq API reference](https://console.groq.com/docs/api-reference)

### OpenRouter · NVIDIA Nemotron 3 Ultra

Use the existing keys in `backend/.env`. Replace the credential with your OpenRouter API key and keep any other settings you already use.

```dotenv
LLM_API_KEY=your-openrouter-key
LLM_ENDPOINT=https://openrouter.ai/api/v1/chat/completions
LLM_MODEL=nvidia/nemotron-3-ultra-550b-a55b
LLM_PROVIDER=chat
LLM_AUTH=bearer
LLM_RESPONSE_FORMAT=json_object
DEMO_MODE=false
```

Apply the settings with `docker compose up --build -d`, or restart FastAPI if you run it directly. Check `/api/health` for live mode and the selected model. The app asks OpenRouter to route JSON requests to providers that support the requested format. If OpenRouter explicitly rejects the format, a bounded retry requests JSON in the prompt. Responses are validated locally in both cases. An HTTP 402 means you should check account credits and the API key spending limit. This model ID uses paid inference. [OpenRouter model and pricing](https://openrouter.ai/nvidia/nemotron-3-ultra-550b-a55b) · [Provider routing](https://openrouter.ai/docs/guides/routing/provider-selection)

### Employer endpoint and model choice

The supplied path is `/providers/microsoft/v1/systemone`. Microsoft documents a POST to that exact route with `model` set to a deployment name, backend `api-key` authentication, a `state` object and named typed `questions`. The adapter reads `answers.<question>.noul`. It never derives a chat URL from that endpoint. The protocol supports bounded decisions and does not author free-form reports. [Microsoft Foundry SystemOne documentation](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/how-to/use-foundry-models-microsoft-decision)

Microsoft Decision is appropriate for bounded questions about gaps, contradictions, and broad role scope. On this path the backend composes the six sections from structured decisions, role templates and the recruiter’s evidence. The second inference uses the amended brief to choose the report direction. The exact Thinkbridge deployment name and key were absent at implementation time, and this environment could not connect to that host. The native contract and two-stage integration were exercised with HTTPX mocks. Live employer inference remains pending.

For a verified chat deployment with reliable instruction following and structured JSON, the configurable chat adapter can generate bespoke content beyond the starter role families. Provide its full URL, deployment, authentication and supported response format. Each response is Pydantic-validated regardless of provider-side support. No independent generative deployment was supplied or benchmarked. [Microsoft Foundry Chat Completions quickstart](https://learn.microsoft.com/en-us/azure/ai-foundry/openai/chatgpt-quickstart)

## Workflow and API

| Method and path | Result |
| --- | --- |
| `GET /api/health` | Mode, provider, selected deployment and local configuration status |
| `GET /api/v1/examples` | Three sample briefs |
| `POST /api/v1/hiring/analyze` | Typed issues, known facts, readiness, questions, suggested assumptions and signed analysis token |
| `POST /api/v1/hiring/generate-report` | Validated report envelope containing the original brief, answer and assumption decisions, model and generation time |
| `POST /api/v1/hiring/export` | Validated JSON or Markdown attachment |

Interactive OpenAPI is served at `http://127.0.0.1:8000/docs`. Browser printing uses the same validated report and expands the evidence panels for printing. The interface invalidates affected downstream results when the brief or the clarification decisions change. Changes to the brief invalidate the server-side analysis signature too.

## Trust boundaries

- System instructions and recruiter input travel separately. The backend has no model-controlled tools or command execution. Chat failures receive one schema-repair request with bounded validation feedback. Transport failures are handled separately and never swap modes.
- Evidence references identify an input field, a clarification ID or an accepted assumption ID. The server checks quoted text against that source. External citations are unsupported without external source data. Qualitative confidence conveys uncertainty.
- The evaluation scorecard enforces five fixed weights and role mappings. Sourcing queries are checked for grouping, operators and completeness. Search is strategy only.
- The server can reproduce a structured budget supplied through the API as an **unverified planning budget**. Without a structured budget or comparable market data, it gives an unavailable range, data needed and factors affecting compensation.
- Potentially discriminatory criteria trigger review. Known patterns are checked again before report generation. Pattern checks and model flags can miss cases, so human review is required. Use sample or consented briefs. Live mode sends the brief and clarification data to the configured provider. The product does not persist workflow state or log request bodies.

## Tests and submission material

Run backend tests from `backend` using the virtual environment Python.

```sh
python -m pytest -q
python -m unittest discover -s tests -v
```

Run the browser tests from `frontend`. Set `PYTHON_EXECUTABLE` to the absolute path of the backend virtual environment Python if it is not already active.

```sh
npm run test:state
npx playwright install chromium
npm test
```

Opt into a provider smoke test with valid backend configuration.

```powershell
$env:RUN_LIVE_LLM_TESTS = '1'
.\.venv\Scripts\python.exe -m pytest tests/test_live.py -q
```

```sh
RUN_LIVE_LLM_TESTS=1 .venv/bin/python -m pytest tests/test_live.py -q
```

- [Architecture](ARCHITECTURE.md)
- [Ten-minute demo and interview preparation](DEMO_SCRIPT.md)
- [Test results](TEST_RESULTS.md)
- [Thinkbridge coverage](ASSESSMENT_REQUIREMENTS.md)
- [Sample requests](backend/app/fixtures/sample_requests.json) and [retained demo output](examples/)

## Limitations and follow-up

The native SystemOne path uses a small library of role patterns. Complex briefs and specialized occupations benefit from the configurable generative path and human review. Boolean search support varies across job boards. The app has no candidate or market-data feed and its workflow resets when the browser page reloads. The fairness checks and verbatim evidence validation do not establish that every inference is correct.

A next iteration would benchmark both provider paths on a labeled set of diverse hiring briefs and add sourced compensation ingestion with dated, comparable benchmarks. See the test results for run status and the screenshot availability.

### Optional market intelligence

Enable **Fetch Market Intelligence** on the clarification review screen. Set `JSEARCH_API_KEY` for OpenWeb Ninja direct access, or `JSEARCH_RAPIDAPI_KEY` for the RapidAPI JSearch subscription. Set `TAVILY_API_KEY` for published research. Keep the keys in `backend/.env` and recreate the backend container after a change. Each provider can work independently. [JSearch search and salary reference](https://github.com/OpenWeb-Ninja/openwebninja-skills/blob/main/openwebninja/apis/jsearch/README.md) · [Tavily Search reference](https://docs.tavily.com/documentation/api-reference/endpoint/search)

The market stage runs after submission validation and before the six-section report. It queries one JSearch results page and one Tavily search, and requests a JSearch salary estimate when comparable postings establish a geography. Identical external requests share a 15-minute cache within a backend process. Only generic role and location terms are sent to market providers. Demo mode does not call external market APIs.

Skill and employer counts describe the deduplicated postings retrieved. Matching postings with unconfirmed employment type count toward these observations, and the comparable pay sample requires confirmed full-time postings. The observed pay range shows the 25th, 50th and 75th percentiles of annualized posting midpoints when at least five comparable full-time postings from three employers share a city, seniority band, and currency. Currency groups are kept separate. Provider estimates cover all experience levels and stay separate from employer disclosures. Tavily excerpts are supporting context and are excluded from the pay calculation. Unavailable or insufficient evidence is labeled in the report.
