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
  Languages,
  Camera,
  Clock,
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

const COOK_I18N: Record<"en" | "hi" | "ur", Record<string, string>> = {
  en: {
    completedOrders: "Completed Orders",
    totalEarnings: "Total Earnings",
    kitchenStatus: "Kitchen Status",
    setupKitchen: "Set up your Home Kitchen",
    editProfile: "Edit Kitchen Profile",
    createProfile: "Create Kitchen Profile",
    voiceHint: "Speak your daily menu in Hindi, Marathi, or English — we create a draft for you to confirm.",
    voiceTitle: "Voice-to-Food Menu (Hindi · Marathi · English)",
    recordVoice: "Record Voice Menu",
    stopProcess: "Stop & Process",
    uploadAudio: "Upload Audio",
    addManually: "Add Manually",
    breakfast: "Breakfast",
    lunch: "Lunch",
    dinner: "Dinner",
    myMenuItems: "My Menu Items",
    mealRequests: "Meal Requests & Orders",
    noRequests: "No meal requests yet",
    noRequestsDesc: "When tenants order a tiffin or subscribe to a monthly plan, orders appear here.",
    showDetails: "Show Details",
    accept: "Accept",
    reject: "Reject",
    markPreparing: "Mark Preparing",
    markCompleted: "Mark Completed",
    available: "Available",
    unavailable: "Unavailable",
  },
  hi: {
    completedOrders: "पूर्ण ऑर्डर",
    totalEarnings: "कुल कमाई",
    kitchenStatus: "किचन स्थिति",
    setupKitchen: "अपना होम किचन सेट करें",
    editProfile: "किचन प्रोफ़ाइल संपादित करें",
    createProfile: "किचन प्रोफ़ाइल बनाएं",
    voiceHint: "अपना दैनिक मेनू हिंदी, मराठी या अंग्रेजी में बोलें — हम आपके लिए ड्राफ्ट तैयार करेंगे।",
    voiceTitle: "वॉइस-टू-फ़ूड मेनू (हिंदी · मराठी · अंग्रेजी)",
    recordVoice: "वॉइस मेनू रिकॉर्ड करें",
    stopProcess: "रोकें और प्रोसेस करें",
    uploadAudio: "ऑडियो अपलोड करें",
    addManually: "मैन्युअल जोड़ें",
    breakfast: "नाश्ता",
    lunch: "दोपहर का खाना",
    dinner: "रात का खाना",
    myMenuItems: "मेरे मेनू आइटम",
    mealRequests: "भोजन अनुरोध और ऑर्डर",
    noRequests: "अभी कोई भोजन अनुरोध नहीं है",
    noRequestsDesc: "जब किरायेदार टिफिन ऑर्डर करते हैं या मासिक प्लान लेते हैं, तो ऑर्डर यहाँ दिखते हैं।",
    showDetails: "विवरण देखें",
    accept: "स्वीकार करें",
    reject: "अस्वीकार करें",
    markPreparing: "तैयार हो रहा है",
    markCompleted: "पूर्ण चिह्नित करें",
    available: "उपलब्ध",
    unavailable: "अनुपलब्ध",
  },
  ur: {
    completedOrders: "مکمل آرڈرز",
    totalEarnings: "کل آمدنی",
    kitchenStatus: "کچن کی حیثیت",
    setupKitchen: "اپنا ہوم کچن سیٹ کریں",
    editProfile: "کچن پروفائل میں ترمیم کریں",
    createProfile: "کچن پروفائل بنائیں",
    voiceHint: "اپنا روزانہ کا مینو ہندی، مراٹھی یا انگریزی میں بولیں — ہم آپ کے لیے ڈرافٹ بنائیں گے۔",
    voiceTitle: "وائس ٹو فوڈ مینو (ہندی · مراٹھی · انگریزی)",
    recordVoice: "وائس مینو ریکارڈ کریں",
    stopProcess: "روکیں اور پروسیس کریں",
    uploadAudio: "آڈیو اپ لوڈ کریں",
    addManually: "دستی شامل کریں",
    breakfast: "ناشتہ",
    lunch: "دوپہر کا کھانا",
    dinner: "رات کا کھانا",
    myMenuItems: "میرے مینو آئٹمز",
    mealRequests: "کھانے کی درخواستیں اور آرڈرز",
    noRequests: "ابھی تک کوئی کھانے کی درخواست نہیں",
    noRequestsDesc: "جب کرایہ دار ٹفن آرڈر کرتے ہیں یا ماہانہ پلان لیتے ہیں تو آرڈر یہاں نظر آتے ہیں۔",
    showDetails: "تفصیلات دیکھیں",
    accept: "قبول کریں",
    reject: "مسترد کریں",
    markPreparing: "تیاری جاری ہے",
    markCompleted: "مکمل نشان زد کریں",
    available: "دستیاب",
    unavailable: "دستیاب نہیں",
  },
};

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
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [breakfastTiming, setBreakfastTiming] = useState("Cook 7:00 AM · Serve 8:30 AM");
  const [lunchTiming, setLunchTiming] = useState("Cook 11:00 AM · Serve 1:00 PM");
  const [dinnerTiming, setDinnerTiming] = useState("Cook 6:30 PM · Serve 8:30 PM");
  const [profileSaving, setProfileSaving] = useState(false);

  // Full-page language translation state
  const [lang, setLang] = useState<"en" | "hi" | "ur">("en");
  const [translatedDishes, setTranslatedDishes] = useState<Record<string, string[]>>({});
  const [translating, setTranslating] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  // Voice recording & draft state
  const [recording, setRecording] = useState(false);
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const [draftModal, setDraftModal] = useState(false);
  const [draftMealType, setDraftMealType] = useState<"breakfast" | "lunch" | "dinner">("lunch");
  const [draftDishes, setDraftDishes] = useState<
    { name: string; price: string; available: boolean }[]
  >([]);
  const [newDraftDish, setNewDraftDish] = useState("");
  const [newDraftPrice, setNewDraftPrice] = useState("100");
  const [draftTranscript, setDraftTranscript] = useState("");
  const [draftSaving, setDraftSaving] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState("");
  const [activeMealTab, setActiveMealTab] = useState<"breakfast" | "lunch" | "dinner">("lunch");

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
  const [detailOrder, setDetailOrder] = useState<MealRequest | null>(null);

  const loadData = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) {
      setLoading(true);
      setError(null);
    }
    try {
      let reqErr: string | null = null;
      const [meRes, menuRes, ordRes, earnRes, skipRes] = await Promise.all([
        apiGet<{ profile?: CookProfile } | CookProfile>("/cooks/me").catch(() => null),
        apiGet<{ items?: MenuItem[] } | MenuItem[]>("/menu/mine").catch(() => []),
        apiGet<PaginatedResponse<MealRequest>>(`/meal-requests?page=${orderPage}&limit=6`).catch(
          (err) => {
            reqErr = err instanceof Error ? err.message : "Could not load meal requests.";
            return null;
          }
        ),
        apiGet<EarningsData>("/cook/earnings").catch(() => null),
        apiGet<CookSkipOverview>("/skips/cook/today").catch(() => null),
      ]);
      setOrdersError(reqErr);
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
        setPhotos(Array.isArray(prof.photos) ? prof.photos : []);
        const slots = Array.isArray(prof.timeSlots) ? prof.timeSlots : [];
        const bSlot = slots.find((s) => s.toLowerCase().startsWith("breakfast:"));
        const lSlot = slots.find((s) => s.toLowerCase().startsWith("lunch:"));
        const dSlot = slots.find((s) => s.toLowerCase().startsWith("dinner:"));
        if (bSlot) setBreakfastTiming(bSlot.replace(/^breakfast:\s*/i, ""));
        if (lSlot) setLunchTiming(lSlot.replace(/^lunch:\s*/i, ""));
        if (dSlot) setDinnerTiming(dSlot.replace(/^dinner:\s*/i, ""));
      }

      setMenuItems(Array.isArray(menuRes) ? menuRes : menuRes.items || []);
      setOrders(ordRes);
      setEarnings(earnRes);
    } catch (err) {
      if (!opts?.silent) {
        setError(err instanceof Error ? err.message : "Could not load cook workspace.");
      }
    } finally {
      if (!opts?.silent) {
        setLoading(false);
      }
    }
  }, [orderPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time polling for incoming meal requests & updates
  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === "visible") {
        void loadData({ silent: true });
      }
    };
    const interval = window.setInterval(sync, 8000);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [loadData]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    if (photos.length + files.length > 10) {
      setToast({ type: "error", text: "You can upload up to 10 food & kitchen photos." });
      return;
    }
    setPhotoUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) {
          throw new Error("Only image files (JPG, PNG, WebP) are allowed.");
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error("Each photo must be under 5 MB.");
        }
        const fd = new FormData();
        fd.append("file", file);
        const res = await apiUpload<{ url?: string; secure_url?: string }>("/upload", fd);
        const url = res.url || res.secure_url;
        if (url) uploaded.push(url);
      }
      if (uploaded.length) {
        setPhotos((prev) => [...prev, ...uploaded].slice(0, 10));
        setToast({ type: "success", text: `${uploaded.length} photo(s) uploaded. Save profile to publish.` });
      }
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not upload photo.",
      });
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleTranslateWorkspace = async (target: "en" | "hi" | "ur") => {
    setLang(target);
    if (target === "en" || menuItems.length === 0) return;
    setTranslating(true);
    try {
      const entries = await Promise.all(
        menuItems.map(async (item) => {
          const itemId = item.id || item._id || "";
          try {
            const res = await apiPost<{ items?: string[] }>("/menu/translate", {
              items: item.items,
              target,
            });
            return [itemId, res.items || item.items] as const;
          } catch {
            return [itemId, item.items] as const;
          }
        })
      );
      setTranslatedDishes(Object.fromEntries(entries));
    } finally {
      setTranslating(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const timeSlots = [
        breakfastTiming.trim() ? `Breakfast: ${breakfastTiming.trim()}`.slice(0, 60) : "",
        lunchTiming.trim() ? `Lunch: ${lunchTiming.trim()}`.slice(0, 60) : "",
        dinnerTiming.trim() ? `Dinner: ${dinnerTiming.trim()}`.slice(0, 60) : "",
      ].filter(Boolean);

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
        photos,
        timeSlots,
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
      const defaultPrice = String(d.price || 100);
      setDraftMealType(d.mealType || "lunch");
      setDraftDishes(
        (d.items || [])
          .map((s) => String(s).trim())
          .filter(Boolean)
          .map((name) => ({ name, price: defaultPrice, available: true })),
      );
      setNewDraftDish("");
      setNewDraftPrice(defaultPrice);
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
    const validDishes = draftDishes
      .map((d) => ({ ...d, name: d.name.trim(), priceNum: Number(d.price) }))
      .filter((d) => d.name.length > 0);
    if (validDishes.length === 0) {
      setToast({ type: "error", text: "Please keep or add at least one dish before publishing." });
      return;
    }
    if (validDishes.some((d) => !Number.isFinite(d.priceNum) || d.priceNum <= 0)) {
      setToast({ type: "error", text: "Please enter a valid custom price (> ₹0) for every dish." });
      return;
    }
    setDraftSaving(true);
    try {
      await Promise.all(
        validDishes.map((d) =>
          apiPost("/menu/voice/confirm", {
            mealType: draftMealType,
            items: [d.name],
            price: d.priceNum,
            available: d.available,
          }),
        ),
      );
      setToast({ type: "success", text: `${validDishes.length} dish(es) published to ${draftMealType}!` });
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

  const handleSaveDishPrice = async (item: MenuItem, dishIdx = 0) => {
    const id = item.id || item._id || "";
    const nextPrice = Number(editingPriceValue);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      setToast({ type: "error", text: "Enter a valid price greater than ₹0." });
      return;
    }
    try {
      if (item.items.length > 1) {
        const targetDish = item.items[dishIdx];
        const remaining = item.items.filter((_, idx) => idx !== dishIdx);
        await apiPost("/menu", {
          mealType: item.mealType,
          items: [targetDish],
          price: nextPrice,
          available: item.available,
        });
        await apiPatch(`/menu/${id}`, { items: remaining });
      } else {
        await apiPatch(`/menu/${id}`, { price: nextPrice });
      }
      setEditingPriceId(null);
      setToast({ type: "success", text: "Dish price updated." });
      loadData();
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Could not update price." });
    }
  };

  const handleSetDishAvailability = async (
    item: MenuItem,
    dishIdx: number,
    nextAvailable: boolean,
  ) => {
    if (item.available === nextAvailable) return;
    const id = item.id || item._id || "";
    try {
      if (item.items.length > 1) {
        const targetDish = item.items[dishIdx];
        const remaining = item.items.filter((_, idx) => idx !== dishIdx);
        await apiPost("/menu", {
          mealType: item.mealType,
          items: [targetDish],
          price: item.price,
          available: nextAvailable,
        });
        await apiPatch(`/menu/${id}`, { items: remaining });
      } else {
        await apiPatch(`/menu/${id}`, { available: nextAvailable });
      }
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update availability.",
      });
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
  const t = COOK_I18N[lang];

  return (
    <div className="space-y-6" dir={lang === "ur" ? "rtl" : "ltr"}>
      {/* Page-wide Language Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE3D5] bg-white px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#647084]">
          <Languages className="h-4 w-4 text-[#1B263B]" />
          <span>Translate Cook Panel &amp; Menu:</span>
          {translating && <span className="text-[11px] font-semibold text-[#9A6212]">Translating…</span>}
        </div>
        <div className="inline-flex rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-0.5">
          {(
            [
              { code: "en", label: "English" },
              { code: "hi", label: "हिन्दी" },
              { code: "ur", label: "اردو" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => void handleTranslateWorkspace(opt.code)}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                lang === opt.code
                  ? "bg-[#1B263B] text-white"
                  : "text-[#647084] hover:text-[#1B263B]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Earnings & Summary */}
      {section === "overview" && (
        <>
          <ProviderPayoutBanner />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile
              label={t.completedOrders}
              value={earnings?.completedOrders ?? 0}
              icon={<CheckCircle2 className="w-5 h-5" />}
            />
            <StatTile
              label={t.totalEarnings}
              value={formatRupees(earnings?.totalEarnings ?? 0)}
              icon={<IndianRupee className="w-5 h-5" />}
            />
            <StatTile
              label={t.kitchenStatus}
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
              {cookProfile ? cookProfile.kitchenName : t.setupKitchen}
            </h2>
            <p className="text-xs text-[#647084]">
              {t.voiceHint}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setProfileModal(true)}
          >
            {cookProfile ? t.editProfile : t.createProfile}
          </Button>
        </div>

        <div className="rounded-2xl bg-[#FFFDF8] border border-[#EAE3D5] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <p className="text-sm font-bold text-[#1B263B] inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#F59E0B]" />
              {t.voiceTitle}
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
              {recording ? t.stopProcess : t.recordVoice}
            </Button>

            <label className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white border border-[#EAE3D5] hover:border-[#1B263B] text-xs font-semibold text-[#1B263B] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {t.uploadAudio}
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
              {t.addManually}
            </Button>
          </div>
        </div>

        {/* Today's Menu Items */}
        <div className="space-y-4">
          {/* 3 Meal Type Filter Buttons Above My Menu Items */}
          <div className="flex justify-center">
            <div className="inline-flex rounded-2xl border border-[#EAE3D5] bg-[#FFFDF8] p-1.5 shadow-2xs">
              {(["breakfast", "lunch", "dinner"] as const).map((tabKey) => {
                const count = menuItems
                  .filter((m) => m.mealType === tabKey)
                  .reduce((acc, m) => acc + (m.items?.length || 0), 0);
                const active = activeMealTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setActiveMealTab(tabKey)}
                    className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold capitalize transition-all cursor-pointer ${
                      active
                        ? "bg-[#1B263B] text-white shadow-xs"
                        : "text-[#647084] hover:text-[#1B263B]"
                    }`}
                  >
                    {tabKey}
                    <span
                      className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? "bg-[#F59E0B] text-[#1B263B]" : "bg-[#EAE3D5] text-[#1B263B]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-2xl items-center justify-between">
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

          {(() => {
            const group = menuItems.filter((m) => m.mealType === activeMealTab);
            const rows = group.flatMap((item) =>
              (item.items || []).map((dish, dishIdx) => ({
                rowKey: `${item.id || item._id || activeMealTab}-${dishIdx}`,
                item,
                dish,
                dishIdx,
              })),
            );
            return (
              <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[#EAE3D5] bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#EAE3D5] bg-[#FFFDF8] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B263B]">
                      {activeMealTab}
                    </span>
                    <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#1B263B]">
                      {rows.length} {rows.length === 1 ? "dish" : "dishes"}
                    </span>
                  </div>
                </div>

                {rows.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm font-semibold text-[#1B263B]">
                      No {activeMealTab} dishes added yet
                    </p>
                    <p className="mt-1 text-xs text-[#647084]">
                      Record a voice note or click Add Manually to publish {activeMealTab} items.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#EAE3D5]/75">
                    {rows.map(({ rowKey, item, dish, dishIdx }) => {
                      const isEditingPrice = editingPriceId === rowKey;
                      return (
                        <li
                          key={rowKey}
                          className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-5 py-3 hover:bg-[#FFFDF8]/70 transition-colors"
                        >
                          <div className="flex min-w-36 flex-1 items-center gap-2.5">
                            <span className="h-2 w-2 rounded-full bg-[#F59E0B] shrink-0" />
                            <span className="text-sm font-semibold text-[#1B263B] truncate">
                              {lang !== "en"
                                ? translatedDishes[item.id || item._id || ""]?.[dishIdx] || dish
                                : dish}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            {isEditingPrice ? (
                              <div className="flex items-center gap-1">
                                <span className="text-xs font-semibold text-[#647084]">₹</span>
                                <input
                                  type="number"
                                  min={1}
                                  value={editingPriceValue}
                                  onChange={(e) => setEditingPriceValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleSaveDishPrice(item, dishIdx);
                                    }
                                  }}
                                  className="h-7 w-18 rounded-lg border border-[#1B263B] bg-white px-2 text-xs font-semibold text-[#1B263B] focus:outline-none"
                                />
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => handleSaveDishPrice(item, dishIdx)}
                                >
                                  Save
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingPriceId(null)}
                                >
                                  ×
                                </Button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPriceId(rowKey);
                                  setEditingPriceValue(String(item.price || ""));
                                }}
                                title="Click to edit custom price"
                                className="h-7 rounded-lg border border-[#EAE3D5] bg-[#FFFDF8] px-3 text-xs font-bold text-[#1B263B] tabular-nums hover:border-[#1B263B] transition-colors cursor-pointer"
                              >
                                {formatRupees(item.price)}
                              </button>
                            )}

                            <div className="inline-flex rounded-lg border border-[#EAE3D5] bg-[#FFFDF8] p-0.5">
                              <button
                                type="button"
                                onClick={() => handleSetDishAvailability(item, dishIdx, true)}
                                className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                                  item.available
                                    ? "bg-[#15803D] text-white"
                                    : "text-[#647084] hover:text-[#1B263B]"
                                }`}
                              >
                                Available
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSetDishAvailability(item, dishIdx, false)}
                                className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                                  !item.available
                                    ? "bg-[#D32F2F] text-white"
                                    : "text-[#647084] hover:text-[#1B263B]"
                                }`}
                              >
                                Unavailable
                              </button>
                            </div>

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
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })()}
        </div>
      </section>
        </>
      )}

      {/* Incoming Meal Orders (shown on both Cook Overview & Orders tab) */}
      {(section === "orders" || section === "overview") && (
      <section className="bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#1B263B]">{t.mealRequests}</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#15803D] animate-pulse" />
              Live
            </span>
          </div>
          {orderItems.length > 0 && (
            <span className="text-xs font-medium text-[#647084]">
              {orders?.pagination?.total ?? orderItems.length} request(s)
            </span>
          )}
        </div>
        {ordersError ? (
          <ErrorState message={ordersError} onRetry={() => void loadData()} />
        ) : orderItems.length === 0 ? (
          <EmptyState
            title={t.noRequests}
            description={t.noRequestsDesc}
          />
        ) : (
          <div className="space-y-3">
            {orderItems.map((ord) => (
              <div
                key={ord.id}
                className="rounded-xl border border-[#EAE3D5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#1B263B]">
                      {ord.tenant?.name || "Tenant"}
                    </span>
                    {ord.tenant?.city && (
                      <span className="text-xs text-[#647084]">· {ord.tenant.city}</span>
                    )}
                    <StatusBadge status={ord.status} />
                  </div>
                  <p className="text-xs font-medium text-[#1B263B]">
                    {ord.mealPlan
                      ? `${ord.mealPlan.type} plan · ${ord.mealPlan.mealsPerDay} meals/day · ${formatRupees(ord.mealPlan.price)}`
                      : ord.menuItem
                        ? `${ord.menuItem.mealType}: ${ord.menuItem.items.join(", ")} · ${formatRupees(ord.menuItem.price)}`
                        : "Meal order"}
                  </p>
                  {ord.notes && (
                    <p className="text-xs text-[#647084] truncate">{ord.notes}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDetailOrder(ord)}
                  >
                    Show Details
                  </Button>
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

          {/* Meal Cooking & Serving Timings */}
          <div className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-3.5 space-y-3">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
              <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
              Meal Cooking &amp; Delivery Timings
            </p>
            <FloatingInput
              label="Breakfast timing (e.g. Cook 7:00 AM · Serve 8:30 AM)"
              value={breakfastTiming}
              onChange={(e) => setBreakfastTiming(e.target.value.slice(0, 48))}
            />
            <FloatingInput
              label="Lunch timing (e.g. Cook 11:00 AM · Serve 1:00 PM)"
              value={lunchTiming}
              onChange={(e) => setLunchTiming(e.target.value.slice(0, 52))}
            />
            <FloatingInput
              label="Dinner timing (e.g. Cook 6:30 PM · Serve 8:30 PM)"
              value={dinnerTiming}
              onChange={(e) => setDinnerTiming(e.target.value.slice(0, 51))}
            />
          </div>

          {/* Food & Kitchen Photos */}
          <div className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
                <Camera className="h-3.5 w-3.5 text-[#F59E0B]" />
                Food &amp; Kitchen Photos ({photos.length}/10)
              </p>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAE3D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B263B] hover:border-[#1B263B] cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {photoUploading ? "Uploading…" : "Add Photos"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={photoUploading}
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>
            {photos.length > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {photos.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative group aspect-square overflow-hidden rounded-lg border border-[#EAE3D5] bg-white">
                    <img src={url} alt={`Food ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove photo"
                      className="absolute right-1 top-1 rounded-full bg-[#1B263B]/80 p-1 text-white opacity-90 hover:bg-[#D32F2F] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#647084]">
                Upload real photos of your homemade dishes and kitchen so tenants can see what you cook.
              </p>
            )}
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
                Dishes ({draftDishes.length}) · Set custom price &amp; availability per dish
              </span>
            </div>

            {draftDishes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#EAE3D5] bg-[#FFFDF8] p-3 text-xs text-[#647084]">
                No dishes in draft yet. Add a dish below.
              </p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {draftDishes.map((dish, idx) => (
                  <li
                    key={`draft-dish-${idx}`}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] px-3 py-2"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#F59E0B] shrink-0" />
                    <input
                      type="text"
                      value={dish.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftDishes((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, name: val } : d)),
                        );
                      }}
                      aria-label={`Dish ${idx + 1}`}
                      className="min-w-28 flex-1 bg-transparent text-sm font-semibold text-[#1B263B] focus:outline-none"
                    />

                    <div className="flex items-center rounded-lg border border-[#DDD4C3] bg-white px-2 h-8">
                      <span className="text-xs font-semibold text-[#647084] mr-1">₹</span>
                      <input
                        type="number"
                        min={1}
                        value={dish.price}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftDishes((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, price: val } : d)),
                          );
                        }}
                        aria-label={`Price for ${dish.name || `dish ${idx + 1}`}`}
                        className="w-14 bg-transparent text-xs font-bold text-[#1B263B] focus:outline-none"
                      />
                    </div>

                    <div className="inline-flex rounded-lg border border-[#EAE3D5] bg-white p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setDraftDishes((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, available: true } : d)),
                          )
                        }
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          dish.available ? "bg-[#15803D] text-white" : "text-[#647084]"
                        }`}
                      >
                        Available
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftDishes((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, available: false } : d)),
                          )
                        }
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          !dish.available ? "bg-[#D32F2F] text-white" : "text-[#647084]"
                        }`}
                      >
                        Unavailable
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDraftDishes((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${dish.name || "dish"}`}
                      title="Remove dish"
                      className="rounded-lg p-1.5 text-[#647084] hover:bg-[#FEF2F2] hover:text-[#D32F2F] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                type="text"
                value={newDraftDish}
                onChange={(e) => setNewDraftDish(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newDraftDish.trim()) {
                    e.preventDefault();
                    setDraftDishes((prev) => [
                      ...prev,
                      { name: newDraftDish.trim(), price: newDraftPrice || "100", available: true },
                    ]);
                    setNewDraftDish("");
                  }
                }}
                placeholder="Add dish (e.g. 2 Roti)"
                className="h-10 min-w-36 flex-1 rounded-xl border border-[#DDD4C3] bg-white px-3 text-sm text-[#1B263B] placeholder:text-[#647084]/70 focus:border-[#1B263B] focus:outline-none"
              />
              <div className="flex items-center rounded-xl border border-[#DDD4C3] bg-white px-2.5 h-10">
                <span className="text-xs font-semibold text-[#647084] mr-1">₹</span>
                <input
                  type="number"
                  min={1}
                  value={newDraftPrice}
                  onChange={(e) => setNewDraftPrice(e.target.value)}
                  aria-label="New dish price"
                  className="w-16 bg-transparent text-sm font-semibold text-[#1B263B] focus:outline-none"
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!newDraftDish.trim()) return;
                  setDraftDishes((prev) => [
                    ...prev,
                    { name: newDraftDish.trim(), price: newDraftPrice || "100", available: true },
                  ]);
                  setNewDraftDish("");
                }}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </div>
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
      {/* Customer & Order Details Modal */}
      <Modal
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        title="Customer & Order Details"
      >
        {detailOrder && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#647084]">
                  Customer Info
                </span>
                <StatusBadge status={detailOrder.status} />
              </div>
              <p className="font-bold text-base text-[#1B263B]">
                {detailOrder.tenant?.name || "Tenant"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#647084]">
                <div>
                  <span className="font-semibold text-[#1B263B]">City: </span>
                  {detailOrder.tenant?.city || "—"}
                </div>
                <div>
                  <span className="font-semibold text-[#1B263B]">Account Phone: </span>
                  {detailOrder.tenant?.phone || "—"}
                </div>
                <div className="sm:col-span-2">
                  <span className="font-semibold text-[#1B263B]">Email: </span>
                  {detailOrder.tenant?.email || "—"}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#EAE3D5] bg-white p-4 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#647084]">
                Ordered Item / Plan
              </span>
              <p className="font-semibold text-[#1B263B]">
                {detailOrder.mealPlan
                  ? `${detailOrder.mealPlan.type} plan · ${detailOrder.mealPlan.mealsPerDay} meals/day · ${formatRupees(detailOrder.mealPlan.price)}`
                  : detailOrder.menuItem
                    ? `${detailOrder.menuItem.mealType}: ${detailOrder.menuItem.items.join(", ")} · ${formatRupees(detailOrder.menuItem.price)}`
                    : "Meal order"}
              </p>
              {detailOrder.notes && (
                <div className="mt-2 rounded-lg bg-[#FFFDF8] border border-[#EAE3D5] p-3 text-xs text-[#1B263B] whitespace-pre-wrap">
                  {detailOrder.notes}
                </div>
              )}
              {detailOrder.createdAt && (
                <p className="text-[11px] text-[#647084]">
                  Requested on {new Date(detailOrder.createdAt).toLocaleString("en-IN")}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {detailOrder.status === "pending" && (
                <>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      void handleOrderStatus(detailOrder.id, "rejected");
                      setDetailOrder(null);
                    }}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      void handleOrderStatus(detailOrder.id, "accepted");
                      setDetailOrder(null);
                    }}
                  >
                    Accept Order
                  </Button>
                </>
              )}
              <Button variant="secondary" size="sm" onClick={() => setDetailOrder(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
