// Logo-Zeichen der App (Quadrat im Kopf, auf der Anmeldeseite groß); das Gerüst steht in common.tsx (Logo).

/**
 * Logo (Merici Physik): das durchgezogene Merici-M in Weiß mit einem gelben Blitz darauf (Energie), vom M durch einen
 * schmalen orangen Rand getrennt. Grund: Verlauf Orange → Rotbraun (.logo-mark); dieselbe Zeichnung wie public/icon.svg.
 */
export function LogoMark() {
  return (
    <svg viewBox="0 0 512 512" width="100%" height="100%">
      <path d="M120 412V148L256 306L392 148V412" fill="none" stroke="#fff" strokeWidth="70" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M290 150L206 290h60l-26 124 92-152h-62l24-112z" fill="#ffd23f" stroke="#cf5f24" strokeWidth="26" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}
