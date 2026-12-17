import { apiPost } from "@/api/client";

export interface PaymentTransaction {
  id: string;
  receiptNumber: string;
  targetType: "pg_booking" | "meal_order" | "subscription";
  description: string;
  amount: number;
  currency: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: "created" | "paid" | "failed";
  payoutStatus: "held_by_admin" | "released_to_payee" | "not_applicable";
  payoutReference?: string;
  paidAt?: string | null;
  payoutReleasedAt?: string | null;
  createdAt?: string;
  payer?: { id?: string; name?: string; role?: string; city?: string };
  payee?: { id?: string; name?: string; role?: string; city?: string } | null;
  payeeRole?: "owner" | "cook" | "admin";
}

interface OrderResponse {
  transaction: PaymentTransaction;
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  receiptNumber: string;
  simulated: boolean;
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export async function payWithRazorpay(params: {
  targetType: "pg_booking" | "meal_order" | "subscription" | "listing_fee";
  targetId?: string;
  amount?: number;
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<PaymentTransaction> {
  const order = await apiPost<OrderResponse>("/payments/order", {
    targetType: params.targetType,
    targetId: params.targetId,
    amount: params.amount,
  });

  if (order.simulated || !order.keyId) {
    return apiPost<PaymentTransaction>("/payments/verify", {
      transactionId: order.transaction.id,
      razorpayOrderId: order.orderId,
      razorpayPaymentId: `pay_hb_${Date.now()}`,
      razorpaySignature: "",
    });
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error("Could not load Razorpay Checkout. Please check your connection.");
  }

  return new Promise<PaymentTransaction>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: order.keyId,
      amount: order.amountPaise,
      currency: order.currency,
      name: "HomeBite",
      description: order.transaction.description,
      order_id: order.orderId,
      prefill: params.prefill,
      theme: { color: "#1B263B" },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verified = await apiPost<PaymentTransaction>("/payments/verify", {
            transactionId: order.transaction.id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          resolve(verified);
        } catch (err) {
          reject(err);
        }
      },
      modal: {
        ondismiss: () => reject(new Error("Payment cancelled")),
      },
    });
    rzp.open();
  });
}
