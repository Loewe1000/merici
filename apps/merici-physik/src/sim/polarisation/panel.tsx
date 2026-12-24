// Anzeige der Polarisationsbank: Luxmeter mit den Filterringen (von der Quelle aus gesehen), Zeigerbild der Feldstärke (erst nach der Erklärung)
// und bei Einzelphotonen die beiden Zähler.
import { useEffect, useState } from "react";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { useVorhersage } from "../ui/vorhersage";
import { Doppelpfeil, Ring, punkt } from "./scheibe";
import {
  abschnitte, achseZwei, angeschlossen, anzeigeLux, einstellungsKennung, gezaehlt, normalisiere, protokollNach, zaehlKennung, zaehlung, type PolZustand,
} from "./physik";

/** Filterringe in Reihenfolge des Strahls */
function Ringe({ z }: { z: PolZustand }) {
  const liste = z.versuch === 1
    ? [{ name: "Filter 2", grad: z.a3, drin: z.f3 }]
    : [{ name: "Filter 1", grad: z.a1, drin: z.f1 }, { name: "Mittelfilter", grad: z.a2, drin: z.f2 }, { name: z.x ? "Filter X" : "Filter 2", grad: z.a3, drin: z.f3 }];
  const sichtbar = liste.filter((f) => f.drin);
  if (!sichtbar.length) return <p className="sp-hinweis">Kein Filter im Strahl.</p>;
  return (
    <svg viewBox={`0 0 ${sichtbar.length * 150} 176`} role="img" aria-label={sichtbar.map((f) => `${f.name}: ${f.grad} Grad`).join(", ")} style={{ display: "block", width: "100%", maxWidth: sichtbar.length * 190, flex: "1 1 0", minHeight: 60, margin: "0 auto" }}>
      {sichtbar.map((f, i) => (
        <g key={f.name}>
          <Ring cx={75 + i * 150} cy={78} r={42} grad={f.grad} />
          <text x={75 + i * 150} y={171} textAnchor="middle" fontSize={17} fill="currentColor">{`${f.name}: ${f.grad}°`}</text>
        </g>
      ))}
    </svg>
  );
}

/** Feldstärke hinter jedem eingesetzten Filter als Zeiger, die Durchlassrichtung gestrichelt */
function Zeigerbild({ z }: { z: PolZustand }) {
  const stufen = abschnitte(z);
  const filter = [{ name: "Filter 1", achse: z.a1, drin: z.f1 }, { name: "Mittelfilter", achse: z.a2, drin: z.f2 }, { name: "Filter 2", achse: achseZwei(z), drin: z.f3 }];
  const felder = filter.map((f, i) => ({ ...f, vor: stufen[i]!, nach: stufen[i + 1]! })).filter((f) => f.drin);
  const bezug = Math.max(...felder.map((f) => f.nach.i), 1e-9);
  const R = 56;
  return (
    <svg viewBox={`0 0 ${felder.length * 160} 170`} role="img" aria-label={`Zeigerbild: ${felder.map((f) => `hinter ${f.name} Schwingung bei ${Math.round(f.achse)} Grad`).join(", ")}`} style={{ display: "block", width: "100%", maxWidth: felder.length * 210, flex: "1 1 0", minHeight: 60, margin: "0 auto" }}>
      {felder.map((f, i) => {
        const cx = 80 + i * 160, cy = 74;
        const rNach = R * Math.sqrt(f.nach.i / bezug);
        const rVor = f.vor.richtung === null ? 0 : R * Math.sqrt(f.vor.i / bezug);
        const [ex, ey] = punkt(cx, cy, R + 6, f.achse), [sx, sy] = punkt(cx, cy, R + 6, f.achse + 180);
        return (
          <g key={f.name}>
            <circle cx={cx} cy={cy} r={R + 6} fill="none" stroke="currentColor" opacity={0.3} />
            <line x1={ex} y1={ey} x2={sx} y2={sy} stroke="currentColor" strokeDasharray="5 4" />
            {f.vor.richtung !== null && <Doppelpfeil cx={cx} cy={cy} r={Math.min(R, rVor)} grad={f.vor.richtung} farbe="#8a93a3" dicke={3} />}
            <Doppelpfeil cx={cx} cy={cy} r={rNach} grad={f.achse} />
            <text x={cx} y={164} textAnchor="middle" fontSize={15} fill="currentColor">{`hinter ${f.name}: ${Math.round(f.achse)}°`}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Zaehler({ z, gesperrt, onAendern }: { z: PolZustand; gesperrt: readonly string[]; onAendern: PanelProps["onAendern"] }) {
  const fertig = gezaehlt(z);
  const [laeuft, setLaeuft] = useState(false);
  useEffect(() => {
    if (!laeuft) return;
    const t = window.setTimeout(() => setLaeuft(false), 900);
    return () => window.clearTimeout(t);
  }, [laeuft, z.lauf]);
  const n = fertig && !laeuft ? zaehlung(z) : null;
  const zaehlen = () => {
    const neu = { ...z, lauf: z.lauf >= 90 ? 1 : z.lauf + 1 };
    onAendern("lauf", neu.lauf);
    onAendern("gez", zaehlKennung(neu));
    onAendern("protokoll", protokollNach(neu));
    setLaeuft(true);
  };
  return (
    <section className="sp-karte" aria-labelledby="pol-zaehler">
      <h3 id="pol-zaehler">Zähler</h3>
      <div className="sp-knoepfe">
        <button type="button" className="sp-knopf" disabled={laeuft || gesperrt.includes("lauf")} onClick={zaehlen}>{fertig ? "Neu messen" : "Messung starten"}</button>
        <span role="status">{laeuft ? "Die Photonen laufen …" : fertig ? `Fertig: ${z.n} Photonen.` : "Noch nicht gezählt."}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {(["n1", "n2"] as const).map((k, i) => (
          <div key={k} style={{ flex: "1 1 150px", minWidth: 0 }}>
            <DigitalAnzeige name={`Detektor ${i + 1}`} wert={n ? String(n[k]) : null} einheit="" />
          </div>
        ))}
      </div>
      <p className="sp-hinweis" aria-live="polite">{n ? `Die ersten zwölf Photonen, in Detektor: ${n.folge.join(" ")}` : "Jedes Photon wird einzeln gezählt."}</p>
    </section>
  );
}

export default function PolarisationPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const vorab = useVorhersage();
  if (z.versuch === 2) {
    return (
      <div className="sim-panel" aria-label="Zähler">
        <Zaehler z={z} gesperrt={gesperrt} onAendern={onAendern} />
      </div>
    );
  }
  const da = angeschlossen(z);
  const zeiger = z.zeiger && !vorab && z.versuch === 0;
  return (
    <div className="sim-panel" aria-label="Luxmeter und Filter">
      <section className="sp-karte" data-flach="" aria-labelledby="pol-lux">
        <h3 id="pol-lux">Luxmeter und Filter</h3>
        {/* nebeneinander, sobald Platz ist: Im Hochformat blieben die Filterringe unter der Anzeige sonst winzig */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", flex: "1 1 0", minHeight: 0 }}>
          <div style={{ flex: "1 1 210px", minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            <DigitalAnzeige name="Helligkeit am Sensor" wert={da ? String(anzeigeLux(z)) : null} einheit="lx" zusatz={da ? undefined : "Luxmeter noch abgeklemmt"} />
            {!z.messer && <button type="button" className="button secondary" disabled={da} onClick={() => onAendern("nach", einstellungsKennung(z))}>Nachmessen</button>}
          </div>
          <div style={{ flex: "2.2 1 300px", minWidth: 0, height: "100%", minHeight: 130, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center" }}>
            {zeiger ? <Zeigerbild z={z} /> : <Ringe z={z} />}
          </div>
        </div>
        {zeiger && <p className="sp-hinweis">Von der Lampe aus: Feldstärke grau vor, orange hinter dem Filter.</p>}
      </section>
    </div>
  );
}
