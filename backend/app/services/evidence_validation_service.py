import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
from ipaddress import ip_address
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from ..schemas.market import MarketEvidence, MarketSelections
from ..utils.exceptions import InvalidOutput

ACTION_EVIDENCE = {
    "review_skills": {"job_posting"},
    "compare_employers": {"job_posting"},
    "review_research": {"web_research"},
    "calibrate_pay": {"job_posting", "salary_estimate"},
}
ACTION_TEXT = {
    "review_skills": "Compare the role’s required skills with the cited postings before finalizing screening criteria.",
    "compare_employers": "Review the cited employers’ role positioning to refine the sourcing plan.",
    "review_research": "Use the cited research to inform recruiter calibration and check its applicability to this role.",
    "calibrate_pay": "Review the cited pay evidence and its comparability before setting a planning budget.",
}


def clean_text(value, limit: int) -> str:
    return " ".join(value.split())[:limit].rstrip() if isinstance(value, str) else ""


def provider_date(value, retrieved_at: datetime) -> datetime | None:
    try:
        if type(value) in (int, float):
            date = datetime.fromtimestamp(value, tz=timezone.utc)
        elif isinstance(value, str) and len(value) <= 100:
            try:
                date = datetime.fromisoformat(value.replace("Z", "+00:00"))
            except ValueError:
                date = parsedate_to_datetime(value)
        else:
            return None
        date = date.replace(tzinfo=date.tzinfo or timezone.utc).astimezone(timezone.utc)
        return date if date <= retrieved_at else None
    except (ValueError, OverflowError, OSError):
        return None


def words(value: str) -> tuple[str, ...]:
    return tuple(re.findall(r"[^\W_]+", value.casefold()))


def contains_phrase(text: str, phrase: str) -> bool:
    target = " ".join(words(phrase))
    return bool(target) and f" {target} " in f" {' '.join(words(text))} "


def source_url(value) -> str | None:
    if not isinstance(value, str) or len(value) > 2048 or re.search(r"[\s<>\\\x00-\x1f]", value):
        return None
    try:
        parsed = urlsplit(value)
        host = parsed.hostname
        if parsed.scheme not in {"https", "http"} or not host or parsed.username or parsed.password or "." not in host:
            return None
        if parsed.port not in {None, 80, 443} or host.endswith((".local", ".internal", ".localhost")):
            return None
        try:
            if not ip_address(host).is_global:
                return None
        except ValueError:
            pass
    except ValueError:
        return None
    return value


def url_identity(value: str) -> str:
    parsed = urlsplit(value)
    query = urlencode(sorted((key, item) for key, item in parse_qsl(parsed.query)
                             if not key.lower().startswith("utm_") and key.lower() not in {"ref", "gclid", "fbclid"}))
    return urlunsplit(("https", parsed.netloc.casefold().removeprefix("www."), parsed.path.rstrip("/"), query, ""))


def evidence_id(prefix: str, identity: str) -> str:
    return f"{prefix}-{sha256(identity.encode()).hexdigest()[:24]}"


def validate_citations(selections: MarketSelections, records: list[MarketEvidence]):
    lookup = {record.id: record for record in records}
    if len(lookup) != len(records) or any(record.source_url and not source_url(record.source_url) for record in records):
        raise InvalidOutput("Market evidence must have distinct IDs and valid public source links.")
    actions = set()
    for item in selections.recommendations:
        if item.action in actions or len(item.evidence_ids) != len(set(item.evidence_ids)):
            raise InvalidOutput("Use each market action and each of its citations once.")
        actions.add(item.action)
        for ref in item.evidence_ids:
            record = lookup.get(ref)
            if (record is None or record.kind not in ACTION_EVIDENCE[item.action]
                    or (item.action == "calibrate_pay" and record.salary is None)
                    or (item.action == "review_skills" and not record.skills)
                    or (item.action == "compare_employers" and not record.employer)):
                raise InvalidOutput("Cite only existing evidence IDs that support the selected market action.")
