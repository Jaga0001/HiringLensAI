import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { emptyWorkflow, workflowReducer } from "../src/features/workflow-state.ts";

const { analysis, report } = JSON.parse(fs.readFileSync(new URL("../../examples/vague.json", import.meta.url), "utf8"));
const input = report.hiring_request;
const analyzed = workflowReducer(
  workflowReducer(emptyWorkflow, { type: "request-submitted", input }),
  { type: "analyzed", analysis },
);
const complete = workflowReducer(analyzed, { type: "report-generated", report });

test("a new analysis records each question as explicitly unanswered", () => {
  assert.equal(analyzed.answers.length, analysis.health_check.questions.length);
  assert.ok(analyzed.answers.every(answer => answer.status === "unanswered" && answer.answer === null));
  assert.ok(analyzed.assumptions.every(assumption => assumption.status === "unconfirmed"));
});

test("editing the hiring request clears all downstream results", () => {
  const edited = workflowReducer(complete, { type: "request-edited" });
  assert.equal(edited.analysis, undefined);
  assert.equal(edited.report, undefined);
  assert.deepEqual(edited.answers, []);
  assert.deepEqual(edited.assumptions, []);
});

test("editing a clarification invalidates the report and retains the associated analysis", () => {
  const id = analyzed.answers[0].question_id;
  const answered = workflowReducer(complete, { type: "answered", id, value: "Route support requests faster." });
  assert.equal(answered.analysis, analysis);
  assert.equal(answered.report, undefined);
  assert.equal(answered.answers[0].status, "answered");
  const cleared = workflowReducer(answered, { type: "answered", id, value: "" });
  assert.equal(cleared.answers[0].status, "unanswered");
  assert.equal(cleared.answers[0].answer, null);
  const spacesOnly = workflowReducer(answered, { type: "answered", id, value: "   " });
  assert.equal(spacesOnly.answers[0].status, "unanswered");
  assert.equal(spacesOnly.answers[0].answer, null);
});

test("assumption changes invalidate the report while preserving answers", () => {
  const id = complete.assumptions[0].id;
  const edited = workflowReducer(complete, { type: "assumption-edited", id, patch: { status: "rejected" } });
  assert.equal(edited.report, undefined);
  assert.equal(edited.answers, complete.answers);
  assert.equal(edited.assumptions[0].status, "rejected");
});

