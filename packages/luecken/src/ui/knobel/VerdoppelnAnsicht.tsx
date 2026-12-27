// Saftbar: erst das Glas antippen, aus dem gegossen wird, dann das Ziel, oder von Glas zu Glas ziehen. Es gießt sofort. Darunter die Kette der Schritte;
// ein Schritt antippen nimmt ihn und alle danach zurück. Nach „Prüfen“ läuft die ganze Folge noch einmal ab.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { gehtNicht, glasName, saftLauf, verdopple, type VerdoppelnBrett } from "../../content/knobel/art-verdoppeln";
import { useHinweis, useZug } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./verdoppeln.css";

/** Maße in Hundertsteln einer Einheit; 1 Einheit = 60 px am Handy */
const GLAS = 104, OBEN = 46, HOCH = 285, BODEN = OBEN + HOCH, HOEHE = BODEN + 56, WEIT = 610;

export default function VerdoppelnAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<VerdoppelnBrett>) {
  const spielt = !!onStand, n = brett.glaeser.length, ganz = brett.glaeser.reduce((a, b) => a + b, 0), svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg);
  const lauf = saftLauf(brett, stand.schritte), jetzt = lauf[lauf.length - 1], schluessel = JSON.stringify(stand.schritte), voll = stand.schritte.length >= brett.plaetze;
  const [wahl, setWahl] = useState<number | null>(null), [zug, setZug] = useState<{ von: number; x: number; y: number; ueber: number | null } | null>(null), start = useRef<{ glas: number; x: number; y: number; zieht: boolean } | null>(null);
  const [hinweis, sage] = useHinweis(schluessel), [wackelt, setWackelt] = useState<{ glas: number; n: number } | null>(null);
  // Bewegung: der letzte Schritt beim Legen, die ganze Folge nach „Prüfen“
  const vorher = useRef(stand.schritte.length), dazu = stand.schritte.length > vorher.current, live = useZug(schluessel, 0.55, spielt && dazu);
  if (live === 1) vorher.current = stand.schritte.length;
  const t = useAblauf(), lage = useLage(), m = stand.schritte.length, lauft = t !== null && t < 1, bei = lauft ? teil(t, 0, 0.92) * m : live < 1 && dazu ? m - 1 + live : m;
  const k = Math.min(m, Math.floor(bei)), rest = k < m ? teil(bei - k, 0, 1) : 0, schritt = k < m && rest > 0 ? stand.schritte[k] : null;
  const menge = (i: number) => lauf[k][i] + (k < m ? (lauf[k + 1][i] - lauf[k][i]) * rest : 0);
  const luecke = (WEIT - n * GLAS) / (n + 1), x = (i: number) => luecke + i * (GLAS + luecke), hoehe = (b: number) => (b / ganz) * (HOCH - 8);
  const giesse = (von: number, nach: number) => {
    setWahl(null);
    if (von === nach) return;
    if (voll) { sage(`Mehr als ${brett.plaetze}-mal darfst du nicht umgießen.`); return; }
    if (!verdopple(jetzt, [von, nach])) { sage(gehtNicht(jetzt, von, nach)); setWackelt((w) => ({ glas: jetzt[nach] === 0 ? nach : von, n: (w?.n ?? 0) + 1 })); return; }
    onStand?.({ art: "verdoppeln", schritte: [...stand.schritte, [von, nach]] });
  };
  const tippe = (i: number) => { if (!spielt) return; if (wahl === null) setWahl(i); else giesse(wahl, i); };
  const glasBei = (px: number): number | null => { const i = brett.glaeser.findIndex((_, j) => px >= x(j) - luecke / 2 && px <= x(j) + GLAS + luecke / 2); return i < 0 ? null : i; };
  const zeiger = {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => { const p = spielt && e.button === 0 ? ziel(e) : null, g = p && glasBei(p.x); if (g === null || !p) return; e.currentTarget.setPointerCapture(e.pointerId); start.current = { glas: g, x: e.clientX, y: e.clientY, zieht: false }; },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => { const s = start.current, p = ziel(e); if (!s || !p || (!s.zieht && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 9)) return; s.zieht = true; setWahl(null); setZug({ von: s.glas, ...p, ueber: glasBei(p.x) }); },
    onPointerUp: (e: PointerEvent<SVGSVGElement>) => { const s = start.current, p = ziel(e); start.current = null; setZug(null); if (!s || !p) return; if (!s.zieht) { tippe(s.glas); return; } const g = glasBei(p.x); if (g !== null) giesse(s.glas, g); },
    onPointerCancel: () => { start.current = null; setZug(null); },
  };
  const taste = (i: number) => (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); tippe(i); };
  const quelle = zug?.von ?? wahl, fertig = t === 1 && lage.geloest, gleich = fertig && jetzt.every((q) => q === jetzt[0]);
  return (
    <div className="knb knb-saft" style={masse(6.1, 3.87, 118)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${HOEHE}`} role="group" aria-label="Gläser mit Saft" {...zeiger}>
        <path className="theke" d={`M8,${BODEN + 3}H${WEIT - 8}`} />
        {brett.glaeser.map((_, i) => {
          const h = hoehe(menge(i)), hebt = schritt?.[0] === i ? Math.sin(Math.PI * rest) : 0, seite = schritt && schritt[1] > i ? 1 : -1, leer = fertig && jetzt[i] === 0 && !gleich, name = `Glas ${glasName(i)}, ${jetzt[i]} Becher`;
          return (
            <g key={i} data-glas={i} className={"glas" + (quelle === i ? " gewaehlt" : "") + (zug && zug.ueber === i && zug.von !== i ? " ueber" : "") + (quelle !== null && quelle !== i && spielt ? " lockt" : "")} {...(spielt ? { role: "button", tabIndex: 0, "aria-label": name, "aria-pressed": wahl === i, onKeyDown: taste(i) } : { role: "img", "aria-label": name })}>
              <rect className="feld" x={x(i) - luecke / 2 + 3} y={OBEN - 34} width={GLAS + luecke - 6} height={HOEHE - OBEN + 32} rx={16} />
              <g key={wackelt?.glas === i ? wackelt.n : 0} className={wackelt?.glas === i && hinweis ? "wackelt" : ""} style={{ transformOrigin: `${x(i) + GLAS / 2}px ${BODEN}px` }}>
                <g transform={leer ? `rotate(180 ${x(i) + GLAS / 2} ${(OBEN + BODEN) / 2})` : `translate(${hebt * seite * 10} ${-hebt * 16}) rotate(${hebt * seite * 9} ${x(i) + GLAS / 2} ${OBEN + 60})`}>
                  <path className="innen" d={`M${x(i)},${OBEN}V${BODEN - 14}q0,14 14,14H${x(i) + GLAS - 14}q14,0 14,-14V${OBEN}Z`} />
                  <clipPath id={`knb-saft-${n}-${i}`}><path d={`M${x(i) + 3},${OBEN}V${BODEN - 15}q0,12 12,12H${x(i) + GLAS - 15}q12,0 12,-12V${OBEN}Z`} /></clipPath>
                  <g clipPath={`url(#knb-saft-${n}-${i})`}>{h > 0.2 && <><rect className="saft" x={x(i)} y={BODEN - 3 - h} width={GLAS} height={h + 4} /><path className="spiegel" d={`M${x(i)},${BODEN - 3 - h}h${GLAS}`} /></>}</g>
                  {Array.from({ length: Math.floor(ganz / 5) }, (_, j) => <path key={j} className="eich" d={`M${x(i) + GLAS - 2},${BODEN - 3 - hoehe((j + 1) * 5)}h${j % 2 ? -26 : -16}`} />)}
                  <path className="rand" d={`M${x(i)},${OBEN - 6}V${BODEN - 14}q0,14 14,14H${x(i) + GLAS - 14}q14,0 14,-14V${OBEN - 6}`} />
                </g>
              </g>
              <text className="name" x={x(i) + GLAS / 2} y={OBEN - 20}>{glasName(i)}</text>
              <text className="menge" x={x(i) + GLAS / 2} y={BODEN + 33}>{Math.round(menge(i))}</text>
            </g>
          );
        })}
        {gleich && <path className="eben" d={`M${x(0) - 12},${BODEN - 3 - hoehe(jetzt[0])}H${x(n - 1) + GLAS + 12}`} />}
        {schritt && rest < 0.96 && <Strahl von={x(schritt[0]) + (schritt[1] > schritt[0] ? GLAS : 0)} nach={x(schritt[1]) + GLAS / 2} bis={BODEN - 3 - hoehe(menge(schritt[1]))} />}
        {zug && <path className="pfeil" d={`M${x(zug.von) + GLAS / 2},${BODEN - 90}L${zug.x},${zug.y}`} />}
      </svg>
      {(spielt || imSpiel) && <div className={"sf-zeile" + (spielt ? "" : " aus")}>{hinweis ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p> : <p className="sf-sagt">{voll ? "Alle Schritte sind verbraucht." : quelle === null ? "Aus welchem Glas gießt du?" : `Aus ${glasName(quelle)} in welches Glas?`}</p>}</div>}
      <div className="sf-kette" role="group" aria-label={`Schritte, höchstens ${brett.plaetze}`}>
        {Array.from({ length: brett.plaetze }, (_, p) => {
          const s = stand.schritte[p], text = s && `${glasName(s[0])}\u2009→\u2009${glasName(s[1])}`, klasse = "sf-schritt" + (s ? " da" : "") + (lauft && p === k ? " jetzt" : ""), name = `Schritt ${p + 1}: ${s ? `${glasName(s[0])} nach ${glasName(s[1])}` : "frei"}`;
          return s && spielt ? <button key={p} type="button" data-keep-enter className={klasse} aria-label={`${name}, ab hier zurücknehmen`} onClick={() => onStand?.({ art: "verdoppeln", schritte: stand.schritte.slice(0, p) })}>{text}</button> : <span key={p} className={klasse} role="img" aria-label={name}>{text ?? p + 1}</span>;
        })}
      </div>
    </div>
  );
}
/** Saft im Bogen von Glas zu Glas */
const Strahl = ({ von, nach, bis }: { von: number; nach: number; bis: number }) => <path className="strahl" d={`M${von},${OBEN - 14}C${(von * 2 + nach) / 3},${OBEN - 40} ${nach},${OBEN - 40} ${nach},${OBEN + 6}V${bis}`} />;
