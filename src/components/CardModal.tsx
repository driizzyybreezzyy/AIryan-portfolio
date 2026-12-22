import { useEffect, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  CARD_FINISHES,
  CARD_FINISH_ORDER,
  type CardFinishId,
} from "../data/cardFinishes";
import { site } from "../data/site";
import FutCard from "./FutCard";
import StatRadar from "./StatRadar";

/* ─────────────────────────────────────────────────────────────────────────────
   Click-to-inspect FUT card modal.
   Displays the enlarged interactive shield card alongside a live hexagonal
   attribute radar and rarity finish switcher. Closes on Esc or backdrop click.
   ──────────────────────────────────────────────────────────────────────────── */

export default function CardModal({
  open,
  onClose,
  finish = "special",
  onFinishChange,
}: {
  open: boolean;
  onClose: () => void;
  finish?: CardFinishId;
  onFinishChange?: (next: CardFinishId) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  const f = CARD_FINISHES[finish];

  return createPortal(
    <div
      className="cardmodal"
      role="dialog"
      aria-modal="true"
      aria-label="AIryan FC player card inspection"
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        className="cardmodal__close"
        aria-label="Close enlarged card"
        onClick={onClose}
      >
        ×
      </button>

      <div className="cardmodal__layout" onClick={(e) => e.stopPropagation()}>
        <div className="cardmodal__card">
          <FutCard finish={finish} />
        </div>

        <aside className="cardmodal__panel">
          <p className="eyebrow">{f.tier}</p>
          <h3 className="cardmodal__name">{site.identity.name}</h3>
          <p className="cardmodal__role">
            {site.card.position} · {site.identity.role}
          </p>

          <StatRadar compact />

          {onFinishChange && (
            <div className="finish-bar finish-bar--modal" role="group" aria-label="Card finish">
              {CARD_FINISH_ORDER.map((id) => {
                const item = CARD_FINISHES[id];
                const active = id === finish;
                return (
                  <button
                    key={id}
                    type="button"
                    className={active ? "finish-pill finish-pill--on" : "finish-pill"}
                    aria-pressed={active}
                    onClick={() => onFinishChange(id)}
                    style={{ "--pill-dot": item.borderLight } as CSSProperties}
                  >
                    <span className="finish-pill__dot" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}

          <p className="cardmodal__hint">Move pointer to tilt · Click wedge to inspect · Esc to close</p>
        </aside>
      </div>
    </div>,
    document.body
  );
}
