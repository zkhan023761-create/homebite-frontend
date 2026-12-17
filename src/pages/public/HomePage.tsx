import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowRight, BedDouble, Check, CheckCircle2, ChevronDown, Home, MapPin, Mic, Search, ShieldCheck, Star, Utensils, Wallet, X } from "lucide-react";
import { apiGet } from "@/api/client";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { RoomCard } from "@/components/cards/RoomCard";
import { Reveal, Skeleton } from "@/components/common/Feedback";
import { Button } from "@/components/common/Button";
import { formatRupees, monthlyTotal } from "@/utils/cost";
import type { PaginatedResponse, PGListing, Review } from "@/types";

const STEPS = [
  { num: "01", title: "List directly", desc: "Owners list rooms with 5+ photos and home documents. Cooks publish menus by voice or form." },
  { num: "02", title: "Admin review", desc: "Admins check submitted photos, property details, and cook registrations before going live." },
  { num: "03", title: "Discover & filter", desc: "Search by area, budget, room type, and food preference—zero brokerage fees." },
  { num: "04", title: "Smart Match", desc: "Pair a nearby PG room and home cook inside your total monthly budget." },
  { num: "05", title: "Estimate cost", desc: "See rent + (meal price × meals per day × days) clearly before you commit." },
  { num: "06", title: "Connect safely", desc: "Phone numbers stay private on the server until an owner accepts your enquiry." },
];

function HeroSelect({
  label,
  value,
  onChange,
  icon,
  options,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  icon: ReactNode;
  options: { value: string; label: string }[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
          open ? "bg-[#FFFDF8]" : "hover:bg-[#FFFDF8]/70"
        }`}
      >
        <span className="shrink-0 text-[#1B263B]">{icon}</span>
        <div className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#647084]">
            {label}
          </span>
          <span className="mt-0.5 block truncate text-sm font-medium text-[#1B263B]">
            {current?.label}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#647084] transition-transform duration-200 ${
            open ? "rotate-180 text-[#1B263B]" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 bottom-full z-50 mb-2.5 min-w-57.5 max-h-56 overflow-y-auto rounded-2xl border border-[#EAE3D5] bg-white p-1.5 shadow-2xl"
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#1B263B] font-semibold text-white"
                      : "text-[#1B263B] hover:bg-[#FFFDF8]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const springRx = useSpring(rx, { stiffness: 220, damping: 24 });
  const springRy = useSpring(ry, { stiffness: 220, damping: 24 });

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      style={{ rotateX: springRx, rotateY: springRy, transformPerspective: 900 }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        rx.set(-py * 6);
        ry.set(px * 6);
      }}
      onMouseLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const HERO_SLIDES = [
  {
    id: "rooms",
    image: "/images/hero.jpg",
    thumb: "/images/hero.jpg",
    label: "Verified Stays",
    caption: "Direct owner rooms & PGs with zero brokerage",
    line1: ["Rooms", "without", "brokers."],
    line2: ["Meals", "from", "home."],
  },
  {
    id: "premium",
    image: "/images/rooms-premium.jpg",
    thumb: "/images/rooms-premium.jpg",
    label: "Calm Living",
    caption: "Private & shared spaces across Pune & Mumbai",
    line1: ["Spaces", "crafted", "for"],
    line2: ["peaceful", "city", "living."],
  },
  {
    id: "meals",
    image: "/images/meals-today.jpg",
    thumb: "/images/meals-today.jpg",
    label: "Home Kitchens",
    caption: "Fresh daily dabbas with flexible skip-meal credits",
    line1: ["Warm", "homemade", "dabbas"],
    line2: ["delivered", "every", "day."],
  },
] as const;

export function HomePage() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [slideIdx, setSlideIdx] = useState(0);
  const [prevSlideIdx, setPrevSlideIdx] = useState<number | null>(null);
  const [wiping, setWiping] = useState(false);
  const [paused, setPaused] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const wipeTimerRef = useRef<number | null>(null);

  const [area, setArea] = useState("");
  const [category, setCategory] = useState("any");
  const [roomType, setRoomType] = useState("any");

  // Stitch Smart Living & Monthly Budget Split-Panel
  const [calcTier, setCalcTier] = useState<"budget" | "standard" | "premium">("standard");
  const [calcMeals, setCalcMeals] = useState<1 | 2 | 3>(2);
  const [calcArea, setCalcArea] = useState("");

  const tierRentMap = { budget: 3000, standard: 5500, premium: 11000 };
  const calcRent = tierRentMap[calcTier];
  const calcMealTotal = calcMeals * 90 * 30;
  const calcMonthlyTotal = monthlyTotal({
    rent: calcRent,
    mealPrice: 90,
    mealsPerDay: calcMeals,
    days: 30,
  });

  const [homes, setHomes] = useState<PGListing[]>([]);
  const [loadingHomes, setLoadingHomes] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    apiGet<PaginatedResponse<PGListing>>("/pgs?limit=6")
      .then((res) => setHomes(res.items || []))
      .catch(() => setHomes([]))
      .finally(() => setLoadingHomes(false));

    apiGet<PaginatedResponse<Review>>("/reviews?limit=24")
      .then((res) => setReviews(res.items || []))
      .catch(() => setReviews([]));

    // Preload hero slide images
    HERO_SLIDES.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }, []);

  const switchSlide = (next: number) => {
    if (next === slideIdx) return;
    if (wipeTimerRef.current) window.clearTimeout(wipeTimerRef.current);
    setPrevSlideIdx(slideIdx);
    setSlideIdx(next);
    setWiping(true);
    wipeTimerRef.current = window.setTimeout(() => {
      setWiping(false);
      setPrevSlideIdx(null);
    }, 1250);
  };

  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      switchSlide((slideIdx + 1) % HERO_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideIdx, paused, reduced]);

  useEffect(() => {
    return () => {
      if (wipeTimerRef.current) window.clearTimeout(wipeTimerRef.current);
    };
  }, []);

  const marqueeReviews = reviews
    .filter((r) => r.comment && r.author?.name)
    .map((r) => ({
      id: r.id,
      name: r.author?.name || "HomeBite Member",
      role: `${
        r.author?.role === "owner"
          ? "Home Owner"
          : r.author?.role === "cook"
            ? "Home Cook"
            : "Tenant"
      }${r.author?.city ? ` · ${r.author.city}` : ""}`,
      rating: r.rating,
      comment: r.comment,
    }));

  function handleHeroSearch(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (area.trim()) params.set("area", area.trim());
    if (category !== "any") params.set("category", category);
    if (roomType !== "any") params.set("type", roomType);
    const qs = params.toString();
    navigate(qs ? `/rooms?${qs}` : "/rooms");
  }

  return (
    <PublicLayout transparentNav>
      {/* Hero Section — Cinematic 3-Slide Misty Wipe & Ken Burns */}
      <section
        onMouseMove={(e) => {
          if (reduced || window.innerWidth < 1024) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 1.2; // ±0.6%
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 1.0; // ±0.5%
          setPointerOffset({ x: nx, y: ny });
        }}
        onMouseLeave={() => setPointerOffset({ x: 0, y: 0 })}
        className="relative flex min-h-dvh items-end overflow-hidden bg-[#141D2E] pb-16 pt-28 sm:pb-24"
      >
        {/* Outgoing slide during 1.25s misty wipe */}
        {prevSlideIdx !== null && wiping && (
          <motion.div
            key={`out-${HERO_SLIDES[prevSlideIdx].id}`}
            initial={{ scale: 1.04, x: "0%" }}
            animate={{ scale: 1.08, x: "-2%" }}
            transition={{ duration: 1.25, ease: [0.65, 0, 0.35, 1] }}
            style={{ backgroundImage: `url('${HERO_SLIDES[prevSlideIdx].image}')` }}
            className="absolute inset-0 bg-cover bg-center"
          />
        )}

        {/* Active slide with Right-to-Left Misty Wipe + Ken Burns + Subtle Pointer Parallax */}
        <motion.div
          key={`in-${HERO_SLIDES[slideIdx].id}`}
          role="img"
          aria-label={HERO_SLIDES[slideIdx].caption}
          initial={
            reduced
              ? false
              : prevSlideIdx !== null
                ? { clipPath: "inset(0 0 0 100%)", scale: 1.12, x: "2%" }
                : { scale: 1.12, opacity: 0.9 }
          }
          animate={
            reduced
              ? undefined
              : {
                  clipPath: "inset(0 0 0 0%)",
                  scale: [1.04, 1.08],
                  x: `${pointerOffset.x}%`,
                  y: `${pointerOffset.y}%`,
                  opacity: 1,
                }
          }
          transition={{
            clipPath: { duration: 1.25, ease: [0.65, 0, 0.35, 1] },
            scale: { duration: 14, ease: "linear" },
            x: { duration: prevSlideIdx !== null ? 1.25 : 0.4, ease: [0.16, 1, 0.3, 1] },
            y: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
            opacity: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
          }}
          style={{ backgroundImage: `url('${HERO_SLIDES[slideIdx].image}')` }}
          className="absolute inset-0 bg-cover bg-center will-change-transform"
        />

        {/* Feathered White-Gold Mist Edge moving Right-to-Left during slide wipe */}
        <AnimatePresence>
          {wiping && !reduced && (
            <motion.div
              key={`mist-${slideIdx}`}
              aria-hidden="true"
              initial={{ x: "100%", opacity: 0.2 }}
              animate={{ x: "-35%", opacity: [0.25, 0.85, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.25, ease: [0.65, 0, 0.35, 1] }}
              className="pointer-events-none absolute inset-y-0 left-0 w-[40vw] blur-2xl"
              style={{
                background:
                  "radial-gradient(circle at center, rgba(255,245,237,0.75) 0%, rgba(245,158,11,0.25) 45%, rgba(255,255,255,0) 75%)",
              }}
            />
          )}
        </AnimatePresence>

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-[#0B1220]/92 via-[#0B1220]/48 to-[#0B1220]/35"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="max-w-4xl flex-1">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#FFFDF8] backdrop-blur-md"
            >
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              For students and working professionals new to a city
            </motion.div>

            {/* Word-by-word masked reveal synchronized with active slide */}
            <h1
              key={`h1-${HERO_SLIDES[slideIdx].id}`}
              className="mt-5 font-display text-4xl font-normal leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[68px]"
            >
              <span className="block">
                {HERO_SLIDES[slideIdx].line1.map((word, wIdx) => (
                  <span key={`${word}-${wIdx}`} className="mr-[0.26em] inline-block overflow-hidden align-bottom">
                    <motion.span
                      initial={reduced ? false : { y: "110%" }}
                      animate={{ y: "0%" }}
                      transition={{
                        duration: 1.05,
                        delay: wIdx * 0.09,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="inline-block"
                    >
                      {word}
                    </motion.span>
                  </span>
                ))}
              </span>
              <span className="block text-[#FFFDF8]/95">
                {HERO_SLIDES[slideIdx].line2.map((word, wIdx) => (
                  <span key={`${word}-${wIdx}`} className="mr-[0.26em] inline-block overflow-hidden align-bottom">
                    <motion.span
                      initial={reduced ? false : { y: "110%" }}
                      animate={{ y: "0%" }}
                      transition={{
                        duration: 1.05,
                        delay: (wIdx + 3) * 0.09,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="inline-block"
                    >
                      {word}
                    </motion.span>
                  </span>
                ))}
              </span>
            </h1>

            <motion.p
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 max-w-xl text-base leading-relaxed text-[#FFFDF8]/80 sm:text-lg"
            >
              Find a PG room listed directly by its owner, homemade dabba meals from nearby cooks, and your real monthly cost in one place.
            </motion.p>

            {/* Search Bar — smooth upward entrance */}
            <motion.form
              initial={reduced ? false : { opacity: 0, y: 35 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.95, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleHeroSearch}
              role="search"
              aria-label="Search rooms"
              className="relative z-30 mt-7 grid grid-cols-1 gap-2 rounded-2xl border border-white bg-white/95 p-2 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_0.95fr_auto] lg:items-center lg:gap-1"
            >
              <label className="group flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors focus-within:bg-[#FFFDF8] lg:border-r lg:border-[#EAE3D5] lg:rounded-r-none">
                <MapPin className="h-4 w-4 shrink-0 text-[#1B263B]" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#647084]">
                    Area or city
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Kothrud, Pune"
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-[#1B263B] placeholder:text-[#647084]/70 focus:outline-none"
                    />
                    {area && (
                      <button
                        type="button"
                        onClick={() => setArea("")}
                        aria-label="Clear area"
                        className="rounded-full p-0.5 text-[#647084] hover:bg-[#EAE3D5] hover:text-[#1B263B] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </label>

              <HeroSelect
                label="Monthly budget"
                value={category}
                onChange={setCategory}
                icon={<Wallet className="h-4 w-4" />}
                className="lg:border-r lg:border-[#EAE3D5]"
                options={[
                  { value: "any", label: "Any budget" },
                  { value: "budget", label: "Budget · Up to ₹3,500" },
                  { value: "standard", label: "Standard · ₹4,000–7,000" },
                  { value: "premium", label: "Premium · ₹8,000+" },
                ]}
              />

              <HeroSelect
                label="Room type"
                value={roomType}
                onChange={setRoomType}
                icon={<BedDouble className="h-4 w-4" />}
                options={[
                  { value: "any", label: "Any room" },
                  { value: "single", label: "Single room" },
                  { value: "shared", label: "Shared room" },
                  { value: "pg", label: "PG" },
                  { value: "flat", label: "Full flat" },
                ]}
              />

              <Button type="submit" variant="primary" size="lg" className="h-13 w-full rounded-xl px-6 shadow-md sm:col-span-2 lg:col-span-1 lg:w-auto">
                <Search className="h-4 w-4" />
                Search rooms
              </Button>
            </motion.form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#FFFDF8]/80">
              <span>Popular:</span>
              {["Kothrud", "Hinjewadi", "Viman Nagar", "Karve Nagar"].map((spot) => (
                <button
                  key={spot}
                  type="button"
                  onClick={() => navigate(`/rooms?area=${encodeURIComponent(spot)}`)}
                  className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
                >
                  {spot}
                </button>
              ))}
            </div>

            {/* Stitch Compact Trust Badges */}
            <div className="mt-5 flex flex-wrap items-center gap-4 sm:gap-6">
              {[
                { icon: ShieldCheck, label: "0% Brokerage", gold: false },
                { icon: Home, label: "Verified Homes", gold: false },
                { icon: Utensils, label: "Home-Cooked Dabbas", gold: true },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <motion.div
                    key={b.label}
                    whileHover={{ y: -2 }}
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white/95"
                  >
                    <span
                      className={`grid h-7 w-7 place-items-center rounded-full ${
                        b.gold
                          ? "bg-[#F59E0B] text-[#1B263B]"
                          : "bg-white/15 text-[#F59E0B] backdrop-blur-md"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>{b.label}</span>
                  </motion.div>
                );
              })}
            </div>

            <p className="mt-3.5 text-xs text-[#FFFDF8]/75">
              Example: ₹3,000 rent + 2 meals/day at ₹100 for 30 days = ₹9,000/month.{" "}
              <Link to="/calculator" className="font-semibold text-[#F59E0B] underline underline-offset-2 hover:text-white">
                Try the calculator
              </Link>
            </p>
          </div>

          {/* 3 Circular Slide Thumbnails with Concentric Rings & Caption */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="hidden md:flex flex-col items-end gap-3 shrink-0"
          >
            <div className="flex items-center gap-3">
              {HERO_SLIDES.map((s, idx) => {
                const active = idx === slideIdx;
                return (
                  <motion.button
                    key={s.id}
                    type="button"
                    onClick={() => switchSlide(idx)}
                    initial={reduced ? false : { scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      delay: 0.25 + idx * 0.14,
                      duration: 0.65,
                      ease: [0.34, 1.56, 0.64, 1],
                    }}
                    whileHover={{ scale: 1.07 }}
                    aria-label={`View ${s.label}`}
                    className={`relative rounded-full overflow-hidden border-2 transition-all duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] cursor-pointer ${
                      active
                        ? "h-16 w-16 border-[#F59E0B] shadow-[0_0_0_6px_rgba(255,255,255,0.14),0_0_0_12px_rgba(245,158,11,0.16)]"
                        : "h-11 w-11 border-white/45 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <img src={s.thumb} alt={s.label} className="h-full w-full object-cover" />
                  </motion.button>
                );
              })}
            </div>
            <AnimatePresence mode="wait">
              {!wiping && (
                <motion.div
                  key={`cap-${HERO_SLIDES[slideIdx].id}`}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="text-right max-w-56"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
                    {HERO_SLIDES[slideIdx].label}
                  </p>
                  <p className="text-[11px] text-white/80 leading-snug">
                    {HERO_SLIDES[slideIdx].caption}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Featured Homes */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
              Direct from owners · Zero brokerage
            </span>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#1B263B] sm:text-4xl">
              Homes ready to book
            </h2>
          </div>
          <Link
            to="/rooms"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1B263B] px-5 text-sm font-semibold text-white transition hover:bg-[#131C2E]"
          >
            Browse all rooms <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingHomes ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="overflow-hidden rounded-[20px] border border-[#EAE3D5] bg-white p-4">
                <Skeleton height={180} />
                <Skeleton height={20} className="mt-4 w-2/3" />
                <Skeleton height={16} className="mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : homes.length === 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { id: "budget", title: "Twin-Sharing Budget PG", area: "Kothrud", city: "Pune", roomType: "shared", category: "budget", rent: 3000, img: "/images/rooms-budget.jpg", to: "/rooms?category=budget" },
              { id: "standard", title: "Standard Furnished PG", area: "Karve Nagar", city: "Pune", roomType: "pg", category: "standard", rent: 5500, img: "/images/rooms-standard.jpg", to: "/rooms?category=standard" },
              { id: "premium", title: "Premium Studio Room", area: "Baner", city: "Pune", roomType: "single", category: "premium", rent: 11000, img: "/images/rooms-premium.jpg", to: "/rooms?category=premium" },
            ].map((item, idx) => (
              <Reveal key={item.id} delay={idx * 70}>
                <Link
                  to={item.to}
                  className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-[#EAE3D5] bg-white transition-all duration-300 hover:-translate-y-1.5 hover:border-[#1B263B] hover:shadow-xl"
                >
                  <div className="relative aspect-16/10 overflow-hidden bg-[#131C2E]">
                    <img src={item.img} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${item.category === "premium" ? "bg-[#F59E0B] text-[#1B263B]" : "bg-white/95 text-[#1B263B]"}`}>
                      {item.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-5">
                    <h3 className="text-base font-bold text-[#1B263B]">{item.title}</h3>
                    <p className="text-xs text-[#647084]">{item.area}, {item.city} · {item.roomType}</p>
                    <p className="mt-1 text-xl font-bold text-[#1B263B] tabular-nums">
                      {formatRupees(item.rent)} <span className="text-xs font-normal text-[#647084]">/month</span>
                    </p>
                    <p className="text-xs font-medium text-[#1B263B] tabular-nums">
                      With 2 meals ≈ {formatRupees(monthlyTotal({ rent: item.rent, mealPrice: 100, mealsPerDay: 2, days: 30 }))}/mo
                    </p>
                    <span className="mt-auto inline-flex h-8 w-fit items-center rounded-full bg-[#FEF3C7] px-3.5 text-xs font-semibold text-[#1B263B] transition group-hover:bg-[#1B263B] group-hover:text-white">
                      Explore {item.category} →
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {homes.map((pg, idx) => (
              <Reveal key={pg.id || pg._id} delay={(idx % 3) * 70}>
                <RoomCard pg={pg} index={idx} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Homemade Meals & Role Mosaic — Task Engine asymmetric style */}
      <section className="border-y border-[#EAE3D5] bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
                Ghar ka dabba · Local kitchens
              </span>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#1B263B] sm:text-4xl">
                Fresh meals from nearby home cooks
              </h2>
            </div>
            <Link
              to="/cooks"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#1B263B] bg-white px-5 text-sm font-semibold text-[#1B263B] transition hover:bg-[#FFF8EC]"
            >
              Explore home cooks <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal delay={0}>
              <TiltCard>
                <Link
                  to="/cooks?plan=monthly"
                  className="group relative flex min-h-75 items-end overflow-hidden rounded-3xl bg-[#141D2E] p-7 text-white shadow-sm transition hover:shadow-xl"
                >
                  <img
                    src="/images/meals-monthly.jpg"
                    alt="Monthly steel dabba tiffin meal plan"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#0B1220]/92 via-[#0B1220]/45 to-transparent" />
                  <div className="relative z-10 max-w-md space-y-2">
                    <span className="inline-block rounded-full bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#1B263B]">
                      Monthly Dabba
                    </span>
                    <h3 className="text-2xl font-bold">Monthly Meal Plans</h3>
                    <p className="text-sm text-[#FFFDF8]/85">
                      Subscribe to daily lunch and dinner from a verified home cook in your neighbourhood.
                    </p>
                  </div>
                </Link>
              </TiltCard>
            </Reveal>

            <Reveal delay={80}>
              <TiltCard>
                <Link
                  to="/cooks?today=1"
                  className="group relative flex min-h-75 items-end overflow-hidden rounded-3xl bg-[#141D2E] p-7 text-white shadow-sm transition hover:shadow-xl"
                >
                  <img
                    src="/images/meals-today.jpg"
                    alt="Today's fresh home-cooked thali"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#0B1220]/92 via-[#0B1220]/45 to-transparent" />
                  <div className="relative z-10 max-w-md space-y-2">
                    <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-bold text-[#1B263B]">
                      Updated Daily
                    </span>
                    <h3 className="text-2xl font-bold">Today&apos;s Home Menu</h3>
                    <p className="text-sm text-[#FFFDF8]/85">
                      Cooks post fresh menus by voice in Hindi, Marathi, or English every morning.
                    </p>
                  </div>
                </Link>
              </TiltCard>
            </Reveal>
          </div>

          {/* 3-Role Strip */}
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Reveal delay={40}>
              <Link to="/register?role=tenant" className="flex h-full flex-col gap-2 rounded-2xl border border-[#EAE3D5] bg-[#FFFDF8] p-6 transition hover:-translate-y-0.5 hover:border-[#1B263B]">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#1B263B]">
                  <Home className="h-3.5 w-3.5" /> For Tenants
                </span>
                <strong className="text-lg font-bold text-[#1B263B]">Find a room &amp; dabba</strong>
                <p className="text-sm text-[#647084]">Compare rent + meal cost together and connect directly with zero brokerage.</p>
              </Link>
            </Reveal>

            <Reveal delay={100}>
              <Link to="/register?role=owner" className="flex h-full flex-col gap-2 rounded-2xl border border-[#EAE3D5] bg-[#FFFDF8] p-6 transition hover:-translate-y-0.5 hover:border-[#1B263B]">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#1B263B]">
                  <ShieldCheck className="h-3.5 w-3.5" /> For Owners
                </span>
                <strong className="text-lg font-bold text-[#1B263B]">List PG rooms directly</strong>
                <p className="text-sm text-[#647084]">Upload 5+ photos &amp; property documents, schedule visits, and accept tenants directly.</p>
              </Link>
            </Reveal>

            <Reveal delay={160}>
              <Link to="/register?role=cook" className="flex h-full flex-col gap-2 rounded-2xl border border-[#1B263B] bg-[#1B263B] p-6 text-white transition hover:-translate-y-0.5 hover:bg-[#131C2E]">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F59E0B]/20 px-2.5 py-0.5 text-xs font-semibold text-[#F59E0B]">
                  <Mic className="h-3.5 w-3.5" /> For Home Cooks
                </span>
                <strong className="text-lg font-bold">Sell meals by voice</strong>
                <p className="text-sm text-[#FFFDF8]/80">Tap the mic, speak today&apos;s menu in your language, and publish in one tap.</p>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Stitch Interactive Smart Living Match & Monthly Cost Calculator */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
              Smart Match &amp; Budget
            </span>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#1B263B] sm:text-4xl">
              Plan Your Monthly Living
            </h2>
            <p className="mt-2 text-sm text-[#647084] sm:text-base">
              Combine your room tier and daily dabba frequency to preview your real monthly cost with zero brokerage.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch">
          {/* Left Panel: Interactive Controls */}
          <Reveal delay={40} className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between gap-7 rounded-3xl border border-[#EAE3D5] bg-white p-6 sm:p-8 shadow-[0_12px_35px_rgba(27,38,59,0.06)]">
              <div>
                <span className="mb-3 block text-sm font-semibold text-[#1B263B]">
                  1. Select Room Tier
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { key: "budget", label: "Budget", rent: 3000 },
                      { key: "standard", label: "Standard", rent: 5500 },
                      { key: "premium", label: "Premium", rent: 11000 },
                    ] as const
                  ).map((t) => {
                    const active = calcTier === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setCalcTier(t.key)}
                        className={`relative rounded-xl border px-3 py-3 text-center transition-colors cursor-pointer ${
                          active
                            ? "border-[#1B263B] text-[#1B263B]"
                            : "border-[#EAE3D5] text-[#647084] hover:border-[#1B263B]/40"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="home-calc-tier"
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
                            className="absolute inset-0 rounded-xl bg-[#FEF3C7]"
                          />
                        )}
                        <span className="relative z-10 block text-sm font-bold">{t.label}</span>
                        <span className="relative z-10 mt-0.5 block text-xs font-semibold tabular-nums">
                          {formatRupees(t.rent)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <label htmlFor="home-meal-slider" className="text-sm font-semibold text-[#1B263B]">
                    2. Daily Dabba Meals
                  </label>
                  <span className="text-sm font-bold text-[#1B263B]">
                    {calcMeals} {calcMeals === 1 ? "Meal" : "Meals"} / Day
                  </span>
                </div>
                <input
                  id="home-meal-slider"
                  type="range"
                  min={1}
                  max={3}
                  step={1}
                  value={calcMeals}
                  onChange={(e) => setCalcMeals(Number(e.target.value) as 1 | 2 | 3)}
                  className="w-full accent-[#1B263B] cursor-pointer"
                />
                <div className="mt-2 flex justify-between text-xs text-[#647084]">
                  <span>1 Meal (₹2,700)</span>
                  <span>2 Meals (₹5,400)</span>
                  <span>3 Meals (₹8,100)</span>
                </div>
              </div>

              <div>
                <label htmlFor="home-calc-area" className="mb-2.5 block text-sm font-semibold text-[#1B263B]">
                  3. Your Location (Optional)
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B263B]" />
                  <input
                    id="home-calc-area"
                    type="text"
                    value={calcArea}
                    onChange={(e) => setCalcArea(e.target.value)}
                    placeholder="Enter city or area (e.g. Pune, Andheri, Koramangala)"
                    className="w-full rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] py-3 pl-10 pr-9 text-sm font-medium text-[#1B263B] placeholder:text-[#647084]/70 focus:border-[#1B263B] focus:outline-none"
                  />
                  {calcArea && (
                    <button
                      type="button"
                      onClick={() => setCalcArea("")}
                      aria-label="Clear location"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#647084] hover:bg-[#EAE3D5] hover:text-[#1B263B] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right Panel: Live Monthly Breakdown */}
          <Reveal delay={100} className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between rounded-3xl bg-[#1B263B] p-6 sm:p-8 text-white shadow-[0_20px_50px_-15px_rgba(27,38,59,0.45)]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-6">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                      Estimated Monthly Total
                    </span>
                    <motion.div
                      key={calcMonthlyTotal}
                      initial={{ opacity: 0.6, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mt-1 font-['Urbanist'] text-4xl font-bold tabular-nums sm:text-5xl"
                    >
                      {formatRupees(calcMonthlyTotal)}
                    </motion.div>
                  </div>
                  <span className="rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF8]">
                    ₹0 Brokerage Saved
                  </span>
                </div>

                <div className="space-y-3.5 py-6 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#FFFDF8]/75 capitalize">Room Stay ({calcTier})</span>
                    <span className="font-semibold tabular-nums">{formatRupees(calcRent)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#FFFDF8]/75">
                      Home-Cooked Dabba ({calcMeals} {calcMeals === 1 ? "Meal" : "Meals"}/Day)
                    </span>
                    <span className="font-semibold tabular-nums">{formatRupees(calcMealTotal)}</span>
                  </div>
                  {calcArea.trim() && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#FFFDF8]/75">Location</span>
                      <span className="font-semibold">{calcArea.trim()}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 p-5 backdrop-blur-sm">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[#F59E0B]">
                    Smart Living Match
                  </span>
                  <span className="font-medium text-white/85">Verified Rooms + Cooks</span>
                </div>
                <p className="mb-4 text-sm text-[#FFFDF8]/90">
                  {calcArea.trim()
                    ? `Find ${calcTier} stays in ${calcArea.trim()} paired with nearby home kitchens inside ${formatRupees(calcMonthlyTotal)}/mo.`
                    : `Find ${calcTier} stays paired with nearby home kitchens inside ${formatRupees(calcMonthlyTotal)}/mo.`}
                </p>
                <Link
                  to={
                    calcArea.trim()
                      ? `/match?area=${encodeURIComponent(calcArea.trim())}&rent=${calcRent}&meals=${calcMeals}`
                      : `/match?rent=${calcRent}&meals=${calcMeals}`
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#1B263B] transition hover:bg-[#F59E0B] hover:text-[#1B263B]"
                >
                  Find Matching Rooms <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative overflow-hidden bg-[#111827] px-4 py-16 text-white sm:px-6 sm:py-20 lg:px-8">
        <img
          src="/images/auth-brand.jpg"
          alt=""
          loading="lazy"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-br from-[#0F172A]/82 via-[#1B263B]/68 to-[#141D2E]/84"
        />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
                <Utensils className="h-3.5 w-3.5" /> Transparent workflow
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">How HomeBite works</h2>
            </div>
            <Link to="/about" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F59E0B] hover:underline">
              <CheckCircle2 className="h-4 w-4" /> Learn about our verification
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, idx) => (
              <Reveal key={s.num} delay={idx * 60}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className="h-full rounded-2xl border border-white/12 bg-white/5 p-6 backdrop-blur-sm transition hover:border-[#F59E0B]/55 hover:bg-white/10"
                >
                  <span className="inline-block rounded-full bg-[#F59E0B]/20 px-2.5 py-0.5 text-xs font-bold text-[#F59E0B]">
                    {s.num}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-white">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#FFFDF8]/75">{s.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      {/* Community Reviews — Centered Moving Marquee */}
      <section className="overflow-hidden bg-[#FFFDF8] py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
            Community Voices
          </span>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#1B263B] sm:text-4xl">
            Trusted by tenants, owners &amp; home cooks
          </h2>
          <p className="mt-2 text-sm text-[#647084] sm:text-base">
            Real feedback shared directly from our community.
          </p>
        </div>

        {marqueeReviews.length === 0 ? (
          <div className="mx-auto mt-8 max-w-xl px-4 text-center">
            <div className="rounded-2xl border border-[#EAE3D5] bg-white p-6 text-sm text-[#647084] shadow-xs">
              Verified reviews from tenants, homeowners, and home cooks will appear here as soon as they are approved by Admin.
            </div>
          </div>
        ) : (
          <div className="relative mx-auto mt-10 max-w-7xl overflow-hidden mask-[linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <motion.div
              animate={reduced ? undefined : { x: ["0%", "-50%"] }}
              transition={{
                duration: Math.max(20, marqueeReviews.length * 6),
                repeat: Infinity,
                ease: "linear",
              }}
              className="flex w-max gap-5"
            >
              {[...marqueeReviews, ...marqueeReviews].map((rev, idx) => (
                <div
                  key={`${rev.id}-${idx}`}
                  className="flex w-[320px] shrink-0 flex-col justify-between rounded-2xl border border-[#EAE3D5] bg-white p-6 shadow-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-0.5 text-[#F59E0B]">
                      {Array.from({ length: rev.rating }).map((_, s) => (
                        <Star key={s} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm leading-relaxed text-[#1B263B] line-clamp-4">
                      “{rev.comment}”
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-3 border-t border-[#EAE3D5] pt-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-[#1B263B] text-xs font-bold text-white shrink-0">
                      {rev.name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1B263B]">{rev.name}</p>
                      <p className="truncate text-xs text-[#647084]">{rev.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
