import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, MapPin } from "lucide-react";
import { SimTag } from "@/components/common/StatusBadge";
import { useWishlist } from "@/contexts/WishlistContext";
import { formatRupees, monthlyTotal } from "@/utils/cost";
import type { PGListing } from "@/types";

const FALLBACK_PHOTOS = [
  "/images/rooms-budget.jpg",
  "/images/rooms-standard.jpg",
  "/images/rooms-premium.jpg",
  "/images/rooms-campus.jpg",
];

export function RoomCard({
  pg,
  index = 0,
  saved,
  onToggleSave,
}: {
  pg: PGListing;
  index?: number;
  saved?: boolean;
  onToggleSave?: (id: string) => void;
}) {
  const { isSaved, toggleSave } = useWishlist();
  const id = pg.id || pg._id || "";
  const isRoomSaved = saved !== undefined ? saved : isSaved(id);
  const est = monthlyTotal({ rent: pg.rent, mealPrice: 100, mealsPerDay: 2, days: 30 });
  const photo = pg.photos?.[0] || FALLBACK_PHOTOS[index % FALLBACK_PHOTOS.length];
  const facilities = Object.entries(pg.facilities || {})
    .filter(([, v]) => Boolean(v))
    .map(([k]) => k.replace(/([A-Z])/g, " $1"))
    .slice(0, 3);
  const checks = [
    pg.verification?.photosSubmitted,
    pg.verification?.listingReviewed,
    pg.verification?.ownerIdentityChecked,
    pg.verification?.authorisationChecked,
  ].filter(Boolean).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.65, delay: Math.min((index % 8) * 0.09, 0.45), ease: [0.16, 1, 0.3, 1] }}
      className="h-full"
    >
      <Link
        to={`/pg/${id}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#EAE3D5] bg-white shadow-[0_4px_18px_rgba(27,38,59,0.05)] transition-all duration-300 hover:border-[#1B263B]/45 hover:shadow-[0_24px_48px_-16px_rgba(27,38,59,0.22)]"
      >
      <div className="relative aspect-16/10 overflow-hidden bg-[#131C2E]">
        <img
          src={photo}
          alt={pg.title}
          loading="lazy"
          onError={(e) => {
            const fallback = FALLBACK_PHOTOS[index % FALLBACK_PHOTOS.length];
            if (!e.currentTarget.src.endsWith(fallback)) {
              e.currentTarget.src = fallback;
            }
          }}
          className="h-full w-full object-cover transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.07]"
        />
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
            pg.category === "premium"
              ? "bg-[#F59E0B] text-[#1B263B]"
              : "bg-white/95 text-[#1B263B]"
          }`}
        >
          {pg.category}
        </span>

        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          animate={isRoomSaved ? { scale: [1, 1.35, 1] } : { scale: 1 }}
          transition={{ duration: 0.32, ease: [0.34, 1.56, 0.64, 1] }}
          aria-label={isRoomSaved ? "Remove from wishlist" : "Save to wishlist"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (onToggleSave) {
              onToggleSave(id);
            } else {
              toggleSave(pg);
            }
          }}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/92 text-[#1B263B] shadow-sm transition hover:scale-105 cursor-pointer"
        >
          <Heart className={`h-4 w-4 ${isRoomSaved ? "fill-[#D32F2F] text-[#D32F2F]" : ""}`} />
        </motion.button>
      </div>

      {/* Sweep-to-top subtle overlay */}
      <div className="relative z-10 flex flex-1 flex-col gap-2 overflow-hidden p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 translate-y-full bg-linear-to-t from-[#1B263B]/6 to-[#F59E0B]/4 transition-transform duration-300 group-hover:translate-y-0"
        />

        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-bold text-[#1B263B]">{pg.title}</h3>
          {pg.sample && <SimTag label="Sample" />}
        </div>

        <p className="flex items-center gap-1 text-xs text-[#647084]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1B263B]" />
          <span className="truncate">
            {pg.area}, {pg.city}
          </span>
        </p>

        <div className="mt-1 flex items-baseline gap-1">
          <strong className="text-xl font-bold text-[#1B263B] tabular-nums">{formatRupees(pg.rent)}</strong>
          <span className="text-xs text-[#647084]">/month · {pg.roomType}</span>
        </div>

        {facilities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {facilities.map((f) => (
              <span
                key={f}
                className="rounded-md border border-[#EAE3D5] bg-[#FFFDF8] px-2 py-0.5 text-[11px] font-medium capitalize text-[#1B263B]"
              >
                {f}
              </span>
            ))}
          </div>
        )}

        <p className="text-xs font-medium text-[#1B263B] tabular-nums">
          With 2 meals ≈ {formatRupees(est)}/mo (est.)
        </p>

        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-xs font-medium text-[#287A4B]">{checks} of 4 checks</span>
          <span className="inline-flex h-8 items-center rounded-full bg-[#FEF3C7] px-3.5 text-xs font-semibold text-[#1B263B] transition-all duration-200 group-hover:bg-[#1B263B] group-hover:text-white">
            View Details →
          </span>
        </div>
      </div>
    </Link>
    </motion.div>
  );
}
