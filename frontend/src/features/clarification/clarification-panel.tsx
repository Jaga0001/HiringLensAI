import { ArrowLeft, ArrowRight, Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/button";
import { Textarea } from "../../components/ui/primitives";
import type { Answer, Assumption, Intent, RequirementHealth } from "../../types/hiring";

const assumptionOptions = [
  { value: "accepted", label: "Accept" },
  { value: "rejected", label: "Reject" },
  { value: "unconfirmed", label: "Keep unconfirmed" },
] as const;

export function ClarificationPanel({ health, answers, assumptions, onAnswer, onAssumption, back, generate, fetchMarket, setFetchMarket }: {
  health: RequirementHealth; answers: Answer[]; assumptions: Assumption[];
  onAnswer: (id: string, value: string) => void; onAssumption: (id: string, patch: Partial<Assumption>) => void;
  back: () => void; generate: (intent: Intent) => void;
  fetchMarket: boolean; setFetchMarket: (enabled: boolean) => void;
}) {
  const { questions } = health;
  const [index, setIndex] = useState(0);
  const [customId, setCustomId] = useState<string>();
  const title = useRef<HTMLHeadingElement>(null);
  const customInput = useRef<HTMLTextAreaElement>(null);
  const navigation = useRef(false);
  const customRequested = useRef(false);
  const question = questions[index];
  const assumption = assumptions[index - questions.length];
  const stepCount = questions.length + assumptions.length;
  const answer = answers.find(item => item.question_id === question?.id)?.answer ?? "";
  const choices = question?.choices.filter(choice => !/^other(?:\s*[(:]|$)/i.test(choice.trim())) ?? [];
  const hasChoices = choices.length > 0;
  const isCustom = hasChoices && (customId === question.id || Boolean(answer && !choices.includes(answer)));
  const requiredOpen = questions.some(q => q.required && !answers.find(a => a.question_id === q.id)?.answer?.trim());
  const incompleteAssumption = assumptions.some(a => !a.statement.trim());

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

  function navigate(target: number) {
    navigation.current = true;
    setIndex(target);
  }

  const nextLabel = index + 1 === stepCount ? "Review answers" : "Continue";
  const progress = <div className="question-progress">
    <progress className="guided-progress" aria-label="Clarification progress" value={index + 1} max={stepCount} />
    <span>{index + 1} of {stepCount}</span>
  </div>;
  const stepNavigation = <div className="question-navigation">
    <Button variant="ghost" onClick={() => index ? navigate(index - 1) : back()}>
      <ArrowLeft size={16} aria-hidden="true" />{index ? "Previous question" : "Health check"}
    </Button>
    {index + 1 < stepCount && <Button variant="ghost" onClick={() => navigate(stepCount)}>Review answers</Button>}
  </div>;

  if (question) {
    const answerId = "answer-" + question.id;
    return <section className="question-view" aria-labelledby="clarification-question">
        <h1 ref={title} id="clarification-question" tabIndex={-1} aria-describedby="clarification-reason">{question.question}</h1>
        <p id="clarification-reason" className="question-description">{question.reason}</p>
        {hasChoices && <div className="guided-options" role="group" aria-labelledby="clarification-question" aria-describedby="clarification-reason">
          {choices.map(choice => {
            const selected = !isCustom && answer === choice;
            return <Button key={choice} variant="outline" className="guided-option" aria-pressed={selected}
              onClick={() => { setCustomId(undefined); onAnswer(question.id, choice); }}>
              <span>{choice}</span>{selected && <Check size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}
            </Button>;
          })}
          <Button variant="outline" className="guided-option" aria-pressed={isCustom}
            onClick={() => {
              if (isCustom) { customInput.current?.focus(); return; }
              customRequested.current = true;
              setCustomId(question.id);
              onAnswer(question.id, "");
            }}>
            <span>Other</span>{isCustom && <Check size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}
          </Button>
        </div>}
        {(!hasChoices || isCustom) && <div className="field question-input">
          {isCustom && <label htmlFor={answerId}>Your answer</label>}
          <Textarea ref={customInput} id={answerId} aria-labelledby={isCustom ? undefined : "clarification-question"}
            aria-describedby="clarification-reason" value={answer} rows={3} maxLength={1500}
            placeholder="Type your answer…" onChange={event => onAnswer(question.id, event.target.value)}
            onKeyDown={event => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing && answer.trim()) {
                event.preventDefault();
                navigate(index + 1);
              }
            }} />
        </div>}
        <div className="question-actions">
          <Button className="guided-forward" disabled={!answer.trim()} onClick={() => navigate(index + 1)}>
            {nextLabel} <ArrowRight size={17} aria-hidden="true" />
          </Button>
          <Button variant="ghost" onClick={() => { setCustomId(undefined); onAnswer(question.id, ""); navigate(index + 1); }}>Skip question</Button>
          {(!hasChoices || isCustom) && <span className="shortcut-hint">Ctrl / ⌘ + Enter</span>}
        </div>
        {stepNavigation}
        {progress}
    </section>;
  }

  if (assumption) {
    return <section className="question-view" aria-labelledby="assumption-question">
      <h1 ref={title} id="assumption-question" tabIndex={-1} aria-describedby="assumption-statement assumption-reason">Use this assumption?</h1>
      <p className="assumption-statement" id="assumption-statement">{assumption.statement || "Proposed assumption"}</p>
      <p className="question-description" id="assumption-reason">{assumption.reason}</p>
      <div className="guided-options" role="group" aria-labelledby="assumption-statement" aria-describedby="assumption-reason">
        {assumptionOptions.map(option => <Button key={option.value} className="guided-option" variant="outline"
          aria-pressed={assumption.status === option.value} onClick={() => onAssumption(assumption.id, { status: option.value })}>
          {option.label}{assumption.status === option.value && <Check size={18} aria-hidden="true" />}
        </Button>)}
      </div>
      <details className="guided-disclosure" key={assumption.id}>
        <summary>Edit assumption <ChevronDown size={16} aria-hidden="true" /></summary>
        <Textarea aria-label="Edit assumption" value={assumption.statement} maxLength={1500} rows={2}
          onChange={event => onAssumption(assumption.id, { statement: event.target.value, status: "unconfirmed" })} />
      </details>
      <div className="question-actions">
        <Button disabled={!assumption.statement.trim()} onClick={() => navigate(index + 1)}>
          {nextLabel} <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </div>
      {stepNavigation}
      {progress}
    </section>;
  }

  return <section className="question-view" aria-labelledby="review-title">
      <h1 ref={title} id="review-title" tabIndex={-1}>Review answers and assumptions</h1>
      {questions.length ? <ul className="guided-review">
        {questions.map((item, questionIndex) => {
          const value = answers.find(entry => entry.question_id === item.id)?.answer?.trim();
          return <li key={item.id}>
            <div><strong>{item.question}</strong><p className="muted">{value || "Unanswered"}</p></div>
            <Button variant="outline" aria-label={"Edit answer for " + item.question} onClick={() => navigate(questionIndex)}>Edit</Button>
          </li>;
        })}
      </ul> : <p className="muted">No clarification required</p>}
      {assumptions.length > 0 && <div className="review-assumptions">
        <h3>Assumptions</h3>
        <ul className="guided-review">
          {assumptions.map((item, offset) => <li key={item.id}>
            <div><strong>{item.statement || "Proposed assumption"}</strong><p className="muted capitalize">{item.status}</p></div>
            <Button variant="outline" aria-label={"Edit assumption: " + item.statement} onClick={() => navigate(questions.length + offset)}>Edit</Button>
          </li>)}
        </ul>
      </div>}
      {requiredOpen && <p className="muted">Answer all required questions to generate a clarified report. You can proceed with assumptions and leave those answers open.</p>}
      {incompleteAssumption && <p className="field-error">Provide text for each recorded assumption.</p>}
      <label className="market-opt-in">
        <input type="checkbox" role="switch" checked={fetchMarket} onChange={event => setFetchMarket(event.target.checked)}
          aria-labelledby="market-opt-in-label" aria-describedby="market-opt-in-description" />
        <span><strong id="market-opt-in-label">Fetch Market Intelligence</strong><small id="market-opt-in-description">Optional. Look up comparable postings, salary data, and published research before generating the report.</small></span>
      </label>
      <div className="question-actions">
        <Button variant="outline" disabled={incompleteAssumption} onClick={() => generate("assumptions")}>Proceed with explicit assumptions</Button>
        <Button className="guided-forward" disabled={requiredOpen || incompleteAssumption} onClick={() => generate("clarifications")}>Generate report with clarifications <ArrowRight size={16} strokeWidth={2} absoluteStrokeWidth /></Button>
      </div>
      <div className="question-navigation">
        <Button variant="ghost" onClick={() => stepCount ? navigate(stepCount - 1) : back()}>
          <ArrowLeft size={16} aria-hidden="true" />{stepCount ? "Previous question" : "Health check"}
        </Button>
      </div>
  </section>;
}

