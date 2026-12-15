import re
from urllib.parse import urlsplit

from ..schemas.market import MarketEvidence, MarketScope
from .evidence_validation_service import clean_text, contains_phrase, evidence_id, source_url, url_identity, words
from .salary_analysis_service import normalize_salary, posting_salary
from .skill_frequency_service import extract_skills

EMPLOYMENT_TYPES = {"Full-time": "FULLTIME", "Part-time": "PARTTIME", "Contract": "CONTRACTOR"}
EMPLOYMENT_LABELS = {code: label for label, code in EMPLOYMENT_TYPES.items()}
LEVELS = {"junior": "entry", "entry": "entry", "graduate": "entry", "intern": "entry", "mid": "mid",
          "intermediate": "mid", "senior": "senior", "sr": "senior", "lead": "lead", "staff": "lead", "principal": "lead"}
ROLE_ALIASES = {"developer": "engineer", "programmer": "engineer", "applications": "application"}


def seniority(title: str):
    return next((LEVELS[token] for token in words(title) if token in LEVELS), "unknown")


def role_terms(title: str) -> set[str]:
    title = title.casefold().replace("artificial intelligence", "ai")
    return {ROLE_ALIASES.get(word, word) for word in words(title)
            if word not in LEVELS and word not in {"level", "ii", "iii", "iv", "i", "a", "the", "and"}}


def role_matches(scope: MarketScope, title: str) -> bool:
    wanted, found = role_terms(scope.title), role_terms(title)
    return bool(wanted) and wanted <= found


def comparable_postings(rows: list, scope: MarketScope, employment: str | None, retrieved_at) -> list[MarketEvidence]:
    records = []
    seen = set()
    category = EMPLOYMENT_TYPES.get(employment)
    target_skills = set(extract_skills("; ".join(scope.skills), scope.skills))
    responsibility_terms = {word for phrase in scope.responsibilities for word in words(phrase) if len(word) > 3} - role_terms(scope.title)
    responsibility_terms -= {"build", "work", "strong", "manage", "support", "lead", "deliver", "responsible", "experience", "develop"}
    for row in rows[:10]:
        if not isinstance(row, dict):
            continue
        title = clean_text(row.get("job_title"), 240)
        description = clean_text(row.get("job_description"), 20000)
        employer = clean_text(row.get("employer_name"), 240)
        city = clean_text(row.get("job_city"), 240)
        region = clean_text(row.get("job_state"), 240)
        geography = clean_text(row.get("job_location"), 240) or ", ".join(filter(None, (city, region)))
        country = clean_text(row.get("job_country"), 4).upper()
        country = "GB" if country == "UK" else country
        level = seniority(title)
        types = row.get("job_employment_types")
        if not isinstance(types, list) or not types:
            types = [row.get("job_employment_type")]
        types = {value.strip().upper() for value in types if isinstance(value, str) and value.strip()}
        employment_type = EMPLOYMENT_LABELS.get(next(iter(types))) if len(types) == 1 else None
        if not title or not description or not role_matches(scope, title) or country != scope.country:
            continue
        if scope.city and not (words(scope.city) == words(city) if city else contains_phrase(geography, scope.city)):
            continue
        relocation = re.search(r"\(([^,()]+?)\s+based,\s*relocation\b", title, re.I)
        if scope.city and relocation and not contains_phrase(relocation[1], scope.city):
            continue
        if scope.region and not (words(scope.region) == words(region) or contains_phrase(geography, scope.region)):
            continue
        if scope.seniority != "unknown" and level not in {scope.seniority, "unknown"}:
            continue
        if category and types and category not in types:
            continue
        skills = extract_skills(description, scope.skills)
        if target_skills and not target_skills.intersection(skills):
            # A title alone is insufficient when the brief names explicit technical requirements.
            continue
        if not target_skills and responsibility_terms and not responsibility_terms.intersection(words(description)):
            continue
        link = source_url(row.get("job_apply_link"))
        direct_options = row.get("apply_options")
        if not row.get("job_apply_is_direct") and isinstance(direct_options, list):
            link = next((url for option in direct_options if isinstance(option, dict) and option.get("is_direct") is True
                         if (url := source_url(option.get("apply_link")))), link)
        provider_id = clean_text(row.get("job_id"), 500)
        fingerprint = ("posting", words(title), words(employer), words(city or geography), country)
        keys = {fingerprint} if employer else {("description", words(title), words(description[:350]), country)}
        if provider_id:
            keys.add(("id", provider_id))
        if link and (urlsplit(link).path.rstrip("/") or urlsplit(link).query):
            keys.add(("url", url_identity(link)))
        unique = not seen.intersection(keys)
        seen.update(keys)
        if not unique:
            continue
        excerpt = description[:1100].rstrip()
        if skills:
            sentences = description.replace("•", ". ").split(". ")
            relevant = [item for item in sentences if extract_skills(item, scope.skills)]
            excerpt = clean_text(". ".join(relevant[:4]), 1100) or excerpt
        salary = posting_salary(row)
        if salary:
            disclosed = clean_text(row.get("job_salary_string"), 175) or (
                f"{salary.currency} {row['job_min_salary']}–{row['job_max_salary']} per {salary.source_period.lower()}"
            )
            excerpt += f" | Employer-disclosed pay: {disclosed}"
        identity = repr(fingerprint) if employer else provider_id or (url_identity(link) if link else repr(sorted(keys, key=repr)))
        records.append(MarketEvidence(id=evidence_id("job", identity),
                                      provider="jsearch", kind="job_posting", title=title, source_url=link, excerpt=excerpt,
                                      retrieved_at=retrieved_at, quality="matched_posting", employer=employer or None,
                                      location=geography or None, seniority=level, employment_type=employment_type,
                                      skills=skills, salary=salary,
                                      remote=row.get("job_is_remote") if type(row.get("job_is_remote")) is bool else None))
    return records


def salary_estimates(rows: list, scope: MarketScope, retrieved_at):
    estimates = []
    seen = set()
    for row in rows[:8]:
        if not isinstance(row, dict):
            continue
        title = clean_text(row.get("job_title"), 240)
        location = clean_text(row.get("location"), 240)
        publisher = clean_text(row.get("publisher_name"), 240)
        if not title or not scope.city or not contains_phrase(location, scope.city) or not role_matches(scope, title):
            continue
        if scope.region and not contains_phrase(location, scope.region):
            continue
        salary = normalize_salary(row.get("min_salary"), row.get("max_salary"), row.get("salary_period"), row.get("salary_currency"),
                                  middle=row.get("median_salary"), sample_size=row.get("salary_count"))
        if salary is None:
            continue
        link = source_url(row.get("publisher_link"))
        identity = evidence_id("est", repr((words(title), words(location), words(publisher), salary.currency)))
        if identity in seen:
            continue
        seen.add(identity)
        excerpt = f"{publisher or 'JSearch'} estimate for {title} in {location}: {salary.currency} {row['min_salary']}–{row['max_salary']} per {salary.source_period.lower()}. All experience levels."
        estimates.append(MarketEvidence(id=identity, provider="jsearch", kind="salary_estimate", title=title, source_url=link,
                                        excerpt=excerpt, retrieved_at=retrieved_at, quality="provider_estimate", employer=publisher or None,
                                        location=location, salary=salary))
    return estimates


class JobMarketService:
    def __init__(self, settings, fetch):
        self.fetch = fetch
        if settings.jsearch_api_key:
            self.base = "https://api.openwebninja.com/jsearch"
            self.headers = {"x-api-key": settings.jsearch_api_key}
        else:
            self.base = "https://jsearch.p.rapidapi.com"
            self.headers = {"x-rapidapi-key": settings.jsearch_rapidapi_key, "x-rapidapi-host": "jsearch.p.rapidapi.com"} if settings.jsearch_rapidapi_key else {}

    async def postings(self, scope, employment):
        if not self.headers:
            return "not_configured", []
        if not scope.country or not scope.city:
            return "not_requested", []
        label = scope.title if seniority(scope.title) != "unknown" or scope.seniority == "unknown" else f"{scope.seniority} {scope.title}"
        location = ", ".join(filter(None, (scope.city, scope.region, scope.country)))
        params = {"query": f"{label} jobs in {location}", "country": scope.country.lower(), "num_pages": 1, "date_posted": "month"}
        if category := EMPLOYMENT_TYPES.get(employment):
            params["employment_types"] = category
        status, body, at = await self.fetch("GET", f"{self.base}/search-v2", self.headers, params)
        if status != "available":
            return status, []
        data = body.get("data")
        if not isinstance(data, dict) or not isinstance(data.get("jobs"), list):
            return "unavailable", []
        result = comparable_postings(data["jobs"], scope, employment, at)
        return ("available" if result else "no_matches"), result

    async def estimates(self, scope):
        if not self.headers:
            return "not_configured", []
        if not scope.country or not scope.city:
            return "not_requested", []
        location = ", ".join(filter(None, (scope.city, scope.region, scope.country)))
        status, body, at = await self.fetch("GET", f"{self.base}/estimated-salary", self.headers,
                                          {"job_title": scope.title, "location": location, "location_type": "CITY", "years_of_experience": "ALL"})
        if status != "available":
            return status, []
        rows = body.get("data")
        if not isinstance(rows, list):
            return "unavailable", []
        result = salary_estimates(rows, scope, at)
        return ("available" if result else "no_matches"), result
