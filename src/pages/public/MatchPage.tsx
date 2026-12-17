import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Minus, Plus, Sparkles, SlidersHorizontal } from "lucide-react";
import { apiGet, apiPost } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { RoomCard } from "@/components/cards/RoomCard";
import { Button } from "@/components/common/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/Feedback";
import { FloatingInput, FloatingSelect, FloatingTextarea } from "@/components/common/FloatingField";
import { COST_DISCLAIMER, formatRupees, monthlyTotal } from "@/utils/cost";
import type { MatchCombo, PaginatedResponse, PGListing } from "@/types";

export function MatchPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  // Budget Calculator State
  const [rent, setRent] = useState(() => Number(searchParams.get("rent")) || 5500);
  const [mealPrice, setMealPrice] = useState(100);
  const [mealsPerDay, setMealsPerDay] = useState(() => Number(searchParams.get("meals")) || 2);
  const [days, setDays] = useState(30);

  // Smart Match Preferences State
  const [city, setCity] = useState(() => searchParams.get("city") || "");
  const [area, setArea] = useState(() => searchParams.get("area") || "");
  const [roomPreference, setRoomPreference] = useState("");
  const [foodPreference, setFoodPreference] = useState("veg");
  const [note, setNote] = useState("");

  // Live Matching Rooms (always available based on budget + filters)
  const [matchingRooms, setMatchingRooms] = useState<PGListing[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);

  // AI Smart Match Combos (Room + Cook)
  const [matchLoading, setMatchLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<MatchCombo[] | null>(null);

  const foodTotal = mealPrice * mealsPerDay * days;
  const total = monthlyTotal({ rent, mealPrice, mealsPerDay, days });
  const rentPct = total > 0 ? Math.round((rent / total) * 100) : 50;
  const foodPct = 100 - rentPct;

  useEffect(() => {
    document.title = "Budget Calculator & Smart Match · HomeBite";
  }, []);

  const fetchMatchingRooms = useCallback(async () => {
    setRoomsLoading(true);
    try {
      const qs = new URLSearchParams();
      if (city.trim()) qs.set("city", city.trim());
      if (area.trim()) qs.set("area", area.trim());
      if (rent > 0) qs.set("maxRent", String(rent));
      if (roomPreference) qs.set("roomType", roomPreference);
      if (foodPreference === "veg" || foodPreference === "jain") qs.set("vegFood", "true");
      qs.set("limit", "6");

      const res = await apiGet<PaginatedResponse<PGListing>>(`/pgs?${qs.toString()}`);
      setMatchingRooms(res.items || []);
    } catch {
      setMatchingRooms([]);
    } finally {
      setRoomsLoading(false);
    }
  }, [area, city, foodPreference, rent, roomPreference]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchMatchingRooms();
    }, 280);
    return () => clearTimeout(t);
  }, [fetchMatchingRooms]);

  async function findMatch(e: FormEvent) {
    e.preventDefault();
    void fetchMatchingRooms();

    if (!user || user.role !== "tenant") {
      setError("");
      return;
    }

    setMatchLoading(true);
    setError("");
    try {
      const body: Record<string, unknown> = {
        city: city.trim() || "Pune",
        area: area.trim(),
        monthlyBudget: total || 12000,
        foodPreference,
        note: note.trim(),
      };
      if (roomPreference) body.roomPreference = roomPreference;
      const res = await apiPost<{ results: MatchCombo[] }>("/match", body);
      setResults(res.results || []);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setMatchLoading(false);
    }
  }

  return (
    <PublicLayout>
      <section className="relative flex min-h-75 sm:min-h-90 items-end overflow-hidden bg-[#131C2E] px-4 py-14 sm:py-20 text-white sm:px-6 lg:px-8">
        <img
          src="/images/rooms-standard.jpg"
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
          <span className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
            Budget Calculator &amp; Smart Match
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Calculate your budget &amp; see matching rooms
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFFDF8]/80 sm:text-base">
            Set your monthly PG rent and daily meal plan—rooms and home cook pairs update live to fit your budget.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-7 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
          {/* Left Unified Calculator + Preferences Form */}
          <form
            onSubmit={findMatch}
            className="space-y-5 rounded-2xl border border-[#EAE3D5] bg-white p-6 shadow-(--shadow-soft)"
          >
            {/* Monthly Budget Summary Card */}
            <div className="rounded-2xl bg-[#1B263B] p-5 text-white">
              <div className="flex items-center justify-between text-xs text-white/75">
                <span>Estimated Monthly Total</span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-[#F59E0B]">
                  {rentPct}% Rent · {foodPct}% Food
                </span>
              </div>
              <div className="mt-1 text-3xl font-bold tabular-nums">
                {formatRupees(total)}
              </div>
              <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-white/15">
                <div className="bg-[#F59E0B] transition-all" style={{ width: `${rentPct}%` }} />
                <div className="bg-white/80 transition-all" style={{ width: `${foodPct}%` }} />
              </div>
              <div className="mt-2.5 flex justify-between text-xs text-white/80 tabular-nums">
                <span>Max Rent: {formatRupees(rent)}</span>
                <span>Meals: {formatRupees(foodTotal)}</span>
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4">
              <div>
                <FloatingInput
                  compact
                  type="number"
                  label="Max monthly PG rent (₹)"
                  value={rent}
                  onChange={(e) => setRent(Math.max(0, Number(e.target.value || 0)))}
                />
                <input
                  type="range"
                  aria-label="Max monthly PG rent slider"
                  min={1500}
                  max={20000}
                  step={500}
                  value={Math.min(20000, Math.max(1500, rent))}
                  onChange={(e) => setRent(Number(e.target.value))}
                  className="mt-2 w-full accent-[#1B263B] cursor-pointer"
                />
              </div>

              <div>
                <FloatingInput
                  compact
                  type="number"
                  label="Price per meal (₹)"
                  value={mealPrice}
                  onChange={(e) => setMealPrice(Math.max(0, Number(e.target.value || 0)))}
                />
                <input
                  type="range"
                  aria-label="Price per meal slider"
                  min={40}
                  max={250}
                  step={10}
                  value={Math.min(250, Math.max(40, mealPrice))}
                  onChange={(e) => setMealPrice(Number(e.target.value))}
                  className="mt-2 w-full accent-[#1B263B] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#EAE3D5] bg-[#FFFDF8]/60 px-3 py-2">
                  <span className="block text-[11px] font-medium text-[#647084]">
                    Meals / day
                  </span>
                  <div className="mt-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setMealsPerDay((v) => Math.max(0, v - 1))}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-[#EAE3D5] bg-white cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <strong className="text-sm tabular-nums">{mealsPerDay}</strong>
                    <button
                      type="button"
                      onClick={() => setMealsPerDay((v) => Math.min(3, v + 1))}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-[#EAE3D5] bg-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <FloatingInput
                  compact
                  type="number"
                  label="Days / month"
                  min={1}
                  max={31}
                  value={days}
                  onChange={(e) => setDays(Math.min(31, Math.max(1, Number(e.target.value || 1))))}
                />
              </div>
            </div>

            <div className="border-t border-[#EAE3D5] pt-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1B263B]">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Room &amp; Cook Filters
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <FloatingInput compact label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
                <FloatingInput compact label="Area or neighbourhood" value={area} onChange={(e) => setArea(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <FloatingSelect compact label="Room type" value={roomPreference} onChange={(e) => setRoomPreference(e.target.value)}>
                  <option value="">Any</option>
                  <option value="single">Single</option>
                  <option value="shared">Shared</option>
                  <option value="pg">PG</option>
                  <option value="flat">Full flat</option>
                </FloatingSelect>
                <FloatingSelect compact label="Food preference" value={foodPreference} onChange={(e) => setFoodPreference(e.target.value)}>
                  <option value="veg">Veg</option>
                  <option value="nonveg">Non-veg</option>
                  <option value="jain">Jain</option>
                </FloatingSelect>
              </div>

              <FloatingTextarea label="Optional note (e.g. quiet place, veg food)" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>

            {user?.role === "tenant" ? (
              <Button type="submit" fullWidth loading={matchLoading}>
                <Sparkles className="h-4 w-4" />
                Run Smart Room + Cook Match
              </Button>
            ) : (
              <div className="space-y-2">
                <Button type="submit" fullWidth>
                  Update Matching Rooms
                </Button>
                {!user && (
                  <Link to="/login?next=/match" className="block text-center text-xs font-semibold text-[#1B263B] hover:underline">
                    Sign in as Tenant for AI Room + Cook pairings →
                  </Link>
                )}
              </div>
            )}
          </form>

          {/* Right Results Column */}
          <div className="min-w-0 space-y-8">
            {error && <ErrorState message={error} />}

            {/* AI Smart Match Pairings (when run by Tenant) */}
            {(matchLoading || results) && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-[#1B263B]">
                    Smart Room + Cook Pairings (within {formatRupees(total)}/mo)
                  </h2>
                </div>

                {matchLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} height={150} />
                    ))}
                  </div>
                ) : results && results.length === 0 ? (
                  <div className="rounded-2xl border border-[#EAE3D5] bg-white p-6 text-sm text-[#647084]">
                    No room and cook combinations matched your filters. Try increasing your budget or clearing the area.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {results?.map((combo, idx) => (
                      <div key={`${combo.pg.id}-${combo.cook?.id || idx}`} className="rounded-2xl border border-[#EAE3D5] bg-white p-6 shadow-(--shadow-soft)">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-bold text-[#1B263B]">{combo.pg.title}</h3>
                            <p className="text-xs text-[#647084]">
                              {combo.pg.area}, {combo.pg.city} · {combo.cook ? `Cook: ${combo.cook.kitchenName}` : "No cook paired"}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-bold text-[#1B263B] tabular-nums">{formatRupees(combo.estimatedMonthlyTotal)}</div>
                            <div className="text-xs text-[#647084]">estimated / month</div>
                          </div>
                        </div>

                        <p className="mt-3 text-xs text-[#647084] tabular-nums">
                          Rent {formatRupees(combo.pg.rent)} + ({formatRupees(combo.mealPricePerMeal)} × 2 meals × 30 days) ={" "}
                          <strong className="text-[#1B263B]">{formatRupees(combo.estimatedMonthlyTotal)}</strong>
                        </p>

                        <div className="mt-3 rounded-xl bg-[#FFFDF8] p-3.5 text-sm text-[#1B263B]">
                          <span className="block text-xs font-semibold text-[#647084]">Why this fits</span>
                          <p className="mt-1">{combo.reason}</p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2.5">
                          <Link to={`/pg/${combo.pg.id}`}>
                            <Button size="sm">View room</Button>
                          </Link>
                          {combo.cook && (
                            <Link to="/cooks">
                              <Button size="sm" variant="secondary">View cook</Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Live Rooms Matching Calculated Rent & Filters */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-[#1B263B]">
                    Rooms matching up to {formatRupees(rent)}/mo
                  </h2>
                  <p className="text-xs text-[#647084]">
                    Updates live as you adjust your monthly rent slider and filters.
                  </p>
                </div>
                <Link
                  to={`/rooms?maxRent=${rent}${area.trim() ? `&area=${encodeURIComponent(area.trim())}` : ""}`}
                  className="text-xs font-semibold text-[#1B263B] hover:underline"
                >
                  Open full search →
                </Link>
              </div>

              {roomsLoading ? (
                <div className="grid gap-5 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} height={240} />
                  ))}
                </div>
              ) : matchingRooms.length === 0 ? (
                <EmptyState
                  title="No rooms under this rent yet"
                  description="Slide your max monthly PG rent higher or clear the area filter."
                  actionLabel="Increase rent to ₹8,000"
                  onAction={() => setRent(8000)}
                />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {matchingRooms.map((pg, idx) => (
                    <RoomCard key={pg.id || pg._id} pg={pg} index={idx} />
                  ))}
                </div>
              )}
            </section>

            <p className="text-xs text-[#647084]">
              Matches use your budget formula and filters. We never claim a result is the cheapest or the safest. {COST_DISCLAIMER}
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
