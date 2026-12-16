import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Crown, ShieldCheck, Star } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiPost } from "@/api/client";
import { payWithRazorpay, type PaymentTransaction } from "@/utils/razorpay";
import { ReceiptModal } from "@/components/payments/ReceiptModal";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Button } from "@/components/common/Button";
import { FloatingInput, FloatingTextarea } from "@/components/common/FloatingField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Modal, Skeleton, Toast } from "@/components/common/Feedback";
import { TenantWorkspace } from "./TenantWorkspace";
import { OwnerWorkspace } from "./OwnerWorkspace";
import { CookWorkspace } from "./CookWorkspace";

export type ProfileSection = "workspace" | "orders" | "payments" | "account";

export function ProfilePage({ initialTab = "workspace" }: { initialTab?: ProfileSection }) {
  const navigate = useNavigate();
  const { user, loading, refreshUser, updateProfile, upgradeSubscription } = useAuth();
  const [tab, setTab] = useState<ProfileSection>(initialTab);
  const [subBusy, setSubBusy] = useState(false);
  const [subReceipt, setSubReceipt] = useState<PaymentTransaction | null>(null);

  // Profile fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [foodPreference, setFoodPreference] = useState<"veg" | "nonveg" | "jain">("veg");
  const [budget, setBudget] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Platform Review modal (tenant, owner, cook)
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    document.title = "My Profile & Workspace · HomeBite";
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setCity(user.city || "");
      setFoodPreference(user.foodPreference || "veg");
      setBudget(user.budget ? String(user.budget) : "");
    }
  }, [user]);

  if (loading) {
    return (
      <DashboardShell title="Loading...">
        <div className="space-y-6">
          <Skeleton className="h-28" />
          <Skeleton className="h-72" />
        </div>
      </DashboardShell>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        foodPreference,
        budget: budget ? Number(budget) : null,
      });
      setToast({ type: "success", text: "Profile updated." });
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchPlan = async (plan: "free" | "premium") => {
    setSubBusy(true);
    try {
      if (plan === "premium") {
        const tx = await payWithRazorpay({
          targetType: "subscription",
          prefill: {
            name: user?.name,
            email: user?.email,
            contact: user?.phone,
          },
        });
        await refreshUser();
        setSubReceipt(tx);
        setToast({
          type: "success",
          text: "Upgraded to Tenant Premium (₹299/mo)! Receipt generated.",
        });
      } else {
        await upgradeSubscription(plan);
        setToast({
          type: "success",
          text: "Switched to Free Plan.",
        });
      }
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update subscription.",
      });
    } finally {
      setSubBusy(false);
    }
  };

  const handleSubmitPlatformReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewComment.trim().length < 5) {
      setToast({ type: "error", text: "Please write at least 5 characters." });
      return;
    }
    setReviewSaving(true);
    try {
      await apiPost("/reviews/platform", {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setToast({ type: "success", text: "Review submitted for admin approval!" });
      setReviewOpen(false);
      setReviewComment("");
      setReviewRating(5);
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not submit review.",
      });
    } finally {
      setReviewSaving(false);
    }
  };

  const workspaceTitle =
    user.role === "owner"
      ? "Owner Workspace"
      : user.role === "cook"
        ? "Cook Kitchen"
        : user.role === "admin"
          ? "Admin Overview"
          : "My Dashboard";

  const pageTitle =
    tab === "account"
      ? "Edit Profile"
      : tab === "orders"
        ? user.role === "cook"
          ? "Meal Requests & Orders"
          : user.role === "owner"
            ? "Tenant Enquiries & Visits"
            : "Meal Requests & Skips"
        : tab === "payments"
          ? user.role === "cook" || user.role === "owner"
            ? "Payments & Admin Payouts"
            : "Payments & Receipts"
          : workspaceTitle;

  const handleSelectSection = (sec: string) => {
    if (sec === "workspace") {
      setTab("workspace");
      navigate("/profile");
    } else if (sec === "orders" || sec === "payments" || sec === "account") {
      setTab(sec);
      navigate(`/profile/${sec}`);
    }
  };

  return (
    <DashboardShell
      title={pageTitle}
      subtitle={`${user.name} · ${user.email}${user.city ? ` · ${user.city}` : ""}`}
      activeSection={tab}
      onSelectSection={handleSelectSection}
      headerRight={
        <div className="flex items-center gap-2">
          {user.role !== "admin" && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setReviewOpen(true)}
            >
              <Star className="w-3.5 h-3.5 text-[#D9A86C]" />
              Add Review
            </Button>
          )}
          {user.role === "tenant" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D9A86C]/25 px-3 py-1 text-xs font-bold text-[#292D29]">
              <Crown className="w-3.5 h-3.5 text-[#244C3B]" />
              {user.subscriptionTier === "premium" ? "Premium (₹299)" : "Free Plan"}
            </span>
          )}
          <StatusBadge status={user.role} />
        </div>
      }
    >
      <div className="space-y-6">
        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {tab !== "account" ? (
              user.role === "owner" ? (
                <OwnerWorkspace
                  section={tab === "orders" ? "orders" : tab === "payments" ? "payments" : "overview"}
                />
              ) : user.role === "cook" ? (
                <CookWorkspace
                  section={tab === "orders" ? "orders" : tab === "payments" ? "payments" : "overview"}
                />
              ) : user.role === "admin" ? (
                <div className="bg-white rounded-2xl border border-[#E8EAE5] p-8 text-center space-y-3">
                  <ShieldCheck className="w-10 h-10 text-[#244C3B] mx-auto" />
                  <h2 className="text-lg font-bold text-[#292D29]">
                    Admin Moderation Console
                  </h2>
                  <p className="text-sm text-[#737A73] max-w-md mx-auto">
                    Review pending PG listings, property documents, cook profiles,
                    user reports, and platform metrics.
                  </p>
                  <Link to="/admin" className="inline-block pt-1">
                    <Button variant="primary">Go to Admin Dashboard</Button>
                  </Link>
                </div>
              ) : tab === "orders" ? (
                <TenantWorkspace section="orders" />
              ) : tab === "payments" ? (
                <TenantWorkspace section="payments" />
              ) : (
                <div className="space-y-6">
                  {/* Tenant Subscription Plans (Free vs ₹299 Premium) */}
                  <section className="rounded-2xl border border-[#E8EAE5] bg-white p-5 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Crown className="h-5 w-5 text-[#D9A86C]" />
                          <h2 className="text-lg font-bold text-[#292D29]">
                            Tenant Membership Plan
                          </h2>
                        </div>
                        <p className="mt-0.5 text-xs text-[#737A73]">
                          Free plan covers Budget &amp; Standard rooms. Upgrade to Premium (₹299/mo) to book Premium PG listings.
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {/* Free Plan */}
                      <div
                        className={`rounded-2xl border p-4 transition ${
                          user.subscriptionTier !== "premium"
                            ? "border-[#244C3B] bg-[#F8F7F2]"
                            : "border-[#E8EAE5] bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-base font-bold text-[#292D29]">Free Plan</strong>
                          <span className="text-lg font-bold text-[#244C3B]">₹0</span>
                        </div>
                        <ul className="mt-2.5 space-y-1.5 text-xs text-[#737A73]">
                          <li className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#287A4B]" />
                            Book Budget &amp; Standard PG rooms
                          </li>
                          <li className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#287A4B]" />
                            Order home-cook tiffins &amp; monthly dabba plans
                          </li>
                          <li className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#287A4B]" />
                            Smart Match &amp; Budget Calculator
                          </li>
                        </ul>
                        <div className="mt-4">
                          {user.subscriptionTier !== "premium" ? (
                            <span className="inline-block rounded-lg bg-[#244C3B]/10 px-3 py-1.5 text-xs font-semibold text-[#244C3B]">
                              Current Plan
                            </span>
                          ) : (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              loading={subBusy}
                              onClick={() => handleSwitchPlan("free")}
                            >
                              Switch to Free
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Premium ₹299 Plan */}
                      <div
                        className={`rounded-2xl border p-4 transition ${
                          user.subscriptionTier === "premium"
                            ? "border-[#D9A86C] bg-[#FDF8F0]"
                            : "border-[#E8EAE5] bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-base font-bold text-[#292D29]">
                            <Crown className="h-4 w-4 text-[#D9A86C]" />
                            Premium Plan
                          </span>
                          <span className="text-lg font-bold text-[#244C3B]">₹299/mo</span>
                        </div>
                        <ul className="mt-2.5 space-y-1.5 text-xs text-[#737A73]">
                          <li className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#287A4B]" />
                            Everything in Free Plan
                          </li>
                          <li className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#287A4B]" />
                            Unlock booking &amp; enquiries on Premium PGs
                          </li>
                          <li className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#287A4B]" />
                            Priority owner chat &amp; visit scheduling
                          </li>
                        </ul>
                        <div className="mt-4">
                          {user.subscriptionTier === "premium" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#287A4B]/15 px-3 py-1.5 text-xs font-semibold text-[#287A4B]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Active Premium Plan
                            </span>
                          ) : (
                            <Button
                              type="button"
                              variant="accent"
                              size="sm"
                              loading={subBusy}
                              onClick={() => handleSwitchPlan("premium")}
                            >
                              Upgrade for ₹299/mo
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </section>

                  <TenantWorkspace section="overview" />
                </div>
              )
            ) : (
              <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 max-w-2xl">
                <h2 className="text-lg font-bold text-[#292D29] mb-4">
                  Account Details &amp; Preferences
                </h2>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <FloatingInput
                      label="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                    <FloatingInput
                      label="Phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                    <FloatingInput
                      label="City"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                    {user.role === "tenant" && (
                      <FloatingInput
                        label="Monthly budget (Rs)"
                        type="number"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                      />
                    )}
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" loading={saving}>
                      Save Profile
                    </Button>
                  </div>
                </form>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Share your HomeBite experience"
      >
        <form onSubmit={handleSubmitPlatformReview} className="space-y-4">
          <p className="text-xs text-[#737A73]">
            Your review appears in the moving community section on the Home &amp; Sign-in pages.
          </p>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setReviewRating(n)}
                className={`p-2 rounded-lg border cursor-pointer ${
                  n <= reviewRating
                    ? "bg-[#D9A86C]/20 border-[#D9A86C] text-[#292D29]"
                    : "border-[#E8EAE5] text-[#737A73]"
                }`}
              >
                <Star className="w-4 h-4 fill-current" />
              </button>
            ))}
            <span className="text-sm font-semibold text-[#292D29] ml-2">
              {reviewRating} / 5
            </span>
          </div>
          <FloatingTextarea
            label="Write your review"
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReviewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={reviewSaving}>
              Publish Review
            </Button>
          </div>
        </form>
      </Modal>

      <ReceiptModal tx={subReceipt} onClose={() => setSubReceipt(null)} />

      {toast && (
        <Toast
          message={toast.text}
          onDone={() => setToast(null)}
        />
      )}
    </DashboardShell>
  );
}
