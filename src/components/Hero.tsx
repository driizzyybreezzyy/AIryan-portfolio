import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
import { site } from "../data/site";
import {
  CARD_FINISHES,
  CARD_FINISH_ORDER,
  FINISH_STORAGE_KEY,
  loadSavedFinish,
  type CardFinishId,
} from "../data/cardFinishes";
import FutCard from "./FutCard";
import CardModal from "./CardModal";
import Magnetic from "./Magnetic";
import ShuffleStat from "./ShuffleStat";
import { useThrowable } from "../hooks/useThrowable";

/* Hero centerpiece: name, position, headline CTAs, career stats, and the
   GitFut-inspired tapered FUT shield card inside a live stadium spotlight aura.
   ZERO WebGL context overhead — razor-sharp Retina text and locked 60–120fps on
   every phone and laptop from millisecond 0. */
export default function Hero() {
  const scope = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [finish, setFinish] = useState<CardFinishId>(() => loadSavedFinish());

  // Card is throwable (drag to fling, springs right back).
  useThrowable(cardRef, true);

  // Cursor spotlight glow across the hero copy block beside the FUT card.
  const onCopyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = copyRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--hx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--hy", `${((e.clientY - r.top) / r.height) * 100}%`);
    el.classList.add("hero__copy--lit");
  };
  const onCopyLeave = () => {
    copyRef.current?.classList.remove("hero__copy--lit");
  };

  const selectFinish = (next: CardFinishId) => {
    setFinish(next);
    try {
      localStorage.setItem(FINISH_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  };

  // Allow switching card finish live from the ⌘K command palette.
  useEffect(() => {
    const onFinish = (e: Event) => {
      const id = (e as CustomEvent<CardFinishId>).detail;
      if (id && id in CARD_FINISHES) selectFinish(id);
    };
    window.addEventListener("airyanfc:finish", onFinish);
    return () => window.removeEventListener("airyanfc:finish", onFinish);
  }, []);

  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      // Stagger entrance ONLY on hero copy elements (never on .hero__stage, so
      // ScrollTrigger never captures opacity: 0 on the FUT card!).
      gsap.from("[data-hero-stagger]", {
        y: 24,
        opacity: 0,
        duration: 0.62,
        ease: "power3.out",
        stagger: 0.06,
        clearProps: "transform,opacity",
      });

      // Clean scroll zoom-out using explicit fromTo (start ALWAYS opacity: 1).
      gsap.fromTo(
        ".hero__copy",
        { y: 0, scale: 1, opacity: 1 },
        {
          y: -44,
          scale: 0.96,
          opacity: 0.3,
          ease: "none",
          immediateRender: false,
          scrollTrigger: {
            trigger: scope.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.45,
          },
        }
      );
      gsap.fromTo(
        ".hero__stage",
        { y: 0, scale: 1, opacity: 1 },
        {
          y: -24,
          scale: 0.94,
          opacity: 0.85,
          ease: "none",
          immediateRender: false,
          scrollTrigger: {
            trigger: scope.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.45,
          },
        }
      );
    }, scope);
    return () => ctx.revert();
  }, []);

  const openCard = (e?: React.MouseEvent) => {
    const el = e?.currentTarget as HTMLElement | undefined;
    if (el?.dataset.dragged) {
      delete el.dataset.dragged;
      return;
    }
    el?.blur();
    setCardOpen(true);
  };

  const onCardKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setCardOpen(true);
    }
  };

  const finishTheme = CARD_FINISHES[finish];
  const auraStyle = {
    "--aura-color": finishTheme.accent,
    "--aura-glow": finishTheme.glow,
  } as CSSProperties;

  return (
    <section className="hero section" id="top" ref={scope}>
      <div className="container hero__grid">
        <div
          className="hero__copy"
          ref={copyRef}
          onPointerMove={onCopyMove}
          onPointerLeave={onCopyLeave}
        >
          <span className="hero__copy-glow" aria-hidden="true" />
          {site.hero.status && (
            <p className="status-chip" data-hero-stagger>
              <span className="status-chip__dot" aria-hidden="true" />
              {site.hero.status}
            </p>
          )}
          <p className="hero__eyebrow" data-hero-stagger>
            {site.hero.eyebrow}
          </p>
          <h1 className="hero__name" data-hero-stagger aria-label={site.hero.name}>
            {site.hero.name.split(" ").map((word, wi) => (
              <span className="hword" key={wi} aria-hidden="true">
                {word.split("").map((ch, ci) => (
                  <span className="hletter" key={ci}>
                    {ch}
                  </span>
                ))}
                {wi < site.hero.name.split(" ").length - 1 ? "\u00A0" : ""}
              </span>
            ))}
          </h1>
          <p className="hero__position" data-hero-stagger>
            {site.hero.positionLine}
          </p>
          <p className="hero__oneliner" data-hero-stagger>
            {site.hero.oneLiner}
          </p>

          <div className="hero__ctas" data-hero-stagger>
            <Magnetic>
              <a className="btn btn--primary" href="#highlights">
                View highlights <span className="btn__arrow">→</span>
              </a>
            </Magnetic>
            <Magnetic>
              <a className="btn btn--ghost" href="#contact">
                Sign me
              </a>
            </Magnetic>
            <Magnetic>
              <a
                className="btn btn--ghost"
                href={site.identity.resume}
                target="_blank"
                rel="noopener noreferrer"
              >
                Résumé
              </a>
            </Magnetic>
          </div>

          <div className="hero__socials" data-hero-stagger aria-label="Profiles">
            <a
              className="hsocial"
              href={site.identity.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              title="GitHub"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
              </svg>
              <span>GitHub</span>
            </a>
            <a
              className="hsocial"
              href={site.identity.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5a1.97 1.97 0 1 0 0 3.94 1.97 1.97 0 0 0 0-3.94ZM20.44 13.02c0-3.22-1.72-4.72-4.01-4.72-1.85 0-2.68 1.02-3.14 1.73V8.5H9.92c.04.95 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.34 1.87-1.34 1.32 0 1.85 1 1.85 2.47V19.5h3.31v-6.48Z" />
              </svg>
              <span>LinkedIn</span>
            </a>
            <a
              className="hsocial"
              href={site.identity.leetcode}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LeetCode"
              title="LeetCode"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14.5 4.5 7 12l7.5 7.5" />
                <path d="M10.5 12h9" />
              </svg>
              <span>LeetCode</span>
            </a>
            <a
              className="hsocial"
              href={`mailto:${site.identity.email}`}
              aria-label="Email"
              title={site.identity.email}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              <span>Email</span>
            </a>
          </div>

          <div className="season" data-hero-stagger aria-label="Career stats">
            {site.careerStats.map((stat) => (
              <div className="season__item" key={stat.label}>
                <span className="season__value">
                  <ShuffleStat value={stat.value} />
                </span>
                <span className="season__label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hero__stage" style={auraStyle}>
          {/* Glorious finish-reactive stadium halo, dial arcs & rising sparks */}
          <div className="hero__aura" aria-hidden="true">
            <span className="hero__aura-beam hero__aura-beam--left" />
            <span className="hero__aura-beam hero__aura-beam--right" />
            <span className="hero__aura-halo" />
            <span className="hero__aura-ring hero__aura-ring--outer" />
            <span className="hero__aura-ring hero__aura-ring--inner" />
            <span className="hero__aura-glow" />
            <div className="hero__sparks">
              <i /><i /><i /><i /><i /><i /><i /><i />
            </div>
          </div>

          <div
            className="hero__card hero__card--hero"
            ref={cardRef}
            role="button"
            tabIndex={0}
            aria-label={`Inspect enlarged ${finishTheme.label} player card`}
            title="Click to inspect · drag to fling"
            onClick={openCard}
            onKeyDown={onCardKey}
          >
            <FutCard finish={finish} />
            <span className="hero__card-hint" aria-hidden="true">
              ⤢ Click to inspect · Drag to fling
            </span>
          </div>

          <span className="hero__card-shadow" aria-hidden="true" />

          {/* Interactive card finish selector (Special / Gold / Icon / TOTY) */}
          <div className="finish-bar" role="group" aria-label="Card finish">
            {CARD_FINISH_ORDER.map((id) => {
              const f = CARD_FINISHES[id];
              const active = id === finish;
              return (
                <button
                  key={id}
                  type="button"
                  className={active ? "finish-pill finish-pill--on" : "finish-pill"}
                  aria-pressed={active}
                  onClick={() => selectFinish(id)}
                  style={{ "--pill-dot": f.borderLight } as CSSProperties}
                >
                  <span className="finish-pill__dot" aria-hidden="true" />
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <CardModal
        open={cardOpen}
        onClose={() => setCardOpen(false)}
        finish={finish}
        onFinishChange={selectFinish}
      />
    </section>
  );
}
