import {
  BriefcaseBusiness, Check, ChevronDown, ClipboardCheck, FileChartColumn, FileText,
  MessagesSquare, Plus, Zap,
} from "lucide-react";
import { lazy, Suspense, useEffect, useReducer, useRef, useState } from "react";
import { Failure, Loading } from "../components/feedback";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/primitives";
import { ClarificationPanel } from "../features/clarification/clarification-panel";
import { HealthPanel } from "../features/health-check/health-panel";
import { RequestForm } from "../features/hiring-request/request-form";
import { api, ApiError } from "../services/api";
import type { Assumption, Example, HealthStatus, HiringRequest, Intent } from "../types/hiring";
import { emptyWorkflow, workflowReducer } from "../features/workflow-state";
import "../features/hiring-request/request-workspace.css";

const stages = [
  { label: "Hiring Request", icon: FileText },
  { label: "Health Check", icon: ClipboardCheck },
  { label: "Clarifications", icon: MessagesSquare },
  { label: "Intelligence Report", icon: FileChartColumn },
] as const;

const ReportPanel = lazy(() => import("../features/hiring-report/report-panel").then(module => ({ default: module.ReportPanel })));

export function Workspace() {
  const [stage, setStage] = useState(0);
  const [inReview, setInReview] = useState(false);
  const [{ input, analysis, answers, assumptions, report }, dispatch] = useReducer(workflowReducer, emptyWorkflow);
  const [status, setStatus] = useState<HealthStatus>();
  const [serviceError, setServiceError] = useState<unknown>(null);
  const [examples, setExamples] = useState<Example[]>([]);
  const [busy, setBusy] = useState<"analyze" | "report" | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [formKey, setFormKey] = useState(0);
  const [retry, setRetry] = useState<(() => void)>();
  const pending = useRef<AbortController | null>(null);
  const main = useRef<HTMLElement>(null);
  const visited = useRef(false);

  useEffect(() => {
    let mounted = true;
    void api.status().then(value => { if (mounted) setStatus(value); }).catch(issue => { if (mounted) setServiceError(issue); });
    void api.examples().then(value => { if (mounted) setExamples(value); }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  function reloadStatus() {
    setServiceError(null);
    void api.status().then(setStatus).catch(setServiceError);
    void api.examples().then(setExamples).catch(() => undefined);
  }

  useEffect(() => {
    if (visited.current) {
      window.scrollTo({ top: 0 });
      main.current?.querySelector(".request-scroll")?.scrollTo({ top: 0 });
      main.current?.querySelector("h1")?.focus({ preventScroll: true });
    }
  }, [stage, formKey]);

  function go(target: number) {
    visited.current = true;
    setError(null);
    if (target !== 2) setInReview(false);
    setStage(target);
  }

  function invalidateRequest() {
    dispatch({ type: "request-edited" }); setError(null);
  }

  function reset() {
    pending.current?.abort();
    pending.current = null;
    setBusy(null); dispatch({ type: "reset" }); go(0); setFormKey(key => key + 1);
  }

  async function run(kind: "analyze" | "report", work: (signal: AbortSignal) => Promise<void>) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(kind); setError(null);
    try {
      await work(controller.signal);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure);
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(null);
      }
    }
  }

  function analyze(value: HiringRequest) {
    if (pending.current) return;
    dispatch({ type: "request-submitted", input: value });
    setRetry(() => () => analyze(value));
    void run("analyze", async signal => {
      const result = await api.analyze(value, signal);
      if (signal.aborted) return;
      dispatch({ type: "analyzed", analysis: result });
      go(1);
    });
  }

  function generate(intent: Intent) {
    if (pending.current || !analysis || !input) return;
    setRetry(() => () => generate(intent));
    void run("report", async signal => {
      const result = await api.report({
        hiring_request: input, analysis_token: analysis.analysis_token, health_check: analysis.health_check,
        answers: answers.map(a => ({ ...a, answer: a.answer?.trim() || null })),
        assumptions: assumptions.map(a => ({ ...a, statement: a.statement.trim() })), intent,
      }, signal);
      if (signal.aborted) return;
      dispatch({ type: "report-generated", report: result }); go(3);
    });
  }

  function updateAnswer(id: string, value: string) {
    dispatch({ type: "answered", id, value }); setError(null);
  }
  function updateAssumption(id: string, patch: Partial<Assumption>) {
    dispatch({ type: "assumption-edited", id, patch }); setError(null);
  }

  const mode = report?.mode || analysis?.mode || status?.mode;
  const furthest = report ? 3 : analysis ? analysis.health_check.readiness === "blocked" ? 1 : Math.max(stage, 1) : 0;
  const canNavigate = (index: number) => index <= furthest && !busy;
  const reportRetry = error instanceof ApiError && error.code === "stale_analysis" && input ? () => analyze(input) : retry;
  if (stage === 3 && report) return <Suspense fallback={<main className="workspace focus-workspace"><Loading label="Opening the report dashboard…" /></main>}>
    <ReportPanel envelope={report} back={() => go(2)} reset={reset} />
  </Suspense>;

  const brand = <a className="brand" href="./" aria-label="Thinkbridge home">
        <span className="brand-mark"><BriefcaseBusiness size={18} aria-hidden="true" /></span>
        <span className="brand-wordmark">Thinkbridge <small>HiringLens AI</small></span>
    </a>;
  const navigation = <nav className="stepper" aria-label="Hiring workflow">
        <ol>
          {stages.map(({label, icon: Icon}, i) => <li key={label}>
            <button type="button" onClick={() => go(i)} aria-current={i === stage ? "step" : undefined}
              className={i === stage ? "step active" : i < stage ? "step done" : "step"} disabled={!canNavigate(i)}>
              <span className="step-icon" aria-hidden="true">{i < stage ? <Check size={16} strokeWidth={1.5} absoluteStrokeWidth /> : <Icon size={16} strokeWidth={1.5} absoluteStrokeWidth />}</span>
              <strong>{label}</strong>
            </button>
          </li>)}
        </ol>
      </nav>;
  const modeBadge = <Badge tone={mode === "demo" ? "amber" : mode === "live" ? "green" : "neutral"}>
    <span className="status-dot" />{mode ? (mode === "demo" ? "Demo mode" : "Live mode") : "Mode pending"}
  </Badge>;
  const feedback = <>
    <Failure error={serviceError} retry={reloadStatus} />
    {status?.configuration_error && stage === 0 && <div className="alert alert-amber" role="status"><Zap size={18} /><div><strong>{status.configuration_error}</strong><p>Check the backend environment before running an analysis.</p></div></div>}
    <Failure error={error} retry={reportRetry} />
  </>;

  if (stage < 2) return <div className="request-shell flex flex-col md:flex-row">
    <a className="skip-link" href="#workflow-content">Skip to workflow content</a>
    <aside className="request-sidebar" aria-label="Recruitment workflow">
      {brand}
      <span className="request-sidebar-label">Hiring workflow</span>
      {navigation}
    </aside>
    <div className="request-pane flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="request-topbar flex flex-wrap items-center justify-between gap-2">
        <div className="request-breadcrumb"><span>Workspace</span><strong>{stages[stage].label}</strong></div>
        <div className="top-actions">{modeBadge}
          {stage === 1 && <Button variant="outline" onClick={reset}><Plus size={15} /> New analysis</Button>}
        </div>
      </header>
      <main className="request-main flex min-h-0 min-w-0 flex-1 flex-col" id="workflow-content" ref={main} tabIndex={-1}>
        {stage === 0 ? <RequestForm key={formKey} current={input} examples={examples} onChange={invalidateRequest} onAnalyze={analyze}
          onReset={reset} busy={busy === "analyze"} feedback={feedback} /> : <div className="request-scroll min-h-0 flex-1">
          <div className="request-interior request-health-content">{feedback}
            {analysis && <HealthPanel health={analysis.health_check} back={() => go(0)} next={() => go(2)} />}
          </div>
        </div>}
      </main>
    </div>
  </div>;

  const reviewMode = stage === 2 && inReview && !busy;

  return <div className={reviewMode ? "workspace-shell review-shell" : "workspace-shell focused-shell"}>
    <a className="skip-link no-print" href="#workflow-content">Skip to workflow content</a>
    <div className="workspace-content">
      <header className="topbar no-print">
        <div className="topbar-inner">
          {brand}
          <div className="top-actions">
            {modeBadge}
            {analysis && <details className="flow-menu" key={stage}>
              <summary>Workflow <ChevronDown size={14} aria-hidden="true" /></summary>
              {navigation}
            </details>}
            <Button variant="ghost" onClick={reset}><Plus size={16} /> New analysis</Button>
          </div>
        </div>
      </header>
      <main className={reviewMode ? "review-main" : "workspace focus-workspace"} id="workflow-content" ref={main} tabIndex={-1}>
        {busy && <div className="work-grid"><div className="main-column stack">
          {feedback}
          <Loading label={busy === "analyze" ? "Analyzing the hiring request…" : "Researching the role and building the report…"} />
        </div></div>}
        {!reviewMode && !busy && feedback}
        <div className={reviewMode ? "review-host" : undefined} hidden={Boolean(busy)}>
          {stage === 2 && analysis && <ClarificationPanel health={analysis.health_check} answers={answers} assumptions={assumptions}
            onAnswer={updateAnswer} onAssumption={updateAssumption} back={() => go(1)} generate={generate}
            onModeChange={setInReview} busy={Boolean(busy)} feedback={reviewMode ? feedback : undefined} />}
        </div>
      </main>
    </div>
  </div>;
}

