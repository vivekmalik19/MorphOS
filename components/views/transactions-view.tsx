"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { TransactionsTable } from "@/components/dashboard/transactions-table";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { RECENT_TRANSACTIONS } from "@/data/mock-data";
import { formatCurrency } from "@/lib/format";

export function TransactionsView() {
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return RECENT_TRANSACTIONS;
    return RECENT_TRANSACTIONS.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.customer.toLowerCase().includes(q) ||
        t.company.toLowerCase().includes(q) ||
        t.method.toLowerCase().includes(q)
    );
  }, [query]);

  const settledTotal = RECENT_TRANSACTIONS.filter(
    (t) => t.status === "Completed"
  ).reduce((acc, t) => acc + t.amount, 0);

  const failedTotal = RECENT_TRANSACTIONS.filter(
    (t) => t.status === "Failed"
  ).reduce((acc, t) => acc + t.amount, 0);

  const pendingTotal = RECENT_TRANSACTIONS.filter(
    (t) => t.status === "Pending"
  ).reduce((acc, t) => acc + t.amount, 0);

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
            Transactions Ledger
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Inspect payment settlements, issuer decline reasons, and pending authorizations.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by ID, customer, method..."
            className="pl-8.5 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card size="sm">
          <CardContent>
            <div className="text-xs text-muted-foreground">Settled Today</div>
            <div className="mt-1 font-mono text-xl font-semibold text-foreground tabular-nums">
              {formatCurrency(settledTotal)}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent>
            <div className="text-xs text-muted-foreground">Pending Authorization</div>
            <div className="mt-1 font-mono text-xl font-semibold text-amber-600 tabular-nums dark:text-amber-400">
              {formatCurrency(pendingTotal)}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent>
            <div className="text-xs text-muted-foreground">Failed / At-Risk Volume</div>
            <div className="mt-1 font-mono text-xl font-semibold text-destructive tabular-nums">
              {formatCurrency(failedTotal)}
            </div>
          </CardContent>
        </Card>
      </div>

      <TransactionsTable transactions={filtered} />
    </motion.div>
  );
}
