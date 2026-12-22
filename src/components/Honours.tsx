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
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Continuous scroll-scrubbed 3D trophy cabinet tilt + staggered card pop
  // (re-runs smoothly both scrolling down and back up).
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        gridRef.current,
        {
          rotateX: 11,
          scale: 0.95,
          y: 28,
          transformPerspective: 1200,
        },
        {
          rotateX: 0,
          scale: 1,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 85%",
            end: "center 52%",
            scrub: 0.5,
          },
        }
      );

      gsap.fromTo(
        ".trophy",
        { y: 26, opacity: 0.35, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          ease: "power2.out",
          stagger: 0.08,
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 88%",
            end: "center 58%",
            scrub: 0.5,
          },
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      className="section"
      id="honours"
      ref={sectionRef}
      style={accentStyle("honours")}
    >
      <div className="container">
        <div className="reveal" ref={head}>
          <p className="eyebrow">Trophy Cabinet · Certifications & Research</p>
          <h2 className="section__title">Honours</h2>
          <p className="section__lead">
            Verified credentials, awards, and published research.
          </p>
        </div>

        <div
          className="honours__grid honours__grid--3d"
          ref={gridRef}
          style={{ marginTop: "clamp(32px, 5vw, 52px)" }}
        >
          {site.honours.map((h, i) => (
            <Trophy key={h.title} honour={h} featured={i === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Trophy({
  honour,
  featured,
}: {
  honour: (typeof site.honours)[number];
  featured: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useTilt(ref, 8);
  const clickable = !!honour.href;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--sy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const badgeText = featured
    ? "VERIFIED"
    : honour.org.toLowerCase().includes("published")
      ? "PUBLISHED"
      : null;

  return (
    <div
      className={[
        "trophy",
        clickable ? "trophy--link" : "",
        featured ? "trophy--featured" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      ref={ref}
      onPointerMove={onMove}
    >
      <span className="glare" aria-hidden="true" />
      <span className="card-spot" aria-hidden="true" />
      <span className="trophy__shine" aria-hidden="true" />
      <span className="trophy__icon" aria-hidden="true">
        {honour.icon}
      </span>
      <div className="trophy__body">
        {badgeText && <span className="trophy__badge">{badgeText}</span>}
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
