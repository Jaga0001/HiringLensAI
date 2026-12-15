import { ArrowLeft, ArrowRight, ArrowUpRight, Banknote, BriefcaseBusiness, ChartNoAxesColumn, ChevronRight, ClipboardCheck,
  ChevronDown, Download, FileText, Globe2, LayoutGrid, LibraryBig, ListChecks, Network, Plus, Search, Users, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Failure } from "../../components/feedback";
import { Why } from "../../components/evidence";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Sheet, SheetContent, SheetTitle } from "../../components/ui/sheet";
import { api, saveReportFile } from "../../services/api";
import type { ReportEnvelope } from "../../types/hiring";
import { ArchetypeArt, CompletenessChart, CompensationChart, InterviewProcess, ScorecardChart, requirementCounts } from "./dashboard-visuals";
import { Confirmed, Decisions, Fields, Query, RecordedInputs, ResearchDetails, SectionDetails, sectionNames, type Section } from "./report-details";
import { MarketEmployers, MarketEvidenceDetails, MarketPay, MarketSkills, MarketStats } from "./market-dashboard";
import { InterviewRoadmap } from "./interview-roadmap";
import "./dashboard.css";

type View = "overview" | Section;
type CountKey = ReturnType<typeof requirementCounts>[number]["key"];
type Detail = View | CountKey | "research" | "inputs" | "interview" | "pay" | "market";
type ExportFormat = "pdf" | "json" | "markdown";

const viewNames = { overview: "Overview", ...sectionNames };
const viewIcons: Record<View, LucideIcon> = {
  overview: LayoutGrid, health: ClipboardCheck, role: BriefcaseBusiness, candidate: Users,
  sourcing: Search, selection: ListChecks, compensation: Banknote,
};
const views = Object.keys(viewNames) as View[];
const printableSections = Object.keys(sectionNames) as Section[];

function ReportCard({ title, icon: Icon, children, className = "", interactiveContent = false, open }: {
  title: string; icon: LucideIcon; children: ReactNode; className?: string; interactiveContent?: boolean;
  open: (trigger: HTMLButtonElement) => void;
}) {
  const action = <button className={interactiveContent ? "dash-card-detail" : "dash-card-hit"}
    type="button" aria-label={`View ${title} details`} aria-haspopup="dialog" onClick={event => open(event.currentTarget)}>
    {interactiveContent && <>Details <ArrowUpRight size={15} aria-hidden="true" /></>}
  </button>;
  return <Card className={`dash-tile ${className}`}>
    <CardHeader><span className="dash-tile-icon"><Icon size={15} aria-hidden="true" /></span><CardTitle>{title}</CardTitle>
      {interactiveContent ? action : <ArrowUpRight className="dash-tile-arrow" size={15} aria-hidden="true" />}</CardHeader>
    <CardContent>{children}</CardContent>
    {!interactiveContent && action}
  </Card>;
}

function PreviewList({ items, limit = 4 }: { items: string[]; limit?: number }) {
  return items.length ? <ul className="dash-preview-list">{items.slice(0, limit).map((item, index) => <li key={index}>{item}</li>)}</ul>
    : <p className="dash-muted">None recorded</p>;
}

function RoleMeta({ items }: { items: string[] }) {
  return <ul className="dash-tags">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
}

export function ReportPanel({ envelope, back, reset }: { envelope: ReportEnvelope; back: () => void; reset: () => void }) {
  const [view, setView] = useState<View>("overview");
  const [detail, setDetail] = useState<Detail>();
  const [selectedRound, setSelectedRound] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<unknown>();
  const [recentFormat, setRecentFormat] = useState<ExportFormat>();
  const [exportMessage, setExportMessage] = useState("");
  const exportMenu = useRef<HTMLDetailsElement>(null);
  const main = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const navigated = useRef(false);
  const focusView = useRef(false);
  const { report } = envelope;
  const health = report.requirement_health;
  const { role, candidate, sourcing, selection, compensation } = report;
  const counts = requirementCounts(health);
  const research = envelope.occupation_research;
  const market = envelope.market_intelligence;
  const marketWarning = compensation.budget_comparison;
  const budgetWarning = /^Budget (above|below)/.test(marketWarning ?? "");
  const roadmap = envelope.interview_roadmap;
  const roleMeta = [role.seniority, role.employment_type, role.work_location];
  const clarifiedGoal = envelope.answers.find(answer => answer.question_id === "business_outcome" && answer.status === "answered")?.answer;
  const nextStep = health.readiness_recommendation.recommendation;
  const overviewSummary = report.executive_summary.replace(nextStep, "").replace(/\s{2,}/g, " ").trim() || role.business_outcome;

  useEffect(() => {
    if (navigated.current) {
      main.current?.scrollTo({ top: 0 });
      if (focusView.current) heading.current?.focus({ preventScroll: true });
    }
  }, [view]);

  useEffect(() => {
    let closed: HTMLDetailsElement[] = [];
    const open = () => {
      closed = Array.from(document.querySelectorAll(".dash-print details:not([open])"));
      closed.forEach(item => { item.open = true; });
    };
    const restore = () => { closed.forEach(item => { item.open = false; }); };
    window.addEventListener("beforeprint", open);
    window.addEventListener("afterprint", restore);
    return () => {
      window.removeEventListener("beforeprint", open);
      window.removeEventListener("afterprint", restore);
    };
  }, []);

  function open(target: Detail, button: HTMLButtonElement) {
    trigger.current = button;
    if (target === "interview") setSelectedRound(0);
    setDetail(target);
  }

  function openRound(index: number, button: HTMLButtonElement) {
    trigger.current = button;
    setSelectedRound(index);
    setDetail(roadmap ? "interview" : "selection");
  }

  async function download(format: ExportFormat) {
    if (exporting) return;
    if (exportMenu.current?.open) {
      exportMenu.current.querySelector("summary")?.focus();
      exportMenu.current.open = false;
    }
    setExporting(true);
    setError(undefined);
    setExportMessage("");
    setRecentFormat(format);
    try {
      if (format === "pdf") {
        const [validated, { createExecutivePdf }] = await Promise.all([api.validatedExport(envelope), import("./executive-pdf")]);
        const { blob, filename } = await createExecutivePdf(validated);
        saveReportFile(blob, filename);
        if (filename.includes("detailed")) setExportMessage("Downloaded the detailed PDF to keep the longer report readable.");
      } else {
        await api.export(envelope, format);
      }
    } catch (issue) {
      setError(issue);
    } finally {
      setExporting(false);
    }
  }

  function navigate(target: View, moveFocus = true) {
    navigated.current = true;
    focusView.current = moveFocus;
    setView(target);
  }

  const card = (title: string, icon: LucideIcon, target: Detail, children: ReactNode, className?: string, interactiveContent?: boolean) =>
    <ReportCard title={title} icon={icon} open={button => open(target, button)} className={className} interactiveContent={interactiveContent}>{children}</ReportCard>;

  const metrics = <div className="dash-metrics grid grid-cols-2 gap-3 sm:grid-cols-4">
    {counts.map(item => <Card className="dash-metric" key={item.key}>
      <div className="dash-metric-label"><span className="dash-dot" style={{ backgroundColor: item.color }} />{item.name}</div>
      <strong>{item.value}</strong><ChevronRight className="dash-metric-arrow" size={15} aria-hidden="true" />
      <button type="button" className="dash-card-hit" aria-haspopup="dialog" aria-label={`View ${item.name.toLowerCase()} requirements`} onClick={event => open(item.key, event.currentTarget)} />
    </Card>)}
  </div>;

  const completeness = <CompletenessChart counts={counts} />;
  const scorecard = <ScorecardChart rows={selection.scorecard} />;
  const roundNames = roadmap?.map(item => item.title) ?? selection.interview_rounds;
  const rounds = <><InterviewProcess rounds={roundNames} roadmap={roadmap} compact onSelectRound={roadmap ? openRound : undefined} />
    {roundNames.length > 3 && <p className="dash-muted">Showing 3 of {roundNames.length} rounds</p>}</>;
  const budget = <CompensationChart range={compensation.range} details={compensation.budget_details} />;
  const payComparison = { budget: compensation.range, budgetDetails: compensation.budget_details };
  let content: ReactNode;

  switch (view) {
    case "overview":
      content = <>{metrics}<div className="dash-bento dash-overview grid grid-cols-12 gap-3.5">
        {card("Executive summary", FileText, "overview", <>
          <p className="dash-summary-text dash-clamp-3">{overviewSummary}</p>
          <div className="dash-next"><strong>Recommended next step</strong><p className="dash-clamp-2">{nextStep}</p></div>
        </>, "dash-span-7")}
        {card("Requirement completeness", ClipboardCheck, "health", completeness, "dash-span-5")}
        {card("Interview scorecard", ChartNoAxesColumn, "selection", scorecard, "dash-span-5")}
        {card("Interview rounds", ListChecks, roadmap ? "interview" : "selection", rounds, "dash-span-4", Boolean(roadmap))}
        {card("Compensation", Banknote, "compensation", budget, "dash-span-3")}
      </div>{budgetWarning && <p className="alert alert-amber" role="status">{marketWarning}</p>}</>;
      break;
    case "health":
      content = <>{metrics}<div className="dash-bento grid grid-cols-12 gap-3.5">
        {card("Requirement completeness", ClipboardCheck, "health", completeness, "dash-span-5")}
        {card("Recommended next step", ArrowRight, "health", <p className="dash-clamp-4">{health.readiness_recommendation.recommendation}</p>, "dash-span-7")}
        {card("Open questions", FileText, "health", <PreviewList items={health.unanswered_questions.map(item => item.question)} />, "dash-span-6")}
        {card("Risks and assumptions", LibraryBig, "health", <>
          <div className="dash-mini-stats"><span><strong>{health.remaining_risks.length}</strong> risks</span><span><strong>{health.unconfirmed_assumptions.length}</strong> unconfirmed</span></div>
          <PreviewList items={health.remaining_risks.map(item => item.item)} limit={2} />
        </>, "dash-span-6")}
      </div></>;
      break;
    case "role":
      content = <div className="dash-bento grid grid-cols-12 gap-3.5">
        {card("Recommended role", BriefcaseBusiness, "role", <><h3 className="dash-role-name">{role.title}</h3><RoleMeta items={roleMeta} />
          <p className="dash-clamp-4">{role.summary}</p></>, "dash-span-7")}
        {card("Core skills", ListChecks, "role", <PreviewList items={role.must_have_skills} />, "dash-span-5")}
        {card("First 90 days", ClipboardCheck, "role", <dl className="dash-milestones">
          {Object.entries(role.success_measures).map(([day, description]) => <div key={day}><dt>{day.replace("day_", "Day ")}</dt><dd className="dash-clamp-2">{description}</dd></div>)}
        </dl>, "dash-span-7")}
        {card("Occupation research", Globe2, "research", research ? <><strong className="capitalize">{research.title}</strong>
          <p className="dash-clamp-3">{research.description}</p><p className="dash-muted">European Commission · ESCO</p></> : <ResearchDetails envelope={envelope} />, "dash-span-5")}
        {market && card("Skills in comparable postings", ChartNoAxesColumn, "market", <MarketSkills market={market} />, "market-full")}
      </div>;
      break;
    case "candidate":
      content = <div className="dash-bento grid grid-cols-12 gap-3.5">
        {card("Ideal profile", Users, "candidate", <><ArchetypeArt /><p className="dash-clamp-4">{candidate.ideal_profile}</p></>, "dash-span-6")}
        {card("Minimum viable profile", Users, "candidate", <><ArchetypeArt adjacent /><p className="dash-clamp-4">{candidate.minimum_viable_profile}</p></>, "dash-span-6")}
        {card("Adjacent titles", Network, "candidate", <PreviewList items={candidate.adjacent_titles} />, "dash-span-6")}
        {card("Transferable skills", ListChecks, "candidate", <PreviewList items={candidate.transferable_skills} />, "dash-span-6")}
      </div>;
      break;
    case "sourcing":
      content = <div className="dash-bento grid grid-cols-12 gap-3.5">
        {card("Boolean searches", Search, "sourcing", <div className="grid gap-2">
          {sourcing.search_strings.slice(0, 3).map((query, index) => <Query key={index} {...query} />)}
        </div>, "dash-span-7", true)}
        {card("Sourcing channels", Network, "sourcing", <><ul className="dash-channel-list">
          {sourcing.sourcing_channels.slice(0, 5).map((item, index) => {
            const Icon = /linkedin/i.test(item) ? BriefcaseBusiness : /referral/i.test(item) ? Users : /communit/i.test(item) ? Network : Globe2;
            return <li key={index}><Icon size={16} aria-hidden="true" /><span>{item}</span></li>;
          })}
        </ul><p className="dash-muted">{envelope.sourcing_notice}</p></>, "dash-span-5")}
        {market && card("Observed employer distribution", Users, "market", <MarketEmployers market={market} />, "dash-span-7")}
        {market && card("Research coverage", Globe2, "market", <MarketStats market={market} />, "dash-span-5")}
      </div>;
      break;
    case "selection":
      content = <div className="dash-bento grid grid-cols-12 gap-3.5">
        {card("Interview scorecard", ChartNoAxesColumn, "selection", <>{scorecard}<p className="dash-muted">{selection.scorecard.reduce((sum, row) => sum + row.weight, 0)}% total weight</p></>, "dash-span-7")}
        {card("Interview rounds", ListChecks, roadmap ? "interview" : "selection", <InterviewProcess rounds={roundNames} roadmap={roadmap} onSelectRound={roadmap ? openRound : undefined} />, "dash-span-5", Boolean(roadmap))}
        {card("Technical assessment", ClipboardCheck, "selection", <><p className="dash-clamp-3">{selection.technical_assessment.brief}</p>
          <PreviewList items={selection.technical_assessment.deliverables} limit={2} /></>, "dash-span-7")}
        {card("Screening criteria", Search, "selection", <PreviewList items={selection.resume_screening.map(item => item.criterion)} limit={3} />, "dash-span-5")}
      </div>;
      break;
    case "compensation":
      content = <div className="dash-bento grid grid-cols-12 gap-3.5">
        {card("Compensation range", Banknote, "compensation", budget, "dash-span-7")}
        {card("Market positioning", Globe2, "compensation", <><p className="dash-clamp-4">{compensation.market_positioning}</p>
          <RoleMeta items={[compensation.geography, compensation.seniority, compensation.employment_type]} /></>, "dash-span-5")}
        {card("Compensation factors", ListChecks, "compensation", <div className="grid gap-4 sm:grid-cols-2">
          <div><strong>Increase factors</strong><PreviewList items={compensation.increase_factors} limit={3} /></div>
          <div><strong>Decrease factors</strong><PreviewList items={compensation.decrease_factors} limit={3} /></div>
        </div>, "dash-span-7")}
        {card("Data needed", ClipboardCheck, "compensation", <PreviewList items={compensation.data_needed} limit={3} />, "dash-span-5")}
        {market && card("Market pay comparison", Banknote, "pay", <>
          {marketWarning && <p className={budgetWarning ? "alert alert-amber" : "dash-muted"}>{marketWarning}</p>}
          <MarketPay market={market} {...payComparison} compact />
        </>, "market-full")}
      </div>;
      break;
  }

  const matchingCount = counts.find(item => item.key === detail);
  let title = matchingCount ? `${matchingCount.name} requirements` : "Report details";
  let details: ReactNode;
  if (detail === "overview") {
    title = "Executive summary";
    details = <><h3>{role.title}</h3><p>{report.executive_summary}</p><Fields data={{
      ...(clarifiedGoal ? { goal_you_clarified: clarifiedGoal } : {}), business_outcome: role.business_outcome,
      seniority: role.seniority, employment_type: role.employment_type, work_location: role.work_location,
    }} /><Why item={health.readiness_recommendation} /></>;
  } else if (detail === "inputs") {
    title = "Inputs and limitations";
    details = <RecordedInputs envelope={envelope} />;
  } else if (detail === "research") {
    title = "Occupation research";
    details = <ResearchDetails envelope={envelope} />;
  } else if (detail === "market" && market) {
    title = "External research evidence";
    details = <MarketEvidenceDetails market={market} />;
  } else if (detail === "interview") {
    title = "Interview roadmap";
    details = roadmap && <InterviewRoadmap rounds={roadmap} evidence={market?.evidence ?? []} selectedRound={selectedRound} onSelectRound={setSelectedRound} />;
  } else if (detail === "pay") {
    title = "Compensation intelligence";
    details = market && <><MarketPay market={market} {...payComparison} />
      <SectionDetails section="compensation" envelope={envelope} />
      <MarketEvidenceDetails market={market} /></>;
  } else if (detail === "confirmed") details = <Confirmed facts={health.confirmed_requirements} />;
  else if (detail === "missing") details = <Decisions items={health.remaining_unknowns} />;
  else if (detail === "ambiguous") details = <Decisions items={health.ambiguities} />;
  else if (detail === "contradictory") details = <Decisions items={health.contradictions} />;
  else if (detail && detail !== "market") {
    title = sectionNames[detail];
    details = <SectionDetails section={detail} envelope={envelope} />;
  }

  return <div className="dashboard-theme dashboard-root">
    <a className="skip-link" href="#dashboard-content">Skip to report content</a>
    <div className="dash-shell flex min-h-0 flex-col md:flex-row">
      <aside className="dash-sidebar flex min-w-0 flex-col">
        <a href="./" className="dash-brand"><span><BriefcaseBusiness size={19} aria-hidden="true" /></span><strong>HiringLens AI</strong></a>
        <nav className="dash-nav" aria-label="Report views">
          {views.map(item => {
            const Icon = viewIcons[item];
            return <button type="button" key={item} aria-current={item === view ? "page" : undefined} onClick={() => navigate(item)}>
              <Icon size={17} aria-hidden="true" /><span>{viewNames[item]}</span>
            </button>;
          })}
        </nav>
        <label className="dash-section-picker">
          <span>Report section</span>
          <select className="control" value={view} onChange={event => navigate(event.currentTarget.value as View, false)}>
            {views.map(item => <option key={item} value={item}>{viewNames[item]}</option>)}
          </select>
        </label>
        <div className="dash-side-footer">
          <button type="button" onClick={event => open("inputs", event.currentTarget)} aria-haspopup="dialog"><LibraryBig size={16} /> Inputs and limitations</button>
          <button type="button" onClick={back}><ArrowLeft size={16} /> Edit clarifications</button>
        </div>
      </aside>
      <div className="dash-workspace flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="dash-topbar flex flex-wrap items-center justify-between gap-2">
          <div className="dash-breadcrumb flex items-center gap-2"><span>Workspace</span><ChevronRight size={13} aria-hidden="true" /><strong>Hiring report</strong></div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`dash-mode${envelope.mode === "demo" ? " dash-mode-demo" : ""}`}><i />{envelope.mode === "demo" ? "Demo mode" : "Live mode"}</span>
            <Button variant="ghost" onClick={reset}><Plus size={15} /> New analysis</Button>
            <details className="dash-export" ref={exportMenu} onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }} onKeyDown={event => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.preventDefault();
                event.currentTarget.querySelector("summary")?.focus();
                event.currentTarget.open = false;
              }
            }}>
              <summary className="button button-outline"><Download size={15} aria-hidden="true" /> Export report <ChevronDown size={14} aria-hidden="true" /></summary>
              <div className="dash-export-options" aria-label="Report export formats">
                <button type="button" disabled={exporting} onClick={() => void download("pdf")}>Executive PDF</button>
                <button type="button" disabled={exporting} onClick={() => void download("json")}>Complete JSON</button>
                <button type="button" disabled={exporting} onClick={() => void download("markdown")}>Detailed Markdown</button>
              </div>
            </details>
          </div>
        </header>
        <main ref={main} className="dash-scroll min-h-0 flex-1" id="dashboard-content" tabIndex={-1}>
          <div className="dash-interior">
            <div role="status" className={exporting || exportMessage ? "dash-export-status" : "sr-only"}>
              {exporting ? "Preparing report download…" : exportMessage}
            </div>
            <Failure error={error} retry={recentFormat ? () => void download(recentFormat) : undefined} />
            <div className="dash-page-heading">
              <div><h1 ref={heading} tabIndex={-1}>{viewNames[view]}</h1><p>{role.title}</p></div>
              {view === "overview" && <span className="dash-date">Generated {new Date(envelope.generated_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>}
            </div>
            {content}
            <p className="dash-disclaimer">{envelope.disclaimer}</p>
          </div>
        </main>
      </div>
    </div>
    <Sheet open={Boolean(detail)} onOpenChange={shown => { if (!shown) setDetail(undefined); }}>
      <SheetContent aria-describedby={undefined} onCloseAutoFocus={event => {
        event.preventDefault();
        if (trigger.current?.isConnected && trigger.current.getClientRects().length) trigger.current.focus();
        else heading.current?.focus();
      }}>
        <header className="dash-sheet-header"><SheetTitle>{title}</SheetTitle></header>
        <div className="dash-sheet-body">{details}</div>
      </SheetContent>
    </Sheet>
    <article className="dash-print">
      <h1>Hiring intelligence report</h1><h2>Executive summary</h2><p>{report.executive_summary}</p>
      {printableSections.map(section => <section key={section}><h2>{sectionNames[section]}</h2><SectionDetails section={section} envelope={envelope} printing /></section>)}
      {market && <section><h2>External research and sources</h2><MarketPay market={market} {...payComparison} printing /><MarketEvidenceDetails market={market} printing /></section>}
      <section><h2>Inputs and limitations</h2><RecordedInputs envelope={envelope} /></section>
    </article>
  </div>;
}
