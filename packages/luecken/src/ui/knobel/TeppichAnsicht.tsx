// Teppich zerschneiden: Tippen und Wischen färbt ein Teil, an der Farbgrenze läuft die Schnittlinie. Nach „Prüfen“ rutschen beide Teile in ihre
// beste Lage im neuen Rechteck; unter dem Teppich steht dieses Bild klein weiter da.
import { useId, useMemo, useRef } from "react";
import { Scissors } from "lucide-react";
import { grenzen, verlege, type Lage8 } from "../../content/knobel/deckung";
import { istLoch, teppichLage, teppichTeile, type TeppichBrett, type TeppichLage } from "../../content/knobel/art-teppich";
import type { Zelle } from "../../content/knobel";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import "./teppich.css";

const RAND = 0.17, FUSS = 82;
const mische = (a: number, b: number, t: number) => a + (b - a) * t;

/** Kästchen, die beide Teile in dieser Lage bedecken bzw. frei lassen */
function belegung(a: readonly Zelle[], b: readonly Zelle[], l: TeppichLage) {
  const zahl = new Map<string, number>();
  for (const z of [...a.map((q) => verlege(l.a, q)), ...b.map((q) => verlege(l.b, q))]) zahl.set(z.join("-"), (zahl.get(z.join("-")) ?? 0) + 1);
  const alle = Array.from({ length: l.ziel[0] * l.ziel[1] }, (_, i): Zelle => [i % l.ziel[0], Math.floor(i / l.ziel[0])]);
  return { frei: alle.filter((z) => !zahl.has(z.join("-"))), doppelt: alle.filter((z) => (zahl.get(z.join("-")) ?? 0) > 1) };
}
/** Weg eines Teils von seinem Platz im Teppich in seine Lage im neuen Rechteck */
function reise(zellen: readonly Zelle[], lage: Lage8, t: number, ecke: Zelle, g: number): string {
  const r = grenzen(zellen), mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2, [zx, zy] = verlege(lage, [mx, my]), [k] = lage;
  const x = mische(mx + 0.5, ecke[0] + (zx + 0.5) * g, t), y = mische(my + 0.5, ecke[1] + (zy + 0.5) * g, t), dreh = [0, 90, 180, -90][k % 4] * t, s = mische(1, g, t);
  return `translate(${x * E} ${y * E}) rotate(${dreh}) scale(${s * (k >= 4 ? 1 - 2 * t : 1)} ${s}) translate(${-(mx + 0.5) * E} ${-(my + 0.5) * E})`;
}

export default function TeppichAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<TeppichBrett>) {
  const t = useAblauf(), { ablauf } = useLage(), spielt = !!onStand, id = `knt${useId().replace(/\W/g, "")}`;
  const { spalten, zeilen } = brett, n = spalten * zeilen, lochNr = (i: number) => istLoch(brett, i % spalten, Math.floor(i / spalten));
  const malt = useRef<{ farbe: number; farben: number[] } | null>(null);
  const setze = (i: number, mit: boolean) => {
    const m = malt.current!;
    if (lochNr(i) || m.farben[i] === m.farbe) return;
    m.farben = m.farben.map((f, j) => (j === i ? m.farbe : f));
    onStand?.({ art: "teppich", farben: m.farben }, mit);
  };
  const { svg, zeiger, feld } = useZellen({
    spalten, zeilen, spielt, erstes: Array.from({ length: n }, (_, i) => i).find((i) => !lochNr(i)),
    beginn: (i) => { if (lochNr(i)) return false; malt.current = { farbe: 1 - stand.farben[i], farben: stand.farben }; setze(i, false); },
    weiter: (i) => setze(i, true),
  });
  const teile = useMemo(() => teppichTeile(brett, stand), [brett, stand]);
  const lage = useMemo(() => (ablauf ? teppichLage(brett, stand) : null), [brett, stand, ablauf]);
  const ok = ablauf?.status === "ok";
  // falsch: hin, stehen bleiben, zurück; richtig: zusammen und so bleiben
  const weit = t === null ? 0 : ok ? teil(t, 0.08, 0.6) : lage ? teil(t, 0.04, 0.36) - teil(t, 0.8, 1) : teil(t, 0.05, 0.4) - teil(t, 0.7, 1);
  const g = lage ? Math.min(1, (spalten + 0.3) / lage.ziel[0], (zeilen + 0.3) / lage.ziel[1]) : 1;
  const ecke: Zelle = lage ? [(spalten - lage.ziel[0] * g) / 2, (zeilen - lage.ziel[1] * g) / 2] : [0, 0];
  const da = lage && belegung(teile.a, teile.b, lage);
  const bewegung = (stueck: readonly Zelle[], erstes: boolean) => {
    if (!weit) return undefined;
    if (lage) return reise(erstes ? teile.a : teile.b, erstes ? lage.a : lage.b, weit, ecke, g);
    // zerfallen oder zu groß: die Teile rücken auseinander
    const r = grenzen(stueck), x = (r.x0 + r.x1 + 1) / 2 - spalten / 2, y = (r.y0 + r.y1 + 1) / 2 - zeilen / 2, l = Math.hypot(x, y) || 1;
    return `translate(${(x / l) * 34 * weit} ${(y / l) * 34 * weit})`;
  };
  const stuecke = lage ? [teile.a, teile.b] : teile.stuecke;
  const istEins = (s: readonly Zelle[]) => stand.farben[s[0][1] * spalten + s[0][0]] === 1;

  // Schnittlinie: Kanten zwischen den Farben, die Schere sitzt außen an einem Ende
  const schnitt = Array.from({ length: n }, (_, i) => i).flatMap((i): [number, number, number, number][] => {
    const x = i % spalten, y = Math.floor(i / spalten);
    if (lochNr(i)) return [];
    const anders = (j: number) => !lochNr(j) && stand.farben[j] !== stand.farben[i];
    return [...(x < spalten - 1 && anders(i + 1) ? [[x + 1, y, x + 1, y + 1] as [number, number, number, number]] : []), ...(y < zeilen - 1 && anders(i + spalten) ? [[x, y + 1, x + 1, y + 1] as [number, number, number, number]] : [])];
  });
  const enden = schnitt.flatMap(([a, b, c, d]) => [{ p: [a, b], q: [c, d] }, { p: [c, d], q: [a, b] }]).filter((e, _, alle) => alle.filter((f) => f.p[0] === e.p[0] && f.p[1] === e.p[1]).length === 1);
  const schere = enden.sort((e, f) => e.p[0] - f.p[0] || e.p[1] - f.p[1])[0];
  const winkel = schere ? (Math.atan2(schere.q[1] - schere.p[1], schere.q[0] - schere.p[0]) * 180) / Math.PI : 0;

  /** klein unter dem Teppich: neues Rechteck, nach „Prüfen“ mit den Teilen darin; ist es geschafft, der zerschnittene Teppich */
  const zeigt = t !== null && lage && (ok ? "teppich" : t >= 1 ? "lage" : null), klein: [number, number] = zeigt === "teppich" ? [spalten, zeilen] : lage?.ziel ?? brett.ziele[0];
  const muster = (stueck: readonly Zelle[], eins: boolean) => stueck.map(([x, y]) => (
    <g key={`${x}-${y}`} className={eins ? "eins" : "zwei"}><rect className="stoff" x={x * E} y={y * E} width={E} height={E} /><rect x={x * E} y={y * E} width={E} height={E} fill={`url(#${id}${eins ? "a" : "b"})`} /></g>
  ));
  return (
    <div className="knb knb-teppich" style={masse(spalten + 2 * RAND, zeilen + 2 * RAND, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`${-RAND * E} ${-RAND * E} ${(spalten + 2 * RAND) * E} ${(zeilen + 2 * RAND) * E}`} role="group" aria-label={`Teppich aus ${n - brett.loecher.length} Kästchen`} {...zeiger}>
        <defs>
          <pattern id={`${id}a`} width={E} height={E} patternUnits="userSpaceOnUse"><path className="faden" d="M50 14L86 50L50 86L14 50Z" /><path className="faden" d="M50 38L62 50L50 62L38 50Z" /></pattern>
          <pattern id={`${id}b`} width={E} height={E} patternUnits="userSpaceOnUse"><path className="faden" d="M0 12H100M0 88H100" /><path className="knoten" d="M50 28L72 50L50 72L28 50Z" /><path className="knoten" d="M0 40L10 50L0 60ZM100 40L90 50L100 60Z" /></pattern>
          <pattern id={`${id}d`} width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect className="doppelstrich" width={7} height={18} /></pattern>
        </defs>
        {/* neues Rechteck, erst nach „Prüfen“ */}
        {lage && weit > 0 && <rect className="neu" x={ecke[0] * E} y={ecke[1] * E} width={lage.ziel[0] * g * E} height={lage.ziel[1] * g * E} opacity={weit} />}
        {stuecke.map((s, i) => (
          <g key={i} className={weit > 0 && weit < 1 ? "fliegt" : ""} transform={bewegung(s, istEins(s))}>
            {weit < 1 && <g opacity={1 - weit}>{s.filter(([x]) => x === 0 || x === spalten - 1).map(([x, y]) => <path key={`f${y}${x}`} className="fransen" d={Array.from({ length: 5 }, (_, k) => `M${x ? spalten * E : 0} ${y * E + 12 + k * 19}h${x ? 13 : -13}`).join("")} />)}</g>}
            {muster(s, istEins(s))}
          </g>
        ))}
        {da && weit > 0.95 && <g transform={`translate(${ecke[0] * E} ${ecke[1] * E}) scale(${g})`}>
          {da.doppelt.map(([x, y]) => <g key={`d${x}-${y}`} className="doppelt"><rect className="unter" x={x * E} y={y * E} width={E} height={E} /><rect x={x * E} y={y * E} width={E} height={E} fill={`url(#${id}d)`} /></g>)}
          {da.frei.map(([x, y]) => <rect key={`l${x}-${y}`} className="frei" x={x * E + 5} y={y * E + 5} width={E - 10} height={E - 10} rx={8} />)}
        </g>}
        {weit === 0 && schnitt.length > 0 && <path className="schnitt" d={schnitt.map(([a, b, c, d]) => `M${a * E} ${b * E}L${c * E} ${d * E}`).join("")} />}
        {weit === 0 && schere && <g className="schere" transform={`translate(${schere.p[0] * E} ${schere.p[1] * E}) rotate(${winkel})`}><Scissors x={-34} y={-20} width={40} height={40} strokeWidth={2.4} aria-hidden="true" /></g>}
        {weit === 0 && Array.from({ length: n }, (_, i) => (lochNr(i) ? null : (
          <rect key={i} {...feld(i)} className="feld" x={(i % spalten) * E + 4} y={Math.floor(i / spalten) * E + 4} width={E - 8} height={E - 8} rx={8} aria-label={`Zeile ${Math.floor(i / spalten) + 1}, Spalte ${(i % spalten) + 1}, ${stand.farben[i] ? "Teil 1" : "Teil 2"}`} />
        )))}
      </svg>
      {(spielt || imSpiel) && (
        <div className="fuss">
          {(brett.umriss || zeigt) && (
            <svg className="klein" viewBox={`-6 -6 ${klein[0] * E + 12} ${klein[1] * E + 12}`} style={{ aspectRatio: `${klein[0] * E + 12} / ${klein[1] * E + 12}` }} role="img" aria-label={zeigt === "teppich" ? "der zerschnittene Teppich" : zeigt ? "beste Lage der Teile" : `neuer Teppich, ${klein[0]} breit und ${klein[1]} hoch`}>
              {zeigt === "teppich" ? stuecke.map((s, i) => <g key={i}>{muster(s, istEins(s))}</g>) : <>
                <rect className="neu" width={klein[0] * E} height={klein[1] * E} />
                {zeigt === "lage" && lage && ([[teile.a, lage.a, true], [teile.b, lage.b, false]] as const).map(([z, l, eins]) => <g key={String(eins)}>{muster(z.map((q) => verlege(l, q)), eins)}</g>)}
                {zeigt === "lage" && da?.doppelt.map(([x, y]) => <g key={`${x}-${y}`} className="doppelt"><rect className="unter" x={x * E} y={y * E} width={E} height={E} /><rect x={x * E} y={y * E} width={E} height={E} fill={`url(#${id}d)`} /></g>)}
                <path className="gitter" d={[...Array.from({ length: klein[0] - 1 }, (_, k) => `M${(k + 1) * E} 0V${klein[1] * E}`), ...Array.from({ length: klein[1] - 1 }, (_, k) => `M0 ${(k + 1) * E}H${klein[0] * E}`)].join("")} />
              </>}
            </svg>
          )}
          <p>{zeigt === "teppich" ? "So lief der Schnitt." : zeigt ? "Schraffiert liegt doppelt, leer bleibt frei." : `Tippen oder wischen färbt ein Teil.${brett.umriss ? " Links der neue Teppich." : ""}`}</p>
        </div>
      )}
    </div>
  );
}
