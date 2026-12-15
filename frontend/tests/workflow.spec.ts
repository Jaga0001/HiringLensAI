import { expect, test, type Page } from "@playwright/test";
import type { MarketEvidence, MarketIntelligence } from "../src/types/hiring";

async function chooseExample(page: Page, label: string) {
  await page.getByRole("button", { name: label, exact: true }).click();
}

async function start(page: Page, label: string) {
  await page.goto("/");
  await expect(page).toHaveTitle("Thinkbridge");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await expect(page.getByLabel("Business objective context")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Thinkbridge home" })).toBeVisible();
  await expect(page.getByText("Demo mode", { exact: true })).toBeVisible();
  await chooseExample(page, label);
  await page.getByRole("button", { name: "Analyze requirement" }).click();
  await expect(page.getByRole("heading", { name: "Requirement health check", exact: true })).toBeVisible();
}

test("vague brief shows interactive clarifications, traceable evidence, six sections and exports", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await start(page, "Vague hiring requirement");
  await expect(page.getByText("Clarification recommended")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Already in the request" })).toBeHidden();
  await page.getByRole("button", { name: "Copy summary" }).click();
  await expect(page.getByRole("status")).toHaveText("Copied");
  const healthSummary = await page.evaluate(() => navigator.clipboard.readText());
  expect(healthSummary).toContain("Hiring request health check");
  expect(healthSummary.split("\n").length).toBeLessThanOrEqual(6);
  await page.getByText("See evidence and all findings", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Already in the request" })).toBeVisible();
  await page.getByRole("button", { name: "Review clarifications" }).click();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeDisabled();
  const firstAnswer = page.getByRole("textbox", { name: /which workflow/i });
  await firstAnswer.fill("Triage support tickets and reduce reassignment.");
  await firstAnswer.press("Control+Enter");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Other", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Your answer" })).toBeFocused();
  await page.getByRole("textbox", { name: "Your answer" }).fill("Prototype with internal users first.");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Previous question" }).click();
  await expect(page.getByRole("textbox", { name: "Your answer" })).toHaveValue("Prototype with internal users first.");
  await page.getByRole("button", { name: "Prototype first", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Supported individual contributor", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Skip question", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Use this assumption?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Accept", exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Accept", exact: true }).first().click();
  await page.getByRole("button", { name: "Review answers", exact: true }).click();
  const reportResponse = page.waitForResponse(response => response.url().endsWith("/generate-report"));
  await page.getByRole("button", { name: "Generate Hiring Report" }).click();
  const report = (await (await reportResponse).json()).report;
  await expect(page.getByRole("heading", { name: "Executive summary" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Interview rounds" })).toBeVisible();
  await expect(page.getByText("Round 1", { exact: true })).toBeVisible();
  await expect(page.getByText("Round 2", { exact: true })).toBeVisible();
  await expect(page.getByText("Recommended next step", { exact: true })).toBeVisible();
  await expect(page.locator(".dash-metric strong")).toHaveText([
    report.requirement_health.confirmed_requirements.length, report.requirement_health.remaining_unknowns.length,
    report.requirement_health.ambiguities.length, report.requirement_health.contradictions.length,
  ].map(String));
  await page.getByRole("button", { name: "View Executive summary details" }).click();
  await expect(page.getByRole("dialog")).toContainText("Triage support tickets and reduce reassignment.");
  await page.getByRole("dialog").getByText("Why this recommendation?", { exact: true }).click();
  await expect(page.locator("blockquote:visible").filter({ hasText: "Triage support tickets and reduce reassignment." })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "View Executive summary details" })).toBeFocused();
  const navigation = page.getByRole("navigation", { name: "Report views" });
  for (const size of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    for (const heading of ["Overview", "Requirement Health Check", "Role Definition", "Candidate Target", "Sourcing Plan", "Selection Plan", "Compensation"]) {
      await navigation.getByRole("button", { name: heading, exact: true }).click();
      await expect(page.getByRole("heading", { name: heading, exact: true, level: 1 })).toBeVisible();
      expect(await page.evaluate(() => ({
        pageOverflow: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
        contentOverflow: document.querySelector("main")!.scrollWidth > document.querySelector("main")!.clientWidth,
      }))).toEqual({ pageOverflow: false, contentOverflow: false });
      if (heading === "Overview") expect(await page.locator("main").evaluate(main => main.scrollHeight > main.clientHeight)).toBe(false);
    }
  }
  await navigation.getByRole("button", { name: "Selection Plan" }).click();
  await expect(page.getByText("100% total weight")).toBeVisible();
  await page.getByRole("button", { name: "View Interview scorecard details" }).click();
  await expect(page.getByRole("heading", { name: "Structured interview scorecard" })).toBeVisible();
  await page.keyboard.press("Escape");
  await navigation.getByRole("button", { name: "Sourcing Plan" }).click();
  await expect(page.getByRole("main").getByText("Sourcing strategy only. No live candidate search has been performed.")).toBeVisible();
  await page.getByRole("button", { name: "Copy LinkedIn search" }).click();
  await expect(page.getByRole("button", { name: "Copy LinkedIn search" })).toHaveText("Copied");
  await page.locator("summary").filter({ hasText: "Export report" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Detailed Markdown", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("hiringlens-report.md");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  const picker = page.getByRole("combobox", { name: "Report section" });
  await expect(picker).toBeVisible();
  await expect(navigation).toBeHidden();
  await picker.focus();
  await picker.selectOption("overview");
  await expect(picker).toBeFocused();
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const overviewDetails = page.getByRole("button", { name: "View Executive summary details" });
  await overviewDetails.click();
  await expect(page.getByRole("dialog", { name: "Executive summary" })).toBeVisible();
  const closeDetails = page.getByRole("button", { name: "Close details" });
  expect((await closeDetails.boundingBox())?.width).toBeGreaterThanOrEqual(44);
  await page.keyboard.press("Escape");
  await expect(overviewDetails).toBeFocused();
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.getByRole("heading", { name: "Hiring intelligence report", level: 1 })).toBeVisible();
  await expect(page.getByText("First 90 days", { exact: true })).toBeVisible();
});

test("editing the brief or a clarification invalidates the previous report", async ({ page }) => {
  await start(page, "Vague hiring requirement");
  await page.getByRole("button", { name: "Review clarifications" }).click();
  await page.getByRole("button", { name: "Review answers", exact: true }).click();
  await expect(page.getByRole("button", { name: "Generate Hiring Report" })).toBeDisabled();
  await page.getByRole("button", { name: "Continue with unresolved items" }).click();
  await page.getByRole("button", { name: "View Requirement completeness details" }).click();
  await expect(page.getByRole("heading", { name: "Unanswered questions" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Edit clarifications" }).click();
  await page.getByRole("textbox", { name: /which workflow/i }).fill("Prioritize support routing.");
  await page.getByText("Workflow", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Intelligence Report" })).toBeDisabled();
  await page.getByRole("button", { name: "Hiring Request" }).click();
  await page.getByRole("textbox", { name: /What are you hiring for/ }).fill("We need a senior data engineer to support a production pipeline.");
  await expect(page.getByRole("button", { name: "Health Check", exact: true })).toBeDisabled();
});

test("budget and named interview rounds carry through from clarifications", async ({ page }) => {
  await start(page, "Vague hiring requirement");
  await page.getByRole("button", { name: "Review clarifications" }).click();
  for (let index = 0; index < 3; index++) {
    await page.getByRole("button", { name: "Skip question", exact: true }).click();
  }
  await page.getByRole("textbox", { name: /what location.*budget/i })
    .fill("Budget is 18–24 LPA CTC. Interview rounds: recruiter screen → coding → HR.");
  await page.getByRole("button", { name: "Review answers", exact: true }).click();
  await page.getByRole("button", { name: "Continue with unresolved items" }).click();
  const navigation = page.getByRole("navigation", { name: "Report views" });
  await navigation.getByRole("button", { name: "Compensation", exact: true }).click();
  const main = page.getByRole("main");
  await expect(main.getByText("Budget from clarifications · Total compensation", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "View Compensation range details" }).click();
  const drawer = page.getByRole("dialog", { name: "Compensation" });
  await drawer.getByText("Budget clarification answer", { exact: true }).click();
  await expect(drawer.getByText("Budget is 18–24 LPA CTC.", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await navigation.getByRole("button", { name: "Selection Plan", exact: true }).click();
  await expect(main.getByText("Recruiter screen", { exact: true })).toBeVisible();
  await expect(main.getByText("Coding interview", { exact: true })).toBeVisible();
  await expect(main.getByText("HR and offer alignment", { exact: true })).toBeVisible();
});

test("validation, fairness, and a ready brief have distinct paths on tablet", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/");
  await page.getByRole("button", { name: "Analyze requirement" }).click();
  await expect(page.getByText("Describe the role in at least 20 characters.")).toBeVisible();
  await page.getByRole("textbox", { name: /What are you hiring for/ }).fill("We need a production AI engineer. Female candidates only and photograph required.");
  await page.getByRole("button", { name: "Analyze requirement" }).click();
  await expect(page.getByText("Needs fairness review")).toBeVisible();
  await expect(page.getByRole("button", { name: "Review clarifications" })).toHaveCount(0);
  await page.getByRole("button", { name: "New analysis" }).click();
  await chooseExample(page, "Detailed hiring requirement");
  await page.getByRole("button", { name: "Budget", exact: true }).click();
  await page.getByLabel("Minimum", { exact: true }).fill("82000");
  await page.getByLabel("Maximum", { exact: true }).fill("106000");
  await page.getByLabel("Currency", { exact: true }).fill("USD");
  await page.getByRole("button", { name: "Analyze requirement" }).click();
  await expect(page.getByText("Ready to plan")).toBeVisible();
  await page.getByRole("button", { name: "Review clarifications" }).click();
  await expect(page.getByText("No clarification required")).toBeVisible();
  await page.getByRole("button", { name: "Generate Hiring Report" }).click();
  await expect(page.getByText("Recommended next step", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Report views" }).getByRole("button", { name: "Compensation", exact: true }).click();
  const [minimum, maximum] = await page.evaluate(() => [82000, 106000].map(number => new Intl.NumberFormat(undefined, {
    style: "currency", currency: "USD", maximumFractionDigits: 2,
  }).format(number)));
  const compensationView = page.getByRole("main");
  await expect(compensationView.getByText(minimum, { exact: true })).toBeVisible();
  await expect(compensationView.getByText(maximum, { exact: true })).toBeVisible();
  await expect(compensationView.locator(".dash-budget-plot .recharts-scatter-symbol")).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 844 });
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasOverflow).toBe(false);
});

test("an analysis error has an explicit retry and preserves the form", async ({ page }) => {
  await page.route("**/api/v1/hiring/analyze", async route => route.fulfill({
    status: 504,
    json: { error: { code: "provider_timeout", message: "The AI provider timed out.", recovery: "Retry the current step." } },
  }), { times: 1 });
  await page.goto("/");
  await chooseExample(page, "Vague hiring requirement");
  await page.getByRole("button", { name: "Analyze requirement" }).click();
  await expect(page.getByRole("alert")).toContainText("The AI provider timed out.");
  await expect(page.getByRole("textbox", { name: /What are you hiring for/ })).toHaveValue(/agent workflows/);
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Requirement health check", exact: true })).toBeVisible();
});

test("request workspace fits desktop, preserves conflicts and submits optional context once", async ({ page }) => {
  const requests: unknown[] = [];
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/v1/hiring/analyze", async route => {
    requests.push(route.request().postDataJSON());
    await gate;
    await route.continue();
  });
  await page.goto("/");
  const brief = page.getByRole("textbox", { name: "What are you hiring for?" });
  await expect(brief).toBeVisible();
  await expect(page.getByRole("button", { name: "Contradictory hiring requirement" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Intelligence Report" })).toBeDisabled();
  await expect(page.getByLabel("Location context")).toHaveCount(0);

  for (const viewport of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    expect(await page.evaluate(() => {
      const pane = document.querySelector(".request-form .request-scroll")!;
      return [document.documentElement.scrollWidth > innerWidth, document.documentElement.scrollHeight > innerHeight,
        pane.scrollWidth > pane.clientWidth, pane.scrollHeight > pane.clientHeight];
    })).toEqual([false, false, false, false]);
  }

  const initialHeight = await brief.evaluate(element => element.clientHeight);
  await brief.fill(Array.from({ length: 12 }, (_, index) => `Responsibility ${index + 1}`).join("\n"));
  expect(await brief.evaluate(element => element.clientHeight)).toBeGreaterThan(initialHeight);
  await chooseExample(page, "Contradictory hiring requirement");
  const example = await brief.inputValue();
  expect(example).toContain("junior AI engineer");
  expect(requests).toHaveLength(0);

  for (const [chip, value] of [["Location", "Chennai, hybrid"], ["Seniority", "Senior IC"], ["Industry", "Financial services"], ["Business objective", "Improve response quality"]]) {
    await page.getByRole("button", { name: chip, exact: true }).click();
    await page.getByRole("textbox", { name: chip, exact: true }).fill(value);
  }
  await page.getByRole("button", { name: "Employment type", exact: true }).click();
  await page.getByRole("combobox", { name: "Employment type", exact: true }).selectOption("Contract");
  await page.getByRole("button", { name: "Budget", exact: true }).click();
  await page.getByLabel("Minimum", { exact: true }).fill("95000");
  await page.getByLabel("Maximum", { exact: true }).fill("60000");
  await page.getByLabel("Currency", { exact: true }).fill("usd");
  await page.getByRole("button", { name: "Analyze requirement", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("a maximum at or above it");
  expect(requests).toHaveLength(0);
  await page.getByLabel("Maximum", { exact: true }).fill("120000");

  try {
    await page.getByRole("button", { name: "Analyze requirement", exact: true }).click();
    await expect(page.getByRole("button", { name: "Analyzing requirement…" })).toBeDisabled();
    await expect.poll(() => requests.length).toBe(1);
    expect(requests[0]).toEqual({
      request: example, location: "Chennai, hybrid", company: "Financial services", employment_type: "Contract",
      business_context: "Seniority: Senior IC\n\nBusiness objective:\nImprove response quality",
      budget: { minimum: 95000, maximum: 120000, currency: "USD", period: "annual" },
    });
  } finally { release(); }

  await expect(page.getByRole("heading", { name: "Requirement health check", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Health Check", exact: true })).toHaveAttribute("aria-current", "step");
  await page.getByText("See evidence and all findings", { exact: true }).click();
  await expect(page.getByText(/brief pairs competing expectations/)).toBeVisible();
  await page.getByRole("button", { name: "Edit request", exact: true }).click();
  await expect(brief).toHaveValue(example);
  await expect(page.getByRole("button", { name: "Seniority, added" })).toBeVisible();
  await page.getByRole("button", { name: "Clear brief" }).click();
  await expect(brief).toHaveValue("");
  await expect(page.getByRole("button", { name: "Seniority, added" })).toBeVisible();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByRole("button", { name: "Seniority", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("research is automatic and demo reports label unavailable evidence", async ({ page }) => {
  await start(page, "Detailed hiring requirement");
  await page.getByRole("button", { name: "Review clarifications", exact: true }).click();
  await expect(page.getByRole("switch", { name: "Fetch Market Intelligence", exact: true })).toHaveCount(0);
  const outgoing = page.waitForRequest(request => request.url().endsWith("/generate-report"));
  await page.getByRole("button", { name: "Generate Hiring Report" }).click();
  expect((await outgoing).postDataJSON().fetch_market_intelligence).toBeUndefined();
  await page.getByRole("navigation", { name: "Report views" }).getByRole("button", { name: "Sourcing Plan" }).click();
  await expect(page.getByRole("main").getByText("Demo mode does not fetch external market evidence.")).toBeVisible();
  await page.getByRole("button", { name: "View Research coverage details" }).click();
  await expect(page.getByRole("dialog")).toContainText("JSearch postings: Not queried");
  await expect(page.getByRole("dialog").getByRole("link", { name: "Original source" })).toHaveCount(0);
});

test("the market dashboard renders populated evidence and clickable citations", async ({ page }) => {
  const postings: MarketEvidence[] = Array.from({ length: 5 }, (_, index) => ({
    id: `job-${String(index + 1).padStart(24, "0")}`, provider: "jsearch", kind: "job_posting",
    title: "Senior Data Engineer", source_url: `https://example.com/test-postings/${index + 1}`,
    excerpt: "This browser fixture lists Python and SQL for a data engineer.", retrieved_at: "2026-12-15T00:00:00Z",
    quality: "matched_posting", employer: `Test employer ${index % 3}`, location: "Chicago, IL", seniority: "senior",
    skills: ["Python", "SQL"], salary: { currency: "USD", minimum: 90000 + index * 1000, maximum: 130000 + index * 1000,
      median: null, source_period: "YEAR", sample_size: null },
  }));
  const practice: MarketEvidence = {
    ...postings[0], id: "web-000000000000000000000001", provider: "tavily", kind: "web_research", quality: "search_excerpt",
    title: "Company interview process", source_url: "https://amazon.jobs/interview/data-engineer",
    excerpt: "A technical interview uses a data pipeline work sample.", published_at: "2026-11-18T00:00:00Z",
    research_use: "interview_practice", skills: [], salary: null,
  };
  const market: MarketIntelligence = {
    status: "partial", scope: null, job_status: "available", research_status: "not_configured", estimate_status: "no_matches",
    comparable_jobs: 5, comparable_salary_count: 5, skills: [{ name: "Python", count: 5 }, { name: "SQL", count: 5 }],
    employers: [{ name: "Test employer 0", count: 2 }, { name: "Test employer 1", count: 2 }, { name: "Test employer 2", count: 1 }],
    salary_ranges: [{ currency: "USD", sample_size: 5, p25: 111000, median: 112000, p75: 113000, evidence_ids: postings.map(item => item.id) }],
    evidence: [...postings, practice], recommendations: [{ action: "review_skills", evidence_ids: [postings[0].id] }], notes: [],
  };
  await page.route("**/api/v1/hiring/generate-report", async route => {
    const original = await route.fetch();
    const report = await original.json();
    report.report.compensation.range = { minimum: 100000, maximum: 125000, currency: "USD", period: "annual" };
    report.interview_roadmap[0].evidence_ids = [practice.id];
    report.interview_roadmap[0].documented_practice_ids = [practice.id];
    await route.fulfill({ response: original, json: { ...report, market_intelligence: market } });
  });
  await start(page, "Detailed hiring requirement");
  await page.getByRole("button", { name: "Review clarifications", exact: true }).click();
  await page.getByRole("button", { name: "Generate Hiring Report" }).click();
  await page.getByRole("button", { name: "View Interview rounds details" }).click();
  const roadmap = page.getByRole("dialog", { name: "Interview roadmap" });
  await expect(roadmap.getByText("Sample questions and expected answers").first()).toBeVisible();
  await roadmap.getByRole("link", { name: practice.id }).click();
  await expect(roadmap.getByText("Publication date:", { exact: false })).toBeVisible();
  await expect(roadmap.getByRole("link", { name: "Original source", exact: true })).toHaveAttribute("href", practice.source_url!);
  await page.keyboard.press("Escape");
  const nav = page.getByRole("navigation", { name: "Report views" });
  await nav.getByRole("button", { name: "Role Definition" }).click();
  const main = page.getByRole("main");
  await expect(main.getByText("Mentions in 5 comparable postings.", { exact: false })).toBeVisible();
  await nav.getByRole("button", { name: "Sourcing Plan" }).click();
  await expect(main.getByText("Test employer 0", { exact: true })).toBeVisible();
  await nav.getByRole("button", { name: "Compensation" }).click();
  await expect(main.locator(".market-pay-row").filter({ hasText: "Employer disclosures" }).locator(".recharts-scatter-symbol")).toHaveCount(3);
  await expect(main.locator(".market-pay-row").filter({ hasText: "Planning budget" }).locator(".recharts-scatter-symbol")).toHaveCount(2);
  for (const size of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    expect(await main.evaluate(element => (
      document.documentElement.scrollHeight <= innerHeight && element.scrollWidth <= element.clientWidth
    ))).toBe(true);
  }
  await page.getByRole("button", { name: "View Market pay comparison details" }).click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("link", { name: postings[0].id, exact: true }).first().click();
  await expect(drawer.getByRole("link", { name: "Original source", exact: true })).toHaveAttribute("href", postings[0].source_url!);
});

