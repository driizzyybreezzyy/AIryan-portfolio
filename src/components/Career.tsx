import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "../data/site";
import { accentStyle } from "../data/grounds";
import { useReveal } from "../hooks/useReveal";

gsap.registerPlugin(ScrollTrigger);

/** A short crest monogram for a club name: parenthesised acronym (e.g. ISRO),
 *  otherwise the initials of the first two significant words. */
function crestText(club: string): string {
  const paren = club.match(/\(([^)]+)\)/);
  if (paren) return paren[1].slice(0, 4).toUpperCase();
  const words = club.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

/* ─────────────────────────────────────────────────────────────────────────────
   Career — vertical 3D Tunnel Flip Carousel on desktop (> 860px).
   Distinct from Highlights' horizontal deck shuffle: chapters rotate upward
   along the X-axis like a 3D stadium broadcast drum, paired with a live
   clickable left progress rail. Falls back to a clean timeline on mobile.
   ──────────────────────────────────────────────────────────────────────────── */

export default function Career() {
  const head = useReveal<HTMLDivElement>();
  const pinRef = useRef<HTMLDivElement>(null);
  const railFillRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [useFlip, setUseFlip] = useState(false);

  const clubs = site.experience;
  const total = clubs.length;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 861px) and (pointer: fine)");
    const red = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setUseFlip(mq.matches && !red.matches);
    sync();
    mq.addEventListener("change", sync);
    red.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      red.removeEventListener("change", sync);
    };
  }, []);

  useLayoutEffect(() => {
    if (!useFlip || !pinRef.current) return;

    const layoutDrum = (progress: number) => {
      const f = progress * Math.max(1, total - 1);
      const nearest = Math.round(f);
      setActiveIdx((prev) => (prev === nearest ? prev : nearest));

      if (railFillRef.current) {
        railFillRef.current.style.transform = `scaleY(${Math.max(0.06, progress).toFixed(4)})`;
      }

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const delta = i - f; // < 0 past (folds up & away), 0 active, > 0 rising from below
        const abs = Math.abs(delta);
        const clamped = Math.max(-1.6, Math.min(1.6, delta));

        // Vertical 3D drum / tunnel flip (distinct from Highlights horizontal deck!)
        const ty = clamped * 64; // percent vertical offset
        const tz = -abs * 180; // push past/future chapters deep into Z
        const rx = -clamped * 34; // fold backward overhead / rise upward from below
        const scale = Math.max(0.78, 1 - abs * 0.14);
        const opacity = Math.max(0, 1 - Math.max(0, abs - 0.12) * 1.15);
        const zIndex = total - Math.round(abs);

        el.style.transform = `translate3d(0, calc(-50% + ${ty.toFixed(1)}%), ${tz.toFixed(1)}px) rotateX(${rx.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = abs < 0.45 ? "auto" : "none";
      });
    };

    layoutDrum(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: pinRef.current,
        start: "top top",
        end: () => `+=${Math.max(1100, (total - 1) * 580)}`,
        pin: true,
        scrub: 0.55,
        anticipatePin: 1,
        onUpdate: (self) => layoutDrum(self.progress),
      });
    }, pinRef);

    const onRefresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", onRefresh, { once: true });
    if (document.fonts?.ready) {
      document.fonts.ready.then(onRefresh).catch(() => {});
    }

    return () => {
      window.removeEventListener("load", onRefresh);
      ctx.revert();
    };
  }, [useFlip, total]);

  const jumpTo = (idx: number) => {
    const st = ScrollTrigger.getAll().find((s) => s.trigger === pinRef.current);
    if (!st) return;
    const p = total > 1 ? idx / (total - 1) : 0;
    window.scrollTo({ top: st.start + (st.end - st.start) * p, behavior: "smooth" });
  };

  if (!useFlip) {
    return (
      <section className="section" id="career" style={accentStyle("career")}>
        <div className="container">
          <div className="reveal" ref={head}>
            <p className="eyebrow">Transfer History</p>
            <h2 className="section__title">Career</h2>
            <p className="section__lead">
              Every club a chapter — most recent first.
            </p>
          </div>

          <ol className="timeline" style={{ marginTop: "clamp(36px, 5vw, 56px)" }}>
            {clubs.map((exp, i) => (
              <TransferCard key={exp.club} exp={exp} index={i + 1} />
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section className="section section--drum" id="career" style={accentStyle("career")}>
      <div className="drumpin" ref={pinRef}>
        <div className="container drumpin__inner">
          <div className="drumhead">
            <div>
              <p className="eyebrow">Transfer History · Scroll Through Chapters</p>
              <h2 className="section__title">Career</h2>
            </div>
            <span className="drumhead__sub">
              Every club a chapter — most recent first.
            </span>
          </div>

          <div className="drumgrid">
            {/* Left vertical clickable club rail with live progress bar */}
            <div className="drumrail" role="tablist" aria-label="Career chapters">
              <div className="drumrail__track" aria-hidden="true">
                <div className="drumrail__fill" ref={railFillRef} />
              </div>
              {clubs.map((exp, i) => {
                const on = i === activeIdx;
                return (
                  <button
                    key={exp.club}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    className={on ? "drumtab drumtab--on" : "drumtab"}
                    onClick={() => jumpTo(i)}
                  >
                    <span className="drumtab__num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="drumtab__info">
                      <span className="drumtab__club">{exp.club}</span>
                      <span className="drumtab__period">{exp.period}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right 3D vertical flip drum stage */}
            <div className="drumstage">
              {clubs.map((exp, i) => (
                <div
                  key={exp.club}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className="xfer__card drumcard"
                >
                  <div className="xfer__head">
                    <span className="xfer__idgrp">
                      <span className="xfer__crest" aria-hidden="true">
                        {crestText(exp.club)}
                      </span>
                      <h3 className="xfer__club">{exp.club}</h3>
                    </span>
                    <span className="xfer__period">{exp.period}</span>
                  </div>
                  <p className="xfer__loc">{exp.location}</p>

                  {exp.roles.map((role) => (
                    <div className="role" key={role.title + role.period}>
                      <div className="role__head">
                        <span className="role__title">{role.title}</span>
                        <span className="role__period">{role.period}</span>
                      </div>
                      <ul className="role__bullets">
                        {role.bullets.map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                      {role.badge && (
                        <span className="role__badge">🏆 {role.badge}</span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TransferCard({
  exp,
  index,
}: {
  exp: (typeof site.experience)[number];
  index: number;
}) {
  const ref = useReveal<HTMLLIElement>();
  return (
    <li className="xfer reveal" ref={ref}>
      <div className="xfer__num">{String(index).padStart(2, "0")}</div>
      <div className="xfer__card">
        <div className="xfer__head">
          <span className="xfer__idgrp">
            <span className="xfer__crest" aria-hidden="true">
              {crestText(exp.club)}
            </span>
            <h3 className="xfer__club">{exp.club}</h3>
          </span>
          <span className="xfer__period">{exp.period}</span>
        </div>
        <p className="xfer__loc">{exp.location}</p>

        {exp.roles.map((role) => (
          <div className="role" key={role.title + role.period}>
            <div className="role__head">
              <span className="role__title">{role.title}</span>
              <span className="role__period">{role.period}</span>
            </div>
            <ul className="role__bullets">
              {role.bullets.map((b, bi) => (
                <li key={bi}>{b}</li>
              ))}
            </ul>
            {role.badge && (
              <span className="role__badge">🏆 {role.badge}</span>
            )}
          </div>
        ))}
      </div>
    </li>
  );
}
