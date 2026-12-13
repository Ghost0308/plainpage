import { beforeEach, describe, expect, it } from "vitest";
import { handleMessage } from "../src/content/messages";
import { DEFAULT_PREFS } from "../src/lib/storage";

const OWN_ID = "plainpage-extension-id";
const deps = { doc: document, loadPrefs: async () => ({ ...DEFAULT_PREFS }) };

const PAGE = `
  <main>
    <h1>Benefit notice</h1>
    <p>Applicants must furnish income verification prior to the deadline in order to obtain assistance.</p>
  </main>`;

beforeEach(() => {
  document.body.innerHTML = PAGE;
  window.getSelection()?.removeAllRanges();
});

const title = () => document.getElementById("plainpage-host")?.shadowRoot?.querySelector(".title")?.textContent;

describe("handleMessage", () => {
  it("ignores messages from anyone else", async () => {
    expect(await handleMessage({ type: "SIMPLIFY_PAGE" }, "some-other-extension", OWN_ID, deps)).toBeNull();
    expect(await handleMessage({ type: "SIMPLIFY_PAGE" }, undefined, OWN_ID, deps)).toBeNull();
    expect(document.getElementById("plainpage-host")).toBeNull();
  });

  it.each([null, "SIMPLIFY_PAGE", { type: "DELETE_EVERYTHING" }, { type: "SIMPLIFY_SELECTION", text: 42 }])(
    "ignores malformed message %j",
    async (msg) => {
      expect(await handleMessage(msg, OWN_ID, OWN_ID, deps)).toBeNull();
    },
  );

  it("simplifies the page and opens the overlay", async () => {
    const res = await handleMessage({ type: "SIMPLIFY_PAGE" }, OWN_ID, OWN_ID, deps);
    expect(res).toMatchObject({ ok: true });
    expect(res && "simplifiedCount" in res && res.simplifiedCount).toBeGreaterThan(0);
    expect(title()).toBe("This page in plain words");
    expect(document.getElementById("plainpage-host")?.shadowRoot?.textContent).toContain("before the deadline");
  });

  it("simplifies the text sent with a context-menu click", async () => {
    await handleMessage({ type: "SIMPLIFY_SELECTION", text: "  Please utilize the form.  " }, OWN_ID, OWN_ID, deps);
    expect(title()).toBe("Your selection in plain words");
    expect(document.getElementById("plainpage-host")?.shadowRoot?.textContent).toContain("Please use the form.");
  });

  it("falls back to the page's own selection, then to the whole page", async () => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector("p") as HTMLParagraphElement);
    window.getSelection()?.addRange(range);
    await handleMessage({ type: "SIMPLIFY_SELECTION" }, OWN_ID, OWN_ID, deps);
    expect(title()).toBe("Your selection in plain words");
    expect(document.getElementById("plainpage-host")?.shadowRoot?.textContent).not.toContain("Benefit notice");

    window.getSelection()?.removeAllRanges();
    await handleMessage({ type: "SIMPLIFY_SELECTION" }, OWN_ID, OWN_ID, deps);
    expect(title()).toBe("This page in plain words");
  });

  it("caps a huge selection", async () => {
    const res = await handleMessage(
      { type: "SIMPLIFY_SELECTION", text: "word ".repeat(10000) },
      OWN_ID,
      OWN_ID,
      deps,
    );
    expect(res && "wordsBefore" in res && res.wordsBefore).toBeLessThanOrEqual(2400);
  });

  it("says so when there is nothing to read", async () => {
    document.body.innerHTML = "";
    expect(await handleMessage({ type: "SIMPLIFY_PAGE" }, OWN_ID, OWN_ID, deps)).toEqual({
      ok: false,
      error: "No readable text found on this page.",
    });
  });

  it("closes the overlay", async () => {
    await handleMessage({ type: "SIMPLIFY_PAGE" }, OWN_ID, OWN_ID, deps);
    expect(await handleMessage({ type: "CLEAR_OVERLAY" }, OWN_ID, OWN_ID, deps)).toEqual({ ok: true, removed: true });
    expect(await handleMessage({ type: "CLEAR_OVERLAY" }, OWN_ID, OWN_ID, deps)).toEqual({ ok: true, removed: false });
  });
});
