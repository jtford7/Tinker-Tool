export function calcSmashFactor(ballSpeed: number, clubSpeed: number): number {
  if (!clubSpeed) return 0;
  return Math.round((ballSpeed / clubSpeed) * 1000) / 1000;
}

export function calcSpinLoft(dynamicLoft: number, attackAngle: number): number {
  return Math.round((dynamicLoft - attackAngle) * 10) / 10;
}
