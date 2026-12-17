import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Check, CheckCircle2, Crown, Lock, MapPin, Minus, Plus, Star } from "lucide-react";
import { apiGet, apiPost } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/common/Button";
import { FloatingTextarea } from "@/components/common/FloatingField";
import { Avatar, SimTag, StatusBadge } from "@/components/common/StatusBadge";
import { ErrorState, Modal, Skeleton, Toast } from "@/components/common/Feedback";
import { LogoLoader } from "@/components/common/LogoLoader";
import { COST_DISCLAIMER, formatRupees, monthlyTotal } from "@/utils/cost";
import type { PGListing } from "@/types";

export function PGDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, upgradeSubscription } = useAuth();
  const [upgrading, setUpgrading] = useState(false);
  const [pg, setPg] = useState<PGListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mealsPerDay, setMealsPerDay] = useState(2);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const loadPG = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiGet<PGListing>(`/pgs/${id}`);
      setPg(data);
    } catch (err: unknown) {
      setError((err as Error).message || "Listing not found");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadPG();
  }, [loadPG]);

  async function sendEnquiry(e: FormEvent) {
    e.preventDefault();
    if (!pg || !message.trim()) return;
    setSending(true);
    try {
      await apiPost("/enquiries", { listing: pg.id || pg._id, message: message.trim() });
      setToast("Contact request sent to owner!");
      setMessage("");
      await loadPG();
    } catch (err: unknown) {
      setToast((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  const photos = pg?.photos?.length ? pg.photos : ["/images/rooms-standard.jpg"];
  const estTotal = pg ? monthlyTotal({ rent: pg.rent, mealPrice: 100, mealsPerDay, days: 30 }) : 0;

  return (
    <PublicLayout>
      <Toast message={toast} onDone={() => setToast("")} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/rooms" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B263B] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to all rooms
        </Link>

        {loading ? (
          <div className="space-y-4">
            <LogoLoader label="Loading room details…" />
            <Skeleton height={340} />
            <Skeleton height={160} />
          </div>
        ) : error || !pg ? (
          <ErrorState message={error || "Listing not found"} onRetry={loadPG} />
        ) : (
          <>
            {/* Gallery */}
            <div className="mb-8">
              <button
                type="button"
                onClick={() => setLightboxIdx(0)}
                className="relative block aspect-video max-h-107.5 w-full overflow-hidden rounded-2xl bg-[#131C2E]"
              >
                <img src={photos[0]} alt={pg.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]" />
              </button>
              {photos.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {photos.slice(0, 8).map((src, i) => (
                    <motion.button
                      key={`${src}-${i}`}
                      type="button"
                      whileHover={{ y: -2, scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setLightboxIdx(i)}
                      className="h-16 w-24 overflow-hidden rounded-xl border border-[#EAE3D5] transition hover:border-[#1B263B] cursor-pointer"
                    >
                      <img src={src} alt={`Room ${i + 1}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-7 lg:grid-cols-[1fr_370px] lg:items-start">
              <div className="space-y-6">
                <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-bold text-[#1B263B] sm:text-3xl">{pg.title}</h1>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#647084]">
                        <MapPin className="h-4 w-4 text-[#1B263B]" />
                        {pg.area}, {pg.city}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={pg.availability ? "approved" : "paused"} label={pg.availability ? "Available" : "Unavailable"} />
                      {pg.sample && <SimTag label="Sample" />}
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#EAE3D5] pt-5 sm:grid-cols-4">
                    <div>
                      <span className="text-xs text-[#647084]">Monthly rent</span>
                      <div className="text-base font-bold text-[#1B263B] tabular-nums">{formatRupees(pg.rent)}</div>
                    </div>
                    <div>
                      <span className="text-xs text-[#647084]">Deposit</span>
                      <div className="text-base font-bold text-[#1B263B] tabular-nums">{formatRupees(pg.deposit)}</div>
                    </div>
                    <div>
                      <span className="text-xs text-[#647084]">Room type</span>
                      <div className="text-base font-bold capitalize text-[#1B263B]">{pg.roomType}</div>
                    </div>
                    <div>
                      <span className="text-xs text-[#647084]">Gender</span>
                      <div className="text-base font-bold capitalize text-[#1B263B]">{pg.genderSpecific}</div>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6">
                  <h2 className="mb-3 text-lg font-bold text-[#1B263B]">Facilities</h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {Object.entries(pg.facilities || {}).map(([k, v]) => (
                      <div key={k} className={`flex items-center gap-2 text-sm ${v ? "font-medium text-[#1B263B]" : "text-[#647084]"}`}>
                        <Check className={`h-4 w-4 ${v ? "text-[#287A4B]" : "text-[#DDD4C3]"}`} />
                        <span className="capitalize">{k.replace(/([A-Z])/g, " $1")}</span>
                      </div>
                    ))}
                  </div>
                </section>

                {pg.rules && pg.rules.length > 0 && (
                  <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6">
                    <h2 className="mb-3 text-lg font-bold text-[#1B263B]">House rules</h2>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#1B263B]">
                      {pg.rules.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </section>
                )}

                <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#1B263B]">Verification &amp; Home Documents</h2>
                  </div>
                  <div className="space-y-2.5 text-sm">
                    {[
                      ["Photos submitted (5+)", pg.verification?.photosSubmitted],
                      ["Listing information reviewed", pg.verification?.listingReviewed],
                      ["Owner identity checked", pg.verification?.ownerIdentityChecked],
                      ["Ownership / rental authorisation checked", pg.verification?.authorisationChecked],
                    ].map(([label, done]) => (
                      <div key={String(label)} className="flex items-center gap-2.5">
                        <CheckCircle2 className={`h-4 w-4 ${done ? "text-[#287A4B]" : "text-[#DDD4C3]"}`} />
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                  {pg.documentDetails && pg.documentDetails.length > 0 && (
                    <div className="mt-4 space-y-2 border-t border-[#EAE3D5] pt-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#647084]">
                        Submitted Home Documents ({pg.documentDetails.length})
                      </div>
                      {pg.documentDetails.map((d, idx) => (
                        <div key={`${d.docType}-${idx}`} className="flex items-center justify-between rounded-xl border border-[#EAE3D5] bg-[#FFFDF8] px-3.5 py-2.5 text-sm">
                          <div>
                            <div className="font-semibold text-[#1B263B]">{d.title || d.docType}</div>
                            <div className="text-xs text-[#647084]">Issued by: {d.issuedBy || "Verified authority"}</div>
                          </div>
                          <StatusBadge status="approved" label="Submitted" />
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-[#EAE3D5] bg-white p-6">
                  <h2 className="mb-1 text-lg font-bold text-[#1B263B]">Reviews ({pg.reviews?.length || 0})</h2>
                  <p className="mb-4 text-xs text-[#647084]">Only tenants with an accepted request can review.</p>
                  {!pg.reviews?.length ? (
                    <p className="text-sm text-[#647084]">No reviews yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {pg.reviews.map((rev) => (
                        <div key={rev.id} className="flex gap-3">
                          <Avatar name={rev.author?.name || "T"} size={36} />
                          <div>
                            <div className="flex items-center gap-2 text-sm font-semibold">
                              <span>{rev.author?.name || "Tenant"}</span>
                              <span className="inline-flex items-center gap-0.5 text-[#F59E0B]">
                                <Star className="h-3.5 w-3.5 fill-current" /> {rev.rating}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-[#1B263B]">{rev.comment}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Sticky Request Card */}
              <aside className="sticky top-24 rounded-2xl border border-[#EAE3D5] bg-white p-6 shadow-(--shadow-card)">
                <div className="flex items-baseline gap-1">
                  <strong className="text-2xl font-bold text-[#1B263B] tabular-nums">{formatRupees(pg.rent)}</strong>
                  <span className="text-sm text-[#647084]">/month</span>
                </div>

                <div className="mt-4 rounded-xl bg-[#FFFDF8] p-3.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#1B263B]">
                    <span>Meals per day (₹100 est.)</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMealsPerDay((m) => Math.max(0, m - 1))}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-[#EAE3D5] bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <strong className="w-4 text-center tabular-nums">{mealsPerDay}</strong>
                      <button
                        type="button"
                        onClick={() => setMealsPerDay((m) => Math.min(3, m + 1))}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-[#EAE3D5] bg-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 text-sm font-bold text-[#1B263B] tabular-nums">
                    Estimated total: {formatRupees(estTotal)} / month
                  </div>
                  <p className="mt-1 text-[11px] text-[#647084]">{COST_DISCLAIMER}</p>
                </div>

                {!user ? (
                  <div className="mt-5 space-y-2.5">
                    <Link to={`/register?role=tenant&next=/pg/${pg.id || pg._id}`} className="block">
                      <Button fullWidth>Create account to book</Button>
                    </Link>
                    <Link to={`/login?next=/pg/${pg.id || pg._id}`} className="block">
                      <Button variant="secondary" fullWidth>Sign in to book</Button>
                    </Link>
                  </div>
                ) : user.role !== "tenant" ? (
                  <p className="mt-5 text-sm text-[#647084]">
                    Signed in as <strong>{user.role}</strong>. Use a Tenant account to book, or manage yours in{" "}
                    <Link to="/profile" className="font-semibold text-[#1B263B] underline">
                      My Profile
                    </Link>.
                  </p>
                ) : pg.myEnquiry ? (
                  <div className="mt-5 space-y-3">
                    <StatusBadge status={pg.myEnquiry.status} label={`Request ${pg.myEnquiry.status}`} />
                    {pg.owner?.phone ? (
                      <div className="text-sm font-bold text-[#1B263B]">Owner phone: {pg.owner.phone}</div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-[#647084]">
                        <Lock className="h-3.5 w-3.5" /> Phone appears after the owner accepts.
                      </div>
                    )}
                    <Link to="/profile" className="block">
                      <Button variant="secondary" fullWidth>View in My Profile</Button>
                    </Link>
                  </div>
                ) : pg.category === "premium" && user.subscriptionTier !== "premium" ? (
                  <div className="mt-5 rounded-xl border border-[#F59E0B] bg-[#FDF8F0] p-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#1B263B]">
                      <Crown className="h-4 w-4 text-[#F59E0B]" />
                      Premium Membership Required
                    </div>
                    <p className="text-xs text-[#647084]">
                      You are on the Free plan. Upgrade to Tenant Premium (₹299/mo) to book or enquire on Premium PG listings.
                    </p>
                    <Button
                      type="button"
                      variant="accent"
                      fullWidth
                      loading={upgrading}
                      onClick={async () => {
                        setUpgrading(true);
                        try {
                          await upgradeSubscription("premium");
                          setToast("Upgraded to Premium (₹299/mo)! You can now book this PG.");
                        } catch (err) {
                          setToast((err as Error).message);
                        } finally {
                          setUpgrading(false);
                        }
                      }}
                    >
                      Upgrade to Premium · ₹299/mo
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={sendEnquiry} className="mt-5 space-y-3">
                    <FloatingTextarea
                      label="Message to owner"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                    <Button type="submit" fullWidth loading={sending}>
                      Book home / Send request
                    </Button>
                    <div className="flex items-center gap-1.5 text-xs text-[#647084]">
                      <Lock className="h-3.5 w-3.5" /> Phone number appears only after owner accepts.
                    </div>
                  </form>
                )}
              </aside>
            </div>
          </>
        )}
      </div>

      <Modal open={lightboxIdx !== null} title="Room Photos" onClose={() => setLightboxIdx(null)}>
        {lightboxIdx !== null && photos[lightboxIdx] && (
          <div className="space-y-3">
            <img src={photos[lightboxIdx]} alt={pg?.title || "Room"} className="aspect-16/10 w-full rounded-xl object-cover" />
            <div className="flex items-center justify-between">
              <Button variant="secondary" size="sm" onClick={() => setLightboxIdx((i) => ((i ?? 0) - 1 + photos.length) % photos.length)}>
                Previous
              </Button>
              <span className="text-xs text-[#647084]">{lightboxIdx + 1} / {photos.length}</span>
              <Button variant="secondary" size="sm" onClick={() => setLightboxIdx((i) => ((i ?? 0) + 1) % photos.length)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </PublicLayout>
  );
}
