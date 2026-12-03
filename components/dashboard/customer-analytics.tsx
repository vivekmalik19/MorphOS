"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CUSTOMER_SEGMENTS } from "@/data/mock-data";
import { formatCurrency, formatNumber } from "@/lib/format";

export function CustomerAnalytics() {
  const totalCustomers = CUSTOMER_SEGMENTS.reduce(
    (sum, seg) => sum + seg.customers,
    0
  );

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            Customer Analytics
          </CardTitle>
          <CardDescription className="mt-1">
            Revenue distribution &amp; retention across plan tiers
          </CardDescription>
        </div>
        <CardAction>
          <Link
            href="/customers"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Directory
            <ArrowUpRight className="size-3" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        {/* Highlight metrics row */}
        <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-border/70 bg-muted/35 p-3">
          <div>
            <div className="text-[11px] text-muted-foreground">Net Retention</div>
            <div className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums">
              114.6%
            </div>
          </div>
          <div className="border-x border-border/60 px-2.5">
            <div className="text-[11px] text-muted-foreground">Monthly Churn</div>
            <div className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums">
              1.42%
            </div>
          </div>
          <div className="pl-1">
            <div className="text-[11px] text-muted-foreground">Avg. LTV</div>
            <div className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums">
              $6,150
            </div>
          </div>
        </div>

        {/* Segment bars */}
        <div className="flex flex-col gap-3.5">
          {CUSTOMER_SEGMENTS.map((segment) => (
            <div key={segment.name} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">
                    {segment.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {formatNumber(segment.customers)} accounts
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                    {formatCurrency(segment.mrr)}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    {segment.growth}
                  </span>
                </div>
              </div>
              <Progress value={segment.share} />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5" />
            {formatNumber(totalCustomers)} active workspaces
          </span>
          <span className="font-mono">Q4 Cohort</span>
        </div>
      </CardContent>
    </Card>
  );
}
