import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2,
  Utensils,
  Flag,
  Users,
  Eye,
  Ban,
  CheckCircle2,
  IndianRupee,
  Receipt,
  Send,
  Star,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiGet, apiPatch } from "@/api/client";
import type { CookProfile, PGListing, PaginatedResponse, User } from "@/types";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Button } from "@/components/common/Button";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/common/Pagination";
import { ReceiptModal } from "@/components/payments/ReceiptModal";
import {
  AdminEnquiriesPanel,
  AdminLogsPanel,
  AdminPayoutRequestsPanel,
  AdminProviderDetailsPanel,
} from "./AdminOperationsPanels";
import { AdminChartsPanel } from "./AdminChartsPanel";
import { AdminMoneyLedgerPanel } from "./AdminMoneyLedgerPanel";
import { formatRupees } from "@/utils/cost";
import type { PaymentTransaction } from "@/utils/razorpay";
import {
  EmptyState,
  ErrorState,
  Skeleton,
  StatTile,
  Toast,
} from "@/components/common/Feedback";

interface AdminStats {
  totalUsers?: number;
  pendingPGs?: number;
  approvedPGs?: number;
  pendingCooks?: number;
  approvedCooks?: number;
  openReports?: number;
  usersByRole?: Record<string, number>;
  listingsByStatus?: Record<string, number>;
  cooksByStatus?: Record<string, number>;
  enquiries?: number;
  mealRequests?: number;
  mealSubscriptions?: number;
}

interface PendingResponse {
  listings?: PGListing[];
  pgs?: PGListing[];
  cooks?: CookProfile[];
}

interface ReportItem {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: "open" | "actioned" | "dismissed";
  reporter?: { name?: string; email?: string };
  createdAt?: string;
}

interface AdminPaymentsResponse extends PaginatedResponse<PaymentTransaction> {
  summary?: {
    totalCollected: number;
    heldByAdmin: number;
    releasedToPayees: number;
    subscriptionRevenue: number;
    refundedTotal?: number;
  };
}

interface AdminReviewItem {
  id: string;
  targetType: "listing" | "cook" | "platform";
  rating: number;
  comment: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
  author?: { name?: string; email?: string; role?: string; city?: string } | null;
}

interface AdminReviewsResponse extends PaginatedResponse<AdminReviewItem> {
  pendingCount?: number;
}

export type AdminTab =
  | "dashboard"
  | "pg_queue"
  | "cook_queue"
  | "enquiries"
  | "reviews"
  | "reports"
  | "users"
  | "payments"
  | "money"
  | "payouts"
  | "provider_details"
  | "logs";

const ADMIN_TAB_ROUTES: Record<AdminTab, string> = {
  dashboard: "/admin",
  pg_queue: "/admin/pgs",
  cook_queue: "/admin/cooks",
  enquiries: "/admin/enquiries",
  reviews: "/admin/reviews",
  reports: "/admin/reports",
  users: "/admin/users",
  payments: "/admin/payments",
  money: "/admin/money",
  payouts: "/admin/payouts",
  provider_details: "/admin/provider-details",
  logs: "/admin/logs",
};

export function AdminPage({ initialTab = "dashboard" }: { initialTab?: AdminTab }) {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<AdminTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const goToTab = (next: AdminTab) => {
    setTab(next);
    navigate(ADMIN_TAB_ROUTES[next]);
  };

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pending, setPending] = useState<PendingResponse | null>(null);
  const [reviewsData, setReviewsData] = useState<AdminReviewsResponse | null>(null);
  const [reports, setReports] = useState<PaginatedResponse<ReportItem> | null>(null);
  const [users, setUsers] = useState<PaginatedResponse<User> | null>(null);
  const [payments, setPayments] = useState<AdminPaymentsResponse | null>(null);
  const [ledgerSummary, setLedgerSummary] = useState<{
    totalCollected: number;
    roomBrokerageFees500: number;
    foodFees5: number;
    cookEarnings: number;
    ownerEarnings: number;
    heldByAdmin: number;
    releasedToPayees: number;
    totalPendingReceivable?: number;
    pendingReceivablesCount?: number;
  } | null>(null);

  const [reviewPage, setReviewPage] = useState(1);
  const [reportPage, setReportPage] = useState(1);
  const [userPage, setUserPage] = useState(1);
  const [payPage, setPayPage] = useState(1);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [modReviewId, setModReviewId] = useState<string | null>(null);
  const [quickQueueBusy, setQuickQueueBusy] = useState<string | null>(null);
  const [receiptTx, setReceiptTx] = useState<PaymentTransaction | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    document.title = "Admin Console · HomeBite";
  }, []);

  const loadData = useCallback(async () => {
    if (!user || user.role !== "admin") return;
    setLoading(true);
    setError(null);
    try {
      const [st, pend, rev, rep, usr, pay, ledger] = await Promise.all([
        apiGet<AdminStats>("/admin/stats"),
        apiGet<PendingResponse>("/admin/pending?limit=50"),
        apiGet<AdminReviewsResponse>(`/admin/reviews?status=all&page=${reviewPage}&limit=10`).catch(() => null),
        apiGet<PaginatedResponse<ReportItem>>(`/admin/reports?page=${reportPage}&limit=10`),
        apiGet<PaginatedResponse<User>>(`/admin/users?page=${userPage}&limit=10`),
        apiGet<AdminPaymentsResponse>(`/payments/admin/all?page=${payPage}&limit=10`).catch(() => null),
        apiGet<{ summary: typeof ledgerSummary }>("/payments/admin/money-ledger?limit=5").catch(() => null),
      ]);
      setStats(st);
      setPending(pend);
      setReviewsData(rev);
      setReports(rep);
      setUsers(usr);
      setPayments(pay);
      setLedgerSummary(ledger?.summary || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load admin console.");
    } finally {
      setLoading(false);
    }
  }, [user, reviewPage, reportPage, userPage, payPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (authLoading) {
    return (
      <DashboardShell title="Loading...">
        <div className="space-y-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-72" />
        </div>
      </DashboardShell>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/profile" replace />;
  }

  const handleReportStatus = async (
    id: string,
    status: "actioned" | "dismissed"
  ) => {
    try {
      await apiPatch(`/admin/reports/${id}`, { status });
      setToast({ type: "success", text: `Report marked as ${status}.` });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update report.",
      });
    }
  };

  const handleToggleBlock = async (u: User) => {
    try {
      await apiPatch(`/admin/users/${u.id}`, { blocked: !u.blocked });
      setToast({
        type: "success",
        text: `${u.name} ${u.blocked ? "unblocked" : "blocked"}.`,
      });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update user.",
      });
    }
  };

  const handleModerateReview = async (id: string, status: "approved" | "rejected") => {
    setModReviewId(id);
    try {
      await apiPatch(`/admin/reviews/${id}`, { status });
      setToast({
        type: "success",
        text:
          status === "approved"
            ? "Review approved and published to the home page!"
            : "Review rejected.",
      });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update review.",
      });
    } finally {
      setModReviewId(null);
    }
  };

  const handleQuickQueueDecision = async (
    id: string,
    targetType: "listing" | "cook",
    status: "approved" | "rejected",
  ) => {
    setQuickQueueBusy(id);
    try {
      await apiPatch(`/admin/review/${id}`, {
        targetType,
        status,
        reason: status === "rejected" ? "Rejected from Admin Review Queue" : undefined,
      });
      setToast({
        type: "success",
        text: `${targetType === "listing" ? "Property" : "Cook"} ${status}.`,
      });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update submission.",
      });
    } finally {
      setQuickQueueBusy(null);
    }
  };

  const pendingPGs = pending?.listings || pending?.pgs || [];
  const pendingCooks = pending?.cooks || [];
  const reviewItems = reviewsData?.items || [];
  const pendingReviewsCount = reviewsData?.pendingCount ?? 0;
  const reportItems = reports?.items || [];
  const userItems = users?.items || [];

  return (
    <DashboardShell
      title="Admin Moderation Console"
      subtitle="Review pending PG listings, property documents, cook profiles, user reviews, reports, and users."
      activeSection={tab}
      onSelectSection={(sec) => {
        if (sec in ADMIN_TAB_ROUTES) {
          goToTab(sec as AdminTab);
        }
      }}
    >
      <div className="space-y-6">

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E8EAE5] pb-3">
          {[
            {
              key: "dashboard" as const,
              label: "Dashboard",
            },
            {
              key: "pg_queue" as const,
              label: `Pending PGs (${pendingPGs.length})`,
            },
            {
              key: "cook_queue" as const,
              label: `Pending Cooks (${pendingCooks.length})`,
            },
            {
              key: "enquiries" as const,
              label: `Tenant Requests (${stats?.enquiries ?? 0})`,
            },
            {
              key: "reviews" as const,
              label: `User Reviews (${pendingReviewsCount})`,
            },
            {
              key: "reports" as const,
              label: `Reports (${reports?.pagination.total ?? 0})`,
            },
            {
              key: "users" as const,
              label: `Users (${users?.pagination.total ?? 0})`,
            },
            {
              key: "payments" as const,
              label: `Payments (${payments?.pagination.total ?? 0})`,
            },
            {
              key: "money" as const,
              label: "Money Ledger",
            },
            {
              key: "payouts" as const,
              label: "Payout Requests",
            },
            {
              key: "provider_details" as const,
              label: "Provider UPI",
            },
            {
              key: "logs" as const,
              label: "Email & Audit Logs",
            },
          ].map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => goToTab(t.key)}
                className={`relative px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "text-white"
                    : "bg-white text-[#292D29] border border-[#E8EAE5] hover:border-[#244C3B]/40"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-tab-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-[#244C3B]"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        {loading && !pending ? (
          <Skeleton className="h-64" />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : tab === "dashboard" ? (
          <div className="space-y-6">
            {/* Stats (clickable quick navigation) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => goToTab("pg_queue")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Pending PGs"
                  value={stats?.pendingPGs ?? pendingPGs.length}
                  icon={<Building2 className="w-5 h-5" />}
                />
              </button>
              <button
                type="button"
                onClick={() => goToTab("cook_queue")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Pending Cooks"
                  value={stats?.pendingCooks ?? pendingCooks.length}
                  icon={<Utensils className="w-5 h-5" />}
                />
              </button>
              <button
                type="button"
                onClick={() => goToTab("reports")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Open Reports"
                  value={stats?.openReports ?? 0}
                  icon={<Flag className="w-5 h-5" />}
                />
              </button>
              <button
                type="button"
                onClick={() => goToTab("users")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Total Users"
                  value={stats?.totalUsers ?? 0}
                  icon={<Users className="w-5 h-5" />}
                />
              </button>
            </div>

            {/* Connected Earnings, Fees & Who Needs to Pay Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => goToTab("money")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Total Earnings Collected"
                  value={formatRupees(ledgerSummary?.totalCollected ?? payments?.summary?.totalCollected ?? 0)}
                  sub={`₹500 room + ₹5 food fees: ${formatRupees((ledgerSummary?.roomBrokerageFees500 ?? 0) + (ledgerSummary?.foodFees5 ?? 0))}`}
                  icon={<IndianRupee className="w-5 h-5" />}
                />
              </button>
              <button
                type="button"
                onClick={() => goToTab("money")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Who Needs to Pay"
                  value={formatRupees(ledgerSummary?.totalPendingReceivable ?? 0)}
                  sub={`${ledgerSummary?.pendingReceivablesCount ?? 0} unpaid bookings / fees`}
                  icon={<Receipt className="w-5 h-5" />}
                />
              </button>
              <button
                type="button"
                onClick={() => goToTab("payouts")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Escrow Due to Providers"
                  value={formatRupees(ledgerSummary?.heldByAdmin ?? payments?.summary?.heldByAdmin ?? 0)}
                  sub={`Cooks: ${formatRupees(ledgerSummary?.cookEarnings ?? 0)} · Owners: ${formatRupees(ledgerSummary?.ownerEarnings ?? 0)}`}
                  icon={<Send className="w-5 h-5" />}
                />
              </button>
              <button
                type="button"
                onClick={() => goToTab("payments")}
                className="text-left rounded-2xl transition hover:-translate-y-0.5 focus:outline-none cursor-pointer"
              >
                <StatTile
                  label="Paid Out to Providers"
                  value={formatRupees(ledgerSummary?.releasedToPayees ?? payments?.summary?.releasedToPayees ?? 0)}
                  sub="Click to inspect all transactions"
                  icon={<CheckCircle2 className="w-5 h-5" />}
                />
              </button>
            </div>

            {/* Analytics & Graphs (only on Dashboard page) */}
            <AdminChartsPanel stats={stats} paymentSummary={payments?.summary || null} />
          </div>
        ) : tab === "pg_queue" ? (
          <section id="pending-pgs" className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#292D29]">
                Pending PG Listings ({pendingPGs.length})
              </h2>
              {pendingPGs.length === 0 ? (
                <EmptyState
                  title="No pending PG listings"
                  description="All submitted properties have been reviewed."
                />
              ) : (
                <div className="space-y-3">
                  {pendingPGs.map((pg) => {
                    const id = pg.id || pg._id || "";
                    return (
                      <div
                        key={id}
                        className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#292D29]">
                              {pg.title}
                            </span>
                            <StatusBadge status={pg.status} />
                          </div>
                          <p className="text-xs text-[#737A73]">
                            {pg.area}, {pg.city} · {pg.photos?.length || 0} photos ·{" "}
                            {pg.documentDetails?.length || 0} documents
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            variant="primary"
                            size="sm"
                            loading={quickQueueBusy === id}
                            onClick={() => handleQuickQueueDecision(id, "listing", "approved")}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={quickQueueBusy === id}
                            onClick={() => handleQuickQueueDecision(id, "listing", "rejected")}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </Button>
                          <Link to={`/admin/review/${id}?type=pg`}>
                            <Button variant="secondary" size="sm">
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </Button>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
        ) : tab === "cook_queue" ? (
            <section id="pending-cooks" className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#292D29]">
                Pending Home Cooks ({pendingCooks.length})
              </h2>
              {pendingCooks.length === 0 ? (
                <EmptyState
                  title="No pending cook profiles"
                  description="All cook registrations have been reviewed."
                />
              ) : (
                <div className="space-y-3">
                  {pendingCooks.map((cook) => {
                    const id = cook.id || cook._id || "";
                    return (
                      <div
                        key={id}
                        className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#292D29]">
                              {cook.kitchenName}
                            </span>
                            <StatusBadge status={cook.status || "pending"} />
                          </div>
                          <p className="text-xs text-[#737A73]">
                            {(cook.areaServed || []).join(", ")} · {cook.vegType}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            variant="primary"
                            size="sm"
                            loading={quickQueueBusy === id}
                            onClick={() => handleQuickQueueDecision(id, "cook", "approved")}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={quickQueueBusy === id}
                            onClick={() => handleQuickQueueDecision(id, "cook", "rejected")}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </Button>
                          <Link to={`/admin/review/${id}?type=cook`}>
                            <Button variant="secondary" size="sm">
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </Button>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
        ) : tab === "enquiries" ? (
          <AdminEnquiriesPanel />
        ) : tab === "reviews" ? (
          <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#292D29]">
                User Reviews Moderation
              </h2>
              <p className="text-xs text-[#737A73]">
                Reviews from Tenants, Owners, and Cooks stay pending until you approve them for the Home Page.
              </p>
            </div>
            {reviewItems.length === 0 ? (
              <EmptyState
                title="No user reviews yet"
                description="Submitted reviews from tenants, owners, and cooks will appear here for approval."
              />
            ) : (
              <div className="space-y-3">
                {reviewItems.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#292D29]">
                          {rev.author?.name || "User"}
                        </span>
                        {rev.author?.role && <StatusBadge status={rev.author.role} />}
                        <StatusBadge status={rev.status} />
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#D9A86C]/20 px-2.5 py-0.5 text-xs font-bold text-[#292D29]">
                          <Star className="w-3 h-3 fill-[#D9A86C] text-[#D9A86C]" />
                          {rev.rating}/5
                        </span>
                        <span className="text-[11px] uppercase tracking-wider text-[#737A73]">
                          {rev.targetType}
                        </span>
                      </div>
                      <p className="text-sm text-[#292D29]">{rev.comment}</p>
                      <p className="text-xs text-[#737A73]">
                        {rev.author?.email || ""}
                        {rev.author?.city ? ` · ${rev.author.city}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {rev.status !== "approved" && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={modReviewId === rev.id}
                          onClick={() => handleModerateReview(rev.id, "approved")}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve for Home
                        </Button>
                      )}
                      {rev.status !== "rejected" && (
                        <Button
                          variant="danger"
                          size="sm"
                          loading={modReviewId === rev.id}
                          onClick={() => handleModerateReview(rev.id, "rejected")}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {reviewsData && (
              <Pagination
                page={reviewsData.pagination.page}
                totalPages={reviewsData.pagination.totalPages}
                onPageChange={setReviewPage}
              />
            )}
          </section>
        ) : tab === "reports" ? (
          <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#292D29]">User Reports</h2>
            {reportItems.length === 0 ? (
              <EmptyState
                title="No reports"
                description="There are no safety or listing reports to review."
              />
            ) : (
              <div className="space-y-3">
                {reportItems.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase text-[#244C3B]">
                          {rep.targetType}
                        </span>
                        <StatusBadge status={rep.status} />
                      </div>
                      <p className="text-sm text-[#292D29]">{rep.reason}</p>
                      <p className="text-xs text-[#737A73]">
                        Reported by: {rep.reporter?.name || "User"}
                      </p>
                    </div>
                    {rep.status === "open" && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleReportStatus(rep.id, "actioned")}
                        >
                          Action
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleReportStatus(rep.id, "dismissed")}
                        >
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {reports && (
              <Pagination
                page={reports.pagination.page}
                totalPages={reports.pagination.totalPages}
                onPageChange={setReportPage}
              />
            )}
          </section>
        ) : tab === "users" ? (
          <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#292D29]">Platform Users</h2>
            {userItems.length === 0 ? (
              <EmptyState
                title="No users found"
                description="Registered users will appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E8EAE5] text-[11px] uppercase tracking-wider text-[#737A73]">
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Role</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EAE5] text-sm">
                    {userItems.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4 font-medium text-[#292D29]">
                          {u.name}
                        </td>
                        <td className="py-3 pr-4 text-[#737A73]">{u.email}</td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={u.role} />
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={u.blocked ? "rejected" : "approved"} />
                        </td>
                        <td className="py-3 text-right">
                          {u.role !== "admin" && (
                            <Button
                              variant={u.blocked ? "secondary" : "danger"}
                              size="sm"
                              onClick={() => handleToggleBlock(u)}
                            >
                              {u.blocked ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Ban className="w-3.5 h-3.5" />
                              )}
                              {u.blocked ? "Unblock" : "Block"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {users && (
              <Pagination
                page={users.pagination.page}
                totalPages={users.pagination.totalPages}
                onPageChange={setUserPage}
              />
            )}
          </section>
        ) : tab === "money" ? (
          <AdminMoneyLedgerPanel />
        ) : tab === "payouts" ? (
          <AdminPayoutRequestsPanel />
        ) : tab === "provider_details" ? (
          <AdminProviderDetailsPanel />
        ) : tab === "logs" ? (
          <AdminLogsPanel />
        ) : (
          <section className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatTile
                label="Collected by Admin"
                value={formatRupees(payments?.summary?.totalCollected ?? 0)}
                icon={<IndianRupee className="w-5 h-5" />}
              />
              <StatTile
                label="Held in Escrow"
                value={formatRupees(payments?.summary?.heldByAdmin ?? 0)}
                sub="Pending release"
                icon={<IndianRupee className="w-5 h-5" />}
              />
              <StatTile
                label="Released to Owners/Cooks"
                value={formatRupees(payments?.summary?.releasedToPayees ?? 0)}
                icon={<CheckCircle2 className="w-5 h-5" />}
              />
              <StatTile
                label="Subscriptions"
                value={formatRupees(payments?.summary?.subscriptionRevenue ?? 0)}
                icon={<IndianRupee className="w-5 h-5" />}
              />
            </div>

            <div className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#292D29]">
                  All Razorpay Transactions &amp; Payouts
                </h2>
                <p className="text-xs text-[#737A73]">
                  All tenant payments are collected by Admin. Release funds to owners and cooks below.
                </p>
              </div>

              {!payments?.items?.length ? (
                <EmptyState
                  title="No transactions yet"
                  description="Razorpay payments from tenants will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {payments.items.map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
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
                                ? "Released to Payee"
                                : "Held by Admin"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#737A73]">
                          From: <strong>{tx.payer?.name || "Tenant"}</strong> →{" "}
                          <strong>
                            {tx.payee?.name
                              ? `${tx.payee.name} (${tx.payeeRole})`
                              : "HomeBite Platform"}
                          </strong>{" "}
                          · {formatRupees(tx.amount)} · Receipt{" "}
                          <span className="font-mono">{tx.receiptNumber}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setReceiptTx(tx)}
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Receipt
                        </Button>
                        {tx.status === "paid" && tx.payoutStatus === "held_by_admin" && (
                          <Button
                            variant="primary"
                            size="sm"
                            loading={releasingId === tx.id}
                            onClick={async () => {
                              setReleasingId(tx.id);
                              try {
                                await apiPatch(`/payments/admin/${tx.id}/payout`, {});
                                setToast({
                                  type: "success",
                                  text: `Released ${formatRupees(tx.amount)} to ${tx.payee?.name || tx.payeeRole}.`,
                                });
                                loadData();
                              } catch (err) {
                                setToast({
                                  type: "error",
                                  text:
                                    err instanceof Error
                                      ? err.message
                                      : "Could not release payout.",
                                });
                              } finally {
                                setReleasingId(null);
                              }
                            }}
                          >
                            <Send className="w-3.5 h-3.5" />
                            Release Payout
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {payments && (
                <Pagination
                  page={payments.pagination.page}
                  totalPages={payments.pagination.totalPages}
                  onPageChange={setPayPage}
                />
              )}
            </div>
          </section>
        )}
      </div>

      <ReceiptModal tx={receiptTx} onClose={() => setReceiptTx(null)} />

      {toast && (
        <Toast
          message={toast.text}
          onDone={() => setToast(null)}
        />
      )}
    </DashboardShell>
  );
}
