import type { SimplifyResult } from "../lib/simplify";
import { FONT_SIZE_RANGE, type PlainPagePrefs } from "../lib/storage";

const HOST_ID = "plainpage-host";

const OVERLAY_CSS = `
  :host { all: initial; }
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483646;
    background: rgba(15, 23, 42, 0.58);
    backdrop-filter: blur(4px);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 24px 16px;
    overflow-y: auto;
    font-family: "Atkinson Hyperlegible", "Segoe UI", system-ui, -apple-system, sans-serif;
  }
  .sheet {
    width: 100%;
    max-width: 780px;
    background: #fcfaf4;
    color: #16211c;
    border: 2px solid #14533c;
    border-radius: 14px;
    box-shadow: 0 24px 70px -20px rgba(0, 0, 0, 0.55);
    overflow: hidden;
  }
  .topbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 20px;
    background: #e9f2ec;
    border-bottom: 1px solid #c3d7cb;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    background: #14533c;
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #16211c;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .btn {
    border: 1px solid #9ab5a5;
    background: #ffffff;
    color: #16211c;
    border-radius: 8px;
    padding: 6px 10px;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .btn:hover { background: #dcebe2; border-color: #14533c; }
  .btn:focus-visible { outline: 2px solid #14533c; outline-offset: 2px; }
  .btn-close { background: #14533c; color: #ffffff; border-color: #14533c; }
  .btn-close:hover { background: #0d3a29; }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px;
    padding: 14px 20px;
    background: #f5f1e6;
    border-bottom: 1px solid #ddd6c5;
  }
  .metric {
    background: #ffffff;
    border: 1px solid #ddd6c5;
    border-radius: 10px;
    padding: 10px 12px;
  }
  .metric-label {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #46584f;
    margin: 0;
  }
  .metric-val {
    font-size: 17px;
    font-weight: 700;
    color: #14533c;
    margin: 4px 0 0;
  }
  .body {
    padding: 22px 24px 28px;
  }
  .section-title {
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #14533c;
    margin: 0 0 10px;
  }
  .keypoints {
    margin: 0 0 22px;
    padding: 14px 16px 14px 32px;
    background: #edf5ef;
    border-left: 4px solid #14533c;
    border-radius: 0 10px 10px 0;
    line-height: 1.6;
    font-size: 15.5px;
  }
  .keypoints li + li { margin-top: 8px; }
  .reader {
    line-height: 1.78;
    max-width: 65ch;
  }
  .reader p { margin: 0 0 16px; }
  .reader.ruler p:hover {
    background: #f6eed4;
    border-radius: 6px;
    padding: 4px 8px;
    margin-left: -8px;
    margin-right: -8px;
  }
  .hl {
    background: #d7efe0;
    color: #0e3d2b;
    padding: 1px 4px;
    border-radius: 4px;
    border-bottom: 2px solid #2b7a5b;
  }
  .replacements {
    margin-top: 22px;
    padding-top: 16px;
    border-top: 1px solid #ddd6c5;
    font-size: 13px;
    color: #3d4f46;
  }
  .chip-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }
  .chip {
    background: #ffffff;
    border: 1px solid #c3d7cb;
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 12px;
  }
`;

// Teardown for each open overlay, so closing it from the popup also removes the
// page-level Escape listener instead of leaving it behind.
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

export function renderOverlay(
  result: SimplifyResult,
  prefs: PlainPagePrefs,
  sourceLabel: string,
  doc: Document = document,
): void {
  removeOverlay(doc);

  const host = doc.createElement("div");
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: "open" });

  const style = doc.createElement("style");
  style.textContent = OVERLAY_CSS;
  shadow.appendChild(style);

  const backdrop = doc.createElement("div");
  backdrop.className = "backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "PlainPage simplified reader");

  const sheet = doc.createElement("div");
  sheet.className = "sheet";

  // Topbar
  const topbar = doc.createElement("div");
  topbar.className = "topbar";

  const brand = doc.createElement("div");
  brand.className = "brand";
  const badge = doc.createElement("span");
  badge.className = "badge";
  badge.textContent = "PlainPage";
  const title = doc.createElement("h2");
  title.className = "title";
  title.textContent = sourceLabel;
  brand.append(badge, title);

  const controls = doc.createElement("div");
  controls.className = "controls";

  let fontSize = prefs.fontSizePx;
  let highlight = prefs.highlightChanges;
  let ruler = prefs.focusRuler;

  const reader = doc.createElement("div");
  reader.className = `reader${ruler ? " ruler" : ""}`;
  reader.style.fontSize = `${fontSize}px`;

  const btnSmaller = doc.createElement("button");
  btnSmaller.type = "button";
  btnSmaller.className = "btn";
  btnSmaller.textContent = "A-";
  btnSmaller.setAttribute("aria-label", "Decrease text size");
  btnSmaller.addEventListener("click", () => {
    fontSize = Math.max(FONT_SIZE_RANGE.min, fontSize - 2);
    reader.style.fontSize = `${fontSize}px`;
  });

  const btnLarger = doc.createElement("button");
  btnLarger.type = "button";
  btnLarger.className = "btn";
  btnLarger.textContent = "A+";
  btnLarger.setAttribute("aria-label", "Increase text size");
  btnLarger.addEventListener("click", () => {
    fontSize = Math.min(FONT_SIZE_RANGE.max, fontSize + 2);
    reader.style.fontSize = `${fontSize}px`;
  });

  const btnHighlight = doc.createElement("button");
  btnHighlight.type = "button";
  btnHighlight.className = "btn";
  btnHighlight.textContent = highlight ? "Highlights: On" : "Highlights: Off";
  btnHighlight.addEventListener("click", () => {
    highlight = !highlight;
    btnHighlight.textContent = highlight ? "Highlights: On" : "Highlights: Off";
    for (const mark of Array.from(reader.querySelectorAll("span[data-hl]"))) {
      mark.className = highlight ? "hl" : "";
    }
  });

  const btnRuler = doc.createElement("button");
  btnRuler.type = "button";
  btnRuler.className = "btn";
  btnRuler.textContent = ruler ? "Focus: On" : "Focus: Off";
  btnRuler.addEventListener("click", () => {
    ruler = !ruler;
    btnRuler.textContent = ruler ? "Focus: On" : "Focus: Off";
    reader.className = `reader${ruler ? " ruler" : ""}`;
  });

  const btnClose = doc.createElement("button");
  btnClose.type = "button";
  btnClose.className = "btn btn-close";
  btnClose.textContent = "Restore original";

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") removeOverlay(doc);
  };
  btnClose.addEventListener("click", () => removeOverlay(doc));
  doc.addEventListener("keydown", onKeyDown);
  teardowns.set(host, () => doc.removeEventListener("keydown", onKeyDown));

  controls.append(btnSmaller, btnLarger, btnHighlight, btnRuler, btnClose);
  topbar.append(brand, controls);

  // Metrics bar
  const metrics = doc.createElement("div");
  metrics.className = "metrics";
  const metricCards = [
    {
      label: "Reading level",
      val: `Grade ${result.before.gradeLevel} -> ${result.after.gradeLevel}`,
    },
    {
      label: "Avg words / sentence",
      val: `${result.before.avgWordsPerSentence} -> ${result.after.avgWordsPerSentence}`,
    },
    {
      label: "Phrases simplified",
      val: `${result.replacements.reduce((sum, r) => sum + r.count, 0)}`,
    },
    {
      label: "Read time",
      val: `${result.after.readingMinutes} min (${result.after.words} words)`,
    },
  ];
  for (const m of metricCards) {
    const card = doc.createElement("div");
    card.className = "metric";
    const lbl = doc.createElement("p");
    lbl.className = "metric-label";
    lbl.textContent = m.label;
    const val = doc.createElement("p");
    val.className = "metric-val";
    val.textContent = m.val;
    card.append(lbl, val);
    metrics.appendChild(card);
  }

  // Body
  const body = doc.createElement("div");
  body.className = "body";

  if (result.keyPoints.length > 0) {
    const kpHeading = doc.createElement("h3");
    kpHeading.className = "section-title";
    kpHeading.textContent = "Key points";
    const kpList = doc.createElement("ul");
    kpList.className = "keypoints";
    for (const point of result.keyPoints) {
      const li = doc.createElement("li");
      li.textContent = point;
      kpList.appendChild(li);
    }
    body.append(kpHeading, kpList);
  }

  const readerHeading = doc.createElement("h3");
  readerHeading.className = "section-title";
  readerHeading.textContent = "Plain-language version";
  body.appendChild(readerHeading);

  for (const para of result.paragraphs) {
    const p = doc.createElement("p");
    for (const seg of para) {
      if (seg.simplified) {
        const span = doc.createElement("span");
        span.setAttribute("data-hl", "1");
        span.className = highlight ? "hl" : "";
        span.textContent = seg.text;
        if (seg.original) {
          span.title = `Original: ${seg.original}`;
        }
        p.appendChild(span);
      } else {
        p.appendChild(doc.createTextNode(seg.text));
      }
    }
    reader.appendChild(p);
  }
  body.appendChild(reader);

  if (result.replacements.length > 0) {
    const repWrap = doc.createElement("div");
    repWrap.className = "replacements";
    const repLabel = doc.createElement("strong");
    repLabel.textContent = "Terms simplified:";
    const chipList = doc.createElement("div");
    chipList.className = "chip-list";
    for (const rep of result.replacements.slice(0, 12)) {
      const chip = doc.createElement("span");
      chip.className = "chip";
      chip.textContent = `${rep.from} -> ${rep.to} (${rep.count}x)`;
      chipList.appendChild(chip);
    }
    repWrap.append(repLabel, chipList);
    body.appendChild(repWrap);
  }

  sheet.append(topbar, metrics, body);
  backdrop.appendChild(sheet);
  shadow.appendChild(backdrop);
  doc.body.appendChild(host);
  btnClose.focus();
}
