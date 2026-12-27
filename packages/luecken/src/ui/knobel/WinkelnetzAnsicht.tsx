// Ansicht der Brettart „winkelnetz“: Winkel antippen misst ihn, noch einmal antippen nimmt die Messung zurück. Was sich berechnen lässt, erscheint
// nacheinander von selbst. Nach „Prüfen“ leuchtet der Weg der Geraden, über den der rote Winkel folgt (oder wie weit man kommt).
import { useMemo, useRef, useEffect } from "react";
import { abstand, gleicherPunkt, type Punkt } from "../../content/knobel";
import { bekannteWinkel, geradenName, kreuzung, messbar, winkelFeld, type WinkelnetzBrett } from "../../content/knobel/art-winkelnetz";
import { Ebene } from "./Ebene";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./winkelnetz.css";

const R = Math.PI / 180;
/** Stücke der Geraden im Feld: beide Enden */
function enden(brett: WinkelnetzBrett, i: number): [Punkt, Punkt] {
  const [x, y, w] = brett.geraden[i], dx = Math.cos(w * R), dy = Math.sin(w * R);
  let von = -Infinity, bis = Infinity;
  for (const [p, d, max] of [[x, dx, brett.breite], [y, dy, brett.hoehe]]) { if (Math.abs(d) < 1e-9) continue; const a = -p / d, b = (max - p) / d; von = Math.max(von, Math.min(a, b)); bis = Math.min(bis, Math.max(a, b)); }
  return [[x + von * dx, y + von * dy], [x + bis * dx, y + bis * dy]];
}
/** Weg der Geraden vom einen Schenkel des roten Winkels zum anderen über gemessene Winkel; ohne Ende: alle, die man erreicht */
function kette(brett: WinkelnetzBrett, gemessen: readonly number[]): { geraden: number[]; ganz: boolean } {
  const [start, ziel] = brett.winkel[brett.rot], schar = (g: number) => brett.geraden[g][3], her = new Map<number, number | null>([[start, null]]), reihe = [start];
  for (let k = 0; k < reihe.length; k++) {
    const g = reihe[k], nach = [...brett.geraden.flatMap((_, i) => (i !== g && schar(i) === schar(g) ? [i] : [])), ...gemessen.flatMap((w) => { const [a, b] = brett.winkel[w]; return a === g ? [b] : b === g ? [a] : []; })];
    for (const n of nach) if (!her.has(n)) { her.set(n, g); reihe.push(n); }
  }
  if (!her.has(ziel)) return { geraden: reihe, ganz: false };
  const weg: number[] = [];
  for (let g: number | null | undefined = ziel; g !== null && g !== undefined; g = her.get(g)) weg.unshift(g);
  return { geraden: weg, ganz: true };
}

export default function WinkelnetzAnsicht({ brett, stand, onStand }: BrettProps<WinkelnetzBrett>) {
  const flaeche = { xMin: 0, xMax: brett.breite, yMin: 0, yMax: brett.hoehe, rand: 0.12 }, gemessen = stand.gemessen, stelle = JSON.stringify(gemessen), noch = brett.hoechstens - gemessen.length;
  const felder = useMemo(() => brett.winkel.map((w) => winkelFeld(brett, w)), [brett]), strecken = useMemo(() => brett.geraden.map((_, i) => enden(brett, i)), [brett]);
  // Buchstabe an das Ende, an dem mehr Platz ist; Pfeil für Parallelen auf ein freies Stück
  const orte = useMemo(() => {
    const da: Punkt[] = [];
    return strecken.map(([a, b]) => {
      const l = abstand(a, b), auf = (k: number, quer: number): Punkt => [a[0] + ((b[0] - a[0]) * k) / l - ((b[1] - a[1]) * quer) / l, a[1] + ((b[1] - a[1]) * k) / l + ((b[0] - a[0]) * quer) / l];
      const frei = (p: Punkt) => Math.min(...felder.map((f) => abstand(p, f)), ...da.map((f) => abstand(p, f)));
      // Abstand zu den anderen Geraden: der Buchstabe liegt auf keiner Linie
      const linie = (p: Punkt) => Math.min(...strecken.filter(([c]) => c !== a).map(([c, d]) => Math.abs((d[0] - c[0]) * (p[1] - c[1]) - (d[1] - c[1]) * (p[0] - c[0])) / abstand(c, d))), gut = (p: Punkt) => Math.min(frei(p), linie(p) * 2.2);
      const wort = [0.45, 0.7, 0.95, 1.25, 1.6].flatMap((k) => [[k, 0.36], [k, -0.36], [l - k, 0.36], [l - k, -0.36]]).map(([k, q]) => auf(k, q)).filter((p) => p[0] > 0.2 && p[1] > 0.25 && p[0] < brett.breite - 0.2 && p[1] < brett.hoehe - 0.25);
      const buchstabe = (wort.length ? wort : [auf(0.6, 0)]).reduce((x, p) => (gut(p) > gut(x) + 0.02 ? p : x));
      da.push(buchstabe);
      const pfeile = Array.from({ length: 15 }, (_, i) => auf((l * (i + 1.5)) / 17, 0)), pfeil = pfeile.reduce((x, p) => (frei(p) > frei(x) ? p : x));
      return { buchstabe, pfeil };
    });
  }, [brett, felder, strecken]);
  const bekannt = useMemo(() => bekannteWinkel(brett, gemessen), [brett, stelle]); // eslint-disable-line react-hooks/exhaustive-deps
  const alt = useRef<number[]>([]), neue = bekannt.filter((i) => !alt.current.includes(i) && !gemessen.includes(i)), waechst = neue.length > 0, folge = useRef<number[]>([]);
  if (waechst) folge.current = neue;
  useEffect(() => { alt.current = bekannt; }, [bekannt]);
  const zug = useZug(stelle, 0.25 + 0.2 * Math.max(1, neue.length), waechst), t = useAblauf(), { tipps = 0 } = useLage(), [hinweis, sag] = useHinweis(stelle);
  const sichtbar = (i: number) => { const k = folge.current.indexOf(i); return bekannt.includes(i) && (gemessen.includes(i) || k < 0 || zug >= (k + 1) / (folge.current.length + 0.5)); };
  const verraten = brett.blau !== undefined && bekannt.includes(brett.blau), weg = useMemo(() => (t === null ? null : kette(brett, gemessen)), [brett, stelle, t === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const an = (g: number) => { const k = weg?.geraden.indexOf(g) ?? -1; return k < 0 || t === null ? 0 : teil(t, (0.75 * k) / weg!.geraden.length, (0.75 * (k + 1)) / weg!.geraden.length); };

  const tippe = (p: Punkt) => {
    const i = felder.findIndex((f) => gleicherPunkt(f, p));
    if (gemessen.includes(i)) { onStand?.({ art: "winkelnetz", gemessen: gemessen.filter((x) => x !== i) }); return; }
    if (i === brett.rot) { sag("Den roten Winkel kannst du nicht messen. Er soll sich berechnen lassen."); return; }
    if (i === brett.blau) { sag("Der blaue Winkel soll geheim bleiben."); return; }
    if (!messbar(brett, i)) { sag("Dieser Winkel ist zugeklebt."); return; }
    if (bekannt.includes(i)) { sag("Diesen Winkel kennst du schon."); return; }
    if (noch <= 0) { sag(`Alle ${brett.hoechstens} Messungen sind verbraucht. Ein gemessener Winkel lässt sich durch Antippen zurücknehmen.`); return; }
    onStand?.({ art: "winkelnetz", gemessen: [...gemessen, i] });
  };
  const wort = (i: number) => `Winkel zwischen ${geradenName(brett.winkel[i][0])} und ${geradenName(brett.winkel[i][1])}${i === brett.rot ? ", rot" : i === brett.blau ? ", blau" : brett.zu.includes(i) ? ", zugeklebt" : ""}${bekannt.includes(i) ? `, ${brett.winkel[i][3]} Grad${gemessen.includes(i) ? ", gemessen" : ""}` : ", unbekannt"}`;
  return (
    <MitFuss
      klasse="knb-winkelnetz" spielt={!!onStand} noch={noch} von={brett.hoechstens} wort={["Messung", "Messungen"]}
      hinweis={hinweis ?? (verraten ? { text: "Jetzt lässt sich auch der blaue Winkel berechnen. Er soll geheim bleiben.", n: -1 } : null)}
      feld={
        <Ebene flaeche={flaeche} erlaubt={felder} spielt={!!onStand} fuss={FUSS} sag={(p) => wort(felder.findIndex((f) => gleicherPunkt(f, p)))} name={`${brett.geraden.length} Geraden. ${brett.winkel.map((_, i) => wort(i)).join("; ")}.`} onTipp={tippe}>
          {({ px }) => (
            <>
              {strecken.map(([a, b], i) => <line key={i} className="gerade" x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} strokeWidth={2 / px} />)}
              {strecken.map(([a, b], i) => { const w = an(i); return w > 0 && <line key={i} className={"kette" + (weg!.ganz ? "" : " offen")} x1={a[0]} y1={-a[1]} x2={a[0] + (b[0] - a[0]) * w} y2={-a[1] - (b[1] - a[1]) * w} strokeWidth={6 / px} />; })}
              {brett.geraden.map((g, i) => {
                const { buchstabe, pfeil } = orte[i], parallel = brett.geraden.some((h, k) => k !== i && h[3] === g[3]), erste = brett.geraden.findIndex((h) => h[3] === g[3]), paare = [...new Set(brett.geraden.map((h) => h[3]).filter((s, k, l) => l.indexOf(s) !== k))], strich = paare.indexOf(brett.geraden[erste][3]) + 1;
                // gleiche Richtung der Pfeile bei Parallelen
                return (
                  <g key={i}>
                    <text className="name" x={buchstabe[0]} y={-buchstabe[1]} fontSize={Math.max(17 / px, 0.32)} strokeWidth={4 / px}>{geradenName(i)}</text>
                    {parallel && Array.from({ length: strich }, (_, k) => <path key={k} className="pfeil" d={`M${-6 / px} ${-6 / px}L${3 / px} 0L${-6 / px} ${6 / px}`} transform={`translate(${pfeil[0]} ${-pfeil[1]}) rotate(${-brett.geraden[erste][2]}) translate(${(k * 7) / px} 0)`} strokeWidth={3 / px} />)}
                  </g>
                );
              })}
              {brett.winkel.map((w, i) => {
                const [x, y] = kreuzung(brett, w), r = w[3] < 45 ? 0.62 : 0.42, a = w[2] * R, b = (w[2] + w[3]) * R, art = i === brett.rot ? " rot" : i === brett.blau ? " blau" : brett.zu.includes(i) ? " zu" : "", da = sichtbar(i);
                const [u, v] = felder[i], g = Math.min(0.42, Math.max(0.33, 16 / px)), rund = Math.max(0.44, 15 / px), schild = t !== null && i === brett.rot && weg?.ganz ? 1 + 0.25 * Math.sin(Math.PI * teil(t, 0.75, 1)) : 1;
                return (
                  <g key={i} className={"winkel" + art + (da ? " da" : "") + (gemessen.includes(i) ? " gemessen" : "")}>
                    <path className="bogen" d={`M${x} ${-y}L${x + r * Math.cos(a)} ${-y - r * Math.sin(a)}A${r} ${r} 0 0 0 ${x + r * Math.cos(b)} ${-y - r * Math.sin(b)}Z`} strokeWidth={1.8 / px} />
                    <g transform={`translate(${u} ${-v}) scale(${schild})`}>
                      {i === brett.blau ? <rect className="feld" x={-rund} y={-rund * 0.86} width={rund * 2} height={rund * 1.72} rx={0.1} strokeWidth={2.5 / px} /> : <circle className="feld" r={rund} strokeWidth={(art === " rot" ? 3 : 2) / px} />}
                      {da ? <text fontSize={w[3] > 99 ? g * 0.84 : g}>{w[3]}°</text> : art === " rot" ? <text fontSize={g * 1.3}>?</text>
                        : art === " blau" ? <g className="schloss"><path d="M-.12 -.02V-.13A.12 .12 0 0 1 .12 -.13V-.02" strokeWidth={0.05} /><rect x={-0.19} y={-0.04} width={0.38} height={0.28} rx={0.05} /></g>
                        : art === " zu" ? <g className="pflaster" transform="rotate(-38)"><rect x={-0.42} y={-0.17} width={0.84} height={0.34} rx={0.17} strokeWidth={1.2 / px} /><rect className="kissen" x={-0.16} y={-0.17} width={0.32} height={0.34} /></g>
                        : <circle className="punkt" r={3.5 / px} />}
                    </g>
                    {tipps >= 3 && brett.tipp === i && !gemessen.includes(i) && <circle className="tipp" cx={u} cy={-v} r={rund + 5 / px} strokeWidth={3 / px} strokeDasharray={`${6 / px} ${4 / px}`} />}
                  </g>
                );
              })}
            </>
          )}
        </Ebene>
      }
    />
  );
}
