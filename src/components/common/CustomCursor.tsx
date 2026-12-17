import { useEffect, useRef, useState } from "react";

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isTouch =
      window.matchMedia("(pointer: coarse)").matches ||
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || reduced) return;

    setEnabled(true);

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    const isRec = new URLSearchParams(window.location.search).has("rec");

    const updateState = (hovered: boolean, pressed: boolean) => {
      const el = cursorRef.current;
      if (!el) return;
      const base = isRec ? 32 : 26;
      const size = pressed ? 44 : hovered ? 38 : base;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.marginLeft = `${-size / 2}px`;
      el.style.marginTop = `${-size / 2}px`;
      if (pressed) {
        el.style.backgroundColor = "transparent";
        el.style.borderColor = "#1B263B";
        el.style.borderWidth = "2px";
      } else if (hovered) {
        el.style.backgroundColor = "rgba(245, 158, 11, 0.16)";
        el.style.borderColor = "rgba(245, 158, 11, 0.85)";
        el.style.borderWidth = "1.5px";
      } else {
        el.style.backgroundColor = "rgba(27, 38, 59, 0.08)";
        el.style.borderColor = "rgba(27, 38, 59, 0.45)";
        el.style.borderWidth = "1.5px";
      }
    };

    let hovered = false;
    let pressed = false;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const target = e.target as HTMLElement | null;
      const nextHover = Boolean(
        target?.closest("a, button, input, select, textarea, [role='button'], [data-cursor='hover']"),
      );
      if (nextHover !== hovered) {
        hovered = nextHover;
        updateState(hovered, pressed);
      }
    };

    const onDown = () => {
      pressed = true;
      updateState(hovered, pressed);
    };

    const onUp = () => {
      pressed = false;
      updateState(hovered, pressed);
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    updateState(false, false);
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown, { passive: true });
    window.addEventListener("mouseup", onUp, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-90 rounded-full transition-[width,height,margin,background-color,border-color] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
    />
  );
}
