// Ansicht der Brettart „kreise“: Mitte antippen, dann einen Punkt, durch den der Kreis laufen soll (oder ziehen). Schnittpunkte werden sofort neue Punkte.
// Nach „Prüfen“ schwenkt von jedem Kreis, der in die Nähe des Kreuzes kommt, der Zirkel dorthin.
import { useMemo, useState } from "react";
import { abstand, gleicherPunkt, type Punkt } from "../../content/knobel";
import { kreisAufbau, kreisZug, KREUZ_GENAU, type KreiseBrett } from "../../content/knobel/art-kreise";
import { Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./kreise.css";

export default function KreiseAnsicht({ brett, stand, onStand }: BrettProps<KreiseBrett>) {
  const flaeche = { ...brett.feld, rand: 0.3 }, zuege = stand.kreise, stelle = JSON.stringify(zuege);
  const { punkte, kreise } = useMemo(() => kreisAufbau(brett, zuege)!, [brett, stelle]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = useAblauf(), { ablauf, tipps = 0 } = useLage(), [hinweis, sag] = useHinweis(stelle), noch = brett.hoechstens - zuege.length;
  const [mitte, setMitte] = useState<{ p: Punkt; zu: string } | null>(null), [zug, setZug] = useState<[Punkt, Punkt] | null>(null), m = mitte?.zu === stelle ? mitte.p : null;
  const kreuz = brett.kreuz, fertig = ablauf?.status === "ok", name = (p: Punkt) => { const i = brett.punkte.findIndex((q) => gleicherPunkt(q, p)); return i < 0 ? null : String.fromCharCode(65 + i); };

  const zeichne = (a: Punkt, b: Punkt) => {
    setMitte(null);
    if (gleicherPunkt(a, b)) return;
    if (noch <= 0) { sag(`Alle ${brett.hoechstens} Kreise sind gezeichnet. „Zurück“ nimmt den letzten weg.`); return; }
    const neu = [...zuege, kreisZug(a, b)];
    if (!kreisAufbau(brett, neu)) { sag("Diesen Kreis gibt es schon."); return; }
    onStand?.({ art: "kreise", kreise: neu });
  };
  const tippe = (p: Punkt) => {
    if (m) { zeichne(m, p); return; }
    if (noch <= 0) { sag(`Alle ${brett.hoechstens} Kreise sind gezeichnet. „Zurück“ nimmt den letzten weg.`); return; }
    setMitte({ p, zu: stelle });
  };
  return (
    <MitFuss
      klasse="knb-kreise" spielt={!!onStand} hinweis={hinweis} noch={noch} von={brett.hoechstens} wort={["Kreis", "Kreise"]}
      mehr={m ? <p className="knb-noch">Mitte gewählt. Durch welchen Punkt soll der Kreis?</p> : undefined}
      feld={
        <Ebene
          klasse="knb-karte-kreise" flaeche={flaeche} erlaubt={punkte} spielt={!!onStand} fuss={FUSS} sag={(p) => (name(p) ? `Punkt ${name(p)}` : `Schnittpunkt ${p.map((x) => x.toFixed(1).replace(".", ",").replace("-", "−")).join(" | ")}`)}
          name={`Karte mit ${brett.punkte.length} Punkten, ${kreise.length} Kreisen und ${punkte.length - brett.punkte.length} Schnittpunkten. Das Kreuz liegt bei ${kreuz.map((x) => x.toFixed(1).replace(".", ",").replace("-", "−")).join(" | ")}.`}
          onTipp={tippe} onAufziehen={(a, b, ende) => { setMitte(null); if (ende) { setZug(null); zeichne(a, b); } else setZug([a, b]); }}
        >
          {({ px, ring }) => {
            const vor = zug ?? (m && ring && !gleicherPunkt(m, ring) ? [m, ring] : null), an = zug?.[0] ?? m;
            return (
              <>
                <Gitter flaeche={flaeche} />
                {kreise.map((k, i) => { const trifft = t === 1 && Math.abs(abstand(k.m, kreuz) - k.r) < KREUZ_GENAU; return <circle key={i} className={"kreis" + (trifft ? " trifft" : "") + (i === kreise.length - 1 ? " neu" : "")} cx={k.m[0]} cy={-k.m[1]} r={k.r} strokeWidth={(trifft ? 4 : 2.2) / px} />; })}
                {vor && <circle className="vorschau" cx={vor[0][0]} cy={-vor[0][1]} r={abstand(vor[0], vor[1])} strokeWidth={2.2 / px} strokeDasharray={`${8 / px} ${6 / px}`} />}
                {t !== null && t < 1 && kreise.map((k, i) => {
                  // Zirkel: vom Randpunkt auf dem kürzeren Weg bis in die Richtung des Kreuzes
                  if (Math.abs(abstand(k.m, kreuz) - k.r) > 0.8) return null;
                  const a = Math.atan2(k.rand[1] - k.m[1], k.rand[0] - k.m[0]), b = Math.atan2(kreuz[1] - k.m[1], kreuz[0] - k.m[0]);
                  let um = b - a; while (um > Math.PI) um -= 2 * Math.PI; while (um < -Math.PI) um += 2 * Math.PI;
                  const w = a + um * teil(t, 0.08, 0.72), p: Punkt = [k.m[0] + k.r * Math.cos(w), k.m[1] + k.r * Math.sin(w)];
                  return <g key={i} className="zirkel" style={{ opacity: 1 - teil(t, 0.85, 1) }}><line x1={k.m[0]} y1={-k.m[1]} x2={p[0]} y2={-p[1]} strokeWidth={2.5 / px} /><circle cx={p[0]} cy={-p[1]} r={4 / px} /></g>;
                })}
                <g className={"ziel" + (fertig && t === 1 ? " da" : "")} transform={`translate(${kreuz[0]} ${-kreuz[1]})`}>
                  {fertig && t !== null && <circle className="schein" r={(6 + 16 * teil(t, 0.72, 1)) / px} strokeWidth={3 / px} style={{ opacity: teil(t, 0.72, 0.8) }} />}
                  <path d={`M${-8 / px} ${-8 / px}L${8 / px} ${8 / px}M${8 / px} ${-8 / px}L${-8 / px} ${8 / px}`} strokeWidth={2.4 / px} />
                </g>
                {punkte.map((p, i) => { const fest = i < brett.punkte.length; return <circle key={p.join()} className={"punkt" + (fest ? " fest" : "") + (an && gleicherPunkt(an, p) ? " mitte" : "")} cx={p[0]} cy={-p[1]} r={(fest ? 6 : 4.5) / px} strokeWidth={1.6 / px} />; })}
                {brett.punkte.map((p, i) => <text key={i} x={p[0] + (p[0] > brett.feld.xMax - 0.6 ? -14 : 14) / px} y={-p[1] - 13 / px} fontSize={Math.max(17 / px, 0.26)} strokeWidth={4 / px}>{String.fromCharCode(65 + i)}</text>)}
                {tipps >= 3 && brett.tippKreis && <circle className="tipp" cx={brett.tippKreis[0]} cy={-brett.tippKreis[1]} r={Math.hypot(brett.tippKreis[2] - brett.tippKreis[0], brett.tippKreis[3] - brett.tippKreis[1])} strokeWidth={3 / px} strokeDasharray={`${7 / px} ${6 / px}`} />}
                {tipps >= 3 && brett.tipp && <circle className="tipp" cx={brett.tipp[0]} cy={-brett.tipp[1]} r={13 / px} strokeWidth={3 / px} strokeDasharray={`${5 / px} ${4 / px}`} />}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
