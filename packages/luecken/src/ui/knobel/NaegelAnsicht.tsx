// Ansicht der Brettart „naegel“: ein Band um den Nagel mit dem Ring und zwei eigene Nägel. Eingeschlossene Nägel leuchten sofort, auch im grauen
// Dreieck. Nach dem Lösen bekommen nacheinander alle Nägel unter beiden Bändern einen Ring.
import { gleicherPunkt, type Punkt } from "../../content/knobel";
import { doppelt, dreieckVon, naegelVon, type NaegelBrett } from "../../content/knobel/art-naegel";
import type { Zelle } from "../../content/knobel";
import { alsPunkte, Ebene } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./naegel.css";

export default function NaegelAnsicht({ brett, stand, onStand }: BrettProps<NaegelBrett>) {
  const { xMax, yMax, grau, fest } = brett, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: 0.74 }, ecken = stand.ecken, [hinweis, sag] = useHinweis(JSON.stringify(ecken)), t = useAblauf(), { ablauf } = useLage();
  const eigen = dreieckVon(brett, stand), ganz = eigen.length === 3 && doppelt(eigen) > 0, g = naegelVon(brett, grau), e = ganz ? naegelVon(brett, eigen) : { innen: [], rand: [] };
  const da = (liste: readonly Zelle[], x: number, y: number) => liste.findIndex((p) => p[0] === x && p[1] === y), ok = ablauf?.status === "ok" && t !== null;
  const setze = (p: Punkt) => {
    if (ecken.length === 2) { sag("Zieh eine Ecke an eine andere Stelle."); return; }
    if (!eigen.some((q) => gleicherPunkt(q, p))) onStand?.({ art: "naegel", ecken: [...ecken, [p[0], p[1]]] });
  };
  const text = (l: readonly (readonly number[])[]) => l.map((p) => p.join(" | ")).join(", ");
  return (
    <MitFuss
      klasse="knb-naegel" spielt={!!onStand} hinweis={hinweis}
      mehr={<p className="knb-noch">{ecken.length === 0 ? "Tippe zwei Nägel an." : ecken.length === 1 ? "Noch ein Nagel, dann ist das Dreieck fertig." : ganz ? "Die blauen Ecken kannst du ziehen." : "Das ist kein Dreieck."}</p>}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={{ gitter: 1, ausser: (p) => gleicherPunkt(p, fest) }} spielt={!!onStand} fuss={FUSS}
          griffe={onStand ? ecken.map((p, i) => ({ id: String(i), bei: p, name: `Ecke ${i + 1}`, erlaubt: { gitter: 1, ausser: (q: Punkt) => eigen.some((r, k) => k !== i && gleicherPunkt(q, r)) } })) : []}
          name={`Nagelbrett. Graues Dreieck ${text(grau)}, innen ${g.innen.length} Nägel. Nagel mit Ring ${fest.join(" | ")}. Eigene Ecken: ${text(ecken) || "keine"}${ganz ? `, innen ${e.innen.length} Nägel` : ""}.`}
          onTipp={setze} onGriff={(id, nach, mit) => onStand?.({ art: "naegel", ecken: ecken.map((p, i): Zelle => (i === Number(id) ? [nach[0], nach[1]] : p)) }, mit)}
        >
          {({ px }) => {
            const k = Math.max(1, px / 46) / px, naegel: Zelle[] = [];
            for (let y = 0; y <= yMax; y++) for (let x = 0; x <= xMax; x++) naegel.push([x, y]);
            const ring = (liste: readonly Zelle[], x: number, y: number) => { const i = da(liste, x, y); return i < 0 || !ok ? 0 : teil(t!, 0.05 + (0.75 * i) / liste.length, 0.15 + (0.75 * i) / liste.length); };
            return (
              <>
                <rect className="holz" x={-0.72} y={-yMax - 0.72} width={xMax + 1.44} height={yMax + 1.44} rx={0.2} strokeWidth={2 / px} />
                <Achsen xMax={xMax} yMax={yMax} px={px} />
                <polygon className="graues" points={alsPunkte(grau)} strokeWidth={5 * k} />
                {eigen.length === 3 ? <polygon className={"band" + (ok && t === 1 ? " da" : "")} points={alsPunkte(eigen)} strokeWidth={5 * k} /> : eigen.length === 2 && <polyline className="band" points={alsPunkte(eigen)} strokeWidth={5 * k} />}
                {naegel.map(([x, y]) => {
                  const hell = da(g.innen, x, y) >= 0 || da(e.innen, x, y) >= 0, r = Math.max(ring(g.rand, x, y), ring(e.rand, x, y));
                  return <g key={`${x} ${y}`} className={"nagel" + (hell ? " hell" : "")} transform={`translate(${x} ${-y}) scale(${k})`}>{hell && <circle className="schein" r={9} />}<circle className="kopf" r={hell ? 5.4 : 3.4} strokeWidth={1.4} />{r > 0 && <circle className="randring" r={7.5} strokeWidth={2.6} style={{ opacity: r }} />}</g>;
                })}
                <g transform={`translate(${fest[0]} ${-fest[1]}) scale(${k})`} className="festnagel"><circle className="reif" r={11} strokeWidth={3.4} /><circle r={5} strokeWidth={0} /></g>
                {!onStand && ecken.map((p, i) => <circle key={i} className="ecke" cx={p[0]} cy={-p[1]} r={6 * k} />)}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
