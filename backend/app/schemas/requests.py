from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator


class Schema(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, allow_inf_nan=False)


Text = Annotated[str, StringConstraints(min_length=1, max_length=1500)]
Short = Annotated[str, StringConstraints(min_length=1, max_length=240)]
Identifier = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_-]{0,39}$")]
Currency = Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")]
Confidence = Literal["low", "medium", "high"]
Employment = Literal["Full-time", "Part-time", "Contract", "Temporary"]


class Budget(Schema):
    minimum: float = Field(gt=0, le=1e9)
    maximum: float = Field(gt=0, le=1e9)
    currency: Currency
    period: Literal["annual", "monthly", "hourly"]

    @model_validator(mode="after")
    def ordered(self):
        if self.maximum < self.minimum:
            raise ValueError("Budget maximum must be at least the minimum.")
        return self


class HiringRequest(Schema):
    request: str = Field(min_length=20, max_length=4000)
    company: Short | None = None
    location: Short | None = None
    employment_type: Employment | None = None
    budget: Budget | None = None
    urgency: Short | None = None
    business_context: Text | None = None


class ClarificationAnswer(Schema):
    question_id: Identifier
    status: Literal["answered", "unanswered"]
    answer: Text | None = None

    @model_validator(mode="after")
    def check_answer(self):
        if (self.status == "answered") != (self.answer is not None):
            raise ValueError("Provide text for answered questions only.")
        return self


class Assumption(Schema):
    id: Identifier
    statement: Text
    reason: Text
    status: Literal["accepted", "rejected", "unconfirmed"] = "unconfirmed"


class EvidenceReference(Schema):
    origin: Literal["original_request", "user_clarification", "user_confirmed_assumption",
                    "ai_inference", "external_source"]
    reference_id: Short | None = None
    quote: Text | None = None


class Recommendation(Schema):
    recommendation: Text
    reasoning: Text
    evidence: list[EvidenceReference] = Field(min_length=1, max_length=8)
    assumptions: list[Text] = Field(max_length=8)
    confidence: Confidence
    limitations: Text
