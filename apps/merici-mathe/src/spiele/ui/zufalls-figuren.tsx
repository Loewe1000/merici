// Gezeichnete Verdächtige des Zufalls-Detektivs (kleine Tiergesichter, reines SVG, keine Bilddateien).
import type { Figur } from "../zufallsdetektiv";

const AUGE = "#26201c";

function Augen({ y = 32, x = 10, r = 3.2 }: { y?: number; x?: number; r?: number }) {
  return (
    <>
      <circle cx={32 - x} cy={y} r={r} fill={AUGE} />
      <circle cx={32 + x} cy={y} r={r} fill={AUGE} />
      <circle cx={33 - x} cy={y - 1} r={r / 3} fill="#fff" />
      <circle cx={33 + x} cy={y - 1} r={r / 3} fill="#fff" />
    </>
  );
}

const Nase = ({ y = 42 }: { y?: number }) => <path d={`M28 ${y}q4 -3 8 0q-1 5 -4 5t-4 -5`} fill={AUGE} />;

function Kopf({ figur }: { figur: Figur }) {
  switch (figur) {
    case "fuchs": return (<>
      <path d="M10 30 L8 4 L27 16 Z M54 30 L56 4 L37 16 Z" fill="#e2702c" />
      <path d="M13 22 L12 10 L22 17 Z M51 22 L52 10 L42 17 Z" fill="#5c3018" />
      <path d="M32 12 C54 12 60 34 56 40 L32 60 L8 40 C4 34 10 12 32 12Z" fill="#e2702c" />
      <path d="M8 40 Q20 36 32 48 Q44 36 56 40 L32 60Z" fill="#fdf3e6" />
      <Augen y={32} /><Nase y={48} />
    </>);
    case "dachs": return (<>
      <circle cx="13" cy="17" r="8" fill="#3b3a40" /><circle cx="51" cy="17" r="8" fill="#3b3a40" />
      <path d="M32 10 C52 10 60 30 54 42 C48 54 40 60 32 60 C24 60 16 54 10 42 C4 30 12 10 32 10Z" fill="#f4f1ec" />
      <path d="M18 13 C24 26 26 40 22 46 C14 40 8 30 14 18Z M46 13 C40 26 38 40 42 46 C50 40 56 30 50 18Z" fill="#3b3a40" />
      <circle cx="21" cy="32" r="3.6" fill="#fff" /><circle cx="43" cy="32" r="3.6" fill="#fff" />
      <Augen y={32} x={11} r={2.4} /><Nase y={48} />
    </>);
    case "eule": return (<>
      <path d="M10 8 L24 14 L12 28Z M54 8 L40 14 L52 28Z" fill="#7c5a3a" />
      <ellipse cx="32" cy="35" rx="24" ry="25" fill="#9a7148" />
      <circle cx="22" cy="30" r="11" fill="#fbf2da" /><circle cx="42" cy="30" r="11" fill="#fbf2da" />
      <Augen y={30} x={10} r={4.6} />
      <path d="M28 39 L36 39 L32 48Z" fill="#f0a531" />
      <path d="M22 52q4 3 8 0q4 3 8 0q2 1 4 0" fill="none" stroke="#6b4a2c" strokeWidth="2" />
    </>);
    case "kater": return (<>
      <path d="M9 30 L10 6 L28 17Z M55 30 L54 6 L36 17Z" fill="#8a909b" />
      <path d="M14 20 L14 12 L22 17Z M50 20 L50 12 L42 17Z" fill="#e8a9ae" />
      <ellipse cx="32" cy="36" rx="23" ry="22" fill="#8a909b" />
      <ellipse cx="32" cy="46" rx="11" ry="8" fill="#eceef2" />
      <Augen y={32} /><path d="M29 41h6l-3 4z" fill="#d9737f" />
      <path d="M20 45 L4 42 M20 49 L6 52 M44 45 L60 42 M44 49 L58 52" stroke="#4d525c" strokeWidth="1.6" fill="none" />
    </>);
    case "biber": return (<>
      <circle cx="12" cy="18" r="7" fill="#7a4b2a" /><circle cx="52" cy="18" r="7" fill="#7a4b2a" />
      <ellipse cx="32" cy="34" rx="24" ry="23" fill="#9a6238" />
      <ellipse cx="32" cy="45" rx="14" ry="10" fill="#e6c7a2" />
      <rect x="26.5" y="49" width="5.5" height="11" rx="1" fill="#fff" stroke="#8a8a8a" /><rect x="32" y="49" width="5.5" height="11" rx="1" fill="#fff" stroke="#8a8a8a" />
      <Augen y={29} /><Nase y={40} />
    </>);
    case "igel": return (<>
      <path d="M4 44 L9 34 L2 28 L12 24 L8 14 L20 16 L20 5 L29 12 L34 2 L39 12 L48 5 L47 17 L58 14 L53 25 L62 29 L55 35 L60 45 L48 46 Z" fill="#6d4c34" />
      <ellipse cx="32" cy="39" rx="19" ry="19" fill="#f0d5b0" />
      <Augen y={35} x={8} r={3} /><Nase y={47} />
    </>);
    case "frosch": return (<>
      <circle cx="18" cy="17" r="11" fill="#57a445" /><circle cx="46" cy="17" r="11" fill="#57a445" />
      <ellipse cx="32" cy="39" rx="27" ry="20" fill="#57a445" />
      <circle cx="18" cy="16" r="7" fill="#fff" /><circle cx="46" cy="16" r="7" fill="#fff" />
      <Augen y={16} x={14} r={3.6} />
      <path d="M13 40 Q32 56 51 40" fill="none" stroke="#1f4a18" strokeWidth="3" strokeLinecap="round" />
      <circle cx="28" cy="33" r="1.5" fill="#1f4a18" /><circle cx="36" cy="33" r="1.5" fill="#1f4a18" />
    </>);
    case "baer": return (<>
      <circle cx="14" cy="17" r="10" fill="#5d4030" /><circle cx="50" cy="17" r="10" fill="#5d4030" />
      <circle cx="14" cy="17" r="4.5" fill="#c99a76" /><circle cx="50" cy="17" r="4.5" fill="#c99a76" />
      <circle cx="32" cy="36" r="24" fill="#77523c" />
      <ellipse cx="32" cy="45" rx="12" ry="10" fill="#e3c4a3" />
      <Augen y={31} /><Nase y={40} />
      <path d="M32 45v5q-3 3 -6 1 M32 50q3 3 6 1" fill="none" stroke={AUGE} strokeWidth="1.6" />
    </>);
  }
}

/** Gesicht mit Detektivmütze für den Täter (mit `huetchen`) */
export function Gesicht({ figur, groesse = 56 }: { figur: Figur; groesse?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={groesse} height={groesse} aria-hidden="true" className="zdk-gesicht">
      <Kopf figur={figur} />
    </svg>
  );
}
