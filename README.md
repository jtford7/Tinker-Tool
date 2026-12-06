# Tinker Tool

A technical, data-driven club-fitting analysis tool for golfers, built around launch-monitor data from TrackMan or Foresight (GCQuad / GC3). The interface is dense and numerical, with dark mode on by default — it is meant for the way a fitter actually reads shot data, not as a consumer marketing page.

**Live:** https://tinkertool.vercel.app

## What it does

- Import a session from a TrackMan or Foresight PDF, CSV or spreadsheet, or paste and enter shots by hand.
- Analyze driver, irons, wedges, ball fit and bag-level gapping, with color-coded flags and a recommendation plan.
- **Fitter:** a rules engine (see `docs/golf-fitting-rules-engine.md` and `src/lib/fitter/`) that recommends a shaft, head and ball from measured data, a short intake questionnaire, or both, and explains the reasoning.
- Compare current vs. candidate equipment from a curated reference dataset of heads, shafts and balls.
- Export a PDF fitting report.
- Optional sign-in with Supabase Auth, so saved sessions can sync to the cloud. The app also works locally without an account.

## Tech stack

- React, TypeScript and Vite
- Tailwind CSS v4
- Supabase Auth and a `saved_sessions` table for cloud saves
- jsPDF for report export, pdf.js for PDF imports
- Vitest

## Run it

```bash
npm ci
cp .env.local.example .env.local   # add your Supabase URL and anon key
npm run dev                        # then open the local Vite URL
npm test
npm run build
```

Without Supabase credentials the fitting and import tools still run; only sign-in and cloud session sync need them. Set the same two `VITE_SUPABASE_*` variables on Vercel for a deployed build.

## How AI was used

Built with AI coding agents (Claude Code). Jacob defined the fitting rules, the data coverage and the fitter's workflow, and reviewed the analysis against real launch-monitor exports.
