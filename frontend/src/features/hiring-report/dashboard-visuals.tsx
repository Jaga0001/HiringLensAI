import { ArrowRight, CalendarRange, ChevronRight } from "lucide-react";
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import type { Budget, BudgetDetails, Dimension, InterviewRound } from "../../types/hiring";
import type { ReportHealth } from "./report-details";

export function requirementCounts(health: ReportHealth) {
  return [
    { key: "confirmed", name: "Confirmed", value: health.confirmed_requirements.length, color: "var(--green)" },
    { key: "missing", name: "Missing", value: health.remaining_unknowns.length, color: "var(--amber)" },
    { key: "ambiguous", name: "Ambiguous", value: health.ambiguities.length, color: "var(--accent)" },
    { key: "contradictory", name: "Contradictory", value: health.contradictions.length, color: "var(--red)" },
  ] as const;
}

export function CompletenessChart({ counts }: { counts: ReturnType<typeof requirementCounts> }) {
  const max = Math.max(...counts.map(item => item.value));
  if (!max) return <p className="dash-muted">No requirements recorded to chart.</p>;
  return <figure className="dash-completeness">
    <ul className="dash-legend" aria-label="Requirement findings by category">
      {counts.map(item => <li key={item.key}>
        <span>{item.name}</span><span className="dash-count-track" aria-hidden="true">
          <span style={{ inlineSize: `${item.value / max * 100}%`, backgroundColor: item.color }} />
        </span><strong>{item.value}</strong>
      </li>)}
    </ul>
    <figcaption className="dash-muted">Recorded findings by category.</figcaption>
  </figure>;
}

export function ScorecardChart({ rows }: { rows: Dimension[] }) {
  if (!rows.length) return <p className="dash-muted">No interview scorecard recorded.</p>;
  return <figure className="dash-scorecard">
    <ul aria-label="Scorecard weights" className="dash-score-labels">
      {rows.map(row => <li key={row.dimension}><span>{row.dimension}</span><strong>{row.weight}%</strong></li>)}
    </ul>
    <div style={{ height: rows.length * 27 }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart layout="vertical" data={rows} accessibilityLayer={false} margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis type="category" dataKey="dimension" hide />
          <Bar dataKey="weight" fill="var(--chart-primary)" background={{ fill: "var(--hover)", radius: 5 }} radius={4} barSize={9} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </figure>;
}

export function InterviewProcess({
  rounds,
  roadmap,
  compact = false,
  onSelectRound,
}: {
  rounds: string[];
  roadmap?: InterviewRound[] | null;
  compact?: boolean;
  onSelectRound?: (index: number, trigger: HTMLButtonElement) => void;
}) {
  const items = roadmap?.length
    ? roadmap.map(round => ({
        title: round.title,
        duration: round.duration_minutes,
        interviewer: round.interviewer,
        objective: round.objective,
        criteriaCount: round.criteria.length,
        questionsCount: round.questions.length,
        evidenceCount: round.evidence_ids.length,
        hasPractice: round.documented_practice_ids.length > 0,
      }))
    : rounds.map(round => ({
        title: round.replace(/^round\s+\d+\s*(?::|[.\-–—])\s*/i, ""),
        duration: null,
        interviewer: null,
        objective: null,
        criteriaCount: 0,
        questionsCount: 0,
        evidenceCount: 0,
        hasPractice: false,
      }));
  const visible = compact ? items.slice(0, 3) : items;

  if (!visible.length) return <p className="dash-muted">No interview rounds recorded.</p>;

  return (
    <ol className={`dash-timeline${compact ? " dash-timeline-compact" : ""}`} aria-label="Interview roadmap timeline">
      {visible.map((item, index) => {
        const body = (
          <>
            <div className="dash-timeline-meta">
              <strong>Round {index + 1}</strong>
              {item.duration !== null && (
                <span>
                  {item.duration} min{item.interviewer ? ` · ${item.interviewer}` : ""}
                </span>
              )}
              {item.evidenceCount > 0 && (
                <span className="dash-timeline-source">
                  {item.hasPractice ? "Practice cited" : `${item.evidenceCount} source${item.evidenceCount > 1 ? "s" : ""}`}
                </span>
              )}
            </div>
            <p className="dash-timeline-title">{item.title}</p>
            {!compact && item.objective && <p className="dash-timeline-objective dash-clamp-2">{item.objective}</p>}
            {!compact && item.criteriaCount > 0 && (
              <span className="dash-timeline-counts">
                {item.criteriaCount} criteria · {item.questionsCount} question{item.questionsCount === 1 ? "" : "s"}
              </span>
            )}
          </>
        );

        return (
          <li key={index} className="dash-timeline-item">
            <span className="dash-timeline-node" aria-hidden="true">
              {index + 1}
            </span>
            {onSelectRound ? (
              <button
                type="button"
                className="dash-timeline-step"
                aria-haspopup="dialog"
                aria-label={`Open Round ${index + 1}: ${item.title}${item.duration !== null ? `, ${item.duration} min` : ""}`}
                onClick={event => onSelectRound(index, event.currentTarget)}
              >
                <div className="dash-timeline-body">{body}</div>
                <ChevronRight size={15} className="dash-timeline-arrow" aria-hidden="true" />
              </button>
            ) : (
              <div className="dash-timeline-static">
                <div className="dash-timeline-body">{body}</div>
                {index + 1 < visible.length && <ArrowRight size={14} className="dash-round-arrow" aria-hidden="true" />}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function CompensationChart({ range, details }: { range: Budget | null; details?: BudgetDetails | null }) {
  const requiresConfirmation = details?.status === "needs_confirmation" || details?.status === "conflicting";
  if (!range) return <div className="dash-empty"><CalendarRange size={22} aria-hidden="true" />
    <strong>{requiresConfirmation ? "Confirm the planning budget" : "No budget recorded"}</strong>
    <p>{details?.status === "conflicting" ? "The supplied figures disagree. Review the recorded answers." :
      requiresConfirmation ? "Confirm the amount, currency and pay period in clarifications." : "Compensation guidance is available in the report."}</p></div>;
  const format = new Intl.NumberFormat(undefined, { style: "currency", currency: range.currency, maximumFractionDigits: 2 });
  const basis = details?.pay_basis === "base" ? "Base pay" : details?.pay_basis === "total" ? "Total compensation" : "Pay basis unconfirmed";
  const source = details?.clarification_ids.length ? "Budget from clarifications" : "Recruiter-provided budget";
  if (range.minimum === range.maximum) return <div className="dash-compensation">
    <strong>{details?.kind === "cap" ? "Budget cap" : "Budget target"}</strong>
    <p>{format.format(range.maximum)} · {range.period}</p>
    <p className="dash-muted">{source} · {basis}</p>
  </div>;
  const endpoints = [...new Set([range.minimum, range.maximum])].map(amount => ({ amount, row: 1 }));
  return <figure className="dash-compensation">
    <div className="flex flex-wrap items-baseline justify-between gap-2"><strong>Planning budget</strong><span>{range.currency} · {range.period}</span></div>
    <div className="dash-budget-plot" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ScatterChart accessibilityLayer={false} margin={{ left: 7, right: 7, top: 0, bottom: 0 }}>
          <XAxis type="number" dataKey="amount" domain={[0, range.maximum]} allowDataOverflow hide />
          <YAxis type="number" dataKey="row" domain={[0, 2]} hide />
          <ReferenceLine y={1} stroke="var(--hover)" strokeWidth={4} />
          <Scatter data={endpoints} fill="var(--chart-budget)" shape="square" line={{ stroke: "var(--chart-budget)", strokeWidth: 4 }} isAnimationActive={false} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
    <figcaption className="flex flex-wrap justify-between gap-2"><span>Min <strong>{format.format(range.minimum)}</strong></span>
      <span>Max <strong>{format.format(range.maximum)}</strong></span></figcaption>
    <p className="dash-muted">{source} · {basis}</p>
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
