"use client";

import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LATENCY_HISTORY } from "@/data/mock-data";
import { useIsClient } from "@/lib/use-is-client";

function LatencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  label?: string;
  payload?: Array<{ name?: string; value?: number }>;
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

export function PerformanceMetrics() {
  const mounted = useIsClient();
  const latest = LATENCY_HISTORY[LATENCY_HISTORY.length - 1];

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle>Service Performance &amp; Latency</CardTitle>
            <CardDescription className="mt-1">
              p95 latency telemetry across core gateway and settlement nodes
            </CardDescription>
          </div>
          <Badge variant="warning">p95 {latest.paymentEngine}ms</Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-border/70 bg-muted/35 p-3">
          <div>
            <div className="text-[11px] text-muted-foreground">Edge Gateway</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
              {latest.apiGateway}ms
            </div>
          </div>
          <div className="border-x border-border/60 px-2.5">
            <div className="text-[11px] text-muted-foreground">Payment Engine</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-amber-600 tabular-nums dark:text-amber-400">
              {latest.paymentEngine}ms
            </div>
          </div>
          <div className="pl-1">
            <div className="text-[11px] text-muted-foreground">Error Rate</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
              0.42%
            </div>
          </div>
        </div>

        <div className="h-[225px] w-full">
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
  );
}
