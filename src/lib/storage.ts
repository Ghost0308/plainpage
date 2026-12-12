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

export async function loadPrefs(): Promise<PlainPagePrefs> {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    return { ...DEFAULT_PREFS, ...(res[STORAGE_KEY] ?? {}) };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    // Ignore storage access errors
  }
  return { ...DEFAULT_PREFS };
}

export async function savePrefs(patch: Partial<PlainPagePrefs>): Promise<PlainPagePrefs> {
  const next = { ...(await loadPrefs()), ...patch };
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
