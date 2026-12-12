import { afterEach, describe, expect, it, vi } from "vitest";
import { removeOverlay, renderOverlay } from "../src/content/overlay";
import { simplifyText } from "../src/lib/simplify";
import { DEFAULT_PREFS } from "../src/lib/storage";

const result = simplifyText(
  "Applicants must furnish documentation prior to the deadline. Utilize the portal to commence the application.",
);
const shadow = () => document.getElementById("plainpage-host")?.shadowRoot ?? null;
const button = (label: string) =>
  Array.from(shadow()?.querySelectorAll("button") ?? []).find((b) => b.textContent?.startsWith(label));
const reader = () => shadow()?.querySelector(".reader") as HTMLDivElement;

afterEach(() => {
  removeOverlay(document);
  document.body.innerHTML = "";
});

describe("overlay", () => {
  it("replaces an existing overlay instead of stacking", () => {
    renderOverlay(result, DEFAULT_PREFS, "One", document);
    renderOverlay(result, DEFAULT_PREFS, "Two", document);
    expect(document.querySelectorAll("#plainpage-host")).toHaveLength(1);
    expect(shadow()?.querySelector(".title")?.textContent).toBe("Two");
  });

  it("shows key points, highlights and the original wording on hover", () => {
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    expect(shadow()?.querySelectorAll(".keypoints li").length).toBeGreaterThan(0);
    const marks = shadow()?.querySelectorAll<HTMLElement>("span[data-hl]") ?? [];
    expect(marks.length).toBeGreaterThan(0);
    expect(marks[0]?.title).toMatch(/^Original: /);
    expect(shadow()?.querySelector(".chip")?.textContent).toMatch(/->/);
  });

  it("changes text size within limits", () => {
    renderOverlay(result, { ...DEFAULT_PREFS, fontSizePx: 24 }, "Test", document);
    for (let i = 0; i < 5; i++) button("A+")?.click();
    expect(reader().style.fontSize).toBe("26px");
    for (let i = 0; i < 10; i++) button("A-")?.click();
    expect(reader().style.fontSize).toBe("14px");
  });

  it("toggles highlights and the focus band", () => {
    renderOverlay(result, { ...DEFAULT_PREFS, highlightChanges: true, focusRuler: false }, "Test", document);
    button("Highlights")?.click();
    expect(button("Highlights")?.textContent).toBe("Highlights: Off");
    expect(shadow()?.querySelector("span[data-hl]")?.className).toBe("");
    button("Focus")?.click();
    expect(reader().className).toBe("reader ruler");
    button("Focus")?.click();
    expect(reader().className).toBe("reader");
  });

  it("closes with Escape or the button and drops its key listener", () => {
    const remove = vi.spyOn(document, "removeEventListener");
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(shadow()).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(shadow()).toBeNull();
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));

    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    button("Restore original")?.click();
    expect(shadow()).toBeNull();
    remove.mockRestore();
  });

  it("drops the key listener when closed from the popup too", () => {
    const remove = vi.spyOn(document, "removeEventListener");
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    expect(removeOverlay(document)).toBe(true);
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
    remove.mockRestore();
  });

  it("renders page text as text, never as markup", () => {
    const hostile = simplifyText('Utilize <img src=x onerror="alert(1)"> and <script>alert(2)</script> prior to use.');
    renderOverlay(hostile, DEFAULT_PREFS, "<b>label</b>", document);
    expect(shadow()?.querySelector("img, script, b")).toBeNull();
    expect(shadow()?.textContent).toContain("<script>alert(2)</script>");
    expect(shadow()?.querySelector(".title")?.textContent).toBe("<b>label</b>");
  });
});
