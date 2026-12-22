/* ─────────────────────────────────────────────────────────────────────────────
   FUT card finish themes — inspired by MIT-licensed younesfdj/gitfut.
   Each finish defines a complete shield palette: gradient surface, metallic
   border bevel, ink colors, aura glow, subtle radial vignette, and tier label.
   ──────────────────────────────────────────────────────────────────────────── */

export type CardFinishId = "special" | "gold" | "icon" | "toty";

export interface CardFinishTheme {
  id: CardFinishId;
  label: string;
  tier: string;
  /** Primary surface gradient stops (top-left → mid → bottom-right). */
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  /** Subtle diagonal foil highlight stop. */
  accent: string;
  /** Outer bevel & hairline border gradient stops. */
  borderLight: string;
  borderDeep: string;
  /** Primary ink for rating, name, stat values. */
  ink: string;
  /** Secondary ink for stat labels & club footer. */
  inkSoft: string;
  /** Hairline separator rule color. */
  rule: string;
  /** Glow color behind the shield (aura & drop-shadow). */
  glow: string;
  /** Subtle top-edge sheen color. */
  sheen: string;
  /** Whether the finish uses dark ink (e.g. classic cream ICON / bright gold). */
  lightSurface?: boolean;
}

export const CARD_FINISHES: Record<CardFinishId, CardFinishTheme> = {
  special: {
    id: "special",
    label: "Special",
    tier: "2026 SPECIAL",
    bgStart: "#163b29",
    bgMid: "#0d1b15",
    bgEnd: "#070e0b",
    accent: "#1fb257",
    borderLight: "#f4d685",
    borderDeep: "#1fb257",
    ink: "#f6f8f4",
    inkSoft: "#b9d4c4",
    rule: "rgba(233, 196, 106, 0.52)",
    glow: "rgba(31, 178, 87, 0.42)",
    sheen: "rgba(233, 196, 106, 0.28)",
  },
  gold: {
    id: "gold",
    label: "Gold",
    tier: "RARE GOLD",
    bgStart: "#f5dc86",
    bgMid: "#cfa13e",
    bgEnd: "#6f4e12",
    accent: "#fff1be",
    borderLight: "#fff3c4",
    borderDeep: "#8a6214",
    ink: "#231a05",
    inkSoft: "#42300b",
    rule: "rgba(35, 26, 5, 0.34)",
    glow: "rgba(233, 196, 106, 0.52)",
    sheen: "rgba(255, 250, 224, 0.48)",
    lightSurface: true,
  },
  icon: {
    id: "icon",
    label: "Icon",
    tier: "PRIME ICON",
    bgStart: "#fbf6e9",
    bgMid: "#e3d4ad",
    bgEnd: "#a98c4d",
    accent: "#ffffff",
    borderLight: "#fffdf6",
    borderDeep: "#9b7d39",
    ink: "#2f2511",
    inkSoft: "#5b4822",
    rule: "rgba(74, 57, 22, 0.28)",
    glow: "rgba(243, 213, 128, 0.5)",
    sheen: "rgba(255, 255, 255, 0.55)",
    lightSurface: true,
  },
  toty: {
    id: "toty",
    label: "TOTY",
    tier: "TEAM OF THE YEAR",
    bgStart: "#183978",
    bgMid: "#0c1c45",
    bgEnd: "#050b1f",
    accent: "#5594ff",
    borderLight: "#f6d77d",
    borderDeep: "#3f7bf0",
    ink: "#f4d77b",
    inkSoft: "#c7dafc",
    rule: "rgba(244, 215, 123, 0.48)",
    glow: "rgba(74, 134, 255, 0.5)",
    sheen: "rgba(134, 184, 255, 0.34)",
  },
};

export const CARD_FINISH_ORDER: CardFinishId[] = ["special", "gold", "icon", "toty"];

export const FINISH_STORAGE_KEY = "airyanfc_card_finish";

export function loadSavedFinish(): CardFinishId {
  try {
    const raw = localStorage.getItem(FINISH_STORAGE_KEY) as CardFinishId | null;
    if (raw && raw in CARD_FINISHES) return raw;
  } catch {
    /* ignore */
  }
  return "special";
}
