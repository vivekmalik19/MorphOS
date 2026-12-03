"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Command, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INTENT_SUGGESTIONS } from "@/data/mock-data";
import { cn } from "@/lib/utils";

interface IntentBarProps {
  onFocusSection?: (section: "transactions" | "revenue" | "system" | null) => void;
}

function getPreviewTarget(intent: string): {
  label: string;
  href: string;
  section: "transactions" | "revenue" | "system" | null;
} {
  const lower = intent.toLowerCase();
  if (lower.includes("fail") || lower.includes("transaction")) {
    return {
      label: "Open Transactions Ledger",
      href: "/transactions",
      section: "transactions",
    };
  }
  if (lower.includes("alert") || lower.includes("system") || lower.includes("health")) {
    return {
      label: "Open System Monitoring",
      href: "/system-monitoring",
      section: "system",
    };
  }
  if (lower.includes("revenue") || lower.includes("analytics") || lower.includes("performance")) {
    return {
      label: "Open Analytics",
      href: "/analytics",
      section: "revenue",
    };
  }
  return {
    label: "View Workspace History",
    href: "/workspace-history",
    section: null,
  };
}

export function IntentBar({ onFocusSection }: IntentBarProps) {
  const [intent, setIntent] = React.useState("");
  const [submittedIntent, setSubmittedIntent] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = intent.trim();
    if (!trimmed) return;
    setSubmittedIntent(trimmed);
    const target = getPreviewTarget(trimmed);
    onFocusSection?.(target.section);
  };

  const handleSuggestion = (suggestion: string) => {
    setIntent(suggestion);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    setIntent("");
    setSubmittedIntent(null);
    onFocusSection?.(null);
    inputRef.current?.focus();
  };

  const previewTarget = submittedIntent ? getPreviewTarget(submittedIntent) : null;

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
            MorphOS Adaptive Intent
          </span>
          <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            UI Preview
          </span>
        </div>
        <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
          <Command className="size-3" />
          Describe your objective to prepare your workspace
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            placeholder="What would you like to accomplish today?"
            aria-label="What would you like to accomplish today?"
            className={cn(
              "h-11 w-full rounded-xl border border-border bg-background pr-9 pl-4 text-sm text-foreground shadow-2xs transition-all outline-none placeholder:text-muted-foreground",
              "focus:border-ring focus:ring-3 focus:ring-ring/35 dark:bg-input/25"
            )}
          />
          {intent && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear intent"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={!intent.trim()}
          className="h-11 shrink-0 rounded-xl px-5 font-medium shadow-xs"
        >
          <Sparkles className="size-3.5" />
          Analyze
        </Button>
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
              onClick={() => handleSuggestion(suggestion)}
              className={cn(
                "inline-flex items-center rounded-lg border px-2.5 py-1 text-xs transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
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

      {/* UI-only confirmation banner when Analyze is clicked */}
      <AnimatePresence initial={false}>
        {submittedIntent && previewTarget && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 12 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-muted/45 px-3.5 py-2.5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">
                  Intent captured:{" "}
                  <span className="font-normal text-muted-foreground">
                    &ldquo;{submittedIntent}&rdquo;
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Adaptive layout engine is in UI preview mode — relevant modules
                  are highlighted below.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={previewTarget.href}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  {previewTarget.label}
                  <ArrowRight className="size-3" />
                </Link>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  Reset
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
