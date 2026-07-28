import { useEffect, useState } from "react";

interface DeckCarouselProps {
  /** Paths under /public, in slide order. */
  slides: string[];
  /** Milliseconds between auto-advances; paused on hover. */
  intervalMs?: number;
}

/** Auto-rotating slideshow of the investor deck, replacing the old 01/02/03 "How it works" grid.
 *  Advances on a timer, pauses on hover, and is always advanceable by hand via the dots/arrows —
 *  the timer just resets after a manual jump so it doesn't fight the reader. */
export function DeckCarousel({ slides, intervalMs = 5000 }: DeckCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [paused, slides.length, intervalMs]);

  function goTo(i: number) {
    setIndex((i + slides.length) % slides.length);
  }

  return (
    <div
      className="mx-auto max-w-[900px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-lg border border-[#e5e2dc] bg-white shadow-sm">
        <div className="aspect-video w-full">
          {slides.map((src, i) => (
            <img
              key={src}
              src={src}
              alt={`Investor deck slide ${i + 1} of ${slides.length}`}
              className="absolute inset-0 h-full w-full object-contain transition-opacity duration-500"
              style={{ opacity: i === index ? 1 : 0, pointerEvents: i === index ? "auto" : "none" }}
              loading={i === 0 ? "eager" : "lazy"}
            />
          ))}
        </div>

        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => goTo(index - 1)}
          className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#e5e2dc] bg-white/90 text-[#1c1b18] shadow-sm"
        >
          &lsaquo;
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => goTo(index + 1)}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#e5e2dc] bg-white/90 text-[#1c1b18] shadow-sm"
        >
          &rsaquo;
        </button>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        {slides.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => goTo(i)}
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
