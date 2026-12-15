import type { Answer, Assumption, Question } from "../../types/hiring";

export type AnswerEvaluation = {
  status: "complete" | "partial" | "unanswered";
  answeredParts: string[];
  missingParts: string[];
  hint?: string;
};

export type AssumptionConflict = {
  questionId: string;
  label: string;
  reason: string;
};

const KNOWN_LABELS: Record<string, string> = {
  business_outcome: "Target workflow & success metric",
  delivery_scope: "Delivery stage & ownership",
  seniority: "Seniority & decision ownership",
  hiring_constraints: "Location, arrangement & budget",
  workflow_users: "Workflow users",
  baseline: "Current baseline & pain point",
  ownership_boundaries: "Individual ownership boundaries",
  existing_stack: "Required systems & stack",
  reviewer: "Technical decision reviewer",
  management: "People management scope",
  geo_boundary: "Location & time-zone rules",
  budget_owner: "Compensation approval owner",
};

export function conciseQuestionLabel(question: Question): string {
  if (KNOWN_LABELS[question.id]) return KNOWN_LABELS[question.id];
  const cleaned = question.question
    .replace(/^(which|what|who|how|when|where|should the hire|does the role|do you|are there)\s+/i, "")
    .replace(/[?.!]+$/, "")
    .trim();
  const words = cleaned.split(/\s+/).slice(0, 6).join(" ");
  if (!words) return question.id.replaceAll("_", " ");
  return words[0].toUpperCase() + words.slice(1);
}

const ARRANGEMENT_ONLY = /^(hybrid|onsite|on-site|in[- ]?office|full[- ]?time|part[- ]?time|contract|temporary|contractor)$/i;
const ARRANGEMENT_RE = /\b(hybrid|onsite|on-site|in[- ]?office|remote|full[- ]?time|part[- ]?time|contract|contractor|temporary)\b/i;
const BUDGET_RE = /(?:[$€£₹]\s*\d|\b(?:USD|INR|EUR|GBP|CAD|AUD|SGD|AED|CHF)\b|\b\d[\d,.]*\s*(?:k|lpa|lakh|lakhs|crore|ctc|per\s+year|annually|\/yr|\/mo)\b|\bbudget\b[^.!?\n]{0,20}\d|\b(?:budget|salary|pay)\s+(?:tbd|pending|unconfirmed)\b)/i;
const REMOTE_RE = /\bremote\b/i;
const LOCATION_WORD_RE = /\b(?:bangalore|bengaluru|chennai|mumbai|delhi|hyderabad|pune|london|new york|nyc|chicago|san francisco|austin|seattle|boston|toronto|berlin|singapore|india|us|usa|uk|united states|united kingdom|canada|germany|australia|europe|apac|emea|est|pst|ist|gmt|cet)\b/i;
const OUTCOME_METRIC_RE = /\b(reduce|increase|improve|cut|save|faster|speed|latency|accuracy|quality|sla|time|rate|cost|metric|measure|kpi|reassignment|resolution|throughput|conversion|revenue|retention|adoption|error|errors|triage|automate)\b|%|\d+/i;
const OWNERSHIP_RE = /\b(architect|architecture|manage|management|manager|reports|lead|mentor|review|reviewer|approve|approver|independent|supported|ic|individual contributor|solo|team)\b/i;

function hasCityOrLocation(text: string): boolean {
  if (REMOTE_RE.test(text)) return true;
  if (LOCATION_WORD_RE.test(text)) return true;
  if (/\b(?:in|at|from|based in|city)\s+[A-Z][a-zA-Z]{2,}/.test(text)) return true;
  if (/[A-Za-z]{2,}\s*,\s*[A-Za-z]{2,}/.test(text)) return true;
  // Reject bare arrangement/budget phrases like "Hybrid" or "Full-time, 120k"
  const stripped = text
    .replace(ARRANGEMENT_RE, "")
    .replace(BUDGET_RE, "")
    .replace(/\b(and|or|with|only|is|are|the|a|an|ctc|base|total|compensation|salary|budget)\b/gi, "")
    .replace(/[\d$€£₹,.\-–—/()]+/g, "")
    .trim();
  return stripped.length >= 4 && !ARRANGEMENT_ONLY.test(text.trim());
}

export function evaluateClarificationAnswer(question: Question, rawAnswer?: string | null): AnswerEvaluation {
  const text = (rawAnswer ?? "").trim();
  if (!text) {
    return { status: "unanswered", answeredParts: [], missingParts: ["No response provided"] };
  }

  // Exact match to a predefined single-choice option is complete.
  if (question.choices.some(choice => choice.trim().toLowerCase() === text.toLowerCase())) {
    return { status: "complete", answeredParts: [text], missingParts: [] };
  }

  const qLower = question.question.toLowerCase();

  // 1. Compound logistics question (location + arrangement + budget)
  const asksLocation = question.id === "hiring_constraints" || /\b(location|city|where)\b/.test(qLower);
  const asksArrangement = question.id === "hiring_constraints" || /\b(arrangement|employment|remote|hybrid)\b/.test(qLower);
  const asksBudget = question.id === "hiring_constraints" || /\b(budget|salary|compensation|pay)\b/.test(qLower);

  if ((asksLocation && asksArrangement) || (asksLocation && asksBudget) || (asksArrangement && asksBudget)) {
    const answeredParts: string[] = [];
    const missingParts: string[] = [];

    if (asksLocation) {
      if (hasCityOrLocation(text)) answeredParts.push("Location / city");
      else missingParts.push("City / location");
    }
    if (asksArrangement) {
      if (ARRANGEMENT_RE.test(text)) answeredParts.push("Work arrangement");
      else missingParts.push("Employment / work arrangement");
    }
    if (asksBudget) {
      if (BUDGET_RE.test(text)) answeredParts.push("Budget");
      else missingParts.push("Compensation budget");
    }

    if (missingParts.length > 0) {
      return {
        status: "partial",
        answeredParts,
        missingParts,
        hint: answeredParts.length
          ? `Captured ${answeredParts.join(" & ").toLowerCase()}; still missing ${missingParts.join(", ").toLowerCase()}.`
          : `Answer is too brief for this multi-part question; specify ${missingParts.join(", ").toLowerCase()}.`,
      };
    }
    return { status: "complete", answeredParts, missingParts: [] };
  }

  // 2. Compound business outcome question (workflow + measurable result)
  if (question.id === "business_outcome" || (/\bworkflow\b/.test(qLower) && /\b(result|success|outcome|improve)\b/.test(qLower))) {
    const wordCount = text.split(/\s+/).length;
    const hasOutcome = OUTCOME_METRIC_RE.test(text);
    if (wordCount < 4 || !hasOutcome) {
      return {
        status: "partial",
        answeredParts: ["Target workflow"],
        missingParts: ["Measurable business result / success criteria"],
        hint: "Workflow noted, but the measurable business result or success metric is missing.",
      };
    }
    return { status: "complete", answeredParts: ["Workflow", "Business result"], missingParts: [] };
  }

  // 3. Compound seniority + architecture/management ownership question
  if (question.id === "seniority" || (/\bautonomy\b/.test(qLower) && /\b(architecture|management)\b/.test(qLower))) {
    const wordCount = text.split(/\s+/).length;
    if (wordCount < 3 || !OWNERSHIP_RE.test(text)) {
      return {
        status: "partial",
        answeredParts: ["Autonomy / level hint"],
        missingParts: ["Architecture or people-management ownership"],
        hint: "Clarify who owns architecture decisions or people management alongside autonomy.",
      };
    }
    return { status: "complete", answeredParts: ["Autonomy & ownership"], missingParts: [] };
  }

  // 4. Generic compound question check
  if (/\band\b/.test(qLower) && text.split(/\s+/).length < 2) {
    return {
      status: "partial",
      answeredParts: ["Initial response"],
      missingParts: ["Additional detail for multi-part question"],
      hint: "This question asks for multiple details; expand your answer to resolve it fully.",
    };
  }

  return { status: "complete", answeredParts: [text], missingParts: [] };
}

export function detectAssumptionConflict(
  assumption: Assumption,
  questions: Question[],
  answers: Answer[],
): AssumptionConflict | null {
  const answerMap = new Map(answers.map(a => [a.question_id, (a.answer ?? "").trim()]));
  const stmt = assumption.statement.toLowerCase();

  // Direct matching question ID first
  const matchingQuestion = questions.find(q => q.id === assumption.id);
  const matchingAnswer = answerMap.get(assumption.id) ?? "";

  if (assumption.id === "delivery_scope" && matchingAnswer) {
    if (
      (/prototype|proof of concept|reassess production ownership|scoped first release/i.test(stmt) &&
        /production|own an existing system/i.test(matchingAnswer)) ||
      (/\bship to production\b|\bfull production\b/i.test(stmt) && /prototype first/i.test(matchingAnswer))
    ) {
      return {
        questionId: "delivery_scope",
        label: matchingQuestion ? conciseQuestionLabel(matchingQuestion) : "Delivery scope",
        reason: `Conflicts with your clarified scope ("${matchingAnswer}"). Reject or modify this assumption.`,
      };
    }
  }

  if (assumption.id === "seniority" && matchingAnswer) {
    if (
      (/individual[- ]contributor|separate architecture approver/i.test(stmt) &&
        /\b(technical lead|lead|manage|manager|architect)\b/i.test(matchingAnswer) &&
        !/individual contributor/i.test(matchingAnswer)) ||
      (/\blead\b/i.test(stmt) && /supported individual contributor/i.test(matchingAnswer))
    ) {
      return {
        questionId: "seniority",
        label: matchingQuestion ? conciseQuestionLabel(matchingQuestion) : "Seniority",
        reason: `Conflicts with your clarified autonomy/ownership ("${matchingAnswer}").`,
      };
    }
  }

  if (assumption.id === "hiring_constraints" && matchingAnswer) {
    const hasLoc = hasCityOrLocation(matchingAnswer);
    const hasBud = BUDGET_RE.test(matchingAnswer);
    if (/provisional/i.test(stmt) && hasLoc && hasBud) {
      return {
        questionId: "hiring_constraints",
        label: matchingQuestion ? conciseQuestionLabel(matchingQuestion) : "Location & budget",
        reason: "Both geography and budget were supplied in your clarification answer, so this provisional assumption is superseded.",
      };
    }
  }

  if (assumption.id === "business_outcome" && matchingQuestion && matchingAnswer) {
    const evalResult = evaluateClarificationAnswer(matchingQuestion, matchingAnswer);
    if (evalResult.status === "complete" && /define the first success metric.*before sourcing/i.test(stmt)) {
      return {
        questionId: "business_outcome",
        label: conciseQuestionLabel(matchingQuestion),
        reason: "You already specified a measurable workflow outcome in your clarification answer.",
      };
    }
  }

  return null;
}
