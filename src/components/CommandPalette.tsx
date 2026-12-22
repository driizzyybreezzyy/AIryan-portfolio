import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { site } from "../data/site";
import { CARD_FINISHES, CARD_FINISH_ORDER, type CardFinishId } from "../data/cardFinishes";

/* ─────────────────────────────────────────────────────────────────────────────
   CommandPalette — instant ⌘K / Ctrl+K "Matchday Command Bar".
   Inspired by modern flagship developer portfolios (Linear / Vercel / Paco):
   jump to any section, switch card finishes, toggle Floodlight Dark ↔ Matchday
   Light, copy email, open Résumé, or boot the football — zero dependencies.
   ──────────────────────────────────────────────────────────────────────────── */

interface CmdItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords?: string;
  run: () => void;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  };

  const items = useMemo<CmdItem[]>(() => {
    const go = (href: string) => {
      const el = document.querySelector(href);
      if (el) el.scrollIntoView({ behavior: "smooth" });
      else window.location.hash = href;
    };
    const setFinish = (id: CardFinishId) => {
      window.dispatchEvent(new CustomEvent("airyanfc:finish", { detail: id }));
      showToast(`Card finish → ${CARD_FINISHES[id].label}`);
    };
    const toggleTheme = () => {
      const cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = cur === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("airyanfc_theme", next);
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new CustomEvent("airyanfc:theme", { detail: next }));
      showToast(next === "light" ? "Matchday Light mode" : "Floodlight Dark mode");
    };
    const copyEmail = async () => {
      try {
        await navigator.clipboard.writeText(site.identity.email);
        showToast("Email copied to clipboard");
      } catch {
        showToast(site.identity.email);
      }
    };

    const navCmds: CmdItem[] = [
      { id: "nav-top", group: "Navigate", label: "Kickoff (Top)", hint: "Hero", run: () => go("#top") },
      ...site.nav.map((n) => ({
        id: `nav-${n.href}`,
        group: "Navigate",
        label: n.label,
        hint: "Section",
        run: () => go(n.href),
      })),
    ];

    const finishCmds: CmdItem[] = CARD_FINISH_ORDER.map((id) => ({
      id: `finish-${id}`,
      group: "Card Finish",
      label: `${CARD_FINISHES[id].label} Card`,
      hint: CARD_FINISHES[id].tier,
      keywords: "card rarity theme finish fut skin",
      run: () => setFinish(id),
    }));

    const actionCmds: CmdItem[] = [
      {
        id: "act-theme",
        group: "Actions",
        label: "Toggle Dark / Light Theme",
        hint: "Floodlight wipe",
        keywords: "mode theme daylight night",
        run: toggleTheme,
      },
      {
        id: "act-copy-email",
        group: "Actions",
        label: "Copy Email Address",
        hint: site.identity.email,
        keywords: "contact mail copy hire",
        run: copyEmail,
      },
      {
        id: "act-resume",
        group: "Actions",
        label: "Open Résumé PDF",
        hint: "New tab",
        keywords: "cv pdf download",
        run: () => window.open(site.identity.resume, "_blank", "noopener,noreferrer"),
      },
      {
        id: "act-kick",
        group: "Actions",
        label: "Boot the Football",
        hint: "⚽",
        keywords: "ball play easter egg kick",
        run: () => window.dispatchEvent(new CustomEvent("airyanfc:kick")),
      },
      {
        id: "act-github",
        group: "Social",
        label: "GitHub",
        hint: "driizzyybreezzyy",
        run: () => window.open(site.identity.github, "_blank", "noopener,noreferrer"),
      },
      {
        id: "act-linkedin",
        group: "Social",
        label: "LinkedIn",
        hint: "-aryan-bhavsar",
        run: () => window.open(site.identity.linkedin, "_blank", "noopener,noreferrer"),
      },
      {
        id: "act-leetcode",
        group: "Social",
        label: "LeetCode",
        hint: "driizzyybreezzyy",
        run: () => window.open(site.identity.leetcode, "_blank", "noopener,noreferrer"),
      },
    ];

    return [...navCmds, ...finishCmds, ...actionCmds];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.group.toLowerCase().includes(q) ||
        (it.hint || "").toLowerCase().includes(q) ||
        (it.keywords || "").toLowerCase().includes(q)
    );
  }, [items, query]);

  // Global keyboard shortcut (⌘K / Ctrl+K) + custom open event
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("airyanfc:cmd", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("airyanfc:cmd", onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setCursor(0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  const execute = (item: CmdItem) => {
    setOpen(false);
    window.setTimeout(() => item.run(), 20);
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => (filtered.length ? (c + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => (filtered.length ? (c - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === "Enter" && filtered[cursor]) {
      e.preventDefault();
      execute(filtered[cursor]);
    }
  };

  return (
    <>
      {toast &&
        createPortal(
          <div className="cmdtoast" role="status" aria-live="polite">
            <span className="cmdtoast__dot" aria-hidden="true" />
            {toast}
          </div>,
          document.body
        )}

      {open &&
        createPortal(
          <div
            className="cmdpal"
            role="dialog"
            aria-modal="true"
            aria-label="Matchday command palette"
            onClick={() => setOpen(false)}
          >
            <div className="cmdpal__box" onClick={(e) => e.stopPropagation()}>
              <div className="cmdpal__top">
                <span className="cmdpal__icon" aria-hidden="true">⌘</span>
                <input
                  ref={inputRef}
                  type="text"
                  className="cmdpal__input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onInputKey}
                  placeholder="Jump to section, switch card finish, copy email…"
                  aria-label="Search commands"
                />
                <kbd className="cmdpal__esc">ESC</kbd>
              </div>

              <div className="cmdpal__list" role="listbox">
                {filtered.length === 0 ? (
                  <p className="cmdpal__empty">No matches for “{query}”.</p>
                ) : (
                  filtered.map((item, i) => {
                    const showGroup = i === 0 || filtered[i - 1].group !== item.group;
                    const active = i === cursor;
                    return (
                      <div key={item.id}>
                        {showGroup && <div className="cmdpal__group">{item.group}</div>}
                        <button
                          type="button"
                          role="option"
                          aria-selected={active}
                          className={active ? "cmdpal__item cmdpal__item--on" : "cmdpal__item"}
                          onMouseEnter={() => setCursor(i)}
                          onClick={() => execute(item)}
                        >
                          <span>{item.label}</span>
                          {item.hint && <span className="cmdpal__hint">{item.hint}</span>}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="cmdpal__foot">
                <span><kbd>↑↓</kbd> navigate</span>
                <span><kbd>↵</kbd> select</span>
                <span><kbd>⌘K</kbd> toggle</span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
