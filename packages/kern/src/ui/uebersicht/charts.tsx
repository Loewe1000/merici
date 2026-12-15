// Kleine Grafiken der fachübergreifenden Ansichten (SVG, ohne Bibliothek). Immer mit Text daneben oder aria-label, nie Farbe allein.
import { useEffect, useId, useRef, useState } from "react";
import type { MatrixZelle, SchuleHeatZelle, SchuleV4Jahrgang } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import { datumKurz, kalenderwoche, wocheText } from "./text";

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
// Wochendiagramm: ein Balken je Woche mit Achse. Links stehen 0 und der Höchstwert der Skala, unter den Balken „KW“ mit dem Datum der Woche (nur dort, wo
// Platz ist, immer die letzte), Ferienwochen sind schraffiert hinterlegt, die laufende Woche ist gestrichelt. Das Diagramm füllt die Breite seines
// Rahmens ganz (gemessen, die Schrift bleibt 12 px, über den Balken stehen die Werte, wo Platz ist). Jeder Balken hat einen Tooltip, das ganze Bild ein aria-label mit allen Zahlen. Die Skala gibt der Aufrufer vor.

export interface WochenPunkt { ab: string; wert: number; ferien?: boolean }

/** Wochen vor der ersten Übung weglassen, aber mindestens `mindestens` Wochen behalten (die letzten) */
export function ohneLeerenAnfang<T extends { wert: number }>(punkte: readonly T[], mindestens = 8): T[] {
  const erste = punkte.findIndex((p) => p.wert > 0);
  const ab = Math.max(0, Math.min(erste < 0 ? 0 : erste, punkte.length - mindestens));
  return punkte.slice(ab);
}

/** Breite des Rahmens (px); vor der ersten Messung und ohne ResizeObserver ein vernünftiger Wert */
function useBreite(standard: number): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [breite, setBreite] = useState(standard);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const messe = () => { const b = Math.floor(el.getBoundingClientRect().width); if (b > 0) setBreite(b); };
    messe();
    if (typeof ResizeObserver === "undefined") return;
    const beobachter = new ResizeObserver(messe);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);
  return [ref, breite];
}

export function WochenDiagramm({ punkte, max, einheit, titel, hoch = 56, laufend = false, achse = true, breite: feste, stufen, blatt = false }: {
  punkte: readonly WochenPunkt[];
  /** Höchstwert der Skala (mindestens 1) */
  max: number;
  /** „Kinder“, „Übungstage“: steht im Tooltip und im aria-label */
  einheit: string;
  titel: string;
  hoch?: number;
  /** Die letzte Woche läuft noch (gestrichelt, „laufend“ im Tooltip) */
  laufend?: boolean;
  /** Wochenbeschriftung unter den Balken; bei übereinanderstehenden Reihen nur unter der untersten */
  achse?: boolean;
  /** Feste Breite statt der gemessenen: für den Druck, dessen Rahmen am Bildschirm verborgen ist */
  breite?: number;
  /** Stufen statt Zahlen (Blatt für den Elternabend): `wert` ist die Stelle in dieser Liste. Links steht je Stufe ihr Name auf einer Hilfslinie, nirgends eine Zahl */
  stufen?: readonly { text: string; achse: string }[];
  /** Auf den Blättern für Eltern (Gesprächsbogen, Elternabend): grobe Schraffur, die auch ein Schwarzweißdrucker von einem hellen Balken trennt */
  blatt?: boolean;
}) {
  const muster = useId().replace(/:/g, "");
  const [rahmen, gemessen] = useBreite(360);
  const rahmenBreite = feste ?? gemessen;
  const links = stufen ? 132 : 36;
  const raster = blatt ? 9 : 5;
  // Platz für die Zahlen über den Balken
  const oben = stufen ? 5 : 14;
  const unten = achse ? 30 : 4;
  const n = Math.max(1, punkte.length);
  // Die Balken teilen sich die ganze gemessene Breite (keine Obergrenze), damit Linien und Balken gleich weit reichen
  const balken = Math.max(14, Math.floor((rahmenBreite - links - 2) / n));
  const breite = Math.max(rahmenBreite, links + n * balken + 2);
  const gesamtHoch = oben + hoch + unten + 4;
  const skala = Math.max(1, max);
  // Beschriftung nur, wo Platz ist, bei mehr als 8 Wochen auf jeder Breite gleich: jede zweite Woche, von der letzten aus gezählt
  const schritt = Math.max(n > 8 ? 2 : 1, Math.ceil(46 / balken));
  const zeigeZahlen = balken >= 22 && !stufen;
  const inWorten = (p: WochenPunkt) => (schraffiert(p) ? "Ferien" : stufen ? stufen[p.wert]?.text ?? "" : `${p.wert} ${einheit}`);
  /** Eine Ferienwoche ohne Übung ist schraffiert; hat ein Kind trotzdem geübt, zählt die Woche als normale Woche mit Balken */
  const schraffiert = (p: WochenPunkt) => !!p.ferien && p.wert === 0;
  const beschreibung = punkte.map((p, i) => `${kalenderwoche(p.ab)}${laufend && i === punkte.length - 1 ? " (laufend)" : ""}: ${inWorten(p)}`).join("; ");
  return (
    <div className="ue-diagramm-box" ref={rahmen}>
      <svg className="ue-diagramm" viewBox={`0 0 ${breite} ${gesamtHoch}`} width={breite} height={gesamtHoch} role="img" aria-label={`${titel}. ${stufen ? "" : `Skala 0 bis ${skala}. `}${beschreibung}`}>
        <defs>
          <pattern id={muster} width={raster} height={raster} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2={raster} className="ue-schraffur" /></pattern>
        </defs>
        <g transform={`translate(0 ${oben})`}>
          {stufen
            ? stufen.map((s, i) => {
                const y = hoch + 2 - (i / skala) * (hoch - 2);
                return <g key={s.achse}>{i > 0 && <line x1={links} x2={breite - 2} y1={y} y2={y} className="ue-gitter" />}<text x={links - 6} y={y + 4} textAnchor="end" className="ue-achse-text">{s.achse}</text></g>;
              })
            : <line x1={links} x2={breite - 2} y1="2" y2="2" className="ue-gitter" />}
          <line x1={links} x2={breite - 2} y1={hoch + 2} y2={hoch + 2} className="ue-gitter ue-null" />
          {!stufen && <text x={links - 5} y="11" textAnchor="end" className="ue-achse-text">{skala}</text>}
          {!stufen && <text x={links - 5} y={hoch + 6} textAnchor="end" className="ue-achse-text">0</text>}
          {punkte.map((p, i) => {
            const x = links + i * balken;
            const h = p.wert === 0 ? 1 : Math.max(2, Math.round((p.wert / skala) * (hoch - 2)));
            const lauf = laufend && i === punkte.length - 1;
            const zeigeBeschriftung = achse && (punkte.length - 1 - i) % schritt === 0;
            return (
              <g key={p.ab}>
                {schraffiert(p) && <rect x={x} y="2" width={balken - 1} height={hoch} fill={`url(#${muster})`} className="ue-ferien-flaeche" />}
                <rect x={x + 3} y={hoch + 2 - h} width={Math.max(4, balken - 7)} height={h} rx="1.5" className={(p.wert === 0 ? "ue-bar leer" : "ue-bar") + (lauf ? " laufend" : "")}>
                  <title>{`${kalenderwoche(p.ab)}, ab ${wocheText(p.ab)}${lauf ? " (laufende Woche)" : ""}: ${inWorten(p)}`}</title>
                </rect>
                {zeigeZahlen && p.wert > 0 && <text x={x + (balken - 1) / 2} y={hoch - h - 1} textAnchor="middle" className="ue-balken-zahl" aria-hidden="true">{p.wert}</text>}
                {zeigeBeschriftung && (
                  <text x={x + (balken - 1) / 2} y={hoch + 16} textAnchor="middle" className="ue-achse-text">
                    <tspan x={x + (balken - 1) / 2}>{kalenderwoche(p.ab)}</tspan>
                    <tspan x={x + (balken - 1) / 2} dy="13">{datumKurz(p.ab)}</tspan>
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

/** Legende unter einem Wochendiagramm: kleine Muster mit Wort (als Text, damit sie auch gedruckt und vorgelesen wird) */
export function WochenLegende({ ferien, laufend, leer = false, blatt = false }: { ferien: boolean; laufend: boolean; leer?: boolean; /** wie im Wochendiagramm: helle statt gestrichelte laufende Woche */ blatt?: boolean }) {
  // Ohne Ferienschraffur, laufende Woche oder leere Wochen gibt es nichts zu erklären; „KW“ und Datum stehen an den Balken selbst
  if (!ferien && !laufend && !leer) return null;
  return (
    <ul className="ue-klein ue-legende ue-legende-liste" aria-label="Zeichenerklärung">
      <li><span className="ue-muster ue-muster-balken" aria-hidden="true" />Balken: eine Woche (KW mit Datum des Montags)</li>
      {ferien && <li><span className="ue-muster ue-muster-ferien" aria-hidden="true" />Schraffiert: Ferienwoche ohne Übung</li>}
      {laufend && <li><span className="ue-muster ue-muster-laufend" aria-hidden="true" />{blatt ? "Heller Balken" : "Gestrichelt"}: laufende Woche, noch nicht zu Ende</li>}
      {leer && <li><span className="ue-muster ue-muster-leer" aria-hidden="true" />Flach: nichts geübt</li>}
    </ul>
  );
}
