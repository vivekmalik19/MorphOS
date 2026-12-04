import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  ALL_WIDGET_IDS,
  WIDGET_REGISTRY,
  isValidWidgetId,
  resolveSupportedSize,
  validateAdaptiveLayout,
} from "@/lib/adaptive/widget-registry";
import type {
  AdaptiveLayoutConfig,
  AdaptiveWidgetState,
  WidgetSize,
  WorkspaceMode,
} from "@/types/adaptive";

export const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";
export const DEFAULT_GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_TIMEOUT_MS = 30_000;
const GEMINI_MAX_OUTPUT_TOKENS = 2048;
const FAILOVER_BACKOFF_MS = 400;
const MIN_FAILOVER_REMAINING_MS = 5_000;
const MODEL_CAPABILITY_CACHE_TTL_MS = 10 * 60 * 1000;

const VALID_MODES: WorkspaceMode[] = [
  "default",
  "investigation",
  "analytics",
  "monitoring",
];

const MODE_LABELS: Record<WorkspaceMode, string> = {
  default: "Executive Overview",
  investigation: "Investigation Mode",
  analytics: "Business Analytics",
  monitoring: "System Monitoring",
};

const VALID_FOCUS_FILTERS = new Set([
  "All",
  "Completed",
  "Pending",
  "Failed",
  "investigation",
  "monitoring",
]);

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    intent: {
      type: Type.STRING,
      description: "Concise restatement of the user's objective.",
    },
    workspaceMode: {
      type: Type.STRING,
      enum: VALID_MODES,
      description:
        "Closest workspace mode: investigation, analytics, monitoring, or default.",
    },
    dashboardTitle: {
      type: Type.STRING,
      description:
        "Short, task-specific dashboard heading (3 to 7 words).",
    },
    dashboardDescription: {
      type: Type.STRING,
      description:
        "One concise sentence explaining what this adapted workspace focuses on.",
    },
    explanation: {
      type: Type.STRING,
      description:
        "Short explanation of why these widgets were prioritized, resized, or hidden.",
    },
    widgets: {
      type: Type.ARRAY,
      description:
        "Ordered configuration for registered widgets. Prioritize relevant widgets first (priority 1, 2, ...), hide irrelevant ones (visible: false).",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            enum: ALL_WIDGET_IDS,
          },
          visible: {
            type: Type.BOOLEAN,
          },
          priority: {
            type: Type.INTEGER,
          },
          size: {
            type: Type.STRING,
            enum: ["small", "medium", "large"],
          },
          focusFilter: {
            type: Type.STRING,
            enum: [
              "All",
              "Completed",
              "Pending",
              "Failed",
              "investigation",
              "monitoring",
            ],
            description:
              "Optional filter hint: Failed/Completed/Pending/All for transactions-ledger; investigation/monitoring for recent-events.",
          },
        },
        required: ["id", "visible", "priority", "size"],
      },
    },
  },
  required: [
    "intent",
    "workspaceMode",
    "dashboardTitle",
    "dashboardDescription",
    "explanation",
    "widgets",
  ],
};

function buildSystemInstruction(): string {
  const widgetCatalog = ALL_WIDGET_IDS.map((id) => {
    const w = WIDGET_REGISTRY[id];
    return `- "${w.id}" (${w.title}) | category: ${w.category} | supportedSizes: [${w.supportedSizes.join(", ")}] | ${w.description}`;
  }).join("\n");

  return [
    "You are the MorphOS Adaptive Layout Architect.",
    "Given a user's natural-language objective for their SaaS operations workspace, produce a structured JSON layout configuration using ONLY the registered widgets below.",
    "",
    "Registered Widgets:",
    widgetCatalog,
    "",
    "Layout Grid Rules (12-column desktop grid):",
    "- size 'large' = 12 columns (full width), 'medium' = 6 columns (half width), 'small' = 4 columns (one-third width).",
    "- Keep visible widgets to 3 to 6 high-signal modules so the layout is focused and scannable.",
    "- Hide irrelevant widgets (visible: false).",
    "- Only choose sizes listed in each widget's supportedSizes.",
    "- Assign unique sequential priority integers starting at 1 (1 = top-most).",
    "- When investigating payment failures, set focusFilter='Failed' on 'transactions-ledger' and include 'root-cause-analysis' and 'resolution-recommendations'.",
    "- When analyzing revenue/customer growth, elevate 'revenue-performance', 'kpi-summary', and 'customer-analytics'.",
    "- When monitoring alerts/infrastructure/latency, elevate 'critical-alerts', 'system-health', and 'performance-metrics'.",
    "- For custom intents (e.g. customer anomalies or mixed objectives), select the closest workspaceMode and compose the best subset of registered widgets.",
    "- Never output code, HTML, or unknown widget IDs.",
  ].join("\n");
}

function sanitizeText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

function isWorkspaceMode(value: unknown): value is WorkspaceMode {
  return (
    typeof value === "string" &&
    VALID_MODES.includes(value as WorkspaceMode)
  );
}

function isWidgetSize(value: unknown): value is WidgetSize {
  return value === "small" || value === "medium" || value === "large";
}

export function validateGeminiRawResponse(raw: unknown): AdaptiveLayoutConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("AI response was not a JSON object.");
  }

  const record = raw as Record<string, unknown>;

  if (!isWorkspaceMode(record.workspaceMode)) {
    throw new Error("AI response contained an invalid workspaceMode.");
  }

  if (
    typeof record.dashboardTitle !== "string" ||
    !record.dashboardTitle.trim()
  ) {
    throw new Error("AI response missed required dashboardTitle.");
  }

  if (
    typeof record.dashboardDescription !== "string" ||
    !record.dashboardDescription.trim()
  ) {
    throw new Error("AI response missed required dashboardDescription.");
  }

  if (typeof record.explanation !== "string" || !record.explanation.trim()) {
    throw new Error("AI response missed required explanation.");
  }

  if (!Array.isArray(record.widgets) || record.widgets.length === 0) {
    throw new Error("AI response did not include a valid widgets array.");
  }

  const mode = record.workspaceMode;
  const parsedWidgets: AdaptiveWidgetState[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < record.widgets.length; i++) {
    const item = record.widgets[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;

    const w = item as Record<string, unknown>;
    if (typeof w.id !== "string" || !isValidWidgetId(w.id) || seen.has(w.id)) {
      continue;
    }

    if (
      typeof w.visible !== "boolean" ||
      typeof w.priority !== "number" ||
      !Number.isFinite(w.priority) ||
      !isWidgetSize(w.size)
    ) {
      continue;
    }

    seen.add(w.id);

    const priority = Math.max(1, Math.round(w.priority));
    const focusFilter =
      typeof w.focusFilter === "string" && VALID_FOCUS_FILTERS.has(w.focusFilter)
        ? w.focusFilter
        : undefined;

    parsedWidgets.push({
      id: w.id,
      visible: w.visible,
      priority,
      size: resolveSupportedSize(w.id, w.size),
      focusFilter,
    });
  }

  const visibleCount = parsedWidgets.filter((w) => w.visible).length;
  if (visibleCount === 0) {
    throw new Error("AI response returned zero valid visible widgets.");
  }

  parsedWidgets.sort((a, b) => a.priority - b.priority);
  const normalizedWidgets = parsedWidgets.map((w, idx) => ({
    ...w,
    priority: idx + 1,
  }));

  return validateAdaptiveLayout({
    mode,
    modeLabel: MODE_LABELS[mode],
    title: sanitizeText(record.dashboardTitle, MODE_LABELS[mode], 80),
    description: sanitizeText(
      record.dashboardDescription,
      "Workspace adapted to your current operational objective.",
      180
    ),
    reason: sanitizeText(
      record.explanation,
      "Prioritized registered widgets relevant to your objective.",
      240
    ),
    widgets: normalizedWidgets,
  });
}

export type GeminiErrorCode =
  | "missing_key"
  | "rate_limit"
  | "service_unavailable"
  | "network_error"
  | "timeout"
  | "invalid_response"
  | "api_error";

export class GeminiUnavailableError extends Error {
  readonly code: GeminiErrorCode;
  readonly diagnosticDetail?: string;

  constructor(
    code: GeminiErrorCode,
    message: string,
    diagnosticDetail?: string
  ) {
    super(message);
    this.name = "GeminiUnavailableError";
    this.code = code;
    this.diagnosticDetail = diagnosticDetail;
  }
}

interface ClassifiedAttemptError {
  code: GeminiErrorCode;
  message: string;
  failoverEligible: boolean;
  status?: number;
  diagnosticDetail?: string;
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const record = err as { status?: unknown; statusCode?: unknown };
  if (typeof record.status === "number") return record.status;
  if (typeof record.statusCode === "number") return record.statusCode;
  return undefined;
}

function isNetworkError(err: unknown, message: string): boolean {
  const lower = message.toLowerCase();
  const causeCode =
    err &&
    typeof err === "object" &&
    "cause" in err &&
    err.cause &&
    typeof err.cause === "object" &&
    "code" in err.cause
      ? String((err.cause as { code?: unknown }).code)
      : "";

  return (
    (err instanceof TypeError && lower.includes("fetch")) ||
    lower.includes("fetch failed") ||
    lower.includes("network") ||
    lower.includes("socket hang up") ||
    lower.includes("econnreset") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound") ||
    lower.includes("eai_again") ||
    lower.includes("etimedout") ||
    lower.includes("und_err_") ||
    /^(ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|UND_ERR_)/.test(
      causeCode
    )
  );
}

function classifyAttemptError(err: unknown): ClassifiedAttemptError {
  if (err instanceof GeminiUnavailableError) {
    return {
      code: err.code,
      message: err.message,
      failoverEligible: false,
      diagnosticDetail: err.diagnosticDetail,
    };
  }

  const name = err instanceof Error ? err.name : "";
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();
  const status = getErrorStatus(err);

  if (
    status === 504 ||
    name === "AbortError" ||
    name === "TimeoutError" ||
    name === "RequestTimeoutError" ||
    lower.includes("timed out") ||
    lower.includes("deadline exceeded")
  ) {
    return {
      code: "timeout",
      message: "Gemini request timed out.",
      failoverEligible: false,
      status,
    };
  }

  // Non-retryable client/auth errors (invalid API key, invalid request, unsupported model)
  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    status === 422
  ) {
    return {
      code: "api_error",
      message:
        status === 401 || status === 403
          ? "Gemini API authentication failed."
          : `Gemini API rejected the request (${status}).`,
      failoverEligible: false,
      status,
    };
  }

  if (
    status === 503 ||
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand")
  ) {
    return {
      code: "service_unavailable",
      message: "Gemini service temporarily unavailable (503).",
      failoverEligible: true,
      status: status ?? 503,
    };
  }

  if (
    status === 429 ||
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    return {
      code: "rate_limit",
      message: "Gemini API rate limit or quota exceeded.",
      failoverEligible: true,
      status: status ?? 429,
    };
  }

  if (isNetworkError(err, message)) {
    return {
      code: "network_error",
      message: "Network error reaching Gemini API.",
      failoverEligible: true,
      status,
    };
  }

  return {
    code: "api_error",
    message: "Gemini API request failed.",
    failoverEligible: false,
    status,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveFallbackModel(primaryModel: string): string | null {
  const raw = process.env.GEMINI_FALLBACK_MODEL?.trim();
  if (raw && raw.toLowerCase() === "none") {
    return null;
  }
  const candidate = raw || DEFAULT_GEMINI_FALLBACK_MODEL;
  if (!candidate || candidate === primaryModel) {
    return null;
  }
  return candidate;
}

const modelCapabilityCache = new Map<
  string,
  { supported: boolean; checkedAt: number }
>();

export function clearModelCapabilityCache(): void {
  modelCapabilityCache.clear();
}

async function verifyModelSupportsGenerateContent(
  ai: GoogleGenAI,
  modelName: string,
  remainingBudgetMs: number
): Promise<boolean> {
  const cached = modelCapabilityCache.get(modelName);
  if (
    cached &&
    Date.now() - cached.checkedAt < MODEL_CAPABILITY_CACHE_TTL_MS
  ) {
    return cached.supported;
  }

  if (typeof ai.models?.get !== "function") {
    return true;
  }

  try {
    const meta = await ai.models.get({
      model: modelName,
      config: {
        httpOptions: {
          timeout: Math.min(3_500, remainingBudgetMs),
        },
      },
    });
    const actions = Array.isArray(meta?.supportedActions)
      ? meta.supportedActions
      : [];
    const supported =
      actions.length === 0 || actions.includes("generateContent");
    modelCapabilityCache.set(modelName, {
      supported,
      checkedAt: Date.now(),
    });
    return supported;
  } catch {
    return false;
  }
}

export interface GeminiResponseLike {
  text?: string;
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
      }>;
    };
  }>;
}

function extractTextAndFinishReason(response: GeminiResponseLike): {
  rawText: string;
  finishReason?: string;
} {
  const candidate = response.candidates?.[0];
  const finishReason = candidate?.finishReason;

  if (typeof response.text === "string" && response.text.trim()) {
    return { rawText: response.text.trim(), finishReason };
  }

  const parts = candidate?.content?.parts;
  if (Array.isArray(parts)) {
    const joined = parts
      .filter((p) => typeof p.text === "string" && !p.thought)
      .map((p) => p.text as string)
      .join("")
      .trim();
    if (joined) {
      return { rawText: joined, finishReason };
    }
  }

  return { rawText: "", finishReason };
}

export function parseJsonTextSafely(
  rawText: string,
  finishReason?: string
): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new GeminiUnavailableError(
      "invalid_response",
      "Gemini returned an empty response.",
      finishReason ? `empty_response_${finishReason}` : "empty_response"
    );
  }

  const candidates: string[] = [trimmed];

  // 1. Full markdown code fence wrapper: ```json ... ``` or ``` ... ```
  const fullFenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fullFenceMatch?.[1]) {
    candidates.push(fullFenceMatch[1].trim());
  }

  // 2. Embedded fenced JSON block
  const embeddedFenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (embeddedFenceMatch?.[1]) {
    candidates.push(embeddedFenceMatch[1].trim());
  }

  // 3. Outermost JSON object bounds if surrounded by non-JSON prose
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1).trim());
  }

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      return JSON.parse(candidate);
    } catch {
      // Try next safe extraction candidate
    }
  }

  if (finishReason === "MAX_TOKENS") {
    throw new GeminiUnavailableError(
      "invalid_response",
      "Gemini response was truncated before completing JSON.",
      "truncated_max_tokens"
    );
  }

  throw new GeminiUnavailableError(
    "invalid_response",
    "Gemini returned malformed JSON.",
    finishReason ? `malformed_json_${finishReason}` : "malformed_json"
  );
}

export function parseAndValidateGeminiResponse(
  response: GeminiResponseLike
): AdaptiveLayoutConfig {
  const { rawText, finishReason } = extractTextAndFinishReason(response);
  if (!rawText) {
    throw new GeminiUnavailableError(
      "invalid_response",
      "Gemini returned an empty response.",
      finishReason ? `empty_response_${finishReason}` : "empty_response"
    );
  }

  const parsedJson = parseJsonTextSafely(rawText, finishReason);

  try {
    return validateGeminiRawResponse(parsedJson);
  } catch (validationErr) {
    const msg =
      validationErr instanceof Error
        ? validationErr.message
        : "AI layout validation failed.";
    throw new GeminiUnavailableError(
      "invalid_response",
      msg,
      "schema_validation_failed"
    );
  }
}

async function executeModelCall(
  ai: GoogleGenAI,
  model: string,
  intent: string,
  timeoutMs: number
): Promise<AdaptiveLayoutConfig> {
  const response = await ai.models.generateContent({
    model,
    contents: `User objective: "${intent}"`,
    config: {
      httpOptions: {
        timeout: timeoutMs,
      },
      systemInstruction: buildSystemInstruction(),
      temperature: 0.2,
      maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  return parseAndValidateGeminiResponse(response as GeminiResponseLike);
}

export async function analyzeIntentWithGemini(intent: string): Promise<{
  model: string;
  layout: AdaptiveLayoutConfig;
  durationMs: number;
  failoverUsed: boolean;
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiUnavailableError(
      "missing_key",
      "GEMINI_API_KEY is not configured on the server."
    );
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const secondaryModel = resolveFallbackModel(primaryModel);
  const startedAt = Date.now();

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: GEMINI_TIMEOUT_MS,
    },
  });

  console.info(
    `[MorphOS/intent] Request started | primaryModel=${primaryModel} | fallbackModel=${secondaryModel ?? "none"} | intentLength=${intent.length} | budgetMs=${GEMINI_TIMEOUT_MS}`
  );

  // Attempt 1: Primary model
  const primaryStart = Date.now();
  try {
    const layout = await executeModelCall(
      ai,
      primaryModel,
      intent,
      GEMINI_TIMEOUT_MS
    );
    const totalDurationMs = Date.now() - startedAt;
    console.info(
      `[MorphOS/intent] Gemini response received | model=${primaryModel} | role=primary | durationMs=${totalDurationMs}`
    );
    return {
      model: primaryModel,
      layout,
      durationMs: totalDurationMs,
      failoverUsed: false,
    };
  } catch (primaryErr) {
    const primaryDurationMs = Date.now() - primaryStart;
    const classified = classifyAttemptError(primaryErr);

    console.warn(
      `[MorphOS/intent] Model attempt failed | model=${primaryModel} | role=primary | category=${classified.code}${classified.diagnosticDetail ? ` | detail=${classified.diagnosticDetail}` : ""}${classified.status ? ` | status=${classified.status}` : ""} | durationMs=${primaryDurationMs}`
    );

    if (!classified.failoverEligible || !secondaryModel) {
      throw new GeminiUnavailableError(classified.code, classified.message);
    }

    const remainingBeforeVerify = GEMINI_TIMEOUT_MS - (Date.now() - startedAt);
    if (remainingBeforeVerify - FAILOVER_BACKOFF_MS < MIN_FAILOVER_REMAINING_MS) {
      console.warn(
        `[MorphOS/intent] Skipping secondary failover | reason=insufficient_budget | remainingMs=${remainingBeforeVerify}`
      );
      throw new GeminiUnavailableError(classified.code, classified.message);
    }

    const supported = await verifyModelSupportsGenerateContent(
      ai,
      secondaryModel,
      remainingBeforeVerify
    );
    if (!supported) {
      console.warn(
        `[MorphOS/intent] Skipping secondary failover | model=${secondaryModel} | reason=unsupported_generateContent`
      );
      throw new GeminiUnavailableError(classified.code, classified.message);
    }

    await sleep(FAILOVER_BACKOFF_MS);

    const remainingBudgetMs = GEMINI_TIMEOUT_MS - (Date.now() - startedAt);
    if (remainingBudgetMs < MIN_FAILOVER_REMAINING_MS) {
      console.warn(
        `[MorphOS/intent] Skipping secondary failover | reason=budget_exhausted | remainingMs=${remainingBudgetMs}`
      );
      throw new GeminiUnavailableError("timeout", "Gemini request timed out.");
    }

    // Attempt 2: Secondary failover model within the shared 30-second budget
    console.info(
      `[MorphOS/intent] Failing over to secondary model | model=${secondaryModel} | remainingBudgetMs=${remainingBudgetMs}`
    );

    const secondaryStart = Date.now();
    try {
      const layout = await executeModelCall(
        ai,
        secondaryModel,
        intent,
        remainingBudgetMs
      );
      const secondaryDurationMs = Date.now() - secondaryStart;
      const totalDurationMs = Date.now() - startedAt;

      console.info(
        `[MorphOS/intent] Gemini response received | model=${secondaryModel} | role=secondary | attemptDurationMs=${secondaryDurationMs} | totalDurationMs=${totalDurationMs}`
      );

      return {
        model: secondaryModel,
        layout,
        durationMs: totalDurationMs,
        failoverUsed: true,
      };
    } catch (secondaryErr) {
      const secondaryDurationMs = Date.now() - secondaryStart;
      const totalDurationMs = Date.now() - startedAt;
      const secondaryClassified = classifyAttemptError(secondaryErr);

      console.warn(
        `[MorphOS/intent] Model attempt failed | model=${secondaryModel} | role=secondary | category=${secondaryClassified.code}${secondaryClassified.diagnosticDetail ? ` | detail=${secondaryClassified.diagnosticDetail}` : ""}${secondaryClassified.status ? ` | status=${secondaryClassified.status}` : ""} | attemptDurationMs=${secondaryDurationMs} | totalDurationMs=${totalDurationMs}`
      );

      throw new GeminiUnavailableError(
        secondaryClassified.code,
        secondaryClassified.message
      );
    }
  }
}
