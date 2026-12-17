import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  Languages,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Utensils,
  X,
} from "lucide-react";
import { apiGet, apiPost } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/common/Button";
import { FloatingInput, FloatingSelect, FloatingTextarea } from "@/components/common/FloatingField";
import { ErrorState, Skeleton, Toast } from "@/components/common/Feedback";
import { LogoLoader } from "@/components/common/LogoLoader";
import { Pagination } from "@/components/common/Pagination";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatRupees } from "@/utils/cost";
import type { CookProfile, MealPlan, MenuItem, Review } from "@/types";

interface CookDetailResponse extends CookProfile {
  menuItems?: MenuItem[];
  mealPlans?: MealPlan[];
  reviews?: Review[];
  reviewCount?: number;
}

const UI_TEXT = {
  en: {
    back: "Back to all cooks",
    timings: "Cooking & Serving Timings",
    menuTitle: "Today's Menu",
    live: "Live",
    all: "All",
    breakfast: "Breakfast",
    lunch: "Lunch",
    dinner: "Dinner",
    add: "Add",
    orderTitle: "Order Homemade Food",
    orderSub: "Enter your full delivery address & phone so the cook can reach you.",
    phone: "10-digit Mobile Number",
    house: "Flat / House / Room No.",
    street: "Building / Street / PG Name",
    landmark: "Area / Landmark",
    city: "City",
    pin: "6-digit PIN Code",
    notes: "Dietary or delivery note (optional)",
    placeOrder: "Place Meal Order",
    requestPlan: "Request Meal Plan",
    reviews: "Customer Reviews",
    noMenu: "No dishes posted for this meal slot yet.",
  },
  hi: {
    back: "सभी कुक देखें",
    timings: "खाना बनने और परोसने का समय",
    menuTitle: "आज का मेन्यू",
    live: "लाइव",
    all: "सभी",
    breakfast: "नाश्ता",
    lunch: "दोपहर का खाना",
    dinner: "रात का खाना",
    add: "जोड़ें",
    orderTitle: "घर का खाना ऑर्डर करें",
    orderSub: "पूरा पता और मोबाइल नंबर दर्ज करें ताकि कुक आपसे संपर्क कर सके।",
    phone: "10 अंकों का मोबाइल नंबर",
    house: "फ्लैट / मकान / कमरा नंबर",
    street: "बिल्डिंग / गली / पीजी का नाम",
    landmark: "इलाका / लैंडमार्क",
    city: "शहर",
    pin: "6 अंकों का पिन कोड",
    notes: "खास निर्देश (वैकल्पिक)",
    placeOrder: "ऑर्डर भेजें",
    requestPlan: "मील प्लान चुनें",
    reviews: "ग्राहक समीक्षाएं",
    noMenu: "इस समय के लिए अभी कोई डिश नहीं जोड़ी गई है।",
  },
  ur: {
    back: "تمام باورچی دیکھیں",
    timings: "کھانا پکنے اور پیش کرنے کا وقت",
    menuTitle: "آج کا مینو",
    live: "لائیو",
    all: "سب",
    breakfast: "ناشتہ",
    lunch: "دوپہر کا کھانا",
    dinner: "رات کا کھانا",
    add: "شامل کریں",
    orderTitle: "گھر کا کھانا آرڈر کریں",
    orderSub: "اپنا مکمل پتہ اور فون نمبر درج کریں تاکہ باورچی رابطہ کر سکے۔",
    phone: "10 ہندسوں کا موبائل نمبر",
    house: "فلیٹ / مکان / کمرہ نمبر",
    street: "عمارت / گلی / پی جی کا نام",
    landmark: "علاقہ / قریبی نشان",
    city: "شہر",
    pin: "6 ہندسوں کا پن کوڈ",
    notes: "کوئی خاص ہدایت (اختیاری)",
    placeOrder: "آرڈر بھیجیں",
    requestPlan: "میل پلان منتخب کریں",
    reviews: "صارفین کی آراء",
    noMenu: "اس وقت کے لیے ابھی کوئی ڈش شامل نہیں ہے۔",
  },
} as const;

const FALLBACK_FOOD_PHOTOS = [
  "/images/meals-today.jpg",
  "/images/meals-monthly.jpg",
];

export function CookDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [cook, setCook] = useState<CookDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const [lang, setLang] = useState<"en" | "hi" | "ur">("en");
  const [translatedMenus, setTranslatedMenus] = useState<Record<string, string[]>>({});
  const [translating, setTranslating] = useState(false);

  const [menuTab, setMenuTab] = useState<"all" | "breakfast" | "lunch" | "dinner">("all");
  const [menuPage, setMenuPage] = useState(1);
  const MENU_PAGE_SIZE = 6;

  // Tenant Food Cart & Full Delivery Address
  const [cart, setCart] = useState<Record<string, number>>({});
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [phone, setPhone] = useState(user?.phone || "");
  const [houseNo, setHouseNo] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState(user?.city || "");
  const [pinCode, setPinCode] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  const isTenant = user?.role === "tenant";
  const t = UI_TEXT[lang];

  const translateMenus = useCallback(
    async (detail: CookDetailResponse, targetLang: "en" | "hi" | "ur", showSpinner = true) => {
      if (targetLang === "en" || !detail.menuItems?.length) {
        setTranslatedMenus({});
        return;
      }
      if (showSpinner) setTranslating(true);
      try {
        const next: Record<string, string[]> = {};
        await Promise.all(
          detail.menuItems.map(async (m) => {
            const res = await apiPost<{ items: string[] }>("/menu/translate", {
              items: m.items || [],
              targetLang,
            });
            next[m.id] = res.items || m.items || [];
          }),
        );
        setTranslatedMenus(next);
      } catch {
        if (showSpinner) setToast("Could not translate dishes right now.");
      } finally {
        if (showSpinner) setTranslating(false);
      }
    },
    [],
  );

  const loadCook = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const data = await apiGet<CookDetailResponse>(`/cooks/${id}`);
        setCook(data);
        if (!selectedPlanId && data.mealPlans?.[0]) {
          setSelectedPlanId(data.mealPlans[0].id);
        }
        if (lang !== "en") {
          void translateMenus(data, lang, false);
        }
      } catch (err: unknown) {
        if (!silent) setError((err as Error).message || "Cook not found.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, lang, selectedPlanId, translateMenus],
  );

  useEffect(() => {
    void loadCook(false);
  }, [loadCook]);

  // Real-time 6s sync
  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === "visible") void loadCook(true);
    };
    const timer = window.setInterval(sync, 6000);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [loadCook]);

  const handleLanguageSwitch = async (nextLang: "en" | "hi" | "ur") => {
    setLang(nextLang);
    if (cook) await translateMenus(cook, nextLang, true);
  };

  const cartEntries = Object.entries(cart).filter(([, q]) => q > 0);
  const foodTotal = (cook?.menuItems || []).reduce((sum, m) => sum + m.price * (cart[m.id] || 0), 0);

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cook || !isTenant) return;

    const cleanPhone = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setToast("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!houseNo.trim() || !street.trim() || !city.trim()) {
      setToast("Enter your complete address (Flat/House No., Street, and City).");
      return;
    }
    if (pinCode.trim() && !/^[1-9]\d{5}$/.test(pinCode.trim())) {
      setToast("Enter a valid 6-digit PIN code.");
      return;
    }
    if (cartEntries.length === 0 && !selectedPlanId && !cook.menuItems?.[0]) {
      setToast("Add at least one dish or select a meal plan.");
      return;
    }

    const fullAddress = [
      houseNo.trim(),
      street.trim(),
      landmark.trim(),
      city.trim(),
      pinCode.trim() ? `PIN ${pinCode.trim()}` : "",
    ]
      .filter(Boolean)
      .join(", ");

    const detailsSummary = `Phone: ${cleanPhone} | Address: ${fullAddress}${
      notes.trim() ? ` | Note: ${notes.trim()}` : ""
    }`;

    setSubmitting(true);
    try {
      if (cartEntries.length > 0) {
        await Promise.all(
          cartEntries.map(([menuId, qty]) => {
            const item = cook.menuItems?.find((m) => m.id === menuId);
            const dishLabel = item?.items?.join(", ") || "Home Meal";
            return apiPost("/meal-requests", {
              cook: cook.id,
              menuItem: menuId,
              notes: `Order: ${dishLabel} x${qty} (${formatRupees((item?.price || 0) * qty)}) | ${detailsSummary}`.slice(0, 500),
            });
          }),
        );
      } else {
        await apiPost("/meal-requests", {
          cook: cook.id,
          ...(selectedPlanId
            ? { mealPlan: selectedPlanId }
            : { menuItem: cook.menuItems?.[0]?.id }),
          notes: detailsSummary.slice(0, 500),
        });
      }

      setCart({});
      setNotes("");
      setToast("Meal order sent to the cook! Check your Orders tab for status.");
    } catch (err: unknown) {
      setToast((err as Error).message || "Could not send meal order.");
    } finally {
      setSubmitting(false);
    }
  };

  const photos = cook?.photos?.length ? cook.photos : FALLBACK_FOOD_PHOTOS;

  return (
    <PublicLayout>
      <Toast message={toast} onDone={() => setToast("")} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" dir={lang === "ur" ? "rtl" : "ltr"}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link to="/cooks" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B263B] hover:underline">
            <ArrowLeft className="h-4 w-4" /> {t.back}
          </Link>

          <div className="inline-flex items-center gap-1 rounded-xl border border-[#EAE3D5] bg-white p-1 text-xs shadow-2xs">
            <Languages className="ml-2 h-4 w-4 text-[#1B263B]" />
            {(
              [
                { code: "en", label: "English" },
                { code: "hi", label: "हिन्दी" },
                { code: "ur", label: "اردو" },
              ] as const
            ).map((l) => (
              <button
                key={l.code}
                type="button"
                disabled={translating}
                onClick={() => void handleLanguageSwitch(l.code)}
                className={`rounded-lg px-3 py-1 font-semibold transition cursor-pointer ${
                  lang === l.code
                    ? "bg-[#1B263B] text-white"
                    : "text-[#1B263B] hover:bg-[#FFFDF8]"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <LogoLoader label="Loading kitchen details…" />
            <Skeleton height={320} />
            <Skeleton height={180} />
          </div>
        ) : error || !cook ? (
          <ErrorState message={error || "Cook not found"} onRetry={() => void loadCook(false)} />
        ) : (
          <>
            {/* Food & Kitchen Photo Gallery */}
            <div className="mb-8">
              <button
                type="button"
                onClick={() => setLightboxIdx(0)}
                className="relative block aspect-video max-h-105 w-full overflow-hidden rounded-2xl bg-[#131C2E]"
              >
                <img
                  src={photos[0]}
                  alt={cook.kitchenName}
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                />
              </button>
              {photos.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {photos.slice(0, 8).map((src, i) => (
                    <motion.button
                      key={`${src}-${i}`}
                      type="button"
                      whileHover={{ y: -2, scale: 1.03 }}
                      onClick={() => setLightboxIdx(i)}
                      className="h-16 w-24 overflow-hidden rounded-xl border border-[#EAE3D5] transition hover:border-[#1B263B] cursor-pointer"
                    >
                      <img src={src} alt={`Food ${i + 1}`} className="h-full w-full object-cover" />
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-7 lg:grid-cols-[1fr_400px] lg:items-start">
              <div className="space-y-6">
                {/* Kitchen Overview */}
                <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-bold text-[#1B263B] sm:text-3xl">{cook.kitchenName}</h1>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#647084]">
                        <MapPin className="h-4 w-4 text-[#1B263B]" />
                        {cook.areaServed?.join(", ") || "Local area"} · {cook.deliveryRadius} km radius
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={cook.vegType} />
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified Cook
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3 border-t border-[#EAE3D5] pt-4 text-xs text-[#647084]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF8] border border-[#EAE3D5] px-3 py-1 font-medium text-[#1B263B]">
                      <Utensils className="h-3.5 w-3.5 text-[#F59E0B]" />
                      {cook.cuisine?.join(", ") || "Home-style Indian"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF8] border border-[#EAE3D5] px-3 py-1 font-medium text-[#1B263B] capitalize">
                      {cook.deliveryOrPickup}
                    </span>
                    {cook.avgRating ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 font-bold text-[#1B263B]">
                        <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {cook.avgRating.toFixed(1)} ({cook.reviewCount ?? cook.reviews?.length ?? 0})
                      </span>
                    ) : null}
                  </div>
                </section>

                {/* Cooking & Serving Timings */}
                <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6">
                  <div className="mb-3 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#F59E0B]" />
                    <h2 className="text-lg font-bold text-[#1B263B]">{t.timings}</h2>
                  </div>
                  {cook.timeSlots && cook.timeSlots.length > 0 ? (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {cook.timeSlots.map((slot, idx) => (
                        <div
                          key={`${slot}-${idx}`}
                          className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] px-3.5 py-2.5 text-xs font-semibold text-[#1B263B]"
                        >
                          {slot}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#647084]">
                      Flexible meal timings — coordinate directly after placing your request.
                    </p>
                  )}
                </section>

                {/* Paginated Menu with Breakfast / Lunch / Dinner Tabs */}
                <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-[#1B263B]">{t.menuTitle}</h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#15803D] animate-pulse" />
                        {t.live}
                      </span>
                    </div>

                    <div className="inline-flex rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-1 gap-1">
                      {(
                        [
                          { key: "all", label: t.all },
                          { key: "breakfast", label: t.breakfast },
                          { key: "lunch", label: t.lunch },
                          { key: "dinner", label: t.dinner },
                        ] as const
                      ).map((tab) => {
                        const count = (cook.menuItems || []).filter((m) =>
                          tab.key === "all" ? true : m.mealType === tab.key,
                        ).length;
                        const active = menuTab === tab.key;
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => {
                              setMenuTab(tab.key);
                              setMenuPage(1);
                            }}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                              active ? "bg-[#1B263B] text-white" : "text-[#647084] hover:text-[#1B263B]"
                            }`}
                          >
                            {tab.label} ({count})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(() => {
                    const filtered = (cook.menuItems || []).filter((m) =>
                      menuTab === "all" ? true : m.mealType === menuTab,
                    );
                    const totalPages = Math.max(1, Math.ceil(filtered.length / MENU_PAGE_SIZE));
                    const safePage = Math.min(menuPage, totalPages);
                    const slice = filtered.slice(
                      (safePage - 1) * MENU_PAGE_SIZE,
                      safePage * MENU_PAGE_SIZE,
                    );

                    if (filtered.length === 0) {
                      return (
                        <div className="rounded-xl border border-dashed border-[#EAE3D5] bg-[#FFFDF8] p-6 text-center text-sm text-[#647084]">
                          {t.noMenu}
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-2xl border border-[#EAE3D5] bg-[#FFFDF8]/40">
                          <ul className="divide-y divide-[#EAE3D5]">
                            {slice.map((m) => (
                              <li
                                key={m.id}
                                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-[#FFFDF8] transition-colors"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#647084]">
                                    {m.mealType}
                                  </span>
                                  {translating ? (
                                    <p className="text-xs text-[#647084]">Translating...</p>
                                  ) : (
                                    <ul className="mt-1 space-y-0.5">
                                      {(lang !== "en" && translatedMenus[m.id]
                                        ? translatedMenus[m.id]
                                        : m.items || []
                                      ).map((dish, idx) => (
                                        <li key={`${m.id}-${idx}`} className="flex items-center gap-2 text-sm font-semibold text-[#1B263B]">
                                          <span className="h-2 w-2 rounded-full bg-[#F59E0B] shrink-0" />
                                          <span>{dish}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                <div className="flex items-center gap-2.5 shrink-0">
                                  <strong className="rounded-lg border border-[#EAE3D5] bg-[#FFFDF8] px-3 py-1 text-xs font-bold text-[#1B263B] tabular-nums">
                                    {formatRupees(m.price)}
                                  </strong>
                                  {isTenant &&
                                    ((cart[m.id] || 0) > 0 ? (
                                      <div className="inline-flex items-center rounded-lg bg-[#1B263B] text-white">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setCart((prev) => {
                                              const next = (prev[m.id] || 0) - 1;
                                              if (next <= 0) {
                                                const copy = { ...prev };
                                                delete copy[m.id];
                                                return copy;
                                              }
                                              return { ...prev, [m.id]: next };
                                            })
                                          }
                                          className="p-1.5 hover:bg-white/15 rounded-l-lg cursor-pointer"
                                        >
                                          <Minus className="h-3.5 w-3.5" />
                                        </button>
                                        <span className="px-2.5 text-xs font-bold tabular-nums">{cart[m.id]}</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setCart((prev) => ({ ...prev, [m.id]: (prev[m.id] || 0) + 1 }))
                                          }
                                          className="p-1.5 hover:bg-white/15 rounded-r-lg cursor-pointer"
                                        >
                                          <Plus className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setCart((prev) => ({ ...prev, [m.id]: 1 }))}
                                        className="inline-flex items-center gap-1 rounded-lg bg-[#F59E0B] px-3 py-1.5 text-xs font-bold text-[#1B263B] hover:bg-[#FBBF24] transition-colors cursor-pointer"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                        {t.add}
                                      </button>
                                    ))}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {totalPages > 1 && (
                          <Pagination
                            page={safePage}
                            totalPages={totalPages}
                            total={filtered.length}
                            itemLabel="dishes"
                            onPageChange={setMenuPage}
                          />
                        )}
                      </div>
                    );
                  })()}
                </section>

                {/* Reviews */}
                {cook.reviews && cook.reviews.length > 0 && (
                  <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6 space-y-3">
                    <h2 className="text-lg font-bold text-[#1B263B]">{t.reviews}</h2>
                    <div className="space-y-3">
                      {cook.reviews.map((r) => (
                        <div key={r.id} className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-3.5 text-sm">
                          <div className="flex items-center justify-between">
                            <strong className="text-[#1B263B]">{r.author?.name || "Tenant"}</strong>
                            <span className="text-xs font-bold text-[#F59E0B]">★ {r.rating}</span>
                          </div>
                          <p className="mt-1 text-xs text-[#647084]">{r.comment}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Sticky Order & Full Delivery Address Card */}
              <aside className="rounded-2xl border border-[#EAE3D5] bg-white p-6 shadow-sm lg:sticky lg:top-24 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[#1B263B]">{t.orderTitle}</h2>
                  <p className="mt-1 text-xs text-[#647084]">{t.orderSub}</p>
                </div>

                {!user ? (
                  <Link to={`/login?next=/cooks/${cook.id}`} className="block">
                    <Button fullWidth>Sign in as Tenant to Order</Button>
                  </Link>
                ) : !isTenant ? (
                  <p className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-3 text-xs text-[#647084]">
                    Only Tenant accounts can place food orders.
                  </p>
                ) : (
                  <form onSubmit={handleOrderSubmit} className="space-y-3">
                    {cartEntries.length > 0 ? (
                      <div className="rounded-xl bg-[#FEF3C7] p-3 text-xs font-bold text-[#1B263B] flex items-center justify-between">
                        <span>{cartEntries.reduce((s, [, q]) => s + q, 0)} dish(es) selected</span>
                        <span className="tabular-nums">{formatRupees(foodTotal)} + ₹5 fee</span>
                      </div>
                    ) : (
                      cook.mealPlans &&
                      cook.mealPlans.length > 0 && (
                        <FloatingSelect
                          compact
                          label={t.requestPlan}
                          value={selectedPlanId}
                          onChange={(e) => setSelectedPlanId(e.target.value)}
                        >
                          {cook.mealPlans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.type} ({p.mealsPerDay} meals/day) — {formatRupees(p.price)}
                            </option>
                          ))}
                        </FloatingSelect>
                      )
                    )}

                    <FloatingInput
                      compact
                      label={t.phone}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                    <FloatingInput
                      compact
                      label={t.house}
                      value={houseNo}
                      onChange={(e) => setHouseNo(e.target.value)}
                      required
                    />
                    <FloatingInput
                      compact
                      label={t.street}
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      required
                    />
                    <FloatingInput
                      compact
                      label={t.landmark}
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                    />
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <FloatingInput
                        compact
                        label={t.city}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                      />
                      <FloatingInput
                        compact
                        label={t.pin}
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value)}
                      />
                    </div>
                    <FloatingTextarea
                      label={t.notes}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />

                    <Button
                      type="submit"
                      fullWidth
                      loading={submitting}
                      disabled={cartEntries.length === 0 && !cook.mealPlans?.length && !cook.menuItems?.length}
                    >
                      {cartEntries.length > 0
                        ? `${t.placeOrder} (${formatRupees(foodTotal)})`
                        : t.placeOrder}
                    </Button>
                  </form>
                )}
              </aside>
            </div>
          </>
        )}
      </div>

      {/* Lightbox */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={photos[lightboxIdx]}
            alt="Kitchen food"
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </PublicLayout>
  );
}
