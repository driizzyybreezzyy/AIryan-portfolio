import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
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
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [finish, setFinish] = useState<CardFinishId>(() => loadSavedFinish());

  // Card is throwable (drag to fling, springs right back).
  useThrowable(cardRef, true);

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
      gsap.from("[data-hero-stagger]", {
        y: 22,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out",
        stagger: 0.065,
        clearProps: "transform,opacity",
      });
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
        <div className="hero__copy">
          {site.hero.status && (
            <p className="status-chip" data-hero-stagger>
              <span className="status-chip__dot" aria-hidden="true" />
              {site.hero.status}
            </p>
          )}
          <p className="hero__eyebrow" data-hero-stagger>
            {site.hero.eyebrow}
          </p>
          <h1 className="hero__name" data-hero-stagger>
            {site.hero.name}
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

        <div className="hero__stage" data-hero-stagger style={auraStyle}>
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
