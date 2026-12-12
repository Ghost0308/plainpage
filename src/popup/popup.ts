import { loadPrefs, savePrefs } from "../lib/storage";
import type { SimplificationMode } from "../lib/simplify";

const statusEl = document.getElementById("status") as HTMLParagraphElement;
const modeEl = document.getElementById("mode") as HTMLSelectElement;
const fontSizeEl = document.getElementById("font-size") as HTMLSelectElement;
const highlightEl = document.getElementById("highlight") as HTMLInputElement;
const rulerEl = document.getElementById("ruler") as HTMLInputElement;
const openSandboxEl = document.getElementById("open-sandbox") as HTMLAnchorElement;

function setStatus(msg: string) {
  statusEl.textContent = msg;
}

async function getActiveTabId(): Promise<number | null> {
  if (typeof chrome === "undefined" || !chrome.tabs) return null;
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.id ?? null;
}

async function runOnActiveTab(
  type: "SIMPLIFY_PAGE" | "SIMPLIFY_SELECTION" | "CLEAR_OVERLAY",
) {
  const tabId = await getActiveTabId();
  if (!tabId) {
    setStatus("Open a webpage tab or use the paste sandbox below.");
    return;
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    });
    const res = await chrome.tabs.sendMessage(tabId, { type });
    if (type === "CLEAR_OVERLAY") {
      setStatus(res?.removed ? "Original page restored." : "No overlay is open.");
      return;
    }
    if (res?.ok) {
      setStatus(
        `Simplified (${res.wordsBefore} words, Grade ${res.gradeBefore} -> ${res.gradeAfter}).`,
      );
    } else {
      setStatus(res?.error ?? "Could not extract text from this page.");
    }
  } catch {
    setStatus("Cannot run on browser system pages. Try a normal website or the sandbox.");
  }
}

async function init() {
  const prefs = await loadPrefs();
  modeEl.value = prefs.mode;
  fontSizeEl.value = String(prefs.fontSizePx);
  highlightEl.checked = prefs.highlightChanges;
  rulerEl.checked = prefs.focusRuler;

  if (typeof chrome !== "undefined" && chrome.runtime?.getURL) {
    openSandboxEl.href = chrome.runtime.getURL("sandbox.html");
  }

  modeEl.addEventListener("change", () => {
    savePrefs({ mode: modeEl.value as SimplificationMode });
  });
  fontSizeEl.addEventListener("change", () => {
    savePrefs({ fontSizePx: Number(fontSizeEl.value) });
  });
  highlightEl.addEventListener("change", () => {
    savePrefs({ highlightChanges: highlightEl.checked });
  });
  rulerEl.addEventListener("change", () => {
    savePrefs({ focusRuler: rulerEl.checked });
  });

  document
    .getElementById("btn-page")
    ?.addEventListener("click", () => runOnActiveTab("SIMPLIFY_PAGE"));
  document
    .getElementById("btn-selection")
    ?.addEventListener("click", () => runOnActiveTab("SIMPLIFY_SELECTION"));
  document
    .getElementById("btn-clear")
    ?.addEventListener("click", () => runOnActiveTab("CLEAR_OVERLAY"));
}

init();
