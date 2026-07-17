import headsJson from "./heads.json";
import shaftsJson from "./shafts.json";
import ballsJson from "./balls.json";
import type { BallSpec, HeadSpec, ShaftSpec } from "../types/equipment";

export const HEADS = headsJson as HeadSpec[];
export const SHAFTS = shaftsJson as ShaftSpec[];
export const BALLS = ballsJson as BallSpec[];

export function findHead(id?: string): HeadSpec | undefined {
  return HEADS.find((h) => h.id === id);
}

export function findShaft(id?: string): ShaftSpec | undefined {
  return SHAFTS.find((s) => s.id === id);
}

export function findBall(id?: string): BallSpec | undefined {
  return BALLS.find((b) => b.id === id);
}
