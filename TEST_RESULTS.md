# Verification results

## Passed in this workspace

| Check | Actual result |
| --- | --- |
| Backend `python -m unittest discover -s tests -v` | 16 passed; one live test skipped by its opt-in gate |
| Frontend `npm run test:state` | 4 passed, covering explicit unanswered states and invalidation after request, answer or assumption changes |
| TypeScript and TSX syntax | 17 files transformed using the local Vite Oxc transformer with zero syntax errors. This check does not resolve packages or perform full TypeScript type checking. |
| Direct HTTP smoke test | Started Uvicorn in demo mode. Posted the vague brief, submitted explicitly unanswered clarifications, generated a report, and downloaded a Markdown response with HTTP 200. |
| Frontend API client over HTTP | Ran the actual TypeScript API client under Node against the running FastAPI server. Health, examples, analysis, report and Markdown export passed. The report had a 100% scorecard. The browser and Vite proxy were outside this check. |
| Recorded samples | Generated three actual FastAPI demo recordings. Vague and contradictory samples each produced four clarifications. The detailed sample was ready with zero clarifications. |
| Provider contracts under mocks | Verified exact SystemOne URL, `api-key`, deployment name, named decisions for both stages and no fallback. Verified chat prompt separation, repair and validation failures via mock responses. |

Backend tests ran under Python 3.12.16 using local installed FastAPI 0.166.0, Pydantic 2.14.4, HTTPX 0.29.0 and Uvicorn 0.56.0. The tests are also discoverable by Pytest. The pinned environment in `requirements.txt` still needs a clean install verification. The Node state tests ran under Node 24.21.0.

## Scenario evidence

| Scenario | Status |
| --- | --- |
| Vague brief asks relevant questions; detailed brief skips redundant questions; junior/lead conflict is flagged | Passed through the FastAPI API |
| Empty, short and oversized input; inverted ranges | Passed backend validation checks |
| Skipped questions, rejected assumptions and accepted assumptions are explicit | Passed report API |
| Invalid JSON receives a bounded repair; fabricated quotes fail after repair | Passed mocked API tests |
| Missing sections, wrong weights, unsupported salary, invalid Boolean queries and fabricated role mapping | Passed mocked report rejection tests |
| Discriminatory criteria, embedded instructions and sanitized provider errors | Passed backend tests |
| Missing credentials/model, timeouts and invalid credentials | Passed backend tests |
| All report sections and notices in JSON and Markdown | Passed backend tests |
| Demo label and stale signed request rejection | Passed backend tests |
| Request and clarification edits invalidate frontend state | Passed Node state tests; corresponding browser scenarios are included |

## Pending verification

- `npm install` failed with `EACCES` reaching the npm registry. The Vite build, full type check and Playwright suite could not execute without their dependencies. Browser rendering, tablet layout, clipboard, browser printing, and screenshots remain pending. The browser tests are in `frontend/tests/workflow.spec.ts`.
- The employer key and deployment name were unavailable. An unauthenticated transport probe did not connect to the employer host. No live employer response was recorded. Run the opt-in smoke test after setting the backend configuration.
- Pytest was unavailable locally. The same suite was executed with the standard-library unittest runner.


## Docker follow-up

- `docker compose config --quiet` passed. Compose resolved both services.
- The frontend type check and production bundle passed with `npm run build -- --configLoader runner` on Windows. The runner option avoided a sandbox restriction in Vite's default config loader.
- `docker compose up --build --wait` could not connect to the local Docker engine. Container builds and startup remain pending.

## Thinkbridge UI follow-up

- Frontend production build and all four workflow-state tests passed.
- Each Playwright scenario passed across the browser runs, including custom answers, selection, skip, review, exports, invalidation, tablet layout, and retry. Some combined runs had intermittent Edge context failures. The failed scenario was verified separately after restarting the browser runner.
- The browser tab title and Thinkbridge header text were checked. Loading the externally hosted logo could not be verified in this environment.
