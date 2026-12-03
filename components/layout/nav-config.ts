import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  History,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react";
import type { NavRoute } from "@/types/dashboard";

export interface NavItemConfig {
  label: string;
  href: NavRoute;
  icon: LucideIcon;
  section: "workspace" | "operations" | "system";
  badge?: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
    section: "workspace",
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    section: "workspace",
  },
  {
    label: "Transactions",
    href: "/transactions",
    icon: ArrowLeftRight,
    section: "operations",
    badge: "3",
  },
  {
    label: "Customers",
    href: "/customers",
    icon: Users,
    section: "operations",
  },
  {
    label: "System Monitoring",
    href: "/system-monitoring",
    icon: Activity,
    section: "operations",
    badge: "1",
  },
  {
    label: "Workspace History",
    href: "/workspace-history",
    icon: History,
    section: "system",
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    section: "system",
  },
];

export const ROUTE_TITLES: Record<NavRoute, { title: string; subtitle: string }> = {
  "/": {
    title: "Overview",
    subtitle: "Adaptive workspace & executive telemetry",
  },
  "/analytics": {
    title: "Analytics",
    subtitle: "Revenue velocity, channels, and retention cohorts",
  },
  "/transactions": {
    title: "Transactions",
    subtitle: "Payment ledger, settlement health, and failures",
  },
  "/customers": {
    title: "Customers",
    subtitle: "Account directory, segments, and health scores",
  },
  "/system-monitoring": {
    title: "System Monitoring",
    subtitle: "Service availability, latency, and active alerts",
  },
  "/workspace-history": {
    title: "Workspace History",
    subtitle: "Captured intents and adaptive layout snapshots",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Workspace preferences, theme, and operator profile",
  },
};
