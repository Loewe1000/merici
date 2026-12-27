// Ansicht der Brettart „gegenzug“: das Gleichungssystem mit Lücken. Lücke antippen, Zahl antippen (gibt es nur eine Zahl, genügt die Lücke). Kurz danach
// setzt der Computer. Nach „Prüfen“ zeigt das Bild, was dem System fehlt: gleiche Gleichungen oder Spalten, die Rechnung mit den Gleichungen und die Lösung.
import { useEffect, useRef, useState } from "react";
import { ausgang, faktorText, type GegenzugBrett, type GegenzugStand, gleichungText, grund, loesungsText, partie, ROEMISCH, variablen } from "../../content/knobel/art-gegenzug";
import { useZug } from "./EbenenTeile";
import { useFinger } from "./finger";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./gegenzug.css";

const B = 366, FUSS = 34;
/** so lange „denkt“ der Computer, dann erscheint seine Zahl */
const DENKT = 0.55;

export default function GegenzugAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<GegenzugBrett>) {
  const n = brett.rechts.length, VA = variablen(n), spielt = !!onStand, t = useAblauf(), viele = brett.du.length > 1, { zuege: folge, feld, voll } = partie(brett, stand.zuege)!;
  const laenge = useRef(folge.length), neu = folge.length > laenge.current, zug = useZug(JSON.stringify(stand.zuege), 1.1, neu);
  useEffect(() => { laenge.current = folge.length; }, [folge.length]);
  const denkt = zug < DENKT, letzter = folge.length && folge.length % 2 === 0 ? folge.at(-1)! : null, blinkt = letzter && zug >= DENKT && zug < 1;
  const [wahl, setWahl] = useState<number | null>(null), aktiv = wahl !== null && feld[wahl] === null ? wahl : null;
  // ---- Maße ----
  const zelle = n > 3 ? 45 : 52, zeile = zelle + (n > 3 ? 8 : 12), je = n > 3 ? 77 : 96, x0 = n > 3 ? 27 : 32, X = (x: number) => x0 + x * je, Y = (y: number) => 4 + y * zeile, hoch = n * zeile, xg = X(n) - (n > 3 ? 8 : 18), unten = hoch + 6, H = unten + 58, taste = 62, tx = (i: number) => B / 2 + (i - (brett.du.length - 1) / 2) * (taste + 12) - taste / 2;
  const setze = (z: number, v: number) => { if (denkt || feld[z] !== null) return; setWahl(null); onStand?.({ art: "gegenzug", zuege: [...stand.zuege, [Math.floor(z / n), z % n, v]] } satisfies GegenzugStand); };
  const nimm = (z: number) => { if (denkt) return; if (viele) setWahl(aktiv === z ? null : z); else setze(z, brett.du[0]); };
  const { svg, griff } = useFinger(spielt, {
    runter: () => {},
    hoch: (p) => {
      if (p.weit) return;
      const y = Math.floor((p.y - Y(0) + (zeile - zelle) / 2) / zeile), x = Math.round((p.x - X(0) - zelle / 2) / je);
      if (y >= 0 && y < n && x >= 0 && x < n && Math.abs(p.x - X(x) - zelle / 2) <= zelle / 2 + 6 && feld[y * n + x] === null) { nimm(y * n + x); return; }
      const i = viele && p.y >= unten - 2 ? brett.du.findIndex((_, k) => p.x >= tx(k) - 6 && p.x <= tx(k) + taste + 6) : -1;
      if (i >= 0 && aktiv !== null) setze(aktiv, brett.du[i]);
    },
  });
  useTasten(spielt && viele, (z) => { if (aktiv === null || !brett.du.includes(Number(z))) return false; setze(aktiv, Number(z)); return true; });
  const drueck = (tun: () => void) => (e: React.KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); tun(); } };
  // ---- nach dem Prüfen ----
  const ende = t !== null && voll ? ausgang(feld as number[], brett.rechts) : null, warum = ende && ende.art !== "eine" ? grund(feld as number[]) : null, offen = feld.filter((v) => v === null).length;
  const an = teil(t ?? 0, 0.08, 0.3), rechnet = (t ?? 0) >= 0.4, sagt = (t ?? 0) >= 0.7;
  const schluss = !ende ? "" : ende.art === "eine" ? "Genau eine Lösung" : ende.art === "keine" ? "Das System hat keine Lösung." : "Das System hat unendlich viele Lösungen.";
  // Summenzeile: Ist die Zahl rechts lang („−27“), rückt das Gleichheitszeichen nach links
  const breitS = ende && ende.art !== "eine" ? String(ende.summe).length : 1, xs = breitS > 1 ? Math.min(xg + 3, B - 12 - breitS * 13.4) : xg + 3;
  const wer = new Map(folge.map(([y, x], i) => [y * n + x, i % 2 ? "er" : "ich"])), neuste = letzter ? letzter[0] * n + letzter[1] : -1;
  return (
    <div className={"knb knb-gegenzug" + (n > 3 ? " vier" : "")} style={masse(B / 40, H / 40, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Gleichungssystem mit ${n} Gleichungen, ${offen} Lücken.${sagt ? ` ${schluss}` : ""}`} {...griff}>
        {warum && warum.nummern.map((i) => (warum.was === "zeile" ? <rect key={i} className="band" opacity={an} x={2} y={Y(i) - 3} width={xg - 6} height={zelle + 6} rx={11} /> : <rect key={i} className="band" opacity={an} x={X(i) - 4} y={1} width={zelle + 24} height={hoch - 2} rx={11} />))}
        {brett.koeffizienten.map((reihe, y) => (
          <g key={y} role="group" aria-label={`Gleichung ${ROEMISCH[y]}: ${gleichungText(feld.slice(y * n, y * n + n), brett.rechts[y])}`}>
            <text className="nr" x={x0 - 8} y={Y(y) + zelle / 2}>{ROEMISCH[y]}</text>
            {reihe.map((fest, x) => {
              const z = y * n + x, versteckt = z === neuste && denkt, v = versteckt ? null : feld[z], art = fest !== null ? "fest" : v === null ? "leer" : wer.get(z)!, frei = spielt && v === null && !versteckt;
              return (
                <g key={x} transform={`translate(${X(x)} ${Y(y)})`}>
                  <g className={`zelle ${art}${aktiv === z ? " an" : ""}${z === neuste && blinkt ? " neu" : ""}`} {...(frei ? { role: "button", tabIndex: 0, "aria-pressed": aktiv === z, onKeyDown: drueck(() => nimm(z)) } : { role: "img" })} aria-label={`${ROEMISCH[y]} vor ${VA[x]}: ${v ?? "Lücke"}${art === "er" ? ", vom Computer" : art === "ich" ? ", von dir" : ""}`}>
                    {art !== "fest" && <rect className="kasten" x={1} y={1} width={zelle - 2} height={zelle - 2} rx={9} />}
                    {v !== null && <text className="zahl" x={art === "fest" ? zelle - 12 : zelle / 2} y={zelle / 2 + (art === "er" ? -2 : 1)}>{v}</text>}
                    {art === "er" && <path className="strich" d={`M${zelle / 2 - 9} ${zelle - 9}h18`} />}
                  </g>
                  <text className="variable" x={zelle + 9} y={zelle / 2 + 1}>{VA[x]}</text>
                  {x < n - 1 && <text className="zeichen" x={(zelle + 17 + je) / 2 + 1} y={zelle / 2}>+</text>}
                </g>
              );
            })}
            <text className="zeichen" x={xg + 3} y={Y(y) + zelle / 2}>=</text><text className="rechts" x={xg + 25} y={Y(y) + zelle / 2 + 1}>{brett.rechts[y]}</text>
          </g>
        ))}
        {viele && !ende && <g className={"tasten" + (aktiv === null || denkt || !spielt ? " aus" : "") + (voll || !(spielt || imSpiel) ? " weg" : "")}>
          {brett.du.map((v, i) => <g key={v} role="button" tabIndex={aktiv === null ? -1 : 0} aria-label={`${v} einsetzen`} aria-disabled={aktiv === null} onKeyDown={drueck(() => { if (aktiv !== null) setze(aktiv, v); })} transform={`translate(${tx(i)} ${unten + 4})`}><rect width={taste} height={48} rx={11} /><text x={taste / 2} y={25}>{v}</text></g>)}
        </g>}
        {ende && rechnet && <g className={"ende " + (ende.art === "eine" ? "schlecht" : "gut")} opacity={teil(t!, 0.4, 0.5)}>
          <path className="summe" d={`M4 ${unten - 3}H${B - 4}`} />
          {ende.art === "eine" ? <text className="wort" x={B / 2} y={unten + 11}>{schluss}</text> : <><Kombi text={faktorText(ende.faktoren!)} bis={xs - 29} y={unten + 14} /><text className="zeichen" x={xs - 16} y={unten + 14}>0</text><text className="zeichen" x={xs} y={unten + 14}>=</text><text className="rechts" x={breitS > 1 ? xs + 10 + breitS * 6.7 : xg + 25} y={unten + 14}>{String(ende.summe).replace("-", "−")}</text></>}
          {sagt && (ende.art === "eine" ? <Werte text={loesungsText(ende.werte!)} y={unten + 41} /> : <text className="wort" x={B / 2} y={unten + 42}>{schluss}</text>)}
        </g>}
      </svg>
      {(spielt || imSpiel) && <p className={"gz-fuss" + (spielt ? "" : " aus")}>{denkt ? "Der Computer setzt …" : voll ? "Alle Lücken sind gefüllt." : viele && aktiv === null ? `Noch ${offen} ${offen === 1 ? "Lücke" : "Lücken"}. Tippe eine an.` : viele ? "Welche Zahl setzt du ein?" : `Noch ${offen} ${offen === 1 ? "Lücke" : "Lücken"}. Antippen setzt 0.`}</p>}
    </div>
  );
}
const Kombi = ({ text, bis, y }: { text: string; bis: number; y: number }) => <text className="kombi" x={8} y={y} style={{ fontSize: Math.min(18, (bis - 12) / (text.length * 0.56)) }}>{text}</text>;
/** „x = 1/2, y = −3, z = 4“ in einer Reihe, Brüche mit Bruchstrich */
function Werte({ text, y }: { text: string; y: number }) {
  const teile = text.split(", "), je = B / teile.length;
  return <>{teile.map((s, i) => { const [name, wert] = s.split(" = "); return <g key={i}><text className="variable" x={je * i + (teile.length > 3 ? 14 : 24)} y={y}>{name}</text><text className="zeichen" x={je * i + (teile.length > 3 ? 31 : 44)} y={y}>=</text><SvgTerm text={wert} x={je * i + (teile.length > 3 ? 42 : 58)} y={y} g={wert.includes("/") ? 15 : 19} anker="links" /></g>; })}</>;
}
