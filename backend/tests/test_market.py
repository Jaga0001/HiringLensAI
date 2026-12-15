import asyncio
import json
import unittest
from collections import Counter
from dataclasses import replace
from datetime import datetime, timedelta, timezone

import httpx

from app.schemas.hiring_report import GenerateRequest
from app.schemas.market import MarketScope, MarketSelections
from app.schemas.requests import HiringRequest
from app.services.evidence_validation_service import validate_citations
from app.services.job_market_service import comparable_postings, salary_estimates
from app.services.market_intelligence_service import MarketQueryCache
from app.services.planning_budget_service import compare_planning_budget
from app.schemas.hiring_report import BudgetDetails
from app.schemas.market import MarketIntelligence
from app.schemas.requests import Budget
from app.services.report_generator import compose_report, demo_decisions
from app.services.requirement_analyzer import compose_health, demo_predicates
from app.services.salary_analysis_service import normalize_salary, observed_ranges
from app.services.skill_frequency_service import skill_frequency
from app.services.web_research_service import WebResearchService
from app.utils.exceptions import InvalidOutput
from test_workflow import API, CHAT, analyze, chat_response, session, submission

SCOPE = MarketScope(title="Senior Data Engineer", city="Chicago", region="IL", country="US", seniority="senior",
                    skills=["Python", "SQL"], responsibilities=["design data pipelines"])
HIRING = {"request": "We need a Senior Data Engineer to design data pipelines using Python and SQL.",
          "location": "Chicago, IL, US", "employment_type": "Full-time"}
NOW = datetime(2026, 12, 15, tzinfo=timezone.utc)


def posting(index=1, **overrides):
    return {
        "job_id": f"p{index}", "job_title": "Senior Data Engineer", "employer_name": f"Employer {index}",
        "job_city": "Chicago", "job_state": "IL", "job_country": "US", "job_employment_types": ["FULLTIME"],
        "job_apply_link": f"https://roles.example.com/jobs/{index}", "job_is_remote": False,
        "job_description": "Build data pipelines in Python and SQL. Python experience is required.",
        "job_min_salary": 95000 + index * 1000, "job_max_salary": 141000 + index * 1000,
        "job_salary_string": "USD per year", "job_salary_period": "YEAR",
        "job_posted_at_datetime_utc": (NOW - timedelta(days=5)).isoformat(), **overrides,
    }


class MarketValidationTests(unittest.TestCase):
    def test_budget_warning_uses_same_basis_currency_and_comparable_range(self):
        market = MarketIntelligence.model_validate({
            "status": "available", "scope": SCOPE.model_dump(), "pay_method": "dated_cohorts",
            "salary_ranges": [{"currency": "USD", "sample_size": 7, "p25": 120000, "median": 140000,
                               "p75": 160000, "evidence_ids": [], "pay_basis": "base"}],
        })
        details = BudgetDetails(status="recorded", kind="range", pay_basis="base")
        for low, high, expected in [(6000, 9000, "below"), (14000, 15000, "above"), (8000, 12000, "overlaps")]:
            budget = Budget(minimum=low, maximum=high, currency="USD", period="monthly")
            self.assertIn(expected, compare_planning_budget(budget, details, market))
        self.assertIn("unavailable", compare_planning_budget(budget.model_copy(update={"currency": "INR"}), details, market))
    def test_dated_pay_separates_basis_and_excludes_stale_and_undated_data(self):
        rows = [posting(i, job_salary_string="USD base pay per year") for i in range(1, 6)]
        rows += [posting(6, job_salary_string="USD total compensation per year"),
                 posting(7, job_salary_string="USD base pay", job_posted_at_datetime_utc=None),
                 posting(8, job_salary_string="USD base pay", job_posted_at_datetime_utc="2026-01-01"),
                 posting(9)]
        records = comparable_postings(rows, SCOPE, "Full-time", NOW)
        count, ranges = observed_ranges(records, SCOPE, "Full-time", dated=True)
        self.assertEqual(count, 6)
        self.assertEqual([(item.pay_basis, item.sample_size) for item in ranges], [("base", 5)])
        self.assertEqual(observed_ranges(records[1:], SCOPE, "Full-time", dated=True), (5, []))

    def test_estimates_preserve_distinct_pay_basis_and_drop_stale_duplicates(self):
        fresh = {"job_title": "Data Engineer", "location": "Chicago, IL", "publisher_name": "Example provider",
                 "min_base_salary": 90000, "max_base_salary": 130000, "median_base_salary": 110000,
                 "min_salary": 90000, "max_salary": 130000, "median_salary": 110000,
                 "min_total_salary": 110000, "max_total_salary": 170000, "median_total_salary": 135000,
                 "salary_currency": "USD", "salary_period": "YEAR", "salary_count": 20, "salaries_updated_at": "2026-11-01"}
        estimates = salary_estimates([fresh, fresh, {**fresh, "publisher_name": "Old", "salaries_updated_at": "2020-01-01"}],
                                     SCOPE.model_copy(update={"experience": "SEVEN_TO_NINE"}), NOW)
        self.assertEqual([(item.salary.pay_basis, item.salary.median) for item in estimates], [("base", 110000), ("total", 135000)])
        self.assertTrue(all(item.experience_scope == "SEVEN_TO_NINE" for item in estimates))

    def test_deduplicates_postings_and_filters_unrelated_jobs(self):
        rows = [posting(), posting(job_id="syndicated", job_apply_link="https://board.example.org/job/1"),
                posting(2, job_apply_link="https://roles.example.com/jobs/1?utm_source=board"),
                posting(3, job_title="Senior Sales Engineer"), posting(4, job_city="Springfield"),
                posting(5, job_title="Junior Data Engineer"), posting(6, job_country="CA"),
                posting(7, job_description="Work on Oracle database administration."),
                posting(8, job_state="TX"), posting(9, job_employment_types=["CONTRACTOR"])]
        matched = comparable_postings(rows, SCOPE, "Full-time", NOW)
        self.assertEqual(len(matched), 1)
        self.assertEqual({item.name: item.count for item in skill_frequency(matched)}, {"Python": 1, "SQL": 1})

    def test_salary_missing_estimated_currency_period_and_insufficient_samples(self):
        rows = [posting(1, job_min_salary=None), posting(2, job_salary_string="Estimated $120,000"),
                posting(3, job_salary_string="Currency not shown"), posting(4, job_salary_string="OTE USD"), posting(5)]
        matched = comparable_postings(rows, SCOPE, "Full-time", NOW)
        self.assertEqual(len(matched), 5)
        self.assertEqual(observed_ranges(matched, SCOPE, "Full-time"), (1, []))
        self.assertEqual(normalize_salary(1000, 2000, "MONTH", " eur ").maximum, 24000)
        self.assertIsNone(normalize_salary(54, 60, "HOUR", "USD"))
        self.assertEqual(normalize_salary(54, 60, "HOUR", "USD", full_time=True).maximum, 124800)
        rows = [posting(i) for i in range(1, 6)] + [posting(6, job_salary_string="EUR annually"), posting(7, job_is_remote=True)]
        count, ranges = observed_ranges(comparable_postings(rows, SCOPE, "Full-time", NOW), SCOPE, "Full-time")
        self.assertEqual(count, 6)
        self.assertEqual([(item.currency, item.sample_size, item.p25, item.median, item.p75) for item in ranges],
                         [("USD", 5, 120000, 121000, 122000)])
        estimates = salary_estimates([{"job_title": "Data Engineer", "location": "Chicago, IL", "min_salary": 100000,
                                      "max_salary": 180000, "salary_period": "YEAR", "salary_currency": "USD", "salary_count": 16}], SCOPE, NOW)
        self.assertEqual(estimates[0].quality, "provider_estimate")
        self.assertEqual(estimates[0].salary.sample_size, 16)

    def test_jsearch_omitted_employment_metadata_keeps_postings_out_of_pay_cohort(self):
        rows = [posting(index, job_employment_types=[], job_employment_type=None) for index in range(1, 6)]
        rows.append(posting(6, job_title="Senior Data Engineer (Bangkok Based, relocation provided)"))
        matched = comparable_postings(rows, SCOPE, "Full-time", NOW)
        self.assertEqual(len(matched), 5)
        self.assertTrue(all(item.employment_type is None and item.salary is not None for item in matched))
        self.assertEqual(observed_ranges(matched, SCOPE, "Full-time"), (0, []))

    def test_hourly_full_time_salary_uses_normalized_employment_types(self):
        row = posting(1, job_employment_types=[" fulltime ", "FULLTIME"], job_min_salary=55, job_max_salary=65,
                      job_salary_string="USD per hour", job_salary_period="HOUR")
        matched = comparable_postings([row], SCOPE, "Full-time", NOW)
        self.assertEqual(matched[0].employment_type, "Full-time")
        self.assertEqual(matched[0].salary.maximum, 135200)

    def test_invalid_citations_and_unsafe_sources_are_rejected(self):
        matched = comparable_postings([posting(job_min_salary=None, job_apply_link="javascript:alert(1)")], SCOPE, "Full-time", NOW)
        self.assertIsNone(matched[0].source_url)
        for action, ref in [("review_skills", "job-not-retrieved"), ("calibrate_pay", matched[0].id), ("review_research", matched[0].id)]:
            with self.subTest(action=action), self.assertRaises(InvalidOutput):
                validate_citations(MarketSelections(recommendations=[{"action": action, "evidence_ids": [ref]}]), matched)


class MarketWorkflowTests(unittest.IsolatedAsyncioTestCase):
    async def test_interview_search_filters_unrelated_and_duplicate_sources(self):
        async def fetch(*args):
            return "available", {"results": [
                {"title": "Senior Data Engineer interview process", "content": "The technical screen covers SQL.",
                 "url": "https://amazon.jobs/interview/data-engineer", "published_date": "Tue, 11 Mar 2025 17:00:00 GMT"},
                {"title": "Senior Data Engineer interview process", "content": "The technical screen covers SQL.",
                 "url": "https://www.amazon.jobs/interview/data-engineer?utm_source=test"},
                {"title": "Junior Data Engineer interview process", "content": "Our technical interview covers SQL.",
                 "url": "https://amazon.jobs/interview/junior"},
                {"title": "Senior Sales Engineer interview process", "content": "The technical screen covers demos.",
                 "url": "https://amazon.jobs/interview/sales"},
                {"title": "Senior Data Engineer projects", "content": "The work covers SQL.",
                 "url": "https://amazon.jobs/projects/data-engineer"},
            ]}, NOW

        web = WebResearchService(replace(CHAT, tavily_api_key="t-test"), fetch)
        status, sources = await web.research(SCOPE, "interview")
        self.assertEqual(status, "available")
        self.assertEqual(len(sources), 1)
        self.assertEqual(sources[0].research_use, "interview_practice")
        self.assertEqual(sources[0].published_at.year, 2025)

    async def test_cache_coalesces_successes_preserves_timestamp_and_retries_errors(self):
        calls = []

        async def handler(request):
            calls.append(request.url.path)
            await asyncio.sleep(.01)
            return httpx.Response(429 if request.url.path == "/fail" else 200, json={"data": []})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as http:
            cache = MarketQueryCache(http)
            try:
                url = "https://api.example.com/ok"
                first, concurrent = await asyncio.gather(cache.fetch("GET", url, {}, {"q": "a"}), cache.fetch("GET", url, {}, {"q": "a"}))
                self.assertEqual(first, concurrent)
                self.assertEqual(await cache.fetch("GET", url, {}, {"q": "a"}), first)
                for _ in range(2):
                    self.assertEqual((await cache.fetch("POST", "https://api.example.com/fail", {}, {}))[0], "unavailable")
                self.assertEqual(calls, ["/ok", "/fail", "/fail"])
            finally:
                await cache.close()

    async def test_contracts_grounding_fallback_and_preserved_report(self):
        for failures in (False, True):
            with self.subTest(failures=failures):
                calls = Counter()
                selections = []
                hiring = HiringRequest(**HIRING)

                def handler(request):
                    host = request.url.host
                    if host == "api.openwebninja.com":
                        calls[request.url.path] += 1
                        self.assertEqual(request.method, "GET")
                        self.assertEqual(request.headers["x-api-key"], "j-test")
                        if failures:
                            return httpx.Response(429)
                        if request.url.path.endswith("search-v2"):
                            self.assertEqual(request.url.params["country"], "us")
                            self.assertEqual(request.url.params["num_pages"], "1")
                            self.assertIn("Chicago", request.url.params["query"])
                            return httpx.Response(200, json={"status": "OK", "data": {"jobs": [posting(i) for i in range(1, 6)], "cursor": None}})
                        self.assertEqual(request.url.path, "/jsearch/estimated-salary")
                        self.assertEqual(request.url.params["years_of_experience"], "ALL")
                        return httpx.Response(200, json={"status": "OK", "data": [{"job_title": "Data Engineer", "location": "Chicago, IL",
                            "min_salary": 90000, "max_salary": 180000, "salary_currency": "USD", "salary_period": "YEAR"}]})
                    if host == "api.tavily.com":
                        calls["tavily"] += 1
                        self.assertEqual(request.headers["authorization"], "Bearer t-test")
                        query = json.loads(request.content)
                        self.assertEqual(request.method, "POST")
                        self.assertEqual(query["search_depth"], "basic")
                        self.assertFalse(query["include_answer"])
                        self.assertTrue(query["include_published_date"])
                        if failures:
                            return httpx.Response(503)
                        if "interview stages" in query["query"]:
                            return httpx.Response(200, json={"results": [{
                                "title": "Senior Data Engineer interview process", "content": "A technical interview assesses Python and SQL.",
                                "url": "https://amazon.jobs/interview/data-engineer",
                            }]})
                        if "published salary" in query["query"]:
                            return httpx.Response(200, json={"results": [{
                                "title": "Chicago Data Engineer salary survey", "content": "The salary guide covers full-time data engineers in Chicago.",
                                "url": "https://www.hays.com/chicago-data-engineer-salary", "published_date": datetime.now(timezone.utc).date().isoformat(),
                            }]})
                        return httpx.Response(200, json={"results": [
                            {"title": "Data Engineering", "content": "Data engineer hiring and pipeline skills.", "url": "https://www.bls.gov/data-engineering"},
                            {"title": "Teachers", "content": "Teaching credentials.", "url": "https://www.bls.gov/teachers"},
                        ]})
                    body = json.loads(request.content)
                    payload = json.loads(body["messages"][1]["content"])
                    name = body.get("response_format", {}).get("json_schema", {}).get("name")
                    if name == "MarketScope":
                        return chat_response(SCOPE.model_dump_json())
                    if name == "MarketSelections":
                        selections.append(payload)
                        identifiers = [item["id"] for item in payload["evidence"] if item["kind"] == "job_posting"]
                        # The validator rejects an invented citation and repairs using a real ID.
                        cite = "invented" if len(selections) == 1 else identifiers[0]
                        return chat_response(json.dumps({"recommendations": [{"action": "review_skills", "evidence_ids": [cite]}]}))
                    if "health_check" not in payload:
                        return chat_response(compose_health(hiring, demo_predicates(hiring)).model_dump_json())
                    self.assertNotIn("fetch_market_intelligence", payload)
                    research = payload.pop("external_research", None)
                    self.assertEqual(bool(research), not failures)
                    typed = GenerateRequest.model_validate({**payload, "analysis_token": "a" * 64})
                    return chat_response(compose_report(typed, demo_decisions(typed)).model_dump_json())

                settings = replace(CHAT, response_format="json_schema", jsearch_api_key="j-test", tavily_api_key="t-test")
                async with session(settings, handler) as http:
                    analysis = await analyze(http, HIRING)
                    request = submission(analysis, HIRING)
                    response = await http.post(API + "generate-report", json=request)
                    self.assertEqual(response.status_code, 200, response.text)
                    envelope = response.json()
                    market = envelope["market_intelligence"]
                    roadmap = envelope["interview_roadmap"]
                    self.assertGreaterEqual(len(roadmap), 2)
                    self.assertTrue(all(stage["questions"] and stage["criteria"] for stage in roadmap))
                    self.assertEqual(market["status"], "unavailable" if failures else "available")
                    self.assertEqual(set(envelope["report"]), {"executive_summary", "requirement_health", "role", "candidate", "sourcing", "selection", "compensation"})
                    if failures:
                        self.assertIsNone(market["comparable_jobs"])
                        self.assertEqual(market["evidence"], [])
                        self.assertEqual(selections, [])
                        self.assertTrue(all(not stage["evidence_ids"] for stage in roadmap))
                        self.assertEqual(market["interview_status"], "unavailable")
                        self.assertEqual(market["salary_study_status"], "unavailable")
                    else:
                        self.assertEqual(market["comparable_jobs"], 5)
                        self.assertEqual(len(selections[0]["evidence"]), 9)
                        self.assertTrue(any(stage["documented_practice_ids"] for stage in roadmap))
                        evidence_ids = {item["id"] for item in market["evidence"]}
                        self.assertLessEqual(set(market["recommendations"][0]["evidence_ids"]), evidence_ids)
                        exported = await http.post(API + "export", json={"format": "markdown", "report": envelope})
                        self.assertEqual(exported.status_code, 200, exported.text)
                        self.assertIn("https://www.bls.gov/data-engineering", exported.text)
                        self.assertNotIn("invented", exported.text)
                        roadmap[0]["evidence_ids"].append("web-" + "0" * 24)
                        rejected = await http.post(API + "export", json={"format": "markdown", "report": envelope})
                        self.assertEqual(rejected.status_code, 422)
                    self.assertEqual(calls["/jsearch/search-v2"], 1)
                    self.assertEqual(calls["/jsearch/estimated-salary"], 1)
                    self.assertEqual(calls["tavily"], 3)
