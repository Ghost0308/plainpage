import type { ReadabilityMetrics } from "./readability";
import type { SimplifyResult } from "./simplify";

/** The reading-level scale runs from grade 4 to grade 18. Anything outside sits at an end. */
export const GRADE_SCALE = { min: 4, max: 18 } as const;

export interface Zone {
  label: ReadabilityMetrics["label"];
  /** Where the zone starts and ends on the scale, as percentages. */
  from: number;
  to: number;
}

/** Where a grade sits on the scale, from 0 to 100. */
export function gradePosition(grade: number): number {
  const { min, max } = GRADE_SCALE;
  const clamped = Math.min(max, Math.max(min, grade));
  return Math.round(((clamped - min) / (max - min)) * 1000) / 10;
}

// The same cut-offs as gradeLabel(): up to 7 is easy, up to 10 standard, up to 13 dense.
export const ZONES: Zone[] = [
  { label: "Easy", from: gradePosition(GRADE_SCALE.min), to: gradePosition(7) },
  { label: "Standard", from: gradePosition(7), to: gradePosition(10) },
  { label: "Dense", from: gradePosition(10), to: gradePosition(13) },
  { label: "Very dense", from: gradePosition(13), to: gradePosition(GRADE_SCALE.max) },
];

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}

/** "Grade 14, very dense" */
export function gradeText(metrics: ReadabilityMetrics): string {
  return `Grade ${metrics.gradeLevel}, ${metrics.label.toLowerCase()}`;
}

/** The one-line answer: did it get easier? */
export function levelHeadline(result: SimplifyResult): string {
  const { before, after } = result;
  if (before.words === 0) return "Nothing to simplify";
  const drop = Math.round((before.gradeLevel - after.gradeLevel) * 10) / 10;
  if (drop >= 1) return `Easier to read: grade ${before.gradeLevel} down to ${after.gradeLevel}`;
  if (after.label === "Easy") return `Already easy to read: grade ${after.gradeLevel}`;
  return `About as hard as before: grade ${after.gradeLevel}`;
}

/** "312 words, about 2 minutes to read." */
export function readingLine(metrics: ReadabilityMetrics): string {
  return `${plural(metrics.words, "word")}, about ${plural(metrics.readingMinutes, "minute")} to read.`;
}

/** What PlainPage did, in a sentence. */
export function changesLine(result: SimplifyResult): string {
  const phrases = result.replacements.reduce((sum, r) => sum + r.count, 0);
  const splits = Math.max(0, result.after.sentences - result.before.sentences);
  const parts: string[] = [];
  if (phrases > 0) parts.push(`${plural(phrases, "phrase")} made plainer`);
  if (splits > 0) parts.push(`${plural(splits, "long sentence")} split`);
  if (parts.length === 0) return "No set phrases or long sentences to change.";
  const text = parts.join(" and ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

/** Spoken description of the scale for screen readers. */
export function scaleDescription(result: SimplifyResult): string {
  return `Reading level before: ${gradeText(result.before)}. After: ${gradeText(result.after)}.`;
}
