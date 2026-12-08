// Logo-Zeichen der App (Quadrat im Kopf, auf der Anmeldeseite groß); das Gerüst steht in common.tsx (Logo).

/** Logo (Merici Musik): gelbe Balken wie ein Pegel, zusammen ein M, auf weißem Boden; Violett-Verlauf; wie public/icon.svg */
export function LogoMark() {
  return (
    <svg viewBox="0 0 512 512" width="100%" height="100%">
      <defs>
        <linearGradient id="musik-logo-verlauf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a5bd6" />
          <stop offset="1" stopColor="#4f2a96" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#musik-logo-verlauf)" />
      <g fill="#ffd23f">
        <path d="M95 374V131A17 17 0 0 1 129 131V374Z" />
        <path d="M143 374V161A17 17 0 0 1 177 161V374Z" />
        <path d="M191 374V221A17 17 0 0 1 225 221V374Z" />
        <path d="M239 374V271A17 17 0 0 1 273 271V374Z" />
        <path d="M287 374V221A17 17 0 0 1 321 221V374Z" />
        <path d="M335 374V161A17 17 0 0 1 369 161V374Z" />
        <path d="M383 374V131A17 17 0 0 1 417 131V374Z" />
      </g>
      <rect x="95" y="374" width="322" height="24" fill="#fff" />
    </svg>
  );
}
