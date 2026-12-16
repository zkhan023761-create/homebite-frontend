import { useCallback, useEffect, useState } from "react";
import { Receipt } from "lucide-react";
import { apiGet } from "@/api/client";
import type { PaginatedResponse } from "@/types";
import type { PaymentTransaction } from "@/utils/razorpay";
import { formatRupees } from "@/utils/cost";
import { Button } from "@/components/common/Button";
import { EmptyState, Skeleton } from "@/components/common/Feedback";
import { Pagination } from "@/components/common/Pagination";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ReceiptModal } from "./ReceiptModal";

export function TransactionsSection({
  title = "Payments & Receipts",
  subtitle = "All Razorpay transactions are collected by Admin and released to owners and cooks.",
  refreshKey = 0,
}: {
  title?: string;
  subtitle?: string;
  refreshKey?: number;
}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedResponse<PaymentTransaction> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState<PaymentTransaction | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<PaginatedResponse<PaymentTransaction>>(
        `/payments/mine?page=${page}&limit=6`
      );
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const items = data?.items || [];

  return (
    <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#292D29]">{title}</h2>
        <p className="text-xs text-[#737A73]">{subtitle}</p>
      </div>

      {loading && !data ? (
        <Skeleton className="h-32" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No transactions yet"
          description="Razorpay payments and downloadable receipts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((tx) => (
            <div
              key={tx.id}
              className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#292D29] text-sm">
                    {tx.description}
                  </span>
                  <StatusBadge
                    status={tx.status === "paid" ? "approved" : tx.status}
                    label={tx.status}
                  />
                  {tx.status === "paid" && tx.payoutStatus !== "not_applicable" && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        tx.payoutStatus === "released_to_payee"
                          ? "bg-[#E6F4EC] text-[#287A4B]"
                          : "bg-[#FDF4E4] text-[#9A6212]"
                      }`}
                    >
                      {tx.payoutStatus === "released_to_payee"
                        ? "Payout Released"
                        : "Held by Admin"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#737A73] font-mono">
                  Receipt {tx.receiptNumber} · {formatRupees(tx.amount)}
                </p>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedTx(tx)}
              >
                <Receipt className="w-3.5 h-3.5" />
                View Receipt
              </Button>
            </div>
          ))}
        </div>
      )}

      {data && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          onPageChange={setPage}
        />
      )}

      <ReceiptModal tx={selectedTx} onClose={() => setSelectedTx(null)} />
    </section>
  );
}
