import { describe, expect, it } from "vitest";
import {
  analyzeReadability,
  countSyllables,
  splitSentences,
} from "../src/lib/readability";

describe("readability analyzer", () => {
  it("counts syllables with silent trailing e handled properly", () => {
    expect(countSyllables("make")).toBe(1);
    expect(countSyllables("simple")).toBe(2);
    expect(countSyllables("information")).toBe(4);
    expect(countSyllables("benefits")).toBe(3);
  });

  it("splits sentences cleanly without breaking on whitespace", () => {
    const parts = splitSentences("First sentence.   Second sentence! Third?");
    expect(parts).toEqual(["First sentence.", "Second sentence!", "Third?"]);
  });

  it("scores dense bureaucratic text higher in grade level than plain text", () => {
    const dense =
      "Pursuant to the aforementioned regulations, applicants must furnish comprehensive documentation prior to commencement of disbursement.";
    const plain =
      "Under these rules, you must send your papers before payments start.";

    const denseScore = analyzeReadability(dense);
    const plainScore = analyzeReadability(plain);

    expect(denseScore.gradeLevel).toBeGreaterThan(plainScore.gradeLevel);
    expect(plainScore.label).toBe("Easy");
  });

  it("handles empty input gracefully", () => {
    const empty = analyzeReadability("   ");
    expect(empty.words).toBe(0);
    expect(empty.gradeLevel).toBe(0);
    expect(empty.readingMinutes).toBe(0);
  });
});
