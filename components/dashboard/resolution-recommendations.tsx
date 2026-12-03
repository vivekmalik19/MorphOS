"use client";

import * as React from "react";
import { CheckCircle2, PlayCircle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface RecommendationItem {
  id: string;
  title: string;
  impact: string;
  priority: "High" | "Medium";
  detail: string;
}

const RECOMMENDATIONS: RecommendationItem[] = [
  {
    id: "REC-1",
    title: "Failover EU 3DS verification to secondary PSP node",
    impact: "Recovers ~$1,450",
    priority: "High",
    detail: "Bypasses elevated eu-central-1 issuer webhook latency (246ms).",
  },
  {
    id: "REC-2",
    title: "Send card-update link for Stratos Freight (TXN-94814)",
    impact: "Recovers $1,200",
    priority: "High",
    detail: "Mastercard •••• 6280 expired; automated dunning reduces involuntary churn.",
  },
  {
    id: "REC-3",
    title: "Keep smart-retry active for LatticeOps (TXN-94817)",
    impact: "Recovers $890",
    priority: "Medium",
    detail: "Retry scheduled at optimal settlement window (04:00 UTC).",
  },
];

export function ResolutionRecommendations() {
  const [stagedIds, setStagedIds] = React.useState<Record<string, boolean>>({});

  const toggleStage = (id: string) => {
    setStagedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = Object.values(stagedIds).filter(Boolean).length;

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-foreground" />
              Resolution Recommendations
            </CardTitle>
            <CardDescription className="mt-1">
              Suggested recovery actions ordered by revenue impact
            </CardDescription>
          </div>
          <Badge variant="secondary">
            {completedCount}/{RECOMMENDATIONS.length} staged
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {RECOMMENDATIONS.map((rec) => {
          const isStaged = Boolean(stagedIds[rec.id]);
          return (
            <div
              key={rec.id}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-xl border border-border/75 p-3.5 transition-colors sm:flex-row sm:items-center",
                isStaged ? "bg-muted/50 opacity-85" : "bg-muted/20 hover:bg-muted/35"
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={rec.priority === "High" ? "warning" : "muted"}>
                    {rec.priority}
                  </Badge>
                  <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    {rec.impact}
                  </span>
                </div>
                <p
                  className={cn(
                    "mt-1.5 text-xs font-medium text-foreground",
                    isStaged && "line-through text-muted-foreground"
                  )}
                >
                  {rec.title}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {rec.detail}
                </p>
              </div>

              <Button
                type="button"
                size="sm"
                variant={isStaged ? "outline" : "secondary"}
                onClick={() => toggleStage(rec.id)}
                className="shrink-0"
              >
                {isStaged ? (
                  <>
                    <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    Staged
                  </>
                ) : (
                  <>
                    <PlayCircle className="size-3.5" />
                    Stage Action
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
