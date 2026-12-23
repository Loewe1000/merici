// Anzeige unter der Bühne: Zählgerät mit Torzeit (Schiene, Magnet), Zählfenster beim Zerfall, Impulshöhenspektrum des Halbleiterdetektors.
// Nichts rechnet hier: Die Werte kommen aus physik.ts, die Zeit aus der Uhr des Players.
import { useEffect, useState, type ReactNode } from "react";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import { Kurvenbild, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { useVorhersage } from "../ui/vorhersage";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { K, fenster, fensterZahl, normalisiere, nullmessung, spektrum, zaehlung, type RaZustand } from "./physik";

export default function RadioaktivitaetPanel({ zustand, gesperrt, uhr, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const vorher = useVorhersage();
  const [nullLauf, setNullLauf] = useState<number | null>(null);
  const warten = z.versuch === 2 && z.warten === 1;
  useEffect(() => {
    if (!warten) return;
    uhr.laeuft = false;
    uhr.zuruecksetzen();
  }, [warten, uhr]);
  const starten = () => {
    onAendern("warten", 0);
    uhr.laeuft = true;
    uhr.aendere();
  };
  const nullmessen = z.netto === 1 && !vorher && (
    <div className="sp-knoepfe" role="group" aria-label="Nullmessung ohne Präparat">
      <button type="button" className="sp-knopf" onClick={() => setNullLauf((n) => (n ?? z.lauf) + 1)}>{K.nullDauer} s ohne Präparat zählen</button>
      <span aria-live="polite">{nullLauf === null ? "" : `${nullmessung(nullLauf)} Impulse in ${K.nullDauer} s`}</span>
    </div>
  );
  const neu = () => {
    onAendern("lauf", z.lauf + 1);
    uhr.laeuft = true;
    uhr.aendere();
  };

  return (
    <div className="sim-panel s20">
      {(z.versuch === 0 || z.versuch === 1) && <Zaehler z={z} t={uhr.t} vorher={vorher} neu={neu} nullmessen={nullmessen} />}
      {z.versuch === 2 && <Zerfall z={z} t={uhr.t} vorher={vorher} neu={neu} nullmessen={nullmessen} starten={gesperrt.includes("warten") ? null : starten} />}
      {z.versuch === 3 && <Spektrum z={z} gesperrt={gesperrt} onAendern={onAendern} />}
      {z.versuch === 2 && !warten && <ZeitSteuerung uhr={uhr} schritt={K.gatter} />}
    </div>
  );
}

function Zaehler({ z, t, vorher, neu, nullmessen }: { z: RaZustand; t: number; vorher: boolean; neu: () => void; nullmessen: ReactNode }) {
  const anteil = Math.min(1, t / z.tor);
  const fertig = anteil >= 1 - 1e-6;
  const N = vorher ? 0 : fertig ? zaehlung(z) : Math.floor(zaehlung(z) * anteil);
  return (
    <section className="sp-karte" aria-labelledby="ra-zg">
      <h3 id="ra-zg">Zählgerät</h3>
      <DigitalAnzeige name="Impulse" wert={String(N)} einheit="Impulse" zusatz={fertig ? `Torzeit ${z.tor} s, fertig` : `zählt: ${Math.floor(Math.min(t, z.tor))} von ${z.tor} s (Zeitraffer)`} />
      {z.praep === 1 && z.s !== 0 && !vorher && <p className="sp-hinweis">Zum Vergleich ohne Absorber: {zaehlung({ ...z, s: 0 })} Impulse</p>}
      {!vorher && <div className="sp-knoepfe"><button type="button" className="sp-knopf" onClick={neu}>Neu zählen</button></div>}
      {nullmessen}
    </section>
  );
}

function Zerfall({ z, t, vorher, neu, nullmessen, starten }: { z: RaZustand; t: number; vorher: boolean; neu: () => void; nullmessen: ReactNode; starten: (() => void) | null }) {
  const k = fensterZahl(t);
  const f = k >= 1 ? fenster(z, k) : null;
  const pa = z.nuk === 0;
  return (
    <section className="sp-karte" aria-labelledby="ra-zf">
      <h3 id="ra-zf">Zählgerät und Stoppuhr</h3>
      {z.warten === 1 ? (
        starten && <div className="sp-knoepfe"><button type="button" className="sp-knopf" onClick={starten}>Abfüllen und Uhr starten</button></div>
      ) : (
        <div className="sp-werte">
          <DigitalAnzeige name={pa ? "Zeit seit dem Schütteln" : "Zeit seit dem Abfüllen"} wert={String(Math.floor(t))} einheit="s" />
          <DigitalAnzeige name="Impulse im letzten Fenster" wert={f ? String(f.N) : null} einheit="Impulse" zusatz={f ? `Fenster ${(k - 1) * K.gatter} bis ${k * K.gatter} s` : "erstes Fenster läuft"} />
        </div>
      )}
      {z.warten !== 1 && z.tempo > 1 && <p className="sp-hinweis">Die Uhr läuft {z.tempo}-mal schneller als in echt.</p>}
      {nullmessen}
      {!vorher && z.warten !== 1 && <div className="sp-knoepfe"><button type="button" className="sp-knopf" onClick={neu}>{pa ? "Neu schütteln" : "Neu abfüllen"}</button></div>}
    </section>
  );
}

function Spektrum({ z, gesperrt, onAendern }: { z: RaZustand; gesperrt: readonly string[]; onAendern: PanelProps["onAendern"] }) {
  const h = spektrum(z.quelle);
  const punkte = h.map((n, i) => [i, n] as [number, number]) as Punkte;
  const schritt = (d: number) => onAendern("kanal", Math.max(0, Math.min(K.kanaele, z.kanal + d)));
  return (
    <section className="sp-karte" aria-labelledby="ra-sp">
      <h3 id="ra-sp">Impulshöhenspektrum {z.quelle === 0 ? "Dreinuklid-Präparat" : "Präparat X"}</h3>
      <Kurvenbild titel="Diagramm: Anzahl der Impulse in jedem Kanal" reihen={[{ name: "N", farbe: "#d97706", punkte, art: "flaeche" }]}
        x={{ min: 450, max: 900 }} y={{ min: 0, max: 300 }} marken={[{ x: z.kanal, farbe: "#d23b2f" }]} xAchse={{ tex: "K" }} yAchse={{ tex: "N" }} />
      <p className="sp-werte" aria-label="Markierung"><span>Markierung bei Kanal {z.kanal}: {h[z.kanal]} Impulse</span></p>
      {!gesperrt.includes("kanal") && (
        <div className="sp-knoepfe" role="group" aria-label="Markierung verschieben">
          <button type="button" className="sp-knopf" onClick={() => schritt(-10)}>−10</button>
          <button type="button" className="sp-knopf" onClick={() => schritt(-1)}>−1</button>
          <button type="button" className="sp-knopf" onClick={() => schritt(1)}>+1</button>
          <button type="button" className="sp-knopf" onClick={() => schritt(10)}>+10</button>
        </div>
      )}
    </section>
  );
}
