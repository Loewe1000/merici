// Zeichen aller Fächer (Quadrat im Kopf, auf der Anmeldeseite groß): das Merici-M mit Punkt auf der Fachfarbe. Gleiche Maße wie
// public/icon.svg (branding/icons-bauen.mjs). Die Farben kommen aus --fach (theme.css der App) und --on-fach (thema.css); der
// Rückfall auf die Bedienfarbe gilt, solange eine App eine der beiden Variablen nicht setzt. Das Gerüst steht in common.tsx (Logo).
export function LogoMark() {
  return (
    <svg viewBox="0 0 512 512" width="100%" height="100%">
      <rect width="512" height="512" rx="112" style={{ fill: "var(--fach, var(--accent))" }} />
      <path d="M124 404V148L256 300L388 148V404" fill="none" strokeWidth="68" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--on-fach, var(--on-accent, #fff))" }} />
      <circle cx="256" cy="420" r="32" style={{ fill: "var(--on-fach, var(--on-accent, #fff))" }} />
    </svg>
  );
}
