import { useRef, useState } from "react";
import { site } from "../data/site";
import { accentStyle } from "../data/grounds";
import { useReveal } from "../hooks/useReveal";
import Magnetic from "./Magnetic";

/* ─────────────────────────────────────────────────────────────────────────────
   Contact — "Theatre of Dreams" Dusk Floodlight Reveal.
   Moody, duskily dark Old Trafford stage where moving your cursor (or dragging
   a finger) sweeps a realistic circular floodlight beam across the darkness.
   Every social & contact button carries a subtle luminous brand-color beacon
   so visitors can spot them effortlessly even through the dusk — and they flare
   bright inside the beam. Blends seamlessly into the matte obsidian footer.
   ──────────────────────────────────────────────────────────────────────────── */

function socialClass(label: string): string {
  const k = label.toLowerCase();
  if (k.includes("github")) return "tbtn tbtn--github";
  if (k.includes("linkedin")) return "tbtn tbtn--linkedin";
  if (k.includes("leetcode")) return "tbtn tbtn--leetcode";
  return "tbtn";
}

function socialIcon(label: string) {
  const k = label.toLowerCase();
  if (k.includes("github")) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
      </svg>
    );
  }
  if (k.includes("linkedin")) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5a1.97 1.97 0 1 0 0 3.94 1.97 1.97 0 0 0 0-3.94ZM20.44 13.02c0-3.22-1.72-4.72-4.01-4.72-1.85 0-2.68 1.02-3.14 1.73V8.5H9.92c.04.95 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.34 1.87-1.34 1.32 0 1.85 1 1.85 2.47V19.5h3.31v-6.48Z" />
      </svg>
    );
  }
  if (k.includes("leetcode")) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.5 4.5 7 12l7.5 7.5" />
        <path d="M10.5 12h9" />
      </svg>
    );
  }
  return null;
}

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
      {/* Dusky twilight veil with soft radial floodlight cutout */}
      <div className="theatre__veil" aria-hidden="true" />
      <div className="theatre__beamring" aria-hidden="true" />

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
          <p className="eyebrow theatre__eyebrow" style={{ justifyContent: "center" }}>
            Theatre of Dreams · Transfer Enquiries
          </p>
          <h2 className="contact__heading theatre__heading">{site.contact.heading}</h2>
          <p className="contact__body theatre__body">{site.contact.body}</p>

          {site.hero.status && (
            <p className="contact__avail theatre__avail">
              <span className="status-chip__dot" aria-hidden="true" />
              {site.hero.status} · Based in {site.identity.location}
            </p>
          )}

          {/* Placed under .theatre__veil so moving the floodlight reveals the glowing beacons */}
          <div className="contact__actions theatre__actions">
            <Magnetic>
              <a className="btn btn--primary tbtn tbtn--email" href={mailto}>
                {site.contact.primaryLabel} <span className="btn__arrow">→</span>
              </a>
            </Magnetic>
            <Magnetic>
              <button
                type="button"
                className={copied ? "btn btn--ghost tbtn tbtn--copy btn--copied" : "btn btn--ghost tbtn tbtn--copy"}
                onClick={copyEmail}
                aria-live="polite"
              >
                {copied ? "Copied ✓" : "Copy email"}
              </button>
            </Magnetic>
            <Magnetic>
              <a
                className="btn btn--ghost tbtn tbtn--resume"
                href={site.identity.resume}
                target="_blank"
                rel="noopener noreferrer"
              >
                Résumé ↗
              </a>
            </Magnetic>
            {site.contact.socials.map((s) => (
              <Magnetic key={s.label}>
                <a
                  className={`btn btn--ghost ${socialClass(s.label)}`}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {socialIcon(s.label)}
                  <span>{s.label}</span>
                </a>
              </Magnetic>
            ))}
          </div>
        </div>
      </div>

      {!lightsOn && (
        <p className="theatre__hint" aria-hidden="true">
          {moved ? "Sweep the beam to reveal a link & click" : "Move your cursor to shine the floodlight"}
        </p>
      )}
    </section>
  );
}
