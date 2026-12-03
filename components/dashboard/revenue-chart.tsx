"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { REVENUE_SERIES } from "@/data/mock-data";
import { formatCurrency, formatNumber } from "@/lib/format";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import type { RevenueTimeframe } from "@/types/dashboard";

const TIMEFRAMES: RevenueTimeframe[] = ["7D", "30D", "90D", "12M"];

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number;
    dataKey?: string;
    payload?: { transactions: number };
  }>;
}

function RevenueTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const actual = payload.find((p) => p.dataKey === "revenue")?.value ?? 0;
  const target = payload.find((p) => p.dataKey === "target")?.value ?? 0;
  const txns = payload[0]?.payload?.transactions ?? 0;

  return (
    <div className="rounded-xl border border-border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg">
      <div className="mb-1.5 font-medium text-foreground">{label}</div>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-foreground" />
            Revenue
          </span>
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {formatCurrency(actual)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-muted-foreground/50" />
            Target
          </span>
          <span className="font-mono font-medium text-muted-foreground tabular-nums">
            {formatCurrency(target)}
          </span>
        </div>
        <div className="mt-1 border-t border-border/60 pt-1 text-[11px] text-muted-foreground">
          {formatNumber(txns)} settled transactions
        </div>
      </div>
    </div>
  );
}

export function RevenueChart({ highlighted = false }: { highlighted?: boolean }) {
  const [timeframe, setTimeframe] = React.useState<RevenueTimeframe>("30D");
  const mounted = useIsClient();

  const data = REVENUE_SERIES[timeframe];
  const latestRevenue = data[data.length - 1]?.revenue ?? 0;
  const latestTarget = data[data.length - 1]?.target ?? 0;
  const variancePct =
    latestTarget > 0
      ? (((latestRevenue - latestTarget) / latestTarget) * 100).toFixed(1)
      : "0.0";

  return (
    <Card
      className={cn(
        "transition-all duration-200",
        highlighted && "ring-2 ring-foreground/40 shadow-md"
      )}
    >
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            Revenue Performance
            <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              +{variancePct}% vs target
            </span>
          </CardTitle>
          <CardDescription className="mt-1">
            Gross recurring revenue compared against quarterly baseline forecast
          </CardDescription>
        </div>

        <CardAction>
          <div
            role="group"
            aria-label="Revenue timeframe"
            className="inline-flex items-center rounded-lg bg-muted p-0.5"
          >
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-all",
                  timeframe === tf
                    ? "bg-background text-foreground shadow-2xs dark:bg-card"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tf}
              </button>
            ))}
          </div>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div className="mb-4 flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-3.5 rounded-full bg-foreground" />
            <span>Actual Revenue</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-3.5 rounded-full border-t border-dashed border-muted-foreground" />
            <span>Forecast Target</span>
          </div>
        </div>

        <div className="h-[270px] w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 6, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="morphosRevFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--foreground)" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="var(--foreground)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={10}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  tickFormatter={(val: number) => formatCurrency(val, true)}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip content={<RevenueTooltip />} />
                <Area
                  type="monotone"
                  dataKey="target"
                  stroke="var(--muted-foreground)"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="none"
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--foreground)"
                  strokeWidth={2}
                  fill="url(#morphosRevFill)"
                  activeDot={{
                    r: 4,
                    fill: "var(--foreground)",
                    stroke: "var(--background)",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-muted/40" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
