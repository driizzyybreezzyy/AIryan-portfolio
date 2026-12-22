import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ─────────────────────────────────────────────────────────────────────────────
   ShieldShowcase — Apple-style scroll-scrubbed 3D frame-sequence chapter.
   Pins directly below the Hero and scrubs 90 Blender-rendered WebP frames
   (360° turntable flip of the metallic AIryan FC Shield) on a crisp <canvas>
   with live degree readout and synchronized chapter captions.
   ──────────────────────────────────────────────────────────────────────────── */

const TOTAL_FRAMES = 90;
const frameUrl = (n: number) =>
  `/shield-seq/frame_${String(Math.max(1, Math.min(TOTAL_FRAMES, n))).padStart(4, "0")}.webp`;

const BEATS = [
  {
    at: 0,
    eyebrow: "01 · THE BUILDER",
    title: "AImaginist.",
    body: "Curious by default — experimenting with AI, learning in the open, and enjoying the craft.",
  },
  {
    at: 0.34,
    eyebrow: "02 · THE MINDSET",
    title: "Systems over hype.",
    body: "First-principles problem solving, clear product instinct, and a habit of finishing what I start.",
  },
  {
    at: 0.66,
    eyebrow: "03 · OFF THE PITCH",
    title: "Athlete. Researcher. Maker.",
    body: "Gujarat U-17 football & athletics · Former ISRO intern · 2 published papers · Always up for a good match.",
  },
];

export default function ShieldShowcase() {
  const pinRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const degRef = useRef<HTMLSpanElement>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>(Array(TOTAL_FRAMES).fill(null));
  const lastDrawnRef = useRef(-1);
  const [beatIdx, setBeatIdx] = useState(0);
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  // Draw the closest loaded frame onto the canvas (zero blank flash during preload).
  const drawFrame = (index: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, index));
    let img = imagesRef.current[clamped];
    if (!img || !img.complete || img.naturalWidth === 0) {
      // Fallback to nearest already-loaded frame
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        const lo = imagesRef.current[clamped - d];
        if (lo && lo.complete && lo.naturalWidth > 0) {
          img = lo;
          break;
        }
        const hi = imagesRef.current[clamped + d];
        if (hi && hi.complete && hi.naturalWidth > 0) {
          img = hi;
          break;
        }
      }
    }
    if (!img || !img.complete || img.naturalWidth === 0) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Fit cleanly with aspect preserved (960×540 source)
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    lastDrawnRef.current = clamped;
  };

  // Progressively preload all 90 WebP frames (frame 1 first for instant paint).
  useEffect(() => {
    let active = true;
    const loadOne = (i: number, priority = false) => {
      const img = new Image();
      img.decoding = "async";
      if (priority) (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "high";
      img.onload = () => {
        if (!active) return;
        imagesRef.current[i] = img;
        if (lastDrawnRef.current === -1 || i === lastDrawnRef.current) {
          drawFrame(lastDrawnRef.current === -1 ? 0 : lastDrawnRef.current);
        }
      };
      img.src = frameUrl(i + 1);
    };

    // Frame 1 & keyframes first so scrubbing looks great immediately even on slow Wi-Fi
    loadOne(0, true);
    for (let i = 9; i < TOTAL_FRAMES; i += 10) loadOne(i);
    // Then stream the rest in background
    const t = window.setTimeout(() => {
      if (!active) return;
      for (let i = 1; i < TOTAL_FRAMES; i++) {
        if (!imagesRef.current[i]) loadOne(i);
      }
    }, 120);

    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, []);

  // Scroll-scrub 0 → 360° across the pinned chapter
  useLayoutEffect(() => {
    if (reduced || !pinRef.current) {
      drawFrame(0);
      return;
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: pinRef.current,
        start: "top top",
        end: "+=180%",
        pin: true,
        scrub: 0.35,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          const idx = Math.round(p * (TOTAL_FRAMES - 1));
          if (idx !== lastDrawnRef.current) drawFrame(idx);

          if (barRef.current) {
            barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
          }
          if (degRef.current) {
            degRef.current.textContent = `${String(Math.round(p * 360)).padStart(3, "0")}°`;
          }

          const nextBeat = p >= 0.64 ? 2 : p >= 0.31 ? 1 : 0;
          setBeatIdx((prev) => (prev === nextBeat ? prev : nextBeat));
        },
      });
    }, pinRef);

    return () => ctx.revert();
  }, [reduced]);

  const beat = BEATS[beatIdx];

  return (
    <section className="shieldshow" id="crest-showcase" aria-label="AIryan FC 3D shield showcase">
      <div className="shieldshow__pin" ref={pinRef}>
        <div className="shieldshow__stage">
          <div className="shieldshow__glow" aria-hidden="true" />
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            className="shieldshow__canvas"
            aria-label="360 degree rotating metallic AIryan FC championship shield"
          />

          {/* Synchronized narrative beat captions */}
          <div className="shieldshow__copy" key={beat.eyebrow}>
            <p className="eyebrow shieldshow__eyebrow">{beat.eyebrow}</p>
            <h2 className="shieldshow__title">{beat.title}</h2>
            <p className="shieldshow__body">{beat.body}</p>
          </div>

          {/* Bottom broadcast telemetry bar */}
          <div className="shieldshow__hud" aria-hidden="true">
            <span className="shieldshow__hudlbl">SCROLL TO ROTATE</span>
            <div className="shieldshow__track">
              <div className="shieldshow__fill" ref={barRef} />
            </div>
            <span className="shieldshow__deg" ref={degRef}>000°</span>
          </div>
        </div>
      </div>
    </section>
  );
}
