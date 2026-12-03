"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SYSTEM_ALERTS } from "@/data/mock-data";
import { cn } from "@/lib/utils";
import type { SystemAlert } from "@/types/dashboard";

export function CriticalAlerts() {
  const [alerts, setAlerts] = React.useState<SystemAlert[]>(SYSTEM_ALERTS);

  const toggleAck = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, acknowledged: !a.acknowledged } : a
      )
    );
  };

  const unacknowledged = alerts.filter((a) => !a.acknowledged).length;

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            Critical System Alerts
            {unacknowledged > 0 ? (
              <Badge variant="destructive">{unacknowledged} unacknowledged</Badge>
            ) : (
              <Badge variant="success">All acknowledged</Badge>
            )}
          </CardTitle>
          <CardDescription className="mt-1">
            Active threshold breaches, webhook degradation, and autoscaling notices
          </CardDescription>
        </div>

        <CardAction>
          <Link
            href="/system-monitoring"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Full Console
            <ArrowUpRight className="size-3" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {alerts.map((alert) => {
          const isCritical = alert.severity === "Critical";
          const isWarning = alert.severity === "Warning";

          return (
            <div
              key={alert.id}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-xl border border-border/80 p-3.5 transition-opacity sm:flex-row sm:items-center",
                alert.acknowledged ? "bg-muted/20 opacity-70" : "bg-muted/35"
              )}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                    isCritical
                      ? "bg-destructive/10 text-destructive"
                      : isWarning
                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {isCritical || isWarning ? (
                    <AlertTriangle className="size-4" />
                  ) : (
                    <Info className="size-4" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {alert.title}
                    </span>
                    <Badge
                      variant={
                        isCritical
                          ? "destructive"
                          : isWarning
                            ? "warning"
                            : "muted"
                      }
                    >
                      {alert.severity}
                    </Badge>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {alert.service} · {alert.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {alert.detail}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant={alert.acknowledged ? "outline" : "secondary"}
                size="sm"
                onClick={() => toggleAck(alert.id)}
                className="shrink-0"
              >
                <CheckCircle2 className="size-3.5" />
                {alert.acknowledged ? "Acknowledged" : "Acknowledge"}
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
