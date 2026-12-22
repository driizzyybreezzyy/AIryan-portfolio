import { useEffect, useState } from "react";

/* ─────────────────────────────────────────────────────────────────────────────
   Dark / light theme toggle — "Floodlight Night" ↔ "Matchday Daylight".
   Uses the View Transitions API (when supported) to sweep an expanding circular
   floodlight wipe outward from the button coordinates. Persists to localStorage
   and fires "airyanfc:theme" so canvas backgrounds recolour live.
   ──────────────────────────────────────────────────────────────────────────── */

type Theme = "dark" | "light";

type DocWithTransition = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof document === "undefined") return "dark";
    return (document.documentElement.getAttribute("data-theme") as Theme) || "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("airyanfc_theme", theme);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent("airyanfc:theme", { detail: theme }));
  }, [theme]);

  const next: Theme = theme === "dark" ? "light" : "dark";

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as DocWithTransition;

    if (reduced || !doc.startViewTransition) {
      setTheme(next);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${endRadius}px`);

    doc.startViewTransition(() => {
      root.setAttribute("data-theme", next);
      setTheme(next);
    });
  };

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next === "light" ? "Matchday Light" : "Floodlight Dark"} mode`}
    >
      <span className="theme-toggle__icon" key={theme}>
        {theme === "dark" ? (
          // Sun (click → Matchday light)
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
          </svg>
        ) : (
          // Moon (click → Floodlight dark)
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        )}
      </span>
    </button>
  );
}
