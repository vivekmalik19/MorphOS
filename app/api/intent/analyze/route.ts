import { NextResponse } from "next/server";
import { classifyWorkspaceIntent } from "@/lib/adaptive/intent-classifier";
import { getPresetLayout } from "@/lib/adaptive/layout-presets";
import {
  GeminiUnavailableError,
  analyzeIntentWithGemini,
} from "@/lib/ai/gemini-intent";
import type { AnalyzeIntentResponse } from "@/types/adaptive";

const MAX_INTENT_LENGTH = 500;

function runKeywordFallback(
  intent: string,
  fallbackReason: string
): NextResponse<AnalyzeIntentResponse> {
  const classification = classifyWorkspaceIntent(intent);

  if (classification.status === "unknown") {
    return NextResponse.json<AnalyzeIntentResponse>({
      ok: false,
      source: "fallback",
      classificationStatus: "unknown",
      fallbackReason,
      intent,
      matchedKeywords: [],
      explanation: classification.explanation,
    });
  }

  const layout = getPresetLayout(classification.mode);
  return NextResponse.json<AnalyzeIntentResponse>({
    ok: true,
    source: "fallback",
    classificationStatus: "matched",
    fallbackReason,
    intent,
    layout,
    explanation: classification.explanation,
    matchedKeywords: classification.matchedKeywords,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<AnalyzeIntentResponse>(
      {
        ok: false,
        source: "fallback",
        classificationStatus: "unknown",
        intent: "",
        error: "Request body must be valid JSON.",
      },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json<AnalyzeIntentResponse>(
      {
        ok: false,
        source: "fallback",
        classificationStatus: "unknown",
        intent: "",
        error: "Invalid request payload.",
      },
      { status: 400 }
    );
  }

  const rawIntent = (body as Record<string, unknown>).intent;
  if (typeof rawIntent !== "string") {
    return NextResponse.json<AnalyzeIntentResponse>(
      {
        ok: false,
        source: "fallback",
        classificationStatus: "unknown",
        intent: "",
        error: "The 'intent' field must be a string.",
      },
      { status: 400 }
    );
  }

  const trimmedIntent = rawIntent.trim();
  if (!trimmedIntent) {
    return NextResponse.json<AnalyzeIntentResponse>(
      {
        ok: false,
        source: "fallback",
        classificationStatus: "unknown",
        intent: "",
        error: "Please enter a workspace objective before analyzing.",
      },
      { status: 400 }
    );
  }

  if (trimmedIntent.length > MAX_INTENT_LENGTH) {
    return NextResponse.json<AnalyzeIntentResponse>(
      {
        ok: false,
        source: "fallback",
        classificationStatus: "unknown",
        intent: trimmedIntent.slice(0, MAX_INTENT_LENGTH),
        error: `Objective must be ${MAX_INTENT_LENGTH} characters or fewer.`,
      },
      { status: 400 }
    );
  }

  try {
    const { model, layout } = await analyzeIntentWithGemini(trimmedIntent);

    return NextResponse.json<AnalyzeIntentResponse>({
      ok: true,
      source: "gemini",
      classificationStatus: "matched",
      model,
      intent: trimmedIntent,
      layout,
    });
  } catch (err) {
    if (err instanceof GeminiUnavailableError) {
      // Log sanitized diagnostic server-side without exposing secrets
      console.warn(
        `[MorphOS/intent] Falling back (${err.code}${err.diagnosticDetail ? `:${err.diagnosticDetail}` : ""}): ${err.message}`
      );

      const safeReasonMap: Record<GeminiUnavailableError["code"], string> = {
        missing_key:
          "Gemini API key is not configured — used local keyword fallback.",
        rate_limit:
          "Gemini API rate limit reached — used local keyword fallback.",
        service_unavailable:
          "Gemini service is temporarily unavailable — used local keyword fallback.",
        network_error:
          "Network error reaching Gemini API — used local keyword fallback.",
        timeout:
          "Gemini request timed out — used local keyword fallback.",
        invalid_response:
          "Gemini returned an invalid layout payload — used local keyword fallback.",
        api_error:
          "Gemini service is temporarily unavailable — used local keyword fallback.",
      };

      return runKeywordFallback(trimmedIntent, safeReasonMap[err.code]);
    }

    console.warn("[MorphOS/intent] Unexpected error, using fallback classifier.");
    return runKeywordFallback(
      trimmedIntent,
      "AI service unavailable — used local keyword fallback."
    );
  }
}
