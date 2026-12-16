import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Search } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/common/Button";
import { FloatingInput } from "@/components/common/FloatingField";

const CATEGORIES = ["All", "Tenants", "Owners", "Home Cooks", "Safety & Privacy"];

const FAQS = [
  {
    category: "Tenants",
    q: "Do I pay any brokerage on HomeBite?",
    a: "No. Every PG, shared room, and flat on HomeBite is listed directly by the property owner. You talk to the owner directly with zero broker fees.",
  },
  {
    category: "Tenants",
    q: "When can I see the owner's phone number?",
    a: "For privacy, owner and tenant phone numbers and email addresses are stripped on the server until the owner accepts your contact request. Once accepted, you can view their phone number and chat directly inside your Profile.",
  },
  {
    category: "Tenants",
    q: "How is the estimated monthly cost calculated?",
    a: "We use one shared formula across the entire platform: monthlyTotal = rent + (mealPrice × mealsPerDay × days). You can customize meals per day and days in the Monthly Calculator.",
  },
  {
    category: "Owners",
    q: "What do I need to list my home or PG?",
    a: "Every owner must upload at least 5 real photos of the home and rooms, plus full home document details (Owner ID Proof, Ownership Deed or Rental Authorisation, Utility Bill, and any Society NOC) before submitting for admin review.",
  },
  {
    category: "Owners",
    q: "Where do I manage my listings and tenant requests?",
    a: "Everything lives in your Profile page (/profile). From there you can edit your profile, add or update listings, pause/mark rooms as rented, accept/decline tenant requests, confirm visit slots, and chat.",
  },
  {
    category: "Home Cooks",
    q: "How does Voice-to-Food menu entry work?",
    a: "In your Profile under Today's Menu, tap the microphone and speak your menu in Hindi, Marathi, or English (for example: 'Aaj lunch mein dal, chawal, roti aur sabzi hai. 100 rupaye.'). HomeBite creates an editable draft first so you can review and publish it.",
  },
  {
    category: "Safety & Privacy",
    q: "How are listings and cooks verified?",
    a: "Admins review submitted photos, property details, owner identity, and ownership/cook registration documents before listings go live.",
  },
];

export function FaqPage() {
  const [activeCat, setActiveCat] = useState("All");
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState(0);

  const q = query.trim().toLowerCase();
  const visible = FAQS.filter((item) => {
    const catMatch = activeCat === "All" || item.category === activeCat;
    const textMatch = !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    return catMatch && textMatch;
  });

  return (
    <PublicLayout>
      <section className="relative flex min-h-[300px] sm:min-h-[360px] items-end overflow-hidden bg-[#1B3A2D] px-4 py-14 sm:py-20 text-white sm:px-6 lg:px-8">
        <img
          src="/images/rooms-budget.jpg"
          alt=""
          loading="lazy"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#162F24]/78 via-[#1B3A2D]/45 to-transparent"
        />
        <div className="relative z-10 mx-auto w-full max-w-4xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D9A86C]">Frequently Asked Questions</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Everything you need to know about HomeBite</h1>
          <p className="mt-2 text-sm text-[#F8F7F2]/80 sm:text-base">
            Answers for students, working professionals, property owners, and home cooks.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-5">
          <FloatingInput
            label="Search FAQ questions"
            icon={<Search className="h-4 w-4" />}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpenIdx(0);
            }}
          />
        </div>

        <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="FAQ categories">
          {CATEGORIES.map((cat) => {
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveCat(cat);
                  setOpenIdx(0);
                }}
                className={`relative h-9 rounded-full px-4 text-sm font-medium transition ${
                  active ? "text-white" : "border border-[#E8EAE5] bg-white text-[#292D29] hover:border-[#244C3B]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="faq-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#244C3B]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-[#E8EAE5] bg-white p-6 text-center text-sm text-[#737A73]">
              No questions matched &ldquo;{query}&rdquo;. Try another keyword.
            </div>
          ) : (
            visible.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="overflow-hidden rounded-2xl border border-[#E8EAE5] bg-white transition hover:border-[#244C3B]/45">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-[#292D29]"
                  >
                    <span>{item.q}</span>
                    <motion.span animate={{ rotate: isOpen ? 45 : 0 }} transition={{ duration: 0.2 }} className="shrink-0 text-[#244C3B]">
                      <Plus className="h-5 w-5" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 text-sm leading-relaxed text-[#737A73]">{item.a}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8EAE5] bg-white p-6">
          <div>
            <h3 className="text-base font-bold text-[#292D29]">Still have a question?</h3>
            <p className="text-sm text-[#737A73]">Browse rooms directly or reach out through support.</p>
          </div>
          <div className="flex gap-2.5">
            <Link to="/rooms">
              <Button>Browse rooms</Button>
            </Link>
            <Link to="/support">
              <Button variant="accent">Support</Button>
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
