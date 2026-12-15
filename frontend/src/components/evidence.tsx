import { ChevronDown, Link2 } from "lucide-react";
import type { Evidence, Recommendation } from "../types/hiring";
import { Badge } from "./ui/primitives";

const origins = {
  original_request: "Original hiring request",
  user_clarification: "User clarification",
  user_confirmed_assumption: "User-confirmed assumption",
  ai_inference: "AI inference",
  external_source: "External source",
};

export function EvidenceSnippet({ evidence }: { evidence: Evidence }) {
  return <div className="evidence-snippet">
    <span><Link2 size={13} /> {origins[evidence.origin]}{evidence.reference_id && <> · {evidence.reference_id.replaceAll("_", " ")}</>}</span>
    {evidence.quote && <blockquote>{evidence.quote}</blockquote>}
  </div>;
}

export function Why({ item, fact = false }: { item: Recommendation; fact?: boolean }) {
  return <details className="evidence-drawer">
    <summary><span>{fact ? "View source evidence" : "Why this recommendation?"}</span><ChevronDown size={16} /></summary>
    <div className="drawer-content">
      <div className="inline"><strong>{item.recommendation}</strong><Badge tone={item.confidence === "low" ? "amber" : "blue"}>{item.confidence} confidence</Badge></div>
      <p>{item.reasoning}</p>
      {item.evidence.map((evidence, index) => <EvidenceSnippet key={index} evidence={evidence} />)}
      {item.assumptions.length > 0 && <div><strong>Assumptions</strong><ul>{item.assumptions.map((text, index) => <li key={index}>{text}</li>)}</ul></div>}
      <p className="muted">{item.limitations}</p>
    </div>
  </details>;
}
