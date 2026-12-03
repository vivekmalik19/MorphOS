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
  IntentClassificationResult,
  SessionHistoryItem,
  WidgetId,
  WidgetSize,
  WorkspaceMode,
} from "@/types/adaptive";

interface AdaptiveLayoutState {
  activeMode: WorkspaceMode;
  modeLabel: string;
  dashboardTitle: string;
  dashboardDescription: string;
  adaptationReason: string;
  activeIntent: string | null;
  matchedKeywords: string[];
  classificationStatus: "idle" | "matched" | "empty" | "unknown";
  feedbackMessage: string | null;
  widgets: AdaptiveWidgetState[];
  sessionHistory: SessionHistoryItem[];
  resetCount: number;
}

type AdaptiveAction =
  | {
      type: "APPLY_CONFIG";
      config: AdaptiveLayoutConfig;
      intent: string | null;
      matchedKeywords: string[];
      feedbackMessage: string | null;
      recordHistory?: boolean;
    }
  | {
      type: "SET_INTENT_FEEDBACK";
      status: "empty" | "unknown";
      intent: string | null;
      message: string;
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
        widgets: defaultLayout.widgets,
        resetCount: state.resetCount + 1,
      };
    }

    default:
      return state;
  }
}

interface AdaptiveLayoutContextValue extends AdaptiveLayoutState {
  applyIntent: (rawIntent: string) => IntentClassificationResult;
  applyModePreset: (mode: WorkspaceMode, customIntent?: string) => void;
  applyLayoutConfig: (config: AdaptiveLayoutConfig) => void;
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

  const applyIntent = React.useCallback(
    (rawIntent: string): IntentClassificationResult => {
      const result = classifyWorkspaceIntent(rawIntent);

      if (result.status === "empty") {
        dispatch({
          type: "SET_INTENT_FEEDBACK",
          status: "empty",
          intent: null,
          message: result.explanation,
        });
        return result;
      }

      if (result.status === "unknown") {
        dispatch({
          type: "SET_INTENT_FEEDBACK",
          status: "unknown",
          intent: rawIntent.trim(),
          message: result.explanation,
        });
        return result;
      }

      if (result.mode === "default") {
        dispatch({ type: "RESET_TO_DEFAULT" });
        return result;
      }

      const preset = getPresetLayout(result.mode);
      dispatch({
        type: "APPLY_CONFIG",
        config: preset,
        intent: rawIntent.trim(),
        matchedKeywords: result.matchedKeywords,
        feedbackMessage: result.explanation,
        recordHistory: true,
      });

      return result;
    },
    []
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
        recordHistory: Boolean(customIntent),
      });
    },
    []
  );

  const applyLayoutConfig = React.useCallback(
    (config: AdaptiveLayoutConfig) => {
      dispatch({
        type: "APPLY_CONFIG",
        config,
        intent: config.title,
        matchedKeywords: [],
        feedbackMessage: config.reason,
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
