// Tangenten-Jagd (Kl. 11 · Kap. 4), Oberfläche. Logik: ../tangenten-jagd.ts. Pro Runde drei Zielpunkte, nacheinander. Das Kind stellt die
// Steigung der Tangente mit −/+ (Schritt 0,5) oder im Zahlfeld ein und legt sie an. Stufe 1 zeigt Graph und Vorschau der Geraden,
// Stufe 2 nur den Term, Stufe 3 nur eine Wertetabelle. Nach der Runde erscheinen Graph und Tangenten.
import { useMemo, useState } from "react";
import { ArrowRight, Minus, Plus, Target } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import { FEHLER, RUNDEN, SCHRITT, STEIGUNG_MAX, baueRunden, f, tabellenX, termTex, urteil, type Stufe, type TRunde } from "../tangenten-jagd";
import "./tangenten-jagd.css";

const BREITE = 640;
const RAND = { l: 40, r: 16, t: 14, b: 30 };
const NAMEN = ["A", "B", "C"];

interface Gerade { i: number; m: number; art: "treffer" | "daneben" | "vorschau" }

function Plot({ runde, geraden, aktuell, zeigeGraph, zeigeZiele }: { runde: TRunde; geraden: Gerade[]; aktuell: number; zeigeGraph: boolean; zeigeZiele: boolean }) {
  const gleich = runde.modus === "graph";
  const pw = BREITE - RAND.l - RAND.r;
  const sx = pw / (runde.x1 - runde.x0);
  const ph = gleich ? sx * (runde.y1 - runde.y0) : 300;
  const sy = ph / (runde.y1 - runde.y0);
  const px = (x: number) => RAND.l + (x - runde.x0) * sx;
  const py = (y: number) => RAND.t + (runde.y1 - y) * sy;
  const hoehe = ph + RAND.t + RAND.b;
  const teil = (spanne: number) => (spanne <= 10 ? 1 : spanne <= 24 ? 2 : spanne <= 60 ? 5 : 10);
  const xs: number[] = [], ys: number[] = [];
  const tx = teil(runde.x1 - runde.x0), ty = teil(runde.y1 - runde.y0);
  for (let k = Math.ceil(runde.x0 / tx); k * tx <= runde.x1; k++) xs.push(k * tx);
  for (let k = Math.ceil(runde.y0 / ty); k * ty <= runde.y1; k++) ys.push(k * ty);
  const kurve = (() => {
    let d = "";
    for (let i = 0; i <= 320; i++) {
      const x = runde.x0 + ((runde.x1 - runde.x0) * i) / 320;
      d += (i === 0 ? "M" : "L") + px(x).toFixed(1) + " " + py(f(runde.koeff, x)).toFixed(1);
    }
    return d;
  })();
  const nullX = runde.x0 <= 0 && runde.x1 >= 0, nullY = runde.y0 <= 0 && runde.y1 >= 0;
  const klipp = "tj-klipp-" + runde.stufe;
  return (
    <svg viewBox={`0 0 ${BREITE} ${hoehe}`} className="tj-svg" role="img" aria-label="Koordinatensystem mit dem Graphen und den Tangenten">
      <defs><clipPath id={klipp}><rect x={RAND.l} y={RAND.t} width={pw} height={ph} /></clipPath></defs>
      <rect x={RAND.l} y={RAND.t} width={pw} height={ph} className="tj-feld" />
      {xs.map((x) => <line key={"gx" + x} x1={px(x)} x2={px(x)} y1={RAND.t} y2={RAND.t + ph} className="tj-gitter" />)}
      {ys.map((y) => <line key={"gy" + y} y1={py(y)} y2={py(y)} x1={RAND.l} x2={RAND.l + pw} className="tj-gitter" />)}
      {nullX && <line x1={px(0)} x2={px(0)} y1={RAND.t} y2={RAND.t + ph} className="tj-achse" />}
      {nullY && <line y1={py(0)} y2={py(0)} x1={RAND.l} x2={RAND.l + pw} className="tj-achse" />}
      {xs.map((x) => (nullX && x === 0 ? null : <text key={"tx" + x} x={px(x)} y={(nullY ? py(0) : RAND.t + ph) + 16} textAnchor="middle" className="tj-tick">{zahl(x)}</text>))}
      {ys.map((y) => (nullY && y === 0 ? null : <text key={"ty" + y} x={(nullX ? px(0) : RAND.l) - 5} y={py(y) + 5} textAnchor="end" className="tj-tick">{zahl(y)}</text>))}
      <g clipPath={`url(#${klipp})`}>
        {zeigeGraph && <path d={kurve} className="tj-kurve" />}
        {geraden.map((g, k) => {
          const z = runde.ziele[g.i];
          const y = (x: number) => z.y + g.m * (x - z.x);
          return <line key={k} x1={px(runde.x0)} y1={py(y(runde.x0))} x2={px(runde.x1)} y2={py(y(runde.x1))} className={"tj-gerade " + g.art} />;
        })}
      </g>
      {zeigeZiele && runde.ziele.map((z, i) => (
        <g key={i} className={"tj-ziel" + (i === aktuell ? " aktuell" : "") + (i < aktuell ? " erledigt" : "")}>
          <circle cx={px(z.x)} cy={py(z.y)} r={i === aktuell ? 11 : 8} className="tj-punkt" />
          <text x={px(z.x) + 14} y={py(z.y) - 12} className="tj-name">{NAMEN[i]}</text>
        </g>
      ))}
    </svg>
  );
}

function ZielSatz({ runde, i }: { runde: TRunde; i: number }) {
  const z = runde.ziele[i];
  if (runde.modus === "graph") {
    return <>Lege die Tangente im Punkt <b>{NAMEN[i]}</b> ({zahl(z.x)} | {Number.isInteger(z.y * 100) ? "" : "≈ "}{zahl(Math.round(z.y * 100) / 100)}) an.</>;
  }
  if (runde.modus === "term") {
    return <RichText text={`Wie steil ist die Tangente von $f(x) = ${termTex(runde.koeff)}$ bei **${NAMEN[i]}**, also an der Stelle $x = ${zahl(z.x)}$?`} />;
  }
  return <RichText text={`Bestimme aus der Tabelle näherungsweise die Steigung der Tangente bei **${NAMEN[i]}**, Stelle $x = ${zahl(z.x)}$.`} />;
}

function Wertetabelle({ runde, i }: { runde: TRunde; i: number }) {
  const xs = tabellenX(runde.ziele[i], runde.h);
  return (
    <table className="tj-tabelle">
      <thead><tr><th scope="col">x</th>{xs.map((x) => <td key={x}>{zahl(x)}</td>)}</tr></thead>
      <tbody><tr><th scope="col">f(x)</th>{xs.map((x) => <td key={x}>{zahl(f(runde.koeff, x))}</td>)}</tr></tbody>
    </table>
  );
}

function Jagd({ runde, r }: { runde: TRunde; r: Runden }) {
  const [i, setI] = useState(0);
  const [m, setM] = useState(0);
  const [text, setText] = useState("0");
  const [treffer, setTreffer] = useState<Gerade[]>([]);
  const [daneben, setDaneben] = useState<Gerade | null>(null);
  const [fehl, setFehl] = useState(0);
  const [fertig, setFertig] = useState(false);
  const aus = r.wartet || r.vorbei;

  const setzeM = (v: number) => {
    const w = Math.min(STEIGUNG_MAX, Math.max(-STEIGUNG_MAX, Math.round(v * 1e6) / 1e6));
    setM(w); setText(zahl(w)); setDaneben(null);
  };
  const tippe = (t: string) => {
    setText(t);
    const z = leseZahl(t);
    if (z !== null) { setM(Math.min(STEIGUNG_MAX, Math.max(-STEIGUNG_MAX, z))); setDaneben(null); }
  };
  const anlegen = () => {
    if (aus || fertig) return;
    const z = leseZahl(text);
    if (z === null) { r.info("Tippe eine Zahl für die Steigung ein, zum Beispiel 1,5 oder −2."); return; }
    const w = Math.min(STEIGUNG_MAX, Math.max(-STEIGUNG_MAX, z));
    const u = urteil(runde, i, w, fehl);
    if (!u.ok) {
      setDaneben({ i, m: w, art: "daneben" });
      setFehl((f) => f + 1);
      const soll = runde.ziele[i].steigung;
      r.falsch(r.fehler >= r.fehlerMax ? `${u.text} Die Steigung bei ${NAMEN[i]} ist ${zahl(soll)}.` : u.text);
      return;
    }
    setDaneben(null);
    const neu = [...treffer, { i, m: w, art: "treffer" as const }];
    setTreffer(neu);
    if (i + 1 >= runde.ziele.length) {
      // erst ansehen, dann weiter: die Runde endet mit dem Knopf
      setFertig(true);
      r.gut("Alle drei getroffen. Hier siehst du den Graphen mit den Tangenten.");
    } else {
      setI(i + 1);
      setFehl(0);
      setM(0); setText("0");
      r.gut(`Treffer bei ${NAMEN[i]}. Weiter mit ${NAMEN[i + 1]}.`);
    }
  };

  const vorschau: Gerade[] = runde.modus === "graph" && !fertig && !daneben ? [{ i, m, art: "vorschau" }] : [];
  const geraden = [...treffer, ...(daneben ? [daneben] : []), ...vorschau];
  const zeigeGraph = runde.modus === "graph" || fertig;
  const zeigeZiele = runde.modus === "graph" || fertig;

  return (
    <div className="tjagd">
      <RundenKopf r={r} />
      <Auftrag>
        {fertig ? "Das sind deine Tangenten am Graphen." : <ZielSatz runde={runde} i={i} />}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="tj-bereich">
        {(zeigeGraph || runde.modus === "graph") && (
          <div className="tj-plot sm-brett">
            <Plot runde={runde} geraden={geraden} aktuell={fertig ? 99 : i} zeigeGraph={zeigeGraph} zeigeZiele={zeigeZiele} />
          </div>
        )}
        {!fertig && runde.modus === "tabelle" && <Wertetabelle runde={runde} i={i} />}
        {!fertig && (
          <div className="tj-steuer">
            <div className="tj-term" aria-live="polite"><span>Steigung <b>m = {zahl(m)}</b></span></div>
            <div className="tj-stell">
              <button type="button" className="button tj-knopf" disabled={aus} aria-label="Vorzeichen wechseln" onClick={() => setzeM(-m)}>±</button>
              <button type="button" className="button tj-knopf" disabled={aus} aria-label="Steigung kleiner" onClick={() => setzeM(m - SCHRITT)}><Minus size={22} aria-hidden="true" /></button>
              <input className="tj-zahl" type="text" inputMode="decimal" autoComplete="off" value={text} disabled={aus} aria-label="Steigung m"
                onChange={(e) => tippe(e.target.value)} onBlur={() => { const z = leseZahl(text); setzeM(z ?? m); }} onKeyDown={(e) => { if (e.key === "Enter") anlegen(); }} />
              <button type="button" className="button tj-knopf" disabled={aus} aria-label="Steigung größer" onClick={() => setzeM(m + SCHRITT)}><Plus size={22} aria-hidden="true" /></button>
            </div>
          </div>
        )}
      </div>
      <Knopfleiste>
        {fertig
          ? <button type="button" className="button primary" disabled={aus} onClick={() => r.richtig("Weiter geht es.")}>Weiter <ArrowRight size={20} aria-hidden="true" /></button>
          : <button type="button" className="button primary" disabled={aus} onClick={anlegen}><Target size={20} aria-hidden="true" /> Tangente anlegen</button>}
      </Knopfleiste>
    </div>
  );
}

export function TangentenJagd({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => baueRunden(stufe as Stufe, RUNDEN[stufe as Stufe], zufall()), [stufe]);
  const r = useRunden({ runden: runden.length, fehler: FEHLER[stufe as Stufe], onFertig, pause: 600 });
  return <Jagd key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} />;
}
