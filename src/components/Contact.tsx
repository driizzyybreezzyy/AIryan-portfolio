import { useRef, useState } from "react";
import { site } from "../data/site";
import { accentStyle } from "../data/grounds";
import { useReveal } from "../hooks/useReveal";
import Magnetic from "./Magnetic";

/* ─────────────────────────────────────────────────────────────────────────────
   Contact — "Theatre of Dreams" Interactive Stadium Floodlight Reveal.
   Enters draped in dramatic darkness over Old Trafford. Moving your cursor
   (or dragging a finger) sweeps a circular stadium floodlight beam across the
   scene, illuminating the headline, availability chip, and glowing buttons.
   A sleek one-click "Lights On / Spotlight" toggle lets any visitor flip the
   full stadium lights on instantaneously.
   ──────────────────────────────────────────────────────────────────────────── */

export default function Contact() {
  const ref = useReveal<HTMLDivElement>();
  const sectionRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const [lightsOn, setLightsOn] = useState(false);
  const [moved, setMoved] = useState(false);
  const mailto = `mailto:${site.identity.email}`;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.identity.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* fallback: mailto still works */
    }
  };

  const updateBeam = (clientX: number, clientY: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * 100;
    const y = ((clientY - r.top) / r.height) * 100;
    el.style.setProperty("--fx", `${x.toFixed(2)}%`);
    el.style.setProperty("--fy", `${y.toFixed(2)}%`);
    if (!moved) setMoved(true);
  };

  return (
    <section
      ref={sectionRef}
      className={
        lightsOn
          ? "section contact theatre theatre--lit"
          : moved
            ? "section contact theatre theatre--aimed"
            : "section contact theatre"
      }
      id="contact"
      style={accentStyle("contact")}
      onPointerMove={(e) => {
        if (!lightsOn) updateBeam(e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        if (!lightsOn) updateBeam(e.clientX, e.clientY);
      }}
    >
      {/* Dramatic Old Trafford darkness veil with live radial spotlight cutout */}
      <div className="theatre__veil" aria-hidden="true" />
      <div className="theatre__beamring" aria-hidden="true" />

      {/* Subtle one-click toggle so visitors can flip all floodlights on anytime */}
      <button
        type="button"
        className="theatre__switch"
        onClick={() => setLightsOn((v) => !v)}
        aria-pressed={lightsOn}
      >
        <span className="theatre__switch-dot" aria-hidden="true" />
        {lightsOn ? "Dim lights" : "Lights on"}
      </button>

      <div className="container theatre__content">
        <div className="contact__inner reveal" ref={ref}>
          <p className="eyebrow" style={{ justifyContent: "center" }}>
            Theatre of Dreams · Transfer Enquiries
          </p>
          <h2 className="contact__heading">{site.contact.heading}</h2>
          <p className="contact__body">{site.contact.body}</p>

          {site.hero.status && (
            <p className="contact__avail">
              <span className="status-chip__dot" aria-hidden="true" />
              {site.hero.status} · Based in {site.identity.location}
            </p>
          )}

          <div className="contact__actions">
            <Magnetic>
              <a className="btn btn--primary" href={mailto}>
                {site.contact.primaryLabel} <span className="btn__arrow">→</span>
              </a>
            </Magnetic>
            <Magnetic>
              <button
                type="button"
                className={copied ? "btn btn--ghost btn--copied" : "btn btn--ghost"}
                onClick={copyEmail}
                aria-live="polite"
              >
                {copied ? "Copied ✓" : "Copy email"}
              </button>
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
            {site.contact.socials.map((s) => (
              <Magnetic key={s.label}>
                <a
                  className="btn btn--ghost"
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s.label}
                </a>
              </Magnetic>
            ))}
          </div>
        </div>
      </div>

      {!lightsOn && (
        <p className="theatre__hint" aria-hidden="true">
          {moved ? "Click any glowing link to connect" : "Move your cursor to shine the floodlight"}
        </p>
      )}
    </section>
  );
}
