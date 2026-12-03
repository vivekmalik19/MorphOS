"use client";

import * as React from "react";
import { AlertOctagon, Cpu, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RECENT_TRANSACTIONS } from "@/data/mock-data";
import { formatCurrency } from "@/lib/format";

const FAILURE_DRIVERS = [
  {
    cause: "3DS Issuer Webhook Timeout",
    share: 52,
    affectedCount: 1,
    impactedAmount: 1450,
    detail: "Correlated with eu-central-1 p95 spike (246ms).",
    severity: "critical" as const,
  },
  {
    cause: "Expired Payment Method",
    share: 28,
    affectedCount: 1,
    impactedAmount: 1200,
    detail: "Card lifecycle updater pending next billing cycle.",
    severity: "warning" as const,
  },
  {
    cause: "Insufficient Funds (Issuer Decline)",
    share: 20,
    affectedCount: 1,
    impactedAmount: 890,
    detail: "Automated smart-retry scheduled in 4 hours.",
    severity: "muted" as const,
  },
];

export function RootCauseAnalysis() {
  const failedTxns = RECENT_TRANSACTIONS.filter((t) => t.status === "Failed");
  const totalAtRisk = failedTxns.reduce((sum, t) => sum + t.amount, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertOctagon className="size-4 text-destructive" />
              Root Cause Analysis
            </CardTitle>
            <CardDescription className="mt-1">
              Primary failure vectors across today&apos;s declined charges
            </CardDescription>
          </div>
          <Badge variant="destructive">
            {formatCurrency(totalAtRisk)} at risk
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs">
          <Cpu className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold text-foreground">
              Infrastructure Correlation:
            </span>{" "}
            <span className="text-muted-foreground">
              ACH/3DS failure TXN-94820 occurred 6 minutes after{" "}
              <span className="font-mono text-foreground">eu-central-1</span>{" "}
              settlement latency crossed 240ms.
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3.5">
          {FAILURE_DRIVERS.map((driver) => (
            <div key={driver.cause} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-foreground">
                  {driver.cause}
                </span>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span className="text-muted-foreground">
                    {formatCurrency(driver.impactedAmount)}
                  </span>
                  <span className="font-semibold text-foreground">
                    {driver.share}%
                  </span>
                </div>
              </div>
              <Progress
                value={driver.share}
                indicatorClassName={
                  driver.severity === "critical"
                    ? "bg-destructive"
                    : driver.severity === "warning"
                      ? "bg-amber-500"
                      : undefined
                }
              />
              <p className="text-[11px] text-muted-foreground">{driver.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="size-3.5" />
            {failedTxns.length} accounts affected today
          </span>
          <span className="font-mono">Confidence: High</span>
        </div>
      </CardContent>
    </Card>
  );
}
