import { describe, expect, it } from "vitest";
import { computeClubStats, flagOutliers } from "./aggregate";
import { newShot } from "./newShot";
import type { ClubEntry, ShotEntry } from "../types/shot";

function shotWith(overrides: Partial<ShotEntry["metrics"]>): ShotEntry {
  const shot = newShot("7i");
  return { ...shot, metrics: { ...shot.metrics, ...overrides } };
}

describe("computeClubStats", () => {
  it("returns null when every shot is excluded or an unfilled placeholder", () => {
    const club: ClubEntry = { id: "c1", club: "7i", shots: [newShot("7i")] };
    expect(computeClubStats(club)).toBeNull();
  });

  it("excludes shots marked excluded, but still counts real un-excluded ones", () => {
    const included = shotWith({ ballSpeed: 120, clubSpeed: 80, carryDistance: 150 });
    const excluded = { ...shotWith({ ballSpeed: 200, clubSpeed: 90, carryDistance: 300 }), excluded: true };
    const club: ClubEntry = { id: "c1", club: "7i", shots: [included, excluded] };
    const stats = computeClubStats(club);
    expect(stats).not.toBeNull();
    expect(stats!.carryDistance.n).toBe(1);
    expect(stats!.carryDistance.median).toBe(150);
  });

  it("computes median/stdDev/n per metric across real shots", () => {
    const shots = [140, 150, 160].map((carry) => shotWith({ ballSpeed: 120, clubSpeed: 80, carryDistance: carry }));
    const club: ClubEntry = { id: "c1", club: "7i", shots };
    const stats = computeClubStats(club);
    expect(stats!.carryDistance.n).toBe(3);
    expect(stats!.carryDistance.median).toBe(150);
    expect(stats!.carryDistance.stdDev).toBeGreaterThan(0);
  });
});

describe("flagOutliers", () => {
  it("flags a clearly anomalous shot in a metric without mutating excluded state", () => {
    const normalShots = [148, 150, 152, 149, 151].map((carry) => shotWith({ ballSpeed: 120, clubSpeed: 80, carryDistance: carry }));
    const wildShot = shotWith({ ballSpeed: 120, clubSpeed: 80, carryDistance: 400 });
    const flagged = flagOutliers([...normalShots, wildShot]);
    const flaggedWild = flagged[flagged.length - 1];
    expect(flaggedWild.outlierFlags).toContain("carryDistance");
    expect(flaggedWild.excluded).toBeUndefined();
  });

  it("flags nothing when shots are all similar", () => {
    const shots = [148, 150, 152, 149, 151].map((carry) => shotWith({ ballSpeed: 120, clubSpeed: 80, carryDistance: carry }));
    const flagged = flagOutliers(shots);
    expect(flagged.every((s) => s.outlierFlags!.length === 0)).toBe(true);
  });
});
