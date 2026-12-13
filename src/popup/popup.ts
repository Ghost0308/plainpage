import "@fontsource-variable/atkinson-hyperlegible-next";
import type { SimplificationMode } from "../lib/simplify";
import { loadPrefs, savePrefs } from "../lib/storage";

const statusEl = document.getElementById("status") as HTMLParagraphElement;
const highlightEl = document.getElementById("highlight") as HTMLInputElement;
const rulerEl = document.getElementById("ruler") as HTMLInputElement;
const openSandboxEl = document.getElementById("open-sandbox") as HTMLAnchorElement;
const pageBtn = document.getElementById("btn-page") as HTMLButtonElement;
const selectionBtn = document.getElementById("btn-selection") as HTMLButtonElement;
const clearBtn = document.getElementById("btn-clear") as HTMLButtonElement;
const modeInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="mode"]'));
const sizeInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="size"]'));

function setStatus(msg: string, tone: "" | "done" | "problem" = "") {
  statusEl.textContent = msg;
  statusEl.className = `status${tone ? ` ${tone}` : ""}`;
}

async function getActiveTabId(): Promise<number | null> {
  if (typeof chrome === "undefined" || !chrome.tabs) return null;
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.id ?? null;
}

async function runOnActiveTab(type: "SIMPLIFY_PAGE" | "SIMPLIFY_SELECTION" | "CLEAR_OVERLAY") {
  const tabId = await getActiveTabId();
  if (!tabId) {
    setStatus("Open a web page first, or try it on your own text below.", "problem");
    return;
  }

  pageBtn.disabled = true;
  selectionBtn.disabled = true;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    });
    const res = await chrome.tabs.sendMessage(tabId, { type });
    if (type === "CLEAR_OVERLAY") {
      setStatus(res?.removed ? "Closed. The page is back as it was." : "PlainPage isn't open on this tab.");
      return;
    }
    if (res?.ok) {
      const drop = Math.round((res.gradeBefore - res.gradeAfter) * 10) / 10;
      setStatus(
        drop >= 1
          ? `Done. Reading level went from grade ${res.gradeBefore} to ${res.gradeAfter}.`
          : `Done. It was already close to plain (grade ${res.gradeAfter}).`,
        "done",
      );
    } else {
      setStatus(res?.error ?? "Couldn't find readable text on this page.", "problem");
    }
  } catch {
    setStatus("Chrome doesn't let extensions into its own pages. Try a normal website.", "problem");
  } finally {
    pageBtn.disabled = false;
    selectionBtn.disabled = false;
  }
}

async function init() {
  const prefs = await loadPrefs();
  for (const input of modeInputs) input.checked = input.value === prefs.mode;
  // Sizes outside the four choices (from an older version) fall back to the nearest one.
  const sizes = sizeInputs.map((input) => Number(input.value));
  const nearest = sizes.reduce((best, s) => (Math.abs(s - prefs.fontSizePx) < Math.abs(best - prefs.fontSizePx) ? s : best));
  for (const input of sizeInputs) input.checked = Number(input.value) === nearest;
  highlightEl.checked = prefs.highlightChanges;
  rulerEl.checked = prefs.focusRuler;

  if (typeof chrome !== "undefined" && chrome.runtime?.getURL) {
    openSandboxEl.href = chrome.runtime.getURL("sandbox.html");
  }

  for (const input of modeInputs) {
    input.addEventListener("change", () => {
      if (input.checked) savePrefs({ mode: input.value as SimplificationMode });
    });
  }
  for (const input of sizeInputs) {
    input.addEventListener("change", () => {
      if (input.checked) savePrefs({ fontSizePx: Number(input.value) });
    });
  }
  highlightEl.addEventListener("change", () => {
    savePrefs({ highlightChanges: highlightEl.checked });
  });
  rulerEl.addEventListener("change", () => {
    savePrefs({ focusRuler: rulerEl.checked });
  });

  pageBtn.addEventListener("click", () => runOnActiveTab("SIMPLIFY_PAGE"));
  selectionBtn.addEventListener("click", () => runOnActiveTab("SIMPLIFY_SELECTION"));
  clearBtn.addEventListener("click", () => runOnActiveTab("CLEAR_OVERLAY"));
}

init();
