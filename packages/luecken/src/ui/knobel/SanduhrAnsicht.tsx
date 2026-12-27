// Zwei Sanduhren und ein Topf: Jeder Schritt bewegt den Sand sofort, Minuten zeigt erst der Film nach „Prüfen“. Jede Uhr besteht aus zwei gleichen Kegeln,
// Spitze an Spitze; steht im oberen Kegel noch der Teil x vom Sand, reicht er bis zur dritten Wurzel aus x der Höhe.
import { strichHoehe, strichRest, UHR_SCHRITTE, uhrLauf, uhrSchritt, type SanduhrBrett } from "../../content/knobel/art-sanduhr";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { useGleiten } from "./gleiten";
import { Steckreihe, useReihen } from "./Steckreihe";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./sanduhr.css";

const H = 78, B = 40, HALS = 2.4, MITTE = 110;
const r2 = (x: number) => Math.round(x * 100) / 100;
/** halbe Breite des Glases im Abstand y vom Hals */
const halb = (y: number) => HALS + ((B - HALS) * y) / H;

/** „2/3 hoch“ in einer Zeile neben dem Strich, auf der Seite zum Topf; „halb hoch“ in zwei Zeilen */
function Lage({ strich, s, links }: { strich: NonNullable<SanduhrBrett["uhren"][number]["strich"]>; s: number; links: boolean }) {
  if (strich === "1/2") return <>{["halb", "hoch"].map((w, i) => <text key={w} className="snd-lage" x={(links ? 1 : -1) * (halb(s) + 9)} y={-s + (i - 0.5) * 14} style={{ textAnchor: links ? "start" : "end" }}>{w}</text>)}</>;
  // Bruch 10 breit und 27 hoch: er bleibt auch oben neben dem breiter werdenden Glas
  const ab = links ? Math.max(halb(s) + 8, halb(Math.min(H, s + 14)) + 3) : -Math.max(halb(s) + 8, halb(s + 6) + 3) - 43;
  return <><SvgTerm text={strich} x={ab} y={-s} g={13} anker="links" /><text className="snd-lage" x={ab + 13} y={-s} style={{ textAnchor: "start" }}>hoch</text></>;
}

function Uhr({ x, uhr, name, anteil, dreh, wedelt, rinnt, links }: { x: number; uhr: SanduhrBrett["uhren"][number]; name: string; anteil: number; /** Grad */ dreh: number; /** Zahl der Wendungen: jede neue dreht das Glas einmal */ wedelt: number | null; rinnt: boolean; links: boolean }) {
  const h = H * Math.cbrt(Math.max(0, Math.min(1, anteil))), s = uhr.strich ? H * strichHoehe(uhr.strich) : null, seite = links ? 1 : -1, p = Math.sin((Math.min(180, Math.abs(dreh)) * Math.PI) / 180), blass = dreh ? { opacity: Math.max(0, 1 - 3 * p) } : undefined, sanft = wedelt ? "snd-weicht" : undefined;
  return (
    <g transform={`translate(${x} ${MITTE})`}>
      <text className="snd-name" y={-H - 17}>Uhr {name}</text>
      {/* beim Umdrehen etwas kleiner und zur Mitte, sonst ragt das Glas aus dem Bild */}
      <g key={wedelt ?? "film"} className={wedelt ? "snd-dreht" : undefined} style={{ "--zur": `${seite * 12}px` } as React.CSSProperties} transform={dreh ? `translate(${r2(seite * 12 * p)} 0) rotate(${r2(dreh)}) scale(${r2(1 - 0.42 * p)})` : undefined}>
        <path className="snd-glas" d={`M${-B},${-H}H${B}L${HALS},0L${B},${H}H${-B}L${-HALS},0Z`} />
        {h > 0.4 && <path className="snd-sand" d={`M${r2(-halb(h))},${r2(-h)}H${r2(halb(h))}L${HALS},0H${-HALS}Z`} />}
        {h < H - 0.4 && <path className="snd-sand" d={`M${r2(-halb(h))},${r2(h)}H${r2(halb(h))}L${B},${H}H${-B}Z`} />}
        {rinnt && <path className="snd-strahl" d={`M0,-1V${r2(Math.max(3, h))}`} />}
        {s !== null && <path className="snd-strich" d={`M${-halb(s) - 5},${-s}H${halb(s) + 5}M${-halb(s) - 5},${s}H${halb(s) + 5}`} />}
        <path className="snd-rand" d={`M${-B},${-H}L${-HALS},0L${-B},${H}M${B},${-H}L${HALS},0L${B},${H}`} />
        <path className="snd-holz" d={`M${-B - 4},${-H - 7}h${2 * B + 8}v7h${-2 * B - 8}zM${-B - 4},${H}h${2 * B + 8}v7h${-2 * B - 8}z`} />
      </g>
      <g key={`lage${wedelt ?? "film"}`} className={sanft} style={blass}>{s !== null && <Lage strich={uhr.strich!} s={s} links={links} />}</g>
      <text className="snd-lauf" y={H + 23}>läuft {uhr.lauf} min</text>
    </g>
  );
}
const Topf = ({ dampf }: { dampf: boolean }) => (
  <g className="snd-topf"><path d="M-25,-27H25V-7Q25,0 18,0H-18Q-25,0 -25,-7Z" /><path d="M-32,-21h7M25,-21h7" /><path d="M-27,-28H27M-4,-32H4" />{dampf && <path className="snd-dampf" d="M-10,-38q-4,-5 0,-10t0,-10M8,-38q-4,-5 0,-10t0,-10" />}</g>
);
/** Zeichen auf den Plätzen */
const Uhrzeichen = ({ s }: { s: number }) => (
  <svg viewBox="0 0 30 24" className="snd-zeichen" aria-hidden="true">
    {s < 2 ? <><path d="M5.2,8.4A10,10 0 0 1 24.6,8.6M25.4,2.8V9.2H19.2M24.8,15.6A10,10 0 0 1 5.4,15.4M4.6,21.2V14.8H10.8" /><text x="15" y="12.6">{"AB"[s]}</text></>
      : s === 2 ? <path d="M8.5,3.5h13M8.5,20.5h13M10,3.5C10,9 14.2,10 14.2,12S10,15 10,20.5M20,3.5C20,9 15.8,10 15.8,12S20,15 20,20.5" />
        : <path d="M7,9.5H23V17.5Q23,20.5 20,20.5H10Q7,20.5 7,17.5ZM3.6,12H7M23,12h3.4M5.8,6.8H24.2" />}
  </svg>
);

export default function SanduhrAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<SanduhrBrett>) {
  const spielt = !!onStand, t = useAblauf(), film = t !== null && t < 1, schritte = stand.schritte, n = schritte.length;
  const steck = useReihen({ spielt, reihen: [schritte], hoechstens: [brett.hoechstens], setze: ([neu]) => onStand?.({ art: "sanduhr", schritte: neu }) });
  const lauf = uhrLauf(brett, schritte), ende = lauf[n], geht = (s: number) => !(s === 2 && !uhrSchrittMoeglich(brett, lauf[Math.min(n, luecke(steck))])) && !(s === 3 && schritte.includes(3));
  const druecke = (s: number) => { if (geht(s)) steck.druecke(s); };
  useTasten(spielt, (taste) => {
    if (taste === "Backspace" || taste === "Delete") return steck.zurueck();
    const s = "abwt".indexOf(taste.toLowerCase());
    if (s < 0 || (s === 3 && !brett.topf)) return false;
    druecke(s);
    return true;
  });
  // Film: Umdrehen kurz, Warten länger
  const dauer = schritte.map((s) => (s < 2 ? 1 : s === 2 ? 2 : 1.2)), summe = dauer.reduce((a, b) => a + b, 0);
  let k = n, f = 0;
  if (film) { let rest = Math.min(1, t / 0.96) * summe; k = 0; while (k < n && rest >= dauer[k]) rest -= dauer[k++]; f = k < n ? rest / dauer[k] : 0; }
  const vor = lauf[k], nach = lauf[Math.min(n, k + 1)], jetzt = k < n ? schritte[k] : -1, misch = (a: number, b: number) => a + (b - a) * f;
  const oben = film ? vor.oben.map((x, i) => (jetzt === 2 ? misch(x, nach.oben[i]) : jetzt === i ? nach.oben[i] : x)) : ende.oben;
  const gleitet = useGleiten(oben, 0.4), sand = film ? oben : gleitet;
  const zeit = film && jetzt === 2 ? misch(vor.zeit, nach.zeit) : vor.zeit, auf = film ? (jetzt === 3 ? null : vor.topf) : ende.topf, hebt = film && jetzt === 3 ? teil(f, 0, 1) : auf !== null ? 1 : 0;
  const stand_ = t === null ? 0 : Math.round(auf === null ? 0 : zeit - auf), x = [58, 308], herd = 183;
  const wort = `${brett.uhren.map((u, i) => `Uhr ${"AB"[i]} läuft ${u.lauf} Minuten${u.strich ? `, Strich auf ${u.strich} der Höhe` : ""}, ${ende.oben[i] === 0 ? "oben leer" : ende.oben[i] === u.lauf ? "oben voll" : ende.oben[i] === strichRest(u) ? "Sand am Strich" : "oben teilweise gefüllt"}`).join(". ")}. Der Topf steht ${ende.topf === null ? "neben dem" : "auf dem"} Herd${t === 1 && ende.topf !== null ? `, ${ende.zeit - ende.topf} Minuten` : ""}.`;
  return (
    <div className="knb knb-sanduhr">
      <div className="snd-bild">
        <svg viewBox="0 0 366 222" role="img" aria-label={wort}>
          <rect className="snd-herd" x={herd - 45} y="143" width="90" height="72" rx="7" />
          <path className={"snd-platte" + (film && auf !== null ? " heiss" : "")} d={`M${herd - 31},140h62`} />
          <rect className="snd-uhr" x={herd - 36} y="153" width="72" height="28" rx="5" />
          <text className="snd-minuten" x={herd} y="168">{stand_} min</text>
          {[-22, 0, 22].map((d) => <circle key={d} className="snd-knopf" cx={herd + d} cy="198" r="5" />)}
          {brett.topf && <path className="snd-brettchen" d={`M${herd - 36},66h72`} />}
          <g transform={`translate(${herd} ${r2(64 + (137 - 64) * hebt)})`}><Topf dampf={film && auf !== null} /></g>
          {brett.uhren.map((u, i) => <Uhr key={i} x={x[i]} uhr={u} name={"AB"[i]} links={i === 0} anteil={sand[i] / u.lauf} dreh={film && jetzt === i ? 180 * (teil(f, 0, 0.9) - 1) : 0} wedelt={film || t !== null ? null : schritte.filter((s) => s === i).length} rinnt={film && jetzt === 2 && vor.oben[i] > 0} />)}
        </svg>
      </div>
      <Steckreihe steck={steck} reihe={schritte} spielt={spielt} inhalt={(s) => <Uhrzeichen s={s} />} name={(s) => UHR_SCHRITTE[s]} klasse={(_, i) => (film && i === k ? "jetzt" : t === null && lauf[i].oben.every((v) => v === 0) && schritte[i] === 2 ? "falsch" : "")} />
      {(imSpiel || spielt) && (
        <div className={"snd-knoepfe" + (spielt ? "" : " aus")} style={{ "--je": brett.topf ? 4 : 3 } as React.CSSProperties} role="group" aria-label="Schritte">
          {[["Uhr A", "umdrehen"], ["Uhr B", "umdrehen"], ["Warten"], ["Topf auf", "den Herd"]].slice(0, brett.topf ? 4 : 3).map((zeilen, s) => <button key={s} type="button" className="knb-karte snd-druck" data-keep-enter disabled={!spielt || steck.voll || !geht(s)} aria-label={zeilen.join(" ")} onClick={() => druecke(s)}><Uhrzeichen s={s} /><span>{zeilen.map((z) => <span key={z}>{z}</span>)}</span></button>)}
        </div>
      )}
    </div>
  );
}
/** Stelle, an der der nächste Schritt eingefügt wird */
const luecke = (steck: ReturnType<typeof useReihen>): number => { const p = steck.felder(0).findIndex((x) => x.offen); return p < 0 ? 99 : p; };
const uhrSchrittMoeglich = (brett: SanduhrBrett, z: ReturnType<typeof uhrLauf>[number]): boolean => uhrSchritt(brett, z, 2) !== z;
