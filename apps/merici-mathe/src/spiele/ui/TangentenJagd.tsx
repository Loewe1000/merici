// Tangenten-Jagd (Kl. 11 · Kap. 4), Oberfläche. Logik: ../tangenten-jagd.ts. Pro Runde drei Zielpunkte, nacheinander. Das Kind stellt die
// Steigung der Tangente mit −/+ (Schritt 0,5), im Zahlfeld oder (Stufe 1) durch Drehen der Kanone mit dem Finger ein und feuert.
// Stufe 1 zeigt den Graphen, aber keine Vorschaulinie: die Abweichung sieht man erst nach dem Schuss (Gerade und Zielscheibe),
// Stufe 2 nur den Term, Stufe 3 nur eine Wertetabelle. Nach der Runde erscheinen Graph und Tangenten.
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRight, Minus, Plus, Target } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import { FEHLER, RUNDEN, SCHRITT, STEIGUNG_MAX, baueRunden, f, tabellenX, termTex, trefferPunkte, urteil, type Stufe, type TRunde } from "../tangenten-jagd";
import "./tangenten-jagd.css";

const BREITE = 640;
const RAND = { l: 46, r: 16, t: 16, b: 36 };
const NAMEN = ["A", "B", "C"];

interface Gerade { i: number; m: number; art: "treffer" | "daneben" | "kanone" }

function Plot({ runde, geraden, aktuell, zeigeGraph, zeigeZiele, onDreh }: { runde: TRunde; geraden: Gerade[]; aktuell: number; zeigeGraph: boolean; zeigeZiele: boolean; onDreh?: (m: number) => void }) {
  const gleich = runde.modus === "graph";
  const pw = BREITE - RAND.l - RAND.r;
  const sx = pw / (runde.x1 - runde.x0);
  const ph = gleich ? sx * (runde.y1 - runde.y0) : 300;
  const sy = ph / (runde.y1 - runde.y0);
  const px = (x: number) => RAND.l + (x - runde.x0) * sx;
  const py = (y: number) => RAND.t + (runde.y1 - y) * sy;
  const hoehe = ph + RAND.t + RAND.b;
  // Abstand der Gitterlinien: die Zahlen brauchen mindestens 30 Einheiten Platz
  const teil = (spanne: number, platz: number) => [1, 2, 5, 10, 20].find((t) => (platz * t) / spanne >= 30) ?? 50;
  const xs: number[] = [], ys: number[] = [];
  const tx = teil(runde.x1 - runde.x0, pw), ty = teil(runde.y1 - runde.y0, ph);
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
  /** Kanone drehen: die Richtung vom Zielpunkt zum Finger, auf Viertel gerundet */
  const drehe = (e: PointerEvent<SVGSVGElement>) => {
    const z = runde.ziele[aktuell];
    if (!onDreh || !z) return;
    const box = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - box.left) / box.width) * BREITE - px(z.x), dy = py(z.y) - ((e.clientY - box.top) / box.height) * hoehe;
    if (Math.hypot(dx, dy) < 18) return;
    const m = (dy / sy) / (Math.abs(dx) < 1 ? 1e-6 : dx / sx);
    onDreh(Math.round(Math.max(-8, Math.min(8, m)) * 4) / 4);
  };
  return (
    <svg viewBox={`0 0 ${BREITE} ${hoehe}`} className={"tj-svg" + (onDreh ? " drehbar" : "")} style={{ "--seiten": BREITE / hoehe } as CSSProperties} role="img" aria-label="Koordinatensystem mit dem Graphen und den Tangenten"
      onPointerDown={onDreh ? (e) => { e.currentTarget.setPointerCapture(e.pointerId); drehe(e); } : undefined} onPointerMove={onDreh ? (e) => { if (e.buttons) drehe(e); } : undefined}>
      <defs>
        <clipPath id={klipp}><rect x={RAND.l} y={RAND.t} width={pw} height={ph} /></clipPath>
        <radialGradient id="tj-schwade"><stop offset="0" stopColor="#6f7fd0" stopOpacity=".34" /><stop offset="1" stopColor="#6f7fd0" stopOpacity="0" /></radialGradient>
        <radialGradient id="tj-loch"><stop offset=".55" stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        {/* je Treffer reißt die Nebelschicht um den Zielpunkt auf */}
        <mask id="tj-maske" maskUnits="userSpaceOnUse" x={0} y={0} width={BREITE} height={hoehe}>
          <rect x={0} y={0} width={BREITE} height={hoehe} fill="#fff" />
          {geraden.filter((g) => g.art === "treffer").map((g) => <circle key={g.i} className="tj-riss" cx={px(runde.ziele[g.i].x)} cy={py(runde.ziele[g.i].y)} r={Math.max(64, pw / 7)} fill="url(#tj-loch)" />)}
        </mask>
      </defs>
      <rect x={RAND.l} y={RAND.t} width={pw} height={ph} className="tj-feld" />
      {xs.map((x) => <line key={"gx" + x} x1={px(x)} x2={px(x)} y1={RAND.t} y2={RAND.t + ph} className="tj-gitter" />)}
      {ys.map((y) => <line key={"gy" + y} y1={py(y)} y2={py(y)} x1={RAND.l} x2={RAND.l + pw} className="tj-gitter" />)}
      <g className="tj-sterne" aria-hidden="true">{Array.from({ length: 24 }, (_, k) => (
        <circle key={k} cx={RAND.l + 8 + (((k * 137) % 97) / 97) * (pw - 16)} cy={RAND.t + 8 + (((k * 71) % 89) / 89) * (ph - 16)} r={k % 5 === 0 ? 1.8 : 1} style={{ animationDelay: `${-k * 0.55}s` }} />
      ))}</g>
      {nullX && <line x1={px(0)} x2={px(0)} y1={RAND.t} y2={RAND.t + ph} className="tj-achse" />}
      {nullY && <line y1={py(0)} y2={py(0)} x1={RAND.l} x2={RAND.l + pw} className="tj-achse" />}
      {xs.map((x) => (nullX && x === 0 ? null : <text key={"tx" + x} x={px(x)} y={(nullY ? py(0) : RAND.t + ph) + 16} textAnchor="middle" className="tj-tick">{zahl(x)}</text>))}
      {ys.map((y) => (nullY && y === 0 ? null : <text key={"ty" + y} x={(nullX ? px(0) : RAND.l) - 5} y={py(y) + 5} textAnchor="end" className="tj-tick">{zahl(y)}</text>))}
      <g clipPath={`url(#${klipp})`}>
        {zeigeGraph && <path d={kurve} className="tj-kurve" />}
        {!zeigeGraph && (
          <g mask="url(#tj-maske)" aria-hidden="true">
            <rect x={RAND.l} y={RAND.t} width={pw} height={ph} className="tj-dunst" />
            {[[0.15, 0.3], [0.55, 0.15], [0.85, 0.45], [0.3, 0.75], [0.7, 0.8], [0.5, 0.5]].map(([x, y], k) => (
              <ellipse key={k} className="tj-schwade" cx={RAND.l + x * pw} cy={RAND.t + y * ph} rx={pw * 0.36} ry={ph * 0.34} fill="url(#tj-schwade)" style={{ animationDelay: `${-k * 1.3}s` }} />
            ))}
          </g>
        )}
        {geraden.map((g, k) => {
          const z = runde.ziele[g.i];
          const y = (x: number) => z.y + g.m * (x - z.x);
          // die Kanone ist nur ein kurzes Rohr: sie zeigt die Richtung, nicht ob die Gerade berührt
          if (g.art === "kanone") {
            const dx = 46 / Math.hypot(1, (g.m * sy) / sx), dy = (-dx * g.m * sy) / sx;
            return (
              <g key={k} className="tj-kanone">
                <line x1={px(z.x)} y1={py(z.y)} x2={px(z.x) + dx} y2={py(z.y) + dy} />
                <circle cx={px(z.x)} cy={py(z.y)} r={17} />
              </g>
            );
          }
          // der Laser schießt vom Zielpunkt aus in beide Richtungen
          return (
            <g key={`${g.art}-${g.i}-${g.m}`} className={"tj-laser " + g.art}>
              {[runde.x0, runde.x1].map((x) => <line key={x} x1={px(z.x)} y1={py(z.y)} x2={px(x)} y2={py(y(x))} pathLength={1} className={"tj-gerade " + g.art} />)}
              {/* das Geschoss fliegt von links die Gerade entlang */}
              {!wenigBewegung() && (
                <circle r={8} className={"tj-kugel " + g.art}>
                  <animateMotion dur="0.7s" fill="freeze" begin="indefinite" path={`M${px(runde.x0)} ${py(y(runde.x0))} L${px(runde.x1)} ${py(y(runde.x1))}`} ref={(el) => { if (el && !el.dataset.los) { el.dataset.los = "1"; (el as unknown as { beginElement: () => void }).beginElement(); } }} />
                </circle>
              )}
              {g.art === "treffer" && <circle cx={px(z.x)} cy={py(z.y)} r={10} className="tj-knall" />}
            </g>
          );
        })}
        {!zeigeGraph && geraden.filter((g) => g.art === "treffer").map((g) => {
          // im Nebel: nach dem Treffer taucht ein Stück des Graphen auf und schmiegt sich an die Gerade
          const z = runde.ziele[g.i], w = (runde.x1 - runde.x0) / 9;
          const d = Array.from({ length: 31 }, (_, k) => z.x - w + (2 * w * k) / 30).map((x, k) => (k ? "L" : "M") + px(x).toFixed(1) + " " + py(f(runde.koeff, x)).toFixed(1)).join(" ");
          return <path key={g.i} d={d} className="tj-kurve" />;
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

/** Zielscheibe: je näher an der Mitte, desto genauer. Oben = zu steil (Steigung zu groß), unten = zu klein */
function Scheibe({ schuss }: { schuss: { x: number; y: number; treffer: boolean; text: string } | null }) {
  return (
    <figure className="tj-scheibe">
      <svg viewBox="-60 -60 120 120" role="img" aria-label={schuss ? "Zielscheibe: " + schuss.text : "Zielscheibe, noch kein Schuss"}>
        <circle r={56} className="aussen" /><circle r={38} className="silber" /><circle r={25} className="ring" /><circle r={12} className="gold" />
        <path d="M-56 0 H56 M0 -56 V56" className="kreuz" />
        {schuss && <g key={schuss.text + schuss.x + schuss.y} className={"einschlag" + (schuss.treffer ? " ok" : "")} transform={`translate(${schuss.x} ${schuss.y})`}><circle r={7} /></g>}
      </svg>
      <figcaption>{schuss ? schuss.text : "Zielscheibe"}</figcaption>
    </figure>
  );
}

function ZielSatz({ runde, i }: { runde: TRunde; i: number }) {
  const z = runde.ziele[i];
  if (runde.modus === "graph") {
    return <>Schieße die Tangente durch <b>{NAMEN[i]}</b> ({zahl(z.x)} | {Number.isInteger(z.y * 100) ? "" : "≈ "}{zahl(Math.round(z.y * 100) / 100)}). Drehe die Kanone oder gib die Steigung ein.</>;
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

function Jagd({ runde, r, bisher, onPunkte }: { runde: TRunde; r: Runden; bisher: number; onPunkte: (n: number) => void }) {
  const [i, setI] = useState(0);
  const [m, setM] = useState(0);
  const [text, setText] = useState("0");
  const [treffer, setTreffer] = useState<Gerade[]>([]);
  const [daneben, setDaneben] = useState<Gerade | null>(null);
  const [fehl, setFehl] = useState(0);
  const [fertig, setFertig] = useState(false);
  const [punkte, setPunkte] = useState<number[]>([]);
  const [schuss, setSchuss] = useState<{ x: number; y: number; treffer: boolean; text: string } | null>(null);
  const scheibe = useRef<HTMLDivElement>(null);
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
      // Stufe 1 zeigt, wie weit daneben; sonst nur „außerhalb“ (beim ersten Versuch mit Richtung, wie im Text)
      const oben = u.diff > 0 ? -1 : 1;
      const weit = runde.modus === "graph" ? 25 + 25 * Math.min(1.2, Math.abs(u.diff) / runde.tol - 1) : 48;
      setSchuss(runde.modus === "graph" || fehl === 0
        ? { x: 6, y: oben * Math.max(30, Math.min(52, weit)), treffer: false, text: u.diff > 0 ? "zu groß" : "zu klein" }
        : { x: 36, y: 36, treffer: false, text: "daneben" });
      setDaneben({ i, m: w, art: "daneben" });
      setFehl((f) => f + 1);
      const soll = runde.ziele[i].steigung;
      r.falsch(r.fehler >= r.fehlerMax ? `${u.text} Die Steigung bei ${NAMEN[i]} ist ${zahl(soll)}.` : u.text);
      return;
    }
    setDaneben(null);
    klang("treffer");
    const neu = [...treffer, { i, m: w, art: "treffer" as const }];
    const gewinn = trefferPunkte(u.diff, runde.tol, fehl);
    setPunkte((p) => [...p, gewinn]);
    setSchuss({ x: 3, y: -Math.sign(u.diff) * 24 * Math.min(1, Math.abs(u.diff) / runde.tol), treffer: true, text: `+${gewinn}` });
    if (scheibe.current) funken(scheibe.current, { anzahl: 18, weite: 90 });
    onPunkte(gewinn);
    const lob = gewinn >= 90 ? "Volltreffer" : gewinn >= 70 ? "Treffer" : "Gerade noch getroffen";
    setTreffer(neu);
    if (i + 1 >= runde.ziele.length) {
      // erst ansehen, dann weiter: die Runde endet mit dem Knopf
      setFertig(true);
      r.gut(`${lob} bei ${NAMEN[i]}, +${gewinn}. Hier siehst du den Graphen mit den Tangenten.`);
    } else {
      setI(i + 1);
      setFehl(0);
      setM(0); setText("0");
      r.gut(`${lob} bei ${NAMEN[i]}, +${gewinn}. Weiter mit ${NAMEN[i + 1]}.`);
    }
  };

  const vorschau: Gerade[] = runde.modus === "graph" && !fertig && !daneben ? [{ i, m, art: "kanone" }] : [];
  const geraden = [...treffer, ...(daneben ? [daneben] : []), ...vorschau];
  const zeigeGraph = runde.modus === "graph" || fertig;

  return (
    <div className="tjagd">
      <RundenKopf r={r} />
      <Auftrag kennzahl={<>Punkte <strong>{bisher}</strong></>}>
        {fertig ? "Das sind deine Tangenten am Graphen." : <ZielSatz runde={runde} i={i} />}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="tj-bereich">
        <div className="tj-plot sm-brett">
          <Plot runde={runde} geraden={geraden} aktuell={fertig ? 99 : i} zeigeGraph={zeigeGraph} zeigeZiele onDreh={runde.modus === "graph" && !fertig && !aus ? setzeM : undefined} />
        </div>
        <div className="tj-seite">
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
        <div ref={scheibe}><Scheibe schuss={schuss} /></div>
        <ul className="tj-wertung" aria-label="Trefferwertung">
          {runde.ziele.map((_, k) => (
            <li key={k} className={punkte[k] != null ? "da" : k === i && !fertig ? "jetzt" : ""}>
              <b>{NAMEN[k]}</b>
              <span className="tj-balken"><i style={{ width: `${punkte[k] ?? 0}%` }} /></span>
              <span className="tj-zahlp">{punkte[k] != null ? "+" + punkte[k] : runde.modus !== "graph" && k === i ? "im Nebel" : ""}</span>
            </li>
          ))}
        </ul>
        {!fertig && !zeigeGraph && <p className="tj-hinweis">Ein Treffer reißt den Nebel auf.</p>}
        </div>
      </div>
      <Knopfleiste>
        {fertig
          ? <button type="button" className="button primary" disabled={aus} onClick={() => r.richtig("Weiter geht es.")}>Weiter <ArrowRight size={20} aria-hidden="true" /></button>
          : <button type="button" className="button primary" disabled={aus} onClick={anlegen}><Target size={20} aria-hidden="true" /> Feuer!</button>}
      </Knopfleiste>
    </div>
  );
}

export function TangentenJagd({ stufe, onFertig }: SoloProps) {
  const runden = useMemo(() => baueRunden(stufe as Stufe, RUNDEN[stufe as Stufe], zufall()), [stufe]);
  const r = useRunden({ runden: runden.length, fehler: FEHLER[stufe as Stufe], onFertig, pause: 600 });
  const [summe, setSumme] = useState(0);
  return <Jagd key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} bisher={summe} onPunkte={(n) => setSumme((s) => s + n)} />;
}
