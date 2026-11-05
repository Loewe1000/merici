// Hauptfläche des Doppelspalts mit einzelnen Quantenobjekten (2D, ohne 3D-Bühne): Aufbau, Schirm mit einzelnen Treffern (Leinwand), Histogramm der Treffer gegen
// die vorhergesagte Verteilung (Zeigerquadrat), Zeiger am Beobachtungspunkt und Zähler. Die Treffer kommen mit festem Zeitschritt der Uhr aus physik.ts.
import { useEffect, useRef, useState } from "react";
import { RichText } from "../../ui/content/richText";
import { sinWinkel, spektralRgb, zeigerKette } from "../kern/welle";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { K, Trefferliste, aufbau, erwartung, histogrammSaeulen, kontrast, normalisiere, sichtbar, type EinzelZustand } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");

export default function EinzelPanel({ zustand, uhr, onAendern, gesperrt }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const [vorhersage, setVorhersage] = useState(false);
  const BINS = histogrammSaeulen(z);
  const einstellung = JSON.stringify([z.quelle, z.farbe, z.U, z.detektor, z.guete, z.lauf, z.rate]);
  const schluessel = JSON.stringify([z.quelle, z.farbe, z.U, z.detektor, z.guete, z.lauf]) + ":" + uhr.epoche;
  const liste = useRef<{ k: string; l: Trefferliste } | null>(null);
  const verloren = useRef(0);
  if (!liste.current || liste.current.k !== schluessel) {
    if (liste.current) verloren.current = Math.max(verloren.current, liste.current.l.n);
    liste.current = { k: schluessel, l: new Trefferliste(z, BINS) };
  }
  const L = liste.current.l;
  sichtbar.liste = L;
  useEffect(() => () => { sichtbar.liste = null; }, []);
  const [verworfen, setVerworfen] = useState(false);
  const vorher = useRef(einstellung);
  useEffect(() => {
    if (vorher.current !== einstellung) {
      vorher.current = einstellung;
      if (verloren.current > 0) { setVerworfen(true); verloren.current = 0; }
    }
  }, [einstellung]);
  useEffect(() => { if (L.n > 0 && verworfen) setVerworfen(false); }, [L.n, verworfen]);
  const rate = useRef(z.rate);
  rate.current = z.rate;
  const rest = useRef(0);
  useEffect(() => {
    uhr.schritt = (ds) => { rest.current += rate.current * ds; const m = Math.floor(rest.current); if (m > 0) { rest.current -= m; const l = liste.current?.l; if (l) { l.add(m); if (l.n >= K.maxTreffer) uhr.laeuft = false; } } };
    return () => { uhr.schritt = null; };
  }, [uhr]);

  const n = L.n;
  const erw = vorhersage ? erwartung(z, Math.max(n, 1), BINS) : null;
  const spitze = Math.max(1, ...Array.from(L.zaehler), ...(erw ?? []));
  const sFreigabe = !gesperrt.includes("s");

  return (
    <div className="sim-panel s15">
      <section className="sp-karte" aria-labelledby="eo-schirm">
        <h3 id="eo-schirm">Schirm mit einzelnen Treffern</h3>
        <Schirm z={z} L={L} n={n} />
        <ZeitSteuerung uhr={uhr} schritt={1} />
        <div className="sp-knoepfe" role="group" aria-label="Viele Treffer auf einmal">
          {[{ m: 10, name: "+10" }, { m: 100, name: "+100" }, { m: 1000, name: "+1000" }, { m: 10000, name: "+10 000" }].map((x) => <button key={x.m} type="button" className="sp-knopf" onClick={() => { const v = L.n; L.add(x.m); uhr.t += (L.n - v) / z.rate; uhr.aendere(); }}>{x.name}</button>)}
        </div>
        <div className="sp-kasten" aria-label="Zähler">
          <div><b>Treffer</b><span>{n}</span></div>
          <div><b>Zeit</b><RichText text={`$t = ${tex(uhr.t, 1)}\\,\\mathsf{s}$`} /></div>
          <div><b>Zählrate</b><RichText text={`$${z.rate}\\,\\mathsf{\\frac{1}{s}}$`} /></div>
        </div>
        <p className="sp-hinweis" role="status" aria-live="polite">{verworfen && n === 0 ? "Neue Einstellung: Die bisherigen Treffer sind weg, das Muster entsteht neu." : n >= K.maxTreffer ? `Mehr als ${K.maxTreffer} Treffer speichert der Schirm nicht. Starte neu für ein frisches Muster.` : n === 0 ? "Noch kein Treffer. Starte die Quelle." : n < 30 ? "Die ersten Treffer scheinen wild verteilt: Du kannst nicht vorhersagen, wo der nächste liegt." : n < 1000 ? "Das Muster deutet sich an." : kontrast(z) > 0.5 ? "Das Muster ist da: Streifen mit hellen und dunklen Bereichen." : "Ein breiter Fleck ohne Streifen."}</p>
      </section>

      <section className="sp-karte" aria-labelledby="eo-histo">
        <h3 id="eo-histo">Histogramm der Treffer</h3>
        <Histogramm z={z} L={L} erw={erw} spitze={spitze} onS={(s) => { if (sFreigabe) onAendern("s", s); }} />
        <div className="sp-knoepfe" role="group" aria-label="Vorhersage">
          <button type="button" className={"sp-knopf" + (vorhersage ? " gewaehlt" : "")} aria-pressed={vorhersage} onClick={() => setVorhersage(!vorhersage)}>{vorhersage ? "Vorhersage verbergen" : "Vorhersage zeigen"}</button>
        </div>
        <p className="sp-hinweis"><RichText text={`Das Histogramm zählt, wie viele Treffer in jedem schmalen Streifen des Schirms liegen. ${vorhersage ? "Die orange Linie zeigt die Wahrscheinlichkeit: das Quadrat des resultierenden Zeigers. " : ""}Lies am Histogramm ab, wie weit benachbarte Maxima auseinanderliegen. Für kleine Winkel gilt $d = \\frac{\\lambda \\cdot a}{g}$.`} /></p>
      </section>

      <section className="sp-karte" aria-labelledby="eo-zeiger">
        <h3 id="eo-zeiger">Zeiger am Beobachtungspunkt</h3>
        <Zeiger z={z} />
      </section>

      <section className="sp-karte" aria-labelledby="eo-aufbau">
        <h3 id="eo-aufbau">Aufbau</h3>
        <Aufbauskizze z={z} />
        <p className="sp-hinweis">Der Welcher-Weg-Detektor verrät, durch welchen Spalt ein Objekt geflogen ist. Die Güte sagt, wie sicher er das tut: 0 Prozent heißt, er verrät nichts, 100 Prozent heißt, er verrät es immer.</p>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Schirm({ z, L, n }: { z: EinzelZustand; L: Trefferliste; n: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const W = 460, H = 96;
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr; }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#05080e";
    g.fillRect(0, 0, W, H);
    const farbe = z.quelle === 0 ? spektralRgb(K.photon.farben[z.farbe]!.nm * 1e-9) : [0.45, 1, 0.55] as const;
    const col = `rgba(${Math.round(farbe[0] * 255)}, ${Math.round(farbe[1] * 255)}, ${Math.round(farbe[2] * 255)}, 0.55)`;
    g.globalCompositeOperation = "lighter";
    g.fillStyle = col;
    const r = n > 3000 ? 0.9 : n > 400 ? 1.3 : 2;
    for (let i = 0; i < n; i++) {
      const x = ((L.orte[i]! + 1) / 2) * W;
      // senkrechte Lage: fest aus dem Index (die Streifen sind senkrecht)
      const y = 6 + (((i * 2654435761) >>> 0) / 4294967296) * (H - 12);
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
    if (n > 0 && n < 400) {
      const x = ((L.orte[n - 1]! + 1) / 2) * W;
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.beginPath(); g.arc(x, 6 + (((((n - 1) * 2654435761) >>> 0) / 4294967296) * (H - 12)), 3.5, 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = "source-over";
  }, [z, L, n]);
  return <canvas ref={cv} className="sp-leinwand sp-flach" style={{ aspectRatio: `${W} / ${H}` }} role="img" aria-label={`Schirm mit ${n} einzelnen Treffern${n > 200 ? (kontrast(z) > 0.5 ? ", sie bilden Streifen" : ", sie bilden einen breiten Fleck") : ""}`} />;
}

function Histogramm({ z, L, erw, spitze, onS }: { z: EinzelZustand; L: Trefferliste; erw: number[] | null; spitze: number; onS: (s: number) => void }) {
  const B = 460, H = 216, x0 = 12, x1 = B - 12, yU = H - 56, yO = 12;
  const A = aufbau(z);
  const sx = (s: number) => x0 + ((s + 1) / 2) * (x1 - x0);
  const sy = (c: number) => yU - (c / (spitze * 1.12)) * (yU - yO);
  const BINS = L.bins;
  const bw = (x1 - x0) / BINS;
  const einheit = z.quelle === 0 ? "mm" : "µm";
  const f = z.quelle === 0 ? 1e3 : 1e6;
  const halb = A.halb * f;
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Histogramm: Zahl der Treffer in ${BINS} Streifen des Schirms; Beobachtungspunkt bei ${de(z.s * halb, 2)} ${einheit}`}
      style={{ touchAction: "manipulation", cursor: "pointer" }}
      onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * B; onS(Math.max(-1, Math.min(1, Number((((px - x0) / (x1 - x0)) * 2 - 1).toFixed(2))))); }}>
      {Array.from(L.zaehler).map((c, i) => <rect key={i} x={x0 + i * bw + (bw > 4 ? 0.5 : 0.2)} y={sy(c)} width={Math.max(0.6, bw - (bw > 4 ? 1 : 0.4))} height={Math.max(0, yU - sy(c))} fill="#2563eb" opacity={0.85} />)}
      {erw && <polyline fill="none" stroke="#d97706" strokeWidth={2.6} points={erw.map((c, i) => `${(x0 + (i + 0.5) * bw).toFixed(1)},${sy(c).toFixed(1)}`).join(" ")} />}
      <line x1={x0} y1={yU} x2={x1} y2={yU} stroke="var(--ink)" strokeWidth={1.8} />
      <line x1={sx(z.s)} y1={yO} x2={sx(z.s)} y2={yU} stroke="#d23b2f" strokeWidth={2.4} strokeDasharray="5 4" />
      {[-1, -0.5, 0, 0.5, 1].map((t) => <g key={t}><line x1={sx(t)} y1={yU} x2={sx(t)} y2={yU + 5} stroke="var(--ink)" /><text x={sx(t)} y={yU + 24} textAnchor={t === -1 ? "start" : t === 1 ? "end" : "middle"} className="t19">{de(t * halb, halb < 1 ? 2 : halb < 10 ? 1 : 0)}</text></g>)}
      <text x={x1} y={H - 4} textAnchor="end" className="t19">Ort <tspan className="kursiv">s</tspan> in {einheit}</text>
    </svg>
  );
}

/** Zahl mit drei gültigen Ziffern, deutsches Komma */
const drei = (v: number): string => (v === 0 ? "0" : Number(v.toPrecision(3)).toString().replace(".", ","));

function Zeiger({ z }: { z: EinzelZustand }) {
  const A = aufbau(z);
  const sPhys = z.s * A.halb;
  const sinA = sinWinkel(sPhys, A.a);
  const k = zeigerKette({ N: 2, g: A.g, b: A.b }, A.lam, sinA);
  const H = 200, cx = 40, cy = 100, M = 190;
  const D = z.detektor ? z.guete : 0;
  const l = k.laenge;
  // Normiert: Ist der Teilzeiger kurz (Randbereich, Elektronen), wird alles gleichmäßig vergrößert, sonst wären die Pfeile nur Striche. Im größten Maximum (l = 0,5) ist der Faktor 1.
  const f = l > 1e-9 ? Math.min(8, Math.max(1, 0.5 / l)) : 1;
  const m = M * f;
  const vergroessert = f > 1.05;
  // Interferenz: die Zeiger werden aneinandergehängt und der Summenzeiger quadriert; Weg bekannt: jeder Weg einzeln vom Ursprung, die Quadrate werden addiert
  const p = k.punkte.map(([x, y]) => [cx + x * m, cy - y * m] as const);
  const I2 = k.betrag2;
  const I1 = 2 * l * l;
  const P = (1 - D) * I2 + D * I1;
  const getrennt = D > 0;
  const mitKette = D === 0;
  const laenge = Math.max(l * m, 3);
  const zeilen = [{ y: cy - 36, farbe: "#2563eb", name: "Spalt 1" }, { y: cy + 36, farbe: "#138a5c", name: "Spalt 2" }];
  return (
    <div>
      <svg className="sp-svg" viewBox={`0 0 290 ${H}`} role="img" aria-label={getrennt ? `Zwei getrennte Teilzeiger, jeder mit dem Längenquadrat ${drei(l * l)}; die Längenquadrate werden addiert, die Wahrscheinlichkeit ist ${drei(P)}` : `Zwei Teilzeiger addiert zum resultierenden Zeiger mit Länge zum Quadrat ${drei(I2)}`}>
        {!vergroessert && <circle cx={cx} cy={cy} r={M} fill="none" stroke="var(--line-strong)" strokeDasharray="2 5" opacity={0.7} />}
        {mitKette && <circle cx={cx} cy={cy} r={2.5} fill="var(--ink)" />}
        {mitKette && p.slice(0, -1).map((a, i) => <g key={i}><line x1={a[0]} y1={a[1]} x2={p[i + 1]![0]} y2={p[i + 1]![1]} stroke={i === 0 ? "#2563eb" : "#138a5c"} strokeWidth={4} /><circle cx={p[i + 1]![0]} cy={p[i + 1]![1]} r={4} fill={i === 0 ? "#2563eb" : "#138a5c"} /></g>)}
        {mitKette && <line x1={p[0]![0]} y1={p[0]![1]} x2={p[2]![0]} y2={p[2]![1]} stroke="#d23b2f" strokeWidth={3} strokeDasharray="7 4" />}
        {getrennt && zeilen.map((r, i) => (
          <g key={i}>
            <text x={cx} y={r.y - 12} className="t19">{r.name}: Länge² {drei(l * l)}</text>
            <circle cx={cx} cy={r.y} r={2.5} fill="var(--ink)" />
            <line x1={cx} y1={r.y} x2={cx + laenge} y2={r.y} stroke={r.farbe} strokeWidth={4} />
            <circle cx={cx + laenge} cy={r.y} r={4} fill={r.farbe} />
          </g>
        ))}
        {getrennt && <text x={cx} y={cy + 84} className="t19">Summe der Längen²: {drei(I1)}</text>}
      </svg>
      <ul className="sp-werte">
        <li><span style={{ color: "#2563eb", fontWeight: 700 }}>Blau</span> und <span style={{ color: "#138a5c", fontWeight: 700 }}>grün</span>: die Teilzeiger der beiden Spalte (Länge² je <b>{drei(l * l)}</b>)</li>
        {mitKette && <li><span style={{ color: "#d23b2f", fontWeight: 700 }}>Rot gestrichelt</span>: der resultierende Zeiger der Interferenz, Länge² <b>{drei(I2)}</b></li>}
        {getrennt && D < 1 && <li>Mit Interferenz (ohne Weginformation) hätte der resultierende Zeiger die Länge² <b>{drei(I2)}</b></li>}
        {getrennt && <li>Ohne Interferenz addieren sich die Längen² der Teilzeiger: <b>{drei(I1)}</b></li>}
        <li>Wahrscheinlichkeit an diesem Ort: Länge² <b>{drei(P)}</b>{getrennt && D < 1 ? ` (Mischung nach der Güte ${Math.round(D * 100)} %)` : ""}</li>
        <li>Zum Vergleich: Im größten Maximum der Interferenz ist Länge² = <b>1</b>{vergroessert ? `. Die Pfeile sind hier um den Faktor ${drei(f)} vergrößert gezeichnet, damit du sie erkennst.` : " (der gepunktete Kreis zeigt diese Länge)"}</li>
      </ul>
      <p className="sp-hinweis" role="status">{D === 1 ? "Detektor an: Der Weg ist bekannt. Es gibt keinen Summenzeiger. Beide Pfeile starten getrennt im Ursprung, ihre Richtung hat keine Bedeutung. Die Wahrscheinlichkeiten (die Längen²) der beiden Wege addieren sich." : D > 0 ? `Detektor an (Güte ${Math.round(D * 100)} %): Der Weg ist nur teilweise bekannt. Das Ergebnis mischt die Interferenz mit der Summe der Wahrscheinlichkeiten. Die beiden Pfeile sind getrennt gezeichnet, ihre Richtung hat keine Bedeutung.` : "Detektor aus: Die Zeiger werden addiert, dann wird quadriert."}</p>
      <p className="sp-hinweis">Der Zeiger ist ein Pfeil: Seine Länge sagt, wie stark der Beitrag eines Spalts ist, seine Richtung, in welchem Takt die Welle ankommt. Der Beobachtungspunkt ist der Ort auf dem Schirm, für den die Pfeile gezeichnet sind.</p>
      <p className="sp-hinweis">Verschiebe den Beobachtungspunkt im Histogramm (antippen) oder mit dem Regler „Beobachtungspunkt“. In den Maxima zeigen die Teilzeiger in dieselbe Richtung, in den Minima gegeneinander.</p>
    </div>
  );
}

/** Abstand des Schirms aus dem Aufbau (Photonen 1,0 m, Elektronen 40 cm): derselbe Wert wie in Aufgabe und Auswertung */
const abstandText = (z: EinzelZustand): string => { const a = aufbau(z).a; return a >= 1 ? `${de(a, 1)} m` : `${Math.round(a * 100)} cm`; };

function Aufbauskizze({ z }: { z: EinzelZustand }) {
  const farbe = z.quelle === 0 ? spektralRgb(K.photon.farben[z.farbe]!.nm * 1e-9) : [0.45, 0.85, 1] as const;
  const c = `rgb(${Math.round(farbe[0] * 255)}, ${Math.round(farbe[1] * 255)}, ${Math.round(farbe[2] * 255)})`;
  return (
    <svg className="sp-svg" viewBox="0 0 460 178" role="img" aria-label={`Quelle für einzelne ${z.quelle === 0 ? "Photonen" : "Elektronen"}, Doppelspalt${z.detektor ? " mit Welcher-Weg-Detektor am oberen Spalt" : ""}, Schirm`}>
      <rect x={4} y={66} width={66} height={38} rx={6} fill={z.quelle === 0 ? "#6d28d9" : "#4b5563"} stroke="#10151b" strokeWidth={2} />
      <text x={37} y={91} textAnchor="middle" style={{ fill: "#fff" }} className="t19">Quelle</text>
      <line x1={70} y1={85} x2={190} y2={85} stroke={c} strokeWidth={2.5} strokeDasharray="2 7" />
      <rect x={190} y={10} width={9} height={52} fill="#4b5563" /><rect x={190} y={74} width={9} height={22} fill="#4b5563" /><rect x={190} y={108} width={9} height={52} fill="#4b5563" />
      <text x={194} y={174} textAnchor="middle" className="t19">Doppelspalt</text>
      {z.detektor && <g><circle cx={168} cy={68} r={12} fill="#f4c542" stroke="#10151b" strokeWidth={2} /><circle cx={168} cy={68} r={4} fill="#10151b" /><text x={150} y={46} textAnchor="end" className="t19">Detektor</text></g>}
      <path d="M 199 70 Q 300 50 400 40" fill="none" stroke={c} strokeWidth={1.5} opacity={0.6} /><path d="M 199 100 Q 300 110 400 125" fill="none" stroke={c} strokeWidth={1.5} opacity={0.6} />
      <rect x={400} y={14} width={10} height={142} fill="#8aa2b8" />
      <text x={405} y={174} textAnchor="middle" className="t19">Schirm</text>
      <text x={300} y={22} textAnchor="middle" className="t19">Abstand <tspan className="kursiv">a</tspan> = {abstandText(z)}</text>
    </svg>
  );
}
