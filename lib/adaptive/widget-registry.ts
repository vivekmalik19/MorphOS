import type {
  AdaptiveLayoutConfig,
  AdaptiveWidgetState,
  WidgetId,
  WidgetRegistryEntry,
  WidgetSize,
} from "@/types/adaptive";

export const WIDGET_REGISTRY: Record<WidgetId, WidgetRegistryEntry> = {
  "kpi-summary": {
    id: "kpi-summary",
    title: "Growth & Performance Metrics",
    description: "Core KPIs across revenue, transactions, active accounts, and conversion.",
    category: "metrics",
    defaultPriority: 1,
    defaultVisible: true,
    defaultSize: "large",
    supportedSizes: ["medium", "large"],
  },
  "revenue-performance": {
    id: "revenue-performance",
    title: "Revenue Performance",
    description: "Recurring revenue trajectory compared against forecast targets.",
    category: "analytics",
    defaultPriority: 2,
    defaultVisible: true,
    defaultSize: "medium",
    supportedSizes: ["small", "medium", "large"],
  },
  "customer-analytics": {
    id: "customer-analytics",
    title: "Customer Analytics",
    description: "Retention, churn, average LTV, and tier revenue distribution.",
    category: "analytics",
    defaultPriority: 3,
    defaultVisible: true,
    defaultSize: "medium",
    supportedSizes: ["small", "medium", "large"],
  },
  "transactions-ledger": {
    id: "transactions-ledger",
    title: "Transactions Ledger",
    description: "Real-time payment settlements, status filters, and failure diagnostics.",
    category: "transactions",
    defaultPriority: 4,
    defaultVisible: true,
    defaultSize: "large",
    supportedSizes: ["small", "medium", "large"],
  },
  "system-health": {
    id: "system-health",
    title: "System Health",
    description: "Service availability, regional p95 latency, and node load.",
    category: "monitoring",
    defaultPriority: 5,
    defaultVisible: true,
    defaultSize: "medium",
    supportedSizes: ["small", "medium", "large"],
  },
  "recent-events": {
    id: "recent-events",
    title: "Recent Events & Activity",
    description: "Correlated audit stream across billing, telemetry, and workspace events.",
    category: "activity",
    defaultPriority: 6,
    defaultVisible: true,
    defaultSize: "medium",
    supportedSizes: ["small", "medium", "large"],
  },
  "root-cause-analysis": {
    id: "root-cause-analysis",
    title: "Root Cause Analysis",
    description: "Breakdown of failure vectors, affected payment corridors, and blast radius.",
    category: "investigation",
    defaultPriority: 7,
    defaultVisible: false,
    defaultSize: "medium",
    supportedSizes: ["small", "medium", "large"],
  },
  "resolution-recommendations": {
    id: "resolution-recommendations",
    title: "Resolution Recommendations",
    description: "Prioritized remediation actions and automated retry guidance.",
    category: "investigation",
    defaultPriority: 8,
    defaultVisible: false,
    defaultSize: "medium",
    supportedSizes: ["small", "medium", "large"],
  },
  "critical-alerts": {
    id: "critical-alerts",
    title: "Critical System Alerts",
    description: "Active threshold breaches, anomaly notices, and acknowledgment controls.",
    category: "monitoring",
    defaultPriority: 9,
    defaultVisible: false,
    defaultSize: "large",
    supportedSizes: ["small", "medium", "large"],
  },
  "performance-metrics": {
    id: "performance-metrics",
    title: "Service Performance & Latency",
    description: "p95 latency trends across Payment Engine, Intent Router, and Edge Gateway.",
    category: "monitoring",
    defaultPriority: 10,
    defaultVisible: false,
    defaultSize: "medium",
    supportedSizes: ["small", "medium", "large"],
  },
};

export const ALL_WIDGET_IDS = Object.keys(WIDGET_REGISTRY) as WidgetId[];

export function isValidWidgetId(id: string): id is WidgetId {
  return id in WIDGET_REGISTRY;
}

export function resolveSupportedSize(
  id: WidgetId,
  requested: WidgetSize
): WidgetSize {
  const entry = WIDGET_REGISTRY[id];
  if (entry.supportedSizes.includes(requested)) {
    return requested;
  }
  return entry.defaultSize;
}

/**
 * Validates and normalizes an AdaptiveLayoutConfig so future AI-generated JSON
 * layouts are always bounded to registered widgets and supported sizes.
 */
export function validateAdaptiveLayout(
  config: AdaptiveLayoutConfig
): AdaptiveLayoutConfig {
  const seen = new Set<WidgetId>();
  const normalized: AdaptiveWidgetState[] = [];

  for (const item of config.widgets) {
    if (!isValidWidgetId(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    normalized.push({
      id: item.id,
      visible: Boolean(item.visible),
      priority: item.priority,
      size: resolveSupportedSize(item.id, item.size),
      focusFilter: item.focusFilter,
    });
  }

  // Ensure every registered widget exists in state so layout controls can toggle any widget.
  let nextPriority = normalized.length + 1;
  for (const id of ALL_WIDGET_IDS) {
    if (!seen.has(id)) {
      const entry = WIDGET_REGISTRY[id];
      normalized.push({
        id,
        visible: false,
        priority: nextPriority++,
        size: entry.defaultSize,
      });
    }
  }

  normalized.sort((a, b) => a.priority - b.priority);

  return {
    ...config,
    widgets: normalized,
  };
}
