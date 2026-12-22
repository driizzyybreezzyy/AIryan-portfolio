import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ─────────────────────────────────────────────────────────────────────────────
   PitchTicker — scroll-scrubbed horizontal kinetic marquee.
   Slides effortlessly with scroll direction (opposite rows), giving continuous
   cinematic motion between sections without any heavy WebGL canvas.
   ──────────────────────────────────────────────────────────────────────────── */

const ROW_A = [
  "AIMAGINIST",
  "BUILD · BREAK · LEARN",
  "U-17 NATIONAL FOOTBALL",
  "SATELLITES @ ISRO",
  "SUBSTANCE OVER BUZZWORDS",
  "CURIOUS BY DEFAULT",
];

const ROW_B = [
  "PROBLEM SOLVING",
  "SYSTEMS THINKING",
  "PRODUCT INSTINCT",
  "2 PUBLISHED PAPERS",
  "TEAM PLAYER",
  "ALWAYS GAME TO BUILD",
];

export default function PitchTicker() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.to(".ticker__track--a", {
        xPercent: -18,
        ease: "none",
        scrollTrigger: {
          trigger: wrapRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.5,
        },
      });
      gsap.fromTo(
        ".ticker__track--b",
        { xPercent: -16 },
        {
          xPercent: 4,
          ease: "none",
          scrollTrigger: {
            trigger: wrapRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.5,
          },
        }
      );
    }, wrapRef);
    return () => ctx.revert();
  }, []);

  const renderSet = (items: string[], keyPrefix: string) =>
    items.map((text, idx) => (
      <span className="ticker__item" key={`${keyPrefix}-${idx}`}>
        {text}
        <i className="ticker__sep" aria-hidden="true" />
      </span>
    ));

  return (
    <div className="ticker" ref={wrapRef} aria-hidden="true">
      <div className="ticker__track ticker__track--a">
        {renderSet(ROW_A, "a1")}
        {renderSet(ROW_A, "a2")}
      </div>
      <div className="ticker__track ticker__track--b">
        {renderSet(ROW_B, "b1")}
        {renderSet(ROW_B, "b2")}
      </div>
    </div>
  );
}
