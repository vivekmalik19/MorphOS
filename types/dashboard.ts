export type NavRoute =
  | "/"
  | "/analytics"
  | "/transactions"
  | "/customers"
  | "/system-monitoring"
  | "/workspace-history"
  | "/settings";

export interface StatMetric {
  id: "revenue" | "transactions" | "customers" | "conversion";
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  comparison: string;
  sparkline: number[];
}

export type RevenueTimeframe = "7D" | "30D" | "90D" | "12M";

export interface RevenuePoint {
  label: string;
  revenue: number;
  target: number;
  transactions: number;
}

export type TransactionStatus = "Completed" | "Pending" | "Failed";

export interface Transaction {
  id: string;
  customer: string;
  email: string;
  company: string;
  plan: "Enterprise" | "Growth" | "Starter" | "Usage Add-on";
  method: string;
  status: TransactionStatus;
  amount: number;
  timestamp: string;
  failureReason?: string;
}

export interface CustomerSegment {
  name: string;
  customers: number;
  share: number;
  mrr: number;
  growth: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  company: string;
  email: string;
  plan: "Enterprise" | "Growth" | "Starter";
  mrr: number;
  ltv: number;
  healthScore: number;
  status: "Active" | "At Risk" | "Onboarding";
  lastActive: string;
}

export interface ServiceHealth {
  id: string;
  name: string;
  region: string;
  status: "Operational" | "Degraded" | "Critical";
  latencyMs: number;
  uptime: string;
  loadPct: number;
}

export interface SystemAlert {
  id: string;
  severity: "Critical" | "Warning" | "Info";
  service: string;
  title: string;
  detail: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface LatencyPoint {
  time: string;
  apiGateway: number;
  paymentEngine: number;
  intentRouter: number;
}

export interface ActivityItem {
  id: string;
  type: "transaction" | "alert" | "workspace" | "customer";
  title: string;
  description: string;
  timestamp: string;
  actor: string;
}

export interface WorkspaceHistoryEntry {
  id: string;
  intent: string;
  mode: string;
  timestamp: string;
  duration: string;
  pinnedModules: string[];
  status: "Saved" | "Archived";
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
  severity: "critical" | "warning" | "info";
}

export interface ChannelPerformance {
  channel: string;
  revenue: number;
  conversionRate: number;
  customers: number;
}
