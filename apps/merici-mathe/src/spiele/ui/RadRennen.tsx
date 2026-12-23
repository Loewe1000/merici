// Spiel „Rad-Rennen“ (Kl. 10, Kap. 4): Radius oder Umdrehungen so bestimmen, dass das Rad genau am Ziel stehen bleibt.
// Logik: ../radrennen.ts. Das Rad rollt nach dem Abgeben als Animation; Bild und Drehwinkel entsprechen der echten Rechnung.
import { useEffect, useMemo, useRef, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { RAD_FEHLER, RAD_RUNDEN, radEingabeFehler, radErgebnis, radHinweis, radRunde, type RadErgebnis, type RadRunde } from "../radrennen";
import "./radrennen.css";

const DAUER = 2600;

export function RadRennen({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: RAD_RUNDEN, fehler: RAD_FEHLER, onFertig, pause: 3800 });
  const runde = useMemo(() => radRunde(stufe), [stufe, r.runde]);
  return (
    <div className="rr">
      <RundenKopf r={r} />
      <RundeAnsicht key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function aufgabe(q: RadRunde): { satz: string; angaben: string } {
  if (q.stufe === 1) return { satz: "Wie oft muss sich das Rad drehen, um genau am Ziel zu stehen?", angaben: `Radius ${zahl(q.r ?? 0)} cm, Strecke ${zahl(q.s, 2)} m.` };
  if (q.stufe === 2) return { satz: "Wie groß ist der Radius des Rades?", angaben: `Das Rad dreht sich genau ${q.n}-mal und rollt dabei ${zahl(q.s, 2)} m weit.` };
  return {
    satz: "Beide Räder sitzen auf einer Achse und kommen gleichzeitig an. Wie groß muss der Radius des kleinen Rades sein?",
    angaben: `Großes Rad: Radius ${zahl(q.r1 ?? 0)} cm, Bahn 1 ${zahl(q.s, 2)} m. Kleines Rad: Bahn 2 ${zahl(q.s2 ?? 0, 2)} m.`,
  };
}

function RundeAnsicht({ runde, r }: { runde: RadRunde; r: Runden }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"bereit" | "rollt">("bereit");
  const [ergebnis, setErgebnis] = useState<{ e: RadErgebnis; eingabe: number } | null>(null);
  const [t, setT] = useState(0);
  const gesperrt = r.wartet || r.vorbei || phase === "rollt";
  const raf = useRef(0);
  const zeitnehmer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { cancelAnimationFrame(raf.current); if (zeitnehmer.current) clearTimeout(zeitnehmer.current); }, []);

  const abgeben = () => {
    if (gesperrt) return;
    const wert = leseZahl(text);
    const fehler = radEingabeFehler(runde, wert);
    if (fehler || wert == null) { r.info(fehler ?? ""); return; }
    const e = radErgebnis(runde, wert);
    setErgebnis({ e, eingabe: wert });
    setPhase("rollt");
    setT(0);
    const start = performance.now();
    const schritt = (jetzt: number) => {
      const x = Math.min(1, (jetzt - start) / DAUER);
      setT(1 - (1 - x) * (1 - x));
      if (x < 1) raf.current = requestAnimationFrame(schritt);
    };
    raf.current = requestAnimationFrame(schritt);
    zeitnehmer.current = setTimeout(() => {
      setPhase("bereit");
      if (e.ok) r.richtig(`Genau! Dein Rad bleibt bei ${zahl(e.strecke, 2)} m stehen. Das Ziel liegt bei ${zahl(e.ziel, 2)} m.`);
      else r.falsch(radHinweis(runde, e));
    }, DAUER + 150);
  };

  const einheit = runde.gesucht === "umdrehungen" ? "Umdrehungen" : "Radius in cm";
  return (
    <>
      <Auftrag angaben={aufgabe(runde).angaben}>{aufgabe(runde).satz}</Auftrag>
      <Rueckmeldung r={r} />
      <Bahn runde={runde} ergebnis={ergebnis} t={phase === "rollt" ? t : ergebnis ? 1 : 0} laeuft={phase === "rollt"} />
      <div className="sm-eingabe">
        <label>{einheit}
          <input inputMode="decimal" value={text} disabled={gesperrt} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} aria-label={einheit} />
        </label>
      </div>
      <Knopfleiste>
        <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Losrollen</button>
      </Knopfleiste>
    </>
  );
}

const W = 640, X0 = 36, X1 = 604;
const R_ANZEIGE = 20;

function schritte(extent: number): number {
  for (const s of [0.5, 1, 2, 5, 10, 20]) if (extent / s <= 9) return s;
  return 50;
}

function Bahn({ runde, ergebnis, t, laeuft }: { runde: RadRunde; ergebnis: { e: RadErgebnis; eingabe: number } | null; t: number; laeuft: boolean }) {
  const zwei = runde.stufe === 3;
  const spuren = zwei ? 2 : 1;
  const ziele = zwei ? [runde.s, runde.s2 ?? 0] : [runde.s];
  const wege = ergebnis ? (zwei ? [runde.s, ergebnis.e.strecke] : [ergebnis.e.strecke]) : ziele.map(() => 0);
  // eine gemeinsame Skala für alle Bahnen (sonst sähen verschieden lange Strecken gleich aus): bis zum weitesten Ziel plus
  // Reserve, oder bis dahin, wo das Rad des Kindes stehen bleibt
  const weitestes = Math.max(...ziele);
  const gerollt = ergebnis ? ergebnis.e.strecke : 0;
  const ext = Math.max(weitestes * 1.18, gerollt <= weitestes * 2 ? gerollt * 1.04 : 0);
  const sx = (m: number) => X0 + (m / ext) * (X1 - X0);
  const hoeheSpur = 108;
  const rRad = (i: number): number => {
    if (runde.stufe === 1) return (runde.r ?? 1) / 100;
    if (runde.stufe === 2) return (ergebnis?.eingabe ?? runde.loesung) / 100;
    return i === 0 ? (runde.r1 ?? 1) / 100 : (ergebnis?.eingabe ?? runde.loesung) / 100;
  };
  // Stufe 3: das kleine Rad ist schon vor dem Losrollen kleiner (noch nicht maßstäblich, sonst könnte man messen)
  const rA = (i: number): number => {
    if (!zwei) return R_ANZEIGE;
    if (i === 0) return R_ANZEIGE;
    return ergebnis ? Math.min(24, Math.max(6, R_ANZEIGE * (rRad(1) / rRad(0)))) : 13;
  };
  return (
    <svg viewBox={`0 0 ${W} ${spuren * hoeheSpur + 14}`} className="rr-svg" role="img" aria-label={`Rollbahn mit Zielmarke bei ${ziele.map((z) => zahl(z, 2) + " m").join(" und ")}`}>
      {ziele.map((z, i) => {
        const y0 = 8 + i * hoeheSpur;
        const cy = y0 + 40;
        const grund = cy + 20;
        const weg = (wege[i] ?? 0) * t;
        const winkel = ergebnis ? (weg / rRad(i)) * (180 / Math.PI) : 0;
        const st = schritte(ext);
        const ticks: number[] = [];
        for (let m = 0; m <= ext + 1e-9; m += st) ticks.push(m);
        const uebers = ergebnis && wege[i] > ext;
        const px = sx(Math.min(weg, ext));
        return (
          <g key={i}>
            <line x1={X0} x2={X1} y1={grund} y2={grund} className="boden" />
            {ticks.map((m) => (<g key={m}><line x1={sx(m)} x2={sx(m)} y1={grund} y2={grund + 6} className="strich" /><text x={sx(m)} y={grund + 19} textAnchor="middle" className="tick">{zahl(m)}</text></g>))}
            <text x={W - 4} y={grund + 19} textAnchor="end" className="tick">m</text>
            {zwei && <text x={X0} y={y0 + 10} className="spur">Bahn {i + 1}</text>}
            <line x1={sx(z)} x2={sx(z)} y1={y0 + 12} y2={grund} className="ziel" />
            <path d={`M${sx(z)} ${y0 + 12} l22 7 l-22 7 z`} className="fahne" />
            <text x={sx(z) + 6} y={y0 + 10} className="zieltext">Ziel {zahl(z, 2)} m</text>
            {ergebnis && !laeuft && !uebers && i === spuren - 1 && (
              <line x1={px} x2={px} y1={y0 + 30} y2={grund} className="stopp" />
            )}
            <g transform={`translate(${px} ${grund - rA(i)}) rotate(${winkel})`} className="rad">
              <circle r={rA(i)} className="reifen" />
              {zwei && i === 1 && !ergebnis && <text y={5} textAnchor="middle" className="spur">?</text>}
              {[0, 45, 90, 135].map((a) => <line key={a} x1={0} x2={0} y1={-rA(i)} y2={rA(i)} transform={`rotate(${a})`} className="speiche" />)}
              <circle r={3} className="nabe" />
              <circle cy={-rA(i) + 5} r={3.5} className="marke" />
            </g>
            {uebers && !laeuft && <text x={X1 - 4} y={grund + 36} textAnchor="end" className="zieltext">… das Rad rollt über die Bahn hinaus</text>}
          </g>
        );
      })}
    </svg>
  );
}
