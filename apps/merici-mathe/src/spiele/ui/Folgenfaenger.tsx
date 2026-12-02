// Spiel „Folgenfänger“ (Kl. 10, Kap. 7): Grenzwert-Linie und Band um eine Folge legen. Logik: ../folgenfaenger.ts.
// Die Punkte im Band leuchten, die App meldet, ab welchem n alle drin sind. Ziel: alle Glieder ab n = 20 im Band.
import { useMemo, useRef, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import {
  ANZAHL, EPS_WAHL, FF_FEHLER, FF_RUNDEN, N0, befund, folgenHinweis, folgenRunden, keinBandUrteil, pruefeBand, pruefeN, zahlText,
  type FolgenRunde,
} from "../folgenfaenger";
import "./folgenfaenger.css";

export function Folgenfaenger({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: FF_RUNDEN, fehler: FF_FEHLER, onFertig, pause: 3200 });
  const runden = useMemo(() => folgenRunden(stufe), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="fz">
      <RundenKopf r={r} />
      <RundeAnsicht key={r.runde} runde={runde} r={r} />
    </div>
  );
}


function RundeAnsicht({ runde, r }: { runde: FolgenRunde; r: Runden }) {
  const werte = useMemo(() => Array.from({ length: ANZAHL }, (_, i) => runde.folge.f(i + 1)), [runde]);
  const lo = Math.min(...werte), hi = Math.max(...werte);
  // Start nahe der Mitte der letzten Glieder, aber auf 0,1 gerundet und nie genau auf dem Grenzwert
  const letzte = werte.slice(-10);
  let start = Math.round((letzte.reduce((a, b) => a + b, 0) / letzte.length + 0.15) * 10) / 10;
  if (runde.folge.grenz != null && Math.abs(start - runde.folge.grenz) < 0.05) start += 0.3;
  const [g, setG] = useState(start);
  const [eps, setEps] = useState(runde.epsFest ?? 0.5);
  const [nText, setNText] = useState("");
  const gesperrt = r.wartet || r.vorbei;
  const b = useMemo(() => befund(runde.folge, g, eps), [runde, g, eps]);
  const gMin = Math.floor(lo - 1), gMax = Math.ceil(hi + 1);
  const setzeG = (x: number) => setG(Math.round(Math.min(gMax, Math.max(gMin, x)) * 100) / 100);
  const schiebe = (d: number) => setzeG(g + d);

  const pruefen = () => {
    if (gesperrt) return;
    if (runde.stufe === 2) {
      const u = pruefeN(runde, g, leseZahl(nText));
      if (u.ok) r.richtig(u.text); else if (u.gewertet === false) r.info(u.text); else r.falsch(u.text);
      return;
    }
    const u = pruefeBand(runde, g, eps);
    if (u.ok) r.richtig(`Richtig! Alle Glieder ab n = ${N0} liegen im Band.`);
    else r.falsch(folgenHinweis(runde, g, eps, u));
  };
  const keinBand = () => {
    if (gesperrt) return;
    const u = keinBandUrteil(runde);
    if (u.ok) r.richtig(u.text); else r.falsch(u.text);
  };

  const satz = runde.stufe === 1
    ? `Lege die Linie auf den Grenzwert, das Band fängt ab n = ${N0} alle Glieder ein.`
    : runde.stufe === 2
      ? `Lege die Linie auf den Grenzwert: Ab welchem n liegen alle Glieder im Band?`
      : `Fange alle Glieder ab n = ${N0} mit einem Band von höchstens ±${zahlText(runde.epsMax)} ein.`;
  const befundText = runde.stufe !== 1 ? null
    : b.ab == null ? "Im Band: nicht alle Glieder"
      : b.ab === 1 ? "Im Band: alle Glieder" : `Im Band: alle ab n = ${b.ab}`;

  return (
    <>
      <Auftrag
        angaben={<>Folge <RichText text={`$a_n = ${runde.folge.tex}$`} /></>}
        kennzahl={befundText && <span aria-live="polite">{befundText}</span>}
      >{satz}</Auftrag>
      <Rueckmeldung r={r} />
      <Diagramm werte={werte} g={g} eps={eps} drin={b.drin} onG={gesperrt ? undefined : setzeG} />
      <div className="fz-regler">
        <div className="fz-g">
          <span className="fz-name">Linie y = g</span>
          <strong className="fz-wert">g = {zahlText(g, 2)}</strong>
          <input type="range" className="fz-schieber" min={gMin} max={gMax} step={0.01} value={g} disabled={gesperrt} aria-label="Höhe der Linie g" onChange={(e) => setzeG(Number(e.target.value))} />
          <div className="fz-knoepfe" role="group" aria-label="Linie verschieben">
            {[[-1, "−1"], [-0.1, "−0,1"], [-0.01, "−0,01"], [0.01, "+0,01"], [0.1, "+0,1"], [1, "+1"]].map(([d, t]) => (
              <button key={String(d)} type="button" className="button secondary sm-knopf" disabled={gesperrt} onClick={() => schiebe(d as number)} aria-label={`g um ${t} ändern`}>{t}</button>
            ))}
          </div>
        </div>
        {runde.stufe === 3 && (
          <div className="fz-e">
            <span className="fz-name">Band ±ε</span>
            <div className="fz-knoepfe" role="radiogroup" aria-label="Breite des Bandes">
              {EPS_WAHL.map((e) => (
                <button key={e} type="button" role="radio" aria-checked={eps === e} className={"button sm-knopf " + (eps === e ? "primary" : "secondary")} disabled={gesperrt} onClick={() => setEps(e)}>{zahlText(e)}</button>
              ))}
            </div>
          </div>
        )}
        {runde.stufe === 1 && <div className="fz-e"><span className="fz-name">Band</span><strong className="fz-wert">±{zahlText(runde.epsFest ?? 0)}</strong></div>}
        {runde.stufe === 2 && (
          <div className="fz-e">
            <span className="fz-name">Band ±{zahlText(runde.epsFest ?? 0)}</span>
            <label className="fz-n">Ab n = <input inputMode="numeric" value={nText} disabled={gesperrt} onChange={(e) => setNText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") pruefen(); }} aria-label="Kleinstes n, ab dem alle Glieder im Band liegen" /></label>
          </div>
        )}
      </div>
      <Knopfleiste>
        {runde.stufe === 3 && <button type="button" className="button" disabled={gesperrt} onClick={keinBand}>Kein schmales Band passt</button>}
        <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}>{runde.stufe === 2 ? "n prüfen" : "Band prüfen"}</button>
      </Knopfleiste>
    </>
  );
}

const B = 640, H = 290, RL = 50, RR = 14, RO = 14, RU = 30;

function Diagramm({ werte, g, eps, drin, onG }: { werte: number[]; g: number; eps: number; drin: boolean[]; onG?: (g: number) => void }) {
  const lo = Math.min(...werte, g - eps) , hi = Math.max(...werte, g + eps);
  const pad = (hi - lo) * 0.08 || 0.5;
  const y0 = lo - pad, y1 = hi + pad;
  const px = (n: number) => RL + ((n - 1) / (ANZAHL - 1)) * (B - RL - RR);
  const py = (y: number) => RO + (1 - (y - y0) / (y1 - y0)) * (H - RO - RU);
  const span = y1 - y0;
  const stufe = span > 12 ? 2 : span > 5 ? 1 : span > 2.5 ? 0.5 : span > 1 ? 0.25 : 0.1;
  const ticks: number[] = [];
  for (let y = Math.ceil(y0 / stufe) * stufe; y <= y1; y += stufe) ticks.push(Math.round(y * 100) / 100);
  const druck = useRef<[number, number] | null>(null);
  const bandOben = Math.max(RO, py(g + eps)), bandUnten = Math.min(H - RU, py(g - eps));
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="fz-svg" role="img" onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={onG ? (e) => {
      const d = druck.current; druck.current = null;
      if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return;
      const box = e.currentTarget.getBoundingClientRect();
      const y = ((e.clientY - box.top) / box.height) * H;
      onG(Math.round((y1 - ((y - RO) / (H - RO - RU)) * (y1 - y0)) * 20) / 20);
    } : undefined} aria-label={`Punkte der Folge für n von 1 bis ${ANZAHL} mit Band von ${zahlText(g - eps)} bis ${zahlText(g + eps)}`}>
      <rect x={RL} y={RO} width={B - RL - RR} height={H - RO - RU} className="feld" />
      {ticks.map((y) => (<g key={y}><line x1={RL} x2={B - RR} y1={py(y)} y2={py(y)} className="gitter" /><text x={RL - 7} y={py(y) + 5} textAnchor="end" className="tick">{zahlText(y, 2)}</text></g>))}
      {[1, 10, 20, 30, 40].map((n) => <text key={n} x={px(n)} y={H - 10} textAnchor="middle" className="tick">{n}</text>)}
      <text x={B - RR} y={H - 10} textAnchor="end" className="tick">n</text>
      {bandUnten > bandOben && <rect x={RL} y={bandOben} width={B - RL - RR} height={bandUnten - bandOben} className="band" />}
      {py(g) >= RO && py(g) <= H - RU && <line x1={RL} x2={B - RR} y1={py(g)} y2={py(g)} className="grenze" />}
      <line x1={px(N0)} x2={px(N0)} y1={RO} y2={H - RU} className="ab20" />
      <text x={px(N0) + 5} y={RO + 13} className="beschr">ab n = {N0}</text>
      {werte.map((w, i) => (
        <circle key={i} cx={px(i + 1)} cy={py(w)} className={"punkt " + (drin[i] ? "drin" : "draussen")} r={drin[i] ? 5 : 6} />
      ))}
    </svg>
  );
}
