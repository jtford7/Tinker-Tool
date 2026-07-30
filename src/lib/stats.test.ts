import { describe, expect, it } from "vitest";
import { isOutlier, median, quartiles, round, stdDev } from "./stats";

describe("median", () => {
  it("returns the middle value for an odd-length array", () => {
    expect(median([3, 1, 2])).toBe(2);
  });

  it("averages the two middle values for an even-length array", () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  it("ignores NaN values", () => {
    expect(median([1, NaN, 3])).toBe(2);
  });

  it("returns NaN for an empty or all-NaN array", () => {
    expect(median([])).toBeNaN();
    expect(median([NaN, NaN])).toBeNaN();
  });
});

describe("stdDev", () => {
  it("returns NaN for fewer than 2 finite values", () => {
    expect(stdDev([5])).toBeNaN();
    expect(stdDev([])).toBeNaN();
  });

  it("computes sample standard deviation", () => {
    // [2, 4, 4, 4, 5, 5, 7, 9] has a well-known sample stdDev of 2.13809...
    expect(stdDev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.1381, 3);
  });

  it("ignores NaN values when computing", () => {
    expect(stdDev([10, 10, NaN])).toBe(0);
  });
});

describe("quartiles", () => {
  it("computes q1/q3 via linear interpolation", () => {
    const { q1, q3 } = quartiles([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(q1).toBeCloseTo(2.75, 5);
    expect(q3).toBeCloseTo(6.25, 5);
  });
});

describe("isOutlier", () => {
  const sample = [10, 11, 12, 13, 14, 12, 11, 13];

  it("flags a value far outside the IQR fence", () => {
    expect(isOutlier(100, sample)).toBe(true);
  });

  it("does not flag a value within the fence", () => {
    expect(isOutlier(12, sample)).toBe(false);
  });

  it("never flags non-finite values", () => {
    expect(isOutlier(NaN, sample)).toBe(false);
  });

  it("never flags anything with fewer than 4 finite comparison values", () => {
    expect(isOutlier(100, [1, 2, 3])).toBe(false);
  });
});

describe("round", () => {
  it("rounds to the given decimal places, defaulting to 1", () => {
    expect(round(1.2345)).toBe(1.2);
    expect(round(1.2345, 2)).toBe(1.23);
    expect(round(1.2345, 0)).toBe(1);
  });
});
