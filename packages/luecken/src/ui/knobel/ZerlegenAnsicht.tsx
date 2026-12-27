// Ansicht der Brettart „zerlegen“: zwei Randmarken antippen (oder ziehen) schneidet gerade durch die Figur, der Knopf auf einem Schnitt nimmt ihn weg.
// Oben hängt die Bestellung. Nach „Prüfen“ rücken die Stücke auseinander, jedes zeigt seine Winkelsumme, und passende Schilder bekommen einen Haken.
import { useMemo, useState } from "react";
import { abstand, gleicherPunkt, type Punkt } from "../../content/knobel";
import { bestelltZu, markenName, mitSchnitt, passtRandschnitt, randmarken, winkelsumme, zerlege, type ZerlegenBrett } from "../../content/knobel/art-zerlegen";
import { alsPunkte, Ebene } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./zerlegen.css";

const mitte = (p: readonly Punkt[]): Punkt => {
  let f = 0, x = 0, y = 0;
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], k = a[0] * b[1] - b[0] * a[1]; f += k; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k; });
  return Math.abs(f) < 1e-9 ? p[0] : [x / (3 * f), y / (3 * f)];
};
/** Abstand eines Punktes zum Rand des Stücks */
const zumRand = (p: Punkt, ecken: readonly Punkt[]) => Math.min(...ecken.map((a, i) => { const b = ecken[(i + 1) % ecken.length]; return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / abstand(a, b); }));

export default function ZerlegenAnsicht({ brett, stand, onStand }: BrettProps<ZerlegenBrett>) {
  const xs = brett.ecken.map((p) => p[0]), ys = brett.ecken.map((p) => p[1]), hoch = Math.max(...ys), breit = Math.max(...xs), flaeche = { xMin: -0.6, xMax: Math.max(8, breit) + 0.6, yMin: -0.6, yMax: hoch + 1.9, rand: 0.1 };
  const links = breit < 8 ? (8 - breit) / 2 : 0, schiebe = (p: Punkt): Punkt => [p[0] + links, p[1]];
  const marken = useMemo(() => randmarken(brett.ecken).map((p): Punkt => [p[0] + links, p[1]]), [brett, links]);
  const schnitte = stand.schnitte, stelle = JSON.stringify(schnitte), stuecke = useMemo(() => zerlege(brett, schnitte).map((s) => s.map((p): Punkt => [p[0] + links, p[1]])), [brett, stelle, links]); // eslint-disable-line react-hooks/exhaustive-deps
  const [hinweis, sag] = useHinweis(stelle), noch = brett.schnitte - schnitte.length, t = useAblauf(), { ablauf, tipps = 0 } = useLage();
  const [erste, setErste] = useState<{ m: number; zu: string } | null>(null), [zug, setZug] = useState<[Punkt, Punkt] | null>(null), a = erste?.zu === stelle ? erste.m : null;
  // Knopf zum Wegnehmen: auf dem Schnitt, dort wo am meisten Platz ist
  const knoepfe = useMemo(() => schnitte.reduce<Punkt[]>((da, [i, j]) => {
    const p = marken[i], q = marken[j], orte = [0.5, 0.36, 0.64, 0.25, 0.75].map((k): Punkt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]), platz = (o: Punkt) => Math.min(2, ...[...da, ...marken].map((x) => abstand(x, o)));
    return [...da, orte.reduce((b, o) => (platz(o) > platz(b) + 0.15 ? o : b))];
  }, []), [stelle, marken]); // eslint-disable-line react-hooks/exhaustive-deps
  const zu = t === null ? null : bestelltZu(brett, stuecke), fertig = ablauf?.status === "ok", mitteAlles = mitte(brett.ecken.map(schiebe));
  // gelöst bleiben die Stücke auseinander, sonst schließt sich die Figur wieder und man kann gleich weitermachen
  const auf = t === null ? 0 : teil(t, 0, 0.18) * (fertig ? 1 : 1 - teil(t, 0.9, 1)), raus = (s: readonly Punkt[]): Punkt => { const m = mitte(s); return [(m[0] - mitteAlles[0]) * 0.13 * auf, (m[1] - mitteAlles[1]) * 0.13 * auf]; };

  const schneide = (i: number, j: number) => {
    setErste(null);
    if (i === j) return;
    const alt = schnitte.findIndex(([u, v]) => (u === i && v === j) || (u === j && v === i));
    if (alt >= 0) { onStand?.({ art: "zerlegen", schnitte: schnitte.filter((_, k) => k !== alt) }); return; }
    if (!passtRandschnitt(brett.ecken.length, i, j)) { sag("Beide Marken liegen auf derselben Seite. Das ist kein Schnitt."); return; }
    if (noch <= 0) { sag(`Alle ${brett.schnitte} Schnitte sind gemacht. Nimm zuerst einen weg.`); return; }
    onStand?.({ art: "zerlegen", schnitte: mitSchnitt(schnitte, i, j) });
  };
  const nummer = (p: Punkt) => marken.findIndex((m) => gleicherPunkt(m, p)), knopf = (p: Punkt) => knoepfe.findIndex((m) => gleicherPunkt(m, p));
  const tippe = (p: Punkt) => {
    const k = knopf(p), m = nummer(p);
    if (m < 0) { setErste(null); onStand?.({ art: "zerlegen", schnitte: schnitte.filter((_, i) => i !== k) }); return; }
    if (a !== null) schneide(a, m); else setErste({ m, zu: stelle });
  };
  const n = brett.bestellung.length, platz = Math.min(1.7, 8.6 / n), eng = platz < 1.5, schildX = (i: number) => 4 + (i - (n - 1) / 2) * platz;
  return (
    <MitFuss
      klasse="knb-zerlegen" spielt={!!onStand} hinweis={hinweis} noch={noch} von={brett.schnitte} wort={["Schnitt", "Schnitte"]}
      mehr={a !== null ? <p className="knb-noch">Zu welcher Marke geht der Schnitt?</p> : undefined}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={[...marken, ...(a === null ? knoepfe : [])]} spielt={!!onStand} fuss={FUSS} sag={(p) => (nummer(p) >= 0 ? markenName(nummer(p)) : `Schnitt ${knopf(p) + 1} wegnehmen`)}
          name={`${brett.name} mit ${brett.ecken.length} Ecken. ${schnitte.map(([i, j], k) => `Schnitt ${k + 1} von ${markenName(i)} nach ${markenName(j)}.`).join(" ")} ${stuecke.length} ${stuecke.length === 1 ? "Stück" : "Stücke"}${zu ? ` mit den Winkelsummen ${stuecke.map((s) => `${winkelsumme(s.length)} Grad`).join(", ")}` : ""}. Bestellt sind ${brett.bestellung.map((b) => `${b} Grad`).join(", ")}.`}
          onTipp={tippe} onAufziehen={(von, nach, ende) => { const i = nummer(von), j = nummer(nach); setErste(null); if (ende) { setZug(null); if (i >= 0 && j >= 0) schneide(i, j); } else setZug(i >= 0 && j >= 0 ? [von, nach] : null); }}
        >
          {({ px, ring }) => {
            const vor = zug ?? (a !== null && ring && !gleicherPunkt(marken[a], ring) ? [marken[a], ring] : null), g = Math.max(Math.min(17, 0.42 * px) / px, 0.32);
            return (
              <>
                {brett.bestellung.map((b, i) => { const s = zu?.indexOf(i) ?? -1, da = t !== null && s >= 0 && t >= 0.2 + (0.7 * (s + 0.8)) / stuecke.length; return (
                  <g key={i} className={"schild" + (da ? " da" : t === 1 && s < 0 ? " offen" : "")} transform={`translate(${schildX(i)} ${-hoch - 1.35})`}>
                    <rect x={-platz / 2 + 0.06} y={-0.42} width={platz - 0.12} height={0.84} rx={0.16} strokeWidth={2 / px} /><text fontSize={Math.min(Math.max(18 / px, 0.36), platz * 0.36)} x={da && !eng ? -0.14 : 0}>{b}°</text>
                    {da && <path d="M-.1 0L0 .11L.18 -.13" transform={eng ? "translate(0 .66)" : `translate(${platz / 2 - 0.32} 0)`} strokeWidth={2.5 / px} />}
                  </g>
                ); })}
                {stuecke.map((s, i) => <polygon key={i} className={`stueck f${i % 5}` + (fertig && t === 1 ? " da" : t === 1 && zu![i] === null ? " falsch" : "")} points={alsPunkte(s)} strokeWidth={2 / px} transform={`translate(${raus(s)[0]} ${-raus(s)[1]})`} />)}
                {!auf && t === null && schnitte.map(([i, j], k) => <line key={k} className="schnitt" x1={marken[i][0]} y1={-marken[i][1]} x2={marken[j][0]} y2={-marken[j][1]} strokeWidth={3 / px} />)}
                {tipps >= 3 && !auf && brett.tipp && <line className="tipp" x1={marken[brett.tipp[0]][0]} y1={-marken[brett.tipp[0]][1]} x2={marken[brett.tipp[1]][0]} y2={-marken[brett.tipp[1]][1]} strokeWidth={3 / px} strokeDasharray={`${8 / px} ${6 / px}`} />}
                {vor && <line className="vor" x1={vor[0][0]} y1={-vor[0][1]} x2={vor[1][0]} y2={-vor[1][1]} strokeWidth={3 / px} strokeDasharray={`${9 / px} ${6 / px}`} />}
                {onStand && !auf && marken.map((m, i) => <circle key={i} className={"marke" + (i % 3 ? "" : " eck") + (i === a ? " an" : "")} cx={m[0]} cy={-m[1]} r={(i === a ? 8 : 6) / px} strokeWidth={2 / px} />)}
                {onStand && !auf && a === null && !zug && knoepfe.map((k, i) => <g key={i} className="weg" transform={`translate(${k[0]} ${-k[1]})`} strokeWidth={2 / px}><circle r={10 / px} /><path d={`M${-4 / px} ${-4 / px}L${4 / px} ${4 / px}M${4 / px} ${-4 / px}L${-4 / px} ${4 / px}`} /></g>)}
                {t !== null && stuecke.map((s, i) => {
                  const m = mitte(s), v = raus(s), sieht = teil(t, 0.2 + (0.65 * i) / stuecke.length, 0.2 + (0.65 * (i + 0.8)) / stuecke.length), innen = zumRand(m, s) > 0.88 * g;
                  if (!sieht) return null;
                  const l = Math.hypot(m[0] - mitteAlles[0], m[1] - mitteAlles[1]) || 1, r: Punkt = [(m[0] - mitteAlles[0]) / l, (m[1] - mitteAlles[1]) / l];
                  // kleine Stücke: Zahl außen mit einem Strich, aber nie über den Rand des Bretts
                  let w = 0; if (!innen) while (w < 6 && zumFeld([m[0] + r[0] * w, m[1] + r[1] * w], brett.ecken.map(schiebe)) < 0.76 * g) w += 0.05;
                  const wort: Punkt = innen ? m : [Math.max(flaeche.xMin + 1.1 * g - v[0], Math.min(flaeche.xMax - 1.1 * g - v[0], m[0] + r[0] * w)), Math.max(flaeche.yMin + 0.5 * g - v[1], m[1] + r[1] * w)];
                  return <g key={i} className="summe" style={{ opacity: sieht }} transform={`translate(${v[0]} ${-v[1]})`}>{!innen && <line x1={m[0]} y1={-m[1]} x2={wort[0] - r[0] * g * 0.6} y2={-wort[1] + r[1] * g * 0.6} strokeWidth={1.5 / px} />}<text x={wort[0]} y={-wort[1]} fontSize={g} strokeWidth={4 / px}>{winkelsumme(s.length)}°</text></g>;
                })}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
/** Wie weit liegt der Punkt außerhalb der ganzen Figur? 0 = drinnen */
function zumFeld(p: Punkt, ecken: readonly Punkt[]): number {
  return Math.max(0, ...ecken.map((a, i) => { const b = ecken[(i + 1) % ecken.length]; return -((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / abstand(a, b); }));
}
