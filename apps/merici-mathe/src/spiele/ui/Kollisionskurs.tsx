// Spiel „Kollisionskurs“ (Q Kapitel 5): Zwei Drohnen auf Geraden im Raum. Das Kind stellt einen Wert ein (a, Startverschiebung k oder
// Tempo k) und startet den Flug; die App prüft Schnittpunkt der Wege bzw. Treffen zur selben Zeit. Logik: ../kollision.ts.
// Zwei Ansichten (Draufsicht x-y, Seitenansicht x-z), Zeitleiste und Flug-Animation. Kein Ziehen nötig, Knöpfe mindestens 44 px.
import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Play, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import { KOLLISION_STUFEN, drohne2, geschafft, kollisionHinweis, kollisionsRunde, ort, schnittText, vecText, zahlT, type KollisionsRunde, type Vec } from "../kollision";
import "./kollision.css";

const tex = (n: number) => zahlT(n).replace(",", "{,}");
const spalte = (v: Vec) => `\\begin{pmatrix}${v.map(tex).join("\\\\")}\\end{pmatrix}`;

const SW = 330, SH = 290, SR = { l: 30, r: 10, t: 10, b: 24 };

interface Ansicht { name: string; h: string; v: string; proj: (p: Vec) => [number, number] }
const ANSICHTEN: Ansicht[] = [
  { name: "Draufsicht", h: "x", v: "y", proj: (p) => [p[0], p[1]] },
  { name: "Seitenansicht", h: "x", v: "z", proj: (p) => [p[0], p[2]] },
];

function Feld({ runde, ansicht, wert, tau, zeigeS }: { runde: KollisionsRunde; ansicht: Ansicht; wert: number; tau: number; zeigeS: boolean }) {
  const lo = drohne2(runde, runde.loesung);
  const cur = drohne2(runde, wert);
  // Fenster aus der Lösungskonstellation (stabil beim Einstellen)
  const pts: [number, number][] = [
    ansicht.proj(ort(runde.A, runde.u, 0)), ansicht.proj(ort(runde.A, runde.u, runde.T)),
    ansicht.proj(ort(lo.B, lo.w, 0)), ansicht.proj(ort(lo.B, lo.w, runde.T)), ansicht.proj(runde.S)
  ];
  let x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
  let y0 = Math.min(0, ...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
  x0 = Math.floor(x0 - 1); x1 = Math.ceil(x1 + 1); y0 = ansicht.v === "z" ? 0 : Math.floor(y0 - 1); y1 = Math.ceil(y1 + 1);
  const spanX = x1 - x0, spanY = y1 - y0;
  const s = Math.min((SW - SR.l - SR.r) / spanX, (SH - SR.t - SR.b) / spanY);
  const ox = SR.l, oy = SH - SR.b;
  const px = (x: number) => ox + (x - x0) * s;
  const py = (y: number) => oy - (y - y0) * s;
  const schritt = Math.max(1, Math.ceil(Math.max(spanX, spanY) / 6));
  const ticksX: number[] = [], ticksY: number[] = [];
  for (let x = Math.ceil(x0 / schritt) * schritt; x <= x1; x += schritt) ticksX.push(x);
  for (let y = Math.ceil(y0 / schritt) * schritt; y <= y1; y += schritt) ticksY.push(y);
  const klipp = `kk-klipp-${ansicht.v}`;
  const linie = (A: Vec, w: Vec, von: number, bis: number) => {
    const a = ansicht.proj(ort(A, w, von)), b = ansicht.proj(ort(A, w, bis));
    return `M${px(a[0]).toFixed(1)},${py(a[1]).toFixed(1)}L${px(b[0]).toFixed(1)},${py(b[1]).toFixed(1)}`;
  };
  const d1 = ansicht.proj(ort(runde.A, runde.u, tau)), d2 = ansicht.proj(ort(cur.B, cur.w, tau));
  const st1 = ansicht.proj(runde.A), st2 = ansicht.proj(cur.B);
  const sp = ansicht.proj(runde.S);
  return (
    <figure className="kk-fig">
      <figcaption>{ansicht.name} ({ansicht.h} und {ansicht.v})</figcaption>
      <svg viewBox={`0 0 ${SW} ${SH}`} className="kk-svg" role="img" aria-label={`${ansicht.name} der beiden Flugbahnen`}>
        <defs><clipPath id={klipp}><rect x={SR.l} y={SR.t} width={SW - SR.l - SR.r} height={SH - SR.t - SR.b} /></clipPath></defs>
        <rect x={SR.l} y={SR.t} width={SW - SR.l - SR.r} height={SH - SR.t - SR.b} className="kk-feld" />
        {ticksX.map((x) => <g key={"x" + x}><line x1={px(x)} x2={px(x)} y1={SR.t} y2={SH - SR.b} className="kk-gitter" /><text x={px(x)} y={SH - SR.b + 15} textAnchor="middle" className="kk-tick">{zahlT(x)}</text></g>)}
        {ticksY.map((y) => <g key={"y" + y}><line x1={SR.l} x2={SW - SR.r} y1={py(y)} y2={py(y)} className="kk-gitter" /><text x={SR.l - 5} y={py(y) + 4} textAnchor="end" className="kk-tick">{zahlT(y)}</text></g>)}
        <g clipPath={`url(#${klipp})`}>
          <path d={linie(runde.A, runde.u, -30, 30)} className="kk-weg k1 lang" />
          <path d={linie(cur.B, cur.w, -30, 30)} className="kk-weg k2 lang" />
          <path d={linie(runde.A, runde.u, 0, runde.T)} className="kk-weg k1" />
          <path d={linie(cur.B, cur.w, 0, runde.T)} className="kk-weg k2" />
          <rect x={px(st1[0]) - 5} y={py(st1[1]) - 5} width={10} height={10} className="kk-start k1" />
          <rect x={px(st2[0]) - 5} y={py(st2[1]) - 5} width={10} height={10} className="kk-start k2" />
          {zeigeS && <polygon points={sternPunkte(px(sp[0]), py(sp[1]), 11)} className="kk-stern" />}
          <circle cx={px(d1[0])} cy={py(d1[1])} r={9} className="kk-drohne k1" />
          <circle cx={px(d2[0])} cy={py(d2[1])} r={9} className="kk-drohne k2" />
          <text x={px(d1[0])} y={py(d1[1]) + 4} textAnchor="middle" className="kk-nr">1</text>
          <text x={px(d2[0])} y={py(d2[1]) + 4} textAnchor="middle" className="kk-nr">2</text>
        </g>
      </svg>
    </figure>
  );
}

function sternPunkte(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const w = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + rr * Math.cos(w)).toFixed(1)},${(cy + rr * Math.sin(w)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function Flug({ runde, r }: { runde: KollisionsRunde; r: Runden }) {
  const [idx, setIdx] = useState(Math.max(0, runde.werte.indexOf(runde.start)));
  const [tau, setTau] = useState(0);
  const [fliegt, setFliegt] = useState(false);
  const [versuche, setVersuche] = useState(0);
  const [zeigeS, setZeigeS] = useState(runde.stufe === 2);
  const rafRef = useRef<number | null>(null);
  const aus = r.wartet || r.vorbei;
  const wert = runde.werte[idx];
  /** zuletzt geflogener Wert: nur diesen Flug darf man mit dem Zeit-Schieber nachsehen (sonst ließe sich jeder Wert gratis prüfen) */
  const [geflogen, setGeflogen] = useState<number | null>(null);

  useEffect(() => () => { if (rafRef.current != null) cancelAnimationFrame(rafRef.current); }, []);

  const animieren = (amEnde: () => void) => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    const dauer = 2400;
    const t0 = performance.now();
    setFliegt(true);
    const tick = (jetzt: number) => {
      const f = Math.min(1, (jetzt - t0) / dauer);
      setTau(f * runde.T);
      if (f < 1) rafRef.current = requestAnimationFrame(tick);
      else { rafRef.current = null; setFliegt(false); amEnde(); }
    };
    setTau(0);
    rafRef.current = requestAnimationFrame(tick);
  };

  const feuern = () => {
    if (aus || fliegt) return;
    setVersuche((v) => v + 1);
    r.info("Die Drohnen fliegen …");
    // gewertet wird erst, wenn der Flug zu Ende ist, sonst steht das Ergebnis vor dem Flug da
    animieren(() => {
      setGeflogen(wert);
      if (geschafft(runde, wert)) {
        setZeigeS(true);
        r.richtig(runde.stufe === 1 ? schnittText(runde, wert) : `Zusammenstoß in S${vecText(runde.S)} zur Zeit ${zahlT(runde.t0)}. Beide Drohnen sind zur selben Zeit am selben Ort.`);
      } else r.falsch(kollisionHinweis(runde, wert));
    });
  };

  const name = runde.stufe === 1 ? "a" : "k";
  const A = runde.A, u = runde.u;
  const g1 = `\\vec{x} = ${spalte(A)} + t \\cdot ${spalte(u)}`;
  const g2 =
    runde.stufe === 1 ? `\\vec{x} = ${spalte(runde.B0)} + s \\cdot \\begin{pmatrix}${tex(runde.v[0])}\\\\${tex(runde.v[1])}\\\\ a\\end{pmatrix}`
    : runde.stufe === 2 ? `\\vec{x} = ${spalte(runde.B0)} + k \\cdot ${spalte(runde.v)} + s \\cdot ${spalte(runde.v)}`
    : `\\vec{x} = ${spalte(runde.B0)} + s \\cdot k \\cdot ${spalte(runde.v)}`;

  return (
    <>
      <Auftrag
        angaben={runde.stufe === 1 ? "Die Draufsicht täuscht, die Höhe entscheidet. Die Seitenansicht erscheint nach dem Treffer." : runde.stufe === 2 ? "Beide Drohnen müssen zur selben Zeit ankommen." : "Die Wege schneiden sich, die Ankunftszeiten sind verschieden."}
        kennzahl={<span>Flüge: <strong>{versuche}</strong></span>}
      >
        {runde.stufe === 1 && "Wähle a so, dass sich die Wege der Drohnen schneiden."}
        {runde.stufe === 2 && <>Wähle k so, dass die Drohnen in S{vecText(runde.S)} zusammenstoßen.</>}
        {runde.stufe === 3 && "Wähle den Tempo-Faktor k so, dass die Drohnen zusammenstoßen."}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="kk-formeln" role="group" aria-label="Gleichungen der Drohnen"><strong>Drohne 1</strong><RichText text={`$${g1}$`} /><strong>Drohne 2</strong><RichText text={`$${g2}$`} /></div>
      <div className="kk-ansichten">
        {ANSICHTEN.filter((a) => runde.stufe !== 1 || a.v === "y" || zeigeS).map((a) => <Feld key={a.name} runde={runde} ansicht={a} wert={wert} tau={tau} zeigeS={zeigeS} />)}
      </div>
      <div className="kk-steuer">
        <div className="kk-wahl">
          <span className="kk-name">{name} =</span>
          <button type="button" className="button kk-knopf" disabled={aus || fliegt || idx === 0} aria-label={`${name} kleiner`} onClick={() => { setIdx(idx - 1); setTau(0); }}><Minus size={22} aria-hidden="true" /></button>
          <span className="kk-wert">{zahlT(wert)}</span>
          <button type="button" className="button kk-knopf" disabled={aus || fliegt || idx === runde.werte.length - 1} aria-label={`${name} größer`} onClick={() => { setIdx(idx + 1); setTau(0); }}><Plus size={22} aria-hidden="true" /></button>
        </div>
        <label className="kk-zeit">
          <span>Zeit: <strong>{zahlT(Math.round(tau * 10) / 10)}</strong></span>
          <input type="range" min={0} max={runde.T} step={0.1} value={tau} disabled={fliegt || geflogen !== wert} aria-label="Zeit der Flugbahn (nach dem Flug)"
            onChange={(e) => setTau(Number(e.target.value))} />
        </label>
      </div>
      <Knopfleiste>
        <button type="button" className="button primary" disabled={aus || fliegt} onClick={feuern}><Play size={18} aria-hidden="true" /> Flug starten</button>
      </Knopfleiste>
    </>
  );
}

export function Kollisionskurs({ stufe, onFertig }: SoloProps) {
  const cfg = KOLLISION_STUFEN[stufe];
  const runden = useMemo(() => {
    const rnd = zufall();
    return Array.from({ length: cfg.runden }, () => kollisionsRunde(stufe, rnd));
  }, [stufe, cfg.runden]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 3000 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="kk">
      <RundenKopf r={r} />
      <Flug key={r.runde} runde={runde} r={r} />
    </div>
  );
}
