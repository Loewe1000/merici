// Bezirke ziehen: über freie Felder wischen macht einen Bezirk, in einem Bezirk beginnen lässt ihn wachsen, antippen löst ihn auf. Wer gewinnt,
// zeigt erst „Prüfen“: Dann füllt sich jeder Bezirk mit der Farbe und dem Muster seines Siegers.
import { useId, useRef } from "react";
import { bezirkeVon, gewinnt, nebenan, ordne, type BezirkeBrett } from "../../content/knobel/art-bezirke";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import "./bezirke.css";

const RAND = 0.08;
/** Pizzastück und Nudelteller in der Mitte eines Feldes */
const Pizza = ({ x, y }: { x: number; y: number }) => (
  <g className="pizza" transform={`translate(${x * E + 50} ${y * E + 50})`}><path className="kaese" d="M0 34L-28 -16Q0 -30 28 -16Z" /><path className="rinde" d="M-30 -15Q0 -34 30 -15" /><circle className="salami" cx={-7} cy={-8} r={7} /><circle className="salami" cx={11} cy={-7} r={6} /><circle className="salami" cx={1} cy={11} r={6} /></g>
);
const Nudeln = ({ x, y }: { x: number; y: number }) => (
  <g className="nudeln" transform={`translate(${x * E + 50} ${y * E + 50})`}><path className="nudel" d="M-22 2Q-20 -20 -6 -14T8 -16T22 2M-14 2Q-10 -12 0 -8T14 2" /><path className="schale" d="M-31 3H31Q27 29 10 31H-10Q-27 29 -31 3Z" /></g>
);

export default function BezirkeAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<BezirkeBrett>) {
  const t = useAblauf(), { tipps = 0 } = useLage(), spielt = !!onStand, { spalten, zeilen } = brett, id = `knz${useId().replace(/\W/g, "")}`;
  const zug = useRef<{ nr: number; gebiet: number[]; weg: number[]; neu: boolean; geaendert: boolean } | null>(null);
  const gib = (gebiet: number[], mit: boolean) => onStand?.({ art: "bezirke", gebiet: ordne(gebiet) }, mit);
  const groesse = (gebiet: readonly number[], nr: number) => gebiet.filter((g) => g === nr).length;
  const { svg, zeiger, feld } = useZellen({
    spalten, zeilen, spielt,
    beginn: (i) => {
      const g = stand.gebiet;
      if (g[i]) { zug.current = { nr: g[i], gebiet: g, weg: [i], neu: false, geaendert: false }; return; }
      zug.current = { nr: 65, gebiet: g.map((q, j) => (j === i ? 65 : q)), weg: [i], neu: true, geaendert: true };
      gib(zug.current.gebiet, false);
    },
    weiter: (i) => {
      const z = zug.current!;
      // zurückwischen nimmt das letzte Feld wieder weg
      if (z.geaendert && z.weg.length > 1 && z.weg.at(-2) === i && groesse(z.gebiet, z.nr) > 1) {
        const letztes = z.weg.at(-1)!;
        z.weg = z.weg.slice(0, -1); z.gebiet = z.gebiet.map((q, j) => (j === letztes ? 0 : q)); gib(z.gebiet, true); return;
      }
      if (z.gebiet[i] || groesse(z.gebiet, z.nr) >= brett.groesse || !nebenan(brett, i).some((j) => z.gebiet[j] === z.nr)) return;
      z.gebiet = z.gebiet.map((q, j) => (j === i ? z.nr : q)); z.weg = [...z.weg, i];
      gib(z.gebiet, z.geaendert); z.geaendert = true;
    },
    ende: (gewischt) => {
      const z = zug.current;
      zug.current = null;
      if (!z || gewischt) return;
      const i = z.weg[0];
      if (!z.neu) { gib(stand.gebiet.map((q) => (q === z.nr ? 0 : q)), false); return; }
      // angetippt: gehört das Feld zu genau einem unfertigen Nachbarn, wächst dieser
      const nachbarn = [...new Set(nebenan(brett, i).map((j) => z.gebiet[j]).filter((q) => q && q !== 65 && groesse(z.gebiet, q) < brett.groesse))];
      if (nachbarn.length === 1) gib(z.gebiet.map((q) => (q === 65 ? nachbarn[0] : q)), true);
    },
  });
  const teile = bezirkeVon(stand.gebiet), rand = (felder: readonly number[]) => felder.map((i) => {
    const x = (i % spalten) * E, y = Math.floor(i / spalten) * E, da = new Set(felder);
    return [i % spalten && da.has(i - 1) ? "" : `M${x} ${y}v${E}`, i % spalten < spalten - 1 && da.has(i + 1) ? "" : `M${x + E} ${y}v${E}`, da.has(i - spalten) ? "" : `M${x} ${y}h${E}`, da.has(i + spalten) ? "" : `M${x} ${y + E}h${E}`].join("");
  }).join("");
  const zeigtTipp = spielt && tipps >= 3 && !!brett.tipp;
  return (
    <div className="knb knb-bezirke" style={masse(spalten + 2 * RAND, zeilen + 2 * RAND, spielt || imSpiel ? 46 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`${-RAND * E} ${-RAND * E} ${(spalten + 2 * RAND) * E} ${(zeilen + 2 * RAND) * E}`} role="group" aria-label={`Feld mit ${spalten} Spalten und ${zeilen} Zeilen`} {...zeiger}>
        <defs>
          <pattern id={`${id}r`} width={22} height={22} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={7} height={22} fill="#fff" fillOpacity={0.34} /></pattern>
          <pattern id={`${id}b`} width={25} height={25} patternUnits="userSpaceOnUse"><circle cx={12} cy={12} r={4.5} fill="#fff" fillOpacity={0.42} /></pattern>
        </defs>
        {[...brett.feld].map((_, i) => <rect key={i} className="grund" x={(i % spalten) * E} y={Math.floor(i / spalten) * E} width={E} height={E} />)}
        {teile.map(({ nr, felder }, k) => {
          const sieg = t === null ? 0 : teil(t, (k / teile.length) * 0.85, ((k + 1) / teile.length) * 0.85 + 0.1), rot = gewinnt(brett, felder);
          return (
            <g key={nr} className="bezirk">
              {felder.map((i) => { const m = { x: (i % spalten) * E, y: Math.floor(i / spalten) * E, width: E, height: E }; return (
                <g key={i}><rect className="ton" {...m} />{sieg > 0 && <g opacity={sieg}><rect className={rot ? "rot" : "blau"} {...m} /><rect {...m} fill={`url(#${id}${rot ? "r" : "b"})`} /></g>}</g>
              ); })}
            </g>
          );
        })}
        {[...brett.feld].map((z, i) => {
          const bezirk = teile.find((q) => q.nr === stand.gebiet[i]), verliert = t !== null && t >= 1 && bezirk && gewinnt(brett, bezirk.felder) !== (z === "R"), x = i % spalten, y = Math.floor(i / spalten);
          return <g key={i} className={verliert ? "blass" : ""}>{z === "R" ? <Pizza x={x} y={y} /> : <Nudeln x={x} y={y} />}</g>;
        })}
        {teile.map(({ nr, felder }) => <path key={nr} className="grenze" d={rand(felder)} />)}
        {zeigtTipp && <path className="tipp" d={rand(brett.tipp!)} role="img" aria-label="Bezirk aus dem Tipp" />}
        {t === null && teile.filter(({ felder }) => felder.length !== brett.groesse).map(({ nr, felder }) => (
          <g key={nr} className="schild" transform={`translate(${(felder[0] % spalten) * E + 50} ${Math.floor(felder[0] / spalten) * E + 17})`}><rect x={-42} y={-15} width={84} height={30} rx={15} /><text y={8}>{felder.length} von {brett.groesse}</text></g>
        ))}
        {[...brett.feld].map((z, i) => (
          <rect key={`t${i}`} {...feld(i)} className="feld" x={(i % spalten) * E + 5} y={Math.floor(i / spalten) * E + 5} width={E - 10} height={E - 10} rx={8} aria-label={`Zeile ${Math.floor(i / spalten) + 1}, Spalte ${(i % spalten) + 1}, ${z === "R" ? "Pizza" : "Nudeln"}, ${stand.gebiet[i] ? `Bezirk ${stand.gebiet[i]}` : "frei"}`} />
        ))}
      </svg>
      {(spielt || imSpiel) && <p className={"knb-legende" + (spielt ? "" : " aus")}>Wischen verbindet, Antippen löst auf.</p>}
    </div>
  );
}
