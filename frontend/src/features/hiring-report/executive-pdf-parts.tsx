import { Circle, Font, Line, Page, Path, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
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

export const C = {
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

export const style = StyleSheet.create({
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

export const shorten = (value: string, limit: number) =>
  value.length > limit ? value.slice(0, limit).replace(/\s+\S*$/, "").trimEnd() + "…" : value;

export function firstSentenceOrShorten(value: string, limit: number) {
  if (value.length <= limit) return value;
  const match = value.match(/^[^.!?]+[.!?]/);
  if (match && match[0].length <= limit) return match[0];
  return shorten(value, limit);
}

export const integer = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

export function money(currency: string, value: number) {
  return `${currency} ${integer.format(value)}`;
}

export function compactMoney(currency: string, value: number) {
  if (Math.abs(value) >= 1000 && value % 1000 === 0) return `${currency} ${integer.format(value / 1000)}k`;
  return money(currency, value);
}

export function budgetLabel(budget: Budget | null, kind?: string | null) {
  if (!budget) return "Unconfirmed";
  const low = money(budget.currency, budget.minimum);
  const high = integer.format(budget.maximum);
  const prefix = kind === "cap" ? "Up to " : kind === "target" ? "Target " : "";
  return `${prefix}${low}${budget.minimum === budget.maximum ? "" : "–" + high} / ${budget.period}`;
}

export const basisLabel = (value?: string) =>
  value === "base" ? "Base pay" : value === "total" ? "Total compensation" : "Pay basis unspecified";

export const capitalize = (value: string) => (value ? value[0].toUpperCase() + value.slice(1) : value);

function BrandMark() {
  return (
    <Svg width={13} height={13} viewBox="0 0 16 16">
      <Rect x={0.5} y={0.5} width={15} height={15} rx={3.5} fill={C.indigo} />
      <Circle cx={7.2} cy={7.2} r={3.4} stroke={C.white} strokeWidth={1.6} fill="none" />
      <Line x1={9.8} y1={9.8} x2={12.4} y2={12.4} stroke={C.white} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}

export function Bullets({ items, color = C.indigo }: { items: string[]; color?: string }) {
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

export function Section({ num, title, provenance, children }: { num: string; title: string; provenance: string; children: ReactNode }) {
  return (
    <View style={style.section}>
      <SectionHeader num={num} title={title} provenance={provenance} />
      {children}
    </View>
  );
}

export function PageFrame({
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

export function HealthDonut({ counts }: { counts: { label: string; value: number; color: string }[] }) {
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

export function ScorecardTable({ rows }: { rows: ReportEnvelope["report"]["selection"]["scorecard"] }) {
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

export function sourceUrl(record: MarketEvidence) {
  try {
    const url = new URL(record.source_url ?? "");
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}

export function findTargetRound(rounds: NonNullable<ReportEnvelope["interview_roadmap"]>) {
  return Math.max(0, rounds.findIndex(item => /technical|coding|practical|work sample/i.test(item.title)));
}
