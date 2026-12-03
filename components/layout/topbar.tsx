"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  History,
  LogOut,
  Menu as MenuIcon,
  Monitor,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  CUSTOMER_DIRECTORY,
  INITIAL_NOTIFICATIONS,
  RECENT_TRANSACTIONS,
} from "@/data/mock-data";
import { formatCurrency } from "@/lib/format";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import type { NavRoute, NotificationItem } from "@/types/dashboard";
import { NAV_ITEMS, ROUTE_TITLES } from "./nav-config";

interface TopbarProps {
  onOpenMobileNav: () => void;
}

export function Topbar({ onOpenMobileNav }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const mounted = useIsClient();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [notifications, setNotifications] = React.useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentRouteMeta =
    ROUTE_TITLES[(pathname as NavRoute) in ROUTE_TITLES ? (pathname as NavRoute) : "/"];

  const unreadCount = notifications.filter((n) => n.unread).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchedNav = NAV_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(normalizedQuery)
  );
  const matchedTransactions = normalizedQuery
    ? RECENT_TRANSACTIONS.filter(
        (t) =>
          t.id.toLowerCase().includes(normalizedQuery) ||
          t.customer.toLowerCase().includes(normalizedQuery) ||
          t.company.toLowerCase().includes(normalizedQuery) ||
          t.status.toLowerCase().includes(normalizedQuery)
      ).slice(0, 4)
    : RECENT_TRANSACTIONS.slice(0, 3);

  const matchedCustomers = normalizedQuery
    ? CUSTOMER_DIRECTORY.filter(
        (c) =>
          c.name.toLowerCase().includes(normalizedQuery) ||
          c.company.toLowerCase().includes(normalizedQuery) ||
          c.plan.toLowerCase().includes(normalizedQuery)
      ).slice(0, 4)
    : [];

  const handleThemeToggle = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const navigateFromSearch = (href: string) => {
    setSearchOpen(false);
    setSearchQuery("");
    router.push(href);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-background/85 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile trigger + Page context */}
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden"
        >
          <MenuIcon className="size-4" />
        </Button>

        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold tracking-tight text-foreground">
            {currentRouteMeta.title}
          </span>
          <span className="hidden text-border sm:inline">/</span>
          <span className="hidden truncate text-xs text-muted-foreground md:inline">
            {currentRouteMeta.subtitle}
          </span>
        </div>
      </div>

      {/* Right: Search, Notifications, Theme Toggle, Profile */}
      <div className="flex items-center gap-2">
        {/* Global search trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-border/80 bg-muted/40 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:w-56 sm:justify-between sm:px-2.5 md:w-64"
          aria-label="Search workspace"
        >
          <span className="flex items-center gap-2 text-xs">
            <Search className="size-3.5 shrink-0" />
            <span className="hidden truncate sm:inline">Search workspace...</span>
          </span>
          <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            ⌘K
          </kbd>
        </button>

        {/* Notifications Popover */}
        <Popover>
          <PopoverTrigger
            aria-label="Notifications"
            className="relative inline-flex size-8.5 items-center justify-center rounded-lg border border-border/80 bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring outline-none"
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive ring-2 ring-background" />
            )}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 sm:w-96">
            <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <CheckCheck className="size-3" />
                Mark all read
              </button>
            </div>
            <div className="max-h-80 divide-y divide-border/60 overflow-y-auto">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40",
                    item.unread && "bg-muted/25"
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      item.severity === "critical" && "bg-destructive",
                      item.severity === "warning" && "bg-amber-500",
                      item.severity === "info" && "bg-emerald-500"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-medium text-foreground">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {item.time}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-border/70 px-4 py-2.5 text-center">
              <Link
                href="/system-monitoring"
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                View all system alerts
              </Link>
            </div>
          </PopoverContent>
        </Popover>

        {/* Theme toggle */}
        <Button
          variant="outline"
          size="icon"
          onClick={handleThemeToggle}
          aria-label="Toggle color theme"
          className="size-8.5 border-border/80 bg-background text-muted-foreground hover:text-foreground"
        >
          {!mounted ? (
            <Monitor className="size-4" />
          ) : resolvedTheme === "dark" ? (
            <Sun className="size-4" />
          ) : (
            <Moon className="size-4" />
          )}
        </Button>

        {/* Profile Menu */}
        <Menu>
          <MenuTrigger
            aria-label="Open profile menu"
            className="flex h-8.5 items-center gap-2 rounded-lg border border-border/80 bg-background pr-2.5 pl-1.5 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring outline-none"
          >
            <span className="flex size-6 items-center justify-center rounded-md bg-foreground font-mono text-[11px] font-semibold text-background">
              VM
            </span>
            <div className="hidden flex-col sm:flex">
              <span className="text-xs leading-tight font-medium text-foreground">
                Vivek Malik
              </span>
            </div>
          </MenuTrigger>
          <MenuContent align="end" className="w-56">
            <MenuGroup>
              <MenuLabel className="flex flex-col gap-0.5 py-2">
                <span className="text-xs font-semibold text-foreground">
                  Vivek Malik
                </span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  vivek@morphos.app · Pro Plan
                </span>
              </MenuLabel>
            </MenuGroup>
            <MenuSeparator />
            <MenuItem onClick={() => router.push("/settings")}>
              <User className="size-3.5 text-muted-foreground" />
              Profile &amp; Preferences
            </MenuItem>
            <MenuItem onClick={() => router.push("/workspace-history")}>
              <History className="size-3.5 text-muted-foreground" />
              Workspace History
            </MenuItem>
            <MenuItem onClick={() => router.push("/settings")}>
              <Settings className="size-3.5 text-muted-foreground" />
              Workspace Settings
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="size-3.5 text-muted-foreground" />
              ) : (
                <Moon className="size-3.5 text-muted-foreground" />
              )}
              Switch to {mounted && resolvedTheme === "dark" ? "Light" : "Dark"} Mode
            </MenuItem>
            <MenuSeparator />
            <MenuItem destructive onClick={() => router.push("/")}>
              <LogOut className="size-3.5" />
              Reset Session View
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>

      {/* Global Search Dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden" showClose={false}>
          <DialogTitle className="sr-only">Search MorphOS</DialogTitle>
          <DialogDescription className="sr-only">
            Jump to pages, transactions, or customers
          </DialogDescription>
          <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search views, transaction IDs, or customers..."
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              ESC
            </kbd>
          </div>

          <div className="max-h-96 overflow-y-auto p-2">
            {matchedNav.length > 0 && (
              <div className="mb-2">
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                  Navigation
                </div>
                {matchedNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => navigateFromSearch(item.href)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="size-3.5 text-muted-foreground" />
                        {item.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Jump to view
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {matchedTransactions.length > 0 && (
              <div className="mb-2">
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                  Transactions
                </div>
                {matchedTransactions.map((txn) => (
                  <button
                    key={txn.id}
                    type="button"
                    onClick={() => navigateFromSearch("/transactions")}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  >
                    <div className="flex items-center gap-2.5">
                      {txn.status === "Failed" ? (
                        <AlertTriangle className="size-3.5 text-destructive" />
                      ) : (
                        <Sparkles className="size-3.5 text-muted-foreground" />
                      )}
                      <div>
                        <span className="font-mono font-medium text-foreground">
                          {txn.id}
                        </span>
                        <span className="ml-2 text-muted-foreground">
                          {txn.company}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-medium text-foreground">
                      {formatCurrency(txn.amount)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {matchedCustomers.length > 0 && (
              <div>
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                  Customers
                </div>
                {matchedCustomers.map((cust) => (
                  <button
                    key={cust.id}
                    type="button"
                    onClick={() => navigateFromSearch("/customers")}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  >
                    <div>
                      <span className="font-medium text-foreground">
                        {cust.company}
                      </span>
                      <span className="ml-2 text-muted-foreground">
                        {cust.name}
                      </span>
                    </div>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {cust.plan}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {matchedNav.length === 0 &&
              matchedTransactions.length === 0 &&
              matchedCustomers.length === 0 && (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  No workspace matches for &ldquo;{searchQuery}&rdquo;.
                </div>
              )}
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
