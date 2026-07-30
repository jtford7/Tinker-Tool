import { describe, expect, it } from "vitest";
import { fittingTargetsFor, suggestedTier } from "./fittingTargets";

describe("suggestedTier", () => {
  it("always suggests slow for the 30+ handicap bracket regardless of gender", () => {
    expect(suggestedTier("male", "30+")).toBe("slow");
    expect(suggestedTier("female", "30+")).toBe("slow");
  });

  it("splits the 16-30 bracket by gender", () => {
    expect(suggestedTier("male", "16-30")).toBe("moderate");
    expect(suggestedTier("female", "16-30")).toBe("slow");
  });

  it("suggests moderate for the 6-15 bracket regardless of gender", () => {
    expect(suggestedTier("male", "6-15")).toBe("moderate");
    expect(suggestedTier("female", "6-15")).toBe("moderate");
  });

  it("splits the 0-5 bracket by gender", () => {
    expect(suggestedTier("male", "0-5")).toBe("tour");
    expect(suggestedTier("female", "0-5")).toBe("fast");
  });
});

describe("fittingTargetsFor", () => {
  it("produces a well-ordered window (lo <= hi) for every field", () => {
    const window = fittingTargetsFor("moderate", "Driver");
    expect(window.ballSpeedLo).toBeLessThanOrEqual(window.ballSpeedHi);
    expect(window.launchLo).toBeLessThanOrEqual(window.launchHi);
    expect(window.spinLo).toBeLessThanOrEqual(window.spinHi);
    expect(window.carryLo).toBeLessThanOrEqual(window.carryHi);
    expect(window.smashLo).toBeLessThanOrEqual(window.smashHi);
    expect(window.descentLo).toBeLessThanOrEqual(window.descentHi);
  });

  it("scales carry distance up with a faster swing-speed tier", () => {
    const slow = fittingTargetsFor("slow", "Driver");
    const tour = fittingTargetsFor("tour", "Driver");
    expect(tour.carryLo).toBeGreaterThan(slow.carryLo);
  });
});
