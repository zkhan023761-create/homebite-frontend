import { Link } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";

export function TermsPage() {
  return (
    <PublicLayout>
      <section className="bg-gradient-to-br from-[#1B3A2D] via-[#244C3B] to-[#2D5E49] px-4 py-12 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D9A86C]">
            Legal · HomeBite
          </span>
          <h1 className="mt-2 text-3xl font-bold">Terms &amp; Conditions</h1>
          <p className="mt-1 text-sm text-[#F8F7F2]/75">Last updated: December 2026</p>
        </div>
      </section>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-6 rounded-2xl border border-[#E8EAE5] bg-white p-6 sm:p-8 text-sm leading-relaxed text-[#737A73]">
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">1. Platform Role</h2>
            <p>
              HomeBite connects students and working professionals with verified PG/room owners and
              local home cooks. All property listings, cook profiles, and user reviews are subject to
              Admin verification before appearing publicly on HomeBite.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              2. Platform Fees, Brokerage &amp; Membership
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>PG / Room Booking Fee:</strong> A transparent <strong>₹500</strong>{" "}
                platform/brokerage fee applies to accepted room booking payments, while the full
                room rent is credited to the Homeowner.
              </li>
              <li>
                <strong>Property Listing Fee:</strong> Homeowners pay a <strong>₹500</strong>{" "}
                listing fee per property submitted on HomeBite.
              </li>
              <li>
                <strong>Home-Cooked Meal Fee:</strong> A <strong>₹5</strong> platform fee applies
                per tiffin/meal order, while the full meal price is credited to the Home Cook.
              </li>
              <li>
                <strong>Tenant Membership:</strong> The Free Plan covers Budget and Standard PGs.
                The <strong>Premium Plan (₹299/month)</strong> unlocks enquiries and bookings for
                Premium PG listings.
              </li>
            </ul>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              3. Property &amp; Kitchen Verification
            </h2>
            <p>
              Homeowners must provide accurate room details, rent, deposit, at least 5 real photos,
              and valid Indian property &amp; identity documents (Aadhaar/PAN, Sale Deed / Index II,
              electricity or municipal tax bill, and applicable NOCs). Home Cooks must maintain
              accurate kitchen details, menus, and pricing.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              4. Payments, Escrow, Refunds &amp; Provider Payouts
            </h2>
            <p>
              All customer payments are processed through Razorpay Checkout and verified on our
              servers. Provider earnings are held in Admin escrow until the Cook or Homeowner
              submits a valid UPI ID and 10-digit Indian mobile number, completes Admin
              verification, and requests a payout. Admin approves and disburses payouts with a UTR
              reference. Eligible refunds are processed back via Razorpay and logged with receipts.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">5. Skip a Meal Day</h2>
            <p>
              Tenants with accepted meal subscriptions may skip eligible upcoming meals prior to
              the cook&apos;s configured cut-off time (default 12 hours before meal time) up to the
              monthly allowance (default 4 skips/month). Active skips generate meal credits and can
              be undone before cut-off.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              6. Reviews &amp; Account Conduct
            </h2>
            <p>
              All reviews submitted by Tenants, Homeowners, and Cooks are reviewed by Admin before
              publication. Submitting misleading documents, fake listings, or abusive content may
              result in rejection or account suspension.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function PrivacyPage() {
  return (
    <PublicLayout>
      <section className="bg-gradient-to-br from-[#1B3A2D] via-[#244C3B] to-[#2D5E49] px-4 py-12 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D9A86C]">
            Privacy · HomeBite
          </span>
          <h1 className="mt-2 text-3xl font-bold">Privacy Policy</h1>
          <p className="mt-1 text-sm text-[#F8F7F2]/75">Last updated: December 2026</p>
        </div>
      </section>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-6 rounded-2xl border border-[#E8EAE5] bg-white p-6 sm:p-8 text-sm leading-relaxed text-[#737A73]">
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">1. Data We Collect</h2>
            <p>
              We collect account information (name, email, phone number, city, role), optional
              Google Sign-In identifiers, property photos and verification documents, cook menus,
              booking/order records, and Razorpay transaction &amp; payout references.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              2. Contact &amp; Document Confidentiality
            </h2>
            <p>
              Homeowner phone numbers and emails remain hidden on public listings and are revealed
              to a tenant only after the owner accepts their enquiry. When a tenant sends a booking
              request, their contact details are shared with that Homeowner and Admin to coordinate
              visits. Verification documents (Aadhaar/PAN, Sale Deed, utility bills) are stored
              privately and are accessible only to the submitting owner and Admin — never publicly.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              3. Payment &amp; UPI Information
            </h2>
            <p>
              Customer payments are handled by Razorpay; HomeBite does not store card numbers or
              CVV data. Cook and Homeowner UPI IDs and registered mobile numbers are used solely for
              Admin verification and payout transfers and are never exposed publicly.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              4. Voice-to-Food &amp; Translations
            </h2>
            <p>
              Voice recordings uploaded in the Cook Kitchen are transcribed and formatted into a
              Hinglish menu draft for review and are not published until confirmed by the cook.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              5. Emails, Security &amp; Retention
            </h2>
            <p>
              Transactional notifications (password reset OTPs, verification updates, bookings,
              receipts, refunds, and payouts) are delivered via Resend and logged for auditability.
              Passwords are hashed with bcrypt, and sessions use signed JWTs with rotating refresh
              tokens.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function SupportPage() {
  return (
    <PublicLayout>
      <section className="bg-gradient-to-br from-[#1B3A2D] via-[#244C3B] to-[#2D5E49] px-4 py-12 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D9A86C]">
            Help &amp; Support
          </span>
          <h1 className="mt-2 text-3xl font-bold">Support</h1>
          <p className="mt-1 text-sm text-[#F8F7F2]/75">
            Help with PG bookings, home-cooked meals, payments, verification, and payouts.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-6 rounded-2xl border border-[#E8EAE5] bg-white p-6 sm:p-8 text-sm leading-relaxed text-[#737A73]">
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">For Tenants</h2>
            <p>
              Explore{" "}
              <Link to="/rooms" className="font-semibold text-[#244C3B] underline">
                Browse PG rooms
              </Link>{" "}
              or{" "}
              <Link to="/match" className="font-semibold text-[#244C3B] underline">
                Smart Living Match
              </Link>{" "}
              to pair a verified stay with a nearby home cook. Manage bookings, Skip a Meal Day
              credits, and Razorpay receipts from{" "}
              <Link to="/profile/orders" className="font-semibold text-[#244C3B] underline">
                Meal Requests &amp; Skips
              </Link>{" "}
              and{" "}
              <Link to="/profile/payments" className="font-semibold text-[#244C3B] underline">
                Payments &amp; Receipts
              </Link>
              .
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">
              For Property Owners &amp; Home Cooks
            </h2>
            <p>
              Open{" "}
              <Link to="/profile" className="font-semibold text-[#244C3B] underline">
                My Workspace
              </Link>{" "}
              to upload 5+ property photos &amp; Indian documents or record your daily kitchen menu
              by voice. Set up your UPI ID &amp; 10-digit mobile number in{" "}
              <Link to="/profile/payments" className="font-semibold text-[#244C3B] underline">
                Payments &amp; Payouts
              </Link>{" "}
              to withdraw earnings once verified by Admin.
            </p>
          </div>
          <div>
            <h2 className="mb-1.5 text-base font-bold text-[#244C3B]">Policies &amp; FAQ</h2>
            <p>
              Review our{" "}
              <Link to="/terms" className="font-semibold text-[#244C3B] underline">
                Terms &amp; Conditions
              </Link>
              ,{" "}
              <Link to="/privacy" className="font-semibold text-[#244C3B] underline">
                Privacy Policy
              </Link>
              , or{" "}
              <Link to="/faq" className="font-semibold text-[#244C3B] underline">
                FAQ
              </Link>{" "}
              for detailed answers.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
