// Ansicht der Brettart „geist“: einen Stein antippen, dann wird der Geist von dort aus gestreckt (rot) oder zusammengezogen (blau). Strahlen vom Stein durch
// die Ecken zeigen, wohin er rückt; frühere Lagen bleiben als feine Umrisse stehen. Den freien blauen Stein legt man auf einen Gitterpunkt und kann ihn ziehen.
import { useId, useState, type KeyboardEvent } from "react";
import { geistEinwand, geistWeg, gestreckt, steinPasst, steinVon, type GeistBrett, type GeistStand, type Lage, type Zauber } from "../../content/knobel/art-geist";
import type { Zelle } from "../../content/knobel";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./geist.css";

const RAND = 0.74, WEIT = 366;
/** Geist in einem Kästchen: links unten bei 0|0, nach oben negativ */
const FORM = "M0,0V-.5C0,-.84 .2,-1 .5,-1S1,-.84 1,-.5V0L.84,-.13L.67,0L.5,-.13L.33,0L.16,-.13Z";
const zahl = (n: number) => String(n).replace(".", ",");

export default function GeistAnsicht({ brett, stand, onStand }: BrettProps<GeistBrett>) {
  const { xMax, yMax, rot, blau, frei, start, ziel } = brett, { zuege } = stand, spielt = !!onStand, kappe = useId();
  const S = WEIT / (xMax + 2 * RAND), H = (yMax + 2 * RAND) * S, X = (x: number) => (x + RAND) * S, Y = (y: number) => H - (y + RAND) * S;
  const weg = geistWeg(brett, stand) ?? [start], hier = weg.at(-1)!, stelle = JSON.stringify([zuege, stand.stein ?? null]), [hinweis, sag] = useHinweis(stelle), n = zuege.length, noch = brett.zuege - n;
  const t = useAblauf(), { ablauf } = useLage(), gut = ablauf?.status === "ok" && t !== null, film = gut && t! < 1 && n > 0, zugZeit = useZug(JSON.stringify(zuege), 0.6, spielt);
  const [zieht, setZieht] = useState<Zelle | null>(null), stein = zieht ?? stand.stein ?? null;
  const steine: { zug: Zauber; ort: Zelle }[] = [...rot.map((ort, i) => ({ zug: [0, i] as Zauber, ort })), ...(frei ? (stein ? [{ zug: [1, 0] as Zauber, ort: stein }] : []) : blau.map((ort, i) => ({ zug: [1, i] as Zauber, ort })))];

  const zaubere = (zug: Zauber) => {
    if (noch <= 0) { sag(brett.zuege === 1 ? "Der Zug ist gemacht." : `Alle ${brett.zuege} Züge sind gemacht. „Zurück“ nimmt den letzten weg.`); return; }
    const s = steinVon(brett, stand, zug);
    if (!s) return;
    const nein = geistEinwand(brett, gestreckt(hier, s, zug[0] ? 0.5 : 2));
    if (nein) sag(nein); else onStand?.({ ...stand, zuege: [...zuege, zug] });
  };
  /** blauen Stein versetzen: Züge, die ihn schon benutzt haben, sind dann weg */
  const lege = (p: Zelle) => { const ab = zuege.findIndex((q) => q[0] === 1), bleibt = ab < 0 ? zuege : zuege.slice(0, ab); onStand?.({ art: "geist", zuege: bleibt, stein: p } satisfies GeistStand); };
  const punkt = (p: Stelle): Zelle => [Math.max(0, Math.min(xMax, Math.round(p.x / S - RAND))), Math.max(0, Math.min(yMax, Math.round((H - p.y) / S - RAND)))];
  const nah = (p: Stelle) => steine.map((s) => ({ ...s, d: Math.hypot(X(s.ort[0]) - p.x, Y(s.ort[1]) - p.y) })).filter((s) => s.d <= Math.max(0.62 * S, 24 * p.je)).sort((a, b) => a.d - b.d)[0];
  const [los, setLos] = useState<Zauber | null>(null);
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => setLos(nah(p)?.zug ?? null),
    fahr: (p) => { if (frei && los?.[0] === 1 && p.weit) { const q = punkt(p); if (steinPasst(brett, q)) setZieht(q); } },
    hoch: (p) => {
      setLos(null);
      if (zieht) { setZieht(null); if (zieht.join() !== stand.stein?.join()) lege(zieht); return; }
      if (los) { if (!p.weit || nah(p)?.zug.join() === los.join()) zaubere(los); return; }
      if (!frei) return;
      const q = punkt(p);
      if (!steinPasst(brett, q)) return;
      if (stand.stein && zuege.some((z) => z[0] === 1)) sag("Der blaue Stein war schon dran. Zieh ihn, dann fallen seine Züge weg."); else lege(q);
    },
    ab: () => { setLos(null); setZieht(null); },
  });
  useTasten(spielt && !!frei, (taste) => {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, Zelle>)[taste];
    if (!d) return false;
    let q: Zelle = stand.stein ? [stand.stein[0] + d[0], stand.stein[1] + d[1]] : [xMax >> 1, yMax >> 1];
    while (rot.some((r) => r.join() === q.join())) q = [q[0] + d[0], q[1] + d[1]];
    if (steinPasst(brett, q)) lege(q);
    return true;
  });

  // ---- Bewegung: der letzte Zug oder nach dem Lösen alle ----
  const s = film ? Math.min(n - 1, Math.floor(t! * n)) : n - 1, u = film ? teil(t! * n - s, 0.08, 0.8) : teil(zugZeit, 0, 1), von = weg[Math.max(0, s)], nach = weg[s + 1] ?? von, kern = s >= 0 ? steinVon(brett, stand, zuege[s]) : null;
  const jetzt: Lage = [0, 1, 2].map((i) => von[i] + (nach[i] - von[i]) * u) as Lage, bewegt = kern && (film || u < 1), blauDran = s >= 0 && zuege[s][0] === 1;
  const bild = ([x, y, g]: Lage) => `translate(${X(x)} ${Y(y)}) scale(${g * S})`, da = gut && t === 1;
  const strahlen = kern && !da ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => { const e = [von, nach].map((l): Zelle => [l[0] + a * l[2], l[1] + b * l[2]]), weiter = Math.hypot(e[0][0] - kern[0], e[0][1] - kern[1]) > Math.hypot(e[1][0] - kern[0], e[1][1] - kern[1]) ? e[0] : e[1]; return <path key={`${a}${b}`} d={`M${X(kern[0])},${Y(kern[1])}L${X(weiter[0])},${Y(weiter[1])}`} />; }) : null;
  const ort = (p: readonly number[]) => p.map(zahl).join(" | ");
  return (
    <MitFuss
      klasse="knb-spukfeld" spielt={spielt} hinweis={hinweis} noch={noch} von={brett.zuege} wort={["Zug", "Züge"]}
      mehr={frei && !stand.stein && spielt ? <p className="knb-noch"><svg className="gs-knopf" viewBox="-16 -16 32 32" aria-hidden="true"><Stein blau /></svg>Leg den blauen Stein auf einen Gitterpunkt.</p> : undefined}
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={`Geist unten links bei ${ort(hier.slice(0, 2))}, Größe ${zahl(hier[2])}. Umriss unten links bei ${ort(ziel.slice(0, 2))}, Größe ${zahl(ziel[2])}.`} {...griff}>
            <rect className="himmel" x={1} y={1} width={WEIT - 2} height={H - 2} rx={14} />
            <clipPath id={kappe}><rect x={2} y={2} width={WEIT - 4} height={H - 4} rx={13} /></clipPath>
            <g className="gitter">{Array.from({ length: xMax + 1 }, (_, x) => <path key={`x${x}`} d={`M${X(x)},${Y(0)}V${Y(yMax)}`} />)}{Array.from({ length: yMax + 1 }, (_, y) => <path key={`y${y}`} d={`M${X(0)},${Y(y)}H${X(xMax)}`} />)}</g>
            <g className="zahlen" aria-hidden="true">{Array.from({ length: xMax + 1 }, (_, x) => <text key={`x${x}`} x={X(x)} y={Y(0) + 13}>{x}</text>)}{Array.from({ length: yMax + 1 }, (_, y) => <text key={`y${y}`} x={X(0) - 13} y={Y(y)}>{y}</text>)}</g>
            <g clipPath={`url(#${kappe})`}>
              {weg.slice(0, film ? s + 1 : -1).map((l, i) => <path key={i} className="spur" d={FORM} transform={bild(l)} strokeWidth={1.4 / (l[2] * S)} />)}
              {strahlen && <g className={"strahlen" + (blauDran ? " blau" : "") + (bewegt ? "" : " leise")}>{strahlen}</g>}
              <Geist lage={jetzt} bild={bild(jetzt)} S={S} froh={da} />
              <path className={"umriss" + (da ? " da" : "")} d={FORM} transform={bild(ziel)} strokeWidth={2.8 / (ziel[2] * S)} strokeDasharray={`${8 / (ziel[2] * S)} ${5 / (ziel[2] * S)}`} />
            </g>
            {steine.map(({ zug, ort: p }) => {
              const an = bewegt && kern?.join() === p.join(), taste = (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); zaubere(zug); };
              return <g key={zug.join()} className={"stein" + (an ? " an" : "") + (zieht && zug[0] ? " zieht" : "")} transform={`translate(${X(p[0])} ${Y(p[1])}) scale(${an || (zieht && zug[0]) ? 1.22 : 1})`} {...(spielt ? { role: "button", tabIndex: 0, "aria-label": `${zug[0] ? "Blauer" : "Roter"} Stein bei ${ort(p)}`, onKeyDown: taste } : {})}><Stein blau={zug[0] === 1} /></g>;
            })}
          </svg>
        </div>
      }
    />
  );
}

const Stein = ({ blau = false }: { blau?: boolean }) => (
  <>
    {blau ? <path className="blau" d="M0,-15L4.6,-10.6L10.6,-10.6L10.6,-4.6L15,0L10.6,4.6L10.6,10.6L4.6,10.6L0,15L-4.6,10.6L-10.6,10.6L-10.6,4.6L-15,0L-10.6,-4.6L-10.6,-10.6L-4.6,-10.6Z" /> : <circle className="rot" r={13} />}
    <text>{blau ? ": 2" : "· 2"}</text>
  </>
);
function Geist({ lage: [, , g], bild, S, froh }: { lage: Lage; bild: string; S: number; froh: boolean }) {
  return (
    <g className={"geist" + (froh ? " froh" : "")} transform={bild}>
      <path className="leib" d={FORM} strokeWidth={2.4 / (g * S)} />
      {froh ? <path className="mund" d="M.26,-.6Q.34,-.7 .42,-.6M.58,-.6Q.66,-.7 .74,-.6" strokeWidth={0.055} /> : <><ellipse cx={0.35} cy={-0.62} rx={0.07} ry={0.1} /><ellipse cx={0.65} cy={-0.62} rx={0.07} ry={0.1} /></>}
      <path className="mund" d={froh ? "M.36,-.42Q.5,-.24 .64,-.42" : "M.42,-.36Q.5,-.42 .58,-.36"} strokeWidth={0.05} />
    </g>
  );
}
