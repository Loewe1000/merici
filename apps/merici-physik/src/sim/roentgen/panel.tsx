// Anzeigen zum Röntgengerät: Zählrohr-Anzeige mit Aufnahme des Spektrums (das Zählrohr schwenkt dabei), Diagramm mit Ablesemarke und
// Vergleichskurve. Die Marke setzt das Kind selbst; kein Knopf sucht Spitzen oder die Grenze.
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Kurvenbild, Legende } from "../ui/Kurvenbild";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { TH_MAX, TH_MIN, aktuell, normalisiere, passt, spektrum, zaehlung, type Aufnahme, type RxZustand } from "./physik";

const NEU = "#7c3aed", ALT = "#94a3b8";
const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",");
/** Grad je Sekunde beim Aufnehmen */
const TEMPO = 5;

const rund = (v: number) => {
  const e = 10 ** Math.floor(Math.log10(Math.max(v, 10)));
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((f) => f * e).find((s) => s >= v * 1.05)!;
};
const aufnahmeS = (z: RxZustand): Aufnahme => ({ U: z.sU, I: z.sI, anode: z.sA, kristall: z.sK, tor: z.sT, lauf: z.lauf });
const aufnahmeM = (z: RxZustand): Aufnahme => ({ U: z.mU, I: z.mI, anode: z.mA, kristall: z.mK, tor: z.mT, lauf: z.lauf });

export default function RoentgenPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const [laeuft, setLaeuft] = useState(false);
  const gesperrtScan = gesperrt.includes("theta") || gesperrt.includes("sB");
  const ref = useRef({ z, onAendern });
  ref.current = { z, onAendern };

  useEffect(() => {
    if (!laeuft) return;
    let raf = 0, letzte = 0;
    let ort = ref.current.z.sB;
    const bild = (ts: number) => {
      const jetzt = ref.current.z;
      // Einstellung während der Aufnahme geändert: abbrechen
      if (!passt(jetzt)) return setLaeuft(false);
      const dt = letzte ? Math.min(0.1, (ts - letzte) / 1000) : 0;
      letzte = ts;
      ort = Math.min(TH_MAX, ort + TEMPO * dt);
      const neu = Math.round(ort * 10) / 10;
      ref.current.onAendern("sB", neu);
      ref.current.onAendern("theta", neu);
      if (ort >= TH_MAX) return setLaeuft(false);
      raf = requestAnimationFrame(bild);
    };
    raf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(raf);
  }, [laeuft]);
  useEffect(() => { if (gesperrtScan) setLaeuft(false); }, [gesperrtScan]);

  const starten = () => {
    if (laeuft) return setLaeuft(false);
    // ein Spektrum mit anderen Einstellungen wandert in den Vergleich
    if (z.sB > TH_MIN && !passt(z)) {
      onAendern("mU", z.sU); onAendern("mI", z.sI); onAendern("mA", z.sA); onAendern("mK", z.sK); onAendern("mT", z.sT); onAendern("mB", z.sB);
    }
    const weiter = passt(z) && z.sB > TH_MIN && z.sB < TH_MAX;
    if (!weiter) {
      onAendern("sU", z.U); onAendern("sI", z.I); onAendern("sA", z.anode); onAendern("sK", z.kristall); onAendern("sT", z.tor);
      onAendern("sB", TH_MIN);
    }
    setLaeuft(true);
  };

  const [von, bis] = z.fenster === 1 ? [TH_MIN, 12.5] : z.fenster === 2 ? [Math.max(TH_MIN, z.marke - 1.5), Math.min(TH_MAX, z.marke + 1.5)] : [TH_MIN, TH_MAX];
  const hat = z.sB > TH_MIN && passt(z);
  // Vergleich: das gespeicherte Spektrum mit anderen Einstellungen, sonst das davor
  const alt: [Aufnahme, number] | null = z.sB > TH_MIN && !passt(z) ? [aufnahmeS(z), z.sB] : z.mB > TH_MIN ? [aufnahmeM(z), z.mB] : null;
  const altKennung = alt ? JSON.stringify(alt) : "";
  const neuKennung = hat ? JSON.stringify([aktuell(z), z.sB]) : "";
  const altP = useMemo(() => (alt ? spektrum(alt[0], alt[1]) : []), [altKennung]);
  const neuP = useMemo(() => (hat ? spektrum(aktuell(z), z.sB) : []), [neuKennung]);
  // nur der Ausschnitt geht ins Diagramm, sonst meldet es höhere Werte außerhalb als abgeschnitten
  const imAusschnitt = (p: [number, number][]) => p.filter((q) => q[0] >= von - 1e-9 && q[0] <= bis + 1e-9);
  const yMax = rund(imAusschnitt([...neuP, ...altP]).reduce((m, p) => Math.max(m, p[1]), 50));
  const beschr = (a: Aufnahme) => `${de(a.U / 1000, 1)}\\,\\mathsf{kV},\\ \\mathsf{${a.anode === 0 ? "Mo" : "Cu"}}`;
  const gezaehlt = z.I > 0 || z.theta >= TH_MIN ? zaehlung(aktuell(z), z.theta, z.zl) : 0;
  const setzeMarke = (v: number) => onAendern("marke", Math.round(Math.min(TH_MAX, Math.max(TH_MIN, v)) * 20) / 20);
  const marke = !gesperrt.includes("marke");
  // Tippen und Ziehen im Diagramm setzt die Marke; die x-Achse liefert die Lage der Zeichenfläche
  const tippen = (e: PointerEvent<HTMLElement>, ziehen: boolean) => {
    const svg = (e.target as Element).closest(".kv svg");
    const achse = svg?.querySelector("line.kv-achse")?.getBoundingClientRect();
    // in der Lupe wandert der Ausschnitt mit der Marke: dort nur tippen, nicht ziehen
    if (!marke || !achse?.width || (ziehen && (e.buttons !== 1 || z.fenster === 2))) return;
    setzeMarke(von + ((e.clientX - achse.left) / achse.width) * (bis - von));
  };

  const fortsetzbar = passt(z) && z.sB > TH_MIN && z.sB < TH_MAX;
  const zaehlKnopf = <button type="button" className="sp-knopf" disabled={gesperrt.includes("zl") || laeuft} onClick={() => onAendern("zl", (z.zl + 1) % 999)}>Noch einmal zählen</button>;

  // Einstellaufgabe ohne Spektrum: nur das Zählgerät
  if (z.ohneScan === 1) {
    return (
      <div className="sim-panel">
        <section className="sp-karte" aria-labelledby="rx-zaehler" style={{ overflowY: "auto" }}>
          <h3 id="rx-zaehler">Zählrohr</h3>
          <DigitalAnzeige name="Impulse am jetzigen Winkel" wert={String(gezaehlt)} einheit="Imp." zusatz={`Torzeit ${z.tor} s`} />
          <div className="sp-knoepfe">{zaehlKnopf}</div>
        </section>
      </div>
    );
  }

  return (
    <div className="sim-panel">
      <section className="sp-karte" aria-labelledby="rx-spektrum" style={{ overflowY: "auto" }} onPointerDown={(e) => tippen(e, false)} onPointerMove={(e) => tippen(e, true)}>
        <h3 id="rx-spektrum" data-kurz="Spektrum">Spektrum: Impulse gegen Winkel</h3>
        <Kurvenbild
          titel={hat || alt ? "Diagramm der gezählten Impulse über dem Kristallwinkel" : "Leeres Diagramm: Noch ist kein Spektrum aufgenommen"}
          x={{ min: von, max: bis }} y={{ min: 0, max: yMax }} xAchse={{ tex: "\\theta", einheit: "°" }} yAchse={{ tex: "N" }}
          reihen={[...(alt ? [{ name: "vorher", farbe: ALT, punkte: imAusschnitt(altP), art: "gestrichelt" as const, dicke: 2 }] : []), ...(hat ? [{ name: "jetzt", farbe: NEU, punkte: imAusschnitt(neuP), dicke: 2 }] : [])]}
          marken={[{ x: z.marke, farbe: "#dc2626", text: `${de(z.marke, 2)}°` }]}
        />
        {alt && <Legende eintraege={[...(hat ? [{ farbe: NEU, tex: beschr(aktuell(z)) }] : []), { farbe: ALT, tex: beschr(alt[0]), gestrichelt: true }]} />}
        <div className="sp-knoepfe" style={{ alignItems: "center" }}>
          <button type="button" className={"sp-knopf" + (laeuft ? " gewaehlt" : "")} aria-pressed={laeuft} disabled={gesperrtScan} onClick={starten}>{laeuft ? "Anhalten" : fortsetzbar ? "Weiter aufnehmen" : "Spektrum aufnehmen"}</button>
          {zaehlKnopf}
          <output aria-label={`Zählrohr: ${gezaehlt} Impulse in ${z.tor} Sekunden`} style={{ fontVariantNumeric: "tabular-nums" }}>Zählrohr: <b style={{ fontSize: "1.3rem" }}>{gezaehlt}</b> Imp. in {z.tor} s</output>
        </div>
        <div className="sp-knoepfe" role="group" aria-label="Ablesemarke und Ausschnitt" style={{ alignItems: "center" }}>
          <button type="button" className="sp-knopf" disabled={!marke} aria-label="Marke um 0,5 Grad nach links" onClick={() => setzeMarke(z.marke - 0.5)}>≪</button>
          <button type="button" className="sp-knopf" disabled={!marke} aria-label="Marke um 0,05 Grad nach links" onClick={() => setzeMarke(z.marke - 0.05)}>‹</button>
          <input type="range" className="sp-schieber" style={{ flex: "1 1 120px", minWidth: 100 }} aria-label="Ablesemarke im Spektrum" aria-valuetext={`${de(z.marke, 2)} Grad`} min={von} max={bis} step={0.05} value={Math.min(bis, Math.max(von, z.marke))} disabled={!marke} onChange={(e) => setzeMarke(Number(e.target.value))} />
          <button type="button" className="sp-knopf" disabled={!marke} aria-label="Marke um 0,05 Grad nach rechts" onClick={() => setzeMarke(z.marke + 0.05)}>›</button>
          <button type="button" className="sp-knopf" disabled={!marke} aria-label="Marke um 0,5 Grad nach rechts" onClick={() => setzeMarke(z.marke + 0.5)}>≫</button>
          {["Ganz", "Anfang", "Lupe"].map((name, i) => <button key={name} type="button" className={"sp-knopf" + (z.fenster === i ? " gewaehlt" : "")} aria-pressed={z.fenster === i} onClick={() => onAendern("fenster", i)}>{name}</button>)}
        </div>
      </section>
    </div>
  );
}
