import json
import re

from ..schemas.hiring_report import ReportEnvelope
from .evidence_validation_service import ACTION_TEXT

SECTIONS = {
    "requirement_health": "A. Requirement Health Check", "role": "B. Recommended Role Definition",
    "candidate": "C. Candidate Target", "sourcing": "D. Discovery and Sourcing Plan",
    "selection": "E. Selection and Evaluation Plan", "compensation": "F. Compensation View",
}


def scalar(value):
    if value is None:
        return "Unavailable"
    if isinstance(value, bool):
        return "Yes" if value else "No"
    text = str(value).replace("\r", "").replace("\n", " ")
    return re.sub(r'([\\`*_{}\[\]<>#])', r'\\\1', text)


def render(value, depth=0):
    indent = "  " * depth
    if isinstance(value, dict):
        for key, item in value.items():
            label = key.replace("_", " ").capitalize()
            if key == "query":
                # Validated Boolean syntax contains no backticks.
                yield f"{indent}- **{label}** `{item}`"
            elif isinstance(item, (dict, list)):
                yield f"{indent}- **{label}**"
                yield from render(item, depth + 1)
            else:
                yield f"{indent}- **{label}** {scalar(item)}"
    elif isinstance(value, list):
        if not value:
            yield f"{indent}- None recorded"
        for item in value:
            if isinstance(item, dict):
                yield f"{indent}- {scalar(next(iter(item.values())))}"
                yield from render(item, depth + 1)
            else:
                yield f"{indent}- {scalar(item)}"


def export_report(envelope: ReportEnvelope, format_name: str):
    body = envelope.model_dump(mode="json")
    if format_name == "json":
        return json.dumps(body, indent=2, ensure_ascii=False), "application/json", "json"
    lines = ["# HiringLens AI — Hiring Intelligence Report", "", *render({
        "model": body["model"], "mode": body["mode"], "generated at": body["generated_at"], "generation intent": body["intent"],
    })]
    for title, value in (
        ("Original hiring request", body["hiring_request"]),
        ("Clarification answers", body["answers"]),
        ("Recorded assumptions", body["assumptions"]),
    ):
        lines.extend(["", f"## {title}", "", *render(value)])
    lines.extend(["", "## Executive summary", "", scalar(envelope.report.executive_summary)])
    lines.extend(["", "## Interview rounds", ""])
    if envelope.interview_roadmap:
        for number, stage in enumerate(body["interview_roadmap"], 1):
            title = scalar(stage.pop("title"))
            stage["recommendation_type"] = "AI recommendation"
            lines.extend(["", f"### **Round {number}** — {title}", "", *render(stage)])
    else:
        lines.extend(f"{number}. **Round {number}** — {scalar(round_name)}"
                     for number, round_name in enumerate(envelope.report.selection.interview_rounds, 1))
    if research := envelope.occupation_research:
        lines.extend(["", "## Occupation research", "", f"### {scalar(research.title)}", "", scalar(research.description), "",
                      *render(research.skills), "", f"[European Commission · ESCO]({research.source_url})"])
    for key, label in SECTIONS.items():
        lines.extend(["", f"## {label}", ""])
        if key == "sourcing":
            lines.extend([envelope.sourcing_notice, ""])
        section = body["report"][key]
        if key == "selection":
            section.pop("interview_rounds", None)
        if key == "role" and envelope.interview_roadmap:
            section["interview_stages"] = [stage.title for stage in envelope.interview_roadmap]
        lines.extend(render(section))
    if market := envelope.market_intelligence:
        lines.extend(["", "## Market intelligence", "", *render({
            "status": market.status, "scope": body["market_intelligence"]["scope"], "job source": market.job_status,
            "web research": market.research_status, "salary estimate source": market.estimate_status,
            "interview research": market.interview_status, "salary studies": market.salary_study_status,
            "comparable jobs": market.comparable_jobs, "comparable salary disclosures": market.comparable_salary_count,
            "skills": body["market_intelligence"]["skills"], "employers": body["market_intelligence"]["employers"],
            "observed salary ranges": body["market_intelligence"]["salary_ranges"], "notes": market.notes,
        })])
        if market.recommendations:
            lines.extend(["", "### Evidence-grounded recommendations", ""])
            lines.extend(f"- {ACTION_TEXT[item.action]} ({', '.join(item.evidence_ids)})" for item in market.recommendations)
        for record in market.evidence:
            lines.extend(["", f"### {scalar(record.title)} ({record.id})", "", scalar(record.excerpt), "", *render({
                "provider": record.provider, "quality": record.quality, "retrieved at": record.retrieved_at.isoformat(),
                "published or updated at": record.published_at.isoformat() if record.published_at else None,
                "research use": record.research_use, "experience scope": record.experience_scope,
                **({"employment type": record.employment_type or "Unconfirmed"} if record.kind == "job_posting" else {}),
                **({"annualized pay": record.salary.model_dump(mode="json")} if record.salary else {}),
            })])
            if record.source_url:
                lines.append(f"[Original source](<{record.source_url}>)")
    lines.extend(["", "## Verification limitations", "", *render(envelope.verification_limitations), "", envelope.disclaimer])
    return "\n".join(lines) + "\n", "text/markdown", "md"

