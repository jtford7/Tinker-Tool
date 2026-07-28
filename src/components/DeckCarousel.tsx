import { useEffect, useState } from "react";
import { INVESTOR_DECK_SLIDES } from "../lib/investorDeckSlides";

const AUTO_ADVANCE_MS = 6000;

/** Rolling slideshow of the investor deck's 10 slides, replacing the old static 01/02/03 steps —
 *  auto-advances on a timer, pauses while the pointer is over it, and is always manually
 *  steerable (arrows + dots) so it never feels like it's fighting the reader. */
export function DeckCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = INVESTOR_DECK_SLIDES.length;

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, [paused, count]);

  const slide = INVESTOR_DECK_SLIDES[index];

  return (
    <div
      className="rounded-lg border border-[#e5e2dc] bg-white p-8 sm:p-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="font-mono text-xs font-semibold uppercase tracking-wide text-[#1e4d36]">
          {slide.kicker}
        </div>
        <div className="font-mono text-[11px] text-[rgba(28,27,24,0.4)]">
          {index + 1} / {count}
        </div>
      </div>
      <h3 className="mb-3 mt-3 text-[22px] font-bold leading-tight tracking-tight text-[#1c1b18] sm:text-[26px]">
        {slide.title}
      </h3>
      <p className="max-w-[640px] text-[15px] leading-relaxed text-[rgba(28,27,24,0.65)]">
        {slide.body}
      </p>

      <div className="mt-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          {INVESTOR_DECK_SLIDES.map((s, i) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Go to slide ${i + 1}: ${s.title}`}
              onClick={() => setIndex(i)}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: i === index ? 20 : 6,
                background: i === index ? "#1e4d36" : "#e5e2dc",
              }}
            />
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setIndex((i) => (i - 1 + count) % count)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e5e2dc] text-[rgba(28,27,24,0.6)] hover:bg-[#f1efe9]"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setIndex((i) => (i + 1) % count)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e5e2dc] text-[rgba(28,27,24,0.6)] hover:bg-[#f1efe9]"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}
