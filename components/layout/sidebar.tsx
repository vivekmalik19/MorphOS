"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useAdaptiveLayout } from "@/components/providers/adaptive-layout-provider";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, type NavItemConfig } from "./nav-config";

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  isMobile?: boolean;
}

const SECTION_LABELS: Record<NavItemConfig["section"], string> = {
  workspace: "Workspace",
  operations: "Operations",
  system: "System",
};

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  isMobile = false,
}: SidebarProps) {
  const pathname = usePathname();
  const { activeMode, modeLabel } = useAdaptiveLayout();
  const sections: NavItemConfig["section"][] = ["workspace", "operations", "system"];

  return (
    <aside
      className={cn(
        "flex h-full flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200",
        !isMobile && "border-r border-sidebar-border",
        collapsed && !isMobile ? "w-[68px]" : "w-64"
      )}
    >
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-3.5">
        <Link
          href="/"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            collapsed && !isMobile && "mx-auto px-0"
          )}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-background shadow-xs">
            <Sparkles className="size-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-sidebar-foreground">
                  MorphOS
                </span>
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                  v0.1
                </span>
              </div>
              <span className="text-[11px] leading-none text-muted-foreground">
                Adaptive Workspace
              </span>
            </div>
          )}
        </Link>

        {!isMobile && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="size-4" />
            ) : (
              <ChevronLeft className="size-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation links */}
      <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-2.5 py-4">
        <div className="flex flex-col gap-5">
          {sections.map((section) => {
            const items = NAV_ITEMS.filter((item) => item.section === section);
            return (
              <div key={section} className="flex flex-col gap-1">
                {(!collapsed || isMobile) && (
                  <div className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground/80 uppercase">
                    {SECTION_LABELS[section]}
                  </div>
                )}
                {items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        collapsed && !isMobile && "justify-center px-0",
                        isActive
                          ? "text-sidebar-accent-foreground"
                          : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={isMobile ? "mobile-nav-pill" : "desktop-nav-pill"}
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-sidebar-accent shadow-2xs ring-1 ring-border/70"
                        />
                      )}
                      <Icon
                        className={cn(
                          "relative z-10 size-4 shrink-0 transition-colors",
                          isActive
                            ? "text-foreground"
                            : "text-muted-foreground group-hover:text-foreground"
                        )}
                      />
                      {(!collapsed || isMobile) && (
                        <>
                          <span className="relative z-10 flex-1 truncate">
                            {item.label}
                          </span>
                          {item.badge && (
                            <span
                              className={cn(
                                "relative z-10 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-medium",
                                item.href === "/system-monitoring"
                                  ? "bg-destructive/15 text-destructive"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </nav>

      {/* Workspace status footer */}
      <div className="shrink-0 border-t border-sidebar-border p-3">
        {collapsed && !isMobile ? (
          <div
            title={`Adaptive Canvas · ${modeLabel}`}
            className="mx-auto flex size-8 items-center justify-center rounded-lg bg-muted/70"
          >
            <span
              className={cn(
                "size-2 rounded-full",
                activeMode === "monitoring"
                  ? "bg-amber-500"
                  : activeMode === "investigation"
                    ? "bg-destructive"
                    : "bg-emerald-500"
              )}
            />
          </div>
        ) : (
          <div className="rounded-xl border border-border/70 bg-background/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                Adaptive Canvas
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
            </div>
            <div className="mt-1.5 text-xs font-semibold text-foreground">
              {modeLabel}
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              {activeMode === "default"
                ? "Standard executive layout active. Describe an intent on Overview to adapt."
                : "Workspace dynamically reorganized around your current objective."}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
