"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { CriticalAlerts } from "@/components/dashboard/critical-alerts";
import { CustomerAnalytics } from "@/components/dashboard/customer-analytics";
import { PerformanceMetrics } from "@/components/dashboard/performance-metrics";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { ResolutionRecommendations } from "@/components/dashboard/resolution-recommendations";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { RootCauseAnalysis } from "@/components/dashboard/root-cause-analysis";
import { StatCards } from "@/components/dashboard/stat-cards";
import { SystemHealth } from "@/components/dashboard/system-health";
import { TransactionsTable } from "@/components/dashboard/transactions-table";
import { useAdaptiveLayout } from "@/components/providers/adaptive-layout-provider";
import { Button } from "@/components/ui/button";
import { RECENT_TRANSACTIONS, STAT_METRICS } from "@/data/mock-data";
import { cn } from "@/lib/utils";
import type {
  AdaptiveWidgetState,
  WidgetSize,
  WorkspaceMode,
} from "@/types/adaptive";
import type { TransactionStatus } from "@/types/dashboard";

const SIZE_COL_SPAN: Record<WidgetSize, string> = {
  small: "md:col-span-3 xl:col-span-4",
  medium: "md:col-span-6 xl:col-span-6",
  large: "md:col-span-6 xl:col-span-12",
};

function renderWidgetNode(
  widget: AdaptiveWidgetState,
  activeMode: WorkspaceMode
): React.ReactNode {
  switch (widget.id) {
    case "kpi-summary":
      return (
        <StatCards
          metrics={STAT_METRICS}
          compactColumns={widget.size !== "large"}
        />
      );
    case "revenue-performance":
      return <RevenueChart highlighted={activeMode === "analytics"} />;
    case "customer-analytics":
      return <CustomerAnalytics />;
    case "transactions-ledger": {
      const initialFilter: "All" | TransactionStatus =
        widget.focusFilter === "Failed"
          ? "Failed"
          : widget.focusFilter === "Completed"
            ? "Completed"
            : "All";
      return (
        <TransactionsTable
          key={`${activeMode}-${initialFilter}`}
          transactions={RECENT_TRANSACTIONS}
          compact
          highlighted={activeMode === "investigation"}
          initialFilter={initialFilter}
        />
      );
    }
    case "system-health":
      return <SystemHealth highlighted={activeMode === "monitoring"} />;
    case "recent-events":
      return <RecentActivity focusFilter={widget.focusFilter} />;
    case "root-cause-analysis":
      return <RootCauseAnalysis />;
    case "resolution-recommendations":
      return <ResolutionRecommendations />;
    case "critical-alerts":
      return <CriticalAlerts />;
    case "performance-metrics":
      return <PerformanceMetrics />;
    default:
      return null;
  }
}

export function AdaptiveWidgetGrid() {
  const { activeMode, widgets, resetToDefault } = useAdaptiveLayout();

  const visibleWidgets = React.useMemo(
    () =>
      widgets
        .filter((w) => w.visible)
        .sort((a, b) => a.priority - b.priority),
    [widgets]
  );

  if (visibleWidgets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
        <p className="text-sm font-medium text-foreground">
          All dashboard widgets are currently hidden.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Restore the default workspace layout or re-enable widgets from the Layout menu.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={resetToDefault}
          className="mt-4"
        >
          <RotateCcw className="size-3.5" />
          Reset to Default
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-6 xl:grid-cols-12">
      <AnimatePresence initial={false} mode="popLayout">
        {visibleWidgets.map((widget) => (
          <motion.div
            key={widget.id}
            layout
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{
              layout: { type: "spring", stiffness: 320, damping: 30 },
              opacity: { duration: 0.2 },
            }}
            className={cn("min-w-0", SIZE_COL_SPAN[widget.size])}
          >
            {renderWidgetNode(widget, activeMode)}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
