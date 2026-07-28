/** Typed content for the investor deck's slides — DeckCarousel renders real screenshots for all of
 *  them (see deckSlideImages.ts) and falls back to this structured layout data only if a screenshot
 *  is ever missing. The roadmap slide (shipped/next) was dropped once its "next" items (Foresight
 *  CSV/XLSX verification, the Foresight PDF parser, and the equipment backend) all shipped. */

export type DeckSlide =
  | { kind: "title"; eyebrow: string; heading: string; body: string }
  | { kind: "columns"; eyebrow: string; heading: string; body: string; columns: { label: string; body: string }[] }
  | {
      kind: "steps";
      eyebrow: string;
      heading: string;
      body: string;
      steps: { n: string; title: string; body: string }[];
    }
  | {
      kind: "table";
      eyebrow: string;
      heading: string;
      body: string;
      headers: [string, string, string];
      rows: { col1: string; col2: string; status: "VERIFIED" | "UNVERIFIED" | "NOT BUILT" }[];
    }
  | {
      kind: "dashboard";
      eyebrow: string;
      heading: string;
      panels: { label: string; sublabel: string; takeaway: string }[];
    }
  | {
      kind: "cards";
      eyebrow: string;
      heading: string;
      body: string;
      cards: { label: string; confidence: "HIGH CONFIDENCE" | "MEDIUM CONFIDENCE" | "LOW CONFIDENCE"; body: string }[];
    }
  | {
      kind: "trust";
      eyebrow: string;
      heading: string;
      flags: { label: string; body: string; severity: "green" | "yellow" }[];
      quote: string;
    }
  | { kind: "closing"; heading: string; body: string };

export const INVESTOR_DECK_SLIDES: DeckSlide[] = [
  {
    kind: "title",
    eyebrow: "Product Overview",
    heading: "Tinker Tool",
    body: "A light, editorial, instrument-panel system for golf club fitting analysis — built for the way a fitter actually reads shot data.",
  },
  {
    kind: "columns",
    eyebrow: "The Problem",
    heading: "Launch monitor data sits unused after the round",
    body: "Launch monitor data is more available than ever, but it rarely turns into a decision.",
    columns: [
      { label: "Fitters", body: "Session notes, PDFs, and spreadsheets get stitched together by hand, club by club." },
      { label: "Golfers", body: "A TrackMan report full of numbers, with no verdict on what to actually change." },
      { label: "Shops", body: "Every session starts from scratch — nothing is compared across visits or carried forward." },
    ],
  },
  {
    kind: "steps",
    eyebrow: "The Product",
    heading: "Tinker Tool turns shot data into a fitting plan",
    body: "A technical, data-driven club fitting analysis tool for golfers using TrackMan or Foresight launch monitor data.",
    steps: [
      { n: "01", title: "Import", body: "TrackMan and Foresight files parse straight into per-club shot tables, or enter shots by hand." },
      { n: "02", title: "Analyze", body: "Dispersion, launch/spin windows, and bag gapping surface flags automatically, with the math shown." },
      { n: "03", title: "Recommend", body: "The Data Fitter scores a 340+ head, 115+ shaft equipment database against your measured targets." },
    ],
  },
  {
    kind: "dashboard",
    eyebrow: "Data Entry",
    heading: "Capture every shot, manually or imported",
    panels: [
      { label: "Shot table", sublabel: "Driver · 7 Iron · PW", takeaway: "Averages per club are fine — more shots per club improves confidence." },
      { label: "Club tabs", sublabel: "Category color coding", takeaway: "One panel per club, switch instantly, add clubs as you go." },
      { label: "Paste or type", sublabel: "Ball spd · Smash · Launch · Spin · Carry", takeaway: "Paste straight from a spreadsheet or launch monitor summary screen." },
      { label: "Run analysis", sublabel: "One click", takeaway: "Feeds straight into the Dashboard and Recommendations, no separate step." },
    ],
  },
  {
    kind: "table",
    eyebrow: "Import",
    heading: "One import path, any format — with honest coverage",
    body: "Fields a format doesn't carry import as \"not available\" — the analysis engine skips checks that depend on them instead of fabricating flags off zeroed data.",
    headers: ["Format", "Coverage", "Status"],
    rows: [
      { col1: "TrackMan Report PDF", col2: "Per-club speed, smash, launch, spin, carry, total.", status: "VERIFIED" },
      { col1: "TrackMan CSV / XLSX", col2: "Adds face angle, club path, dynamic loft, spin axis, curve.", status: "VERIFIED" },
      { col1: "Foresight CSV / XLSX", col2: "Wired up, flagged in the UI until confirmed against a real export.", status: "UNVERIFIED" },
      { col1: "Foresight PDF", col2: "No sample or format description available yet.", status: "NOT BUILT" },
    ],
  },
  {
    kind: "dashboard",
    eyebrow: "Dashboard",
    heading: "A dashboard built like an instrument panel",
    panels: [
      { label: "Dispersion — Driver", sublabel: "Downrange vs. left/right offset", takeaway: "Miss pattern skews right — one shot outside the normal window." },
      { label: "Launch & spin window", sublabel: "Green box = optimal for Driver", takeaway: "1 of 5 shots falls outside the optimal launch/spin window." },
      { label: "Carry distance distribution", sublabel: "Driver · 5 shots", takeaway: "Carry ranges 232–248yds, centered near 241yds." },
      { label: "Gapping across the bag", sublabel: "Median carry per club, driver to wedge", takeaway: "No yardage gaps flagged across the bag." },
    ],
  },
  {
    kind: "cards",
    eyebrow: "Recommendations",
    heading: "The Data Fitter recommends specific equipment",
    body: "Works from measured shot data when it exists, or a short intake questionnaire when it doesn't — and flags whatever's currently gamed against the recommendation.",
    cards: [
      { label: "Shaft: lower-spin profile, +10g", confidence: "HIGH CONFIDENCE", body: "Measured spin sits above your optimal window for club speed — a stiffer, lower-launch shaft tightens dispersion." },
      { label: "Head: higher-launch, forgiving profile", confidence: "MEDIUM CONFIDENCE", body: "Typical miss and intake priority both point toward forgiveness over workability." },
      { label: "Ball: firmer-cover, lower-spin", confidence: "LOW CONFIDENCE", body: "No measured short-game data yet — based on intake only." },
    ],
  },
  {
    kind: "trust",
    eyebrow: "Why Fitters Trust It",
    heading: "Every flag shows its math",
    flags: [
      { label: "Smash factor within range", body: "Within optimal range.", severity: "green" },
      { label: "Spin rate elevated", body: "Above window for measured club speed.", severity: "yellow" },
      { label: "Dispersion outside tolerance", body: "Left miss exceeds tolerance.", severity: "yellow" },
    ],
    quote: "Fitting heuristics are directional approximations built from published, well-known fitting conventions — not a proprietary black box.",
  },
  {
    kind: "closing",
    heading: "Let's talk",
    body: "Built for fitters who read data like instruments. Tinker Tool.",
  },
];
