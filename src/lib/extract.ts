const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "SVG",
  "NAV",
  "FOOTER",
  "ASIDE",
  "HEADER",
  "FORM",
  "DIALOG",
]);

function isVisibleElement(el: Element): boolean {
  // In a real browser this also catches text hidden by stylesheets (collapsed menus,
  // closed modals, cookie banners), not just inline styles.
  if (typeof el.checkVisibility === "function" && !el.checkVisibility({ checkVisibilityCSS: true })) {
    return false;
  }
  const style = el.getAttribute("style") ?? "";
  if (/display\s*:\s*none|visibility\s*:\s*hidden/i.test(style)) return false;
  if (el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true") {
    return false;
  }
  return true;
}

/**
 * Extract the primary readable text from a DOM Document, prioritizing
 * <main>, <article>, or [role="main"] and excluding navigation chrome.
 */
export function extractReadableText(doc: Document, maxChars = 12000): string {
  const root =
    doc.querySelector("main") ??
    doc.querySelector("article") ??
    doc.querySelector('[role="main"]') ??
    doc.body;

  if (!root) return "";

  const blocks: string[] = [];
  const blockNodes = root.querySelectorAll("h1, h2, h3, p, li");

  for (const node of Array.from(blockNodes)) {
    if (node.closest("#plainpage-host")) continue;
    let current: Element | null = node;
    let skip = false;
    while (current && current !== root) {
      if (SKIP_TAGS.has(current.tagName.toUpperCase()) || !isVisibleElement(current)) {
        skip = true;
        break;
      }
      current = current.parentElement;
    }
    if (skip) continue;

    const text = (node.textContent ?? "").replace(/\s+/g, " ").trim();
    if (text.length < 20 && !/^H[1-3]$/.test(node.tagName)) continue;
    if (text) blocks.push(text);
  }

  if (blocks.length === 0) {
    const fallback = (root.textContent ?? "").replace(/\s+/g, " ").trim();
    return fallback.slice(0, maxChars);
  }

  const deduped = Array.from(new Set(blocks));
  const combined = deduped.join("\n\n");
  return combined.length > maxChars ? combined.slice(0, maxChars) : combined;
}
