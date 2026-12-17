import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiGet, apiPatch } from "@/api/client";
import type { CookProfile, PGListing } from "@/types";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Button } from "@/components/common/Button";
import { FloatingTextarea } from "@/components/common/FloatingField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ErrorState, Skeleton, Toast } from "@/components/common/Feedback";
import { formatRupees } from "@/utils/cost";

export function AdminReviewPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const type = searchParams.get("type") === "cook" ? "cook" : "pg";
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [item, setItem] = useState<(PGListing & CookProfile) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejectedReason, setRejectedReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [checks, setChecks] = useState({
    photosSubmitted: true,
    listingReviewed: true,
    ownerIdentityChecked: true,
    authorisationChecked: true,
    identityChecked: true,
    registrationChecked: true,
  });

  useEffect(() => {
    document.title = "Review Submission · Admin · HomeBite";
  }, []);

  const loadItem = useCallback(async () => {
    if (!id || !user || user.role !== "admin") return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ item?: PGListing & CookProfile } | (PGListing & CookProfile)>(
        `/admin/review/${id}?type=${type}`
      );
      const data = "item" in res && res.item ? res.item : (res as PGListing & CookProfile);
      setItem(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load item for review.");
    } finally {
      setLoading(false);
    }
  }, [id, type, user]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  if (authLoading) {
    return (
      <PublicLayout>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <Skeleton className="h-80" />
        </div>
      </PublicLayout>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/profile" replace />;

  const handleDecision = async (
    status: "approved" | "rejected" | "resubmission_required" | "under_review",
  ) => {
    if (!id) return;
    if ((status === "rejected" || status === "resubmission_required") && !rejectedReason.trim()) {
      setToast({
        type: "error",
        text: "Please enter a clear reason or document request note for the provider.",
      });
      return;
    }
    setSubmitting(true);
    try {
      await apiPatch(`/admin/review/${id}`, {
        targetType: type === "pg" ? "listing" : "cook",
        status,
        reason:
          status === "rejected" || status === "resubmission_required"
            ? rejectedReason.trim()
            : undefined,
        verification:
          type === "pg"
            ? {
                photosSubmitted: checks.photosSubmitted,
                listingReviewed: checks.listingReviewed,
                ownerIdentityChecked: checks.ownerIdentityChecked,
                authorisationChecked: checks.authorisationChecked,
                simulated: true,
              }
            : {
                identityChecked: checks.identityChecked,
                registrationChecked: checks.registrationChecked,
                simulated: true,
              },
      });
      setToast({
        type: "success",
        text: `Submission ${status}. Redirecting to queue...`,
      });
      setTimeout(() => navigate("/admin"), 900);
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Review update failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      title={type === "pg" ? item?.title || "Review PG Listing" : item?.kitchenName || "Review Home Cook"}
      subtitle="Inspect photos, property documents, and verification checklist."
      activeSection="queue"
    >
      <div className="space-y-6">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B263B] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Admin Console
        </Link>

        {loading ? (
          <Skeleton className="h-96" />
        ) : error || !item ? (
          <ErrorState
            message={error || "Submission not found."}
            onRetry={loadItem}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-[#EAE3D5] p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE3D5] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-[#1B263B]">
                    {type === "pg" ? item.title : item.kitchenName}
                  </h1>
                  <StatusBadge status={item.status || "pending"} />
                </div>
                <p className="text-sm text-[#647084] mt-1">
                  {type === "pg"
                    ? `${item.area}, ${item.city} · ${formatRupees(item.rent)}/mo · Deposit ${formatRupees(item.deposit)}`
                    : `${(item.areaServed || []).join(", ")} · ${item.vegType}`}
                </p>
              </div>
            </div>

            {/* Photos */}
            {item.photos && item.photos.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-sm font-bold text-[#1B263B]">
                  Submitted Photos ({item.photos.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {item.photos.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl overflow-hidden border border-[#EAE3D5] h-32 block"
                    >
                      <img
                        src={url}
                        alt={`Submission ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Property Documents (for PG) */}
            {type === "pg" && (
              <div className="space-y-3">
                <h2 className="text-sm font-bold text-[#1B263B] inline-flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#1B263B]" />
                  Ownership &amp; Property Documents ({item.documentDetails?.length || 0})
                </h2>
                {!item.documentDetails || item.documentDetails.length === 0 ? (
                  <p className="text-sm text-[#D32F2F]">
                    No property documents attached.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {item.documentDetails.map((doc, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8]/60 p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase text-[#1B263B]">
                            {doc.docType}
                          </span>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B263B] hover:underline"
                            >
                              View File
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#1B263B]">
                          {doc.title}
                        </p>
                        <p className="text-xs text-[#647084]">
                          Ref: {doc.referenceNumber}
                          {doc.issuedBy ? ` · ${doc.issuedBy}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Verification Checklist */}
            <div className="rounded-xl border border-[#EAE3D5] p-4 bg-[#FFFDF8]/50 space-y-3">
              <p className="text-sm font-bold text-[#1B263B] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#1B263B]" />
                Verification Checklist
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                {(type === "pg"
                  ? [
                      { key: "photosSubmitted", label: "5+ clear photos submitted" },
                      { key: "listingReviewed", label: "Listing details reviewed" },
                      { key: "ownerIdentityChecked", label: "Owner identity checked" },
                      { key: "authorisationChecked", label: "Property ownership authorised" },
                    ]
                  : [
                      { key: "identityChecked", label: "Cook identity checked" },
                      { key: "registrationChecked", label: "FSSAI / registration checked" },
                    ]
                ).map((c) => (
                  <label key={c.key} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checks[c.key as keyof typeof checks]}
                      onChange={(e) =>
                        setChecks((prev) => ({
                          ...prev,
                          [c.key]: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded accent-[#1B263B]"
                    />
                    <span className="text-[#1B263B]">{c.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Decision Controls */}
            <div className="space-y-4 pt-2 border-t border-[#EAE3D5]">
              <FloatingTextarea
                label="Rejection reason (required only if rejecting)"
                value={rejectedReason}
                onChange={(e) => setRejectedReason(e.target.value)}
              />
              <div className="flex flex-wrap items-center justify-end gap-3">
                {type === "pg" && (
                  <Button
                    type="button"
                    variant="secondary"
                    loading={submitting}
                    onClick={() => handleDecision("resubmission_required")}
                  >
                    Request Docs
                  </Button>
                )}
                <Button
                  type="button"
                  variant="danger"
                  loading={submitting}
                  onClick={() => handleDecision("rejected")}
                >
                  <XCircle className="w-4 h-4" />
                  Reject Submission
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  loading={submitting}
                  onClick={() => handleDecision("approved")}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve &amp; Publish
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.text}
          onDone={() => setToast(null)}
        />
      )}
    </DashboardShell>
  );
}
