// Ansicht der Brettart „seilring“: Ecken antippen, die erste noch einmal schließt den Ring. Danach Ecken ziehen oder neben dem Seil antippen: dorthin
// wird es ausgebeult. Nach „Prüfen“ legt sich ein Seil mit genau so vielen Stücken um den Ring: zu kurz lässt eine Lücke, zu lang bleibt ein Rest übrig.
import { useEffect, useMemo, useRef, useState } from "react";
import { abstand, gleicherPunkt, type Punkt, type Zelle } from "../../content/knobel";
import { amSeil, beruehrtSich, kaestchen, knicke, SEIL_ECKEN, seiten, type SeilringBrett } from "../../content/knobel/art-seilring";
import { ganzeWurzel, laengenQuadrat } from "../../content/knobel/laengen";
import { alsPunkte, Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { massstab, zwischen } from "./GitterTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./seilring.css";

function Melde({ was, an }: { was: string | null; an: (was: string | null) => void }) { useEffect(() => { an(was); }, [was, an]); return null; }

/** Neue Ecke p in die Seite, bei der das Seil am wenigsten länger wird; Ringe, die sich berühren, nur im Notfall */
function mitEcke(ring: readonly Zelle[], p: Zelle): Zelle[] {
  return seiten(ring).map(([a, b], i) => { const neu = [...ring.slice(0, i + 1), p, ...ring.slice(i + 1)]; return { neu, w: abstand(a, p) + abstand(p, b) - abstand(a, b) + (beruehrtSich(neu) ? 100 : 0) }; }).reduce((a, b) => (b.w < a.w - 1e-9 ? b : a)).neu;
}
/** Punkte entlang des Rings bis zur Länge l, dazu der Ort am Ende */
function abgelegt(ring: readonly Zelle[], l: number): Punkt[] {
  const out: Punkt[] = [ring[0]];
  let rest = l;
  for (const [a, b] of seiten(ring)) { const d = abstand(a, b); if (rest <= d + 1e-9) { out.push(zwischen(a, b, Math.max(0, Math.min(1, rest / d)))); return out; } out.push(b); rest -= d; }
  return out;
}

/** Richtung, in der das übrige Seil an der ersten Ecke liegt: auf der Karte und möglichst weit weg vom Ring */
function freieRichtung(ring: readonly Zelle[], l: number, xMax: number, yMax: number): Punkt {
  const [x, y] = ring[0], kanten = seiten(ring).flatMap(([a, b]) => Array.from({ length: 9 }, (_, i) => zwischen(a, b, i / 8)));
  return Array.from({ length: 16 }, (_, i): { r: Punkt; w: number } => {
    const r: Punkt = [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)], [ex, ey] = [x + l * r[0], y + l * r[1]], drin = ex > -0.35 && ey > -0.35 && ex < xMax + 0.35 && ey < yMax + 0.35;
    return { r, w: Math.min(...[0.4, 0.7, 1].flatMap((s) => kanten.map((p) => abstand(p, [x + s * l * r[0], y + s * l * r[1]]) / s))) - (drin ? 0 : 100) };
  }).reduce((a, b) => (b.w > a.w + 1e-9 ? b : a)).r;
}

export default function SeilringAnsicht({ brett, stand, onStand }: BrettProps<SeilringBrett>) {
  const { xMax, yMax, pfloecke, laenge } = brett, { ecken, zu } = stand, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: 0.74 }, stelle = JSON.stringify(stand), [hinweis, sag] = useHinweis(stelle), t = useAblauf(), { ablauf } = useLage(), [gewaehlt, setGewaehlt] = useState<string | null>(null), grund = useRef<Zelle[] | null>(null);
  const n = ecken.length, gw = zu && gewaehlt !== null && ecken[Number(gewaehlt)] ? Number(gewaehlt) : null, ok = ablauf?.status === "ok", drauf = zu ? pfloecke.map((p) => amSeil(ecken, p)) : [], kreuzt = useMemo(() => zu && beruehrtSich(ecken), [zu, ecken]);
  const gib = (e: Zelle[], z = zu, mit?: boolean) => onStand?.({ art: "seilring", ecken: e, zu: z && e.length > 2 }, mit);
  const tippe = (p: Punkt) => {
    const z: Zelle = [p[0], p[1]], i = ecken.findIndex((q) => gleicherPunkt(p, q));
    if (!zu) {
      if (i === 0 && n > 2) gib(ecken, true);
      else if (i >= 0 && i === n - 1) gib(ecken.slice(0, -1));
      else if (i >= 0) sag(i === 0 ? "Zum Schließen braucht der Ring mindestens drei Ecken." : "Dort liegt das Seil schon.");
      else if (n >= SEIL_ECKEN) sag("Mehr Ecken gehen nicht. Tippe die erste Ecke an.");
      else gib([...ecken, z]);
    } else if (n >= SEIL_ECKEN) sag("Mehr Ecken gehen nicht. Zieh eine vorhandene."); else gib(mitEcke(ecken, z));
  };
  // vom freien Punkt aus gezogen: die neue Ecke gehört zu der Seite, an der das Ziehen begann
  const aufziehen = (von: Punkt, nach: Punkt, fertig: boolean) => {
    if (!zu) { if (fertig) tippe(nach); return; }
    const erste = !grund.current;
    if (erste && n >= SEIL_ECKEN) { sag("Mehr Ecken gehen nicht. Zieh eine vorhandene."); return; }
    grund.current ??= ecken;
    const basis = grund.current, z: Zelle = [nach[0], nach[1]], i = seiten(basis).findIndex(([a, b]) => amSeil([a, b], von));
    if (!basis.some((q) => gleicherPunkt(q, nach))) gib(i < 0 ? mitEcke(basis, z) : [...basis.slice(0, i + 1), z, ...basis.slice(i + 1)], true, !erste);
    if (fertig) grund.current = null;
  };
  // Ablauf: Seil mit genau so vielen Stücken
  const ring = zu ? knicke(ecken) : ecken, umfang = zu ? seiten(ring).reduce((s, [a, b]) => s + abstand(a, b), 0) : 0, liegt = t === null || !zu ? 0 : teil(t, 0.03, 0.72) * Math.min(umfang, laenge), rest = laenge - umfang, da = zu && t !== null ? abgelegt(ring, liegt) : [], spaet = t === null ? 0 : teil(t, 0.74, 0.92);
  const knoten = zu && t !== null ? Array.from({ length: Math.floor(liegt + 1e-6) + 1 }, (_, i) => abgelegt(ring, i).at(-1)!).slice(0, laenge) : [];
  const glatt = ring.length > 2 && seiten(ring).every(([a, b]) => ganzeWurzel(laengenQuadrat(a, b)) !== null);
  const text = (l: readonly (readonly number[])[]) => l.map((p) => p.join(" | ")).join(", ");
  const wort = !zu ? (n === 0 ? "Tippe an, wo die erste Ecke liegt." : n < 3 ? "Tippe die nächste Ecke an." : "Nächste Ecke. Die erste Ecke schließt den Ring.") : gw !== null ? "Tippe auf die neue Stelle." : "Zieh eine Ecke oder ein Stück Seil.";
  return (
    <MitFuss
      klasse="knb-gitterbrett knb-seilring" spielt={!!onStand} hinweis={hinweis}
      mehr={<><p className="knb-noch">{wort}</p>{gw !== null && <button type="button" className="knb-wegknopf" onClick={() => gib(ecken.filter((_, i) => i !== gw))}>Wegnehmen</button>}</>}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={{ gitter: 1 }} spielt={!!onStand} fuss={FUSS} zeigeGriffe={false} onTipp={tippe} onAufziehen={aufziehen}
          griffe={onStand && zu ? ecken.map((p, i) => ({ id: String(i), bei: p, name: `Ecke ${i + 1}`, erlaubt: { gitter: 1, ausser: (q: Punkt) => ecken.some((r, k) => k !== i && gleicherPunkt(q, r)) } })) : []}
          onGriff={(id, nach, mit) => gib(ecken.map((p, i): Zelle => (i === Number(id) ? [nach[0], nach[1]] : p)), true, mit)}
          name={`Gitter mit x von 0 bis ${xMax} und y von 0 bis ${yMax}. Rote Pflöcke bei ${text(pfloecke)}. Ecken des Seils: ${text(ecken) || "noch keine"}${zu ? "" : n ? ", der Ring ist offen" : ""}.${zu && brett.flaeche && !kreuzt ? ` Eingeschlossen sind ${String(kaestchen(ecken)).replace(".", ",")} Kästchen.` : ""}`}
        >
          {({ px, gewaehlt: g, zieht }) => {
            const k = massstab(px, 46), an = g ?? zieht, w = 5.5 * k, ende = da.at(-1), offen = rest < -1e-6 && spaet > 0;
            const l = Math.min(2.2, 0.5 * rest + 0.4), [dx, dy] = rest > 1e-6 && ring[0] ? freieRichtung(ring, l, xMax, yMax) : [0, 0];
            return (
              <>
                <Melde was={g} an={setGewaehlt} />
                <rect className="boden" x={-0.74} y={-yMax - 0.74} width={xMax + 1.48} height={yMax + 1.48} />
                {zu && !kreuzt && <polygon className={"innen" + (ok && t === 1 ? " gut" : "")} points={alsPunkte(ecken)} />}
                <Gitter flaeche={flaeche} />
                <Achsen xMax={xMax} yMax={yMax} px={px} />
                <Gitter flaeche={flaeche} punkte />
                {n > 1 && (zu ? <polygon className={"schnur" + (t !== null ? " leise" : "")} points={alsPunkte(ecken)} strokeWidth={t !== null ? 2 * k : w} strokeDasharray={t !== null ? `${5 * k} ${5 * k}` : undefined} /> : <polyline className="schnur" points={alsPunkte(ecken)} strokeWidth={w} />)}
                {da.length > 1 && <polyline className="schnur" points={alsPunkte(da)} strokeWidth={w} />}
                {rest > 1e-6 && spaet > 0 && ring[0] && <path className="schnur rest" pathLength={1} strokeDasharray={`${spaet} 2`} strokeWidth={w} d={`M${ring[0][0]} ${-ring[0][1]}` + [1, 2, 3, 4].map((i) => { const v = (l * i) / 4, u = (i % 2 ? 1 : -1) * 0.42, v0 = v - l / 8; return `Q${ring[0][0] + v0 * dx - u * dy} ${-(ring[0][1] + v0 * dy + u * dx)} ${ring[0][0] + v * dx} ${-(ring[0][1] + v * dy)}`; }).join("")} />}
                {knoten.map((p, i) => <circle key={i} className="knoten" cx={p[0]} cy={-p[1]} r={4.4 * k} strokeWidth={1.2 * k} />)}
                {offen && ende && drauf.every(Boolean) && [ende, ring[0]].map((p, i) => <circle key={i} className="einwand" style={{ opacity: spaet }} cx={p[0]} cy={-p[1]} r={11 * k} strokeWidth={2.6 * k} strokeDasharray={`${4 * k} ${3 * k}`} />)}
                {pfloecke.map((p, i) => <g key={i} className="pflock" transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}><rect x={-7} y={-7} width={14} height={14} rx={3} strokeWidth={2} />{spaet > 0 && !ok && !drauf[i] && <circle className="einwand" style={{ opacity: spaet }} r={15} strokeWidth={2.6} strokeDasharray="4 3" />}</g>)}
                {(t === null || !zu) && ecken.map((p, i) => { const hier = pfloecke.some((q) => gleicherPunkt(p, q)); return <g key={i} className={"marke" + (an === String(i) ? " wahl" : "") + (!zu && i === 0 && n > 2 ? " schliesst" : "")} transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}>{(an === String(i) || (!zu && i === 0 && n > 2)) && <circle r={16} strokeWidth={2.4} strokeDasharray="5 4" />}<circle className="ecke" r={hier ? 4.5 : 7.5} strokeWidth={1.8} /></g>; })}
                {ok && glatt && t === 1 && ring.map((p, i) => <circle key={i} className="fertig" cx={p[0]} cy={-p[1]} r={6 * k} strokeWidth={2.4 * k} />)}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
