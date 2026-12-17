import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Languages, Minus, Plus, Star, X } from "lucide-react";
import { apiGet, apiPost } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { useScrollLock } from "@/hooks/useScrollLock";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/common/Button";
import { EmptyState, ErrorState, Skeleton, Toast } from "@/components/common/Feedback";
import { LogoLoader } from "@/components/common/LogoLoader";
import { FloatingInput, FloatingSelect } from "@/components/common/FloatingField";
import { Pagination } from "@/components/common/Pagination";
import { SimTag, StatusBadge } from "@/components/common/StatusBadge";
import { formatRupees } from "@/utils/cost";
import type { CookProfile, PaginatedResponse } from "@/types";

export function CooksPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [area, setArea] = useState(searchParams.get("area") || "");
  const [vegType, setVegType] = useState("");
  const [price, setPrice] = useState("");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);

  const [cooks, setCooks] = useState<CookProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCook, setSelectedCook] = useState<CookProfile | null>(null);
  const [cookDetail, setCookDetail] = useState<CookProfile | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [toast, setToast] = useState("");
  const [menuLang, setMenuLang] = useState<"en" | "hi" | "ur">("en");
  const [translatedMenus, setTranslatedMenus] = useState<Record<string, string[]>>({});
  const [translating, setTranslating] = useState(false);
  const [menuTab, setMenuTab] = useState<"all" | "breakfast" | "lunch" | "dinner">("all");
  const [menuPage, setMenuPage] = useState(1);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [deliveryPhone, setDeliveryPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  const MENU_PAGE_SIZE = 5;
  const isTenant = user?.role === "tenant";

  useScrollLock(Boolean(selectedCook));

  const fetchCooks = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) {
      setLoading(true);
      setError("");
    }
    const params = new URLSearchParams();
    if (area.trim()) params.set("area", area.trim());
    if (vegType) params.set("vegType", vegType);
    if (price) params.set("price", price);
    if (rating) params.set("rating", rating);
    params.set("page", String(page));
    params.set("limit", "9");

    try {
      const res = await apiGet<PaginatedResponse<CookProfile>>(`/cooks?${params.toString()}`);
      setCooks(res.items || []);
      setTotal(res.pagination?.total ?? res.items?.length ?? 0);
      setTotalPages(res.pagination?.totalPages ?? 1);
    } catch (err: unknown) {
      if (!opts?.silent) {
        setError((err as Error).message || "Failed to load cooks.");
      }
    } finally {
      if (!opts?.silent) {
        setLoading(false);
      }
    }
  }, [area, page, price, rating, vegType]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchCooks();
    }, 250);
    return () => clearTimeout(t);
  }, [fetchCooks]);

  const translateDetailMenus = useCallback(
    async (detail: CookProfile, lang: "en" | "hi" | "ur", showSpinner = true) => {
      if (lang === "en" || !detail.menuItems?.length) {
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
              targetLang: lang,
            });
            next[m.id] = res.items || m.items || [];
          }),
        );
        setTranslatedMenus(next);
      } catch {
        if (showSpinner) setToast("Could not translate menu right now.");
      } finally {
        if (showSpinner) setTranslating(false);
      }
    },
    [],
  );

  // Real-time background sync for cooks list (every 15s + on tab focus)
  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void fetchCooks({ silent: true });
      }
    };
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchCooks({ silent: true });
      }
    }, 15000);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [fetchCooks]);

  // Real-time background sync for open cook menu (every 5s + on tab focus)
  useEffect(() => {
    if (!selectedCook) return;
    const cookId = selectedCook.id || selectedCook._id;
    if (!cookId) return;

    const refreshDetail = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const detail = await apiGet<CookProfile>(`/cooks/${cookId}`);
        setCookDetail(detail);
        if (menuLang !== "en") {
          void translateDetailMenus(detail, menuLang, false);
        }
      } catch {
        // silent background poll
      }
    };

    const interval = window.setInterval(refreshDetail, 5000);
    window.addEventListener("focus", refreshDetail);
    document.addEventListener("visibilitychange", refreshDetail);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshDetail);
      document.removeEventListener("visibilitychange", refreshDetail);
    };
  }, [selectedCook, menuLang, translateDetailMenus]);

  async function openCook(c: CookProfile) {
    setSelectedCook(c);
    setCookDetail(null);
    setSelectedPlanId("");
    setMenuPage(1);
    setTranslatedMenus({});
    setCart({});
    setDeliveryPhone(user?.phone || "");
    setDeliveryAddress(user?.city ? `${user.city}` : "");
    try {
      const detail = await apiGet<CookProfile>(`/cooks/${c.id || c._id}`);
      setCookDetail(detail);
      if (detail.mealPlans?.[0]) setSelectedPlanId(detail.mealPlans[0].id);
      if (menuLang !== "en") {
        void translateDetailMenus(detail, menuLang, true);
      }
    } catch (err: unknown) {
      setToast((err as Error).message);
    }
  }

  async function handleTranslateMenu(lang: "en" | "hi" | "ur") {
    setMenuLang(lang);
    if (!cookDetail) return;
    await translateDetailMenus(cookDetail, lang, true);
  }

  const cartEntries = Object.entries(cart).filter(([, qty]) => qty > 0);
  const selectedFoodTotal = (cookDetail?.menuItems || []).reduce((sum, m) => {
    const qty = cart[m.id] || 0;
    return sum + m.price * qty;
  }, 0);

  async function sendMealRequest() {
    if (!cookDetail || !isTenant) return;
    const cleanPhone = deliveryPhone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setToast("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (deliveryAddress.trim().length < 5) {
      setToast("Please enter your full delivery address (at least 5 characters).");
      return;
    }
    if (cartEntries.length === 0 && !selectedPlanId && !cookDetail.menuItems?.[0]) {
      setToast("Please add at least one dish or choose a meal plan.");
      return;
    }

    setRequesting(true);
    try {
      const contactLine = `Phone: ${cleanPhone} | Address: ${deliveryAddress.trim()}`;
      if (cartEntries.length > 0) {
        await Promise.all(
          cartEntries.map(([menuId, qty]) => {
            const item = cookDetail.menuItems?.find((m) => m.id === menuId);
            const dishLabel = item?.items?.join(", ") || "Home Meal";
            return apiPost("/meal-requests", {
              cook: cookDetail.id,
              menuItem: menuId,
              notes: `Order: ${dishLabel} x${qty} (${formatRupees((item?.price || 0) * qty)}) | ${contactLine}`,
            });
          }),
        );
      } else {
        const body: Record<string, string> = {
          cook: cookDetail.id,
          notes: contactLine,
        };
        if (selectedPlanId) body.mealPlan = selectedPlanId;
        else if (cookDetail.menuItems?.[0]) body.menuItem = cookDetail.menuItems[0].id;
        await apiPost("/meal-requests", body);
      }
      setToast("Meal order sent with your phone & address! The cook will respond soon.");
      setCart({});
      setSelectedCook(null);
    } catch (err: unknown) {
      setToast((err as Error).message);
    } finally {
      setRequesting(false);
    }
  }

  return (
    <PublicLayout>
      <Toast message={toast} onDone={() => setToast("")} />

      <section className="relative flex min-h-75 sm:min-h-90 items-end overflow-hidden bg-[#131C2E] px-4 py-14 sm:py-20 text-white sm:px-6 lg:px-8">
        <img
          src="/images/meals-today.jpg"
          alt=""
          loading="lazy"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-r from-[#141D2E]/78 via-[#131C2E]/45 to-transparent"
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">Dabba &amp; Home Kitchens</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Meals from nearby home cooks</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFFDF8]/80 sm:text-base">
            Fresh daily tiffins and monthly meal plans cooked by verified local kitchens.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#EAE3D5] bg-white p-4 shadow-(--shadow-soft) sm:grid-cols-2 lg:grid-cols-5">
          <FloatingInput compact label="Area" value={area} onChange={(e) => { setArea(e.target.value); setPage(1); }} />
          <FloatingSelect compact label="Food type" value={vegType} onChange={(e) => { setVegType(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="veg">Veg</option>
            <option value="nonveg">Non-veg</option>
            <option value="jain">Jain</option>
            <option value="both">Both</option>
          </FloatingSelect>
          <FloatingInput compact type="number" label="Max price (₹)" value={price} onChange={(e) => { setPrice(e.target.value); setPage(1); }} />
          <FloatingSelect compact label="Min rating" value={rating} onChange={(e) => { setRating(e.target.value); setPage(1); }}>
            <option value="">Any rating</option>
            <option value="4">4+ stars</option>
            <option value="4.5">4.5+ stars</option>
          </FloatingSelect>
          <FloatingSelect
            compact
            label="Translate menu"
            value={menuLang}
            onChange={(e) => void handleTranslateMenu(e.target.value as "en" | "hi" | "ur")}
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="ur">اردو (Urdu)</option>
          </FloatingSelect>
        </div>

        {/* Meal Slot Filter Buttons (All / Breakfast / Lunch / Dinner) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-2xl border border-[#EAE3D5] bg-white p-1.5 shadow-2xs">
            {(
              [
                { key: "all", label: "All Meals" },
                { key: "breakfast", label: "Breakfast" },
                { key: "lunch", label: "Lunch" },
                { key: "dinner", label: "Dinner" },
              ] as const
            ).map((slot) => {
              const active = menuTab === slot.key;
              return (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => {
                    setMenuTab(slot.key);
                    setMenuPage(1);
                  }}
                  className={`rounded-xl px-4 py-1.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-[#1B263B] text-white shadow-xs"
                      : "text-[#647084] hover:text-[#1B263B]"
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-medium text-[#647084]">
            Showing {cooks.length} of {total} verified kitchens
          </span>
        </div>

        {error && <ErrorState message={error} onRetry={() => void fetchCooks()} />}

        {loading ? (
          <div className="space-y-6">
            <LogoLoader label="Loading home cooks…" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-[20px] border border-[#EAE3D5] bg-white p-4">
                  <Skeleton height={170} />
                  <Skeleton height={20} className="mt-4 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        ) : cooks.length === 0 ? (
          <EmptyState title="No cooks match yet" description="Cooks near you will appear as they join." />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cooks.map((c, idx) => {
                const isVeg = c.vegType === "veg" || c.vegType === "jain";
                return (
                  <motion.button
                    key={c.id}
                    type="button"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.35, delay: Math.min((idx % 6) * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -5 }}
                    onClick={() => openCook(c)}
                    className="group flex flex-col overflow-hidden rounded-[20px] border border-[#EAE3D5] bg-white text-left transition-colors duration-300 hover:border-[#1B263B] hover:shadow-xl cursor-pointer"
                  >
                    <div className="relative aspect-16/10 w-full overflow-hidden bg-[#131C2E]">
                      <img
                        src={c.photos?.[0] || "/images/meals-today.jpg"}
                        alt={c.kitchenName}
                        loading="lazy"
                        onError={(e) => {
                          const fb = idx % 2 === 0 ? "/images/meals-today.jpg" : "/images/meals-monthly.jpg";
                          if (!e.currentTarget.src.endsWith(fb)) e.currentTarget.src = fb;
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`grid h-3.5 w-3.5 place-items-center border ${isVeg ? "border-[#287A4B]" : "border-[#D32F2F]"}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${isVeg ? "bg-[#287A4B]" : "bg-[#D32F2F]"}`} />
                          </span>
                          <strong className="text-base font-bold text-[#1B263B]">{c.kitchenName}</strong>
                        </div>
                        {c.sample && <SimTag label="Sample" />}
                      </div>
                      <p className="text-xs text-[#647084]">
                        {c.cuisine?.join(", ")} · {c.areaServed?.join(", ")}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#1B263B]">
                        <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        <span>{c.avgRating || "New"}</span>
                        <span className="text-[#647084]">· {c.deliveryOrPickup}</span>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <StatusBadge status="approved" label="Registration checked" />
                        <span className="inline-flex h-8 items-center rounded-full bg-[#FEF3C7] px-3.5 text-xs font-semibold text-[#1B263B] transition group-hover:bg-[#1B263B] group-hover:text-white">
                          View Menu →
                        </span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <Pagination page={page} totalPages={totalPages} total={total} itemLabel="cooks" onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Cook Drawer */}
      {selectedCook && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-[#1B263B]/50 backdrop-blur-xs" onClick={() => setSelectedCook(null)} />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl overscroll-contain">
            {/* Drawer Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 bg-[#1B263B] px-5 py-4 text-white">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-white">{selectedCook.kitchenName}</h2>
                {cookDetail && (
                  <p className="mt-0.5 truncate text-xs text-white/75">
                    {cookDetail.areaServed?.join(", ")} · {cookDetail.deliveryRadius} km ·{" "}
                    {cookDetail.timeSlots?.join(", ") || "Flexible"}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedCook(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!cookDetail ? (
              <div className="flex-1 p-5">
                <Skeleton height={220} />
              </div>
            ) : (
              <>
                {/* Scrollable Menu Area */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#1B263B]">Today&apos;s menu</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#15803D] animate-pulse" />
                        Live
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 rounded-lg border border-[#EAE3D5] bg-[#FFFDF8] p-0.5 text-[11px]">
                      <Languages className="ml-1.5 h-3.5 w-3.5 text-[#1B263B]" />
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
                          onClick={() => handleTranslateMenu(l.code)}
                          className={`rounded-md px-2 py-1 font-semibold transition cursor-pointer ${
                            menuLang === l.code
                              ? "bg-[#1B263B] text-white"
                              : "text-[#1B263B] hover:bg-white"
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Meal Type Tabs (All / Breakfast / Lunch / Dinner) */}
                  <div className="flex flex-wrap rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] p-1 gap-1">
                    {(["all", "breakfast", "lunch", "dinner"] as const).map((tabKey) => {
                      const count = (cookDetail.menuItems || []).filter((m) =>
                        tabKey === "all" ? true : m.mealType === tabKey,
                      ).length;
                      const active = menuTab === tabKey;
                      return (
                        <button
                          key={tabKey}
                          type="button"
                          onClick={() => {
                            setMenuTab(tabKey);
                            setMenuPage(1);
                          }}
                          className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold capitalize transition cursor-pointer ${
                            active
                              ? "bg-[#1B263B] text-white shadow-2xs"
                              : "text-[#647084] hover:text-[#1B263B]"
                          }`}
                        >
                          {tabKey} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const filteredMenu = (cookDetail.menuItems || []).filter((m) =>
                      menuTab === "all" ? true : m.mealType === menuTab,
                    );
                    const menuTotalPages = Math.max(1, Math.ceil(filteredMenu.length / MENU_PAGE_SIZE));
                    const safePage = Math.min(menuPage, menuTotalPages);
                    const pageSlice = filteredMenu.slice(
                      (safePage - 1) * MENU_PAGE_SIZE,
                      safePage * MENU_PAGE_SIZE,
                    );

                    if (filteredMenu.length === 0) {
                      return (
                        <div className="rounded-xl border border-dashed border-[#EAE3D5] bg-[#FFFDF8] p-5 text-center text-sm text-[#647084]">
                          No menu items posted for {menuTab}.
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-2xl border border-[#EAE3D5] bg-white">
                          <ul className="divide-y divide-[#EAE3D5]/75">
                            {pageSlice.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FFFDF8]/70 transition-colors"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#647084]">
                                    {m.mealType}
                                  </span>
                                  <div className="mt-0.5 text-xs text-[#1B263B]" dir={menuLang === "ur" ? "rtl" : "ltr"}>
                                    {translating ? (
                                      "Translating..."
                                    ) : (
                                      <ul className="space-y-0.5">
                                        {(menuLang !== "en" && translatedMenus[m.id]
                                          ? translatedMenus[m.id]
                                          : m.items || []
                                        ).map((dish, dIdx) => (
                                          <li key={`${m.id}-d-${dIdx}`} className="flex items-center gap-1.5 font-semibold">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B] shrink-0" />
                                            <span className="truncate">{dish}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <strong className="rounded-lg border border-[#EAE3D5] bg-[#FFFDF8] px-2.5 py-1 text-xs font-bold text-[#1B263B] tabular-nums">
                                    {formatRupees(m.price)}
                                  </strong>
                                  {isTenant && (
                                    (cart[m.id] || 0) > 0 ? (
                                      <div className="inline-flex items-center rounded-lg border border-[#1B263B] bg-[#1B263B] text-white">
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
                                          aria-label="Decrease quantity"
                                          className="p-1.5 hover:bg-white/15 rounded-l-lg cursor-pointer"
                                        >
                                          <Minus className="h-3 w-3" />
                                        </button>
                                        <span className="px-2 text-xs font-bold tabular-nums">
                                          {cart[m.id]}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setCart((prev) => ({
                                              ...prev,
                                              [m.id]: (prev[m.id] || 0) + 1,
                                            }))
                                          }
                                          aria-label="Increase quantity"
                                          className="p-1.5 hover:bg-white/15 rounded-r-lg cursor-pointer"
                                        >
                                          <Plus className="h-3 w-3" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCart((prev) => ({ ...prev, [m.id]: 1 }))
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg bg-[#F59E0B] px-2.5 py-1 text-xs font-bold text-[#1B263B] hover:bg-[#FBBF24] transition-colors cursor-pointer"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                        Add
                                      </button>
                                    )
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {menuTotalPages > 1 && (
                          <Pagination
                            page={safePage}
                            totalPages={menuTotalPages}
                            total={filteredMenu.length}
                            itemLabel="dishes"
                            onPageChange={setMenuPage}
                          />
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Sticky Bottom Action Footer (Always Visible) */}
                <div className="shrink-0 border-t border-[#EAE3D5] bg-[#FFFDF8] px-5 py-3.5 space-y-2.5">
                  {isTenant ? (
                    <>
                      {cartEntries.length > 0 ? (
                        <div className="flex items-center justify-between rounded-xl bg-[#FEF3C7] px-3 py-2 text-xs font-bold text-[#1B263B]">
                          <span>
                            {cartEntries.reduce((s, [, q]) => s + q, 0)} dish(es) added
                          </span>
                          <span className="tabular-nums">
                            {formatRupees(selectedFoodTotal)} + ₹5 fee
                          </span>
                        </div>
                      ) : (
                        cookDetail.mealPlans &&
                        cookDetail.mealPlans.length > 0 && (
                          <FloatingSelect
                            compact
                            label="Or choose a meal plan"
                            value={selectedPlanId}
                            onChange={(e) => setSelectedPlanId(e.target.value)}
                          >
                            {cookDetail.mealPlans.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.type} ({p.mealsPerDay} meals/day) — {formatRupees(p.price)}
                              </option>
                            ))}
                          </FloatingSelect>
                        )
                      )}

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <FloatingInput
                          compact
                          label="Phone number"
                          value={deliveryPhone}
                          onChange={(e) => setDeliveryPhone(e.target.value)}
                          required
                        />
                        <FloatingInput
                          compact
                          label="Delivery address"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          required
                        />
                      </div>

                      <Button
                        fullWidth
                        loading={requesting}
                        disabled={
                          cartEntries.length === 0 &&
                          !cookDetail.mealPlans?.length &&
                          !cookDetail.menuItems?.length
                        }
                        onClick={sendMealRequest}
                      >
                        {cartEntries.length > 0
                          ? `Order Added Food (${formatRupees(selectedFoodTotal)})`
                          : "Request this plan"}
                      </Button>
                    </>
                  ) : !user ? (
                    <Link to="/login?next=/cooks" className="block">
                      <Button fullWidth>Sign in as Tenant to add food</Button>
                    </Link>
                  ) : (
                    <p className="rounded-xl border border-[#EAE3D5] bg-white px-3 py-2.5 text-center text-xs font-medium text-[#647084]">
                      Food ordering is available for Tenant accounts.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
