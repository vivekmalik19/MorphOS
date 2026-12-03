import type { AdaptiveLayoutConfig, WorkspaceMode } from "@/types/adaptive";
import { validateAdaptiveLayout } from "./widget-registry";

const RAW_PRESETS: Record<WorkspaceMode, AdaptiveLayoutConfig> = {
  default: {
    mode: "default",
    modeLabel: "Executive Overview",
    title: "Welcome back, Vivek",
    description:
      "Monitor revenue telemetry, transaction health, and system reliability in one adaptive surface.",
    reason:
      "Showing balanced executive overview across revenue, transactions, customers, and system health.",
    widgets: [
      { id: "kpi-summary", visible: true, priority: 1, size: "large" },
      { id: "revenue-performance", visible: true, priority: 2, size: "medium" },
      { id: "customer-analytics", visible: true, priority: 3, size: "medium" },
      {
        id: "transactions-ledger",
        visible: true,
        priority: 4,
        size: "large",
        focusFilter: "All",
      },
      { id: "system-health", visible: true, priority: 5, size: "medium" },
      { id: "recent-events", visible: true, priority: 6, size: "medium" },
      { id: "root-cause-analysis", visible: false, priority: 7, size: "medium" },
      {
        id: "resolution-recommendations",
        visible: false,
        priority: 8,
        size: "medium",
      },
      { id: "critical-alerts", visible: false, priority: 9, size: "large" },
      { id: "performance-metrics", visible: false, priority: 10, size: "medium" },
    ],
  },

  investigation: {
    mode: "investigation",
    modeLabel: "Investigation Mode",
    title: "Failed Transaction Investigation",
    description:
      "Workspace adapted to isolate today's payment failures, root causes, correlated events, and remediation steps.",
    reason:
      "Promoted Failed Transactions to full-width primary focus, surfaced Root Cause Analysis and Resolution Recommendations, and hid unrelated revenue/growth panels.",
    widgets: [
      {
        id: "transactions-ledger",
        visible: true,
        priority: 1,
        size: "large",
        focusFilter: "Failed",
      },
      { id: "root-cause-analysis", visible: true, priority: 2, size: "medium" },
      {
        id: "resolution-recommendations",
        visible: true,
        priority: 3,
        size: "medium",
      },
      {
        id: "recent-events",
        visible: true,
        priority: 4,
        size: "medium",
        focusFilter: "investigation",
      },
      { id: "system-health", visible: true, priority: 5, size: "medium" },
      { id: "kpi-summary", visible: false, priority: 6, size: "large" },
      { id: "revenue-performance", visible: false, priority: 7, size: "medium" },
      { id: "customer-analytics", visible: false, priority: 8, size: "medium" },
      { id: "critical-alerts", visible: false, priority: 9, size: "large" },
      { id: "performance-metrics", visible: false, priority: 10, size: "medium" },
    ],
  },

  analytics: {
    mode: "analytics",
    modeLabel: "Business Analytics",
    title: "Revenue & Customer Growth",
    description:
      "Workspace reorganized around revenue trajectory, customer tier expansion, growth KPIs, and settlement volume.",
    reason:
      "Expanded Revenue Performance to full-width priority #1, elevated Growth Metrics and Customer Analytics, and hid infrastructure/incident panels.",
    widgets: [
      { id: "revenue-performance", visible: true, priority: 1, size: "large" },
      { id: "kpi-summary", visible: true, priority: 2, size: "large" },
      { id: "customer-analytics", visible: true, priority: 3, size: "medium" },
      {
        id: "transactions-ledger",
        visible: true,
        priority: 4,
        size: "medium",
        focusFilter: "Completed",
      },
      { id: "system-health", visible: false, priority: 5, size: "medium" },
      { id: "recent-events", visible: false, priority: 6, size: "medium" },
      { id: "root-cause-analysis", visible: false, priority: 7, size: "medium" },
      {
        id: "resolution-recommendations",
        visible: false,
        priority: 8,
        size: "medium",
      },
      { id: "critical-alerts", visible: false, priority: 9, size: "large" },
      { id: "performance-metrics", visible: false, priority: 10, size: "medium" },
    ],
  },

  monitoring: {
    mode: "monitoring",
    modeLabel: "System Monitoring",
    title: "Critical Alerts & System Health",
    description:
      "Workspace adapted for reliability triage across active alerts, regional service health, and p95 latency telemetry.",
    reason:
      "Promoted Critical System Alerts to the top at full width, paired System Health with Service Latency Telemetry, and hid commercial/revenue widgets.",
    widgets: [
      { id: "critical-alerts", visible: true, priority: 1, size: "large" },
      { id: "system-health", visible: true, priority: 2, size: "medium" },
      { id: "performance-metrics", visible: true, priority: 3, size: "medium" },
      {
        id: "recent-events",
        visible: true,
        priority: 4,
        size: "large",
        focusFilter: "monitoring",
      },
      { id: "kpi-summary", visible: false, priority: 5, size: "large" },
      { id: "revenue-performance", visible: false, priority: 6, size: "medium" },
      { id: "customer-analytics", visible: false, priority: 7, size: "medium" },
      { id: "transactions-ledger", visible: false, priority: 8, size: "large" },
      { id: "root-cause-analysis", visible: false, priority: 9, size: "medium" },
      {
        id: "resolution-recommendations",
        visible: false,
        priority: 10,
        size: "medium",
      },
    ],
  },
};

export const LAYOUT_PRESETS: Record<WorkspaceMode, AdaptiveLayoutConfig> = {
  default: validateAdaptiveLayout(RAW_PRESETS.default),
  investigation: validateAdaptiveLayout(RAW_PRESETS.investigation),
  analytics: validateAdaptiveLayout(RAW_PRESETS.analytics),
  monitoring: validateAdaptiveLayout(RAW_PRESETS.monitoring),
};

export function getPresetLayout(mode: WorkspaceMode): AdaptiveLayoutConfig {
  const preset = LAYOUT_PRESETS[mode];
  return {
    ...preset,
    widgets: preset.widgets.map((w) => ({ ...w })),
  };
}
