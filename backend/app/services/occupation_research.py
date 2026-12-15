import asyncio
import re
from urllib.parse import urlencode

import httpx
from ..schemas.hiring_report import OccupationResearch

API = "https://ec.europa.eu/esco/api"
PROFILE = "https://esco.ec.europa.eu/en/classification/occupation"
PARAMS = {"language": "en", "selectedVersion": "v1.2.0"}
OCCUPATION_URI = re.compile(r"http://data\.europa\.eu/esco/occupation/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
QUALIFIERS = {"associate", "junior", "lead", "mid", "principal", "senior", "staff", "level", "application"}


def occupation_terms(title: str) -> list[str]:
    title = re.split(r"\s+at\s+|[(,]", title.casefold(), maxsplit=1)[0]
    title = re.sub(r"\bai\b", "artificial intelligence", title)
    title = re.sub(r"\bregistered nurse\b", "nurse responsible for general care", title)
    return [word for word in re.findall(r"[a-z]+", title) if word not in QUALIFIERS]


async def research_occupation(http: httpx.AsyncClient, title: str):
    words = occupation_terms(title)
    if not words or len(words) > 8:
        return "no_match", None
    terms = set(words)
    query = " ".join(words)
    try:
        async with asyncio.timeout(9):
            search = await http.get(f"{API}/search", params={**PARAMS, "type": "occupation", "text": query, "limit": 8})
            search.raise_for_status()
            candidates = search.json().get("_embedded", {}).get("results", [])
            occupations = [item for item in candidates if OCCUPATION_URI.fullmatch(item["uri"])]
            match = next((item for item in occupations if set(occupation_terms(item["title"])) == terms), None)
            if match is None:
                match = next((item for item in occupations if set(occupation_terms(item.get("searchHit") or "")) == terms), None)
            if match is None:
                return "no_match", None
            uri = match["uri"]
            profile = await http.get(f"{API}/resource/occupation", params={**PARAMS, "uri": uri})
            profile.raise_for_status()
            data = profile.json()
            skills = dict.fromkeys(skill["title"] for skill in data["_links"].get("hasEssentialSkill", [])
                                   if isinstance(skill.get("title"), str) and 0 < len(skill["title"]) <= 240)
            research = OccupationResearch(
                title=data["title"], description=data["description"]["en"]["literal"], skills=list(skills)[:6],
                source_url=f"{PROFILE}?{urlencode({'uri': uri})}",
            )
            return "matched", research
    except (TimeoutError, httpx.HTTPError, ValueError, KeyError, TypeError):
        return "unavailable", None
