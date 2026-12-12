import type { SimplificationMode } from "./simplify";

export interface PlainPagePrefs {
  mode: SimplificationMode;
  fontSizePx: number;
  highlightChanges: boolean;
  focusRuler: boolean;
}

export const DEFAULT_PREFS: PlainPagePrefs = {
  mode: "concise",
  fontSizePx: 18,
  highlightChanges: true,
  focusRuler: false,
};

const STORAGE_KEY = "plainpage.prefs";

export const FONT_SIZE_RANGE = { min: 14, max: 26 } as const;

/**
 * Keeps only known, well-typed preferences. Stored values could come from an older
 * version or be hand-edited, and the font size ends up in a style property.
 */
export function sanitizePrefs(raw: unknown): PlainPagePrefs {
  const prefs = { ...DEFAULT_PREFS };
  if (!raw || typeof raw !== "object") return prefs;
  const value = raw as Record<string, unknown>;
  if (value.mode === "gentle" || value.mode === "concise") prefs.mode = value.mode;
  if (typeof value.fontSizePx === "number" && Number.isFinite(value.fontSizePx)) {
    prefs.fontSizePx = Math.round(
      Math.min(FONT_SIZE_RANGE.max, Math.max(FONT_SIZE_RANGE.min, value.fontSizePx)),
    );
  }
  if (typeof value.highlightChanges === "boolean") prefs.highlightChanges = value.highlightChanges;
  if (typeof value.focusRuler === "boolean") prefs.focusRuler = value.focusRuler;
  return prefs;
}

export async function loadPrefs(): Promise<PlainPagePrefs> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    return sanitizePrefs(res[STORAGE_KEY]);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizePrefs(JSON.parse(raw));
  } catch {
    // Ignore storage access errors
  }
  return { ...DEFAULT_PREFS };
}

export async function savePrefs(patch: Partial<PlainPagePrefs>): Promise<PlainPagePrefs> {
  const next = sanitizePrefs({ ...(await loadPrefs()), ...patch });
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    await chrome.storage.local.set({ [STORAGE_KEY]: next });
  } else {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage access errors
    }
  }
  return next;
}
