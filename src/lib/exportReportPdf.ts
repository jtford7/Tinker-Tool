import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Session } from "../types/shot";
import type { EquipmentSet } from "../types/equipment";
import type { UnitSystem } from "../hooks/useUnits";
import { computeClubStats, flagOutliers } from "./aggregate";
import { analyzeBag } from "./analysis";
import { byClubOrder, clubDisplayLabel } from "../types/club";
import { formatDistance, distanceUnitLabel } from "./units";

/** Generates a real PDF report client-side (jsPDF + autoTable) instead of relying on the browser's
 *  print dialog (`window.print()` + print CSS) — gives control over layout so the file reads like
 *  an actual document a golfer can hand to someone else, independent of whatever print settings/
 *  margins their browser happens to use. Lazy-imported by ReportPage so jsPDF (and its autotable
 *  plugin) only load when someone actually clicks "Export PDF," not on every Dashboard visit. */
export function exportReportPdf(session: Session, equipment: EquipmentSet, units: UnitSystem): void {
  const analysis = analyzeBag(session, equipment);
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const marginX = 40;
  let y = 50;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Tinker Tool — Fitting Report", marginX, y);
  y += 22;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`${session.name} · ${session.date}`, marginX, y);
  y += 24;
  doc.setTextColor(0);

  const rows = session.clubs
    .slice()
    .sort((a, b) => byClubOrder(a.club, b.club))
    .map((entry) => {
      const stats = computeClubStats({ ...entry, shots: flagOutliers(entry.shots) });
      const clubAnalysis = analysis.clubs.find((c) => c.club === entry.club);
      const carry = stats && stats.carryDistance.n > 0 ? `${formatDistance(stats.carryDistance.median, units, 0)} ${distanceUnitLabel(units)}` : "—";
      const dispersion = stats && stats.curveDistance.n > 0 ? `${formatDistance(stats.curveDistance.stdDev, units, 1)} ${distanceUnitLabel(units)}` : "—";
      return [clubDisplayLabel(entry.club), carry, dispersion, clubAnalysis?.verdict ?? "No shot data yet"];
    });

  autoTable(doc, {
    startY: y,
    head: [["Club", "Carry", "Dispersion (stdDev)", "Verdict"]],
    body: rows,
    margin: { left: marginX, right: marginX },
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [30, 77, 54], textColor: 255 },
    columnStyles: { 3: { cellWidth: 260 } },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = (doc as any).lastAutoTable.finalY + 28;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Top Recommendations", marginX, y);
  y += 18;

  if (analysis.recommendations.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("No material issues flagged — current setup matches your numbers.", marginX, y);
    y += 16;
  } else {
    for (const rec of analysis.recommendations) {
      if (y > 720) {
        doc.addPage();
        y = 50;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      const actionLines = doc.splitTextToSize(`${rec.priority}. ${rec.action}`, 520);
      doc.text(actionLines, marginX, y);
      y += actionLines.length * 13 + 2;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(90);
      const rationaleLines = doc.splitTextToSize(rec.rationale, 520);
      doc.text(rationaleLines, marginX, y);
      doc.setTextColor(0);
      y += rationaleLines.length * 12 + 14;
    }
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(140);
  doc.text(
    "Directional recommendations based on general fitting conventions, not a guarantee — an actual fitting session with the physical clubs is the only way to confirm a combination works for your swing.",
    marginX,
    780,
    { maxWidth: 520 },
  );

  doc.save(`${session.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "tinker-tool-report"}.pdf`);
}
