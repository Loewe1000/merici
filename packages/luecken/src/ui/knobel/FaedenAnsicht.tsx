// Ansicht der Brettart „faeden“: links je Faden ein Kartenplatz, rechts (und vielleicht in der Mitte) Haken in der verlangten Reihenfolge. Nach „Prüfen“
// werden die Fäden von links nach rechts gezogen. Gezeichnet ist nur, welcher Graph über welchem liegt: an jeder Stelle der Rang, mit weichen Übergängen.
import { useMemo } from "react";
import { fadenName, type FaedenBrett, type Fadenterm, ORTE, reihenfolge, sollReihe, termText, termeVon, verkehrt } from "../../content/knobel/art-faeden";
import { Term, termGroesse } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./faeden.css";

/** in Einheiten von 40 „Handypixeln“ */
const B = 9.15, ZEILE = 1.18, KOPF = 0.54, KARTE = 2.98, SATZ = 0.5, VORRAT = 1.16, X0 = KARTE + 0.62, X1 = B - 0.92, PROBEN = 240;
const wert = (t: Fadenterm, x: number) => t.reduce((a, [h, z]) => a + (z / 10) * x ** h, 0);
/** Rang jedes Fadens an 0..PROBEN Stellen: Reihenfolge der Kreuzungen stimmt, ihre Abstände sind verzerrt, dann geglättet */
function raenge(terme: Fadenterm[], mitte: boolean): number[][] {
  const n = terme.length, roh = terme.map(() => [] as number[]);
  /** verschiedene Reihenfolgen von x = 0 nach außen */
  const folge = (vz: 1 | -1) => {
    const l: number[][] = [];
    for (let i = 0; i <= 900; i++) { const x = vz * 10 ** (i / 100 - 4.5), r = terme.map((_, k) => k).sort((p, q) => wert(terme[q], x) - wert(terme[p], x)); if (r.join() !== l[l.length - 1]?.join()) l.push(r); }
    const aussen = reihenfolge(terme, vz < 0 ? "links" : "rechts");
    return l[l.length - 1].join() === aussen.join() ? l : [...l, aussen];
  };
  const links = folge(-1), rechts = folge(1), W = Math.max(3, Math.min(9, Math.round(75 / (links.length + rechts.length))));
  for (let i = 0; i <= PROBEN; i++) {
    const u = (2 * i) / PROBEN - 1, a = Math.abs(u), seite = u < 0 ? links : rechts, ruhig = mitte ? 0.13 : 0;
    // jede Reihenfolge zwischen zwei Kreuzungen bekommt gleich viel Platz, außen etwas mehr
    const k = Math.min(seite.length - 1, Math.floor((Math.max(0, a - ruhig) / (0.8 - ruhig)) * (seite.length - 1)));
    (mitte && a <= ruhig ? reihenfolge(terme, "mitte") : seite[k]).forEach((f, rang) => { roh[f][i] = rang; });
  }
  return roh.map((r) => r.map((_, i) => { let s = 0, g = 0; for (let d = -W; d <= W; d++) { const w = 1 + Math.cos((Math.PI * d) / (W + 1)), j = Math.max(0, Math.min(PROBEN, i + d)); s += w * r[j]; g += w; } return Math.max(0, Math.min(n - 1, s / g)); }));
}

export default function FaedenAnsicht({ brett, stand, onStand }: BrettProps<FaedenBrett>) {
  const { karten } = brett, n = brett.rechts.length, t = useAblauf(), Y = (rang: number) => KOPF + (rang + 0.5) * ZEILE, oben = KOPF + n * ZEILE, spalten = karten.every((k) => termText(k).length < 10) ? 4 : 3, fach = (B - 0.15) / spalten, zeilen = Math.ceil(karten.length / spalten), H = oben + SATZ + zeilen * VORRAT, em = (x: number) => `calc(var(--u) * ${x})`;
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: karten.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "faeden", plaetze })), name: (k) => termText(karten[k]),
    bild: (k, p) => <span style={{ fontSize: em(termGroesse(termText(karten[k]), p === null ? fach : KARTE, 1.1, 0.5)) }}><Term text={termText(karten[k])} /></span>,
  });
  const voll = t !== null && !stand.plaetze.includes(null), terme = voll ? termeVon(brett, stand) : [], r = useMemo(() => (voll ? raenge(termeVon(brett, stand), !!brett.mitte) : []), [voll, brett, stand]), weit = voll ? Math.min(1, t / 0.88) : 0, fertig = voll && t >= 0.88;
  const falsch = voll ? ORTE.map((wo) => ({ wo, f: verkehrt(brett, terme, wo) })).find((x) => x.f) : undefined, laut = new Set(fertig ? falsch?.f ?? [] : []);
  const X = (i: number) => X0 + ((X1 - X0) * i) / PROBEN, gut = fertig && !falsch, bis = Math.floor(weit * (PROBEN + 24)) - 24, ortX = { links: X0 + 0.02, mitte: (X0 + X1) / 2, rechts: X1 };
  const linie = (k: number) => {
    // vom Kartenplatz zum Rang ganz links, dann den Rängen nach
    const y0 = Y(k), y1 = Y(r[k][0]), vor = Array.from({ length: 25 }, (_, i) => ({ x: KARTE + 0.1 + ((X0 - KARTE - 0.1) * i) / 24, y: y0 + (y1 - y0) * teil(i / 24, 0, 1) })), rest = [...r[k].map((rang, i) => ({ x: X(i), y: Y(rang) })), { x: X1 + 0.24, y: Y(r[k][PROBEN]) }];
    return [...vor, ...rest].slice(0, 25 + bis).map((p) => `${Math.round(p.x * 100) / 100},${Math.round(p.y * 100) / 100}`).join(" ");
  };
  return (
    <div className={"knb knb-faeden" + (gut ? " straff" : "")} style={masse(B, H)}>
      <div className="fdn-feld">
        <svg className="knb-svg" viewBox={`0 0 ${B * 40} ${oben * 40}`} style={{ height: em(oben) }} role="img" aria-label={`Fäden von oben nach unten: ${ORTE.flatMap((wo) => { const s = sollReihe(brett, wo); return s ? [`${wo === "mitte" ? "bei x = 0" : `ganz weit ${wo}`} ${s.map(fadenName).join(", ")}${voll ? `, mit deinen Karten ${reihenfolge(terme, wo).map(fadenName).join(", ")}` : ""}`] : []; }).join("; ")}.`}>
          <g transform="scale(40)">
            <rect className="flaeche" x={X0} y={KOPF} width={X1 - X0} height={n * ZEILE} />
            {brett.mitte && <path className="nullachse" d={`M${ortX.mitte} ${KOPF}V${oben}`} />}
          </g>
          {([["links", "ganz weit links", "start", (KARTE + 0.12) * 40], ["mitte", "x = 0", "middle", ortX.mitte * 40 + 6], ["rechts", "ganz weit rechts", "end", B * 40 - 2]] as const).map(([wo, wort, anker, x]) => (wo !== "mitte" || brett.mitte) && <text key={wo} className={wo === "mitte" ? "formel" : "kopf"} x={x} y={11} style={{ textAnchor: anker }}>{brett.mitte && wo !== "mitte" ? wo === "links" ? "weit links" : "weit rechts" : wort}</text>)}
          <g transform="scale(40)">{voll && terme.map((_, k) => <polyline key={k} className={`faden f${k}` + (laut.has(k) ? " laut" : laut.size ? " leise" : "")} points={linie(k)} />)}</g>
          {/* Haken: verlangt; daneben, welcher Faden dort wirklich ankommt */}
          {ORTE.flatMap((wo) => (sollReihe(brett, wo) ?? []).map((k, i) => {
            const x = (wo === "links" ? KARTE + 0.32 : wo === "mitte" ? ortX.mitte : X1 + 0.5) * 40, y = Y(i) * 40, stoert = fertig && falsch?.wo === wo && !!falsch.f?.includes(k);
            return <g key={`${wo}${i}`} transform={`translate(${x} ${y})`} className={`haken f${k}` + (stoert ? " laut" : "")}><circle r={10.5} /><text y={0.6}>{fadenName(k)}</text></g>;
          }))}
        </svg>
        <div className="fdn-plaetze">{stand.plaetze.map((_, p) => legen.platz(p, `Faden ${fadenName(p)}`, { style: { width: em(KARTE), height: em(1.12), marginBottom: em(ZEILE - 1.12) } }))}</div>
        <p className="fdn-satz" style={{ top: em(oben), height: em(SATZ) }}>{voll ? "Gezeichnet ist, welcher Graph oben liegt." : ""}</p>
        <div className="pl-vorrat fdn-vorrat" role="group" aria-label="Karten" style={{ top: em(oben + SATZ), gridTemplateColumns: `repeat(${spalten}, ${em(fach)})`, gridAutoRows: em(VORRAT) }}>{karten.map((_, k) => legen.vorrat(k, "fdn-fach"))}</div>
      </div>
    </div>
  );
}
