// Ansicht der Brettart „kasten“: oben der Kasten mit f( … ) = und einer einzigen Frage, darunter die Felder der eigenen Funktion und ein Ziffernblock.
// Nach „Prüfen“ setzt der Kasten dieselbe Zahl in die eigene Funktion ein; stimmt alles, springt der Deckel auf und der geheime Term fährt heraus.
import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Delete, Shuffle } from "lucide-react";
import { formatNumber } from "../../content/check";
import { erlaubt, funktionsterm, geheim, type KastenBrett, type KastenStand, leereFelder, naechsteFunktion, potenz, wertBei, zahlIn } from "../../content/knobel/art-kasten";
import { Term, termGroesse } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTastatur } from "./ZahlenPult";
import "./kasten.css";

const B = 366, DECKEL = 52, KASTEN = 84;
const zeig = (t: string) => t.replace("-", "−");

export default function KastenAnsicht({ brett, stand: gezeigt, onStand, imSpiel }: BrettProps<KastenBrett>) {
  const spielt = !!onStand, t = useAblauf(), { geloest } = useLage(), n = brett.funktionen[0].length, viele = n > 4;
  // Eine gestellte Frage bleibt gestellt: „Zurück“ und „Leeren“ leeren nur die Felder und holen keine Funktion zurück
  const war = useRef({ nr: gezeigt.nr, frage: gezeigt.frage });
  const zurueck = spielt && (gezeigt.nr < war.current.nr || (gezeigt.nr === war.current.nr && war.current.frage !== null && gezeigt.frage !== war.current.frage));
  // die Musterlösung gehört zur ersten Funktion: gezeigt wird die zur Funktion, die zuletzt im Kasten steckte
  const muster = !spielt && geloest && war.current.nr > 0 && gezeigt.nr === 0, stand: KastenStand = zurueck ? { ...gezeigt, ...war.current, x: "", felder: gezeigt.nr === war.current.nr ? gezeigt.felder : leereFelder(brett) } : muster ? { ...gezeigt, nr: war.current.nr, felder: geheim(brett, war.current.nr).map(String) } : gezeigt;
  useLayoutEffect(() => { if (zurueck) onStand?.(stand, true); else if (spielt) war.current = { nr: gezeigt.nr, frage: gezeigt.frage }; });
  const k = geheim(brett, stand.nr), gefragt = stand.frage !== null, [feld, setFeld] = useState(0), aktiv = gefragt ? Math.min(feld, n - 1) : -1, x = zahlIn(stand.x), frisch = useRef(true), mitMinus = aktiv < 0 || brett.von < 0;
  const waehle = (i: number) => { setFeld(i); frisch.current = true; };
  const gib = (neu: Partial<KastenStand>) => onStand?.({ ...stand, ...neu });
  const setze = (i: number, w: string) => gib({ felder: stand.felder.map((u, j) => (j === i ? w : u)) });
  const darf = (z: string) => aktiv < 0 || (Number(z) <= brett.bis);
  const druecke = (z: string) => {
    if (!spielt) return;
    if (aktiv < 0) {
      if (z === "weg") gib({ x: stand.x.slice(0, -1) }); else if (z === "-") gib({ x: stand.x.startsWith("-") ? stand.x.slice(1) : `-${stand.x}` });
      else { const neu = stand.x.replace(/^(-?)0$/, "$1") + z; if (neu.replace("-", "").length <= 4) gib({ x: neu }); }
      return;
    }
    const alt = stand.felder[aktiv];
    if (z === "weg") { if (alt) setze(aktiv, ""); else if (aktiv > 0) { setze(aktiv - 1, ""); setFeld(aktiv - 1); } return; }
    if (z === "-") { if (brett.von < 0) { setze(aktiv, alt.startsWith("-") ? alt.slice(1) : `-${alt}`); frisch.current = false; } return; }
    if (!darf(z)) return;
    // ein angefangenes Minus bleibt stehen, eine alte Zahl wird ersetzt; danach geht es im nächsten leeren Feld weiter
    setze(aktiv, `${alt === "-" ? "-" : ""}${z}`);
    const leer = stand.felder.findIndex((u, i) => i > aktiv && zahlIn(u) === null);
    if (leer >= 0) waehle(leer);
  };
  const frage = () => { if (!erlaubt(brett, x)) return; onStand?.({ ...stand, frage: x, x: "", felder: leereFelder(brett) }); waehle(0); };
  useTastatur(spielt, (e) => {
    if (/^\d$/.test(e.key)) druecke(e.key); else if (e.key === "Backspace") druecke("weg"); else if (e.key === "-") druecke("-");
    else if (gefragt && (e.key === "ArrowLeft" || e.key === "ArrowRight")) waehle((aktiv + (e.key === "ArrowLeft" ? n - 1 : 1)) % n); else return false;
    return true;
  });
  const f = stand.frage ?? 0, eigen = stand.felder.map((u) => zahlIn(u) ?? 0), mein = wertBei(eigen, f), gut = eigen.every((c, i) => c === k[i]), da = t !== null && gefragt, offen = da && gut ? teil(t, 0.5, 0.95) : 0, gleich = mein === wertBei(k, f);
  const zahl = (w: number, klasse: string) => { const s = formatNumber(w); return <span className={klasse} style={{ "--lang": s.length > 13 ? 0.8 : 1 } as CSSProperties}>{s}</span>; };
  const term = funktionsterm(k), H = DECKEL + KASTEN + (viele ? 108 : 60) + 104 + 54, px = (h: number): CSSProperties => ({ height: `calc(var(--u) * ${h / 40})` });
  return (
    <div className="knb knb-kasten" style={masse(B / 40, H / 40)}>
      <div className="kst-feld">
        <div className="kst-oben" style={px(DECKEL + KASTEN)}>
          <svg className="knb-svg" viewBox={`0 0 ${B} ${DECKEL + KASTEN}`} aria-hidden="true">
            {/* der Deckel klappt nach hinten auf, davor kommt das Blatt heraus */}
            <path className="deckel" d={`M8 ${DECKEL + 1}L${24 - 18 * offen} ${DECKEL - 20 - 30 * offen}H${B - 24 + 18 * offen}L${B - 8} ${DECKEL + 1}Z`} />
            {offen > 0 && <rect className="blatt" x={20} y={7 + 44 * (1 - offen)} width={B - 40} height={52} rx={4} />}{offen === 0 && <path className="leiste" d={`M8 ${DECKEL - 1}H${B - 8}`} />}
            <rect className="wand" x={8} y={DECKEL} width={B - 16} height={KASTEN - 4} rx={5} /><path className="nagel" d={`M16 ${DECKEL + 8}h.1M${B - 16} ${DECKEL + 8}h.1M16 ${DECKEL + KASTEN - 12}h.1M${B - 16} ${DECKEL + KASTEN - 12}h.1`} />
          </svg>
          {offen > 0 && <span className="kst-term" style={{ top: `calc(var(--u) * ${(9 + 44 * (1 - offen)) / 40})`, opacity: teil(offen, 0.2, 0.6), fontSize: `calc(var(--u) * ${termGroesse(`f(x) = ${term}`, 8, 1.1, 0.52)})` }}><Term text={`f(x) = ${term}`} /></span>}
          <div className="kst-frage" style={{ top: `calc(var(--u) * ${(DECKEL + 6) / 40})` }}>
            <span className="formel"><Term text="f(" /></span>
            <span className={"kst-x" + (spielt && !gefragt ? " aktiv" : "") + (gefragt ? " fest" : "")} role="img" aria-label={gefragt ? `gefragt: x = ${zeig(String(f))}` : `Fragefeld: ${zeig(stand.x) || "leer"}`}>{gefragt ? zeig(String(f)) : zeig(stand.x) || "x"}</span>
            <span className="formel">) =</span>
            {gefragt ? zahl(wertBei(k, f), "kst-wert") : spielt ? <button type="button" className="knb-wahl" data-keep-enter disabled={!erlaubt(brett, x)} onClick={frage}>Einsetzen</button> : <span className="kst-wert">?</span>}
          </div>
          <p className="kst-zeile">{da ? <>deine Funktion: <span className="formel" style={{ opacity: teil(t, 0.08, 0.35) }}><Term text="f(" />{zeig(String(f))}) = {zahl(mein, "")}</span>{t > 0.38 && <svg viewBox="-8 -8 16 16" className={gleich ? "ja" : "nein"} aria-label={gleich ? "gleich" : "verschieden"}><path d={gleich ? "M-6 0L-1.5 5L6 -5" : "M-5 -5L5 5M5 -5L-5 5"} /></svg>}</> : !gefragt && x !== null && !erlaubt(brett, x) ? `Erlaubt ist nur ${formatNumber(brett.xVon)} bis ${formatNumber(brett.xBis)}.` : ""}</p>
        </div>
        <div className={"kst-funktion" + (viele ? " viele" : "")} style={px(viele ? 108 : 60)} role="group" aria-label="Deine Funktion">
          <span className="formel vorn"><Term text="f(x) =" /></span>
          {stand.felder.map((u, i) => {
            const name = `Koeffizient vor ${potenz(i, n) || "nichts, die Zahl ohne x"}`, inhalt = zeig(u) || "?", klasse = "kst-koeff" + (spielt && aktiv === i ? " aktiv" : "") + (u ? "" : " leer");
            return <Fragment key={i}>{viele && i === 2 && <i className="umbruch" />}<span className="kst-glied">{i > 0 && <span className="formel">+</span>}{spielt ? <button type="button" className={klasse} data-keep-enter disabled={!gefragt} aria-pressed={aktiv === i} aria-label={`${name}: ${zeig(u) || "leer"}`} onClick={() => waehle(i)}>{inhalt}</button> : <span className={klasse}>{inhalt}</span>}{potenz(i, n) && <span className="formel"><Term text={potenz(i, n)} /></span>}</span></Fragment>;
          })}
        </div>
        {(spielt || imSpiel) && <div className={"kst-pult" + (spielt ? "" : " aus")} style={px(104)} role="group" aria-label={gefragt ? "Tasten für die Koeffizienten" : "Tasten für die Frage"}>
          {["1", "2", "3", "4", "5", "weg", "6", "7", "8", "9", "0", "-"].map((z) => <button key={z} type="button" className={"knb-taste" + (/\d/.test(z) ? "" : " neben")} data-keep-enter disabled={z === "-" ? !mitMinus : z !== "weg" && !darf(z)} aria-label={z === "weg" ? "Löschen" : z === "-" ? "Minus" : z} onClick={() => druecke(z)}>{z === "weg" ? <Delete aria-hidden="true" /> : z === "-" ? "−" : z}</button>)}
        </div>}
        {(spielt || imSpiel) && <div className={"kst-neu" + (spielt && gefragt ? "" : " aus")} style={px(54)}><button type="button" className="knb-wahl" data-keep-enter disabled={!spielt || !gefragt} onClick={() => onStand?.(naechsteFunktion(brett, stand))}><Shuffle size={18} aria-hidden="true" />Neue Funktion, neue Frage</button></div>}
      </div>
    </div>
  );
}
