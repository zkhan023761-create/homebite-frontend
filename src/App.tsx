import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import { WishlistProvider } from "@/contexts/WishlistContext";
import { LogoLoader } from "@/components/common/LogoLoader";

const HomePage = lazy(() => import("@/pages/public/HomePage").then((m) => ({ default: m.HomePage })));
const RoomsPage = lazy(() => import("@/pages/public/RoomsPage").then((m) => ({ default: m.RoomsPage })));
const PGDetailPage = lazy(() => import("@/pages/public/PGDetailPage").then((m) => ({ default: m.PGDetailPage })));
const CooksPage = lazy(() => import("@/pages/public/CooksPage").then((m) => ({ default: m.CooksPage })));
const CookDetailPage = lazy(() => import("@/pages/public/CookDetailPage").then((m) => ({ default: m.CookDetailPage })));
const MobileAuthCallbackPage = lazy(() => import("@/pages/public/MobileAuthCallbackPage").then((m) => ({ default: m.MobileAuthCallbackPage })));
const CalculatorPage = lazy(() => import("@/pages/public/CalculatorPage").then((m) => ({ default: m.CalculatorPage })));
const MatchPage = lazy(() => import("@/pages/public/MatchPage").then((m) => ({ default: m.MatchPage })));
const FaqPage = lazy(() => import("@/pages/public/FaqPage").then((m) => ({ default: m.FaqPage })));
const AboutPage = lazy(() => import("@/pages/public/AboutPage").then((m) => ({ default: m.AboutPage })));
const TermsPage = lazy(() => import("@/pages/public/InfoPages").then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import("@/pages/public/InfoPages").then((m) => ({ default: m.PrivacyPage })));
const SupportPage = lazy(() => import("@/pages/public/InfoPages").then((m) => ({ default: m.SupportPage })));
const AuthPage = lazy(() => import("@/pages/auth/AuthPage").then((m) => ({ default: m.AuthPage })));
const ProfilePage = lazy(() => import("@/pages/profile/ProfilePage").then((m) => ({ default: m.ProfilePage })));
const AdminPage = lazy(() => import("@/pages/admin/AdminPage").then((m) => ({ default: m.AdminPage })));
const AdminReviewPage = lazy(() => import("@/pages/admin/AdminReviewPage").then((m) => ({ default: m.AdminReviewPage })));

function PageLoader() {
  return <LogoLoader fullScreen label="Loading HomeBite…" />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  const routeGroupKey =
    location.pathname.startsWith("/admin") && !location.pathname.startsWith("/admin/review")
      ? "/admin"
      : location.pathname.startsWith("/profile")
        ? "/profile"
        : location.pathname;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={routeGroupKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <Suspense fallback={<PageLoader />}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/rooms" element={<RoomsPage />} />
            <Route path="/search" element={<RoomsPage />} />
            <Route path="/pg/:id" element={<PGDetailPage />} />
            <Route path="/cooks" element={<CooksPage />} />
            <Route path="/cooks/:id" element={<CookDetailPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/match" element={<MatchPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/support" element={<SupportPage />} />

            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/register" element={<AuthPage initialMode="register" />} />
            <Route path="/mobile-auth-callback" element={<MobileAuthCallbackPage />} />
            <Route path="/auth" element={<Navigate to="/login" replace />} />

            <Route path="/profile" element={<ProfilePage initialTab="workspace" />} />
            <Route path="/profile/orders" element={<ProfilePage initialTab="orders" />} />
            <Route path="/profile/payments" element={<ProfilePage initialTab="payments" />} />
            <Route path="/profile/account" element={<ProfilePage initialTab="account" />} />
            <Route path="/admin" element={<AdminPage initialTab="dashboard" />} />
            <Route path="/admin/pgs" element={<AdminPage initialTab="pg_queue" />} />
            <Route path="/admin/cooks" element={<AdminPage initialTab="cook_queue" />} />
            <Route path="/admin/enquiries" element={<AdminPage initialTab="enquiries" />} />
            <Route path="/admin/reviews" element={<AdminPage initialTab="reviews" />} />
            <Route path="/admin/reports" element={<AdminPage initialTab="reports" />} />
            <Route path="/admin/users" element={<AdminPage initialTab="users" />} />
            <Route path="/admin/payments" element={<AdminPage initialTab="payments" />} />
            <Route path="/admin/money" element={<AdminPage initialTab="money" />} />
            <Route path="/admin/payouts" element={<AdminPage initialTab="payouts" />} />
            <Route path="/admin/provider-details" element={<AdminPage initialTab="provider_details" />} />
            <Route path="/admin/logs" element={<AdminPage initialTab="logs" />} />
            <Route path="/admin/review/:id" element={<AdminReviewPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <WishlistProvider>
            <ScrollToTop />
            <AnimatedRoutes />
          </WishlistProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
