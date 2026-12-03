"use client";

import * as React from "react";
import {
  Dialog,
  DialogDescription,
  DialogSheetContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop persistent sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        />
      </div>

      {/* Mobile / Tablet drawer sidebar */}
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogSheetContent side="left" className="p-0">
          <DialogTitle className="sr-only">MorphOS Navigation</DialogTitle>
          <DialogDescription className="sr-only">
            Primary workspace navigation
          </DialogDescription>
          <Sidebar isMobile onNavigate={() => setMobileOpen(false)} />
        </DialogSheetContent>
      </Dialog>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
