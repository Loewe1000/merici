// Ansicht der Brettart „saeulen“: Antippen stellt eine Säule auf oder nimmt sie weg, Ziehen verschiebt sie. Mit „Prüfen“ wird es dunkel, und die Lampen
// gehen an: Man sieht, wohin das Licht kommt und wo es entweicht. Danach bleiben die Lücken gestrichelt stehen, solange man weiterbaut.
import { useRef, useState } from "react";
import { gleicherPunkt, type Punkt, type Zelle } from "../../content/knobel";
import { einwand, lueckenVon, type SaeulenBrett, type SaeulenStand } from "../../content/knobel/art-saeulen";
import { Ebene } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./saeulen.css";

const RAND = 1.06;
/** wie weit kommt ein Strahl von a in Richtung w: bis zur ersten Säule oder zum Rand */
function reichweite(a: Punkt, w: number, saeulen: readonly Punkt[], b: SaeulenBrett): number {
  const c = Math.cos(w), s = Math.sin(w), bis = (p: number, d: number, min: number, max: number) => (Math.abs(d) < 1e-9 ? Infinity : ((d > 0 ? max : min) - p) / d);
  let weit = Math.min(bis(a[0], c, -RAND, b.xMax + RAND), bis(a[1], s, -RAND, b.yMax + RAND));
  for (const [x, y] of saeulen) { const vx = x - a[0], vy = y - a[1], vor = vx * c + vy * s, quer = vx * s - vy * c; if (vor > 0 && Math.abs(quer) < 1) weit = Math.min(weit, vor - Math.sqrt(1 - quer * quer)); }
  return weit;
}
/** Umriss des hellen Gebiets, höchstens r weit */
function licht(a: Punkt, saeulen: readonly Punkt[], b: SaeulenBrett, r: number): string {
  const winkel = Array.from({ length: 360 }, (_, i) => (i * Math.PI) / 180);
  for (const [x, y] of saeulen) { const m = Math.atan2(y - a[1], x - a[0]), w = Math.asin(1 / Math.hypot(x - a[0], y - a[1])); for (const d of [-w - 1e-5, -w + 1e-5, w - 1e-5, w + 1e-5]) winkel.push((m + d + 4 * Math.PI) % (2 * Math.PI)); }
  for (const x of [-RAND, b.xMax + RAND]) for (const y of [-RAND, b.yMax + RAND]) winkel.push((Math.atan2(y - a[1], x - a[0]) + 2 * Math.PI) % (2 * Math.PI));
  return `M${winkel.sort((u, v) => u - v).map((w) => { const d = Math.min(r, reichweite(a, w, saeulen, b)); return `${(a[0] + d * Math.cos(w)).toFixed(3)} ${(-a[1] - d * Math.sin(w)).toFixed(3)}`; }).join("L")}Z`;
}
/** Randstrahlen der Lücken bis zum Rand des Felds */
const raender = (a: Punkt, saeulen: readonly Punkt[], b: SaeulenBrett) => lueckenVon(a, saeulen).filter((l) => l.breit < 6).flatMap(({ ab, breit }) => [ab, ab + breit]).map((w) => { const d = reichweite(a, w, [], b); return `M${a[0]} ${-a[1]}L${a[0] + d * Math.cos(w)} ${-a[1] - d * Math.sin(w)}`; }).join("");

const Saeule = ({ p, px, klasse = "" }: { p: Punkt; px: number; klasse?: string }) => <g className={`saeule ${klasse}`} transform={`translate(${p[0]} ${-p[1]})`}><circle className="rund" r={1 - 1 / px} strokeWidth={2 / px} /><circle className="innen" r={0.72} strokeWidth={1.5 / px} /><circle className="mitte" r={3 / px} /></g>;

export default function SaeulenAnsicht({ brett, stand, onStand }: BrettProps<SaeulenBrett>) {
  const { xMax, yMax, lampen, gesperrt, hoechstens } = brett, saeulen = stand.saeulen, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), [hinweis, sag] = useHinweis(JSON.stringify(saeulen));
  const [geist, setGeist] = useState<{ p: Punkt; n: number } | null>(null), zug = useRef<{ von: Zelle; gemeldet: boolean } | null>(null);
  const gib = (neu: Zelle[], mit = false) => onStand?.({ art: "saeulen", saeulen: neu }, mit);
  /** Säule, in der dieser Punkt liegt */
  const hier = (p: Punkt) => saeulen.find((s) => Math.hypot(s[0] - p[0], s[1] - p[1]) < 1.01);
  const nein = (p: Punkt, text: string) => { setGeist((g) => ({ p, n: (g?.n ?? 0) + 1 })); sag(text); };
  const tippe = (p: Punkt) => {
    const da = hier(p);
    if (da) { gib(saeulen.filter((s) => s !== da)); return; }
    const grund = einwand(brett, saeulen, p) ?? (saeulen.length >= hoechstens ? `Du hast schon ${hoechstens} Säulen. Nimm eine weg oder zieh sie.` : null);
    if (grund) nein(p, grund); else gib([...saeulen, [p[0], p[1]]]);
  };
  const ziehe = (von: Punkt, nach: Punkt, fertig: boolean) => {
    const z = zug.current ?? (() => { const s = hier(von); return s ? { von: s, gemeldet: false } : null; })();
    zug.current = fertig ? null : z;
    if (!z) { if (fertig) tippe(nach); return; }
    if (gleicherPunkt(z.von, nach)) return;
    const andere = saeulen.filter((s) => !gleicherPunkt(s, z.von)), grund = einwand(brett, andere, nach);
    if (grund) { if (fertig) nein(nach, grund); return; }
    gib(saeulen.map((s): Zelle => (gleicherPunkt(s, z.von) ? [nach[0], nach[1]] : s)), z.gemeldet);
    z.von = [nach[0], nach[1]]; z.gemeldet = true;
  };
  const r = t === null ? 0 : 0.5 + 13 * teil(t, 0.12, 0.85), dunkel = t === null ? 0 : teil(t, 0, 0.2), alt = t === null && geprueft?.art === "saeulen" ? (geprueft as SaeulenStand).saeulen : null, text = (l: readonly (readonly number[])[]) => l.map((p) => p.join(" | ")).join(", ");
  return (
    <MitFuss
      klasse="knb-saeulen" spielt={spielt} hinweis={hinweis}
      mehr={<p className="knb-noch">{saeulen.length ? "Antippen nimmt eine Säule weg, Ziehen verschiebt sie." : "Tippe an, wo eine Säule stehen soll."}</p>}
      feld={
        <Ebene
          flaeche={{ xMin: 0, xMax, yMin: 0, yMax, rand: RAND }} erlaubt={{ gitter: 1 }} spielt={spielt} fuss={FUSS}
          name={`Feld mit ${lampen.length === 1 ? "einer Lampe" : "zwei Lampen"} bei ${text(lampen)}. Gesperrt: ${text(gesperrt)}. Säulen: ${text(saeulen) || "keine"}.`}
          onTipp={tippe} onAufziehen={ziehe}
        >
          {({ px }) => {
            const k = Math.max(1, px / 42) / px;
            return (
              <>
                <rect className="boden" x={-RAND} y={-yMax - RAND} width={xMax + 2 * RAND} height={yMax + 2 * RAND} rx={0.16} />
                {dunkel > 0 && <rect className="nacht" x={-RAND} y={-yMax - RAND} width={xMax + 2 * RAND} height={yMax + 2 * RAND} rx={0.16} style={{ opacity: dunkel }} />}
                {t !== null && lampen.map((l, i) => <path key={i} className={`licht l${i}`} d={licht(l, saeulen, brett, r)} />)}
                {alt && lampen.map((l, i) => <path key={i} className={`rest l${i}`} d={raender(l, alt, brett)} strokeWidth={2.2 / px} strokeDasharray={i ? `${2 / px} ${6 / px}` : `${9 / px} ${6 / px}`} />)}
                <g className={"punkte" + (dunkel > 0.5 ? " nachts" : "")} aria-hidden="true">
                  {Array.from({ length: (xMax + 1) * (yMax + 1) }, (_, i): Punkt => [i % (xMax + 1), Math.floor(i / (xMax + 1))]).filter((p) => !lampen.some((l) => gleicherPunkt(l, p))).map((p) => (gesperrt.some((g) => gleicherPunkt(g, p)) ? <path key={String(p)} className="sperre" d={`M${p[0] - 6.5 * k} ${-p[1] - 6.5 * k}l${13 * k} ${13 * k}m0 ${-13 * k}l${-13 * k} ${13 * k}`} strokeWidth={3 * k} /> : <circle key={String(p)} cx={p[0]} cy={-p[1]} r={2.4 * k} />))}
                </g>
                {saeulen.map((p) => <Saeule key={String(p)} p={p} px={px} />)}
                {t !== null && t >= 0.85 && lampen.map((l, i) => <path key={i} className={`grenze l${i}`} d={raender(l, saeulen, brett)} strokeWidth={3 / px} strokeDasharray={i ? `${2.5 / px} ${6 / px}` : `${10 / px} ${6 / px}`} />)}
                {geist && spielt && <g key={geist.n} className="geist"><Saeule p={geist.p} px={px} /></g>}
                {lampen.map((l, i) => <g key={i} className={`lampe l${i}` + (t !== null ? " an" : "")} transform={`translate(${l[0]} ${-l[1]}) scale(${k})`}><circle className="schein" r={12.5} /><path className="birne" d="M-4.5 6q0-3-2.4-5a7.4 7.4 0 1 1 13.8 0q-2.4 2-2.4 5Z" /><path className="sockel" d="M-4 8.5h8M-3 11h6" /></g>)}
                <g className={dunkel > 0.5 ? "imdunkeln" : undefined}><Achsen xMax={xMax} yMax={yMax} px={px} /></g>
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
