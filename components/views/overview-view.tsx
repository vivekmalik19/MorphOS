"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Layers, RotateCcw } from "lucide-react";
import { AdaptiveWidgetGrid } from "@/components/dashboard/adaptive-widget-grid";
import { IntentBar } from "@/components/dashboard/intent-bar";
import { LayoutControls } from "@/components/dashboard/layout-controls";
import { useAdaptiveLayout } from "@/components/providers/adaptive-layout-provider";
import { Button } from "@/components/ui/button";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";

export function OverviewView() {
  const isClient = useIsClient();
  const {
    activeMode,
    modeLabel,
    dashboardTitle,
    dashboardDescription,
    resetCount,
    resetToDefault,
  } = useAdaptiveLayout();

  const formattedDate = React.useMemo(() => {
    if (!isClient) return "";
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date());
  }, [isClient]);

  return (
    <div className="flex flex-col gap-6">
      {/* Dynamic workspace heading, active mode, and layout controls */}
      <motion.div
        key={activeMode}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end"
      >
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            <span>{formattedDate || "Loading workspace date..."}</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-[26px]">
            {dashboardTitle}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {dashboardDescription}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={cn(
              "inline-flex h-8.5 items-center gap-2 rounded-xl border px-3 text-xs shadow-2xs transition-colors",
              activeMode === "default"
                ? "border-border/80 bg-card"
                : "border-foreground/25 bg-foreground/5"
            )}
          >
            <Layers className="size-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">Mode:</span>
            <span className="font-semibold text-foreground">{modeLabel}</span>
          </div>

          <LayoutControls />

          {activeMode !== "default" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetToDefault}
              className="h-8.5 rounded-xl"
            >
              <RotateCcw className="size-3.5" />
              Reset to Default
            </Button>
          )}
        </div>
      </motion.div>

      {/* Prominent MorphOS natural-language intent input */}
      <IntentBar key={resetCount} />

      {/* Centralized Adaptive Layout Grid */}
      <AdaptiveWidgetGrid />
    </div>
  );
}
