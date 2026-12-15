import type { Analysis, Example, GenerateInput, HealthStatus, HiringRequest, ReportEnvelope } from "../types/hiring";

export class ApiError extends Error {
  constructor(message: string, public recovery: string, public code: string) {
    super(message);
  }
}

async function request(path: string, body?: unknown, signal?: AbortSignal): Promise<Response> {
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      signal,
      ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("HiringLens could not connect to the backend.", "Check that the FastAPI server is running, then try again.", "connection");
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiError(
      payload?.error?.message || "The backend could not complete this request.",
      payload?.error?.recovery || "Check the server and try again.",
      payload?.error?.code || "request_failed",
    );
  }
  return response;
}

async function json<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await request(path, body, signal);
  try {
    return await response.json() as T;
  } catch {
    throw new ApiError("The server response could not be read.", "Check the backend connection and retry.", "invalid_response");
  }
}

export function saveReportFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const api = {
  status: () => json<HealthStatus>("/health"),
  examples: () => json<Example[]>("/v1/examples"),
  analyze: (input: HiringRequest, signal: AbortSignal) => json<Analysis>("/v1/hiring/analyze", input, signal),
  report: (input: GenerateInput, signal: AbortSignal) => json<ReportEnvelope>("/v1/hiring/generate-report", input, signal),
  validatedExport: (report: ReportEnvelope) => json<ReportEnvelope>("/v1/hiring/export", { report, format: "json" }),
  export: async (report: ReportEnvelope, format: "json" | "markdown") => {
    const response = await request("/v1/hiring/export", { report, format });
    saveReportFile(await response.blob(), "hiringlens-report." + (format === "markdown" ? "md" : "json"));
  },
};

