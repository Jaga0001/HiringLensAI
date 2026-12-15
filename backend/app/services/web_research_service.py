from urllib.parse import urlsplit

from ..schemas.market import MarketEvidence
from .evidence_validation_service import clean_text, evidence_id, source_url, url_identity
from .job_market_service import role_terms

RESEARCH_DOMAINS = ("bls.gov", "onetonline.org", "oecd.org", "ilo.org", "worldbank.org", "weforum.org",
                    "europa.eu", "ons.gov.uk", "jobbank.gc.ca", "jobsandskills.gov.au", "nasscom.in", "roberthalf.com", "hays.com")


class WebResearchService:
    def __init__(self, settings, fetch):
        self.key = settings.tavily_api_key
        self.fetch = fetch

    async def research(self, scope):
        if not self.key:
            return "not_configured", []
        location = " ".join(filter(None, (scope.city, scope.region, scope.country)))
        query = " ".join(part for part in (scope.title, location, "labor market hiring skills salary study") if part)
        status, body, at = await self.fetch("POST", "https://api.tavily.com/search", {"Authorization": f"Bearer {self.key}"}, {
            "query": query[:400], "search_depth": "basic", "topic": "general", "max_results": 6,
            "include_answer": False, "include_raw_content": False, "include_domains": list(RESEARCH_DOMAINS),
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
            if not any(hostname == domain or hostname.endswith(f".{domain}") for domain in RESEARCH_DOMAINS):
                continue
            identity = evidence_id("web", url_identity(link))
            records.setdefault(identity, MarketEvidence(id=identity, provider="tavily", kind="web_research", title=title,
                                                        source_url=link, excerpt=excerpt, retrieved_at=at, quality="search_excerpt"))
        result = list(records.values())
        return ("available" if result else "no_matches"), result
