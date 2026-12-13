import { describe, expect, it } from "vitest";
import { analyzeReadability } from "../src/lib/readability";
import { simplifyText, type SimplifyResult } from "../src/lib/simplify";
import {
  GRADE_SCALE,
  ZONES,
  changesLine,
  gradePosition,
  gradeText,
  levelHeadline,
  readingLine,
  scaleDescription,
} from "../src/lib/summary";

function withGrades(before: number, after: number, afterLabel = analyzeReadability("x").label): SimplifyResult {
  const base = simplifyText("Applicants must furnish documentation prior to the deadline.");
  return {
    ...base,
    before: { ...base.before, gradeLevel: before },
    after: { ...base.after, gradeLevel: after, label: afterLabel },
  };
}

describe("gradePosition", () => {
  it("maps grades onto the scale and clamps the ends", () => {
    expect(gradePosition(GRADE_SCALE.min)).toBe(0);
    expect(gradePosition(GRADE_SCALE.max)).toBe(100);
    expect(gradePosition(11)).toBe(50);
    expect(gradePosition(1)).toBe(0);
    expect(gradePosition(30)).toBe(100);
  });
});

describe("ZONES", () => {
  it("covers the whole scale with no gaps", () => {
    expect(ZONES[0]?.from).toBe(0);
    expect(ZONES.at(-1)?.to).toBe(100);
    for (let i = 1; i < ZONES.length; i++) expect(ZONES[i]?.from).toBe(ZONES[i - 1]?.to);
  });
});

describe("levelHeadline", () => {
  it("says how far the level dropped", () => {
    expect(levelHeadline(withGrades(14.2, 8.1))).toBe("Easier to read: grade 14.2 down to 8.1");
  });

  it("says when the text was already easy", () => {
    expect(levelHeadline(withGrades(6.5, 6.2, "Easy"))).toBe("Already easy to read: grade 6.2");
  });

  it("says when not much changed", () => {
    expect(levelHeadline(withGrades(12, 11.6, "Dense"))).toBe("About as hard as before: grade 11.6");
  });

  it("handles empty text", () => {
    expect(levelHeadline(simplifyText(""))).toBe("Nothing to simplify");
  });
});

describe("readingLine", () => {
  it("counts words and minutes", () => {
    expect(readingLine({ ...analyzeReadability("One two three."), readingMinutes: 1 })).toBe(
      "3 words, about 1 minute to read.",
    );
    expect(readingLine({ ...analyzeReadability("One."), words: 1, readingMinutes: 2 })).toBe(
      "1 word, about 2 minutes to read.",
    );
    expect(readingLine({ ...analyzeReadability("One."), words: 1250, readingMinutes: 7 })).toBe(
      "1,250 words, about 7 minutes to read.",
    );
  });
});

describe("changesLine", () => {
  it("counts phrases and split sentences", () => {
    const long =
      "Applicants must furnish documentation prior to the deadline in order to obtain assistance from the department, and the department will review every application within thirty days of receiving it.";
    const res = simplifyText(long, { mode: "concise" });
    const phrases = res.replacements.reduce((sum, r) => sum + r.count, 0);
    expect(phrases).toBeGreaterThan(1);
    expect(changesLine(res)).toBe(`${phrases} phrases made plainer and 1 long sentence split.`);
    expect(changesLine(simplifyText("Utilize it.", { mode: "gentle" }))).toBe("1 phrase made plainer.");
  });

  it("mentions split sentences on their own", () => {
    const res = simplifyText("Short one.");
    expect(changesLine({ ...res, after: { ...res.after, sentences: res.before.sentences + 2 } })).toBe(
      "2 long sentences split.",
    );
  });

  it("says when there was nothing to change", () => {
    expect(changesLine(simplifyText("The cat sat on the mat."))).toBe("No set phrases or long sentences to change.");
  });
});

describe("gradeText and scaleDescription", () => {
  it("describe the levels in words", () => {
    const res = withGrades(14, 8, "Standard");
    expect(gradeText(res.after)).toBe("Grade 8, standard");
    expect(scaleDescription(res)).toMatch(/^Reading level before: Grade 14, .+\. After: Grade 8, standard\.$/);
  });
});
