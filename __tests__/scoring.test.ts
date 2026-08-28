import { describe, expect, it } from "vitest";
import { computeScore, riskBandFor } from "@/lib/scoring";
import { QUESTIONS, Answer } from "@/lib/questions";

function allAnswers(value: Answer): Record<string, Answer> {
  return Object.fromEntries(QUESTIONS.map((q) => [q.id, value]));
}

describe("computeScore", () => {
  it("all yes scores 100 and low risk", () => {
    const result = computeScore(allAnswers("yes"));
    expect(result.rawScore).toBe(105);
    expect(result.normalizedScore).toBe(100);
    expect(result.riskBand.band).toBe("low");
    expect(result.topGaps).toHaveLength(0);
  });

  it("all no scores 0 and critical risk", () => {
    const result = computeScore(allAnswers("no"));
    expect(result.rawScore).toBe(0);
    expect(result.normalizedScore).toBe(0);
    expect(result.riskBand.band).toBe("critical");
    expect(result.topGaps).toHaveLength(3);
  });

  it("all partial normalizes correctly", () => {
    const result = computeScore(allAnswers("partial"));
    // 15 * 3 = 45 raw, /105 * 100 = 42.857... rounds to 43
    expect(result.rawScore).toBe(45);
    expect(result.normalizedScore).toBe(43);
  });

  it("throws on missing answers rather than silently scoring a partial submission", () => {
    const partial = allAnswers("yes");
    delete partial["human_override"];
    expect(() => computeScore(partial)).toThrow(/Missing answers/);
  });

  it("ranks 'no' gaps ahead of 'partial' gaps regardless of question order", () => {
    const answers = allAnswers("yes");
    // automated_tests is near the end of QUESTIONS -- if ordering were by
    // array position instead of severity, this would rank after an
    // earlier 'partial' answer incorrectly.
    answers["automated_tests"] = "no";
    answers["human_override"] = "partial";
    const result = computeScore(answers);
    expect(result.topGaps[0].questionId).toBe("automated_tests");
    expect(result.topGaps[0].answer).toBe("no");
  });

  it("every question has a non-empty consequence for the top-gaps callout", () => {
    const result = computeScore(allAnswers("no"));
    for (const gap of result.topGaps) {
      expect(gap.consequence).toBeTruthy();
      expect(gap.consequence.length).toBeGreaterThan(10);
    }
  });
});

describe("riskBandFor", () => {
  it.each([
    [100, "low"],
    [85, "low"],
    [84, "medium"],
    [70, "medium"],
    [69, "high"],
    [50, "high"],
    [49, "critical"],
    [0, "critical"],
  ])("score %i maps to %s", (score, expectedBand) => {
    expect(riskBandFor(score).band).toBe(expectedBand);
  });
});
