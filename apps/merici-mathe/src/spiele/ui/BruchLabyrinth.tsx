// Bruch-Labyrinth (Oberfläche). Regeln: ../bruch-labyrinth.ts.
// Welt: ein Verlies bei Fackelschein mit Steinkammern und Mauern. Die Forscherin läuft Kammer für Kammer, am Ende steht ein Tor,
// das nur bei genau der Zielzahl aufgeht. Beim Losgehen wird der Weg abgespielt: über der Figur ändert sich die Zahl Schritt für
// Schritt (sie wächst oder schrumpft). Gerechnet wird vorher im Kopf. Ein falscher Weg bleibt mit allen Zahlen stehen.
// Die Karte zeigt die vier Räume des Verlieses und die Schatzkammer dahinter. Mit jedem falschen Weg brennt die Fackel kleiner und
// das Verlies wird dunkler.
import { useMemo, useRef, useState } from "react";
import { DoorOpen, RotateCcw, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { labyrinthRueckmeldung, labyrinthRunde, nachbarn, ratText, wegZahlen, type LabyrinthRunde } from "../bruch-labyrinth";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import { Beute, Figur, useSpaeter } from "./a1-teile";
import "./bruch-labyrinth.css";

const Z = 120, R = 12;

export function BruchLabyrinth({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: K6_RUNDEN.labyrinth, fehler: stufe === 3 ? 4 : 3, onFertig, pause: 1800 });
  const rnd = useRef(zufall());
  const runde = useMemo(() => labyrinthRunde(stufe, rnd.current), [stufe, r.runde]);
  /** geschaffte Räume: ohne falschen Weg? */
  const [funde, setFunde] = useState<boolean[]>([]);
  const finde = (glanz: boolean) => setFunde((f) => [...f, glanz]);
  return (
    <div className="bruchlab">
      <RundenKopf r={r} />
      <Spielfeld key={r.runde} runde={runde} r={r} schatz={funde.length} finde={finde}
        karte={<div className="bruchlab-karte"><Karte raeume={K6_RUNDEN.labyrinth} funde={funde} /><Fackel voll={1 - r.fehler / (r.fehlerMax + 1)} /></div>} />
    </div>
  );
}

/** Grundriss: die Räume in einer Schlange, dahinter die Schatzkammer. Gelöste Räume zeigen ihr Fundstück. */
function Karte({ raeume, funde }: { raeume: number; funde: boolean[] }) {
  const orte: [number, number][] = [[36, 32], [116, 32], [196, 32], [196, 98], [96, 98]];
  const hier = Math.min(funde.length, raeume);
  const [x, y] = orte[hier];
  return (
    <svg className="bruchlab-plan" viewBox="0 0 240 132" role="img" aria-label={`Karte des Verlieses: ${funde.length} von ${raeume} Räumen geschafft`}>
      <rect width="240" height="132" rx="12" className="grund" />
      <path d={"M" + orte.map((o) => o.join(" ")).join(" L")} className="gang" />
      {orte.map(([px, py], i) => i < raeume ? (
        <g key={i} className={"raum" + (i < hier ? " fertig" : i === hier ? " hier" : "")}>
          <rect x={px - 30} y={py - 24} width="60" height="48" rx="8" />
          {i < hier
            ? <g transform={`translate(${px} ${py}) scale(.9)`}><Beute art={i} />{funde[i] && <text x="17" y="-9">★</text>}</g>
            : <text x={px} y={py - 6}>{i + 1}</text>}
        </g>
      ) : (
        <g key={i} className={"raum kammer" + (hier >= raeume ? " offen" : "")}>
          <rect x={px - 72} y={py - 26} width="108" height="52" rx="8" />
          <g transform={`translate(${px - 40} ${py + 4})`}><path d="M-17 -4 H17 V16 H-17 Z M-18 -4 Q-18 -18 0 -18 Q18 -18 18 -4 Z" className="truhe" /><rect x="-4" y="-7" width="8" height="9" className="schloss" /></g>
          <text x={px + 8} y={py - 4}>Schatz-</text><text x={px + 8} y={py + 12}>kammer</text>
        </g>
      ))}
      <g className="marke" style={{ transform: `translate(${hier >= raeume ? x + 10 : x}px, ${y + 22}px)` }}><g transform="scale(.75)"><Figur /></g></g>
    </svg>
  );
}

/** Die Fackel wird mit jedem falschen Weg kleiner */
function Fackel({ voll }: { voll: number }) {
  const text = voll > .9 ? "Deine Fackel brennt hell." : voll > .45 ? "Die Fackel wird kleiner." : voll > 0 ? "Die Fackel flackert nur noch!" : "Die Fackel ist aus.";
  return (
    <div className="bruchlab-fackel">
      <svg viewBox="0 0 48 96" aria-hidden="true">
        {voll > 0 && (
          <g style={{ transformOrigin: "24px 46px", transform: `scale(${.3 + .7 * voll})` }}>
            <g className="flamme"><path d="M24 2 Q44 26 36 40 Q32 48 24 48 Q14 48 11 40 Q6 30 18 16 Q19 26 25 27 Q28 16 24 2 Z" fill="#ff8a1f" /><path d="M24 22 Q33 34 29 42 Q24 48 19 42 Q15 34 24 22 Z" fill="#ffe36b" /></g>
          </g>
        )}
        <path d="M16 46 H32 L29 56 H19 Z" fill="#59616f" /><path d="M20 56 H28 L26 94 H22 Z" fill="#7a4f2a" />
      </svg>
      <span>{text}</span>
    </div>
  );
}

/** Rechnung oder Zahl im SVG; Brüche übereinander */
function Term({ text, x, y, cls }: { text: string; x: number; y: number; cls: string }) {
  const m = /^(.*?)(\d+)\/(\d+)$/.exec(text);
  if (!m) return <text x={x} y={y + 10} className={cls}>{text}</text>;
  const vor = m[1].trim();
  const bx = vor ? x + 14 : x;
  return (
    <g>
      {vor && <text x={x - 20} y={y + 10} className={cls}>{vor}</text>}
      <text x={bx} y={y - 5} className={cls + " bruch"}>{m[2]}</text>
      <rect x={bx - 17} y={y - 1} width="34" height="3.5" rx="1.5" className={cls + " strich"} />
      <text x={bx} y={y + 27} className={cls + " bruch"}>{m[3]}</text>
    </g>
  );
}

function Spielfeld({ runde, r, schatz, finde, karte }: { runde: LabyrinthRunde; r: Runden; schatz: number; finde: (glanz: boolean) => void; karte: React.ReactNode }) {
  const [weg, setWeg] = useState<number[]>([0]);
  /** zuletzt falsch abgegebener Weg: derselbe Weg kostet kein zweites Herz, seine Zahlen bleiben sichtbar */
  const [abgegeben, setAbgegeben] = useState<number[]>([]);
  /** beim Abspielen: an welcher Stelle des Weges die Figur gerade ist */
  const [lauf, setLauf] = useState<number | null>(null);
  const [tor, setTor] = useState<"zu" | "offen" | "nein">("zu");
  const spaeter = useSpaeter();
  const [kammer, setKammer] = useState(false);
  const n = runde.groesse, ziel = n * n - 1;
  const gesperrt = r.wartet || r.vorbei || lauf !== null;
  const amZiel = weg[weg.length - 1] === ziel;
  const folge = wegZahlen(runde, weg);

  const tippe = (i: number) => {
    if (gesperrt) return;
    const letzte = weg[weg.length - 1];
    if (i === letzte && weg.length > 1) { setWeg(weg.slice(0, -1)); return; }
    if (i === 0 && weg.length === 1) return;
    if (weg.includes(i)) { r.info("Diese Kammer liegt schon auf deinem Weg. Tippe die letzte Kammer an, dann gehst du zurück."); return; }
    if (letzte === ziel) { r.info("Du stehst schon am Tor. Geh hindurch oder geh zurück."); return; }
    if (!nachbarn(letzte, n, runde.frei).includes(i)) {
      r.info(runde.frei ? "Du kannst nur in eine Nachbarkammer gehen." : "Du kannst nur nach rechts oder nach unten gehen, in die Nachbarkammer.");
      return;
    }
    klang("plopp");
    setWeg([...weg, i]);
  };

  const pruefen = () => {
    if (gesperrt || !amZiel) return;
    const takt = wenigBewegung() ? 0 : 520;
    setLauf(0);
    weg.forEach((_, k) => { if (k) spaeter(k * takt, () => { setLauf(k); klang("plopp"); }); });
    const ende = folge[folge.length - 1];
    const gut = ende.n === runde.ziel.n && ende.d === runde.ziel.d;
    const fertig = weg.length * takt + 100;
    spaeter(fertig, () => { setTor(gut ? "offen" : "nein"); klang(gut ? "fanfare" : "schade"); });
    spaeter(fertig + 1100, () => {
      if (gut) {
        finde(abgegeben.length === 0);
        const text = `Das Tor geht auf. Auf deinem Weg entstehen ${folge.map(ratText).join(" → ")}.`;
        if (r.runde + 1 < r.runden) { r.richtig(text); return; }
        r.info(`${text} Dahinter liegt die Schatzkammer!`);
        setKammer(true);
        spaeter(3200, () => r.richtig(text));
        return;
      }
      r.falsch(labyrinthRueckmeldung(runde, weg));
      setAbgegeben(weg);
      setLauf(null); setTor("zu");
    });
  };

  const mitte = (i: number): [number, number] => [R + (i % n) * Z + Z / 2, R + Math.floor(i / n) * Z + Z / 2];
  const hier = lauf === null ? weg[weg.length - 1] : weg[lauf];
  const [fx, fy] = mitte(hier);
  const gleich = abgegeben.join() === weg.join();
  /** Zahlen an den Kammern: nach einer Abgabe, so weit der jetzige Weg mit dem abgegebenen übereinstimmt */
  let gemeinsam = 0;
  while (gemeinsam < weg.length && weg[gemeinsam] === abgegeben[gemeinsam]) gemeinsam++;
  const W = n * Z + 2 * R;

  return (
    <div className="bruchlab-zwei">
      <div className="bruchlab-kopfteil">
      <Auftrag
        angaben={runde.frei ? "Alle Richtungen, keine Kammer zweimal. Rechne im Kopf." : "Nur nach rechts und nach unten. Rechne im Kopf."}
        kennzahl={<>Schritte: <strong>{weg.length - 1}</strong></>}
      >
        Lauf vom Start zum Tor. Dort muss genau die Zielzahl ankommen.
      </Auftrag>
      <Rueckmeldung r={r} />
      </div>
      <div className="bruchlab-brett">
      <svg className={"bruchlab-bild g" + n} viewBox={`0 0 ${W} ${W}`} role="group" aria-label="Labyrinth">
        <rect width={W} height={W} rx="20" className="fels" />
        {runde.felder.map((op, i) => {
          const [x, y] = mitte(i);
          const nr = weg.indexOf(i);
          const nachbar = !gesperrt && !amZiel && nr < 0 && nachbarn(weg[weg.length - 1], n, runde.frei).includes(i);
          const zahlHier = nr > 0 && op && (lauf !== null ? nr <= lauf : nr < gemeinsam) ? ratText(folge[nr - (i === ziel ? 1 : 0)]) : null;
          const cls = "bruchlab-kammer" + (i === ziel ? " tor" : i === 0 ? " start" : "") + (nr >= 0 ? " weg" : "") + (nachbar ? " nachbar" : "");
          const name = i === 0 ? `Start mit ${ratText(runde.start)}` : i === ziel ? `Tor mit Zielzahl ${ratText(runde.ziel)}` : `Kammer ${op?.text}${nr >= 0 ? `, Schritt ${nr}` : ""}`;
          return (
            <g key={i} className={cls} role="button" tabIndex={gesperrt ? -1 : 0} aria-label={name} onClick={() => tippe(i)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tippe(i); } }}>
              <rect x={x - Z / 2 + 5} y={y - Z / 2 + 5} width={Z - 10} height={Z - 10} rx="14" className="boden" />
              {i === 0 && <><text x={x} y={y - 28} className="bruchlab-kopf">START</text><Term text={ratText(runde.start)} x={x} y={y + 16} cls="bruchlab-op" /></>}
              {i === ziel && (
                <g>
                  <path d={`M${x - 42} ${y + 52} V${y - 8} a42 42 0 0 1 84 0 V${y + 52} Z`} className={"tor-loch " + tor} />
                  <g className={"tor-gitter " + tor}>{[-28, -14, 0, 14, 28].map((d) => <path key={d} d={`M${x + d} ${y + 50} V${y - 30 + Math.abs(d) / 2}`} />)}</g>
                  <rect x={x - 38} y={y - 16} width="76" height="62" rx="10" className="tor-schild" />
                  <Term text={ratText(runde.ziel)} x={x} y={y + 14} cls="bruchlab-ziel" />
                  <text x={x} y={y - 27} className="bruchlab-kopf hell">ZIEL</text>
                </g>
              )}
              {op && <Term text={op.text} x={x} y={y + 2} cls="bruchlab-op" />}
              {nr > 0 && <text x={x - 42} y={y - 34} className="bruchlab-nr" aria-hidden="true">{nr}.</text>}
              {zahlHier && i !== ziel && <text x={x} y={y + 50} className={"bruchlab-zwischen"}>= {zahlHier}</text>}
            </g>
          );
        })}
        {/* Mauern zwischen Kammern, die nicht auf dem Weg verbunden sind */}
        <g className="mauern" aria-hidden="true">
          {Array.from({ length: n * n }, (_, i) => {
            const c = i % n, z = Math.floor(i / n), aus = [];
            const offen = (a: number, b: number) => weg.some((w, k) => (w === a && weg[k + 1] === b) || (w === b && weg[k + 1] === a));
            if (c + 1 < n && !offen(i, i + 1)) aus.push(<rect key="r" x={R + (c + 1) * Z - 5} y={R + z * Z + 30} width="10" height={Z - 60} rx="5" />);
            if (z + 1 < n && !offen(i, i + n)) aus.push(<rect key="u" x={R + c * Z + 30} y={R + (z + 1) * Z - 5} width={Z - 60} height="10" rx="5" />);
            return <g key={i}>{aus}</g>;
          })}
        </g>
        {weg.slice(1).map((i, k) => { const [ax, ay] = mitte(weg[k]), [bx, by] = mitte(i); return (
          <path key={i} className="bruchlab-spur" d="M-9 -11 L9 0 L-9 11 Z" transform={`translate(${(ax + bx) / 2} ${(ay + by) / 2}) rotate(${(Math.atan2(by - ay, bx - ax) * 180) / Math.PI})`} aria-hidden="true" />
        ); })}
        {hier !== 0 && (
          <g className="bruchlab-wanderer" style={{ transform: `translate(${fx + (hier === ziel ? 46 : 34)}px, ${fy + (hier === ziel ? 58 : 44)}px)` }}>
            <g key={hier} className="hops"><Figur /></g>
            {lauf !== null && (
              <g className="blase" key={"b" + lauf} transform={`translate(${hier === ziel ? -46 : -34} ${hier === ziel ? -107 : -93})`}>
                <rect x="-40" y="-16" width="80" height="32" rx="16" />
                <text y="8">{ratText(folge[Math.min(lauf - (hier === ziel ? 1 : 0), folge.length - 1)])}</text>
              </g>
            )}
          </g>
        )}
        {tor === "offen" && (
          <g transform={`translate(${mitte(ziel)[0] - 8} ${mitte(ziel)[1] - 4})`} aria-hidden="true">
            <g className="bruchlab-beute"><circle r="34" /><g transform="scale(1.4)"><Beute art={schatz} /></g></g>
          </g>
        )}
        <rect className="bruchlab-dunkel" width={W} height={W} rx="20" style={{ opacity: Math.min(r.fehler * .11, .4) }} aria-hidden="true" />
        {kammer && (
          <g className="bruchlab-kammerschatz" aria-hidden="true">
            <rect width={W} height={W} rx="20" />
            <g transform={`translate(${W / 2} ${W / 2}) scale(${W / 380})`}>
              <path className="strahlen" d="M0 20 L-150 -110 L-95 -140 Z M0 20 L-30 -160 L30 -160 Z M0 20 L95 -140 L150 -110 Z" />
              <g className="kiste"><path d="M-80 10 H80 V90 H-80 Z" fill="#9a5a2a" stroke="#4f2c12" strokeWidth="6" /><path d="M-84 -6 Q-84 -60 0 -60 Q84 -60 84 -6 Z" fill="#9a5a2a" stroke="#4f2c12" strokeWidth="6" transform="translate(0 -26) rotate(-14)" />
                {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={-65 + i * 13} cy={6 - (i % 3) * 9} r="13" fill="#ffd23e" stroke="#8a5d00" strokeWidth="3" />)}
                <path d="M-45 16 V90 M45 16 V90" stroke="#e8b923" strokeWidth="10" /></g>
              {Array.from({ length: schatz }, (_, i) => <g key={i} transform={`translate(${(i - (schatz - 1) / 2) * 80} -105) scale(1.7)`}><g className="stueck" style={{ animationDelay: `${.3 + i * .25}s` }}><Beute art={i} /></g></g>)}
              <text y="140">Die Schatzkammer!</text>
            </g>
          </g>
        )}
      </svg>
      </div>
      <div className="bruchlab-unten">
      {karte}
      <Knopfleiste>
        <button type="button" className="button" onClick={() => setWeg(weg.slice(0, -1))} disabled={gesperrt || weg.length < 2}><Undo2 size={18} aria-hidden="true" /> Einen Schritt zurück</button>
        <button type="button" className="button" onClick={() => setWeg([0])} disabled={gesperrt || weg.length < 2}><RotateCcw size={18} aria-hidden="true" /> Von vorn</button>
        <button type="button" className="button primary" onClick={pruefen} disabled={gesperrt || !amZiel || gleich}><DoorOpen size={18} aria-hidden="true" /> Durchs Tor</button>
      </Knopfleiste>
      </div>
    </div>
  );
}
