import { AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronDown, Pencil, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/button";
import { Badge, Textarea } from "../../components/ui/primitives";
import type { Answer, Assumption, Intent, RequirementHealth } from "../../types/hiring";
import { conciseQuestionLabel, detectAssumptionConflict, evaluateClarificationAnswer } from "./review-utils";

const assumptionOptions = [
  { value: "accepted", label: "Accept" },
  { value: "rejected", label: "Reject" },
  { value: "unconfirmed", label: "Keep unconfirmed" },
] as const;

export function ClarificationPanel({
  health,
  answers,
  assumptions,
  onAnswer,
  onAssumption,
  back,
  generate,
  onModeChange,
  busy = false,
  feedback,
}: {
  health: RequirementHealth;
  answers: Answer[];
  assumptions: Assumption[];
  onAnswer: (id: string, value: string) => void;
  onAssumption: (id: string, patch: Partial<Assumption>) => void;
  back: () => void;
  generate: (intent: Intent) => void;
  onModeChange?: (inReview: boolean) => void;
  busy?: boolean;
  feedback?: React.ReactNode;
}) {
  const { questions } = health;
  const [index, setIndex] = useState(0);
  const [customId, setCustomId] = useState<string>();
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");
  const [editingAssumptionId, setEditingAssumptionId] = useState<string | null>(null);
  const [assumptionDraft, setAssumptionDraft] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const customInput = useRef<HTMLTextAreaElement>(null);
  const inlineAnswerInput = useRef<HTMLTextAreaElement>(null);
  const inlineAssumptionInput = useRef<HTMLTextAreaElement>(null);
  const navigation = useRef(false);
  const customRequested = useRef(false);
  const question = questions[index];
  const assumption = assumptions[index - questions.length];
  const stepCount = questions.length + assumptions.length;
  const inReview = !question && !assumption;
  const answer = answers.find(item => item.question_id === question?.id)?.answer ?? "";
  const choices = question?.choices.filter(choice => !/^other(?:\s*[(:]|$)/i.test(choice.trim())) ?? [];
  const hasChoices = choices.length > 0;
  const isCustom = hasChoices && (customId === question.id || Boolean(answer && !choices.includes(answer)));

  const evaluations = questions.map(item => {
    const raw = answers.find(entry => entry.question_id === item.id)?.answer ?? "";
    return { item, raw: raw.trim(), evalResult: evaluateClarificationAnswer(item, raw) };
  });
  const requiredOpen = evaluations.some(entry => entry.item.required && entry.evalResult.status !== "complete");
  const completeCount = evaluations.filter(entry => entry.evalResult.status === "complete").length;
  const partialCount = evaluations.filter(entry => entry.evalResult.status === "partial").length;
  const unansweredCount = evaluations.filter(entry => entry.evalResult.status === "unanswered").length;
  const incompleteCount = partialCount + unansweredCount;
  const pendingAssumptionsCount = assumptions.filter(item => item.status === "unconfirmed").length;
  const incompleteAssumption = assumptions.some(a => !a.statement.trim());

  useEffect(() => {
    onModeChange?.(inReview);
  }, [inReview, onModeChange]);

  useEffect(() => {
    if (navigation.current) {
      window.scrollTo({ top: 0 });
      title.current?.focus({ preventScroll: true });
    }
  }, [index]);

  useEffect(() => {
    if (customRequested.current) {
      customRequested.current = false;
      customInput.current?.focus();
    }
  }, [isCustom]);

  useEffect(() => {
    if (editingAnswerId) inlineAnswerInput.current?.focus();
  }, [editingAnswerId]);

  useEffect(() => {
    if (editingAssumptionId) inlineAssumptionInput.current?.focus();
  }, [editingAssumptionId]);

  function navigate(target: number) {
    navigation.current = true;
    setEditingAnswerId(null);
    setEditingAssumptionId(null);
    setIndex(target);
  }

  const nextLabel = index + 1 === stepCount ? "Review answers" : "Continue";
  const progress = (
    <div className="question-progress">
      <progress className="guided-progress" aria-label="Clarification progress" value={index + 1} max={stepCount} />
      <span>
        {index + 1} of {stepCount}
      </span>
    </div>
  );
  const stepNavigation = (
    <div className="question-navigation">
      <Button variant="ghost" onClick={() => (index ? navigate(index - 1) : back())}>
        <ArrowLeft size={16} aria-hidden="true" />
        {index ? "Previous question" : "Health check"}
      </Button>
      {index + 1 < stepCount && (
        <Button variant="ghost" onClick={() => navigate(stepCount)}>
          Review answers
        </Button>
      )}
    </div>
  );

  if (question) {
    const answerId = "answer-" + question.id;
    const asksBudget = /\b(budget|salary|compensation)\b/i.test(question.question);
    return (
      <section className="question-view" aria-labelledby="clarification-question">
        <h1 ref={title} id="clarification-question" tabIndex={-1} aria-describedby="clarification-reason">
          {question.question}
        </h1>
        <p id="clarification-reason" className="question-description">
          {question.reason}
        </p>
        {hasChoices && (
          <div className="guided-options" role="group" aria-labelledby="clarification-question" aria-describedby="clarification-reason">
            {choices.map(choice => {
              const selected = !isCustom && answer === choice;
              return (
                <Button
                  key={choice}
                  variant="outline"
                  className="guided-option"
                  aria-pressed={selected}
                  onClick={() => {
                    setCustomId(undefined);
                    onAnswer(question.id, choice);
                  }}
                >
                  <span>{choice}</span>
                  {selected && <Check size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}
                </Button>
              );
            })}
            <Button
              variant="outline"
              className="guided-option"
              aria-pressed={isCustom}
              onClick={() => {
                if (isCustom) {
                  customInput.current?.focus();
                  return;
                }
                customRequested.current = true;
                setCustomId(question.id);
                onAnswer(question.id, "");
              }}
            >
              <span>Other</span>
              {isCustom && <Check size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}
            </Button>
          </div>
        )}
        {(!hasChoices || isCustom) && (
          <div className="field question-input">
            {isCustom && <label htmlFor={answerId}>Your answer</label>}
            <Textarea
              ref={customInput}
              id={answerId}
              aria-labelledby={isCustom ? undefined : "clarification-question"}
              aria-describedby={asksBudget ? "clarification-reason clarification-budget-hint" : "clarification-reason"}
              value={answer}
              rows={3}
              maxLength={1500}
              placeholder="Type your answer…"
              onChange={event => onAnswer(question.id, event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing && answer.trim()) {
                  event.preventDefault();
                  navigate(index + 1);
                }
              }}
            />
            {asksBudget && (
              <small className="muted" id="clarification-budget-hint">
                Include the currency, pay period, and whether the amount is base pay or total compensation.
              </small>
            )}
          </div>
        )}
        <div className="question-actions">
          <Button className="guided-forward" disabled={!answer.trim()} onClick={() => navigate(index + 1)}>
            {nextLabel} <ArrowRight size={17} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setCustomId(undefined);
              onAnswer(question.id, "");
              navigate(index + 1);
            }}
          >
            Skip question
          </Button>
          {(!hasChoices || isCustom) && <span className="shortcut-hint">Ctrl / ⌘ + Enter</span>}
        </div>
        {stepNavigation}
        {progress}
      </section>
    );
  }

  if (assumption) {
    return (
      <section className="question-view" aria-labelledby="assumption-question">
        <h1 ref={title} id="assumption-question" tabIndex={-1} aria-describedby="assumption-statement assumption-reason">
          Use this assumption?
        </h1>
        <p className="assumption-statement" id="assumption-statement">
          {assumption.statement || "Proposed assumption"}
        </p>
        <p className="question-description" id="assumption-reason">
          {assumption.reason}
        </p>
        <div className="guided-options" role="group" aria-labelledby="assumption-statement" aria-describedby="assumption-reason">
          {assumptionOptions.map(option => (
            <Button
              key={option.value}
              className="guided-option"
              variant="outline"
              aria-pressed={assumption.status === option.value}
              onClick={() => onAssumption(assumption.id, { status: option.value })}
            >
              {option.label}
              {assumption.status === option.value && <Check size={18} aria-hidden="true" />}
            </Button>
          ))}
        </div>
        <details className="guided-disclosure" key={assumption.id}>
          <summary>
            Edit assumption <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <Textarea
            aria-label="Edit assumption"
            value={assumption.statement}
            maxLength={1500}
            rows={2}
            onChange={event => onAssumption(assumption.id, { statement: event.target.value, status: "unconfirmed" })}
          />
        </details>
        <div className="question-actions">
          <Button disabled={!assumption.statement.trim()} onClick={() => navigate(index + 1)}>
            {nextLabel} <ArrowRight size={17} aria-hidden="true" />
          </Button>
        </div>
        {stepNavigation}
        {progress}
      </section>
    );
  }

  const startEditAnswer = (id: string, currentValue: string) => {
    setEditingAssumptionId(null);
    setEditingAnswerId(id);
    setAnswerDraft(currentValue);
  };

  const saveEditAnswer = (id: string) => {
    onAnswer(id, answerDraft);
    setEditingAnswerId(null);
  };

  const startEditAssumption = (item: Assumption) => {
    setEditingAnswerId(null);
    setEditingAssumptionId(item.id);
    setAssumptionDraft(item.statement);
  };

  const saveEditAssumption = (item: Assumption) => {
    const trimmed = assumptionDraft.trim();
    if (!trimmed) return;
    onAssumption(item.id, { statement: trimmed, status: "unconfirmed" });
    setEditingAssumptionId(null);
  };

  const impactMessage =
    requiredOpen
      ? "Required clarifications are unanswered or incomplete. Complete them to enable Generate Hiring Report, or continue with unresolved items marked open."
      : incompleteCount > 0 || pendingAssumptionsCount > 0
        ? "Unresolved answers and unconfirmed assumptions stay flagged as open findings and provisional guidance in the report."
        : "All clarifications and assumptions are resolved. Ready to generate the report.";

  return (
    <section className="review-workspace" aria-labelledby="review-title">
      <div className="review-container">
        {feedback}
        <header className="review-header">
          <div className="review-heading-group">
            <h1 ref={title} id="review-title" tabIndex={-1}>
              Review hiring context
            </h1>
            <p className="review-subtitle">
              Verify recruiter clarifications and confirm or reject AI assumptions before report generation.
            </p>
          </div>
          <dl className="review-metrics" aria-label="Hiring context readiness summary">
            <div className="review-metric">
              <dt>Answered</dt>
              <dd className="review-metric-positive">
                {completeCount}
                <span>/{questions.length}</span>
              </dd>
            </div>
            <div className="review-metric">
              <dt>Incomplete</dt>
              <dd className={incompleteCount > 0 ? "review-metric-amber" : "review-metric-positive"}>{incompleteCount}</dd>
            </div>
            <div className="review-metric">
              <dt>Pending assumptions</dt>
              <dd className={pendingAssumptionsCount > 0 ? "review-metric-amber" : "review-metric-positive"}>
                {pendingAssumptionsCount}
              </dd>
            </div>
          </dl>
        </header>

        <div className="review-columns">
          {/* LEFT 60%: RECRUITER CLARIFICATION ANSWERS */}
          <section className="review-column" aria-labelledby="review-answers-heading">
            <div className="review-column-head">
              <h2 id="review-answers-heading">Recruiter clarification answers</h2>
              <span className="review-column-meta">
                {questions.length
                  ? `${completeCount} complete · ${partialCount} partial · ${unansweredCount} unanswered`
                  : "No questions required"}
              </span>
            </div>
            <div className="review-column-scroll">
              {questions.length ? (
                evaluations.map(({ item, raw, evalResult }) => {
                  const isEditing = editingAnswerId === item.id;
                  const label = conciseQuestionLabel(item);
                  const statusTone =
                    evalResult.status === "complete" ? "green" : evalResult.status === "partial" ? "amber" : "neutral";
                  const statusLabel =
                    evalResult.status === "complete" ? "Complete" : evalResult.status === "partial" ? "Partial" : "Unanswered";

                  return (
                    <article key={item.id} className={`review-card review-card-${evalResult.status}`}>
                      <div className="review-card-top">
                        <div className="review-card-title-group">
                          <div className="review-card-badges">
                            <Badge tone={statusTone}>{statusLabel}</Badge>
                            <span className="review-req-tag">{item.required ? "Required" : "Optional"}</span>
                          </div>
                          <h3>{label}</h3>
                        </div>
                        {!isEditing && (
                          <Button
                            variant="outline"
                            className="review-action-btn"
                            aria-label={`Edit ${label}`}
                            onClick={() => startEditAnswer(item.id, raw)}
                          >
                            <Pencil size={14} aria-hidden="true" /> Edit
                          </Button>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="review-inline-editor">
                          {item.choices.length > 0 && (
                            <div className="review-choice-pills" role="group" aria-label={`Suggested choices for ${label}`}>
                              {item.choices
                                .filter(c => !/^other(?:\s*[(:]|$)/i.test(c.trim()))
                                .map(choice => (
                                  <button
                                    key={choice}
                                    type="button"
                                    className="review-choice-pill"
                                    aria-pressed={answerDraft.trim() === choice}
                                    onClick={() => setAnswerDraft(choice)}
                                  >
                                    {choice}
                                  </button>
                                ))}
                            </div>
                          )}
                          <Textarea
                            ref={inlineAnswerInput}
                            aria-label={`Edit answer for ${label}`}
                            value={answerDraft}
                            rows={2}
                            maxLength={1500}
                            placeholder="Enter complete clarification details…"
                            onChange={event => setAnswerDraft(event.target.value)}
                            onKeyDown={event => {
                              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                                event.preventDefault();
                                saveEditAnswer(item.id);
                              } else if (event.key === "Escape") {
                                setEditingAnswerId(null);
                              }
                            }}
                          />
                          <div className="review-editor-actions">
                            <Button className="review-action-btn" onClick={() => saveEditAnswer(item.id)}>
                              <Check size={14} aria-hidden="true" /> Save
                            </Button>
                            <Button variant="ghost" className="review-action-btn" onClick={() => setEditingAnswerId(null)}>
                              Cancel
                            </Button>
                            {raw && (
                              <Button
                                variant="ghost"
                                className="review-action-btn"
                                onClick={() => {
                                  onAnswer(item.id, "");
                                  setEditingAnswerId(null);
                                }}
                              >
                                Clear
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <>
                          {raw ? (
                            <p className="review-answer-value">{raw}</p>
                          ) : (
                            <p className="review-answer-empty">No response recorded — remains open in the report.</p>
                          )}
                          {evalResult.status === "partial" && (
                            <div className="review-partial-note" role="status">
                              <AlertTriangle size={15} aria-hidden="true" />
                              <div>
                                <strong>Incomplete compound answer:</strong> {evalResult.hint}
                                <div className="review-partial-missing">
                                  Still needed: {evalResult.missingParts.join(" · ")}
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      <details className="review-disclosure">
                        <summary>
                          Original question <ChevronDown size={14} aria-hidden="true" />
                        </summary>
                        <div className="review-disclosure-body">
                          <p>{item.question}</p>
                          <p className="muted">{item.reason}</p>
                        </div>
                      </details>
                    </article>
                  );
                })
              ) : (
                <div className="review-empty-card">
                  <p className="review-answer-value">No clarification required</p>
                  <p className="muted">
                    The initial hiring brief already contains sufficient detail to proceed directly to report generation.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT 40%: AI-GENERATED ASSUMPTIONS */}
          <section className="review-column" aria-labelledby="review-assumptions-heading">
            <div className="review-column-head">
              <h2 id="review-assumptions-heading">AI-generated assumptions</h2>
              <span className="review-column-meta">Unconfirmed items are provisional, never facts</span>
            </div>
            <div className="review-column-scroll">
              {assumptions.length ? (
                assumptions.map(item => {
                  const conflict = detectAssumptionConflict(item, questions, answers);
                  const isModifying = editingAssumptionId === item.id;
                  const statusTone =
                    item.status === "accepted" ? "green" : item.status === "unconfirmed" ? "amber" : "red";
                  const statusLabel =
                    item.status === "accepted"
                      ? "Accepted · Confirmed"
                      : item.status === "unconfirmed"
                        ? "Unconfirmed · Provisional"
                        : "Rejected";

                  return (
                    <article key={item.id} className={`review-card review-assumption-${item.status}`}>
                      <div className="review-card-top">
                        <Badge tone={statusTone}>{statusLabel}</Badge>
                      </div>

                      {isModifying ? (
                        <div className="review-inline-editor">
                          <Textarea
                            ref={inlineAssumptionInput}
                            aria-label={`Modify assumption: ${item.statement}`}
                            value={assumptionDraft}
                            rows={2}
                            maxLength={1500}
                            onChange={event => setAssumptionDraft(event.target.value)}
                            onKeyDown={event => {
                              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                                event.preventDefault();
                                saveEditAssumption(item);
                              } else if (event.key === "Escape") {
                                setEditingAssumptionId(null);
                              }
                            }}
                          />
                          <div className="review-editor-actions">
                            <Button
                              className="review-action-btn"
                              disabled={!assumptionDraft.trim()}
                              onClick={() => saveEditAssumption(item)}
                            >
                              <Check size={14} aria-hidden="true" /> Save
                            </Button>
                            <Button variant="ghost" className="review-action-btn" onClick={() => setEditingAssumptionId(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="review-assumption-value">{item.statement || "Proposed assumption"}</p>
                          <p className="review-assumption-reason">{item.reason}</p>
                        </>
                      )}

                      {conflict && (
                        <div className="review-conflict-note" role="status">
                          <AlertTriangle size={14} aria-hidden="true" />
                          <span>
                            <strong>Conflicts with answer ({conflict.label}):</strong> {conflict.reason}
                          </span>
                        </div>
                      )}

                      <div className="review-assumption-actions" role="group" aria-label={`Actions for ${item.statement}`}>
                        <Button
                          variant="outline"
                          className={`review-action-btn${item.status === "accepted" ? " review-btn-accepted" : ""}`}
                          aria-pressed={item.status === "accepted"}
                          onClick={() => onAssumption(item.id, { status: "accepted" })}
                        >
                          <Check size={14} aria-hidden="true" /> Accept
                        </Button>
                        <Button
                          variant="outline"
                          className="review-action-btn"
                          onClick={() => startEditAssumption(item)}
                        >
                          <Pencil size={14} aria-hidden="true" /> Modify
                        </Button>
                        <Button
                          variant="outline"
                          className={`review-action-btn${item.status === "rejected" ? " review-btn-rejected" : ""}`}
                          aria-pressed={item.status === "rejected"}
                          onClick={() => onAssumption(item.id, { status: "rejected" })}
                        >
                          <X size={14} aria-hidden="true" /> Reject
                        </Button>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="review-empty-card">
                  <p className="review-answer-value">No pending AI assumptions</p>
                  <p className="muted">No speculative assumptions were required for this hiring brief.</p>
                </div>
              )}
              {incompleteAssumption && (
                <p className="field-error" role="alert">
                  Provide non-empty text for every assumption before generating the report.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      <footer className="review-footer">
        <div className="review-footer-inner">
          <div className="review-footer-left">
            <Button
              variant="ghost"
              className="review-action-btn"
              disabled={busy}
              onClick={() => (stepCount ? navigate(stepCount - 1) : back())}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Back to clarifications
            </Button>
            <p className="review-impact-note">{impactMessage}</p>
          </div>
          <div className="review-footer-actions">
            <Button
              variant="outline"
              className="review-action-btn"
              disabled={incompleteAssumption || busy}
              onClick={() => generate("assumptions")}
            >
              Continue with unresolved items
            </Button>
            <Button
              className="review-action-btn"
              disabled={requiredOpen || incompleteAssumption || busy}
              onClick={() => generate("clarifications")}
            >
              Generate Hiring Report <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </footer>
    </section>
  );
}
