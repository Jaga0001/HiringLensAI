import { ArrowLeft, ArrowRight, ChevronDown, Copy } from "lucide-react";
import { useState } from "react";
import { EvidenceSnippet } from "../../components/evidence";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Badge, Textarea } from "../../components/ui/primitives";
import type { Priority, RequirementHealth } from "../../types/hiring";

const priorityOrder: Record<Priority, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const readinessCopy = {
  blocked: { label: "Needs fairness review", next: "Revise the hiring request before proceeding.", tone: "red" },
  needs_clarification: { label: "Clarification recommended", next: "Answer the open questions before defining the role.", tone: "amber" },
  ready: { label: "Ready to plan", next: "Review the remaining details and continue to the hiring plan.", tone: "green" },
} as const;

export function HealthPanel({ health, back, next }: { health: RequirementHealth; back: () => void; next: () => void }) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const blocked = health.readiness === "blocked";
  const status = readinessCopy[health.readiness];
  const issues = [...health.issues].sort((a, b) => {
    const fairnessFirst = Number(b.category === "fairness") - Number(a.category === "fairness");
    return fairnessFirst || priorityOrder[a.priority] - priorityOrder[b.priority];
  });
  const actions = [...new Set(issues.map(issue => issue.recommended_action))].slice(0, 3);
  const summary = [
    "Hiring request health check",
    status.label,
    ...actions.map(action => "- " + action),
    status.next,
  ].join("\n");

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("manual");
    }
  }

  return <Card variant="panel" className="health-panel">
    <h1 tabIndex={-1}>Requirement health check</h1>
    <div className="card-body stack">
      <div>
        <Badge tone={status.tone}>{status.label}</Badge>
        <p className="health-next">{status.next}</p>
      </div>
      {actions.length > 0 && <div>
        <h3>{blocked ? "Fix before continuing" : "What to clarify"}</h3>
        <ul className="health-actions">{actions.map(action => <li key={action}>{action}</li>)}</ul>
      </div>}
      {copyStatus === "manual" && <label className="field">
        <span>Copy this summary</span>
        <Textarea readOnly rows={5} value={summary} onFocus={event => event.currentTarget.select()} />
      </label>}
      <details className="guided-disclosure health-details">
        <summary>See evidence and all findings <ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="stack">
          <p>{health.readiness_reason}</p>
          {issues.map((issue, index) => <article className="issue" key={index}>
            <h4>{issue.description}</h4>
            <p>{issue.recommended_action}</p>
            <p className="muted">{issue.business_impact}</p>
            {issue.evidence.map((evidence, i) => <EvidenceSnippet key={i} evidence={evidence} />)}
          </article>)}
          {health.known_information.length > 0 && <div>
            <h3>Already in the request</h3>
            {health.known_information.map(({ fact, evidence }, index) => <div className="fact" key={index}>
              <strong>{fact}</strong><EvidenceSnippet evidence={evidence} />
            </div>)}
          </div>}
        </div>
      </details>
    </div>
    <div className="panel-actions between">
      <Button variant="outline" onClick={back}><ArrowLeft size={16} /> Edit request</Button>
      <div className="inline">
        <Button variant="ghost" onClick={() => void copySummary()}><Copy size={16} /> Copy summary</Button>
        {copyStatus === "copied" && <small role="status">Copied</small>}
        {!blocked && <Button onClick={next}>Review clarifications <ArrowRight size={16} /></Button>}
      </div>
    </div>
  </Card>;
}

