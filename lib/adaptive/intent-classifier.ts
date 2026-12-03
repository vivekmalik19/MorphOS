import type { IntentClassificationResult, WorkspaceMode } from "@/types/adaptive";

interface KeywordRule {
  mode: WorkspaceMode;
  keywords: Array<{ phrase: string; weight: number }>;
}

const CLASSIFICATION_RULES: KeywordRule[] = [
  {
    mode: "investigation",
    keywords: [
      { phrase: "failed transactions", weight: 4 },
      { phrase: "failed transaction", weight: 4 },
      { phrase: "payment failure", weight: 4 },
      { phrase: "payments are failing", weight: 4 },
      { phrase: "investigate", weight: 3 },
      { phrase: "root cause", weight: 3 },
      { phrase: "declined", weight: 3 },
      { phrase: "failing", weight: 2.5 },
      { phrase: "failure", weight: 2 },
      { phrase: "failed", weight: 2 },
      { phrase: "incident", weight: 2 },
      { phrase: "incidents", weight: 2 },
      { phrase: "payments", weight: 2 },
      { phrase: "payment", weight: 1.5 },
      { phrase: "timeout", weight: 2 },
      { phrase: "transactions", weight: 1.5 },
      { phrase: "transaction", weight: 1.5 },
    ],
  },
  {
    mode: "analytics",
    keywords: [
      { phrase: "revenue performance", weight: 4 },
      { phrase: "customer growth", weight: 4 },
      { phrase: "business analytics", weight: 4 },
      { phrase: "revenue", weight: 3 },
      { phrase: "growth", weight: 3 },
      { phrase: "analytics", weight: 3 },
      { phrase: "customers", weight: 3 },
      { phrase: "customer", weight: 2 },
      { phrase: "conversion", weight: 2 },
      { phrase: "retention", weight: 2 },
      { phrase: "mrr", weight: 2 },
      { phrase: "opportunities", weight: 1.5 },
      { phrase: "performance", weight: 1 },
    ],
  },
  {
    mode: "monitoring",
    keywords: [
      { phrase: "critical system alerts", weight: 4 },
      { phrase: "system alerts", weight: 4 },
      { phrase: "system health", weight: 4 },
      { phrase: "infrastructure", weight: 3 },
      { phrase: "monitoring", weight: 3 },
      { phrase: "alerts", weight: 3 },
      { phrase: "alert", weight: 3 },
      { phrase: "critical", weight: 2.5 },
      { phrase: "latency", weight: 2.5 },
      { phrase: "uptime", weight: 2 },
      { phrase: "degraded", weight: 2 },
      { phrase: "outage", weight: 2 },
      { phrase: "services", weight: 1.5 },
      { phrase: "system", weight: 1.5 },
      { phrase: "health", weight: 1.5 },
    ],
  },
];

const RESET_PHRASES = [
  "reset",
  "default layout",
  "default view",
  "executive overview",
  "standard layout",
];

/**
 * Temporary deterministic keyword classifier.
 * Designed behind a clean interface so a real AI layout generator can replace it later.
 */
export function classifyWorkspaceIntent(
  rawInput: string
): IntentClassificationResult {
  const normalized = rawInput.trim().toLowerCase();

  if (!normalized) {
    return {
      status: "empty",
      mode: "default",
      confidence: 0,
      matchedKeywords: [],
      explanation:
        "Enter an objective or choose one of the suggested intents to adapt the workspace.",
    };
  }

  if (RESET_PHRASES.some((phrase) => normalized.includes(phrase))) {
    return {
      status: "matched",
      mode: "default",
      confidence: 0.95,
      matchedKeywords: ["default"],
      explanation: "Restored the default Executive Overview layout.",
    };
  }

  let bestMode: WorkspaceMode = "default";
  let bestScore = 0;
  let bestMatches: string[] = [];

  for (const rule of CLASSIFICATION_RULES) {
    let score = 0;
    const matches: string[] = [];

    for (const kw of rule.keywords) {
      if (normalized.includes(kw.phrase)) {
        score += kw.weight;
        matches.push(kw.phrase);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMode = rule.mode;
      bestMatches = matches;
    }
  }

  if (bestScore === 0) {
    return {
      status: "unknown",
      mode: "default",
      confidence: 0,
      matchedKeywords: [],
      explanation:
        "No matching workspace mode found for that objective yet. Try keywords like \"failed transactions\", \"revenue growth\", or \"system alerts\".",
    };
  }

  const confidence = Math.min(0.98, 0.55 + bestScore * 0.08);
  const modeDescriptions: Record<WorkspaceMode, string> = {
    default: "Balanced executive overview across all core metrics.",
    investigation:
      "Detected transaction failure investigation intent — prioritizing failed charges, root cause analysis, and remediation steps.",
    analytics:
      "Detected business analytics intent — prioritizing revenue performance, growth KPIs, and customer retention.",
    monitoring:
      "Detected system reliability intent — prioritizing critical alerts, service health, and latency telemetry.",
  };

  return {
    status: "matched",
    mode: bestMode,
    confidence,
    matchedKeywords: bestMatches,
    explanation: modeDescriptions[bestMode],
  };
}
