import type { KiThemeId } from "../../../course/universes/ki";

/**
 * Die Dinge auf dem Forschertisch: je Thema und Klasse eine kleine Zeichnung, Mitte bei 0|0, etwa 20 Einheiten groß.
 * Klassen unterscheiden sich immer in Farbe UND Form. Farben: --k0, --k1, --k2 (ki.css, je Thema gesetzt).
 */
const Apfel = () => (
  <>
    <path d="M0-5.2C2.6-8.4 9.4-7 9.2.2 9 6.4 4.6 9.8 2 9.2.8 8.9-.8 8.9-2 9.2-4.6 9.8-9 6.4-9.2.2-9.4-7-2.6-8.4 0-5.2Z" fill="var(--k0)" />
    <path d="M-6.4-1.4C-6.4-3.6-5-4.8-3.4-4.8" className="ki-glanz" />
    <path d="M0-4.8C-.2-7 .2-8.4 1.2-9.8" className="ki-stiel" />
    <path d="M1-7.4C2.4-10.6 5.4-10.6 7-9.8 5.8-7.2 3.4-6.2 1-7.4Z" fill="var(--ki-blattgruen)" />
  </>
);
const Birne = () => (
  <>
    <path d="M0-8.6C3-8.6 3.6-5.6 4-3 4.4-.6 8.2 1 8.2 5 8.2 8.8 4.4 10.4 0 10.4S-8.2 8.8-8.2 5C-8.2 1-4.4-.6-4-3-3.6-5.6-3-8.6 0-8.6Z" fill="var(--k1)" />
    <path d="M-5.4 5.4C-5.4 3.4-4.4 2.4-3 1.4" className="ki-glanz" />
    <path d="M0-8.2C0-10 .4-11 1.4-12" className="ki-stiel" />
  </>
);
const Sonne = () => (
  <>
    {Array.from({ length: 8 }, (_, i) => (
      <path key={i} d="M0-7.4V-10.4" transform={`rotate(${i * 45})`} stroke="var(--k0)" strokeWidth="2.4" strokeLinecap="round" />
    ))}
    <circle r="6" fill="var(--k0)" />
    <path d="M-3.4-1C-3.2-2.6-2-3.6-.6-3.6" className="ki-glanz" />
  </>
);
const Wolke = () => (
  <>
    <path d="M-6 3.4A4.4 4.4 0 0 1-6.2-5.2 5.6 5.6 0 0 1 4-6.4 4.9 4.9 0 0 1 6 3.4Z" fill="var(--k1)" />
    <path d="M-6.6-1.8C-6.4-3.2-5.4-3.8-4.2-3.8" className="ki-glanz" />
    <path d="M-4.4 5.8-5.6 9M.2 5.8-1 9M4.8 5.8 3.6 9" stroke="var(--k1)" strokeWidth="2.2" strokeLinecap="round" />
  </>
);
/** Pinguin auf der Marke seiner Art: Rotband (Kreis), Blaustirn (Quadrat), Gelbfuß (Dreieck). */
const Pinguin = ({ k }: { k: number }) => (
  <>
    {k === 0 && <circle r="10.5" fill="var(--k0)" />}
    {k === 1 && <rect x="-10" y="-10" width="20" height="20" rx="4" fill="var(--k1)" />}
    {k === 2 && <path d="M0-12.4 11.8 9.4H-11.8Z" fill="var(--k2)" stroke="var(--k2)" strokeWidth="2.4" strokeLinejoin="round" />}
    <g transform={k === 2 ? "translate(0 1.4) scale(.8)" : undefined}>
      <path d="M0-8C4-8 5.4-5 5.4-1.6 5.4 4.4 3.8 7.4 0 7.4S-5.4 4.4-5.4-1.6C-5.4-5-4-8 0-8Z" fill="#26313c" />
      <path d="M0-3.4C2.6-4.6 3.6-2.6 3.6.6 3.6 4.4 2.4 6.2 0 6.2S-3.6 4.4-3.6.6C-3.6-2.6-2.6-4.6 0-3.4Z" fill="#fffaf0" />
      <circle cx="-1.7" cy="-3.6" r=".9" fill="#fffaf0" />
      <circle cx="1.7" cy="-3.6" r=".9" fill="#fffaf0" />
      <path d="M-1.2-2.6H1.2L0-.8Z" fill="#f2a23a" />
      <path d="M-3.2 7.4H-.8M.8 7.4H3.2" stroke="#f2a23a" strokeWidth="1.6" strokeLinecap="round" />
      {k === 0 && <path d="M-3.8.2Q0 2 3.8.2" stroke="var(--k0)" strokeWidth="1.8" fill="none" />}
      {k === 1 && <path d="M-3-6Q0-8.4 3-6" stroke="#8ec7f2" strokeWidth="1.8" fill="none" strokeLinecap="round" />}
    </g>
  </>
);
const Bluete = ({ k }: { k: number }) => (
  <>
    {k === 0
      ? Array.from({ length: 5 }, (_, i) => <circle key={i} cy="-5.6" r="4.6" fill="var(--k0)" transform={`rotate(${i * 72})`} />)
      : Array.from({ length: 6 }, (_, i) => <path key={i} d="M0 0C-4.4-4.4-2.4-8.6 0-11 2.4-8.6 4.4-4.4 0 0Z" fill="var(--k1)" transform={`rotate(${i * 60})`} />)}
    <circle r="3.6" fill={k === 0 ? "#f7d774" : "#7a4a24"} />
  </>
);
const Kugel = () => (
  <>
    <circle r="8.4" fill="var(--k0)" />
    <path d="M-5-1.6C-4.8-4-3.2-5.2-1.2-5.4" className="ki-glanz" />
  </>
);
const Stein = () => (
  <>
    <rect x="-7.8" y="-7.8" width="15.6" height="15.6" rx="3.4" fill="var(--k1)" />
    <path d="M-4.6-1V-4.6H-1" className="ki-glanz" />
  </>
);
/** Marke mit Ziffer: ohne Glanz, damit 0 und 1 klar zu lesen sind. */
const Ziffer = ({ k }: { k: number }) => (
  <>
    {k === 0 ? <circle r="9.4" fill="var(--k0)" /> : <rect x="-8.8" y="-8.8" width="17.6" height="17.6" rx="3.6" fill="var(--k1)" />}
    <text className="ki-ziffer" y="5.6" textAnchor="middle">
      {k}
    </text>
  </>
);

export function Ding({ theme, k }: { theme: KiThemeId; k: number }) {
  switch (theme) {
    case "obst":
      return k ? <Birne /> : <Apfel />;
    case "tage":
    case "wetter":
      return k ? <Wolke /> : <Sonne />;
    case "pinguin":
      return <Pinguin k={k} />;
    case "blumen":
      return <Bluete k={k} />;
    case "logik":
      return <Ziffer k={k} />;
    default:
      return k ? <Stein /> : <Kugel />;
  }
}

/** Testobjekt: Papierkärtchen auf der Spitze, mit Fragezeichen, bis eine Klasse feststeht. */
export function Karte({ theme, k }: { theme: KiThemeId; k: number | null | undefined }) {
  const open = k === null || k === undefined;
  return (
    <>
      <rect className={`ki-karte ${open ? "is-open" : `c${k}`}`} x="-9" y="-9" width="18" height="18" rx="3" transform="rotate(45)" />
      {open ? (
        <text className="ki-frage" y="5" textAnchor="middle">
          ?
        </text>
      ) : (
        <g transform="scale(.72)">
          <Ding theme={theme} k={k} />
        </g>
      )}
    </>
  );
}

/** Kleine Zeichnung im Text (Legende, Tabelle). */
export function Zeichen({ theme, k, test }: { theme: KiThemeId; k: number | null; test?: boolean }) {
  return (
    <svg className="ki-zeichen" viewBox="-14 -14 28 28" aria-hidden="true" focusable="false">
      {test ? <Karte theme={theme} k={k} /> : <Ding theme={theme} k={k ?? 0} />}
    </svg>
  );
}
