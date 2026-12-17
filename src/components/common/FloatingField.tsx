import {
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPI_RX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;
const IN_MOBILE_RX = /^[6-9]\d{9}$/;
const PIN_CODE_RX = /^[1-9]\d{5}$/;

export function validateFieldByName({
  label,
  name,
  type,
  value,
  required,
  min,
  max,
  minLength,
  skipFormatValidation = false,
}: {
  label: string;
  name?: string;
  type?: string;
  value: string;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  minLength?: number;
  skipFormatValidation?: boolean;
}): string {
  const val = String(value ?? "").trim();
  const cleanLabel = label.replace(/\s*\(.*?\)\s*/g, "").trim() || "this field";
  const key = `${label} ${name || ""}`.toLowerCase();

  if (!val) {
    return required ? `Please enter ${cleanLabel.toLowerCase()}.` : "";
  }

  if (skipFormatValidation || key.includes("search")) return "";

  if (key.includes("or phone")) {
    const digits = val.replace(/^\+91/, "").replace(/[\s()-]/g, "");
    if (EMAIL_RX.test(val) || IN_MOBILE_RX.test(digits)) return "";
    return "Enter a valid email address or 10-digit mobile number.";
  }

  if (type === "email" || key.includes("email")) {
    return EMAIL_RX.test(val) ? "" : "Enter a valid email address (e.g. name@example.com).";
  }

  if (key.includes("upi")) {
    return UPI_RX.test(val) ? "" : "Enter a valid UPI ID (e.g. name@okaxis).";
  }

  if (key.includes("phone") || key.includes("mobile")) {
    const digits = val.replace(/^\+91/, "").replace(/[\s()-]/g, "");
    return IN_MOBILE_RX.test(digits)
      ? ""
      : "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
  }

  if (key.includes("pin code") || key.includes("pincode") || key.includes("postal")) {
    return PIN_CODE_RX.test(val) ? "" : "Enter a valid 6-digit Indian PIN code.";
  }

  if (key.includes("otp")) {
    return /^\d{6}$/.test(val) ? "" : "Enter the 6-digit verification code.";
  }

  if (type === "password" || key.includes("password")) {
    const minLen = minLength ?? 8;
    return val.length >= minLen ? "" : `Password must be at least ${minLen} characters.`;
  }

  if (type === "url" || key.includes("url")) {
    return /^(https?:\/\/|\/)/i.test(val) ? "" : "Enter a valid URL starting with https://.";
  }

  if (
    type === "number" ||
    /\b(rent|price|deposit|budget|meals|cut-off|skips|rooms|beds|distance)\b/.test(key)
  ) {
    const num = Number(val);
    if (!Number.isFinite(num)) return `Enter a valid number for ${cleanLabel.toLowerCase()}.`;
    const minVal = min !== undefined ? Number(min) : 0;
    if (num < minVal) return `${cleanLabel} must be at least ${minVal}.`;
    if (max !== undefined && num > Number(max)) return `${cleanLabel} must be at most ${max}.`;
    return "";
  }

  if (key.includes("reference") || key.includes("registration")) {
    return /^[a-zA-Z0-9\/-]{4,30}$/.test(val)
      ? ""
      : "Enter a valid reference/registration number (4–30 letters/digits).";
  }

  if (key.includes("address")) {
    return val.length >= 5 ? "" : "Enter a complete address (at least 5 characters).";
  }

  if (/\b(name|city|area|title|kitchen|dishes|cuisines)\b/.test(key)) {
    if (val.length < 2) return `${cleanLabel} must be at least 2 characters.`;
    if ((key.includes("full name") || key.includes("city")) && /\d/.test(val)) {
      return `Enter a valid ${cleanLabel.toLowerCase()} (letters only, no numbers).`;
    }
  }

  return "";
}

function getInputConstraints(label: string, name?: string, type?: string) {
  const key = `${label} ${name || ""}`.toLowerCase();
  if (key.includes("or phone") || key.includes("search")) {
    return { kind: "text" as const, maxLength: undefined, inputMode: undefined };
  }
  if (key.includes("phone") || key.includes("mobile")) {
    return { kind: "digits" as const, maxLength: 10, inputMode: "numeric" as const };
  }
  if (key.includes("pin code") || key.includes("pincode") || key.includes("postal") || key.includes("otp")) {
    return { kind: "digits" as const, maxLength: 6, inputMode: "numeric" as const };
  }
  if (key.includes("upi")) {
    return { kind: "nospace" as const, maxLength: 96, inputMode: "email" as const };
  }
  if (key.includes("reference") || key.includes("registration")) {
    return { kind: "alnumdash" as const, maxLength: 30, inputMode: undefined };
  }
  if ((key.includes("full name") || key.includes("city")) && type !== "email") {
    return { kind: "letters" as const, maxLength: 80, inputMode: undefined };
  }
  return { kind: "text" as const, maxLength: undefined, inputMode: undefined };
}

function sanitizeValue(raw: string, kind: ReturnType<typeof getInputConstraints>["kind"], maxLength?: number): string {
  let out = raw;
  if (kind === "digits") out = out.replace(/\D/g, "");
  else if (kind === "nospace") out = out.replace(/\s+/g, "");
  else if (kind === "alnumdash") out = out.replace(/[^a-zA-Z0-9\/-]/g, "");
  else if (kind === "letters") out = out.replace(/\d+/g, "");
  if (maxLength && out.length > maxLength) out = out.slice(0, maxLength);
  return out;
}

interface FloatingInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
  icon?: ReactNode;
  rightElement?: ReactNode;
  compact?: boolean;
  disableAutoValidate?: boolean;
}

export function FloatingInput({
  label,
  error: externalError,
  helperText,
  icon,
  rightElement,
  compact = false,
  disableAutoValidate = false,
  id: propId,
  className = "",
  onChange,
  onBlur,
  onInvalid,
  ...props
}: FloatingInputProps) {
  const autoId = useId();
  const id = propId || autoId;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [touched, setTouched] = useState(false);
  const [localError, setLocalError] = useState("");

  const runValidation = (val: string) => {
    if (disableAutoValidate) return "";
    const msg = validateFieldByName({
      label,
      name: props.name,
      type: props.type,
      value: val,
      required: props.required,
      min: props.min,
      max: props.max,
      minLength: props.minLength,
      skipFormatValidation: compact && !props.required,
    });
    if (inputRef.current) {
      inputRef.current.setCustomValidity(msg);
    }
    return msg;
  };

  useEffect(() => {
    if (props.value !== undefined) {
      const msg = runValidation(String(props.value));
      if (touched) setLocalError(msg);
      else if (!msg) setLocalError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.value, props.required, props.type, label]);

  const error = externalError || (touched ? localError : "");
  const constraints = getInputConstraints(label, props.name, props.type);
  const resolvedMaxLength = props.maxLength ?? constraints.maxLength;
  const resolvedInputMode = props.inputMode ?? constraints.inputMode;

  const heightCls = compact ? "h-[42px]" : "h-[48px]";
  const leftPad = icon ? "pl-10" : "pl-3.5";
  const rightPad = rightElement ? "pr-11" : "pr-3.5";
  const labelLeft = icon ? "left-9" : "left-3";

  return (
    <div className="w-full">
      <div className="relative">
        {icon && (
          <span
            className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
              error ? "text-[#D32F2F]" : "text-[#647084]"
            }`}
          >
            {icon}
          </span>
        )}
        <input
          ref={inputRef}
          id={id}
          placeholder=" "
          maxLength={resolvedMaxLength}
          inputMode={resolvedInputMode}
          aria-invalid={Boolean(error) || undefined}
          onKeyDown={(e) => {
            if (
              props.type === "number" &&
              (props.min === undefined || Number(props.min) >= 0) &&
              ["e", "E", "+", "-"].includes(e.key)
            ) {
              e.preventDefault();
            }
            props.onKeyDown?.(e);
          }}
          onChange={(e) => {
            const clean = sanitizeValue(e.target.value, constraints.kind, resolvedMaxLength);
            if (clean !== e.target.value) {
              e.target.value = clean;
            }
            onChange?.(e);
            const msg = runValidation(clean);
            if (touched) setLocalError(msg);
            else if (!msg) setLocalError("");
          }}
          onBlur={(e) => {
            setTouched(true);
            setLocalError(runValidation(e.target.value));
            onBlur?.(e);
          }}
          onInvalid={(e) => {
            e.preventDefault();
            setTouched(true);
            setLocalError(runValidation(e.currentTarget.value));
            onInvalid?.(e);
          }}
          className={`peer w-full ${heightCls} ${leftPad} ${rightPad} rounded-[10px] border bg-white text-[14.5px] text-[#1B263B] outline-none transition-all duration-200 ${
            error
              ? "border-[#D32F2F] focus:border-[#D32F2F] focus:ring-2 focus:ring-[#D32F2F]/20"
              : "border-[#DDD4C3] hover:border-[#647084] focus:border-[#1B263B] focus:ring-2 focus:ring-[#1B263B]/15"
          } disabled:bg-[#FFFDF8] disabled:text-[#647084] ${className}`}
          {...props}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute ${labelLeft} top-0 -translate-y-1/2 bg-white px-1 text-[12px] font-medium transition-all duration-150
            peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[14px] peer-placeholder-shown:font-normal
            peer-autofill:top-0 peer-autofill:-translate-y-1/2 peer-autofill:text-[12px] peer-autofill:font-semibold
            peer-focus:top-0 peer-focus:-translate-y-1/2 peer-focus:text-[12px] peer-focus:font-semibold
            ${error ? "text-[#D32F2F]" : "text-[#647084] peer-focus:text-[#1B263B]"}`}
        >
          {label}
        </label>
        {rightElement && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
      {(error || helperText) && (
        <p className={`mt-1 text-xs ${error ? "font-medium text-[#D32F2F]" : "text-[#647084]"}`}>
          {error || helperText}
        </p>
      )}
    </div>
  );
}

interface FloatingSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  compact?: boolean;
  children: ReactNode;
}

export function FloatingSelect({
  label,
  error,
  compact = false,
  id: propId,
  className = "",
  children,
  ...props
}: FloatingSelectProps) {
  const autoId = useId();
  const id = propId || autoId;
  const heightCls = compact ? "h-[42px]" : "h-[48px]";

  return (
    <div className="w-full">
      <div className="relative">
        <select
          id={id}
          aria-invalid={Boolean(error) || undefined}
          className={`w-full ${heightCls} rounded-[10px] border bg-white px-3.5 text-[14.5px] text-[#1B263B] outline-none transition-all duration-200 ${
            error
              ? "border-[#D32F2F] focus:border-[#D32F2F] focus:ring-2 focus:ring-[#D32F2F]/20"
              : "border-[#DDD4C3] hover:border-[#647084] focus:border-[#1B263B] focus:ring-2 focus:ring-[#1B263B]/15"
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-3 top-0 -translate-y-1/2 bg-white px-1 text-[12px] font-medium ${
            error ? "text-[#D32F2F]" : "text-[#1B263B]"
          }`}
        >
          {label}
        </label>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-[#D32F2F]">{error}</p>}
    </div>
  );
}

interface FloatingTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export function FloatingTextarea({
  label,
  error: externalError,
  id: propId,
  className = "",
  onChange,
  onBlur,
  onInvalid,
  ...props
}: FloatingTextareaProps) {
  const autoId = useId();
  const id = propId || autoId;
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const [touched, setTouched] = useState(false);
  const [localError, setLocalError] = useState("");

  const runValidation = (val: string) => {
    const cleanLabel = label.replace(/\s*\(.*?\)\s*/g, "").trim() || "this field";
    const msg = props.required && !val.trim() ? `Please enter ${cleanLabel.toLowerCase()}.` : "";
    if (areaRef.current) areaRef.current.setCustomValidity(msg);
    return msg;
  };

  useEffect(() => {
    if (props.value !== undefined) {
      const msg = runValidation(String(props.value));
      if (touched) setLocalError(msg);
      else if (!msg) setLocalError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.value, props.required, label]);

  const error = externalError || (touched ? localError : "");

  return (
    <div className="w-full">
      <div className="relative">
        <textarea
          ref={areaRef}
          id={id}
          placeholder=" "
          rows={3}
          aria-invalid={Boolean(error) || undefined}
          onChange={(e) => {
            onChange?.(e);
            const msg = runValidation(e.target.value);
            if (touched) setLocalError(msg);
            else if (!msg) setLocalError("");
          }}
          onBlur={(e) => {
            setTouched(true);
            setLocalError(runValidation(e.target.value));
            onBlur?.(e);
          }}
          onInvalid={(e) => {
            e.preventDefault();
            setTouched(true);
            setLocalError(runValidation(e.currentTarget.value));
            onInvalid?.(e);
          }}
          className={`peer w-full rounded-[10px] border bg-white px-3.5 py-3 text-[14.5px] text-[#1B263B] outline-none transition-all duration-200 ${
            error
              ? "border-[#D32F2F] focus:border-[#D32F2F] focus:ring-2 focus:ring-[#D32F2F]/20"
              : "border-[#DDD4C3] hover:border-[#647084] focus:border-[#1B263B] focus:ring-2 focus:ring-[#1B263B]/15"
          } ${className}`}
          {...props}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-3 top-0 -translate-y-1/2 bg-white px-1 text-[12px] font-medium transition-all duration-150
            peer-placeholder-shown:top-3.5 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:text-[14px] peer-placeholder-shown:font-normal
            peer-focus:top-0 peer-focus:-translate-y-1/2 peer-focus:text-[12px] peer-focus:font-semibold
            ${error ? "text-[#D32F2F]" : "text-[#647084] peer-focus:text-[#1B263B]"}`}
        >
          {label}
        </label>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-[#D32F2F]">{error}</p>}
    </div>
  );
}
