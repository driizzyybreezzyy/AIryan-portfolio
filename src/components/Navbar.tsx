import { useEffect, useMemo, useState } from "react";
import { site } from "../data/site";
import { accentStyle } from "../data/grounds";
import ThemeToggle from "./ThemeToggle";
import Magnetic from "./Magnetic";
import EasterEggButton from "./EasterEggButton";

const kickBall = () =>
  window.dispatchEvent(new CustomEvent("airyanfc:kick"));

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");

  const ids = useMemo(() => site.nav.map((n) => n.href.replace("#", "")), []);

  useEffect(() => {
    const all = ["top", ...ids];
    let raf = 0;
    const update = () => {
      setScrolled(window.scrollY > 24);
      // Scroll-spy: the active section is the last one whose top has crossed a
      // probe line near the top third of the viewport.
      const probe = window.scrollY + window.innerHeight * 0.32;
      let cur = "";
      for (const id of all) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= probe) cur = id;
      }
      setActive(cur);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ids]);

  return (
    <header className={scrolled ? "nav nav--scrolled" : "nav"}>
      <div className="container nav__inner">
        <div className="nav__left">
          <Magnetic strength={0.25}>
            <a
              className="crest"
              href="#top"
              aria-label="AIryan FC — home (click to kick the football)"
              title="AIryan FC · Click to kick ⚽"
              onClick={kickBall}
            >
              <svg className="crest__mark" viewBox="0 0 64 64" aria-hidden="true">
                <defs>
                  <linearGradient id="crest-g" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#F4D685" />
                    <stop offset="52%" stopColor="#E9C46A" />
                    <stop offset="100%" stopColor="#1FB257" />
                  </linearGradient>
                  <linearGradient id="crest-bg" x1="12" y1="10" x2="52" y2="58" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#163626" />
                    <stop offset="100%" stopColor="#070C09" />
                  </linearGradient>
                  <clipPath id="crest-clip">
                    <path d="M32 10 L49.5 16 V32.5 C49.5 44 41.2 51.4 32 55.2 C22.8 51.4 14.5 44 14.5 32.5 V16 Z" />
                  </clipPath>
                </defs>
                {/* Crown championship star */}
                <path
                  d="M32 1.2 L33.4 4.2 L36.7 4.5 L34.2 6.7 L34.9 10 L32 8.2 L29.1 10 L29.8 6.7 L27.3 4.5 L30.6 4.2 Z"
                  fill="#F4D685"
                />
                {/* Outer shield bevel */}
                <path
                  d="M32 8 L53 15 V32.5 C53 46.2 43.2 54.8 32 59.2 C20.8 54.8 11 46.2 11 32.5 V15 Z"
                  stroke="url(#crest-g)"
                  strokeWidth="2.6"
                  fill="url(#crest-bg)"
                />
                {/* Diagonal club sash & pitch line */}
                <g clipPath="url(#crest-clip)">
                  <polygon points="10,43 54,14 54,24 10,53" fill="#1FB257" opacity="0.28" />
                  <line x1="14" y1="22.5" x2="50" y2="22.5" stroke="#E9C46A" strokeWidth="0.9" opacity="0.4" />
                </g>
                {/* Inner hairline */}
                <path
                  d="M32 12 L49 17.8 V32.4 C49 43.4 41.2 50.4 32 54 C22.8 50.4 15 43.4 15 32.4 V17.8 Z"
                  fill="none"
                  stroke="rgba(244,214,133,0.34)"
                  strokeWidth="0.9"
                />
                {/* Club monogram */}
                <text
                  x="32"
                  y="38.5"
                  textAnchor="middle"
                  fontFamily="'Bebas Neue', 'Archivo', sans-serif"
                  fontWeight="800"
                  fontSize="19"
                  letterSpacing="0.8"
                  fill="#F6F8F4"
                >
                  AI
                </text>
                {/* Bottom chevron */}
                <path
                  d="M25 44.5 L32 49 L39 44.5"
                  fill="none"
                  stroke="#E9C46A"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="crest__text">
                <span className="crest__ai">AI</span>RYAN&nbsp;FC
              </span>
            </a>
          </Magnetic>
        </div>

        <div className="nav__right">
          <nav aria-label="Primary">
          <button
            className="nav__toggle"
            aria-expanded={open}
            aria-controls="nav-links"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
          </button>

          <ul
            id="nav-links"
            className={open ? "nav__links nav__links--open" : "nav__links"}
          >
            {site.nav.map((link) => {
              const id = link.href.replace("#", "");
              const isActive = id === active;
              return (
                <li key={link.href}>
                  <Magnetic strength={0.2}>
                    <a
                      className={isActive ? "nav__link nav__link--active" : "nav__link"}
                      href={link.href}
                      aria-current={isActive ? "true" : undefined}
                      style={accentStyle(id)}
                      onClick={() => setOpen(false)}
                    >
                      {link.label}
                    </a>
                  </Magnetic>
                </li>
              );
            })}
          </ul>
          </nav>
          <button
            type="button"
            className="nav__cmd"
            onClick={() => window.dispatchEvent(new CustomEvent("airyanfc:cmd"))}
            aria-label="Open command menu (Cmd+K)"
            title="Quick jump & actions (⌘K)"
          >
            <kbd>⌘K</kbd>
          </button>
          <EasterEggButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
