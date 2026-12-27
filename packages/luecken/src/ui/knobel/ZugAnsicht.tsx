// Form „zug“ des Zahlenbretts: Rundkurs von oben, oben der Bahnhof, dazu manchmal eine Brücke. Nach „Prüfen“ fährt der Zug die eingestellten Fahrten
// (bei vielen nur die letzten drei) und hält; knapp daneben zeigt eine Lupe in der Mitte den Halt mit dem erlaubten Stück. Alte Halte bleiben als Marken.
import type { ZahlenBrett } from "../../content/knobel";
import { abweichung, fahrtenVon, halt, type ZugAngabe } from "../../content/knobel/form-zug";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Werteknopf } from "./Werteknopf";
import { WurzelText } from "./WurzelText";
import { useFeldwahl, Zeichnung, Ziffernpult } from "./ZahlenPult";
import "./zug.css";

/** Punkt auf dem Kreis: cm hinter dem Bahnhof (oben), im Uhrzeigersinn */
const ort = (r: number, wo: number): [number, number] => [r * Math.sin((wo / 50) * Math.PI), -r * Math.cos((wo / 50) * Math.PI)];
const LETZTE = 3;

/** Wo ist der Zug zur Zeit t? wo in cm, dran = laufende Fahrt. Lange Fahrten werden auf höchstens eine volle Runde und den Rest gekürzt */
function fahrt(k: number, n: number, t: number): { wo: number; dran: number } {
  const vorher = n > 10 ? n - LETZTE : 0, los = vorher ? 0.3 : 0, ende = 0.8;
  if (t >= ende) return { wo: halt(k, n), dran: n };
  if (t < los) { const x = t / los; return { wo: ((x * x * (300 + halt(k, vorher))) % 100 + 100) % 100, dran: Math.max(1, Math.round(vorher * x)) }; }
  const m = n - vorher, z = ((t - los) / (ende - los)) * m, i = Math.min(m - 1, Math.floor(z)), rest = z - i, weg = 100 * Math.sqrt(k), kurz = (weg % 100) + (weg >= 100 && m < 6 ? 100 : 0);
  return { wo: (halt(k, vorher + i) + kurz * teil(rest, 0, 0.8)) % 100, dran: vorher + i + 1 };
}

export default function ZugAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), zug = brett.zug!, n = fahrtenVon(stand), zeigt = !!onStand || !!imSpiel, zeilen = [...(zettel?.zeilen ?? [])].reverse();
  const faehrt = t !== null && n ? fahrt(zug.k, n, t) : null, da = !!faehrt && t! >= 0.8, d = n ? abweichung(zug.k, n, zug.ziel) : 0, nah = da && Math.abs(d) < 5;
  const alte = [...new Set(zeilen.map((z) => parseInt(z, 10)))].filter((z) => z > 0 && z !== (t === null ? 0 : n)).slice(0, 8);
  return (
    <div className={"knb knb-mitpult knb-zug" + (zug.ziel ? " mit-bruecke" : "")}>
      <div className="zug-oben">
        <Zeichnung lesen={200} start={{ b: 214, h: 214 }} name={`Rundkurs 1 m mit Bahnhof oben${zug.ziel ? `, Brücke ${zug.ziel} cm dahinter` : ""}. Eine Fahrt ist √${zug.k} m lang.${da ? ` Der Zug hält ${halt(zug.k, n!).toFixed(1).replace(".", ",")} cm hinter dem Bahnhof.` : ""}`}>
          {({ b, h }) => {
            const g = Math.min(b, h), f = Math.max(1, Math.min(1.7, g / 300)), r = g / 2 - 27 * f, spur = 13 * f, u = 2 * Math.PI * r, wo = faehrt?.wo ?? 0, belegt: [number, number][] = [ort(r + 20 * f, 0), ...(zug.ziel ? [ort(r + 20 * f, zug.ziel)] : [])];
            const schwellen = Math.round(u / (7 * f)), innen = r - spur - 5 * f;
            // Lok mit Wagen, die Nase zeigt auf die Stelle
            const wagen = (von: number, lang: number, klasse: string) => { const a = wo - (von / u) * 100, e = a - (lang / u) * 100, [x1, y1] = ort(r, a), [x2, y2] = ort(r, e); return <path className={klasse} d={`M${x1} ${y1}A${r} ${r} 0 0 0 ${x2} ${y2}`} strokeWidth={12 * f} />; };
            return (
              <g transform={`translate(${b / 2} ${h / 2})`}>
                <circle className="schwellen" r={r} strokeWidth={spur} strokeDasharray={`${(u / schwellen) * 0.42} ${(u / schwellen) * 0.58}`} />
                <circle className="schiene" r={r - spur * 0.27} strokeWidth={1.6 * f} /><circle className="schiene" r={r + spur * 0.27} strokeWidth={1.6 * f} />
                {zug.ziel > 0 && <g className="bruecke" transform={`rotate(${zug.ziel * 3.6}) translate(0 ${-r})`} strokeWidth={2 * f}><path d={`M${-9 * f} ${-12 * f}V${12 * f}M${9 * f} ${-12 * f}V${12 * f}`} /><path className="mitte" d={`M0 ${-13 * f}V${13 * f}`} /></g>}
                {zug.ziel > 0 && (() => { const [x, y] = ort(r + 19 * f, zug.ziel); return <g className="bogen" transform={`translate(${x} ${y}) scale(${f})`}><path d="M-10 7V-1C-10 -9 10 -9 10 -1V7H6V3C6 -3 -6 -3 -6 3V7Z" /></g>; })()}
                <path className="ziellinie" d={`M0 ${-r - spur * 0.8}V${-r + spur * 0.8}`} strokeWidth={2.4 * f} />
                <g className="bahnhof" transform={`translate(0 ${-r - 17 * f}) scale(${f})`}><path className="dach" d="M-13 0L0 -9L13 0Z" /><rect x={-10} y={0} width={20} height={9} /><rect className="tuer" x={-2.5} y={3} width={5} height={6} /></g>
                {alte.map((z) => {
                  const w = halt(zug.k, z), [x, y] = ort(r, w), [tx, ty] = ort(r + 18 * f, w), frei = belegt.every(([p, q]) => Math.hypot(p - tx, q - ty) > 19 * f);
                  if (frei) belegt.push([tx, ty]);
                  return <g key={z} className="marke"><circle cx={x} cy={y} r={3.6 * f} />{frei && <text x={tx} y={ty + 4.4 * f} fontSize={12.5 * f} textAnchor="middle">{z}</text>}</g>;
                })}
                <g className="lok">{wagen(1, 17 * f, "kopf")}{wagen(21 * f, 13 * f, "wagen")}</g>
                {nah ? <Lupe zug={zug} d={d} r={innen} auf={teil(t!, 0.8, 0.92)} f={f} />
                  : <g className="mitte-text" fontSize={16 * f} textAnchor="middle">
                    {faehrt && !da ? <><text y={-4 * f}>Fahrt</text><text className="gross" y={24 * f} fontSize={28 * f}>{faehrt.dran}</text></>
                      : <><text y={-20 * f}>1 Runde</text><text className="zahl" y={-1 * f}>1 m</text><text y={25 * f}>1 Fahrt</text><WurzelText zahl={zug.k} einheit="m" y={46 * f} g={18 * f} /></>}
                  </g>}
              </g>
            );
          }}
        </Zeichnung>
        {zeigt && <div className="zug-seite">
          <Werteknopf brett={brett} stand={stand} feld={0} wahl={wahl} frei={!!onStand} titel="Fahrten" />
          <div className="zug-zettel" role="group" aria-label="Geprüfte Fahrten"><span>{zettel?.titel}</span>
            <ol>{zeilen.slice(0, 8).map((z, i) => { const [zahl, text] = z.split(" | "); return <li key={zeilen.length - i}><b>{zahl}</b><span>{text}</span></li>; })}</ol>
          </div>
        </div>}
      </div>
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name="Fahrten" ohneStufen />}
    </div>
  );
}

/** Gleis am Ziel stark vergrößert: das erlaubte Stück, die Nase des Zugs und ein Maßstab */
function Lupe({ zug, d, r, auf, f }: { zug: ZugAngabe; d: number; r: number; auf: number; f: number }) {
  const weit = Math.max(zug.erlaubt * 2.4, Math.abs(d) * 1.45), e = (r * 0.92) / weit, x = d * e, breit = zug.erlaubt * e, stueck = [2, 1, 0.5, 0.2, 0.1].find((s) => s * e < r * 0.75) ?? 0.1, passt = Math.abs(d) <= zug.erlaubt, g = r / 60;
  return (
    <g className={"lupe" + (passt ? " passt" : "")} opacity={auf} transform={`scale(${0.6 + 0.4 * auf})`}>
      <clipPath id="zug-lupe"><circle r={r} /></clipPath><circle className="glas" r={r} />
      <g clipPath="url(#zug-lupe)">
        <rect className="erlaubt" x={-breit} y={-23 * g} width={2 * breit} height={46 * g} />
        <path className="schiene" d={`M${-r} ${-9 * g}H${r}M${-r} ${9 * g}H${r}`} strokeWidth={2.4 * g} />
        <path className="ziellinie" d={`M0 ${-26 * g}V${22 * g}`} strokeWidth={2.4 * g} />
        <path className="kopf" d={`M${x - 2 * r - Math.abs(x)} ${-13 * g}H${x - 9 * g}Q${x} ${-13 * g} ${x} 0Q${x} ${13 * g} ${x - 9 * g} ${13 * g}H${x - 2 * r - Math.abs(x)}Z`} />
        <path className="mass" d={`M${(-stueck * e) / 2} ${29 * g}v${8 * g}m0 ${-4 * g}h${stueck * e}m0 ${-4 * g}v${8 * g}`} strokeWidth={1.6 * f} />
        <text y={52 * g} fontSize={Math.max(12, 12.5 * f)} textAnchor="middle">{String(stueck).replace(".", ",")} cm</text>
        <text y={-34 * g} fontSize={Math.max(12, 12.5 * f)} textAnchor="middle">{zug.ziel ? "Brücke" : "Bahnhof"}</text>
      </g>
      <circle className="rand" r={r} strokeWidth={3 * f} />
    </g>
  );
}
