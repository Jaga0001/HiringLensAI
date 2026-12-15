import { ArrowUpRight } from "lucide-react";
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import type { Budget, BudgetDetails, MarketAction, MarketEvidence, MarketIntelligence } from "../../types/hiring";

const statusLabels = { available: "Available", partial: "Partial evidence", unavailable: "Unavailable" };
const sourceLabels = { not_requested: "Not queried", not_configured: "Not configured", unavailable: "Unavailable", no_matches: "No matching evidence", available: "Available" };
const evidenceLabels = { matched_posting: "Matched job posting", search_excerpt: "Research search excerpt", provider_estimate: "Provider salary estimate" };
const actions: Record<MarketAction, string> = {
  review_skills: "Compare required skills with the cited postings before finalizing screening criteria.",
  compare_employers: "Review the cited employers’ role positioning to refine sourcing.",
  review_research: "Review the cited research during recruiter calibration.",
  calibrate_pay: "Review the cited pay evidence and comparability before setting a budget.",
};
const date = (value: string) => new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const money = (currency: string, amount: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
const payBasis = { base: "Base pay", total: "Total compensation", unspecified: "Pay basis unspecified" };
const experience = { LESS_THAN_ONE: "Under 1 year", ONE_TO_THREE: "1–3 years", FOUR_TO_SIX: "4–6 years",
  SEVEN_TO_NINE: "7–9 years", TEN_TO_FOURTEEN: "10–14 years", ABOVE_FIFTEEN: "Over 15 years", ALL: "All experience levels" };
const experienceLabel = (value?: string | null) => experience[value as keyof typeof experience] ?? "Experience unverified";

export function MarketStats({ market }: { market: MarketIntelligence }) {
  const latest = market.evidence.map(item => item.retrieved_at).sort().at(-1);
  const figures = [
    ["Comparable postings", market.comparable_jobs ?? "Unavailable"],
    ["Named employers", market.comparable_jobs === null ? "Unavailable" : market.employers.length],
    ["Pay sample", market.comparable_jobs === null ? "Unavailable" : market.comparable_salary_count],
    ["Last retrieval", latest ? date(latest) : "Unavailable"],
  ];
  return <div className="grid gap-2">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong>{statusLabels[market.status]}</strong>
      {market.scope && <span className="dash-muted">{[market.scope.title, market.scope.city, market.scope.country].filter(Boolean).join(" · ")}</span>}
    </div>
    <dl className="market-stats">{figures.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    {market.status === "unavailable" && <p className="dash-muted">{market.notes.at(-1) ?? "No market evidence was available for this report."}</p>}
  </div>;
}

export function MarketSkills({ market }: { market: MarketIntelligence }) {
  const skills = market.skills.slice(0, 8);
  if (!skills.length || !market.comparable_jobs) return <p className="dash-muted">No technical skills were measured in comparable postings.</p>;
  return <>
    <p className="dash-muted">Mentions in {market.comparable_jobs} comparable postings. Each skill is counted once per posting.</p>
    <figure className="dash-scorecard">
      <ul className="dash-score-labels">{skills.map(skill => <li key={skill.name}><span>{skill.name}</span><strong>{skill.count}</strong></li>)}</ul>
      <div style={{ height: skills.length * 27 }} aria-hidden="true"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart layout="vertical" data={skills} accessibilityLayer={false} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <XAxis type="number" domain={[0, market.comparable_jobs]} hide /><YAxis type="category" dataKey="name" hide />
          <Bar dataKey="count" fill="var(--chart-primary)" background={{ fill: "var(--hover)", radius: 5 }} radius={4} barSize={9} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer></div>
    </figure>
  </>;
}

export function MarketEmployers({ market }: { market: MarketIntelligence }) {
  if (!market.employers.length) return <p className="dash-muted">No named employers in the observed sample.</p>;
  return <><p className="dash-muted">Observed posting counts by named employer, out of {market.comparable_jobs} comparable postings.</p>
    <ul className="market-distribution">{market.employers.map(employer => <li key={employer.name}>
      <span>{employer.name}</span><strong>{employer.count}</strong></li>)}</ul></>;
}

export function MarketPay({ market, budget, budgetDetails, compact = false, printing = false }: {
  market: MarketIntelligence; budget?: Budget | null; budgetDetails?: BudgetDetails | null; compact?: boolean; printing?: boolean;
}) {
  const observed = market.salary_ranges.map(item => ({ id: `${item.currency}-${item.pay_basis}`, currency: item.currency, low: item.p25,
    high: item.p75, center: item.median, caption: `n = ${item.sample_size} · ${payBasis[item.pay_basis ?? "unspecified"]}`,
    refs: item.evidence_ids, label: "Employer disclosures · P25–P75", color: "var(--chart-primary)", mark: "circle" as const }));
  const estimateRecords = market.evidence.filter(item => item.kind === "salary_estimate" && item.salary);
  const studies = market.evidence.filter(item => item.research_use === "salary_study");
  const estimates = estimateRecords.flatMap(item => {
    const pay = item.salary;
    if (!pay || (market.pay_method === "dated_cohorts" && (!item.published_at || (pay.sample_size ?? 0) < 5))) return [];
    return [{ id: item.id, currency: pay.currency, low: pay.minimum, high: pay.maximum, center: pay.median,
      caption: `${pay.sample_size ? `n = ${pay.sample_size}` : "Sample size unavailable"} · ${payBasis[pay.pay_basis ?? "unspecified"]} · ${experienceLabel(item.experience_scope)}`,
      refs: [item.id], label: `Provider estimate · ${item.employer ?? "JSearch"}`, color: "var(--chart-estimate)", mark: "diamond" as const }];
  });
  const factor = budget?.period === "annual" ? 1 : budget?.period === "monthly" ? 12 :
    market.scope?.employment_type === "Full-time" ? 2080 : 0;
  const planning = budget && factor ? [{ id: "budget", currency: budget.currency, low: budget.minimum * factor,
    high: budget.maximum * factor, center: null, refs: [],
    caption: `${budgetDetails?.clarification_ids.length ? "From clarifications" : "Recruiter supplied"} · ${payBasis[budgetDetails?.pay_basis ?? "unspecified"]}`,
    label: budgetDetails?.kind === "cap" ? "Planning budget cap" : budgetDetails?.kind === "target" ? "Planning budget target" : "Planning budget",
    color: "var(--chart-budget)", mark: "square" as const }] : [];
  const all = [...observed, ...estimates, ...planning];
  const comparison = (observed.length ? observed : estimates).slice(0, 1);
  const ranges = compact ? (comparison.length ? [...comparison, ...planning] : []) : all;
  const confidence = !observed.length ? "Unavailable" :
    market.salary_ranges.some(item => item.pay_basis === "base" || item.pay_basis === "total") ? "Moderate" : "Limited · pay basis unconfirmed";
  return <div className="grid gap-2">
    <p className="dash-muted">Market range confidence: <strong>{confidence}</strong>. {market.comparable_salary_count} eligible employer disclosures.</p>
    {!observed.length && <p className="dash-muted">Comparable market salary range unavailable.</p>}
    {!compact && <>
      <p className="dash-muted">Annualized values on a shared scale per currency. Estimates show separate provider samples with unverified employment mix. Budget amounts are planning inputs.</p>
      <p className="dash-muted">Source breakdown: {market.evidence.filter(item => item.kind === "job_posting" && item.salary).length} postings with reported pay · {estimateRecords.length} provider estimate records · {studies.length} published study excerpts.</p>
      {budget && !factor && <p className="dash-muted">Hourly planning budget has no confirmed full-time schedule for annualization.</p>}
    </>}
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{ranges.map(item => {
      const max = Math.max(...ranges.filter(other => other.currency === item.currency).map(other => other.high));
      const endpoints = [...new Set([item.low, ...(item.center === null ? [] : [item.center]), item.high])].map(value => ({ value, row: 1 }));
      return <figure className="market-pay-row" key={item.id}>
        <figcaption><strong>{item.label}</strong><span>{item.currency} · {item.caption}</span></figcaption>
        <div className="dash-budget-plot" aria-hidden="true"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ScatterChart accessibilityLayer={false} margin={{ left: 7, right: 7, top: 0, bottom: 0 }}>
            <XAxis type="number" dataKey="value" domain={[0, max]} allowDataOverflow hide />
            <YAxis type="number" dataKey="row" domain={[0, 2]} hide />
            <ReferenceLine y={1} stroke="var(--hover)" strokeWidth={4} />
            <Scatter data={endpoints} fill={item.color} shape={item.mark}
              line={{ stroke: item.color, strokeWidth: 4, strokeDasharray: item.mark === "diamond" ? "5 4" : undefined }} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer></div>
        <p>{money(item.currency, item.low)}{item.high !== item.low && <> – {money(item.currency, item.high)}</>}{item.center !== null && <> · Median {money(item.currency, item.center)}</>}</p>
        {!compact && <EvidenceLinks ids={item.refs} printing={printing} />}
      </figure>;
    })}</div>
    {!compact && <EvidenceLinks ids={[...studies, ...estimateRecords.filter(item => !estimates.some(range => range.id === item.id))].map(item => item.id)} printing={printing} />}
  </div>;
}

export function EvidenceLinks({ ids, printing = false }: { ids: string[]; printing?: boolean }) {
  if (!ids.length) return null;
  return <div className="flex flex-wrap gap-2">{ids.map(id => <a key={id} className="dash-source"
    href={`#${printing ? `print-${id}` : id}`} onClick={event => {
      const target = event.currentTarget.closest(".dash-sheet-body")?.querySelector<HTMLDetailsElement>(`[id="${id}"]`);
      if (target) {
        event.preventDefault();
        const container = target.parentElement?.closest<HTMLDetailsElement>("details");
        if (container) container.open = true;
        target.open = true;
        target.scrollIntoView({ block: "nearest" });
        target.querySelector("summary")?.focus();
      }
    }}>{id}</a>)}</div>;
}

export function EvidenceRecord({ record, printing = false }: { record: MarketEvidence; printing?: boolean }) {
  return <details id={printing ? `print-${record.id}` : record.id} className="evidence-drawer">
    <summary><span>{record.title}</span><span>{record.id}</span></summary>
    <div className="drawer-content">
      <p className="dash-muted">{record.provider === "jsearch" ? "JSearch" : "Tavily"} · {evidenceLabels[record.quality]} · Retrieved {new Date(record.retrieved_at).toLocaleString()}</p>
      <p className="dash-muted">{record.kind === "salary_estimate" ? "Provider update" : "Publication date"}: {record.published_at ? date(record.published_at) : "Unavailable"}</p>
      {record.research_use && <p className="dash-muted">{{ interview_practice: "Documented company interview practice",
        interview_guidance: "Third-party interview guidance", salary_study: "Published salary research · contextual" }[record.research_use]}</p>}
      <blockquote>{record.excerpt}</blockquote>
      <p>{[record.employer, record.location, record.seniority !== "unknown" ? record.seniority : null].filter(Boolean).join(" · ")}</p>
      {record.kind === "job_posting" && <p className="dash-muted">Employment type: {record.employment_type ?? "Unconfirmed"}</p>}
      {record.skills.length > 0 && <p><strong>Skills:</strong> {record.skills.join(", ")}</p>}
      {record.salary && <p><strong>{record.kind === "salary_estimate" ? "Estimated" : "Employer-disclosed"} annualized pay:</strong> {money(record.salary.currency, record.salary.minimum)} – {money(record.salary.currency, record.salary.maximum)} ({record.salary.currency}; originally {record.salary.source_period.toLowerCase()})</p>}
      {record.salary && <p className="dash-muted">{payBasis[record.salary.pay_basis ?? "unspecified"]} · {experienceLabel(record.experience_scope)}</p>}
      {record.source_url ? <a href={record.source_url} target="_blank" rel="noreferrer" className="dash-source">Original source <ArrowUpRight size={14} /></a>
        : <p className="dash-muted">Original source link unavailable</p>}
    </div>
  </details>;
}

export function MarketEvidenceDetails({ market, printing = false }: { market: MarketIntelligence; printing?: boolean }) {
  return <div className="grid gap-3">
    <MarketStats market={market} />
    <ul className="dash-detail-list">
      <li>JSearch postings: {sourceLabels[market.job_status]}</li><li>JSearch estimates: {sourceLabels[market.estimate_status]}</li>
      <li>Tavily research: {sourceLabels[market.research_status]}</li>
      {market.interview_status && <li>Tavily interview research: {sourceLabels[market.interview_status]}</li>}
      {market.salary_study_status && <li>Tavily salary studies: {sourceLabels[market.salary_study_status]}</li>}
      {market.notes.map(note => <li key={note}>{note}</li>)}
    </ul>
    {market.recommendations.length > 0 && <div className="grid gap-2"><h3>Evidence-grounded recommendations</h3>
      {market.recommendations.map(item => <div key={item.action}><p>{actions[item.action]}</p>
        <EvidenceLinks ids={item.evidence_ids} printing={printing} /></div>)}
    </div>}
    {market.skills.length > 0 && <details className="evidence-drawer"><summary>All measured skill mentions</summary><div className="drawer-content"><ul className="market-distribution">
      {market.skills.map(skill => <li key={skill.name}><span>{skill.name}</span><strong>{skill.count}</strong></li>)}</ul></div></details>}
    {market.evidence.map(record => <EvidenceRecord key={record.id} record={record} printing={printing} />)}
  </div>;
}
