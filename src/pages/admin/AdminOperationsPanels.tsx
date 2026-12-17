import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Mail,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  XCircle,
} from "lucide-react";
import { apiGet, apiPatch } from "@/api/client";
import type { PaginatedResponse } from "@/types";
import { Button } from "@/components/common/Button";
import { FloatingInput, FloatingSelect } from "@/components/common/FloatingField";
import { EmptyState, Modal, Skeleton, Toast } from "@/components/common/Feedback";
import { Pagination } from "@/components/common/Pagination";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatRupees } from "@/utils/cost";

interface ProviderRow {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "cook" | "owner";
  city?: string;
  paymentDetails: {
    upiId?: string;
    registeredMobile?: string;
    status: string;
    rejectionReason?: string;
  };
}

interface PayoutAdminRow {
  id: string;
  amount: number;
  upiId: string;
  registeredMobile: string;
  providerRole: "cook" | "owner";
  status: "pending_approval" | "approved" | "processing" | "paid" | "failed" | "rejected";
  payoutReference?: string;
  rejectedReason?: string;
  failureReason?: string;
  retryCount?: number;
  createdAt?: string;
  provider?: { name?: string; email?: string; city?: string };
}

interface EmailLogRow {
  id: string;
  to: string;
  subject: string;
  template: string;
  status: "sent" | "failed" | "skipped";
  error?: string;
  attempts: number;
  createdAt: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  targetType: string;
  decision: string;
  reason?: string;
  notes?: string;
  createdAt: string;
  admin?: { name?: string; email?: string };
}

export function AdminProviderDetailsPanel() {
  const [data, setData] = useState<PaginatedResponse<ProviderRow> | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionTarget, setActionTarget] = useState<{
    row: ProviderRow;
    decision: "verified" | "rejected" | "update_required";
  } | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());
    try {
      const res = await apiGet<PaginatedResponse<ProviderRow>>(
        `/payments/admin/provider-details?${params.toString()}`,
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async () => {
    if (!actionTarget) return;
    setBusy(true);
    try {
      await apiPatch(`/payments/admin/provider-details/${actionTarget.row.id}`, {
        status: actionTarget.decision,
        rejectionReason: reason.trim(),
      });
      setToast(`Updated ${actionTarget.row.name}'s payout details.`);
      setActionTarget(null);
      setReason("");
      load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not update details.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1B263B]">Provider UPI &amp; Mobile Verification</h2>
          <p className="text-xs text-[#647084]">
            Verify Cook and Homeowner UPI IDs before they can request payouts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <FloatingInput
            compact
            label="Search name / UPI"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          <FloatingSelect
            compact
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All</option>
            <option value="details_submitted">Submitted</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
            <option value="update_required">Update Required</option>
            <option value="details_missing">Missing</option>
          </FloatingSelect>
        </div>
      </div>

      {loading && !data ? (
        <Skeleton className="h-40" />
      ) : !data?.items?.length ? (
        <EmptyState title="No providers found" description="Try adjusting the status or search filter." />
      ) : (
        <div className="space-y-2.5">
          {data.items.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-[#EAE3D5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#1B263B]">{row.name}</span>
                  <StatusBadge status={row.role} />
                  <StatusBadge
                    status={row.paymentDetails?.status || "details_missing"}
                    label={(row.paymentDetails?.status || "details_missing").replace(/_/g, " ")}
                  />
                </div>
                <p className="text-xs text-[#647084]">
                  <Smartphone className="w-3.5 h-3.5 inline mr-1" />
                  UPI: <strong className="text-[#1B263B]">{row.paymentDetails?.upiId || "—"}</strong> · Mobile:{" "}
                  <strong className="text-[#1B263B]">{row.paymentDetails?.registeredMobile || "—"}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {row.paymentDetails?.upiId && row.paymentDetails?.status !== "verified" && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setActionTarget({ row, decision: "verified" })}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify
                  </Button>
                )}
                {row.paymentDetails?.upiId && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setActionTarget({ row, decision: "rejected" })}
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

      {data && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={limit}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
          onPageChange={setPage}
        />
      )}

      <Modal
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={`Confirm ${actionTarget?.decision === "verified" ? "Verification" : "Rejection"}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#1B263B]">
            Set <strong>{actionTarget?.row.name}</strong>&apos;s payout details to{" "}
            <strong>{actionTarget?.decision}</strong>?
          </p>
          {actionTarget?.decision !== "verified" && (
            <FloatingInput
              label="Rejection / Update reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setActionTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={actionTarget?.decision === "verified" ? "primary" : "danger"}
              loading={busy}
              onClick={handleConfirm}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </section>
  );
}

export function AdminPayoutRequestsPanel() {
  const [data, setData] = useState<PaginatedResponse<PayoutAdminRow> | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState<{
    mode: "decide" | "execute";
    row: PayoutAdminRow;
    action: "approved" | "rejected" | "paid" | "failed";
  } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (statusFilter !== "all") params.set("status", statusFilter);
    try {
      const res = await apiGet<PaginatedResponse<PayoutAdminRow>>(
        `/payments/admin/payouts?${params.toString()}`,
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async () => {
    if (!modalState) return;
    setBusy(true);
    try {
      if (modalState.mode === "decide") {
        await apiPatch(`/payments/admin/payouts/${modalState.row.id}/decision`, {
          decision: modalState.action,
          reason: note.trim(),
        });
        setToast(`Payout ${modalState.action}.`);
      } else {
        await apiPatch(`/payments/admin/payouts/${modalState.row.id}/execute`, {
          status: modalState.action,
          payoutReference: modalState.action === "paid" ? note.trim() : "",
          failureReason: modalState.action === "failed" ? note.trim() : "",
        });
        setToast(`Payout marked as ${modalState.action}.`);
      }
      setModalState(null);
      setNote("");
      load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1B263B]">Provider Payout Requests</h2>
          <p className="text-xs text-[#647084]">
            Step 1: Approve eligible requests. Step 2: Transfer via UPI/bank and record the UTR reference.
          </p>
        </div>
        <FloatingSelect
          compact
          label="Status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved (Ready to Pay)</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="rejected">Rejected</option>
        </FloatingSelect>
      </div>

      {loading && !data ? (
        <Skeleton className="h-40" />
      ) : !data?.items?.length ? (
        <EmptyState title="No payout requests" description="Cook and owner payout requests appear here." />
      ) : (
        <div className="space-y-2.5">
          {data.items.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-[#EAE3D5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#1B263B] tabular-nums">{formatRupees(p.amount)}</span>
                  <span className="text-sm font-semibold text-[#1B263B]">
                    {p.provider?.name || "Provider"}
                  </span>
                  <StatusBadge status={p.providerRole} />
                  <StatusBadge status={p.status} label={p.status.replace(/_/g, " ")} />
                </div>
                <p className="text-xs text-[#647084]">
                  UPI: {p.upiId} · Mobile: {p.registeredMobile}
                  {p.payoutReference ? ` · UTR: ${p.payoutReference}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {p.status === "pending_approval" && (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setModalState({ mode: "decide", row: p, action: "approved" })}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setModalState({ mode: "decide", row: p, action: "rejected" })}
                    >
                      Reject
                    </Button>
                  </>
                )}
                {(p.status === "approved" || p.status === "processing" || p.status === "failed") && (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setModalState({ mode: "execute", row: p, action: "paid" })}
                    >
                      {p.status === "failed" ? (
                        <RotateCcw className="w-3.5 h-3.5" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      {p.status === "failed" ? "Retry & Mark Paid" : "Record UTR Paid"}
                    </Button>
                    {p.status !== "failed" && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setModalState({ mode: "execute", row: p, action: "failed" })}
                      >
                        Mark Failed
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {data && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={limit}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
          onPageChange={setPage}
        />
      )}

      <Modal
        open={Boolean(modalState)}
        onClose={() => setModalState(null)}
        title={`Confirm Payout Action (${modalState?.action})`}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#1B263B]">
            {modalState?.action === "paid"
              ? `Confirm ${formatRupees(modalState.row.amount)} was transferred to ${modalState.row.upiId}.`
              : `Confirm action "${modalState?.action}" for ${formatRupees(modalState?.row.amount || 0)}.`}
          </p>
          <FloatingInput
            label={
              modalState?.action === "paid"
                ? "UTR / Bank Reference Number"
                : "Reason / Notes"
            }
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalState(null)}>
              Cancel
            </Button>
            <Button
              variant={modalState?.action === "rejected" || modalState?.action === "failed" ? "danger" : "primary"}
              loading={busy}
              onClick={handleConfirm}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </section>
  );
}

interface AdminEnquiryRow {
  id: string;
  status: "pending" | "accepted" | "rejected";
  message: string;
  createdAt: string;
  tenant?: { name?: string; email?: string; phone?: string; city?: string } | null;
  owner?: { name?: string; email?: string; phone?: string; city?: string } | null;
  listing?: {
    _id?: string;
    id?: string;
    title?: string;
    area?: string;
    city?: string;
    rent?: number;
    deposit?: number;
    category?: string;
    roomType?: string;
    address?: string;
  } | null;
}

export function AdminEnquiriesPanel() {
  const [data, setData] = useState<PaginatedResponse<AdminEnquiryRow> | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());
    try {
      const res = await apiGet<PaginatedResponse<AdminEnquiryRow>>(
        `/admin/enquiries?${params.toString()}`,
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, q]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1B263B]">Tenant Booking Requests &amp; Enquiries</h2>
          <p className="text-xs text-[#647084]">
            View who listed each home, who requested to book, and full contact &amp; property details.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <FloatingInput
            compact
            label="Search tenant, owner, property"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          <FloatingSelect
            compact
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
          </FloatingSelect>
        </div>
      </div>

      {loading && !data ? (
        <Skeleton className="h-44" />
      ) : !data?.items?.length ? (
        <EmptyState
          title="No tenant requests yet"
          description="When tenants send a room booking request, full owner, tenant, and property details appear here."
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((enq) => {
            const listingId = enq.listing?.id || enq.listing?._id || "";
            return (
              <div
                key={enq.id}
                className="rounded-xl border border-[#EAE3D5] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE3D5] pb-2.5">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {listingId ? (
                        <a
                          href={`/pg/${listingId}`}
                          className="font-bold text-[#1B263B] hover:underline"
                        >
                          {enq.listing?.title || "PG Listing"}
                        </a>
                      ) : (
                        <span className="font-bold text-[#1B263B]">
                          {enq.listing?.title || "PG Listing"}
                        </span>
                      )}
                      <StatusBadge status={enq.status} />
                      {enq.listing?.category && (
                        <span className="rounded-full bg-[#FFFDF8] border border-[#EAE3D5] px-2 py-0.5 text-[11px] font-medium capitalize text-[#1B263B]">
                          {enq.listing.category} · {enq.listing.roomType || "PG"}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#647084]">
                      {enq.listing?.area}, {enq.listing?.city}
                      {enq.listing?.address ? ` · ${enq.listing.address}` : ""}
                      {enq.listing?.rent ? ` · ${formatRupees(enq.listing.rent)}/mo` : ""}
                      {enq.listing?.deposit ? ` (Deposit ${formatRupees(enq.listing.deposit)})` : ""}
                    </p>
                  </div>
                  <span className="text-xs text-[#647084]">
                    {new Date(enq.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-[#FFFDF8] border border-[#EAE3D5] p-3 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B263B]">
                      Listed By (Home Owner)
                    </span>
                    <p className="font-semibold text-[#1B263B] text-sm">
                      {enq.owner?.name || "Owner"}
                    </p>
                    <p className="text-[#647084]">
                      {enq.owner?.email || "—"} · {enq.owner?.phone || "No phone"}
                      {enq.owner?.city ? ` · ${enq.owner.city}` : ""}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FFFDF8] border border-[#EAE3D5] p-3 space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A6212]">
                      Requested By (Tenant)
                    </span>
                    <p className="font-semibold text-[#1B263B] text-sm">
                      {enq.tenant?.name || "Tenant"}
                    </p>
                    <p className="text-[#647084]">
                      {enq.tenant?.email || "—"} · {enq.tenant?.phone || "No phone"}
                      {enq.tenant?.city ? ` · ${enq.tenant.city}` : ""}
                    </p>
                  </div>
                </div>

                {enq.message && (
                  <p className="text-xs text-[#1B263B] bg-[#FFFFFF] border border-[#EAE3D5] rounded-lg px-3 py-2">
                    <strong className="text-[#647084]">Message:</strong> “{enq.message}”
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {data && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={limit}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
          itemLabel="requests"
          onPageChange={setPage}
        />
      )}
    </section>
  );
}

export function AdminLogsPanel() {
  const [emails, setEmails] = useState<PaginatedResponse<EmailLogRow> | null>(null);
  const [audits, setAudits] = useState<PaginatedResponse<AuditLogRow> | null>(null);
  const [emailPage, setEmailPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [emailStatus, setEmailStatus] = useState("all");

  useEffect(() => {
    const params = new URLSearchParams({ page: String(emailPage), limit: "8" });
    if (emailStatus !== "all") params.set("status", emailStatus);
    apiGet<PaginatedResponse<EmailLogRow>>(`/admin/email-logs?${params.toString()}`)
      .then(setEmails)
      .catch(() => undefined);
  }, [emailPage, emailStatus]);

  useEffect(() => {
    apiGet<PaginatedResponse<AuditLogRow>>(`/admin/audit-logs?page=${auditPage}&limit=8`)
      .then(setAudits)
      .catch(() => undefined);
  }, [auditPage]);

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#1B263B] inline-flex items-center gap-2">
            <Mail className="w-5 h-5 text-[#1B263B]" />
            Email Notification Logs
          </h2>
          <FloatingSelect
            compact
            label="Delivery"
            value={emailStatus}
            onChange={(e) => {
              setEmailStatus(e.target.value);
              setEmailPage(1);
            }}
          >
            <option value="all">All</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="skipped">Skipped</option>
          </FloatingSelect>
        </div>

        {!emails?.items?.length ? (
          <EmptyState title="No email logs yet" description="Transactional Resend logs appear here." />
        ) : (
          <div className="space-y-2">
            {emails.items.map((e) => (
              <div
                key={e.id}
                className="rounded-xl border border-[#EAE3D5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#1B263B]">{e.subject}</span>
                  <p className="text-[#647084]">
                    To: {e.to} · Template: {e.template} · Attempts: {e.attempts}
                    {e.error ? ` · ${e.error}` : ""}
                  </p>
                </div>
                <StatusBadge
                  status={e.status === "sent" ? "approved" : e.status === "failed" ? "rejected" : "paused"}
                  label={e.status}
                />
              </div>
            ))}
          </div>
        )}
        {emails && (
          <Pagination
            page={emails.pagination.page}
            totalPages={emails.pagination.totalPages}
            total={emails.pagination.total}
            onPageChange={setEmailPage}
          />
        )}
      </section>

      <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1B263B] inline-flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1B263B]" />
          Admin Audit Logs
        </h2>
        {!audits?.items?.length ? (
          <EmptyState title="No audit logs yet" description="Admin approvals, rejections, and refunds are recorded here." />
        ) : (
          <div className="space-y-2">
            {audits.items.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-[#EAE3D5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#1B263B] capitalize">
                    {a.action.replace(/_/g, " ")} ({a.targetType})
                  </span>
                  <p className="text-[#647084]">
                    By: {a.admin?.name || "Admin"} · Decision: {a.decision}
                    {a.reason ? ` · ${a.reason}` : ""}
                  </p>
                </div>
                <span className="text-[#647084]">
                  {new Date(a.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
        {audits && (
          <Pagination
            page={audits.pagination.page}
            totalPages={audits.pagination.totalPages}
            total={audits.pagination.total}
            onPageChange={setAuditPage}
          />
        )}
      </section>
    </div>
  );
}
