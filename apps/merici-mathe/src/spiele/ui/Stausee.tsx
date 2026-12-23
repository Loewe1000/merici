// Spiel „Stausee-Manager“ (Q Kapitel 3): Abfluss je Block festlegen, der Pegel ist der Bestand (Integral der Zuflussrate minus
// Abflussrate). Logik: ../stausee.ts. Alle Knöpfe mindestens 44 px, kein Ziehen.
import { useMemo, useState } from "react";
import { Minus, Play, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import { BLOECKE, DAUER, SCHRITT, SEE_STUFEN, pegelVerlauf, pruefeTag, seeHinweis, seeRunde, uhr, type SeeRunde } from "../stausee";
import "./stausee.css";

function Saeulen({ runde, abfluss, aus, onAendern }: { runde: SeeRunde; abfluss: number[]; aus: boolean; onAendern: (i: number, d: 1 | -1) => void }) {
  const ymax = Math.ceil((Math.max(...runde.zufluss, runde.max) + 5) / 10) * 10;
  const pct = (v: number) => `${(v / ymax) * 100}%`;
  return (
    <div className="se-saeulen" role="group" aria-label="Zufluss und Abfluss je Block">
      <div className="se-achse" aria-hidden="true">
        <span style={{ bottom: pct(0) }}>0</span>
        <span style={{ bottom: pct(ymax / 2) }}>{zahl(ymax / 2)}</span>
        <span style={{ bottom: pct(ymax) }}>{zahl(ymax)}</span>
      </div>
      {Array.from({ length: BLOECKE }, (_, i) => (
        <div key={i} className="se-spalte">
          <div className="se-balken" aria-label={`${uhr(i)} bis ${uhr(i + 1)} Uhr: Zufluss ${runde.zufluss[i]}, Abfluss ${abfluss[i]}`}>
            <div className="se-grenze" style={{ bottom: pct(runde.max) }} />
            {runde.min[i] > 0 && <div className={"se-minmarke" + (runde.turbine.includes(i) ? " turbine" : "")} style={{ bottom: pct(runde.min[i]) }} />}
            <div className="se-zu" style={{ height: pct(runde.zufluss[i]) }}><span>{runde.zufluss[i]}</span></div>
            <div className="se-ab" style={{ height: pct(abfluss[i]) }}><span>{abfluss[i]}</span></div>
          </div>
          <div className="se-stell">
            <button type="button" className="button se-knopf" disabled={aus || abfluss[i] + SCHRITT > runde.max} aria-label={`Abfluss ${uhr(i)} bis ${uhr(i + 1)} Uhr größer`} onClick={() => onAendern(i, 1)}><Plus size={18} aria-hidden="true" /></button>
            <button type="button" className="button se-knopf" disabled={aus || abfluss[i] - SCHRITT < runde.min[i]} aria-label={`Abfluss ${uhr(i)} bis ${uhr(i + 1)} Uhr kleiner`} onClick={() => onAendern(i, -1)}><Minus size={18} aria-hidden="true" /></button>
          </div>
          <div className="se-zeit">{uhr(i)}–{uhr(i + 1)}</div>
        </div>
      ))}
    </div>
  );
}

const W = 640, Hh = 230, RD = { l: 52, r: 14, t: 12, b: 28 };

function PegelBild({ runde, pegel }: { runde: SeeRunde; pegel: number[] }) {
  // die Achse wächst mit dem Pegel, damit die Kurve nie abgeschnitten (und damit falsch) gezeichnet wird
  const lo = Math.min(runde.pegelMin - 60, Math.min(...pegel) - 20), hi = Math.max(runde.pegelMax + 60, Math.max(...pegel) + 20);
  const px = (h: number) => RD.l + (h / (BLOECKE * DAUER)) * (W - RD.l - RD.r);
  const py = (p: number) => RD.t + ((hi - p) / (hi - lo)) * (Hh - RD.t - RD.b);
  const punkte = pegel.map((p, i) => `${px(i * DAUER).toFixed(1)},${py(p).toFixed(1)}`).join(" ");
  const raus = (p: number) => p < runde.pegelMin || p > runde.pegelMax;
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} className="se-pegel" role="img" aria-label="Pegel über den Tag mit erlaubtem Band">
      <rect x={RD.l} y={py(runde.pegelMax)} width={W - RD.l - RD.r} height={py(runde.pegelMin) - py(runde.pegelMax)} className="se-band" />
      <line x1={RD.l} x2={W - RD.r} y1={py(runde.pegelMax)} y2={py(runde.pegelMax)} className="se-bandlinie" />
      <line x1={RD.l} x2={W - RD.r} y1={py(runde.pegelMin)} y2={py(runde.pegelMin)} className="se-bandlinie" />
      <text x={RD.l - 6} y={py(runde.pegelMax) + 5} textAnchor="end" className="se-tick">{runde.pegelMax}</text>
      <text x={RD.l - 6} y={py(runde.pegelMin) + 5} textAnchor="end" className="se-tick">{runde.pegelMin}</text>
      <text x={W - RD.r - 4} y={py(runde.pegelMax) - 5} textAnchor="end" className="se-tick">Höchststand</text>
      <text x={W - RD.r - 4} y={py(runde.pegelMin) + 15} textAnchor="end" className="se-tick">Mindeststand</text>
      {[0, 6, 12, 18, 24].map((h) => <text key={h} x={px(h)} y={Hh - 8} textAnchor={h === 24 ? "end" : "middle"} className="se-tick">{h} Uhr</text>)}
      <polyline points={punkte} className="se-linie" />
      {pegel.map((p, i) => <circle key={i} cx={px(i * DAUER)} cy={py(p)} r={5} className={"se-punkt" + (raus(p) ? " raus" : "")} />)}
    </svg>
  );
}

/** Mindestabfluss und Turbinenbedarf in Worten */
function restText(runde: SeeRunde): string {
  const ohne = runde.min.filter((m, i) => m > 0 && !runde.turbine.includes(i));
  let t = ohne.length ? ` Es müssen immer mindestens ${Math.min(...ohne)} abfließen.` : "";
  const [a] = runde.turbine;
  if (a != null) t += ` Von ${uhr(a)} bis ${uhr(a + runde.turbine.length)} Uhr braucht die Turbine mindestens ${runde.min[a]}.`;
  return t;
}

function Tag({ runde, r }: { runde: SeeRunde; r: Runden }) {
  const [prog, setProg] = useState("");
  const [gezeigt, setGezeigt] = useState<number[] | null>(null);
  const [abfluss, setAbfluss] = useState<number[]>(() => runde.min.map((m) => Math.max(m, Math.min(runde.max, 20))));
  const aus = r.wartet || r.vorbei;
  const pegel = useMemo(() => pegelVerlauf(runde, abfluss), [runde, abfluss]);
  // nach einer Änderung passt die alte Kurve nicht mehr zu den Balken
  const aendern = (i: number, d: 1 | -1) => setGezeigt(null) ?? setAbfluss((a) => a.map((v, k) => (k === i ? Math.max(runde.min[i], Math.min(runde.max, v + d * SCHRITT)) : v)));
  const pruefen = () => {
    if (aus) return;
    const z = leseZahl(prog);
    if (z == null) { r.info("Rechne zuerst: Wie hoch steht der Pegel um 24 Uhr? Trage die Zahl in Tsd. m³ ein."); return; }
    if (z !== pegel[BLOECKE]) { r.daneben(`Das stimmt nicht. Rechne nach: Anfangsbestand ${runde.start} Tsd. m³, dazu in jedem Block ${DAUER} mal (Zufluss minus Abfluss).`); return; }
    const t = pruefeTag(runde, abfluss);
    setGezeigt(t.pegel);
    if (t.ok) r.richtig(`Der See bleibt den ganzen Tag im Band. Niedrigster Pegel ${Math.min(...t.pegel)}, höchster ${Math.max(...t.pegel)}.`);
    else r.falsch(seeHinweis(runde, t));
  };
  return (
    <>
      <Auftrag angaben={`Pegel zwischen ${runde.pegelMin} und ${runde.pegelMax} Tsd. m³, Start bei ${runde.start}. Zufluss und Abfluss in Tsd. m³ je Stunde, jeder Block dauert ${DAUER} Stunden.${runde.sprung != null ? ` Der Abfluss ändert sich je Block um höchstens ${runde.sprung}.` : ""}${restText(runde)}`}>
        Lege den Abfluss je Block fest und rechne den Pegel um 24 Uhr.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="se-legende">
        <span className="se-zu-l">Zufluss</span>
        <span className="se-ab-l">Abfluss (deine Wahl)</span>
        <span className="se-max-l">Grenze {runde.max}</span>
        {runde.min.some((m) => m > 0) && <span>Gepunktet: Mindestabfluss{runde.turbine.length > 0 ? " (andere Farbe: Turbine)" : ""}</span>}
      </div>
      <Saeulen runde={runde} abfluss={abfluss} aus={aus} onAendern={aendern} />
      <PegelBild runde={runde} pegel={gezeigt ?? [runde.start]} />
      <label className="se-prog">Dein Pegel um 24 Uhr (Tsd. m³): <input inputMode="numeric" value={prog} disabled={aus} onChange={(e) => setProg(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") pruefen(); }} aria-label="Berechneter Pegel um 24 Uhr" /></label>
      <Knopfleiste>
        <button type="button" className="button primary" disabled={aus} onClick={pruefen}><Play size={18} aria-hidden="true" /> Pegel prüfen</button>
      </Knopfleiste>
    </>
  );
}

export function StauseeManager({ stufe, onFertig }: SoloProps) {
  const cfg = SEE_STUFEN[stufe];
  const runden = useMemo(() => {
    const rnd = zufall();
    return Array.from({ length: cfg.runden }, () => seeRunde(stufe, rnd));
  }, [stufe, cfg.runden]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 2400 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="se">
      <RundenKopf r={r} />
      <Tag key={r.runde} runde={runde} r={r} />
    </div>
  );
}
