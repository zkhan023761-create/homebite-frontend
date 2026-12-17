import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  ClipboardList,
  Compass,
  FileText,
  Flag,
  HelpCircle,
  IndianRupee,
  Info,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Star,
  User as UserIcon,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar } from "@/components/common/StatusBadge";
import { useScrollLock } from "@/hooks/useScrollLock";

interface SidebarItem {
  id: string;
  label: string;
  to?: string;
  onClick?: () => void;
  active?: boolean;
  icon: typeof LayoutDashboard;
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  activeSection?: string;
  onSelectSection?: (section: string) => void;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  activeSection,
  onSelectSection,
  headerRight,
  children,
}: DashboardShellProps) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useScrollLock(mobileOpen);

  const isAdminRoute = location.pathname.startsWith("/admin");

  const primaryItems: SidebarItem[] =
    user?.role === "admin" && isAdminRoute
      ? [
          {
            id: "dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
            active: activeSection === "dashboard",
            onClick: onSelectSection ? () => onSelectSection("dashboard") : undefined,
            to: onSelectSection ? undefined : "/admin",
          },
          {
            id: "pg_queue",
            label: "Pending PGs",
            icon: Building2,
            active: activeSection === "pg_queue",
            onClick: onSelectSection ? () => onSelectSection("pg_queue") : undefined,
            to: onSelectSection ? undefined : "/admin/pgs",
          },
          {
            id: "cook_queue",
            label: "Pending Cooks",
            icon: Utensils,
            active: activeSection === "cook_queue",
            onClick: onSelectSection ? () => onSelectSection("cook_queue") : undefined,
            to: onSelectSection ? undefined : "/admin/cooks",
          },
          {
            id: "enquiries",
            label: "Tenant Requests",
            icon: ClipboardList,
            active: activeSection === "enquiries",
            onClick: onSelectSection ? () => onSelectSection("enquiries") : undefined,
            to: onSelectSection ? undefined : "/admin/enquiries",
          },
          {
            id: "reviews",
            label: "User Reviews",
            icon: Star,
            active: activeSection === "reviews",
            onClick: () => onSelectSection?.("reviews"),
            to: onSelectSection ? undefined : "/admin",
          },
          {
            id: "reports",
            label: "Reports",
            icon: Flag,
            active: activeSection === "reports",
            onClick: () => onSelectSection?.("reports"),
            to: onSelectSection ? undefined : "/admin",
          },
          {
            id: "users",
            label: "Users",
            icon: Users,
            active: activeSection === "users",
            onClick: () => onSelectSection?.("users"),
            to: onSelectSection ? undefined : "/admin",
          },
          {
            id: "payments",
            label: "Payments & Payouts",
            icon: IndianRupee,
            active: activeSection === "payments",
            onClick: () => onSelectSection?.("payments"),
            to: onSelectSection ? undefined : "/admin/payments",
          },
          {
            id: "money",
            label: "Money Ledger",
            icon: IndianRupee,
            active: activeSection === "money",
            onClick: () => onSelectSection?.("money"),
            to: onSelectSection ? undefined : "/admin/money",
          },
          {
            id: "payouts",
            label: "Payout Requests",
            icon: IndianRupee,
            active: activeSection === "payouts",
            onClick: () => onSelectSection?.("payouts"),
            to: onSelectSection ? undefined : "/admin",
          },
          {
            id: "provider_details",
            label: "Provider UPI",
            icon: ShieldCheck,
            active: activeSection === "provider_details",
            onClick: () => onSelectSection?.("provider_details"),
            to: onSelectSection ? undefined : "/admin",
          },
          {
            id: "logs",
            label: "Email & Audit Logs",
            icon: FileText,
            active: activeSection === "logs",
            onClick: () => onSelectSection?.("logs"),
            to: onSelectSection ? undefined : "/admin",
          },
          {
            id: "profile",
            label: "My Profile",
            icon: UserIcon,
            to: "/profile",
            active: location.pathname === "/profile",
          },
        ]
      : [
          {
            id: "workspace",
            label:
              user?.role === "owner"
                ? "My Properties"
                : user?.role === "cook"
                  ? "My Kitchen"
                  : user?.role === "admin"
                    ? "Overview"
                    : "My Rooms & Enquiries",
            icon: LayoutDashboard,
            active:
              location.pathname.startsWith("/profile") &&
              activeSection !== "orders" &&
              activeSection !== "payments" &&
              activeSection !== "account",
            onClick: onSelectSection ? () => onSelectSection("workspace") : undefined,
            to: onSelectSection ? undefined : "/profile",
          },
          ...(user?.role !== "admin"
            ? [
                {
                  id: "orders",
                  label:
                    user?.role === "cook"
                      ? "Meal Requests & Orders"
                      : user?.role === "owner"
                        ? "Tenant Enquiries & Visits"
                        : "Meal Requests & Skips",
                  icon: ClipboardList,
                  active: location.pathname.startsWith("/profile") && activeSection === "orders",
                  onClick: onSelectSection ? () => onSelectSection("orders") : undefined,
                  to: onSelectSection ? undefined : "/profile/orders",
                },
                {
                  id: "payments",
                  label:
                    user?.role === "cook" || user?.role === "owner"
                      ? "Payments & Payouts"
                      : "Payments & Receipts",
                  icon: IndianRupee,
                  active: location.pathname.startsWith("/profile") && activeSection === "payments",
                  onClick: onSelectSection ? () => onSelectSection("payments") : undefined,
                  to: onSelectSection ? undefined : "/profile/payments",
                },
              ]
            : []),
          {
            id: "account",
            label: "Edit Profile",
            icon: UserIcon,
            active: location.pathname.startsWith("/profile") && activeSection === "account",
            onClick: onSelectSection ? () => onSelectSection("account") : undefined,
            to: onSelectSection ? undefined : "/profile/account",
          },
          ...(user?.role === "admin"
            ? [
                {
                  id: "admin",
                  label: "Admin Console",
                  icon: ShieldCheck,
                  to: "/admin",
                  active: isAdminRoute,
                },
              ]
            : []),
        ];

  const exploreItems: SidebarItem[] = [
    { id: "home", label: "Home", icon: Compass, to: "/", active: location.pathname === "/" },
    { id: "rooms", label: "Browse Rooms", icon: Building2, to: "/rooms", active: location.pathname === "/rooms" || location.pathname === "/search" },
    { id: "cooks", label: "Home Cooks", icon: Utensils, to: "/cooks", active: location.pathname === "/cooks" },
    { id: "match", label: "Smart Match & Budget", icon: Sparkles, to: "/match", active: location.pathname === "/match" || location.pathname === "/calculator" },
  ];

  const infoItems: SidebarItem[] = [
    { id: "about", label: "About HomeBite", icon: Info, to: "/about", active: location.pathname === "/about" },
    { id: "faq", label: "FAQ", icon: HelpCircle, to: "/faq", active: location.pathname === "/faq" },
    { id: "support", label: "Support", icon: LifeBuoy, to: "/support", active: location.pathname === "/support" },
    { id: "terms", label: "Terms", icon: FileText, to: "/terms", active: location.pathname === "/terms" },
    { id: "privacy", label: "Privacy", icon: Lock, to: "/privacy", active: location.pathname === "/privacy" },
  ];

  const renderNavItem = (item: SidebarItem, pillPrefix: string) => {
    const Icon = item.icon;
    const content = (
      <>
        {item.active && (
          <motion.span
            layoutId={`${pillPrefix}-active-pill`}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="absolute inset-0 rounded-xl bg-white/14"
          />
        )}
        {item.active && (
          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#F59E0B]" />
        )}
        <Icon className="relative z-10 h-4.5 w-4.5 shrink-0" />
        <span className="relative z-10 truncate">{item.label}</span>
      </>
    );

    const cls = `relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
      item.active
        ? "text-white"
        : "text-[#FFFDF8]/75 hover:bg-white/8 hover:text-white"
    }`;

    if (item.to) {
      return (
        <Link
          key={item.id}
          to={item.to}
          onClick={() => setMobileOpen(false)}
          className={cls}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          item.onClick?.();
          setMobileOpen(false);
        }}
        className={cls}
      >
        {content}
      </button>
    );
  };

  const renderSidebarBody = (pillPrefix: string) => (
    <div className="flex h-full flex-col justify-between bg-[#1B263B] px-3.5 py-5 text-white">
      <div className="flex min-h-0 flex-1 flex-col gap-5">
        {/* Brand */}
        <div className="flex shrink-0 items-center justify-between px-1.5">
          <Link to="/" className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-white shadow-sm">
              <img
                src="/images/logo.png"
                alt="HomeBite"
                className="h-10 w-10 object-contain"
              />
            </span>
            <span className="font-['Urbanist'] text-xl font-bold tracking-tight text-white">
              Home<span className="text-[#F59E0B]">Bite</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto pr-1">
          {/* Workspace Nav */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
              Dashboard
            </p>
            {primaryItems.map((item) => renderNavItem(item, pillPrefix))}
          </div>

          {/* Marketplace Links */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
              Marketplace
            </p>
            {exploreItems.map((item) => renderNavItem(item, pillPrefix))}
          </div>

          {/* Info & Support */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
              Info &amp; Support
            </p>
            {infoItems.map((item) => renderNavItem(item, pillPrefix))}
          </div>
        </div>
      </div>

      {/* User Footer */}
      <div className="space-y-2 border-t border-white/12 pt-4">
        {user && (
          <div className="flex items-center gap-3 rounded-xl bg-white/8 px-3 py-2.5">
            <Avatar name={user.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user.name}
              </p>
              <p className="truncate text-[11px] capitalize text-white/65">
                {user.role}
                {user.city ? ` · ${user.city}` : ""}
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <LogOut className="h-4.5 w-4.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#FFFDF8] text-[#1B263B]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="fixed inset-y-0 left-0 z-30 w-64 border-r border-[#131C2E]">
          {renderSidebarBody("desktop-sidebar")}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 32 }}
              className="relative z-10 h-full w-72 shadow-2xl overscroll-contain"
            >
              {renderSidebarBody("mobile-sidebar")}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#EAE3D5] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-[#EAE3D5] bg-white text-[#1B263B] hover:bg-[#FFFDF8] lg:hidden cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-[#1B263B] sm:text-xl">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-xs text-[#647084] sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerRight}
            <Link
              to="/rooms"
              className="hidden sm:inline-flex h-9 items-center rounded-xl border border-[#EAE3D5] bg-white px-3.5 text-xs font-semibold text-[#1B263B] hover:border-[#1B263B] transition-colors"
            >
              Browse Marketplace
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
