import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Plus,
  Upload,
  FileText,
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  Trash2,
  Users,
  Calendar,
} from "lucide-react";
import { apiGet, apiPatch, apiPost, apiUpload } from "@/api/client";
import type {
  DocumentDetail,
  Enquiry,
  PGListing,
  PaginatedResponse,
} from "@/types";
import { Button } from "@/components/common/Button";
import {
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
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
import { payWithRazorpay } from "@/utils/razorpay";
import { TransactionsSection } from "@/components/payments/TransactionsSection";
import {
  ProviderPayoutBanner,
  ProviderPayoutSection,
} from "@/components/payments/ProviderPayoutSection";

const FACILITY_KEYS = [
  "ac",
  "attachedBathroom",
  "wifi",
  "furnished",
  "laundry",
  "food",
  "security",
] as const;

const DOC_TYPES = [
  { value: "aadhaar_pan", label: "Owner Aadhaar Card / PAN Card" },
  { value: "sale_deed_index2", label: "Sale Deed / Index II / 7/12 Extract" },
  { value: "property_tax", label: "Municipal Property Tax Receipt" },
  { value: "electricity_bill", label: "MSEB / Electricity Bill (Latest)" },
  { value: "society_noc", label: "Housing Society / RWA NOC" },
  { value: "police_noc", label: "Police Tenant Verification / Shop Act" },
];

const DEFAULT_INDIAN_DOCS: DocumentDetail[] = [
  {
    docType: "aadhaar_pan",
    title: "",
    referenceNumber: "",
    issuedBy: "",
    fileUrl: "",
    notes: "",
  },
  {
    docType: "sale_deed_index2",
    title: "",
    referenceNumber: "",
    issuedBy: "",
    fileUrl: "",
    notes: "",
  },
  {
    docType: "electricity_bill",
    title: "",
    referenceNumber: "",
    issuedBy: "",
    fileUrl: "",
    notes: "",
  },
];

export function OwnerWorkspace({
  section = "overview",
}: {
  section?: "overview" | "orders" | "payments";
}) {
  const [pgPage, setPgPage] = useState(1);
  const [enqPage, setEnqPage] = useState(1);

  const [listings, setListings] = useState<PaginatedResponse<PGListing> | null>(null);
  const [enquiries, setEnquiries] = useState<PaginatedResponse<Enquiry> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Create/Edit listing modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [payingListingId, setPayingListingId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"budget" | "standard" | "premium">("standard");
  const [roomType, setRoomType] = useState<"single" | "shared" | "pg" | "flat">("pg");
  const [rent, setRent] = useState("5500");
  const [deposit, setDeposit] = useState("10000");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Pune");
  const [genderSpecific, setGenderSpecific] = useState<"any" | "male" | "female">("any");
  const [rulesText, setRulesText] = useState("No smoking indoors, Gate closes at 11 PM");
  const [facilities, setFacilities] = useState<Record<string, boolean>>({
    wifi: true,
    furnished: true,
    security: true,
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [documents, setDocuments] = useState<DocumentDetail[]>(DEFAULT_INDIAN_DOCS);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pgRes, enqRes] = await Promise.all([
        apiGet<PaginatedResponse<PGListing>>(`/pgs/mine?page=${pgPage}&limit=6`),
        apiGet<PaginatedResponse<Enquiry>>(`/enquiries?page=${enqPage}&limit=6`),
      ]);
      setListings(pgRes);
      setEnquiries(enqRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load owner workspace.");
    } finally {
      setLoading(false);
    }
  }, [pgPage, enqPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("standard");
    setRoomType("pg");
    setRent("5500");
    setDeposit("10000");
    setArea("");
    setCity("Pune");
    setGenderSpecific("any");
    setRulesText("No smoking indoors, Gate closes at 11 PM");
    setFacilities({ wifi: true, furnished: true, security: true });
    setPhotos([]);
    setDocuments(DEFAULT_INDIAN_DOCS);
  };

  const openEditModal = (pg: PGListing) => {
    setEditingId(pg.id || pg._id || null);
    setTitle(pg.title);
    setCategory(pg.category);
    setRoomType(pg.roomType);
    setRent(String(pg.rent));
    setDeposit(String(pg.deposit));
    setArea(pg.area);
    setCity(pg.city);
    setGenderSpecific(pg.genderSpecific || "any");
    setRulesText((pg.rules || []).join(", "));
    setFacilities(pg.facilities || {});
    setPhotos(pg.photos || []);
    setDocuments(
      pg.documentDetails && pg.documentDetails.length > 0
        ? pg.documentDetails
        : DEFAULT_INDIAN_DOCS
    );
    setModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingPhoto(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await apiUpload<{ url: string }>("/upload", fd);
        if (res.url) uploaded.push(res.url);
      }
      setPhotos((prev) => [...prev, ...uploaded]);
      setToast({
        type: "success",
        text: `Uploaded ${uploaded.length} photo${uploaded.length > 1 ? "s" : ""}.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Photo upload failed.",
      });
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleDocUpload = async (index: number, file: File | undefined) => {
    if (!file) return;
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiUpload<{ url: string }>("/upload", fd);
      setDocuments((prev) =>
        prev.map((d, i) => (i === index ? { ...d, fileUrl: res.url } : d))
      );
      setToast({ type: "success", text: "Document uploaded." });
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Document upload failed.",
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (photos.length < 5) {
      setToast({
        type: "error",
        text: "Please upload at least 5 photos of your home and rooms.",
      });
      return;
    }
    const validDocs = documents.filter(
      (d) => d.title.trim() && d.referenceNumber.trim() && d.fileUrl.trim()
    );
    if (validDocs.length === 0) {
      setToast({
        type: "error",
        text: "Please provide at least 1 complete property document (title, reference number, and uploaded file).",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        roomType,
        rent: Number(rent),
        deposit: Number(deposit),
        area: area.trim(),
        city: city.trim(),
        genderSpecific,
        rules: rulesText
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean),
        facilities,
        photos,
        documentDetails: validDocs,
      };

      if (editingId) {
        await apiPatch(`/pgs/${editingId}`, payload);
        setToast({ type: "success", text: "Listing updated successfully." });
      } else {
        await apiPost("/pgs", payload);
        setToast({
          type: "success",
          text: "Listing submitted for admin verification.",
        });
      }
      setModalOpen(false);
      resetForm();
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save listing.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    id: string,
    status: "approved" | "paused" | "rented"
  ) => {
    try {
      await apiPatch(`/pgs/${id}/status`, { status });
      setToast({ type: "success", text: `Listing marked as ${status}.` });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update status.",
      });
    }
  };

  const handleEnquiryAction = async (
    id: string,
    status: "accepted" | "rejected"
  ) => {
    try {
      await apiPatch(`/enquiries/${id}`, { status });
      setToast({ type: "success", text: `Enquiry ${status}.` });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update enquiry.",
      });
    }
  };

  const handleVisitAction = async (
    visitId: string,
    status: "confirmed" | "cancelled"
  ) => {
    try {
      await apiPatch(`/visits/${visitId}`, { status });
      setToast({ type: "success", text: `Visit ${status}.` });
      loadData();
    } catch (err) {
      setToast({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update visit.",
      });
    }
  };

  if (loading && !listings) {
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

  const pgItems = listings?.items || [];
  const enqItems = enquiries?.items || [];
  const approvedCount = pgItems.filter((p) => p.status === "approved").length;

  return (
    <div className="space-y-6">
      {section === "overview" && (
        <>
          <ProviderPayoutBanner />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile
              label="My PG Listings"
              value={listings?.pagination.total ?? 0}
              icon={<Building2 className="w-5 h-5" />}
            />
            <StatTile
              label="Live Approved"
              value={approvedCount}
              icon={<CheckCircle2 className="w-5 h-5" />}
            />
            <StatTile
              label="Tenant Enquiries"
              value={enquiries?.pagination.total ?? 0}
              icon={<Users className="w-5 h-5" />}
            />
          </div>

          {/* My Listings */}
          <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#292D29]">My Properties</h2>
            <p className="text-xs text-[#737A73]">
              Every property requires at least 5 photos and verified ownership documents.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            List a Home / PG
          </Button>
        </div>

        {pgItems.length === 0 ? (
          <EmptyState
            title="No properties listed yet"
            description="Add your PG or room with 5+ photos and property documents to start receiving direct tenant enquiries."
            actionLabel="Create First Listing"
            onAction={() => {
              resetForm();
              setModalOpen(true);
            }}
          />
        ) : (
          <div className="space-y-3">
            {pgItems.map((pg) => {
              const id = pg.id || pg._id || "";
              return (
                <div
                  key={id}
                  className="rounded-xl border border-[#E8EAE5] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <img
                      src={pg.photos?.[0] || "/images/rooms-standard.jpg"}
                      alt={pg.title}
                      className="w-20 h-16 rounded-lg object-cover shrink-0 bg-[#F8F7F2]"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/pg/${id}`}
                          className="font-semibold text-[#292D29] hover:text-[#244C3B] truncate"
                        >
                          {pg.title}
                        </Link>
                        <StatusBadge status={pg.status} />
                      </div>
                      <p className="text-xs text-[#737A73]">
                        {pg.area}, {pg.city} · {formatRupees(pg.rent)}/mo ·{" "}
                        {pg.photos?.length || 0} photos ·{" "}
                        {pg.documentDetails?.length || 0} docs
                      </p>
                      {pg.rejectedReason && (
                        <p className="text-xs text-[#D32F2F]">
                          Rejection note: {pg.rejectedReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(pg as PGListing & { listingFeePaid?: boolean }).listingFeePaid ? (
                      <StatusBadge status="approved" label="₹500 Listing Fee Paid" />
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={payingListingId === id}
                        onClick={async () => {
                          setPayingListingId(id);
                          try {
                            await payWithRazorpay({ targetType: "listing_fee", targetId: id });
                            setToast({ type: "success", text: "₹500 listing fee paid!" });
                            loadData();
                          } catch (err) {
                            setToast({
                              type: "error",
                              text: err instanceof Error ? err.message : "Payment failed.",
                            });
                          } finally {
                            setPayingListingId(null);
                          }
                        }}
                      >
                        Pay ₹500 Listing Fee
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditModal(pg)}
                    >
                      Edit
                    </Button>
                    {pg.status === "approved" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusChange(id, "paused")}
                      >
                        <PauseCircle className="w-3.5 h-3.5" />
                        Pause
                      </Button>
                    )}
                    {pg.status === "paused" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusChange(id, "approved")}
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        Resume
                      </Button>
                    )}
                    {(pg.status === "approved" || pg.status === "paused") && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusChange(id, "rented")}
                      >
                        Mark Rented
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {listings && (
          <Pagination
            page={listings.pagination.page}
            totalPages={listings.pagination.totalPages}
            onPageChange={setPgPage}
          />
        )}
      </section>
        </>
      )}

      {/* Incoming Enquiries */}
      {section === "orders" && (
      <section className="bg-white rounded-2xl border border-[#E8EAE5] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#292D29]">Tenant Enquiries &amp; Visits</h2>
          <p className="text-xs text-[#737A73]">
            Accept an enquiry to share contact details and chat directly.
          </p>
        </div>

        {enqItems.length === 0 ? (
          <EmptyState
            title="No tenant enquiries yet"
            description="Once tenants enquire about your approved listings, they will appear here."
          />
        ) : (
          <div className="space-y-3">
            {enqItems.map((enq) => (
              <div
                key={enq.id}
                className="rounded-xl border border-[#E8EAE5] p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#292D29]">
                        {enq.tenant?.name || "Tenant"}
                      </span>
                      <StatusBadge status={enq.status} />
                    </div>
                    <p className="text-xs text-[#737A73]">
                      For: {enq.listing?.title || "Listing"}
                      {(enq.tenant?.phone || enq.tenant?.email) && (
                        <>
                          {" "}
                          · Phone: <strong className="text-[#292D29]">{enq.tenant?.phone || "—"}</strong>
                          {enq.tenant?.email ? ` · ${enq.tenant.email}` : ""}
                          {enq.tenant?.city ? ` · ${enq.tenant.city}` : ""}
                        </>
                      )}
                    </p>
                    <p className="text-sm text-[#292D29]">“{enq.message}”</p>
                  </div>

                  {enq.status === "pending" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleEnquiryAction(enq.id, "accepted")}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Accept
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleEnquiryAction(enq.id, "rejected")}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>

                {enq.visits && enq.visits.length > 0 && (
                  <div className="pt-2 border-t border-[#E8EAE5] space-y-2">
                    {enq.visits.map((v) => (
                      <div
                        key={v.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F8F7F2] px-3 py-2 rounded-lg"
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#292D29]">
                          <Calendar className="w-3.5 h-3.5 text-[#244C3B]" />
                          Visit: {v.slot}
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={v.status} />
                          {v.status === "proposed" && (
                            <>
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleVisitAction(v.id, "confirmed")}
                              >
                                Confirm
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleVisitAction(v.id, "cancelled")}
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {enquiries && (
          <Pagination
            page={enquiries.pagination.page}
            totalPages={enquiries.pagination.totalPages}
            onPageChange={setEnqPage}
          />
        )}
      </section>
      )}

      {/* Incoming Payouts & Receipts */}
      {section === "payments" && (
        <div className="space-y-6">
          <ProviderPayoutSection />
          <TransactionsSection
            title="Payments & Admin Payouts"
            subtitle="Tenant rent payments are collected by Admin via Razorpay and released to your account."
          />
        </div>
      )}

      {/* Create / Edit PG Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit PG Listing" : "List a New Home / PG"}
        maxWidth="max-w-3xl"
      >
        <p className="text-xs text-[#737A73] mb-3">
          Minimum 5 photos and at least 1 property document are required.
        </p>
        <form onSubmit={handleSaveListing} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <FloatingInput
                label="Listing title (e.g. Sunlit Single Room near FC Road)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <FloatingSelect
              label="Category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as "budget" | "standard" | "premium")
              }
            >
              <option value="budget">Budget (Rs 2,000–3,500)</option>
              <option value="standard">Standard (Rs 4,000–7,000)</option>
              <option value="premium">Premium (Rs 8,000+)</option>
            </FloatingSelect>

            <FloatingSelect
              label="Room type"
              value={roomType}
              onChange={(e) =>
                setRoomType(e.target.value as "single" | "shared" | "pg" | "flat")
              }
            >
              <option value="pg">PG</option>
              <option value="single">Single Room</option>
              <option value="shared">Shared Room</option>
              <option value="flat">Flat</option>
            </FloatingSelect>

            <FloatingInput
              label="Monthly rent (Rs)"
              type="number"
              value={rent}
              onChange={(e) => setRent(e.target.value)}
              required
            />

            <FloatingInput
              label="Security deposit (Rs)"
              type="number"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
              required
            />

            <FloatingInput
              label="Area / Neighbourhood"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              required
            />

            <FloatingInput
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />

            <FloatingSelect
              label="Gender preference"
              value={genderSpecific}
              onChange={(e) =>
                setGenderSpecific(e.target.value as "any" | "male" | "female")
              }
            >
              <option value="any">Any</option>
              <option value="male">Male only</option>
              <option value="female">Female only</option>
            </FloatingSelect>
          </div>

          <FloatingTextarea
            label="House rules (comma separated)"
            value={rulesText}
            onChange={(e) => setRulesText(e.target.value)}
          />

          {/* Facilities */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#737A73] mb-2">
              Facilities
            </p>
            <div className="flex flex-wrap gap-2">
              {FACILITY_KEYS.map((key) => {
                const checked = Boolean(facilities[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setFacilities((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      checked
                        ? "bg-[#244C3B] text-white border-[#244C3B]"
                        : "bg-white text-[#292D29] border-[#E8EAE5]"
                    }`}
                  >
                    {key === "attachedBathroom"
                      ? "Attached Bath"
                      : key.toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5+ Photos Upload */}
          <div className="rounded-xl border border-[#E8EAE5] p-4 space-y-3 bg-[#F8F7F2]/60">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#292D29]">
                  Property Photos ({photos.length} / 5 minimum)
                </p>
                <p className="text-xs text-[#737A73]">
                  Upload exterior, bedroom, bathroom, kitchen, and common area photos.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#244C3B] text-white text-xs font-semibold cursor-pointer hover:bg-[#1B3A2C]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingPhoto ? "Uploading..." : "Upload Photos"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                />
              </label>
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {photos.map((url, idx) => (
                  <div key={idx} className="relative group rounded-lg overflow-hidden h-20 border border-[#E8EAE5]">
                    <img src={url} alt={`PG ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Property Documents */}
          <div className="rounded-xl border border-[#E8EAE5] p-4 space-y-3 bg-[#F8F7F2]/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#244C3B]" />
                <p className="text-sm font-semibold text-[#292D29]">
                  Indian Property &amp; Owner Documents
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setDocuments((prev) => [
                    ...prev,
                    {
                      docType: "electricity_bill",
                      title: "",
                      referenceNumber: "",
                      issuedBy: "",
                      fileUrl: "",
                      notes: "",
                    },
                  ])
                }
              >
                + Add Document
              </Button>
            </div>

            {documents.map((doc, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl border border-[#E8EAE5] p-3.5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FloatingSelect
                    label="Document type"
                    value={doc.docType}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, docType: e.target.value } : d
                        )
                      )
                    }
                  >
                    {DOC_TYPES.map((dt) => (
                      <option key={dt.value} value={dt.value}>
                        {dt.label}
                      </option>
                    ))}
                  </FloatingSelect>
                  <FloatingInput
                    label="Document title"
                    value={doc.title}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, title: e.target.value } : d
                        )
                      )
                    }
                    required
                  />
                  <FloatingInput
                    label="Reference / Registration No."
                    value={doc.referenceNumber}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, referenceNumber: e.target.value } : d
                        )
                      )
                    }
                    required
                  />
                  <FloatingInput
                    label="Issued by (optional)"
                    value={doc.issuedBy || ""}
                    onChange={(e) =>
                      setDocuments((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, issuedBy: e.target.value } : d
                        )
                      )
                    }
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#244C3B] text-[#244C3B] text-xs font-semibold cursor-pointer hover:bg-[#244C3B]/5">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingDoc
                      ? "Uploading..."
                      : doc.fileUrl
                        ? "Replace Document File"
                        : "Upload Document File"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleDocUpload(idx, e.target.files?.[0])}
                    />
                  </label>
                  {doc.fileUrl && (
                    <span className="text-xs font-medium text-[#287A4B]">
                      ✓ File attached
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingId ? "Save Changes" : "Submit for Verification"}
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
