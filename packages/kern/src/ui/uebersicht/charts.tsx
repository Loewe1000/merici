// Kleine Grafiken der fachübergreifenden Ansichten (SVG, ohne Bibliothek). Immer mit Text daneben oder aria-label, nie Farbe allein.
import type { KindGesamt, MatrixZelle, SchuleHeatZelle, SchuleV4Jahrgang, SchuleVerlaufWoche } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import { wocheText } from "./text";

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

/** Verlauf der Übungstage je Woche für ein Fach (bis 12 Wochen); Ferienwochen sind schraffiert hinterlegt */
export function VerlaufReihe({ fach, verlauf }: { fach: string; verlauf: KindGesamt["verlauf"] }) {
  const breite = 14;
  const hoch = 36;
  const max = Math.max(5, ...verlauf.map((w) => w.tage[fach] ?? 0));
  const beschreibung = verlauf.map((w) => `${wocheText(w.ab)}: ${w.ferien ? "Ferien" : `${w.tage[fach] ?? 0} Tage`}`).join("; ");
  return (
    <svg className="ue-verlauf" viewBox={`0 0 ${verlauf.length * breite} ${hoch}`} width={verlauf.length * breite} height={hoch} role="img" aria-label={`${fachName(fach)}, Übungstage je Woche. ${beschreibung}`}>
      {verlauf.map((w, i) => {
        const n = w.tage[fach] ?? 0;
        const h = n === 0 ? 1 : Math.max(3, Math.round((n / max) * (hoch - 4)));
        return (
          <g key={w.ab}>
            {w.ferien && <rect x={i * breite} y="0" width={breite - 1} height={hoch} className="ue-ferien" />}
            <rect x={i * breite + 2} y={hoch - h} width={breite - 5} height={h} rx="1.5" className={n === 0 ? "ue-bar leer" : "ue-bar"}>
              <title>{`${wocheText(w.ab)}: ${w.ferien ? "Ferien" : `${n} Übungstage`}`}</title>
            </rect>
          </g>
        );
      })}
    </svg>
  );
}

/** Aktive Kinder je Woche eines Fachs (Zusammenfassung der Klasse), Spitze nur als Zahl am Rand */
export function KinderReihe({ wochen, fach }: { wochen: readonly { ab: string; aktiveKinder: number }[]; fach: string }) {
  const breite = 14;
  const hoch = 30;
  const max = Math.max(1, ...wochen.map((w) => w.aktiveKinder));
  return (
    <svg className="ue-verlauf" viewBox={`0 0 ${Math.max(1, wochen.length) * breite} ${hoch}`} width={Math.max(1, wochen.length) * breite} height={hoch} role="img" aria-label={`${fachName(fach)}, aktive Kinder je Woche: ${wochen.map((w) => `${wocheText(w.ab)} ${w.aktiveKinder}`).join("; ")}`}>
      {wochen.map((w, i) => {
        const h = w.aktiveKinder === 0 ? 1 : Math.max(3, Math.round((w.aktiveKinder / max) * (hoch - 3)));
        return <rect key={w.ab} x={i * breite + 2} y={hoch - h} width={breite - 5} height={h} rx="1.5" className={w.aktiveKinder === 0 ? "ue-bar leer" : "ue-bar"}><title>{`${wocheText(w.ab)}: ${w.aktiveKinder} Kinder`}</title></rect>;
      })}
    </svg>
  );
}

/** Eine Zelle der Matrix als Punkt plus Text kommt aus text.ts; hier nur der Balken */
export const zelleHatBalken = (z: MatrixZelle): boolean => z.zustand !== "nicht-im-einsatz" && z.wochen.some((n) => n > 0);

// ---------------------------------------------------------------------------------------------------------------------------------------
// Schulübersicht (Paket 12)

/** Aktive Kinder je Woche (Schulübersicht): Ferienwochen sind hinterlegt, die Zahlen stehen im Tooltip und im aria-label, nie nur als Höhe */
export function WochenBalken({ wochen, werte, titel, hoch = 44 }: { wochen: readonly SchuleVerlaufWoche[]; werte: readonly number[]; titel: string; hoch?: number }) {
  const breite = 16;
  const max = Math.max(1, ...werte);
  const beschreibung = wochen.map((w, i) => `${wocheText(w.ab)}: ${w.ferien ? "Ferien" : `${werte[i] ?? 0} Kinder`}`).join("; ");
  return (
    <svg className="ue-verlauf" viewBox={`0 0 ${Math.max(1, wochen.length) * breite} ${hoch}`} width={Math.max(1, wochen.length) * breite} height={hoch} role="img" aria-label={`${titel}. ${beschreibung}`}>
      {wochen.map((w, i) => {
        const n = werte[i] ?? 0;
        const h = n === 0 ? 1 : Math.max(3, Math.round((n / max) * (hoch - 4)));
        return (
          <g key={w.ab}>
            {w.ferien && <rect x={i * breite} y="0" width={breite - 1} height={hoch} className="ue-ferien" />}
            <rect x={i * breite + 2} y={hoch - h} width={breite - 5} height={h} rx="1.5" className={n === 0 ? "ue-bar leer" : "ue-bar"}>
              <title>{`${wocheText(w.ab)}: ${w.ferien ? "Ferien" : `${n} Kinder`}`}</title>
            </rect>
          </g>
        );
      })}
    </svg>
  );
}

/** Heatmap Jahrgang mal Fach (nur Plattform-Admins): jede Zelle nennt den Wert als Text, die Tönung folgt dem Wert; Zellen unter 5 Kindern zeigen keinen Wert */
export function Heatmap({ zellen }: { zellen: readonly SchuleHeatZelle[] }) {
  const faecher = [...new Set(zellen.map((z) => z.fach))];
  const jahrgaenge = [...new Set(zellen.map((z) => z.jahrgang))].sort((a, b) => (a ?? 99) - (b ?? 99));
  const stufe = (a: number | null) => (a === null ? 0 : Math.min(4, Math.max(1, Math.ceil(a * 4))));
  return (
    <table className="ue-heat">
      <caption className="ue-klein">Anteil der Kinder mit Aktivität in den letzten 28 Tagen, je Jahrgang und Fach</caption>
      <thead><tr><th scope="col">Jahrgang</th>{faecher.map((f) => <th key={f} scope="col">{fachName(f)}</th>)}</tr></thead>
      <tbody>
        {jahrgaenge.map((j) => (
          <tr key={String(j)}>
            <th scope="row">{j === null ? "ohne" : j}</th>
            {faecher.map((f) => {
              const z = zellen.find((x) => x.jahrgang === j && x.fach === f);
              if (!z) return <td key={f} className="ue-heat-0" />;
              if (z.zuWenige) return <td key={f} className="ue-heat-0" title="Weniger als 5 Kinder, kein Wert">zu wenige Kinder</td>;
              return <td key={f} className={`ue-heat-${stufe(z.aktivAnteil)}`} title={`${z.kinder} Kinder, aktive Wochen je Kind (Median): ${z.aktiveWochenJeKind ?? 0}`}>{z.aktivAnteil === null ? "" : `${Math.round(z.aktivAnteil * 100)} %`}</td>;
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
