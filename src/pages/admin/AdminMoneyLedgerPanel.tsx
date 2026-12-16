import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Calendar, ChefHat, Home, IndianRupee, TrendingUp, Wallet } from "lucide-react";
import { apiGet } from "@/api/client";
import type { PaginatedResponse } from "@/types";
import { FloatingInput, FloatingSelect } from "@/components/common/FloatingField";
import { EmptyState, Skeleton, StatTile } from "@/components/common/Feedback";
import { Pagination } from "@/components/common/Pagination";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatRupees } from "@/utils/cost";

interface MonthRow {
  month: string;
  totalCollected: number;
  roomFees500: number;
  foodFees5: number;
  subscriptions: number;
  cookEarnings: number;
  ownerEarnings: number;
  transactionsCount: number;
}

interface ProviderMoneyRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "cook" | "owner";
  city: string;
  startedAt: string;
  daysActive: number;
  upiStatus: string;
  totalEarned: number;
  heldInEscrow: number;
  payoutRequested: number;
  paidOut: number;
  platformFeeGenerated: number;
  ordersCount: number;
  monthlyBreakdown: { month: string; earned: number; feeGenerated: number; count: number }[];
}

interface WhoNeedsToPayRow {
  id: string;
  kind: "pg_booking" | "meal_order" | "listing_fee";
  label: string;
  payerName: string;
  payerEmail: string;
  payerPhone: string;
  payeeName: string;
  baseAmount: number;
  platformFee: number;
  totalDue: number;
  createdAt: string;
}

interface MoneyLedgerResponse {
  summary: {
    totalCollected: number;
    roomBrokerageFees500: number;
    foodFees5: number;
    subscriptionRevenue: number;
    cookEarnings: number;
    ownerEarnings: number;
    heldByAdmin: number;
    releasedToPayees: number;
    totalPendingReceivable?: number;
    pendingReceivablesCount?: number;
  };
  byMonth: MonthRow[];
  whoNeedsToPay?: WhoNeedsToPayRow[];
  providers: PaginatedResponse<ProviderMoneyRow>;
}

export function AdminMoneyLedgerPanel() {
  const [data, setData] = useState<MoneyLedgerResponse | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [roleFilter, setRoleFilter] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (roleFilter !== "all") params.set("role", roleFilter);
    if (q.trim()) params.set("q", q.trim());
    try {
      const res = await apiGet<MoneyLedgerResponse>(`/payments/admin/money-ledger?${params.toString()}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, limit, roleFilter, q]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const s = data?.summary;
  const byMonth = data?.byMonth || [];
  const whoNeedsToPay = data?.whoNeedsToPay || [];
  const providers = data?.providers?.items || [];

  return (
    <div className="space-y-6">
      {/* Top Money KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Total Collected"
          value={formatRupees(s?.totalCollected ?? 0)}
          sub={`Held: ${formatRupees(s?.heldByAdmin ?? 0)} · Paid: ${formatRupees(s?.releasedToPayees ?? 0)}`}
          icon={<IndianRupee className="w-5 h-5" />}
        />
        <StatTile
          label="Platform Fees (₹500 + ₹5)"
          value={formatRupees((s?.roomBrokerageFees500 ?? 0) + (s?.foodFees5 ?? 0))}
          sub={`Room ₹500: ${formatRupees(s?.roomBrokerageFees500 ?? 0)} · Food ₹5: ${formatRupees(s?.foodFees5 ?? 0)}`}
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <StatTile
          label="Homeowners Money"
          value={formatRupees(s?.ownerEarnings ?? 0)}
          sub="Net PG rent earnings"
          icon={<Home className="w-5 h-5" />}
        />
        <StatTile
          label="Cooks Money"
          value={formatRupees(s?.cookEarnings ?? 0)}
          sub="Net meal & dabba earnings"
          icon={<ChefHat className="w-5 h-5" />}
        />
      </div>

      {/* Who Still Needs to Pay */}
      <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#292D29] inline-flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#ED9B27]" />
              Who Needs to Pay ({whoNeedsToPay.length})
            </h2>
            <p className="text-xs text-[#737A73]">
              Accepted PG bookings (+₹500), accepted meal orders (+₹5), and property listing fees (₹500) awaiting payment.
            </p>
          </div>
          <span className="rounded-full bg-[#FDF4E4] px-3 py-1 text-xs font-bold text-[#9A6212] tabular-nums">
            Total Pending: {formatRupees(s?.totalPendingReceivable ?? 0)}
          </span>
        </div>

        {whoNeedsToPay.length === 0 ? (
          <EmptyState
            title="All accepted bookings &amp; fees are paid"
            description="No pending tenant payments or unpaid listing fees right now."
          />
        ) : (
          <div className="space-y-2.5">
            {whoNeedsToPay.map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="rounded-xl border border-[#E8EAE5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#292D29] text-sm">{item.label}</span>
                    <StatusBadge status="pending" label={item.kind.replace(/_/g, " ")} />
                  </div>
                  <p className="text-[#737A73]">
                    Payer: <strong className="text-[#292D29]">{item.payerName}</strong>
                    {item.payerPhone ? ` · ${item.payerPhone}` : ""}
                    {item.payerEmail ? ` · ${item.payerEmail}` : ""} → Payee:{" "}
                    <strong className="text-[#292D29]">{item.payeeName}</strong>
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <span className="font-bold text-sm text-[#9A6212] tabular-nums block">
                    {formatRupees(item.totalDue)} due
                  </span>
                  <span className="text-[11px] text-[#737A73] tabular-nums">
                    {item.baseAmount > 0 ? `Base ${formatRupees(item.baseAmount)} + ` : ""}Fee{" "}
                    {formatRupees(item.platformFee)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Monthly Money Breakdown */}
      <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#292D29] inline-flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#244C3B]" />
            Monthly Money Breakdown
          </h2>
          <p className="text-xs text-[#737A73]">
            Month-by-month collections, ₹500 room brokerage/listing fees, ₹5 food fees, Cook earnings, and Homeowner earnings.
          </p>
        </div>

        {byMonth.length === 0 ? (
          <EmptyState title="No monthly transactions yet" description="Paid transactions will be grouped by month here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8EAE5] text-[#737A73] uppercase">
                  <th className="py-2.5 pr-4">Month</th>
                  <th className="py-2.5 pr-4">Total Collected</th>
                  <th className="py-2.5 pr-4">₹500 Room Fees</th>
                  <th className="py-2.5 pr-4">₹5 Food Fees</th>
                  <th className="py-2.5 pr-4">Subscriptions</th>
                  <th className="py-2.5 pr-4">Homeowners Money</th>
                  <th className="py-2.5 pr-4">Cooks Money</th>
                  <th className="py-2.5">Txns</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAE5]">
                {byMonth.map((m) => (
                  <tr key={m.month} className="text-[#292D29]">
                    <td className="py-2.5 pr-4 font-bold">{m.month}</td>
                    <td className="py-2.5 pr-4 font-semibold tabular-nums">{formatRupees(m.totalCollected)}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{formatRupees(m.roomFees500)}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{formatRupees(m.foodFees5)}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{formatRupees(m.subscriptions)}</td>
                    <td className="py-2.5 pr-4 font-semibold text-[#244C3B] tabular-nums">{formatRupees(m.ownerEarnings)}</td>
                    <td className="py-2.5 pr-4 font-semibold text-[#287A4B] tabular-nums">{formatRupees(m.cookEarnings)}</td>
                    <td className="py-2.5 tabular-nums">{m.transactionsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Everyone's Money (Cooks & Homeowners since Start Day) */}
      <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#292D29] inline-flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#244C3B]" />
              Everyone&apos;s Money (Cooks &amp; Homeowners)
            </h2>
            <p className="text-xs text-[#737A73]">
              Earnings, escrow balance, payouts, and monthly history since the day each provider started.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <FloatingInput
              compact
              label="Search name, email, city"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <FloatingSelect
              compact
              label="Role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Providers</option>
              <option value="cook">Cooks Only</option>
              <option value="owner">Homeowners Only</option>
            </FloatingSelect>
          </div>
        </div>

        {providers.length === 0 ? (
          <EmptyState title="No cooks or homeowners found" description="Try adjusting the search or role filter." />
        ) : (
          <div className="space-y-3">
            {providers.map((p) => (
              <div key={p.id} className="rounded-xl border border-[#E8EAE5] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#292D29]">{p.name}</span>
                      <StatusBadge status={p.role} />
                      <StatusBadge status={p.upiStatus} label={p.upiStatus.replace(/_/g, " ")} />
                    </div>
                    <p className="text-xs text-[#737A73]">
                      {p.email}
                      {p.phone ? ` · ${p.phone}` : ""}
                      {p.city ? ` · ${p.city}` : ""} · Started{" "}
                      <strong className="text-[#292D29]">
                        {new Date(p.startedAt).toLocaleDateString("en-IN")}
                      </strong>{" "}
                      ({p.daysActive} {p.daysActive === 1 ? "day" : "days"} ago)
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-[#737A73] block">Total Earned</span>
                    <span className="text-lg font-bold text-[#244C3B] tabular-nums">
                      {formatRupees(p.totalEarned)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="rounded-lg bg-[#F8F7F2] px-3 py-2">
                    <span className="text-[#737A73] block">Held in Escrow</span>
                    <strong className="text-[#292D29] tabular-nums">{formatRupees(p.heldInEscrow)}</strong>
                  </div>
                  <div className="rounded-lg bg-[#F8F7F2] px-3 py-2">
                    <span className="text-[#737A73] block">Payout Requested</span>
                    <strong className="text-[#9A6212] tabular-nums">{formatRupees(p.payoutRequested)}</strong>
                  </div>
                  <div className="rounded-lg bg-[#E6F4EC]/60 px-3 py-2">
                    <span className="text-[#287A4B] block">Paid Out</span>
                    <strong className="text-[#287A4B] tabular-nums">{formatRupees(p.paidOut)}</strong>
                  </div>
                  <div className="rounded-lg bg-[#FDF4E4]/60 px-3 py-2">
                    <span className="text-[#9A6212] block">Admin Fees Generated</span>
                    <strong className="text-[#9A6212] tabular-nums">
                      {formatRupees(p.platformFeeGenerated)} ({p.ordersCount} txns)
                    </strong>
                  </div>
                </div>

                {p.monthlyBreakdown.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {p.monthlyBreakdown.map((m) => (
                      <span
                        key={m.month}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E8EAE5] bg-[#F8F7F2] px-2.5 py-1 text-[11px] font-medium text-[#292D29] tabular-nums"
                      >
                        <span className="font-bold text-[#244C3B]">{m.month}:</span>
                        {formatRupees(m.earned)} ({m.count})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {data?.providers && (
          <Pagination
            page={data.providers.pagination.page}
            totalPages={data.providers.pagination.totalPages}
            total={data.providers.pagination.total}
            limit={limit}
            onLimitChange={(l) => {
              setLimit(l);
              setPage(1);
            }}
            itemLabel="providers"
            onPageChange={setPage}
          />
        )}
      </section>
    </div>
  );
}
