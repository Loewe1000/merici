// Logo-Zeichen der App (Quadrat im Kopf, auf der Anmeldeseite groß); das Gerüst steht in common.tsx (Logo).

/** Logo (Merici Musik): weiße Achtelnote auf Markenviolett; wie public/icon.svg */
export function LogoMark() {
  return (
    <svg viewBox="0 0 512 512" width="100%" height="100%">
      <rect width="512" height="512" rx="112" fill="#6a3fa6" />
      <g fill="#fff">
        <path d="M137.5 394A64 46 -24 1 1 254.5 342A64 46 -24 1 1 137.5 394z" />
        <rect x="232" y="120" width="30" height="236" rx="6" />
        <path d="M262 120c8 60 104 76 104 164 0 38-22 66-50 92 18-48 8-84-54-120z" />
      </g>
    </svg>
  );
}
