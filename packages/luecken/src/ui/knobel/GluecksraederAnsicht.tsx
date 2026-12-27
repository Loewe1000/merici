// Form „gluecksraeder“ des Zahlenbretts: zwei Glücksräder beschriften, darunter das Säulenbild ihrer Summen, das sofort mitläuft. Graue Säulen (oder die
// gestrichelte Linie) sind das Ziel. Nach dem Lösen drehen sich beide Räder, die Summe leuchtet im Säulenbild.
import type { KeyboardEvent } from "react";
import type { ZahlenBrett } from "../../content/knobel";
import { raederVon, summenZaehlen } from "../../content/knobel/form-gluecksraeder";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useFeldwahl, Zeichnung, Ziffernpult } from "./ZahlenPult";
import "./gluecksraeder.css";

interface RadProps { x: number; y: number; r: number; texte: readonly string[]; fest?: readonly boolean[]; aktiv?: number; dreh?: number; hell?: number; waehle?: (i: number) => void; name: string }
/** Rad mit gleich großen Feldern, das erste rechts neben dem Zeiger oben */
function Rad({ x, y, r, texte, fest = [], aktiv = -1, dreh = 0, hell = -1, waehle, name }: RadProps) {
  const n = texte.length, w = (2 * Math.PI) / n, punkt = (a: number, s: number) => [Math.sin(a) * s * r, -Math.cos(a) * s * r], klein = r < 40;
  const taste = (e: KeyboardEvent, i: number) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); waehle?.(i); };
  return (
    <g className={"rad" + (klein ? " klein" : "")} transform={`translate(${x} ${y})`}>
      <circle className="reifen" r={r} />
      <g transform={`rotate(${dreh})`}>
        {texte.map((text, i) => {
          const a = i * w - w / 2, [x1, y1] = punkt(a, 0.95), [x2, y2] = punkt(a + w, 0.95), [tx, ty] = punkt(i * w, 0.62), [sx, sy] = punkt(i * w, 0.29), zu = fest[i], darf = waehle && !zu;
          return (
            <g key={i} className={"radfeld" + (i % 2 ? " zwei" : "") + (zu ? " fest" : "") + (i === aktiv ? " aktiv" : "") + (i === hell ? " hell" : "")} {...(darf ? { role: "button", tabIndex: 0, "aria-pressed": i === aktiv, onClick: () => waehle(i), onKeyDown: (e: KeyboardEvent) => taste(e, i) } : { role: "img" })} aria-label={`${name}, Feld ${i + 1}: ${text || "leer"}${zu ? ", fest" : ""}`}>
              <path d={`M0 0L${x1} ${y1}A${0.95 * r} ${0.95 * r} 0 0 1 ${x2} ${y2}Z`} />
              <g transform={`translate(${tx} ${ty}) rotate(${-dreh})`}>
                <text className={text ? "" : "leer"} y={r * 0.13} fontSize={r * (klein ? 0.46 : 0.36)} textAnchor="middle">{text || (klein ? "" : "?")}</text>
              </g>
              {zu && !klein && <path className="schloss" transform={`translate(${sx} ${sy}) rotate(${-dreh}) scale(${Math.max(0.55, r / 150)})`} d="M-6 -1H6V9H-6ZM-3.6 -1V-4.4A3.6 3.6 0 0 1 3.6 -4.4V-1" />}
            </g>
          );
        })}
      </g>
      <circle className="nabe" r={r * 0.09} />{!klein && <path className="zeiger" d={`M${-r * 0.09} ${-r - 7}H${r * 0.09}L0 ${-r * 0.84}Z`} />}
    </g>
  );
}

export default function GluecksraederAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), { links, saeulen, linie, vorlage } = brett.gluecksraeder!, raeder = raederVon(brett, stand), zahl = summenZaehlen(...raeder), soll = new Map(saeulen), zeigt = !!onStand || !!imSpiel;
  const seiten = [{ ab: 0, bis: links, name: "Linkes Rad" }, { ab: links, bis: brett.felder.length, name: "Rechtes Rad" }], halt = [1, 2], schluss = t !== null && t >= 0.8, summe = schluss ? raeder[0][halt[0]]! + raeder[1][halt[1]]! : null;
  const dreh = (k: number, n: number) => (t === null ? 0 : (1 - (1 - teil(t, 0, 0.8)) ** 2) * (720 * (k ? -1 : 1) - (halt[k] * 360) / n));
  const neben = saeulen.length > 12 ? 1 : 2, von = Math.max(2, saeulen[0][0] - neben), bis = saeulen.at(-1)![0] + neben, hoch = Math.max(...saeulen.map(([, a]) => a)) + 2, falsch = stellen?.[0]?.[0];
  const drunter = [...zahl].reduce((a, [s, n]) => a + (s < von ? n : 0), 0), drueber = [...zahl].reduce((a, [s, n]) => a + (s > bis ? n : 0), 0);
  const name = brett.felder[wahl.aktiv]?.titel ?? "";
  return (
    <div className={"knb knb-mitpult knb-gluecksraeder" + (vorlage ? " mit-vorlage" : "")}>
      {vorlage && <Zeichnung lesen={76} start={{ b: 366, h: 66 }} klasse="knb-vorlage" name={`Vorlage: Rad mit ${vorlage[0].join(", ")} und Rad mit ${vorlage[1].join(", ")}`}>
        {({ b, h }) => { const r = Math.min(h / 2 - 2, 60); return <>{vorlage.map((v, k) => <Rad key={k} x={b * (k ? 0.76 : 0.24)} y={h / 2} r={Math.min(r, 39.9)} texte={v.map(String)} name={k ? "Vorlage rechts" : "Vorlage links"} />)}<text className="wort" x={b / 2} y={h / 2 + 5} fontSize={15} textAnchor="middle">Vorlage</text></>; }}
      </Zeichnung>}
      <Zeichnung lesen={170} start={{ b: 366, h: 156 }} rolle="group" klasse="knb-raederpaar" name="Zwei Glücksräder">
        {({ b, h }) => {
          const r = Math.min(b * 0.235, h / 2 - 7);
          return (
            <>
              {seiten.map((s, k) => <Rad key={k} x={b * (k ? 0.75 : 0.25)} y={h / 2 + 4} r={r} name={s.name} texte={stand.texte.slice(s.ab, s.bis)} fest={brett.felder.slice(s.ab, s.bis).map((f) => f.fest !== undefined)} aktiv={onStand ? wahl.aktiv - s.ab : -1} dreh={dreh(k, s.bis - s.ab)} hell={schluss ? halt[k] : -1} waehle={onStand ? (i) => wahl.waehle(s.ab + i) : undefined} />)}
              <text className="plus" x={b / 2} y={h / 2 + 14} fontSize={34} textAnchor="middle">+</text>
            </>
          );
        }}
      </Zeichnung>
      <Zeichnung lesen={130} start={{ b: 366, h: 116 }} klasse="knb-summenbild" name={`Säulen der Summen. Gesucht: ${saeulen.map(([s, a]) => `${s} kommt ${a}-mal`).join(", ")}. Bei dir: ${[...zahl].sort((p, q) => p[0] - q[0]).map(([s, a]) => `${s} kommt ${a}-mal`).join(", ") || "noch nichts"}`}>
        {({ b, h }) => {
          const n = bis - von + 1, eng = b < 560, seite = eng ? 14 : 34, w = Math.min(54, (b - 2 * seite) / n), x0 = (b - n * w) / 2, unten = h - (eng ? 18 : 24), je = Math.min(w * 1.4, (unten - 4) / hoch), schrift = Math.min(18, Math.max(11, w * 0.6));
          return (
            <>
              {Array.from({ length: n }, (_, i) => {
                const s = von + i, x = x0 + i * w, ist = zahl.get(s) ?? 0, ziel = soll.get(s) ?? 0, passt = ist === ziel, viel = ist > hoch;
                return (
                  <g key={s} className={"summe" + (ziel ? "" : " fremd") + (ist && !passt && ist > ziel ? " zuviel" : "") + (s === summe ? " hell" : "") + (s === falsch ? " markiert" : "")}>
                    {!linie && ziel > 0 && <rect className="ziel" x={x + 1} y={unten - ziel * je} width={w - 2} height={ziel * je} />}
                    {Array.from({ length: Math.min(ist, hoch) }, (_, k) => <rect key={k} className={"fall" + (k >= ziel ? " drueber" : "")} x={x + w * 0.16} y={unten - (k + 1) * je + 1.2} width={w * 0.68} height={je - 2} rx={2} />)}
                    {viel && <text className="viel" x={x + w / 2} y={unten - hoch * je + 12} fontSize={12} textAnchor="middle">{ist}</text>}
                    <text className="nr" x={x + w / 2} y={h - 4} fontSize={schrift} textAnchor="middle">{s}</text>
                  </g>
                );
              })}
              <path className="boden" d={`M${x0} ${unten}H${x0 + n * w}`} />
              {linie !== undefined && <path className="linie" d={`M${x0 + (saeulen[0][0] - von) * w} ${unten - linie * je}H${x0 + (saeulen.at(-1)![0] - von + 1) * w}`} />}
              {drunter > 0 && <text className="daneben" x={x0 - 2} y={unten - 5} fontSize={eng ? 12 : 16} textAnchor="end">{drunter}←</text>}
              {drueber > 0 && <text className="daneben" x={x0 + n * w + 1} y={unten - 5} fontSize={eng ? 12 : 16}>→{drueber}</text>}
              {!zahl.size && <text className="leise" x={b / 2} y={linie !== undefined ? (unten - linie * je) / 2 + 4 : 13} fontSize={eng ? 14 : 17} textAnchor="middle">{linie !== undefined ? "So hoch soll jede Säule werden" : "Grau: So oft soll jede Summe kommen"}</text>}
            </>
          );
        }}
      </Zeichnung>
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name={name} />}
    </div>
  );
}
