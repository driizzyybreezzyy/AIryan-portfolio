import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "../data/site";
import { accentStyle } from "../data/grounds";
import { useReveal } from "../hooks/useReveal";
import { useTilt } from "../hooks/useTilt";

gsap.registerPlugin(ScrollTrigger);

export default function Honours() {
  const head = useReveal<HTMLDivElement>();
  const gridRef = useRef<HTMLDivElement>(null);

  // Staggered 3D Trophy Cabinet unfold as the shelf scrolls into view.
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".trophy",
        {
          y: 44,
          rotateY: -18,
          rotateX: 14,
          scale: 0.92,
          opacity: 0,
          transformPerspective: 1000,
        },
        {
          y: 0,
          rotateY: 0,
          rotateX: 0,
          scale: 1,
          opacity: 1,
          duration: 0.72,
          ease: "power3.out",
          stagger: 0.085,
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 82%",
            once: true,
          },
        }
      );
    }, gridRef);
    return () => ctx.revert();
  }, []);

  return (
    <section className="section" id="honours" style={accentStyle("honours")}>
      <div className="container">
        <div className="reveal" ref={head}>
          <p className="eyebrow">Trophy Cabinet</p>
          <h2 className="section__title">Honours</h2>
          <p className="section__lead">Awards and published research.</p>
        </div>

        <div
          className="honours__grid"
          ref={gridRef}
          style={{ marginTop: "clamp(32px, 5vw, 52px)" }}
        >
          {site.honours.map((h) => (
            <Trophy key={h.title} honour={h} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Trophy({ honour }: { honour: (typeof site.honours)[number] }) {
  const ref = useRef<HTMLDivElement>(null);
  useTilt(ref, 7);
  const clickable = !!honour.href;
  return (
    <div
      className={clickable ? "trophy trophy--link" : "trophy"}
      ref={ref}
    >
      <span className="glare" aria-hidden="true" />
      <span className="trophy__shine" aria-hidden="true" />
      <span className="trophy__icon" aria-hidden="true">
        {honour.icon}
      </span>
      <div className="trophy__body">
        <div className="trophy__title">{honour.title}</div>
        <span className="trophy__org">{honour.org}</span>
      </div>
      {clickable && (
        <>
          <span className="trophy__ext" aria-hidden="true">
            ↗
          </span>
          <a
            className="trophy__link"
            href={honour.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${honour.title} — opens in a new tab`}
          />
        </>
      )}
    </div>
  );
}
