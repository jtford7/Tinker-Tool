import type { ClubStats } from "../../types/shot";
import type { Flag } from "../../types/analysis";
import type { ClubBuild } from "../../types/equipment";
import { findShaft } from "../../data/equipment";
import { driverLaunchWindow, driverSpinWindow, suggestedDriverShaftWeight } from "./benchmarks";
import { round } from "../stats";

export function analyzeDriver(stats: ClubStats, build?: ClubBuild): Flag[] {
  const flags: Flag[] = [];
  const clubSpeed = stats.clubSpeed.median;
  const ballSpeed = stats.ballSpeed.median;
  const smash = stats.smashFactor.median;
  const launch = stats.launchAngle.median;
  const spin = stats.spinRate.median;
  const spinLoft = stats.spinLoft.median;
  const attackAngle = stats.attackAngle.median;
  const spinAxis = stats.spinAxis.median;
  const curve = stats.curveDistance.median;
  const faceAngle = stats.faceAngle.median;
  const path = stats.clubPath.median;

  // 1. Launch/spin optimization window, scaled by club speed.
  const [launchLo, launchHi] = driverLaunchWindow(clubSpeed);
  const [spinLo, spinHi] = driverSpinWindow(clubSpeed);
  const launchOk = launch >= launchLo && launch <= launchHi;
  const spinOk = spin >= spinLo && spin <= spinHi;
  if (!launchOk || !spinOk) {
    flags.push({
      severity: "yellow",
      category: "launch-spin",
      metric: "Launch/Spin",
      message: `At ${round(clubSpeed)}mph club speed, the scaled optimization zone is roughly ${launchLo}-${launchHi}° launch / ${spinLo}-${spinHi}rpm for max carry+roll. You're launching ${round(launch)}° at ${Math.round(spin)}rpm — ${!launchOk ? "launch" : ""}${!launchOk && !spinOk ? " and " : ""}${!spinOk ? "spin" : ""} outside that window.`,
      math: `Window scaled from the ~95mph→13-16°/2200-2700rpm TrackMan anchor, interpolated to your ${round(clubSpeed)}mph.`,
    });
  } else {
    flags.push({
      severity: "green",
      category: "launch-spin",
      metric: "Launch/Spin",
      message: `Launch (${round(launch)}°) and spin (${Math.round(spin)}rpm) both sit inside the ${launchLo}-${launchHi}°/${spinLo}-${spinHi}rpm window for your ${round(clubSpeed)}mph club speed.`,
    });
  }

  // 2. Smash factor efficiency.
  const idealSmash = 1.49;
  if (smash < 1.45) {
    const potentialBallSpeed = clubSpeed * idealSmash;
    const ballSpeedGap = potentialBallSpeed - ballSpeed;
    // rough driver rule-of-thumb: ~2 carry yards per 1mph of ball speed
    const yardLoss = round(ballSpeedGap * 2);
    flags.push({
      severity: smash < 1.4 ? "red" : "yellow",
      category: "efficiency",
      metric: "Smash Factor",
      message: `Smash factor of ${smash.toFixed(3)} is below the 1.48-1.50 well-struck benchmark — could be off-center strikes, or a shaft not loading/releasing efficiently for your swing. Closing that gap to 1.49 is worth roughly ${yardLoss} carry yards.`,
      math: `${round(ballSpeed)} / ${round(clubSpeed)} = ${smash.toFixed(3)}. At 1.49 smash: ${round(clubSpeed)} × 1.49 = ${round(potentialBallSpeed)}mph ball speed (+${round(ballSpeedGap)}mph) ≈ +${yardLoss}yds carry.`,
    });
  } else {
    flags.push({
      severity: smash >= 1.48 ? "green" : "yellow",
      category: "efficiency",
      metric: "Smash Factor",
      message: `Smash factor of ${smash.toFixed(3)} is ${smash >= 1.48 ? "in the well-struck 1.48-1.50 range" : "close to but slightly under the 1.48-1.50 benchmark"}.`,
    });
  }

  // 3. Spin loft — only available when the data source supplies dynamic loft/spin loft.
  if (stats.spinLoft.n === 0) {
    // handled by the data-coverage note below
  } else if (spinLoft < 10) {
    flags.push({
      severity: "yellow",
      category: "spin-loft",
      metric: "Spin Loft",
      message: `Spin loft of ${round(spinLoft)}° is under the ~10-11° floor — often reads as low-spin/thin feeling off the face. If attack angle (${round(attackAngle)}°) is the limiter, that's a swing fix (get more positive); if attack angle is already good, dynamic loft is too low for it — that's a loft/equipment fix.`,
      math: `Spin loft = dynamic loft − attack angle = ${round(spinLoft + attackAngle)}° − ${round(attackAngle)}° = ${round(spinLoft)}°.`,
    });
  } else if (spinLoft > 15) {
    flags.push({
      severity: "yellow",
      category: "spin-loft",
      metric: "Spin Loft",
      message: `Spin loft of ${round(spinLoft)}° is over the ~15° threshold, signaling excess spin. If attack angle (${round(attackAngle)}°) is negative/shallow, that's a swing lever (attack angle coaching); if attack angle is already good, dynamic loft is too high — an equipment fix (lower loft or stronger shaft tip).`,
      math: `Spin loft = dynamic loft − attack angle = ${round(spinLoft + attackAngle)}° − ${round(attackAngle)}° = ${round(spinLoft)}°.`,
    });
  } else {
    flags.push({
      severity: "green",
      category: "spin-loft",
      metric: "Spin Loft",
      message: `Spin loft of ${round(spinLoft)}° is in the healthy 10-15° band.`,
    });
  }

  // 4. Shaft weight/flex vs club speed.
  const suggestedWeight = suggestedDriverShaftWeight(clubSpeed);
  const shaft = findShaft(build?.shaftId);
  const actualWeight = build?.shaftWeightGrams ?? shaft?.weightRangeGrams?.[0];
  if (actualWeight) {
    const delta = actualWeight - suggestedWeight;
    if (delta > 12) {
      flags.push({
        severity: "yellow",
        category: "shaft-fit",
        metric: "Shaft Weight",
        message: `${actualWeight}g shaft is notably heavier than the ~${suggestedWeight}g fitting convention for ${round(clubSpeed)}mph — a heavy/stiff shaft paired with this speed typically under-loads, killing launch and spin efficiency.`,
        math: `${actualWeight}g actual vs ~${suggestedWeight}g suggested (+${delta}g).`,
      });
    } else if (delta < -12) {
      flags.push({
        severity: "yellow",
        category: "shaft-fit",
        metric: "Shaft Weight",
        message: `${actualWeight}g shaft is notably lighter than the ~${suggestedWeight}g convention for ${round(clubSpeed)}mph — combined with spin at ${Math.round(spin)}rpm, a too-soft shaft for an aggressive transition can cause inconsistent face control and elevated spin.`,
        math: `${actualWeight}g actual vs ~${suggestedWeight}g suggested (${delta}g).`,
      });
    } else {
      flags.push({
        severity: "green",
        category: "shaft-fit",
        metric: "Shaft Weight",
        message: `${actualWeight}g shaft weight is in line with the ~${suggestedWeight}g convention for your ${round(clubSpeed)}mph club speed.`,
      });
    }
  }

  // 5. Spin axis vs curve, and face/path gear-effect check — needs spin axis, curve, face, and path.
  const hasShapeData = stats.spinAxis.n > 0 && stats.curveDistance.n > 0;
  const hasFacePathData = stats.faceAngle.n > 0 && stats.clubPath.n > 0;

  if (hasShapeData) {
    const axisAndCurveAgree = Math.sign(spinAxis) === Math.sign(curve) || Math.abs(curve) < 2;
    if (!axisAndCurveAgree) {
      flags.push({
        severity: "yellow",
        category: "shot-shape",
        metric: "Spin Axis / Curve",
        message: `Spin axis (${round(spinAxis)}°) and actual curve (${round(curve)}yds) don't agree in direction — worth double-checking the launch monitor data or mixed strike locations across shots.`,
        math: `Sign mismatch: axis ${spinAxis >= 0 ? "+" : ""}${round(spinAxis)}° vs curve ${curve >= 0 ? "+" : ""}${round(curve)}yds.`,
      });
    }
  }
  if (hasShapeData && hasFacePathData) {
    const facePathGap = faceAngle - path;
    const predictedAxisMagnitude = Math.abs(facePathGap) * 2; // rough rule-of-thumb scaling
    if (Math.abs(spinAxis) > predictedAxisMagnitude + 3) {
      flags.push({
        severity: "yellow",
        category: "shot-shape",
        metric: "Face/Path Gear Effect",
        message: `Face (${round(faceAngle)}°) vs path (${round(path)}°) only predicts a modest curve tendency, but measured spin axis (${round(spinAxis)}°) is bigger than that — suggests off-center strikes producing gear-effect side spin rather than pure swing-path shape. Worth checking face impact location/head or shaft fit before changing swing path.`,
        math: `Face−path gap = ${round(faceAngle)} − ${round(path)} = ${round(facePathGap)}°; expected axis ≈ ${round(predictedAxisMagnitude)}°, actual ${round(spinAxis)}°.`,
      });
    }
  }

  // Data-coverage note: some import sources (e.g. a TrackMan combine report) don't carry spin
  // axis, face angle, club path, or spin loft — say so once rather than silently omitting checks.
  const missingFields: string[] = [];
  if (stats.spinLoft.n === 0) missingFields.push("spin loft");
  if (!hasShapeData) missingFields.push("spin axis/curve");
  if (!hasFacePathData) missingFields.push("face angle/club path");
  if (missingFields.length > 0) {
    flags.push({
      severity: "green",
      category: "efficiency",
      metric: "Data Coverage",
      message: `This data source doesn't include ${missingFields.join(", ")} — those checks are skipped for this club. Launch/spin window and smash factor are still fully evaluated.`,
    });
  }

  return flags;
}
