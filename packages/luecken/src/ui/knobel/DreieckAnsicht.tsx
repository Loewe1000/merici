// Ansicht der Brettart „dreieck“: Winkel antippen, dann die Schnittlinie an der Gegenseite ziehen oder mit − und + Grad für Grad einstellen, „Schneiden“.
// Vor dem Schnitt stehen nur die zwei Winkel an der Ecke da. Nach „Prüfen“ wird Teil für Teil nachgesehen; gleiche Seiten bekommen gleiche Striche.
import { useMemo, useState } from "react";
import { gleicherPunkt, type Punkt } from "../../content/knobel";
import { dreiecksteile, ganzesDreieck, istGleichschenklig, teileDreieck, type DreieckBrett } from "../../content/knobel/art-dreieck";
import { zahlenorte } from "./dreieckschilder";
import { alsPunkte, Ebene } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./dreieck.css";

/** Länge der Grundseite in Einheiten der Zeichnung */
const LANG = 10;

export default function DreieckAnsicht({ brett, stand, onStand }: BrettProps<DreieckBrett>) {
  const schnitte = stand.schnitte, stelle = JSON.stringify(schnitte);
  const teile = useMemo(() => dreiecksteile(brett, schnitte)!.map((d) => ({ winkel: d.winkel, ecken: d.ecken.map((p): Punkt => [p[0] * LANG, p[1] * LANG]) as [Punkt, Punkt, Punkt] })), [brett, stelle]); // eslint-disable-line react-hooks/exhaustive-deps
  const ganz = useMemo(() => ganzesDreieck(brett.winkel).ecken.map((p): Punkt => [p[0] * LANG, p[1] * LANG]), [brett]), hoch = ganz[2][1];
  const luft = Math.max(1.3, (5.6 - hoch) / 2), flaeche = { xMin: 0, xMax: LANG, yMin: -luft, yMax: hoch + luft, rand: 0.45 };
  // auf großen Schirmen wachsen die Schilder mit: gerechnet wird in Bildpunkten durch gross
  const [echt, setEcht] = useState(50), gross = Math.max(1, Math.min(2.6, echt / 48)), breit = echt / gross, orte = useMemo(() => {
    const px = ([x, y]: Punkt): Punkt => [x * breit, y * breit], zurueck = ([x, y]: Punkt): Punkt => [x / breit, y / breit];
    return zahlenorte(teile.map((d) => ({ winkel: d.winkel, ecken: d.ecken.map(px) })), ganz.map(px), { x0: -0.4 * breit, x1: (LANG + 0.4) * breit, y0: (-luft - 0.4) * breit, y1: (hoch + luft + 0.4) * breit })
      .map((l) => l.map((o) => ({ bei: zurueck(o.bei), strich: o.strich && (o.strich.map(zurueck) as [Punkt, Punkt]) })));
  }, [teile, ganz, breit, luft, hoch]);
  const [hinweis, sag] = useHinweis(stelle), noch = brett.hoechstens - schnitte.length, t = useAblauf(), { ablauf } = useLage();
  const [wahl, setWahl] = useState<{ i: number; k: number; grad: number; zu: string } | null>(null), w = onStand && wahl?.zu === stelle ? wahl : null;

  const zahlen = orte.flatMap((l, i) => l.map((o, k) => ({ i, k, bei: o.bei })));
  const enden = useMemo(() => (w ? Array.from({ length: teile[w.i].winkel[w.k] - 1 }, (_, g): Punkt => teileDreieck(teile[w.i], w.k, g + 1)[0].ecken[2]) : []), [w?.i, w?.k, teile]); // eslint-disable-line react-hooks/exhaustive-deps
  const waehle = (i: number, k: number) => {
    if (noch <= 0) { sag(`Alle ${brett.hoechstens === 1 ? "Schnitte sind" : `${brett.hoechstens} Schnitte sind`} gemacht. „Zurück“ nimmt den letzten weg.`); return; }
    if (teile[i].winkel[k] < 2) return;
    setWahl({ i, k, grad: Math.round(teile[i].winkel[k] / 2), zu: stelle });
  };
  const tippe = (p: Punkt) => {
    const z = zahlen.find((x) => gleicherPunkt(x.bei, p));
    if (z) { if (w && w.i === z.i && w.k === z.k) setWahl(null); else waehle(z.i, z.k); return; }
    const g = enden.findIndex((q) => gleicherPunkt(q, p));
    if (w && g >= 0) setWahl({ ...w, grad: g + 1 });
  };
  const n = teile.length, ganzerWinkel = w ? teile[w.i].winkel[w.k] : 0;
  // links steht der Winkel, der im Bild links von der Linie liegt
  const grads = w && teile[w.i], linksZuerst = grads ? grads.ecken[(w!.k + 1) % 3][0] <= grads.ecken[(w!.k + 2) % 3][0] : true, eins = w ? (linksZuerst ? w.grad : ganzerWinkel - w.grad) : 0;
  const stelleEin = (um: number) => w && setWahl({ ...w, grad: Math.max(1, Math.min(ganzerWinkel - 1, w.grad + (linksZuerst ? um : -um))) });
  return (
    <MitFuss
      klasse="knb-dreieck" spielt={!!onStand} hinweis={hinweis} noch={noch} von={brett.hoechstens} wort={["Schnitt", "Schnitte"]}
      mehr={w ? (
        <div className="einstellen" role="group" aria-label="Schnitt einstellen">
          <button type="button" className="knb-stufe schritt" onClick={() => stelleEin(-1)} aria-label="links 1 Grad weniger">−</button>
          <output aria-live="polite"><b>{eins}°</b><i aria-hidden="true" /><b>{ganzerWinkel - eins}°</b></output>
          <button type="button" className="knb-stufe schritt" onClick={() => stelleEin(1)} aria-label="links 1 Grad mehr">+</button>
          <button type="button" className="button secondary knobel-knopf schneiden" onClick={() => { setWahl(null); onStand?.({ art: "dreieck", schnitte: [...schnitte, [w.i, w.k, w.grad]] }); }}>Schneiden</button>
        </div>
      ) : undefined}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={[...zahlen.map((z) => z.bei), ...enden]} spielt={!!onStand} fuss={FUSS} zeigeGriffe={false}
          griffe={w ? [{ id: "linie", bei: enden[w.grad - 1], erlaubt: enden, name: `Schnittlinie, ${eins} Grad und ${ganzerWinkel - eins} Grad` }] : []}
          sag={(p) => { const z = zahlen.find((x) => gleicherPunkt(x.bei, p)); return z ? `Teil ${z.i + 1}, Winkel ${teile[z.i].winkel[z.k]} Grad` : `Schnitt bei ${enden.findIndex((q) => gleicherPunkt(q, p)) + 1} Grad`; }}
          name={`Dreieck mit den Winkeln ${brett.winkel.join(", ")} Grad. ${n > 1 ? `${n} Teile: ${teile.map((d) => d.winkel.join(", ")).join("; ")}.` : ""}${t === 1 ? ` Gleichschenklig: ${teile.map((d, i) => (istGleichschenklig(d.winkel) ? `Teil ${i + 1}` : "")).filter(Boolean).join(", ") || "keins"}.` : ""}`}
          onTipp={tippe} onGriff={(_, nach) => { const g = enden.findIndex((q) => gleicherPunkt(q, nach)); if (w && g >= 0) setWahl({ ...w, grad: g + 1 }); }}
          onAufziehen={(von, nach, ende) => { const z = zahlen.find((x) => gleicherPunkt(x.bei, von)), g = enden.findIndex((q) => gleicherPunkt(q, nach)); if (w && g >= 0) setWahl({ ...w, grad: g + 1 }); else if (z && !w && ende) waehle(z.i, z.k); }}
        >
          {({ px, zieht }) => {
            if (Math.abs(px - echt) > 0.5) queueMicrotask(() => setEcht(px));
            const q = px / gross, schrift = Math.min(17, Math.max(14, q * 0.4)) / q;
            return (
              <>
                {teile.map((d, i) => {
                  const da = t === null ? 0 : teil(t, i / n, (i + 0.6) / n), gut = istGleichschenklig(d.winkel);
                  return (
                    <g key={i} className={"teil" + (da > 0 ? (gut ? " gut" : " nein") : "") + (ablauf?.status === "ok" && t === 1 ? " fertig" : "")}>
                      <polygon points={alsPunkte(d.ecken)} strokeWidth={2.5 / px} style={da > 0 ? { fillOpacity: da } : undefined} />
                      {gut && da > 0 && d.winkel.map((x, k) => {
                        // Seite gegenüber von k; gleich lang sind Seiten gegenüber gleichen Winkeln
                        if (d.winkel.filter((y) => y === x).length < 2) return null;
                        const a = d.ecken[(k + 1) % 3], b = d.ecken[(k + 2) % 3], l = Math.hypot(b[0] - a[0], b[1] - a[1]), qx = (-(b[1] - a[1]) / l) * (6 / px), qy = ((b[0] - a[0]) / l) * (6 / px), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
                        return <line key={k} className="gleich" x1={mx - qx} y1={-my + qy} x2={mx + qx} y2={-my - qy} strokeWidth={3 / px} style={{ opacity: da }} />;
                      })}
                    </g>
                  );
                })}
                {w && (() => { const P = teile[w.i].ecken[w.k], D = enden[w.grad - 1]; return <g className={"linie" + (zieht ? " zieht" : "")}><polygon className="gewaehlt" points={alsPunkte(teile[w.i].ecken)} /><line x1={P[0]} y1={-P[1]} x2={D[0]} y2={-D[1]} strokeWidth={3 / px} strokeDasharray={`${9 / px} ${6 / px}`} /><circle cx={D[0]} cy={-D[1]} r={11 / px} strokeWidth={2 / px} /></g>; })()}
                {teile.map((d, i) => d.winkel.map((x, k) => {
                  const o = orte[i][k], an = w?.i === i && w.k === k, P = d.ecken[k], u = d.ecken[(k + 1) % 3], v = d.ecken[(k + 2) % 3], r = Math.min(13 / q, 0.3 * Math.min(Math.hypot(u[0] - P[0], u[1] - P[1]), Math.hypot(v[0] - P[0], v[1] - P[1]))), a = Math.atan2(u[1] - P[1], u[0] - P[0]), b = Math.atan2(v[1] - P[1], v[0] - P[0]);
                  return (
                    <g key={`${i}-${k}`} className={"zahl" + (an ? " an" : "")}>
                      <path className="bogen" d={`M${P[0] + r * Math.cos(a)} ${-P[1] - r * Math.sin(a)}A${r} ${r} 0 0 0 ${P[0] + r * Math.cos(b)} ${-P[1] - r * Math.sin(b)}`} strokeWidth={1.5 / q} />
                      {o.strich && <line x1={o.strich[0][0]} y1={-o.strich[0][1]} x2={o.strich[1][0]} y2={-o.strich[1][1]} strokeWidth={1.3 / q} />}
                      {onStand && <rect x={o.bei[0] - 19 / q} y={-o.bei[1] - 11 / q} width={38 / q} height={22 / q} rx={11 / q} strokeWidth={1.2 / q} />}
                      <text x={o.bei[0]} y={-o.bei[1]} fontSize={schrift}>{x}°</text>
                    </g>
                  );
                }))}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
