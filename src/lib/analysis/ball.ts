import type { ClubStats } from "../../types/shot";
import type { Flag } from "../../types/analysis";
import type { BallSpec } from "../../types/equipment";
import { driverSpinWindow } from "./benchmarks";

/** Ball-fit signals: driver spin rate and short-game spin behavior are the two levers that
 *  actually trace back to ball choice — separated here from shaft/head-driven flags. */
export function analyzeBallFit(
  driverStats: ClubStats | undefined,
  wedgeStatsList: ClubStats[],
  ball: BallSpec | undefined,
): Flag[] {
  const flags: Flag[] = [];
  if (!ball) return flags;

  if (driverStats) {
    const [, spinHi] = driverSpinWindow(driverStats.clubSpeed.median);
    const spin = driverStats.spinRate.median;
    if (spin > spinHi && ball.driverSpinTendency === "high") {
      flags.push({
        severity: "yellow",
        category: "ball-fit",
        metric: "Driver Spin — Ball",
        message: `Driver spin (${Math.round(spin)}rpm) is above your target window, and ${ball.brand} ${ball.model} runs on the higher-spin end for driver. Ball choice usually moves driver spin less than shaft/head do for a given swing, but it's a small lever worth testing alongside the shaft fix.`,
      });
    } else if (spin > spinHi) {
      flags.push({
        severity: "yellow",
        category: "ball-fit",
        metric: "Driver Spin — Ball",
        message: `Driver spin is above target, but ${ball.brand} ${ball.model} isn't a high-spin driver ball — this is more likely a shaft or attack-angle issue than a ball issue.`,
      });
    }
  }

  if (wedgeStatsList.length > 0) {
    const avgWedgeSpin =
      wedgeStatsList.reduce((sum, s) => sum + s.spinRate.median, 0) / wedgeStatsList.length;
    if (ball.shortGameSpinTendency === "low") {
      flags.push({
        severity: "yellow",
        category: "ball-fit",
        metric: "Wedge Spin — Ball",
        message: `${ball.brand} ${ball.model} is a lower short-game-spin ball. Ball choice has a bigger effect on wedge/short-game spin than on driver numbers for a given swing — if wedge descent angle or spin looked short elsewhere in this report, test a higher-spin ball before touching wedge loft/bounce.`,
        math: `Average measured wedge spin across the bag: ${Math.round(avgWedgeSpin)}rpm.`,
      });
    }
  }

  return flags;
}
