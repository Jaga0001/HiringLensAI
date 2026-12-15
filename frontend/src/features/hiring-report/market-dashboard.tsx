import { ArrowUpRight } from "lucide-react";
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import type { MarketAction, MarketEvidence, MarketIntelligence } from "../../types/hiring";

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
          <Bar dataKey="count" fill="#6354d9" background={{ fill: "#f0effa", radius: 5 }} radius={4} barSize={9} isAnimationActive={false} />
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

export function MarketPay({ market }: { market: MarketIntelligence }) {
  const observed = market.salary_ranges.map(item => ({ id: item.currency, currency: item.currency, low: item.p25,
    high: item.p75, center: item.median, count: item.sample_size, label: "Employer disclosures · P25–P75" }));
  const estimates = market.evidence.flatMap(item => item.kind === "salary_estimate" && item.salary ? [{
    id: item.id, currency: item.salary.currency, low: item.salary.minimum, high: item.salary.maximum,
    center: item.salary.median, count: item.salary.sample_size, label: `Provider estimate · ${item.employer ?? "JSearch"} · all levels`,
  }] : []);
  const ranges = [...observed, ...estimates];
  if (!ranges.length) return <p className="dash-muted">No comparable range is available. {market.comparable_salary_count} eligible employer disclosures were found.</p>;
  return <div className="grid gap-3">
    <p className="dash-muted">Annualized amounts. Employer percentiles use posting midpoints. Provider estimates use a separate sample. Each currency has its own scale.</p>
    {ranges.map(item => {
      const max = Math.max(...ranges.filter(other => other.currency === item.currency).map(other => other.high));
      const endpoints = [...new Set([item.low, ...(item.center === null ? [] : [item.center]), item.high])].map(value => ({ value, row: 1 }));
      return <figure className="market-pay-row" key={item.id}>
        <figcaption><strong>{item.label}</strong><span>{item.currency} · {item.count === null ? "Sample size unavailable" : `n = ${item.count}`}</span></figcaption>
        <div className="dash-budget-plot" aria-hidden="true"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ScatterChart accessibilityLayer={false} margin={{ left: 7, right: 7, top: 0, bottom: 0 }}>
            <XAxis type="number" dataKey="value" domain={[0, max]} allowDataOverflow hide />
            <YAxis type="number" dataKey="row" domain={[0, 2]} hide />
            <ReferenceLine y={1} stroke="#ebeaf3" strokeWidth={4} />
            <Scatter data={endpoints} fill="#5145cd" line={{ stroke: "#6354d9", strokeWidth: 5 }} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer></div>
        <p>{money(item.currency, item.low)} – {money(item.currency, item.high)}{item.center !== null && <> · Median {money(item.currency, item.center)}</>}</p>
      </figure>;
    })}
  </div>;
}

function EvidenceRecord({ record, printing }: { record: MarketEvidence; printing: boolean }) {
  return <details id={printing ? `print-${record.id}` : record.id} className="evidence-drawer">
    <summary><span>{record.title}</span><span>{record.id}</span></summary>
    <div className="drawer-content">
      <p className="dash-muted">{record.provider === "jsearch" ? "JSearch" : "Tavily"} · {evidenceLabels[record.quality]} · Retrieved {new Date(record.retrieved_at).toLocaleString()}</p>
      <blockquote>{record.excerpt}</blockquote>
      <p>{[record.employer, record.location, record.seniority !== "unknown" ? record.seniority : null].filter(Boolean).join(" · ")}</p>
      {record.kind === "job_posting" && <p className="dash-muted">Employment type: {record.employment_type ?? "Unconfirmed"}</p>}
      {record.skills.length > 0 && <p><strong>Skills:</strong> {record.skills.join(", ")}</p>}
      {record.salary && <p><strong>{record.kind === "salary_estimate" ? "Estimated" : "Employer-disclosed"} annualized pay:</strong> {money(record.salary.currency, record.salary.minimum)} – {money(record.salary.currency, record.salary.maximum)} ({record.salary.currency}; originally {record.salary.source_period.toLowerCase()})</p>}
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
      {market.notes.map(note => <li key={note}>{note}</li>)}
    </ul>
    {market.recommendations.length > 0 && <div className="grid gap-2"><h3>Evidence-grounded recommendations</h3>
      {market.recommendations.map(item => <div key={item.action}><p>{actions[item.action]}</p>
        <div className="flex flex-wrap gap-2">{item.evidence_ids.map(id => <a key={id} className="dash-source" href={`#${printing ? `print-${id}` : id}`} onClick={event => {
          const target = event.currentTarget.closest(".dash-sheet-body")?.querySelector<HTMLDetailsElement>(`[id="${id}"]`);
          if (target) { event.preventDefault(); target.open = true; target.scrollIntoView({ block: "nearest" }); target.querySelector("summary")?.focus(); }
        }}>{id}</a>)}</div></div>)}
    </div>}
    {market.skills.length > 0 && <details className="evidence-drawer"><summary>All measured skill mentions</summary><div className="drawer-content"><ul className="market-distribution">
      {market.skills.map(skill => <li key={skill.name}><span>{skill.name}</span><strong>{skill.count}</strong></li>)}</ul></div></details>}
    {market.evidence.map(record => <EvidenceRecord key={record.id} record={record} printing={printing} />)}
  </div>;
}
