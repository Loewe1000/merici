// Form „nebel“ des Zahlenbretts: oben die Bühne mit Laser und Rauchmelder, darunter das Diagramm mit dem erlaubten Bereich, unten je Zeit ein Zähler.
// Nach „Prüfen“ läuft die Zeit: Die Kurve springt bei jedem Stoß hoch und fällt dazwischen, auf der Bühne wird es neblig, und beim ersten Verstoß hält alles an.
import { useId } from "react";
import { Lock } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { faktor, stoesseVon, verlaufVon, verstoss, type NebelAngabe } from "../../content/knobel/form-nebel";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./nebel.css";

/** Kurve als Punkte [Minute, Stärke] bis zur Minute bis; an den Stößen zwei Punkte übereinander */
function kurve(n: NebelAngabe, stoesse: readonly number[], bis: number, ende?: { i: number; dicht: boolean }): [number, number][] {
  const q = faktor(n), out: [number, number][] = [];
  for (const z of verlaufVon(n, stoesse).slice(0, 6)) {
    if (z.minute > bis) break;
    out.push([z.minute, z.vor]);
    if (ende && ende.i * 10 === z.minute && !ende.dicht) break;
    out.push([z.minute, z.nach]);
    if (ende && ende.i * 10 === z.minute) break;
    for (let k = 1; k <= 12; k++) { const m = Math.min(bis, z.minute + (k * 10) / 12); out.push([m, z.nach * q ** ((m - z.minute) / 10)]); if (m >= bis) break; }
  }
  return out;
}

export default function NebelAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<ZahlenBrett>) {
  const n = brett.nebel!, t = useAblauf(), { geprueft } = useLage(), wahl = useFeldwahl(brett, stand, onStand), st = stoesseVon(stand), zeigt = !!onStand || !!imSpiel, fehler = verstoss(n, st), da = t !== null;
  const schluss = fehler ? fehler.i * 10 : 60, minute = da ? Math.min(schluss, (t / 0.92) * Math.max(schluss, 12)) : 0, ende = fehler ? { i: fehler.i, dicht: fehler.art === "dicht" } : undefined;
  const linie = da ? kurve(n, st, minute, ende) : [], jetzt = linie.at(-1)?.[1] ?? 0, steht = da && minute >= schluss, alt = !da && geprueft ? stoesseVon(geprueft) : null, altEnde = alt ? verstoss(n, alt) : null, alteLinie = alt ? kurve(n, alt, altEnde ? altEnde.i * 10 : 60, altEnde ? { i: altEnde.i, dicht: altEnde.art === "dicht" } : undefined) : [];
  const spitze = Math.max(n.max * 1.22, ...(da && fehler ? [fehler.wert * 1.1] : []), ...alteLinie.map((p) => p[1] * 1.05)), piept = steht && fehler?.art === "dicht", unsichtbar = da && jetzt < n.min - 1e-9;
  return (
    <div className="knb knb-mitpult knb-nebel">
      <Zeichnung lesen={240} start={{ b: 360, h: 260 }} name={`Bühne und Diagramm von Minute 0 bis 60, erlaubt sind ${n.min} bis ${n.max}.${steht ? (fehler ? ` In Minute ${schluss} ist die Nebelstärke ${Math.round(fehler.wert)}.` : " Der Nebel passt eine Stunde lang.") : ""}`}>
        {({ b, h }) => {
          const f = Math.max(1, Math.min(1.8, b / 420, h / 260)), bh = Math.max(58, Math.min(h * 0.32, 190)), x0 = 40 * f, x1 = b - 12 * f, y0 = h - 22 * f, y1 = bh + 10 * f, X = (m: number) => x0 + ((x1 - x0) * m) / 60, Y = (w: number) => y0 - ((y0 - y1) * Math.min(w, spitze * 1.02)) / spitze, pfad = (l: readonly [number, number][]) => l.map(([m, w], i) => `${i ? "L" : "M"}${X(m).toFixed(1)} ${Y(w).toFixed(1)}`).join("");
          return (
            <g>
              <Buehne b={b} h={bh} f={f} dicht={da ? jetzt / n.max : 0} laser={da && !unsichtbar} piept={piept} zeit={t ?? 0} blind={steht && fehler?.art === "duenn"} />
              <rect className="feld" x={x0} y={y1} width={x1 - x0} height={y0 - y1} />
              <rect className="verboten oben" x={x0} y={y1} width={x1 - x0} height={Y(n.max) - y1} /><rect className="verboten" x={x0} y={Y(n.min)} width={x1 - x0} height={y0 - Y(n.min)} />
              {[10, 20, 30, 40, 50].map((m) => <path key={m} className="gitter" d={`M${X(m)} ${y1}V${y0}`} />)}
              <path className="grenze" d={`M${x0} ${Y(n.max)}H${x1}M${x0} ${Y(n.min)}H${x1}`} strokeWidth={1.8 * f} />
              <text className="wert" x={x0 - 5 * f} y={Y(n.max)} fontSize={13.5 * f}>{n.max}</text><text className="wert" x={x0 - 5 * f} y={Y(n.min)} fontSize={13.5 * f}>{n.min}</text>
              <text className="wort" x={x1 - 6 * f} y={(y1 + Y(n.max)) / 2} fontSize={12.5 * f}>Rauchmelder piept</text><text className="wort" x={x1 - 6 * f} y={(y0 + Y(n.min)) / 2} fontSize={12.5 * f}>Laser unsichtbar</text>
              <path className="achse" d={`M${x0} ${y1}V${y0}H${x1}`} strokeWidth={1.5 * f} />
              {[0, 10, 20, 30, 40, 50, 60].map((m) => <text key={m} className="minute" x={X(m)} y={y0 + 11 * f} fontSize={12.5 * f}>{m === 60 && b > 340 ? "60" : m}</text>)}
              {alteLinie.length > 0 && <path className="frueher" d={pfad(alteLinie)} strokeWidth={2 * f} />}
              {linie.length > 0 && <><path className="kurve" d={pfad(linie)} strokeWidth={3 * f} /><circle className={"punkt" + (steht ? (fehler ? " falsch" : " gut") : "")} cx={X(linie.at(-1)![0])} cy={Y(jetzt)} r={5 * f} strokeWidth={2 * f} /></>}
              {n.gesamt !== undefined && !(piept && schluss < 30) && <text className="zahl" x={x0 + 7 * f} y={(y1 + Y(n.max)) / 2} fontSize={13.5 * f}>{st.reduce((a, c) => a + c, 0)} von {n.gesamt} Stößen</text>}
              {steht && fehler && (() => { const text = String(Math.round(fehler.wert)), tb = text.length * 9 * f + 14 * f, x = Math.min(x1 - tb / 2, Math.max(x0 + tb / 2, X(schluss) + (schluss > 45 ? -1 : 1) * (tb / 2 + 8 * f))), y = Math.min(y0 - 14 * f, Math.max(y1 + 13 * f, Y(fehler.wert))); return <g className="schild"><rect x={x - tb / 2} y={y - 12 * f} width={tb} height={24 * f} rx={7 * f} /><text x={x} y={y} fontSize={14.5 * f}>{text}</text></g>; })()}
            </g>
          );
        }}
      </Zeichnung>
      {zeigt && <div className="neb-zaehler" role="group" aria-label="Nebelstöße">
        {brett.felder.map((feld, i) => { const pause = feld.fest !== undefined, hier = stellen?.some(([k]) => k === i); return (
          <div key={i} className={"zelle" + (pause ? " pause" : "") + (hier ? " markiert" : "")}>
            <small>Minute {i * 10}</small>
            {pause ? <span className="ruhe" role="img" aria-label={`Minute ${i * 10}: Pause`}><Lock size={15} aria-hidden="true" />Pause</span>
              : <Stufen name={`Minute ${i * 10}`} wahl={wahl} feld={i} zeigt aus={!onStand}><b role="img" aria-label={`Minute ${i * 10}: ${st[i]}`}>{st[i]}</b></Stufen>}
          </div>
        ); })}
      </div>}
    </div>
  );
}

/** Bühne: links die Laser, oben der Rauchmelder, drei Leute an ihren Instrumenten. dicht = Nebelstärke geteilt durch die obere Grenze */
function Buehne({ b, h, f, dicht, laser, piept, blind, zeit }: { b: number; h: number; f: number; dicht: number; laser: boolean; piept: boolean; blind: boolean; zeit: number }) {
  const id = useId(), m = b / 2, g = h / 74, boden = h - 9 * g, strahl = Math.min(0.95, 0.35 + dicht * 0.6), wo = b - 34 * g;
  const figur = (x: number, was: "gitarre" | "gesang" | "trommel") => (
    <g transform={`translate(${x} ${boden}) scale(${g})`}>
      {was === "trommel" ? <><circle cx={0} cy={-30} r={5.5} /><path d="M-7 -23H7L9 -8H-9Z" /><ellipse cx={0} cy={-8} rx={14} ry={9} /><path className="strich" d="M-9 -19L-17 -25M9 -19L17 -26" /></>
        : <><circle cx={0} cy={-41} r={5.5} /><path d="M-6 -34H6L5 -17L7 0H2L0 -14L-2 0H-7L-5 -17Z" />{was === "gitarre" ? <><ellipse cx={-3} cy={-20} rx={7} ry={5} transform="rotate(-25 -3 -20)" /><path className="strich" d="M2 -22L19 -31M-5 -31L-10 -22M5 -31L12 -27" /></> : <path className="strich" d="M12 0V-34M8 0H16M12 -34L9 -37M5 -31L12 -33M-5 -31L-13 -41" />}</>}
    </g>
  );
  return (
    <g className="buehne">
      <clipPath id={`${id}b`}><rect width={b} height={h} rx={12} /></clipPath>
      <g clipPath={`url(#${id}b)`}>
        <rect className="wand" width={b} height={h} /><rect className="boden" y={boden} width={b} height={h - boden} />
        <g className="laser" opacity={laser ? strahl : 0} strokeWidth={2 * g}>{[0.16, 0.36, 0.58, 0.82].map((y, i) => <path key={y} className={i % 2 ? "zwei" : ""} d={`M${10 * g} ${boden - 8 * g}L${b} ${h * y - 4 * g}`} />)}</g>
        <rect className="geraet" x={3 * g} y={boden - 13 * g} width={12 * g} height={13 * g} rx={2 * g} />
        <g className="leute">{figur(m - 58 * g, "gitarre")}{figur(m, "gesang")}{figur(m + 58 * g, "trommel")}</g>
        <g className="nebel" opacity={Math.min(0.88, dicht * 0.7)}>{Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={(b * (i + 0.5)) / 9 + Math.sin(zeit * 9 + i * 2.1) * 9 * g} cy={h - (8 + ((i * 7) % 5) * 5) * g - dicht * 9 * g} rx={b / 8} ry={(13 + ((i * 5) % 4) * 4) * g * (0.55 + dicht * 0.6)} />)}</g>
        <g className={"melder" + (piept ? " piept" : "")} transform={`translate(${wo} 0) scale(${g})`}><path d="M-11 0H11L8 7H-8Z" /><circle cy={5} r={1.8} />{piept && <path className="ton" d="M-15 5Q-19 10 -15 15M15 5Q19 10 15 15M-21 3Q-27 11 -21 19M21 3Q27 11 21 19" />}</g>
        {blind && <text className="blind" x={9} y={13 * g} fontSize={Math.max(13, 13 * f)}>Laser unsichtbar</text>}
      </g>
    </g>
  );
}
