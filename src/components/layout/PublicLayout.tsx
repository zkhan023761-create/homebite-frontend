import type { ReactNode } from "react";
import { MotionConfig, motion, useScroll, useSpring } from "framer-motion";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CustomCursor } from "@/components/common/CustomCursor";

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-0.75 origin-left bg-linear-to-r from-[#1B263B] via-[#F59E0B] to-[#1B263B]"
    />
  );
}

export function PublicLayout({
  children,
  transparentNav = false,
}: {
  children: ReactNode;
  transparentNav?: boolean;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FFFDF8] text-[#1B263B]">
        <CustomCursor />
        <ScrollProgress />
        <Navbar transparentOverHero={transparentNav} />
        <main className={transparentNav ? "flex-1" : "flex-1 pt-24"}>{children}</main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
