import type { ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "accent" | "ghost" | "danger" | "good";
type Size = "sm" | "md" | "lg" | "xl";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-[#244C3B] text-white hover:bg-[#1B3A2D] shadow-sm hover:shadow-md disabled:bg-[#9BB0A7] disabled:text-white",
  secondary:
    "bg-white text-[#244C3B] border border-[#244C3B] hover:bg-[#F2F6F4] disabled:bg-[#F8F7F2] disabled:text-[#9AA39E] disabled:border-[#E8EAE5]",
  accent:
    "bg-[#D9A86C] text-[#292D29] hover:bg-[#CC9656] shadow-sm disabled:bg-[#EAD7BE] disabled:text-[#737A73]",
  ghost: "bg-transparent text-[#244C3B] hover:bg-[#244C3B]/8 disabled:text-[#9AA39E]",
  danger: "bg-[#D32F2F] text-white hover:bg-[#B71C1C] disabled:bg-[#E59A9A] disabled:text-white",
  good: "bg-[#287A4B] text-white hover:bg-[#1F613B] disabled:bg-[#8FC2A4] disabled:text-white",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs rounded-lg",
  md: "h-10 px-4 text-sm rounded-[10px]",
  lg: "h-12 px-5 text-[15px] rounded-xl",
  xl: "h-14 px-6 text-base rounded-xl",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      whileHover={disabled || loading ? undefined : { y: -1 }}
      whileTap={disabled || loading ? undefined : { scale: 0.975 }}
      transition={{ type: "spring", stiffness: 450, damping: 28 }}
      className={`inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244C3B] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}
