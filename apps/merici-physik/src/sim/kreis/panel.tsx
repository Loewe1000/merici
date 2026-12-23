// Anzeigen zum Zentralkraftgerät: Draufsicht (Bahn, Faden, Pfeile, Weg nach dem Schnitt), Lichtschranke und Kraftsensor.
import { anzeigeText, LICHTSCHRANKE } from "../kern/geraete";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { useVorhersage } from "../ui/vorhersage";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { SENSOR, SCHEIBE, gemesseneDauer, normalisiere, ort, radius, sensorKraft, type KreisZustand } from "./physik";

export default function KreisPanel({ zustand, uhr }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const vorher = useVorhersage();
  const F = sensorKraft(z);
  return (
    <div className="sim-panel" aria-label="Anzeigen zur Kreisbewegung">
      <section className="sp-karte" aria-labelledby="kr-oben">
        <h3 id="kr-oben">Draufsicht</h3>
        <Draufsicht z={z} t={uhr.t} />
        {z.versuch === 1 && <p>Zeitlupe: vierfach verlangsamt</p>}
        {!vorher && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.05} /></BuehnenPlatz>}
      </section>
      {z.versuch === 0 && (
        <section className="sp-karte" aria-labelledby="kr-werte">
          <h3 id="kr-werte">Messgeräte</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <DigitalAnzeige name="Lichtschranke: Umlaufdauer" wert={anzeigeText(gemesseneDauer(z), LICHTSCHRANKE.aufloesung)} einheit="s" />
            <DigitalAnzeige name="Kraftsensor in der Achse" wert={z.verdeckt || F === null ? null : anzeigeText(F, SENSOR.aufloesung)} einheit="N"
              zusatz={z.verdeckt ? "abgedeckt" : F === null ? "Messbereich 10 N überschritten" : undefined} />
          </div>
        </section>
      )}
    </div>
  );
}

/** Pfeil von (x1, y1) nach (x2, y2) in SVG-Einheiten */
function Pfeil({ x1, y1, x2, y2, farbe, name }: { x1: number; y1: number; x2: number; y2: number; farbe: string; name: string }) {
  const w = Math.atan2(y2 - y1, x2 - x1);
  const spitze = (d: number) => `${x2 - 11 * Math.cos(w + d)},${y2 - 11 * Math.sin(w + d)}`;
  return (
    <g stroke={farbe} fill={farbe}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="3.5" />
      <path d={`M${x2},${y2} L${spitze(0.45)} L${spitze(-0.45)} z`} stroke="none" />
      <text className="kursiv" x={x2 + 10 * Math.cos(w) + 4} y={y2 + 10 * Math.sin(w) + 5} fontSize="18" stroke="none">{name}</text>
    </g>
  );
}

function Draufsicht({ z, t }: { z: KreisZustand; t: number }) {
  const S = 340; // Pixel je Meter
  const M = 180;
  const p = (x: number, y: number): [number, number] => [M + S * x, M - S * y];
  const o = ort(z, t);
  const [kx, ky] = p(o.x, o.y);
  const spur = o.frei ? [ort(z, SCHEIBE.schnitt - 1e-6), o].map((q) => p(q.x, q.y)) : null;
  const tempo = Math.hypot(o.vx, o.vy) || 1;
  return (
    <svg className="sp-svg" viewBox="0 0 360 360" style={{ maxWidth: 340, margin: "0 auto", display: "block" }} role="img"
      aria-label={o.frei ? "Draufsicht: Der Faden ist durch, die Scheibe läuft weiter. Ihre Spur ist eingezeichnet." : "Draufsicht: Der Körper läuft gegen den Uhrzeigersinn um die Mitte."}>
      <circle cx={M} cy={M} r={S * radius(z)} fill="none" stroke="var(--line-strong)" strokeDasharray="5 6" strokeWidth="1.5" />
      {z.versuch === 0 && <line x1={p(-0.45 * (o.x / radius(z)), -0.45 * (o.y / radius(z)))[0]} y1={p(-0.45 * (o.x / radius(z)), -0.45 * (o.y / radius(z)))[1]} x2={p(0.45 * (o.x / radius(z)), 0.45 * (o.y / radius(z)))[0]} y2={p(0.45 * (o.x / radius(z)), 0.45 * (o.y / radius(z)))[1]} stroke="var(--line-strong)" strokeWidth="9" opacity="0.55" />}
      {!o.frei && <line x1={M} y1={M} x2={kx} y2={ky} stroke="currentColor" strokeWidth="1.6" />}
      {spur && <line x1={spur[0]![0]} y1={spur[0]![1]} x2={spur[1]![0]} y2={spur[1]![1]} stroke="#d97706" strokeWidth="3" />}
      {spur && <circle cx={spur[0]![0]} cy={spur[0]![1]} r="4" fill="#d97706" />}
      <circle cx={M} cy={M} r="6" fill="currentColor" />
      <circle cx={kx} cy={ky} r="13" fill="#2f6db5" />
      {z.pfeile === 1 && <Pfeil x1={kx} y1={ky} x2={kx + (62 * o.vx) / tempo} y2={ky - (62 * o.vy) / tempo} farbe="#138a5c" name="v" />}
      {z.pfeile === 1 && !o.frei && <Pfeil x1={kx} y1={ky} x2={kx + (M - kx) * 0.6} y2={ky + (M - ky) * 0.6} farbe="#d23b2f" name="F" />}
    </svg>
  );
}
