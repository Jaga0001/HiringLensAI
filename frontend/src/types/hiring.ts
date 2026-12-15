export type Employment = "Full-time" | "Part-time" | "Contract" | "Temporary";
export type Mode = "demo" | "live";
export type Priority = "critical" | "high" | "medium" | "low";
export type Intent = "clarifications" | "assumptions";
export type Budget = { minimum: number; maximum: number; currency: string; period: "annual" | "monthly" | "hourly" };
export type BudgetDetails = {
  status: "recorded" | "needs_confirmation" | "conflicting" | "not_provided";
  kind: "range" | "target" | "cap" | null;
  pay_basis: "base" | "total" | "unspecified";
  clarification_ids: string[];
};
export type HiringRequest = {
  request: string; company?: string; location?: string; employment_type?: Employment;
  budget?: Budget; urgency?: string; business_context?: string;
};
export type HealthStatus = { status: "ok"; mode: Mode; provider: string; model: string; configuration_error: string | null };
export type Example = { id: string; label: string; description: string; hiring_request: HiringRequest };
export type Evidence = {
  origin: "original_request" | "user_clarification" | "user_confirmed_assumption" | "ai_inference" | "external_source";
  reference_id: string | null; quote: string | null;
};
export type Recommendation = {
  recommendation: string; reasoning: string; evidence: Evidence[]; assumptions: string[];
  confidence: "low" | "medium" | "high"; limitations: string;
};
export type Issue = {
  category: "unknown" | "ambiguity" | "contradiction" | "risky_assumption" | "missing_business_context" | "fairness";
  description: string; evidence: Evidence[]; business_impact: string; priority: Priority; recommended_action: string;
};
export type Assumption = { id: string; statement: string; reason: string; status: "accepted" | "rejected" | "unconfirmed" };
export type Question = { id: string; question: string; reason: string; priority: Priority; required: boolean; choices: string[] };
export type Answer = { question_id: string; status: "answered" | "unanswered"; answer: string | null };
export type RequirementHealth = {
  known_information: { fact: string; evidence: Evidence }[]; issues: Issue[];
  suggested_assumptions: Assumption[]; questions: Question[];
  readiness: "ready" | "needs_clarification" | "blocked"; readiness_reason: string;
};
export type Analysis = { health_check: RequirementHealth; analysis_token: string; model: string; mode: Mode };
export type GenerateInput = {
  hiring_request: HiringRequest; health_check: RequirementHealth; analysis_token: string;
  answers: Answer[]; assumptions: Assumption[]; intent: Intent;
  fetch_market_intelligence?: boolean;
};
type Uncertainty = { item: string; impact: string };
type RoleMapping = { role_field: "responsibilities" | "business_outcome" | "must_have_skills"; role_value: string };
type Criterion = RoleMapping & { criterion: string; rationale: string };
export type Dimension = RoleMapping & {
  dimension: string; weight: number; objective: string; evidence_to_seek: string; interview_question: string;
  strong_answer: string; scoring_guidance: string;
};
type Reasoned = { rationale: Recommendation[] };
export type HiringReport = {
  executive_summary: string;
  requirement_health: {
    readiness_recommendation: Recommendation; confirmed_requirements: Recommendation[];
    remaining_unknowns: Uncertainty[]; ambiguities: Uncertainty[]; contradictions: Uncertainty[]; remaining_risks: Uncertainty[];
    accepted_assumptions: Assumption[]; unconfirmed_assumptions: Assumption[]; rejected_assumptions: Assumption[];
    unanswered_questions: { id: string; question: string; why_it_matters: string }[];
  };
  role: Reasoned & {
    title: string; seniority: string; employment_type: string; business_outcome: string; summary: string;
    ownership: string[]; responsibilities: string[]; must_have_skills: string[]; good_to_have_skills: string[];
    experience_range: string; work_location: string; interview_stages: string[]; success_measures: {day_30: string; day_60: string; day_90: string};
  };
  candidate: Reasoned & {
    ideal_profile: string; minimum_viable_profile: string; adjacent_titles: string[]; transferable_skills: string[];
    industry_backgrounds: string[]; source_company_categories: string[]; likely_talent_pools: string[]; hiring_tradeoffs: string[];
  };
  sourcing: Reasoned & {
    search_strings: {platform: string; query: string; purpose: string}[];
    sourcing_channels: string[]; alternative_strategies: string[]; refinement: string[]; keywords_and_synonyms: string[];
  };
  selection: Reasoned & {
    resume_screening: Criterion[]; knockout_criteria: Criterion[]; screening_questions: Criterion[]; scorecard: Dimension[];
    interview_rounds: string[]; technical_assessment: { brief: string; deliverables: string[]; rubric: Criterion[] };
    red_flags: Criterion[]; human_review_conditions: string[];
  };
  compensation: {
    range: Budget | null; verification_status: "unavailable" | "unverified_user_budget"; source_provenance: string; budget_details?: BudgetDetails | null;
    budget_comparison?: string | null;
    geography: string; seniority: string; employment_type: string; market_positioning: string; rationale: string;
    confidence: string; assumptions: string[]; increase_factors: string[]; decrease_factors: string[]; data_needed: string[];
  };
};
export type ReportEnvelope = {
  hiring_request: HiringRequest; answers: Answer[]; assumptions: Assumption[]; model: string; mode: Mode; intent: Intent;
  generated_at: string; sourcing_notice: string; disclaimer: string; verification_limitations: string[]; report: HiringReport;
  research_status?: "not_run" | "matched" | "no_match" | "unavailable";
  occupation_research?: { title: string; description: string; skills: string[]; source_url: string } | null;
  market_intelligence?: MarketIntelligence | null;
  interview_roadmap?: InterviewRound[] | null;
};

export type InterviewRound = {
  title: string; objective: string; duration_minutes: number; interviewer: string; criteria: string[];
  questions: { question: string; expected_answer: string }[];
  evidence_ids: string[]; documented_practice_ids: string[]; recommendation_type: "ai_recommendation";
};

type PayBasis = "base" | "total" | "unspecified";
type MarketSourceStatus = "not_requested" | "not_configured" | "unavailable" | "no_matches" | "available";
export type MarketAction = "review_skills" | "compare_employers" | "review_research" | "calibrate_pay";
export type MarketEvidence = {
  id: string; provider: "jsearch" | "tavily"; kind: "job_posting" | "web_research" | "salary_estimate";
  title: string; source_url: string | null; excerpt: string; retrieved_at: string;
  published_at?: string | null; experience_scope?: string | null;
  research_use?: "interview_practice" | "interview_guidance" | "salary_study" | null;
  quality: "matched_posting" | "search_excerpt" | "provider_estimate";
  employer: string | null; location: string | null; seniority: string; skills: string[];
  employment_type?: Employment | null;
  salary: { currency: string; minimum: number; maximum: number; median: number | null; source_period: string; sample_size: number | null; pay_basis?: PayBasis } | null;
};
export type MarketIntelligence = {
  status: "unavailable" | "partial" | "available";
  scope: { title: string; city: string | null; region: string | null; country: string | null; seniority: string; skills: string[]; employment_type?: Employment | null } | null;
  job_status: MarketSourceStatus; research_status: MarketSourceStatus; estimate_status: MarketSourceStatus;
  interview_status?: MarketSourceStatus; salary_study_status?: MarketSourceStatus; pay_method?: "legacy" | "dated_cohorts";
  comparable_jobs: number | null; comparable_salary_count: number;
  skills: { name: string; count: number }[]; employers: { name: string; count: number }[];
  salary_ranges: { currency: string; sample_size: number; p25: number; median: number; p75: number; evidence_ids: string[]; pay_basis?: PayBasis }[];
  evidence: MarketEvidence[]; recommendations: { action: MarketAction; evidence_ids: string[] }[]; notes: string[];
};

