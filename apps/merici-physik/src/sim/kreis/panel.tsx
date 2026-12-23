// Anzeigen zum Zentralkraftgerät: Draufsicht (Bahn, Faden, Pfeile, Weg nach dem Schnitt), Lichtschranke und Kraftsensor.
import { anzeigeText, LICHTSCHRANKE } from "../kern/geraete";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { useVorhersage } from "../ui/vorhersage";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { SENSOR, SCHEIBE, gemesseneDauer, kraft, normalisiere, ort, radius, sensorKraft, type KreisZustand } from "./physik";
import "./kreis.css";

export default function KreisPanel({ zustand, uhr }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const vorher = useVorhersage();
  const F = sensorKraft(z);
  return (
    <div className="sim-panel kr" aria-label="Anzeigen zur Kreisbewegung">
      <section className="sp-karte kr-oben" aria-labelledby="kr-oben">
        <h3 id="kr-oben">Draufsicht</h3>
        <Draufsicht z={z} t={uhr.t} />
        {z.versuch === 1 && <p>Zeitlupe: vierfach verlangsamt</p>}
        {z.pfeile === 1 && <p className="sp-hinweis">{z.verdeckt ? "Der gestrichelte Pfeil für F zeigt nur die Richtung." : "Je länger ein Pfeil, desto größer v oder F."}</p>}
        {!vorher && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.05} /></BuehnenPlatz>}
      </section>
      {z.versuch === 0 && (
        <section className="sp-karte kr-werte" aria-labelledby="kr-werte">
          <h3 id="kr-werte">Messgeräte</h3>
          <div className="kr-anzeigen">
            <DigitalAnzeige name="Lichtschranke: Umlaufdauer" wert={anzeigeText(gemesseneDauer(z), LICHTSCHRANKE.aufloesung)} einheit="s" />
            <DigitalAnzeige name="Kraftsensor in der Achse" wert={z.verdeckt || F === null ? null : anzeigeText(F, SENSOR.aufloesung)} einheit="N"
              zusatz={z.verdeckt ? "abgedeckt" : F === null ? "Messbereich 10 N überschritten" : undefined} />
          </div>
        </section>
      )}
    </div>
  );
}

/** Fester Maßstab der Pfeile (SVG-Einheiten je m/s und je N). Begrenzt nur für Extremwerte, damit nichts aus dem Bild läuft. */
const JE_V = 34;
const JE_N = 28;
const V_MAX = 120;
/** Radius des gezeichneten Körpers; die Pfeile beginnen knapp außerhalb, damit auch kurze ganz zu sehen sind */
const KOERPER = 8;
const AB = KOERPER + 1;
/** Länge eines Pfeils, der nur die Richtung zeigt */
const NUR_RICHTUNG = 60;

/** Pfeil von (x1, y1) nach (x2, y2) in SVG-Einheiten; `seite` setzt den Namen neben die Mitte statt hinter die Spitze */
function Pfeil({ x1, y1, x2, y2, farbe, name, seite, gestrichelt }: { x1: number; y1: number; x2: number; y2: number; farbe: string; name: string; seite?: [number, number]; gestrichelt?: boolean }) {
  const w = Math.atan2(y2 - y1, x2 - x1);
  const kopf = Math.min(12, 0.6 * Math.hypot(x2 - x1, y2 - y1));
  const spitze = (d: number) => `${x2 - kopf * Math.cos(w + d)},${y2 - kopf * Math.sin(w + d)}`;
  const [tx, ty] = seite ? [(x1 + x2) / 2 + 16 * seite[0], (y1 + y2) / 2 + 16 * seite[1]] : [x2 + 14 * Math.cos(w), y2 + 14 * Math.sin(w)];
  return (
    <g stroke={farbe} fill={farbe}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="4" strokeDasharray={gestrichelt ? "7 5" : undefined} />
      <path d={`M${x2},${y2} L${spitze(0.45)} L${spitze(-0.45)} z`} stroke="none" />
      <text className="kursiv" x={tx} y={ty + 6} textAnchor="middle" stroke="none">{name}</text>
    </g>
  );
}

function Draufsicht({ z, t }: { z: KreisZustand; t: number }) {
  const S = 320; // Einheiten je Meter
  const M = 180;
  const p = (x: number, y: number): [number, number] => [M + S * x, M - S * y];
  const o = ort(z, t);
  const [kx, ky] = p(o.x, o.y);
  const spur = o.frei ? [ort(z, SCHEIBE.schnitt - 1e-6), o].map((q) => p(q.x, q.y)) : null;
  const tempo = Math.hypot(o.vx, o.vy) || 1;
  // Einheitsvektoren in Bildkoordinaten: in Fahrtrichtung und zur Mitte
  const fahrt = [o.vx / tempo, -o.vy / tempo] as const;
  const mitte = [(M - kx) / (S * radius(z)), (M - ky) / (S * radius(z))] as const;
  const lv = Math.min(V_MAX, JE_V * tempo);
  const lF = z.verdeckt ? NUR_RICHTUNG : JE_N * Math.min(SENSOR.max, kraft(z));
  // Halbe Breite des Ausschnitts: so eng wie möglich, je Aufbau fest (nicht je Einstellung), damit man vergleichen kann.
  // Gerät: längster v-Pfeil am größten Radius. Scheibe: Spur nach dem Schnitt, mit Pfeil entsprechend weiter.
  const halb = z.versuch === 0 ? 172 : z.pfeile === 1 ? 205 : 138;
  return (
    <svg className="sp-svg" viewBox={`${M - halb} ${M - halb} ${2 * halb} ${2 * halb}`} role="img"
      aria-label={o.frei ? "Draufsicht: Der Faden ist durch, die Scheibe läuft weiter. Ihre Spur ist eingezeichnet." : "Draufsicht: Der Körper läuft gegen den Uhrzeigersinn um die Mitte."}>
      <circle cx={M} cy={M} r={S * radius(z)} fill="none" stroke="var(--line-strong)" strokeDasharray="5 6" strokeWidth="1.5" />
      {z.versuch === 0 && <line x1={M - 0.45 * S * -mitte[0]} y1={M - 0.45 * S * -mitte[1]} x2={M + 0.45 * S * -mitte[0]} y2={M + 0.45 * S * -mitte[1]} stroke="var(--line-strong)" strokeWidth="9" opacity="0.55" />}
      {!o.frei && <line x1={M} y1={M} x2={kx} y2={ky} stroke="currentColor" strokeWidth="1.6" />}
      {spur && <line x1={spur[0]![0]} y1={spur[0]![1]} x2={spur[1]![0]} y2={spur[1]![1]} stroke="#d97706" strokeWidth="3" />}
      {spur && <circle cx={spur[0]![0]} cy={spur[0]![1]} r="4" fill="#d97706" />}
      <circle cx={M} cy={M} r="6" fill="currentColor" />
      <circle cx={kx} cy={ky} r={KOERPER} fill="#2f6db5" />
      {z.pfeile === 1 && <Pfeil x1={kx + AB * fahrt[0]} y1={ky + AB * fahrt[1]} x2={kx + (AB + lv) * fahrt[0]} y2={ky + (AB + lv) * fahrt[1]} farbe="#138a5c" name="v" />}
      {z.pfeile === 1 && !o.frei && <Pfeil x1={kx + AB * mitte[0]} y1={ky + AB * mitte[1]} x2={kx + (AB + lF) * mitte[0]} y2={ky + (AB + lF) * mitte[1]} farbe="#d23b2f" name="F" seite={[-fahrt[0], -fahrt[1]]} gestrichelt={z.verdeckt === 1} />}
    </svg>
  );
}
