from typing import Literal

from pydantic import AwareDatetime, Field, model_validator

from .requests import Currency, Employment, Schema, Short, Text

Seniority = Literal["unknown", "entry", "mid", "senior", "lead"]
SourceStatus = Literal["not_requested", "not_configured", "unavailable", "no_matches", "available"]
MarketAction = Literal["review_skills", "compare_employers", "review_research", "calibrate_pay"]


class MarketScope(Schema):
    title: Short
    city: Short | None = None
    region: Short | None = None
    country: str | None = Field(default=None, pattern=r"^[A-Z]{2}$")
    seniority: Seniority = "unknown"
    employment_type: Employment | None = None
    industry: Short | None = None
    experience: Literal["LESS_THAN_ONE", "ONE_TO_THREE", "FOUR_TO_SIX", "SEVEN_TO_NINE", "TEN_TO_FOURTEEN", "ABOVE_FIFTEEN"] | None = None
    skills: list[Short] = Field(default_factory=list, max_length=12)
    responsibilities: list[Short] = Field(default_factory=list, max_length=5)


class AnnualSalary(Schema):
    currency: Currency
    minimum: float = Field(gt=0)
    maximum: float = Field(gt=0)
    median: float | None = Field(default=None, gt=0)
    source_period: Literal["YEAR", "MONTH", "WEEK", "DAY", "HOUR"]
    sample_size: int | None = Field(default=None, ge=1)
    pay_basis: Literal["base", "total", "unspecified"] = "unspecified"

    @model_validator(mode="after")
    def check_order(self):
        if self.minimum > self.maximum or self.median is not None and not self.minimum <= self.median <= self.maximum:
            raise ValueError("Salary bounds are inconsistent.")
        return self


class MarketEvidence(Schema):
    id: str = Field(pattern=r"^(job|web|est)-[a-f0-9]{24}$")
    provider: Literal["jsearch", "tavily"]
    kind: Literal["job_posting", "web_research", "salary_estimate"]
    title: Short
    source_url: str | None = Field(default=None, max_length=2048)
    excerpt: Text
    retrieved_at: AwareDatetime
    published_at: AwareDatetime | None = None
    research_use: Literal["interview_practice", "interview_guidance", "salary_study"] | None = None
    experience_scope: Short | None = None
    quality: Literal["matched_posting", "search_excerpt", "provider_estimate"]
    employer: Short | None = None
    location: Short | None = None
    seniority: Seniority = "unknown"
    employment_type: Employment | None = None
    remote: bool | None = None
    skills: list[Short] = Field(default_factory=list)
    salary: AnnualSalary | None = None


class MarketCount(Schema):
    name: Short
    count: int = Field(ge=1)


class ObservedSalaryRange(Schema):
    currency: Currency
    sample_size: int = Field(ge=5)
    p25: float = Field(gt=0)
    median: float = Field(gt=0)
    p75: float = Field(gt=0)
    evidence_ids: list[str]
    pay_basis: Literal["base", "total", "unspecified"] = "unspecified"


class MarketRecommendation(Schema):
    action: MarketAction
    evidence_ids: list[str] = Field(min_length=1, max_length=4)


class MarketSelections(Schema):
    recommendations: list[MarketRecommendation] = Field(max_length=4)


class MarketIntelligence(Schema):
    status: Literal["unavailable", "partial", "available"]
    scope: MarketScope | None = None
    job_status: SourceStatus = "not_requested"
    research_status: SourceStatus = "not_requested"
    estimate_status: SourceStatus = "not_requested"
    interview_status: SourceStatus = "not_requested"
    salary_study_status: SourceStatus = "not_requested"
    pay_method: Literal["legacy", "dated_cohorts"] = "legacy"
    comparable_jobs: int | None = Field(default=None, ge=0)
    skills: list[MarketCount] = Field(default_factory=list)
    employers: list[MarketCount] = Field(default_factory=list)
    comparable_salary_count: int = Field(default=0, ge=0)
    salary_ranges: list[ObservedSalaryRange] = Field(default_factory=list)
    evidence: list[MarketEvidence] = Field(default_factory=list, max_length=52)
    recommendations: list[MarketRecommendation] = Field(default_factory=list)
    notes: list[Text] = Field(default_factory=list)
