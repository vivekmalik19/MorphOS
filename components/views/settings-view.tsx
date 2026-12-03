"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const mounted = useIsClient();

  const [adaptivePreview, setAdaptivePreview] = React.useState(true);
  const [compactTables, setCompactTables] = React.useState(false);
  const [criticalAlerts, setCriticalAlerts] = React.useState(true);
  const [digestEmails, setDigestEmails] = React.useState(true);
  const [workspaceName, setWorkspaceName] = React.useState("MorphOS Core Ops");
  const [savedNotice, setSavedNotice] = React.useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const themeOptions = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ] as const;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex max-w-4xl flex-col gap-6"
    >
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Workspace Settings
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Configure appearance, adaptive canvas behavior, and notification preferences.
        </p>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Appearance</CardTitle>
            <CardDescription className="mt-1">
              Select the interface theme for your MorphOS workspace
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const active = mounted && theme === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setTheme(option.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-foreground bg-muted/60 shadow-2xs"
                      : "border-border/80 bg-background hover:bg-muted/40"
                  )}
                >
                  <span className="flex size-8 items-center justify-center rounded-lg border border-border/70 bg-card text-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-foreground">
                      {option.label}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {option.id === "system"
                        ? "Follow OS setting"
                        : `${option.label} palette`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Adaptive Workspace Preferences */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Adaptive Workspace &amp; Alerts</CardTitle>
            <CardDescription className="mt-1">
              Control UI behavior and operational alert delivery
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-border/60">
          <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
            <div>
              <div className="text-xs font-medium text-foreground">
                Intent-driven module highlighting
              </div>
              <div className="text-[11px] text-muted-foreground">
                Highlight matching dashboard panels when analyzing an objective
              </div>
            </div>
            <Switch
              checked={adaptivePreview}
              onCheckedChange={setAdaptivePreview}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <div className="text-xs font-medium text-foreground">
                Dense ledger rows
              </div>
              <div className="text-[11px] text-muted-foreground">
                Use compact vertical spacing across transaction and customer tables
              </div>
            </div>
            <Switch
              checked={compactTables}
              onCheckedChange={setCompactTables}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <div className="text-xs font-medium text-foreground">
                Critical system alerts
              </div>
              <div className="text-[11px] text-muted-foreground">
                Surface p95 latency spikes and settlement errors in the topbar
              </div>
            </div>
            <Switch
              checked={criticalAlerts}
              onCheckedChange={setCriticalAlerts}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
            <div>
              <div className="text-xs font-medium text-foreground">
                Daily executive digest
              </div>
              <div className="text-[11px] text-muted-foreground">
                Morning summary of MRR movement, conversion, and churn
              </div>
            </div>
            <Switch
              checked={digestEmails}
              onCheckedChange={setDigestEmails}
            />
          </div>
        </CardContent>
      </Card>

      {/* Workspace Profile */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Workspace Profile</CardTitle>
            <CardDescription className="mt-1">
              Local workspace metadata (no backend persistence yet)
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="workspace-name"
                  className="text-xs font-medium text-foreground"
                >
                  Workspace Name
                </label>
                <Input
                  id="workspace-name"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="operator-email"
                  className="text-xs font-medium text-foreground"
                >
                  Operator Email
                </label>
                <Input
                  id="operator-email"
                  defaultValue="vivek@morphos.app"
                  type="email"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-emerald-600 dark:text-emerald-400">
                {savedNotice ? "Preferences updated for this session." : ""}
              </span>
              <Button type="submit" size="sm">
                Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
