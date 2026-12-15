import re
from datetime import timedelta
from urllib.parse import urlsplit

from ..schemas.market import MarketEvidence
from .evidence_validation_service import clean_text, contains_phrase, evidence_id, provider_date, source_url, url_identity
from .job_market_service import role_terms, seniority

RESEARCH_DOMAINS = ("bls.gov", "onetonline.org", "oecd.org", "ilo.org", "worldbank.org", "weforum.org",
                    "europa.eu", "ons.gov.uk", "jobbank.gc.ca", "jobsandskills.gov.au", "nasscom.in", "roberthalf.com", "hays.com")
COMPANY_DOMAINS = ("amazon.jobs", "careers.microsoft.com", "atlassian.com", "careers.google.com",
                   "netflix.com", "engineering.fb.com", "metacareers.com", "shopify.com", "github.blog", "careers.airbnb.com")
GUIDE_DOMAINS = ("indeed.com", "interviewing.io", "glassdoor.com")
PROCESS = r"\b(?:interview process|interview rounds?|interview stages?|phone screen|technical screen|interview loop|work sample|onsite interview|interview preparation)\b"
STUDY = r"\b(?:salary|compensation|wage|pay)\b.*\b(?:survey|report|guide|study|statistics|benchmark\w*)\b|\b(?:survey|report|guide|study|statistics|benchmark\w*)\b.*\b(?:salary|compensation|wage|pay)\b"


def on_domain(host, domains):
    return any(host == domain or host.endswith(f".{domain}") for domain in domains)


class WebResearchService:
    def __init__(self, settings, fetch):
        self.key = settings.tavily_api_key
        self.fetch = fetch

    async def research(self, scope, purpose="general"):
        if not self.key:
            return "not_configured", []
        location = " ".join(filter(None, (scope.city, scope.region, scope.country)))
        role = scope.title if seniority(scope.title) != "unknown" or scope.seniority == "unknown" else f"{scope.seniority} {scope.title}"
        if purpose == "interview":
            terms = (role, scope.industry, "interview stages hiring process technical interview official career engineering")
            domains = COMPANY_DOMAINS + GUIDE_DOMAINS
        elif purpose == "salary":
            if not scope.city or not scope.country:
                return "not_requested", []
            terms = (role, location, scope.employment_type, "published salary survey compensation report")
            domains = RESEARCH_DOMAINS
        else:
            terms = (scope.title, location, "labor market hiring skills salary study")
            domains = RESEARCH_DOMAINS
        query = " ".join(filter(None, terms))
        status, body, at = await self.fetch("POST", "https://api.tavily.com/search", {"Authorization": f"Bearer {self.key}"}, {
            "query": query[:400], "search_depth": "basic", "topic": "general", "max_results": 6,
            "include_answer": False, "include_raw_content": False, "include_domains": list(domains),
            "include_published_date": True,
            **({"time_range": "year", "filter_by_published_date": True} if purpose == "salary" else {}),
        })
        if status != "available":
            return status, []
        rows = body.get("results")
        if not isinstance(rows, list):
            return "unavailable", []
        records = {}
        wanted = role_terms(scope.title)
        for row in rows[:6]:
            if not isinstance(row, dict):
                continue
            title = clean_text(row.get("title"), 240)
            excerpt = clean_text(row.get("content"), 1100)
            link = source_url(row.get("url"))
            if not title or not excerpt or not link or not wanted or not wanted <= role_terms(f"{title} {excerpt}"):
                continue
            hostname = urlsplit(link).hostname
            if not on_domain(hostname, domains):
                continue
            published = provider_date(row.get("published_date"), at)
            content = f"{title} {excerpt}"
            level = seniority(title)
            if purpose != "general" and scope.seniority != "unknown" and level not in {"unknown", scope.seniority}:
                continue
            use = None
            if purpose == "interview":
                if not re.search(PROCESS, content, re.I) or re.search(r"\b(?:my interview|candidate experience stories)\b", title, re.I):
                    continue
                official = on_domain(hostname, COMPANY_DOMAINS) and re.search(
                    r"career|engineering|interview|hiring|recruit", f"{hostname}{urlsplit(link).path}", re.I)
                use = "interview_practice" if official else "interview_guidance"
            elif purpose == "salary":
                geography = any(contains_phrase(content, place) for place in filter(None, (scope.city, scope.region)))
                other_arrangement = {"Full-time": r"\b(?:freelance|contractors only|part[ -]time)\b",
                                     "Contract": r"\bfull[ -]time\b", "Part-time": r"\bfull[ -]time\b"}.get(scope.employment_type)
                if (not geography or not published or at - published > timedelta(days=366)
                        or not re.search(STUDY, content, re.I)
                        or (other_arrangement and re.search(other_arrangement, content, re.I))):
                    continue
                use = "salary_study"
            identity = evidence_id("web", url_identity(link))
            records.setdefault(identity, MarketEvidence(id=identity, provider="tavily", kind="web_research", title=title,
                                                        source_url=link, excerpt=excerpt, retrieved_at=at, published_at=published,
                                                        quality="search_excerpt", research_use=use))
        result = sorted(records.values(), key=lambda record: record.research_use != "interview_practice")
        return ("available" if result else "no_matches"), result
