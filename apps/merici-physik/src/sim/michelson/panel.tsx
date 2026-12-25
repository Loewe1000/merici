// Anzeigen zum Michelson-Interferometer: Schirm mit Ringen (bei Mikrowellen der Empfänger), Schraube bzw. Pumpe mit Motor und Handzähler,
// und die Ableseskala (Mikrometerschraube, Maßband, Manometer). Der Zähler zählt nichts selbst: Das Kind drückt bei jedem Maximum.
import { useEffect, useId, useRef, useState } from "react";
import { lupenFenster } from "../kern/ablese";
import { useSkala } from "../ui/skala";
import { AbleseLupe } from "../ui/AbleseLupe";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { useVorhersage } from "../ui/vorhersage";
import { K, empfang, erwaermungK, helligkeit, linealMm, normalisiere, schraubeMm, type MiZustand } from "./physik";

/** Motor bzw. Heizung: Änderung je Sekunde (etwa ein Maximum je Sekunde, am Stab etwas langsamer zum Mitzählen) */
const TEMPO = { x: 3.0, p: -20, w: 100 / 20 };
const ENDE = { x: [0, K.xMax], p: [K.pMin, K.pAussen], w: [0, 100] } as const;

/** Mikrometerschraube wie am Gerät: Hülse mit Strichen alle 0,5 mm, Trommel mit 50 Teilstrichen zu 0,01 mm. Die Zahl steht nirgends */
function Mikrometer({ mm }: { mm: number }) {
  const [bild, { fs }] = useSkala<HTMLElement>(480, 17);
  const px = (v: number) => 16 + (v - 3) * 100; // Hülse ab 3 mm, 100 Punkte je Millimeter
  const kante = px(mm);
  const teil = Math.round((mm % 0.5) * 100 * 1000) / 1000; // Teilstriche der Trommel an der Bezugslinie
  const Y = 105, JE = 30;
  const halbe = Array.from({ length: 12 }, (_, i) => 3 + i / 2).filter((v) => v <= mm + 1e-9);
  const striche = Array.from({ length: 9 }, (_, i) => Math.floor(teil) - 4 + i);
  return (
    <figure ref={bild} className="sim-lupe">
      <svg viewBox="0 0 480 210" role="img" aria-label="Mikrometerschraube: links die Hülse mit Millimeterteilung, rechts die Trommel mit Teilstrichen. Abgelesen wird an der waagerechten Bezugslinie.">
        <rect className="sl-grund" x={0} y={0} width={480} height={210} rx={10} />
        <rect className="sl-lineal" x={6} y={46} width={kante - 6} height={118} />
        <line className="sl-strich gross" x1={6} x2={kante} y1={Y} y2={Y} />
        {halbe.map((v) => {
          const ganz = Number.isInteger(v);
          return (
            <g key={v}>
              <line className={"sl-strich " + (ganz ? "gross" : "mittel")} x1={px(v)} x2={px(v)} y1={Y} y2={ganz ? Y - 30 : Y + 24} />
              {ganz && <text className="sl-zahl" style={{ fontSize: fs }} x={Math.min(px(v), kante - 9)} y={Y - 36} textAnchor="middle">{v}</text>}
            </g>
          );
        })}
        <rect className="sl-lineal" x={kante} y={8} width={474 - kante} height={194} rx={6} stroke="#475569" strokeWidth={2} />
        {striche.map((k) => {
          const y = Y + (k - teil) * JE;
          if (y < 22 || y > 188) return null;
          const zahl = ((k % 50) + 50) % 50;
          return (
            <g key={k}>
              <line className="sl-strich gross" x1={kante} x2={kante + (zahl % 5 === 0 ? 46 : 32)} y1={y} y2={y} />
              <text className="sl-zahl" style={{ fontSize: fs }} x={kante + 54} y={y + fs * 0.35}>{zahl}</text>
            </g>
          );
        })}
        <line className="sl-marke" x1={kante - 60} x2={kante + 4} y1={Y} y2={Y} />
      </svg>
      <figcaption className="sl-unter">Hülse in mm (unten halbe Millimeter). Trommel: 1 Teilstrich = 0,01 mm.</figcaption>
    </figure>
  );
}

function Schirm({ z }: { z: MiZustand }) {
  const id = useId().replace(/:/g, "");
  const farbe = z.laser === 2 ? [40, 255, 90] : [255, 40, 40];
  const stops = Array.from({ length: 61 }, (_, i) => {
    const r = i / 60;
    // Rand dunkler, wie bei einem aufgeweiteten Strahl
    const h = helligkeit(z, r) * (1 - 0.55 * r * r);
    return <stop key={i} offset={r} stopColor={`rgb(${farbe.map((c) => Math.round(c * h)).join(",")})`} />;
  });
  return (
    <svg className="sp-svg" viewBox="0 0 240 240" role="img" aria-label={`Schirm mit ${z.laser === 2 ? "grünen" : "roten"} Ringen. Die Mitte ist gerade ${helligkeit(z) > 0.75 ? "hell" : helligkeit(z) < 0.25 ? "dunkel" : "halb hell"}.`} style={{ width: 156, height: 156, flex: "none", background: "#05080e" }}>
      <radialGradient id={`mi-${id}`}>{stops}</radialGradient>
      <circle cx={120} cy={120} r={112} fill={`url(#mi-${id})`} />
      <path d="M120 2V14M120 226V238M2 120H14M226 120H238" stroke="#e5e7eb" strokeWidth={2} />
    </svg>
  );
}

export default function MichelsonPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const vor = useVorhersage();
  const [laeuft, setLaeuft] = useState(false);
  const mw = z.versuch === 1;
  const groesse = z.versuch === 2 ? "p" : z.versuch === 3 ? "w" : "x";
  const aktuell = useRef({ z, onAendern });
  aktuell.current = { z, onAendern };

  useEffect(() => {
    if (!laeuft) return;
    let raf = 0, letzte = 0;
    let ort = aktuell.current.z[groesse], gesendet = ort;
    const bild = (ts: number) => {
      const dt = letzte ? Math.min(0.1, (ts - letzte) / 1000) : 0;
      letzte = ts;
      const jetzt = aktuell.current.z[groesse];
      // hat jemand den Regler selbst bewegt, geht es von dort weiter
      if (Math.abs(jetzt - gesendet) > 2) ort = jetzt;
      const [unten, oben] = ENDE[groesse];
      ort = Math.min(oben, Math.max(unten, ort + TEMPO[groesse] * dt));
      const neu = normalisiere({ ...aktuell.current.z, [groesse]: ort })[groesse];
      if (neu !== gesendet) { gesendet = neu; aktuell.current.onAendern(groesse, neu); }
      if (ort === (TEMPO[groesse] > 0 ? oben : unten)) return setLaeuft(false);
      raf = requestAnimationFrame(bild);
    };
    raf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(raf);
  }, [laeuft, groesse]);
  useEffect(() => { if (vor || mw || gesperrt.includes(groesse)) setLaeuft(false); }, [vor, mw, gesperrt, groesse]);

  const zaehler = (
    <div style={{ flex: "1 1 230px", minWidth: 0 }}>
      {!mw && (
        <div className="sp-knoepfe">
          <button type="button" className={"sp-knopf" + (laeuft ? " gewaehlt" : "")} aria-pressed={laeuft} disabled={vor || gesperrt.includes(groesse) || (groesse === "w" && z.w >= 100)} onClick={() => setLaeuft(!laeuft)}>
            {laeuft ? (z.versuch === 3 ? "Heizung aus" : "Motor anhalten") : z.versuch === 2 ? "Langsam abpumpen" : z.versuch === 3 ? "Heizung an" : "Schraube langsam drehen"}
          </button>
        </div>
      )}
      <p style={{ margin: "4px 0" }}>Handzähler: <output aria-label={`Gezählte Maxima: ${z.strich}`} style={{ fontSize: "1.6rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{z.strich}</output> Maxima</p>
      <div className="sp-knoepfe">
        <button type="button" className="sp-knopf" style={{ minWidth: 110, minHeight: 48, fontSize: "1.15rem" }} disabled={vor} onClick={() => onAendern("strich", z.strich + 1)}>Zählen: +1</button>
        <button type="button" className="sp-knopf" disabled={vor || z.strich === 0} onClick={() => onAendern("strich", z.strich - 1)}>−1</button>
        <button type="button" className="sp-knopf" disabled={vor || z.strich === 0} onClick={() => onAendern("strich", 0)}>Auf 0</button>
      </div>
    </div>
  );
  const zahl = { fontSize: "1.6rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" as const };
  const reihe = { display: "flex", flexWrap: "wrap" as const, flexShrink: 0, gap: 12, alignItems: "center", justifyContent: "center" };

  if (mw) {
    const marke = linealMm(z);
    return (
      <div className="sim-panel">
        <section className="sp-karte" aria-labelledby="mi-empf" style={{ overflowY: "auto" }}>
          <h3 id="mi-empf" data-kurz="Messgeräte">Empfänger, Zähler und Maßband</h3>
          <div style={reihe}>
            <div style={{ flex: "1 1 190px", minWidth: 0 }}>
              <p style={{ margin: "0 0 4px" }}>Empfänger: <output aria-label={`Strom am Empfänger: ${empfang(z)} µA`} style={zahl}>{empfang(z)}</output> µA</p>
              <svg className="sp-svg" viewBox="0 0 300 34" role="img" aria-label="Balken: Stärke des Empfangs" style={{ width: "100%", height: 30 }}>
                <rect x={6} y={8} width={(empfang(z) / 80) * 288} height={18} rx={4} fill="#0f766e" />
              </svg>
            </div>
            {zaehler}
            <div style={{ flex: "1 1 260px", minWidth: 0 }}>
              <AbleseLupe fenster={lupenFenster(marke, 30, K.lineal0 - 20, K.lineal0 + K.sMax + 20, 1)} teil={1} zahlenJe={10} skalaVon={K.lineal0 - 20} marke={marke} einheit="mm" markenName="Platte" />
            </div>
          </div>
        </section>
      </div>
    );
  }
  const x = schraubeMm(z);
  return (
    <div className="sim-panel">
      <section className="sp-karte" aria-labelledby="mi-schirm" style={{ overflowY: "auto" }}>
        <h3 id="mi-schirm" data-kurz="Schirm">{z.versuch === 0 ? "Schirm, Zähler und Schraube" : z.versuch === 3 ? "Schirm, Zähler und Thermometer" : "Schirm, Zähler und Manometer"}</h3>
        <div style={reihe}>
          <Schirm z={z} />
          {zaehler}
          <div style={{ flex: z.versuch === 0 ? "1 1 300px" : "1 1 250px", maxWidth: 460, minWidth: 0 }}>
            {z.versuch === 0 ? <Mikrometer mm={x} />
              : z.versuch === 2 ? <DigitalAnzeige name="Abgepumpt (Δp)" wert={String(K.pAussen - z.p)} einheit="hPa" zusatz="Außendruck: 1013 hPa" />
              : (
                <>
                  <DigitalAnzeige name="Thermometer: Erwärmung seit dem Start" wert={erwaermungK(z).toFixed(2).replace(".", ",")} einheit="K" />
                  <p role="status" style={{ margin: "6px 0" }}>{z.w <= 0 ? "Der Stab ist kalt." : z.w >= 100 ? "Der Stab hat seine Endtemperatur erreicht." : "Der Stab ist erwärmt."}</p>
                  <div className="sp-knoepfe">
                    <button type="button" className="sp-knopf" disabled={vor || z.w <= 0} onClick={() => { setLaeuft(false); onAendern("w", 0); onAendern("strich", 0); }}>Abkühlen und neu zählen</button>
                  </div>
                </>
              )}
          </div>
        </div>
      </section>
    </div>
  );
}
