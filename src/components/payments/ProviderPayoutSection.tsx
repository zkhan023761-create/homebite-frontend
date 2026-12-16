import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Send,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { apiGet, apiPost, apiPut } from "@/api/client";
import { Button } from "@/components/common/Button";
import { FloatingInput } from "@/components/common/FloatingField";
import { Pagination } from "@/components/common/Pagination";
import { Modal, Skeleton, StatTile, Toast } from "@/components/common/Feedback";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatRupees } from "@/utils/cost";

interface PaymentDetails {
  upiId?: string;
  registeredMobile?: string;
  status:
    | "details_missing"
    | "details_submitted"
    | "under_verification"
    | "verified"
    | "rejected"
    | "update_required";
  rejectionReason?: string;
}

interface PayoutRow {
  id: string;
  amount: number;
  upiId: string;
  status: "pending_approval" | "approved" | "processing" | "paid" | "failed" | "rejected";
  payoutReference?: string;
  rejectedReason?: string;
  failureReason?: string;
  createdAt?: string;
  paidAt?: string;
}

interface EarningsResponse {
  paymentDetails: PaymentDetails;
  summary: {
    totalEarnings: number;
    availableBalance: number;
    pendingEarnings: number;
    pendingPayouts: number;
    completedPayouts: number;
    failedPayouts: number;
  };
  payouts: {
    items: PayoutRow[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  };
}

const UPI_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;
const IN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export function ProviderPayoutBanner() {
  const [details, setDetails] = useState<PaymentDetails | null>(null);

  useEffect(() => {
    apiGet<PaymentDetails>("/payments/provider/details")
      .then(setDetails)
      .catch(() => undefined);
  }, []);

  if (!details || details.status === "verified") return null;

  const isRejected = details.status === "rejected" || details.status === "update_required";

  return (
    <div
      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isRejected
          ? "border-[#D32F2F]/40 bg-[#FEF2F2]"
          : "border-[#D9A86C]/60 bg-[#FDF4E4]"
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className={`w-5 h-5 shrink-0 mt-0.5 ${
            isRejected ? "text-[#D32F2F]" : "text-[#9A6212]"
          }`}
        />
        <div className="text-xs sm:text-sm space-y-0.5">
          <p className="font-bold text-[#292D29]">
            {details.status === "details_missing"
              ? "Complete your UPI & mobile payout details"
              : `Payout details status: ${details.status.replace(/_/g, " ")}`}
          </p>
          <p className="text-[#737A73]">
            {isRejected && details.rejectionReason
              ? `Admin note: ${details.rejectionReason}`
              : "You can only request payouts once your UPI ID and registered mobile number are verified by Admin."}
          </p>
        </div>
      </div>
      <a href="/profile/payments" className="shrink-0">
        <Button variant={isRejected ? "danger" : "primary"} size="sm">
          {details.status === "details_missing" ? "Setup Payout Details" : "View / Update Details"}
        </Button>
      </a>
    </div>
  );
}

export function ProviderPayoutSection() {
  const [data, setData] = useState<EarningsResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [upiId, setUpiId] = useState("");
  const [registeredMobile, setRegisteredMobile] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<EarningsResponse>(`/payments/provider/earnings?page=${page}&limit=8`);
      setData(res);
      setUpiId(res.paymentDetails?.upiId || "");
      setRegisteredMobile(res.paymentDetails?.registeredMobile || "");
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanUpi = upiId.trim();
    const cleanMob = registeredMobile.trim().replace(/^\+91/, "").replace(/\s+/g, "");
    if (!UPI_REGEX.test(cleanUpi)) {
      setFormError("Enter a valid UPI ID (e.g. name@okaxis or 9876543210@ybl).");
      return;
    }
    if (!IN_MOBILE_REGEX.test(cleanMob)) {
      setFormError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setSavingDetails(true);
    try {
      await apiPut("/payments/provider/details", {
        upiId: cleanUpi,
        registeredMobile: cleanMob,
      });
      setToast("Payout details submitted for admin verification.");
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save payment details.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleRequestPayout = async () => {
    setRequesting(true);
    try {
      await apiPost("/payments/provider/payouts", {});
      setToast("Payout request submitted to Admin!");
      setConfirmOpen(false);
      load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not request payout.");
    } finally {
      setRequesting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-56" />
      </div>
    );
  }

  const details = data?.paymentDetails || { status: "details_missing" };
  const summary = data?.summary || {
    totalEarnings: 0,
    availableBalance: 0,
    pendingEarnings: 0,
    pendingPayouts: 0,
    completedPayouts: 0,
    failedPayouts: 0,
  };
  const payouts = data?.payouts?.items || [];
  const canRequest = details.status === "verified" && summary.availableBalance > 0;

  return (
    <div className="space-y-6">
      {/* Earnings KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Total Earnings"
          value={formatRupees(summary.totalEarnings)}
          icon={<IndianRupee className="w-5 h-5" />}
        />
        <StatTile
          label="Available Balance"
          value={formatRupees(summary.availableBalance)}
          sub="Ready to request"
          icon={<Wallet className="w-5 h-5" />}
        />
        <StatTile
          label="Pending Payouts"
          value={formatRupees(summary.pendingPayouts)}
          icon={<Clock className="w-5 h-5" />}
        />
        <StatTile
          label="Completed Payouts"
          value={formatRupees(summary.completedPayouts)}
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
      </div>

      {/* UPI & Mobile Verification Card */}
      <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#292D29] inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#244C3B]" />
              Payout Details (UPI &amp; Mobile)
            </h2>
            <p className="text-xs text-[#737A73]">
              Admin verifies your UPI ID and registered Indian mobile number before releasing payouts.
            </p>
          </div>
          <StatusBadge
            status={details.status}
            label={details.status.replace(/_/g, " ")}
          />
        </div>

        {(details.status === "rejected" || details.status === "update_required") &&
          details.rejectionReason && (
            <div className="rounded-xl border border-[#D32F2F]/35 bg-[#FEF2F2] p-3 text-xs text-[#D32F2F] font-medium">
              Admin feedback: {details.rejectionReason}
            </div>
          )}

        {formError && (
          <div className="rounded-xl border border-[#D32F2F]/35 bg-[#FEF2F2] p-3 text-xs text-[#D32F2F] font-medium">
            {formError}
          </div>
        )}

        <form onSubmit={handleSaveDetails} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <FloatingInput
            label="UPI ID (e.g. name@okaxis)"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            required
          />
          <FloatingInput
            label="Registered 10-digit Mobile"
            value={registeredMobile}
            onChange={(e) => setRegisteredMobile(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" loading={savingDetails} className="h-12">
            <Smartphone className="w-4 h-4" />
            {details.status === "details_missing" ? "Submit Payout Details" : "Update Payout Details"}
          </Button>
        </form>
      </section>

      {/* Request Payout & Payout History */}
      <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#292D29]">Payout Requests &amp; History</h2>
            <p className="text-xs text-[#737A73]">
              Available balance: <strong className="text-[#244C3B]">{formatRupees(summary.availableBalance)}</strong>
              {summary.failedPayouts > 0 && ` · Failed payouts: ${formatRupees(summary.failedPayouts)}`}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={!canRequest}
            onClick={() => setConfirmOpen(true)}
          >
            <Send className="w-3.5 h-3.5" />
            Request Payout ({formatRupees(summary.availableBalance)})
          </Button>
        </div>

        {!canRequest && (
          <p className="text-xs text-[#737A73]">
            {details.status !== "verified"
              ? "Payout requests unlock once Admin verifies your UPI & mobile details."
              : "No available balance to withdraw right now."}
          </p>
        )}

        {payouts.length === 0 ? (
          <p className="text-sm text-[#737A73] py-4 text-center">No payout requests yet.</p>
        ) : (
          <div className="space-y-2.5">
            {payouts.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#E8EAE5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#292D29] tabular-nums">
                      {formatRupees(p.amount)}
                    </span>
                    <StatusBadge status={p.status} label={p.status.replace(/_/g, " ")} />
                  </div>
                  <p className="text-xs text-[#737A73]">
                    UPI: {p.upiId}
                    {p.payoutReference ? ` · Ref: ${p.payoutReference}` : ""}
                  </p>
                  {(p.rejectedReason || p.failureReason) && (
                    <p className="text-xs text-[#D32F2F]">
                      {p.rejectedReason || p.failureReason}
                    </p>
                  )}
                </div>
                <span className="text-xs text-[#737A73]">
                  {p.paidAt
                    ? `Paid ${new Date(p.paidAt).toLocaleDateString("en-IN")}`
                    : p.createdAt
                      ? new Date(p.createdAt).toLocaleDateString("en-IN")
                      : ""}
                </span>
              </div>
            ))}
          </div>
        )}

        {data?.payouts && (
          <Pagination
            page={data.payouts.pagination.page}
            totalPages={data.payouts.pagination.totalPages}
            onPageChange={setPage}
          />
        )}
      </section>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Payout Request"
      >
        <div className="space-y-4 text-sm text-[#292D29]">
          <p>
            Request payout of <strong>{formatRupees(summary.availableBalance)}</strong> to verified UPI{" "}
            <strong>{details.upiId}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" loading={requesting} onClick={handleRequestPayout}>
              Confirm Request
            </Button>
          </div>
        </div>
      </Modal>

      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
