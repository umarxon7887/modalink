import Link from "next/link";

/** Original ModaLink wordmark: two linked rings (link) drawn with one stroke. */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-ink" aria-label="ModaLink bosh sahifa">
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
        <rect width="26" height="26" rx="7" fill="#1D1D1F" />
        <circle cx="10" cy="13" r="4.5" stroke="#fff" strokeWidth="1.75" />
        <circle cx="16" cy="13" r="4.5" stroke="#fff" strokeWidth="1.75" />
      </svg>
      <span className="text-headline">ModaLink</span>
    </Link>
  );
}
