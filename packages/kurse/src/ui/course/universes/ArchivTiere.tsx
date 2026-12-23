/**
 * Die Tiere der Naturstation, schlicht gezeichnet (Kopf von vorn, Feld 32 x 32). Sie stehen in den Spalten `art` vor dem Namen und
 * helfen beim Überfliegen langer Tabellen; der Text daneben bleibt die Angabe.
 */
const AUGE = "#221a14";
const Augen = ({ x = 5, y = 15, r = 1.7 }: { x?: number; y?: number; r?: number }) => (
  <g fill={AUGE}>
    <circle cx={16 - x} cy={y} r={r} />
    <circle cx={16 + x} cy={y} r={r} />
  </g>
);

const TIERE: Record<string, React.ReactNode> = {
  Pinguin: (
    <>
      <path d="M16 2C24 2 28 8 28 16S24 30 16 30 4 24 4 16 8 2 16 2Z" fill="#2b3742" />
      <path d="M16 12C18 2 27 8 25.5 17 24.6 24 20.5 28 16 28S7.4 24 6.5 17C5 8 14 2 16 12Z" fill="#fffaf0" />
      <Augen x={4.8} y={14.5} />
      <path d="M12.5 18H19.5L16 23Z" fill="#f0982c" />
    </>
  ),
  Otter: (
    <>
      <circle cx="6" cy="8" r="3.6" fill="#6f4a30" />
      <circle cx="26" cy="8" r="3.6" fill="#6f4a30" />
      <ellipse cx="16" cy="16" rx="13" ry="12.5" fill="#93643f" />
      <ellipse cx="16" cy="21" rx="9" ry="7.5" fill="#edd6b2" />
      <Augen y={13} />
      <ellipse cx="16" cy="17.5" rx="3.2" ry="2.2" fill={AUGE} />
      <path d="M16 19.7V22.5M12.5 23.5Q16 25.5 19.5 23.5" stroke="#6f4a30" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </>
  ),
  Uhu: (
    <>
      <path d="M4 3 12 7H20L28 3 27 18C27 26 22 30 16 30S5 26 5 18Z" fill="#a5713f" />
      <circle cx="10.5" cy="14.5" r="6" fill="#f6e3bd" />
      <circle cx="21.5" cy="14.5" r="6" fill="#f6e3bd" />
      <circle cx="10.5" cy="14.5" r="4.2" fill="#f0952a" />
      <circle cx="21.5" cy="14.5" r="4.2" fill="#f0952a" />
      <Augen x={5.5} y={14.5} r={2.2} />
      <path d="M13.8 17.5H18.2L16 22.5Z" fill="#4a3524" />
      <path d="M10 25.5Q12 27 14 25.5M18 25.5Q20 27 22 25.5" stroke="#6b4524" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </>
  ),
  Pelikan: (
    <>
      <circle cx="13" cy="11" r="8.5" fill="#fbf5e8" stroke="#cdbfa4" strokeWidth="1" />
      <path d="M8 3.5C9 1 12 .8 14 2" stroke="#cdbfa4" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M14 13 31 17C28 27 20 29.5 14 24 12 22 12 16 14 13Z" fill="#f4b04a" />
      <path d="M13 12.5 31 17 13.5 17Z" fill="#e07f2c" />
      <circle cx="13.5" cy="9.5" r="1.7" fill={AUGE} />
    </>
  ),
  Storch: (
    <>
      <circle cx="13" cy="13" r="9.5" fill="#fffaf0" stroke="#cdbfa4" strokeWidth="1" />
      <path d="M17 11 31.5 17.5 16.5 18.5Z" fill="#d8432c" />
      <circle cx="14.5" cy="12" r="3" fill="#2b3742" />
      <circle cx="15.2" cy="11.6" r="1" fill="#fff" />
      <path d="M5 20C6 27 13 30 19 27L15 21.5Z" fill="#fffaf0" stroke="#cdbfa4" strokeWidth="1" />
    </>
  ),
  Luchs: (
    <>
      <path d="M5 13 5.5 2 12 8H20L26.5 2 27 13C28.5 22 23.5 29 16 29S3.5 22 5 13Z" fill="#d59a55" />
      <path d="M5.5 2 5 .5M26.5 2 27 .5" stroke={AUGE} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M3.5 21 10 19 13 27ZM28.5 21 22 19 19 27Z" fill="#fbf0d8" />
      <ellipse cx="16" cy="22.5" rx="5.5" ry="4.5" fill="#fbf0d8" />
      <Augen y={15.5} />
      <path d="M13.8 19H18.2L16 21.5Z" fill="#a34a34" />
      <path d="M11 9V12M16 8.5V12M21 9V12" stroke="#8a5a28" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  Esel: (
    <>
      <path d="M9 12C4 9 3 3 5 .8 9 1.5 12 5 12 10ZM23 12C28 9 29 3 27 .8 23 1.5 20 5 20 10Z" fill="#8c8f97" />
      <path d="M16 6C22 6 24.5 10 23.5 16 23 21 22 30 16 30S9 21 8.5 16C7.5 10 10 6 16 6Z" fill="#a3a6ae" />
      <ellipse cx="16" cy="25" rx="6.5" ry="5" fill="#f3ead8" />
      <path d="M13 6C14 3 18 3 19 6L17.5 11H14.5Z" fill="#5a5c64" />
      <Augen x={4.6} y={15} />
      <circle cx="13.8" cy="25" r="1" fill="#5a5c64" />
      <circle cx="18.2" cy="25" r="1" fill="#5a5c64" />
    </>
  ),
  Waschbär: (
    <>
      <path d="M4 11 5 3 12 7H20L27 3 28 11C30 21 24 29 16 29S2 21 4 11Z" fill="#8f949c" />
      <path d="M3.5 16C8 10 13 12 16 17 19 12 24 10 28.5 16 26 21 20 21 16 18 12 21 6 21 3.5 16Z" fill="#3b4048" />
      <path d="M6 11.5Q10 8 14 12M26 11.5Q22 8 18 12" stroke="#fffaf0" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="16" cy="23" rx="5" ry="4.5" fill="#fffaf0" />
      <g fill="#fffaf0">
        <circle cx="10.5" cy="15.8" r="1.7" />
        <circle cx="21.5" cy="15.8" r="1.7" />
      </g>
      <ellipse cx="16" cy="21" rx="2.4" ry="1.7" fill={AUGE} />
    </>
  ),
  Fuchs: (
    <>
      <path d="M3 2 13 8H19L29 2 28.5 14 16 30 3.5 14Z" fill="#dd7a30" strokeLinejoin="round" stroke="#dd7a30" strokeWidth="1.5" />
      <path d="M3.5 14C8 14 12 17 16 30 20 17 24 14 28.5 14L16 30Z" fill="#fffaf0" />
      <path d="M4.8 4 9 7.5 5.3 9.5ZM27.2 4 23 7.5 26.7 9.5Z" fill="#5a2f1a" />
      <Augen x={5} y={14} />
      <circle cx="16" cy="27.5" r="2.2" fill={AUGE} />
    </>
  ),
};

/** Zeichnung zu einem Wert der Spalte `art`; unbekannte Arten bekommen keine. */
export function Tier({ art }: { art: unknown }) {
  const bild = typeof art === "string" ? TIERE[art] : undefined;
  return bild ? (
    <svg className="archiv-tier" viewBox="-1 -1 34 33" aria-hidden="true" focusable="false">
      {bild}
    </svg>
  ) : null;
}
