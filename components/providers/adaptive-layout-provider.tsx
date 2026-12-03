"use client";

import * as React from "react";
import { classifyWorkspaceIntent } from "@/lib/adaptive/intent-classifier";
import { getPresetLayout } from "@/lib/adaptive/layout-presets";
import {
  resolveSupportedSize,
  validateAdaptiveLayout,
} from "@/lib/adaptive/widget-registry";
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
  | { type: "RESET_TO_DEFAULT" };

function createInitialState(): AdaptiveLayoutState {
  const defaultLayout = getPresetLayout("default");
  return {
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

function adaptiveReducer(
  state: AdaptiveLayoutState,
  action: AdaptiveAction
): AdaptiveLayoutState {
  switch (action.type) {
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
              },
              ...state.sessionHistory,
            ].slice(0, 8)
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
