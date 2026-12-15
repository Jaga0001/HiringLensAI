import re

from ..schemas.hiring_report import InterviewQuestion, InterviewRound
from ..utils.exceptions import InvalidOutput
from .job_market_service import seniority
from .market_intelligence_service import confirmed_input
from .skill_frequency_service import extract_skills

BASE = "Relevant build experience"
CORE = "Role-critical skills"
DOMAIN = "Problem and domain fit"
EXECUTION = "Execution and collaboration"
BONUS = "Nice-to-have capability"


def requested_rounds(text):
    numbered = re.findall(r"\bround\s+([1-8])\s*[:.\-–—]\s*([^\n.;]+?)(?=\s*[,;]?\s*round\s+[1-8]\s*[:.\-–—]|[\n.;]|$)", text, re.I)
    if numbered:
        return [name.strip(" ,") for _, name in numbered] if [int(number) for number, _ in numbered] == list(range(1, len(numbered) + 1)) else []
    listed = re.search(r"\b(?:interview rounds|interview process|interview plan)\s*:\s*([^\n.]+)", text, re.I)
    return re.split(r"\s*(?:,|;|→|->|\bthen\b)\s*", listed[1]) if listed else []


ROUND_TYPES = (
    (r"\b(?:hr|people ops|offer|logistics)\b", "HR and offer alignment", "Recruiter or HR partner", 25, (),
     r"\b(?:hr interview|offer process|people team)\b", False),
    (r"\b(?:recruiter|phone screen|initial screen)\b", "Recruiter screen", "Recruiter", 25, (BASE,),
     r"\b(?:phone screen|recruiter screen)\b", False),
    (r"\b(?:system design|architecture)\b", "System design interview", "Engineering lead or architect", 45, (DOMAIN, CORE),
     r"\b(?:system design|architecture)\b", False),
    (r"\b(?:coding|live code)\b", "Coding interview", "Technical interviewer", 45, (CORE, BONUS),
     r"\b(?:coding|programming|technical interview)\b", True),
    (r"\b(?:technical|practical|work sample|take.home|case study)\b", "Technical work sample", "Technical interviewer", 60, (CORE, BONUS),
     r"\b(?:technical interview|work sample|practical exercise|case study)\b", True),
    (r"\b(?:stakeholder|collaboration|behavioral|behavioural|cross.functional)\b", "Collaboration interview", "Cross-functional partner", 30, (EXECUTION,),
     r"\b(?:behavioral|behavioural|collaboration)\b", False),
    (r"\b(?:hiring manager|manager|leadership|director|final)\b", "Hiring manager interview", "Hiring manager", 35, (BASE, DOMAIN),
     r"\b(?:hiring manager|leadership interview)\b", False),
)


def matching_rounds(brief):
    names = requested_rounds(brief)
    if not names or len(names) > 8:
        return []
    matches = [next((entry[1:] for entry in ROUND_TYPES if re.search(entry[0], name, re.I)), None) for name in names]
    return matches if all(matches) else []


def build_roadmap(data, draft, market):
    _, brief = confirmed_input(data)
    skills = market.scope.skills if market and market.scope else []
    requested_skills = set(extract_skills(brief, skills))
    evidence = market.evidence if market else []
    observed_skills = {skill for item in evidence if item.kind == "job_posting" for skill in item.skills}
    levels = seniority(brief)
    validated_skills = set(extract_skills(" ".join(draft.role.must_have_skills), skills))
    technical = bool(requested_skills or validated_skills.intersection(observed_skills)
                     or re.search(r"\b(?:engineer|developer|analyst|design|implement|technical|build)\b", brief, re.I))
    ownership = levels in {"lead", "senior"} and bool(re.search(
        r"\b(?:architect\w*|own\w*|lead\w*|scale|production|strategy)\b", brief, re.I))
    collaboration = bool(re.search(r"\b(?:stakeholders?|cross[ -]functional|customers?|clients?|mentor\w*|communicat\w*)\b", brief, re.I))
    dimensions = {row.dimension: row for row in draft.selection.scorecard}

    def round_for(title, interviewer, duration, names, topic, *, exercise=False):
        rows = [dimensions[name] for name in names]
        role_skills = requested_skills | set(extract_skills(" ".join(row.role_value for row in rows), skills))
        practice = [item.id for item in evidence if item.research_use == "interview_practice"
                    and re.search(topic, f"{item.title} {item.excerpt}", re.I)][:3]
        support = [item.id for item in evidence if (
            item.research_use == "interview_guidance" and re.search(topic, f"{item.title} {item.excerpt}", re.I)
            or exercise and item.kind == "job_posting" and role_skills.intersection(item.skills)
        )][:4]
        if rows:
            objective = rows[0].objective
            criteria = [row.evidence_to_seek for row in rows]
            questions = [InterviewQuestion(question=row.interview_question, expected_answer=row.strong_answer) for row in rows]
        else:
            objective = "Confirm the work arrangement and any unresolved offer logistics."
            criteria = ["Availability and practical constraints are recorded consistently.",
                        "Open questions about the approved offer structure have a named follow-up owner."]
            questions = [InterviewQuestion(
                question="What start date and work arrangement would you be able to commit to?",
                expected_answer="Gives a clear timeline, confirms the disclosed work arrangement, and flags any open logistics.",
            )]
        if exercise:
            criteria.extend(item.criterion for item in draft.selection.technical_assessment.rubric[:4])
            relevant = sorted(requested_skills or role_skills.intersection(observed_skills), key=str.casefold)[:3]
            if relevant:
                competency = ", ".join(relevant)
                questions.append(InterviewQuestion(
                    question=f"Walk through how you used {competency} in a comparable deliverable. How did you verify the result?",
                    expected_answer="Describes an implementation they can explain, a relevant failure case, and reproducible checks.",
                ))
        return InterviewRound(
            title=title, interviewer=interviewer, duration_minutes=duration, objective=objective,
            criteria=list(dict.fromkeys(criteria)),
            questions=questions,
            evidence_ids=practice + support, documented_practice_ids=practice,
        )

    configured = matching_rounds(brief)
    if configured:
        rounds = [round_for(title, interviewer, duration, names, topic, exercise=exercise)
                  for title, interviewer, duration, names, topic, exercise in configured]
        validate_roadmap_citations(rounds, evidence)
        return rounds

    introductory = [BASE] + ([] if technical else [CORE, BONUS]) + ([] if ownership else [DOMAIN])
    if not collaboration:
        introductory.append(EXECUTION)
    rounds = [round_for("Role and delivery interview", "Hiring manager", 35, introductory,
                        r"\b(?:phone screen|hiring manager|experience interview|behavioral interview)\b")]
    if technical:
        rounds.append(round_for("Applied skills and work sample", "Technical interviewer", 60, [CORE, BONUS],
                                r"\b(?:coding|technical screen|technical interview|work sample|practical exercise)\b", exercise=True))
    if ownership:
        rounds.append(round_for("Ownership and decision-making", "Role lead or senior peer", 45, [DOMAIN],
                                r"\b(?:system design|architecture|case study|leadership interview)\b"))
    if collaboration:
        rounds.append(round_for("Stakeholder collaboration", "Cross-functional partner", 30, [EXECUTION],
                                r"\b(?:behavioral|behavioural|cross[ -]functional|collaboration)\b"))
    if technical and len(rounds) == 2:
        rounds.insert(0, round_for("Recruiter screen", "Recruiter", 25, (),
                                  r"\b(?:phone screen|recruiter screen)\b"))
    validate_roadmap_citations(rounds, evidence)
    return rounds


def validate_roadmap_citations(rounds, evidence):
    lookup = {item.id: item for item in evidence}
    for stage in rounds:
        referenced = set(stage.evidence_ids)
        documented = set(stage.documented_practice_ids)
        if (len(referenced) != len(stage.evidence_ids) or len(documented) != len(stage.documented_practice_ids)
                or not documented <= referenced or not referenced <= lookup.keys()):
            raise InvalidOutput("Interview stages must cite distinct retrieved evidence IDs.")
        if any(lookup[ref].research_use != "interview_practice" for ref in documented):
            raise InvalidOutput("Documented practices must cite validated company interview sources.")
        if any(not (lookup[ref].kind == "job_posting" and lookup[ref].skills
                    or lookup[ref].research_use in {"interview_practice", "interview_guidance"}) for ref in referenced):
            raise InvalidOutput("Interview citations must support interview practices or role competencies.")
