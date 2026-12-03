"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  Sparkles,
  UserPlus,
} from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RECENT_ACTIVITY } from "@/data/mock-data";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/types/dashboard";

const ACTIVITY_ICON: Record<ActivityItem["type"], React.ElementType> = {
  alert: AlertTriangle,
  transaction: ArrowLeftRight,
  workspace: Sparkles,
  customer: UserPlus,
};

export function RecentActivity({ focusFilter }: { focusFilter?: string }) {
  const isIncidentFocus = focusFilter === "investigation";
  const isMonitoringFocus = focusFilter === "monitoring";

  const visibleEvents = React.useMemo(() => {
    if (isIncidentFocus) {
      return RECENT_ACTIVITY.filter(
        (item) => item.type === "alert" || item.type === "transaction"
      );
    }
    if (isMonitoringFocus) {
      return RECENT_ACTIVITY.filter(
        (item) => item.type === "alert" || item.type === "workspace"
      );
    }
    return RECENT_ACTIVITY;
  }, [isIncidentFocus, isMonitoringFocus]);

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>
            {isIncidentFocus
              ? "Related Incident Events"
              : isMonitoringFocus
                ? "Recent Telemetry Events"
                : "Recent Activity"}
          </CardTitle>
          <CardDescription className="mt-1">
            {isIncidentFocus
              ? "Events correlated with today's failed payments and EU latency"
              : isMonitoringFocus
                ? "Infrastructure threshold changes and service events"
                : "Audit stream across billing, telemetry, and workspace state"}
          </CardDescription>
        </div>
        <CardAction>
          <Link
            href="/workspace-history"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            History
            <ArrowUpRight className="size-3" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div className="relative flex flex-col gap-4">
          {visibleEvents.map((item, idx) => {
            const Icon = ACTIVITY_ICON[item.type];
            const isLast = idx === visibleEvents.length - 1;

            return (
              <div key={item.id} className="relative flex gap-3">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute top-7 bottom-[-16px] left-3.5 w-px bg-border/80"
                  />
                )}
                <div
                  className={cn(
                    "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background",
                    item.type === "alert" &&
                      "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  )}
                >
                  <Icon className="size-3.5" />
                </div>

                <div className="min-w-0 flex-1 pb-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-foreground">
                      {item.title}
                    </p>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                  <span className="mt-1 inline-block text-[10px] font-medium text-muted-foreground/80">
                    {item.actor}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
