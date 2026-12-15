// Kleine Grafiken der fachübergreifenden Ansichten (SVG, ohne Bibliothek). Immer mit Text daneben oder aria-label, nie Farbe allein.
import { useId } from "react";
import type { MatrixZelle, SchuleHeatZelle, SchuleV4Jahrgang } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import { kalenderwoche, wocheText } from "./text";

/** Vier kleine Balken: Aufgaben der letzten 4 Schulwochen eines Kindes in einem Fach (älteste links) */
export function VierWochen({ wochen }: { wochen: readonly number[] }) {
  const max = Math.max(1, ...wochen);
  return (
    <svg className="ue-vier" viewBox="0 0 28 14" width="28" height="14" role="img" aria-label={`Aufgaben in den letzten 4 Wochen: ${wochen.join(", ")}`}>
      {wochen.map((n, i) => {
        const h = n === 0 ? 1 : Math.max(2, Math.round((n / max) * 12));
        return <rect key={i} x={i * 7} y={13 - h} width="5" height={h} rx="1" className={n === 0 ? "ue-bar leer" : "ue-bar"} />;
      })}
    </svg>
  );
}

/** Eine Zelle der Matrix als Punkt plus Text kommt aus text.ts; hier nur der Balken */
export const zelleHatBalken = (z: MatrixZelle): boolean => z.zustand !== "nicht-im-einsatz" && z.wochen.some((n) => n > 0);

// ---------------------------------------------------------------------------------------------------------------------------------------
// Schulübersicht (Paket 12)

/** Heatmap Jahrgang mal Fach (nur Plattform-Admins): jede Zelle nennt den Wert als Text, die Tönung folgt dem Wert; Zellen unter 5 Kindern zeigen keinen Wert */
export function Heatmap({ zellen }: { zellen: readonly SchuleHeatZelle[] }) {
  const faecher = [...new Set(zellen.map((z) => z.fach))];
  const jahrgaenge = [...new Set(zellen.map((z) => z.jahrgang))].sort((a, b) => (a ?? 99) - (b ?? 99));
  const stufe = (a: number | null) => (a === null ? 0 : Math.min(4, Math.max(1, Math.ceil(a * 4))));
  return (
    <table className="ue-heat">
      <caption className="ue-klein">Anteil der Kinder mit Aktivität in den letzten 28 Tagen, je Jahrgang und Fach. Jede Zelle nennt den Anteil in Prozent, je dunkler, desto höher; „zu wenige Kinder“ heißt weniger als 5.</caption>
      <thead><tr><th scope="col">Jahrgang</th>{faecher.map((f) => <th key={f} scope="col">{fachName(f)}</th>)}</tr></thead>
      <tbody>
        {jahrgaenge.map((j) => (
          <tr key={String(j)}>
            <th scope="row">{j === null ? "ohne" : j}</th>
            {faecher.map((f) => {
              const z = zellen.find((x) => x.jahrgang === j && x.fach === f);
              if (!z) return <td key={f} className="ue-heat-0" />;
              if (z.zuWenige) return <td key={f} className="ue-heat-0" title="Weniger als 5 Kinder, kein Wert">zu wenige Kinder</td>;
              return <td key={f} className={`ue-heat-${stufe(z.aktivAnteil)}`} title={`${z.kinder} Kinder, aktive Wochen je Kind (mittlerer Wert): ${z.aktiveWochenJeKind ?? 0}`}>{z.aktivAnteil === null ? "" : `${Math.round(z.aktivAnteil * 100)} %`}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** V4: aktive Wochen je Kind in einem Jahrgang als Spanne (unteres bis oberes Quartil) mit Median; die Klassen stehen als Punkte darin, alphabetisch, ohne Reihenfolge nach Leistung */
export function Spanne({ jahrgang }: { jahrgang: SchuleV4Jahrgang }) {
  const breite = 220;
  const max = Math.max(1, jahrgang.q3, jahrgang.median, ...jahrgang.klassen.map((k) => k.median)) * 1.15;
  const x = (w: number) => Math.round((w / max) * (breite - 12)) + 6;
  const text = `Jahrgang ${jahrgang.jahrgang}: Median ${jahrgang.median}, Quartile ${jahrgang.q1} bis ${jahrgang.q3}. ${jahrgang.klassen.map((k) => `${k.name} ${k.median}`).join(", ")}`;
  return (
    <svg className="ue-spanne" viewBox={`0 0 ${breite} 24`} width={breite} height="24" role="img" aria-label={text}>
      <line x1="6" x2={breite - 6} y1="12" y2="12" className="ue-achse" />
      <rect x={x(jahrgang.q1)} y="7" width={Math.max(2, x(jahrgang.q3) - x(jahrgang.q1))} height="10" rx="2" className="ue-bar" opacity="0.35" />
      <line x1={x(jahrgang.median)} x2={x(jahrgang.median)} y1="4" y2="20" className="ue-median" />
      {jahrgang.klassen.map((k) => <circle key={k.name} cx={x(k.median)} cy="12" r="3" className="ue-punkt"><title>{`${k.name}: ${k.median}`}</title></circle>)}
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Wochendiagramm: ein Balken je Woche mit Achse. Links stehen 0 und der Höchstwert der Skala, unter den Balken die Kalenderwochen (alle vier Wochen
// und die letzte), Ferienwochen sind schraffiert hinterlegt (die Legende steht als Text darunter), die laufende Woche ist gestrichelt. Jeder Balken
// hat einen Tooltip, das ganze Bild ein aria-label mit allen Zahlen. Die Skala ist immer von außen vorgegeben, damit Reihen vergleichbar bleiben.

export interface WochenPunkt { ab: string; wert: number; ferien?: boolean }

export function WochenDiagramm({ punkte, max, einheit, titel, hoch = 56, balken = 22, laufend = false }: {
  punkte: readonly WochenPunkt[];
  /** Höchstwert der Skala (mindestens 1) */
  max: number;
  /** „Kinder“, „Übungstage“: steht im Tooltip und im aria-label */
  einheit: string;
  titel: string;
  hoch?: number;
  balken?: number;
  /** Die letzte Woche läuft noch (gestrichelt, „laufend“ im Tooltip) */
  laufend?: boolean;
}) {
  const muster = useId().replace(/:/g, "");
  const links = 30;
  const unten = 14;
  const n = Math.max(1, punkte.length);
  const breite = links + n * balken + 4;
  const gesamtHoch = hoch + unten + 4;
  const skala = Math.max(1, max);
  const beschreibung = punkte.map((p, i) => `${kalenderwoche(p.ab)}${laufend && i === punkte.length - 1 ? " (laufend)" : ""}: ${p.ferien ? "Ferien" : `${p.wert} ${einheit}`}`).join("; ");
  return (
    <svg className="ue-diagramm" viewBox={`0 0 ${breite} ${gesamtHoch}`} width={breite} height={gesamtHoch} role="img" aria-label={`${titel}. Skala 0 bis ${skala}. ${beschreibung}`}>
      <defs>
        <pattern id={muster} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" className="ue-schraffur" /></pattern>
      </defs>
      <line x1={links} x2={breite - 2} y1="2" y2="2" className="ue-gitter" />
      <line x1={links} x2={breite - 2} y1={hoch + 2} y2={hoch + 2} className="ue-gitter ue-null" />
      <text x={links - 4} y="9" textAnchor="end" className="ue-achse-text">{skala}</text>
      <text x={links - 4} y={hoch + 5} textAnchor="end" className="ue-achse-text">0</text>
      {punkte.map((p, i) => {
        const x = links + i * balken;
        const h = p.wert === 0 ? 1 : Math.max(2, Math.round((p.wert / skala) * (hoch - 2)));
        const lauf = laufend && i === punkte.length - 1;
        const zeigeBeschriftung = (punkte.length - 1 - i) % 4 === 0;
        return (
          <g key={p.ab}>
            {p.ferien && <rect x={x} y="2" width={balken - 1} height={hoch} fill={`url(#${muster})`} className="ue-ferien-flaeche" />}
            <rect x={x + 3} y={hoch + 2 - h} width={balken - 7} height={h} rx="1.5" className={(p.wert === 0 ? "ue-bar leer" : "ue-bar") + (lauf ? " laufend" : "")}>
              <title>{`${kalenderwoche(p.ab)}, ab ${wocheText(p.ab)}${lauf ? " (laufende Woche)" : ""}: ${p.ferien ? "Ferien" : `${p.wert} ${einheit}`}`}</title>
            </rect>
            {zeigeBeschriftung && <text x={x + (balken - 1) / 2} y={hoch + unten + 2} textAnchor="middle" className="ue-achse-text">{kalenderwoche(p.ab).replace("KW ", "")}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** Legende unter einem Wochendiagramm (als Text, damit sie auch gedruckt und vorgelesen wird) */
export function WochenLegende({ ferien, laufend, kw = true }: { ferien: boolean; laufend: boolean; kw?: boolean }) {
  const teile = [kw ? "Zahlen unter den Balken: Kalenderwoche" : null, ferien ? "schraffiert: Ferien" : null, laufend ? "gestrichelt: laufende Woche, noch nicht zu Ende" : null].filter(Boolean);
  return teile.length ? <p className="ue-klein ue-legende">{teile.join(". ")}.</p> : null;
}
