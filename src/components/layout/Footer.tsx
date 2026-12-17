import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

export function Footer() {
  const reduced = useReducedMotion();

  return (
    <motion.footer
      initial={reduced ? false : { opacity: 0, y: 20 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="bg-[#111827] px-4 pb-8 pt-12 text-white sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* Shipcraft-inspired closing CTA */}
        <div className="relative mb-12 flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-3xl border border-white/12 bg-[#141D2E] p-7 sm:p-9">
          <img
            src="/images/hero.jpg"
            alt=""
            loading="lazy"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-65"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/85 via-[#1B263B]/65 to-[#1B263B]/45"
          />
          <div className="relative z-10">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
              Start your next chapter
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#FFFDF8] sm:text-3xl">
              Rooms without brokers. Meals from home.
            </h2>
          </div>
          <div className="relative z-10 flex flex-wrap gap-3">
            <Link
              to="/rooms"
              className="inline-flex h-11 items-center rounded-full bg-[#F59E0B] px-6 text-sm font-semibold text-[#1B263B] transition hover:-translate-y-0.5 hover:bg-[#FBBF24]"
            >
              Browse PG rooms →
            </Link>
            <Link
              to="/register?role=owner"
              className="inline-flex h-11 items-center rounded-full border border-[#FFFDF8]/35 px-6 text-sm font-medium text-[#FFFDF8] transition hover:border-white hover:bg-white/10"
            >
              List your home
            </Link>
          </div>
        </div>

        {/* Columns */}
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-white">
                <img src="/images/logo.png" alt="HomeBite" className="h-10 w-10 object-contain" />
              </span>
              <span className="font-['Urbanist'] text-xl font-bold text-white">HomeBite</span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-[#FFFDF8]/70">
              Built for students and working professionals starting fresh in a new city. Direct owner rooms and homemade dabba meals.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">Explore</h3>
            <Link to="/rooms" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Browse PG rooms
            </Link>
            <Link to="/cooks" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Home cooks &amp; dabba
            </Link>
            <Link to="/match" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Smart Living Match
            </Link>
            <Link to="/calculator" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Monthly cost calculator
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">Platform</h3>
            <Link to="/about" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              About HomeBite
            </Link>
            <Link to="/faq" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              FAQ &amp; Help
            </Link>
            <Link to="/profile" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              My Profile
            </Link>
            <Link to="/login" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Sign in
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">Company &amp; Legal</h3>
            <Link to="/terms" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Terms of Service
            </Link>
            <Link to="/privacy" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/support" className="text-sm text-[#FFFDF8]/80 transition hover:translate-x-0.5 hover:text-white">
              Support
            </Link>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#FFFDF8]/60">
          <span>© {new Date().getFullYear()} HomeBite · Rooms without brokers. Meals from home.</span>
          <div className="flex gap-5">
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/support" className="hover:text-white">Support</Link>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
