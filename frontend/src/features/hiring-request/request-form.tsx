import { ArrowRight, BriefcaseBusiness, Building2, Check, ChevronRight, CircleHelp, ClipboardList, FileText, LoaderCircle,
  MapPin, Plus, ScanSearch, Sparkles, Target, TriangleAlert, TrendingUp, Wallet, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input, Textarea } from "../../components/ui/primitives";
import type { Example, HiringRequest } from "../../types/hiring";
import { contextFields, contextFromRequest, contextLabels, hasBudget, toHiringRequest, type ContextField, type RequestContext } from "./request-context";

const contextIcons = { location: MapPin, budget: Wallet, seniority: TrendingUp, industry: Building2, employment: BriefcaseBusiness, objective: Target };
const examplesOrder = [
  { id: "vague", title: "Vague hiring requirement", icon: FileText },
  { id: "detailed", title: "Detailed hiring requirement", icon: ClipboardList },
  { id: "contradictory", title: "Contradictory hiring requirement", icon: TriangleAlert },
] as const;

function AssistantArt() {
  return <svg className="request-assistant-art" viewBox="0 0 360 118" fill="none" aria-hidden="true">
    <defs><pattern id="brief-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" stroke="#dedcf9" /></pattern></defs>
    <rect width="360" height="118" rx="10" fill="#f3f2ff" />
    <rect width="360" height="118" rx="10" fill="url(#brief-grid)" />
    <path d="M22 60h38m240 0h38M111 60h27m84 0h27" stroke="#aca6ef" strokeWidth="1.5" strokeDasharray="3 4" />
    <rect x="58" y="39" width="54" height="42" rx="9" fill="#fff" stroke="#cec9f6" />
    <circle cx="77" cy="55" r="5" stroke="#6559d9" strokeWidth="1.5" />
    <path d="M69 69c1-5 4-8 8-8s7 3 8 8m8-15h10m-10 8h8" stroke="#6559d9" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="136" y="20" width="88" height="78" rx="13" fill="#4f46e5" />
    <rect x="160" y="34" width="41" height="49" rx="5" stroke="#c9c5ff" strokeWidth="1.5" />
    <path d="M170 48h21m-21 9h14m-14 9h8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="196" cy="74" r="11" fill="#fff" />
    <path d="m192 74 3 3 5-6" stroke="#4f46e5" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="248" y="39" width="54" height="42" rx="9" fill="#fff" stroke="#cec9f6" />
    <path d="M259 67l7-8 6 3 8-10 9 2m-30 17h31" stroke="#6559d9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="22" cy="60" r="3" fill="#8c81ef" /><circle cx="338" cy="60" r="3" fill="#8c81ef" />
  </svg>;
}

function AssistantCard() {
  const capabilities = [
    { icon: ScanSearch, title: "Find missing information", detail: "See which details are needed to define the role." },
    { icon: Target, title: "Challenge assumptions", detail: "Surface expectations that may conflict with the brief." },
    { icon: CircleHelp, title: "Ask targeted questions", detail: "Clarify the decisions that change the hiring plan." },
    { icon: ClipboardList, title: "Build a recruitment strategy", detail: "Create a role, sourcing plan, and interview rounds." },
  ];
  return <Card className="request-assistant request-span-4" aria-labelledby="assistant-title">
    <div className="request-assistant-heading"><span><Sparkles size={17} aria-hidden="true" /></span><h2 id="assistant-title">AI assistant</h2></div>
    <AssistantArt />
    <ul className="request-capabilities">{capabilities.map(({ icon: Icon, title, detail }) => <li key={title}>
      <Icon size={16} aria-hidden="true" /><div><strong>{title}</strong><p>{detail}</p></div>
    </li>)}</ul>
  </Card>;
}

export function RequestForm({ current, examples, onChange, onAnalyze, onReset, busy, feedback }: {
  current?: HiringRequest; examples: Example[]; onChange: () => void; onAnalyze: (input: HiringRequest) => void;
  onReset: () => void; busy: boolean; feedback?: ReactNode;
}) {
  const [brief, setBrief] = useState(current?.request ?? "");
  const [values, setValues] = useState<RequestContext>(() => contextFromRequest(current));
  const [open, setOpen] = useState<ContextField>();
  const [error, setError] = useState<{ field: "request" | ContextField; message: string }>();
  const input = useRef<HTMLTextAreaElement>(null);
  const activeContext = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = input.current;
    if (!element) return;
    function resize() {
      if (!element) return;
      element.style.height = "auto";
      element.style.height = `${element.scrollHeight + 2}px`;
    }
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [brief]);

  useEffect(() => {
    if (open) activeContext.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();
  }, [open]);

  function editBrief(value: string) {
    setBrief(value);
    setError(undefined);
    onChange();
  }

  function editContext<Key extends keyof RequestContext>(key: Key, value: RequestContext[Key]) {
    setValues(previous => ({ ...previous, [key]: value }));
    setError(undefined);
    onChange();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const request = brief.trim();
    if (request.length < 20 || request.length > 4000) {
      setError({ field: "request", message: request.length < 20 ? "Describe the role in at least 20 characters." : "Use 4,000 characters or fewer." });
      input.current?.focus();
      return;
    }
    const payload = toHiringRequest(request, values, current?.urgency);
    if ("message" in payload) {
      setError(payload);
      setOpen(payload.field);
      if (open === payload.field) activeContext.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();
      return;
    }
    setError(undefined);
    onAnalyze(payload);
  }

  const requestError = error?.field === "request";
  const contextError = error?.field === open ? error?.message : undefined;
  const currency = values.currency;
  const filled = (field: ContextField) => field === "budget" ? hasBudget(values) : Boolean(values[field].trim());
  function contextInput() {
    switch (open) {
      case "budget": return <div className="request-budget-grid">
        <label>Minimum<Input type="number" inputMode="decimal" value={values.minimum} onChange={event => editContext("minimum", event.target.value)} /></label>
        <label>Maximum<Input type="number" inputMode="decimal" value={values.maximum} onChange={event => editContext("maximum", event.target.value)} /></label>
        <label>Currency<Input maxLength={3} placeholder="USD" value={currency} onChange={event => editContext("currency", event.target.value.toUpperCase())} /></label>
        <label>Pay period<select className="control" value={values.period} onChange={event => editContext("period", event.target.value as RequestContext["period"])}>
          <option value="annual">Annual</option><option value="monthly">Monthly</option><option value="hourly">Hourly</option>
        </select></label>
      </div>;
      case "employment": return <label>Employment type<select className="control" value={values.employment} onChange={event => editContext("employment", event.target.value as RequestContext["employment"])}>
        <option value="">Select employment type</option><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Temporary</option>
      </select></label>;
      case "objective": return <label>Business objective<Textarea rows={2} maxLength={1500} placeholder="What outcome should this hire achieve?" value={values.objective}
        onChange={event => editContext("objective", event.target.value)} /></label>;
      case "location":
      case "seniority":
      case "industry": return <label>{contextLabels[open]}<Input maxLength={240} value={values[open]}
        placeholder={{ location: "e.g. Bengaluru, hybrid", seniority: "e.g. Senior individual contributor", industry: "e.g. Financial services" }[open]}
        onChange={event => editContext(open, event.target.value)} /></label>;
    }
  }

  return <form className="request-form flex min-h-0 flex-1 flex-col" onSubmit={submit} noValidate aria-busy={busy}>
    <div className="request-scroll min-h-0 flex-1">
      <div className="request-interior">
        {feedback}
        <fieldset className="request-fieldset" disabled={busy}>
          <div className="request-bento grid grid-cols-12 gap-3.5">
            <Card className="request-brief-card request-span-8" aria-labelledby="request-title">
              <h1 id="request-title" tabIndex={-1}>What are you hiring for?</h1>
              <p className="request-muted" id="request-hint">Describe the role, what it will own, and any constraints you already know.</p>
              <Textarea ref={input} id="request" className="request-brief" rows={4} maxLength={4000}
                placeholder="For example, we need a senior data engineer to own our reporting pipelines and improve data reliability."
                value={brief} required aria-labelledby="request-title" aria-invalid={requestError}
                aria-describedby={`request-hint request-count${requestError ? " request-error" : ""}`}
                onChange={event => editBrief(event.target.value)} onKeyDown={event => {
                  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }} />
              <div className="request-input-meta flex items-center justify-between gap-2">
                <small id="request-count">{brief.length.toLocaleString()} / 4,000 characters</small>
                <Button variant="ghost" disabled={!brief} onClick={() => { editBrief(""); input.current?.focus(); }}><X size={14} /> Clear brief</Button>
              </div>
              {requestError && <p className="request-error" id="request-error" role="alert">{error.message}</p>}
              <div className="request-context">
                <h2>Additional context <span>Optional</span></h2>
                <div className="request-chips flex flex-wrap gap-2">
                  {contextFields.map(field => {
                    const Icon = contextIcons[field];
                    const active = field === open;
                    const hasValue = filled(field);
                    return <button key={field} type="button" aria-expanded={active} aria-controls={active ? "request-context-input" : undefined}
                      aria-label={hasValue ? `${contextLabels[field]}, added` : contextLabels[field]} data-filled={hasValue}
                      onClick={() => setOpen(active ? undefined : field)}><Icon size={14} aria-hidden="true" />{contextLabels[field]}
                      {hasValue ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                    </button>;
                  })}
                </div>
                {open && <div ref={activeContext} className="request-context-input" id="request-context-input" role="group" aria-label={`${contextLabels[open]} context`}>
                  {contextInput()}{contextError && <p className="request-error" role="alert">{contextError}</p>}
                </div>}
              </div>
            </Card>
            <AssistantCard />
          </div>
          {examples.length > 0 && <section className="request-examples" aria-labelledby="examples-title">
            <h2 id="examples-title">Start with an example</h2>
            <div className="grid grid-cols-12 gap-3.5">
              {examplesOrder.map(({ id, title, icon: Icon }) => {
                const example = examples.find(item => item.id === id);
                return example && <button key={id} className="request-example request-span-4" type="button" aria-label={title}
                  onClick={() => { editBrief(example.hiring_request.request); input.current?.focus(); }}>
                  <Icon size={16} aria-hidden="true" /><span><strong>{title}</strong><small>{example.description}</small></span><ChevronRight size={15} aria-hidden="true" />
                </button>;
              })}
            </div>
          </section>}
        </fieldset>
      </div>
    </div>
    <footer className="request-footer">
      <span className="request-shortcut">{busy ? "" : "Ctrl / ⌘ + Enter"}</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" disabled={busy} onClick={onReset}>Reset</Button>
        <Button type="submit" disabled={busy}>{busy ? <><LoaderCircle className="motion-safe:animate-spin" size={16} /> Analyzing requirement…</> : <>Analyze requirement <ArrowRight size={16} /></>}</Button>
      </div>
      <span className="sr-only" role="status">{busy ? "Analyzing the hiring request." : ""}</span>
    </footer>
  </form>;
}
