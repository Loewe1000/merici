// Anzeigen zum Pendel: Stoppuhr (von Hand), t-y-Diagramm des Bewegungssensors, Zeiger und Energiebalken. Welche Karten es gibt, legt der Zustand fest.
import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Kurvenbild, type Punkte, type Reihe } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { useVorhersage } from "../ui/vorhersage";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import { auslenkung, einschwingzeit, energien, normalisiere, omega0, type PendelZustand } from "./physik";
import { Zeiger } from "./zeiger";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",").replace("-", "−");

export default function PendelPanel({ zustand, uhr, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const vorher = useVorhersage();
  // Vergleichskurve: die Einstellung beim Öffnen
  const anfang = useRef(z);
  if (anfang.current.versuch !== z.versuch) anfang.current = z;
  // Aufgebaut hat sich die Schwingung erst nach der Einschwingzeit. Die Startfrequenz zählt nicht: So klappt die Aufgabe nicht von selbst zu
  const eingeschwungen = z.versuch === 2 && z.fE !== anfang.current.fE && uhr.t >= einschwingzeit(z) ? z.fE : 0;
  useEffect(() => {
    if (z.eingeschwungen !== eingeschwungen) onAendern("eingeschwungen", eingeschwungen);
  }, [z.eingeschwungen, eingeschwungen, onAendern]);
  return (
    <div className="sim-panel" aria-label="Anzeigen zum Pendel">
      {z.sensor === 0 ? <Stoppuhr z={z} uhr={uhr} onAendern={onAendern} /> : (
        <>
          <Diagramm z={z} a={anfang.current} uhr={uhr} vorher={vorher} />
          {z.versuch !== 2 && !z.gipfel && (
            <section className="sp-karte" aria-labelledby="pd-zeiger">
              <h3 id="pd-zeiger">Zeiger</h3>
              <Zeiger winkel={omega0(z) * uhr.t} laenge={z.A} max={0.065} beschreibung="Ein Zeiger, der gleichmäßig umläuft. Seine Höhe ist die Auslenkung." />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Diagramm({ z, a, uhr, vorher }: { z: PendelZustand; a: PendelZustand; uhr: PanelProps["uhr"]; vorher: boolean }) {
  const t = uhr.t;
  // Zum Ablesen der Gipfelzeit ein kurzes Zeitfenster; beim Dämpfungsversuch kurz, damit die ersten Gipfel groß sind
  const W = z.gipfel === 1 ? 2 : z.energie || z.gipfel === 2 ? 3 : z.versuch === 1 ? 6 : 4;
  const t0 = Math.max(0, t - W);
  const kurve = (s: PendelZustand, bis: number): Punkte => Array.from({ length: 241 }, (_, k) => { const x = t0 + ((bis - t0) * k) / 240; return [x, auslenkung(s, x) * 100] as [number, number]; });
  const anders = !z.gipfel && (a.A !== z.A || a.m !== z.m || a.daempfer !== z.daempfer);
  const reihen: Reihe[] = [
    ...(anders && z.versuch !== 2 && !z.verdeckt ? [{ name: "vorher", farbe: "#6b7280", art: "gestrichelt" as const, punkte: kurve(a, t0 + W) }] : []),
    { name: "y", farbe: "#2563eb", punkte: t > 0 ? kurve(z, t) : [] },
  ];
  const max = z.versuch === 2 ? 8 : z.energie ? 6 : 7;
  const bereit = z.versuch === 2 && t >= einschwingzeit(z);
  return (
    <section className="sp-karte" aria-labelledby="pd-ty">
      <h3 id="pd-ty">{z.versuch === 0 && z.daempfer === 2 ? "Kraftsensor: Auslenkung" : "Bewegungssensor"}</h3>
      <Kurvenbild titel="Diagramm: Auslenkung gegen Zeit" reihen={reihen} x={{ min: t0, max: t0 + W }} y={{ min: -max, max }}
        marken={t > 0 ? [{ x: t, y: auslenkung(z, t) * 100, farbe: "#d23b2f" }] : []} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "y", einheit: "cm" }} yFein />
      {z.energie === 1 && <Energie z={z} t={t} />}
      {!vorher && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.02} /></BuehnenPlatz>}
      {z.versuch === 2 && <p className="sp-hinweis" role="status">{bereit ? "Die Ausschläge bleiben jetzt gleich." : "Die Schwingung baut sich noch auf."}</p>}
      {anders && z.versuch !== 2 && !z.verdeckt && <p className="sp-hinweis">Gestrichelt: die Einstellung vom Anfang.</p>}
    </section>
  );
}

/** Handstoppuhr: Start und Stopp drückt das Kind selbst, gemessen wird die Zeit der laufenden Schwingung */
function Stoppuhr({ z, uhr, onAendern }: { z: PendelZustand; uhr: PanelProps["uhr"]; onAendern: PanelProps["onAendern"] }) {
  const [ab, setAb] = useState<number | null>(null);
  const aufbau = `${z.feder}|${z.m}|${z.A}|${z.l}|${z.perioden}`;
  const letzter = useRef(aufbau);
  // Anderer Aufbau: Die alte Zeit gehört nicht mehr dazu
  useEffect(() => {
    if (letzter.current === aufbau) return;
    letzter.current = aufbau;
    setAb(null);
    onAendern("stopp", 0);
  }, [aufbau, onAendern]);
  // Nach einem Neustart der Uhr (Zeit kleiner als die Startzeit) beginnt auch die Stoppuhr neu
  const laeuft = ab !== null && uhr.t >= ab;
  const wert = laeuft ? uhr.t - ab : z.stopp;
  const druecken = () => {
    if (laeuft) { onAendern("stopp", Number((uhr.t - ab).toFixed(2))); setAb(null); }
    else { onAendern("stopp", 0); setAb(uhr.t); }
  };
  return (
    <section className="sp-karte" aria-labelledby="pd-uhr">
      <h3 id="pd-uhr">Stoppuhr</h3>
      <DigitalAnzeige name={`Zeit für ${z.perioden} ${z.perioden === 1 ? "Schwingung" : "Schwingungen"}`} wert={de(wert, 2)} einheit="s" />
      <div className="sp-knoepfe">
        <button type="button" className="sp-knopf" onClick={druecken} style={{ minWidth: 180, minHeight: 64, fontSize: "1.2rem" }}>
          {laeuft ? <><Square size={20} aria-hidden="true" /> Stopp</> : <><Play size={20} aria-hidden="true" /> Start</>}
        </button>
      </div>
      <p className="sp-hinweis">Zähle jeden Durchgang an der Marke „Mitte“ nach oben: null beim Start, dann eins, zwei, drei.</p>
    </section>
  );
}

function Energie({ z, t }: { z: PendelZustand; t: number }) {
  const e = energien(z, t);
  const max = e.anfang || 1;
  const zeile = (name: string, v: number, farbe: string) => (
    <div style={{ display: "grid", gridTemplateColumns: "11rem 1fr", gap: 8, alignItems: "center", fontSize: ".85rem", lineHeight: 1.25 }}>
      <span>{name}</span>
      <span style={{ display: "block", height: 10, background: "var(--line)", borderRadius: 4 }}>
        <span style={{ display: "block", height: "100%", width: `${Math.min(100, (100 * v) / max)}%`, background: farbe, borderRadius: 4 }} />
      </span>
    </div>
  );
  return (
    <div role="group" aria-label="Energie" style={{ flex: "none", margin: "2px 0 4px" }}>
      {zeile("Lage und Spannung", e.spann, "#2563eb")}
      {zeile("Bewegung", e.kin, "#138a5c")}
      {zeile("Summe", e.summe, "#d97706")}
    </div>
  );
}
