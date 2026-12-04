"use client";

import * as React from "react";
import { classifyWorkspaceIntent } from "@/lib/adaptive/intent-classifier";
import { getPresetLayout } from "@/lib/adaptive/layout-presets";
import {
  resolveSupportedSize,
  validateAdaptiveLayout,
} from "@/lib/adaptive/widget-registry";
import {
  MAX_HISTORY_ENTRIES,
  type PersistedWorkspaceV1,
  loadPersistedWorkspace,
  savePersistedWorkspace,
} from "@/lib/persistence/workspace-storage";
import type {
  AdaptiveLayoutConfig,
  AdaptiveWidgetState,
  AnalyzeIntentResponse,
  IntentAnalysisSource,
  SessionHistoryItem,
  WidgetId,
  WidgetSize,
  WorkspaceMode,
} from "@/types/adaptive";

const MAX_INTENT_LENGTH = 500;
const CLIENT_REQUEST_TIMEOUT_MS = 35_000;

interface AdaptiveLayoutState {
  isHydrated: boolean;
  activeMode: WorkspaceMode;
  modeLabel: string;
  dashboardTitle: string;
  dashboardDescription: string;
  adaptationReason: string;
  activeIntent: string | null;
  matchedKeywords: string[];
  classificationStatus: "idle" | "matched" | "empty" | "unknown" | "error";
  feedbackMessage: string | null;
  analysisSource: IntentAnalysisSource | null;
  aiModel: string | null;
  fallbackNotice: string | null;
  isAnalyzing: boolean;
  widgets: AdaptiveWidgetState[];
  sessionHistory: SessionHistoryItem[];
  resetCount: number;
}

type AdaptiveAction =
  | {
      type: "HYDRATE_FROM_STORAGE";
      persisted: PersistedWorkspaceV1 | null;
    }
  | { type: "SET_ANALYZING"; value: boolean }
  | {
      type: "APPLY_CONFIG";
      config: AdaptiveLayoutConfig;
      intent: string | null;
      matchedKeywords: string[];
      feedbackMessage: string | null;
      source: IntentAnalysisSource;
      model?: string | null;
      fallbackNotice?: string | null;
      recordHistory?: boolean;
    }
  | {
      type: "RESTORE_HISTORY_ENTRY";
      item: SessionHistoryItem;
    }
  | {
      type: "SET_INTENT_FEEDBACK";
      status: "empty" | "unknown" | "error";
      intent: string | null;
      message: string;
      source?: IntentAnalysisSource | null;
      fallbackNotice?: string | null;
    }
  | { type: "SET_WIDGET_VISIBILITY"; id: WidgetId; visible: boolean }
  | { type: "SET_WIDGET_SIZE"; id: WidgetId; size: WidgetSize }
  | { type: "MOVE_WIDGET"; id: WidgetId; direction: "up" | "down" }
  | { type: "CLEAR_HISTORY" }
  | { type: "RESET_TO_DEFAULT" };

function createInitialState(): AdaptiveLayoutState {
  const defaultLayout = getPresetLayout("default");
  return {
    isHydrated: false,
    activeMode: defaultLayout.mode,
    modeLabel: defaultLayout.modeLabel,
    dashboardTitle: defaultLayout.title,
    dashboardDescription: defaultLayout.description,
    adaptationReason: defaultLayout.reason,
    activeIntent: null,
    matchedKeywords: [],
    classificationStatus: "idle",
    feedbackMessage: null,
    analysisSource: null,
    aiModel: null,
    fallbackNotice: null,
    isAnalyzing: false,
    widgets: defaultLayout.widgets,
    sessionHistory: [],
    resetCount: 0,
  };
}

function formatNowTime(): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
  } catch {
    return "Just now";
  }
}

function buildPersistableSnapshot(
  payload: Omit<PersistedWorkspaceV1, "version" | "updatedAt">
): string {
  return JSON.stringify(payload);
}

function adaptiveReducer(
  state: AdaptiveLayoutState,
  action: AdaptiveAction
): AdaptiveLayoutState {
  switch (action.type) {
    case "HYDRATE_FROM_STORAGE": {
      if (!action.persisted) {
        return {
          ...state,
          isHydrated: true,
        };
      }
      const p = action.persisted;
      return {
        ...state,
        isHydrated: true,
        activeMode: p.activeMode,
        modeLabel: p.modeLabel,
        dashboardTitle: p.dashboardTitle,
        dashboardDescription: p.dashboardDescription,
        adaptationReason: p.adaptationReason,
        activeIntent: p.activeIntent,
        matchedKeywords: p.matchedKeywords,
        classificationStatus: p.activeIntent ? "matched" : "idle",
        feedbackMessage: p.activeIntent ? p.adaptationReason : null,
        analysisSource: p.analysisSource,
        aiModel: p.aiModel,
        fallbackNotice: p.fallbackNotice,
        widgets: p.widgets,
        sessionHistory: p.history,
      };
    }

    case "SET_ANALYZING":
      return {
        ...state,
        isAnalyzing: action.value,
      };

    case "APPLY_CONFIG": {
      const validated = validateAdaptiveLayout(action.config);
      const nextHistory =
        action.recordHistory && action.intent
          ? [
              {
                id: `SES-${Date.now().toString().slice(-4)}`,
                intent: action.intent,
                mode: validated.mode,
                modeLabel: validated.modeLabel,
                timestamp: `Today, ${formatNowTime()}`,
                reason: validated.reason,
                source: action.source,
                model: action.model ?? null,
                layout: validated,
              },
              ...state.sessionHistory,
            ].slice(0, MAX_HISTORY_ENTRIES)
          : state.sessionHistory;

      return {
        ...state,
        activeMode: validated.mode,
        modeLabel: validated.modeLabel,
        dashboardTitle: validated.title,
        dashboardDescription: validated.description,
        adaptationReason: validated.reason,
        activeIntent: action.intent,
        matchedKeywords: action.matchedKeywords,
        classificationStatus: action.intent ? "matched" : "idle",
        feedbackMessage: action.feedbackMessage,
        analysisSource: action.source,
        aiModel: action.model ?? null,
        fallbackNotice: action.fallbackNotice ?? null,
        isAnalyzing: false,
        widgets: validated.widgets,
        sessionHistory: nextHistory,
      };
    }

    case "RESTORE_HISTORY_ENTRY": {
      const item = action.item;
      const baseConfig = item.layout ?? getPresetLayout(item.mode);
      const validated = validateAdaptiveLayout(baseConfig);

      return {
        ...state,
        activeMode: validated.mode,
        modeLabel: validated.modeLabel,
        dashboardTitle: validated.title,
        dashboardDescription: validated.description,
        adaptationReason: item.reason || validated.reason,
        activeIntent: item.intent,
        matchedKeywords: [],
        classificationStatus: "matched",
        feedbackMessage: item.reason || validated.reason,
        analysisSource: item.source,
        aiModel: item.model ?? null,
        fallbackNotice: null,
        isAnalyzing: false,
        widgets: validated.widgets,
      };
    }

    case "SET_INTENT_FEEDBACK":
      return {
        ...state,
        activeIntent: action.intent,
        classificationStatus: action.status,
        matchedKeywords: [],
        feedbackMessage: action.message,
        analysisSource: action.source ?? null,
        aiModel: null,
        fallbackNotice: action.fallbackNotice ?? null,
        isAnalyzing: false,
      };

    case "SET_WIDGET_VISIBILITY":
      return {
        ...state,
        widgets: state.widgets.map((w) =>
          w.id === action.id ? { ...w, visible: action.visible } : w
        ),
      };

    case "SET_WIDGET_SIZE":
      return {
        ...state,
        widgets: state.widgets.map((w) =>
          w.id === action.id
            ? { ...w, size: resolveSupportedSize(action.id, action.size) }
            : w
        ),
      };

    case "MOVE_WIDGET": {
      const sorted = [...state.widgets].sort((a, b) => a.priority - b.priority);
      const index = sorted.findIndex((w) => w.id === action.id);
      if (index === -1) return state;

      const targetIndex =
        action.direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= sorted.length) return state;

      const swapped = [...sorted];
      const [moved] = swapped.splice(index, 1);
      swapped.splice(targetIndex, 0, moved);

      const reindexed = swapped.map((w, idx) => ({
        ...w,
        priority: idx + 1,
      }));

      return {
        ...state,
        widgets: reindexed,
      };
    }

    case "CLEAR_HISTORY":
      return {
        ...state,
        sessionHistory: [],
      };

    case "RESET_TO_DEFAULT": {
      const defaultLayout = getPresetLayout("default");
      return {
        ...state,
        activeMode: defaultLayout.mode,
        modeLabel: defaultLayout.modeLabel,
        dashboardTitle: defaultLayout.title,
        dashboardDescription: defaultLayout.description,
        adaptationReason: defaultLayout.reason,
        activeIntent: null,
        matchedKeywords: [],
        classificationStatus: "idle",
        feedbackMessage: null,
        analysisSource: null,
        aiModel: null,
        fallbackNotice: null,
        isAnalyzing: false,
        widgets: defaultLayout.widgets,
        resetCount: state.resetCount + 1,
      };
    }

    default:
      return state;
  }
}

interface AdaptiveLayoutContextValue extends AdaptiveLayoutState {
  applyIntent: (rawIntent: string) => Promise<void>;
  applyModePreset: (mode: WorkspaceMode, customIntent?: string) => void;
  applyLayoutConfig: (
    config: AdaptiveLayoutConfig,
    source?: IntentAnalysisSource
  ) => void;
  restoreHistoryEntry: (item: SessionHistoryItem) => void;
  clearHistory: () => void;
  setWidgetVisibility: (id: WidgetId, visible: boolean) => void;
  setWidgetSize: (id: WidgetId, size: WidgetSize) => void;
  moveWidget: (id: WidgetId, direction: "up" | "down") => void;
  resetToDefault: () => void;
}

const AdaptiveLayoutContext = React.createContext<
  AdaptiveLayoutContextValue | undefined
>(undefined);

export function AdaptiveLayoutProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, dispatch] = React.useReducer(
    adaptiveReducer,
    undefined,
    createInitialState
  );
  const inFlightRef = React.useRef(false);
  const hasRestoredRef = React.useRef(false);
  const lastSavedSnapshotRef = React.useRef<string>("");

  // Restore persisted workspace once after client mount so SSR matches initial render
  React.useEffect(() => {
    const persisted = loadPersistedWorkspace();
    if (persisted) {
      lastSavedSnapshotRef.current = buildPersistableSnapshot({
        activeMode: persisted.activeMode,
        modeLabel: persisted.modeLabel,
        dashboardTitle: persisted.dashboardTitle,
        dashboardDescription: persisted.dashboardDescription,
        adaptationReason: persisted.adaptationReason,
        activeIntent: persisted.activeIntent,
        matchedKeywords: persisted.matchedKeywords,
        analysisSource: persisted.analysisSource,
        aiModel: persisted.aiModel,
        fallbackNotice: persisted.fallbackNotice,
        widgets: persisted.widgets,
        history: persisted.history,
      });
    }
    hasRestoredRef.current = true;
    dispatch({ type: "HYDRATE_FROM_STORAGE", persisted });
  }, []);

  // Persist workspace state after restoration completes, skipping redundant writes
  React.useEffect(() => {
    if (!hasRestoredRef.current || !state.isHydrated || state.isAnalyzing) {
      return;
    }

    const payload: Omit<PersistedWorkspaceV1, "version" | "updatedAt"> = {
      activeMode: state.activeMode,
      modeLabel: state.modeLabel,
      dashboardTitle: state.dashboardTitle,
      dashboardDescription: state.dashboardDescription,
      adaptationReason: state.adaptationReason,
      activeIntent: state.activeIntent,
      matchedKeywords: state.matchedKeywords,
      analysisSource: state.analysisSource,
      aiModel: state.aiModel,
      fallbackNotice: state.fallbackNotice,
      widgets: state.widgets,
      history: state.sessionHistory,
    };

    const snapshot = buildPersistableSnapshot(payload);
    if (snapshot === lastSavedSnapshotRef.current) {
      return;
    }

    lastSavedSnapshotRef.current = snapshot;
    savePersistedWorkspace(payload);
  }, [
    state.isHydrated,
    state.isAnalyzing,
    state.activeMode,
    state.modeLabel,
    state.dashboardTitle,
    state.dashboardDescription,
    state.adaptationReason,
    state.activeIntent,
    state.matchedKeywords,
    state.analysisSource,
    state.aiModel,
    state.fallbackNotice,
    state.widgets,
    state.sessionHistory,
  ]);

  const runLocalFallback = React.useCallback(
    (trimmedIntent: string, fallbackNotice: string) => {
      const result = classifyWorkspaceIntent(trimmedIntent);

      if (result.status === "unknown") {
        dispatch({
          type: "SET_INTENT_FEEDBACK",
          status: "unknown",
          intent: trimmedIntent,
          message: result.explanation,
          source: "fallback",
          fallbackNotice,
        });
        return;
      }

      if (result.mode === "default") {
        dispatch({ type: "RESET_TO_DEFAULT" });
        return;
      }

      const preset = getPresetLayout(result.mode);
      dispatch({
        type: "APPLY_CONFIG",
        config: preset,
        intent: trimmedIntent,
        matchedKeywords: result.matchedKeywords,
        feedbackMessage: result.explanation,
        source: "fallback",
        fallbackNotice,
        recordHistory: true,
      });
    },
    []
  );

  const applyIntent = React.useCallback(
    async (rawIntent: string): Promise<void> => {
      if (inFlightRef.current) return;

      const trimmed = rawIntent.trim();
      if (!trimmed) {
        dispatch({
          type: "SET_INTENT_FEEDBACK",
          status: "empty",
          intent: null,
          message:
            "Enter an objective or choose one of the suggested intents to adapt the workspace.",
        });
        return;
      }

      if (trimmed.length > MAX_INTENT_LENGTH) {
        dispatch({
          type: "SET_INTENT_FEEDBACK",
          status: "error",
          intent: trimmed.slice(0, MAX_INTENT_LENGTH),
          message: `Objective must be ${MAX_INTENT_LENGTH} characters or fewer.`,
        });
        return;
      }

      inFlightRef.current = true;
      dispatch({ type: "SET_ANALYZING", value: true });

      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        CLIENT_REQUEST_TIMEOUT_MS
      );

      try {
        const response = await fetch("/api/intent/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ intent: trimmed }),
          signal: controller.signal,
        });

        let data: AnalyzeIntentResponse | null = null;
        try {
          data = (await response.json()) as AnalyzeIntentResponse;
        } catch {
          data = null;
        }

        if (response.status >= 400 && response.status < 500 && data?.error) {
          dispatch({
            type: "SET_INTENT_FEEDBACK",
            status: "error",
            intent: trimmed,
            message: data.error,
          });
          return;
        }

        if (!response.ok || !data) {
          runLocalFallback(
            trimmed,
            "Backend request failed — used local keyword fallback."
          );
          return;
        }

        if (data.ok && data.layout) {
          const validatedLayout = validateAdaptiveLayout(data.layout);
          dispatch({
            type: "APPLY_CONFIG",
            config: validatedLayout,
            intent: trimmed,
            matchedKeywords: data.matchedKeywords ?? [],
            feedbackMessage: data.explanation ?? validatedLayout.reason,
            source: data.source,
            model: data.model ?? null,
            fallbackNotice:
              data.source === "fallback"
                ? (data.fallbackReason ?? "Used local keyword fallback.")
                : null,
            recordHistory: true,
          });
          return;
        }

        if (data.classificationStatus === "unknown") {
          dispatch({
            type: "SET_INTENT_FEEDBACK",
            status: "unknown",
            intent: trimmed,
            message:
              data.explanation ??
              'No matching workspace mode found. Try keywords like "failed transactions", "revenue growth", or "system alerts".',
            source: data.source,
            fallbackNotice: data.fallbackReason ?? null,
          });
          return;
        }

        runLocalFallback(
          trimmed,
          data.fallbackReason ??
            "AI response could not be applied — used local keyword fallback."
        );
      } catch (err) {
        const isClientTimeout =
          err instanceof Error && err.name === "AbortError";
        runLocalFallback(
          trimmed,
          isClientTimeout
            ? "Request timed out after 35s — used local keyword fallback."
            : "Could not reach /api/intent/analyze — used local keyword fallback."
        );
      } finally {
        window.clearTimeout(timeoutId);
        inFlightRef.current = false;
        dispatch({ type: "SET_ANALYZING", value: false });
      }
    },
    [runLocalFallback]
  );

  const applyModePreset = React.useCallback(
    (mode: WorkspaceMode, customIntent?: string) => {
      if (mode === "default") {
        dispatch({ type: "RESET_TO_DEFAULT" });
        return;
      }
      const preset = getPresetLayout(mode);
      dispatch({
        type: "APPLY_CONFIG",
        config: preset,
        intent: customIntent ?? preset.title,
        matchedKeywords: [mode],
        feedbackMessage: preset.reason,
        source: "preset",
        recordHistory: Boolean(customIntent),
      });
    },
    []
  );

  const applyLayoutConfig = React.useCallback(
    (
      config: AdaptiveLayoutConfig,
      source: IntentAnalysisSource = "preset"
    ) => {
      dispatch({
        type: "APPLY_CONFIG",
        config,
        intent: config.title,
        matchedKeywords: [],
        feedbackMessage: config.reason,
        source,
        recordHistory: false,
      });
    },
    []
  );

  const restoreHistoryEntry = React.useCallback((item: SessionHistoryItem) => {
    dispatch({ type: "RESTORE_HISTORY_ENTRY", item });
  }, []);

  const clearHistory = React.useCallback(() => {
    dispatch({ type: "CLEAR_HISTORY" });
  }, []);

  const setWidgetVisibility = React.useCallback(
    (id: WidgetId, visible: boolean) => {
      dispatch({ type: "SET_WIDGET_VISIBILITY", id, visible });
    },
    []
  );

  const setWidgetSize = React.useCallback(
    (id: WidgetId, size: WidgetSize) => {
      dispatch({ type: "SET_WIDGET_SIZE", id, size });
    },
    []
  );

  const moveWidget = React.useCallback(
    (id: WidgetId, direction: "up" | "down") => {
      dispatch({ type: "MOVE_WIDGET", id, direction });
    },
    []
  );

  const resetToDefault = React.useCallback(() => {
    dispatch({ type: "RESET_TO_DEFAULT" });
  }, []);

  const value = React.useMemo<AdaptiveLayoutContextValue>(
    () => ({
      ...state,
      applyIntent,
      applyModePreset,
      applyLayoutConfig,
      restoreHistoryEntry,
      clearHistory,
      setWidgetVisibility,
      setWidgetSize,
      moveWidget,
      resetToDefault,
    }),
    [
      state,
      applyIntent,
      applyModePreset,
      applyLayoutConfig,
      restoreHistoryEntry,
      clearHistory,
      setWidgetVisibility,
      setWidgetSize,
      moveWidget,
      resetToDefault,
    ]
  );

  return (
    <AdaptiveLayoutContext.Provider value={value}>
      {children}
    </AdaptiveLayoutContext.Provider>
  );
}

export function useAdaptiveLayout(): AdaptiveLayoutContextValue {
  const ctx = React.useContext(AdaptiveLayoutContext);
  if (!ctx) {
    throw new Error(
      "useAdaptiveLayout must be used within an AdaptiveLayoutProvider"
    );
  }
  return ctx;
}
