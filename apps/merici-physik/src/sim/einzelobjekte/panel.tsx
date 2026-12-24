// Anzeige unter der Bühne: Kamerabild mit einzelnen Treffern (Leinwand) und Histogramm mit Skala gegen die berechnete Verteilung (Zeigerquadrat),
// Zeiger am Beobachtungspunkt, beim Strahlteiler die Zähler. Die Treffer kommen mit festem Zeitschritt der Uhr aus physik.ts.
import { useEffect, useRef, useState } from "react";
import { RichText } from "../../ui/content/richText";
import { sinWinkel, zeigerKette } from "../kern/welle";
import { useVorhersage } from "../ui/vorhersage";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import "./einzelobjekte.css";
import { K, Trefferliste, aufbau, einSpalt, anzeigeFarbe, erwartung, histogrammSaeulen, normalisiere, sichtbar, streifenStufe, trefferSchluessel, verteilung, zaehlAnteil, zaehlSchluessel, zaehlStand, zaehlung, zeigerQuadrat, type EinzelZustand } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");

export default function EinzelPanel(p: PanelProps) {
  const z = normalisiere(p.zustand);
  return z.versuch === 1 ? <Zaehlkarte z={z} lauf={p.gesperrt.includes("lauf") ? null : (n) => p.onAendern("lauf", n)} /> : <Bildkarten {...p} />;
}

function Zaehlkarte({ z, lauf }: { z: EinzelZustand; lauf: ((n: number) => void) | null }) {
  const n = zaehlung(z);
  const paar = z.kq === 1;
  const vorab = useVorhersage();
  const schluessel = zaehlSchluessel(z);
  const [, neuZeichnen] = useState(0);
  const [start, setStart] = useState<string | null>(null);
  // Zähler laufen zeitgerafft hoch: 1 s bis 100 s Messzeit dauern auf dem Bildschirm knapp 2 s
  useEffect(() => {
    if (start !== schluessel) return;
    zaehlStand.schluessel = schluessel;
    const beginn = Date.now();
    const takt = window.setInterval(() => {
      zaehlStand.anteil = Math.min(1, (Date.now() - beginn) / 1800);
      neuZeichnen((x) => x + 1);
      if (zaehlStand.anteil >= 1) window.clearInterval(takt);
    }, 60);
    return () => window.clearInterval(takt);
  }, [start, schluessel]);
  const anteil = zaehlAnteil(z);
  const fertig = anteil >= 1;
  const zahl = (v: number) => Math.round(v * anteil).toLocaleString("de-DE");
  const messen = () => {
    if (fertig && lauf) {
      const neu = z.lauf >= 20 ? 1 : z.lauf + 1;
      lauf(neu);
      const k = zaehlSchluessel({ ...z, lauf: neu });
      zaehlStand.anteil = 0;
      setStart(k);
    } else setStart(schluessel);
  };
  return (
    <div className="sim-panel s15">
      <section className="sp-karte eo-zaehlkarte" aria-labelledby="eo-zaehler">
        <h3 id="eo-zaehler" data-kurz="Zähler">Zähler, Messzeit {z.tor} s</h3>
        <div className="sp-knoepfe">
          <button type="button" className="sp-knopf" disabled={anteil > 0 && !fertig} onClick={messen}>{fertig ? "Neu messen" : "Messung starten"}</button>
          <span role="status">{anteil === 0 ? "Noch nicht gemessen." : fertig ? `Fertig nach ${z.tor} s.` : "Die Zähler laufen (zeitgerafft)."}</span>
        </div>
        <div className="sp-kasten eo-zaehler" aria-label="Zählergebnisse">
          {n.T !== null && <div><b>Auslöser T</b><span>{zahl(n.T)}</span></div>}
          <div><b>{paar ? "A mit T" : "Detektor A"}</b><span>{zahl(n.A)}</span></div>
          <div><b>{paar ? "B mit T" : "Detektor B"}</b><span>{zahl(n.B)}</span></div>
          <div><b>{paar ? "A und B mit T" : "A und B gleichzeitig"}</b><span>{zahl(n.AB)}</span></div>
          {!vorab && <div><b>zufällig erwartet</b><span>{fertig ? Math.round(n.zufall).toLocaleString("de-DE") : "?"}</span></div>}
        </div>
        {!vorab && <p className="eo-formel"><RichText text={paar ? "Zufällig erwartet, wenn A und B unabhängig wären: $N_{\\mathsf{zuf}} = \\frac{N_{A} \\cdot N_{B}}{N_{T}}$" : `Zufällig erwartet bei unabhängigem Ansprechen mit $\\tau = ${z.tau}\\,\\mathsf{ns}$: $N_{\\mathsf{zuf}} = \\frac{N_{A} \\cdot N_{B} \\cdot \\tau}{T}$`} /></p>}
      </section>
    </div>
  );
}

function Bildkarten({ zustand, uhr, onAendern, gesperrt }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const [vorhersage, setVorhersage] = useState(false);
  const [mitte, setMitte] = useState(false);
  const hell = z.rate === K.hell;
  const BINS = histogrammSaeulen(z);
  const einstellung = JSON.stringify([trefferSchluessel(z), z.rate]);
  const schluessel = trefferSchluessel(z) + ":" + uhr.epoche;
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
    uhr.schritt = (ds) => { if (rate.current === K.hell) return; rest.current += rate.current * ds; const m = Math.floor(rest.current); if (m > 0) { rest.current -= m; const l = liste.current?.l; if (l) { l.add(m); if (l.n >= K.maxTreffer) uhr.laeuft = false; } } };
    return () => { uhr.schritt = null; };
  }, [uhr]);

  const n = L.n;
  const erw = hell ? erwartung(z, 100000, BINS) : vorhersage && z.ablesen !== 1 ? erwartung(z, Math.max(n, 1), BINS) : null;
  const spitze = Math.max(1, ...(hell ? [] : Array.from(L.zaehler)), ...(erw ?? []));
  const sFreigabe = !gesperrt.includes("s");
  const stufe = streifenStufe(z);
  // Beim Einzelspalt liegen die Minima außerhalb der Vergrößerung
  const zoomAn = mitte && !einSpalt(z);

  return (
    <div className="sim-panel s15">
      <section className="sp-karte eo-bild" aria-labelledby="eo-bild">
        <h3 id="eo-bild" data-kurz="Kamerabild">Kamerabild und Histogramm</h3>
        <div className="eo-schirm"><Schirm z={z} L={L} n={n} mitte={zoomAn} /></div>
        <Histogramm z={z} L={L} erw={erw} spitze={spitze} mitte={zoomAn} hell={hell} punkt={sFreigabe} onS={(s) => { if (sFreigabe) onAendern("s", s); }} />
        <div className="sp-knoepfe" role="group" aria-label="Treffer und Darstellung">
          {!hell && [{ m: 100, name: "+100" }, { m: 1000, name: "+1000" }, { m: 10000, name: "+10 000" }].map((x) => <button key={x.m} type="button" className="sp-knopf" onClick={() => { const v = L.n; L.add(x.m); uhr.t += (L.n - v) / z.rate; uhr.aendere(); }}>{x.name}</button>)}
          {!einSpalt(z) && <button type="button" className={"sp-knopf" + (mitte ? " gewaehlt" : "")} aria-pressed={mitte} onClick={() => setMitte(!mitte)}>Mitte vergrößern</button>}
          {!hell && !gesperrt.includes("lauf") && <button type="button" className="sp-knopf" onClick={() => onAendern("lauf", z.lauf >= 20 ? 1 : z.lauf + 1)}>Neuer Durchlauf (jetzt Nr. {z.lauf})</button>}
          {!hell && z.ablesen !== 1 && <button type="button" className={"sp-knopf" + (vorhersage ? " gewaehlt" : "")} aria-pressed={vorhersage} onClick={() => setVorhersage(!vorhersage)}>{vorhersage ? "Rechnung aus" : "Rechnung zeigen"}</button>}
        </div>
        {!hell && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={1} /></BuehnenPlatz>}
        {!hell && <BuehnenPlatz ort="werte"><div className="sp-kasten" aria-label="Zähler">
          <div><b>Treffer</b><span>{n} Treffer</span></div>
          <div><b>Zeit</b><RichText text={`$t = ${tex(uhr.t, 1)}\\,\\mathsf{s}$`} /></div>
        </div></BuehnenPlatz>}
        <p className="sp-hinweis" role="status" aria-live="polite">{hell ? "Ohne Graufilter: Die Kamera sieht eine durchgehende Helligkeit." : verworfen && n === 0 ? "Neue Einstellung: Die bisherigen Treffer sind weg, das Bild entsteht neu." : n >= K.maxTreffer ? `Mehr als ${K.maxTreffer} Treffer speichert die Kamera nicht. Starte neu für ein frisches Bild.` : n === 0 ? "Noch kein Treffer. Starte die Quelle." : n < 30 ? "Die ersten Treffer liegen verstreut." : n < 1000 ? "Es kommen immer mehr Treffer dazu." : einSpalt(z) ? "Viele Treffer: ein breites mittleres Maximum mit schwachen Rändern." : stufe === "deutlich" ? "Viele Treffer: Es gibt Streifen mit hellen und dunklen Bereichen." : stufe === "schwach" ? "Viele Treffer: Die Streifen sind nur noch schwach zu erkennen." : "Viele Treffer: ein breiter Fleck ohne Streifen."}</p>
      </section>

      {!einSpalt(z) && <section className="sp-karte eo-zeiger" aria-labelledby="eo-zeiger">
        <h3 id="eo-zeiger" data-kurz="Zeiger">Zeiger am Beobachtungspunkt</h3>
        <div className="sp-knoepfe eo-punkt" role="group" aria-label="Beobachtungspunkt verschieben">
          {sFreigabe && <button type="button" className="sp-knopf" aria-label="Punkt nach links" onClick={() => onAendern("s", Math.max(-1, Number((z.s - 0.01).toFixed(2))))}>← Punkt</button>}
          {sFreigabe && <button type="button" className="sp-knopf" aria-label="Punkt nach rechts" onClick={() => onAendern("s", Math.min(1, Number((z.s + 0.01).toFixed(2))))}>Punkt →</button>}
          <strong>{z.detektor ? "Wahrscheinlichkeit an diesem Ort" : "Länge² der Summe"}: {de(zeigerQuadrat(z), 3)}</strong>
        </div>
        <Zeiger z={z} />
      </section>}
    </div>
  );
}

// ---------------------------------------------------------------------------

const css = (f: readonly [number, number, number], a: number) => `rgba(${Math.round(f[0] * 255)}, ${Math.round(f[1] * 255)}, ${Math.round(f[2] * 255)}, ${a})`;

function Schirm({ z, L, n, mitte }: { z: EinzelZustand; L: Trefferliste; n: number; mitte: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  /** schon gezeichnet: Liste, Treffer, Ausschnitt. Neue Treffer kommen dazu, ohne alles neu zu zeichnen */
  const stand = useRef<{ L: Trefferliste | null; n: number; mitte: boolean; hell: boolean }>({ L: null, n: 0, mitte: false, hell: false });
  const W = 460, H = 48;
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr; }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const alt = stand.current;
    const hell = z.rate === K.hell;
    // ab der Schwelle für kleinere Punkte oder bei neuem Bild alles neu zeichnen
    const weiter = !hell && alt.L === L && alt.mitte === mitte && alt.hell === hell && n >= alt.n && alt.n >= 3000;
    const ab = weiter ? alt.n : 0;
    stand.current = { L, n, mitte, hell };
    if (!weiter) { g.fillStyle = "#05080e"; g.fillRect(0, 0, W, H); }
    const farbe = anzeigeFarbe(z);
    const zoom = mitte ? 2 : 1;
    // Bildschirmkante x0 = 12 wie beim Histogramm darunter
    const xVon = (o: number) => 12 + ((o * zoom + 1) / 2) * (W - 24);
    if (hell) {
      const p = verteilung(z);
      const max = Math.max(...p);
      for (let px = 12; px < W - 12; px++) {
        const o = (((px - 12) / (W - 24)) * 2 - 1) / zoom;
        const v = p[Math.min(p.length - 1, Math.max(0, Math.floor(((o + 1) / 2) * p.length)))]! / max;
        g.fillStyle = css(farbe, v);
        g.fillRect(px, 0, 1.2, H);
      }
      return;
    }
    g.fillStyle = css(farbe, 0.55);
    const r = n > 3000 ? 0.9 : n > 400 ? 1.3 : 2;
    const hoehe = (i: number) => 4 + (((i * 2654435761) >>> 0) / 4294967296) * (H - 8);
    for (let i = ab; i < n; i++) {
      const x = xVon(L.orte[i]!);
      if (x < 12 || x > W - 12) continue;
      if (r < 1) g.fillRect(x - r, hoehe(i) - r, 2 * r, 2 * r);
      else { g.beginPath(); g.arc(x, hoehe(i), r, 0, 6.283); g.fill(); }
    }
    if (n > 0 && n < 400) {
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.beginPath(); g.arc(xVon(L.orte[n - 1]!), hoehe(n - 1), 3.5, 0, 6.283); g.fill();
    }
  }, [z, L, n, mitte]);
  return <canvas ref={cv} className="sp-leinwand sp-flach" style={{ aspectRatio: `${W} / ${H}` }} role="img" aria-label={z.rate === K.hell ? "Kamerabild: durchgehende Helligkeit" : `Kamerabild mit ${n} einzelnen Treffern${n > 200 ? (streifenStufe(z) === "deutlich" ? ", sie bilden Streifen" : streifenStufe(z) === "schwach" ? ", sie bilden schwache Streifen" : ", sie bilden einen breiten Fleck") : ""}`} />;
}

/** Skala: Hauptstriche (mit Zahl) und Nebenstriche in der Anzeigeeinheit */
function teilung(halb: number): { gross: number; klein: number } {
  return halb > 600 ? { gross: 200, klein: 50 } : halb > 300 ? { gross: 200, klein: 20 } : halb > 200 ? { gross: 100, klein: 20 } : halb > 100 ? { gross: 50, klein: 10 } : halb > 40 ? { gross: 20, klein: 5 } : halb > 8 ? { gross: 4, klein: 1 } : halb > 3 ? { gross: 2, klein: 0.5 } : { gross: 1, klein: 0.2 };
}

function Histogramm({ z, L, erw, spitze, mitte, hell, punkt, onS }: { z: EinzelZustand; L: Trefferliste; erw: number[] | null; spitze: number; mitte: boolean; hell: boolean; punkt: boolean; onS: (s: number) => void }) {
  const B = 460, H = 172, x0 = 12, x1 = B - 12, yU = H - 52, yO = 8;
  const A = aufbau(z);
  const zoom = mitte ? 2 : 1;
  const sx = (s: number) => x0 + ((s * zoom + 1) / 2) * (x1 - x0);
  const sy = (c: number) => yU - (c / (spitze * 1.12)) * (yU - yO);
  const BINS = L.bins;
  const bw = ((x1 - x0) / BINS) * zoom;
  const einheit = z.quelle === 0 ? "mm" : "µm";
  const f = z.quelle === 0 ? 1e3 : 1e6;
  const halb = (A.halb * f) / zoom;
  const { gross, klein } = teilung(halb);
  const striche: { v: number; lang: boolean }[] = [];
  for (let k = -Math.floor(halb / klein + 1e-6); k <= Math.floor(halb / klein + 1e-6); k++) {
    const v = k * klein;
    striche.push({ v, lang: Math.abs(v / gross - Math.round(v / gross)) < 1e-6 });
  }
  const px = (v: number) => (x0 + x1) / 2 + (v / halb) * ((x1 - x0) / 2);
  const clip = "eo-clip";
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Histogramm: Zahl der Treffer in ${BINS} schmalen Streifen des Schirms; Skala in ${einheit}`}
      style={{ touchAction: "manipulation", cursor: "pointer" }}
      onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); const pos = ((e.clientX - r.left) / r.width) * B; onS(Math.max(-1, Math.min(1, Number(((((pos - x0) / (x1 - x0)) * 2 - 1) / zoom).toFixed(2))))); }}>
      <clipPath id={clip}><rect x={x0} y={0} width={x1 - x0} height={yU + 1} /></clipPath>
      {striche.map((t) => <line key={"r" + t.v} x1={px(t.v)} y1={yO} x2={px(t.v)} y2={yU} stroke="var(--line)" strokeWidth={t.lang ? 1.2 : 0.5} />)}
      <g clipPath={`url(#${clip})`}>
        {!hell && Array.from(L.zaehler).map((c, i) => <rect key={i} x={sx(-1 + (2 * i) / BINS) + (bw > 4 ? 0.5 : 0.1)} y={sy(c)} width={Math.max(0.6, bw - (bw > 4 ? 1 : 0.2))} height={Math.max(0, yU - sy(c))} fill="#2563eb" opacity={0.85} />)}
        {erw && <polyline fill="none" stroke="#d97706" strokeWidth={2.4} points={erw.map((c, i) => `${sx(-1 + (2 * (i + 0.5)) / BINS).toFixed(1)},${sy(c).toFixed(1)}`).join(" ")} />}
        {punkt && !einSpalt(z) && <line x1={sx(z.s)} y1={yO} x2={sx(z.s)} y2={yU} stroke="#d23b2f" strokeWidth={2.2} strokeDasharray="5 4" />}
      </g>
      <line x1={x0} y1={yU} x2={x1} y2={yU} stroke="var(--ink)" strokeWidth={1.8} />
      {striche.map((t) => <line key={t.v} x1={px(t.v)} y1={yU} x2={px(t.v)} y2={yU + (t.lang ? 9 : 5)} stroke="var(--ink)" strokeWidth={t.lang ? 1.6 : 1} />)}
      {striche.filter((t) => t.lang && Math.abs(px(t.v) - (x0 + x1) / 2) < (x1 - x0) / 2 - 12).map((t) => <text key={t.v} x={px(t.v)} y={yU + 28} textAnchor="middle" className="t19">{de(t.v, gross < 1 ? 1 : 0)}</text>)}
      <text x={x1} y={H - 4} textAnchor="end" className="t19">Ort <tspan className="kursiv">s</tspan> in {einheit}, Nebenstrich {String(klein).replace(".", ",")}</text>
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
      <svg className="sp-svg" viewBox={`0 0 290 ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={getrennt ? `Zwei getrennte Teilzeiger, jeder mit dem Längenquadrat ${drei(l * l)}; die Längenquadrate werden addiert, die Wahrscheinlichkeit ist ${drei(P)}` : `Zwei Teilzeiger addiert zum resultierenden Zeiger mit Länge zum Quadrat ${drei(I2)}`}>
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
        <li>Wahrscheinlichkeit an diesem Ort: {!getrennt && "Länge² "}<b>{drei(P)}</b>{getrennt && D < 1 ? ` (Mischung nach der Güte ${Math.round(D * 100)} %)` : ""}</li>
        <li>Zum Vergleich: Im größten Maximum der Interferenz ist {getrennt ? "die Wahrscheinlichkeit" : "Länge²"} = <b>1</b>{vergroessert ? `. Die Pfeile sind hier um den Faktor ${drei(f)} vergrößert gezeichnet, damit du sie erkennst.` : " (der gepunktete Kreis zeigt diese Länge)"}</li>
      </ul>
      <p className="sp-hinweis" role="status">{D === 1 ? "Detektor an: Der Weg ist bekannt. Es gibt keinen Summenzeiger. Beide Pfeile starten getrennt im Ursprung, ihre Richtung hat keine Bedeutung. Die Wahrscheinlichkeiten (die Längen²) der beiden Wege addieren sich." : D > 0 ? `Detektor an (Güte ${Math.round(D * 100)} %): Der Weg ist nur teilweise bekannt. Das Ergebnis mischt die Interferenz mit der Summe der Wahrscheinlichkeiten. Die beiden Pfeile sind getrennt gezeichnet, ihre Richtung hat keine Bedeutung.` : "Detektor aus: Die Zeiger werden addiert, dann wird quadriert."}</p>
      <details className="eo-mehr">
        <summary>Was zeigt der Zeiger?</summary>
        <p>Der Zeiger ist ein Pfeil: Seine Länge sagt, wie stark der Beitrag eines Spalts ist, seine Richtung, in welchem Takt die Welle ankommt. Der Beobachtungspunkt ist der Ort auf dem Schirm, für den die Pfeile gezeichnet sind.</p>
        <p>Verschiebe den Beobachtungspunkt im Histogramm (antippen) oder mit den Tasten. In den Maxima zeigen die Teilzeiger in dieselbe Richtung, in den Minima gegeneinander.</p>
      </details>
    </div>
  );
}

