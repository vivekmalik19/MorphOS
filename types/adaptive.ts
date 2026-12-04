export type WidgetId =
  | "kpi-summary"
  | "revenue-performance"
  | "customer-analytics"
  | "transactions-ledger"
  | "system-health"
  | "recent-events"
  | "root-cause-analysis"
  | "resolution-recommendations"
  | "critical-alerts"
  | "performance-metrics";

export type WidgetCategory =
  | "metrics"
  | "analytics"
  | "transactions"
  | "investigation"
  | "monitoring"
  | "activity";

export type WidgetSize = "small" | "medium" | "large";

export type WorkspaceMode =
  | "default"
  | "investigation"
  | "analytics"
  | "monitoring";

export type IntentAnalysisSource = "gemini" | "fallback" | "preset";

export interface WidgetRegistryEntry {
  id: WidgetId;
  title: string;
  description: string;
  category: WidgetCategory;
  defaultPriority: number;
  defaultVisible: boolean;
  defaultSize: WidgetSize;
  supportedSizes: WidgetSize[];
}

export interface AdaptiveWidgetState {
  id: WidgetId;
  visible: boolean;
  priority: number;
  size: WidgetSize;
  focusFilter?: string;
}

/**
 * Serializable layout payload designed so an AI model or preset engine
 * can produce validated dashboard configurations without executing code.
 */
export interface AdaptiveLayoutConfig {
  mode: WorkspaceMode;
  modeLabel: string;
  title: string;
  description: string;
  reason: string;
  widgets: AdaptiveWidgetState[];
}

export interface IntentClassificationResult {
  status: "matched" | "empty" | "unknown";
  mode: WorkspaceMode;
  confidence: number;
  matchedKeywords: string[];
  explanation: string;
}

export interface AnalyzeIntentResponse {
  ok: boolean;
  source: "gemini" | "fallback";
  classificationStatus: "matched" | "unknown";
  model?: string;
  fallbackReason?: string;
  intent: string;
  layout?: AdaptiveLayoutConfig;
  matchedKeywords?: string[];
  explanation?: string;
  error?: string;
}

export interface SessionHistoryItem {
  id: string;
  intent: string;
  mode: WorkspaceMode;
  modeLabel: string;
  timestamp: string;
  reason: string;
  source: IntentAnalysisSource;
  model?: string | null;
  layout?: AdaptiveLayoutConfig;
}

export interface WorkspacePreferences {
  adaptivePreview: boolean;
  compactTables: boolean;
  criticalAlerts: boolean;
  digestEmails: boolean;
  workspaceName: string;
}
