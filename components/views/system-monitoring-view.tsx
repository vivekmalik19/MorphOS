"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { SystemHealth } from "@/components/dashboard/system-health";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LATENCY_HISTORY, SYSTEM_ALERTS } from "@/data/mock-data";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import type { SystemAlert } from "@/types/dashboard";

function LatencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  label?: string;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
}) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <div className="mb-1 font-medium text-foreground">{label} UTC</div>
      {payload.map((entry) => (
        <div
          key={entry.name}
          className="flex items-center justify-between gap-4 py-0.5"
        >
          <span className="text-muted-foreground">{entry.name}</span>
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {entry.value}ms
          </span>
        </div>
      ))}
    </div>
  );
}

export function SystemMonitoringView() {
  const mounted = useIsClient();
  const [alerts, setAlerts] = React.useState<SystemAlert[]>(SYSTEM_ALERTS);

  const toggleAck = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, acknowledged: !a.acknowledged } : a
      )
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex flex-col gap-6"
    >
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          System Monitoring
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Real-time infrastructure health, p95 latency telemetry, and incident alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Service Latency (p95)</CardTitle>
              <CardDescription className="mt-1">
                Response time trends across edge gateway, billing core, and intent router
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-foreground" />
                Payment Engine
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Intent Router
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-muted-foreground" />
                Edge Gateway
              </span>
            </div>

            <div className="h-[265px] w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={LATENCY_HISTORY}
                    margin={{ top: 6, right: 8, left: -14, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="time"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => `${v}ms`}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                    <Tooltip content={<LatencyTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="paymentEngine"
                      name="Payment Engine"
                      stroke="var(--foreground)"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="intentRouter"
                      name="Intent Router"
                      stroke="#10b981"
                      strokeWidth={1.75}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="apiGateway"
                      name="Edge Gateway"
                      stroke="var(--muted-foreground)"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full animate-pulse rounded-xl bg-muted/40" />
              )}
            </div>
          </CardContent>
        </Card>

        <div className="xl:col-span-5">
          <SystemHealth />
        </div>
      </div>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>System Alerts</CardTitle>
            <CardDescription className="mt-1">
              Threshold breaches and automated scaling notices
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {alerts.map((alert) => {
            const isCritical = alert.severity === "Critical";
            const isWarning = alert.severity === "Warning";

            return (
              <div
                key={alert.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border border-border/80 p-4 sm:flex-row sm:items-center",
                  alert.acknowledged && "opacity-70"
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
    </motion.div>
  );
}
