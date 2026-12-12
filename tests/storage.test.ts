import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFS, loadPrefs, sanitizePrefs, savePrefs } from "../src/lib/storage";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("sanitizePrefs", () => {
  it("keeps valid values", () => {
    const prefs = { mode: "gentle", fontSizePx: 20, highlightChanges: false, focusRuler: true } as const;
    expect(sanitizePrefs(prefs)).toEqual(prefs);
  });

  it("drops unknown keys and wrong types", () => {
    expect(
      sanitizePrefs({ mode: "loud", fontSizePx: "20px; background:url(x)", highlightChanges: "yes", extra: 1 }),
    ).toEqual(DEFAULT_PREFS);
    expect(sanitizePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(sanitizePrefs("x")).toEqual(DEFAULT_PREFS);
  });

  it("clamps and rounds the font size", () => {
    expect(sanitizePrefs({ fontSizePx: 400 }).fontSizePx).toBe(26);
    expect(sanitizePrefs({ fontSizePx: 2 }).fontSizePx).toBe(14);
    expect(sanitizePrefs({ fontSizePx: 17.6 }).fontSizePx).toBe(18);
    expect(sanitizePrefs({ fontSizePx: Number.NaN }).fontSizePx).toBe(DEFAULT_PREFS.fontSizePx);
  });
});

describe("loadPrefs and savePrefs", () => {
  it("use chrome.storage.local in the extension", async () => {
    const store: Record<string, unknown> = {};
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: async (key: string) => ({ [key]: store[key] }),
          set: async (items: Record<string, unknown>) => Object.assign(store, items),
        },
      },
    });
    expect(await loadPrefs()).toEqual(DEFAULT_PREFS);
    expect(await savePrefs({ mode: "gentle", fontSizePx: 99 })).toMatchObject({ mode: "gentle", fontSizePx: 26 });
    expect(await loadPrefs()).toMatchObject({ mode: "gentle", fontSizePx: 26 });
  });

  it("fall back to localStorage on the sandbox dev server", async () => {
    expect(await loadPrefs()).toEqual(DEFAULT_PREFS);
    await savePrefs({ focusRuler: true });
    expect(await loadPrefs()).toMatchObject({ focusRuler: true });
    localStorage.setItem("plainpage.prefs", "{not json");
    expect(await loadPrefs()).toEqual(DEFAULT_PREFS);
  });
});
