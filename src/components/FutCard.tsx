import { useId, useRef, type CSSProperties } from "react";
import { site } from "../data/site";
import { CARD_FINISHES, type CardFinishId } from "../data/cardFinishes";
import PlayerAvatar from "./PlayerAvatar";

/* ─────────────────────────────────────────────────────────────────────────────
   FutCard — sleek tapered FUT shield card inspired by MIT-licensed
   younesfdj/gitfut (PlayerCard + TiltCard).

   Pure SVG + CSS Container Queries (cqw) — ZERO WebGL context needed:
   - Razor-sharp Retina typography at every size and DPR.
   - Feathered portrait mask so your photo melts organically into the shield.
   - Imperative 3D perspective tilt + pointer-tracked specular glass streak
     (no React re-render per mousemove).
   - 4 switchable card finishes: Special, Gold, Icon, TOTY.
   ──────────────────────────────────────────────────────────────────────────── */

// Iconic tapered FUT shield outline in 540×820 space with generous lower width
// so all 6 attributes sit cleanly inside the metallic bevel at every size.
const SHIELD_PATH =
  "M270 16 " +
  "C338 54 422 70 488 76 " +
  "C506 78 518 92 518 110 " +
  "L514 574 " +
  "C512 674 458 726 352 770 " +
  "C312 786 284 800 270 808 " +
  "C256 800 228 786 188 770 " +
  "C82 726 28 674 26 574 " +
  "L22 110 " +
  "C22 92 34 78 52 76 " +
  "C118 70 202 54 270 16 Z";

const INNER_SHIELD_PATH =
  "M270 30 " +
  "C334 65 412 80 476 86 " +
  "C491 88 502 100 502 116 " +
  "L498 570 " +
  "C496 664 446 712 344 755 " +
  "C306 770 282 783 270 790 " +
  "C258 783 234 770 196 755 " +
  "C94 712 44 664 42 570 " +
  "L38 116 " +
  "C38 100 49 88 64 86 " +
  "C128 80 206 65 270 30 Z";

const pad2 = (n: number) => String(Math.round(n)).padStart(2, "0");

export default function FutCard({
  finish = "special",
  interactive = true,
  className = "",
}: {
  finish?: CardFinishId;
  interactive?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const tiltRef = useRef<HTMLDivElement>(null);
  const t = CARD_FINISHES[finish];

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || e.pointerType === "touch") return;
    const el = tiltRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const rx = ((0.5 - py) * 14).toFixed(1);
    const ry = ((px - 0.5) * 16).toFixed(1);
    el.style.transform = `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(8px)`;
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  };

  const onLeave = () => {
    const el = tiltRef.current;
    if (!el) return;
    el.style.transform = "";
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "35%");
  };

  const vars = {
    "--fut-ink": t.ink,
    "--fut-ink-soft": t.inkSoft,
    "--fut-rule": t.rule,
    "--fut-glow": t.glow,
    "--fut-sheen": t.sheen,
    "--fut-accent": t.accent,
  } as CSSProperties;

  const stats = site.card.stats;
  const leftStats = stats.slice(0, 3);
  const rightStats = stats.slice(3, 6);

  return (
    <div
      ref={tiltRef}
      className={`futcard futcard--${finish} ${interactive ? "futcard--tilt" : ""} ${className}`}
      style={vars}
      role="img"
      aria-label={`${site.identity.name} AIryan FC ${t.label} card, overall ${site.card.ovr}, position ${site.card.position}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {/* Clipped shield shell */}
      <svg className="futcard__svg" viewBox="0 0 540 820" aria-hidden="true">
        <defs>
          <clipPath id={`clip-${uid}`}>
            <path d={SHIELD_PATH} />
          </clipPath>
          <linearGradient id={`bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={t.bgStart} />
            <stop offset="52%" stopColor={t.bgMid} />
            <stop offset="100%" stopColor={t.bgEnd} />
          </linearGradient>
          <linearGradient id={`brd-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={t.borderLight} />
            <stop offset="48%" stopColor={t.accent} />
            <stop offset="100%" stopColor={t.borderDeep} />
          </linearGradient>
          <radialGradient id={`spot-${uid}`} cx="62%" cy="28%" r="58%">
            <stop offset="0%" stopColor={t.accent} stopOpacity={t.lightSurface ? "0.28" : "0.34"} />
            <stop offset="100%" stopColor={t.bgEnd} stopOpacity="0" />
          </radialGradient>
          {/* Subtle architectural diagonal stripe texture */}
          <pattern id={`pat-${uid}`} width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <rect width="1.5" height="28" fill={t.lightSurface ? "#000000" : "#ffffff"} opacity="0.045" />
          </pattern>
        </defs>

        {/* Base metallic fill + subtle geometric texture */}
        <path d={SHIELD_PATH} fill={`url(#bg-${uid})`} />
        <path d={SHIELD_PATH} fill={`url(#pat-${uid})`} />
        <path d={SHIELD_PATH} fill={`url(#spot-${uid})`} />

        {/* Subtle geometric sunburst rays + engraved AI watermark behind portrait */}
        <g clipPath={`url(#clip-${uid})`} opacity={t.lightSurface ? "0.14" : "0.18"}>
          <polygon points="270,180 60,0 180,0" fill={t.borderLight} />
          <polygon points="270,180 360,0 480,0" fill={t.borderLight} />
          <polygon points="270,180 540,120 540,260" fill={t.accent} />
          <polygon points="270,180 0,140 0,280" fill={t.accent} />
        </g>
        <text
          x="295"
          y="355"
          textAnchor="middle"
          fontFamily="'Bebas Neue', sans-serif"
          fontSize="210"
          letterSpacing="8"
          fill={t.lightSurface ? "#000000" : "#ffffff"}
          opacity="0.045"
          clipPath={`url(#clip-${uid})`}
        >
          AI
        </text>

        {/* Outer bevel & fine inner hairline */}
        <path
          d={SHIELD_PATH}
          fill="none"
          stroke={`url(#brd-${uid})`}
          strokeWidth="12"
        />
        <path
          d={INNER_SHIELD_PATH}
          fill="none"
          stroke={t.rule}
          strokeWidth="2"
        />

        {/* Top center crest diamond */}
        <polygon
          points="270,22 282,36 270,50 258,36"
          fill={`url(#brd-${uid})`}
          opacity="0.9"
        />
      </svg>

      {/* Clipped HTML content overlay (uses cqw so it scales razor-sharp) */}
      <div className="futcard__body" style={{ clipPath: `url(#clip-${uid})` }}>
        {/* Top-left rating + position + flag (GitFut proportions) */}
        <div className="futcard__meta">
          <span className="futcard__ovr">{pad2(site.card.ovr)}</span>
          <span className="futcard__pos">{site.card.position}</span>
          <span className="futcard__rule futcard__rule--short" aria-hidden="true" />
          <span className="futcard__flag" aria-label={site.card.nation}>
            <i style={{ background: "#FF9933" }} />
            <i style={{ background: "#FFFFFF" }} />
            <i style={{ background: "#138808" }} />
            <span className="futcard__chakra" aria-hidden="true" />
          </span>
          <span className="futcard__rule futcard__rule--short" aria-hidden="true" />
          {/* Matching mini AIryan FC club crest emblem */}
          <svg className="futcard__mini-crest" viewBox="0 0 64 64" aria-hidden="true">
            <path
              d="M32 1.5 L33.4 4.4 L36.6 4.7 L34.2 6.8 L34.9 10 L32 8.2 L29.1 10 L29.8 6.8 L27.4 4.7 L30.6 4.4 Z"
              fill={t.ink}
            />
            <path
              d="M32 8 L53 15 V32.5 C53 46.2 43.2 54.8 32 59.2 C20.8 54.8 11 46.2 11 32.5 V15 Z"
              fill="rgba(0,0,0,0.16)"
              stroke={t.ink}
              strokeWidth="3.2"
            />
            <text
              x="32"
              y="38.5"
              textAnchor="middle"
              fontFamily="'Bebas Neue', sans-serif"
              fontWeight="800"
              fontSize="20"
              fill={t.ink}
            >
              AI
            </text>
            <path
              d="M25 45 L32 49.5 L39 45"
              fill="none"
              stroke={t.ink}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Feathered real portrait blending seamlessly into the shield */}
        <div className="futcard__photo">
          <PlayerAvatar className="futcard__img" />
        </div>

        {/* Bottom rarity pill */}
        <span className="futcard__tier">{t.tier}</span>

        {/* Player name + hairline rule */}
        <div className="futcard__name">{site.identity.name.toUpperCase()}</div>
        <span className="futcard__rule futcard__rule--wide" aria-hidden="true" />

        {/* 2-column × 3-row classic FUT attributes */}
        <div className="futcard__stats">
          <div className="futcard__col">
            {leftStats.map((s) => (
              <div className="futcard__stat" key={s.key}>
                <b>{pad2(s.value)}</b>
                <span>{s.key}</span>
              </div>
            ))}
          </div>
          <span className="futcard__vrule" aria-hidden="true" />
          <div className="futcard__col">
            {rightStats.map((s) => (
              <div className="futcard__stat" key={s.key}>
                <b>{pad2(s.value)}</b>
                <span>{s.key}</span>
              </div>
            ))}
          </div>
        </div>

        <span className="futcard__rule futcard__rule--tiny" aria-hidden="true" />
        <div className="futcard__club">
          {site.card.club.toUpperCase()} · {site.card.nation.toUpperCase()}
        </div>

        {/* Holographic specular foil sweep riding the pointer */}
        <div className="futcard__glare" aria-hidden="true" />
        {/* Subtle breathing sheen so card feels alive even when idle */}
        <div className="futcard__shimmer" aria-hidden="true" />
      </div>
    </div>
  );
}
