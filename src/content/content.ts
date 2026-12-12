import { loadPrefs } from "../lib/storage";
import { handleMessage } from "./messages";

// The popup injects this script each time it's used, so register the listener once.
const globalFlag = "__plainpageListenerRegistered";

if (!(globalThis as Record<string, unknown>)[globalFlag]) {
  (globalThis as Record<string, unknown>)[globalFlag] = true;

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    handleMessage(msg, sender.id, chrome.runtime.id, { doc: document, loadPrefs })
      .then((response) => {
        if (response) sendResponse(response);
      })
      .catch(() => sendResponse({ ok: false, error: "PlainPage could not read this page." }));
    return true;
  });
}
