import { describe, expect, it } from "vitest";
import { judgeValue } from "./valueJudgment";

describe("judgeValue", () => {
  it("returns a strong verdict for a big gain at no cost", () => {
    const result = judgeValue(15, "carryYds", 0, "adjustment");
    expect(result.verdict).toBe("strong");
    expect(result.verdictLabel).toBe("Worth the investment");
  });

  it("returns a worth-it verdict for a big gain at moderate cost", () => {
    const result = judgeValue(15, "carryYds", 30, "adjustment");
    expect(result.verdict).toBe("worth-it");
  });

  it("returns a questionable verdict for a small gain at high cost", () => {
    const result = judgeValue(1, "carryYds", 1600, "shaft");
    expect(result.verdict).toBe("questionable");
  });

  it("scores no-cost changes purely on impact", () => {
    const result = judgeValue(15, "carryYds", 0, "adjustment");
    expect(result.verdict).toBe("strong");
    expect(result.rationale).toContain("no added cost");
  });

  it("caps impact score at the ceiling rather than scoring unboundedly", () => {
    const atCeiling = judgeValue(15, "carryYds", 0, "adjustment");
    const wayOverCeiling = judgeValue(150, "carryYds", 0, "adjustment");
    expect(wayOverCeiling.verdict).toBe(atCeiling.verdict);
  });

  it("phrases dispersion and spin impacts distinctly from carry", () => {
    const dispersion = judgeValue(4, "dispersionYds", 30, "adjustment");
    expect(dispersion.rationale).toContain("tighter dispersion");
    const spin = judgeValue(200, "spinRpm", 70, "ball");
    expect(spin.rationale).toContain("rpm of spin correction");
  });

  it("treats a negative cost as zero rather than boosting the score", () => {
    const negativeCost = judgeValue(5, "carryYds", -100, "adjustment");
    const zeroCost = judgeValue(5, "carryYds", 0, "adjustment");
    expect(negativeCost.verdict).toBe(zeroCost.verdict);
  });
});
