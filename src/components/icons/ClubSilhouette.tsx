export type SilhouetteKind = "driver" | "wood" | "hybrid" | "iron" | "wedge" | "ball" | "shaft";

interface ClubSilhouetteProps {
  kind: SilhouetteKind;
  color: string;
  size?: number;
}

/**
 * Generic, abstract geometric silhouettes — not manufacturer artwork. Per the project's own
 * licensing caution (hotlinking/reusing real product images carries CORS and IP risk), these are
 * simple hand-built shapes that read as "driver head" / "iron blade" / "ball" at a glance rather
 * than any real product.
 */
export function ClubSilhouette({ kind, color, size = 24 }: ClubSilhouetteProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {SHAPES[kind](color)}
    </svg>
  );
}

const SHAPES: Record<SilhouetteKind, (color: string) => React.ReactNode> = {
  driver: (color) => (
    <>
      <path
        d="M4 14c0-4.5 3.8-8 8.5-8 4.8 0 7.2 2.9 7.2 6.4 0 4.1-3.5 6.6-8.2 6.6C7.7 19 4 17.8 4 14Z"
        fill={color}
        opacity={0.9}
      />
      <path d="M17 8.5 21 5" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
    </>
  ),
  wood: (color) => (
    <>
      <path
        d="M6 15c0-3.6 3-6.4 6.8-6.4 3.6 0 5.7 2.1 5.7 4.8 0 3.1-2.8 4.9-6.4 4.9-3.4 0-6.1-.9-6.1-3.3Z"
        fill={color}
        opacity={0.9}
      />
      <path d="M17.5 9.5 20.5 6.5" stroke={color} strokeWidth={1.3} strokeLinecap="round" />
    </>
  ),
  hybrid: (color) => (
    <>
      <path
        d="M7 16c-.6-3 1.7-6.6 5.3-7.4 3.4-.8 6 .9 6.5 3.4.5 2.7-1.7 4.9-5 5.6-3 .6-6.2.2-6.8-1.6Z"
        fill={color}
        opacity={0.9}
      />
      <path d="M17 9.5 19.8 6.8" stroke={color} strokeWidth={1.2} strokeLinecap="round" />
    </>
  ),
  iron: (color) => (
    <>
      <path d="M6 18 8.5 8.2c.2-.8 1-1.3 1.8-1.1l7 1.6c1 .2 1.5 1.4.9 2.2L12 18.5c-.4.5-1 .8-1.7.7l-3.5-.5c-.6-.1-1-.7-.8-1.2Z" fill={color} opacity={0.9} />
      <path d="M17.5 8 20 5.5" stroke={color} strokeWidth={1.2} strokeLinecap="round" />
    </>
  ),
  wedge: (color) => (
    <>
      <path d="M6 18.5 8 8.6c.2-.9 1.1-1.5 2-1.2l6.6 2c1.1.3 1.4 1.7.6 2.5L11.8 18c-.5.5-1.2.7-1.9.5l-3.1-.9c-.6-.2-.9-.7-.8-1.1Z" fill={color} opacity={0.9} />
      <path d="M6 18.5c1.8.6 3.7.6 5.2-.2" stroke={color} strokeWidth={1} strokeLinecap="round" opacity={0.6} />
      <path d="M17 8 19.7 5.6" stroke={color} strokeWidth={1.2} strokeLinecap="round" />
    </>
  ),
  shaft: (color) => (
    <>
      <path d="M5 20 19 4" stroke={color} strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />
      <path d="M15 4h4v4" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.6} />
    </>
  ),
  ball: (color) => (
    <>
      <circle cx={12} cy={12} r={7.5} fill={color} opacity={0.9} />
      {[
        [9, 9],
        [12, 8.3],
        [15, 9],
        [9.5, 12],
        [12.5, 12.3],
        [15, 12.5],
        [10, 15],
        [13.5, 15.2],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={0.55} fill="#1a1a19" opacity={0.5} />
      ))}
    </>
  ),
};
