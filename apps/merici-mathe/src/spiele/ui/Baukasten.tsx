// Spiel „Funktionsbaukasten“ (Q Kapitel 2): Bausteinkette bauen, Live-Graph gegen den Zielgraphen. Logik: ../baukasten.ts.
import { useMemo, useState } from "react";
import { Minus, Plus, Trash2, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import {
  BAUKASTEN_STUFEN, FENSTER, MAL_WERTE, PLUS_WERTE, baukastenHinweis, baukastenRunden, bausteinText, gleicheFunktion, kettenTex, wertKette, zahlText,
  type BaukastenRunde, type Baustein, type Kette,
} from "../baukasten";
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

function Plot({ ziel, meine, veraltet }: { ziel: Kette; meine: Kette; veraltet?: boolean }) {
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
        <path d={bahn(ziel, px, py)} className="bk-ziel" />
        {meine.length > 0 && <path d={bahn(meine, px, py)} className={"bk-meine" + (veraltet ? " alt" : "")} />}
      </g>
    </svg>
  );
}

function Parameterbaustein({ art, werte, aus, onAnhaengen, voll }: { art: "plus" | "mal"; werte: number[]; aus: boolean; voll: boolean; onAnhaengen: (b: Baustein) => void }) {
  const [i, setI] = useState(art === "plus" ? werte.indexOf(1) : werte.indexOf(2));
  const wert = werte[i];
  const b: Baustein = art === "plus" ? { art: "plus", c: wert } : { art: "mal", a: wert };
  return (
    <div className="bk-param">
      <button type="button" className="button bk-knopf" disabled={aus || i === 0} aria-label="Zahl kleiner" onClick={() => setI(i - 1)}><Minus size={20} aria-hidden="true" /></button>
      <button type="button" className="button primary bk-anhaengen" disabled={aus || voll} onClick={() => onAnhaengen(b)} aria-label={`Baustein ${bausteinText(b)} anhängen`}>
        {art === "plus" ? <>x ↦ x {wert < 0 ? "−" : "+"} {zahlText(Math.abs(wert))}</> : <>x ↦ {zahlText(wert)} · x</>}
      </button>
      <button type="button" className="button bk-knopf" disabled={aus || i === werte.length - 1} aria-label="Zahl größer" onClick={() => setI(i + 1)}><Plus size={20} aria-hidden="true" /></button>
    </div>
  );
}

function Werkbank({ runde, r }: { runde: BaukastenRunde; r: Runden }) {
  const [kette, setKette] = useState<Kette>([]);
  const [gezeigt, setGezeigt] = useState<Kette | null>(null);
  const [zeigen, setZeigen] = useState(runde.stufe === 2 ? 5 : 3);
  const ohneLive = runde.stufe >= 2;
  const aus = r.wartet || r.vorbei;
  const voll = kette.length >= runde.limit;
  const anhaengen = (b: Baustein) => { if (!aus && !voll) setKette((k) => [...k, b]); };
  const pruefen = () => {
    if (aus) return;
    if (kette.length === 0) { r.info("Hänge zuerst einen Baustein an."); return; }
    setGezeigt(kette); // nach jeder Wertung sieht man, was man gebaut hat
    if (gleicheFunktion(runde.geheim, kette)) { r.richtig(`Der Graph passt. $${kettenTex(kette)}$`); return; }
    r.falsch(baukastenHinweis(runde.geheim, kette));
  };
  return (
    <>
      <Auftrag
        angaben={ohneLive ? "Dein Graph erscheint nur bei „Graph zeigen“ und nach „Passt?“." : undefined}
        kennzahl={<>Bausteine: <strong>{kette.length}</strong> (höchstens {runde.limit})</>}
      >
        Lege deinen Graphen auf den gestrichelten Zielgraphen.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="bk-bereich">
        <div className="bk-plot sm-brett"><Plot ziel={runde.geheim} meine={ohneLive ? (gezeigt ?? []) : kette} veraltet={ohneLive && gezeigt !== null && gezeigt !== kette} /></div>
        <div className="bk-steuer">
          <div className="bk-kette" aria-label="Deine Kette">
            <span className="bk-x">x</span>
            {kette.map((b, i) => <span key={i} className="bk-chip"><span aria-hidden="true">→</span> {bausteinText(b)}</span>)}
            {!voll && <span className="bk-leer" aria-hidden="true">→ …</span>}
          </div>
          <div className="bk-term" aria-live="polite">{kette.length > 0 ? <RichText text={`$${kettenTex(kette)}$`} /> : <span className="muted">f(x) = x</span>}</div>
          <div className="bk-palette">
            <Parameterbaustein art="plus" werte={PLUS_WERTE} aus={aus} voll={voll} onAnhaengen={anhaengen} />
            <Parameterbaustein art="mal" werte={MAL_WERTE} aus={aus} voll={voll} onAnhaengen={anhaengen} />
            <div className="bk-fest">
              <button type="button" className="button bk-baustein" disabled={aus || voll} onClick={() => anhaengen({ art: "exp" })}>x ↦ e<sup>x</sup></button>
              <button type="button" className="button bk-baustein" disabled={aus || voll} onClick={() => anhaengen({ art: "ln" })}>x ↦ ln(x)</button>
              <button type="button" className="button bk-baustein" disabled={aus || voll} onClick={() => anhaengen({ art: "quad" })}>x ↦ x²</button>
              <button type="button" className="button bk-baustein" disabled={aus || voll} onClick={() => anhaengen({ art: "neg" })}>x ↦ −x</button>
            </div>
          </div>
        </div>
      </div>
      <Knopfleiste>
        <button type="button" className="button" disabled={aus || kette.length === 0} onClick={() => setKette((k) => k.slice(0, -1))}><Undo2 size={18} aria-hidden="true" /> Zurück</button>
        <button type="button" className="button" disabled={aus || kette.length === 0} onClick={() => setKette([])}><Trash2 size={18} aria-hidden="true" /> Leeren</button>
        {ohneLive && <button type="button" className="button" disabled={aus || zeigen === 0 || kette.length === 0} onClick={() => { setGezeigt(kette); setZeigen((z) => z - 1); }}>Graph zeigen ({zeigen} übrig)</button>}
        <button type="button" className="button primary" disabled={aus} onClick={pruefen}>Passt?</button>
      </Knopfleiste>
    </>
  );
}

export function Funktionsbaukasten({ stufe, onFertig }: SoloProps) {
  const cfg = BAUKASTEN_STUFEN[stufe];
  const runden = useMemo(() => baukastenRunden(stufe, zufall()), [stufe]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 2200 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="bk">
      <RundenKopf r={r} />
      <Werkbank key={r.runde} runde={runde} r={r} />
    </div>
  );
}
