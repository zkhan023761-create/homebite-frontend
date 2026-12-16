import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, BedDouble, Check, CheckCircle2, ChevronDown, Home, MapPin, Mic, Search, ShieldCheck, Star, Utensils, Wallet, X } from "lucide-react";
import { apiGet } from "@/api/client";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { RoomCard } from "@/components/cards/RoomCard";
import { Reveal, Skeleton } from "@/components/common/Feedback";
import { Button } from "@/components/common/Button";
import { formatRupees, monthlyTotal } from "@/utils/cost";
import type { PaginatedResponse, PGListing, Review } from "@/types";

const DEFAULT_HOME_REVIEWS = [
  {
    id: "def-1",
    name: "Riya Sharma",
    role: "Tenant · Pune",
    rating: 5,
    comment: "Found a verified PG in Kothrud without paying a single rupee to brokers, plus a nearby tiffin cook.",
  },
  {
    id: "def-2",
    name: "Mr. Deshmukh",
    role: "Home Owner · Pune",
    rating: 5,
    comment: "Direct tenant enquiries with verified documents saved me weeks of broker follow-ups.",
  },
  {
    id: "def-3",
    name: "Sunita Tai",
    role: "Home Cook · Kothrud",
    rating: 5,
    comment: "I just speak my daily lunch menu in Marathi and students subscribe to my monthly dabba plan.",
  },
];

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
          open ? "bg-[#F8F7F2]" : "hover:bg-[#F8F7F2]/70"
        }`}
      >
        <span className="shrink-0 text-[#244C3B]">{icon}</span>
        <div className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#737A73]">
            {label}
          </span>
          <span className="mt-0.5 block truncate text-sm font-medium text-[#292D29]">
            {current?.label}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#737A73] transition-transform duration-200 ${
            open ? "rotate-180 text-[#244C3B]" : ""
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
            className="absolute left-0 bottom-full z-50 mb-2.5 min-w-57.5 max-h-56 overflow-y-auto rounded-2xl border border-[#E8EAE5] bg-white p-1.5 shadow-2xl"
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
                      ? "bg-[#244C3B] font-semibold text-white"
                      : "text-[#292D29] hover:bg-[#F8F7F2]"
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

export function HomePage() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const heroBgScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const heroContentY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const heroContentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);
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

    apiGet<PaginatedResponse<Review>>("/reviews?limit=12")
      .then((res) => setReviews(res.items || []))
      .catch(() => setReviews([]));
  }, []);

  const marqueeReviews = [
    ...reviews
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
      })),
    ...DEFAULT_HOME_REVIEWS,
  ];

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
      {/* Hero Section — Fullscreen Custom Spaces editorial composition */}
      <section ref={heroRef} className="relative flex min-h-dvh items-end overflow-x-clip bg-[#162F24] pb-16 pt-28 sm:pb-24">
        <motion.div
          role="img"
          aria-label="Morning light in a home kitchen beside a student's room"
          initial={reduced ? false : { scale: 1.07, opacity: 0.85 }}
          animate={reduced ? undefined : { scale: 1, opacity: 1 }}
          transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
          style={reduced ? { backgroundImage: "url('/images/hero.jpg')" } : { backgroundImage: "url('/images/hero.jpg')", y: heroBgY, scale: heroBgScale }}
          className="absolute inset-0 bg-cover bg-center will-change-transform"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-[#0E1D17]/92 via-[#0E1D17]/48 to-[#0E1D17]/35"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 20 }}
            animate={reduced ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={reduced ? undefined : { y: heroContentY, opacity: heroContentOpacity }}
            className="max-w-4xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#F8F7F2] backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#D9A86C]" />
              For students and working professionals new to a city
            </div>

            <h1 className="mt-5 font-['Manrope'] text-4xl font-bold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-[68px]">
              Rooms without brokers.
              <span className="block text-[#F8F7F2]/95">Meals from home.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#F8F7F2]/80 sm:text-lg">
              Find a PG room listed directly by its owner, homemade dabba meals from nearby cooks, and your real monthly cost in one place.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              role="search"
              aria-label="Search rooms"
              className="relative z-30 mt-7 grid grid-cols-1 gap-2 rounded-2xl border border-white bg-white/95 p-2 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_0.95fr_auto] lg:items-center lg:gap-1"
            >
              <label className="group flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors focus-within:bg-[#F8F7F2] lg:border-r lg:border-[#E8EAE5] lg:rounded-r-none">
                <MapPin className="h-4 w-4 shrink-0 text-[#244C3B]" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#737A73]">
                    Area or city
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Kothrud, Pune"
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-[#292D29] placeholder:text-[#737A73]/70 focus:outline-none"
                    />
                    {area && (
                      <button
                        type="button"
                        onClick={() => setArea("")}
                        aria-label="Clear area"
                        className="rounded-full p-0.5 text-[#737A73] hover:bg-[#E8EAE5] hover:text-[#292D29] cursor-pointer"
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
                className="lg:border-r lg:border-[#E8EAE5]"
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
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#F8F7F2]/80">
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
                          ? "bg-[#D9A86C] text-[#292D29]"
                          : "bg-white/15 text-[#D9A86C] backdrop-blur-md"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>{b.label}</span>
                  </motion.div>
                );
              })}
            </div>

            <p className="mt-3.5 text-xs text-[#F8F7F2]/75">
              Example: ₹3,000 rent + 2 meals/day at ₹100 for 30 days = ₹9,000/month.{" "}
              <Link to="/calculator" className="font-semibold text-[#D9A86C] underline underline-offset-2 hover:text-white">
                Try the calculator
              </Link>
            </p>
          </motion.div>
        </div>
      </section>

      {/* Featured Homes */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-[#EAF1ED] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#244C3B]">
              Direct from owners · Zero brokerage
            </span>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#292D29] sm:text-4xl">
              Homes ready to book
            </h2>
          </div>
          <Link
            to="/rooms"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#244C3B] px-5 text-sm font-semibold text-white transition hover:bg-[#1B3A2D]"
          >
            Browse all rooms <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingHomes ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="overflow-hidden rounded-[20px] border border-[#E8EAE5] bg-white p-4">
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
                  className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-[#E8EAE5] bg-white transition-all duration-300 hover:-translate-y-1.5 hover:border-[#244C3B] hover:shadow-xl"
                >
                  <div className="relative aspect-16/10 overflow-hidden bg-[#1B3A2D]">
                    <img src={item.img} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${item.category === "premium" ? "bg-[#D9A86C] text-[#292D29]" : "bg-white/95 text-[#244C3B]"}`}>
                      {item.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-5">
                    <h3 className="text-base font-bold text-[#292D29]">{item.title}</h3>
                    <p className="text-xs text-[#737A73]">{item.area}, {item.city} · {item.roomType}</p>
                    <p className="mt-1 text-xl font-bold text-[#292D29] tabular-nums">
                      {formatRupees(item.rent)} <span className="text-xs font-normal text-[#737A73]">/month</span>
                    </p>
                    <p className="text-xs font-medium text-[#244C3B] tabular-nums">
                      With 2 meals ≈ {formatRupees(monthlyTotal({ rent: item.rent, mealPrice: 100, mealsPerDay: 2, days: 30 }))}/mo
                    </p>
                    <span className="mt-auto inline-flex h-8 w-fit items-center rounded-full bg-[#EAF1ED] px-3.5 text-xs font-semibold text-[#244C3B] transition group-hover:bg-[#244C3B] group-hover:text-white">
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
      <section className="border-y border-[#E8EAE5] bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-[#EAF1ED] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#244C3B]">
                Ghar ka dabba · Local kitchens
              </span>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#292D29] sm:text-4xl">
                Fresh meals from nearby home cooks
              </h2>
            </div>
            <Link
              to="/cooks"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#244C3B] bg-white px-5 text-sm font-semibold text-[#244C3B] transition hover:bg-[#F2F6F4]"
            >
              Explore home cooks <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal delay={0}>
              <TiltCard>
                <Link
                  to="/cooks?plan=monthly"
                  className="group relative flex min-h-75 items-end overflow-hidden rounded-3xl bg-[#183428] p-7 text-white shadow-sm transition hover:shadow-xl"
                >
                  <img
                    src="/images/meals-monthly.jpg"
                    alt="Monthly steel dabba tiffin meal plan"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#0E1D17]/92 via-[#0E1D17]/45 to-transparent" />
                  <div className="relative z-10 max-w-md space-y-2">
                    <span className="inline-block rounded-full bg-[#D9A86C] px-3 py-1 text-xs font-bold text-[#292D29]">
                      Monthly Dabba
                    </span>
                    <h3 className="text-2xl font-bold">Monthly Meal Plans</h3>
                    <p className="text-sm text-[#F8F7F2]/85">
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
                  className="group relative flex min-h-75 items-end overflow-hidden rounded-3xl bg-[#183428] p-7 text-white shadow-sm transition hover:shadow-xl"
                >
                  <img
                    src="/images/meals-today.jpg"
                    alt="Today's fresh home-cooked thali"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#0E1D17]/92 via-[#0E1D17]/45 to-transparent" />
                  <div className="relative z-10 max-w-md space-y-2">
                    <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-bold text-[#244C3B]">
                      Updated Daily
                    </span>
                    <h3 className="text-2xl font-bold">Today&apos;s Home Menu</h3>
                    <p className="text-sm text-[#F8F7F2]/85">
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
              <Link to="/register?role=tenant" className="flex h-full flex-col gap-2 rounded-2xl border border-[#E8EAE5] bg-[#F8F7F2] p-6 transition hover:-translate-y-0.5 hover:border-[#244C3B]">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#EAF1ED] px-2.5 py-0.5 text-xs font-semibold text-[#244C3B]">
                  <Home className="h-3.5 w-3.5" /> For Tenants
                </span>
                <strong className="text-lg font-bold text-[#292D29]">Find a room &amp; dabba</strong>
                <p className="text-sm text-[#737A73]">Compare rent + meal cost together and connect directly with zero brokerage.</p>
              </Link>
            </Reveal>

            <Reveal delay={100}>
              <Link to="/register?role=owner" className="flex h-full flex-col gap-2 rounded-2xl border border-[#E8EAE5] bg-[#F8F7F2] p-6 transition hover:-translate-y-0.5 hover:border-[#244C3B]">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#EAF1ED] px-2.5 py-0.5 text-xs font-semibold text-[#244C3B]">
                  <ShieldCheck className="h-3.5 w-3.5" /> For Owners
                </span>
                <strong className="text-lg font-bold text-[#292D29]">List PG rooms directly</strong>
                <p className="text-sm text-[#737A73]">Upload 5+ photos &amp; property documents, schedule visits, and accept tenants directly.</p>
              </Link>
            </Reveal>

            <Reveal delay={160}>
              <Link to="/register?role=cook" className="flex h-full flex-col gap-2 rounded-2xl border border-[#244C3B] bg-[#244C3B] p-6 text-white transition hover:-translate-y-0.5 hover:bg-[#1B3A2D]">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#D9A86C]/20 px-2.5 py-0.5 text-xs font-semibold text-[#D9A86C]">
                  <Mic className="h-3.5 w-3.5" /> For Home Cooks
                </span>
                <strong className="text-lg font-bold">Sell meals by voice</strong>
                <p className="text-sm text-[#F8F7F2]/80">Tap the mic, speak today&apos;s menu in your language, and publish in one tap.</p>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Stitch Interactive Smart Living Match & Monthly Cost Calculator */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="inline-block rounded-full bg-[#EAF1ED] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#244C3B]">
              Smart Match &amp; Budget
            </span>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#292D29] sm:text-4xl">
              Plan Your Monthly Living
            </h2>
            <p className="mt-2 text-sm text-[#737A73] sm:text-base">
              Combine your room tier and daily dabba frequency to preview your real monthly cost with zero brokerage.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch">
          {/* Left Panel: Interactive Controls */}
          <Reveal delay={40} className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between gap-7 rounded-3xl border border-[#E8EAE5] bg-white p-6 sm:p-8 shadow-[0_12px_35px_rgba(41,45,41,0.06)]">
              <div>
                <span className="mb-3 block text-sm font-semibold text-[#292D29]">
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
                            ? "border-[#244C3B] text-[#244C3B]"
                            : "border-[#E8EAE5] text-[#737A73] hover:border-[#244C3B]/40"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="home-calc-tier"
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
                            className="absolute inset-0 rounded-xl bg-[#EAF1ED]"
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
                  <label htmlFor="home-meal-slider" className="text-sm font-semibold text-[#292D29]">
                    2. Daily Dabba Meals
                  </label>
                  <span className="text-sm font-bold text-[#244C3B]">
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
                  className="w-full accent-[#244C3B] cursor-pointer"
                />
                <div className="mt-2 flex justify-between text-xs text-[#737A73]">
                  <span>1 Meal (₹2,700)</span>
                  <span>2 Meals (₹5,400)</span>
                  <span>3 Meals (₹8,100)</span>
                </div>
              </div>

              <div>
                <label htmlFor="home-calc-area" className="mb-2.5 block text-sm font-semibold text-[#292D29]">
                  3. Your Location (Optional)
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#244C3B]" />
                  <input
                    id="home-calc-area"
                    type="text"
                    value={calcArea}
                    onChange={(e) => setCalcArea(e.target.value)}
                    placeholder="Enter city or area (e.g. Pune, Andheri, Koramangala)"
                    className="w-full rounded-xl border border-[#E8EAE5] bg-[#F8F7F2] py-3 pl-10 pr-9 text-sm font-medium text-[#292D29] placeholder:text-[#737A73]/70 focus:border-[#244C3B] focus:outline-none"
                  />
                  {calcArea && (
                    <button
                      type="button"
                      onClick={() => setCalcArea("")}
                      aria-label="Clear location"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#737A73] hover:bg-[#E8EAE5] hover:text-[#292D29] cursor-pointer"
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
            <div className="flex h-full flex-col justify-between rounded-3xl bg-[#244C3B] p-6 sm:p-8 text-white shadow-[0_20px_50px_-15px_rgba(36,76,59,0.45)]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-6">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#D9A86C]">
                      Estimated Monthly Total
                    </span>
                    <motion.div
                      key={calcMonthlyTotal}
                      initial={{ opacity: 0.6, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mt-1 font-['Manrope'] text-4xl font-bold tabular-nums sm:text-5xl"
                    >
                      {formatRupees(calcMonthlyTotal)}
                    </motion.div>
                  </div>
                  <span className="rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-[#F8F7F2]">
                    ₹0 Brokerage Saved
                  </span>
                </div>

                <div className="space-y-3.5 py-6 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#F8F7F2]/75 capitalize">Room Stay ({calcTier})</span>
                    <span className="font-semibold tabular-nums">{formatRupees(calcRent)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#F8F7F2]/75">
                      Home-Cooked Dabba ({calcMeals} {calcMeals === 1 ? "Meal" : "Meals"}/Day)
                    </span>
                    <span className="font-semibold tabular-nums">{formatRupees(calcMealTotal)}</span>
                  </div>
                  {calcArea.trim() && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#F8F7F2]/75">Location</span>
                      <span className="font-semibold">{calcArea.trim()}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 p-5 backdrop-blur-sm">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[#D9A86C]">
                    Smart Living Match
                  </span>
                  <span className="font-medium text-white/85">Verified Rooms + Cooks</span>
                </div>
                <p className="mb-4 text-sm text-[#F8F7F2]/90">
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
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#244C3B] transition hover:bg-[#D9A86C] hover:text-[#292D29]"
                >
                  Find Matching Rooms <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative overflow-hidden bg-[#183428] px-4 py-16 text-white sm:px-6 sm:py-20 lg:px-8">
        <img
          src="/images/auth-brand.jpg"
          alt=""
          loading="lazy"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-br from-[#183428]/78 via-[#244C3B]/65 to-[#162F24]/80"
        />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9A86C]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#D9A86C]">
                <Utensils className="h-3.5 w-3.5" /> Transparent workflow
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">How HomeBite works</h2>
            </div>
            <Link to="/about" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D9A86C] hover:underline">
              <CheckCircle2 className="h-4 w-4" /> Learn about our verification
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, idx) => (
              <Reveal key={s.num} delay={idx * 60}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className="h-full rounded-2xl border border-white/12 bg-white/5 p-6 backdrop-blur-sm transition hover:border-[#D9A86C]/55 hover:bg-white/10"
                >
                  <span className="inline-block rounded-full bg-[#D9A86C]/20 px-2.5 py-0.5 text-xs font-bold text-[#D9A86C]">
                    {s.num}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-white">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#F8F7F2]/75">{s.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      {/* Community Reviews — Centered Moving Marquee */}
      <section className="overflow-hidden bg-[#F8F7F2] py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <span className="inline-block rounded-full bg-[#EAF1ED] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#244C3B]">
            Community Voices
          </span>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#292D29] sm:text-4xl">
            Trusted by tenants, owners &amp; home cooks
          </h2>
          <p className="mt-2 text-sm text-[#737A73] sm:text-base">
            Real feedback shared directly from our community.
          </p>
        </div>

        <div className="relative mx-auto mt-10 max-w-7xl overflow-hidden mask-[linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
          <motion.div
            animate={reduced ? undefined : { x: ["0%", "-50%"] }}
            transition={{
              duration: Math.max(24, marqueeReviews.length * 6),
              repeat: Infinity,
              ease: "linear",
            }}
            className="flex w-max gap-5"
          >
            {[...marqueeReviews, ...marqueeReviews].map((rev, idx) => (
              <div
                key={`${rev.id}-${idx}`}
                className="flex w-[320px] shrink-0 flex-col justify-between rounded-2xl border border-[#E8EAE5] bg-white p-6 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-0.5 text-[#D9A86C]">
                    {Array.from({ length: rev.rating }).map((_, s) => (
                      <Star key={s} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-[#292D29] line-clamp-4">
                    “{rev.comment}”
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-3 border-t border-[#E8EAE5] pt-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-[#244C3B] text-xs font-bold text-white shrink-0">
                    {rev.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#292D29]">{rev.name}</p>
                    <p className="truncate text-xs text-[#737A73]">{rev.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>
    </PublicLayout>
  );
}
