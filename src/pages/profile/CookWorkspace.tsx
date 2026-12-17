import { useCallback, useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Upload,
  Plus,
  IndianRupee,
  CheckCircle2,
  ChefHat,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { apiGet, apiPatch, apiPost, apiUpload } from "@/api/client";
import type {
  CookProfile,
  MealPlan,
  MealRequest,
  MenuItem,
  PaginatedResponse,
} from "@/types";
import { Button } from "@/components/common/Button";
import {
  FloatingInput,
  FloatingSelect,
} from "@/components/common/FloatingField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/common/Pagination";
import {
  EmptyState,
  ErrorState,
  Modal,
  Skeleton,
  StatTile,
  Toast,
} from "@/components/common/Feedback";
import { formatRupees } from "@/utils/cost";
import { TransactionsSection } from "@/components/payments/TransactionsSection";
import {
  ProviderPayoutBanner,
  ProviderPayoutSection,
} from "@/components/payments/ProviderPayoutSection";

interface EarningsData {
  completedOrders?: number;
  totalEarnings?: number;
  pendingOrders?: number;
  monthlyPlansCount?: number;
}

interface DaySkipSummary {
  date: string;
  totalScheduled: number;
  totalSkipped: number;
  remainingToPrepare: number;
  breakdown: Record<
    "breakfast" | "lunch" | "dinner",
    { scheduled: number; skipped: number; remaining: number }
  >;
}

interface CookSkipOverview {
  today: DaySkipSummary;
  tomorrow: DaySkipSummary;
}

export function CookWorkspace({
  section = "overview",
}: {
  section?: "overview" | "orders" | "payments";
}) {
  const [orderPage, setOrderPage] = useState(1);

  const [cookProfile, setCookProfile] = useState<CookProfile | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<PaginatedResponse<MealRequest> | null>(null);
  const [earnings, setEarnings] = useState<EarningsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Cook profile form
  const [profileModal, setProfileModal] = useState(false);
  const [kitchenName, setKitchenName] = useState("");
  const [cuisineText, setCuisineText] = useState("Home-style North & West Indian");
  const [areaServedText, setAreaServedText] = useState("Kothrud, Karve Nagar");
  const [vegType, setVegType] = useState<"veg" | "nonveg" | "jain" | "both">("veg");
  const [deliveryOrPickup, setDeliveryOrPickup] = useState<"delivery" | "pickup" | "both">("both");
  const [profileSaving, setProfileSaving] = useState(false);

  // Voice recording & draft state
  const [recording, setRecording] = useState(false);
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const [draftModal, setDraftModal] = useState(false);
  const [draftMealType, setDraftMealType] = useState<"breakfast" | "lunch" | "dinner">("lunch");
  const [draftItems, setDraftItems] = useState<string[]>([]);
  const [newDraftDish, setNewDraftDish] = useState("");
  const [draftPrice, setDraftPrice] = useState("100");
  const [draftTranscript, setDraftTranscript] = useState("");
  const [draftSaving, setDraftSaving] = useState(false);

  // Manual menu modal
  const [menuModal, setMenuModal] = useState(false);
  const [manualMealType, setManualMealType] = useState<"breakfast" | "lunch" | "dinner">("lunch");
  const [manualItemsText, setManualItemsText] = useState("");
  const [manualPrice, setManualPrice] = useState("100");
  const [manualCutOff, setManualCutOff] = useState("12");
  const [manualMaxSkips, setManualMaxSkips] = useState("4");
  const [manualSaving, setManualSaving] = useState(false);

  const [cookSkips, setCookSkips] = useState<CookSkipOverview | null>(null);

  // Meal plan modal
  const [planModal, setPlanModal] = useState(false);
  const [planType, setPlanType] = useState<"single" | "weekly" | "monthly">("monthly");
  const [planMealsPerDay, setPlanMealsPerDay] = useState("2");
  const [planPrice, setPlanPrice] = useState("3200");
  const [planSaving, setPlanSaving] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, menuRes, ordRes, earnRes, skipRes] = await Promise.all([
        apiGet<{ profile?: CookProfile } | CookProfile>("/cooks/me").catch(() => null),
        apiGet<{ items?: MenuItem[] } | MenuItem[]>("/menu/mine").catch(() => []),
        apiGet<PaginatedResponse<MealRequest>>(`/meal-requests?page=${orderPage}&limit=6`).catch(
          () => null
        ),
        apiGet<EarningsData>("/cook/earnings").catch(() => null),
        apiGet<CookSkipOverview>("/skips/cook/today").catch(() => null),
      ]);
      setCookSkips(skipRes);

      const prof =
        meRes && "profile" in meRes ? meRes.profile || null : (meRes as CookProfile | null);
      setCookProfile(prof);
      if (prof) {
        setKitchenName(prof.kitchenName || "");
        setCuisineText((prof.cuisine || []).join(", "));
        setAreaServedText((prof.areaServed || []).join(", "));
        setVegType(prof.vegType || "veg");
        setDeliveryOrPickup(prof.deliveryOrPickup || "both");
      }

      setMenuItems(Array.isArray(menuRes) ? menuRes : menuRes.items || []);
      setOrders(ordRes);
      setEarnings(earnRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load cook workspace.");
    } finally {
      setLoading(false);
    }
  }, [orderPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await apiPost("/cooks/profile", {
        kitchenName: kitchenName.trim(),
        cuisine: cuisineText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        areaServed: areaServedText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        vegType,
        deliveryOrPickup,
      });
      setToast({ type: "success", text: "Cook profile saved." });
      setProfileModal(false);
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save cook profile.",
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const processAudioBlob = async (blob: Blob, filename = "voice-menu.webm") => {
    setVoiceProcessing(true);
    try {
      const fd = new FormData();
      fd.append("audio", blob, filename);
      fd.append("clientHour", String(new Date().getHours()));
      const res = await apiUpload<{
        draft?: { mealType?: "breakfast" | "lunch" | "dinner"; items?: string[]; price?: number };
        transcript?: string;
        mealType?: "breakfast" | "lunch" | "dinner";
        items?: string[];
        price?: number;
      }>("/menu/voice", fd);

      const d = res.draft || res;
      setDraftMealType(d.mealType || "lunch");
      setDraftItems((d.items || []).map((s) => String(s).trim()).filter(Boolean));
      setNewDraftDish("");
      setDraftPrice(String(d.price || 100));
      setDraftTranscript(res.transcript || "");
      setDraftModal(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? `${err.message} You can add your menu manually below.`
          : "Voice recognition failed. Please use manual entry.";
      setMenuError(msg);
      setToast({ type: "error", text: msg });
      setMenuModal(true);
    } finally {
      setVoiceProcessing(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        processAudioBlob(blob, "recording.webm");
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setToast({
        type: "error",
        text: "Microphone access denied. You can upload an audio file or add manually.",
      });
    }
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processAudioBlob(file, file.name);
    e.target.value = "";
  };

  const handleConfirmDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedItems = draftItems.map((s) => s.trim()).filter(Boolean);
    if (cleanedItems.length === 0) {
      setToast({ type: "error", text: "Please keep or add at least one dish before publishing." });
      return;
    }
    setDraftSaving(true);
    try {
      await apiPost("/menu/voice/confirm", {
        mealType: draftMealType,
        items: cleanedItems,
        price: Number(draftPrice),
      });
      setToast({ type: "success", text: "Voice menu published!" });
      setDraftModal(false);
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not publish menu.",
      });
    } finally {
      setDraftSaving(false);
    }
  };

  const handleRemovePublishedDish = async (item: MenuItem, dishIdx: number) => {
    const id = item.id || item._id || "";
    const nextItems = item.items.filter((_, idx) => idx !== dishIdx);
    if (nextItems.length === 0) {
      setToast({ type: "error", text: "At least one dish must remain. You can pause the menu instead." });
      return;
    }
    try {
      await apiPatch(`/menu/${id}`, { items: nextItems });
      setToast({ type: "success", text: "Dish removed from menu." });
      loadData();
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Could not remove dish." });
    }
  };

  const handleManualMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setMenuError(null);
    setManualSaving(true);
    try {
      await apiPost("/menu", {
        mealType: manualMealType,
        items: manualItemsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        price: Number(manualPrice),
        cutOffHoursBefore: Number(manualCutOff),
        maxSkipsPerMonth: Number(manualMaxSkips),
      });
      setToast({ type: "success", text: "Menu item added!" });
      setMenuModal(false);
      setManualItemsText("");
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not add menu item.";
      setMenuError(msg);
      setToast({ type: "error", text: msg });
    } finally {
      setManualSaving(false);
    }
  };

  const handleAddMealPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanError(null);
    setPlanSaving(true);
    try {
      await apiPost<MealPlan>("/meal-plans", {
        type: planType,
        mealsPerDay: Number(planMealsPerDay),
        price: Number(planPrice),
      });
      setToast({ type: "success", text: "Meal plan created!" });
      setPlanModal(false);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not create meal plan.";
      setPlanError(msg);
      setToast({ type: "error", text: msg });
    } finally {
      setPlanSaving(false);
    }
  };

  const handleToggleMenuAvailability = async (item: MenuItem) => {
    const id = item.id || item._id || "";
    try {
      await apiPatch(`/menu/${id}`, { available: !item.available });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update menu.",
      });
    }
  };

  const handleOrderStatus = async (
    orderId: string,
    status: "accepted" | "preparing" | "completed" | "rejected"
  ) => {
    try {
      await apiPatch(`/meal-requests/${orderId}`, { status });
      setToast({ type: "success", text: `Order marked as ${status}.` });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update order.",
      });
    }
  };

  if (loading && !orders) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadData} />;
  }

  const orderItems = orders?.items || [];

  return (
    <div className="space-y-6">
      {/* Earnings & Summary */}
      {section === "overview" && (
        <>
          <ProviderPayoutBanner />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile
              label="Completed Orders"
              value={earnings?.completedOrders ?? 0}
              icon={<CheckCircle2 className="w-5 h-5" />}
            />
            <StatTile
              label="Total Earnings"
              value={formatRupees(earnings?.totalEarnings ?? 0)}
              icon={<IndianRupee className="w-5 h-5" />}
            />
            <StatTile
              label="Kitchen Status"
              value={cookProfile ? cookProfile.status || "Pending" : "Setup needed"}
              icon={<ChefHat className="w-5 h-5" />}
            />
          </div>

          {/* Today & Tomorrow Skipped Meals Summary */}
          {cookSkips && (
        <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#1B263B]">
                Today&apos;s Kitchen Prep &amp; Skipped Meals
              </h2>
              <p className="text-xs text-[#647084]">
                Live counts from accepted meal subscriptions ({cookSkips.today.date}).
              </p>
            </div>
            <span className="rounded-full bg-[#FFFDF8] border border-[#EAE3D5] px-3 py-1 text-xs font-semibold text-[#1B263B]">
              Tomorrow ({cookSkips.tomorrow.date}): {cookSkips.tomorrow.totalSkipped} skipped
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8]/60 p-3.5">
              <span className="text-xs text-[#647084]">Today&apos;s Scheduled Meals</span>
              <p className="mt-0.5 text-xl font-bold text-[#1B263B] tabular-nums">
                {cookSkips.today.totalScheduled}
              </p>
            </div>
            <div className="rounded-xl border border-[#EAE3D5] bg-[#FDF4E4]/60 p-3.5">
              <span className="text-xs text-[#9A6212]">Total Skipped Today</span>
              <p className="mt-0.5 text-xl font-bold text-[#9A6212] tabular-nums">
                {cookSkips.today.totalSkipped}
              </p>
            </div>
            <div className="rounded-xl border border-[#EAE3D5] bg-[#E6F4EC]/60 p-3.5">
              <span className="text-xs text-[#287A4B]">Remaining to Prepare</span>
              <p className="mt-0.5 text-xl font-bold text-[#287A4B] tabular-nums">
                {cookSkips.today.remainingToPrepare}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {(["breakfast", "lunch", "dinner"] as const).map((mt) => {
              const row = cookSkips.today.breakdown[mt];
              const tom = cookSkips.tomorrow.breakdown[mt];
              return (
                <div
                  key={mt}
                  className="rounded-xl border border-[#EAE3D5] p-3 flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold uppercase tracking-wider text-[#1B263B]">
                      {mt}
                    </span>
                    <p className="mt-0.5 text-[#647084]">
                      Scheduled {row.scheduled} · Skipped {row.skipped}
                    </p>
                    <p className="text-[11px] text-[#647084]">
                      Tomorrow skipped: {tom.skipped}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#1B263B] px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                    Prep {row.remaining}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Simple Cook Kitchen Card + Voice-to-Food */}
      <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1B263B]">
              {cookProfile ? cookProfile.kitchenName : "Set up your Home Kitchen"}
            </h2>
            <p className="text-xs text-[#647084]">
              Speak your daily menu in Hindi, Marathi, or English — we create a draft for you to confirm.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setProfileModal(true)}
          >
            {cookProfile ? "Edit Kitchen Profile" : "Create Kitchen Profile"}
          </Button>
        </div>

        <div className="rounded-2xl bg-[#FFFDF8] border border-[#EAE3D5] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <p className="text-sm font-bold text-[#1B263B] inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#F59E0B]" />
              Voice-to-Food Menu (Hindi · Marathi · English)
            </p>
            <p className="text-xs text-[#647084]">
              Try saying: “Aaj lunch mein dal, chawal, roti aur sabzi hai. 100 rupaye.”
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              variant={recording ? "danger" : "primary"}
              size="md"
              loading={voiceProcessing}
              onClick={toggleRecording}
            >
              {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {recording ? "Stop & Process" : "Record Voice Menu"}
            </Button>

            <label className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white border border-[#EAE3D5] hover:border-[#1B263B] text-xs font-semibold text-[#1B263B] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Upload Audio
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleAudioFileUpload}
              />
            </label>

            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setMenuModal(true)}
            >
              <Plus className="w-4 h-4" />
              Add Manually
            </Button>
          </div>
        </div>

        {/* Today's Menu Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1B263B]">My Menu Items</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPlanModal(true)}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Monthly Plan
            </Button>
          </div>

          {menuItems.length === 0 ? (
            <EmptyState
              title="No menu items yet"
              description="Record a quick voice note or add a meal manually."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {menuItems.map((item) => {
                const id = item.id || item._id || "";
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-[#EAE3D5] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#1B263B]">
                          {item.mealType}
                        </span>
                        {item.createdBy === "voice" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F59E0B]/25 text-[#1B263B]">
                            Voice Drafted
                          </span>
                        )}
                      </div>
                      <ul className="mt-1.5 space-y-1">
                        {item.items.map((dish, dishIdx) => (
                          <li
                            key={`${id}-dish-${dishIdx}`}
                            className="flex items-center gap-2 text-sm font-medium text-[#1B263B]"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B] shrink-0" />
                            <span className="flex-1">{dish}</span>
                            {item.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemovePublishedDish(item, dishIdx)}
                                title={`Remove ${dish}`}
                                aria-label={`Remove ${dish}`}
                                className="rounded-md p-1 text-[#647084] hover:bg-[#FEF2F2] hover:text-[#D32F2F] transition-colors cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-[#647084] mt-0.5">
                        {formatRupees(item.price)}
                      </p>
                    </div>
                    <Button
                      variant={item.available ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => handleToggleMenuAvailability(item)}
                    >
                      {item.available ? "Available" : "Paused"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
        </>
      )}

      {/* Incoming Meal Orders */}
      {section === "orders" && (
      <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1B263B]">Meal Requests &amp; Orders</h2>
        {orderItems.length === 0 ? (
          <EmptyState
            title="No meal requests yet"
            description="When tenants order a tiffin or subscribe to a monthly plan, orders appear here."
          />
        ) : (
          <div className="space-y-3">
            {orderItems.map((ord) => (
              <div
                key={ord.id}
                className="rounded-xl border border-[#EAE3D5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#1B263B]">
                      {ord.tenant?.name || "Tenant"}
                    </span>
                    <StatusBadge status={ord.status} />
                  </div>
                  <p className="text-xs text-[#647084]">
                    {ord.mealPlan
                      ? `${ord.mealPlan.type} plan · ${ord.mealPlan.mealsPerDay} meals/day · ${formatRupees(ord.mealPlan.price)}`
                      : ord.menuItem
                        ? `${ord.menuItem.mealType}: ${ord.menuItem.items.join(", ")} · ${formatRupees(ord.menuItem.price)}`
                        : "Meal order"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ord.status === "pending" && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOrderStatus(ord.id, "accepted")}
                      >
                        Accept
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleOrderStatus(ord.id, "rejected")}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                  {ord.status === "accepted" && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOrderStatus(ord.id, "preparing")}
                    >
                      Mark Preparing
                    </Button>
                  )}
                  {ord.status === "preparing" && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOrderStatus(ord.id, "completed")}
                    >
                      Mark Completed
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {orders && (
          <Pagination
            page={orders.pagination.page}
            totalPages={orders.pagination.totalPages}
            onPageChange={setOrderPage}
          />
        )}
      </section>
      )}

      {/* Incoming Payouts & Receipts */}
      {section === "payments" && (
        <div className="space-y-6">
          <ProviderPayoutSection />
          <TransactionsSection
            title="Meal Payments & Admin Payouts"
            subtitle="Meal order payments are collected by Admin via Razorpay and released to your kitchen."
          />
        </div>
      )}

      {/* Cook Profile Modal */}
      <Modal
        open={profileModal}
        onClose={() => setProfileModal(false)}
        title="Kitchen Profile"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <FloatingInput
            label="Kitchen name (e.g. Sunita's Home Kitchen)"
            value={kitchenName}
            onChange={(e) => setKitchenName(e.target.value)}
            required
          />
          <FloatingInput
            label="Cuisines (comma separated)"
            value={cuisineText}
            onChange={(e) => setCuisineText(e.target.value)}
            required
          />
          <FloatingInput
            label="Areas served (comma separated)"
            value={areaServedText}
            onChange={(e) => setAreaServedText(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FloatingSelect
              label="Food type"
              value={vegType}
              onChange={(e) =>
                setVegType(e.target.value as "veg" | "nonveg" | "jain" | "both")
              }
            >
              <option value="veg">Pure Veg</option>
              <option value="jain">Jain</option>
              <option value="nonveg">Non-Veg</option>
              <option value="both">Veg &amp; Non-Veg</option>
            </FloatingSelect>
            <FloatingSelect
              label="Delivery / Pickup"
              value={deliveryOrPickup}
              onChange={(e) =>
                setDeliveryOrPickup(
                  e.target.value as "delivery" | "pickup" | "both"
                )
              }
            >
              <option value="both">Delivery &amp; Pickup</option>
              <option value="delivery">Delivery only</option>
              <option value="pickup">Pickup only</option>
            </FloatingSelect>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setProfileModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={profileSaving}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>

      {/* Voice Draft Confirmation Modal */}
      <Modal
        open={draftModal}
        onClose={() => setDraftModal(false)}
        title="Review Voice Menu Draft"
      >
        <form onSubmit={handleConfirmDraft} className="space-y-4">
          {draftTranscript && (
            <div className="rounded-xl bg-[#FFFDF8] border border-[#EAE3D5] p-3 text-xs text-[#647084]">
              <span className="font-semibold text-[#1B263B]">Heard: </span>“
              {draftTranscript}”
            </div>
          )}
          <FloatingSelect
            label="Meal type"
            value={draftMealType}
            onChange={(e) =>
              setDraftMealType(e.target.value as "breakfast" | "lunch" | "dinner")
            }
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
          </FloatingSelect>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#647084]">
                Dishes ({draftItems.length})
              </span>
            </div>

            {draftItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#EAE3D5] bg-[#FFFDF8] p-3 text-xs text-[#647084]">
                No dishes in draft yet. Add a dish below.
              </p>
            ) : (
              <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {draftItems.map((dish, idx) => (
                  <li
                    key={`draft-dish-${idx}`}
                    className="flex items-center gap-2 rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] px-3 py-2"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#F59E0B] shrink-0" />
                    <input
                      type="text"
                      value={dish}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftItems((prev) => prev.map((d, i) => (i === idx ? val : d)));
                      }}
                      aria-label={`Dish ${idx + 1}`}
                      className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#1B263B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${dish || "dish"}`}
                      title="Remove dish"
                      className="rounded-lg p-1.5 text-[#647084] hover:bg-[#FEF2F2] hover:text-[#D32F2F] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newDraftDish}
                onChange={(e) => setNewDraftDish(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newDraftDish.trim()) {
                    e.preventDefault();
                    setDraftItems((prev) => [...prev, newDraftDish.trim()]);
                    setNewDraftDish("");
                  }
                }}
                placeholder="Add another dish (e.g. 2 Tandoori Roti)"
                className="h-10 flex-1 rounded-xl border border-[#DDD4C3] bg-white px-3 text-sm text-[#1B263B] placeholder:text-[#647084]/70 focus:border-[#1B263B] focus:outline-none"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!newDraftDish.trim()) return;
                  setDraftItems((prev) => [...prev, newDraftDish.trim()]);
                  setNewDraftDish("");
                }}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </div>
          <FloatingInput
            label="Price (Rs)"
            type="number"
            value={draftPrice}
            onChange={(e) => setDraftPrice(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDraftModal(false)}>
              Discard
            </Button>
            <Button type="submit" variant="primary" loading={draftSaving}>
              Confirm &amp; Publish
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manual Menu Modal */}
      <Modal
        open={menuModal}
        onClose={() => {
          setMenuError(null);
          setMenuModal(false);
        }}
        title="Add Menu Item"
      >
        <form onSubmit={handleManualMenu} className="space-y-4">
          {(!cookProfile || menuError) && (
            <div className="rounded-xl border border-[#D32F2F]/35 bg-[#FEF2F2] p-3 text-xs text-[#D32F2F] space-y-2">
              <p className="font-medium">
                {menuError || "Please create your Kitchen Profile first before publishing menu items."}
              </p>
              {!cookProfile && (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setMenuModal(false);
                    setProfileModal(true);
                  }}
                >
                  Create Kitchen Profile Now
                </Button>
              )}
            </div>
          )}
          <FloatingSelect
            label="Meal type"
            value={manualMealType}
            onChange={(e) =>
              setManualMealType(e.target.value as "breakfast" | "lunch" | "dinner")
            }
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
          </FloatingSelect>
          <FloatingInput
            label="Dishes (e.g. Dal, Rice, 4 Roti, Sabzi)"
            value={manualItemsText}
            onChange={(e) => setManualItemsText(e.target.value)}
            required
          />
          <FloatingInput
            label="Price (Rs)"
            type="number"
            value={manualPrice}
            onChange={(e) => setManualPrice(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FloatingInput
              label="Cut-off hours before meal"
              type="number"
              min={0}
              max={72}
              value={manualCutOff}
              onChange={(e) => setManualCutOff(e.target.value)}
            />
            <FloatingInput
              label="Max skips / month"
              type="number"
              min={0}
              max={31}
              value={manualMaxSkips}
              onChange={(e) => setManualMaxSkips(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMenuModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={manualSaving}>
              Publish Menu
            </Button>
          </div>
        </form>
      </Modal>

      {/* Meal Plan Modal */}
      <Modal
        open={planModal}
        onClose={() => {
          setPlanError(null);
          setPlanModal(false);
        }}
        title="Create Subscription Meal Plan"
      >
        <form onSubmit={handleAddMealPlan} className="space-y-4">
          {(!cookProfile || planError) && (
            <div className="rounded-xl border border-[#D32F2F]/35 bg-[#FEF2F2] p-3 text-xs text-[#D32F2F] space-y-2">
              <p className="font-medium">
                {planError || "Please create your Kitchen Profile first before saving a meal plan."}
              </p>
              {!cookProfile && (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setPlanModal(false);
                    setProfileModal(true);
                  }}
                >
                  Create Kitchen Profile Now
                </Button>
              )}
            </div>
          )}
          <FloatingSelect
            label="Plan duration"
            value={planType}
            onChange={(e) =>
              setPlanType(e.target.value as "single" | "weekly" | "monthly")
            }
          >
            <option value="monthly">Monthly Dabba Plan</option>
            <option value="weekly">Weekly Plan</option>
            <option value="single">Single Trial</option>
          </FloatingSelect>
          <FloatingInput
            label="Meals per day"
            type="number"
            min={1}
            max={3}
            value={planMealsPerDay}
            onChange={(e) => setPlanMealsPerDay(e.target.value)}
            required
          />
          <FloatingInput
            label="Plan price (Rs)"
            type="number"
            value={planPrice}
            onChange={(e) => setPlanPrice(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPlanModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={planSaving}>
              Save Plan
            </Button>
          </div>
        </form>
      </Modal>

      {toast && (
        <Toast
          message={toast.text}
          onDone={() => setToast(null)}
        />
      )}
    </div>
  );
}
