import math
import re
from collections import defaultdict
from datetime import timedelta
from statistics import median, quantiles

from ..schemas.market import AnnualSalary, MarketEvidence, MarketScope, ObservedSalaryRange

PERIODS = {"YEAR": 1, "MONTH": 12, "WEEK": 52, "DAY": 260, "HOUR": 2080}
CURRENCIES = set("USD CAD AUD NZD SGD HKD EUR GBP INR JPY CNY CHF BRL MXN ZAR AED SAR SEK NOK DKK PLN KRW IDR MYR PHP THB VND NGN KES ILS TWD".split())
DOLLAR_CURRENCY = {"US": "USD", "CA": "CAD", "AU": "AUD", "NZ": "NZD", "SG": "SGD", "HK": "HKD"}
MIN_SAMPLE = 5


def number(value) -> float | None:
    if type(value) in (int, float) and 0 < value <= 1e12 and math.isfinite(value):
        return float(value)
    return None


def normalize_salary(minimum, maximum, period, currency, *, middle=None, full_time=False, sample_size=None,
                     basis="unspecified"):
    if not isinstance(currency, str) or not isinstance(period, str):
        return None
    currency = currency.strip().upper()
    period = period.strip().upper().removesuffix("LY")
    # JSearch uses YEAR, MONTH, WEEK, DAY and HOUR. Some estimate publishers label a year ANNUAL.
    period = {"ANNUAL": "YEAR", "DAI": "DAY"}.get(period, period)
    low, high, center = number(minimum), number(maximum), number(middle)
    if currency not in CURRENCIES or period not in PERIODS or low is None or high is None or low > high:
        return None
    if (middle is not None and center is None) or (center is not None and not low <= center <= high):
        return None
    if period in {"DAY", "HOUR"} and not full_time:
        return None
    factor = PERIODS[period]
    annual_minimum = round(low * factor, 2)
    if annual_minimum <= 0:
        return None
    return AnnualSalary(currency=currency, minimum=annual_minimum, maximum=round(high * factor, 2),
                        median=round(center * factor, 2) if center else None, source_period=period,
                        sample_size=sample_size if type(sample_size) is int and sample_size > 0 else None, pay_basis=basis)


def employment_types(row: dict) -> set[str]:
    raw = row.get("job_employment_types")
    if not isinstance(raw, list) or not raw:
        raw = [row.get("job_employment_type")]
    return {value.strip().upper() for value in raw if isinstance(value, str) and value.strip()}


def posting_salary(row: dict) -> AnnualSalary | None:
    raw_display = row.get("job_salary_string")
    display = raw_display.upper() if isinstance(raw_display, str) else ""
    if re.search(r"\b(?:estimate\w*|predicted|projected|OTE|on-target earnings)\b", display, re.I):
        return None
    base = bool(re.search(r"\bbase(?: pay| salary| compensation)?\b", display, re.I))
    total = bool(re.search(r"\btotal (?:pay|compensation)\b", display, re.I))
    if (base and total) or re.search(r"\b(?:commission|equity|bonus)\b", display, re.I):
        return None
    basis = "base" if base else "total" if total else "unspecified"
    explicit = {token for token in re.findall(r"\b[A-Z]{3}\b", display) if token in CURRENCIES}
    declared = row.get("job_salary_currency")
    if isinstance(declared, str) and declared.strip().upper() in CURRENCIES:
        explicit.add(declared.strip().upper())
    for symbol, code in {"US$": "USD", "CA$": "CAD", "AU$": "AUD", "€": "EUR", "£": "GBP", "₹": "INR"}.items():
        if symbol in display:
            explicit.add(code)
    if len(explicit) > 1:
        return None
    country = str(row.get("job_country") or "").upper()
    currency = next(iter(explicit), DOLLAR_CURRENCY.get(country) if "$" in display else None)
    return normalize_salary(row.get("job_min_salary"), row.get("job_max_salary"), row.get("job_salary_period"), currency,
                            full_time=employment_types(row) == {"FULLTIME"}, basis=basis)


def observed_ranges(postings: list[MarketEvidence], scope: MarketScope, employment: str | None, *, dated=False):
    eligible = [p for p in postings if p.salary and p.seniority == scope.seniority and p.employer
                and p.employment_type == "Full-time" and p.remote is not True]
    if dated:
        eligible = [p for p in eligible if p.salary.pay_basis != "unspecified"
                    and p.published_at and timedelta(0) <= p.retrieved_at - p.published_at <= timedelta(days=45)
                    and (not scope.experience or p.experience_scope == scope.experience)]
    if scope.seniority == "unknown" or not scope.city or not scope.country or employment != "Full-time":
        return 0, []
    groups = defaultdict(list)
    for posting in eligible:
        groups[(posting.salary.currency, posting.salary.pay_basis if dated else "unspecified")].append(posting)
    ranges = []
    for (currency, basis), group in sorted(groups.items()):
        if len(group) < MIN_SAMPLE or len({p.employer.casefold() for p in group}) < 3:
            continue
        midpoints = [(p.salary.minimum + p.salary.maximum) / 2 for p in group]
        q1, _, q3 = quantiles(midpoints, n=4, method="inclusive")
        ranges.append(ObservedSalaryRange(currency=currency, pay_basis=basis, sample_size=len(group), p25=round(q1, 2),
                                          median=round(median(midpoints), 2), p75=round(q3, 2),
                                          evidence_ids=[p.id for p in group]))
    return len(eligible), ranges
