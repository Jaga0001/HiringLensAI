# HiringLens AI design system

Status: proposed design specification. Use this master for shared rules and the [report dashboard specification](pages/dashboard.md) for dashboard-specific decisions.

## Product and design direction

HiringLens AI helps recruiters, hiring managers, and enterprise HR teams turn a brief into a sourcing, assessment, and compensation plan. Optimize the report for a fast read of hiring readiness and next steps. Keep the evidence for each recommendation close enough to inspect without losing context.

Use the dense app shell and restrained hierarchy recommended by ui-ux-pro-max. Keep the existing light, indigo-and-slate identity, Inter typography, 12-column Bento Grid, and detail sheets. The skill's generic blue/amber palette, Fira pairing, table-led overview, and scroll-reveal motion are lower-fit defaults for the existing product. This specification defines the product-specific choices.

### Frontend audit

| Observed in the current frontend | Design decision |
| --- | --- |
| [Global styles](../../frontend/src/index.css) set a blue Segoe UI base. [Request](../../frontend/src/features/hiring-request/request-workspace.css) and [report](../../frontend/src/features/hiring-report/dashboard.css) styles each define their own indigo/Inter theme. | Use a shared light token set across all stages, with layout and density overrides per view. |
| [Workspace](../../frontend/src/pages/workspace.tsx) moves from request to health check, clarifications, and report. The report loads lazily. | Keep the guided workflow and the report's separate section navigation. Preserve the lazy report boundary. |
| [Report panel](../../frontend/src/features/hiring-report/report-panel.tsx) uses charts, metric tiles, card overlays, and a right-side sheet. Some cards contain independent controls, including Boolean query copy. | Keep charts and previews in place. Use a named detail trigger when a card also has its own links or actions. |
| Dense controls include 34px report buttons and sheet close, and 28px request metadata actions. Mobile report navigation is a horizontal strip. | Preserve compact desktop composition through spacing and typography. Increase effective touch areas and use a labeled section picker on narrow screens. |
| [Market views](../../frontend/src/features/hiring-report/market-dashboard.tsx) and [interview roadmap](../../frontend/src/features/hiring-report/interview-roadmap.tsx) already expose source records and state labels. | Use consistent provenance terms and keep source dates, denominators, and compensation units beside the claims they qualify. |

## Color and contrast

Use shared semantic CSS variables. Map them to the existing Tailwind theme and local shadcn/ui variants when implementing. Assign component colors by role.

| Token | Value | Use |
| --- | --- | --- |
| `--canvas` | `#F4F6FA` | Application background |
| `--surface` | `#FFFFFF` | Cards, navigation, sheets |
| `--inset` | `#F8FAFC` | Grouped items, form wells, chart tracks |
| `--hover` | `#F1F5F9` | Neutral hover layer |
| `--ink` | `#0F172A` | Headings, body, metric values |
| `--muted` | `#475569` | Helper copy, metadata, axes, secondary labels |
| `--border` | `#E2E8F0` | Decorative separators and card edges |
| `--control-border` | `#64748B` | Boundaries that identify controls or their state |
| `--accent` / `--on-accent` | `#4F46E5` / `#FFFFFF` | Primary actions and links |
| `--accent-hover` / `--accent-pressed` | `#4338CA` / `#3730A3` | Interactive state changes |
| `--accent-bg` | `#EEEDFF` | Active navigation, selected option |
| `--focus-ring` | `#4F46E5` | Visible 2px keyboard outline with 2px offset |
| `--overlay` | `rgb(15 23 42 / 38%)` | Modal backdrop |

| Semantic role | Text or icon | Tint | Example label |
| --- | --- | --- | --- |
| Positive | `#065F46` | `#ECFDF5` | Confirmed |
| Attention | `#854D0E` | `#FFFBEB` | Needs clarification |
| Conflict | `#991B1B` | `#FEF2F2` | Contradictory |
| Informational | `#3730A3` | `#EEF2FF` | AI recommendation |
| Neutral | `#475569` | `#F1F5F9` | Data unavailable |

The proposed palette yields 17.85:1 for ink on white, 7.00:1 for muted on canvas, 6.29:1 for white on primary, and 5.45:1 for primary on the active tint. The control border reaches 4.76:1 against white. Use 4.5:1 as the minimum for normal text and 3:1 for large text and essential graphical boundaries. Recheck the final composited focus, pressed, and error states once implemented. Use a white inner keyline with the indigo ring where the surrounding surface is indigo. All status colors need a text label or a differently shaped mark. Keep accessible names and state labels independent of CSS-generated content.

## Typography

Use the installed `Inter Variable`, then `Inter`, `system-ui`, and `sans-serif`. Use a system monospace stack for Boolean queries and opaque IDs. Keep the root at the browser default and express the scale in rem so browser text settings apply.

| Role | Size / line height at 100% | Weight |
| --- | --- | --- |
| Workspace or page title | 26 / 32px | 700 |
| Guided question heading | 26–32 / 32–40px | 700 |
| Section or sheet title | 18 / 24px | 650–700 |
| Card title | 14 / 20px | 650 |
| Form inputs, long-form and evidence excerpts | 16 / 24px | 400–500 |
| Dashboard summaries, nav and controls | 14 / 20px | 400–600 |
| Captions, axes, and supplemental metadata | 12 / 16px | 500 |
| KPI value | 24–28 / 28–32px | 650–700 |

Use sentence case and tabular numerals for counts, pay, score weights, and comparable dates. Match unit precision across chart, label, and table. Put long evidence excerpts at roughly 55–72 characters per line. Allow names, citations, and role titles to wrap at narrow widths or high zoom. Reserve compact 12px type for supporting content.

## Spacing, shape, and layout

| Token or measure | Value | Use |
| --- | --- | --- |
| `space-1 / 2 / 3 / 4` | 4 / 8 / 12 / 16px | Icon pairs, control groups, compact panels, default card inset |
| `space-5 / 6 / 8` | 20 / 24 / 32px | Card sections, page gutters, larger group separation |
| `radius-control / card` | 8 / 12px | Controls and surfaces |
| `radius-badge` | Full | Short labeled status badges |
| `shadow-card` | `0 2px 6px rgb(15 23 42 / 5%)` | Optional at-rest card lift |
| `shadow-sheet` | `-12px 0 32px rgb(15 23 42 / 16%)` | Modal sheet |
| Rail / utility bar | 224px / 56px minimum | Desktop application shell |
| Desktop grid | 12 columns, 16px gaps, 24–32px gutters | Side-by-side summary cards |
| Tablet / phone grid | 6 / 1 columns, 12–16px gaps, 16–24px gutters | Reading order and natural vertical scroll |

On desktop, use a viewport-height shell with a stationary sidebar and utility bar. The main region owns scrolling when content exceeds the viewport. Regular overview content should fit at 1366×768, 1440×900, and 1920×1080. Do not clamp away actions, source caveats, or focus targets to make content fit.

Below 1200px, move low-priority tiles to a new row before their labels or charts crowd. Between 768 and 1199px use the 6-column content grid and compact the rail or provide a labeled section picker where the rail crowds the main content. Below 768px, stack views, place the picker above content, and let the document scroll. Honor browser zoom and text scaling. Test around breakpoint boundaries and at 320–390px. Maintain minimum widths for chart labels through reflow or a switch to rows. Keep horizontal scrolling within a genuinely wide data table when one is necessary.

Request uses an 8/4 split for brief and assistant guidance when both fit. Keep hiring request as the only required input and reveal optional context on demand. Health check leads with readiness, the next decision, and high-impact findings. Clarifications retain a one-question view and a review step. Keep the workflow stepper distinct from report navigation.

## Components and interaction

| Component | Specification |
| --- | --- |
| Button | Primary = solid indigo for the next task. Secondary = outlined for alternatives. Tertiary = quiet for supporting actions. Use a 40px desktop minimum and a 44×44px effective touch target for primary, navigation, and icon controls on touch layouts. Give adjacent controls at least 8px of breathing room. Use specific labels such as “Analyze requirement” and “Export report.” |
| Field and context chip | Provide a visible label, helper/error association, and a clear selected or expanded state. Preserve entered values during retries. Keep optional context collapsed until requested, and surface conflicting inputs as findings. |
| Card and metric tile | 12px radius, 1px border, 16px inset. Title, value or decision, and caveat in that order. Use a native button or link for the detail affordance. A simple tile may use one whole-card action. Cards with copy, filters, citations, or other controls need their own named detail action and separate keyboard stops. |
| Badge | Short semantic label and a tint. Add a shape or text to identify meaningful state and pair abbreviated labels with accessible names where needed. Use badges for state or provenance, with limited accents per card. |
| Sidebar and utility bar | Keep section labels visible, indicate current location with an active background and `aria-current`, and group Export and New analysis away from the report sections. Add a skip link to main content. Preserve a predictable back path to clarification answers. |
| Sheet and disclosure | Use the local Radix-backed shadcn/ui Sheet for one modal layer. Give it a title and a visible Close button, keep focus inside, support Escape, and return focus to the opener or nearest logical item. Use native disclosures within the sheet for long reasoning and source groups. Desktop sheet 480–560px, mobile full width. Give the sheet one scrollable content region. |
| Citation | Link compact evidence references to the matching source record. Expand and focus that record on activation. Show type, source/publisher, title, excerpt, publication or update date when supplied, and retrieval date. An unavailable original link gets a plain text label. A source link has a descriptive accessible name. |
| Feedback | Reserve layout space while loading. Announce a meaningful pending or completed status once. Keep retry beside the failed section or action and prevent duplicate submissions. Distinguish empty, partial, unavailable, and failed results. Never represent unavailable data as zero. |
| Icons | Reuse Lucide icons with consistent stroke and 16–20px glyphs. Hide redundant decorative icons from assistive technology and name icon-only controls. |

Use 120–160ms color/border changes and an optional sheet transition up to 200ms. Under reduced motion show stable states without translation, chart tweening, or shimmer. Keyboard order follows reading order. Keep focused controls fully visible below sticky regions, with reachable Close, Back, and Escape paths. Form errors appear beside fields, with a focusable summary for multiple errors when needed.

## Evidence and data presentation

- Label recruiter inputs, documented source findings, AI recommendations, and unresolved assumptions in plain language. Include an actionable next step and direct access to supporting records.
- Confidence describes the evidence or analysis behind a claim. Pair it with a short rationale and limitations. Avoid numeric confidence or precision the backend does not provide. Use “Unavailable” or “Insufficient comparable data” where appropriate.
- Show the observation scope, sample size, unit, date or reporting period, and source context for every decision-critical metric. Distinguish results retrieved during this run from market-wide claims.
- Use a chart only when shape or comparison helps. Put key values in visible labels and offer the complete data as equivalent text or a table. Tooltips supplement these values. Keep legends close, use direct series labels and distinct marks, and make interactive values reachable with keyboard and touch.
- Let Recharts draw from validated backend fields. Reserve stable chart dimensions, provide an accessible equivalent for decorative SVG, and keep the heavy report features behind the existing lazy boundary. Prefer the local font and avoid extra runtime dependencies for visual effects.

## Anti-patterns

Avoid marketing heroes, glass and blur layers, excessive shadows, tiny low-contrast labels, ornamental badges, mixed icon families, and layouts that require precision tapping. Avoid overlapping card actions, hover-only data, nested modals, automatic animated chart reveals, fixed-height clipping, and filler on empty tiles. Avoid one generalized hiring score, treating partial records as facts, synthetic chart values, misleading percentiles, and basing decisions on unsupported candidate traits. Keep human review part of any consequential hiring recommendation.

## Implementation review

- Inspect keyboard navigation, focus visibility and focus return on all sheet types. Confirm disclosures, citations, copied queries, and exports work without a mouse.
- Verify text and graphical contrast in the implemented states, 200% zoom, reduced motion, narrow-device reflow, and representative screen-reader announcements. Check click/touch targets independently from visible icon size.
- Verify the desktop overview against long role titles, unavailable research, mixed currencies, extended interview plans, and budget warnings. Check all content is reachable on mobile.
- Confirm each chart value, label, caveat, and source matches the validated report fields. Test loading, empty, error, partial, and offline/demo cases.
- Use the current Playwright workflow coverage as a starting point. Add visual and accessibility checks during implementation.

### Workflow record

Generated with ui-ux-pro-max for “enterprise recruitment analytics dashboard” using variance 7, motion 2, and density 8. Focused searches covered modal keyboard focus, categorical chart comparison, React lazy loading, shadcn dialog focus, and Tailwind breakpoint testing. These results informed the specification alongside the frontend source audit and calculated contrast pairs.
