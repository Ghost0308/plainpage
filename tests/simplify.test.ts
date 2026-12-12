import { describe, expect, it } from "vitest";
import { simplifyText } from "../src/lib/simplify";

describe("plain-language simplifier", () => {
  it("replaces legalistic phrases while preserving capitalization", () => {
    const input =
      "Pursuant to the notice, applicants must utilize this form prior to Monday.";
    const result = simplifyText(input, { mode: "gentle" });

    expect(result.simplifiedText).toBe(
      "Under the notice, applicants must use this form before Monday.",
    );
    expect(result.replacements.length).toBeGreaterThanOrEqual(3);
    expect(result.after.gradeLevel).toBeLessThanOrEqual(result.before.gradeLevel);
  });

  it("splits overly long sentences in concise mode while keeping highlights", () => {
    const input =
      "Applicants must submit additional verification documents before the end of this month, however, individuals without access to digital records may visit the local office.";
    const result = simplifyText(input, { mode: "concise" });

    expect(result.after.sentences).toBeGreaterThan(result.before.sentences);
    const highlighted = result.paragraphs
      .flat()
      .filter((seg) => seg.simplified);
    expect(highlighted.length).toBeGreaterThan(0);
  });

  it("extracts actionable key points", () => {
    const input = [
      "Background history of the program goes back many years.",
      "You must submit your application before June 30 to keep your coverage.",
      "Call the helpline if your address changes.",
    ].join(" ");

    const result = simplifyText(input, { maxKeyPoints: 2 });
    expect(result.keyPoints).toHaveLength(2);
    expect(result.keyPoints.some((p) => p.includes("June 30"))).toBe(true);
  });

  it("renders empty text safely", () => {
    const result = simplifyText("");
    expect(result.simplifiedText).toBe("");
    expect(result.paragraphs).toEqual([]);
    expect(result.keyPoints).toEqual([]);
  });
});
