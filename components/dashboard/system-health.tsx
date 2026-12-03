"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SYSTEM_ALERTS, SYSTEM_SERVICES } from "@/data/mock-data";
import { cn } from "@/lib/utils";

export function SystemHealth({ highlighted = false }: { highlighted?: boolean }) {
  const activeAlertCount = SYSTEM_ALERTS.filter((a) => !a.acknowledged).length;

  return (
    <Card
      className={cn(
        "h-full transition-all duration-200",
        highlighted && "ring-2 ring-foreground/40 shadow-md"
      )}
    >
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            System Health
            {activeAlertCount > 0 && (
              <Badge variant="warning">{activeAlertCount} active alerts</Badge>
            )}
          </CardTitle>
          <CardDescription className="mt-1">
            Core service availability, p95 latency, and node load
          </CardDescription>
        </div>
        <CardAction>
          <Link
            href="/system-monitoring"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Telemetry
            <ArrowUpRight className="size-3" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {SYSTEM_SERVICES.map((service) => {
          const isDegraded = service.status === "Degraded";
          const isCritical = service.status === "Critical";

          return (
            <div
              key={service.id}
              className="rounded-xl border border-border/70 bg-muted/25 p-3 transition-colors hover:bg-muted/45"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Server className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate text-xs font-medium text-foreground">
                    {service.name}
                  </span>
                </div>
                <Badge
                  variant={
                    isCritical
                      ? "destructive"
                      : isDegraded
                        ? "warning"
                        : "success"
                  }
                >
                  {service.status}
                </Badge>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="font-mono">{service.region}</span>
                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span>{service.latencyMs}ms</span>
                  <span>{service.uptime}</span>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2.5">
                <Progress
                  value={service.loadPct}
                  indicatorClassName={cn(
                    isDegraded && "bg-amber-500",
                    isCritical && "bg-destructive"
                  )}
                />
                <span className="w-8 text-right font-mono text-[10px] text-muted-foreground tabular-nums">
                  {service.loadPct}%
                </span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
