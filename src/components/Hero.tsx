import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { site } from "../data/site";
import CardFallback from "./CardFallback";
import CanvasBoundary from "./CanvasBoundary";
import CardModal from "./CardModal";
import Magnetic from "./Magnetic";
import ShuffleStat from "./ShuffleStat";
import { useThrowable } from "../hooks/useThrowable";

// Load the interactive 3D card off the critical path; CardFallback renders
// immediately on frame 1 so there is zero empty gap or visual jump.
const PlayerCard3D = lazy(() => import("./PlayerCard3D"));

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext("webgl") || c.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

/* Hero centerpiece: name, position, headline CTAs, career stats, and the
   holographic 99-rated player card floating inside a stadium spotlight aura.
   Zero blocking intro overlay — renders sharp and balanced on frame 1. */
export default function Hero() {
  const scope = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [use3D, setUse3D] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  // Card is throwable once mounted (drag to fling, springs back smoothly).
  useThrowable(cardRef, use3D);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setUse3D(!reduced && hasWebGL());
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

        <div className="hero__stage" data-hero-stagger>
          {/* Hyper-realistic CSS stadium spotlight aura & pitch center-circle */}
          <div className="hero__aura" aria-hidden="true">
            <span className="hero__aura-beam hero__aura-beam--left" />
            <span className="hero__aura-beam hero__aura-beam--right" />
            <span className="hero__aura-ring hero__aura-ring--outer" />
            <span className="hero__aura-ring hero__aura-ring--inner" />
            <span className="hero__aura-glow" />
          </div>

          {use3D ? (
            <div
              className="hero__card hero__card--hero"
              ref={cardRef}
              role="button"
              tabIndex={0}
              aria-label="Enlarge player card"
              title="Click to enlarge · drag to fling"
              onClick={openCard}
              onKeyDown={onCardKey}
            >
              <CanvasBoundary fallback={<CardFallback />}>
                <Suspense fallback={<CardFallback />}>
                  <PlayerCard3D />
                </Suspense>
              </CanvasBoundary>
              <span className="hero__card-hint" aria-hidden="true">
                ⤢ Click to enlarge · Drag to fling
              </span>
            </div>
          ) : (
            <div
              className="hero__card hero__card--hero"
              role="button"
              tabIndex={0}
              aria-label="Enlarge player card"
              title="Click to enlarge"
              onClick={openCard}
              onKeyDown={onCardKey}
            >
              <CardFallback />
            </div>
          )}

          <span className="hero__card-shadow" aria-hidden="true" />
        </div>
      </div>

      <CardModal open={cardOpen} onClose={() => setCardOpen(false)} />
    </section>
  );
}
