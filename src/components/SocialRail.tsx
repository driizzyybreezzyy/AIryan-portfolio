import { site } from "../data/site";

/* ─────────────────────────────────────────────────────────────────────────────
   SocialRail — minimalist vertical edge rail (inspired by pateladitya.dev).
   Pinned quietly along the left margin on wide desktops (>= 1280px) so the
   main content stays uncluttered while links stay one click away.
   ──────────────────────────────────────────────────────────────────────────── */

const LINKS = [
  { abbr: "GH", label: "GitHub", href: site.identity.github },
  { abbr: "IN", label: "LinkedIn", href: site.identity.linkedin },
  { abbr: "LC", label: "LeetCode", href: site.identity.leetcode },
  { abbr: "CV", label: "Résumé PDF", href: site.identity.resume },
];

export default function SocialRail() {
  return (
    <aside className="socialrail" aria-label="Quick links">
      <span className="socialrail__label">Follow</span>
      <span className="socialrail__line" aria-hidden="true" />
      <ul className="socialrail__list">
        {LINKS.map((l) => (
          <li key={l.abbr}>
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${l.label} (opens in a new tab)`}
              title={l.label}
              className="socialrail__link"
            >
              {l.abbr}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
