import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "../data/site";

gsap.registerPlugin(ScrollTrigger);

/* Education — "Youth Academy" with scroll-scrubbed 3D lift + cursor glow. */
export default function Academy() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".academy__item",
        { y: 28, rotateX: 14, scale: 0.96, opacity: 0.4, transformPerspective: 1000 },
        {
          y: 0,
          rotateX: 0,
          scale: 1,
          opacity: 1,
          ease: "power2.out",
          stagger: 0.1,
          scrollTrigger: {
            trigger: wrapRef.current,
            start: "top 90%",
            end: "center 65%",
            scrub: 0.45,
          },
        }
      );
    }, wrapRef);
    return () => ctx.revert();
  }, []);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--sy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <div className="academy" ref={wrapRef}>
      <p className="eyebrow academy__label">Youth Academy</p>
      <div className="academy__grid">
        {site.academy.map((a) => (
          <div className="academy__item attr--spot" key={a.school + a.detail} onPointerMove={onMove}>
            <span className="card-spot" aria-hidden="true" />
            <div className="academy__school">{a.school}</div>
            <div className="academy__detail">
              {a.location} — {a.detail}
            </div>
            <div className="academy__meta">{a.period}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
