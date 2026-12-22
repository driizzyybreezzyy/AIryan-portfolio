import { useEffect, useRef, useState } from "react";
import { GROUNDS, hexA, type Ground } from "../data/grounds";

/* ─────────────────────────────────────────────────────────────────────────────
   StadiumBackground — seamless full-bleed ground switcher with continuous
   scroll-driven zoom-in/out, dynamic club lighting mood (light-in / dark-out),
   and live `--ground-accent` colour-palette shifting.

   Fixes the old top-edge cut by clamping vertical parallax safely within the
   overscan scale, and fades the bottom-left venue label out cleanly at the
   footer so it never overlaps footer text.
   ──────────────────────────────────────────────────────────────────────────── */

function layerBackground(g: Ground): string {
  const c = g.color;
  return [
    `linear-gradient(180deg, rgba(7,10,8,0.46) 0%, rgba(7,10,8,0.72) 68%, rgba(7,10,8,0.92) 100%)`,
    `url("${g.img}") center/cover no-repeat`,
    `radial-gradient(120% 90% at 50% 18%, ${hexA(c, 0.34)}, transparent 62%)`,
    `repeating-linear-gradient(90deg, rgba(255,255,255,0.018) 0 46px, transparent 46px 92px)`,
    `linear-gradient(160deg, ${hexA(c, 0.16)}, #070a08 72%)`,
  ].join(", ");
}

function useActiveSection(): { index: number; atFooter: boolean } {
  const [state, setState] = useState({ index: 0, atFooter: false });

  useEffect(() => {
    let raf = 0;
    let centers: { idx: number; center: number }[] = [];

    const measure = () => {
      centers = GROUNDS.map((g, i) => {
        const el = document.getElementById(g.id);
        return el ? { idx: i, center: el.offsetTop + el.offsetHeight / 2 } : null;
      }).filter((v): v is { idx: number; center: number } => v !== null);
    };

    const update = () => {
      if (centers.length === 0) measure();
      if (centers.length === 0) return;

      const mid = window.scrollY + window.innerHeight / 2;
      let best = centers[0].idx;
      let bestDist = Math.abs(centers[0].center - mid);
      for (let i = 1; i < centers.length; i++) {
        const d = Math.abs(centers[i].center - mid);
        if (d < bestDist) {
          bestDist = d;
          best = centers[i].idx;
        }
      }

      // Compute continuous lighting wave (brightens mid-section, dims at seams)
      const bestEntry = centers.find((c) => c.idx === best);
      const normDist = bestEntry
        ? Math.min(1, bestDist / Math.max(260, window.innerHeight * 0.72))
        : 0;
      const pulse = 1 - normDist * 0.55; // 1.0 mid-section → 0.45 at transition seam
      document.documentElement.style.setProperty("--ground-pulse", pulse.toFixed(3));
      document.documentElement.style.setProperty("--ground-accent", GROUNDS[best].color);

      // Hide fixed bottom-left venue label when near footer so it never overlaps text
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const atFooter = maxScroll - window.scrollY < 160;

      setState((prev) =>
        prev.index === best && prev.atFooter === atFooter ? prev : { index: best, atFooter }
      );
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return state;
}

export default function StadiumBackground() {
  const { index: active, atFooter } = useActiveSection();
  const planeRef = useRef<HTMLDivElement>(null);
  const washRef = useRef<HTMLDivElement>(null);
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [coarse] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches
  );
  const current = GROUNDS[Math.min(active, GROUNDS.length - 1)];

  // Smooth scroll-driven zoom-in/out + clamped pointer parallax (NEVER pulls edges away!).
  useEffect(() => {
    if (reduced || coarse) return;
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    let curScroll = 0;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
    };

    const loop = () => {
      tx += (px - tx) * 0.065;
      ty += (py - ty) * 0.065;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const targetP = Math.min(1, Math.max(0, window.scrollY / max));
      curScroll += (targetP - curScroll) * 0.06;

      // Safe breathing zoom: 1.08 → 1.18 → 1.09 with clamped ±22px pan (zero exposed edge!)
      const zoom = 1.12 + Math.sin(curScroll * Math.PI * 3) * 0.055;
      const shiftX = Math.max(-22, Math.min(22, -tx * 24));
      const shiftY = Math.max(-22, Math.min(22, -ty * 16 - (curScroll - 0.5) * 26));

      if (planeRef.current) {
        planeRef.current.style.transform = `translate3d(${shiftX.toFixed(2)}px, ${shiftY.toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`;
      }
      if (washRef.current) {
        washRef.current.style.transform = `translate3d(${(tx * 34).toFixed(2)}px, ${(ty * 26).toFixed(2)}px, 0) scale(${(1.04 + Math.sin(curScroll * Math.PI * 2) * 0.08).toFixed(3)})`;
      }
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    loop();
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [reduced, coarse]);

  return (
    <div className="stadiumbg" aria-hidden="true">
      <div className="stadiumbg__plane" ref={planeRef}>
        {GROUNDS.map((g, i) => (
          <div
            key={g.id}
            className="stadiumbg__layer"
            style={{
              background: layerBackground(g),
              opacity: i === active ? 1 : 0,
            }}
          />
        ))}
      </div>

      {/* Dynamic club-coloured mood wash (brightens mid-section, dims at transitions) */}
      <div
        className={reduced ? "stadiumbg__wash" : "stadiumbg__wash stadiumbg__wash--drift"}
        ref={washRef}
        style={{
          background: `radial-gradient(62% 52% at 32% 24%, ${hexA(current.color, 0.28)}, transparent 62%), radial-gradient(54% 54% at 78% 76%, ${hexA(current.color, 0.18)}, transparent 62%)`,
        }}
      />
      <div className="stadiumbg__vignette" />

      <div
        className={atFooter ? "stadium-label stadium-label--hidden" : "stadium-label"}
        key={current.stadium}
      >
        <span className="stadium-label__club">
          <span
            className="stadium-pennant"
            style={{ color: current.color }}
            aria-hidden="true"
          />
          {current.club}
        </span>
        <span className="stadium-label__venue">{current.stadium}</span>
      </div>
    </div>
  );
}
