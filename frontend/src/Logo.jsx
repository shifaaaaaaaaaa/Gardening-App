// The Green Thumb brand lockup: a glowing sprout mark + wordmark, used at the
// start of the nav. Pure SVG so it scales crisply and themes with the palette.
export default function Logo({ onClick }) {
  return (
    <button className="brand" onClick={onClick} title="Green Thumb — home" aria-label="Green Thumb home">
      <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id="gt-leaf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--green-bright)" />
            <stop offset="1" stopColor="var(--green)" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="21" fill="url(#gt-leaf)" opacity="0.14" />
        <circle cx="24" cy="24" r="21" fill="none" stroke="var(--green-bright)" strokeOpacity="0.45" strokeWidth="1.2" />
        {/* stem */}
        <path d="M24 37 C24 30 24 26 24 19" fill="none" stroke="var(--green-bright)"
              strokeWidth="2.6" strokeLinecap="round" />
        {/* left leaf */}
        <path d="M24 26 C17 26 12.5 21.5 11.5 14.5 C19 14.5 24 19 24 26 Z" fill="url(#gt-leaf)" />
        {/* right leaf (brighter, in front) */}
        <path d="M24 22 C31 22 35.5 17.5 36.5 10.5 C29 10.5 24 15 24 22 Z" fill="var(--green-bright)" />
      </svg>
      <span className="brand-word">Green<span className="brand-word-accent">Thumb</span></span>
    </button>
  );
}
