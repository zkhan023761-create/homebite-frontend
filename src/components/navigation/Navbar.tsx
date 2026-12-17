import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Heart, LogOut, Menu, User as UserIcon, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useScrollLock } from "@/hooks/useScrollLock";

const ROOM_LINKS = [
  { title: "All Rooms", desc: "Browse verified PGs, shared rooms & flats", to: "/rooms", image: "/images/rooms-campus.jpg" },
  { title: "Budget PG", desc: "₹2,000–3,500/mo · Essential shared stays", to: "/rooms?category=budget", image: "/images/rooms-budget.jpg" },
  { title: "Standard PG", desc: "₹4,000–7,000/mo · Wi-Fi & furnished", to: "/rooms?category=standard", image: "/images/rooms-standard.jpg" },
  { title: "Premium PG", desc: "₹8,000–15,000+/mo · Private AC rooms", to: "/rooms?category=premium", image: "/images/rooms-premium.jpg" },
];

export function Navbar({ transparentOverHero = false }: { transparentOverHero?: boolean }) {
  const { user, signOut } = useAuth();
  const { items: wishlistItems, setDrawerOpen } = useWishlist();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [hoveredRoom, setHoveredRoom] = useState<string | null>(null);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useScrollLock(mobileOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isSolid = !transparentOverHero || scrolled || mobileOpen;

  const navItem = (to: string, label: string) => (
    <NavLink
      to={to}
      onMouseEnter={() => setHoveredNav(to)}
      onMouseLeave={() => setHoveredNav(null)}
      className={({ isActive }) =>
        `group relative px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
          isActive ? "text-white" : "text-[#FFFDF8]/85 hover:text-white"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="navbar-active-pill"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="absolute inset-0 rounded-lg bg-white/15"
            />
          )}
          {!isActive && hoveredNav === to && (
            <motion.span
              layoutId="navbar-hover-pill"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="absolute inset-0 rounded-lg bg-white/10"
            />
          )}
          <span className="relative z-10">{label}</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-3 right-3 h-0.5 origin-left scale-x-0 rounded-full bg-[#F59E0B] transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
          />
        </>
      )}
    </NavLink>
  );

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-30 bg-[#0B1220]/45 backdrop-blur-xs lg:hidden"
          />
        )}
      </AnimatePresence>
      <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-7xl rounded-2xl z-40 transition-all duration-300 ${
        isSolid
          ? "bg-[#1B263B]/95 backdrop-blur-xl border border-white/15 shadow-[0_18px_40px_rgba(16,24,39,0.28)]"
          : "bg-[#141D2E]/65 backdrop-blur-xl border border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.22)]"
      }`}
    >
      <div className="mx-auto flex h-16 items-center justify-between px-3 sm:px-6">
        {/* Brand */}
        <Link to="/" className="group flex items-center gap-2.5 sm:gap-3 shrink-0">
          <motion.span
            whileHover={{ scale: 1.06, rotate: -3 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 22 }}
            className="grid h-10 w-10 sm:h-12 sm:w-12 place-items-center rounded-xl bg-white shadow-sm"
          >
            <img src="/images/logo.png" alt="HomeBite" className="h-8 w-8 sm:h-10 sm:w-10 object-contain" />
          </motion.span>
          <span className="font-['Urbanist'] text-xl font-bold tracking-tight text-white">
            Home<span className="text-[#F59E0B]">Bite</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          <div
            className="relative"
            onMouseEnter={() => setRoomsOpen(true)}
            onMouseLeave={() => setRoomsOpen(false)}
          >
            <button
              type="button"
              onClick={() => setRoomsOpen((v) => !v)}
              onMouseEnter={() => setHoveredNav("rooms")}
              onMouseLeave={() => setHoveredNav(null)}
              aria-expanded={roomsOpen}
              className="relative inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-[#FFFDF8]/90 transition hover:text-white cursor-pointer"
            >
              {hoveredNav === "rooms" && (
                <motion.span
                  layoutId="navbar-hover-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-lg bg-white/10"
                />
              )}
              <span className="relative z-10">Rooms</span>
              <ChevronDown className={`relative z-10 h-3.5 w-3.5 transition-transform duration-200 ${roomsOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {roomsOpen && (() => {
                const activeLink = ROOM_LINKS.find((r) => r.title === hoveredRoom) || ROOM_LINKS[0];
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onMouseLeave={() => setHoveredRoom(null)}
                    className="absolute left-0 top-full mt-2 grid w-130 grid-cols-[1.2fr_0.95fr] gap-2.5 rounded-2xl border border-[#EAE3D5] bg-white p-2.5 shadow-2xl"
                  >
                    <div className="space-y-0.5">
                      {ROOM_LINKS.map((item, idx) => {
                        const isHovered = hoveredRoom === item.title;
                        return (
                          <motion.div
                            key={item.title}
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.15, delay: idx * 0.03 }}
                          >
                            <Link
                              to={item.to}
                              onMouseEnter={() => setHoveredRoom(item.title)}
                              onClick={() => setRoomsOpen(false)}
                              className="group relative flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 transition-colors"
                            >
                              {isHovered && (
                                <motion.span
                                  layoutId="rooms-dropdown-hover"
                                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                                  className="absolute inset-0 rounded-xl bg-[#FFF8EC] border border-[#1B263B]/12"
                                />
                              )}
                              <div className="relative z-10">
                                <div className="text-sm font-semibold text-[#1B263B] transition-colors group-hover:text-[#1B263B]">
                                  {item.title}
                                </div>
                                <div className="text-xs text-[#647084]">{item.desc}</div>
                              </div>
                              <span className="relative z-10 text-xs font-bold text-[#1B263B] opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0">
                                →
                              </span>
                            </Link>
                          </motion.div>
                        );
                      })}
                    </div>

                    {/* Right Preview Image Panel */}
                    <Link
                      to={activeLink.to}
                      onClick={() => setRoomsOpen(false)}
                      className="relative overflow-hidden rounded-xl bg-[#141D2E] min-h-52.5 block"
                    >
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={activeLink.image}
                          src={activeLink.image}
                          alt={activeLink.title}
                          initial={{ opacity: 0, scale: 1.06 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </AnimatePresence>
                      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-transparent" />
                      <div className="relative z-10 flex h-full flex-col justify-end p-3.5 text-white">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
                          Direct Owner Stays
                        </span>
                        <p className="text-sm font-bold leading-snug">{activeLink.title}</p>
                      </div>
                    </Link>
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </div>

          {navItem("/cooks", "Home Cooks")}
          {navItem("/match", "Smart Match & Budget")}
          {navItem("/about", "About")}
          {navItem("/faq", "FAQ")}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open saved rooms wishlist"
                className="relative grid h-9 w-9 place-items-center rounded-full bg-white/12 text-white transition hover:bg-white/20 cursor-pointer"
              >
                <Heart className="h-4 w-4" />
                {wishlistItems.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#F59E0B] px-1 text-[10px] font-bold text-[#1B263B]">
                    {wishlistItems.length}
                  </span>
                )}
              </button>
              <Link
                to={user.role === "admin" ? "/admin" : "/profile"}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[#F59E0B] px-4 text-sm font-semibold text-[#1B263B] transition hover:bg-[#FBBF24]"
              >
                <UserIcon className="h-4 w-4" />
                {user.role === "admin" ? "Admin Panel" : `${user.name.split(" ")[0]} · Profile`}
              </Link>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  navigate("/login");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-[#FFFDF8]/85 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-3.5 py-1.5 text-sm font-medium text-[#FFFDF8]/90 transition hover:bg-white/10 hover:text-white"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex h-9 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#1B263B] shadow-sm transition hover:bg-[#FFFDF8]"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="grid h-10 w-10 place-items-center rounded-xl bg-white/12 text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-t border-white/10 bg-[#131C2E] px-4 pb-5 pt-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {[
                { label: "Browse PG Rooms", to: "/rooms" },
                { label: "Home Cooks & Dabba", to: "/cooks" },
                { label: "Smart Living Match", to: "/match" },
                { label: "Monthly Calculator", to: "/calculator" },
                { label: "About HomeBite", to: "/about" },
                { label: "FAQ & Help", to: "/faq" },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#FFFDF8] hover:bg-white/10"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
                {user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        setDrawerOpen(true);
                      }}
                      className="flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white"
                    >
                      <Heart className="h-4 w-4 text-[#F59E0B]" />
                      Saved Rooms ({wishlistItems.length})
                    </button>
                    <Link
                      to={user.role === "admin" ? "/admin" : "/profile"}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-[#F59E0B] px-4 py-2.5 text-center text-sm font-semibold text-[#1B263B]"
                    >
                      {user.role === "admin" ? "Admin Panel" : "My Profile"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        signOut();
                        navigate("/login");
                      }}
                      className="rounded-xl border border-white/25 px-4 py-2.5 text-sm font-medium text-white"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-white/25 px-4 py-2.5 text-center text-sm font-medium text-white"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#1B263B]"
                    >
                      Get started
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
    </>
  );
}
