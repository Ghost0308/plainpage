import type { SimplifyResult } from "../lib/simplify";
import {
  ZONES,
  changesLine,
  gradePosition,
  levelHeadline,
  readingLine,
  scaleDescription,
} from "../lib/summary";

// PlainPage marks up text the way an editor does: the old phrase struck through,
// the plain one written in after it in blue pencil. The look is a white sheet
// with a pale blue margin rule, set in Atkinson Hyperlegible, a typeface made by
// the Braille Institute for readers with low vision.

/** The reader loads this font into the page itself. tokens.css lists it first. */
export const READER_FONT = "PlainPage Reader";

function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** The before and after reading level on one scale, with the after marker sliding into place. */
export function buildScale(doc: Document, result: SimplifyResult): HTMLElement {
  const wrap = el(doc, "div", "pp-scale");
  wrap.setAttribute("role", "img");
  wrap.setAttribute("aria-label", scaleDescription(result));

  const track = el(doc, "div", "pp-track");
  for (const zone of ZONES) {
    const part = el(doc, "span", "pp-zone");
    part.dataset.zone = zone.label;
    part.style.width = `${zone.to - zone.from}%`;
    track.appendChild(part);
  }
  const from = gradePosition(result.before.gradeLevel);
  const to = gradePosition(result.after.gradeLevel);
  const span = el(doc, "span", "pp-span");
  span.style.left = `${Math.min(from, to)}%`;
  span.style.width = `${Math.abs(from - to)}%`;
  const before = el(doc, "span", "pp-pin before");
  before.style.left = `${from}%`;
  const after = el(doc, "span", "pp-pin after");
  after.style.left = `${to}%`;
  after.style.setProperty("--pp-from", `${from}%`);
  track.append(span, before, after);

  const labels = el(doc, "div", "pp-zone-labels");
  labels.setAttribute("aria-hidden", "true");
  for (const zone of ZONES) {
    const label = el(doc, "span", undefined, zone.label);
    label.style.width = `${zone.to - zone.from}%`;
    labels.appendChild(label);
  }
  // A key for the two markers. The headline above says the same in words.
  const legend = el(doc, "div", "pp-legend");
  legend.setAttribute("aria-hidden", "true");
  legend.append(el(doc, "span", "pp-key-dot before"), "Before", el(doc, "span", "pp-key-dot after"), "Now");
  wrap.append(track, labels, legend);
  return wrap;
}

export interface ResultOptions {
  showChanges: boolean;
  ruler: boolean;
  /** Text size for the reading part, in pixels. */
  fontSizePx: number;
}

/**
 * Builds the whole result: how much easier it got, the main points, the text with
 * its changes marked, and the list of phrases swapped. Page text only ever goes in
 * through textContent.
 */
export function buildResult(doc: Document, result: SimplifyResult, options: ResultOptions): HTMLElement {
  const root = el(doc, "div", `pp-result${options.showChanges ? " show-changes" : ""}`);
  root.style.fontSize = `${options.fontSizePx}px`;

  root.appendChild(el(doc, "p", "pp-headline", levelHeadline(result)));
  root.appendChild(buildScale(doc, result));

  const facts = el(doc, "p", "pp-facts");
  facts.append(el(doc, "strong", undefined, readingLine(result.after)), ` ${changesLine(result)}`);
  root.appendChild(facts);

  if (result.keyPoints.length > 0) {
    const key = el(doc, "section", "pp-key");
    key.setAttribute("aria-label", "Main points");
    key.appendChild(el(doc, "h3", "pp-h", "Main points"));
    const list = el(doc, "ul");
    for (const point of result.keyPoints) list.appendChild(el(doc, "li", undefined, point));
    key.appendChild(list);
    root.appendChild(key);
  }

  const reader = el(doc, "div", `pp-reader${options.ruler ? " ruler" : ""}`);
  for (const para of result.paragraphs) {
    const p = el(doc, "p");
    for (const seg of para) {
      if (seg.simplified && seg.original) {
        p.append(el(doc, "del", undefined, seg.original), el(doc, "ins", undefined, seg.text));
      } else {
        p.append(doc.createTextNode(seg.text));
      }
    }
    reader.appendChild(p);
  }
  root.appendChild(reader);

  if (result.replacements.length > 0) {
    const changes = el(doc, "section", "pp-changes");
    changes.setAttribute("aria-label", "Phrases changed");
    changes.appendChild(el(doc, "h3", "pp-h", "Phrases changed"));
    const list = el(doc, "ul");
    for (const rep of result.replacements) {
      const item = el(doc, "li");
      item.append(el(doc, "del", undefined, rep.from), " to ", el(doc, "ins", undefined, rep.to));
      if (rep.count > 1) item.append(el(doc, "span", "times", ` (${rep.count} times)`));
      list.appendChild(item);
    }
    changes.appendChild(list);
    root.appendChild(changes);
  }

  root.appendChild(
    el(
      doc,
      "p",
      "pp-note",
      "PlainPage swaps set phrases and splits long sentences. It doesn't understand the text, so check anything important against the original.",
    ),
  );
  return root;
}

export function setShowChanges(root: HTMLElement, on: boolean): void {
  root.classList.toggle("show-changes", on);
}

export function setRuler(root: HTMLElement, on: boolean): void {
  root.querySelector(".pp-reader")?.classList.toggle("ruler", on);
}
