/**
 * Ourban logo "Otvoren krug": the word ourban in lowercase, upright, one stroke weight.
 * The o is a circle open at the bottom left, and a lime dot closes the gap.
 * Redrawn from the brand guidelines; replace the paths with the official SVG from the brand guide when available.
 * Strokes use currentColor (ink): black on light, white on dark. The dot is always lime;
 * on light it gets a thin dark ring because lime does not show on white.
 */

const STROKE = 2.6;

/** The open o and its lime dot, drawn in a 20x20 box at (x, y). */
function OpenO({ x = 0, y = 0 }: { x?: number; y?: number }) {
  // Circle center (10, 10), r 7; gap from 110° to 160° (bottom left), dot at 135°.
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M3.42,12.39 A7,7 0 1 1 7.61,16.58" fill="none" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <circle cx="5.05" cy="14.95" r="2.3" fill="var(--accent-lime)" stroke="var(--logo-dot-ring)" strokeWidth="0.6" />
    </g>
  );
}

/** Full logo. Minimum width on screen is 88px; below that use the mark. */
export function Logo({ width = 96, title = "ourban" }: { width?: number; title?: string }) {
  return (
    <svg width={Math.max(88, width)} viewBox="0 0 108 26" role="img" aria-label={title} className="block text-ink">
      <title>{title}</title>
      <OpenO x={-1} y={6} />
      <g fill="none" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round">
        {/* u */}
        <path d="M21,9 V17 A6,6 0 0 0 33,17 M33,9 V23" />
        {/* r */}
        <path d="M40,23 V9 M40,15 A6,6 0 0 1 46,9 H48" />
        {/* b */}
        <path d="M53,2 V23 M53,16 A7,7 0 1 1 67,16 A7,7 0 1 1 53,16" />
        {/* a */}
        <path d="M72,16 A7,7 0 1 1 86,16 A7,7 0 1 1 72,16 M86,9 V23" />
        {/* n */}
        <path d="M93,23 V9 M93,16 A6,6 0 0 1 105,16 V23" />
      </g>
    </svg>
  );
}

/** The mark alone (favicon, avatar, places smaller than 88px). Minimum 16px. */
export function LogoMark({ size = 24, title = "ourban" }: { size?: number; title?: string }) {
  return (
    <svg width={Math.max(16, size)} height={Math.max(16, size)} viewBox="0 0 20 20" role="img" aria-label={title} className="block text-ink">
      <title>{title}</title>
      <OpenO />
    </svg>
  );
}
