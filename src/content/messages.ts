import { extractReadableText } from "../lib/extract";
import { simplifyText } from "../lib/simplify";
import type { PlainPagePrefs } from "../lib/storage";
import { removeOverlay, renderOverlay } from "./overlay";

export type PlainPageMessage =
  | { type: "SIMPLIFY_PAGE" }
  | { type: "SIMPLIFY_SELECTION"; text?: string }
  | { type: "CLEAR_OVERLAY" };

export type PlainPageResponse =
  | { ok: true; removed: boolean }
  | {
      ok: true;
      wordsBefore: number;
      gradeBefore: number;
      gradeAfter: number;
      simplifiedCount: number;
    }
  | { ok: false; error: string };

// A selection can be the whole page; past this it's cut so the overlay stays usable.
const MAX_SELECTION_CHARS = 12000;

function isMessage(value: unknown): value is PlainPageMessage {
  if (!value || typeof value !== "object") return false;
  const { type, text } = value as { type?: unknown; text?: unknown };
  if (type === "SIMPLIFY_PAGE" || type === "CLEAR_OVERLAY") return true;
  return type === "SIMPLIFY_SELECTION" && (text === undefined || typeof text === "string");
}

/**
 * Handles a message from the popup or the context menu. Anything that isn't one of
 * our own messages from our own extension gets null and is ignored.
 */
export async function handleMessage(
  msg: unknown,
  senderId: string | undefined,
  ownId: string,
  deps: { doc: Document; loadPrefs: () => Promise<PlainPagePrefs> },
): Promise<PlainPageResponse | null> {
  if (senderId !== ownId || !isMessage(msg)) return null;
  const { doc } = deps;

  if (msg.type === "CLEAR_OVERLAY") {
    return { ok: true, removed: removeOverlay(doc) };
  }

  const prefs = await deps.loadPrefs();
  const selected =
    msg.type === "SIMPLIFY_SELECTION"
      ? (msg.text?.trim() || doc.defaultView?.getSelection()?.toString().trim() || "").slice(
          0,
          MAX_SELECTION_CHARS,
        )
      : "";
  const sourceText = selected || extractReadableText(doc);
  if (!sourceText) {
    return { ok: false, error: "No readable text found on this page." };
  }

  const result = simplifyText(sourceText, { mode: prefs.mode });
  renderOverlay(result, prefs, selected ? "Your selection in plain words" : "This page in plain words", doc);
  return {
    ok: true,
    wordsBefore: result.before.words,
    gradeBefore: result.before.gradeLevel,
    gradeAfter: result.after.gradeLevel,
    simplifiedCount: result.replacements.reduce((sum, r) => sum + r.count, 0),
  };
}
