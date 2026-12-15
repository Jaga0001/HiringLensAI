import type { Analysis, Answer, Assumption, HiringRequest, ReportEnvelope } from "../types/hiring";

export type WorkflowState = {
  input?: HiringRequest;
  analysis?: Analysis;
  answers: Answer[];
  assumptions: Assumption[];
  report?: ReportEnvelope;
};

export const emptyWorkflow: WorkflowState = { answers: [], assumptions: [] };

type Action =
  | { type: "reset" }
  | { type: "request-edited" }
  | { type: "request-submitted"; input: HiringRequest }
  | { type: "analyzed"; analysis: Analysis }
  | { type: "answered"; id: string; value: string }
  | { type: "assumption-edited"; id: string; patch: Partial<Assumption> }
  | { type: "report-generated"; report: ReportEnvelope };

export function workflowReducer(state: WorkflowState, action: Action): WorkflowState {
  switch (action.type) {
    case "reset":
      return emptyWorkflow;
    case "request-edited":
      return { ...emptyWorkflow, input: state.input };
    case "request-submitted":
      return { ...emptyWorkflow, input: action.input };
    case "analyzed":
      return {
        ...state, analysis: action.analysis, report: undefined,
        answers: action.analysis.health_check.questions.map(q => ({ question_id: q.id, status: "unanswered", answer: null })),
        assumptions: action.analysis.health_check.suggested_assumptions,
      };
    case "answered":
      return {
        ...state, report: undefined, answers: state.answers.map(answer => answer.question_id === action.id
          ? { ...answer, status: action.value.trim() ? "answered" : "unanswered", answer: action.value.trim() ? action.value : null }
          : answer),
      };
    case "assumption-edited":
      return {
        ...state, report: undefined,
        assumptions: state.assumptions.map(assumption => assumption.id === action.id ? { ...assumption, ...action.patch } : assumption),
      };
    case "report-generated":
      return { ...state, report: action.report };
  }
}

