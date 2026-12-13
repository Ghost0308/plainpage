import { afterEach, describe, expect, it, vi } from "vitest";
import { loadReaderFont, removeOverlay, renderOverlay } from "../src/content/overlay";
import { simplifyText } from "../src/lib/simplify";
import { DEFAULT_PREFS } from "../src/lib/storage";

const result = simplifyText(
  "Applicants must furnish documentation prior to the deadline. Utilize the portal to commence the application.",
);
const shadow = () => document.getElementById("plainpage-host")?.shadowRoot ?? null;
const byLabel = (label: string) =>
  Array.from(shadow()?.querySelectorAll("button") ?? []).find(
    (b) => b.getAttribute("aria-label") === label || b.textContent === label,
  ) as HTMLButtonElement | undefined;
const body = () => shadow()?.querySelector(".pp-result") as HTMLDivElement;

afterEach(() => {
  removeOverlay(document);
  document.body.innerHTML = "";
  document.documentElement.style.overflow = "";
});

describe("overlay", () => {
  it("replaces an existing overlay instead of stacking", () => {
    renderOverlay(result, DEFAULT_PREFS, "One", document);
    renderOverlay(result, DEFAULT_PREFS, "Two", document);
    expect(document.querySelectorAll("#plainpage-host")).toHaveLength(1);
    expect(shadow()?.querySelector(".title")?.textContent).toBe("Two");
  });

  it("is a labelled modal dialog that starts on the close button", () => {
    renderOverlay(result, DEFAULT_PREFS, "This page in plain words", document);
    const dialog = shadow()?.querySelector("[role=dialog]");
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(shadow()?.getElementById(dialog?.getAttribute("aria-labelledby") ?? "")?.textContent).toBe(
      "This page in plain words",
    );
    expect(shadow()?.activeElement).toBe(byLabel("Close PlainPage and go back to the page"));
  });

  it("shows the reading level, main points, marked changes and the phrase list", () => {
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    expect(shadow()?.querySelector(".pp-headline")?.textContent).toMatch(/grade/i);
    expect(shadow()?.querySelector(".pp-scale")?.getAttribute("aria-label")).toMatch(/^Reading level before/);
    expect(shadow()?.querySelectorAll(".pp-key li").length).toBeGreaterThan(0);
    const firstChange = shadow()?.querySelector(".pp-reader del");
    expect(firstChange?.textContent).toBe("furnish");
    expect(firstChange?.nextElementSibling?.tagName).toBe("INS");
    expect(shadow()?.querySelector(".pp-changes li")?.textContent).toMatch(/ to /);
  });

  it("changes text size within limits and disables the button at each end", () => {
    renderOverlay(result, { ...DEFAULT_PREFS, fontSizePx: 24 }, "Test", document);
    for (let i = 0; i < 5; i++) byLabel("Larger text")?.click();
    expect(body().style.fontSize).toBe("26px");
    expect(byLabel("Larger text")?.disabled).toBe(true);
    for (let i = 0; i < 10; i++) byLabel("Smaller text")?.click();
    expect(body().style.fontSize).toBe("14px");
    expect(byLabel("Smaller text")?.disabled).toBe(true);
  });

  it("toggles showing changes and the focus line", () => {
    renderOverlay(result, { ...DEFAULT_PREFS, highlightChanges: true, focusRuler: false }, "Test", document);
    const changes = byLabel("Show changes");
    expect(changes?.getAttribute("aria-pressed")).toBe("true");
    expect(body().classList.contains("show-changes")).toBe(true);
    changes?.click();
    expect(changes?.getAttribute("aria-pressed")).toBe("false");
    expect(body().classList.contains("show-changes")).toBe(false);

    const focus = byLabel("Focus line");
    focus?.click();
    expect(shadow()?.querySelector(".pp-reader")?.classList.contains("ruler")).toBe(true);
    focus?.click();
    expect(shadow()?.querySelector(".pp-reader")?.classList.contains("ruler")).toBe(false);
  });

  it("copies the plain text", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    byLabel("Copy text")?.click();
    await vi.waitFor(() => expect(byLabel("Copied")).toBeDefined());
    expect(writeText).toHaveBeenCalledWith(result.simplifiedText);
    expect(shadow()?.querySelector("[role=status]")?.textContent).toBe("Copied the plain text.");
  });

  it("says so when copying isn't allowed", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
      configurable: true,
    });
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    byLabel("Copy text")?.click();
    await vi.waitFor(() => expect(byLabel("Copy failed")).toBeDefined());

    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    byLabel("Copy text")?.click();
    await vi.waitFor(() => expect(byLabel("Copy failed")).toBeDefined());
  });

  it("keeps Tab inside the dialog", () => {
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    const buttons = Array.from(shadow()?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? []);
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    last?.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", cancelable: true }));
    expect(shadow()?.activeElement).toBe(first);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, cancelable: true }));
    expect(shadow()?.activeElement).toBe(last);
    // Tab from the middle is left to the browser.
    buttons[1]?.focus();
    const event = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it("locks page scrolling while open and gives focus back on close", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    document.documentElement.style.overflow = "scroll";
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    expect(document.documentElement.style.overflow).toBe("hidden");
    removeOverlay(document);
    expect(document.documentElement.style.overflow).toBe("scroll");
    expect(document.activeElement).toBe(opener);
  });

  it("closes on a click on the dimmed page, but not after a drag out of the sheet", () => {
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    const backdrop = shadow()?.querySelector(".backdrop") as HTMLElement;
    const sheet = shadow()?.querySelector(".sheet") as HTMLElement;
    sheet.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    backdrop.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(shadow()).not.toBeNull();
    sheet.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(shadow()).not.toBeNull();
    backdrop.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    backdrop.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(shadow()).toBeNull();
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
    byLabel("Close PlainPage and go back to the page")?.click();
    expect(shadow()).toBeNull();
    remove.mockRestore();
  });

  it("drops the key listener when closed from the popup too", () => {
    const remove = vi.spyOn(document, "removeEventListener");
    renderOverlay(result, DEFAULT_PREFS, "Test", document);
    expect(removeOverlay(document)).toBe(true);
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(removeOverlay(document)).toBe(false);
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

describe("loadReaderFont", () => {
  it("adds the reader font once", () => {
    const added: Array<{ family: string }> = [];
    const fonts = {
      add: (face: { family: string }) => added.push(face),
      [Symbol.iterator]: () => added[Symbol.iterator](),
    };
    class FakeFontFace {
      constructor(
        public family: string,
        public source: ArrayBuffer,
      ) {}
    }
    const doc = { defaultView: { FontFace: FakeFontFace }, fonts } as unknown as Document;
    loadReaderFont(doc);
    loadReaderFont(doc);
    expect(added).toHaveLength(1);
    expect(added[0]?.family).toBe("PlainPage Reader");
    expect((added[0] as unknown as FakeFontFace).source.byteLength).toBeGreaterThan(10000);
  });

  it("does nothing where fonts can't be added", () => {
    expect(() => loadReaderFont({ defaultView: null } as unknown as Document)).not.toThrow();
    const broken = {
      defaultView: {
        FontFace: class {
          constructor() {
            throw new Error("bad font");
          }
        },
      },
      fonts: { add: () => {}, [Symbol.iterator]: () => [][Symbol.iterator]() },
    } as unknown as Document;
    expect(() => loadReaderFont(broken)).not.toThrow();
  });
});
