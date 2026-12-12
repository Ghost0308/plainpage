import { extractReadableText } from "../lib/extract";
import { simplifyText } from "../lib/simplify";
import { loadPrefs } from "../lib/storage";
import { removeOverlay, renderOverlay } from "./overlay";

type PlainPageMessage =
  | { type: "SIMPLIFY_PAGE" }
  | { type: "SIMPLIFY_SELECTION"; text?: string }
  | { type: "CLEAR_OVERLAY" };

const globalFlag = "__plainpageListenerRegistered";

if (!(globalThis as Record<string, unknown>)[globalFlag]) {
  (globalThis as Record<string, unknown>)[globalFlag] = true;

  chrome.runtime.onMessage.addListener(
    (msg: PlainPageMessage, _sender, sendResponse) => {
      if (msg.type === "CLEAR_OVERLAY") {
        const removed = removeOverlay(document);
        sendResponse({ ok: true, removed });
        return false;
      }

      if (msg.type === "SIMPLIFY_PAGE" || msg.type === "SIMPLIFY_SELECTION") {
        (async () => {
          const prefs = await loadPrefs();
          const selected =
            (msg.type === "SIMPLIFY_SELECTION" ? msg.text?.trim() : "") ||
            window.getSelection()?.toString().trim() ||
            "";
          const sourceText =
            msg.type === "SIMPLIFY_SELECTION" && selected
              ? selected
              : extractReadableText(document);

          if (!sourceText) {
            sendResponse({ ok: false, error: "No readable text found on this page." });
            return;
          }

          const result = simplifyText(sourceText, { mode: prefs.mode });
          const label =
            msg.type === "SIMPLIFY_SELECTION" && selected
              ? "Simplified selection"
              : "Simplified page";
          renderOverlay(result, prefs, label, document);
          sendResponse({
            ok: true,
            wordsBefore: result.before.words,
            gradeBefore: result.before.gradeLevel,
            gradeAfter: result.after.gradeLevel,
            simplifiedCount: result.replacements.reduce((s, r) => s + r.count, 0),
          });
        })();
        return true;
      }

      return false;
    },
  );
}
