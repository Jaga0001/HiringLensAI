# Recorded offline walkthroughs

These JSON files are generated from the running FastAPI application using the ASGI transport and explicit demo settings. Each contains a health check and a validated six-section report. They use synthetic data and do not represent results from the employer deployment.

- `vague.json` shows focused questions and explicitly unanswered clarifications.
- `contradictory.json` retains the unresolved conflict between scope, level and budget.
- `detailed.json` goes through review with no redundant questions.

From `backend`, run `python -m scripts.record_demo` to refresh these captures.

