// Ansicht der Brettart „nadeln“: Zahlenstrahlen untereinander, je Institut ein Balken, dazu eine Nadel zum Ziehen. Nach „Prüfen“ fallen die Nadeln der Reihe
// nach von oben durch die Balken: Getroffene leuchten, verfehlte bleiben als Umriss zurück, oben zählt je Institut ein Zähler mit.
import { useRef, useState } from "react";
import { getroffen, GRIECHISCH, INSTITUT, STRAHL, trefferZahlen, type NadelnBrett, type NadelnStand } from "../../content/knobel/art-nadeln";
import { FUSS, MitFuss } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./schieber.css";
import "./nadeln.css";

const W = 366, KOPF = 38, LINKS = 30, RECHTS = 6, ACHSE = 17;
/** Balkenabstand und Höhe eines Strahls */
const masseVon = (b: NadelnBrett) => { const je = b.treffer.length > 4 ? 10 : 13; return { je, strahl: b.treffer.length * je + ACHSE + 3 }; };

export default function NadelnAnsicht({ brett, stand, onStand }: BrettProps<NadelnBrett>) {
  const { strahlen, breit, treffer, wort } = brett, { nadeln } = stand, n = strahlen.length, m = treffer.length, { je, strahl } = masseVon(brett), H = KOPF + n * strahl, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage();
  const U = (W - LINKS - RECHTS) / (breit + 1), X = (k: number, wert: number) => LINKS + (wert - strahlen[k].von + 0.5) * U, [wahl, setWahl] = useState<number | null>(null), zug = useRef<{ k: number; schon: boolean } | null>(null);
  const setze = (k: number, wert: number, mit = false) => {
    const neu = Math.max(strahlen[k].von, Math.min(strahlen[k].von + breit, wert));
    if (neu === nadeln[k]) return false;
    onStand?.({ art: "nadeln", nadeln: nadeln.map((x, j) => (j === k ? neu : x)) } satisfies NadelnStand, mit);
    return true;
  };
  const fuehre = (p: Stelle) => { const z = zug.current; if (z && setze(z.k, strahlen[z.k].von + Math.round((p.x - LINKS) / U - 0.5), z.schon)) z.schon = true; };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { if (p.y < KOPF) return; const k = Math.max(0, Math.min(n - 1, Math.floor((p.y - KOPF) / strahl))); zug.current = { k, schon: false }; setWahl(k); },
    fahr: (p) => { if (p.weit) fuehre(p); },
    hoch: (p) => { fuehre(p); zug.current = null; },
    ab: () => { zug.current = null; },
  });
  useTasten(spielt, (taste) => {
    if (taste === "ArrowUp" || taste === "ArrowDown") { setWahl((w) => (w === null ? 0 : Math.max(0, Math.min(n - 1, w + (taste === "ArrowUp" ? -1 : 1))))); return true; }
    if ((taste === "ArrowLeft" || taste === "ArrowRight") && wahl !== null) { setze(wahl, nadeln[wahl] + (taste === "ArrowLeft" ? -1 : 1)); return true; }
    return false;
  });

  // ---- Ablauf: Strahl für Strahl; faellt = so weit ist die Nadel von oben nach unten ----
  const lauf = t === null ? 0 : t >= 1 ? n : Math.min(n, t * 1.06 * n), faellt = (k: number) => (t === null ? 1 : Math.max(0, Math.min(1, (lauf - k) / 0.8))), alt = t === null && geprueft?.art === "nadeln" ? geprueft.nadeln : null;
  const zahlen = t === null ? (alt ? trefferZahlen(brett, alt) : null) : trefferZahlen(brett, nadeln, strahlen.filter((_, k) => faellt(k) >= 1).length), fertig = alt !== null || (t !== null && lauf >= n), D = W / m, summe = nadeln.reduce((a, b) => a + b, 0);
  const knopf = (tun: (() => void) | null, name: string, d: string) => <button type="button" data-keep-enter disabled={!tun} aria-label={name} onClick={() => tun?.()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>;
  return (
    <MitFuss
      klasse="knb-nadeln" spielt={spielt}
      mehr={
        <div className="na-fuss">
          {wahl === null ? <p>Zieh die Nadeln oder tippe auf eine Stelle.</p> : (
            <div className="knb-schieber" role="group" aria-label={`Nadel ${wort} ${STRAHL[wahl]}`}>
              {knopf(nadeln[wahl] > strahlen[wahl].von ? () => setze(wahl, nadeln[wahl] - 1) : null, "1 % weniger", "M5 12H19")}
              <span className="wo">{STRAHL[wahl]} = {nadeln[wahl]} %</span>
              {knopf(nadeln[wahl] < strahlen[wahl].von + breit ? () => setze(wahl, nadeln[wahl] + 1) : null, "1 % mehr", "M5 12H19M12 5V19")}
            </div>
          )}
          {brett.summe !== undefined && <p className={"na-summe" + (summe === brett.summe ? " passt" : "")}><small>zusammen</small>{summe} %{summe === brett.summe ? " ✓" : ""}</p>}
        </div>
      }
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${nadeln.map((x, k) => `${wort} ${STRAHL[k]}: ${x} %`).join(", ")}.${fertig && !alt && zahlen ? ` Richtig: ${zahlen.map((z, i) => `${INSTITUT[i]} ${z}`).join(", ")}.` : ""}`}>
            {treffer.map((soll, i) => {
              const passt = zahlen && fertig && !brett.frei && zahlen[i] === soll;
              return (
                <g key={i} className={`na-institut i${i}`} transform={`translate(${i * D} 0)`}>
                  <rect className="balken" x={3} y={3} width={16} height={15} rx={3.5} /><text className="gr" x={11} y={10}>{GRIECHISCH[i]}</text><text className="name" x={22} y={11}>{INSTITUT[i]}</text>
                  <text className={"zahl" + (alt ? " alt" : "") + (passt ? " passt" : "")} x={m > 4 ? 4 : 22} y={27} fontSize={m > 4 ? 12 : 13}>{zahlen ? `${zahlen[i]} von ${n}${passt ? " ✓" : ""}` : ""}</text>
                </g>
              );
            })}
            {strahlen.map((s, k) => {
              const y = KOPF + k * strahl, achse = y + 3 + m * je, da = faellt(k), spitze = y + 1 + (achse - y - 1) * da, ja = getroffen(s, nadeln[k]), x = X(k, nadeln[k]), dran = t !== null && t < 1 && da > 0 && da < 1;
              return (
                <g key={k}>
                  <rect className={"na-feld" + (spielt && wahl === k ? " wahl" : "") + (dran ? " dran" : "")} x={1} y={y} width={W - 2} height={strahl - 2} rx={9} />
                  <text className="na-name" x={15} y={y + (achse - y) / 2 + 1}>{STRAHL[k]}</text>
                  <path className="na-achse" d={`M${LINKS},${achse}H${W - RECHTS}` + Array.from({ length: breit + 1 }, (_, j) => `M${X(k, s.von + j).toFixed(1)},${achse}v${(s.von + j) % 5 ? 2.5 : 4.5}`).join("")} />
                  {Array.from({ length: breit + 1 }, (_, j) => s.von + j).filter((w) => w % 5 === 0 && Math.abs(w - nadeln[k]) > 1).map((w) => <text key={w} className="na-zahl" x={X(k, w)} y={achse + 10}>{w}</text>)}
                  {s.intervalle.map(([a, b], i) => {
                    const by = y + 2.5 + i * je, vorbei = t !== null && spitze > by + je / 2;
                    return (
                      <g key={i} className={`na-balken i${i}` + (vorbei ? (ja[i] ? " ja" : " nein") : "")}>
                        <rect className="balken" x={X(k, a) - U / 2} y={by + 0.6} width={(b - a + 1) * U} height={je - 1.6} rx={3} /><text className="gr" x={X(k, a) - U / 2 + 7} y={by + je / 2 - 1} fontSize={je - 0.5}>{GRIECHISCH[i]}</text>
                      </g>
                    );
                  })}
                  {da > 0 && <path className="na-nadel" d={`M${x},${y + 1}V${spitze}`} />}
                  {t !== null && s.intervalle.map((_, i) => ja[i] && spitze > y + 2.5 + (i + 0.5) * je && <circle key={i} className="na-treffer" cx={x} cy={y + 2.5 + (i + 0.5) * je - 0.2} r={3.4} />)}
                  <g className={"na-griff" + (spielt && wahl === k ? " wahl" : "")}><path d={`M${x},${achse - 1}l5,6h-10z`} /><rect x={Math.max(2, Math.min(W - 42, x - 20))} y={achse + 2.5} width={40} height={14} rx={7.5} /><text x={Math.max(22, Math.min(W - 22, x))} y={achse + 9.7}>{nadeln[k]} %</text></g>
                </g>
              );
            })}
          </svg>
        </div>
      }
    />
  );
}
