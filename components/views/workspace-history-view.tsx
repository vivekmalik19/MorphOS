"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Clock, Layers, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WORKSPACE_HISTORY } from "@/data/mock-data";

export function WorkspaceHistoryView() {
  const [restoredId, setRestoredId] = React.useState<string | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Workspace History
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Previously captured natural-language objectives and adaptive UI configurations.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex h-8 w-fit items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Sparkles className="size-3.5" />
          New Intent on Overview
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {WORKSPACE_HISTORY.map((entry) => {
          const isRestored = restoredId === entry.id;

          return (
            <Card key={entry.id} className="justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{entry.mode}</Badge>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {entry.id}
                      </span>
                    </div>
                    <CardTitle className="mt-2.5 text-sm leading-snug">
                      &ldquo;{entry.intent}&rdquo;
                    </CardTitle>
                  </div>
                  <Badge variant={entry.status === "Saved" ? "success" : "muted"}>
                    {entry.status}
                  </Badge>
                </div>
                <CardDescription className="mt-1 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" />
                    {entry.timestamp}
                  </span>
                  <span>{entry.duration}</span>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <Layers className="size-3" />
                    Pinned workspace modules
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {entry.pinnedModules.map((mod) => (
                      <span
                        key={mod}
                        className="rounded-md border border-border/70 bg-muted/40 px-2 py-1 text-[11px] text-foreground"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border/60 pt-3">
                  <span className="text-[11px] text-muted-foreground">
                    {isRestored
                      ? "Preview state selected (UI only)"
                      : "Snapshot ready"}
                  </span>
                  <Button
                    variant={isRestored ? "default" : "outline"}
                    size="sm"
                    onClick={() =>
                      setRestoredId(isRestored ? null : entry.id)
                    }
                  >
                    {isRestored ? "Selected" : "Preview Layout"}
                    <ArrowUpRight className="size-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );
}
