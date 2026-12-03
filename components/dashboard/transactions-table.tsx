"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Transaction, TransactionStatus } from "@/types/dashboard";

const STATUS_FILTERS: Array<"All" | TransactionStatus> = [
  "All",
  "Completed",
  "Pending",
  "Failed",
];

function StatusBadge({ status }: { status: TransactionStatus }) {
  if (status === "Completed") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="size-3" />
        Completed
      </Badge>
    );
  }
  if (status === "Pending") {
    return (
      <Badge variant="warning">
        <Clock className="size-3" />
        Pending
      </Badge>
    );
  }
  return (
    <Badge variant="destructive">
      <AlertCircle className="size-3" />
      Failed
    </Badge>
  );
}

interface TransactionsTableProps {
  transactions: Transaction[];
  compact?: boolean;
  highlighted?: boolean;
  initialFilter?: "All" | TransactionStatus;
}

export function TransactionsTable({
  transactions,
  compact = false,
  highlighted = false,
  initialFilter = "All",
}: TransactionsTableProps) {
  const [statusFilter, setStatusFilter] = React.useState<"All" | TransactionStatus>(
    initialFilter
  );

  const filtered = React.useMemo(() => {
    const base =
      statusFilter === "All"
        ? transactions
        : transactions.filter((t) => t.status === statusFilter);
    return compact ? base.slice(0, 6) : base;
  }, [transactions, statusFilter, compact]);

  const failedCount = transactions.filter((t) => t.status === "Failed").length;

  return (
    <Card
      className={cn(
        "transition-all duration-200",
        highlighted && "ring-2 ring-foreground/40 shadow-md"
      )}
    >
      <CardHeader className="gap-3 sm:flex sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            {statusFilter === "Failed" ? "Failed Transactions" : "Recent Transactions"}
            {failedCount > 0 && (
              <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-destructive">
                {failedCount} failed today
              </span>
            )}
          </CardTitle>
          <CardDescription className="mt-1">
            Real-time payment settlement ledger and issuer status
          </CardDescription>
        </div>

        <CardAction className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-muted p-0.5">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all",
                  statusFilter === filter
                    ? "bg-background text-foreground shadow-2xs dark:bg-card"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {filter}
              </button>
            ))}
          </div>
          {compact && (
            <Link
              href="/transactions"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              View all
              <ArrowUpRight className="size-3" />
            </Link>
          )}
        </CardAction>
      </CardHeader>

      <CardContent className="px-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-border/70 bg-muted/30 text-[11px] font-medium text-muted-foreground">
                <th className="py-2.5 pr-3 pl-5">Transaction</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Plan &amp; Method</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="py-2.5 pr-5 pl-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((txn) => (
                <tr
                  key={txn.id}
                  className="group transition-colors hover:bg-muted/35"
                >
                  <td className="py-3 pr-3 pl-5 align-top">
                    <div className="font-mono font-medium text-foreground">
                      {txn.id}
                    </div>
                    {txn.failureReason && (
                      <div className="mt-0.5 max-w-[220px] truncate text-[11px] text-destructive/90">
                        {txn.failureReason}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="font-medium text-foreground">
                      {txn.company}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {txn.customer}
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="text-foreground">{txn.plan}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {txn.method}
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <StatusBadge status={txn.status} />
                  </td>
                  <td className="px-3 py-3 text-right align-top font-mono font-semibold text-foreground tabular-nums">
                    {formatCurrency(txn.amount)}
                  </td>
                  <td className="py-3 pr-5 pl-3 text-right align-top text-[11px] text-muted-foreground tabular-nums">
                    {txn.timestamp}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-muted-foreground"
                  >
                    No transactions match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
