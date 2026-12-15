import assert from "node:assert/strict";
import test from "node:test";
import { conciseQuestionLabel, detectAssumptionConflict, evaluateClarificationAnswer } from "../src/features/clarification/review-utils.ts";

const constraintsQuestion = {
  id: "hiring_constraints",
  question: "What location, employment arrangement and budget should the recruiter use?",
  reason: "These constraints affect candidate reach and offer feasibility.",
  priority: "medium",
  required: false,
  choices: [],
};

const outcomeQuestion = {
  id: "business_outcome",
  question: "Which workflow should the hire improve first, and what business result would count as success?",
  reason: "The target workflow and result determine which previous build experience matters most.",
  priority: "high",
  required: true,
  choices: [],
};

const scopeQuestion = {
  id: "delivery_scope",
  question: "Should the hire deliver a prototype first, ship to production, or own an existing system?",
  reason: "Production delivery requires operational ownership.",
  priority: "high",
  required: true,
  choices: ["Prototype first", "Production delivery", "Own an existing system"],
};

test("detects partial compound answers like Hybrid without city or budget", () => {
  const partial = evaluateClarificationAnswer(constraintsQuestion, "Hybrid");
  assert.equal(partial.status, "partial");
  assert.deepEqual(partial.answeredParts, ["Work arrangement"]);
  assert.deepEqual(partial.missingParts, ["City / location", "Compensation budget"]);

  const complete = evaluateClarificationAnswer(constraintsQuestion, "Chennai, India, Full-time hybrid, USD 120k annually");
  assert.equal(complete.status, "complete");
});

test("detects partial workflow answer without measurable outcome", () => {
  const partial = evaluateClarificationAnswer(outcomeQuestion, "Support tickets");
  assert.equal(partial.status, "partial");

  const complete = evaluateClarificationAnswer(outcomeQuestion, "Triage support tickets and reduce reassignment.");
  assert.equal(complete.status, "complete");
});

test("detects assumption conflicts with recruiter clarification answers", () => {
  const conflict = detectAssumptionConflict(
    {
      id: "delivery_scope",
      statement: "Plan one scoped first release and reassess production ownership after acceptance.",
      reason: "Production delivery requires operational ownership.",
      status: "unconfirmed",
    },
    [scopeQuestion],
    [{ question_id: "delivery_scope", status: "answered", answer: "Production delivery" }],
  );
  assert.ok(conflict);
  assert.equal(conflict.questionId, "delivery_scope");
  assert.equal(conciseQuestionLabel(scopeQuestion), "Delivery stage & ownership");
});
