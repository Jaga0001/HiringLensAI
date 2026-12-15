import type { HiringRequest } from "../../types/hiring";

export const contextFields = ["location", "budget", "seniority", "industry", "employment", "objective"] as const;
export type ContextField = typeof contextFields[number];
export const contextLabels: Record<ContextField, string> = {
  location: "Location", budget: "Budget", seniority: "Seniority", industry: "Industry",
  employment: "Employment type", objective: "Business objective",
};

export function contextFromRequest(input?: HiringRequest) {
  const context = input?.business_context ?? "";
  const seniorityLine = /^Seniority: ([^\n]+)(?:\n\n|$)/.exec(context);
  const objective = context.slice(seniorityLine?.[0].length ?? 0).replace(/^Business objective:\n/, "");
  return {
    location: input?.location ?? "", industry: input?.company ?? "", employment: input?.employment_type ?? "",
    seniority: seniorityLine?.[1] ?? "", objective,
    minimum: input?.budget ? String(input.budget.minimum) : "",
    maximum: input?.budget ? String(input.budget.maximum) : "",
    currency: input?.budget?.currency ?? "", period: input?.budget?.period ?? "annual",
  } as const;
}

export type RequestContext = { -readonly [Key in keyof ReturnType<typeof contextFromRequest>]: ReturnType<typeof contextFromRequest>[Key] };

export function hasBudget(values: RequestContext) {
  return Boolean(values.minimum.trim() || values.maximum.trim() || values.currency.trim());
}

export function toHiringRequest(request: string, values: RequestContext, urgency?: string): HiringRequest | { field: ContextField; message: string } {
  const seniority = values.seniority.trim();
  const objective = values.objective.trim();
  const businessContext = seniority
    ? `Seniority: ${seniority}${objective ? `\n\nBusiness objective:\n${objective}` : ""}`
    : objective;
  if (businessContext.length > 1500) {
    return { field: "objective", message: "Use 1,500 characters or fewer for seniority and the business objective combined, including their labels." };
  }

  let budget: HiringRequest["budget"];
  if (hasBudget(values)) {
    const minimum = Number(values.minimum);
    const maximum = Number(values.maximum);
    const currency = values.currency.trim().toUpperCase();
    if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum <= 0 || maximum < minimum || maximum > 1e9) {
      return { field: "budget", message: "Enter a positive minimum and a maximum at or above it, up to 1 billion." };
    }
    if (!/^[A-Z]{3}$/.test(currency)) return { field: "budget", message: "Enter a three-letter currency code, such as USD or INR." };
    budget = { minimum, maximum, currency, period: values.period };
  }

  return {
    request, urgency, budget, location: values.location.trim() || undefined,
    company: values.industry.trim() || undefined, employment_type: values.employment || undefined,
    business_context: businessContext || undefined,
  };
}
