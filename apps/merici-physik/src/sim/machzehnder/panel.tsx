// Anzeigen zum Mach-Zehnder-Interferometer: Leistungsmesser (Laser), Zähler mit Messzeit oder Photon für Photon, und die Zeiger beider Arme.
// Vor dem Festlegen einer Vorhersage zeigt die Anzeige nichts, was die Antwort verrät.
import { useEffect, useRef, useState } from "react";
import { useVorhersage } from "../ui/vorhersage";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import "./machzehnder.css";
import { K, einzelKlicks, klickFolge, normalisiere, wahrscheinlich, wege, zaehler, type Klick, type MzZustand, type Weg, type Zaehlung } from "./physik";

const ARM1 = "#2563eb", ARM2 = "#138a5c", SUMME = "#d23b2f";
const de = (v: number, stellen = 0) => v.toFixed(stellen).replace(".", ",");
const tsd = (v: number) => v.toLocaleString("de-DE");
const zahl = { fontSize: "1.6rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" as const };

function Balken({ name, anteil, text }: { name: string; anteil: number; text: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0" }}>
      <b style={{ width: 28 }}>{name}</b>
      <span style={{ flex: 1, height: 20, borderRadius: 6, border: "2px solid var(--line-strong)", overflow: "hidden" }}>
        <span style={{ display: "block", height: "100%", width: `${Math.min(100, 100 * anteil)}%`, background: SUMME }} />
      </span>
      <output style={{ ...zahl, minWidth: 92, textAlign: "right" }} aria-label={`${name}: ${text}`}>{text}</output>
    </div>
  );
}

/** Die letzten Klicks der Reihe nach, damit man sieht, ob es eine Regel gibt */
function Reihe({ folge, name, blass }: { folge: Klick[]; name: string; blass?: boolean }) {
  return (
    <div style={{ opacity: blass ? 0.5 : 1, margin: "4px 0" }}>
      <span className="sp-hinweis">{name}:</span>
      <div role="img" aria-label={`${name}: ${folge.map((k) => (k.det ? `D${k.det}` : "kein Klick")).join(", ")}`} style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
        {folge.map((k, i) => (
          <span key={i} style={{ width: 20, height: 20, borderRadius: "50%", display: "inline-grid", placeItems: "center", fontSize: 13, fontWeight: 700, color: "#fff", background: k.det === 1 ? ARM1 : k.det === 2 ? "#b45309" : "#64748b" }}>{k.det || "×"}</span>
        ))}
      </div>
    </div>
  );
}

function Klicktafel({ titel, g }: { titel?: string; g: Zaehlung }) {
  return (
    <div style={{ flex: "1 1 230px", minWidth: 0 }}>
      {titel && <p style={{ margin: "2px 0", fontWeight: 700 }}>{titel}: {tsd(g.n)} Photonen</p>}
      <Balken name="D1" anteil={g.n ? g.d1 / g.n : 0} text={tsd(g.d1)} />
      <Balken name="D2" anteil={g.n ? g.d2 / g.n : 0} text={tsd(g.d2)} />
    </div>
  );
}

export default function MachZehnderPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const vor = useVorhersage();
  const einzeln = z.q !== 0 && z.modus === 1;
  // eine andere Einstellung ist ein neuer Versuch: die Zähler beginnen bei null
  const einstellung = `${z.q}:${z.d}:${z.bs2}:${z.sperre}:${z.pf}:${z.theta}:${z.rad}`;
  const vorher = useRef(einstellung);
  const [alt, setAlt] = useState<Klick[]>([]);
  useEffect(() => {
    if (vorher.current === einstellung) return;
    vorher.current = einstellung;
    setAlt([]);
    if (einzeln && z.n > 0 && !gesperrt.includes("n")) onAendern("n", 0);
  }, [einstellung, einzeln, z.n, gesperrt, onAendern]);

  const neuerLauf = () => onAendern("lauf", z.lauf >= 9999 ? 1 : z.lauf + 1);
  let inhalt;
  if (z.q === 0) {
    const [p1, p2] = wahrscheinlich(z);
    inhalt = vor ? <p>Die Leistungsmesser bleiben aus, bis du dich festgelegt hast.</p> : (
      <>
        <p>Anteil der Laserleistung, der ankommt:</p>
        <Balken name="D1" anteil={p1} text={`${de(100 * p1)} %`} />
        <Balken name="D2" anteil={p2} text={`${de(100 * p2)} %`} />
      </>
    );
  } else if (einzeln) {
    const k = einzelKlicks(z);
    const n = k.mit.n + k.ohne.n;
    const weg = k.mit.weg + k.ohne.weg;
    inhalt = (
      <>
        <div className="sp-knoepfe" role="group" aria-label="Photonen aussenden">
          {[1, 10, 100, 1000].map((m) => <button key={m} type="button" className="sp-knopf" disabled={vor || z.n >= K.nMax} onClick={() => onAendern("n", Math.min(K.nMax, z.n + m))}>+{tsd(m)}</button>)}
          <button type="button" className="sp-knopf" disabled={vor || z.n === 0} onClick={() => { setAlt(klickFolge(z)); onAendern("n", 0); neuerLauf(); }}>Auf 0</button>
        </div>
        <p role="status" style={{ margin: "6px 0" }}>Ausgesendet: <b>{tsd(n)}</b> Photonen{weg > 0 ? `, davon ${tsd(weg)} ohne Klick (vorher geschluckt)` : ""}.</p>
        {z.bs2 === 2 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            <Klicktafel titel="Teiler 2 drin" g={k.mit} />
            <Klicktafel titel="Teiler 2 draußen" g={k.ohne} />
          </div>
        ) : <Klicktafel g={z.bs2 ? k.mit : k.ohne} />}
        {z.bs2 !== 2 && !vor && z.n > 0 && <Reihe folge={klickFolge(z)} name="Letzte Klicks" />}
        {z.bs2 !== 2 && !vor && alt.length > 0 && <Reihe folge={alt} name="Vor dem letzten „Auf 0“" blass />}
      </>
    );
  } else {
    const [n1, n2] = zaehler(z);
    inhalt = vor ? <p>Die Zähler bleiben aus, bis du dich festgelegt hast.</p> : (
      <>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <DigitalAnzeige name={`D1 in ${z.tor} s`} wert={String(n1)} einheit="Klicks" />
          <DigitalAnzeige name={`D2 in ${z.tor} s`} wert={String(n2)} einheit="Klicks" />
        </div>
        <div className="sp-knoepfe" role="group" aria-label="Zählen">
          <button type="button" className="sp-knopf" onClick={neuerLauf}>Neu zählen</button>
          <button type="button" className={"sp-knopf" + (z.zu ? " gewaehlt" : "")} aria-pressed={z.zu === 1} onClick={() => onAendern("zu", z.zu ? 0 : 1)}>Quelle zu</button>
        </div>
        {z.zu === 1 && <p role="status" style={{ margin: "4px 0" }}>Die Quelle ist zu: Das ist der Untergrund.</p>}
      </>
    );
  }

  return (
    <div className="sim-panel s15 mz">
      <section className="sp-karte" aria-labelledby="mz-det">
        <h3 id="mz-det">{z.q === 0 ? "Leistungsmesser" : "Zähler"}</h3>
        {inhalt}
      </section>
      {z.zg === 1 && !vor && (
        <section className="sp-karte" aria-labelledby="mz-zeiger">
          <h3 id="mz-zeiger">Zeiger beider Arme</h3>
          <ZeigerKarte z={z} />
        </section>
      )}
    </div>
  );
}

const betrag = (w: Weg) => Math.hypot(w[0][0], w[0][1], w[1][0], w[1][1]);

/** Zeiger eines Wegs als Pfeil: Länge aus beiden Polarisationsanteilen, Richtung aus der Phase (beide Anteile haben dieselbe oder die entgegengesetzte) */
function pfeil(w: Weg): [number, number] {
  const k = Math.abs(w[0][0]) + Math.abs(w[0][1]) >= Math.abs(w[1][0]) + Math.abs(w[1][1]) ? 0 : 1;
  const l = Math.hypot(w[k][0], w[k][1]);
  return l < 1e-9 ? [0, 0] : [(w[k][0] / l) * betrag(w), (w[k][1] / l) * betrag(w)];
}
/** Sind die Polarisationen der beiden Wege gleich (dann addierbar), senkrecht zueinander oder dazwischen? */
function richtung(a: Weg, b: Weg): number {
  const la = betrag(a), lb = betrag(b);
  if (la < 1e-9 || lb < 1e-9) return 1;
  const re = a[0][0] * b[0][0] + a[0][1] * b[0][1] + a[1][0] * b[1][0] + a[1][1] * b[1][1];
  const im = a[0][0] * b[0][1] - a[0][1] * b[0][0] + a[1][0] * b[1][1] - a[1][1] * b[1][0];
  return Math.hypot(re, im) / (la * lb);
}

/** Zeiger als Pfeil mit Spitze (Bildschirmkoordinaten) */
function Strich({ x1, y1, x2, y2, farbe, breit = 5, strich }: { x1: number; y1: number; x2: number; y2: number; farbe: string; breit?: number; strich?: string }) {
  if (Math.hypot(x2 - x1, y2 - y1) < 8) return <circle cx={x2} cy={y2} r={5} fill={farbe} />;
  const a = Math.atan2(y2 - y1, x2 - x1), k = 13;
  const p = (w: number) => `${x2 - k * Math.cos(a + w)},${y2 - k * Math.sin(a + w)}`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2 - (k - 3) * Math.cos(a)} y2={y2 - (k - 3) * Math.sin(a)} stroke={farbe} strokeWidth={breit} strokeDasharray={strich} />
      <path d={`M${x2},${y2}L${p(0.45)}L${p(-0.45)}Z`} fill={farbe} />
    </g>
  );
}

function ZeigerKarte({ z }: { z: MzZustand }) {
  if (z.bs2 === 2) return <p>Für jedes Photon gilt die Stellung, die der Zufall für dieses Photon wählt.</p>;
  const w = wege(z);
  const p = wahrscheinlich(z);
  const ausgang = (paar: [Weg, Weg], P: number, name: string, cx: number) => {
    const M = 170, cy = 76;
    const [a, b] = paar;
    const gleich = richtung(a, b);
    const va = pfeil(a), vb = pfeil(b);
    const q = (v: Weg) => betrag(v) ** 2;
    const addierbar = gleich > 0.999;
    // liegen beide Zeiger auf einer Geraden, werden sie nebeneinander gezeichnet (sonst verdeckt einer den anderen)
    const la = Math.hypot(va[0], va[1]);
    const gerade = la > 1e-9 && Math.abs(va[0] * vb[1] - va[1] * vb[0]) < 0.02;
    const nx = gerade ? (va[1] / la) * 9 : 0, ny = gerade ? (va[0] / la) * 9 : 0;
    // die Figur (Start, Spitze von Arm 1, Summe) sitzt in der Mitte ihrer Spalte
    const mitte = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
    const punkte = addierbar ? [[0, 0], va, [va[0] + vb[0], va[1] + vb[1]]] : [[0, 0], [Math.max(betrag(a), betrag(b)), 0]];
    const ox = cx - M * mitte(punkte.map((q2) => q2[0]!)), oy = cy + M * mitte(punkte.map((q2) => q2[1]!));
    const ax = ox + va[0] * M, ay = oy - va[1] * M, sx = ax + vb[0] * M, sy = ay - vb[1] * M;
    return (
      <g>
        <text x={cx} y={18} textAnchor="middle" className="t19">{name}</text>
        <circle cx={ox} cy={oy} r={4} fill="currentColor" />
        {addierbar ? (
          <>
            {betrag(a) > 1e-9 && <Strich x1={ox - nx} y1={oy - ny} x2={ax - nx} y2={ay - ny} farbe={ARM1} />}
            {betrag(b) > 1e-9 && <Strich x1={ax + nx} y1={ay + ny} x2={sx + nx} y2={sy + ny} farbe={ARM2} />}
            <Strich x1={ox} y1={oy} x2={sx} y2={sy} farbe={SUMME} breit={3} strich="7 4" />
          </>
        ) : (
          <>
            <Strich x1={ox} y1={oy - 14} x2={ox + betrag(a) * M} y2={oy - 14} farbe={ARM1} />
            <Strich x1={ox} y1={oy + 14} x2={ox + betrag(b) * M} y2={oy + 14} farbe={ARM2} />
          </>
        )}
        <text x={cx} y={146} textAnchor="middle" className="t19">{!addierbar ? (gleich < 0.001 ? `${de(q(a), 3)} + ${de(q(b), 3)}` : "teils addierbar") : P < 0.005 ? "heben sich auf" : ""}</text>
        <text x={cx} y={170} textAnchor="middle" className="t19">P = {de(P, 2)}</text>
      </g>
    );
  };
  return (
    <>
      <svg className="sp-svg" viewBox="0 0 440 178" role="img" aria-label={`Zeiger an den Ausgängen. Wahrscheinlichkeit für einen Klick an D1 ${de(p[0], 2)}, an D2 ${de(p[1], 2)}.`} style={{ width: "100%", maxWidth: 560 }}>
        {ausgang(w.d1, p[0], "Ausgang D1", 110)}
        {ausgang(w.d2, p[1], "Ausgang D2", 330)}
      </svg>
      <p className="sp-hinweis" style={{ margin: 0 }}><span style={{ color: ARM1, fontWeight: 700 }}>Blau</span>: Weg über Arm 1. <span style={{ color: ARM2, fontWeight: 700 }}>Grün</span>: Weg über Arm 2. <span style={{ color: SUMME, fontWeight: 700 }}>Rot</span>: Summe. <i>P</i>: Wahrscheinlichkeit je Photon.</p>
    </>
  );
}
