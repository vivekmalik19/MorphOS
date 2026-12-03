"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CustomerAnalytics } from "@/components/dashboard/customer-analytics";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { StatCards } from "@/components/dashboard/stat-cards";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CHANNEL_PERFORMANCE, STAT_METRICS } from "@/data/mock-data";
import { formatCurrency, formatNumber } from "@/lib/format";
import { useIsClient } from "@/lib/use-is-client";

function ChannelTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  label?: string;
  payload?: Array<{
    value?: number;
    payload?: { conversionRate: number; customers: number };
  }>;
}) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <div className="font-medium text-foreground">{label}</div>
      <div className="mt-1 font-mono font-semibold text-foreground tabular-nums">
        {formatCurrency(item.value ?? 0)}
      </div>
      <div className="mt-0.5 text-[11px] text-muted-foreground">
        {item.payload?.conversionRate}% conv. ·{" "}
        {formatNumber(item.payload?.customers ?? 0)} accounts
      </div>
    </div>
  );
}

export function AnalyticsView() {
  const mounted = useIsClient();

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex flex-col gap-6"
    >
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Revenue &amp; Funnel Analytics
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Analyze recurring revenue velocity, acquisition channels, and tier expansion.
        </p>
      </div>

      <StatCards metrics={STAT_METRICS} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <RevenueChart />
        </div>
        <div className="xl:col-span-4">
          <CustomerAnalytics />
        </div>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Acquisition Channel Attribution</CardTitle>
            <CardDescription className="mt-1">
              Monthly recurring revenue and conversion efficiency by source
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-[250px] lg:col-span-7">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={CHANNEL_PERFORMANCE}
                    margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="channel"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => formatCurrency(v, true)}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                    <Tooltip content={<ChannelTooltip />} />
                    <Bar
                      dataKey="revenue"
                      fill="var(--foreground)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={48}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full animate-pulse rounded-xl bg-muted/40" />
              )}
            </div>

            <div className="flex flex-col justify-center gap-3 lg:col-span-5">
              {CHANNEL_PERFORMANCE.map((ch) => (
                <div
                  key={ch.channel}
                  className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-medium text-foreground">{ch.channel}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {formatNumber(ch.customers)} customers · {ch.conversionRate}% conv.
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {formatCurrency(ch.revenue)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
