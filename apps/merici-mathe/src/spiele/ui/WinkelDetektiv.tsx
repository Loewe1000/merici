// Winkel-Detektiv (Oberfläche). Regeln und Skizzen: ../winkel-detektiv.ts. Skizze mit gesuchtem Winkel α, zwei Hinweiskarten
// (zählen mit), Zahleingabe. Ab Stufe 2 danach die Wahl des Winkelsatzes.
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Lightbulb } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { artenFuer, grundMeldung, HINWEIS_MAX, neuerFall, pruefeAntwort, type Fall, type Skizze } from "../winkel-detektiv";
import { misch } from "../hilfen-k6";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, leseZahl, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import "./winkel-detektiv.css";

const rad = (g: number) => (g * Math.PI) / 180;
/** Platz für die Beschriftung: bei spitzen Winkeln weiter außen */
const beschrifteRadius = (r: number, fs: number, w: number) => r + fs * (w < 45 ? 1.5 : 0.8);

export function WinkelDetektiv({ stufe, onFertig }: SoloProps) {
  const rnd = useRef(zufall());
  const arten = useRef(artenFuer(stufe, rnd.current));
  const hinweise = useRef(0);
  const [hinweiseZahl, setHinweiseZahl] = useState(0);
  const max = HINWEIS_MAX[stufe];
  const r = useRunden({ runden: K6_RUNDEN.winkel, fehler: 3, onFertig: (g) => onFertig(g && hinweise.current <= max), pause: 2200 });
  const fall = useMemo(() => neuerFall(arten.current[Math.min(r.runde, arten.current.length - 1)], rnd.current), [r.runde]);
  const nutze = () => {
    hinweise.current += 1; setHinweiseZahl(hinweise.current);
  };
  const ueber = hinweiseZahl > max;
  return (
    <div className="wd">
      <RundenKopf r={r} />
      <Fallansicht key={r.runde} fall={fall} r={r} nutze={nutze} ueber={() => hinweise.current > max} rnd={rnd.current}
        kennzahl={<span className={"wd-zaehler" + (ueber ? " ueber" : "")}>Hinweise <strong>{hinweiseZahl}</strong> von {max}{ueber ? " (zu viele)" : ""}</span>} />
    </div>
  );
}

function Fallansicht({ fall, r, nutze, ueber, rnd, kennzahl }: { fall: Fall; r: Runden; nutze: () => void; ueber: () => boolean; rnd: () => number; kennzahl: ReactNode }) {
  const [offen, setOffen] = useState(0);
  const [eingabe, setEingabe] = useState("");
  const [phase, setPhase] = useState<"zahl" | "grund">("zahl");
  const grundFehler = useRef(0);
  const gesperrt = r.wartet || r.vorbei;
  const optionen = useMemo(() => (fall.grund ? misch(rnd, [fall.grund.richtig, ...fall.grund.falsch]) : []), [fall, rnd]);
  const zuViel = " Du hast aber mehr Hinweise gebraucht als erlaubt. Die Stufe zählt dann nicht.";

  const decke = () => { if (offen < 2 && !gesperrt) { setOffen(offen + 1); nutze(); } };
  const abgeben = () => {
    if (gesperrt) return;
    const z = leseZahl(eingabe.replace("°", ""));
    if (z === null || !Number.isInteger(z)) { r.info("Gib den Winkel als ganze Zahl ein, zum Beispiel 65."); return; }
    if (z <= 0 || z >= 180) { r.info("Ein Winkel hier ist größer als 0° und kleiner als 180°."); return; }
    const fehler = pruefeAntwort(fall, z);
    if (fehler) { r.falsch(fehler); return; }
    if (fall.grund) { setPhase("grund"); r.gut(`Richtig, α ist ${fall.antwort}°. Welcher Satz hat dir geholfen?`); return; }
    r.richtig(`Richtig, α ist ${fall.antwort}°.` + (ueber() ? zuViel : ""));
  };
  const waehle = (satz: string) => {
    if (gesperrt) return;
    if (satz === fall.grund?.richtig) r.richtig(`Richtig. ${satz}` + (ueber() ? zuViel : ""));
    else if (grundFehler.current === 0) { grundFehler.current = 1; r.falsch(grundMeldung(satz)); }
    else r.info(grundMeldung(satz));
  };

  const hinweisKnopf = (
    <button type="button" className="button" onClick={decke} disabled={gesperrt || offen >= 2}>
      <Lightbulb size={18} aria-hidden="true" /> {offen === 0 ? "Hinweis aufdecken" : offen === 1 ? "Noch einen Hinweis" : "Keine Hinweise mehr"}
    </button>
  );
  const karten = offen > 0 && (
    <div className="wd-hinweise">
      {fall.tipps.slice(0, offen).map((t, i) => <p key={i} className="wd-karte"><strong>Hinweis {i + 1}.</strong> {t}</p>)}
    </div>
  );

  return (
    <>
      <Auftrag angaben="Die Skizze ist nicht maßstabsgetreu." kennzahl={kennzahl}>{fall.frage}</Auftrag>
      <Rueckmeldung r={r} />
      <SkizzeAnsicht skizze={fall.skizze} />
      {phase === "zahl" ? (
        <form className="wd-form" onSubmit={(e) => { e.preventDefault(); abgeben(); }}>
          <div className="sm-eingabe">
            <label htmlFor="wd-winkel">α =</label>
            <input id="wd-winkel" inputMode="numeric" autoComplete="off" value={eingabe} onChange={(e) => setEingabe(e.target.value)} disabled={gesperrt} aria-label="Winkel in Grad" />
            <span aria-hidden="true">°</span>
          </div>
          <Knopfleiste>
            {hinweisKnopf}
            <button type="submit" className="button primary" disabled={gesperrt || eingabe.trim() === ""}>Prüfen</button>
          </Knopfleiste>
        </form>
      ) : (
        <>
          <div className="wd-saetze" role="group" aria-label="Winkelsatz wählen">
            {optionen.map((o) => <button key={o} type="button" className="wd-satz" onClick={() => waehle(o)} disabled={gesperrt}>{o}</button>)}
          </div>
          <Knopfleiste>{hinweisKnopf}</Knopfleiste>
        </>
      )}
      {karten}
    </>
  );
}

const ZEHNTEL = (x: number) => Math.round(x * 100) / 100;

function SkizzeAnsicht({ skizze }: { skizze: Skizze }) {
  // Zeichenfläche: Zeichnungseinheiten, y nach oben (hier y gespiegelt)
  const pts: [number, number][] = [];
  for (const t of skizze.strecken) pts.push(t.a, t.b);
  for (const b of skizze.boegen) { pts.push([b.m[0] - b.r - 10, b.m[1] - b.r - 10], [b.m[0] + b.r + 10, b.m[1] + b.r + 10]); }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => -p[1]);
  const pad = 8;
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
  const W = Math.max(maxX - minX, 150), H = Math.max(maxY - minY, 110);
  const vx = (minX + maxX) / 2 - W / 2, vy = (minY + maxY) / 2 - H / 2;
  const fs = W / 19;
  const bogen = (b: Skizze["boegen"][number]) => {
    const p = (w: number, rr: number) => `${ZEHNTEL(b.m[0] + rr * Math.cos(rad(w)))} ${ZEHNTEL(-(b.m[1] + rr * Math.sin(rad(w))))}`;
    const mitteW = (b.von + b.bis) / 2;
    return {
      d: `M ${ZEHNTEL(b.m[0])} ${ZEHNTEL(-b.m[1])} L ${p(b.von, b.r)} A ${b.r} ${b.r} 0 0 0 ${p(b.bis, b.r)} Z`,
      tx: b.m[0] + beschrifteRadius(b.r, fs, b.bis - b.von) * Math.cos(rad(mitteW)), ty: -(b.m[1] + beschrifteRadius(b.r, fs, b.bis - b.von) * Math.sin(rad(mitteW))),
    };
  };
  const chevron = (m: Skizze["marken"][number], versatz: number) => {
    const d: [number, number] = [Math.cos(rad(m.richtung)), Math.sin(rad(m.richtung))], n: [number, number] = [-d[1], d[0]];
    const f = (a: number, q: number) => `${ZEHNTEL(m.p[0] + a * d[0] + q * n[0])},${ZEHNTEL(-(m.p[1] + a * d[1] + q * n[1]))}`;
    return `${f(versatz - 3.5, 3.5)} ${f(versatz, 0)} ${f(versatz - 3.5, -3.5)}`;
  };
  return (
    <svg className="wd-skizze" viewBox={`${vx} ${vy} ${W} ${H}`} role="img" aria-label="Skizze mit Winkeln. Nicht maßstäblich." style={{ ["--wd-fs" as string]: `${fs}px`, ["--wd-sw" as string]: `${W / 110}px` }}>
      {skizze.boegen.map((b, i) => { const g = bogen(b); return <path key={"s" + i} d={g.d} className={"wd-sektor" + (b.gesucht ? " gesucht" : "")} />; })}
      {skizze.strecken.map((t, i) => <line key={i} x1={t.a[0]} y1={-t.a[1]} x2={t.b[0]} y2={-t.b[1]} className="wd-strecke" />)}
      {skizze.marken.map((m, i) => (
        m.typ === "gleich"
          ? <line key={"m" + i} className="wd-marke" x1={m.p[0] - 3.5 * -Math.sin(rad(m.richtung))} y1={-(m.p[1] - 3.5 * Math.cos(rad(m.richtung)))} x2={m.p[0] + 3.5 * -Math.sin(rad(m.richtung))} y2={-(m.p[1] + 3.5 * Math.cos(rad(m.richtung)))} />
          : <g key={"m" + i} className="wd-marke">
            {m.typ === "parallel1" ? <polyline points={chevron(m, 0)} /> : <><polyline points={chevron(m, -2.5)} /><polyline points={chevron(m, 2.5)} /></>}
          </g>
      ))}
      {skizze.boegen.map((b, i) => { const g = bogen(b); return <text key={"t" + i} x={g.tx} y={g.ty} className={"wd-text" + (b.gesucht ? " gesucht" : "")} textAnchor="middle" dominantBaseline="central">{b.text}</text>; })}
    </svg>
  );
}
