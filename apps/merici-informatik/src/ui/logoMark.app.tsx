// Logo-Zeichen der App (Quadrat im Kopf, auf der Anmeldeseite groß); das Gerüst steht in common.tsx (Logo).

/** Logo (Merici Informatik): Nutrottos Kopf wie die 3D-Figur (Kulleraugen, Pausbacken, Lächeln, ohne Zähne) auf Markenblau; wie public/icon.svg */
export function LogoMark() {
  return (
    <svg viewBox="0 0 512 512" width="100%" height="100%">
      <rect width="512" height="512" rx="112" fill="#27509b" />
      <g transform="translate(0 14)">
        <circle cx="140" cy="146" r="52" fill="#795a46" /><circle cx="140" cy="146" r="26" fill="#dfc4a0" />
        <circle cx="372" cy="146" r="52" fill="#795a46" /><circle cx="372" cy="146" r="26" fill="#dfc4a0" />
        <ellipse cx="256" cy="268" rx="186" ry="170" fill="#98765a" />
        <circle cx="122" cy="320" r="40" fill="#c8a07c" opacity=".55" /><circle cx="390" cy="320" r="40" fill="#c8a07c" opacity=".55" />
        <circle cx="182" cy="246" r="44" fill="#302f29" /><circle cx="198" cy="228" r="16" fill="#fff" /><circle cx="168" cy="266" r="8" fill="#fff" />
        <circle cx="330" cy="246" r="44" fill="#302f29" /><circle cx="346" cy="228" r="16" fill="#fff" /><circle cx="316" cy="266" r="8" fill="#fff" />
        <ellipse cx="256" cy="340" rx="78" ry="58" fill="#dfc4a0" />
        <ellipse cx="256" cy="314" rx="24" ry="16" fill="#302f29" /><ellipse cx="250" cy="309" rx="7" ry="4" fill="#fff" opacity=".7" />
        <path d="M230 342q26 20 52 0" fill="none" stroke="#302f29" strokeWidth="9" strokeLinecap="round" />
      </g>
    </svg>
  );
}
