"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useAdaptiveLayout } from "@/components/providers/adaptive-layout-provider";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { WIDGET_REGISTRY } from "@/lib/adaptive/widget-registry";
import { cn } from "@/lib/utils";
import type { WidgetSize } from "@/types/adaptive";

const SIZE_LABELS: Record<WidgetSize, string> = {
  small: "S",
  medium: "M",
  large: "L",
};

export function LayoutControls() {
  const {
    activeMode,
    widgets,
    setWidgetVisibility,
    setWidgetSize,
    moveWidget,
    resetToDefault,
  } = useAdaptiveLayout();

  const sortedWidgets = React.useMemo(
    () => [...widgets].sort((a, b) => a.priority - b.priority),
    [widgets]
  );

  const visibleCount = sortedWidgets.filter((w) => w.visible).length;

  return (
    <Popover>
      <PopoverTrigger
        aria-label="Customize adaptive layout"
        className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring outline-none"
      >
        <SlidersHorizontal className="size-3.5 text-muted-foreground" />
        <span>Layout</span>
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {visibleCount}/{sortedWidgets.length}
        </span>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[340px] sm:w-[390px]">
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
          <div>
            <div className="text-xs font-semibold text-foreground">
              Adaptive Widget Registry
            </div>
            <div className="text-[11px] text-muted-foreground">
              Toggle visibility, resize spans, or reorder priority
            </div>
          </div>
          {activeMode !== "default" && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={resetToDefault}
              className="gap-1"
            >
              <RotateCcw className="size-3" />
              Reset
            </Button>
          )}
        </div>

        <div className="max-h-96 divide-y divide-border/60 overflow-y-auto px-2 py-1">
          {sortedWidgets.map((widget, idx) => {
            const meta = WIDGET_REGISTRY[widget.id];
            return (
              <div
                key={widget.id}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg px-2 py-2.5 transition-colors",
                  !widget.visible && "opacity-60"
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Switch
                    checked={widget.visible}
                    onCheckedChange={(checked) =>
                      setWidgetVisibility(widget.id, checked)
                    }
                    aria-label={`Toggle ${meta.title}`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-foreground">
                      {meta.title}
                    </div>
                    <div className="text-[10px] text-muted-foreground capitalize">
                      {meta.category} · P{widget.priority}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {/* Supported size selector */}
                  <div className="inline-flex rounded-md bg-muted p-0.5">
                    {meta.supportedSizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setWidgetSize(widget.id, sz)}
                        title={`Set size ${sz}`}
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors",
                          widget.size === sz
                            ? "bg-background text-foreground shadow-2xs dark:bg-card"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {SIZE_LABELS[sz]}
                      </button>
                    ))}
                  </div>

                  {/* Priority reorder buttons */}
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveWidget(widget.id, "up")}
                    aria-label={`Move ${meta.title} up`}
                    className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-35"
                  >
                    <ArrowUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedWidgets.length - 1}
                    onClick={() => moveWidget(widget.id, "down")}
                    aria-label={`Move ${meta.title} down`}
                    className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-35"
                  >
                    <ArrowDown className="size-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-border/70 px-4 py-2.5">
          <span className="text-[11px] text-muted-foreground">
            {visibleCount} active modules
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={resetToDefault}
          >
            <RotateCcw className="size-3" />
            Reset to Default
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
