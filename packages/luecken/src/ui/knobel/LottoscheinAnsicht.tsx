// Ansicht der Brettart „lottoschein“: Scheine zum Ankreuzen, darunter ein Lämpchen je möglicher Ziehung. Nach „Prüfen“ laufen alle Ziehungen durch;
// ein Lämpchen antippen zeigt seine Zahlen als Ringe auf allen Scheinen.
import { useMemo, useState } from "react";
import { beste, type LottoscheinBrett, scheinZahlen, treffer, ziehungen } from "../../content/knobel/art-lottoschein";
import { fallLauf, Lampenfeld } from "./Lampenfeld";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./lottoschein.css";

const B = 366, K = 40, ZH = 44, KOPF = 26, L = 4, RAND = 2;
/** Scheine nebeneinander, Zahlen je Zeile auf dem Schein, Höhen */
export function lottoMasse(b: LottoscheinBrett) {
  const spalten = b.zahlen === 9 ? 3 : Math.ceil(b.zahlen / 2), zeilen = Math.ceil(b.zahlen / spalten), n = b.fest.length, w = (B - L) / 2, hoch = KOPF + zeilen * ZH + 7, reihen = Math.ceil(n / 2), scheine = reihen * (hoch + L) - L;
  const faelle = ziehungen(b.zahlen, b.gezogen).length, je = faelle > 70 ? 21 : faelle > 56 ? 18 : faelle > 36 ? 14 : faelle > 24 ? 12 : faelle > 14 ? 10 : faelle, lampen = Math.ceil(faelle / je) * (faelle > 84 ? 17 : faelle > 36 ? 18 : 24) + 8;
  return { spalten, w, hoch, scheine, je, lampen };
}

export default function LottoscheinAnsicht({ brett, stand, onStand, stellen }: BrettProps<LottoscheinBrett>) {
  const { zahlen, richtige, fest } = brett, { kreuze } = stand, { spalten, w, hoch, scheine, je, lampen } = lottoMasse(brett), t = useAblauf(), spielt = !!onStand, zb = (w - 2 * RAND) / spalten;
  const alle = ziehungen(zahlen, brett.gezogen), gut = useMemo(() => beste(brett, kreuze), [brett, kreuze]), fertig = t !== null && t >= 1, lauf = fallLauf(t, alle.length, 3, 0.55);
  const [wahl, setWahl] = useState<{ nr: number; zu: unknown } | null>(null), gemeint = stellen?.[0]?.[0] ?? null, nr = fertig ? (wahl && wahl.zu === stellen ? wahl.nr : gemeint) : lauf.fall, zug = nr === null ? null : alle[nr];
  const ort = (i: number): [number, number] => [(i % 2) * (w + L) + (fest.length % 2 && i === fest.length - 1 ? (w + L) / 2 : 0), Math.floor(i / 2) * (hoch + L)];
  const { svg, zeiger, feld } = useZellen({
    spalten: zahlen, zeilen: fest.length, spielt, erstes: fest.join("").indexOf("."),
    wo: (x, y) => { for (let i = 0; i < fest.length; i++) { const [sx, sy] = ort(i), a = Math.floor((x - sx - RAND) / zb), c = Math.floor((y - sy - KOPF) / ZH), z = c * spalten + a; if (a >= 0 && a < spalten && c >= 0 && z < zahlen) return i * zahlen + z; } return null; },
    beginn: (i) => { if (fest[Math.floor(i / zahlen)][i % zahlen] === ".") onStand?.({ art: "lottoschein", kreuze: kreuze.map((q, k) => (k === i ? 1 - q : q)) }); return false; },
  });
  const satz = t === null ? `${alle.length} mögliche Ziehungen, je ein Lämpchen` : zug ? `Ziehung ${zug.join(", ")}: ${gut[nr!] >= richtige ? `Schein ${fest.findIndex((_, i) => treffer(zahlen, kreuze, i, zug) >= richtige) + 1} hat ${treffer(zahlen, kreuze, fest.findIndex((_, i) => treffer(zahlen, kreuze, i, zug) >= richtige), zug)} Richtige` : "durchgerutscht"}` : fertig ? "Tippe ein Lämpchen an, es zeigt seine Ziehung." : "";
  return (
    <div className="knb knb-lottoschein" style={masse(B / K, (scheine + 6 + lampen) / K, 28)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${scheine}`} style={{ height: `calc(var(--u) * ${scheine / K})` }} role="group" aria-label={`${fest.length} Lottoscheine mit den Zahlen 1 bis ${zahlen}`} {...zeiger}>
        {fest.map((f, i) => {
          const [sx, sy] = ort(i), n = scheinZahlen(zahlen, kreuze, i).length, hat = zug ? treffer(zahlen, kreuze, i, zug) : 0, reicht = !!zug && hat >= richtige;
          return (
            <g key={i} transform={`translate(${sx} ${sy})`}>
              <rect className={"schein" + (reicht ? " reicht" : "")} x={0.8} y={0.8} width={w - 1.6} height={hoch - 1.6} rx={9} strokeWidth={reicht ? 2.6 : 1.5} />
              <text className="kopf" x={9} y={14.5} fontSize={15}>Schein {i + 1}</text>
              <text className={"zahl" + (n === brett.je ? " voll" : "")} x={w - 9} y={14.5} fontSize={15}>{zug ? `${hat} richtig` : `${n} von ${brett.je}`}</text>
              {Array.from({ length: zahlen }, (_, z) => {
                const nummer = i * zahlen + z, an = kreuze[nummer] === 1, zu = f[z] !== ".", x = RAND + (z % spalten) * zb, y = KOPF + Math.floor(z / spalten) * ZH, da = zug?.includes(z + 1);
                return (
                  <g key={z} {...(zu ? { role: "img" } : feld(nummer))} className={"zelle" + (an ? " an" : "") + (zu ? " fest" : "") + (da ? " gezogen" : "")} transform={`translate(${x} ${y})`} aria-label={`Schein ${i + 1}, Zahl ${z + 1}: ${an ? "angekreuzt" : zu ? "gesperrt" : "frei"}${zu && an ? ", fest" : ""}${da ? ", gezogen" : ""}`}>
                    <rect className="grund" x={1.5} y={1.5} width={zb - 3} height={ZH - 3} rx={6} strokeWidth={1.3} />
                    {f[z] === "-" ? <path className="strich" strokeWidth={2} d={`M9 ${ZH - 9}L${zb - 9} 9`} /> : null}
                    {an && <path className="kreuz" strokeWidth={3.4} d={`M${zb / 2 - 14} ${ZH / 2 - 14}l28 28m0 -28l-28 28`} />}
                    <text x={zb / 2} y={ZH / 2 + 0.5} fontSize={20}>{z + 1}</text>
                    {da && <circle className="ring" cx={zb / 2} cy={ZH / 2} r={18.5} strokeWidth={3} />}
                    {zu && an && <path className="schloss" strokeWidth={1.7} transform={`translate(${zb - 8.5} ${ZH - 10})`} d="M-4 -1.2H4V5H-4ZM-2.6 -1.2V-3.4A2.6 2.6 0 0 1 2.6 -3.4V-1.2" />}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div style={{ flex: "none", height: "calc(var(--u) * .15)" }} />
      <Lampenfeld lampen={gut.map((x, i) => (x >= richtige ? { art: "gut", name: `Ziehung ${alle[i].join(", ")}` } : { art: "aus", zeichen: "×", name: `Ziehung ${alle[i].join(", ")}, durchgerutscht` }))} je={je} breite={B} hoehe={lampen} einheit={`(var(--u) / ${K})`} lauf={t === null ? 0 : lauf.lauf} lesbar={fertig} gewaehlt={fertig ? nr : null} onWahl={(k) => setWahl({ nr: k, zu: stellen })} name="Alle Ziehungen" />
      <p className="knb-lampensatz" aria-live="polite">{satz}</p>
    </div>
  );
}
