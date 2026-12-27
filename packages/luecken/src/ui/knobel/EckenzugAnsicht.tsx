// Ansicht der Brettart „eckenzug“: Ecke ziehen oder antippen und dann den neuen Platz. Beim Ziehen ist alles nur Vorschau, der Zug gilt beim Loslassen;
// ein ungültiger Zug federt zurück und bleibt als gestrichelte Form stehen. Nach jedem Zug leuchten die Symmetrieachsen bzw. der Drehpunkt auf.
import { useRef, useState } from "react";
import { gleicherPunkt, type Punkt } from "../../content/knobel";
import { drehpunkt, eckenWeg, symmetrieachsen, viereckHindernis, type EckenzugBrett } from "../../content/knobel/art-eckenzug";
import { alsPunkte, Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./eckenzug.css";

/** Achse über das Viereck hinaus verlängert */
const lang = ([a, b]: [Punkt, Punkt], um = 0.7): [Punkt, Punkt] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[0] - a[0]) / l) * um, y = ((b[1] - a[1]) / l) * um; return [[a[0] - x, a[1] - y], [b[0] + x, b[1] + y]]; };

export default function EckenzugAnsicht({ brett, stand, onStand }: BrettProps<EckenzugBrett>) {
  const flaeche = { xMin: 0, xMax: brett.max, yMin: 0, yMax: brett.max, rand: 0.5 }, zuege = stand.zuege, stelle = JSON.stringify(zuege), weg = eckenWeg(brett, zuege), ecken = weg.at(-1)!;
  const [hinweis, sag] = useHinweis(stelle), noch = brett.zuege - zuege.length, blitz = useZug(stelle, 1.1), t = useAblauf(), { ablauf, tipps = 0 } = useLage();
  const [vor, setVor] = useState<{ i: number; p: Punkt } | null>(null), [schief, setSchief] = useState<Punkt[] | null>(null), offen = useRef<{ i: number; p: Punkt } | null>(null), zeiger = useRef(false);

  const gilt = (i: number, p: Punkt) => {
    offen.current = null;
    setVor(null);
    if (gleicherPunkt(ecken[i], p)) return;
    if (noch <= 0) { sag(`Alle ${brett.zuege} Züge sind gemacht. „Zurück“ nimmt den letzten weg.`); setSchief(null); return; }
    const neu = ecken.map((q, k): Punkt => (k === i ? p : q)), grund = viereckHindernis(neu, brett.halb);
    if (grund) { sag(grund); setSchief(neu); return; }
    onStand?.({ art: "eckenzug", zuege: [...zuege, [i, p[0], p[1]]] });
  };
  const los = () => { zeiger.current = false; if (offen.current) gilt(offen.current.i, offen.current.p); };
  // im Ablauf laufen die Züge als Film, danach und davor steht das Viereck, wie es ist
  const n = zuege.length, laeuft = t !== null && t < 1 && n > 0, s = laeuft ? Math.min(n - 1, Math.floor(t * n)) : 0, u = laeuft ? teil(t * n - s, 0.05, 0.55) : 1;
  const form: Punkt[] = laeuft ? weg[s].map((p, k): Punkt => { const q = weg[s + 1][k]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }) : ecken.map((p, k): Punkt => (vor?.i === k ? vor.p : p));
  const symmetrisch: readonly Punkt[] | null = vor ? null : laeuft ? (u >= 1 ? weg[s + 1] : null) : ecken, hell = laeuft ? 1 : n && blitz < 1 ? 1 : 0.4;
  const achsen = symmetrisch ? symmetrieachsen(symmetrisch).map((x) => lang(x)) : [], drehen = symmetrisch && brett.halb ? drehpunkt(symmetrisch) : null, fertig = ablauf?.status === "ok" && t === 1;
  const name = (i: number) => String.fromCharCode(65 + i);
  return (
    <MitFuss
      klasse="knb-eckenzug" spielt={!!onStand} hinweis={hinweis} noch={noch} von={brett.zuege} wort={["Zug", "Züge"]}
      feld={
        <div className="knb-eckenfang" onPointerDownCapture={() => { zeiger.current = true; }} onPointerUp={los} onPointerCancel={() => { zeiger.current = false; offen.current = null; setVor(null); }}>
          <Ebene
            flaeche={flaeche} erlaubt={{ gitter: 1 }} spielt={!!onStand} fuss={FUSS}
            griffe={onStand ? form.map((p, i) => ({ id: String(i), bei: p, name: `Ecke ${name(i)}`, erlaubt: { gitter: 1, ausser: (q: Punkt) => ecken.some((r, k) => k !== i && gleicherPunkt(q, r)) } })) : []}
            name={`Gitter mit ${brett.max + 1} mal ${brett.max + 1} Punkten. Viereck ${ecken.map((p, i) => `${name(i)} ${p.join(" | ")}`).join(", ")}. Umriss ${brett.umriss.map((p) => p.join(" | ")).join(", ")}.`}
            onGriff={(id, nach) => { const i = Number(id); if (!zeiger.current) { gilt(i, nach); return; } offen.current = { i, p: nach }; setVor(offen.current); }}
          >
            {({ px }) => (
              <>
                <Gitter flaeche={flaeche} punkte />
                {!laeuft && n > 0 && <polygon className="vorher" points={alsPunkte(weg[n - 1])} strokeWidth={1.5 / px} />}
                <polygon className={"viereck" + (fertig ? " da" : "") + (vor ? " vorschau" : "")} points={alsPunkte(form)} strokeWidth={3 / px} />
                <polygon className={"umriss" + (fertig ? " da" : "")} points={alsPunkte(brett.umriss)} strokeWidth={3 / px} strokeDasharray={`${9 / px} ${6 / px}`} />
                {achsen.map(([p, q], i) => <line key={i} className="achse" x1={p[0]} y1={-p[1]} x2={q[0]} y2={-q[1]} strokeWidth={2.5 / px} strokeDasharray={`${11 / px} ${4 / px} ${2 / px} ${4 / px}`} style={{ opacity: hell }} />)}
                {Array.from({ length: brett.max + 1 }, (_, k) => <g key={k} className="achsenzahl" fontSize={Math.max(13 / px, 0.17)}><text x={k} y={Math.max(18 / px, 0.24)}>{k}</text><text x={-Math.max(15 / px, 0.21)} y={-k}>{k}</text></g>)}
                {drehen && <g className="dreh" transform={`translate(${drehen[0]} ${-drehen[1]})`} style={{ opacity: hell }} strokeWidth={2.5 / px}><circle r={3.5 / px} /><path d={`M${-13 / px} 0A${13 / px} ${13 / px} 0 0 1 ${9 / px} ${-9 / px}M${13 / px} 0A${13 / px} ${13 / px} 0 0 1 ${-9 / px} ${9 / px}`} /></g>}
                {hinweis && schief && !vor && <polygon className="schief" points={alsPunkte(schief)} strokeWidth={2.5 / px} strokeDasharray={`${5 / px} ${5 / px}`} />}
                {tipps >= 3 && !laeuft && !fertig && brett.tipp && (() => {
                  const [i, x, y] = brett.tipp, [a, b] = brett.start[i], l = Math.hypot(x - a, y - b), ex = (x - a) / l, ey = -(y - b) / l, r = 14 / px, X = x - ex * r, Y = -y - ey * r, k = 11 / px;
                  return <g className="tipp" strokeWidth={3.5 / px}><line x1={a + ex * r} y1={-b + ey * r} x2={X} y2={Y} /><path d={`M${X - ex * k - ey * k * 0.6} ${Y - ey * k + ex * k * 0.6}L${X} ${Y}L${X - ex * k + ey * k * 0.6} ${Y - ey * k - ex * k * 0.6}`} /><circle cx={x} cy={-y} r={12 / px} /></g>;
                })()}
                {!onStand && form.map((p, i) => <circle key={i} className="ecke" cx={p[0]} cy={-p[1]} r={5 / px} />)}
              </>
            )}
          </Ebene>
        </div>
      }
    />
  );
}
