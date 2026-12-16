import { motion } from "framer-motion";

export function LogoLoader({
  label = "Loading HomeBite…",
  fullScreen = false,
}: {
  label?: string;
  fullScreen?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        fullScreen
          ? "min-h-screen flex flex-col items-center justify-center bg-[#F8F7F2] px-4"
          : "flex flex-col items-center justify-center py-14 px-4"
      }
    >
      <div className="relative flex h-20 w-20 items-center justify-center">
        {/* Spinning orbital ring */}
        <motion.span
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-full border-[3px] border-[#E8EAE5] border-t-[#244C3B] border-r-[#D9A86C]"
        />

        {/* Breathing logo badge */}
        <motion.span
          animate={{ scale: [0.95, 1.04, 0.95] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          className="grid h-14 w-14 place-items-center rounded-2xl bg-white shadow-sm border border-[#E8EAE5]"
        >
          <img
            src="/images/logo.png"
            alt="HomeBite"
            className="h-10 w-10 object-contain"
          />
        </motion.span>
      </div>

      <motion.p
        animate={{ opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        className="mt-3 text-xs font-semibold tracking-wider uppercase text-[#244C3B]"
      >
        {label}
      </motion.p>
    </div>
  );
}
