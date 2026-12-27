// Ansicht der Brettart „gegenbeispiel“: Graph aus ziehbaren Punkten, darunter die Behauptungen als Sprechblasen. Eine widerlegte Blase bekommt einen Riss,
// antippen zeigt am Graphen, wo sie scheitert.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { immerWahr, widerlegt, type GegenbeispielBrett } from "../../content/knobel/art-gegenbeispiel";
import { FUSS, MitFuss } from "./EbenenTeile";
import { Term } from "./Gesetzt";
import { useAblauf, useLage } from "./lage";
import { Spalte, useProfil } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import "./gegenbeispiel.css";

const W = 366, LINKS = 40, RECHTS = 22;
/** Steigungen an den Punkten: 0 an jedem Umkehrpunkt, sonst harmonisches Mittel. So steigt oder fällt die Kurve zwischen zwei Punkten nur. */
export function steigungen(f: readonly number[]): number[] {
  const d = f.slice(1).map((y, i) => y - f[i]);
  return f.map((_, i) => (i === 0 ? d[0] : i === f.length - 1 ? d[i - 1] : d[i - 1] * d[i] > 0 ? (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]) : 0));
}
const kurve = (f: readonly number[], m: readonly number[], x: number): number => {
  const i = Math.max(0, Math.min(f.length - 2, Math.floor(x))), s = x - i;
  return f[i] * (1 + 2 * s) * (1 - s) ** 2 + m[i] * s * (1 - s) ** 2 + f[i + 1] * s * s * (3 - 2 * s) + m[i + 1] * s * s * (s - 1);
};

export default function GegenbeispielAnsicht({ brett, stand, onStand, stellen, geloest }: BrettProps<GegenbeispielBrett>) {
  const { punkte: n, hoch, saetze } = brett, f = stand.hoehen, spielt = !!onStand, t = useAblauf(), { geprueft, alt } = useLage();
  const S = hoch > 2 ? 24 : 35, dx = (W - LINKS - RECHTS) / (n - 1), OBEN = 18, MITTE = OBEN + hoch * S, H = MITTE + hoch * S + 18, X = (x: number) => LINKS + x * dx, Y = (y: number) => MITTE - y * S;
  const { svg, griff, wahl, leiste } = useProfil({
    spielt, hoehen: f, fest: () => false, von: -hoch, bis: hoch, gib: (neu, mit) => onStand?.({ art: "gegenbeispiel", hoehen: neu as number[] }, mit),
    spalte: (x) => { const i = Math.round((x - LINKS) / dx); return i >= 0 && i < n ? i : -1; }, hoehe: (y) => (MITTE - y) / S, name: (i) => `Punkt ${i + 1}`, anfang: "Zieh die Punkte hoch oder runter.",
  });
  // Stufe 3: Risse gehören zum zuletzt geprüften Graphen
  const zu = brett.erst ? (t !== null ? f : geprueft?.art === "gegenbeispiel" ? geprueft.hoehen : null) : f, gleich = f.slice(1).findIndex((y, i) => y === f[i]);
  const wo = saetze.map((s) => (zu && !(zu === f && gleich >= 0) ? widerlegt(zu, s.nr) : null)), blass = !!brett.erst && t === null && alt;
  const [zeigt, setZeigt] = useState<number | null>(null), vorher = useRef<string>("");
  // eine frisch gerissene Blase zeigt ihre Stelle von selbst
  const schluessel = wo.map((w) => (w ? 1 : 0)).join("");
  useEffect(() => { const neu = [...schluessel].findIndex((z, i) => z === "1" && vorher.current[i] !== "1"); if (neu >= 0 && vorher.current) setZeigt(neu); vorher.current = schluessel; }, [schluessel]);
  const m = steigungen(f), aktiv = zeigt !== null && wo[zeigt] && !blass ? zeigt : null;
  const pfad = f.map((y, i) => (i ? `C${X(i - 1 + 1 / 3)},${Y(f[i - 1] + m[i - 1] / 3)} ${X(i - 1 / 3)},${Y(y - m[i] / 3)} ${X(i)},${Y(y)}` : `M${X(0)},${Y(y)}`)).join("");
  /** Stelle im Bild: ein Punkt oder die Nullstelle zwischen zweien */
  const ort = (s: number): [number, number] => {
    if (Number.isInteger(s)) return [X(s), Y(f[s])];
    let a = Math.floor(s), b = a + 1;
    for (let k = 0; k < 24; k++) { const c = (a + b) / 2; if (kurve(f, m, c) * f[Math.floor(s)] > 0) a = c; else b = c; }
    return [X(a), Y(0)];
  };
  const markiert = stellen?.flat() ?? [], platz = saetze.length * 46 + 4;
  return (
    <MitFuss
      klasse="knb-gegenbeispiel" spielt={spielt} mehr={leiste}
      feld={
        <div className="knb" style={{ ...masse(W / 40, H / 40, FUSS + platz), "--gb-n": saetze.length } as CSSProperties}>
          <ul className="gb-saetze">
            {saetze.map((s, i) => {
              const riss = !!wo[i], recht = !!geloest && immerWahr(s.nr);
              return (
                <li key={i}>
                  <button type="button" data-keep-enter disabled={!riss || blass} aria-pressed={aktiv === i} className={"gb-satz" + (riss ? " riss" : "") + (blass ? " blass" : "") + (recht ? " recht" : "") + (aktiv === i ? " an" : "")} onClick={() => setZeigt(aktiv === i ? null : i)}>
                    <b>{s.wer}</b><span>{s.text.split(/(x-Achse|\bf\(x\)|\bf\b)/).map((w, k) => (k % 2 ? w[0] === "f" ? <Term key={k} text={w} /> : <span key={k} className="fest">{w}</span> : w))}</span>
                    {riss && <><svg className="zacken" viewBox="0 0 20 40" preserveAspectRatio="none" aria-hidden="true"><path d="M11,0L6,10L13,18L7,28L12,40" /></svg><span className="visually-hidden">widerlegt</span></>}
                    {recht && <svg className="haken" viewBox="0 0 24 24" aria-label="stimmt immer"><path d="M5,13l5,5l9,-12" /></svg>}
                  </button>
                </li>
              );
            })}
          </ul>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Graph durch die Punkte mit den Höhen ${f.map((y) => String(y).replace("-", "−")).join(", ")}.`}>
            <rect className="blatt" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            {wahl !== null && <Spalte x={X(wahl)} breite={dx} blatt={W} y={4} hoch={H - 8} />}
            <path className="gitter" d={Array.from({ length: 2 * hoch + 1 }, (_, i) => `M${LINKS - 10},${Y(i - hoch)}H${W - 12}`).join("") + f.map((_, i) => `M${X(i)},${OBEN - 6}V${H - 12}`).join("")} />
            <path className="achse" d={`M${LINKS - 16},${Y(0)}H${W - 8}m-7,-4l7,4l-7,4`} /><text className="xname" x={W - 12} y={Y(0) + 13}>x</text>
            {Array.from({ length: 2 * hoch + 1 }, (_, i) => i - hoch).map((y) => <text key={y} className="zahl" x={LINKS - 24} y={Y(y)}>{String(y).replace("-", "−")}</text>)}
            <path className="graph" d={pfad} />
            {f.map((y, i) => <circle key={i} className={"punkt" + (wahl === i ? " gewaehlt" : "") + (markiert.includes(i) ? " markiert" : "")} cx={X(i)} cy={Y(y)} r={7} />)}
            {aktiv !== null && zu === f && <g className="stelle">{wo[aktiv]!.map((s) => { const [x, y] = ort(s); return <circle key={s} cx={x} cy={y} r={13} />; })}</g>}
          </svg>
        </div>
      }
    />
  );
}
