import { JARGON_RULES } from "./jargon";
import {
  analyzeReadability,
  extractWords,
  splitSentences,
  type ReadabilityMetrics,
} from "./readability";

export type SimplificationMode = "gentle" | "concise";

export interface SimplifyOptions {
  mode?: SimplificationMode;
  maxKeyPoints?: number;
}

export interface ReplacementStat {
  from: string;
  to: string;
  count: number;
}

export interface SimplifySegment {
  text: string;
  simplified: boolean;
  original?: string;
}

export interface SimplifyResult {
  originalText: string;
  simplifiedText: string;
  paragraphs: SimplifySegment[][];
  keyPoints: string[];
  replacements: ReplacementStat[];
  before: ReadabilityMetrics;
  after: ReadabilityMetrics;
}

function matchCase(source: string, target: string): string {
  if (!source) return target;
  if (source === source.toUpperCase() && /[A-Z]/.test(source)) {
    return target.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitLongSentence(sentence: string): string[] {
  const words = extractWords(sentence);
  if (words.length <= 22) return [sentence];

  // Try safe clause boundaries near the middle of long sentences.
  const boundaries = [
    "; ",
    ", however, ",
    ", therefore, ",
    ", whereas ",
    ", although ",
    ", which ",
    ", and ",
    ", but ",
  ];

  for (const sep of boundaries) {
    const idx = sentence.toLowerCase().indexOf(sep);
    if (idx > 25 && idx < sentence.length - 20) {
      const left = sentence.slice(0, idx).trim().replace(/[,;]$/, "");
      let right = sentence.slice(idx + sep.length).trim();
      if (sep === ", which ") {
        right = `This ${right}`;
      } else if (sep === ", and " || sep === ", but ") {
        right = right[0].toUpperCase() + right.slice(1);
      } else {
        right = right[0].toUpperCase() + right.slice(1);
      }
      const leftOut = /[.!?]$/.test(left) ? left : `${left}.`;
      const rightOut = /[.!?]$/.test(right) ? right : `${right}.`;
      return [leftOut, rightOut];
    }
  }

  return [sentence];
}

function simplifyParagraph(
  paragraph: string,
  mode: SimplificationMode,
  tracker: Map<string, ReplacementStat>,
): { text: string; segments: SimplifySegment[] } {
  const normalized = paragraph.replace(/\s+/g, " ").trim();
  if (!normalized) return { text: "", segments: [] };

  const rawSentences = splitSentences(normalized);
  const splitSentencesList: string[] = [];

  for (const sentence of rawSentences) {
    if (mode === "concise") {
      splitSentencesList.push(...splitLongSentence(sentence));
    } else {
      splitSentencesList.push(sentence);
    }
  }

  let working = splitSentencesList.join(" ");

  // Apply longest patterns first (JARGON_RULES is ordered multi-word first).
  for (const rule of JARGON_RULES) {
    const re = new RegExp(`\\b${escapeRegExp(rule.pattern)}\\b`, "gi");
    working = working.replace(re, (matched) => {
      const key = `${rule.pattern}=>${rule.replacement}`;
      const existing = tracker.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        tracker.set(key, {
          from: rule.pattern,
          to: rule.replacement,
          count: 1,
        });
      }
      const replaced = matchCase(matched, rule.replacement);
      return `\uE000${replaced}\uE001${matched}\uE002`;
    });
  }

  const segments: SimplifySegment[] = [];
  const tokenRe = /\uE000([^\uE001]+)\uE001([^\uE002]+)\uE002/g;
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = tokenRe.exec(working)) !== null) {
    if (m.index > lastIndex) {
      segments.push({
        text: working.slice(lastIndex, m.index),
        simplified: false,
      });
    }
    segments.push({
      text: m[1],
      simplified: true,
      original: m[2],
    });
    lastIndex = m.index + m[0].length;
  }

  if (lastIndex < working.length) {
    segments.push({
      text: working.slice(lastIndex),
      simplified: false,
    });
  }

  const cleanText = working.replace(tokenRe, "$1");
  return { text: cleanText, segments };
}

export function extractKeyPoints(simplifiedText: string, maxPoints = 4): string[] {
  const sentences = splitSentences(simplifiedText);
  if (sentences.length === 0) return [];

  const actionWords = /\b(must|need|should|can|if|before|deadline|required|apply|pay|stop|call|check|keep|avoid)\b/i;

  const scored = sentences.map((sentence, index) => {
    const words = extractWords(sentence).length;
    let score = 0;
    if (index === 0) score += 3;
    if (actionWords.test(sentence)) score += 4;
    if (words >= 6 && words <= 24) score += 2;
    if (/\d/.test(sentence)) score += 1;
    return { sentence, index, score };
  });

  return scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, maxPoints)
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence);
}

export function simplifyText(
  rawText: string,
  options: SimplifyOptions = {},
): SimplifyResult {
  const mode = options.mode ?? "concise";
  const maxKeyPoints = options.maxKeyPoints ?? 4;
  const normalized = rawText.replace(/\r\n/g, "\n").trim();

  if (!normalized) {
    const emptyMetrics = analyzeReadability("");
    return {
      originalText: "",
      simplifiedText: "",
      paragraphs: [],
      keyPoints: [],
      replacements: [],
      before: emptyMetrics,
      after: emptyMetrics,
    };
  }

  const rawParagraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const tracker = new Map<string, ReplacementStat>();
  const outParagraphs: string[] = [];
  const segmentParagraphs: SimplifySegment[][] = [];

  for (const para of rawParagraphs) {
    const res = simplifyParagraph(para, mode, tracker);
    if (res.text) {
      outParagraphs.push(res.text);
      segmentParagraphs.push(res.segments);
    }
  }

  const simplifiedText = outParagraphs.join("\n\n");
  const replacements = Array.from(tracker.values()).sort(
    (a, b) => b.count - a.count || a.from.localeCompare(b.from),
  );

  return {
    originalText: normalized,
    simplifiedText,
    paragraphs: segmentParagraphs,
    keyPoints: extractKeyPoints(simplifiedText, maxKeyPoints),
    replacements,
    before: analyzeReadability(normalized),
    after: analyzeReadability(simplifiedText),
  };
}
