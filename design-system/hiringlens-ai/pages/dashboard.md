# Report dashboard

Applies to the report and its sections. Inherit [shared tokens and behavior](../MASTER.md). All examples describe proposed UI behavior.

## Shell and content priority

Use a 224px desktop rail, 56px utility bar, and scrollable main region. Use `100dvh` and flexible height with `min-height: 0` for the scroll region. Keep the utility bar to the report breadcrumb, mode, New analysis, and Export. Keep Inputs and limitations and Edit clarifications as secondary rail actions. Use one visible page title. Name the current view and keep the role and report date adjacent where useful.

Use a 12-column Bento grid on desktop. On tablets and phones, preserve the reading order listed below. Bring the most decision-relevant card forward. Keep fixed card heights out of long text and unknown-data cases.

| View | Desktop arrangement and reading order |
| --- | --- |
| Overview | Four compact requirement counts. Executive summary and next step (7) + requirement coverage (5). Scorecard (5) + interview plan (4) + planning budget (3). When market research is included, show a compact scope/result summary linked to Market Intelligence. At short desktop heights place lower-priority detail behind the section navigation. |
| Requirement Health Check | Readiness/coverage (5) + recommended action (7). Open questions (6) + risks and assumptions (6). Keep contradictions and high-impact missing inputs discoverable without scrolling through prose. |
| Role Definition | Recommended role and constraints (7) + core skills (5). First 90 days (7) + occupation research or availability message (5). |
| Candidate Target | Ideal profile (6) + minimum viable profile (6). Adjacent titles (6) + transferable skills (6). Use neutral role-relevant illustrations only where they help identify a card. |
| Sourcing Plan | Copyable Boolean searches (7) + sourcing channels and rationale (5). Provide per-query, independent Copy controls with a status announcement. |
| Selection Plan | Scorecard (7) + interview roadmap (5). Technical assessment (7) + screening criteria (5). In previews show a bounded number of stages with an explicit total and detail affordance. |
| Compensation | Planning budget (7) + market positioning and evidence status (5). Pay factors (7) + data needed (5). Use a full-width comparison card or a short preview that opens the complete chart. |
| External research | Show observed skills in Role Definition, employer distribution and research coverage in Sourcing, comparable interview practices in Selection, and the budget comparison in Compensation. Each card opens supporting evidence. Label unavailable sources or insufficient samples in the relevant section. |

At 1366×768 and up, fit the regular overview's summary and critical metrics within the viewport. Large datasets and expanded material may scroll in main or the sheet. At high zoom or under 768px, use natural page scrolling, a labeled section control, and one content column. If an evidence caveat is material, show it beside its headline.

## Chart and data patterns

| Decision | Recharts or component | Labels and data rules |
| --- | --- | --- |
| How complete is the requirement? | Small donut with adjacent counts. Use labeled rows alone if comparisons are easier to read. | Label confirmed, missing, ambiguous, and contradictory, and show total items. Check that categories form a non-overlapping whole before plotting. Do not imply a readiness probability. |
| What does the interview assess? | Horizontal bars for scorecard weights, in interview or rubric order when meaningful. | Label every dimension and weight. Use a 0–100% scale for percentages and show the supplied total. Weight estimates importance, while candidate scores require separate recorded inputs. |
| Which skills recur in comparable jobs? | Sorted horizontal bars for the leading 5–8 categories. | Counts and number of comparable postings. Count each skill once per posting and use the full table in the drawer. Use a zero baseline and same color for a single measure. |
| Which employers appear in the sample? | Small sorted rows or bars with an equivalent full list. | Label as observed postings by employer. Include denominator and named-employer coverage when available. Avoid presenting the distribution as employer market share. |
| How does the proposed pay compare? | Horizontal range plots, with labeled endpoints and median markers only where supplied. Shared domain per currency and annualized unit. | Label recruiter budget, employer-disclosed ranges, and provider estimates. Label currency, pay basis, time basis, sample size, and geography. Distinguish base pay and total compensation. Facet currencies or incompatible pay bases and keep comparison context explicit. Show dated salary studies as context with provenance. When validated data is insufficient, use the availability message and keep the planning budget labeled. |
| What are the interview steps? | Semantic ordered list or compact timeline that wraps. | Use backend-supplied order and length. Each detail includes objective, suggested duration and interviewer, criteria, sample questions, expected answers, and evidence where available. Label AI recommendations and documented comparable practices separately. |

Use indigo (`#4F46E5`) for the primary measure, teal (`#0F766E`) for a labeled planning range, slate (`#64748B`) for provider context, and semantic attention/conflict marks where needed. In ranges, use solid versus dashed strokes and distinct endpoint/median shapes with visible labels. Use the existing donut and horizontal bars where they answer the question. Use lines only with meaningful dated series. Defer radar charts for default evaluation views because direct weights and labels are easier to compare. Avoid perspective, dual axes, unnecessary gradients, and hiding essential values in tooltips.

## Detail and evidence

- A tile preview answers one question and opens a matching detail. Use “View interview roadmap”, “View pay comparison”, or another content-specific name. Preserve the active section and scroll position after closing.
- Use one right-side sheet and in-sheet disclosures for rationale, assumptions, and citations. Link a citation to its source record with visible focus. Show publication/update and retrieval dates independently.
- Show documented company practices separately from suggestions for this role. Provide a clear unavailable state when comparable practice research is sparse and the plan is based on the brief and rubric.
- Put market availability, reporting period, and denominator next to the chart or KPI. Keep demo and live status clear. Label provider estimates with their own scope, sample size, recency, and limitations.
- Preserve all six Thinkbridge report sections in navigation and exports. Print/Markdown/JSON should expose material qualifiers and citations, including content normally collapsed in the app.

## Dashboard acceptance

- At 1366×768, 1440×900, and 1920×1080, confirm that the rail and utility bar are stable, the overview is scannable in one viewport with representative content, and the document does not scroll horizontally.
- At 320–390px, 768px, and 200% zoom, confirm that all navigation, units, labels, sources, and actions remain reachable and that normal document scroll works on narrow screens.
- Exercise long role and employer names, missing counters, multiple pay groups, zero and insufficient samples, long interview roadmaps, and partial source failure.
- Tab through the report, open and close each sheet, activate evidence links, copy Boolean queries, and export the report. Confirm that each task has a clear accessible name and focus returns predictably.
