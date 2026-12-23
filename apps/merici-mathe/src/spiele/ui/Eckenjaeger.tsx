// Eckenjäger (Klasse 5, Kapitel 3). Regeln und Generator: ../eckenjaeger.ts.
// Bedienung: Gitterpunkt antippen (oder mit − und + für x und y einstellen), dann „Prüfen“. Vor dem Prüfen zeigt die App nur D,
// das Kind muss die Eigenschaften selbst prüfen. Erst nach der Lösung wird das Viereck gezeichnet.
import { useMemo, useRef, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { ECKENJAEGER_RUNDEN, aufgabeText, artMitArtikel, erzeugeEckenRunden, punktText, pruefeEcke, viereck, type EckenRunde, type Pt } from "../eckenjaeger";
import "./eckenjaeger.css";

const BUCHSTABEN = ["A", "B", "C"];
const gleich = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

function Gitter({ runde, kandidat, gefunden, sperre, onWahl }: { runde: EckenRunde; kandidat: Pt | null; gefunden: Pt[]; sperre: boolean; onWahl: (p: Pt) => void }) {
  const n = runde.n;
  const S = n <= 8 ? 54 : 46, M = 38, T = 34, R = 30;
  const X = (x: number) => M + x * S, Y = (y: number) => T + (n - y) * S;
  const breite = M + n * S + R, hoehe = T + n * S + M;
  const q = gefunden.length >= runde.verlangt ? viereck([...runde.gegeben, gefunden[gefunden.length - 1]]) : null;
  const zahlen = Array.from({ length: n + 1 }, (_, i) => i);
  const druck = useRef<[number, number] | null>(null);
  return (
    <svg className="ej-svg" viewBox={`0 0 ${breite} ${hoehe}`} role="group" aria-label={`Koordinatensystem mit Gitterpunkten von 0 bis ${n}`}>
      {zahlen.map((i) => (
        <g key={i}>
          <line x1={X(i)} x2={X(i)} y1={Y(0)} y2={Y(n)} className="ej-linie" />
          <line x1={X(0)} x2={X(n)} y1={Y(i)} y2={Y(i)} className="ej-linie" />
          <text x={X(i)} y={Y(0) + 24} className="ej-zahl">{i}</text>
          <text x={X(0) - 10} y={Y(i) + 6} className="ej-zahl ej-links">{i}</text>
        </g>
      ))}
      <line x1={X(0)} x2={X(n) + 12} y1={Y(0)} y2={Y(0)} className="ej-achse" />
      <line x1={X(0)} x2={X(0)} y1={Y(0)} y2={Y(n) - 12} className="ej-achse" />
      <text x={X(n) + 18} y={Y(0) - 8} className="ej-achsname">x</text>
      <text x={X(0) + 14} y={Y(n) - 14} className="ej-achsname">y</text>

      {q && <polygon points={q.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ")} className="ej-viereck" />}
      {runde.seiten && <polyline points={runde.gegeben.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ")} className="ej-seiten" />}

      {zahlen.flatMap((x) => zahlen.map((y) => <circle key={`${x}-${y}`} cx={X(x)} cy={Y(y)} r={2.6} className="ej-gitterpunkt" />))}
      {!sperre && zahlen.flatMap((x) => zahlen.map((y) => (
        <circle key={`h${x}-${y}`} cx={X(x)} cy={Y(y)} r={S / 2} className="ej-treffer" onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const d = druck.current; druck.current = null; if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return; onWahl([x, y]); }} />
      )))}

      {gefunden.map((p, i) => (
        <g key={`g${i}`} className="ej-gefunden"><circle cx={X(p[0])} cy={Y(p[1])} r={9} /><text x={X(p[0]) + 13} y={Y(p[1]) - 10}>D</text></g>
      ))}
      {runde.gegeben.map((p, i) => (
        <g key={i} className="ej-gegeben"><circle cx={X(p[0])} cy={Y(p[1])} r={8} /><text x={X(p[0]) + 12} y={Y(p[1]) - 10}>{BUCHSTABEN[i]}</text></g>
      ))}
      {kandidat && !gefunden.some((g) => gleich(g, kandidat)) && (
        <g className="ej-kandidat"><circle cx={X(kandidat[0])} cy={Y(kandidat[1])} r={11} /><text x={X(kandidat[0]) + 14} y={Y(kandidat[1]) - 12}>D</text></g>
      )}
    </svg>
  );
}

function Stepper({ name, wert, max, onAendern }: { name: "x" | "y"; wert: number | null; max: number; onAendern: (d: number) => void }) {
  return (
    <div className="ej-stepper" role="group" aria-label={`${name}-Wert von D`}>
      <button type="button" className="button sm-knopf" onClick={() => onAendern(-1)} disabled={wert !== null && wert <= 0} aria-label={`${name} kleiner`}><Minus size={18} aria-hidden="true" /></button>
      <span className="ej-wert"><i>{name}</i> = <b>{wert ?? "?"}</b></span>
      <button type="button" className="button sm-knopf" onClick={() => onAendern(1)} disabled={wert !== null && wert >= max} aria-label={`${name} größer`}><Plus size={18} aria-hidden="true" /></button>
    </div>
  );
}

function Brett({ runde, r }: { runde: EckenRunde; r: Runden }) {
  const [kandidat, setKandidat] = useState<Pt | null>(null);
  const [gefunden, setGefunden] = useState<Pt[]>([]);
  const sperre = r.wartet || r.vorbei;

  const aendere = (achse: 0 | 1, d: number) => {
    if (sperre) return;
    const basis: Pt = kandidat ?? [Math.floor(runde.n / 2), Math.floor(runde.n / 2)];
    const neu: [number, number] = [basis[0], basis[1]];
    neu[achse] = Math.max(0, Math.min(runde.n, neu[achse] + d));
    setKandidat(neu);
  };

  const pruefen = () => {
    if (sperre) return;
    if (!kandidat) { r.info("Tippe zuerst einen Gitterpunkt an."); return; }
    if (gefunden.some((g) => gleich(g, kandidat))) { r.info("Diesen Punkt hast du schon gefunden. Suche einen anderen."); return; }
    const p = pruefeEcke(runde, kandidat);
    if (!p.ok) { if (p.ohneHerz) r.info(p.hinweis); else r.falsch(p.hinweis); return; }
    const neu = [...gefunden, kandidat];
    setGefunden(neu);
    if (neu.length >= runde.verlangt) {
      const mehr = runde.verlangt === 1 && runde.loesungen.length > 1 ? ` Es gibt noch ${runde.loesungen.length - 1} weitere Möglichkeiten.` : "";
      r.richtig(`Richtig. D${punktText(kandidat)} ergibt ${artMitArtikel(p.art)}.${mehr}`);
    } else {
      const rest = runde.verlangt - neu.length;
      r.gut(`Richtig. D${punktText(kandidat)} passt. ${rest === 1 ? "Es fehlt noch eine Möglichkeit" : `Es fehlen noch ${rest} Möglichkeiten`}.`);
      setKandidat(null);
    }
  };

  return (
    <div className="ej-brett">
      <Auftrag kennzahl={runde.verlangt > 1 ? <>Gefunden: <strong>{gefunden.length}</strong> von {runde.verlangt}</> : undefined}>
        {aufgabeText(runde)}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="ej-gitterbox">
        <Gitter runde={runde} kandidat={kandidat} gefunden={gefunden} sperre={sperre} onWahl={(p) => { if (!sperre) setKandidat(p); }} />
      </div>
      <div className="ej-steuerung">
        <Stepper name="x" wert={kandidat ? kandidat[0] : null} max={runde.n} onAendern={(d) => aendere(0, d)} />
        <Stepper name="y" wert={kandidat ? kandidat[1] : null} max={runde.n} onAendern={(d) => aendere(1, d)} />
      </div>
      <Knopfleiste>
        <button type="button" className="button primary" onClick={pruefen} disabled={sperre || !kandidat}><Check size={18} aria-hidden="true" /> Prüfen</button>
      </Knopfleiste>
    </div>
  );
}

export function Eckenjaeger({ stufe, onFertig }: SoloProps) {
  const cfg = ECKENJAEGER_RUNDEN[stufe];
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 1800 });
  const runden = useMemo(() => erzeugeEckenRunden(stufe, zufall()), [stufe]);
  return (
    <div className="ej">
      <RundenKopf r={r} />
      <Brett key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} />
    </div>
  );
}
