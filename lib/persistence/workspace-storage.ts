import { getPresetLayout } from "@/lib/adaptive/layout-presets";
import { validateAdaptiveLayout } from "@/lib/adaptive/widget-registry";
import type {
  AdaptiveLayoutConfig,
  AdaptiveWidgetState,
  IntentAnalysisSource,
  SessionHistoryItem,
  WorkspaceMode,
  WorkspacePreferences,
} from "@/types/adaptive";

export const WORKSPACE_STORAGE_KEY = "morphos:workspace:v1";
export const PREFERENCES_STORAGE_KEY = "morphos:preferences:v1";
export const STORAGE_SCHEMA_VERSION = 1;
export const MAX_HISTORY_ENTRIES = 50;

const VALID_MODES = new Set<WorkspaceMode>([
  "default",
  "investigation",
  "analytics",
  "monitoring",
]);

const VALID_SOURCES = new Set<IntentAnalysisSource>([
  "gemini",
  "fallback",
  "preset",
]);

const VALID_SIZES = new Set(["small", "medium", "large"]);

export interface PersistedWorkspaceV1 {
  version: number;
  updatedAt: string;
  activeMode: WorkspaceMode;
  modeLabel: string;
  dashboardTitle: string;
  dashboardDescription: string;
  adaptationReason: string;
  activeIntent: string | null;
  matchedKeywords: string[];
  analysisSource: IntentAnalysisSource | null;
  aiModel: string | null;
  fallbackNotice: string | null;
  widgets: AdaptiveWidgetState[];
  history: SessionHistoryItem[];
}

export interface PersistedPreferencesV1 {
  version: number;
  preferences: WorkspacePreferences;
}

export const DEFAULT_WORKSPACE_PREFERENCES: WorkspacePreferences = {
  adaptivePreview: true,
  compactTables: false,
  criticalAlerts: true,
  digestEmails: true,
  workspaceName: "MorphOS Core Ops",
};

function getSafeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isWorkspaceMode(value: unknown): value is WorkspaceMode {
  return typeof value === "string" && VALID_MODES.has(value as WorkspaceMode);
}

function isAnalysisSource(value: unknown): value is IntentAnalysisSource {
  return (
    typeof value === "string" && VALID_SOURCES.has(value as IntentAnalysisSource)
  );
}

function sanitizeOptionalString(
  value: unknown,
  maxLen = 300
): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function sanitizeString(
  value: unknown,
  fallback: string,
  maxLen = 300
): string {
  return sanitizeOptionalString(value, maxLen) ?? fallback;
}

function normalizeWidgets(
  rawWidgets: unknown,
  mode: WorkspaceMode,
  modeLabel: string,
  title: string,
  description: string,
  reason: string
): AdaptiveWidgetState[] | null {
  if (!Array.isArray(rawWidgets) || rawWidgets.length === 0) {
    return null;
  }

  const candidateWidgets: AdaptiveWidgetState[] = [];
  for (const item of rawWidgets) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const w = item as Record<string, unknown>;
    if (
      typeof w.id !== "string" ||
      typeof w.visible !== "boolean" ||
      typeof w.priority !== "number" ||
      !Number.isFinite(w.priority) ||
      typeof w.size !== "string" ||
      !VALID_SIZES.has(w.size)
    ) {
      continue;
    }

    candidateWidgets.push({
      id: w.id as AdaptiveWidgetState["id"],
      visible: w.visible,
      priority: Math.max(1, Math.round(w.priority)),
      size: w.size as AdaptiveWidgetState["size"],
      focusFilter:
        typeof w.focusFilter === "string" ? w.focusFilter : undefined,
    });
  }

  if (candidateWidgets.length === 0) {
    return null;
  }

  const validated = validateAdaptiveLayout({
    mode,
    modeLabel,
    title,
    description,
    reason,
    widgets: candidateWidgets,
  });

  return validated.widgets;
}

function normalizeHistoryItem(raw: unknown): SessionHistoryItem | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;

  const id = sanitizeOptionalString(record.id, 64);
  const intent = sanitizeOptionalString(record.intent, 500);
  if (!id || !intent || !isWorkspaceMode(record.mode)) {
    return null;
  }

  const preset = getPresetLayout(record.mode);
  const modeLabel = sanitizeString(record.modeLabel, preset.modeLabel, 80);
  const timestamp = sanitizeString(record.timestamp, "Saved session", 64);
  const reason = sanitizeString(record.reason, preset.reason, 300);
  const source: IntentAnalysisSource = isAnalysisSource(record.source)
    ? record.source
    : "preset";
  const model = sanitizeOptionalString(record.model, 80);

  let validatedLayout: AdaptiveLayoutConfig | undefined;
  if (record.layout && typeof record.layout === "object" && !Array.isArray(record.layout)) {
    const rawLayout = record.layout as Record<string, unknown>;
    const layoutMode = isWorkspaceMode(rawLayout.mode) ? rawLayout.mode : record.mode;
    const layoutPreset = getPresetLayout(layoutMode);
    const lModeLabel = sanitizeString(rawLayout.modeLabel, layoutPreset.modeLabel, 80);
    const lTitle = sanitizeString(rawLayout.title, layoutPreset.title, 100);
    const lDescription = sanitizeString(
      rawLayout.description,
      layoutPreset.description,
      240
    );
    const lReason = sanitizeString(rawLayout.reason, reason, 300);
    const normalizedWidgets = normalizeWidgets(
      rawLayout.widgets,
      layoutMode,
      lModeLabel,
      lTitle,
      lDescription,
      lReason
    );
    if (normalizedWidgets) {
      validatedLayout = {
        mode: layoutMode,
        modeLabel: lModeLabel,
        title: lTitle,
        description: lDescription,
        reason: lReason,
        widgets: normalizedWidgets,
      };
    }
  }

  return {
    id,
    intent,
    mode: record.mode,
    modeLabel,
    timestamp,
    reason,
    source,
    ...(model ? { model } : {}),
    ...(validatedLayout ? { layout: validatedLayout } : {}),
  };
}

export function validatePersistedWorkspace(
  raw: unknown
): PersistedWorkspaceV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  if (record.version !== STORAGE_SCHEMA_VERSION) {
    return null;
  }

  if (!isWorkspaceMode(record.activeMode)) {
    return null;
  }

  const preset = getPresetLayout(record.activeMode);
  const modeLabel = sanitizeString(record.modeLabel, preset.modeLabel, 80);
  const dashboardTitle = sanitizeString(record.dashboardTitle, preset.title, 100);
  const dashboardDescription = sanitizeString(
    record.dashboardDescription,
    preset.description,
    240
  );
  const adaptationReason = sanitizeString(
    record.adaptationReason,
    preset.reason,
    300
  );

  const widgets = normalizeWidgets(
    record.widgets,
    record.activeMode,
    modeLabel,
    dashboardTitle,
    dashboardDescription,
    adaptationReason
  );

  if (!widgets) {
    return null;
  }

  const rawHistory = Array.isArray(record.history) ? record.history : [];
  const history: SessionHistoryItem[] = [];
  for (const item of rawHistory) {
    const normalized = normalizeHistoryItem(item);
    if (normalized) {
      history.push(normalized);
    }
    if (history.length >= MAX_HISTORY_ENTRIES) break;
  }

  const matchedKeywords = Array.isArray(record.matchedKeywords)
    ? record.matchedKeywords
        .filter((kw): kw is string => typeof kw === "string" && kw.trim().length > 0)
        .slice(0, 12)
    : [];

  return {
    version: STORAGE_SCHEMA_VERSION,
    updatedAt: sanitizeString(record.updatedAt, new Date().toISOString(), 64),
    activeMode: record.activeMode,
    modeLabel,
    dashboardTitle,
    dashboardDescription,
    adaptationReason,
    activeIntent: sanitizeOptionalString(record.activeIntent, 500),
    matchedKeywords,
    analysisSource: isAnalysisSource(record.analysisSource)
      ? record.analysisSource
      : null,
    aiModel: sanitizeOptionalString(record.aiModel, 80),
    fallbackNotice: sanitizeOptionalString(record.fallbackNotice, 240),
    widgets,
    history,
  };
}

export function loadPersistedWorkspace(
  storage: Storage | null = getSafeStorage()
): PersistedWorkspaceV1 | null {
  if (!storage) return null;
  try {
    const rawText = storage.getItem(WORKSPACE_STORAGE_KEY);
    if (!rawText) return null;
    const parsed: unknown = JSON.parse(rawText);
    return validatePersistedWorkspace(parsed);
  } catch {
    return null;
  }
}

export function savePersistedWorkspace(
  payload: Omit<PersistedWorkspaceV1, "version" | "updatedAt">,
  storage: Storage | null = getSafeStorage()
): boolean {
  if (!storage) return false;
  try {
    const data: PersistedWorkspaceV1 = {
      ...payload,
      history: payload.history.slice(0, MAX_HISTORY_ENTRIES),
      version: STORAGE_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadPersistedPreferences(
  storage: Storage | null = getSafeStorage()
): WorkspacePreferences | null {
  if (!storage) return null;
  try {
    const rawText = storage.getItem(PREFERENCES_STORAGE_KEY);
    if (!rawText) return null;
    const parsed = JSON.parse(rawText) as Record<string, unknown> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.version !== STORAGE_SCHEMA_VERSION ||
      !parsed.preferences ||
      typeof parsed.preferences !== "object" ||
      Array.isArray(parsed.preferences)
    ) {
      return null;
    }

    const prefs = parsed.preferences as Record<string, unknown>;
    return {
      adaptivePreview:
        typeof prefs.adaptivePreview === "boolean"
          ? prefs.adaptivePreview
          : DEFAULT_WORKSPACE_PREFERENCES.adaptivePreview,
      compactTables:
        typeof prefs.compactTables === "boolean"
          ? prefs.compactTables
          : DEFAULT_WORKSPACE_PREFERENCES.compactTables,
      criticalAlerts:
        typeof prefs.criticalAlerts === "boolean"
          ? prefs.criticalAlerts
          : DEFAULT_WORKSPACE_PREFERENCES.criticalAlerts,
      digestEmails:
        typeof prefs.digestEmails === "boolean"
          ? prefs.digestEmails
          : DEFAULT_WORKSPACE_PREFERENCES.digestEmails,
      workspaceName: sanitizeString(
        prefs.workspaceName,
        DEFAULT_WORKSPACE_PREFERENCES.workspaceName,
        80
      ),
    };
  } catch {
    return null;
  }
}

export function savePersistedPreferences(
  preferences: WorkspacePreferences,
  storage: Storage | null = getSafeStorage()
): boolean {
  if (!storage) return false;
  try {
    const payload: PersistedPreferencesV1 = {
      version: STORAGE_SCHEMA_VERSION,
      preferences: {
        adaptivePreview: Boolean(preferences.adaptivePreview),
        compactTables: Boolean(preferences.compactTables),
        criticalAlerts: Boolean(preferences.criticalAlerts),
        digestEmails: Boolean(preferences.digestEmails),
        workspaceName: sanitizeString(
          preferences.workspaceName,
          DEFAULT_WORKSPACE_PREFERENCES.workspaceName,
          80
        ),
      },
    };
    storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearPersistedPreferences(
  storage: Storage | null = getSafeStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(PREFERENCES_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
