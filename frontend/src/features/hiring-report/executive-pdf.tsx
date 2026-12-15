import { Circle, Document, Font, G, Line, Link, Page, Path, Rect, StyleSheet, Svg, Text, View, pdf } from "@react-pdf/renderer";
import { PDFDocument } from "pdf-lib";
import regular from "@fontsource/inter/files/inter-latin-400-normal.woff?url";
import medium from "@fontsource/inter/files/inter-latin-500-normal.woff?url";
import semibold from "@fontsource/inter/files/inter-latin-600-normal.woff?url";
import bold from "@fontsource/inter/files/inter-latin-700-normal.woff?url";
import type { ReactNode } from "react";
import type { Budget, MarketEvidence, ReportEnvelope } from "../../types/hiring";

Font.register({
  family: "Inter",
  fonts: [
    { src: regular, fontWeight: 400 },
    { src: medium, fontWeight: 500 },
    { src: semibold, fontWeight: 600 },
    { src: bold, fontWeight: 700 },
  ],
});

// Prevent awkward mid-word hyphenation breaks like "annu-al" or "confirma-tion".
Font.registerHyphenationCallback(word => [word]);

const C = {
  indigo: "#4F46E5",
  indigoSoft: "#EEF2FF",
  ink: "#0F172A",
  body: "#1E293B",
  dim: "#475569",
  subtle: "#64748B",
  line: "#E2E8F0",
  inset: "#F8FAFC",
  teal: "#0F766E",
  positive: "#065F46",
  amber: "#B45309",
  red: "#B91C1C",
  redTint: "#FEF2F2",
  white: "#FFFFFF",
} as const;

const style = StyleSheet.create({
  page: {
    backgroundColor: C.white,
    color: C.body,
    fontFamily: "Inter",
    fontSize: 8.1,
    lineHeight: 1.28,
    paddingHorizontal: 34,
    paddingTop: 52,
    paddingBottom: 38,
  },
  compact: {
    fontSize: 7.75,
    lineHeight: 1.22,
    paddingTop: 48,
    paddingBottom: 34,
  },
  detailed: {
    fontSize: 9.2,
    lineHeight: 1.38,
    paddingTop: 54,
    paddingBottom: 40,
  },
  header: {
    position: "absolute",
    top: 24,
    left: 34,
    right: 34,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 6,
    borderBottomWidth: 1.2,
    borderBottomColor: C.indigo,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  brandName: {
    fontSize: 9.5,
    fontWeight: 700,
    color: C.indigo,
    letterSpacing: -0.2,
  },
  brandSub: {
    fontSize: 7.5,
    fontWeight: 500,
    color: C.dim,
  },
  headerMeta: {
    fontSize: 7.2,
    color: C.dim,
    fontWeight: 500,
  },
  footer: {
    position: "absolute",
    top: 810,
    left: 34,
    right: 34,
    borderTopWidth: 0.75,
    borderTopColor: C.line,
    paddingTop: 5,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    fontSize: 7.1,
    color: C.subtle,
  },
  footerPage: {
    fontSize: 7.3,
    fontWeight: 600,
    color: C.dim,
  },
  eyebrow: {
    fontSize: 7.2,
    color: C.indigo,
    fontWeight: 700,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  heroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 10,
    marginBottom: 3,
  },
  title: {
    fontSize: 19,
    fontWeight: 700,
    color: C.ink,
    lineHeight: 1.12,
    letterSpacing: -0.35,
  },
  roleMetaText: {
    fontSize: 7.4,
    fontWeight: 600,
    color: C.dim,
  },
  intro: {
    fontSize: 8.2,
    lineHeight: 1.32,
    color: C.body,
    marginBottom: 7,
  },
  kpiStrip: {
    flexDirection: "row",
    backgroundColor: C.inset,
    borderWidth: 0.75,
    borderColor: C.line,
    marginBottom: 3,
  },
  kpiCell: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 5,
    paddingHorizontal: 7,
    borderRightWidth: 0.75,
    borderRightColor: C.line,
  },
  kpiCellWide: {
    flex: 1.45,
    minWidth: 0,
    paddingVertical: 5,
    paddingHorizontal: 7,
    borderRightWidth: 0.75,
    borderRightColor: C.line,
  },
  kpiCellLast: {
    flex: 1.1,
    minWidth: 0,
    paddingVertical: 5,
    paddingHorizontal: 7,
  },
  kpiLabel: {
    fontSize: 6.8,
    fontWeight: 600,
    color: C.subtle,
    textTransform: "uppercase",
    letterSpacing: 0.45,
    marginBottom: 1.5,
  },
  kpiValue: {
    fontSize: 8,
    fontWeight: 600,
    color: C.ink,
    lineHeight: 1.24,
  },
  kpiSub: {
    fontSize: 6.8,
    color: C.dim,
    marginTop: 1,
  },
  section: {
    marginTop: 7,
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    borderBottomWidth: 1,
    borderBottomColor: C.indigo,
    paddingBottom: 2.5,
    marginBottom: 5,
  },
  sectionNum: {
    fontSize: 9.8,
    fontWeight: 700,
    color: C.indigo,
  },
  sectionTitleText: {
    fontSize: 9.8,
    fontWeight: 700,
    color: C.ink,
  },
  provenance: {
    fontSize: 6.7,
    fontWeight: 600,
    color: C.subtle,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  columns: {
    flexDirection: "row",
    gap: 11,
  },
  columnsStretch: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
  group: {
    marginBottom: 4,
  },
  subLabel: {
    fontSize: 7.7,
    fontWeight: 700,
    color: C.ink,
    marginBottom: 2,
  },
  meta: {
    color: C.dim,
    fontSize: 7.1,
    lineHeight: 1.24,
  },
  bulletRow: {
    flexDirection: "row",
    gap: 4,
    marginBottom: 1.6,
  },
  bulletMark: {
    width: 6,
    color: C.indigo,
    fontWeight: 700,
  },
  bulletText: {
    flex: 1,
    minWidth: 0,
  },
  donutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 5.5,
    backgroundColor: C.inset,
    borderWidth: 0.75,
    borderColor: C.line,
    marginBottom: 5,
  },
  legendList: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  legendLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4.5,
  },
  legendCount: {
    fontWeight: 700,
    color: C.ink,
    fontSize: 7.7,
  },
  table: {
    borderWidth: 0.75,
    borderColor: C.line,
    marginBottom: 4,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: C.inset,
    borderBottomWidth: 0.75,
    borderBottomColor: C.line,
    paddingVertical: 3,
    paddingHorizontal: 5,
  },
  tableTh: {
    fontSize: 6.9,
    fontWeight: 700,
    color: C.dim,
    textTransform: "uppercase",
    letterSpacing: 0.35,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: C.line,
    paddingVertical: 3,
    paddingHorizontal: 5,
    alignItems: "flex-start",
  },
  tableRowLast: {
    flexDirection: "row",
    paddingVertical: 3,
    paddingHorizontal: 5,
    alignItems: "flex-start",
  },
  tableFoot: {
    flexDirection: "row",
    backgroundColor: C.inset,
    borderTopWidth: 0.75,
    borderTopColor: C.line,
    paddingVertical: 2.5,
    paddingHorizontal: 5,
    alignItems: "center",
  },
  milestoneTable: {
    flexDirection: "row",
    borderWidth: 0.75,
    borderColor: C.line,
    backgroundColor: C.inset,
    marginTop: 2,
  },
  milestoneCol: {
    flex: 1,
    minWidth: 0,
    padding: 5.5,
    borderRightWidth: 0.75,
    borderRightColor: C.line,
  },
  milestoneColLast: {
    flex: 1,
    minWidth: 0,
    padding: 5.5,
  },
  milestoneHead: {
    fontSize: 7.4,
    fontWeight: 700,
    color: C.indigo,
    marginBottom: 1.5,
  },
  profileCard: {
    flex: 1,
    minWidth: 0,
    borderWidth: 0.75,
    borderColor: C.line,
  },
  profileCardIdeal: {
    flex: 1,
    minWidth: 0,
    borderWidth: 0.75,
    borderColor: C.line,
    borderTopWidth: 1.8,
    borderTopColor: C.indigo,
  },
  profileHead: {
    backgroundColor: C.inset,
    borderBottomWidth: 0.65,
    borderBottomColor: C.line,
    paddingVertical: 3.5,
    paddingHorizontal: 6.5,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  profileBody: {
    padding: 6.5,
  },
  knockoutBox: {
    borderLeftWidth: 2,
    borderLeftColor: C.red,
    backgroundColor: C.redTint,
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    marginTop: 2,
  },
  guidanceBox: {
    borderWidth: 0.75,
    borderColor: C.line,
    backgroundColor: C.inset,
    padding: 5.5,
    marginTop: 2,
  },
  compPlotBox: {
    borderWidth: 0.75,
    borderColor: C.line,
    padding: 6.5,
    marginTop: 2,
  },
  axisRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
    marginBottom: 4,
  },
  refGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 2,
  },
  refItem: {
    width: "49%",
    paddingVertical: 1.5,
  },
  governanceBox: {
    marginTop: 6,
    borderWidth: 0.75,
    borderColor: C.line,
    backgroundColor: C.inset,
    padding: 6,
  },
  link: {
    color: C.indigo,
    textDecoration: "underline",
  },
  noteLine: {
    color: C.dim,
    fontSize: 7.1,
    borderTopWidth: 0.65,
    borderTopColor: C.line,
    marginTop: 6,
    paddingTop: 4,
  },
  codeText: {
    fontSize: 7.35,
    color: C.ink,
    lineHeight: 1.24,
  },
});

const shorten = (value: string, limit: number) =>
  value.length > limit ? value.slice(0, limit).replace(/\s+\S*$/, "").trimEnd() + "…" : value;

function firstSentenceOrShorten(value: string, limit: number) {
  if (value.length <= limit) return value;
  const match = value.match(/^[^.!?]+[.!?]/);
  if (match && match[0].length <= limit) return match[0];
  return shorten(value, limit);
}

const integer = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

function money(currency: string, value: number) {
  return `${currency} ${integer.format(value)}`;
}

function compactMoney(currency: string, value: number) {
  if (Math.abs(value) >= 1000 && value % 1000 === 0) return `${currency} ${integer.format(value / 1000)}k`;
  return money(currency, value);
}

function budgetLabel(budget: Budget | null, kind?: string | null) {
  if (!budget) return "Unconfirmed";
  const low = money(budget.currency, budget.minimum);
  const high = integer.format(budget.maximum);
  const prefix = kind === "cap" ? "Up to " : kind === "target" ? "Target " : "";
  return `${prefix}${low}${budget.minimum === budget.maximum ? "" : "–" + high} / ${budget.period}`;
}

const basisLabel = (value?: string) =>
  value === "base" ? "Base pay" : value === "total" ? "Total compensation" : "Pay basis unspecified";

const capitalize = (value: string) => (value ? value[0].toUpperCase() + value.slice(1) : value);

function BrandMark() {
  return (
    <Svg width={13} height={13} viewBox="0 0 16 16">
      <Rect x={0.5} y={0.5} width={15} height={15} rx={3.5} fill={C.indigo} />
      <Circle cx={7.2} cy={7.2} r={3.4} stroke={C.white} strokeWidth={1.6} fill="none" />
      <Line x1={9.8} y1={9.8} x2={12.4} y2={12.4} stroke={C.white} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}

function Bullets({ items, color = C.indigo }: { items: string[]; color?: string }) {
  if (!items.length) return <Text style={style.meta}>None recorded</Text>;
  return (
    <>
      {items.map((item, index) => (
        <View style={style.bulletRow} key={index}>
          <Text style={[style.bulletMark, { color }]}>•</Text>
          <Text style={style.bulletText}>{item}</Text>
        </View>
      ))}
    </>
  );
}

function SectionHeader({ num, title, provenance }: { num: string; title: string; provenance: string }) {
  return (
    <View style={style.sectionHead} minPresenceAhead={22}>
      <Text>
        <Text style={style.sectionNum}>{num}  </Text>
        <Text style={style.sectionTitleText}>{title}</Text>
      </Text>
      <Text style={style.provenance}>{provenance}</Text>
    </View>
  );
}

function Section({ num, title, provenance, children }: { num: string; title: string; provenance: string; children: ReactNode }) {
  return (
    <View style={style.section}>
      <SectionHeader num={num} title={title} provenance={provenance} />
      {children}
    </View>
  );
}

function PageFrame({
  eyebrow,
  headerTitle,
  id,
  date,
  mode,
  detailed,
  compact,
  children,
}: {
  eyebrow: string;
  headerTitle?: string;
  id: string;
  date: string;
  mode: string;
  detailed: boolean;
  compact: boolean;
  children: ReactNode;
}) {
  return (
    <Page size="A4" style={[style.page, detailed ? style.detailed : compact ? style.compact : {}]}>
      <View style={style.header} fixed>
        <View style={style.brandRow}>
          <BrandMark />
          <Text style={style.brandName}>HiringLens AI</Text>
          {headerTitle ? <Text style={style.brandSub}>  ·  {headerTitle}</Text> : <Text style={style.brandSub}>  ·  Executive Hiring Brief</Text>}
        </View>
        <Text style={style.headerMeta}>
          {id}  |  {date}  |  {mode === "demo" ? "Demo" : "Live"}
        </Text>
      </View>
      <Text style={style.eyebrow}>{eyebrow}</Text>
      {children}
      <View style={style.footer} fixed>
        <Text style={style.footerText}>
          {detailed ? "HiringLens AI · Detailed executive report" : "HiringLens AI · Executive hiring strategy & execution brief"}
        </Text>
        <Text style={style.footerPage} render={({ pageNumber, totalPages }) => `${pageNumber}/${totalPages}`} />
      </View>
    </Page>
  );
}

function HealthDonut({ counts }: { counts: { label: string; value: number; color: string }[] }) {
  const total = counts.reduce((sum, item) => sum + item.value, 0);
  let angle = -Math.PI / 2;
  const cx = 28;
  const cy = 28;
  const r = 21;
  const point = (theta: number) => `${cx + r * Math.cos(theta)} ${cy + r * Math.sin(theta)}`;

  return (
    <View style={style.donutRow} wrap={false}>
      <View style={{ position: "relative", width: 56, height: 56 }}>
        <Svg width={56} height={56} viewBox="0 0 56 56">
          <Circle cx={cx} cy={cy} r={r} stroke={C.line} strokeWidth={7} fill="none" />
          {total > 0 &&
            counts
              .filter(item => item.value > 0)
              .map(item => {
                if (item.value === total) {
                  return <Circle key={item.label} cx={cx} cy={cy} r={r} stroke={item.color} strokeWidth={7} fill="none" />;
                }
                const start = angle;
                angle += (item.value / total) * 2 * Math.PI;
                return (
                  <Path
                    key={item.label}
                    d={`M ${point(start)} A ${r} ${r} 0 ${item.value > total / 2 ? 1 : 0} 1 ${point(angle)}`}
                    stroke={item.color}
                    strokeWidth={7}
                    fill="none"
                  />
                );
              })}
        </Svg>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ fontFamily: "Inter", fontSize: 10.5, fontWeight: 700, color: C.ink }}>{String(total)}</Text>
        </View>
      </View>
      <View style={style.legendList}>
        {counts.map(item => (
          <View style={style.legendItem} key={item.label}>
            <View style={style.legendLeft}>
              <Svg width={7} height={7} viewBox="0 0 7 7">
                <Rect x={0.5} y={0.5} width={6} height={6} rx={1.5} fill={item.color} />
              </Svg>
              <Text>{item.label}</Text>
            </View>
            <Text style={style.legendCount}>{item.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ScorecardTable({ rows }: { rows: ReportEnvelope["report"]["selection"]["scorecard"] }) {
  const totalWeight = rows.reduce((sum, row) => sum + row.weight, 0);
  return (
    <View>
      <Text style={style.subLabel} minPresenceAhead={16}>
        Weighted scorecard (0–100% scale)
      </Text>
      <View style={style.table}>
        <View style={style.tableHeader}>
          <Text style={[style.tableTh, { width: "47%" }]}>Criterion</Text>
          <Text style={[style.tableTh, { width: "15%", textAlign: "right", paddingRight: 6 }]}>Wt</Text>
          <View style={{ width: "38%", flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={style.tableTh}>0%</Text>
            <Text style={style.tableTh}>50%</Text>
            <Text style={style.tableTh}>100%</Text>
          </View>
        </View>
        {rows.map((row, index) => (
          <View key={row.dimension} style={index === rows.length - 1 ? style.tableRowLast : style.tableRow} wrap={false}>
            <Text style={{ width: "47%", paddingRight: 4, fontWeight: 500 }}>{row.dimension}</Text>
            <Text style={{ width: "15%", textAlign: "right", paddingRight: 6, fontWeight: 700, color: C.ink }}>
              {row.weight}%
            </Text>
            <View style={{ width: "38%", paddingTop: 2.5 }}>
              <Svg width="100%" height={7} viewBox="0 0 100 7">
                <Rect x={0} y={1} width={100} height={5} rx={2.5} fill={C.line} />
                <Rect x={0} y={1} width={Math.max(0, Math.min(100, row.weight))} height={5} rx={2.5} fill={C.indigo} />
              </Svg>
            </View>
          </View>
        ))}
        <View style={style.tableFoot}>
          <Text style={{ width: "47%", fontWeight: 700, fontSize: 7.3 }}>Total rubric weight</Text>
          <Text style={{ width: "15%", textAlign: "right", paddingRight: 6, fontWeight: 700, fontSize: 7.3, color: C.indigo }}>
            {totalWeight}%
          </Text>
          <Text style={[style.meta, { width: "38%" }]}>Deterministic 5-axis rubric</Text>
        </View>
      </View>
    </View>
  );
}

function sourceUrl(record: MarketEvidence) {
  try {
    const url = new URL(record.source_url ?? "");
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}

function findTargetRound(rounds: NonNullable<ReportEnvelope["interview_roadmap"]>) {
  return Math.max(0, rounds.findIndex(item => /technical|coding|practical|work sample/i.test(item.title)));
}

function ExecutiveDocument({
  envelope,
  id,
  detailed,
  compact = false,
}: {
  envelope: ReportEnvelope;
  id: string;
  detailed: boolean;
  compact?: boolean;
}) {
  const { role, requirement_health: health, candidate, sourcing, selection, compensation } = envelope.report;
  const market = envelope.market_intelligence;
  const records = market?.evidence ?? [];
  const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(envelope.generated_at));
  const text = (value: string, max = 245) => (detailed ? value : shorten(value, max));
  const sample = (values: string[], max = 3) => (detailed ? values : values.slice(0, max)).map(value => text(value));

  const counts = [
    { label: "Confirmed", value: health.confirmed_requirements.length, color: C.teal },
    { label: "Missing", value: health.remaining_unknowns.length, color: C.amber },
    { label: "Ambiguous", value: health.ambiguities.length, color: C.indigo },
    { label: "Contradictory", value: health.contradictions.length, color: C.red },
  ];
  const openFindings = counts.slice(1).reduce((n, entry) => n + entry.value, 0);

  const rounds = envelope.interview_roadmap ?? [];
  const cohorts = (market?.salary_ranges ?? []).slice(0, detailed ? undefined : 2);
  const relevant = new Set([
    ...cohorts.flatMap(item => item.evidence_ids),
    ...rounds.flatMap(item => item.evidence_ids),
    ...records.filter(item => item.research_use === "salary_study").map(item => item.id),
  ]);
  const prioritized = [...records.filter(item => relevant.has(item.id)), ...records.filter(item => !relevant.has(item.id))];
  const refs = detailed ? records : prioritized.slice(0, 8);
  const indexed = new Map(refs.map((item, index) => [item.id, index + 1]));

  const citations = (ids: string[]) =>
    ids
      .filter(eid => indexed.has(eid))
      .map(eid => {
        const num = indexed.get(eid)!;
        const record = refs[num - 1];
        const label = ` [${num}]`;
        const url = sourceUrl(record);
        return url ? (
          <Link key={eid} src={url} style={style.link}>
            {label}
          </Link>
        ) : (
          <Text key={eid}>{label}</Text>
        );
      });

  const budget = compensation.range;
  const budgetKind = compensation.budget_details?.kind;
  const budgetBasis = compensation.budget_details?.pay_basis;
  const budgetFactor =
    budget?.period === "annual" ? 1 : budget?.period === "monthly" ? 12 : market?.scope?.employment_type === "Full-time" ? 2080 : 0;

  const confirmedShown = sample(
    health.confirmed_requirements.map(item => item.recommendation),
    5,
  );
  const confirmedExtra = Math.max(0, health.confirmed_requirements.length - confirmedShown.length);

  const unresolvedAll = [
    ...health.contradictions.map(item => ({ kind: "Conflict", text: item.item, color: C.red })),
    ...health.remaining_unknowns.map(item => ({ kind: "Missing", text: item.item, color: C.amber })),
    ...health.ambiguities.map(item => ({ kind: "Ambiguous", text: item.item, color: C.indigo })),
  ];

  const assumptionsList = [
    ...health.accepted_assumptions.map(item => ({ prefix: "Accepted", body: item.statement, color: C.positive })),
    ...health.unconfirmed_assumptions.map(item => ({ prefix: "Unconfirmed", body: text(item.statement, 130), color: C.amber })),
  ];
  const assumptionsShown = detailed ? assumptionsList : assumptionsList.slice(0, 4);

  const targetRoundIdx = findTargetRound(rounds);
  const targetRound = rounds[targetRoundIdx];
  const targetQuestion = targetRound?.questions[0]?.question ?? selection.scorecard[0]?.interview_question ?? "";
  const targetAnswer = targetRound?.questions[0]?.expected_answer ?? selection.scorecard[0]?.strong_answer ?? "";
  const targetSourceLabel = targetRound ? `Round ${targetRoundIdx + 1}: ${targetRound.title}` : selection.scorecard[0]?.dimension ?? "Rubric probe";

  const caveatsList = [...compensation.assumptions, ...compensation.data_needed];
  const primaryCaveat = caveatsList[0] ?? "";

  return (
    <Document
      title={`HiringLens AI | ${role.title}`}
      author="HiringLens AI"
      language="en"
      creationDate={new Date(envelope.generated_at)}
    >
      {/* PAGE 1: HIRING STRATEGY */}
      <PageFrame
        eyebrow="Page 1 · Hiring strategy"
        id={id}
        date={date}
        mode={envelope.mode}
        detailed={detailed}
        compact={compact}
      >
        <View style={style.heroRow}>
          <Text style={style.title}>{text(role.title, 120)}</Text>
          <Text style={style.roleMetaText}>
            {role.seniority} · {role.employment_type}
          </Text>
        </View>
        <Text style={style.intro}>{text(envelope.report.executive_summary, 520)}</Text>

        {/* Compact 4-column KPI table */}
        <View style={style.kpiStrip} wrap={false}>
          <View style={style.kpiCellWide}>
            <Text style={style.kpiLabel}>Experience target</Text>
            <Text style={style.kpiValue}>{detailed ? role.experience_range : firstSentenceOrShorten(role.experience_range, 92)}</Text>
          </View>
          <View style={style.kpiCell}>
            <Text style={style.kpiLabel}>Recruiter budget</Text>
            <Text style={style.kpiValue}>{budgetLabel(budget, budgetKind)}</Text>
            <Text style={style.kpiSub}>{budget ? basisLabel(budgetBasis) : "Planning input pending"}</Text>
          </View>
          <View style={style.kpiCell}>
            <Text style={style.kpiLabel}>Location</Text>
            <Text style={style.kpiValue}>{text(role.work_location, 72)}</Text>
          </View>
          <View style={style.kpiCellLast}>
            <Text style={style.kpiLabel}>Completeness</Text>
            <Text style={style.kpiValue}>
              {counts[0].value} confirmed · {openFindings} open
            </Text>
            <Text style={style.kpiSub}>
              {counts[1].value} missing · {counts[2].value} ambig · {counts[3].value} conflict
            </Text>
          </View>
        </View>

        {/* SECTION 01: REQUIREMENT HEALTH CHECK */}
        <Section num="01" title="Requirement Health Check" provenance="Confirmed facts, gaps & assumptions">
          <View style={style.columns}>
            <View style={style.column}>
              <HealthDonut counts={counts} />
              <Text style={style.subLabel} minPresenceAhead={14}>
                Confirmed from recruiter inputs
              </Text>
              <Bullets items={confirmedShown} color={C.teal} />
              {confirmedExtra > 0 && (
                <Text style={style.meta}>+{confirmedExtra} more confirmed items in Complete JSON / Markdown.</Text>
              )}
            </View>
            <View style={style.column}>
              <View style={style.group}>
                <Text style={style.subLabel} minPresenceAhead={14}>
                  Unresolved issues
                </Text>
                {unresolvedAll.length ? (
                  unresolvedAll.map((issue, idx) => (
                    <View style={style.bulletRow} key={idx}>
                      <Text style={[style.bulletMark, { color: issue.color }]}>•</Text>
                      <Text style={style.bulletText}>
                        <Text style={{ fontWeight: 700, color: issue.color }}>{issue.kind}: </Text>
                        {issue.text}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={style.meta}>No unresolved issues recorded.</Text>
                )}
              </View>
              <View style={style.group}>
                <Text style={style.subLabel} minPresenceAhead={14}>
                  Assumptions
                </Text>
                {assumptionsShown.length ? (
                  assumptionsShown.map((item, idx) => (
                    <View style={style.bulletRow} key={idx}>
                      <Text style={[style.bulletMark, { color: item.color }]}>•</Text>
                      <Text style={style.bulletText}>
                        <Text style={{ fontWeight: 700, color: item.color }}>{item.prefix}: </Text>
                        {item.body}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={style.meta}>None recorded</Text>
                )}
              </View>
            </View>
          </View>
        </Section>

        {/* SECTION 02: RECOMMENDED ROLE DEFINITION */}
        <Section num="02" title="Recommended Role Definition" provenance="AI recommendation">
          <View style={style.group}>
            <Text style={style.subLabel} minPresenceAhead={12}>
              Business outcome
            </Text>
            <Text>{text(role.business_outcome, 240)}</Text>
          </View>
          <View style={style.columns}>
            <View style={style.column}>
              <Text style={style.subLabel} minPresenceAhead={12}>
                Core responsibilities
              </Text>
              <Bullets items={sample(role.responsibilities, 4)} />
            </View>
            <View style={style.column}>
              <View style={style.group}>
                <Text style={style.subLabel} minPresenceAhead={12}>
                  Must-have skills
                </Text>
                <Text>{sample(role.must_have_skills, 5).join(" · ")}</Text>
              </View>
              <View style={style.group}>
                <Text style={style.subLabel} minPresenceAhead={12}>
                  Desirable skills
                </Text>
                <Text>{sample(role.good_to_have_skills, 4).join(" · ")}</Text>
              </View>
            </View>
          </View>
          <View style={style.milestoneTable} wrap={false}>
            {Object.entries(role.success_measures).map(([key, value], index, arr) => (
              <View key={key} style={index === arr.length - 1 ? style.milestoneColLast : style.milestoneCol}>
                <Text style={style.milestoneHead}>{key.replace("day_", "Day ")} success measure</Text>
                <Text>{text(value, 145)}</Text>
              </View>
            ))}
          </View>
        </Section>

        {/* SECTION 03: CANDIDATE TARGET */}
        <Section num="03" title="Candidate Target" provenance="AI recommendation">
          <View style={style.columnsStretch}>
            <View style={style.profileCard} wrap={false}>
              <View style={style.profileHead}>
                <Text style={{ fontWeight: 700, fontSize: 7.7, color: C.ink }}>Minimum viable profile</Text>
                <Text style={style.provenance}>Baseline bar</Text>
              </View>
              <View style={style.profileBody}>
                <Text>{text(candidate.minimum_viable_profile, 290)}</Text>
              </View>
            </View>
            <View style={style.profileCardIdeal} wrap={false}>
              <View style={style.profileHead}>
                <Text style={{ fontWeight: 700, fontSize: 7.7, color: C.indigo }}>Ideal candidate profile</Text>
                <Text style={style.provenance}>Target bar</Text>
              </View>
              <View style={style.profileBody}>
                <Text>{text(candidate.ideal_profile, 290)}</Text>
              </View>
            </View>
          </View>
          <View style={[style.columns, { marginTop: 4.5 }]}>
            <View style={style.column}>
              <Text style={style.subLabel} minPresenceAhead={12}>
                Adjacent titles
              </Text>
              <Text>{sample(candidate.adjacent_titles, 4).join(" · ")}</Text>
            </View>
            <View style={style.column}>
              <Text style={style.subLabel} minPresenceAhead={12}>
                Likely talent pools
              </Text>
              <Text>{sample(candidate.likely_talent_pools, 4).join(" · ")}</Text>
            </View>
          </View>
        </Section>

        <Text style={style.noteLine}>
          Provenance guide: Confirmed items quote recruiter inputs. Role definition, candidate profiles, and selection design are AI recommendations. Complete JSON and Detailed Markdown preserve full rationales and evidence records.
        </Text>
      </PageFrame>

      {/* PAGE 2: RECRUITMENT EXECUTION */}
      <PageFrame
        eyebrow="Page 2 · Recruitment execution"
        headerTitle={text(role.title, 48)}
        id={id}
        date={date}
        mode={envelope.mode}
        detailed={detailed}
        compact={compact}
      >
        {/* SECTION 04: DISCOVERY AND SOURCING PLAN */}
        <Section num="04" title="Discovery and Sourcing Plan" provenance="AI recommendation · Strategy only">
          <View style={style.group}>
            <Text style={style.subLabel} minPresenceAhead={12}>
              Recommended channels
            </Text>
            <Text>{sample(sourcing.sourcing_channels, 5).join(" · ")}</Text>
          </View>

          <View style={style.table}>
            <View style={style.tableHeader}>
              <Text style={[style.tableTh, { width: "17%" }]}>Platform</Text>
              <Text style={[style.tableTh, { width: "55%" }]}>Reusable Boolean search string</Text>
              <Text style={[style.tableTh, { width: "28%" }]}>Sourcing intent</Text>
            </View>
            {sourcing.search_strings.map((item, index) => (
              <View
                key={index}
                style={index === sourcing.search_strings.length - 1 ? style.tableRowLast : style.tableRow}
                wrap={false}
              >
                <Text style={{ width: "17%", fontWeight: 700, color: C.ink, paddingRight: 4 }}>{item.platform}</Text>
                <Text style={[style.codeText, { width: "55%", paddingRight: 6 }]}>{item.query}</Text>
                <Text style={[style.meta, { width: "28%" }]}>{text(item.purpose, 90)}</Text>
              </View>
            ))}
          </View>
          <Text style={style.meta}>{envelope.sourcing_notice}</Text>
        </Section>

        {/* SECTION 05: SELECTION AND EVALUATION PLAN */}
        <Section num="05" title="Selection and Evaluation Plan" provenance="AI recommendation">
          <View style={style.columns}>
            <View style={[style.column, { flex: 1.08 }]}>
              <Text style={style.subLabel} minPresenceAhead={14}>
                Role-specific interview roadmap
              </Text>
              <View style={style.table}>
                <View style={style.tableHeader}>
                  <Text style={[style.tableTh, { width: rounds.length ? "68%" : "100%" }]}>
                    {rounds.length ? "Stage & objective" : "Recommended stages"}
                  </Text>
                  {rounds.length > 0 && (
                    <Text style={[style.tableTh, { width: "32%", textAlign: "right" }]}>Format</Text>
                  )}
                </View>
                {rounds.length ? (
                  rounds.map((round, index) => (
                    <View key={index} style={index === rounds.length - 1 ? style.tableRowLast : style.tableRow} wrap={false}>
                      <View style={{ width: "68%", paddingRight: 5 }}>
                        <Text style={{ fontWeight: 700, color: C.ink }}>
                          {index + 1}. {round.title}
                          {citations(round.evidence_ids)}
                        </Text>
                        <Text style={{ marginTop: 1 }}>{text(round.objective, 92)}</Text>
                        {detailed && (
                          <>
                            <Text style={[style.meta, { marginTop: 1.5 }]}>Criteria: {round.criteria.join(" · ")}</Text>
                            {round.questions.map((q, qi) => (
                              <Text key={qi} style={[style.meta, { marginTop: 1 }]}>
                                Q: {q.question} — Expected: {q.expected_answer}
                              </Text>
                            ))}
                          </>
                        )}
                      </View>
                      <View style={{ width: "32%", alignItems: "flex-end" }}>
                        <Text style={{ fontWeight: 600, color: C.indigo, fontSize: 7.4 }}>{round.duration_minutes} min</Text>
                        <Text style={[style.meta, { textAlign: "right" }]}>{round.interviewer}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  selection.interview_rounds.map((round, index) => (
                    <View
                      key={index}
                      style={index === selection.interview_rounds.length - 1 ? style.tableRowLast : style.tableRow}
                    >
                      <Text style={{ width: "100%" }}>
                        {index + 1}. {round}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </View>

            <View style={[style.column, { flex: 0.92 }]}>
              <ScorecardTable rows={selection.scorecard} />
            </View>
          </View>

          <View style={[style.columns, { marginTop: 2 }]}>
            <View style={style.column}>
              <View style={style.group}>
                <Text style={style.subLabel} minPresenceAhead={12}>
                  Screening criteria
                </Text>
                <Bullets items={sample(selection.resume_screening.map(item => item.criterion), 3)} />
              </View>
              <View style={style.knockoutBox} wrap={false}>
                <Text style={[style.subLabel, { color: C.red, marginBottom: 1.5 }]}>Knockout criteria (human verification)</Text>
                <Bullets items={selection.knockout_criteria.map(item => item.criterion)} color={C.red} />
              </View>
            </View>
            <View style={style.column}>
              <View style={style.group}>
                <Text style={style.subLabel} minPresenceAhead={12}>
                  Practical assessment
                </Text>
                <Text>{text(selection.technical_assessment.brief, 215)}</Text>
                {detailed && <Bullets items={selection.technical_assessment.deliverables} />}
              </View>
              <View style={style.guidanceBox} wrap={false}>
                <Text style={[style.subLabel, { color: C.indigo, marginBottom: 1.5 }]}>
                  Targeted interview guidance · {targetSourceLabel}
                </Text>
                <Text style={{ fontWeight: 600, color: C.ink }}>{text(targetQuestion, 150)}</Text>
                <Text style={[style.meta, { marginTop: 1.5 }]}>
                  <Text style={{ fontWeight: 600 }}>Look for: </Text>
                  {text(targetAnswer, 145)}
                </Text>
              </View>
            </View>
          </View>
        </Section>

        {/* SECTION 06: COMPENSATION INTELLIGENCE */}
        <Section num="06" title="Compensation Intelligence" provenance="Planning input vs. External evidence">
          <View style={style.columns}>
            <View style={style.column}>
              <Text style={style.subLabel} minPresenceAhead={12}>
                Recruiter budget (planning input)
              </Text>
              <Text style={{ fontWeight: 700, color: C.ink }}>
                {budgetLabel(budget, budgetKind)}
                {budget ? ` · ${basisLabel(budgetBasis)}` : ""}
              </Text>
              <Text style={style.meta}>{text(compensation.source_provenance, 120)}</Text>
              {compensation.budget_comparison && <Text style={{ marginTop: 1.5 }}>{text(compensation.budget_comparison, 185)}</Text>}
            </View>
            <View style={style.column}>
              <Text style={style.subLabel} minPresenceAhead={12}>
                Confidence: {capitalize(compensation.confidence)} (AI assessment)
              </Text>
              <Text>{text(compensation.rationale, 165)}</Text>
              {primaryCaveat && (
                <Text style={[style.meta, { marginTop: 1.5 }]}>
                  <Text style={{ fontWeight: 600 }}>Caveat: </Text>
                  {text(primaryCaveat, 130)}
                </Text>
              )}
            </View>
          </View>

          {cohorts.length ? (
            cohorts.map(cohort => {
              const comparable = Boolean(budget && budgetFactor && budget.currency === cohort.currency && budgetBasis === cohort.pay_basis);
              const budgetMin = comparable && budget ? budget.minimum * budgetFactor : 0;
              const budgetMax = comparable && budget ? budget.maximum * budgetFactor : 0;
              const rawMin = comparable ? Math.min(cohort.p25, budgetMin) : cohort.p25;
              const rawMax = comparable ? Math.max(cohort.p75, budgetMax) : cohort.p75;
              const span = Math.max(1, rawMax - rawMin);
              const axisMin = rawMin === rawMax ? Math.max(0, rawMin * 0.85) : Math.max(0, rawMin - span * 0.14);
              const axisMax = rawMin === rawMax ? Math.max(1, rawMax * 1.15) : rawMax + span * 0.14;
              const axisMid = (axisMin + axisMax) / 2;
              const plotLeft = 10;
              const plotRight = 502;
              const x = (value: number) =>
                axisMax === axisMin ? 256 : plotLeft + ((value - axisMin) / (axisMax - axisMin)) * (plotRight - plotLeft);

              const marketStart = x(cohort.p25);
              const marketEnd = x(cohort.p75);
              const medianX = x(cohort.median);
              const budgetStart = x(budgetMin);
              const budgetEnd = x(budgetMax);

              return (
                <View key={cohort.currency + cohort.pay_basis} style={style.compPlotBox} wrap={false}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 3 }}>
                    <Text style={{ fontWeight: 700, color: C.ink }}>
                      Observed market range (P25–P75) · {basisLabel(cohort.pay_basis)} · n={cohort.sample_size}
                      {citations(cohort.evidence_ids)}
                    </Text>
                    <Text style={{ fontWeight: 600, color: C.indigo }}>
                      {money(cohort.currency, cohort.p25)} – {integer.format(cohort.p75)} / annual · Median {money(cohort.currency, cohort.median)}
                    </Text>
                  </View>

                  <Svg width="100%" height={comparable ? 32 : 20} viewBox={comparable ? "0 0 512 32" : "0 0 512 20"}>
                    {/* Axis & ticks */}
                    <Line x1={plotLeft} y1={9} x2={plotRight} y2={9} stroke={C.line} strokeWidth={1.5} />
                    <Line x1={plotLeft} y1={5} x2={plotLeft} y2={13} stroke={C.subtle} strokeWidth={0.8} />
                    <Line x1={256} y1={6} x2={256} y2={12} stroke={C.line} strokeWidth={0.8} />
                    <Line x1={plotRight} y1={5} x2={plotRight} y2={13} stroke={C.subtle} strokeWidth={0.8} />

                    {/* Market P25-P75 band */}
                    <Line x1={marketStart} y1={9} x2={Math.max(marketStart + 2, marketEnd)} y2={9} stroke={C.indigo} strokeWidth={5} />
                    <Line x1={marketStart} y1={5} x2={marketStart} y2={13} stroke={C.indigo} strokeWidth={1.5} />
                    <Line x1={marketEnd} y1={5} x2={marketEnd} y2={13} stroke={C.indigo} strokeWidth={1.5} />
                    <Circle cx={medianX} cy={9} r={3.4} fill={C.ink} stroke={C.white} strokeWidth={1} />

                    {/* Comparable recruiter budget band */}
                    {comparable && (
                      <G>
                        <Line x1={plotLeft} y1={23} x2={plotRight} y2={23} stroke={C.line} strokeWidth={1} />
                        <Line
                          x1={budgetStart}
                          y1={23}
                          x2={Math.max(budgetStart + 2, budgetEnd)}
                          y2={23}
                          stroke={C.teal}
                          strokeWidth={4.5}
                        />
                        <Line x1={budgetStart} y1={19} x2={budgetStart} y2={27} stroke={C.teal} strokeWidth={1.5} />
                        <Line x1={budgetEnd} y1={19} x2={budgetEnd} y2={27} stroke={C.teal} strokeWidth={1.5} />
                      </G>
                    )}
                  </Svg>

                  <View style={style.axisRow}>
                    <Text style={style.meta}>{compactMoney(cohort.currency, Math.round(axisMin))}</Text>
                    <Text style={style.meta}>{compactMoney(cohort.currency, Math.round(axisMid))}</Text>
                    <Text style={style.meta}>{compactMoney(cohort.currency, Math.round(axisMax))}</Text>
                  </View>

                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                    <View style={style.legendLeft}>
                      <Svg width={10} height={6} viewBox="0 0 10 6">
                        <Line x1={0} y1={3} x2={10} y2={3} stroke={C.indigo} strokeWidth={4} />
                      </Svg>
                      <Text style={style.meta}>Indigo: employer-disclosed P25–P75</Text>
                    </View>
                    <View style={style.legendLeft}>
                      <Svg width={8} height={8} viewBox="0 0 8 8">
                        <Circle cx={4} cy={4} r={3} fill={C.ink} />
                      </Svg>
                      <Text style={style.meta}>Dot: median ({money(cohort.currency, cohort.median)})</Text>
                    </View>
                    {comparable ? (
                      <View style={style.legendLeft}>
                        <Svg width={10} height={6} viewBox="0 0 10 6">
                          <Line x1={0} y1={3} x2={10} y2={3} stroke={C.teal} strokeWidth={4} />
                        </Svg>
                        <Text style={style.meta}>
                          Green: annualized recruiter budget ({money(budget!.currency, budgetMin)}–{integer.format(budgetMax)})
                        </Text>
                      </View>
                    ) : (
                      <Text style={style.meta}>
                        Recruiter planning budget has no matched currency and pay basis for direct axis comparison.
                      </Text>
                    )}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={style.guidanceBox} wrap={false}>
              <Text style={{ fontWeight: 600, color: C.ink }}>
                Comparable market range unavailable ({market?.comparable_salary_count ?? 0} eligible employer disclosures).
              </Text>
              <Text style={style.meta}>
                Data needed: {sample(compensation.data_needed, 3).join(" · ")}
              </Text>
            </View>
          )}
        </Section>

        {/* EVIDENCE REFERENCES & GOVERNANCE */}
        <View style={style.governanceBox}>
          {refs.length > 0 && (
            <View style={{ marginBottom: 4.5, paddingBottom: 4, borderBottomWidth: 0.65, borderBottomColor: C.line }}>
              <Text style={style.subLabel} minPresenceAhead={12}>
                Evidence references (JSearch & Tavily)
              </Text>
              <View style={style.refGrid}>
                {refs.map((record, index) => {
                  const url = sourceUrl(record);
                  const provider = record.provider === "jsearch" ? "JSearch" : "Tavily";
                  const retrieved = record.retrieved_at.slice(0, 10);
                  const titleText = `[${index + 1}] ${text(record.title, 44)}`;
                  return (
                    <View style={style.refItem} key={record.id}>
                      <Text style={style.meta}>
                        {url ? (
                          <Link src={url} style={style.link}>
                            {titleText}
                          </Link>
                        ) : (
                          titleText
                        )}
                        {` · ${provider}`}
                        {record.employer ? ` · ${text(record.employer, 22)}` : ""}
                        {` · ${retrieved}`}
                      </Text>
                      {detailed && <Text style={style.meta}>{record.excerpt}</Text>}
                    </View>
                  );
                })}
              </View>
              {!detailed && records.length > refs.length && (
                <Text style={style.meta}>+{records.length - refs.length} additional source records in Complete JSON / Detailed Markdown.</Text>
              )}
            </View>
          )}

          <Text style={style.meta}>
            <Text style={{ fontWeight: 700, color: C.ink }}>Model & methodology: </Text>
            {envelope.model} ({envelope.mode}). Combines confirmed recruiter inputs and clarifications, AI role/selection recommendations, and validated external market records where available. Pay percentiles summarize comparable annualized employer disclosures.
          </Text>
          <Text style={[style.meta, { marginTop: 1.5 }]}>
            <Text style={{ fontWeight: 700, color: C.ink }}>Limitations: </Text>
            {text(envelope.verification_limitations.join(" "), 450)}
          </Text>
          <Text style={[style.meta, { marginTop: 2, fontWeight: 600, color: C.ink }]}>{envelope.disclaimer}</Text>
        </View>
      </PageFrame>
    </Document>
  );
}

export async function createExecutivePdf(report: ReportEnvelope) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(report)));
  const id =
    "HL-" +
    Array.from(new Uint8Array(digest).slice(0, 5), value => value.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  for (const compact of [false, true]) {
    const blob = await pdf(<ExecutiveDocument envelope={report} id={id} detailed={false} compact={compact} />).toBlob();
    if ((await PDFDocument.load(await blob.arrayBuffer())).getPageCount() === 2) {
      return { blob, filename: "hiringlens-executive.pdf" };
    }
  }
  const blob = await pdf(<ExecutiveDocument envelope={report} id={id} detailed />).toBlob();
  return { blob, filename: "hiringlens-detailed-executive.pdf" };
}
