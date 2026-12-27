// Ansicht der Brettart „rohesei“: der Graph als Landschaft, darin das Ei, im Zieltal ein Nest. Vier Knöpfe ändern a und b, der Graph verformt sich weich und das
// Ei folgt seinem Tiefpunkt. Verschwindet der, rollt es los und zerbricht. Ist es geschafft, läuft der ganze Weg noch einmal ab, darunter als Plan mit a und b.
import { useId, useMemo, useState, type CSSProperties } from "react";
import { bruchSatz, eiWeg, eiZug, fSteigung, fWert, hatTal, KNOPF, taeler, talName, tiefpunkt, wendestellen, type EiKnopf, type EiLage, type RoheseiBrett, type RoheseiStand } from "../../content/knobel/art-rohesei";
import { zahl } from "../../content/knobel/profil";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { Satz, Term } from "./Gesetzt";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./rohesei.css";

const W = 366, GRAPH = 246, REIHE = 60, PLAN = 128, em = (px: number) => `calc(var(--u) * ${px / 40})`, SAGT: Record<EiKnopf, string> = { a: "a kleiner", A: "a größer", b: "b kleiner", B: "b größer" };
const zwischen = (x: number, y: number, u: number) => x + (y - x) * u, weichT = (u: number) => u * u * (3 - 2 * u);

/** Wo ist das Ei, während aus der Lage von die Lage nach wird? u = 0 bis 1 */
function eiOrt(f: RoheseiBrett, von: EiLage, nach: EiLage, bruch: boolean, u: number): { a: number; b: number; x: number; kaputt: boolean } {
  const tal = nach.tal >= 0 ? nach.tal : von.tal, lage = (v: number) => ({ a: zwischen(von.a, nach.a, v), b: zwischen(von.b, nach.b, v) });
  if (!bruch) { const l = lage(weichT(u)); return { ...l, x: tiefpunkt(f, l.a, l.b, tal), kaputt: false }; }
  // bis der Tiefpunkt verschwindet, dann rollt es ins nächste Tal
  const G = 0.5, l = lage(weichT(Math.min(1, u / G)));
  let ende = 0;
  for (let i = 1; i <= 40; i++) { const m = lage(i / 40); if (von.tal < 0 || nach.tal < 0 || !wendestellen(f, m.a).length ? von.tal < 0 : hatTal(f, m.a, m.b, von.tal)) ende = i / 40; else break; }
  const m = lage(ende), start = tiefpunkt(f, m.a, m.b, von.tal), hang = fSteigung(f, nach.a, nach.b, start), ziele = taeler(f, nach.a, nach.b).map((i) => tiefpunkt(f, nach.a, nach.b, i)), drueben = ziele.filter((x) => (hang < 0 ? x > start : x < start));
  const ziel = (drueben.length ? drueben : ziele).reduce((p, x) => (Math.abs(x - start) < Math.abs(p - start) ? x : p)), los = G * 0.9, jetzt = weichT(Math.min(1, u / G));
  const x = jetzt <= ende && u < G ? tiefpunkt(f, l.a, l.b, von.tal) : zwischen(start, ziel, Math.max(0, Math.min(1, (u - los) / (1 - los))) ** 1.6);
  return { ...l, x, kaputt: u >= 1 };
}

export default function RoheseiAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<RoheseiBrett>) {
  const { zuege } = stand, spielt = !!onStand, n = zuege.length, weg = eiWeg(brett, zuege) ?? { lagen: [{ a: brett.start[0], b: brett.start[1], tal: brett.tal }], bruch: null }, { lagen, bruch } = weg, jetzt = lagen.at(-1)!;
  const [hinweis, sag] = useHinweis(zuege), t = useAblauf(), kappe = useId(), { ablauf } = useLage(), gut = ablauf?.status === "ok" && t !== null, film = gut && t < 1 && n > 0;
  // Bewegung von der vorigen Lage aus, auch beim Zurücknehmen
  const [paar, setPaar] = useState({ von: zuege, nach: zuege });
  if (paar.nach !== zuege) setPaar({ von: paar.nach, nach: zuege });
  const zugZeit = useZug(zuege, bruch ? 1 : 0.4, spielt), voll = brett.zuege !== undefined && n >= brett.zuege;
  const druecke = (k: EiKnopf) => {
    if (!spielt || bruch) return;
    if (voll || n >= 80) { sag(`Die ${brett.zuege ?? 80} Züge sind verbraucht. „Zurück“ nimmt den letzten weg.`); return; }
    if (eiZug(brett, jetzt, k)) onStand?.({ art: "rohesei", zuege: zuege + k } satisfies RoheseiStand);
  };
  useTasten(spielt, (taste) => { const k = ({ ArrowLeft: "a", ArrowRight: "A", ArrowDown: "b", ArrowUp: "B" } as Record<string, EiKnopf>)[taste]; if (k) druecke(k); return !!k; });

  let bild = eiOrt(brett, lagen.at(-2) ?? jetzt, jetzt, !!bruch, 1), bis = n;
  if (film) { const s = Math.min(n - 1, Math.floor(t * n)); bild = eiOrt(brett, lagen[s], lagen[s + 1], false, t * n - s); bis = s + (t * n - s); }
  else if (zugZeit < 1) {
    const alt = eiWeg(brett, paar.von);
    if (alt && zuege.length > paar.von.length) bild = eiOrt(brett, alt.lagen.at(-1)!, jetzt, !!bruch, zugZeit);
    else if (alt) { const v = alt.lagen.at(-1)!, u = weichT(zugZeit), a = zwischen(v.a, jetzt.a, u), b = zwischen(v.b, jetzt.b, u); bild = { a, b, x: tiefpunkt(brett, a, b, jetzt.tal >= 0 ? jetzt.tal : v.tal), kaputt: false }; }
  }

  // ---- Bildausschnitt: alle Täler, die es im Bereich gibt; die Höhe passt sich weich an ----
  const [xl, xr] = useMemo(() => { const xs: number[] = []; for (let a = brett.aBereich[0]; a <= brett.aBereich[1]; a += brett.schritt[0]) for (const b of brett.bBereich) for (const i of taeler(brett, a, b)) xs.push(tiefpunkt(brett, a, b, i)); return [Math.min(...xs) - 0.62, Math.max(...xs) + 0.62]; }, [brett]);
  const HOCH = gut ? GRAPH + REIHE - PLAN : GRAPH, f = (x: number) => fWert(brett, bild.a, bild.b, x), X = (x: number) => ((x - xl) / (xr - xl)) * W, werte = Array.from({ length: 151 }, (_, i) => f(xl + ((xr - xl) * i) / 150));
  const unten = Math.min(...werte), innen = werte.slice(20, 131), oben = Math.max(unten + 1, ...innen), Y = (y: number) => HOCH - 22 - ((y - unten) / (oben - unten)) * (HOCH - 62);
  const linie = werte.map((y, i) => `${((W * i) / 150).toFixed(1)},${Math.max(-60, Y(y)).toFixed(1)}`).join("L"), neigung = (x: number) => (Math.atan2(Y(f(x + 0.02)) - Y(f(x - 0.02)), X(x + 0.02) - X(x - 0.02)) * 180) / Math.PI;
  const nest = tiefpunkt(brett, ...brett.start, brett.ziel), rollt = bild.kaputt ? 0 : (bild.x - tiefpunkt(brett, bild.a, bild.b, jetzt.tal)) * (bruch ? 260 : 0);
  const wert = (name: "a" | "b", ist: number, soll: number) => <span className={"ei-wert" + (ist === soll ? " da" : "")}><Term text={`${name} = ${zahl(ist)}`} /><small>Ende {zahl(soll)}</small></span>;
  const taste = (k: EiKnopf) => <button type="button" className="ei-knopf" data-keep-enter disabled={!!bruch || !eiZug(brett, jetzt, k)} aria-label={SAGT[k]} onClick={() => druecke(k)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={KNOPF[k][0] + KNOPF[k][1] > 0 ? "M5 12H19M12 5V19" : "M5 12H19"} /></svg></button>;
  return (
    <MitFuss
      klasse="knb-rohesei" spielt={spielt} hinweis={bruch ? null : hinweis}
      mehr={bruch ? <p className="knb-einwand" role="status"><Satz text={bruchSatz(jetzt, bruch)} formeln /></p> : <p className="knb-profilanfang">{n === 0 ? "Jeder Knopfdruck ist ein Zug." : brett.zuege ? `Züge: ${n} von ${brett.zuege}` : `Züge: ${n}`}</p>}
      feld={
        <div className="knb" style={masse(W / 40, (GRAPH + REIHE) / 40, FUSS)}>
          <svg className="knb-svg" viewBox={`0 0 ${W} ${HOCH}`} style={{ width: em(W), height: em(HOCH) }} role="img" aria-label={`Graph mit a = ${zahl(jetzt.a)} und b = ${zahl(jetzt.b)}, ${taeler(brett, jetzt.a, jetzt.b).length === 1 ? "ein Tal" : `${taeler(brett, jetzt.a, jetzt.b).length} Täler`}. ${bruch ? "Das Ei ist zerbrochen." : jetzt.tal < 0 ? "Das Ei liegt im einzigen Tal." : `Das Ei liegt im ${talName(brett, jetzt.tal)} Tal.`}`}>
            <clipPath id={kappe}><rect x={1} y={1} width={W - 2} height={HOCH - 2} rx={14} /></clipPath>
            <g clipPath={`url(#${kappe})`}>
              <rect className="himmel" width={W} height={HOCH} />
              <path className="land" d={`M${linie}V${HOCH}H0Z`} />
              <path className="yachse" d={`M${X(0)},8V${HOCH - 4}`} />
              <path className="graph" d={`M${linie}`} />
            </g>
            <rect className="rahmen" x={1} y={1} width={W - 2} height={HOCH - 2} rx={14} />
            <g className={"nest" + (gut ? " voll" : "")} transform={`translate(${X(nest)} ${Y(f(nest))}) rotate(${neigung(nest)})`}><path className="reisig" d="M-17,-9Q-15,3 0,3Q15,3 17,-9Q9,-3 0,-3Q-9,-3 -17,-9Z" /><path className="halme" d="M-15,-6l9,6M-9,-4l10,6M1,-3l9,4M7,-4l8,-3M-3,2l8,-5" /></g>
            {bild.kaputt ? <g className="scherben" transform={`translate(${X(bild.x)} ${Y(f(bild.x))}) rotate(${neigung(bild.x)})`}><ellipse className="eiweiss" cy={-2} rx={22} ry={4.6} /><ellipse className="dotter" cx={2} cy={-5} rx={7} ry={4.6} /><path className="schale" d="M-24,-3a8,9 0 0 1 14,-7l-3,3l1,3l-3,2zM13,-3l2,-4l-1,-3l4,-1a8,8 0 0 1 7,8z" /></g>
              : <g className="ei" transform={`translate(${X(bild.x)} ${Y(f(bild.x))}) rotate(${neigung(bild.x)})`}><path d="M0,-25C6,-25 10,-15 10,-9.5A10,9.5 0 0 1 -10,-9.5C-10,-15 -6,-25 0,-25Z" transform={`rotate(${rollt} 0 -11)`} /><path className="glanz" d="M-4.6,-17q1.4,-3.4 3.4,-4.4" transform={`rotate(${rollt} 0 -11)`} /></g>}
          </svg>
          {gut ? <Plan brett={brett} lagen={lagen} bis={bis} /> : (
            <div className="ei-reihe" style={{ "--k": em(1), height: em(REIHE), visibility: spielt || imSpiel ? undefined : "hidden" } as CSSProperties}>
              <div>{taste("a")}{wert("a", jetzt.a, brett.start[0])}{taste("A")}</div><div>{taste("b")}{wert("b", jetzt.b, brett.start[1])}{taste("B")}</div>
            </div>
          )}
        </div>
      }
    />
  );
}

/** Plan: b nach rechts, a nach oben, gefärbt = mehr als ein Tal, dazu der eigene Weg */
function Plan({ brett, lagen, bis }: { brett: RoheseiBrett; lagen: EiLage[]; bis: number }) {
  const [da, db] = brett.schritt, na = (brett.aBereich[1] - brett.aBereich[0]) / da + 1, nb = (brett.bBereich[1] - brett.bBereich[0]) / db + 1, z = Math.min((PLAN - 26) / na, 16), breit = Math.min((W - 164) / nb, z * 1.55), L = (W - nb * breit - 142) / 2 + 22, X = (b: number) => L + ((b - brett.bBereich[0]) / db + 0.5) * breit, Y = (a: number) => 10 + na * z - ((a - brett.aBereich[0]) / da + 0.5) * z;
  // der gefärbte Bereich fein in Streifen, damit man seine Spitzen sieht
  const bereich = useMemo(() => {
    const zeilen = 90, spalten = 180, a0 = brett.aBereich[0] - da / 2, b0 = brett.bBereich[0] - db / 2; let d = "";
    for (let i = 0; i < zeilen; i++) for (let k = 0, ab = -1; k <= spalten; k++) {
      const viele = k < spalten && taeler(brett, a0 + ((i + 0.5) * na * da) / zeilen, b0 + ((k + 0.5) * nb * db) / spalten).length > 1;
      if (viele && ab < 0) ab = k;
      if (!viele && ab >= 0) { d += `M${((ab * nb) / spalten).toFixed(3)},${(na - ((i + 1) * na) / zeilen).toFixed(3)}h${(((k - ab) * nb) / spalten).toFixed(3)}v${(na / zeilen + 0.02).toFixed(3)}h${(((ab - k) * nb) / spalten).toFixed(3)}z`; ab = -1; }
    }
    return d;
  }, [brett, na, nb, da, db]);
  const s = Math.min(lagen.length - 1, Math.floor(bis)), u = bis - s, p = lagen[s], q = lagen[s + 1] ?? p, x = X(zwischen(p.b, q.b, u)), y = Y(zwischen(p.a, q.a, u)), R = L + nb * breit + 16;
  return (
    <svg className="knb-svg ei-plan" viewBox={`0 0 ${W} ${PLAN}`} style={{ width: em(W), height: em(PLAN) }} role="img" aria-label="Plan mit a und b: dein Weg führt aus dem Bereich mit mehreren Tälern hinaus und wieder hinein.">
      <rect className="feld" x={L} y={10} width={nb * breit} height={na * z} rx={4} />
      <path className="mehrere" d={bereich} transform={`translate(${L} 10) scale(${breit} ${z})`} />
      <path className="netz" d={`${Array.from({ length: nb - 1 }, (_, i) => `M${L + (i + 1) * breit},10v${na * z}`).join("")}${Array.from({ length: na - 1 }, (_, i) => `M${L},${10 + (i + 1) * z}h${nb * breit}`).join("")}`} />
      <path className="weg" d={`M${lagen.slice(0, s + 1).map((l) => `${X(l.b)},${Y(l.a)}`).join("L")}L${x},${y}`} />
      <circle className="punkt" cx={X(lagen[0].b)} cy={Y(lagen[0].a)} r={5} /><circle className="hier" cx={x} cy={y} r={5.4} />
      <path className="pfeile" d={`M${L - 7},${10 + na * z}V12l-3.4,6m3.4,-6l3.4,6M${L},${17 + na * z}H${L + nb * breit - 2}l-6,-3.4m6,3.4l-6,3.4`} />
      <text className="name" x={L - 18} y={16}>a</text><text className="name" x={L + nb * breit + 9} y={18 + na * z}>b</text>
      <g className="legende"><rect className="mehrere" x={R} y={14} width={16} height={13} rx={3} /><text x={R + 22} y={21}>mehrere Täler</text><rect className="feld" x={R} y={36} width={16} height={13} rx={3} /><text x={R + 22} y={43}>nur ein Tal</text><path className="weg" d={`M${R},65h16`} /><text x={R + 22} y={65}>dein Weg</text></g>
    </svg>
  );
}
