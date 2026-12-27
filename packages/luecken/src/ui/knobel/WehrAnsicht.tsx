// Ansicht der Brettart „wehr“: oben Säulen für den Zufluss, darüber der Abfluss als Treppe. Knäufe an den Umstellungen lassen sich seitlich und nach oben oder
// unten ziehen. Unten der See, Monat für Monat: in der leichten Stufe sofort, sonst als Film nach „Prüfen“, der beim ersten Fehler anhält.
import { useRef, useState } from "react";
import { abfluesse, MONAT_KURZ, MONATE, seeJahr, type Stufe, type WehrBrett, type WehrStand } from "../../content/knobel/art-wehr";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./schieber.css";
import "./wehr.css";

const W = 366, LINKS = 40, RECHTS = 12, OBEN = 40, U = 13.4, HOCH = 9, BODEN = OBEN + HOCH * U, SEE = BODEN + 58, TIEF = 98, GRUND = SEE + TIEF, H = GRUND + 20, Y = (a: number) => BODEN - a * U;
const WEG = ["", "einmal", "zweimal", "dreimal", "viermal"], NOCH = ["nicht mehr", "noch einmal", "noch zweimal", "noch dreimal"];
interface Zug { i: number; knauf: boolean; dy: number; achse: "x" | "y" | null; x: number; y: number; schon: boolean }

export default function WehrAnsicht({ brett, stand, onStand, stellen }: BrettProps<WehrBrett>) {
  const { zufluss, fassung, umstellungen, hoechstens } = brett, { stufen } = stand, n = zufluss.length, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage();
  const D = (W - LINKS - RECHTS) / n, X = (m: number) => LINKS + m * D, a = abfluesse(stufen, n), jahr = seeJahr(brett, stufen), [gewaehlt, setWahl] = useState<number | null>(null), wahl = spielt && gewaehlt !== null && gewaehlt < n ? gewaehlt : null;
  const [hinweis, sag] = useHinweis(JSON.stringify(stufen)), zug = useRef<Zug | null>(null), [zieht, setZieht] = useState(-1);
  const gib = (neu: Stufe[], mit = false) => onStand?.({ art: "wehr", stufen: neu } satisfies WehrStand, mit);
  const stufeZu = (m: number) => stufen.reduce((i, [ab], k) => (ab <= m ? k : i), 0);
  const ausgereizt = `Du hast das Wehr schon ${WEG[umstellungen]} umgestellt. Verschieb eine Umstellung oder nimm sie weg.`;
  const schritt = (d: 1 | -1) => {
    if (wahl === null) return;
    const i = stufeZu(wahl), wert = stufen[i][1] + d;
    if (wert < 0 || wert > hoechstens) return;
    if (stufen[i][0] === wahl) gib(i > 0 && stufen[i - 1][1] === wert ? stufen.filter((_, k) => k !== i) : stufen.map((s, k): Stufe => (k === i ? [s[0], wert] : s)));
    else if (stufen.length > umstellungen) sag(ausgereizt);
    else gib([...stufen.slice(0, i + 1), [wahl, wert], ...stufen.slice(i + 1)]);
  };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      const nah = stufen.map(([m, w], i) => ({ i, d: Math.hypot((p.x - (i ? X(m) : LINKS - 1)) * 0.9, p.y - Y(w)) })).sort((q, r) => q.d - r.d)[0], m = Math.max(0, Math.min(n - 1, Math.floor((p.x - LINKS) / D))), i = stufeZu(m);
      if (nah.d < 24) zug.current = { i: nah.i, knauf: true, dy: Y(stufen[nah.i][1]) - p.y, achse: nah.i ? null : "y", x: p.x, y: p.y, schon: false };
      else zug.current = p.y < BODEN + 6 && Math.abs(p.y - Y(stufen[i][1])) < 22 ? { i, knauf: false, dy: Y(stufen[i][1]) - p.y, achse: "y", x: p.x, y: p.y, schon: false } : null;
      setWahl(nah.d < 24 ? stufen[nah.i][0] : m); setZieht(zug.current?.i ?? -1);
    },
    fahr: (p) => { if (p.weit) fuehre(p); },
    hoch: () => { zug.current = null; setZieht(-1); },
    ab: () => { zug.current = null; setZieht(-1); },
  });
  const fuehre = (p: Stelle) => {
    const z = zug.current;
    if (!z || !stufen[z.i]) return;
    z.achse ??= Math.abs(p.x - z.x) > Math.abs(p.y - z.y) ? "x" : "y";
    const [ab, wert] = stufen[z.i];
    const neu: Stufe = z.achse === "x" ? [Math.max(stufen[z.i - 1][0] + 1, Math.min((stufen[z.i + 1]?.[0] ?? n) - 1, Math.round((p.x - LINKS) / D))), wert] : [ab, Math.max(0, Math.min(hoechstens, Math.round((BODEN - p.y - z.dy) / U)))];
    if (neu[0] === ab && neu[1] === wert) return;
    gib(stufen.map((s, k) => (k === z.i ? neu : s)), z.schon);
    z.schon = true; setWahl(neu[0]);
  };
  const weiter = (d: 1 | -1) => { const m = wahl === null ? (d > 0 ? 0 : n - 1) : wahl + d; return m < 0 || m >= n ? null : () => setWahl(m); };
  useTasten(spielt, (taste) => {
    if (taste === "ArrowLeft" || taste === "ArrowRight") { weiter(taste === "ArrowLeft" ? -1 : 1)?.(); return true; }
    if ((taste === "ArrowUp" || taste === "ArrowDown") && wahl !== null) { schritt(taste === "ArrowUp" ? 1 : -1); return true; }
    if ((taste === "Backspace" || taste === "Delete") && wahl !== null) { loesche?.(); return true; }
    return false;
  });
  const hier = wahl === null ? -1 : stufeZu(wahl), loesche = wahl !== null && hier > 0 && stufen[hier][0] === wahl ? () => gib(stufen.filter((_, k) => k !== hier)) : null, noch = umstellungen - stufen.length + 1;

  // ---- See: sofort, als Film oder blass der zuletzt geprüfte Versuch ----
  const e = TIEF / (fassung + 0.6), wasser = (s: number) => GRUND - s * e, letzter = jahr.fehler < 0 ? n : jahr.fehler + 1, film = t === null ? 0 : t < 1 ? Math.min(letzter, t * 1.08 * letzter) : letzter;
  const altesJahr = !brett.sofort && t === null && geprueft?.art === "wehr" ? seeJahr(brett, geprueft.stufen) : null, zeige = brett.sofort ? jahr : t === null ? altesJahr : jahr, bis = brett.sofort ? n : t === null ? (altesJahr ? (altesJahr.fehler < 0 ? n : altesJahr.fehler + 1) : 0) : film;
  const treppe = a.map((w, m) => `${m && a[m - 1] === w ? "" : `${m ? "V" : `M${X(0)},`}${Y(w)}`}H${X(m + 1)}`).join(""), jetzt = t !== null && t < 1 ? Math.min(letzter - 1, Math.floor(film)) : -1, gemeint = stellen?.[0]?.[0];
  const knopf = (tun: (() => void) | null, was: string, d: string, klasse = "") => <button type="button" data-keep-enter className={klasse} disabled={!tun} aria-label={was} onClick={() => tun?.()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>;
  return (
    <MitFuss
      klasse="knb-wehr" spielt={spielt} hinweis={hinweis}
      mehr={wahl === null ? <p className="knb-profilanfang">Tippe einen Monat an oder zieh an der Treppe.</p> : (
        <div className="knb-schieber wr-leiste" role="group" aria-label={`Abfluss ab ${MONATE[wahl]}`}>
          {knopf(weiter(-1), "Monat davor", "M15 5L8 12L15 19")}
          {knopf(a[wahl] > 0 ? () => schritt(-1) : null, `Ab ${MONATE[wahl]} weniger Abfluss`, "M5 12H19", "rechnen")}
          <span className="wo"><small>ab {MONATE[wahl]}</small>Abfluss {a[wahl]}</span>
          {knopf(a[wahl] < hoechstens ? () => schritt(1) : null, `Ab ${MONATE[wahl]} mehr Abfluss`, "M5 12H19M12 5V19", "rechnen")}
          {knopf(weiter(1), "Monat danach", "M9 5L16 12L9 19")}
          {knopf(loesche, "Umstellung wegnehmen", "M6 6L18 18M18 6L6 18")}
        </div>
      )}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${zufluss.map((z, m) => `${MONATE[m]}: Zufluss ${z}, Abfluss ${a[m]}${brett.sofort || t === 1 ? `, im See ${m < bis ? jahr.stand[m] : "?"}` : ""}`).join("; ")}.`}>
            <rect className="grund" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            <g className="kopfzeile"><rect className="saeule" x={12} y={8} width={11} height={13} rx={2} /><text x={28} y={15}>Zufluss</text><path className="treppe" d="M86,15H106" /><text x={112} y={15}>Abfluss</text><text className="rechts" x={W - 12} y={15}>{spielt || noch ? `${NOCH[noch]} umstellen` : ""}</text></g>
            {wahl !== null && <rect className="spalte" x={X(wahl)} y={OBEN - 12} width={D} height={H - OBEN + 6} rx={7} />}
            {jetzt >= 0 && <rect className="jetzt" x={X(jetzt)} y={OBEN - 12} width={D} height={H - OBEN + 6} rx={7} />}
            <g className="linien">{Array.from({ length: HOCH + 1 }, (_, y) => <path key={y} d={`M${LINKS},${Y(y)}H${W - RECHTS}`} />)}</g>
            {zufluss.map((z, m) => <g key={m} className="monat"><rect className="saeule" x={X(m) + D * 0.14} y={Y(z)} width={D * 0.72} height={z * U + (z ? 0 : 1.6)} rx={3} /><text className="zufluss" x={X(m) + D / 2} y={BODEN + 14}>{z}</text><text className="name" x={X(m) + D / 2} y={BODEN + 30}>{MONAT_KURZ[m]}</text></g>)}
            <path className="treppe" d={treppe} />
            {stufen.map(([m, w], i) => <g key={i} className={"knauf" + (i ? "" : " erster") + (zieht === i ? " zieht" : "") + (hier === i && stufen[i][0] === wahl ? " gewaehlt" : "")} transform={`translate(${i ? X(m) : LINKS - 1} ${Y(w)})`}>{i ? <><path className="pfeile" d="M-14,0l5,-4.6v9.2zM14,0l-5,-4.6v9.2z" /><circle r={10.4} /></> : <rect x={-24} y={-10} width={24} height={20} rx={5} />}<text x={i ? 0 : -12} y={0.6}>{w}</text></g>)}

            <rect className="becken" x={X(0)} y={wasser(fassung)} width={n * D} height={fassung * e} />
            <rect className="wasser start" x={12} y={wasser(brett.anfang)} width={20} height={brett.anfang * e} rx={2} /><text className="stand" x={22} y={wasser(brett.anfang) + (brett.anfang * e > 21 ? 11 : -9)}>{brett.anfang}</text><text className="name" x={22} y={GRUND + 10}>Start</text>
            {zeige && zeige.stand.map((s, m) => {
              if (m >= bis) return null;
              const vor = m ? zeige.stand[m - 1] : brett.anfang, u = jetzt === m && !brett.sofort ? film - m : 1, hoch = vor + (s - vor) * u, schlecht = s < 0 || s > fassung, voll = Math.min(fassung, Math.max(0, hoch)), x = X(m) + 1.5, b = D - 3, ist = u >= 1;
              return (
                <g key={m} className={"see" + (altesJahr ? " alt" : "") + (schlecht && ist ? " schlecht" : "") + (gemeint === m && t !== null ? " gemeint" : "")}>
                  <rect className="wasser" x={x} y={wasser(voll)} width={b} height={voll * e} />
                  {hoch > fassung && <rect className="zuviel" x={x} y={wasser(fassung) - Math.min(20, (hoch - fassung) * e)} width={b} height={Math.min(20, (hoch - fassung) * e)} />}
                  {hoch < 0 && <rect className="zuviel" x={x} y={GRUND} width={b} height={Math.min(8, -hoch * e)} />}
                  {ist && <text className="stand" x={X(m) + D / 2} y={schlecht ? (s < 0 ? GRUND - 12 : wasser(fassung) + 12) : voll * e > 21 ? wasser(voll) + 11 : wasser(voll) - 9}>{schlecht ? "!" : ""}{String(s).replace("-", "−")}</text>}
                </g>
              );
            })}
            <path className="voll" d={`M12,${wasser(fassung)}H${W - RECHTS}`} /><text className="name" x={22} y={wasser(fassung) - 21}>voll</text><text className="stand" x={22} y={wasser(fassung) - 8}>{fassung}</text>
            {brett.ende !== undefined && <path className="ziel" d={`M${X(n - 1) - 2},${wasser(brett.ende)}H${X(n)}`} />}{brett.ende !== undefined && <path className="ziel spitze" d={`M${X(n) + 1},${wasser(brett.ende)}l7,-5v10z`} />}
            <path className="boden" d={`M12,${GRUND}H${W - RECHTS}`} />
          </svg>
        </div>
      }
    />
  );
}
