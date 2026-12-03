"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { CustomerAnalytics } from "@/components/dashboard/customer-analytics";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { CUSTOMER_DIRECTORY } from "@/data/mock-data";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CustomerRecord } from "@/types/dashboard";

const PLAN_FILTERS: Array<"All" | CustomerRecord["plan"]> = [
  "All",
  "Enterprise",
  "Growth",
  "Starter",
];

export function CustomersView() {
  const [search, setSearch] = React.useState("");
  const [planFilter, setPlanFilter] = React.useState<"All" | CustomerRecord["plan"]>("All");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return CUSTOMER_DIRECTORY.filter((c) => {
      const matchesPlan = planFilter === "All" || c.plan === planFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q);
      return matchesPlan && matchesQuery;
    });
  }, [search, planFilter]);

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
            Customers
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Account health scores, recurring revenue, and plan distribution.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or contact..."
            className="pl-8.5 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <CustomerAnalytics />
        </div>

        <Card className="xl:col-span-8">
          <CardHeader className="gap-3 sm:flex sm:items-start sm:justify-between">
            <div>
              <CardTitle>Customer Directory</CardTitle>
              <CardDescription className="mt-1">
                Active workspaces ordered by monthly recurring value
              </CardDescription>
            </div>
            <CardAction>
              <div className="inline-flex items-center rounded-lg bg-muted p-0.5">
                {PLAN_FILTERS.map((plan) => (
                  <button
                    key={plan}
                    type="button"
                    onClick={() => setPlanFilter(plan)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all",
                      planFilter === plan
                        ? "bg-background text-foreground shadow-2xs dark:bg-card"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {plan}
                  </button>
                ))}
              </div>
            </CardAction>
          </CardHeader>

          <CardContent className="px-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-y border-border/70 bg-muted/30 text-[11px] font-medium text-muted-foreground">
                    <th className="py-2.5 pr-3 pl-5">Account</th>
                    <th className="px-3 py-2.5">Plan</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Health</th>
                    <th className="py-2.5 pr-5 pl-3 text-right">MRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filtered.map((customer) => (
                    <tr
                      key={customer.id}
                      className="transition-colors hover:bg-muted/35"
                    >
                      <td className="py-3 pr-3 pl-5">
                        <div className="font-medium text-foreground">
                          {customer.company}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {customer.name} · {customer.lastActive}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant="secondary">{customer.plan}</Badge>
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant={
                            customer.status === "Active"
                              ? "success"
                              : customer.status === "At Risk"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {customer.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex w-28 items-center gap-2">
                          <Progress
                            value={customer.healthScore}
                            indicatorClassName={cn(
                              customer.healthScore < 70 && "bg-amber-500"
                            )}
                          />
                          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {customer.healthScore}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-5 pl-3 text-right font-mono font-semibold text-foreground tabular-nums">
                        {formatCurrency(customer.mrr)}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-10 text-center text-xs text-muted-foreground"
                      >
                        No accounts match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
