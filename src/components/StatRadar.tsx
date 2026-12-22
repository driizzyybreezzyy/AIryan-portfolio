import { useState } from "react";
import { site } from "../data/site";

/* ─────────────────────────────────────────────────────────────────────────────
   StatRadar — interactive 6-axis hexagonal FIFA attribute radar chart.
   Inspired by MIT-licensed younesfdj/gitfut (StatRadar.tsx).
   Hover, focus, or tap any wedge to highlight that attribute and reveal its
   rating + full meaning tooltip. Pure SVG — zero chart library overhead.
   ──────────────────────────────────────────────────────────────────────────── */

const SIZE = 240;
const C = SIZE / 2;
const R = 74;
const RINGS = [0.25, 0.5, 0.75, 1];

function polar(radius: number, idx: number, total: number) {
  const angle = -Math.PI / 2 + (Math.PI * 2 * idx) / total;
  return {
    x: C + Math.cos(angle) * radius,
    y: C + Math.sin(angle) * radius,
  };
}

function polygonPoints(radii: number[]) {
  return radii
    .map((r, i) => {
      const p = polar(r, i, radii.length);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
}

function sectorPoints(idx: number, total: number, radius: number) {
  const a0 = -Math.PI / 2 + (Math.PI * 2 * (idx - 0.5)) / total;
  const a1 = -Math.PI / 2 + (Math.PI * 2 * (idx + 0.5)) / total;
  const p0 = { x: C + Math.cos(a0) * radius, y: C + Math.sin(a0) * radius };
  const p1 = { x: C + Math.cos(a1) * radius, y: C + Math.sin(a1) * radius };
  return `${C},${C} ${p0.x.toFixed(1)},${p0.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
}

export default function StatRadar({ compact = false }: { compact?: boolean }) {
  const stats = site.card.stats;
  const total = stats.length;
  const [active, setActive] = useState<number | null>(null);

  const dataRadii = stats.map((s) => (Math.max(0, Math.min(99, s.value)) / 100) * R);
  const vertices = dataRadii.map((r, i) => polar(r, i, total));
  const labels = stats.map((s, i) => ({
    stat: s,
    ...polar(R + 25, i, total),
  }));
  const current = active !== null ? stats[active] : null;

  return (
    <div className={compact ? "radar radar--compact" : "radar"}>
      <div className="radar__head">
        <span className="radar__eyebrow label">Attribute Profile</span>
        <span className="radar__readout">
          {current ? (
            <>
              <strong>{current.value}</strong> {current.meaning}
            </>
          ) : (
            "Hover or tap a wedge"
          )}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="radar__svg"
        role="img"
        aria-label={`Hexagonal radar chart showing ${stats.map((s) => `${s.meaning} ${s.value}`).join(", ")}`}
      >
        {/* Concentric hexagonal grid rings */}
        {RINGS.map((f, i) => (
          <polygon
            key={f}
            points={polygonPoints(Array(total).fill(R * f))}
            className={i === RINGS.length - 1 ? "radar__ring radar__ring--outer" : "radar__ring"}
          />
        ))}

        {/* Radial axis spokes */}
        {stats.map((s, i) => {
          const end = polar(R, i, total);
          return (
            <line
              key={s.key}
              x1={C}
              y1={C}
              x2={end.x.toFixed(1)}
              y2={end.y.toFixed(1)}
              className={active === i ? "radar__spoke radar__spoke--on" : "radar__spoke"}
            />
          );
        })}

        {/* Active sector wedge glow */}
        {active !== null && (
          <polygon points={sectorPoints(active, total, R)} className="radar__sector" />
        )}

        {/* Filled stat polygon */}
        <polygon points={polygonPoints(dataRadii)} className="radar__shape" />

        {/* Data vertex dots */}
        {vertices.map((v, i) => (
          <circle
            key={stats[i].key}
            cx={v.x}
            cy={v.y}
            r={active === i ? 5 : 3}
            className={active === i ? "radar__dot radar__dot--on" : "radar__dot"}
          />
        ))}

        {/* Attribute labels */}
        {labels.map(({ stat, x, y }, i) => (
          <g key={stat.key} opacity={active !== null && active !== i ? 0.38 : 1}>
            <text
              x={x}
              y={y - 4}
              textAnchor="middle"
              dominantBaseline="central"
              className={active === i ? "radar__label radar__label--on" : "radar__label"}
            >
              {stat.key}
            </text>
            <text
              x={x}
              y={y + 9}
              textAnchor="middle"
              dominantBaseline="central"
              className="radar__val"
            >
              {stat.value}
            </text>
          </g>
        ))}

        {/* Oversized FIFA-style wedge hit zones */}
        {stats.map((s, i) => (
          <polygon
            key={s.key}
            points={sectorPoints(i, total, R + 36)}
            fill="transparent"
            role="button"
            tabIndex={0}
            aria-label={`${s.meaning}: ${s.value}`}
            style={{ cursor: "pointer", outline: "none" }}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive((cur) => (cur === i ? null : cur))}
            onClick={() => setActive((cur) => (cur === i ? null : i))}
            onFocus={() => setActive(i)}
            onBlur={() => setActive((cur) => (cur === i ? null : cur))}
          />
        ))}
      </svg>
    </div>
  );
}
