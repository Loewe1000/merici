// Drehrad: Glücksrad mit einem Rahmen über mehreren Nachbarfeldern. Tippen beschriftet ein Feld, den Rahmen zieht man im Kreis. Darunter je möglicher Folge
// ein Lämpchen; ein Tipp darauf dreht den Rahmen dorthin. Nach dem Lösen dreht sich das Rad einmal unter dem Rahmen.
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { alleFolgen, type DrehradBrett, folgenAm, folgenName, stellenVonFolge, wechsleFeld } from "../../content/knobel/art-drehrad";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Zeichnung } from "./ZahlenPult";
import "./drehrad.css";

const FARBKLASSE: Record<string, string> = { R: "r", G: "g", B: "b" };

export default function DrehradAnsicht({ brett, stand, onStand, stellen }: BrettProps<DrehradBrett>) {
  const t = useAblauf(), { fenster, farben, fest } = brett, n = fest.length, w = 360 / n, spielt = !!onStand, [eigener, setRahmen] = useState(0), [zieht, setZieht] = useState<number | null>(null), zug = useRef<{ aus: number; feld: number } | null>(null);
  // Meldung: der Rahmen springt auf die erste doppelte Folge, bis man ihn selbst bewegt
  const [weg, setWeg] = useState<unknown>(null), gemeldet = stellen?.length && weg !== stellen ? stellen[0][0] : null;
  const rahmen = gemeldet ?? eigener, laeuft = t !== null && t < 1, dreh = laeuft ? (1 - (1 - teil(t, 0, 0.92)) ** 1.6) * 720 : 0;
  const folgen = alleFolgen(brett), am = folgenAm(brett, stand.felder), hier = laeuft ? am[(((Math.round(rahmen - dreh / w) % n) + n) % n)] : am[rahmen], wort = (z: string) => (z === "." ? "leer" : farben ? farben[brett.zeichen.indexOf(z)] : z);
  const stelle = (i: number) => { setRahmen(((i % n) + n) % n); setWeg(stellen); }, setze = (i: number) => { if (onStand && fest[i] === ".") onStand(wechsleFeld(brett, stand, i)); };
  const taste = (e: KeyboardEvent, i: number) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); setze(i); return; }
    const z = e.key.toUpperCase();
    if (onStand && fest[i] === "." && (brett.zeichen.includes(z) || e.key === "Backspace")) { e.preventDefault(); onStand({ art: "drehrad", felder: stand.felder.slice(0, i) + (e.key === "Backspace" ? "." : z) + stand.felder.slice(i + 1) }); }
  };
  return (
    <div className={"knb knb-mitpult knb-drehrad" + (farben ? " bunt" : "") + (n > 9 ? " viele" : "")}>
      <Zeichnung lesen={280} start={{ b: 366, h: 300 }} rolle="group" name={`Glücksrad mit ${n} Feldern. Der Rahmen steht auf Feld ${rahmen + 1} und zeigt ${[...hier].map(wort).join(" ")}`}>
        {({ b, h }) => {
          const r = Math.min(b, h) / 2 - 3, x = b / 2, y = h / 2, aussen = r * 0.79, innen = r * (n > 9 ? 0.44 : 0.36), p = (grad: number, s: number) => { const a = (grad * Math.PI) / 180; return `${(Math.sin(a) * s).toFixed(2)} ${(-Math.cos(a) * s).toFixed(2)}`; };
          const bogen = (von: number, bis: number, a: number, i: number) => { const gross = bis - von > 180 ? 1 : 0; return `M${p(von, a)}A${a} ${a} 0 ${gross} 1 ${p(bis, a)}L${p(bis, i)}A${i} ${i} 0 ${gross} 0 ${p(von, i)}Z`; };
          const winkel = (e: PointerEvent) => { const q = (e.currentTarget as Element).closest("svg")!.getBoundingClientRect(); return (Math.atan2(e.clientX - q.left - x, -(e.clientY - q.top - y)) * 180) / Math.PI; };
          const mitte = (rahmen + (fenster - 1) / 2) * w, runter = (e: PointerEvent<SVGElement>) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); zug.current = { aus: winkel(e) - mitte, feld: rahmen }; };
          const bewegt = (e: PointerEvent<SVGElement>) => { const z = zug.current; if (!z) return; const g = winkel(e) - z.aus; setZieht(g); const neu = Math.round(g / w - (fenster - 1) / 2); if ((((neu % n) + n) % n) !== rahmen) stelle(neu); };
          const los = () => { zug.current = null; setZieht(null); }, m = zieht ?? mitte, breit = (fenster * w) / 2, griff = r * 0.99;
          return (
            <g transform={`translate(${x} ${y})`}>
              <circle className="reifen" r={aussen + r * 0.035} />
              <g transform={`rotate(${dreh})`}>
                {[...stand.felder].map((z, i) => {
                  const zu = fest[i] !== ".", [tx, ty] = p(i * w, (aussen + innen) / 2 + r * 0.02).split(" ").map(Number), [nx, ny] = p(i * w, aussen + r * 0.085).split(" ").map(Number), g = Math.min(r * 0.2, ((aussen + innen) * Math.PI) / n * 0.62);
                  return (
                    <g key={i}>
                      <g className={"drehfeld" + (zu ? " fest" : "") + (z === "." ? " leer" : "") + (farben && z !== "." ? ` ${FARBKLASSE[z]}` : i % 2 && n % 2 === 0 ? " zwei" : "")} data-feld={i} {...(spielt && !zu ? { role: "button", tabIndex: 0, onClick: () => setze(i), onKeyDown: (e: KeyboardEvent) => taste(e, i) } : { role: "img" })} aria-label={`Feld ${i + 1}: ${wort(z)}${zu ? ", fest" : ""}`}>
                        <path d={bogen(i * w - w / 2, i * w + w / 2, aussen, innen)} />
                        <text x={tx} y={ty + g * 0.36} fontSize={g} textAnchor="middle" transform={dreh ? `rotate(${-dreh} ${tx} ${ty})` : undefined}>{z === "." ? "" : z}</text>
                        {zu && (() => { const [sx, sy] = p(i * w + w * 0.3, innen + (aussen - innen) * 0.86).split(" "); return <path className="schloss" transform={`translate(${sx} ${sy}) scale(${Math.max(0.6, r / 230)})`} d="M-5 -1H5V8H-5ZM-3.2 -1V-4A3.2 3.2 0 0 1 3.2 -4V-1" />; })()}
                      </g>
                      <text className="nr" x={nx} y={ny + r * 0.03} fontSize={Math.max(12, r * 0.082)} textAnchor="middle" transform={dreh ? `rotate(${-dreh} ${nx} ${ny})` : undefined}>{i + 1}</text>
                    </g>
                  );
                })}
              </g>
              <circle className="mitte" r={innen - r * 0.03} />
              <g className="gezeigt">{[...hier].map((z, k) => {
                const s = Math.min(innen * 0.52, (innen * 1.72) / fenster), cx = (k - (fenster - 1) / 2) * s * 1.04;
                return <g key={k} className={z === "." ? "leer" : farben ? FARBKLASSE[z] : ""}><rect x={cx - s / 2} y={-s * 0.62} width={s} height={s * 1.24} rx={s * 0.16} /><text x={cx} y={s * 0.26} fontSize={s * 0.74} textAnchor="middle">{z === "." ? "" : z}</text></g>;
              })}</g>
              <g className={"rahmen" + (gemeldet !== null ? " markiert" : "")} transform={`rotate(${m})`}>
                <path d={bogen(-breit, breit, aussen + r * 0.025, innen - r * 0.005)} />
                <g className="griff" onPointerDown={runter} onPointerMove={bewegt} onPointerUp={los} onPointerCancel={los}><path className="flaeche" d={bogen(-Math.max(breit * 0.9, 24), Math.max(breit * 0.9, 24), r * 1.01, aussen + r * 0.0)} /><path className="knauf" d={bogen(-Math.min(18, breit * 0.62), Math.min(18, breit * 0.62), griff, griff - r * 0.036)} />{[-1, 1].map((v) => { const g = Math.min(18, breit * 0.62); return <path key={v} className="knauf" d={`M${p(v * g, griff + r * 0.005)}L${p(v * (g + 6), griff - r * 0.018)}L${p(v * g, griff - r * 0.041)}Z`} />; })}</g>
              </g>
            </g>
          );
        }}
      </Zeichnung>
      <ul className="knb-lampenreihe" aria-label="Alle Folgen">
        {folgen.map((f) => {
          const wo = stellenVonFolge(brett, stand.felder, f), zahl = wo.length, jetzt = f === hier;
          const inhalt = <><span className="folge">{[...f].map((z, k) => <i key={k} className={farben ? FARBKLASSE[z] : undefined}>{z}</i>)}</span><span className={"lampe" + (zahl > 1 ? " zuviel" : zahl ? " an" : "")}>{zahl > 1 ? `${zahl}×` : ""}</span></>, sagt = `${folgenName(brett, f)}: ${zahl ? `${zahl}-mal` : "fehlt"}`;
          return <li key={f}>{zahl && !laeuft ? <button type="button" className={jetzt ? "jetzt" : ""} aria-label={`${sagt}, Rahmen dorthin drehen`} onClick={() => stelle(wo[(wo.indexOf(rahmen) + 1) % zahl])} data-keep-enter>{inhalt}</button> : <span className={jetzt ? "jetzt" : ""} role="img" aria-label={sagt}>{inhalt}</span>}</li>;
        })}
      </ul>
    </div>
  );
}
