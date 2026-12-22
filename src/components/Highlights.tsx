import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "../data/site";
import { accentStyle } from "../data/grounds";
import { useReveal } from "../hooks/useReveal";
import { useTilt } from "../hooks/useTilt";

gsap.registerPlugin(ScrollTrigger);

/* ─────────────────────────────────────────────────────────────────────────────
   Highlights — scroll-pinned 3D Card Shuffle Deck on desktop (> 860px).
   As you scroll through this section, your 6 project cards fan and shuffle
   smoothly front-and-center with a live 01/06 scoreboard & clickable jump dots.
   Falls back to a clean stacked grid on mobile / reduced-motion.
   ──────────────────────────────────────────────────────────────────────────── */

export default function Highlights() {
  const head = useReveal<HTMLDivElement>();
  const pinRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [useDeck, setUseDeck] = useState(false);

  const projects = site.projects;
  const total = projects.length;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 861px) and (pointer: fine)");
    const red = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setUseDeck(mq.matches && !red.matches);
    sync();
    mq.addEventListener("change", sync);
    red.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      red.removeEventListener("change", sync);
    };
  }, []);

  // Scroll-scrubbed card deck choreography on desktop
  useLayoutEffect(() => {
    if (!useDeck || !pinRef.current) return;

    const layoutDeck = (progress: number) => {
      // Map progress 0 → 1 across cards 0 → (total - 1)
      const f = progress * Math.max(1, total - 1);
      const nearest = Math.round(f);
      setActiveIdx((prev) => (prev === nearest ? prev : nearest));

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const delta = i - f; // < 0 past, 0 active, > 0 upcoming
        const abs = Math.abs(delta);
        const clamped = Math.max(-2.6, Math.min(2.6, delta));

        let x = 0;
        let y = 0;
        let scale = 1;
        let rotZ = 0;
        let rotY = 0;
        let opacity = 1;
        let zIndex = total - Math.round(abs);

        if (delta < 0) {
          // Cards that have shuffled past glide left & slightly back
          x = clamped * 68;
          y = Math.abs(clamped) * 6;
          scale = Math.max(0.76, 1 - abs * 0.085);
          rotZ = clamped * 3.8;
          rotY = 10 * Math.min(1, abs);
          opacity = Math.max(0, 1 - abs * 0.42);
          zIndex = Math.max(1, total - Math.ceil(abs) - 1);
        } else {
          // Active & upcoming cards fan neatly toward the right
          x = clamped * 16;
          y = abs * 4;
          scale = Math.max(0.78, 1 - abs * 0.065);
          rotZ = clamped * 2.4;
          rotY = -7 * Math.min(1, abs);
          opacity = Math.max(0, 1 - Math.max(0, abs - 1.2) * 0.5);
          zIndex = total - Math.round(abs) + 1;
        }

        el.style.transform = `translate3d(calc(-50% + ${x}%), calc(-50% + ${y}px), 0) perspective(1100px) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = abs < 0.6 ? "auto" : "none";
      });
    };

    layoutDeck(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: pinRef.current,
        start: "top top",
        end: () => `+=${Math.max(1200, (total - 1) * 440)}`,
        pin: true,
        scrub: 0.55,
        anticipatePin: 1,
        onUpdate: (self) => layoutDeck(self.progress),
      });
    }, pinRef);

    return () => ctx.revert();
  }, [useDeck, total]);

  const jumpTo = (idx: number) => {
    const st = ScrollTrigger.getAll().find((s) => s.trigger === pinRef.current);
    if (!st) return;
    const p = total > 1 ? idx / (total - 1) : 0;
    const targetY = st.start + (st.end - st.start) * p;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  if (!useDeck) {
    return (
      <section className="section" id="highlights" style={accentStyle("highlights")}>
        <div className="container">
          <div className="reveal" ref={head}>
            <p className="eyebrow">Match Highlights</p>
            <h2 className="section__title">Highlights</h2>
            <p className="section__lead">
              Selected builds — the goals worth replaying.
            </p>
          </div>

          <div className="highlights__grid" style={{ marginTop: "clamp(32px, 5vw, 52px)" }}>
            {projects.map((p, i) => (
              <Match key={p.title} project={p} delay={i * 70} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section section--deck" id="highlights" style={accentStyle("highlights")}>
      <div className="deckpin" ref={pinRef}>
        <div className="container deckpin__inner">
          <div className="deckhead">
            <div>
              <p className="eyebrow">Match Highlights · Scroll to Shuffle</p>
              <h2 className="section__title">Highlights</h2>
            </div>
            <div className="deckcounter" aria-live="polite">
              <span className="deckcounter__cur">
                {String(activeIdx + 1).padStart(2, "0")}
              </span>
              <span className="deckcounter__sep">/</span>
              <span className="deckcounter__tot">
                {String(total).padStart(2, "0")}
              </span>
            </div>
          </div>

          <div className="deckstage">
            {projects.map((p, i) => (
              <a
                key={p.title}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={
                  p.onTheme
                    ? "match match--theme deckcard"
                    : "match deckcard"
                }
                href={p.repo}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="deckcard__idx">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {p.onTheme && <span className="match__tag label">⚽ On theme</span>}
                {p.result && (
                  <span className="match__result" aria-label={`Result: ${p.result}`}>
                    {p.result}
                  </span>
                )}
                <h3 className="match__title">
                  {p.title}
                  <span className="match__arrow" aria-hidden="true">↗</span>
                </h3>
                <div className="match__stack">
                  {p.stack.map((s) => (
                    <span className="chip" key={s}>
                      {s}
                    </span>
                  ))}
                </div>
                <ul className="match__bullets">
                  {p.bullets.map((b, bi) => (
                    <li key={bi}>{b}</li>
                  ))}
                </ul>
                <span className="match__repo">
                  View repo <span aria-hidden="true">→</span>
                </span>
              </a>
            ))}
          </div>

          <div className="deckdots" role="tablist" aria-label="Project deck navigation">
            {projects.map((p, i) => {
              const on = i === activeIdx;
              return (
                <button
                  key={p.title}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  className={on ? "deckdot deckdot--on" : "deckdot"}
                  onClick={() => jumpTo(i)}
                >
                  {p.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Match({
  project,
  delay,
}: {
  project: (typeof site.projects)[number];
  delay: number;
}) {
  const ref = useReveal<HTMLAnchorElement>({ delay });
  useTilt(ref, 7);
  return (
    <a
      className={project.onTheme ? "match match--theme reveal" : "match reveal"}
      ref={ref}
      href={project.repo}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="glare" aria-hidden="true" />
      {project.onTheme && <span className="match__tag label">⚽ On theme</span>}
      {project.result && (
        <span className="match__result" aria-label={`Result: ${project.result}`}>
          {project.result}
        </span>
      )}
      <h3 className="match__title">
        {project.title}
        <span className="match__arrow" aria-hidden="true">↗</span>
      </h3>
      <div className="match__stack">
        {project.stack.map((s) => (
          <span className="chip" key={s}>
            {s}
          </span>
        ))}
      </div>
      <ul className="match__bullets">
        {project.bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>
      <span className="match__repo">
        View repo <span aria-hidden="true">→</span>
      </span>
    </a>
  );
}
