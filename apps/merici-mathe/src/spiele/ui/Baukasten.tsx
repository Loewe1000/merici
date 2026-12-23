// Spiel „Funktionsbaukasten“ (Q Kapitel 2): Bausteinkette bauen, Live-Graph gegen den Zielgraphen. Logik: ../baukasten.ts.
import { useMemo, useState } from "react";
import { Minus, Play, Plus, Trash2, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import {
  BAUKASTEN_STUFEN, FENSTER, schritt, MAL_WERTE, PLUS_WERTE, baukastenHinweis, baukastenRunden, bausteinText, gleicheFunktion, kettenTex, wertKette, zahlText,
  type BaukastenRunde, type Baustein, type Kette,
} from "../baukasten";
import { Sterne, Wolke, klemme, useLauf } from "./q-szene";
import "./baukasten.css";

const B = 460, H = 460, R = { l: 34, r: 12, t: 12, b: 28 };

function bahn(k: Kette, px: (x: number) => number, py: (y: number) => number): string {
  let d = "";
  let offen = false;
  const n = 240;
  for (let i = 0; i <= n; i++) {
    const x = FENSTER.x0 + ((FENSTER.x1 - FENSTER.x0) * i) / n;
    const y = wertKette(k, x);
    if (Number.isNaN(y)) { offen = false; continue; }
    d += `${offen ? "L" : "M"}${px(x).toFixed(1)},${py(Math.max(-60, Math.min(60, y))).toFixed(1)}`;
    offen = true;
  }
  return d;
}

function Plot({ ziel, meine, veraltet, zeichne, punkt, passt, zwischen }: { ziel: Kette; meine: Kette; veraltet?: boolean; /** Anteil der eigenen Kurve, der schon gezeichnet ist */ zeichne: number; punkt?: [number, number] | null; passt?: boolean; zwischen?: boolean }) {
  const F = FENSTER;
  const sx = (B - R.l - R.r) / (F.x1 - F.x0), sy = (H - R.t - R.b) / (F.y1 - F.y0);
  const px = (x: number) => R.l + (x - F.x0) * sx;
  const py = (y: number) => R.t + (F.y1 - y) * sy;
  const xs = Array.from({ length: F.x1 - F.x0 + 1 }, (_, i) => F.x0 + i);
  const ys = Array.from({ length: F.y1 - F.y0 + 1 }, (_, i) => F.y0 + i);
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="bk-svg" role="img" aria-label="Zielgraph (gestrichelt) und dein Graph">
      <defs><clipPath id="bk-klipp"><rect x={R.l} y={R.t} width={B - R.l - R.r} height={H - R.t - R.b} /></clipPath></defs>
      <rect x={R.l} y={R.t} width={B - R.l - R.r} height={H - R.t - R.b} className="bk-feld" />
      {xs.map((x) => <line key={"gx" + x} x1={px(x)} x2={px(x)} y1={R.t} y2={H - R.b} className="bk-gitter" />)}
      {ys.map((y) => <line key={"gy" + y} x1={R.l} x2={B - R.r} y1={py(y)} y2={py(y)} className="bk-gitter" />)}
      <line x1={px(0)} x2={px(0)} y1={R.t} y2={H - R.b} className="bk-achse" />
      <line x1={R.l} x2={B - R.r} y1={py(0)} y2={py(0)} className="bk-achse" />
      {xs.filter((x) => x !== 0 && x % 2 === 0).map((x) => <text key={"tx" + x} x={px(x)} y={H - R.b + 18} textAnchor="middle" className="bk-tick">{zahlText(x)}</text>)}
      {ys.filter((y) => y !== 0 && y % 2 === 0).map((y) => <text key={"ty" + y} x={R.l - 6} y={py(y) + 5} textAnchor="end" className="bk-tick">{zahlText(y)}</text>)}
      <g clipPath="url(#bk-klipp)">
        {passt && <path d={bahn(ziel, px, py)} className="bk-leuchten" />}
        <path d={bahn(ziel, px, py)} className={"bk-ziel" + (passt ? " passt" : "")} />
        {zwischen && meine.slice(0, -1).map((_, i) => <path key={i} d={bahn(meine.slice(0, i + 1), px, py)} className="bk-zwischen" />)}
        {meine.length > 0 && zeichne > 0 && <path d={bahn(meine, px, py)} pathLength={1} strokeDasharray={zeichne >= 1 ? undefined : `${zeichne} 2`} className={"bk-meine" + (veraltet ? " alt" : "") + (passt ? " passt" : "")} />}
      </g>
      {punkt && punkt[1] >= F.y0 && punkt[1] <= F.y1 && <g className="qz-pop"><circle cx={px(punkt[0])} cy={py(punkt[1])} r={8} className="bk-punkt" /></g>}
      {passt && [-2, 1, 4].map((x) => { const y = wertKette(meine, x); return !Number.isNaN(y) && y > F.y0 && y < F.y1 ? <Wolke key={x} x={px(x)} y={py(y)} farbe="var(--star)" /> : null; })}
    </svg>
  );
}

function Parameterbaustein({ art, werte, aus, onAnhaengen, voll }: { art: "plus" | "mal"; werte: number[]; aus: boolean; voll: boolean; onAnhaengen: (b: Baustein) => void }) {
  const [i, setI] = useState(art === "plus" ? werte.indexOf(1) : werte.indexOf(2));
  const wert = werte[i];
  const b: Baustein = art === "plus" ? { art: "plus", c: wert } : { art: "mal", a: wert };
  return (
    <div className={`bk-param bk-${art}`}>
      <button type="button" className="button bk-knopf" disabled={aus || i === 0} aria-label="Zahl kleiner" onClick={() => setI(i - 1)}><Minus size={20} aria-hidden="true" /></button>
      <button type="button" className="button bk-anhaengen" disabled={aus || voll} onClick={() => onAnhaengen(b)} aria-label={`Baustein ${bausteinText(b)} anhängen`}>
        {art === "plus" ? <>x ↦ x {wert < 0 ? "−" : "+"} {zahlText(Math.abs(wert))}</> : <>x ↦ {zahlText(wert)} · x</>}
      </button>
      <button type="button" className="button bk-knopf" disabled={aus || i === werte.length - 1} aria-label="Zahl größer" onClick={() => setI(i + 1)}><Plus size={20} aria-hidden="true" /></button>
    </div>
  );
}

const SCHRITT_MS = 550, ZEICHNEN_MS = 900;
const runde1 = (v: number) => zahlText(Math.round(v * 100) / 100);

/** Probestelle für das Förderband: alle Zwischenwerte definiert und nicht riesig */
function probeX(k: Kette): number {
  for (const x of [1, 2, 0, 3, -1, -2, 4, 5, -3]) {
    let v = x, gut = true;
    for (const b of k) { v = schritt(b, v); if (!Number.isFinite(v) || Math.abs(v) > 200) { gut = false; break; } }
    if (gut) return x;
  }
  return 1;
}

/** Förderband: x läuft durch die Maschinen; `stufe` = wie viele schon durchlaufen sind (null = Band steht) */
function Band({ kette, voll, x, stufe }: { kette: Kette; voll: boolean; x: number; stufe: number | null }) {
  const werte = kette.reduce<number[]>((a, b) => [...a, schritt(b, a[a.length - 1])], [x]);
  return (
    <div className={"bk-band" + (stufe != null && stufe < kette.length ? " laeuft" : "")} aria-label="Deine Kette">
      <span className="bk-eingang"><b>x</b>{stufe != null && <span className="bk-ball">{runde1(x)}</span>}</span>
      {kette.map((b, i) => (
        <span key={i} className={`bk-maschine bk-${b.art}` + (stufe != null && stufe > i ? " an" : "")}>
          <b>{bausteinText(b)}</b>
          {stufe != null && stufe > i && <span className="bk-ball qz-pop">{Number.isNaN(werte[i + 1]) ? "geht nicht" : runde1(werte[i + 1])}</span>}
        </span>
      ))}
      {!voll && <span className="bk-leer" aria-hidden="true">…</span>}
    </div>
  );
}

function Werkbank({ runde, r }: { runde: BaukastenRunde; r: Runden }) {
  const [kette, setKette] = useState<Kette>([]);
  const [gezeigt, setGezeigt] = useState<Kette | null>(null);
  const [zeigen, setZeigen] = useState(runde.stufe === 2 ? 5 : 3);
  /** laufende oder letzte Wertung */
  const [probe, setProbe] = useState<{ x: number; ok: boolean; fertig: boolean; n: number } | null>(null);
  const [versuche, setVersuche] = useState(0);
  const [geschaut, setGeschaut] = useState(false);
  const lauf = useLauf();
  const ohneLive = runde.stufe >= 2;
  const gewonnen = !!probe?.ok && probe.fertig;
  const aus = r.wartet || r.vorbei || lauf.laeuft || gewonnen;
  const voll = kette.length >= runde.limit;
  const aendern = (k: Kette) => { setProbe(null); lauf.stopp(); setKette(k); };
  const anhaengen = (b: Baustein) => { if (!aus && !voll) aendern([...kette, b]); };
  const pruefen = () => {
    if (aus) return;
    if (kette.length === 0) { r.info("Hänge zuerst eine Maschine an."); return; }
    const ok = gleicheFunktion(runde.geheim, kette);
    const x = probeX(kette), n = kette.length;
    setProbe({ x, ok, fertig: false, n });
    setGezeigt(kette); // nach jeder Wertung sieht man, was man gebaut hat
    setVersuche((v) => v + 1);
    r.info(`Das Band läuft mit x = ${runde1(x)}.`);
    klang("plopp");
    lauf.start(n * SCHRITT_MS + ZEICHNEN_MS, () => {
      setProbe({ x, ok, fertig: true, n });
      if (ok) r.richtig(`Der Graph passt. $${kettenTex(kette)}$`);
      else r.falsch(baukastenHinweis(runde.geheim, kette));
    });
  };
  const ms = probe ? (probe.fertig ? probe.n * SCHRITT_MS + ZEICHNEN_MS : lauf.t * (probe.n * SCHRITT_MS + ZEICHNEN_MS)) : 0;
  const stufe = probe ? Math.min(probe.n, Math.floor(ms / SCHRITT_MS)) : null;
  const zeichne = probe && !probe.fertig ? klemme((ms - probe.n * SCHRITT_MS) / ZEICHNEN_MS) : 1;
  const punkt: [number, number] | null = probe && stufe === probe.n ? [probe.x, wertKette(kette, probe.x)] : null;
  const sterne = versuche <= 1 && !geschaut ? 3 : versuche <= 2 ? 2 : 1;
  return (
    <>
      <Auftrag
        angaben={ohneLive ? "Dein Graph erscheint erst, wenn das Band läuft oder bei „Graph zeigen“." : undefined}
        kennzahl={gewonnen ? <Sterne n={sterne} /> : <>Maschinen: <strong>{kette.length}</strong> (höchstens {runde.limit})</>}
      >
        Baue eine Maschinenstraße, deren Graph auf dem gestrichelten Ziel liegt.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <div className="bk-plot sm-brett"><Plot ziel={runde.geheim} meine={ohneLive ? (gezeigt ?? []) : kette} veraltet={ohneLive && gezeigt !== null && gezeigt !== kette} zeichne={zeichne} punkt={punkt} passt={gewonnen} zwischen={!!probe?.fertig} /></div>
        <div className="qz-seite">
          <Band kette={kette} voll={voll} x={probe?.x ?? 1} stufe={stufe} />
          <div className="bk-term" aria-live="polite">{kette.length > 0 ? <RichText text={`$${kettenTex(kette)}$`} /> : <span className="muted">f(x) = x</span>}</div>
          <div className="bk-palette">
            <Parameterbaustein art="plus" werte={PLUS_WERTE} aus={aus} voll={voll} onAnhaengen={anhaengen} />
            <Parameterbaustein art="mal" werte={MAL_WERTE} aus={aus} voll={voll} onAnhaengen={anhaengen} />
            <div className="bk-fest">
              <button type="button" className="button bk-baustein bk-exp" disabled={aus || voll} onClick={() => anhaengen({ art: "exp" })}><span>x ↦ e<sup>x</sup></span></button>
              <button type="button" className="button bk-baustein bk-ln" disabled={aus || voll} onClick={() => anhaengen({ art: "ln" })}>x ↦ ln(x)</button>
              <button type="button" className="button bk-baustein bk-quad" disabled={aus || voll} onClick={() => anhaengen({ art: "quad" })}>x ↦ x²</button>
              <button type="button" className="button bk-baustein bk-neg" disabled={aus || voll} onClick={() => anhaengen({ art: "neg" })}>x ↦ −x</button>
            </div>
          </div>
          <Knopfleiste>
            <button type="button" className="button" disabled={aus || kette.length === 0} onClick={() => aendern(kette.slice(0, -1))}><Undo2 size={18} aria-hidden="true" /> Zurück</button>
            <button type="button" className="button" disabled={aus || kette.length === 0} onClick={() => aendern([])}><Trash2 size={18} aria-hidden="true" /> Leeren</button>
            {ohneLive && <button type="button" className="button" disabled={aus || zeigen === 0 || kette.length === 0} onClick={() => { setGezeigt(kette); setGeschaut(true); setZeigen((z) => z - 1); }}>Graph zeigen ({zeigen})</button>}
            <button type="button" className="button primary" disabled={aus} onClick={pruefen}><Play size={18} aria-hidden="true" /> Band starten</button>
          </Knopfleiste>
        </div>
      </div>
    </>
  );
}

export function Funktionsbaukasten({ stufe, onFertig }: SoloProps) {
  const cfg = BAUKASTEN_STUFEN[stufe];
  const runden = useMemo(() => baukastenRunden(stufe, zufall()), [stufe]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 2600 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="qz bk">
      <RundenKopf r={r} />
      <Werkbank key={r.runde} runde={runde} r={r} />
    </div>
  );
}
