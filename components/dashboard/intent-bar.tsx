"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Command,
  Cpu,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useAdaptiveLayout } from "@/components/providers/adaptive-layout-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { INTENT_SUGGESTIONS } from "@/data/mock-data";
import { cn } from "@/lib/utils";
import type { WorkspaceMode } from "@/types/adaptive";

const QUICK_MODE_SWITCHES: Array<{
  mode: WorkspaceMode;
  label: string;
  sampleIntent: string;
}> = [
  {
    mode: "investigation",
    label: "Investigation",
    sampleIntent: "Investigate today's failed transactions",
  },
  {
    mode: "analytics",
    label: "Business Analytics",
    sampleIntent: "Analyze revenue performance and customer growth",
  },
  {
    mode: "monitoring",
    label: "System Monitoring",
    sampleIntent: "Show critical system alerts and system health",
  },
];

export function IntentBar() {
  const {
    activeMode,
    modeLabel,
    activeIntent,
    adaptationReason,
    matchedKeywords,
    classificationStatus,
    feedbackMessage,
    analysisSource,
    aiModel,
    fallbackNotice,
    isAnalyzing,
    applyIntent,
    applyModePreset,
    resetToDefault,
  } = useAdaptiveLayout();

  const [intent, setIntent] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAnalyzing) return;
    void applyIntent(intent);
  };

  const handleSuggestion = (suggestion: string) => {
    if (isAnalyzing) return;
    setIntent(suggestion);
    inputRef.current?.focus();
  };

  const handleQuickMode = (mode: WorkspaceMode, sampleIntent: string) => {
    if (isAnalyzing) return;
    setIntent(sampleIntent);
    applyModePreset(mode, sampleIntent);
  };

  const handleReset = () => {
    if (isAnalyzing) return;
    setIntent("");
    resetToDefault();
    inputRef.current?.focus();
  };

  const showBanner =
    isAnalyzing ||
    classificationStatus === "empty" ||
    classificationStatus === "unknown" ||
    classificationStatus === "error" ||
    (classificationStatus === "matched" && activeMode !== "default") ||
    Boolean(activeIntent);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      aria-label="MorphOS Adaptive Intent"
      className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-6 items-center justify-center rounded-md bg-foreground text-background">
            <Sparkles className="size-3.5" />
          </span>
          <span className="text-xs font-semibold tracking-tight text-foreground">
            MorphOS Adaptive Engine
          </span>
          <Badge variant={activeMode === "default" ? "secondary" : "default"}>
            {modeLabel}
          </Badge>
          {analysisSource === "gemini" && (
            <Badge variant="success" className="gap-1">
              <Sparkles className="size-2.5" />
              Gemini AI
            </Badge>
          )}
          {analysisSource === "fallback" && (
            <Badge variant="warning" className="gap-1">
              <Cpu className="size-2.5" />
              Fallback Mode
            </Badge>
          )}
        </div>
        <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
          <Command className="size-3" />
          Describe any objective — AI adapts your layout dynamically
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={intent}
            disabled={isAnalyzing}
            maxLength={500}
            onChange={(e) => setIntent(e.target.value)}
            placeholder="What would you like to accomplish today?"
            aria-label="What would you like to accomplish today?"
            className={cn(
              "h-11 w-full rounded-xl border border-border bg-background pr-9 pl-4 text-sm text-foreground shadow-2xs transition-all outline-none placeholder:text-muted-foreground disabled:opacity-60",
              "focus:border-ring focus:ring-3 focus:ring-ring/35 dark:bg-input/25"
            )}
          />
          {intent && !isAnalyzing && (
            <button
              type="button"
              onClick={() => {
                setIntent("");
                inputRef.current?.focus();
              }}
              aria-label="Clear input"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="submit"
            size="lg"
            disabled={isAnalyzing}
            className="h-11 flex-1 rounded-xl px-5 font-medium shadow-xs sm:flex-none"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="size-3.5" />
                Analyze
              </>
            )}
          </Button>
          {activeMode !== "default" && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isAnalyzing}
              onClick={handleReset}
              className="h-11 rounded-xl px-3.5"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          )}
        </div>
      </form>

      {/* Suggestion pills */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium text-muted-foreground">
          Try:
        </span>
        {INTENT_SUGGESTIONS.map((suggestion) => {
          const isSelected = intent === suggestion;
          return (
            <button
              key={suggestion}
              type="button"
              disabled={isAnalyzing}
              onClick={() => handleSuggestion(suggestion)}
              className={cn(
                "inline-flex items-center rounded-lg border px-2.5 py-1 text-xs transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                isSelected
                  ? "border-foreground/30 bg-foreground/5 font-medium text-foreground"
                  : "border-border/80 bg-muted/40 text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground"
              )}
            >
              {suggestion}
            </button>
          );
        })}
      </div>

      {/* Loading, adaptation explanation, fallback notice, or error feedback */}
      <AnimatePresence initial={false}>
        {showBanner && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 12 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {isAnalyzing ? (
              <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/45 px-3.5 py-2.5">
                <Loader2 className="size-4 shrink-0 animate-spin text-foreground" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Analyzing workspace objective...
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Selecting and sizing registered modules for your intent.
                  </p>
                </div>
              </div>
            ) : classificationStatus === "error" ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Unable to analyze objective
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {feedbackMessage}
                  </p>
                </div>
              </div>
            ) : classificationStatus === "empty" ||
              classificationStatus === "unknown" ? (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      {classificationStatus === "empty"
                        ? "No objective entered"
                        : `Unrecognized intent: "${activeIntent}"`}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {feedbackMessage}
                    </p>
                    {fallbackNotice && (
                      <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        {fallbackNotice}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_MODE_SWITCHES.map((item) => (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() =>
                        handleQuickMode(item.mode, item.sampleIntent)
                      }
                      className="inline-flex h-7 items-center rounded-lg border border-border bg-background px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-muted/45 px-3.5 py-2.5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Adapted to {modeLabel}
                    </span>
                    {activeIntent && (
                      <span className="truncate text-xs text-muted-foreground">
                        for &ldquo;{activeIntent}&rdquo;
                      </span>
                    )}
                    {analysisSource === "gemini" && aiModel && (
                      <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                        {aiModel}
                      </span>
                    )}
                    {matchedKeywords.length > 0 && (
                      <span className="hidden rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground ring-1 ring-border/70 sm:inline-block">
                        signals: {matchedKeywords.slice(0, 3).join(", ")}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    {adaptationReason}
                  </p>
                  {fallbackNotice && (
                    <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                      Fallback active: {fallbackNotice}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleReset}
                  className="shrink-0 self-start sm:self-center"
                >
                  <RotateCcw className="size-3" />
                  Reset to Default
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
