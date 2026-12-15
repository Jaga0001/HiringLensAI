import { ArrowRight, CalendarRange } from "lucide-react";
import { Bar, BarChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import type { Budget, Dimension } from "../../types/hiring";
import type { ReportHealth } from "./report-details";

export function requirementCounts(health: ReportHealth) {
  return [
    { key: "confirmed", name: "Confirmed", value: health.confirmed_requirements.length, color: "#5145cd" },
    { key: "missing", name: "Missing", value: health.remaining_unknowns.length, color: "#eea24b" },
    { key: "ambiguous", name: "Ambiguous", value: health.ambiguities.length, color: "#657dd4" },
    { key: "contradictory", name: "Contradictory", value: health.contradictions.length, color: "#d26883" },
  ] as const;
}

export function CompletenessChart({ counts }: { counts: ReturnType<typeof requirementCounts> }) {
  const total = counts.reduce((sum, item) => sum + item.value, 0);
  const confirmed = counts[0].value;
  const chartData = counts.filter(item => item.value > 0).map(item => ({ ...item, fill: item.color }));
  if (!total) return <p className="dash-muted">No requirements recorded to chart.</p>;
  return <figure className="dash-completeness">
    <div className="dash-donut" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <PieChart accessibilityLayer={false}>
          <Pie data={chartData} dataKey="value" nameKey="name" innerRadius="74%" outerRadius="97%" startAngle={90} endAngle={-270}
            paddingAngle={chartData.length > 1 ? 3 : 0} stroke="none" isAnimationActive={false} />
        </PieChart>
      </ResponsiveContainer>
      <div className="dash-donut-label"><strong>{confirmed}<span> / {total}</span></strong><small>confirmed</small></div>
    </div>
    <figcaption>
      <ul className="dash-legend">
        {counts.map(item => <li key={item.key}><span className="dash-dot" style={{ backgroundColor: item.color }} />
          <span>{item.name}</span><strong>{item.value}</strong></li>)}
      </ul>
      <p className="dash-muted">Counts from the four report categories.</p>
    </figcaption>
  </figure>;
}

export function ScorecardChart({ rows }: { rows: Dimension[] }) {
  if (!rows.length) return <p className="dash-muted">No interview scorecard recorded.</p>;
  const scaleMax = Math.max(...rows.map(row => row.weight), 1);
  return <figure className="dash-scorecard">
    <ul aria-label="Scorecard weights" className="dash-score-labels">
      {rows.map(row => <li key={row.dimension}><span>{row.dimension}</span><strong>{row.weight}%</strong></li>)}
    </ul>
    <div style={{ height: rows.length * 27 }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart layout="vertical" data={rows} accessibilityLayer={false} margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
          <XAxis type="number" domain={[0, scaleMax]} hide />
          <YAxis type="category" dataKey="dimension" hide />
          <Bar dataKey="weight" fill="#6354d9" background={{ fill: "#f0effa", radius: 5 }} radius={4} barSize={9} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </figure>;
}

export function InterviewProcess({ rounds }: { rounds: string[] }) {
  if (!rounds.length) return <p className="dash-muted">No interview rounds recorded.</p>;
  return <ol className="dash-interviews">
    {rounds.map((round, index) => <li key={index}>
      <span className="dash-round-number" aria-label={`Round ${index + 1}`}>{index + 1}</span>
      <div><strong>Round {index + 1}</strong><p>{round.replace(/^round\s+\d+\s*(?::|[.\-–—])\s*/i, "")}</p></div>
      {index + 1 < rounds.length && <ArrowRight size={14} className="dash-round-arrow" aria-hidden="true" />}
    </li>)}
  </ol>;
}

export function CompensationChart({ range }: { range: Budget | null }) {
  if (!range) return <div className="dash-empty"><CalendarRange size={22} aria-hidden="true" /><strong>No range recorded</strong>
    <p>Compensation guidance is available in the report.</p></div>;
  const format = new Intl.NumberFormat(undefined, { style: "currency", currency: range.currency, maximumFractionDigits: 2 });
  const endpoints = [...new Set([range.minimum, range.maximum])].map(amount => ({ amount, row: 1 }));
  return <figure className="dash-compensation">
    <div className="flex flex-wrap items-baseline justify-between gap-2"><strong>Planning budget</strong><span>{range.currency} · {range.period}</span></div>
    <div className="dash-budget-plot" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ScatterChart accessibilityLayer={false} margin={{ left: 7, right: 7, top: 0, bottom: 0 }}>
          <XAxis type="number" dataKey="amount" domain={[0, range.maximum]} allowDataOverflow hide />
          <YAxis type="number" dataKey="row" domain={[0, 2]} hide />
          <ReferenceLine y={1} stroke="#ebeaf3" strokeWidth={4} />
          <Scatter data={endpoints} fill="#5145cd" line={{ stroke: "#6354d9", strokeWidth: 5 }} isAnimationActive={false} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
    <figcaption className="flex flex-wrap justify-between gap-2"><span>Min <strong>{format.format(range.minimum)}</strong></span>
      <span>Max <strong>{format.format(range.maximum)}</strong></span></figcaption>
    <p className="dash-muted">User-provided budget · unverified</p>
  </figure>;
}

export function ArchetypeArt({ adjacent = false }: { adjacent?: boolean }) {
  return <svg className="dash-archetype" viewBox="0 0 240 76" fill="none" aria-hidden="true">
    <rect x="0" y="0" width="240" height="76" rx="8" fill={adjacent ? "#f3f4f8" : "#f1effc"} />
    <path d="M0 59H240M0 23H240M34 0V76M207 0V76" stroke="#dfdeed" />
    <circle cx={adjacent ? 106 : 120} cy="32" r="10" stroke="#6f66a5" strokeWidth="1.5" />
    <path d={adjacent ? "M87 61c2-12 10-18 19-18s17 6 19 18M127 44c11-1 21 4 24 17" : "M100 61c3-12 11-18 20-18s17 6 20 18"} stroke="#6f66a5" strokeWidth="1.5" strokeLinecap="round" />
    {adjacent && <path d="M130 24a9 9 0 0 1 0 18" stroke="#9c97bd" strokeWidth="1.5" strokeLinecap="round" />}
    <path d="M63 32h12m90 0h12M58 43h11m102 0h11" stroke="#b3afd0" strokeLinecap="round" />
  </svg>;
}
