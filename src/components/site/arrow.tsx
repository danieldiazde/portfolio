/**
 * The "opens elsewhere" arrow, drawn rather than typed: the site's font has no ↗, and
 * iPhones fill the gap from the emoji font, which turns it into a blue tile.
 * Sized in em, so it follows the text it sits in.
 */
export function ArrowUpRight({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      aria-hidden
      className={`inline-block h-[0.62em] w-[0.62em] shrink-0 ${className}`}
    >
      <path d="M2.5 9.5l7-7M3.75 2.5H9.5v5.75" />
    </svg>
  );
}
