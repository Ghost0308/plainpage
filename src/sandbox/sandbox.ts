import "@fontsource-variable/atkinson-hyperlegible-next";
import { renderOverlay } from "../content/overlay";
import { simplifyText, type SimplificationMode } from "../lib/simplify";
import { loadPrefs } from "../lib/storage";
import { buildResult, setShowChanges } from "../ui/result";

const EXAMPLES: Record<string, string> = {
  benefits:
    "Pursuant to the aforementioned eligibility guidelines, applicants must submit adequate documentation prior to the deadline in order to obtain assistance. In the event that the applicant is unable to furnish income verification at this point in time, the department may require additional review, and benefits shall not commence until verification is complete.",
  medical:
    "Concomitant administration with NSAIDs is contraindicated in patients with a history of gastrointestinal bleeding; however, if clinicians determine treatment is necessary, patients must notify their pharmacist immediately if adverse reactions occur. Do not modify the dosage without prior consultation.",
  terms:
    "Notwithstanding anything to the contrary hereinafter set forth, you hereby agree to indemnify the company against any liability arising from your utilization of the service. Furthermore, we retain the right to modify or terminate access at the present time without prior notice.",
};

const textarea = document.getElementById("source-text") as HTMLTextAreaElement;
const resultEl = document.getElementById("result") as HTMLDivElement;
const statusEl = document.getElementById("status") as HTMLParagraphElement;
const changesBtn = document.getElementById("btn-changes") as HTMLButtonElement;
const copyBtn = document.getElementById("btn-copy") as HTMLButtonElement;
const modeInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="mode"]'));

let showChanges = true;
let fontSizePx = 18;
let latest = "";

function mode(): SimplificationMode {
  return (modeInputs.find((input) => input.checked)?.value as SimplificationMode) ?? "concise";
}

function render() {
  const text = textarea.value.trim();
  if (!text) {
    latest = "";
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Paste some text on the left and the plain version shows up here as you type.";
    resultEl.replaceChildren(empty);
    return;
  }
  const result = simplifyText(text, { mode: mode() });
  latest = result.simplifiedText;
  resultEl.replaceChildren(buildResult(document, result, { showChanges, ruler: false, fontSizePx }));
}

// Re-render shortly after typing stops, so a long paste doesn't redo the work on every key.
let timer: number | undefined;
textarea.addEventListener("input", () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(render, 180);
});
for (const input of modeInputs) input.addEventListener("change", render);

document.querySelectorAll<HTMLButtonElement>("[data-example]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const example = EXAMPLES[btn.dataset.example ?? ""];
    if (!example) return;
    textarea.value = example;
    render();
  });
});

document.getElementById("btn-clear-text")?.addEventListener("click", () => {
  textarea.value = "";
  render();
  textarea.focus();
});

changesBtn.addEventListener("click", () => {
  showChanges = !showChanges;
  changesBtn.setAttribute("aria-pressed", String(showChanges));
  const root = resultEl.querySelector<HTMLElement>(".pp-result");
  if (root) setShowChanges(root, showChanges);
});

copyBtn.addEventListener("click", async () => {
  if (!latest) return;
  let ok = true;
  try {
    await navigator.clipboard.writeText(latest);
  } catch {
    ok = false;
  }
  copyBtn.textContent = ok ? "Copied" : "Copy failed";
  statusEl.textContent = ok ? "Copied the plain text." : "Couldn't copy. Select the text and copy it instead.";
  window.setTimeout(() => {
    copyBtn.textContent = "Copy text";
  }, 2000);
});

document.getElementById("btn-overlay-demo")?.addEventListener("click", async () => {
  const text = textarea.value.trim();
  if (!text) return;
  const prefs = await loadPrefs();
  const result = simplifyText(text, { mode: mode() });
  renderOverlay(result, { ...prefs, mode: mode(), highlightChanges: showChanges }, "Preview: your text in plain words");
});

async function init() {
  const prefs = await loadPrefs();
  showChanges = prefs.highlightChanges;
  fontSizePx = prefs.fontSizePx;
  changesBtn.setAttribute("aria-pressed", String(showChanges));
  for (const input of modeInputs) input.checked = input.value === prefs.mode;
  textarea.value = EXAMPLES.benefits ?? "";
  render();
}

init();
