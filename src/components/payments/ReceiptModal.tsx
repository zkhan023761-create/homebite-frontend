import { Printer, Receipt, CheckCircle2 } from "lucide-react";
import { Modal } from "@/components/common/Feedback";
import { Button } from "@/components/common/Button";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatRupees } from "@/utils/cost";
import type { PaymentTransaction } from "@/utils/razorpay";

export function ReceiptModal({
  tx,
  onClose,
}: {
  tx: PaymentTransaction | null;
  onClose: () => void;
}) {
  if (!tx) return null;

  return (
    <Modal open={Boolean(tx)} onClose={onClose} title="Payment Receipt" maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-[#1B263B] p-4 text-white">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15">
              <Receipt className="h-5 w-5 text-[#F59E0B]" />
            </span>
            <div>
              <p className="text-xs text-white/75">Receipt Number</p>
              <p className="font-mono text-sm font-bold">{tx.receiptNumber}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/75">Amount Paid</p>
            <p className="text-xl font-bold tabular-nums">{formatRupees(tx.amount)}</p>
          </div>
        </div>

        <div className="divide-y divide-[#EAE3D5] rounded-xl border border-[#EAE3D5] bg-[#FFFDF8]/50 px-4 text-xs">
          <div className="flex justify-between py-2.5">
            <span className="text-[#647084]">Description</span>
            <span className="font-semibold text-[#1B263B] text-right max-w-[60%]">
              {tx.description}
            </span>
          </div>
          <div className="flex justify-between py-2.5">
            <span className="text-[#647084]">Payment Status</span>
            <StatusBadge status={tx.status === "paid" ? "approved" : tx.status} label={tx.status} />
          </div>
          <div className="flex justify-between py-2.5">
            <span className="text-[#647084]">Escrow / Payout</span>
            <span className="font-semibold text-[#1B263B]">
              {tx.payoutStatus === "released_to_payee"
                ? "Released to Owner / Cook"
                : tx.payoutStatus === "held_by_admin"
                  ? "Held by Admin Escrow"
                  : "Platform Subscription"}
            </span>
          </div>
          <div className="flex justify-between py-2.5">
            <span className="text-[#647084]">Paid By</span>
            <span className="font-medium text-[#1B263B]">
              {tx.payer?.name || "Tenant"}
            </span>
          </div>
          <div className="flex justify-between py-2.5">
            <span className="text-[#647084]">Recipient</span>
            <span className="font-medium text-[#1B263B]">
              {tx.payee?.name ? `${tx.payee.name} (${tx.payeeRole})` : "HomeBite Platform"}
            </span>
          </div>
          <div className="flex justify-between py-2.5">
            <span className="text-[#647084]">Razorpay Order ID</span>
            <span className="font-mono text-[#1B263B]">{tx.razorpayOrderId}</span>
          </div>
          {tx.razorpayPaymentId && (
            <div className="flex justify-between py-2.5">
              <span className="text-[#647084]">Razorpay Payment ID</span>
              <span className="font-mono text-[#1B263B]">{tx.razorpayPaymentId}</span>
            </div>
          )}
          {tx.payoutReference && (
            <div className="flex justify-between py-2.5">
              <span className="text-[#647084]">Admin Payout Ref</span>
              <span className="font-mono text-[#287A4B]">{tx.payoutReference}</span>
            </div>
          )}
          <div className="flex justify-between py-2.5">
            <span className="text-[#647084]">Date</span>
            <span className="text-[#1B263B]">
              {new Date(tx.paidAt || tx.createdAt || Date.now()).toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#287A4B]">
            <CheckCircle2 className="h-4 w-4" />
            Verified HomeBite Receipt
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              Print Receipt
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
