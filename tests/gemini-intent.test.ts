import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import {
  GEMINI_TIMEOUT_MS,
  GeminiUnavailableError,
  analyzeIntentWithGemini,
  clearModelCapabilityCache,
  parseAndValidateGeminiResponse,
} from "@/lib/ai/gemini-intent";

interface MockGenerateCall {
  model: string;
  config?: {
    responseMimeType?: string;
    responseSchema?: unknown;
    maxOutputTokens?: number;
    httpOptions?: { timeout?: number };
  };
}

interface MockGenAIController {
  calls: MockGenerateCall[];
  onGetModel: (model: string) => Promise<{ supportedActions?: string[] }>;
  onGenerateContent: (params: MockGenerateCall) => Promise<{
    text?: string;
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  }>;
}

const VALID_PAYLOAD = {
  intent: "Investigate failed payments",
  workspaceMode: "investigation",
  dashboardTitle: "Failed Transaction Triage",
  dashboardDescription: "Focused on payment declines and root causes.",
  explanation: "Promoted failed transactions and root cause analysis.",
  widgets: [
    {
      id: "transactions-ledger",
      visible: true,
      priority: 1,
      size: "large",
      focusFilter: "Failed",
    },
    {
      id: "root-cause-analysis",
      visible: true,
      priority: 2,
      size: "medium",
    },
  ],
};

function getMockController(): MockGenAIController {
  return (globalThis as Record<string, unknown>)
    .__MORPHOS_TEST_GENAI__ as MockGenAIController;
}

describe("MorphOS Gemini response parsing, validation & failover", () => {
  beforeEach(() => {
    clearModelCapabilityCache();
    const ctrl = getMockController();
    ctrl.calls = [];
    ctrl.onGetModel = async () => ({ supportedActions: ["generateContent"] });
  });

  it("1. parses valid structured JSON response", () => {
    const layout = parseAndValidateGeminiResponse({
      text: JSON.stringify(VALID_PAYLOAD),
      candidates: [{ finishReason: "STOP" }],
    });

    assert.equal(layout.mode, "investigation");
    assert.equal(layout.title, "Failed Transaction Triage");
    assert.equal(layout.widgets[0]?.id, "transactions-ledger");
    assert.equal(layout.widgets[0]?.focusFilter, "Failed");
  });

  it("1b. extracts non-thought text parts when response.text is omitted", () => {
    const layout = parseAndValidateGeminiResponse({
      candidates: [
        {
          finishReason: "STOP",
          content: {
            parts: [
              { text: "internal reasoning", thought: true },
              { text: JSON.stringify(VALID_PAYLOAD) },
            ],
          },
        },
      ],
    });

    assert.equal(layout.mode, "investigation");
  });

  it("2. parses JSON wrapped in markdown code fences", () => {
    const fenced = "```json\n" + JSON.stringify(VALID_PAYLOAD, null, 2) + "\n```";
    const layout = parseAndValidateGeminiResponse({
      text: fenced,
      candidates: [{ finishReason: "STOP" }],
    });

    assert.equal(layout.mode, "investigation");
    assert.equal(layout.widgets[0]?.id, "transactions-ledger");
  });

  it("3. rejects empty or missing response text with invalid_response", () => {
    assert.throws(
      () => parseAndValidateGeminiResponse({ text: "   " }),
      (err: unknown) =>
        err instanceof GeminiUnavailableError &&
        err.code === "invalid_response" &&
        err.diagnosticDetail === "empty_response"
    );

    assert.throws(
      () => parseAndValidateGeminiResponse({}),
      (err: unknown) =>
        err instanceof GeminiUnavailableError && err.code === "invalid_response"
    );
  });

  it("4. rejects malformed JSON and truncated MAX_TOKENS output cleanly", () => {
    assert.throws(
      () =>
        parseAndValidateGeminiResponse({
          text: '{"workspaceMode":"investigation","widgets":[{',
          candidates: [{ finishReason: "STOP" }],
        }),
      (err: unknown) =>
        err instanceof GeminiUnavailableError &&
        err.code === "invalid_response" &&
        err.diagnosticDetail === "malformed_json_STOP"
    );

    assert.throws(
      () =>
        parseAndValidateGeminiResponse({
          text: '{"workspaceMode":"investigation","widgets":[{',
          candidates: [{ finishReason: "MAX_TOKENS" }],
        }),
      (err: unknown) =>
        err instanceof GeminiUnavailableError &&
        err.code === "invalid_response" &&
        err.diagnosticDetail === "truncated_max_tokens"
    );
  });

  it("5. rejects payloads missing required fields", () => {
    const missingTitle = {
      intent: "Analyze revenue",
      workspaceMode: "analytics",
      dashboardDescription: "Revenue overview.",
      explanation: "Showing revenue.",
      widgets: [
        { id: "revenue-performance", visible: true, priority: 1, size: "large" },
      ],
    };

    assert.throws(
      () =>
        parseAndValidateGeminiResponse({
          text: JSON.stringify(missingTitle),
        }),
      (err: unknown) =>
        err instanceof GeminiUnavailableError &&
        err.code === "invalid_response" &&
        err.diagnosticDetail === "schema_validation_failed"
    );

    const missingWidgetSize = {
      ...VALID_PAYLOAD,
      widgets: [{ id: "revenue-performance", visible: true, priority: 1 }],
    };

    assert.throws(
      () =>
        parseAndValidateGeminiResponse({
          text: JSON.stringify(missingWidgetSize),
        }),
      (err: unknown) =>
        err instanceof GeminiUnavailableError &&
        err.code === "invalid_response" &&
        err.diagnosticDetail === "schema_validation_failed"
    );
  });

  it("6. strips unsupported widget IDs and rejects if none remain visible", () => {
    const mixedWidgets = {
      ...VALID_PAYLOAD,
      widgets: [
        { id: "arbitrary-xss-widget", visible: true, priority: 1, size: "large" },
        { id: "kpi-summary", visible: true, priority: 2, size: "small" },
      ],
    };

    const layout = parseAndValidateGeminiResponse({
      text: JSON.stringify(mixedWidgets),
    });

    const visibleIds = layout.widgets.filter((w) => w.visible).map((w) => w.id);
    assert.deepEqual(visibleIds, ["kpi-summary"]);
    // kpi-summary does not support "small", so resolveSupportedSize clamps it to "large"
    assert.equal(layout.widgets[0]?.size, "large");

    const onlyUnsupported = {
      ...VALID_PAYLOAD,
      widgets: [
        { id: "unknown-widget", visible: true, priority: 1, size: "large" },
      ],
    };

    assert.throws(
      () =>
        parseAndValidateGeminiResponse({
          text: JSON.stringify(onlyUnsupported),
        }),
      (err: unknown) =>
        err instanceof GeminiUnavailableError && err.code === "invalid_response"
    );
  });

  it("7. fails over from primary 503 to secondary model with consistent structured JSON config", async () => {
    process.env.GEMINI_API_KEY = "test-key-never-logged";
    process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
    process.env.GEMINI_FALLBACK_MODEL = "gemini-3.6-flash";

    const ctrl = getMockController();
    ctrl.onGenerateContent = async ({ model }) => {
      if (model === "gemini-3.5-flash-lite") {
        const err = new Error("Service unavailable") as Error & { status?: number };
        err.status = 503;
        throw err;
      }
      return {
        text: "```json\n" + JSON.stringify(VALID_PAYLOAD) + "\n```",
        candidates: [{ finishReason: "STOP" }],
      };
    };

    const result = await analyzeIntentWithGemini(
      "Investigate today's failed transactions"
    );

    assert.equal(result.model, "gemini-3.6-flash");
    assert.equal(result.failoverUsed, true);
    assert.equal(result.layout.mode, "investigation");
    assert.equal(ctrl.calls.length, 2);

    // Both primary and secondary receive structured JSON schema & stay within 30s budget
    for (const call of ctrl.calls) {
      assert.equal(call.config?.responseMimeType, "application/json");
      assert.ok(call.config?.responseSchema);
      assert.ok((call.config?.httpOptions?.timeout ?? 0) <= GEMINI_TIMEOUT_MS);
    }
  });
});
