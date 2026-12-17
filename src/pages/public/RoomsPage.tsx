import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import { apiGet } from "@/api/client";
import { useScrollLock } from "@/hooks/useScrollLock";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { RoomCard } from "@/components/cards/RoomCard";
import { Button } from "@/components/common/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/Feedback";
import { LogoLoader } from "@/components/common/LogoLoader";
import { FloatingInput, FloatingSelect } from "@/components/common/FloatingField";
import { Pagination } from "@/components/common/Pagination";
import { useWishlist } from "@/contexts/WishlistContext";
import { COST_DISCLAIMER } from "@/utils/cost";
import type { PaginatedResponse, PGListing } from "@/types";

export function RoomsPage() {
  const [searchParams] = useSearchParams();
  const { isSaved, toggleSave } = useWishlist();

  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [area, setArea] = useState(searchParams.get("area") || "");
  const [minRent, setMinRent] = useState(searchParams.get("minRent") || "");
  const [maxRent, setMaxRent] = useState(searchParams.get("maxRent") || "");
  const [roomType, setRoomType] = useState(searchParams.get("type") || searchParams.get("roomType") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [facilities, setFacilities] = useState<Record<string, boolean>>({
    ac: false,
    attachedBathroom: false,
    wifi: false,
    furnished: false,
    laundry: false,
    food: false,
    security: false,
    vegFood: false,
  });
  const [genderSpecific, setGenderSpecific] = useState("any");
  const [maxDistance, setMaxDistance] = useState("");

  const [items, setItems] = useState<PGListing[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useScrollLock(drawerOpen);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (area.trim()) params.set("area", area.trim());
    if (minRent) params.set("minRent", minRent);
    if (maxRent) params.set("maxRent", maxRent);
    if (roomType) params.set("roomType", roomType);
    if (sort) params.set("sort", sort === "distance" ? "distance_asc" : sort);
    if (maxDistance) params.set("maxDistance", maxDistance);
    if (genderSpecific !== "any") params.set("genderSpecific", genderSpecific);
    Object.entries(facilities).forEach(([k, v]) => {
      if (v) params.set(k, "true");
    });
    params.set("page", String(page));
    params.set("limit", "9");

    try {
      const res = await apiGet<PaginatedResponse<PGListing>>(`/pgs?${params.toString()}`);
      setItems(res.items || []);
      setTotal(res.pagination?.total ?? res.items?.length ?? 0);
      setTotalPages(res.pagination?.totalPages ?? 1);
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to load rooms.");
    } finally {
      setLoading(false);
    }
  }, [area, category, facilities, genderSpecific, maxDistance, maxRent, minRent, page, roomType, sort]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchRooms();
    }, 250);
    return () => clearTimeout(t);
  }, [fetchRooms]);

  function resetFilters() {
    setCategory("all");
    setArea("");
    setMinRent("");
    setMaxRent("");
    setRoomType("");
    setSort("newest");
    setMaxDistance("");
    setGenderSpecific("any");
    setFacilities({ ac: false, attachedBathroom: false, wifi: false, furnished: false, laundry: false, food: false, security: false, vegFood: false });
    setPage(1);
  }

  return (
    <PublicLayout>
      <section className="relative flex min-h-[300px] sm:min-h-[360px] items-end overflow-hidden bg-[#131C2E] px-4 py-14 sm:py-20 text-white sm:px-6 lg:px-8">
        <img
          src="/images/rooms-premium.jpg"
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
          <span className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">Direct from owners · Zero brokerage</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Explore verified PG rooms &amp; flats</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFFDF8]/80 sm:text-base">
            Filter by budget, area, room type, and facilities.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Filter Bar */}
        <div className="mb-6 rounded-2xl border border-[#EAE3D5] bg-white p-4 shadow-(--shadow-soft)">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All" },
              { id: "budget", label: "Budget" },
              { id: "standard", label: "Standard" },
              { id: "premium", label: "Premium" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id);
                  setPage(1);
                }}
                className={`h-8 rounded-full px-3.5 text-xs font-semibold transition ${
                  category === tab.id
                    ? "bg-[#1B263B] text-white"
                    : "border border-[#EAE3D5] bg-[#FFFDF8] text-[#1B263B] hover:border-[#1B263B]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr_auto_auto]">
            <FloatingInput
              compact
              label="Area or city"
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setPage(1);
              }}
            />
            <FloatingInput
              compact
              type="number"
              label="Min rent (₹)"
              value={minRent}
              onChange={(e) => {
                setMinRent(e.target.value);
                setPage(1);
              }}
            />
            <FloatingInput
              compact
              type="number"
              label="Max rent (₹)"
              value={maxRent}
              onChange={(e) => {
                setMaxRent(e.target.value);
                setPage(1);
              }}
            />
            <FloatingSelect
              compact
              label="Room type"
              value={roomType}
              onChange={(e) => {
                setRoomType(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any room</option>
              <option value="single">Single</option>
              <option value="shared">Shared</option>
              <option value="pg">PG</option>
              <option value="flat">Full flat</option>
            </FloatingSelect>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)} className="h-10.5">
              <SlidersHorizontal className="h-4 w-4" /> More filters
            </Button>
            <Button variant="ghost" onClick={resetFilters} className="h-10.5">
              Reset
            </Button>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#1B263B] tabular-nums">{total} rooms available</span>
          <div className="w-48">
            <FloatingSelect compact label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="rent_asc">Rent: Low to high</option>
              <option value="rent_desc">Rent: High to low</option>
            </FloatingSelect>
          </div>
        </div>

        {area.trim() && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE3D5] bg-white px-4 py-3 text-sm">
            <span className="text-[#1B263B]">
              Showing all rooms matching <strong className="text-[#1B263B]">“{area.trim()}”</strong> (area, city, or title).
            </span>
            <Link
              to={`/cooks?area=${encodeURIComponent(area.trim())}`}
              className="font-semibold text-[#1B263B] hover:underline"
            >
              Also see home cooks in {area.trim()} →
            </Link>
          </div>
        )}

        {error && <ErrorState message={error} onRetry={fetchRooms} />}

        {loading ? (
          <div className="space-y-6">
            <LogoLoader label="Finding verified rooms…" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-[20px] border border-[#EAE3D5] bg-white p-4">
                  <Skeleton height={180} />
                  <Skeleton height={20} className="mt-4 w-2/3" />
                  <Skeleton height={16} className="mt-2 w-1/2" />
                </div>
              ))}
            </div>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No rooms match these filters"
            description="Try a higher budget or a wider area."
            actionLabel="Reset filters"
            onAction={resetFilters}
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((pg, idx) => (
                <RoomCard
                  key={pg.id || pg._id}
                  pg={pg}
                  index={idx}
                  saved={isSaved(pg.id || pg._id || "")}
                  onToggleSave={() => toggleSave(pg)}
                />
              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemLabel="rooms"
              onPageChange={(next) => {
                setPage(next);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />

            <p className="mt-4 text-xs text-[#647084]">{COST_DISCLAIMER}</p>
          </>
        )}
      </div>

      {/* More Filters Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-[#1B263B]/45" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white p-6 shadow-2xl overscroll-contain">
            <div className="mb-5 flex items-center justify-between border-b border-[#EAE3D5] pb-3">
              <h2 className="text-lg font-bold text-[#1B263B]">More filters</h2>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[#FFFDF8]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ["ac", "AC"],
                  ["attachedBathroom", "Attached bathroom"],
                  ["wifi", "Wi-Fi"],
                  ["furnished", "Furnished"],
                  ["laundry", "Laundry"],
                  ["food", "Food included"],
                  ["security", "Security"],
                  ["vegFood", "Veg food nearby"],
                ].map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#EAE3D5] p-2.5 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(facilities[key])}
                      onChange={(e) => setFacilities((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="accent-[#1B263B]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <FloatingSelect label="Gender preference" value={genderSpecific} onChange={(e) => setGenderSpecific(e.target.value)}>
                <option value="any">Any</option>
                <option value="female">Women</option>
                <option value="male">Men</option>
              </FloatingSelect>
            </div>
            <Button fullWidth onClick={() => setDrawerOpen(false)} className="mt-4">
              Apply filters
            </Button>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
