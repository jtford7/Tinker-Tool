# Tinker Tool

A technical, data-driven club fitting analysis tool for golfers using launch monitor data
(TrackMan or Foresight GCQuad/GC3). Dense, numerical, dark-mode by default — built for the way a
fitter actually reads shot data, not a consumer marketing page.

## Equipment product images

Dropdowns can show real product photos, but this app doesn't hotlink or scrape manufacturer
imagery (real licensing/CORS risk). Drop your own sourced images into
`public/equipment-images/<item-id>.png` (or `.jpg`/`.webp`) — see that folder's README for the
naming convention — and they show up automatically, falling back to a generic silhouette icon for
anything without a photo. The folder ships empty by default.

## Stack

- React + TypeScript + Vite
- Tailwind CSS v4 (dark mode default, monospace numeric font)
- Local JSON equipment reference data (no backend/DB yet — none is needed until file-upload
  parsing is built; see below)

## Status

Built per the project spec's stated build order:

1. ✅ App shell + data schema/types
2. ✅ Manual entry UI + fitting analysis engine (driver, irons, wedges, ball-fit, bag-level gapping)
3. ✅ Equipment dropdown selectors (current vs. candidate bag) with seeded JSON database
4. ✅ Report/output view with color-coded flags, verdicts, and recommendation plan
5. 🟡 File upload + parser:
   - **TrackMan Report PDF** — built and verified against a real sample export (per-club tables:
     Club/Ball Speed, Smash Factor, Attack/Launch Angle, Spin Rate, Height, Landing Angle, Carry,
     Total). That report format doesn't carry spin axis, club path, face angle, dynamic loft, spin
     loft, or curve/side, so those fields import as "not available" and the analysis engine skips
     the checks that depend on them rather than fabricating flags off zeroed data — see "Data
     Coverage" notes in the report.
   - **TrackMan CSV/XLSX** — built and verified against a real full-session TrackMan Performance
     Studio CSV export (found publicly on GitHub — [tim-blackmore/launch-monitor-regression](https://github.com/tim-blackmore/launch-monitor-regression)),
     which carries the fuller column set (face angle, club path, dynamic loft, spin axis, curve,
     etc.) the PDF report lacks. That sample only contained Driver shots, so iron/wedge club-name
     spelling in this format is *inferred* from the PDF's naming convention, not confirmed — flagged
     as such in the UI.
   - **Foresight CSV/XLSX** — best-effort and explicitly unverified. No real Foresight GCQuad/GC3
     export could be found (forums/blogs describing the column layout all blocked automated
     fetching, and no downloadable sample turned up), so this parser is reconstructed from
     secondhand column-name summaries only. It's wired up and won't crash, but treat its output with
     real skepticism until corrected against a real export — the UI shows a persistent warning.
   - **Foresight PDF** — not built; no sample or even a secondhand format description available.

## Nice-to-haves (spec section 5) — all built

- **Session save/compare** — sessions persist to `localStorage`; the Sessions tab lists saved
  sessions and trend-charts club speed, smash factor, and dispersion (curve std dev) across them
  per club.
- **PDF export** — an "Export PDF" button on the Report tab drives the browser print dialog, with
  a dedicated print stylesheet that hides app chrome and forces high-contrast black-on-white output.
- **What-if sliders** — live shaft weight/launch-profile/spin-profile sliders per club on the
  Report tab, recomputing the projected impact instantly (independent of the equipment DB, unlike
  the fixed current-vs-candidate comparison).

## Also added

- **Dispersion chart** — a side-distance-vs-carry scatter per club on the Report tab, echoing the
  classic launch-monitor "dispersion" page (your own TrackMan PDF sample had one).
- **Visual pass** — category-colored accents (driver/wood/hybrid/iron/wedge, each a fixed hue) run
  through the data-entry table, report cards, and equipment picker; flag severities use a validated
  status palette (see the `dataviz` design skill) with icon+color+label so status is never
  color-only. Charts follow the same skill's mark specs (2px lines, r=4 markers with a surface-color
  ring, hairline recessive gridlines).
- **Expanded equipment database** — more brands/models across heads, shafts, and balls.

## Further improvements

- **Paste-from-spreadsheet entry** — every club's shot table has a "Paste shots" button that
  accepts a block of tab- or comma-separated data (from Excel/Sheets, a launch monitor's own UI, or
  this app's own table). Header-matched by column name when a recognizable header is present;
  otherwise falls back to positional matching against this app's own column order.
- **Equipment silhouette icons** — generic geometric silhouettes (driver/wood/hybrid/iron/wedge
  head shapes + a dimpled ball), in the same category colors as everywhere else, shown in the
  equipment dropdowns. Deliberately not real product art, per the spec's own licensing caution
  about hotlinking manufacturer images.
- **Mobile/tablet responsive pass** — fixed header/nav wrapping, club-panel button-row wrapping,
  and the equipment grid's overflow behavior; verified at phone (390px) and tablet (768px) widths
  with no page-level horizontal overflow.

## Equipment database (heads/shafts/balls, 2017–2025)

Substantially expanded to ~300 heads, ~65 shafts, and ~35 balls covering major flagship releases
per year per brand across that range (TaylorMade, Titleist, Callaway, Ping, Cobra, Mizuno, Srixon,
PXG, Honma, Wilson, Tour Edge, Miura for heads; Fujikura, Mitsubishi, Project X, Graphite Design,
KBS, True Temper, Aldila, UST Mamiya, Oban, Accra, Aerotech, NS Pro for shafts; all major ball
brands). This is a hand-curated static dataset, not a live product API — it covers each brand's
notable yearly releases, not every loft/color/limited-run SKU a real fitter database would have.
Heads carry fitting-relevant tendency tags (spin/launch/forgiveness/workability) that drive the
Fitter recommendation engine below.

## Data Fitter

A new **Fitter** tab: pick a club (with or without measured shot data — it works from the
questionnaire alone if there's none), answer a short intake (priority, skill level, typical miss,
ball-flight preference), and it recommends a specific shaft, head, and ball with the reasoning
shown for each. When measured data exists, it's the primary signal (e.g. "measured spin is above
your window, needs a lower-spin build"); the questionnaire fills the gap or nudges the target
otherwise. It also reads whatever's set as "currently gaming" on the Equipment tab and flags it
inline next to the recommendations. Scoring lives in `src/lib/fitter/` (`needs.ts` combines
measured data + intake into target weight/flex/spin/launch deltas; `scoreEquipment.ts` ranks the
database against those targets).

While building this, found and fixed a real bug it exposed: a freshly-added club with an unfilled
shot row (defaults to 0 for every field, as an editable placeholder) was being treated as genuine
"0 mph" measured data by the stats/analysis engine — now such placeholder rows are excluded until
real numbers are entered.

## UX pass

- **Drag-and-drop file upload**, alongside the existing click-to-browse, with a proper dropzone.
- **Getting-started steps** shown on Data Entry until the first club is added, explaining the
  Import → Equipment → Fitter/Report flow.
- Labeled session name/date fields (previously bare inputs).

## Development

```bash
npm install
npm run dev      # start dev server
npm run build    # typecheck + production build
npm run lint     # oxlint
```

## Project structure

```
src/
  types/        Core schema: shots, clubs, equipment, analysis results
  lib/           Stats/aggregation, derived-field calc, fitting analysis engine
    analysis/    Per-category heuristics: driver, irons/wedges, gapping, ball-fit, impact
    parsers/     File import parsers (TrackMan PDF/CSV/XLSX, best-effort Foresight CSV/XLSX,
                 paste-from-spreadsheet) + shared tabular-grid engine + club-name normalization
  data/          Seeded equipment JSON (heads, shafts, balls) + lookup helpers
  hooks/         Session, equipment-set, and saved-sessions (localStorage) state
    fitter/      Data Fitter recommendation engine (needs computation + equipment scoring)
  components/    Reusable UI pieces (entry table cells, equipment selects, flag badges,
                 upload/preview, paste-import, what-if sliders)
    charts/      SVG line/dispersion charts, hand-built per the dataviz design skill
    icons/       Generic club/ball silhouette icons
    fitter/      Intake questionnaire + scored-recommendation list components
  pages/         Data Entry / Equipment / Fitter / Report / Sessions tabs
```

## Notes on the analysis engine

Fitting heuristics (launch/spin optimization windows, smash factor benchmarks, spin loft ranges,
descent angle targets, shaft weight/flex fitting conventions, projected impact of equipment swaps)
are all directional approximations built from published, well-known fitting conventions — not a
proprietary database. Every flag in the report shows its math. Projected-impact numbers are always
caveated as directional estimates, not guarantees — real numbers require an actual fitting session.
