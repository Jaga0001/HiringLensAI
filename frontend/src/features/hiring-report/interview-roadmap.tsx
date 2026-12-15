import { Clock, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "../../components/ui/primitives";
import type { InterviewRound, MarketEvidence } from "../../types/hiring";
import { EvidenceLinks, EvidenceRecord } from "./market-dashboard";

export function InterviewRoadmap({
  rounds,
  evidence,
  selectedRound = 0,
  onSelectRound,
  printing = false,
}: {
  rounds: InterviewRound[];
  evidence: MarketEvidence[];
  selectedRound?: number;
  onSelectRound?: (index: number) => void;
  printing?: boolean;
}) {
  const [internalRound, setInternalRound] = useState(selectedRound);

  useEffect(() => {
    setInternalRound(selectedRound);
  }, [selectedRound]);

  const ids = new Set(rounds.flatMap(round => round.evidence_ids));
  const sources = evidence.filter(
    item => ids.has(item.id) || item.research_use === "interview_practice" || item.research_use === "interview_guidance",
  );

  if (!rounds.length) {
    return <p className="dash-muted">No interview rounds recorded.</p>;
  }

  if (printing) {
    return (
      <div className="grid gap-3">
        <p className="dash-muted">
          Each round is an AI recommendation for this hiring request. Company sources describe practices at comparable employers.
        </p>
        {!sources.length && (
          <p className="dash-muted">
            Comparable interview evidence unavailable. The roadmap uses the role requirements and scorecard.
          </p>
        )}
        {rounds.map((round, index) => (
          <details open className="evidence-drawer" key={index}>
            <summary>
              <span>
                Round {index + 1} · {round.title}
              </span>
              <span>{round.duration_minutes} min</span>
            </summary>
            <div className="drawer-content grid gap-2">
              <p className="dash-muted">AI recommendation · {round.interviewer}</p>
              <p>{round.objective}</p>
              <h3>Evaluation criteria</h3>
              <ul className="dash-detail-list">
                {round.criteria.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <h3>Sample questions and expected answers</h3>
              <dl className="grid gap-2">
                {round.questions.map((item, questionIndex) => (
                  <div key={questionIndex}>
                    <dt>
                      <strong>{item.question}</strong>
                    </dt>
                    <dd>{item.expected_answer}</dd>
                  </div>
                ))}
              </dl>
              {round.documented_practice_ids.length > 0 && (
                <div>
                  <h3>Documented company practices</h3>
                  <EvidenceLinks ids={round.documented_practice_ids} printing />
                </div>
              )}
              {round.evidence_ids.some(id => !round.documented_practice_ids.includes(id)) && (
                <div>
                  <h3>Supporting competencies and guidance</h3>
                  <EvidenceLinks
                    ids={round.evidence_ids.filter(id => !round.documented_practice_ids.includes(id))}
                    printing
                  />
                </div>
              )}
            </div>
          </details>
        ))}
      </div>
    );
  }

  const rawIndex = onSelectRound ? selectedRound : internalRound;
  const activeIndex = Math.min(Math.max(0, rawIndex), rounds.length - 1);
  const round = rounds[activeIndex];
  const select = (index: number) => {
    if (onSelectRound) onSelectRound(index);
    else setInternalRound(index);
  };
  const supportingIds = round.evidence_ids.filter(id => !round.documented_practice_ids.includes(id));
  const roundSources = sources.filter(item => round.evidence_ids.includes(item.id));

  return (
    <div className="roadmap-drawer">
      <p className="dash-muted">
        Each round is an AI recommendation for this hiring request. Company sources describe practices at comparable employers.
      </p>

      <nav className="roadmap-switcher" aria-label="Interview rounds">
        {rounds.map((item, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={index}
              type="button"
              className="roadmap-pill"
              aria-current={active ? "step" : undefined}
              onClick={() => select(index)}
            >
              <span className="roadmap-pill-num">{index + 1}</span>
              <span className="roadmap-pill-text">
                <strong>{item.title}</strong>
                <span>{item.duration_minutes} min</span>
              </span>
            </button>
          );
        })}
      </nav>

      <section className="roadmap-stage" aria-label={`Round ${activeIndex + 1}: ${round.title}`}>
        <div className="roadmap-stage-head">
          <div>
            <span className="dash-muted">
              Round {activeIndex + 1} of {rounds.length}
            </span>
            <h3>{round.title}</h3>
          </div>
          <Badge tone="blue">AI recommendation</Badge>
        </div>

        <dl className="roadmap-meta-grid">
          <div>
            <dt>
              <Clock size={14} aria-hidden="true" /> Duration
            </dt>
            <dd>{round.duration_minutes} min</dd>
          </div>
          <div>
            <dt>
              <Users size={14} aria-hidden="true" /> Interviewer
            </dt>
            <dd>{round.interviewer}</dd>
          </div>
        </dl>

        <div className="roadmap-block">
          <h4>Objective</h4>
          <p>{round.objective}</p>
        </div>

        <div className="roadmap-block">
          <h4>Evaluation criteria</h4>
          <ul className="dash-detail-list">
            {round.criteria.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="roadmap-block">
          <h4>Sample questions and expected answers</h4>
          <dl className="roadmap-qa-list">
            {round.questions.map((item, questionIndex) => (
              <div key={questionIndex} className="roadmap-qa-item">
                <dt>{item.question}</dt>
                <dd>
                  <span className="dash-muted">Strong answer demonstrates: </span>
                  {item.expected_answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="roadmap-block">
          <h4>External evidence</h4>
          {round.documented_practice_ids.length > 0 && (
            <div className="roadmap-evidence-group">
              <p className="dash-muted">Documented company practices</p>
              <EvidenceLinks ids={round.documented_practice_ids} />
            </div>
          )}
          {supportingIds.length > 0 && (
            <div className="roadmap-evidence-group">
              <p className="dash-muted">Supporting competencies and guidance</p>
              <EvidenceLinks ids={supportingIds} />
            </div>
          )}
          {!sources.length ? (
            <p className="dash-muted">
              Comparable interview evidence unavailable. The roadmap uses the role requirements and scorecard.
            </p>
          ) : (
            <>
              {round.evidence_ids.length === 0 && (
                <p className="dash-muted">
                  No external source is linked directly to this round. Inspect roadmap-level sources below.
                </p>
              )}
              <details className="evidence-drawer" open={roundSources.length > 0}>
                <summary>View Evidence ({sources.length})</summary>
                <div className="drawer-content grid gap-2">
                  {sources.map(record => (
                    <EvidenceRecord key={record.id} record={record} />
                  ))}
                </div>
              </details>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
