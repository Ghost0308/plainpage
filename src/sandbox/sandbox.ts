import { simplifyText, type SimplificationMode } from "../lib/simplify";
import { DEFAULT_PREFS } from "../lib/storage";
import { renderOverlay } from "../content/overlay";

const EXAMPLES: Record<string, string> = {
  benefits:
    "Pursuant to the aforementioned eligibility guidelines, applicants must submit adequate documentation prior to the deadline in order to obtain assistance. In the event that the applicant is unable to furnish income verification at this point in time, the department may require additional review, and benefits shall not commence until verification is complete.",
  medical:
    "Concomitant administration with NSAIDs is contraindicated in patients with a history of gastrointestinal bleeding; however, if clinicians determine treatment is necessary, patients must notify their pharmacist immediately if adverse reactions occur. Do not modify the dosage without prior consultation.",
  terms:
    "Notwithstanding anything to the contrary hereinafter set forth, you hereby agree to indemnify the company against any liability arising from your utilization of the service. Furthermore, we retain the right to modify or terminate access at the present time without prior notice.",
};

const textarea = document.getElementById("source-text") as HTMLTextAreaElement;
const modeSelect = document.getElementById("sandbox-mode") as HTMLSelectElement;
const outputPanel = document.getElementById("output-panel") as HTMLElement;
const metricsGrid = document.getElementById("metrics-grid") as HTMLDivElement;
const keyPointsEl = document.getElementById("key-points") as HTMLUListElement;
const simplifiedBody = document.getElementById("simplified-body") as HTMLDivElement;
const replacementsEl = document.getElementById("replacements-list") as HTMLUListElement;

function runSimplify() {
  const text = textarea.value.trim();
  if (!text) {
    outputPanel.hidden = true;
    return;
  }

  const mode = modeSelect.value as SimplificationMode;
  const result = simplifyText(text, { mode });
  outputPanel.hidden = false;

  metricsGrid.replaceChildren();
  const cards = [
    {
      label: "Reading level",
      val: `Grade ${result.before.gradeLevel} -> ${result.after.gradeLevel}`,
    },
    {
      label: "Avg sentence length",
      val: `${result.before.avgWordsPerSentence} -> ${result.after.avgWordsPerSentence} words`,
    },
    {
      label: "Phrases simplified",
      val: `${result.replacements.reduce((s, r) => s + r.count, 0)}`,
    },
    {
      label: "Readability",
      val: `${result.before.label} -> ${result.after.label}`,
    },
  ];
  for (const c of cards) {
    const card = document.createElement("div");
    card.className = "metric";
    const pLabel = document.createElement("p");
    pLabel.className = "metric-label";
    pLabel.textContent = c.label;
    const pVal = document.createElement("p");
    pVal.className = "metric-val";
    pVal.textContent = c.val;
    card.append(pLabel, pVal);
    metricsGrid.appendChild(card);
  }

  keyPointsEl.replaceChildren();
  for (const point of result.keyPoints) {
    const li = document.createElement("li");
    li.textContent = point;
    keyPointsEl.appendChild(li);
  }

  simplifiedBody.replaceChildren();
  for (const para of result.paragraphs) {
    const p = document.createElement("p");
    for (const seg of para) {
      if (seg.simplified) {
        const span = document.createElement("span");
        span.className = "hl";
        span.textContent = seg.text;
        if (seg.original) span.title = `Original: ${seg.original}`;
        p.appendChild(span);
      } else {
        p.appendChild(document.createTextNode(seg.text));
      }
    }
    simplifiedBody.appendChild(p);
  }

  replacementsEl.replaceChildren();
  if (result.replacements.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No dense jargon terms detected.";
    replacementsEl.appendChild(li);
  } else {
    for (const rep of result.replacements) {
      const li = document.createElement("li");
      li.textContent = `${rep.from} -> ${rep.to} (${rep.count}x)`;
      replacementsEl.appendChild(li);
    }
  }
}

document.querySelectorAll<HTMLButtonElement>("[data-example]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.example ?? "";
    if (EXAMPLES[key]) {
      textarea.value = EXAMPLES[key];
      runSimplify();
    }
  });
});

document.getElementById("btn-simplify")?.addEventListener("click", runSimplify);
modeSelect.addEventListener("change", runSimplify);

document.getElementById("btn-overlay-demo")?.addEventListener("click", () => {
  const text = textarea.value.trim();
  if (!text) return;
  const mode = modeSelect.value as SimplificationMode;
  const result = simplifyText(text, { mode });
  renderOverlay(result, { ...DEFAULT_PREFS, mode }, "Overlay preview");
});

textarea.value = EXAMPLES.benefits;
runSimplify();
