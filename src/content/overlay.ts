import readerFont from "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?inline";
import type { SimplifyResult } from "../lib/simplify";
import { FONT_SIZE_RANGE, type PlainPagePrefs } from "../lib/storage";
import resultCss from "../ui/result.css?raw";
import { READER_FONT, buildResult, setRuler, setShowChanges } from "../ui/result";
import tokensCss from "../ui/tokens.css?raw";

const HOST_ID = "plainpage-host";

const OVERLAY_CSS = `
  :host { all: initial; }
  ${tokensCss}
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483646;
    background: rgba(20, 24, 44, 0.62);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 24px 12px 48px;
    font-family: var(--pp-font);
    animation: pp-fade 160ms ease-out both;
  }
  @keyframes pp-fade { from { opacity: 0; } }
  .sheet {
    position: relative;
    max-width: 820px;
    margin: 0 auto;
    background: var(--pp-paper);
    color: var(--pp-ink);
    border-radius: 10px;
    box-shadow: 0 30px 80px -30px rgba(0, 0, 0, 0.6);
  }
  .bar {
    position: sticky;
    top: -24px;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    padding: 12px 16px;
    background: var(--pp-paper);
    border-bottom: 2px solid var(--pp-ink);
    border-radius: 10px 10px 0 0;
  }
  .mark {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-right: auto;
    font-size: 17px;
    font-weight: 800;
    color: var(--pp-ink);
  }
  .mark svg { width: 20px; height: 20px; }
  .tools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .btn {
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    line-height: 1;
    min-height: 38px;
    padding: 0 12px;
    border-radius: 6px;
    border: 2px solid var(--pp-line);
    background: var(--pp-paper);
    color: var(--pp-ink);
    cursor: pointer;
  }
  .btn:hover { border-color: var(--pp-ink); }
  .btn:disabled { opacity: 0.4; cursor: default; border-color: var(--pp-line); }
  .btn:focus-visible { outline: 3px solid var(--pp-pencil); outline-offset: 2px; }
  .btn[aria-pressed="true"] { background: var(--pp-pencil-soft); border-color: var(--pp-pencil); color: var(--pp-pencil-deep); }
  .size { display: inline-flex; }
  .size .btn { min-width: 40px; padding: 0 8px; }
  .size .btn:first-child { border-radius: 6px 0 0 6px; }
  .size .btn:last-child { border-radius: 0 6px 6px 0; margin-left: -2px; }
  .size .small { font-size: 12px; }
  .size .large { font-size: 18px; }
  .btn-close { background: var(--pp-ink); border-color: var(--pp-ink); color: #ffffff; }
  .btn-close:hover { background: #343846; }
  .content {
    position: relative;
    padding: 26px 22px 32px 40px;
  }
  /* The margin rule down the left of the sheet, like a legal pad. */
  .content::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 22px;
    width: 2px;
    background: var(--pp-margin);
  }
  .title {
    margin: 0 0 6px;
    font-size: 15px;
    font-weight: 700;
    color: var(--pp-ink-soft);
  }
  .status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
  @media (min-width: 640px) {
    .content { padding: 34px 48px 40px 64px; }
    .content::before { left: 36px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .backdrop { animation: none; }
  }
  ${resultCss}
`;

const SVG_NS = "http://www.w3.org/2000/svg";

/** The pencil mark, built with DOM calls so no markup string is ever parsed on the page. */
function pencilIcon(doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const d of ["M3 17l1-4L13.5 3.5a2.1 2.1 0 0 1 3 3L7 16l-4 1z", "M11.5 5.5l3 3"]) {
    const path = doc.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#2f49c4");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linejoin", "round");
    svg.appendChild(path);
  }
  return svg;
}

// Teardown for each open overlay, so closing it from the popup also removes the
// page-level listeners and gives the page its scrolling and focus back.
const teardowns = new WeakMap<Element, () => void>();

export function removeOverlay(doc: Document = document): boolean {
  const existing = doc.getElementById(HOST_ID);
  if (existing) {
    teardowns.get(existing)?.();
    teardowns.delete(existing);
    existing.remove();
    return true;
  }
  return false;
}

/**
 * Adds the reader typeface to the page once. It's built from bytes bundled in the
 * extension, so the page's own Content-Security-Policy can't block it and nothing
 * is fetched from anywhere.
 */
export function loadReaderFont(doc: Document): void {
  const FontFaceCtor = doc.defaultView?.FontFace;
  if (!FontFaceCtor || !doc.fonts) return;
  for (const face of doc.fonts) if (face.family === READER_FONT) return;
  try {
    const base64 = readerFont.slice(readerFont.indexOf(",") + 1);
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    doc.fonts.add(new FontFaceCtor(READER_FONT, bytes.buffer, { weight: "200 800", style: "normal" }));
  } catch {
    // The fallback fonts in the stack still work.
  }
}

function button(doc: Document, label: string, className = "btn"): HTMLButtonElement {
  const btn = doc.createElement("button");
  btn.type = "button";
  btn.className = className;
  btn.textContent = label;
  return btn;
}

async function copyText(doc: Document, text: string): Promise<boolean> {
  try {
    const clipboard = doc.defaultView?.navigator.clipboard;
    if (!clipboard) return false;
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function renderOverlay(
  result: SimplifyResult,
  prefs: PlainPagePrefs,
  sourceLabel: string,
  doc: Document = document,
): void {
  removeOverlay(doc);
  loadReaderFont(doc);
  const returnFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;

  const host = doc.createElement("div");
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: "open" });

  const style = doc.createElement("style");
  style.textContent = OVERLAY_CSS;
  shadow.appendChild(style);

  const backdrop = doc.createElement("div");
  backdrop.className = "backdrop";

  const sheet = doc.createElement("div");
  sheet.className = "sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", "pp-title");

  let fontSize = prefs.fontSizePx;
  let showChanges = prefs.highlightChanges;
  let ruler = prefs.focusRuler;

  const body = buildResult(doc, result, { showChanges, ruler, fontSizePx: fontSize });

  // Toolbar
  const bar = doc.createElement("div");
  bar.className = "bar";
  const mark = doc.createElement("span");
  mark.className = "mark";
  mark.append(pencilIcon(doc), "PlainPage");

  const tools = doc.createElement("div");
  tools.className = "tools";

  const size = doc.createElement("span");
  size.className = "size";
  size.setAttribute("role", "group");
  size.setAttribute("aria-label", "Text size");
  const smaller = button(doc, "A", "btn small");
  smaller.setAttribute("aria-label", "Smaller text");
  const larger = button(doc, "A", "btn large");
  larger.setAttribute("aria-label", "Larger text");
  const applySize = () => {
    body.style.fontSize = `${fontSize}px`;
    smaller.disabled = fontSize <= FONT_SIZE_RANGE.min;
    larger.disabled = fontSize >= FONT_SIZE_RANGE.max;
  };
  smaller.addEventListener("click", () => {
    fontSize = Math.max(FONT_SIZE_RANGE.min, fontSize - 2);
    applySize();
  });
  larger.addEventListener("click", () => {
    fontSize = Math.min(FONT_SIZE_RANGE.max, fontSize + 2);
    applySize();
  });
  size.append(smaller, larger);

  const changes = button(doc, "Show changes");
  changes.setAttribute("aria-pressed", String(showChanges));
  changes.addEventListener("click", () => {
    showChanges = !showChanges;
    changes.setAttribute("aria-pressed", String(showChanges));
    setShowChanges(body, showChanges);
  });

  const focusLine = button(doc, "Focus line");
  focusLine.setAttribute("aria-pressed", String(ruler));
  focusLine.title = "Shade the paragraph under the mouse";
  focusLine.addEventListener("click", () => {
    ruler = !ruler;
    focusLine.setAttribute("aria-pressed", String(ruler));
    setRuler(body, ruler);
  });

  const status = doc.createElement("p");
  status.className = "status";
  status.setAttribute("role", "status");

  const copy = button(doc, "Copy text");
  copy.addEventListener("click", async () => {
    const ok = await copyText(doc, result.simplifiedText);
    copy.textContent = ok ? "Copied" : "Copy failed";
    status.textContent = ok ? "Copied the plain text." : "Couldn't copy. Select the text and copy it instead.";
    doc.defaultView?.setTimeout(() => {
      copy.textContent = "Copy text";
    }, 2000);
  });

  const close = button(doc, "Back to page", "btn btn-close");
  close.setAttribute("aria-label", "Close PlainPage and go back to the page");
  close.addEventListener("click", () => removeOverlay(doc));

  tools.append(size, changes, focusLine, copy, close);
  bar.append(mark, tools);

  const content = doc.createElement("div");
  content.className = "content";
  const title = doc.createElement("h2");
  title.className = "title";
  title.id = "pp-title";
  title.textContent = sourceLabel;
  content.append(title, body, status);

  sheet.append(bar, content);
  backdrop.appendChild(sheet);
  shadow.appendChild(backdrop);

  // Clicking the dimmed page around the sheet closes it, like most dialogs. Both the
  // press and the release have to land there, so a text selection that ends
  // outside the sheet doesn't close it.
  let pressedOnBackdrop = false;
  backdrop.addEventListener("mousedown", (e) => {
    pressedOnBackdrop = e.target === backdrop;
  });
  backdrop.addEventListener("click", (e) => {
    if (pressedOnBackdrop && e.target === backdrop) removeOverlay(doc);
    pressedOnBackdrop = false;
  });

  // Keep Tab inside the dialog, and let Escape close it.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      removeOverlay(doc);
      return;
    }
    if (e.key !== "Tab") return;
    const focusable = Array.from(sheet.querySelectorAll<HTMLButtonElement>("button:not([disabled])"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    const active = shadow.activeElement;
    if (e.shiftKey && (active === first || !sheet.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !sheet.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  };
  doc.addEventListener("keydown", onKeyDown);

  // Stop the page behind from scrolling while the sheet is open.
  const root = doc.documentElement;
  const previousOverflow = root.style.overflow;
  root.style.overflow = "hidden";

  teardowns.set(host, () => {
    doc.removeEventListener("keydown", onKeyDown);
    root.style.overflow = previousOverflow;
    if (returnFocus?.isConnected) returnFocus.focus();
  });

  doc.body.appendChild(host);
  applySize();
  close.focus();
}
