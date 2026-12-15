import re
from decimal import Decimal
from typing import NamedTuple

from ..schemas.hiring_report import BudgetDetails
from ..schemas.requests import Budget
from .salary_analysis_service import CURRENCIES, DOLLAR_CURRENCY

UNITS = {"k": 1000, "m": 1000000, "million": 1000000, "l": 100000, "lakh": 100000,
         "lakhs": 100000, "lac": 100000, "lacs": 100000, "lpa": 100000, "cr": 10000000,
         "crore": 10000000, "crores": 10000000}
CURRENCY = "|".join(sorted(CURRENCIES | {r"RS\.?", r"US\$", r"CA\$", r"AU\$", r"NZ\$", r"SG\$", r"HK\$", "₹", "€", "£", r"\$"}))
AMOUNT = rf"(?:(?P<{{p}}currency>{CURRENCY})\s*)?(?P<{{p}}number>\d[\d,]*(?:\.\d+)?)\s*(?P<{{p}}unit>{'|'.join(sorted(UNITS, key=len, reverse=True))})?(?!\w|[.,]\d)"
RANGE = re.compile(rf"(?<!\w){AMOUNT.format(p='low')}\s*(?:[-–—]|\bto\b)\s*{AMOUNT.format(p='high')}", re.I)
SINGLE = re.compile(rf"(?<!\w){AMOUNT.format(p='low')}", re.I)
CUE = re.compile(r"\b(?:salary|budget|compensation|base pay|CTC|pay band|LPA)\b|[₹€£$]", re.I)
PERIODS = {
    "annual": r"\b(?:annual(?:ly)?|yearly|per\s+(?:year|annum)|a year)\b|p\.a\.|(?<![a-z])lpa\b|/\s*(?:year|yr)\b",
    "monthly": r"\b(?:monthly|per month|a month)\b|/\s*(?:month|mo)\b",
    "hourly": r"\b(?:hourly|per hour|an hour)\b|/\s*(?:hour|hr)\b",
}
SYMBOLS = {"₹": "INR", "RS": "INR", "€": "EUR", "£": "GBP", **{f"{country}$": code for country, code in DOLLAR_CURRENCY.items()}}


class ResolvedBudget(NamedTuple):
    budget: Budget | None
    details: BudgetDetails
    provenance: str


def compare_planning_budget(budget, details, market):
    if not budget or not details or not market or market.pay_method != "dated_cohorts" or not market.scope:
        return None
    if details.pay_basis == "unspecified":
        return "Confirm whether the budget is base pay or total compensation to compare it with market pay."
    if budget.period == "hourly" and market.scope.employment_type != "Full-time":
        return "Confirm full-time hours to compare the hourly budget with annual market pay."
    cohort = next((item for item in market.salary_ranges
                   if item.currency == budget.currency and item.pay_basis == details.pay_basis), None)
    if not cohort:
        return "Budget comparison unavailable. There are too few comparable disclosures for this role, location, currency, and pay basis."
    factor = {"annual": 1, "monthly": 12, "hourly": 2080}[budget.period]
    basis = "base pay" if details.pay_basis == "base" else "total compensation"
    if budget.maximum * factor < cohort.p25:
        return f"Budget below the observed {basis} range. The budget maximum is below the 25th percentile of {cohort.sample_size} comparable employer disclosures."
    if details.kind != "cap" and budget.minimum * factor > cohort.p75:
        return f"Budget above the observed {basis} range. The budget minimum is above the 75th percentile of {cohort.sample_size} comparable employer disclosures."
    if details.kind == "cap":
        return f"The budget cap reaches the observed {basis} range from {cohort.sample_size} comparable employer disclosures."
    return f"The budget overlaps the observed {basis} range from {cohort.sample_size} comparable employer disclosures."


def parse_budget(text, location):
    if re.search(r"\b(?:budget\s+(?:is\s+)?(?:unknown|unset|unapproved|not\s+(?:agreed|set|approved|confirmed))|no (?:approved |confirmed )?budget|market (?:estimate|survey|says))\b", text, re.I):
        return None
    periods = {period for period, pattern in PERIODS.items() if re.search(pattern, text, re.I)}
    if len(periods) != 1:
        return None
    currencies = {item.upper() for item in re.findall(r"\b[A-Z]{3}\b", text, re.I) if item.upper() in CURRENCIES}
    for symbol, code in SYMBOLS.items():
        if (re.search(r"\brs\.?\s*\d", text, re.I) if symbol == "RS" else symbol in text):
            currencies.add(code)
    if re.search(r"(?<![a-z])lpa\b", text, re.I):
        currencies.add("INR")
    if not currencies and re.search(r"\bIndia\b", location or "", re.I) and re.search(r"\b(?:lakhs?|lacs?|crores?)\b", text, re.I):
        currencies.add("INR")
    if not currencies and "$" in text:
        country = re.search(r"\b(US|USA|United States|Canada|Australia|New Zealand|Singapore|Hong Kong)\b", f"{location or ''} {text}", re.I)
        if country:
            key = {"usa": "US", "united states": "US", "canada": "CA", "australia": "AU",
                   "new zealand": "NZ", "singapore": "SG", "hong kong": "HK"}.get(country[0].casefold(), "US")
            currencies.add(DOLLAR_CURRENCY[key])
    if len(currencies) != 1:
        return None

    matches = [match for match in RANGE.finditer(text) if any(
        match[key] for key in ("lowcurrency", "highcurrency", "lowunit", "highunit")
    ) or re.match(rf"\s*(?:{CURRENCY})(?!\w)", text[match.end():], re.I)]
    if len(matches) > 1:
        return None
    kind = "range"
    if not matches:
        matches = [match for match in SINGLE.finditer(text)
                   if not text[match.end():].lstrip().startswith("%")
                   and (match["lowcurrency"] or match["lowunit"]
                        or re.match(rf"\s*(?:{CURRENCY})(?!\w)", text[match.end():], re.I))]
        kind = "cap" if re.search(r"\b(?:up\s*to|max(?:imum)?|cap(?:ped)?|ceiling)\b", text, re.I) else "target"
    if len(matches) != 1 or (kind != "range" and re.search(r"\b(?:at least|starting at|from)\s+[$₹€£\d]", text, re.I)):
        return None
    values = matches[0].groupdict()
    low_unit = (values["lowunit"] or "").lower()
    high_unit = (values.get("highunit") or "").lower()
    low, high = values["lownumber"], values.get("highnumber")
    if any("," in raw and not re.fullmatch(r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,2}(?:,\d{2})*,\d{3}(?:\.\d+)?", raw)
           for raw in filter(None, (low, high))):
        return None
    low_number = Decimal(low.replace(",", ""))
    high_number = Decimal(high.replace(",", "")) if high else low_number
    minimum = low_number * UNITS.get(low_unit or (high_unit if low_number < 1000 else ""), 1)
    maximum = high_number * UNITS.get(high_unit or (low_unit if high_number < 1000 else ""), 1) if high else minimum
    if not 0 < minimum <= maximum <= 1e9:
        return None
    base = re.search(r"\bbase(?: pay| salary| compensation)?\b", text, re.I)
    total = re.search(r"\b(?:total compensation|total pay|CTC|cost to company)\b", text, re.I)
    if base and total:
        return None
    basis = "base" if base else "total" if total else "unspecified"
    budget = Budget(minimum=float(minimum), maximum=float(maximum), currency=currencies.pop(), period=periods.pop())
    return budget, kind, basis


def resolve_planning_budget(hiring, answers):
    supplied = hiring.budget
    brief_budget = parse_budget(hiring.request, hiring.location) if CUE.search(hiring.request) else None
    candidates = [answer for answer in answers if answer.answer and re.search(r"\d", answer.answer)
                  and (CUE.search(answer.answer) or re.search(r"budget|compensation|salary", answer.question_id)
                       or re.search(r"\b(?:" + "|".join(sorted(CURRENCIES)) + r")\s*\d", answer.answer, re.I))]
    parsed = [(answer.question_id, parse_budget(answer.answer, hiring.location)) for answer in candidates]
    usable = [(key, value) for key, value in parsed if value]
    ids = [key for key, _ in parsed]
    if usable:
        first = usable[0][1]
        budget, kind, basis = first
        if (supplied and supplied != budget) or any(value != first for _, value in usable[1:]):
            return ResolvedBudget(None, BudgetDetails(status="conflicting", clarification_ids=ids),
                                  "The recorded budget figures disagree. Confirm the intended budget before using a range.")
        if len(usable) == len(parsed):
            return ResolvedBudget(budget, BudgetDetails(status="recorded", kind=kind, pay_basis=basis,
                                                       clarification_ids=ids), "Recruiter-provided budget from clarification answers.")
    if candidates:
        return ResolvedBudget(None, BudgetDetails(status="needs_confirmation", clarification_ids=ids),
                              "A budget was mentioned in clarifications. Confirm one amount or range, its currency, and its pay period.")
    if supplied:
        basis = brief_budget[2] if brief_budget and brief_budget[0] == supplied else "unspecified"
        return ResolvedBudget(supplied, BudgetDetails(status="recorded", kind="range" if supplied.minimum != supplied.maximum else "target",
                                                      pay_basis=basis),
                              "User-provided budget in the original hiring request form.")
    if brief_budget:
        budget, kind, basis = brief_budget
        return ResolvedBudget(budget, BudgetDetails(status="recorded", kind=kind, pay_basis=basis),
                              "Recruiter-provided budget from the original hiring brief.")
    return ResolvedBudget(None, BudgetDetails(status="not_provided"), "No planning budget was supplied.")
