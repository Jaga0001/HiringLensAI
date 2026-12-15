import { ArrowUpRight, Check, Clipboard, Link2 } from "lucide-react";
import { useState } from "react";
import { Why } from "../../components/evidence";
import { Button } from "../../components/ui/button";
import type { HiringReport, Recommendation, ReportEnvelope } from "../../types/hiring";
import { CompensationChart } from "./dashboard-visuals";
import { InterviewRoadmap } from "./interview-roadmap";

export const sectionNames = {
  health: "Requirement Health Check",
  role: "Role Definition",
  candidate: "Candidate Target",
  sourcing: "Sourcing Plan",
  selection: "Selection Plan",
  compensation: "Compensation",
} as const;

export type Section = keyof typeof sectionNames;
export type ReportHealth = HiringReport["requirement_health"];
type Data = null | string | number | boolean | Data[] | { [key: string]: Data };
const label = (value: string) => value.replaceAll("_", " ").replace(/^./, c => c.toUpperCase());

function DetailValue({ value }: { value: Data }) {
  if (Array.isArray(value)) return value.length
    ? <ul className="dash-detail-list">{value.map((entry, index) => <li key={index}><DetailValue value={entry} /></li>)}</ul>
    : <p className="dash-muted">None recorded</p>;
  if (value !== null && typeof value === "object") return <Fields data={value} />;
  return <p>{value === null ? "Unavailable" : String(value)}</p>;
}

export function Fields({ data }: { data: Record<string, Data> }) {
  return <dl className="dash-fields">{Object.entries(data).map(([name, value]) => <div key={name}>
    <dt>{label(name)}</dt><dd><DetailValue value={value} /></dd>
  </div>)}</dl>;
}

function Reasons({ items }: { items: Recommendation[] }) {
  return items.length > 0 && <div className="grid gap-2">
    <h3>Reasoning and evidence</h3>
    {items.map((item, index) => <Why item={item} key={index} />)}
  </div>;
}

export function Decisions({ items }: { items: { item: string; impact: string }[] }) {
  if (!items.length) return <p className="dash-muted">None recorded</p>;
  return <ul className="dash-decisions">{items.map((item, index) => <li key={index}><strong>{item.item}</strong><p>{item.impact}</p></li>)}</ul>;
}

export function Confirmed({ facts }: { facts: Recommendation[] }) {
  if (!facts.length) return <p className="dash-muted">No confirmed requirements recorded</p>;
  return <div className="grid gap-3">{facts.map((fact, index) => <div key={index} className="grid gap-1.5">
    <strong>{fact.recommendation}</strong><Why item={fact} fact />
  </div>)}</div>;
}

export function Query({ platform, purpose, query }: HiringReport["sourcing"]["search_strings"][number]) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");
  async function copy() {
    try {
      await navigator.clipboard.writeText(query);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return <div className="dash-query">
    <div className="flex items-center justify-between gap-2"><strong>{platform}</strong>
      <Button variant="outline" aria-label={`Copy ${platform} search`} onClick={() => void copy()}>
        {state === "copied" ? <Check size={14} /> : <Clipboard size={14} />}{state === "copied" ? "Copied" : "Copy"}
      </Button>
    </div>
    <p className="dash-muted">{purpose}</p><code>{query}</code>
    {state === "failed" && <p role="status">Clipboard unavailable. Select and copy the query text.</p>}
  </div>;
}

export function ResearchDetails({ envelope }: { envelope: ReportEnvelope }) {
  const research = envelope.occupation_research;
  if (!research) return <p className="dash-muted">{envelope.research_status === "unavailable" ? "The occupation source was unavailable." :
    envelope.research_status === "no_match" ? "ESCO returned no close occupation match." : "No occupational research was run for this report."}</p>;
  return <div className="grid gap-3">
    <h3 className="capitalize">{research.title}</h3><p>{research.description}</p>
    <Fields data={{ typical_skills: research.skills }} />
    <a className="dash-source" href={research.source_url} target="_blank" rel="noreferrer"><Link2 size={15} />European Commission · ESCO <ArrowUpRight size={14} /></a>
  </div>;
}

export function RecordedInputs({ envelope }: { envelope: ReportEnvelope }) {
  return <><Fields data={{
    original_hiring_request: envelope.hiring_request, clarification_answers: envelope.answers,
    recorded_assumptions: envelope.assumptions, verification_limitations: envelope.verification_limitations,
    model: envelope.model, generated_at: new Date(envelope.generated_at).toLocaleString(),
  }} /><p className="dash-muted">{envelope.disclaimer}</p></>;
}

export function SectionDetails({ section, envelope, printing = false }: { section: Section; envelope: ReportEnvelope; printing?: boolean }) {
  const { report } = envelope;
  switch (section) {
    case "health": {
      const health = report.requirement_health;
      return <>
        <Why item={health.readiness_recommendation} />
        <div><h3>Confirmed requirements</h3><Confirmed facts={health.confirmed_requirements} /></div>
        <div><h3>Missing information</h3><Decisions items={health.remaining_unknowns} /></div>
        <div><h3>Ambiguities</h3><Decisions items={health.ambiguities} /></div>
        <div><h3>Contradictions</h3><Decisions items={health.contradictions} /></div>
        <div><h3>Remaining risks</h3><Decisions items={health.remaining_risks} /></div>
        <div><h3>Unanswered questions</h3><Decisions items={health.unanswered_questions.map(q => ({ item: q.question, impact: q.why_it_matters }))} /></div>
        <details className="evidence-drawer"><summary>Recorded assumptions</summary><div className="drawer-content">
          <Fields data={{ accepted: health.accepted_assumptions, unconfirmed: health.unconfirmed_assumptions, rejected: health.rejected_assumptions }} />
        </div></details>
      </>;
    }
    case "role": {
      const { rationale, success_measures, ...role } = report.role;
      return <><Fields data={{ ...role, interview_stages: envelope.interview_roadmap?.map(round => round.title) ?? role.interview_stages,
        first_90_days: success_measures }} /><Reasons items={rationale} />
        <div><h3>Occupation research</h3><ResearchDetails envelope={envelope} /></div></>;
    }
    case "candidate": {
      const { rationale, ...candidate } = report.candidate;
      return <><Fields data={candidate} /><Reasons items={rationale} /></>;
    }
    case "sourcing": {
      const { rationale, search_strings, ...sourcing } = report.sourcing;
      return <><p className="dash-muted">{envelope.sourcing_notice}</p>
        {search_strings.map((query, index) => <Query key={index} {...query} />)}
        <Fields data={sourcing} /><Reasons items={rationale} /></>;
    }
    case "selection": {
      const { rationale, scorecard, interview_rounds, ...selection } = report.selection;
      return <>
        <div><h3>Interview rounds</h3>{envelope.interview_roadmap
          ? <InterviewRoadmap rounds={envelope.interview_roadmap} evidence={envelope.market_intelligence?.evidence ?? []} printing={printing} />
          : <ol className="dash-detail-list">{interview_rounds.map((round, index) => <li key={index}>{round}</li>)}</ol>}</div>
        <div className="grid gap-2"><h3>Structured interview scorecard</h3>{scorecard.map(({ dimension, weight, ...row }) =>
          <details key={dimension} className="evidence-drawer"><summary>{dimension} · {weight}%</summary><div className="drawer-content"><Fields data={row} /></div></details>)}</div>
        <Fields data={selection} /><Reasons items={rationale} />
      </>;
    }
    case "compensation": {
      const { range, budget_details, budget_comparison, source_provenance, verification_status: _verificationStatus, ...guidance } = report.compensation;
      const sources = envelope.answers.filter(item => budget_details?.clarification_ids.includes(item.question_id) && item.answer);
      return <>
        <div className="grid gap-2"><h3>Recruiter planning budget</h3>
          <CompensationChart range={range} details={budget_details} />
          {budget_comparison && <p>{budget_comparison}</p>}
          <p className="dash-muted">{source_provenance}</p>
          {sources.length > 0 && <details className="evidence-drawer" open={printing || !range}>
            <summary>Budget clarification {sources.length === 1 ? "answer" : "answers"}</summary>
            <div className="drawer-content">{sources.map(item => <blockquote key={item.question_id}>{item.answer}</blockquote>)}</div>
          </details>}
        </div>
        <Fields data={guidance} />
      </>;
    }
  }
}
