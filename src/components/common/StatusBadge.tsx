type Tone = "good" | "warn" | "danger" | "info" | "neutral";

const TONE_MAP: Record<string, { tone: Tone; label: string }> = {
  pending: { tone: "warn", label: "Pending review" },
  approved: { tone: "good", label: "Approved" },
  accepted: { tone: "good", label: "Accepted" },
  completed: { tone: "good", label: "Completed" },
  rejected: { tone: "danger", label: "Rejected" },
  declined: { tone: "danger", label: "Declined" },
  paused: { tone: "neutral", label: "Paused" },
  cancelled: { tone: "neutral", label: "Cancelled" },
  dismissed: { tone: "neutral", label: "Dismissed" },
  open: { tone: "warn", label: "Open" },
  actioned: { tone: "good", label: "Actioned" },
  rented: { tone: "info", label: "Rented" },
  preparing: { tone: "info", label: "Preparing" },
  proposed: { tone: "warn", label: "Proposed" },
  confirmed: { tone: "good", label: "Confirmed" },
  verified: { tone: "good", label: "Verified" },
  paid: { tone: "good", label: "Paid" },
  details_missing: { tone: "warn", label: "Details Missing" },
  details_submitted: { tone: "info", label: "Details Submitted" },
  under_verification: { tone: "info", label: "Under Verification" },
  under_review: { tone: "info", label: "Under Review" },
  submitted: { tone: "info", label: "Submitted" },
  update_required: { tone: "danger", label: "Update Required" },
  resubmission_required: { tone: "danger", label: "Resubmission Required" },
  pending_approval: { tone: "warn", label: "Pending Approval" },
  processing: { tone: "info", label: "Processing" },
  failed: { tone: "danger", label: "Failed" },
  refunded: { tone: "neutral", label: "Refunded" },
  draft: { tone: "neutral", label: "Draft" },
};

const TONE_CLASSES: Record<Tone, string> = {
  good: "bg-[#E6F4EC] text-[#287A4B]",
  warn: "bg-[#FDF4E4] text-[#9A6212]",
  danger: "bg-[#FDECEC] text-[#D32F2F]",
  info: "bg-[#E8F2FC] text-[#1976D2]",
  neutral: "bg-[#F2F3EF] text-[#5C635C] border border-[#EAE3D5]",
};

export function StatusBadge({ status, label, tone }: { status?: string; label?: string; tone?: Tone }) {
  const key = String(status || "").toLowerCase();
  const mapped = TONE_MAP[key] || { tone: "neutral" as Tone, label: status || "Unknown" };
  const finalTone = tone || mapped.tone;
  const finalLabel = label || mapped.label;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TONE_CLASSES[finalTone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {finalLabel}
    </span>
  );
}

export function SimTag({ label = "Simulated" }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-dashed border-[#647084]/40 bg-[#F0F1ED] px-2 py-0.5 text-[11px] font-medium text-[#647084]">
      {label}
    </span>
  );
}

export function Avatar({ name = "HB", size = 36 }: { name?: string; size?: number }) {
  const parts = String(name).trim().split(/\s+/);
  const initials = ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase() || "HB";
  return (
    <span
      className="inline-grid place-items-center rounded-full bg-gradient-to-br from-[#1B263B] to-[#131C2E] font-semibold text-white shrink-0"
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
    >
      {initials}
    </span>
  );
}
