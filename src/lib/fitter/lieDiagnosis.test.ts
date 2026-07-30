import { describe, expect, it } from "vitest";
import { diagnoseDirectionalMiss } from "./lieDiagnosis";
import type { ClubStats, ShotMetrics } from "../../types/shot";

function metric(median: number, stdDev: number, n: number) {
  return { median, stdDev, n };
}

/** Builds a full ClubStats with every field defaulted to n:0 (unmeasured), overriding only what
 *  each test cares about — mirrors how real launch-monitor sources leave fields the format
 *  doesn't carry at n:0/NaN rather than fabricating zeros. */
function statsWith(overrides: Partial<Record<keyof ShotMetrics, ReturnType<typeof metric>>>): ClubStats {
  const empty = metric(0, 0, 0);
  const base = {
    ballSpeed: empty,
    clubSpeed: empty,
    smashFactor: empty,
    launchAngle: empty,
    spinRate: empty,
    spinAxis: empty,
    attackAngle: empty,
    clubPath: empty,
    faceAngle: empty,
    dynamicLoft: empty,
    spinLoft: empty,
    carryDistance: empty,
    totalDistance: empty,
    peakHeight: empty,
    descentAngle: empty,
    curveDistance: empty,
  } as ClubStats;
  return { ...base, ...overrides };
}

describe("diagnoseDirectionalMiss", () => {
  it("reports insufficient-data with fewer than 5 shots", () => {
    const stats = statsWith({ curveDistance: metric(10, 2, 3) });
    expect(diagnoseDirectionalMiss(stats).attribution).toBe("insufficient-data");
  });

  it("reports no-miss when curve is within the noise threshold", () => {
    const stats = statsWith({ curveDistance: metric(2, 1, 8) });
    expect(diagnoseDirectionalMiss(stats).attribution).toBe("no-miss");
  });

  it("attributes to inconsistent swing when face angle stdDev is high", () => {
    const stats = statsWith({
      curveDistance: metric(10, 3, 8),
      faceAngle: metric(3, 4, 8),
    });
    expect(diagnoseDirectionalMiss(stats).attribution).toBe("inconsistent");
  });

  it("attributes to insufficient-data when face angle isn't in the data source", () => {
    const stats = statsWith({ curveDistance: metric(10, 3, 8) });
    expect(diagnoseDirectionalMiss(stats).attribution).toBe("insufficient-data");
  });

  it("attributes to swing-path when path magnitude dominates face angle", () => {
    const stats = statsWith({
      curveDistance: metric(10, 2, 8),
      faceAngle: metric(1, 1, 8),
      clubPath: metric(5, 1, 8),
    });
    expect(diagnoseDirectionalMiss(stats).attribution).toBe("swing-path");
  });

  it("attributes to lie with a repeatable, dominant face-angle bias", () => {
    const stats = statsWith({
      curveDistance: metric(10, 2, 8),
      faceAngle: metric(3, 1, 8),
      clubPath: metric(0.5, 1, 8),
    });
    const result = diagnoseDirectionalMiss(stats);
    expect(result.attribution).toBe("lie");
    // Open face (+) reads as too-flat, which this codebase's convention suggests bending more
    // upright (a positive lieDeltaDeg).
    expect(result.lieDeltaDeg).toBeGreaterThan(0);
  });

  it("suggests flattening lie for a consistently closed face", () => {
    const stats = statsWith({
      curveDistance: metric(-10, 2, 8),
      faceAngle: metric(-3, 1, 8),
      clubPath: metric(-0.5, 1, 8),
    });
    const result = diagnoseDirectionalMiss(stats);
    expect(result.attribution).toBe("lie");
    expect(result.lieDeltaDeg).toBeLessThan(0);
  });

  it("caps the suggested lie delta at 2 degrees even for a large face bias", () => {
    const stats = statsWith({
      curveDistance: metric(20, 2, 8),
      faceAngle: metric(10, 1, 8),
      clubPath: metric(0, 1, 8),
    });
    const result = diagnoseDirectionalMiss(stats);
    expect(result.lieDeltaDeg).toBe(2);
  });
});
