import { motion } from "framer-motion";
import { BarChart3, Building2, IndianRupee, Users } from "lucide-react";
import { formatRupees } from "@/utils/cost";

interface AdminChartsProps {
  stats: {
    usersByRole?: Record<string, number>;
    listingsByStatus?: Record<string, number>;
    cooksByStatus?: Record<string, number>;
    enquiries?: number;
    mealRequests?: number;
    mealSubscriptions?: number;
    openReports?: number;
  } | null;
  paymentSummary?: {
    totalCollected: number;
    heldByAdmin: number;
    releasedToPayees: number;
    subscriptionRevenue: number;
    refundedTotal?: number;
  } | null;
}

function AnimatedBar({
  label,
  value,
  max,
  color,
  displayValue,
  delay = 0,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  displayValue?: string;
  delay?: number;
}) {
  const pct = max > 0 ? Math.max(value > 0 ? 6 : 0, Math.round((value / max) * 100)) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#292D29] capitalize">{label}</span>
        <span className="font-bold text-[#292D29] tabular-nums">{displayValue ?? value}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2F3EF]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function DonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerValue: number;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#F2F3EF"
            strokeWidth="12"
          />
          {total > 0 &&
            segments.map((seg, i) => {
              const frac = seg.value / total;
              const dash = frac * circumference;
              const currentOffset = offset;
              offset += dash;
              if (seg.value <= 0) return null;
              return (
                <motion.circle
                  key={seg.label}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={-currentOffset}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.45, delay: i * 0.08 }}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-bold text-[#292D29] tabular-nums leading-none">
            {centerValue}
          </span>
          <span className="text-[10px] font-medium text-[#737A73] mt-0.5">{centerLabel}</span>
        </div>
      </div>

      <div className="w-full space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 text-[#292D29]">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label}
              </span>
              <span className="font-bold text-[#292D29] tabular-nums">
                {seg.value} <span className="font-normal text-[#737A73]">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminChartsPanel({ stats, paymentSummary }: AdminChartsProps) {
  const usersMap = stats?.usersByRole || {};
  const userSegments = [
    { label: "Tenants", value: usersMap.tenant || 0, color: "#244C3B" },
    { label: "Home Owners", value: usersMap.owner || 0, color: "#D9A86C" },
    { label: "Home Cooks", value: usersMap.cook || 0, color: "#287A4B" },
  ];
  const nonAdminTotal = userSegments.reduce((s, x) => s + x.value, 0);

  const listingsMap = stats?.listingsByStatus || {};
  const cooksMap = stats?.cooksByStatus || {};
  const moderationRows = [
    { label: "Approved PGs", value: listingsMap.approved || 0, color: "#287A4B" },
    { label: "Pending PGs", value: listingsMap.pending || 0, color: "#ED9B27" },
    { label: "Rejected PGs", value: listingsMap.rejected || 0, color: "#D32F2F" },
    { label: "Approved Cooks", value: cooksMap.approved || 0, color: "#244C3B" },
    { label: "Pending Cooks", value: cooksMap.pending || 0, color: "#D9A86C" },
  ];
  const modMax = Math.max(1, ...moderationRows.map((r) => r.value));

  const payRows = [
    { label: "Total Collected", value: paymentSummary?.totalCollected || 0, color: "#244C3B" },
    { label: "Held in Escrow", value: paymentSummary?.heldByAdmin || 0, color: "#ED9B27" },
    { label: "Released Payouts", value: paymentSummary?.releasedToPayees || 0, color: "#287A4B" },
    { label: "Subscriptions (₹299)", value: paymentSummary?.subscriptionRevenue || 0, color: "#D9A86C" },
    { label: "Refunded", value: paymentSummary?.refundedTotal || 0, color: "#D32F2F" },
  ];
  const payMax = Math.max(1, ...payRows.map((r) => r.value));

  const activityCols = [
    { label: "Room Enquiries", value: stats?.enquiries || 0, color: "#244C3B" },
    { label: "Meal Orders", value: stats?.mealRequests || 0, color: "#287A4B" },
    { label: "Subscriptions", value: stats?.mealSubscriptions || 0, color: "#D9A86C" },
    { label: "Open Reports", value: stats?.openReports || 0, color: "#D32F2F" },
  ];
  const actMax = Math.max(1, ...activityCols.map((c) => c.value));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* 1. Users by Role Donut */}
      <div className="bg-white rounded-2xl border border-[#E8EAE5] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#292D29] inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-[#244C3B]" />
              Users Distribution
            </h3>
            <p className="text-xs text-[#737A73]">Live breakdown across platform roles</p>
          </div>
        </div>
        <DonutChart
          segments={userSegments}
          centerLabel="Users"
          centerValue={nonAdminTotal}
        />
      </div>

      {/* 2. Platform Activity Vertical Column Chart */}
      <div className="bg-white rounded-2xl border border-[#E8EAE5] p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#292D29] inline-flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#244C3B]" />
            Platform Activity
          </h3>
          <p className="text-xs text-[#737A73]">Enquiries, meal requests, plans &amp; reports</p>
        </div>
        <div className="grid grid-cols-4 gap-3 items-end h-32 pt-2">
          {activityCols.map((col, idx) => {
            const pct = actMax > 0 ? Math.max(col.value > 0 ? 14 : 4, Math.round((col.value / actMax) * 100)) : 4;
            return (
              <div key={col.label} className="flex flex-col items-center justify-end h-full gap-1.5">
                <span className="text-xs font-bold text-[#292D29] tabular-nums">{col.value}</span>
                <div className="w-full max-w-11 flex-1 flex items-end rounded-t-xl bg-[#F2F3EF] overflow-hidden">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: 0.55, delay: idx * 0.07, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full rounded-t-xl"
                    style={{ backgroundColor: col.color }}
                  />
                </div>
                <span className="text-[11px] text-[#737A73] text-center leading-tight">
                  {col.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Listings & Kitchens Status */}
      <div className="bg-white rounded-2xl border border-[#E8EAE5] p-5 space-y-3.5">
        <div>
          <h3 className="text-sm font-bold text-[#292D29] inline-flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#244C3B]" />
            PG &amp; Kitchen Moderation
          </h3>
          <p className="text-xs text-[#737A73]">Approval pipeline status</p>
        </div>
        <div className="space-y-2.5">
          {moderationRows.map((row, idx) => (
            <AnimatedBar
              key={row.label}
              label={row.label}
              value={row.value}
              max={modMax}
              color={row.color}
              delay={idx * 0.05}
            />
          ))}
        </div>
      </div>

      {/* 4. Revenue, Escrow & Payouts */}
      <div className="bg-white rounded-2xl border border-[#E8EAE5] p-5 space-y-3.5">
        <div>
          <h3 className="text-sm font-bold text-[#292D29] inline-flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#244C3B]" />
            Payments &amp; Escrow Overview
          </h3>
          <p className="text-xs text-[#737A73]">Real Razorpay collections, payouts &amp; refunds</p>
        </div>
        <div className="space-y-2.5">
          {payRows.map((row, idx) => (
            <AnimatedBar
              key={row.label}
              label={row.label}
              value={row.value}
              max={payMax}
              color={row.color}
              displayValue={formatRupees(row.value)}
              delay={idx * 0.05}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
