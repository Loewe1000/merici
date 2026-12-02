// Logo-Zeichen der App (Quadrat im Kopf, auf der Anmeldeseite groß); das Gerüst steht in common.tsx (Logo).

/** Doppeltes M (Merici Mathe): äußeres M weiß, inneres M Sonnengelb – aus zwei parallelen Linien gezeichnet (wie public/icon.svg). */
const LOGO_PATH = "M120 412L120 148L256 306L392 148L392 412";
const LOGO_INNER = "M120.0 412.0L120.0 148.0L256.0 306.0L392.0 148.0L392.0 412.0L298.0 412.0L298.0 401.3L256.0 450.1L214.0 401.3L214.0 412.0Z";
export function LogoMark() {
  return (
    <svg viewBox="0 0 512 512" width="100%" height="100%">
      <defs><clipPath id="logo-inner"><path d={LOGO_INNER} /></clipPath></defs>
      <path d={LOGO_PATH} fill="none" stroke="#fff" strokeWidth="94" strokeLinejoin="round" />
      <path d={LOGO_PATH} fill="none" stroke="#f7cf4f" strokeWidth="94" strokeLinejoin="round" clipPath="url(#logo-inner)" />
      <path d={LOGO_PATH} fill="none" style={{ stroke: "var(--brand)" }} strokeWidth="36" strokeLinecap="square" strokeLinejoin="round" />
    </svg>
  );
}
