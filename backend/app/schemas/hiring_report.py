from datetime import datetime
from typing import Annotated, Literal

from pydantic import Field, model_validator

from .health_check import RequirementHealthCheck
from .market import MarketIntelligence
from .requests import (
    Assumption, Budget, ClarificationAnswer, Confidence, HiringRequest,
    Recommendation, Schema, Short, Text,
)

Items = Annotated[list[Text], Field(min_length=1, max_length=15)]
Reasons = Annotated[list[Recommendation], Field(min_length=1, max_length=8)]
Intent = Literal["clarifications", "assumptions"]


class AnalysisResponse(Schema):
    health_check: RequirementHealthCheck
    analysis_token: str = Field(min_length=64, max_length=64)
    model: Short
    mode: Literal["demo", "live"]


class GenerateRequest(Schema):
    hiring_request: HiringRequest
    health_check: RequirementHealthCheck
    analysis_token: str = Field(pattern=r"^[a-f0-9]{64}$")
    answers: list[ClarificationAnswer] = Field(max_length=6)
    assumptions: list[Assumption] = Field(max_length=8)
    intent: Intent
    fetch_market_intelligence: bool = Field(default=False, strict=True)


class Uncertainty(Schema):
    item: Text
    impact: Text


class HealthReview(Schema):
    readiness_recommendation: Recommendation
    remaining_unknowns: list[Uncertainty] = Field(max_length=20)
    ambiguities: list[Uncertainty] = Field(max_length=15)
    contradictions: list[Uncertainty] = Field(max_length=15)
    remaining_risks: list[Uncertainty] = Field(max_length=20)


class Milestones(Schema):
    day_30: Text
    day_60: Text
    day_90: Text


class RoleDefinition(Schema):
    title: Short
    seniority: Short
    employment_type: Short
    business_outcome: Text
    summary: Text
    ownership: Items
    responsibilities: Items
    must_have_skills: Items
    good_to_have_skills: Items
    experience_range: Text
    work_location: Text
    interview_stages: Items
    success_measures: Milestones
    rationale: Reasons


class CandidateTarget(Schema):
    ideal_profile: Text
    minimum_viable_profile: Text
    adjacent_titles: Items
    transferable_skills: Items
    industry_backgrounds: Items
    source_company_categories: Items
    likely_talent_pools: Items
    hiring_tradeoffs: Items
    rationale: Reasons


class SearchString(Schema):
    platform: Literal["LinkedIn", "General Boolean", "Job boards"]
    query: Text
    purpose: Text


class SourcingPlan(Schema):
    search_strings: list[SearchString] = Field(min_length=3, max_length=12)
    sourcing_channels: Items
    alternative_strategies: Items
    refinement: Items
    keywords_and_synonyms: Items
    rationale: Reasons

    @model_validator(mode="after")
    def all_platforms(self):
        if {search.platform for search in self.search_strings} != {"LinkedIn", "General Boolean", "Job boards"}:
            raise ValueError("Supply LinkedIn, general Boolean and job-board searches.")
        return self


ScorecardName = Literal["Relevant build experience", "Role-critical skills", "Problem and domain fit",
                        "Execution and collaboration", "Nice-to-have capability"]
WEIGHTS = {
    "Relevant build experience": 30,
    "Role-critical skills": 25,
    "Problem and domain fit": 20,
    "Execution and collaboration": 15,
    "Nice-to-have capability": 10,
}


class RoleMapping(Schema):
    role_field: Literal["responsibilities", "business_outcome", "must_have_skills"]
    role_value: Text


class EvaluationCriterion(RoleMapping):
    criterion: Text
    rationale: Text


class ScorecardDimension(RoleMapping):
    dimension: ScorecardName
    weight: int = Field(ge=0, le=100, strict=True)
    objective: Text
    evidence_to_seek: Text
    interview_question: Text
    strong_answer: Text
    scoring_guidance: Text


class TechnicalAssessment(Schema):
    brief: Text
    deliverables: Items
    rubric: list[EvaluationCriterion] = Field(min_length=1, max_length=10)


class SelectionPlan(Schema):
    resume_screening: list[EvaluationCriterion] = Field(min_length=1, max_length=12)
    knockout_criteria: list[EvaluationCriterion] = Field(min_length=1, max_length=8)
    screening_questions: list[EvaluationCriterion] = Field(min_length=1, max_length=12)
    scorecard: list[ScorecardDimension] = Field(min_length=5, max_length=5)
    interview_rounds: Items
    technical_assessment: TechnicalAssessment
    red_flags: list[EvaluationCriterion] = Field(min_length=1, max_length=12)
    human_review_conditions: Items
    rationale: Reasons

    @model_validator(mode="after")
    def deterministic_weights(self):
        weights = {d.dimension: d.weight for d in self.scorecard}
        if weights != WEIGHTS or sum(d.weight for d in self.scorecard) != 100:
            raise ValueError("Scorecard must use the five exact assessment weights totaling 100.")
        self.scorecard.sort(key=lambda item: list(WEIGHTS).index(item.dimension))
        return self


class CompensationDraft(Schema):
    geography: Short
    seniority: Short
    employment_type: Short
    market_positioning: Text
    rationale: Text
    confidence: Confidence
    assumptions: list[Text] = Field(max_length=10)
    increase_factors: Items
    decrease_factors: Items
    data_needed: Items


class BudgetDetails(Schema):
    status: Literal["recorded", "needs_confirmation", "conflicting", "not_provided"]
    kind: Literal["range", "target", "cap"] | None = None
    pay_basis: Literal["base", "total", "unspecified"] = "unspecified"
    clarification_ids: list[Short] = Field(default_factory=list, max_length=6)


class CompensationView(CompensationDraft):
    range: Budget | None
    verification_status: Literal["unavailable", "unverified_user_budget"]
    source_provenance: Text
    budget_details: BudgetDetails | None = None
    budget_comparison: Text | None = None

    @model_validator(mode="after")
    def range_matches_status(self):
        if (self.range is None) != (self.verification_status == "unavailable"):
            raise ValueError("Compensation range must match its verification status.")
        return self


class ReportDraft(Schema):
    executive_summary: Text
    review: HealthReview
    role: RoleDefinition
    candidate: CandidateTarget
    sourcing: SourcingPlan
    selection: SelectionPlan
    compensation: CompensationDraft


class ReportSignals(Schema):
    ai_application: bool = Field(strict=True)
    data_engineering: bool = Field(strict=True)
    software_engineering: bool = Field(strict=True)
    production: bool = Field(strict=True)
    prototype: bool = Field(strict=True)
    senior: bool = Field(strict=True)
    mid: bool = Field(strict=True)
    occupation_title: Short


class UnansweredQuestion(Schema):
    id: Short
    question: Text
    why_it_matters: Text


class ReportHealth(HealthReview):
    confirmed_requirements: list[Recommendation] = Field(max_length=24)
    accepted_assumptions: list[Assumption] = Field(max_length=8)
    unconfirmed_assumptions: list[Assumption] = Field(max_length=8)
    rejected_assumptions: list[Assumption] = Field(max_length=8)
    unanswered_questions: list[UnansweredQuestion] = Field(max_length=6)


class HiringIntelligenceReport(Schema):
    executive_summary: Text
    requirement_health: ReportHealth
    role: RoleDefinition
    candidate: CandidateTarget
    sourcing: SourcingPlan
    selection: SelectionPlan
    compensation: CompensationView


class InterviewQuestion(Schema):
    question: Text
    expected_answer: Text


class InterviewRound(Schema):
    title: Short
    objective: Text
    duration_minutes: int = Field(ge=15, le=90)
    interviewer: Short
    criteria: Items
    questions: list[InterviewQuestion] = Field(min_length=1, max_length=5)
    evidence_ids: list[str] = Field(default_factory=list, max_length=8)
    documented_practice_ids: list[str] = Field(default_factory=list, max_length=4)
    recommendation_type: Literal["ai_recommendation"] = "ai_recommendation"


class OccupationResearch(Schema):
    title: Short
    description: Text
    skills: Annotated[list[Short], Field(max_length=6)]
    source_url: str = Field(pattern=r"^https://esco\.ec\.europa\.eu/en/classification/occupation\?uri=http%3A%2F%2Fdata\.europa\.eu%2Fesco%2Foccupation%2F[0-9a-f-]{36}$")


class InterviewPlan(Schema):
    rounds: list[InterviewRound] = Field(min_length=3, max_length=6)


class ReportEnvelope(Schema):
    hiring_request: HiringRequest
    answers: list[ClarificationAnswer] = Field(max_length=6)
    assumptions: list[Assumption] = Field(max_length=8)
    intent: Intent
    model: Short
    mode: Literal["demo", "live"]
    generated_at: datetime
    sourcing_notice: Text
    disclaimer: Text
    verification_limitations: Items
    research_status: Literal["not_run", "matched", "no_match", "unavailable"] = "not_run"
    occupation_research: OccupationResearch | None = None
    market_intelligence: MarketIntelligence | None = None
    interview_roadmap: list[InterviewRound] | None = Field(default=None, min_length=1, max_length=8)
    report: HiringIntelligenceReport


class ExportRequest(Schema):
    format: Literal["json", "markdown"]
    report: ReportEnvelope


class Example(Schema):
    id: Short
    label: Short
    description: Short
    hiring_request: HiringRequest


class HealthStatus(Schema):
    status: Literal["ok"] = "ok"
    mode: Literal["demo", "live"]
    provider: Short
    model: Short
    configuration_error: str | None

