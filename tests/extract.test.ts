import { describe, expect, it } from "vitest";
import { extractReadableText } from "../src/lib/extract";
import { renderOverlay, removeOverlay } from "../src/content/overlay";
import { DEFAULT_PREFS } from "../src/lib/storage";
import { simplifyText } from "../src/lib/simplify";

describe("DOM extraction and Shadow DOM overlay", () => {
  it("extracts main article text and ignores nav, footer, and scripts", () => {
    document.body.innerHTML = `
      <nav><a href="/">Home</a><a href="/about">About the organization</a></nav>
      <main>
        <h1>Housing Support Rules</h1>
        <p>Applicants must furnish income records prior to the deadline in order to obtain assistance.</p>
        <p style="display:none">Hidden secret text that should not appear.</p>
      </main>
      <footer>Copyright notice and legal disclaimer links.</footer>
      <script>console.log("ignore me");</script>
    `;

    const extracted = extractReadableText(document);
    expect(extracted).toContain("Housing Support Rules");
    expect(extracted).toContain("Applicants must furnish income records");
    expect(extracted).not.toContain("About the organization");
    expect(extracted).not.toContain("Hidden secret text");
    expect(extracted).not.toContain("console.log");
  });

  it("mounts and removes a Shadow DOM overlay safely without executing HTML payloads", () => {
    document.body.innerHTML = `<main><p>Normal content.</p></main>`;
    const result = simplifyText("Utilize <img src=x onerror=alert(1)> prior to submission.");
    renderOverlay(result, DEFAULT_PREFS, "Test overlay", document);

    const host = document.getElementById("plainpage-host");
    expect(host).not.toBeNull();
    expect(host?.shadowRoot).not.toBeNull();
    expect(host?.shadowRoot?.querySelector("img")).toBeNull();
    expect(host?.shadowRoot?.textContent).toContain("<img src=x onerror=alert(1)>");

    expect(removeOverlay(document)).toBe(true);
    expect(document.getElementById("plainpage-host")).toBeNull();
  });
});

describe("extractReadableText edge cases", () => {
  it("skips text inside SVG and hidden ancestors", () => {
    document.body.innerHTML = `
      <main>
        <p>This paragraph is long enough to be kept by the extractor.</p>
        <svg><foreignObject><p>Text drawn inside an SVG graphic should be skipped.</p></foreignObject></svg>
        <div hidden><p>This one sits inside a hidden container and should go.</p></div>
        <div aria-hidden="true"><ul><li>Decorative list item that screen readers never hear.</li></ul></div>
      </main>`;
    const text = extractReadableText(document);
    expect(text).toContain("long enough to be kept");
    expect(text).not.toContain("SVG graphic");
    expect(text).not.toContain("hidden container");
    expect(text).not.toContain("Decorative");
  });

  it("uses the browser's visibility check when there is one", () => {
    document.body.innerHTML = `
      <main>
        <p class="shown">A visible paragraph that should be part of the result.</p>
        <p class="collapsed">A menu hidden by a stylesheet rule, not an inline style.</p>
      </main>`;
    const proto = Element.prototype as Element & { checkVisibility?: unknown };
    const original = proto.checkVisibility;
    proto.checkVisibility = function (this: Element) {
      return !this.classList.contains("collapsed");
    };
    try {
      const text = extractReadableText(document);
      expect(text).toContain("visible paragraph");
      expect(text).not.toContain("stylesheet rule");
    } finally {
      proto.checkVisibility = original;
    }
  });

  it("drops duplicates and short fragments, and caps the length", () => {
    document.body.innerHTML = `
      <article>
        <p>Repeated sentence that appears twice on the page.</p>
        <p>Repeated sentence that appears twice on the page.</p>
        <p>Too short.</p>
        <h2>Short</h2>
      </article>`;
    expect(extractReadableText(document)).toBe("Repeated sentence that appears twice on the page.\n\nShort");
    expect(extractReadableText(document, 10)).toHaveLength(10);
  });

  it("falls back to all text when there are no blocks", () => {
    document.body.innerHTML = `<div>Just a loose run of text with no paragraphs.</div>`;
    expect(extractReadableText(document)).toBe("Just a loose run of text with no paragraphs.");
  });
});
