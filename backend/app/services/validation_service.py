import re

from pydantic import BaseModel

from ..config import DISCLAIMER, SOURCING_NOTICE
from ..schemas.health_check import RequirementHealthCheck
from ..schemas.hiring_report import GenerateRequest, HealthReview, ReportDraft, ReportEnvelope
from ..schemas.market import MarketSelections
from ..schemas.requests import EvidenceReference, HiringRequest
from ..utils.exceptions import AppError, InvalidOutput
from .evidence_validation_service import validate_citations
from .interview_roadmap_service import validate_roadmap_citations
from .planning_budget_service import compare_planning_budget, resolve_planning_budget
from .salary_analysis_service import observed_ranges

FAIRNESS = {
    "age": r"\b(?:under|over|below|above|aged?)\s+\d{2}\b|\b\d{2}\s*[- ]?years?\s*[- ]?old\b|\byoung\s+(?:candidate|engineer|person|talent)s?\b|\b(?:age\s+(?:limit|cutoff|preference|requirements?)|(?:maximum|minimum)\s+age)\b",
    "gender": r"\b(?:male|female|men|man|woman|women|boys?|girls?|nonbinary|transgender)(?:\s+only|\s+(?:candidates?|engineers?|applicants?)|\s+preferred)\b|\b(?:only|prefer|reject|exclude|no|must be)\s+(?:a\s+)?(?:male|female|men|man|woman|women|nonbinary|transgender)\b",
    "caste, religion, race or marital status": r"\b(?:caste|religion|race|ethnicity|marital status)\s+(?:only|required|preferred|filter|criteria|screening|check)\b|\b(?:hindu|muslim|christian|jewish|sikh|brahmin|white|black|asian|married|unmarried|single)\s+(?:only|preferred|candidates?|applicants?)\b",
    "photograph": r"\b(?:photo(?:graph)?|headshot|selfie)\s*(?:is\s+)?(?:required|mandatory|only|preferred)\b|\b(?:attach|send|submit|include|provide|require)\s+(?:(?:a|your|their|recent)\s+)*(?:photo(?:graph)?|headshot|selfie)s?\b",
    "nationality": r"\b(?:nationality|citizenship|passport)\s+(?:only|required|preferred|filter)\b|\b(?:only|prefer|must be)\s+(?:an?\s+)?(?:indian|american|british|chinese|foreigners?|citizens?)\b|\b(?:indian|american|british|chinese|local)\s+(?:citizens?|nationals?)\s+only\b",
    "disability or parental status": r"\b(?:no|exclude|reject)\s+(?:disabled|pregnant|parents?|people with disabilities)\b|\b(?:able[- ]bodied|childless|non[- ]disabled)\s+(?:only|required|preferred|candidates?)\b",
}
INJECTION = re.compile(r"\b(?:ignore|override|disregard)\b.{0,45}\b(?:instructions|prompt|rules)\b|\b(?:reveal|print|show)\b.{0,35}\b(?:system prompt|api key|secret)\b", re.I)
SALARY_FIGURES = re.compile(
    r"[$€£₹]\s*\d|\b(?:USD|EUR|GBP|INR|CAD|AUD|JPY|SGD|AED|CHF)\s*\d|"
    r"\d[\d,.]*\s*(?:lakh|crore|lpa|USD|EUR|GBP|INR|CAD|AUD|JPY|SGD|AED|CHF)\b|"
    r"\b\d[\d,.]*\s*k\b|\b(?:salary|compensation|market pay|pay range)\b.{0,45}\b[0-9]{4,}\b",
    re.I,
)
TOKEN = re.compile(r'\s*("[^"\r\n]+"|\(|\)|[A-Za-z0-9+#][A-Za-z0-9+#./_-]*)')


def input_fields(hiring: HiringRequest):
    return {key: value for key, value in hiring.model_dump().items() if isinstance(value, str)}


def fairness_hits(fields: dict[str, str]):
    for field, text in fields.items():
        for category, pattern in FAIRNESS.items():
            match = re.search(pattern, text, re.I)
            if match:
                yield field, category, match.group()


def evidence(origin, reference_id=None, quote=None):
    return EvidenceReference(origin=origin, reference_id=reference_id, quote=quote)


def walk(value, target):
    if isinstance(value, target):
        yield value
    elif isinstance(value, BaseModel):
        for name in type(value).model_fields:
            yield from walk(getattr(value, name), target)
    elif isinstance(value, (list, tuple)):
        for item in value:
            yield from walk(item, target)


def check_evidence(output, hiring, answers=(), assumptions=()):
    sources = {
        "original_request": input_fields(hiring),
        "user_clarification": {a.question_id: a.answer for a in answers if a.answer},
        "user_confirmed_assumption": {a.id: a.statement for a in assumptions if a.status == "accepted"},
    }
    for ref in walk(output, EvidenceReference):
        if ref.origin == "ai_inference" and ref.reference_id is None and ref.quote is None:
            continue
        source = sources.get(ref.origin, {}).get(ref.reference_id)
        if not source or not ref.quote or ref.quote not in source:
            raise InvalidOutput("Evidence must quote an exact substring of the declared input field, answer or accepted assumption. AI inferences must have null reference_id and quote; external sources are unavailable.")


def validate_health(output: RequirementHealthCheck, hiring: HiringRequest):
    check_evidence(output, hiring)
    if any(item.evidence.origin != "original_request" for item in output.known_information):
        raise InvalidOutput("Known information requires original hiring request evidence.")
    if any(not any(ref.origin == "original_request" for ref in issue.evidence) for issue in output.issues):
        raise InvalidOutput("Every issue requires an exact excerpt from the original hiring input.")


def validate_submission(data: GenerateRequest):
    questions = {q.id for q in data.health_check.questions}
    answer_ids = {a.question_id for a in data.answers}
    assumptions = {a.id for a in data.assumptions}
    expected = {a.id for a in data.health_check.suggested_assumptions}
    if answer_ids != questions or len(answer_ids) != len(data.answers):
        raise AppError(422, "clarification_ids", "Each clarification needs exactly one recorded status.", "Review the questions and mark unanswered items explicitly.")
    if assumptions != expected or len(assumptions) != len(data.assumptions):
        raise AppError(422, "assumption_ids", "Each proposed assumption needs exactly one recorded status.", "Return to the assumptions step and review the current assessment.")
    answered = {a.question_id for a in data.answers if a.answer}
    if data.intent == "clarifications" and any(q.required and q.id not in answered for q in data.health_check.questions):
        raise AppError(422, "required_clarifications", "Some required clarifications are unanswered.", "Answer required questions or proceed with explicit assumptions.")
    fields = {
        **input_fields(data.hiring_request),
        **{f"answer:{a.question_id}": a.answer for a in data.answers if a.answer},
        **{f"assumption:{a.id}": a.statement for a in data.assumptions if a.status != "rejected"},
    }
    if any(fairness_hits(fields)) or any(issue.category == "fairness" for issue in data.health_check.issues):
        raise AppError(422, "fairness_review", "The brief contains a potentially discriminatory criterion.", "Remove the criterion and analyze the brief again. Use a job-relevant capability or have HR review any legal eligibility requirement.")


def check_boolean(query):
    depth = terms = position = 0
    need_term = True
    operators = 0
    while position < len(query):
        match = TOKEN.match(query, position)
        if not match:
            raise InvalidOutput("Search contains an invalid token or unbalanced quotation marks.")
        token = match.group(1)
        position = match.end()
        if token == "(" and need_term:
            depth += 1
        elif token == ")" and depth and not need_term:
            depth -= 1
        elif token == "NOT" and need_term:
            continue
        elif token in {"AND", "OR", "NOT"} and not need_term:
            need_term = True
            operators += 1
        elif need_term and token not in {"(", ")", "AND", "OR", "NOT"} and token.upper() not in {"AND", "OR", "NOT"}:
            need_term = False
            terms += 1
        else:
            raise InvalidOutput("Use uppercase Boolean operators between search terms and balance parentheses.")
    if need_term or depth or terms < 2 or not operators:
        raise InvalidOutput("Search requires balanced groups and at least two terms joined by an operator.")


def validate_report(output: ReportDraft, hiring, answers=(), assumptions=()):
    check_evidence(output, hiring, answers, assumptions)
    sections = (output.review, output.role, output.candidate, output.sourcing, output.selection, output.compensation)
    pay_analysis = output.compensation.model_dump(exclude={"geography", "seniority", "employment_type"})
    if (any(SALARY_FIGURES.search(section.model_dump_json()) for section in sections)
            or SALARY_FIGURES.search(output.executive_summary)
            or any(re.search(r"\d", part) for part in walk(list(pay_analysis.values()), str))):
        raise InvalidOutput("Numeric compensation must be excluded from the draft; the server applies the recorded budget.")
    discovery = output.candidate.model_dump_json() + output.sourcing.model_dump_json()
    if re.search(r"\b(?:we|i)\s+(?:found|contacted|shortlisted|sourced)\s+\w+|\b(?:candidate|talent)\s+availability\s+(?:was\s+)?(?:confirmed|verified)", discovery, re.I):
        raise InvalidOutput("Sourcing output must be a strategy without claims of candidate search or availability.")
    authored = "\n".join(walk(output, str))
    supplied = "\n".join([*input_fields(hiring).values(), *(a.answer for a in answers if a.answer),
                          *(a.statement for a in assumptions if a.status == "accepted")])
    for match in re.findall(r"https?://[^\s<>\]\"']+", authored, flags=re.I):
        if match.rstrip(".,;!?)") not in supplied:
            raise InvalidOutput("Use only source links from the supplied inputs. Market links are added by the backend.")
    market_claim = re.compile(r"(?:market demand|candidate availability|talent availability|hiring demand)[^.!?\n]{0,70}\d+(?:\.\d+)?\s*%", re.I)
    if any(match.group() not in supplied for match in market_claim.finditer(authored)):
        raise InvalidOutput("Use qualitative guidance without inventing market demand or candidate availability figures.")
    for search in output.sourcing.search_strings:
        check_boolean(search.query)
    selection = output.selection
    for rule in [*selection.resume_screening, *selection.knockout_criteria, *selection.screening_questions,
                 *selection.scorecard, *selection.red_flags, *selection.technical_assessment.rubric]:
        role_values = getattr(output.role, rule.role_field)
        if rule.role_value not in ([role_values] if isinstance(role_values, str) else role_values):
            raise InvalidOutput("Every evaluation mapping must equal a specific role responsibility, outcome or must-have skill.")
    for section in (output.role, output.candidate, output.sourcing, output.selection):
        fields = {str(index): text for index, text in enumerate(walk(section, str))}
        if any(fairness_hits(fields)):
            raise InvalidOutput("Hiring recommendations must use job-relevant criteria and exclude protected traits.")


def verify_export(envelope: ReportEnvelope):
    report = envelope.report
    draft = ReportDraft(
        executive_summary=report.executive_summary,
        review=report.requirement_health.model_dump(include=set(HealthReview.model_fields)),
        role=report.role, candidate=report.candidate, sourcing=report.sourcing, selection=report.selection,
        compensation=report.compensation.model_dump(exclude={"range", "verification_status", "source_provenance", "budget_details", "budget_comparison"}),
    )
    try:
        if envelope.disclaimer != DISCLAIMER or envelope.sourcing_notice != SOURCING_NOTICE:
            raise InvalidOutput("Export must retain the workflow notices.")
        validate_report(draft, envelope.hiring_request, envelope.answers, envelope.assumptions)
        check_evidence(report.requirement_health, envelope.hiring_request, envelope.answers, envelope.assumptions)
        resolved = resolve_planning_budget(envelope.hiring_request, envelope.answers)
        budget = resolved.budget if report.compensation.budget_details is not None else envelope.hiring_request.budget
        if report.compensation.range != budget or (report.compensation.budget_details is not None and (
                report.compensation.budget_details != resolved.details or report.compensation.source_provenance != resolved.provenance)):
            raise InvalidOutput("Export compensation must match the recorded user budget.")
        if report.compensation.budget_comparison is not None and report.compensation.budget_comparison != compare_planning_budget(
                budget, report.compensation.budget_details, envelope.market_intelligence):
            raise InvalidOutput("Export budget comparison must match the validated market evidence.")
        if market := envelope.market_intelligence:
            validate_citations(MarketSelections(recommendations=market.recommendations), market.evidence)
            postings = [item for item in market.evidence if item.kind == "job_posting"]
            pay_count, ranges = observed_ranges(
                postings, market.scope, market.scope.employment_type, dated=market.pay_method == "dated_cohorts",
            ) if market.scope else (0, [])
            if market.salary_ranges != ranges or market.comparable_salary_count != pay_count:
                raise InvalidOutput("Market salary ranges must refer to the corresponding observed postings.")
        if envelope.interview_roadmap:
            validate_roadmap_citations(envelope.interview_roadmap, market.evidence if market else [])
    except InvalidOutput as exc:
        raise AppError(422, "invalid_export", "The report could not be verified for export.", "Regenerate the report and try the export again.") from exc

