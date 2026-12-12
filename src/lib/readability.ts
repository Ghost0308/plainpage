export interface ReadabilityMetrics {
  words: number;
  sentences: number;
  syllables: number;
  avgWordsPerSentence: number;
  gradeLevel: number;
  readingMinutes: number;
  label: "Easy" | "Standard" | "Dense" | "Very dense";
}

export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const parts = cleaned.split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/);
  return parts.map((s) => s.trim()).filter((s) => s.length > 0);
}

export function extractWords(text: string): string[] {
  const matches = text.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g);
  return matches ? matches : [];
}

export function countSyllables(rawWord: string): number {
  const word = rawWord.toLowerCase().replace(/[^a-z]/g, "");
  if (!word) return 0;
  if (word.length <= 3) return 1;

  // Strip silent trailing 'e', 'es', 'ed' unless preceded by 'l' in '-le'.
  let trimmed = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  trimmed = trimmed.replace(/^y/, "");
  const vowelGroups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, vowelGroups ? vowelGroups.length : 1);
}

export function gradeLabel(gradeLevel: number): ReadabilityMetrics["label"] {
  if (gradeLevel <= 7) return "Easy";
  if (gradeLevel <= 10) return "Standard";
  if (gradeLevel <= 13) return "Dense";
  return "Very dense";
}

/**
 * Compute Flesch-Kincaid Grade Level and supporting readability stats.
 */
export function analyzeReadability(text: string): ReadabilityMetrics {
  const words = extractWords(text);
  const sentences = splitSentences(text);
  const wordCount = words.length;
  const sentenceCount = Math.max(1, sentences.length);

  if (wordCount === 0) {
    return {
      words: 0,
      sentences: 0,
      syllables: 0,
      avgWordsPerSentence: 0,
      gradeLevel: 0,
      readingMinutes: 0,
      label: "Easy",
    };
  }

  let syllables = 0;
  for (const w of words) {
    syllables += countSyllables(w);
  }

  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = syllables / wordCount;
  const rawGrade =
    0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;
  const gradeLevel = Math.max(1, Math.round(rawGrade * 10) / 10);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return {
    words: wordCount,
    sentences: sentences.length,
    syllables,
    avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    gradeLevel,
    readingMinutes,
    label: gradeLabel(gradeLevel),
  };
}
