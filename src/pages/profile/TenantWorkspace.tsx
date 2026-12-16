import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Utensils,
  MessageSquare,
  Calendar,
  CalendarOff,
  CreditCard,
  RotateCcw,
  Star,
  Phone,
  Mail,
  Send,
} from "lucide-react";
import { apiDelete, apiGet, apiPost } from "@/api/client";
import type { Enquiry, MealRequest, PaginatedResponse } from "@/types";
import { Button } from "@/components/common/Button";
import { FloatingInput, FloatingSelect, FloatingTextarea } from "@/components/common/FloatingField";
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
import { payWithRazorpay, type PaymentTransaction } from "@/utils/razorpay";
import { ReceiptModal } from "@/components/payments/ReceiptModal";
import { TransactionsSection } from "@/components/payments/TransactionsSection";

interface ChatMessage {
  id?: string;
  _id?: string;
  sender?: { id?: string; name?: string; role?: string };
  text: string;
  createdAt?: string;
}

interface SkipRecord {
  id: string;
  requestId: string;
  date: string;
  mealType: "breakfast" | "lunch" | "dinner";
  creditAmount: number;
  status: "active" | "cancelled";
  scheduledTime?: string;
  cutOffTime?: string;
  canUndo?: boolean;
  cookId?: { kitchenName?: string };
}

interface SkipSummary {
  skips: SkipRecord[];
  upcomingSkips: SkipRecord[];
  activeCredits: number;
  monthlySkipsUsed: number;
  remainingSkips: number;
  maxSkipsPerMonth: number;
}

function getUpcomingDates(count = 7) {
  const list: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const val = `${y}-${m}-${day}`;
    const label =
      i === 0
        ? `Today (${val})`
        : i === 1
          ? `Tomorrow (${val})`
          : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    list.push({ value: val, label });
  }
  return list;
}

export function TenantWorkspace({
  section = "overview",
}: {
  section?: "overview" | "orders" | "payments";
}) {
  const [pgPage, setPgPage] = useState(1);
  const [mealPage, setMealPage] = useState(1);

  const [enquiries, setEnquiries] = useState<PaginatedResponse<Enquiry> | null>(null);
  const [mealRequests, setMealRequests] = useState<PaginatedResponse<MealRequest> | null>(null);
  const [skipSummary, setSkipSummary] = useState<SkipSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Skip modal state
  const [skipReq, setSkipReq] = useState<MealRequest | null>(null);
  const [skipDate, setSkipDate] = useState(() => getUpcomingDates(2)[1].value);
  const [skipMealType, setSkipMealType] = useState<"breakfast" | "lunch" | "dinner">("lunch");
  const [skipSaving, setSkipSaving] = useState(false);
  const [undoBusyId, setUndoBusyId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [receiptTx, setReceiptTx] = useState<PaymentTransaction | null>(null);
  const [txRefresh, setTxRefresh] = useState(0);

  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Visit modal
  const [visitEnquiry, setVisitEnquiry] = useState<Enquiry | null>(null);
  const [visitSlot, setVisitSlot] = useState("");
  const [visitSaving, setVisitSaving] = useState(false);

  // Chat modal
  const [chatEnquiry, setChatEnquiry] = useState<Enquiry | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatText, setChatText] = useState("");
  const [chatSending, setChatSending] = useState(false);

  // Review modal
  const [reviewTarget, setReviewTarget] = useState<{
    targetType: "listing" | "cook";
    targetId: string;
    title: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [enqRes, mealRes, skipRes] = await Promise.all([
        apiGet<PaginatedResponse<Enquiry>>(`/enquiries?page=${pgPage}&limit=6`),
        apiGet<PaginatedResponse<MealRequest>>(`/meal-requests?page=${mealPage}&limit=6`),
        apiGet<SkipSummary>("/skips/mine").catch(() => null),
      ]);
      setEnquiries(enqRes);
      setMealRequests(mealRes);
      setSkipSummary(skipRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your requests.");
    } finally {
      setLoading(false);
    }
  }, [pgPage, mealPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openChat = async (enq: Enquiry) => {
    setChatEnquiry(enq);
    setChatLoading(true);
    try {
      const res = await apiGet<{ items?: ChatMessage[]; messages?: ChatMessage[] } | ChatMessage[]>(
        `/enquiries/${enq.id}/messages`
      );
      const list = Array.isArray(res) ? res : res.items || res.messages || [];
      setMessages(list);
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not load messages.",
      });
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatEnquiry || !chatText.trim()) return;
    setChatSending(true);
    try {
      const created = await apiPost<ChatMessage>(
        `/enquiries/${chatEnquiry.id}/messages`,
        { text: chatText.trim() }
      );
      setMessages((prev) => [...prev, created]);
      setChatText("");
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not send message.",
      });
    } finally {
      setChatSending(false);
    }
  };

  const handleConfirmSkip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skipReq) return;
    setSkipSaving(true);
    try {
      await apiPost("/skips", {
        requestId: skipReq.id,
        date: skipDate,
        mealType: skipMealType,
      });
      setToast({
        type: "success",
        text: `Skipped ${skipMealType} on ${skipDate}. Meal credit added.`,
      });
      setSkipReq(null);
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not skip meal.",
      });
    } finally {
      setSkipSaving(false);
    }
  };

  const handleUndoSkip = async (skipId: string) => {
    setUndoBusyId(skipId);
    try {
      await apiDelete(`/skips/${skipId}`);
      setToast({ type: "success", text: "Meal skip undone." });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not undo skip.",
      });
    } finally {
      setUndoBusyId(null);
    }
  };

  const handleProposeVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitEnquiry || !visitSlot.trim()) return;
    setVisitSaving(true);
    try {
      await apiPost("/visits", {
        enquiry: visitEnquiry.id,
        listing: visitEnquiry.listing?.id || visitEnquiry.listing?._id,
        slot: visitSlot.trim(),
      });
      setToast({ type: "success", text: "Visit slot proposed to the owner." });
      setVisitEnquiry(null);
      setVisitSlot("");
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not propose visit.",
      });
    } finally {
      setVisitSaving(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || !comment.trim()) return;
    setReviewSaving(true);
    try {
      await apiPost("/reviews", {
        targetType: reviewTarget.targetType,
        targetId: reviewTarget.targetId,
        rating,
        comment: comment.trim(),
      });
      setToast({ type: "success", text: "Review submitted for admin approval!" });
      setReviewTarget(null);
      setComment("");
      setRating(5);
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not submit review.",
      });
    } finally {
      setReviewSaving(false);
    }
  };

  if (loading && !enquiries) {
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

  const enqItems = enquiries?.items || [];
  const mealItems = mealRequests?.items || [];
  const acceptedCount = enqItems.filter((e) => e.status === "accepted").length;

  return (
    <div className="space-y-6">
      {section === "overview" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile
              label="Room Enquiries"
              value={enquiries?.pagination.total ?? 0}
              icon={<Building2 className="w-5 h-5" />}
            />
            <StatTile
              label="Accepted Contacts"
              value={acceptedCount}
              sub="Owner phone unlocked"
              icon={<Phone className="w-5 h-5" />}
            />
            <StatTile
              label="Meal Requests"
              value={mealRequests?.pagination.total ?? 0}
              icon={<Utensils className="w-5 h-5" />}
            />
          </div>

          {/* Room Enquiries */}
          <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#292D29]">My Room Enquiries</h2>
            <p className="text-xs text-[#737A73]">
              Owner phone &amp; email stay hidden until your enquiry is accepted.
            </p>
          </div>
          <Link to="/rooms">
            <Button variant="secondary" size="sm">
              Browse Rooms
            </Button>
          </Link>
        </div>

        {enqItems.length === 0 ? (
          <EmptyState
            title="No room enquiries yet"
            description="Explore verified PG listings and send a direct enquiry to an owner."
          />
        ) : (
          <div className="space-y-3">
            {enqItems.map((enq) => {
              const pg = enq.listing;
              const pgId = pg?.id || pg?._id || "";
              return (
                <div
                  key={enq.id}
                  className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#244C3B]/40 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={pgId ? `/pg/${pgId}` : "/rooms"}
                        className="font-semibold text-[#292D29] hover:text-[#244C3B] truncate"
                      >
                        {pg?.title || "PG Listing"}
                      </Link>
                      <StatusBadge status={enq.status} />
                    </div>
                    <p className="text-xs text-[#737A73]">
                      {pg?.area ? `${pg.area}, ${pg.city}` : ""}{" "}
                      {pg?.rent ? `· ${formatRupees(pg.rent)}/mo` : ""}
                    </p>
                    <p className="text-sm text-[#292D29]/90">“{enq.message}”</p>

                    {enq.status === "accepted" && pg?.owner && (
                      <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-medium text-[#244C3B]">
                        {pg.owner.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5" />
                            {pg.owner.phone}
                          </span>
                        )}
                        {pg.owner.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5" />
                            {pg.owner.email}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {enq.status === "accepted" && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openChat(enq)}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Messages
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={payingId === enq.id}
                        onClick={async () => {
                          setPayingId(enq.id);
                          try {
                            const tx = await payWithRazorpay({
                              targetType: "pg_booking",
                              targetId: enq.id,
                            });
                            setReceiptTx(tx);
                            setTxRefresh((k) => k + 1);
                            setToast({ type: "success", text: "PG payment successful!" });
                          } catch (err) {
                            setToast({
                              type: "error",
                              text: err instanceof Error ? err.message : "Payment failed.",
                            });
                          } finally {
                            setPayingId(null);
                          }
                        }}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Pay Rent
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setVisitEnquiry(enq)}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Schedule Visit
                      </Button>
                      {pgId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setReviewTarget({
                              targetType: "listing",
                              targetId: pgId,
                              title: pg?.title || "PG Listing",
                            })
                          }
                        >
                          <Star className="w-3.5 h-3.5" />
                          Review
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {enquiries && (
          <Pagination
            page={enquiries.pagination.page}
            totalPages={enquiries.pagination.totalPages}
            onPageChange={setPgPage}
          />
        )}
      </section>
        </>
      )}

      {/* Meal Requests */}
      {section === "orders" && (
      <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#292D29]">My Meal Requests</h2>
            <p className="text-xs text-[#737A73]">
              Track tiffin orders and monthly home-cook meal plans.
            </p>
          </div>
          <Link to="/cooks">
            <Button variant="secondary" size="sm">
              Explore Cooks
            </Button>
          </Link>
        </div>

        {/* Skip Allowance & Credits Bar */}
        {skipSummary && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#E8EAE5] bg-[#F8F7F2] p-3.5 text-xs">
            <div>
              <span className="text-[#737A73]">Monthly Skip Allowance</span>
              <p className="mt-0.5 text-sm font-bold text-[#292D29] tabular-nums">
                {skipSummary.monthlySkipsUsed} / {skipSummary.maxSkipsPerMonth} used
              </p>
            </div>
            <div>
              <span className="text-[#737A73]">Skips Remaining</span>
              <p className="mt-0.5 text-sm font-bold text-[#244C3B] tabular-nums">
                {skipSummary.remainingSkips} left this month
              </p>
            </div>
            <div>
              <span className="text-[#737A73]">Total Meal Credits</span>
              <p className="mt-0.5 text-sm font-bold text-[#287A4B] tabular-nums">
                {formatRupees(skipSummary.activeCredits)}
              </p>
            </div>
          </div>
        )}

        {mealItems.length === 0 ? (
          <EmptyState
            title="No meal requests yet"
            description="Order a single tiffin or subscribe to a monthly home-cook plan."
          />
        ) : (
          <div className="space-y-3">
            {mealItems.map((req) => {
              const cookId = req.cook?.id || req.cook?._id || "";
              return (
                <div
                  key={req.id}
                  className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#292D29]">
                        {req.cook?.kitchenName || "Home Cook"}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="text-xs text-[#737A73]">
                      {req.mealPlan
                        ? `${req.mealPlan.type} plan · ${req.mealPlan.mealsPerDay} meals/day · ${formatRupees(req.mealPlan.price)}`
                        : req.menuItem
                          ? `${req.menuItem.mealType}: ${req.menuItem.items.join(", ")} · ${formatRupees(req.menuItem.price)}`
                          : "Custom meal request"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status === "accepted" && (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={payingId === req.id}
                        onClick={async () => {
                          setPayingId(req.id);
                          try {
                            const tx = await payWithRazorpay({
                              targetType: "meal_order",
                              targetId: req.id,
                            });
                            setReceiptTx(tx);
                            setTxRefresh((k) => k + 1);
                            setToast({ type: "success", text: "Meal payment successful!" });
                          } catch (err) {
                            setToast({
                              type: "error",
                              text: err instanceof Error ? err.message : "Payment failed.",
                            });
                          } finally {
                            setPayingId(null);
                          }
                        }}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Pay Meal
                      </Button>
                    )}
                    {req.status === "accepted" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSkipReq(req);
                          setSkipMealType(req.menuItem?.mealType || "lunch");
                          setSkipDate(getUpcomingDates(2)[1].value);
                        }}
                      >
                        <CalendarOff className="w-3.5 h-3.5" />
                        Skip a Meal Day
                      </Button>
                    )}
                    {req.status === "completed" && cookId && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setReviewTarget({
                            targetType: "cook",
                            targetId: cookId,
                            title: req.cook?.kitchenName || "Home Cook",
                          })
                        }
                      >
                        <Star className="w-3.5 h-3.5" />
                        Leave Review
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mealRequests && (
          <Pagination
            page={mealRequests.pagination.page}
            totalPages={mealRequests.pagination.totalPages}
            onPageChange={setMealPage}
          />
        )}

        {/* Upcoming Skipped Meals */}
        {skipSummary && skipSummary.skips.filter((s) => s.status === "active").length > 0 && (
          <div className="border-t border-[#E8EAE5] pt-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#292D29]">Skipped Meals &amp; Credits</h3>
            <div className="space-y-2">
              {skipSummary.skips
                .filter((s) => s.status === "active")
                .map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8EAE5] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold capitalize text-[#292D29]">
                        {s.mealType} · {s.date}
                      </span>
                      <span className="text-[#737A73]">
                        {" "}
                        · {s.cookId?.kitchenName || "Home Cook"} · Scheduled{" "}
                        {s.scheduledTime || "13:00"} · Credit {formatRupees(s.creditAmount)}
                      </span>
                    </div>
                    {s.canUndo && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={undoBusyId === s.id}
                        onClick={() => handleUndoSkip(s.id)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Undo Skip
                      </Button>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}
      </section>
      )}

      {/* Skip a Meal Day Confirmation Modal */}
      <Modal
        open={Boolean(skipReq)}
        onClose={() => setSkipReq(null)}
        title="Skip a Meal Day"
      >
        <form onSubmit={handleConfirmSkip} className="space-y-4">
          <p className="text-xs text-[#737A73]">
            Skipping a meal notifies{" "}
            <strong className="text-[#292D29]">
              {skipReq?.cook?.kitchenName || "your home cook"}
            </strong>{" "}
            and adds a meal credit. You can only skip or undo before the meal cut-off time.
          </p>

          <FloatingSelect
            label="Select upcoming date"
            value={skipDate}
            onChange={(e) => setSkipDate(e.target.value)}
          >
            {getUpcomingDates(7).map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </FloatingSelect>

          <FloatingSelect
            label="Meal type"
            value={skipMealType}
            onChange={(e) =>
              setSkipMealType(e.target.value as "breakfast" | "lunch" | "dinner")
            }
            disabled={Boolean(skipReq?.menuItem)}
          >
            <option value="breakfast">Breakfast (08:00)</option>
            <option value="lunch">Lunch (13:00)</option>
            <option value="dinner">Dinner (20:00)</option>
          </FloatingSelect>

          <div className="rounded-xl border border-[#E8EAE5] bg-[#F8F7F2] p-3 text-xs text-[#292D29]">
            Are you sure you want to skip <strong>{skipMealType}</strong> on{" "}
            <strong>{skipDate}</strong>? Cut-off is 12 hours before scheduled meal time (or as configured by the cook).
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSkipReq(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={skipSaving}>
              Confirm Skip
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transactions & Receipts */}
      {section === "payments" && <TransactionsSection refreshKey={txRefresh} />}

      <ReceiptModal tx={receiptTx} onClose={() => setReceiptTx(null)} />

      {/* Visit Slot Modal */}
      <Modal
        open={Boolean(visitEnquiry)}
        onClose={() => setVisitEnquiry(null)}
        title="Schedule a room visit"
      >
        <form onSubmit={handleProposeVisit} className="space-y-4">
          <FloatingInput
            label="Preferred date & time (e.g. Saturday 4:00 PM)"
            value={visitSlot}
            onChange={(e) => setVisitSlot(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setVisitEnquiry(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={visitSaving}>
              Propose Slot
            </Button>
          </div>
        </form>
      </Modal>

      {/* Messages Modal */}
      <Modal
        open={Boolean(chatEnquiry)}
        onClose={() => setChatEnquiry(null)}
        title="Direct Chat"
      >
        <div className="space-y-4">
          <div className="h-64 overflow-y-auto rounded-xl bg-[#F8F7F2] border border-[#E8EAE5] p-3 space-y-2.5">
            {chatLoading ? (
              <Skeleton className="h-20" />
            ) : messages.length === 0 ? (
              <p className="text-xs text-[#737A73] text-center py-10">
                No messages yet. Say hello to coordinate your visit or move-in!
              </p>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={m.id || m._id || idx}
                  className="bg-white rounded-xl p-2.5 border border-[#E8EAE5] text-sm"
                >
                  <p className="text-[11px] font-semibold text-[#244C3B]">
                    {m.sender?.name || "Participant"}
                  </p>
                  <p className="text-[#292D29] mt-0.5">{m.text}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <div className="flex-1">
              <FloatingInput
                label="Write a message"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              loading={chatSending}
            >
              <Send className="w-4 h-4" />
              Send
            </Button>
          </form>
        </div>
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review ${reviewTarget?.title || ""}`}
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`p-2 rounded-lg border cursor-pointer ${
                  n <= rating
                    ? "bg-[#D9A86C]/20 border-[#D9A86C] text-[#292D29]"
                    : "border-[#E8EAE5] text-[#737A73]"
                }`}
              >
                <Star className="w-4 h-4 fill-current" />
              </button>
            ))}
            <span className="text-sm font-semibold text-[#292D29] ml-2">
              {rating} / 5
            </span>
          </div>
          <FloatingTextarea
            label="Share your honest experience"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={reviewSaving}>
              Submit Review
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
