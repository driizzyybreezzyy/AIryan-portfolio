import { useEffect } from "react";

/* ─────────────────────────────────────────────────────────────────────────────
   PitchRipple — tactile football-inspired click / tap ripple.

   Spawns a lightweight dual-ring concentric "turf & radar" pulse on every click
   or tap, colored with the current section's club accent (`--accent`). On buttons
   or cards it produces a tighter, crisper tactical burst. Pure DOM + CSS
   keyframes (zero RAF loop, auto-removed on animationend, skipped under
   prefers-reduced-motion).
   ──────────────────────────────────────────────────────────────────────────── */

const INTERACTIVE = "a, button, [role='button'], .match, .trophy, .formpill";

export default function PitchRipple() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const onDown = (e: PointerEvent) => {
      // Ignore right-clicks
      if (e.button !== 0 && e.pointerType === "mouse") return;

      const target = e.target as Element | null;
      const isInteractive = !!target?.closest?.(INTERACTIVE);

      // Inherit the active section's club color (--accent), falling back to gold.
      const section = target?.closest?.("[style*='--accent']") as HTMLElement | null;
      const accent = section?.style.getPropertyValue("--accent")?.trim() || "";

      const el = document.createElement("span");
      el.className = isInteractive
        ? "pitch-ripple pitch-ripple--tight"
        : "pitch-ripple";
      el.setAttribute("aria-hidden", "true");
      el.style.left = `${e.clientX}px`;
      el.style.top = `${e.clientY}px`;
      if (accent) el.style.setProperty("--ripple-color", accent);

      el.innerHTML =
        '<i class="pitch-ripple__outer"></i><i class="pitch-ripple__inner"></i><i class="pitch-ripple__dot"></i>';

      document.body.appendChild(el);
      const cleanup = () => el.remove();
      const outer = el.querySelector(".pitch-ripple__outer");
      if (outer) {
        outer.addEventListener("animationend", cleanup, { once: true });
      }
      // Safety fallback cleanup
      window.setTimeout(cleanup, 900);
    };

    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  return null;
}
