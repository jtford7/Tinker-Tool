import { describe, expect, it } from "vitest";
import { calcSmashFactor, calcSpinLoft } from "./derive";

describe("calcSmashFactor", () => {
  it("computes ballSpeed / clubSpeed rounded to 3 decimals", () => {
    expect(calcSmashFactor(150, 100)).toBe(1.5);
    expect(calcSmashFactor(146, 100)).toBe(1.46);
  });

  it("returns 0 when clubSpeed is 0 (avoids divide-by-zero)", () => {
    expect(calcSmashFactor(150, 0)).toBe(0);
  });
});

describe("calcSpinLoft", () => {
  it("computes dynamicLoft - attackAngle rounded to 1 decimal", () => {
    expect(calcSpinLoft(20, -3)).toBe(23);
    expect(calcSpinLoft(18.55, -2.1)).toBe(20.7);
  });
});
