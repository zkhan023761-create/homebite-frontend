import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Lock,
  User as UserIcon,
  Phone,
  MapPin,
  Eye,
  EyeOff,
  Home,
  Utensils,
  Search,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiGet, apiPost } from "@/api/client";
import { Button } from "@/components/common/Button";
import { FloatingInput } from "@/components/common/FloatingField";
import { Modal } from "@/components/common/Feedback";
import type { PaginatedResponse, Review, UserRole } from "@/types";

interface AuthPageProps {
  initialMode?: "login" | "register";
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, string | number>
          ) => void;
        };
      };
    };
    __hbGsiInitialized?: boolean;
  }
}

const PERSONAS = [
  {
    initials: "RI",
    name: "Riya, 24",
    role: "New to Pune · Tenant persona",
    quote:
      "I want a safe PG near my office, home-cooked food, and no broker. One search should show all of it.",
    gradient: "from-[#f6b6a0] to-[#8d6ab8]",
  },
  {
    initials: "MS",
    name: "Mr. Sharma, 52",
    role: "Owns two flats · Owner persona",
    quote:
      "Brokers keep a month's rent and send unreliable tenants. I would rather speak to tenants directly.",
    gradient: "from-[#9aa3b8] to-[#3c4256]",
  },
  {
    initials: "SU",
    name: "Sunita, 40",
    role: "Home cook persona",
    quote:
      "I cook for my building. I would like regular customers without typing menus on a phone.",
    gradient: "from-[#ffb36b] to-[#244C3B]",
  },
];

const ROLES: { value: Exclude<UserRole, "admin">; label: string; sub: string; icon: typeof Search }[] = [
  { value: "tenant", label: "Tenant", sub: "Find room & meals", icon: Search },
  { value: "owner", label: "Owner", sub: "List PG directly", icon: Home },
  { value: "cook", label: "Cook", sub: "Sell home meals", icon: Utensils },
];

export function AuthPage({ initialMode = "login" }: AuthPageProps) {
  const navigate = useNavigate();
  const { user, signIn, signUp, googleSignIn } = useAuth();

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [role, setRole] = useState<Exclude<UserRole, "admin">>("tenant");

  // Login state
  const [identity, setIdentity] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);

  // Register state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [agreed, setAgreed] = useState(false);

  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Forgot password OTP modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<"request" | "verify" | "done">("request");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPass, setForgotNewPass] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotErr, setForgotErr] = useState<string | null>(null);
  const [forgotInfo, setForgotInfo] = useState<string | null>(null);
  const [liveReviews, setLiveReviews] = useState<
    { initials: string; name: string; role: string; quote: string; rating?: number; gradient: string }[]
  >([]);

  useEffect(() => {
    apiGet<PaginatedResponse<Review>>("/reviews?limit=12")
      .then((res) => {
        const gradients = [
          "from-[#f6b6a0] to-[#8d6ab8]",
          "from-[#9aa3b8] to-[#3c4256]",
          "from-[#ffb36b] to-[#244C3B]",
        ];
        const mapped = (res.items || [])
          .filter((r) => r.comment && r.author?.name)
          .map((r, idx) => {
            const authorName = r.author?.name || "HomeBite Member";
            const parts = authorName.trim().split(/\s+/);
            const initials =
              ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase() || "HB";
            const roleLabel =
              r.author?.role === "owner"
                ? "Home Owner"
                : r.author?.role === "cook"
                  ? "Home Cook"
                  : "Tenant";
            return {
              initials,
              name: authorName,
              role: `${roleLabel}${r.author?.city ? ` · ${r.author.city}` : ""}`,
              quote: r.comment,
              rating: r.rating,
              gradient: gradients[idx % gradients.length],
            };
          });
        setLiveReviews(mapped);
      })
      .catch(() => undefined);
  }, []);

  const marqueeCards: {
    initials: string;
    name: string;
    role: string;
    quote: string;
    rating?: number;
    gradient: string;
  }[] = [...liveReviews, ...PERSONAS];

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const roleRef = useRef(role);
  roleRef.current = role;

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  useEffect(() => {
    document.title =
      mode === "login" ? "Sign in · HomeBite" : "Create account · HomeBite";
  }, [mode]);

  useEffect(() => {
    if (user) {
      navigate(user.role === "admin" ? "/admin" : "/profile", { replace: true });
    }
  }, [user, navigate]);

  const googleClientId =
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ||
    "495837408698-sbbhm1csun9hqvg7ip0qdit77qpfvsg6.apps.googleusercontent.com";

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;

    const handleCredential = async (res: { credential?: string }) => {
      if (!res?.credential) return;
      setSubmitting(true);
      setError(null);
      try {
        const loggedIn = await googleSignIn(res.credential, roleRef.current);
        navigate(loggedIn.role === "admin" ? "/admin" : "/profile", { replace: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Google sign-in failed.");
      } finally {
        setSubmitting(false);
      }
    };

    const renderGoogleButton = () => {
      const gsi = window.google?.accounts?.id;
      const el = googleBtnRef.current;
      if (!gsi || !el) return;
      if (!window.__hbGsiInitialized) {
        gsi.initialize({
          client_id: googleClientId,
          callback: handleCredential,
        });
        window.__hbGsiInitialized = true;
      }
      const available = el.parentElement?.clientWidth || window.innerWidth - 48;
      const btnWidth = Math.min(360, Math.max(220, Math.floor(available)));
      el.innerHTML = "";
      gsi.renderButton(el, {
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        width: btnWidth,
      });
    };

    let cleanupResize: (() => void) | undefined;
    const setupResize = () => {
      const target = googleBtnRef.current?.parentElement;
      if (!target || typeof ResizeObserver === "undefined") return;
      let lastW = Math.floor(target.clientWidth);
      const ro = new ResizeObserver((entries) => {
        const nextW = Math.floor(entries[0]?.contentRect.width || 0);
        if (nextW > 0 && Math.abs(nextW - lastW) >= 8) {
          lastW = nextW;
          renderGoogleButton();
        }
      });
      ro.observe(target);
      cleanupResize = () => ro.disconnect();
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      setupResize();
      return () => cleanupResize?.();
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      const onLoad = () => {
        renderGoogleButton();
        setupResize();
      };
      existingScript.addEventListener("load", onLoad);
      return () => {
        existingScript.removeEventListener("load", onLoad);
        cleanupResize?.();
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      renderGoogleButton();
      setupResize();
    };
    document.head.appendChild(script);
    return () => cleanupResize?.();
  }, [googleClientId, googleSignIn, navigate, mode]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identity.trim() || !loginPassword) {
      setError("Please enter your email or phone and password.");
      return;
    }
    setSubmitting(true);
    try {
      const loggedIn = await signIn(identity.trim(), loginPassword, rememberMe);
      navigate(loggedIn.role === "admin" ? "/admin" : "/profile", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotErr(null);
    setForgotInfo(null);
    if (!forgotEmail.trim()) {
      setForgotErr("Enter your registered email address.");
      return;
    }
    setForgotBusy(true);
    try {
      const res = await apiPost<{ message?: string; emailConfigured?: boolean }>(
        "/auth/forgot-password",
        { email: forgotEmail.trim() }
      );
      setForgotInfo(
        res.emailConfigured === false
          ? "OTP generated. (Resend API key is not configured yet—check server logs for the dev OTP.)"
          : res.message || "We sent a 6-digit OTP to your email."
      );
      setForgotStep("verify");
    } catch (err) {
      setForgotErr(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setForgotBusy(false);
    }
  };

  const handleResetWithOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotErr(null);
    if (!/^\d{6}$/.test(forgotOtp.trim())) {
      setForgotErr("Enter the 6-digit OTP code.");
      return;
    }
    if (forgotNewPass.length < 8) {
      setForgotErr("New password must be at least 8 characters.");
      return;
    }
    setForgotBusy(true);
    try {
      await apiPost("/auth/reset-password", {
        email: forgotEmail.trim(),
        otp: forgotOtp.trim(),
        newPassword: forgotNewPass,
      });
      setForgotStep("done");
      setIdentity(forgotEmail.trim());
    } catch (err) {
      setForgotErr(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setForgotBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !phone.trim() || !city.trim()) {
      setError("Please fill in your name, email, phone, and city.");
      return;
    }
    if (regPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!agreed) {
      setError("Please agree to the Terms and Privacy Policy to continue.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await signUp({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim(),
        password: regPassword,
        role,
      });
      navigate(created.role === "admin" ? "/admin" : "/profile", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F8F7F2] text-[#292D29] overflow-x-hidden">
      {/* Compact Mobile Header (keeps form above the fold on mobile) */}
      <header className="relative lg:hidden bg-[#132920] text-white px-4 py-4 overflow-hidden shrink-0">
        <img
          src="/images/auth-brand.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(135deg, rgba(16,36,28,0.92) 0%, rgba(36,76,59,0.85) 100%)",
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-white flex items-center justify-center shadow-sm shrink-0">
              <img
                src="/images/logo.png"
                alt="HomeBite"
                className="w-7 h-7 object-contain"
              />
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight text-white block leading-none">
                Home<span className="text-[#D9A86C]">Bite</span>
              </span>
              <span className="text-[11px] text-white/75 block mt-0.5">
                Rooms without brokers. Meals from home.
              </span>
            </div>
          </Link>
          <Link
            to="/"
            className="text-xs font-medium text-white/85 hover:text-white px-2.5 py-1.5 rounded-lg border border-white/20 bg-white/10 shrink-0"
          >
            Home
          </Link>
        </div>
      </header>

      {/* Left Brand Panel (Desktop Keylight Split Screen) */}
      <aside className="hidden lg:flex relative lg:w-[44%] xl:w-[42%] bg-[#132920] text-white flex-col justify-between lg:px-10 lg:pt-6 lg:pb-8 overflow-hidden shrink-0">
        <img
          src="/images/auth-brand.jpg"
          alt="Warm home kitchen interior at dusk"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(160deg, rgba(16,36,28,0.92) 0%, rgba(22,49,38,0.78) 55%, rgba(36,76,59,0.86) 100%)",
          }}
        />
        {/* Ambient warm kitchen glow */}
        <motion.div
          animate={{ opacity: [0.38, 0.58, 0.38], scale: [0.95, 1.08, 0.95] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-24 right-[-10%] w-80 h-80 rounded-full pointer-events-none blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(217,168,108,0.55) 0%, rgba(217,168,108,0) 70%)",
          }}
        />

        {/* Top Logo + Copy */}
        <div className="relative z-10 space-y-4">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <span className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm">
              <img
                src="/images/logo.png"
                alt="HomeBite"
                className="w-10 h-10 object-contain"
              />
            </span>
            <span className="text-2xl font-bold tracking-tight text-white">
              Home<span className="text-[#D9A86C]">Bite</span>
            </span>
          </Link>

          <div className="max-w-md space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-white">
              Rooms without brokers. Meals from home.
            </h1>
            <p className="text-sm text-white/75 leading-relaxed">
              Find a PG, a local home cook, and your real monthly cost in one
              place. Built for students and professionals starting fresh.
            </p>
          </div>
        </div>

        {/* Centered Moving Reviews Marquee */}
        <div className="relative z-10 my-auto py-4 overflow-hidden mask-[linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <motion.div
            animate={{ x: ["0%", "-50%"] }}
            transition={{
              duration: Math.max(22, marqueeCards.length * 6),
              repeat: Infinity,
              ease: "linear",
            }}
            className="flex w-max gap-3.5 hover:[animation-play-state:paused]"
          >
            {[...marqueeCards, ...marqueeCards].map((p, idx) => (
              <div
                key={`${p.name}-${idx}`}
                className="w-62 shrink-0 rounded-2xl bg-black/35 backdrop-blur-md border border-white/15 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  {p.rating && (
                    <div className="flex items-center gap-0.5 text-[#D9A86C]">
                      {Array.from({ length: p.rating }).map((_, s) => (
                        <Star key={s} className="w-3 h-3 fill-current" />
                      ))}
                    </div>
                  )}
                  <p className="text-xs sm:text-[13px] text-white/90 leading-relaxed line-clamp-4">
                    “{p.quote}”
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-8 h-8 rounded-full bg-linear-to-br ${p.gradient} flex items-center justify-center text-[11px] font-bold text-white shrink-0`}
                  >
                    {p.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-white/60 truncate">{p.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Bottom Trust Footer */}
        <div className="relative z-10 space-y-2 pt-2 border-t border-white/15">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#D9A86C]" />
              Contact privacy until accepted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D9A86C]" />
              5+ photos &amp; docs verified
            </span>
          </div>
          <p className="text-[11px] text-white/50">
            © {new Date().getFullYear()} HomeBite · Rooms without brokers. Meals from home.
          </p>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex-1 flex flex-col justify-start lg:justify-center items-center px-4 py-6 sm:px-10 lg:py-4 bg-white">
        <div className="w-full max-w-110">
          {/* Header + Mode Switcher */}
          <div className="mb-4">
            <h2 className="text-2xl font-bold tracking-tight text-[#292D29]">
              {mode === "login" ? "Hello again!" : "Create your account"}
            </h2>
            <p className="text-sm text-[#737A73] mt-0.5">
              {mode === "login"
                ? "Sign in to manage rooms, home meals, and requests."
                : "Choose how you will use HomeBite."}
            </p>
          </div>

          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F8F7F2] border border-[#E8EAE5] mb-4">
            {(["login", "register"] as const).map((tabMode) => {
              const active = mode === tabMode;
              return (
                <button
                  key={tabMode}
                  type="button"
                  onClick={() => {
                    setMode(tabMode);
                    setError(null);
                  }}
                  className={`relative py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    active
                      ? "text-[#244C3B]"
                      : "text-[#737A73] hover:text-[#292D29]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white shadow-xs"
                    />
                  )}
                  <span className="relative z-10">
                    {tabMode === "login" ? "Sign in" : "Create account"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Google Sign-In */}
          {googleClientId && (
            <>
              <div className="mb-4 flex justify-center">
                <div ref={googleBtnRef} className="w-full flex justify-center min-h-10.5" />
              </div>

              <div className="relative flex items-center my-3.5">
                <div className="flex-1 border-t border-[#E8EAE5]" />
                <span className="px-3 text-xs text-[#737A73] bg-white">
                  {mode === "login" ? "Or use your email or phone" : "Or sign up with email"}
                </span>
                <div className="flex-1 border-t border-[#E8EAE5]" />
              </div>
            </>
          )}

          {/* Red Semantic Error Banner */}
          {error && (
            <div
              role="alert"
              className="mb-3.5 p-3 rounded-xl bg-[#FEF2F2] border border-[#D32F2F]/35 text-[#D32F2F] text-xs font-medium flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D32F2F]" />
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {mode === "login" ? (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleLoginSubmit}
                className="space-y-3.5"
              >
                <FloatingInput
                  label="Email or phone"
                  value={identity}
                  onChange={(e) => setIdentity(e.target.value)}
                  icon={<Mail className="w-4 h-4" />}
                  autoComplete="username"
                  required
                />

                <FloatingInput
                  label="Password"
                  type={showPass ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  icon={<Lock className="w-4 h-4" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="text-[#737A73] hover:text-[#292D29] cursor-pointer"
                      aria-label={showPass ? "Hide password" : "Show password"}
                    >
                      {showPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  }
                  autoComplete="current-password"
                  required
                />

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#292D29]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#244C3B]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep("request");
                      setForgotErr(null);
                      setForgotInfo(null);
                      setForgotEmail(identity.includes("@") ? identity : "");
                      setForgotOtp("");
                      setForgotNewPass("");
                      setForgotOpen(true);
                    }}
                    className="font-medium text-[#244C3B] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={submitting}
                >
                  Sign in
                </Button>

                <p className="text-center text-xs text-[#737A73] pt-1">
                  New to HomeBite?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                    }}
                    className="font-semibold text-[#244C3B] hover:underline cursor-pointer"
                  >
                    Create an account
                  </button>
                </p>
              </motion.form>
            ) : (
              <motion.form
                key="register-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleRegisterSubmit}
                className="space-y-3"
              >
                {/* Role Selection Cards */}
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => {
                    const Icon = r.icon;
                    const active = role === r.value;
                    return (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setRole(r.value)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? "border-[#244C3B] bg-[#244C3B]/8 ring-1 ring-[#244C3B]"
                            : "border-[#E8EAE5] bg-white hover:border-[#244C3B]/40"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1 ${
                            active ? "text-[#244C3B]" : "text-[#737A73]"
                          }`}
                        />
                        <div className="text-xs font-bold text-[#292D29]">
                          {r.label}
                        </div>
                        <div className="text-[10px] text-[#737A73] leading-tight mt-0.5">
                          {r.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <FloatingInput
                  label="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  icon={<UserIcon className="w-4 h-4" />}
                  autoComplete="name"
                  required
                />

                <FloatingInput
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  icon={<Mail className="w-4 h-4" />}
                  autoComplete="email"
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <FloatingInput
                    label="Phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    icon={<Phone className="w-4 h-4" />}
                    autoComplete="tel"
                    required
                  />
                  <FloatingInput
                    label="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    icon={<MapPin className="w-4 h-4" />}
                    required
                  />
                </div>

                <FloatingInput
                  label="Password (8+ characters)"
                  type={showPass ? "text" : "password"}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  icon={<Lock className="w-4 h-4" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="text-[#737A73] hover:text-[#292D29] cursor-pointer"
                      aria-label={showPass ? "Hide password" : "Show password"}
                    >
                      {showPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  }
                  autoComplete="new-password"
                  required
                />

                <label className="flex items-start gap-2 text-xs text-[#737A73] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded accent-[#244C3B]"
                  />
                  <span>
                    I agree to the{" "}
                    <Link to="/terms" className="text-[#244C3B] font-medium hover:underline">
                      Terms
                    </Link>{" "}
                    and{" "}
                    <Link to="/privacy" className="text-[#244C3B] font-medium hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={submitting}
                >
                  Create account
                </Button>

                <p className="text-center text-xs text-[#737A73]">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                    }}
                    className="font-semibold text-[#244C3B] hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="mt-4 pt-3 border-t border-[#E8EAE5] flex items-center justify-center gap-5 text-xs text-[#737A73]">
            <Link to="/terms" className="hover:text-[#292D29]">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-[#292D29]">
              Privacy
            </Link>
            <Link to="/support" className="hover:text-[#292D29]">
              Support
            </Link>
          </div>
        </div>
      </main>

      {/* Forgot Password OTP Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset password with OTP"
      >
        {forgotErr && (
          <div
            role="alert"
            className="mb-3 p-3 rounded-xl bg-[#FEF2F2] border border-[#D32F2F]/35 text-[#D32F2F] text-xs font-medium flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D32F2F]" />
            <span>{forgotErr}</span>
          </div>
        )}
        {forgotInfo && (
          <div className="mb-3 p-3 rounded-xl bg-[#E6F4EC] border border-[#287A4B]/30 text-[#287A4B] text-xs font-medium">
            {forgotInfo}
          </div>
        )}

        {forgotStep === "request" ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <p className="text-xs text-[#737A73]">
              Enter your registered email. We will send a 6-digit OTP via Resend.
            </p>
            <FloatingInput
              label="Registered email"
              type="email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              icon={<Mail className="w-4 h-4" />}
              required
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setForgotOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={forgotBusy}>
                Send OTP
              </Button>
            </div>
          </form>
        ) : forgotStep === "verify" ? (
          <form onSubmit={handleResetWithOtp} className="space-y-3.5">
            <FloatingInput
              label="6-digit OTP"
              inputMode="numeric"
              maxLength={6}
              value={forgotOtp}
              onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ""))}
              required
            />
            <FloatingInput
              label="New password (8+ characters)"
              type="password"
              value={forgotNewPass}
              onChange={(e) => setForgotNewPass(e.target.value)}
              icon={<Lock className="w-4 h-4" />}
              required
            />
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setForgotStep("request")}
                className="text-xs font-medium text-[#244C3B] hover:underline cursor-pointer"
              >
                Resend OTP
              </button>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={() => setForgotOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={forgotBusy}>
                  Reset Password
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-4 text-center py-2">
            <CheckCircle2 className="w-10 h-10 text-[#287A4B] mx-auto" />
            <p className="text-sm font-semibold text-[#292D29]">
              Password updated successfully!
            </p>
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => setForgotOpen(false)}
            >
              Sign in with new password
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
