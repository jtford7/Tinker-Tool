import { useEffect, useState } from "react";
import { INVESTOR_DECK_SLIDES, type DeckSlide } from "../lib/investorDeckSlides";
import { DECK_SLIDE_IMAGES } from "../lib/deckSlideImages";

const AUTO_ADVANCE_MS = 7000;

const STATUS_COLOR: Record<string, string> = {
  VERIFIED: "#1e4d36",
  UNVERIFIED: "#b8860b",
  "NOT BUILT": "rgba(28,27,24,0.4)",
};

const CONFIDENCE_COLOR: Record<string, string> = {
  "HIGH CONFIDENCE": "#1e4d36",
  "MEDIUM CONFIDENCE": "#b8860b",
  "LOW CONFIDENCE": "rgba(28,27,24,0.45)",
};

function SlideEyebrow({ eyebrow, n, count }: { eyebrow: string; n: number; count: number }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4">
      <div className="font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">{eyebrow}</div>
      <div className="font-mono text-[11px] text-[rgba(28,27,24,0.4)]">
        {n} / {count}
      </div>
    </div>
  );
}

/** Renders one slide's full content according to its `kind` — faithful to the deck's real layout
 *  (columns, numbered steps, a coverage table, dashboard panels, confidence cards, trust flags,
 *  roadmap lists) rather than a condensed paragraph, so this reads as the actual deck. */
function SlideContent({ slide, n, count }: { slide: DeckSlide; n: number; count: number }) {
  switch (slide.kind) {
    case "title":
      return (
        <div className="flex h-full flex-col justify-center py-6 text-center">
          <div className="mb-4 font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">{slide.eyebrow}</div>
          <h3 className="mb-4 text-[32px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[40px]">{slide.heading}</h3>
          <p className="mx-auto max-w-[520px] text-[15px] leading-relaxed text-[rgba(28,27,24,0.65)]">{slide.body}</p>
        </div>
      );

    case "columns":
      return (
        <div>
          <SlideEyebrow eyebrow={slide.eyebrow} n={n} count={count} />
          <h3 className="mb-2 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">{slide.heading}</h3>
          <p className="mb-6 max-w-[640px] text-[15px] leading-relaxed text-[rgba(28,27,24,0.65)]">{slide.body}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {slide.columns.map((c) => (
              <div key={c.label} className="rounded-md border border-[#e5e2dc] p-4">
                <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#1e4d36]">{c.label}</div>
                <p className="text-[13.5px] leading-relaxed text-[rgba(28,27,24,0.65)]">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "steps":
      return (
        <div>
          <SlideEyebrow eyebrow={slide.eyebrow} n={n} count={count} />
          <h3 className="mb-2 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">{slide.heading}</h3>
          <p className="mb-6 max-w-[640px] text-[15px] leading-relaxed text-[rgba(28,27,24,0.65)]">{slide.body}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {slide.steps.map((s) => (
              <div key={s.n} className="rounded-md border border-[#e5e2dc] p-4">
                <div className="mb-2 font-numeric text-xl font-semibold text-[#1e4d36]">{s.n}</div>
                <div className="mb-1 text-[14.5px] font-bold text-[#1c1b18]">{s.title}</div>
                <p className="text-[13.5px] leading-relaxed text-[rgba(28,27,24,0.65)]">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "table":
      return (
        <div>
          <SlideEyebrow eyebrow={slide.eyebrow} n={n} count={count} />
          <h3 className="mb-2 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">{slide.heading}</h3>
          <p className="mb-5 max-w-[640px] text-[15px] leading-relaxed text-[rgba(28,27,24,0.65)]">{slide.body}</p>
          <div className="overflow-hidden rounded-md border border-[#e5e2dc]">
            <div
              className="grid gap-2 border-b border-[#e5e2dc] bg-[#f6f4ef] px-4 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.5)]"
              style={{ gridTemplateColumns: "1.1fr 1.6fr 0.7fr" }}
            >
              {slide.headers.map((h) => (
                <div key={h}>{h}</div>
              ))}
            </div>
            {slide.rows.map((r) => (
              <div
                key={r.col1}
                className="grid items-center gap-2 border-b border-[#e5e2dc] px-4 py-3 text-[13.5px] last:border-b-0"
                style={{ gridTemplateColumns: "1.1fr 1.6fr 0.7fr" }}
              >
                <div className="font-medium text-[#1c1b18]">{r.col1}</div>
                <div className="text-[rgba(28,27,24,0.6)]">{r.col2}</div>
                <div className="font-mono text-[10.5px] font-semibold" style={{ color: STATUS_COLOR[r.status] }}>
                  {r.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "dashboard":
      return (
        <div>
          <SlideEyebrow eyebrow={slide.eyebrow} n={n} count={count} />
          <h3 className="mb-5 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">{slide.heading}</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {slide.panels.map((p) => (
              <div key={p.label} className="rounded-md border border-[#e5e2dc] p-4">
                <div className="mb-0.5 text-[14px] font-bold text-[#1c1b18]">{p.label}</div>
                <div className="mb-2 font-mono text-[10.5px] uppercase tracking-wide text-[rgba(28,27,24,0.45)]">{p.sublabel}</div>
                <p className="text-[13px] leading-relaxed text-[rgba(28,27,24,0.65)]">{p.takeaway}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "cards":
      return (
        <div>
          <SlideEyebrow eyebrow={slide.eyebrow} n={n} count={count} />
          <h3 className="mb-2 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">{slide.heading}</h3>
          <p className="mb-5 max-w-[640px] text-[15px] leading-relaxed text-[rgba(28,27,24,0.65)]">{slide.body}</p>
          <div className="flex flex-col gap-3">
            {slide.cards.map((c) => (
              <div key={c.label} className="rounded-md border border-[#e5e2dc] p-4">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[14.5px] font-bold text-[#1c1b18]">{c.label}</div>
                  <div className="font-mono text-[10px] font-semibold" style={{ color: CONFIDENCE_COLOR[c.confidence] }}>
                    {c.confidence}
                  </div>
                </div>
                <p className="text-[13.5px] leading-relaxed text-[rgba(28,27,24,0.65)]">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "trust":
      return (
        <div>
          <SlideEyebrow eyebrow={slide.eyebrow} n={n} count={count} />
          <h3 className="mb-5 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">{slide.heading}</h3>
          <div className="mb-5 flex flex-col gap-2.5">
            {slide.flags.map((f) => (
              <div key={f.label} className="flex items-start gap-2.5 rounded-md border border-[#e5e2dc] px-4 py-3">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: f.severity === "green" ? "#1e4d36" : "#e8590c" }}
                />
                <div>
                  <div className="text-[13.5px] font-semibold text-[#1c1b18]">{f.label}</div>
                  <div className="text-[13px] text-[rgba(28,27,24,0.6)]">{f.body}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="max-w-[600px] border-l-2 border-[#e5e2dc] pl-4 text-[14px] italic leading-relaxed text-[rgba(28,27,24,0.6)]">
            &ldquo;{slide.quote}&rdquo;
          </p>
        </div>
      );

    case "roadmap":
      return (
        <div>
          <SlideEyebrow eyebrow={slide.eyebrow} n={n} count={count} />
          <h3 className="mb-5 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">{slide.heading}</h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#1e4d36]">Shipped</div>
              <ul className="flex flex-col gap-2">
                {slide.shipped.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[rgba(28,27,24,0.65)]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1e4d36]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[rgba(28,27,24,0.45)]">Next</div>
              <ul className="flex flex-col gap-2">
                {slide.next.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[13.5px] leading-relaxed text-[rgba(28,27,24,0.65)]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full border border-[rgba(28,27,24,0.35)]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      );

    case "closing":
      return (
        <div className="flex h-full flex-col items-center justify-center py-6 text-center">
          <h3 className="mb-4 text-[32px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[40px]">{slide.heading}</h3>
          <p className="max-w-[480px] text-[15px] leading-relaxed text-[rgba(28,27,24,0.65)]">{slide.body}</p>
        </div>
      );
  }
}

function slideKey(slide: DeckSlide, i: number): string {
  return `${i}-${slide.kind}-${"heading" in slide ? slide.heading : ""}`;
}

/** Coverflow-style deck viewer: the active slide sits centered at full size/opacity while its
 *  immediate neighbors peek in from the edges, so navigating feels like flipping through a real
 *  deck rather than swapping out an isolated card. Auto-advances on a timer, pauses on hover, and
 *  stays manually steerable via arrows and dots. */
export function DeckCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = INVESTOR_DECK_SLIDES.length;

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [paused, count]);

  const SLIDE_WIDTH_PCT = 78;
  const GAP_PCT = 3;

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative">
        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => setIndex((i) => (i - 1 + count) % count)}
          className="absolute left-0 top-1/2 z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#e5e2dc] bg-white text-[rgba(28,27,24,0.6)] shadow-sm hover:bg-[#f1efe9] sm:h-10 sm:w-10"
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => setIndex((i) => (i + 1) % count)}
          className="absolute right-0 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-[#e5e2dc] bg-white text-[rgba(28,27,24,0.6)] shadow-sm hover:bg-[#f1efe9] sm:h-10 sm:w-10"
        >
          ›
        </button>
        <div className="overflow-hidden">
        <div
          className="flex items-stretch transition-transform duration-500 ease-out"
          style={{
            transform: `translateX(calc(${(50 - SLIDE_WIDTH_PCT / 2)}% - ${index * (SLIDE_WIDTH_PCT + GAP_PCT)}%))`,
          }}
        >
          {INVESTOR_DECK_SLIDES.map((slide, i) => {
            const isActive = i === index;
            return (
              <div
                key={slideKey(slide, i)}
                className="shrink-0"
                style={{ width: `${SLIDE_WIDTH_PCT}%`, marginRight: `${GAP_PCT}%` }}
              >
                <button
                  type="button"
                  onClick={() => !isActive && setIndex(i)}
                  aria-label={isActive ? undefined : `Go to slide ${i + 1}`}
                  tabIndex={isActive ? -1 : 0}
                  className="block w-full text-left transition-all duration-500 ease-out"
                  style={{
                    opacity: isActive ? 1 : 0.35,
                    transform: isActive ? "scale(1)" : "scale(0.92)",
                    cursor: isActive ? "default" : "pointer",
                  }}
                >
                  <div
                    className="overflow-hidden rounded-lg border bg-white"
                    style={{
                      borderColor: "#e5e2dc",
                      minHeight: DECK_SLIDE_IMAGES[i] ? undefined : 340,
                      boxShadow: isActive ? "0 8px 28px rgba(28,27,24,0.08)" : "none",
                    }}
                  >
                    {DECK_SLIDE_IMAGES[i] ? (
                      <img
                        src={DECK_SLIDE_IMAGES[i]!}
                        alt={"heading" in slide ? slide.heading : `Slide ${i + 1}`}
                        className="block w-full"
                      />
                    ) : (
                      <div className="p-6 sm:p-9">
                        <SlideContent slide={slide} n={i + 1} count={count} />
                      </div>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
        </div>
      </div>

      <div className="mt-7 flex items-center justify-center gap-1.5">
        {INVESTOR_DECK_SLIDES.map((s, i) => (
          <button
            key={slideKey(s, i)}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className="h-1.5 rounded-full transition-all"
            style={{
              width: i === index ? 20 : 6,
              background: i === index ? "#1e4d36" : "#e5e2dc",
            }}
          />
        ))}
      </div>
    </div>
  );
}
