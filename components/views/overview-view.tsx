"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CalendarDays, Layers } from "lucide-react";
import { CustomerAnalytics } from "@/components/dashboard/customer-analytics";
import { IntentBar } from "@/components/dashboard/intent-bar";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { StatCards } from "@/components/dashboard/stat-cards";
import { SystemHealth } from "@/components/dashboard/system-health";
import { TransactionsTable } from "@/components/dashboard/transactions-table";
import { RECENT_TRANSACTIONS, STAT_METRICS } from "@/data/mock-data";
import { useIsClient } from "@/lib/use-is-client";

export function OverviewView() {
  const isClient = useIsClient();
  const [focusedSection, setFocusedSection] = React.useState<
    "transactions" | "revenue" | "system" | null
  >(null);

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
      {/* Welcome header & date */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"
      >
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            <span>{formattedDate || "Loading workspace date..."}</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-[26px]">
            Welcome back, Vivek
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Monitor revenue telemetry, transaction health, and system reliability in one adaptive surface.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-border/80 bg-card px-3 py-2 text-xs shadow-2xs">
          <Layers className="size-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">Workspace mode:</span>
          <span className="font-medium text-foreground">
            {focusedSection === "transactions"
              ? "Transaction Triage"
              : focusedSection === "revenue"
                ? "Revenue Focus"
                : focusedSection === "system"
                  ? "System Reliability"
                  : "Executive Overview"}
          </span>
        </div>
      </motion.div>

      {/* Prominent MorphOS natural-language intent input */}
      <IntentBar onFocusSection={setFocusedSection} />

      {/* Four statistic cards */}
      <StatCards metrics={STAT_METRICS} />

      {/* Revenue chart + Customer analytics */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <RevenueChart highlighted={focusedSection === "revenue"} />
        </div>
        <div className="xl:col-span-4">
          <CustomerAnalytics />
        </div>
      </div>

      {/* Recent transactions table */}
      <TransactionsTable
        key={focusedSection === "transactions" ? "transactions-failed" : "transactions-all"}
        transactions={RECENT_TRANSACTIONS}
        compact
        highlighted={focusedSection === "transactions"}
        initialFilter={focusedSection === "transactions" ? "Failed" : "All"}
      />

      {/* System health + Recent activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SystemHealth highlighted={focusedSection === "system"} />
        <RecentActivity />
      </div>
    </div>
  );
}
