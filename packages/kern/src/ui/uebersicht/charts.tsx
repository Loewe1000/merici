// Kleine Grafiken der fachübergreifenden Ansichten (SVG, ohne Bibliothek). Immer mit Text daneben oder aria-label, nie Farbe allein.
import type { KindGesamt, MatrixZelle } from "../../shared/kennzahlen";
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
