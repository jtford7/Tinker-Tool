/** Condensed, landing-page-sized version of the investor deck's 10 slides — same order and
 *  headline claims, but written for a small rolling card instead of a full slide (the deck's own
 *  shot-table/import-format grids don't fit here, so those are summarized rather than reproduced
 *  verbatim). Equipment-count references use the catalog's real current numbers rather than the
 *  deck's own figures, which vary across slides and don't match heads.json/shafts.json/balls.json —
 *  same reasoning as the "How it works" steps this carousel replaces. */
export interface DeckSlide {
  kicker: string;
  title: string;
  body: string;
}

export const INVESTOR_DECK_SLIDES: DeckSlide[] = [
  {
    kicker: "Product Overview",
    title: "Tinker Tool",
    body: "A light, editorial, instrument-panel system for golf club fitting analysis — built for the way a fitter actually reads shot data.",
  },
  {
    kicker: "The Problem",
    title: "Launch monitor data sits unused after the round",
    body: "Session notes, PDFs, and spreadsheets get stitched together by hand. A report full of numbers, with no verdict on what to change. Every session starts from scratch.",
  },
  {
    kicker: "The Product",
    title: "Tinker Tool turns shot data into a fitting plan",
    body: "Import, analyze, recommend — TrackMan and Foresight data scored against a 340+ head, 115+ shaft equipment database, with the math shown at every step.",
  },
  {
    kicker: "Data Entry",
    title: "Capture every shot, manually or imported",
    body: "Averages per club are fine — more shots per club improves confidence. Club tabs, category color coding, and a full per-shot table when you want it.",
  },
  {
    kicker: "Import",
    title: "One import path, any format — with honest coverage",
    body: "Fields a format doesn't carry import as \"not available\" — the analysis engine skips checks that depend on them instead of fabricating flags off zeroed data.",
  },
  {
    kicker: "Dashboard",
    title: "A dashboard built like an instrument panel",
    body: "Dispersion, launch/spin windows, carry distribution, and bag gapping — all reading off the same shot data, all with a plain-language takeaway.",
  },
  {
    kicker: "Recommendations",
    title: "The Data Fitter recommends specific equipment",
    body: "Works from measured shot data when it exists, or a short intake when it doesn't — specific shaft, head, and ball, ranked by confidence, with the reasoning shown.",
  },
  {
    kicker: "Why Fitters Trust It",
    title: "Every flag shows its math",
    body: "\"Fitting heuristics are directional approximations built from published, well-known fitting conventions — not a proprietary black box.\"",
  },
  {
    kicker: "Roadmap",
    title: "What's built, what's next",
    body: "Shipped: manual entry, analysis engine, TrackMan import, the Data Fitter recommendation engine, session save/compare. Next: verified Foresight import, a maintained equipment backend, multi-fitter accounts.",
  },
  {
    kicker: "Let's Talk",
    title: "Built for fitters who read data like instruments",
    body: "Tinker Tool.",
  },
];
