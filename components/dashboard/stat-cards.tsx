"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  DollarSign,
  Percent,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { StatMetric } from "@/types/dashboard";

const ICON_MAP = {
  revenue: DollarSign,
  transactions: ArrowLeftRight,
  customers: Users,
  conversion: Percent,
} as const;

function MiniSparkline({
  points,
  positive,
}: {
  points: number[];
  positive: boolean;
}) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const width = 68;
  const height = 24;

  const coords = points
    .map((val, idx) => {
      const x = (idx / Math.max(points.length - 1, 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="overflow-visible"
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
        className={
          positive
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-amber-600 dark:text-amber-400"
        }
      />
    </svg>
  );
}

export function StatCards({
  metrics,
  compactColumns = false,
}: {
  metrics: StatMetric[];
  compactColumns?: boolean;
}) {
  return (
    <section
      aria-label="Key Performance Metrics"
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2",
        !compactColumns && "xl:grid-cols-4"
      )}
    >
      {metrics.map((metric, idx) => {
        const Icon = ICON_MAP[metric.id];
        const isUp = metric.trend === "up";

        return (
          <motion.div
            key={metric.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.04, ease: "easeOut" }}
          >
            <Card
              size="sm"
              className="transition-all duration-200 hover:-translate-y-0.5 hover:ring-foreground/20 hover:shadow-sm"
            >
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {metric.label}
                  </span>
                  <span className="flex size-7 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground">
                    <Icon className="size-3.5" />
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                      {metric.value}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium",
                          isUp
                            ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                            : "bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                        )}
                      >
                        {isUp ? (
                          <TrendingUp className="size-3" />
                        ) : (
                          <TrendingDown className="size-3" />
                        )}
                        {metric.change}
                      </span>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {metric.comparison}
                      </span>
                    </div>
                  </div>

                  <MiniSparkline points={metric.sparkline} positive={isUp} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </section>
  );
}
