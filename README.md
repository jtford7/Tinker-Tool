# Tinker Tool

A technical, data-driven club fitting analysis tool for golfers using launch monitor data
(TrackMan or Foresight GCQuad/GC3). Dense, numerical, dark-mode by default — built for the way a
fitter actually reads shot data, not a consumer marketing page.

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
5. ⏳ File upload + parser for TrackMan/Foresight exports — **not yet built**. Column layouts vary
   by export template and firmware version, so this needs a real sample `.csv`/`.xlsx`/PDF export
   to build the parser against rather than guessing. Send a sample file to unblock this step.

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
  data/          Seeded equipment JSON (heads, shafts, balls) + lookup helpers
  hooks/         Session and equipment-set state
  components/    Reusable UI pieces (entry table cells, equipment selects, flag badges)
  pages/         Data Entry / Equipment / Report tabs
```

## Notes on the analysis engine

Fitting heuristics (launch/spin optimization windows, smash factor benchmarks, spin loft ranges,
descent angle targets, shaft weight/flex fitting conventions, projected impact of equipment swaps)
are all directional approximations built from published, well-known fitting conventions — not a
proprietary database. Every flag in the report shows its math. Projected-impact numbers are always
caveated as directional estimates, not guarantees — real numbers require an actual fitting session.
