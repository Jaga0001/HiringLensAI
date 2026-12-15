from typing import Literal

from pydantic import Field, StrictBool, model_validator

from .requests import Assumption, EvidenceReference, Identifier, Schema, Short, Text

Category = Literal["unknown", "ambiguity", "contradiction", "risky_assumption",
                   "missing_business_context", "fairness"]
Priority = Literal["critical", "high", "medium", "low"]
Readiness = Literal["ready", "needs_clarification", "blocked"]


class RequirementSignals(Schema):
    business_gap: StrictBool
    scope_gap: StrictBool
    level_gap: StrictBool
    logistics_gap: StrictBool
    contradiction: StrictBool
    fairness: StrictBool


class RequirementIssue(Schema):
    category: Category
    description: Text
    evidence: list[EvidenceReference] = Field(min_length=1, max_length=6)
    business_impact: Text
    priority: Priority
    recommended_action: Text


class KnownInformation(Schema):
    fact: Text
    evidence: EvidenceReference


class ClarificationQuestion(Schema):
    id: Identifier
    question: Text
    reason: Text
    priority: Priority
    required: bool
    choices: list[Short] = Field(max_length=6)


class RequirementHealthCheck(Schema):
    known_information: list[KnownInformation] = Field(max_length=14)
    issues: list[RequirementIssue] = Field(max_length=20)
    suggested_assumptions: list[Assumption] = Field(max_length=8)
    questions: list[ClarificationQuestion] = Field(max_length=6)
    readiness: Readiness
    readiness_reason: Text

    @model_validator(mode="after")
    def coherent(self):
        import re
        ids = {q.id for q in self.questions}
        prompts = {re.sub(r"[\W_]+", " ", q.question.casefold()).strip() for q in self.questions}
        if len(ids) != len(self.questions) or len(prompts) != len(self.questions):
            raise ValueError("Question IDs and question text must be unique.")
        if (self.readiness == "ready" and self.questions) or (self.questions and len(self.questions) < 3):
            raise ValueError("Use zero questions or three to six focused questions when needed.")
        if self.readiness == "needs_clarification" and not self.questions:
            raise ValueError("Clarification status requires questions.")
        assumptions = self.suggested_assumptions
        if len({a.id for a in assumptions}) != len(assumptions) or any(a.status != "unconfirmed" for a in assumptions):
            raise ValueError("Suggested assumptions must be unique and unconfirmed.")
        return self
