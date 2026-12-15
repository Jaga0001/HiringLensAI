import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFRawStream, PDFString } from "pdf-lib";
import type { MarketEvidence, ReportEnvelope } from "../src/types/hiring";

function withEvidence(report: ReportEnvelope) {
  const at = report.generated_at;
  const postings: MarketEvidence[] = Array.from({ length: 5 }, (_, i) => ({
    id: "job-" + String(i + 1).padStart(24, "0"), provider: "jsearch", kind: "job_posting",
    title: "Data engineer", source_url: `https://example.com/postings/${i + 1}`, excerpt: "PDF test fixture",
    retrieved_at: at, published_at: at, quality: "matched_posting", employer: `Example employer ${i + 1}`,
    location: "Chicago", seniority: "senior", skills: ["SQL"], employment_type: "Full-time",
    salary: { currency: "USD", minimum: 100000 + i * 1000, maximum: 120000 + i * 1000, median: null,
      source_period: "YEAR", sample_size: null, pay_basis: "base" },
  }));
  const study: MarketEvidence = {
    id: "web-" + "1".repeat(24), provider: "tavily", kind: "web_research", title: "Example salary study",
    source_url: "https://example.org/survey", excerpt: "PDF test fixture", retrieved_at: at, published_at: at,
    quality: "search_excerpt", research_use: "salary_study", employer: null, location: "Chicago", seniority: "unknown", skills: [], salary: null,
  };
  report.market_intelligence = {
    status: "available", scope: { title: "Data engineer", city: "Chicago", region: "IL", country: "US", seniority: "senior",
      employment_type: "Full-time", skills: ["SQL"] },
    job_status: "available", research_status: "available", estimate_status: "no_matches", pay_method: "dated_cohorts",
    comparable_jobs: 5, comparable_salary_count: 5, skills: [{ name: "SQL", count: 5 }], employers: [],
    salary_ranges: [{ currency: "USD", pay_basis: "base", sample_size: 5, p25: 111000, median: 112000, p75: 113000,
      evidence_ids: postings.map(record => record.id) }],
    evidence: [...postings, study], recommendations: [], notes: [],
  };
  return report;
}

for (const scenario of ["Vague", "Detailed", "Contradictory", "Evidence-rich", "Overflow"]) {
  test(`executive PDF for ${scenario}`, async ({ page }, testInfo) => {
    if (scenario === "Evidence-rich" || scenario === "Overflow") {
      await page.route("**/api/v1/hiring/generate-report", async route => {
        const response = await route.fetch();
        const data: ReportEnvelope = await response.json();
        if (scenario === "Overflow") data.report.requirement_health.contradictions = Array.from({ length: 15 }, (_, i) => ({
          item: `Critical issue ${i + 1}. ` + "Review the workload and team capacity with the hiring manager before approving the requirement. ".repeat(10).trim(),
          impact: "The search may be delayed.",
        }));
        await route.fulfill({ response, json: scenario === "Evidence-rich" ? withEvidence(data) : data });
      });
    }
    await page.goto("/");
    const example = scenario === "Evidence-rich" || scenario === "Overflow" ? "Detailed" : scenario;
    await page.getByRole("button", { name: `${example} hiring requirement`, exact: true }).click();
    if (scenario === "Evidence-rich") {
      await page.getByRole("textbox", { name: /what are you hiring for/i }).fill(
        "We need a senior data engineer in Chicago, IL, US to own production SQL and Python data pipelines for analytics. Full-time. Planning budget USD 105,000 to USD 116,000 annually in base pay.",
      );
    }
    await page.getByRole("button", { name: "Analyze requirement" }).click();
    await page.getByRole("button", { name: "Review clarifications" }).click();
    const needsReview = example !== "Detailed" || scenario === "Evidence-rich";
    if (needsReview) await page.getByRole("button", { name: "Review answers", exact: true }).click();
    await page.getByRole("button", { name: needsReview ? "Continue with unresolved items" : "Generate Hiring Report" }).click();
    await page.locator("summary").filter({ hasText: "Export report" }).click();
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: "Executive PDF", exact: true }).click();
    const download = await pending;
    const path = testInfo.outputPath(`${scenario}.pdf`);
    await download.saveAs(path);
    expect(download.suggestedFilename()).toBe(scenario === "Overflow" ? "hiringlens-detailed-executive.pdf" : "hiringlens-executive.pdf");
    const doc = await PDFDocument.load(await readFile(path));
    if (scenario === "Overflow") expect(doc.getPageCount()).toBeGreaterThan(2);
    else expect(doc.getPageCount()).toBe(2);
    for (const sheet of doc.getPages()) {
      expect(sheet.getWidth()).toBeCloseTo(595.28, 1);
      expect(sheet.getHeight()).toBeCloseTo(841.89, 1);
      expect(String(sheet.node.Resources()?.lookup(PDFName.of("Font")))).toContain("/F");
      const content = sheet.node.Contents();
      const streams = content instanceof PDFArray ? content.asArray().map(ref => doc.context.lookup(ref)) : [content];
      const operators = streams.filter((stream): stream is PDFRawStream => stream instanceof PDFRawStream)
        .map(stream => Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1")).join("\n");
      expect(operators).toMatch(/\bBT\b/);
      expect(operators).toMatch(/\b(?:Tj|TJ)\b/);
      expect(operators).toMatch(/(?:\bl|\bc)\s/);
    }
    if (scenario === "Evidence-rich") {
      const annotations = doc.getPages()[1].node.Annots()?.asArray() ?? [];
      const links = annotations.map(ref => {
        const action = doc.context.lookup(ref, PDFDict).lookupMaybe(PDFName.of("A"), PDFDict);
        const uri = action?.lookup(PDFName.of("URI"));
        return uri instanceof PDFString || uri instanceof PDFHexString ? uri.decodeText() : "";
      });
      expect(links).toContain("https://example.org/survey");
      expect(links).toContain("https://example.com/postings/1");
    }
  });
}
