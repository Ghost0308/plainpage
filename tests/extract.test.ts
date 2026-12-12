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
