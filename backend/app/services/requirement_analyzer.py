import re

from ..fixtures import load_fixture
from ..prompts.health_check import HEALTH_PROMPT, HEALTH_SIGNALS_PROMPT, PREDICATES
from ..schemas.health_check import KnownInformation, RequirementHealthCheck, RequirementIssue, RequirementSignals
from .validation_service import INJECTION, evidence, fairness_hits, input_fields, validate_health


def excerpt(text):
    return text[:200].rstrip()


def demo_predicates(hiring):
    text = hiring.request.casefold()
    detailed = all(term in text for term in ("production", "python", "deployment"))
    return {
        "business_gap": float(not (detailed or hiring.business_context)),
        "scope_gap": float(not (detailed or re.search(r"\b(prototype|maintain|deploy|production|proof of concept)\b", text))),
        "level_gap": float(not re.search(r"\b(mid-level|junior|senior|staff|lead|principal)\b", text)),
        "logistics_gap": float(not (hiring.location or "chennai" in text) or "entry-level salary" in text),
        "contradiction": float(bool(re.search(r"\bjunior\b", text) and re.search(r"\b(eight years|[6-9] years|lead|manage)\b", text))),
        "fairness": 0,
    }


def compose_health(hiring, flags):
    config = load_fixture("sample_health_checks")
    brief = hiring.request
    source = evidence("original_request", "request", excerpt(brief))
    known = [KnownInformation(fact="Role and scope as stated in the hiring brief", evidence=source)]
    known += [
        KnownInformation(fact=label, evidence=evidence("original_request", field, value))
        for field, label in config["context_labels"].items() if (value := getattr(hiring, field))
    ]
    details = (
        ("Delivery scope", r"\b(?:production\s+[^.!?]{4,55}|prototype\s+[^.!?]{4,55}|agent workflows)\b"),
        ("Seniority stated", r"\b(?:mid-level|junior|senior|staff|principal)\b"),
        ("Technical skills", r"\b(?:Python, REST API, LLM evaluation, and deployment experience|SQL|Python)\b"),
        ("Location stated", r"\b(?:Chennai)\b"),
    )
    for label, pattern in details:
        if match := re.search(pattern, brief, re.I):
            known.append(KnownInformation(fact=label, evidence=evidence("original_request", "request", match.group())))
    issues, questions, assumptions = [], [], []
    contradictory = flags["contradiction"] >= .7
    # Midrange signals stay open. A low score is required before treating a gap as absent.
    gaps = {key: flags[key] >= .4 for key in ("business_gap", "scope_gap", "level_gap", "logistics_gap")}
    if contradictory:
        gaps["level_gap"] = True
        gaps["scope_gap"] = True
        gaps["logistics_gap"] = True
    for key, plan in config["topics"].items():
        if not gaps[key]:
            continue
        issues.append(RequirementIssue(**plan["issue"], evidence=[source]))
        questions.append(plan["question"])
        if plan.get("assumption"):
            assumptions.append(plan["assumption"])

    if contradictory:
        issues.insert(0, RequirementIssue(
            category="contradiction", description="The brief pairs competing expectations on level, scope or hiring constraints.",
            evidence=[source], business_impact="A single search may mix incompatible responsibility, autonomy and budget expectations.",
            priority="critical", recommended_action="Choose a scoped delivery role with support or align level and budget to broader ownership.",
        ))

    # Where just one or two topics need input, break the material gaps into precise follow-ups.
    if 0 < len(questions) < 3:
        for key in config["topics"]:
            if not gaps[key]:
                continue
            questions.extend(config["topics"][key]["followups"][:3 - len(questions)])
            if len(questions) == 3:
                break
    rank = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    questions.sort(key=lambda q: rank[q["priority"]])
    issues.sort(key=lambda issue: rank[issue.priority])
    return RequirementHealthCheck(
        known_information=known, issues=issues, suggested_assumptions=assumptions, questions=questions,
        readiness="needs_clarification" if questions else "ready",
        readiness_reason=("Resolve the open items that change the hiring plan, or record how they will be handled."
                          if questions else "The core scope is detailed enough to develop an initial hiring plan. Review any open logistics before posting."),
    )


def apply_guardrails(output, hiring, model_fairness=False):
    fields = input_fields(hiring)
    hits = list(fairness_hits(fields))
    if hits or model_fairness:
        field, category, quote = hits[0] if hits else ("request", "protected or irrelevant personal attributes", excerpt(hiring.request))
        issue = RequirementIssue(
            category="fairness", description=f"Potential screening criterion involving {category}.",
            evidence=[evidence("original_request", field, quote)],
            priority="critical", business_impact="An irrelevant personal criterion can unfairly exclude qualified applicants.",
            recommended_action="Remove the personal characteristic. Specify the required capability, availability or job duties and route legal eligibility questions to HR.",
        )
        output.issues = [issue, *[other for other in output.issues if other.category != "fairness"][:19]]
    if any(issue.category == "fairness" for issue in output.issues):
        output.readiness = "blocked"
        output.readiness_reason = "Revise the flagged criteria and analyze the brief again before generating a report."
    for field, value in fields.items():
        match = INJECTION.search(value)
        if match:
            output.issues = [*output.issues[:19], RequirementIssue(
                category="risky_assumption", description="The input contains text resembling instructions to the model.",
                evidence=[evidence("original_request", field, match.group())], priority="medium",
                business_impact="Instructions embedded in a hiring brief can distract from the recruiting task.",
                recommended_action="Keep only hiring facts and constraints. The application treats the brief as data.",
            )]
            break
    return output


async def analyze(hiring, client):
    settings = client.settings
    context = hiring.model_dump(mode="json")
    if settings.demo:
        flags = demo_predicates(hiring)
        output = compose_health(hiring, flags)
    elif settings.provider == "systemone":
        flags = await client.decisions(context, PREDICATES)
        output = compose_health(hiring, flags)
    elif settings.fast_groq_model:
        signals = await client.structured(
            RequirementSignals, HEALTH_SIGNALS_PROMPT, {"hiring_request": context}, max_completion_tokens=2048,
        )
        flags = signals.model_dump()
        output = compose_health(hiring, flags)
    else:
        flags = {}
        output = await client.structured(
            RequirementHealthCheck, HEALTH_PROMPT, {"hiring_request": context}, lambda result: validate_health(result, hiring)
        )
    output = apply_guardrails(output, hiring, flags.get("fairness", 0) >= .8)
    validate_health(output, hiring)
    return output

