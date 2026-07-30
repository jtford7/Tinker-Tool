import { describe, expect, it } from "vitest";
import { staticFitEstimate } from "./staticFit";

describe("staticFitEstimate", () => {
  it("returns null when neither measurement is given", () => {
    expect(staticFitEstimate()).toBeNull();
  });

  it("returns null when the golfer is right at the baseline", () => {
    expect(staticFitEstimate(69, 34)).toBeNull();
  });

  it("returns null for a deviation too small to matter", () => {
    // 0.4in above baseline * 0.5 = 0.2in, under the 0.25in materiality threshold
    expect(staticFitEstimate(undefined, 34.4)).toBeNull();
  });

  it("prefers wrist-to-floor over height when both are given", () => {
    const result = staticFitEstimate(69, 38);
    expect(result).not.toBeNull();
    expect(result!.confidence).toBe("medium");
  });

  it("suggests a longer club and more upright lie for an above-baseline wrist-to-floor", () => {
    const result = staticFitEstimate(undefined, 38);
    expect(result!.lengthDeltaIn).toBeGreaterThan(0);
    expect(result!.lieDeltaDeg).toBeGreaterThan(0);
  });

  it("suggests a shorter club and flatter lie for a below-baseline wrist-to-floor", () => {
    const result = staticFitEstimate(undefined, 30);
    expect(result!.lengthDeltaIn).toBeLessThan(0);
    expect(result!.lieDeltaDeg).toBeLessThan(0);
  });

  it("caps the length delta rather than scaling unboundedly for an extreme measurement", () => {
    const result = staticFitEstimate(undefined, 60);
    expect(result!.lengthDeltaIn).toBe(1.5);
  });

  it("falls back to height with lower confidence when wrist-to-floor is unavailable", () => {
    const result = staticFitEstimate(78);
    expect(result).not.toBeNull();
    expect(result!.confidence).toBe("low");
    expect(result!.lengthDeltaIn).toBeGreaterThan(0);
  });
});
