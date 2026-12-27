// Ansicht der Brettart „schwester“: ein eigenes Dreieck neben dem grauen, oder eine Ecke des Dreiecks versetzen. Nach „Prüfen“ löst sich eine Kopie des
// grauen, wandert, dreht sich, klappt bei Bedarf um und wächst, bis ihre längste Seite auf der des eigenen Dreiecks liegt: Dann sieht man, ob die Form passt.
import { useEffect, useState } from "react";
import { gleicherPunkt, type Punkt, type Zelle } from "../../content/knobel";
import { doppelteGroesse, eigeneEcken, gleicheForm, type SchwesterBrett } from "../../content/knobel/art-schwester";
import { alsPunkte, Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { massstab, zwischen } from "./GitterTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./schwester.css";

function Melde({ was, an }: { was: string | null; an: (was: string | null) => void }) { useEffect(() => { an(was); }, [was, an]); return null; }

/** längste Seite von p (an der kürzesten Seite) nach q, dazu die dritte Ecke in Teilen dieser Seite: u längs, v quer (Vorzeichen = Drehsinn) */
function lage([a, b, c]: readonly Punkt[]) {
  const d = (p: Punkt, q: Punkt) => Math.hypot(p[0] - q[0], p[1] - q[1]), ecken = [{ e: a, gegen: d(b, c) }, { e: b, gegen: d(a, c) }, { e: c, gegen: d(a, b) }].sort((x, y) => y.gegen - x.gegen), [r, q, p] = [ecken[0].e, ecken[2].e, ecken[1].e], l = d(p, q);
  // p liegt an der kürzesten Seite r p: ihr gegenüber liegt q
  const x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l, rx = r[0] - p[0], ry = r[1] - p[1];
  return { p, l, w: Math.atan2(y, x), u: (rx * x + ry * y) / l, v: (ry * x - rx * y) / l };
}
/** graues Dreieck auf dem Weg zum eigenen: erst wandern und drehen, dann umklappen, dann wachsen */
function unterwegs(grau: readonly Punkt[], eigen: readonly Punkt[], t: number): Punkt[] {
  const g = lage(grau), e = lage(eigen), s = teil(t, 0.05, 0.42), klapp = teil(t, 0.42, 0.62), wachs = teil(t, 0.62, 0.88), um = Math.atan2(Math.sin(e.w - g.w), Math.cos(e.w - g.w));
  const p = zwischen(g.p, e.p, s), w = g.w + um * s, l = g.l + (e.l - g.l) * wachs, v = Math.sign(g.v) === Math.sign(e.v) ? g.v : g.v * (1 - 2 * klapp), hin = (a: number, b: number): Punkt => [p[0] + l * (a * Math.cos(w) - b * Math.sin(w)), p[1] + l * (a * Math.sin(w) + b * Math.cos(w))];
  return [p, hin(1, 0), hin(g.u, v)];
}

export default function SchwesterAnsicht({ brett, stand, onStand }: BrettProps<SchwesterBrett>) {
  const { xMax, yMax, grau, mal, fest } = brett, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: 0.74 }, ecken = stand.ecken, stelle = JSON.stringify(ecken), [hinweis, sag] = useHinweis(stelle), t = useAblauf(), { ablauf } = useLage(), [gewaehlt, setGewaehlt] = useState<string | null>(null), [zurueck, setZurueck] = useState("");
  const eigen = eigeneEcken(brett, stand), ganz = eigen.length === 3 && doppelteGroesse(eigen) > 0, voll = fest ? 2 : 3, ok = ablauf?.status === "ok", versetzt = mal ? -1 : ecken.findIndex((p, i) => !gleicherPunkt(p, grau[i])), gw = gewaehlt !== null && ecken[Number(gewaehlt)] ? Number(gewaehlt) : null;
  const gib = (e: Zelle[], mit?: boolean) => onStand?.({ art: "schwester", ecken: e }, mit);
  const zieh = (i: number, nach: Punkt, mit: boolean) => {
    const neu = ecken.map((p, k): Zelle => (k === i ? [nach[0], nach[1]] : mal ? p : grau[k]));
    setZurueck(!mal && versetzt >= 0 && versetzt !== i ? JSON.stringify(neu) : "");
    gib(neu, mit);
  };
  const tippe = (p: Punkt) => {
    if (!mal) sag("Zieh eine Ecke oder tippe sie zuerst an.");
    else if (ecken.length >= voll) sag("Zieh eine Ecke an eine andere Stelle.");
    else if (!eigen.some((q) => gleicherPunkt(p, q))) gib([...ecken, [p[0], p[1]]]);
  };
  const kopie = t !== null && ganz ? unterwegs(grau, eigen, t) : null, passt = ganz && gleicheForm(grau, eigen), text = (l: readonly (readonly number[])[]) => l.map((p) => p.join(" | ")).join(", ");
  const wort = zurueck === stelle ? "Nur eine Ecke darf wandern. Die andere ist zurückgesprungen." : gw !== null ? "Tippe auf die neue Stelle." : !mal ? (versetzt < 0 ? "Zieh eine Ecke an eine andere Stelle." : "Grau siehst du das Dreieck von vorher.") : ecken.length < voll ? `Noch ${["", "eine Ecke", "zwei Ecken", "drei Ecken"][voll - ecken.length]}.` : "Die Ecken kannst du ziehen.";
  return (
    <MitFuss
      klasse="knb-gitterbrett knb-schwester" spielt={!!onStand} hinweis={hinweis}
      mehr={<><p className="knb-noch">{wort}</p>{gw !== null && mal && <button type="button" className="knb-wegknopf" onClick={() => gib(ecken.filter((_, i) => i !== gw))}>Wegnehmen</button>}</>}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={{ gitter: 1, ausser: (p) => gleicherPunkt(p, fest) }} spielt={!!onStand} fuss={FUSS} zeigeGriffe={false} onTipp={tippe}
          griffe={onStand ? ecken.map((p, i) => ({ id: String(i), bei: p, name: `Ecke ${i + 1}`, erlaubt: { gitter: 1, ausser: (q: Punkt) => (mal ? eigen : ecken).some((r) => !gleicherPunkt(r, p) && gleicherPunkt(q, r)) || (!mal && grau.some((r, k) => k !== i && gleicherPunkt(q, r))) } })) : []}
          onGriff={(id, nach, mit) => zieh(Number(id), nach, mit)}
          name={`Gitter mit x von 0 bis ${xMax} und y von 0 bis ${yMax}. ${mal ? "Graues Dreieck" : "Dreieck vorher"} ${text(grau)}.${fest ? ` Feste Ecke ${fest.join(" | ")}.` : ""} Eigenes Dreieck: ${text(eigen) || "noch keine Ecke"}.`}
        >
          {({ px, gewaehlt: g, zieht }) => {
            const k = massstab(px, 46), an = g ?? zieht;
            return (
              <>
                <Melde was={g} an={setGewaehlt} />
                <Gitter flaeche={flaeche} />
                <Achsen xMax={xMax} yMax={yMax} px={px} />
                <polygon className="graues" points={alsPunkte(grau)} strokeWidth={2.4 * k} />
                {eigen.length === 3 ? <polygon className={"eigenes" + (ok && t === 1 ? " gut" : "")} points={alsPunkte(eigen)} strokeWidth={3.4 * k} /> : eigen.length === 2 && <polyline className="eigenes" points={alsPunkte(eigen)} strokeWidth={3.4 * k} />}
                {kopie && <polygon className={"kopie" + (t === 1 ? (passt ? " passt" : " daneben") : "")} points={alsPunkte(kopie)} strokeWidth={3 * k} strokeDasharray={`${7 * k} ${6 * k}`} />}
                {fest && <g className="festpunkt" transform={`translate(${fest[0]} ${-fest[1]}) scale(${k})`}><rect x={-8} y={-8} width={16} height={16} rx={3} strokeWidth={2} /></g>}
                {ecken.map((p, i) => <g key={i} className={"marke" + (an === String(i) ? " wahl" : "")} transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}>{an === String(i) && <circle r={16} strokeWidth={2.4} strokeDasharray="5 4" />}<circle className="ecke" r={8} strokeWidth={1.8} /></g>)}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
