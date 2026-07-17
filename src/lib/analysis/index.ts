import type { Session } from "../../types/shot";
import type { EquipmentSet } from "../../types/equipment";
import type { BagAnalysis, ClubAnalysis, Flag } from "../../types/analysis";
import { categoryOf } from "../../types/club";
import { computeClubStats, flagOutliers } from "../aggregate";
import { analyzeDriver } from "./driver";
import { analyzeIronOrWedge } from "./irons";
import { analyzeGapping, type ClubWithStats } from "./gapping";
import { analyzeBallFit } from "./ball";
import { findBall } from "../../data/equipment";

export function analyzeBag(session: Session, equipment: EquipmentSet): BagAnalysis {
  const currentBag = equipment.current;
  const clubsWithStats: ClubWithStats[] = [];
  const clubAnalyses: ClubAnalysis[] = [];

  for (const entry of session.clubs) {
    const withOutliers = { ...entry, shots: flagOutliers(entry.shots) };
    const stats = computeClubStats(withOutliers);
    if (!stats) continue;
    clubsWithStats.push({ entry, stats });

    const category = categoryOf(entry.club);
    const build = currentBag.builds[entry.club];
    let flags: Flag[] = [];
    if (category === "driver") {
      flags = analyzeDriver(stats, build);
    } else if (category === "iron" || category === "wedge") {
      flags = analyzeIronOrWedge(entry.club, stats);
    } else {
      // woods/hybrids: reuse driver-style launch/spin + smash logic loosely via descent check only
      flags = analyzeIronOrWedge(entry.club, stats);
    }

    const hasRed = flags.some((f) => f.severity === "red");
    const hasYellow = flags.some((f) => f.severity === "yellow");
    const goodStuff = !hasRed && !hasYellow;
    const verdict = hasRed
      ? `Numbers point to a real gap for your ${entry.club} — see flags below.`
      : hasYellow
        ? `${entry.club} is playable but leaving something on the table — a few things worth tightening up.`
        : `${entry.club} numbers check out for your swing — no changes needed.`;

    clubAnalyses.push({ club: entry.club, flags, verdict, goodStuff });
  }

  const bagLevelFlags = analyzeGapping(clubsWithStats, currentBag);

  const driverStats = clubsWithStats.find((c) => categoryOf(c.entry.club) === "driver")?.stats;
  const wedgeStatsList = clubsWithStats
    .filter((c) => categoryOf(c.entry.club) === "wedge")
    .map((c) => c.stats);
  const ball = findBall(currentBag.ballId);
  bagLevelFlags.push(...analyzeBallFit(driverStats, wedgeStatsList, ball));

  const recommendations = buildRecommendations(clubAnalyses, bagLevelFlags);

  return { clubs: clubAnalyses, bagLevelFlags, recommendations };
}

function buildRecommendations(clubAnalyses: ClubAnalysis[], bagLevelFlags: Flag[]) {
  const allFlagged: { club?: string; flag: Flag }[] = [];
  for (const ca of clubAnalyses) {
    for (const f of ca.flags) {
      if (f.severity !== "green") allFlagged.push({ club: ca.club, flag: f });
    }
  }
  for (const f of bagLevelFlags) {
    if (f.severity !== "green") allFlagged.push({ flag: f });
  }

  allFlagged.sort((a, b) => {
    const order = { red: 0, yellow: 1, green: 2 };
    return order[a.flag.severity] - order[b.flag.severity];
  });

  return allFlagged.slice(0, 8).map((item, i) => ({
    priority: i + 1,
    action: item.club
      ? `${item.club}: address ${item.flag.metric.toLowerCase()}`
      : `Bag-wide: address ${item.flag.metric.toLowerCase()}`,
    rationale: item.flag.message,
  }));
}
