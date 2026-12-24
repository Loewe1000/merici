// Anzeigen zum Fallversuch: Kurzzeitmesser mit dem Knopf zum Loslassen (mit den letzten beiden Zeiten), Auftreffplatten und Maßband beim
// Wurf, Ablese-Lupe (Höhenskala) und die Einzelbilder der Videoaufnahme auf einem 10-cm-Raster mit Lupe.
import { ArrowDown, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { lupenFenster } from "../kern/ablese";
import { AbleseLupe } from "../ui/AbleseLupe";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { useVorhersage } from "../ui/vorhersage";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { KOERPER, bildOrt, dauer, fallhoehe, gemessen, merker, normalisiere, wurfweite, type FallZustand } from "./physik";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",");
const reihe = { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "center" } as const;
const schmal = { width: "100%", maxWidth: 380, alignSelf: "center", marginTop: 6, flex: "none" } as const;

export default function FallPanel({ zustand, uhr, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const vorher = useVorhersage();
  const [zeiten, setZeiten] = useState<{ lauf: number; text: string }[]>([]);
  const t = uhr.t;
  const fertig = z.los > 0 && t >= dauer(z);
  const wurf = z.versuch === 1;
  useEffect(() => {
    if (z.lauf === 0) { setZeiten((alt) => (alt.length ? [] : alt)); return; }
    if (!fertig || wurf) return;
    const bit = merker(z);
    if (bit && (z.gesehen & bit) !== bit) onAendern("gesehen", z.gesehen | bit);
    if (z.ablesen === 0) {
      const text = `${KOERPER[z.koerper]!.name.replace(/ \(.*\)/, "")}, ${de(z.s * 100, 0)} cm${z.luft ? "" : ", leer gepumpt"}: ${de(gemessen(z), 3)} s`;
      setZeiten((alt) => (alt.some((a) => a.lauf === z.lauf) ? alt : [...alt, { lauf: z.lauf, text }].slice(-2)));
    }
  });
  if (z.video) return <div className="sim-panel" aria-label="Videoaufnahme"><Video z={z} /></div>;
  const zeit = !z.los ? "0,000" : fertig ? de(gemessen(z), 3) : de(t, 3);
  const starte = () => {
    onAendern("lauf", z.lauf + 1);
    onAendern("los", 1);
    uhr.laeuft = true;
    uhr.zuruecksetzen();
  };
  const knopf = !vorher && z.sperre === 0 && (
    <button type="button" className="sp-knopf" onClick={starte} disabled={gesperrt.includes("los")} style={{ minWidth: 170, minHeight: 52, fontSize: "1.15rem" }}>
      {wurf ? <><ArrowRight size={20} aria-hidden="true" /> Abschießen</> : <><ArrowDown size={20} aria-hidden="true" /> Loslassen</>}
    </button>
  );
  return (
    <div className="sim-panel" aria-label="Anzeigen zum Fallversuch">
      <section className="sp-karte" aria-labelledby="fa-zaehler" style={{ overflowY: "auto" }}>
        <h3 id="fa-zaehler">{wurf ? "Abschussgerät" : "Kurzzeitmesser"}</h3>
        <div style={reihe}>
          {!wurf && <DigitalAnzeige name="Fallzeit" wert={zeit} einheit="s" />}
          {knopf}
        </div>
        {!wurf && zeiten.length > 0 && z.ablesen === 0 && (
          <p className="sp-hinweis" role="status">{zeiten.map((a) => <span key={a.lauf} style={{ display: "block" }}>{a.text}</span>)}</p>
        )}
        {wurf && z.partner === 1 && (
          <p role="status" style={{ textAlign: "center" }}>
            Auftreffplatten: geworfene Kugel <b>{fertig ? "● aufgeschlagen" : "○ noch nicht"}</b>, losgelassene Kugel <b>{fertig ? "● aufgeschlagen" : "○ noch nicht"}</b>
          </p>
        )}
        {!vorher && z.sperre === 0 && z.zl !== 1 && <p className="sp-hinweis">Zeitlupe: 10-mal langsamer.{wurf ? "" : " Die Anzeige zählt trotzdem echte Sekunden."}</p>}
        {!vorher && z.sperre === 0 && z.ablesen === 0 && (!wurf || z.partner === 1) && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.02} /></BuehnenPlatz>}
        {z.sperre === 1 && <p className="sp-hinweis">Erst rechnen: Hier wird noch nicht geschossen.</p>}
        {!wurf && z.ablesen === 1 && (
          <div style={schmal}>
            <AbleseLupe fenster={lupenFenster(fallhoehe(z) * 100, 6, 0, 210, 1)} teil={0.1} zahlenJe={10} skalaVon={0} marke={fallhoehe(z) * 100} einheit="cm" markenName="Unterkante" beschreibung="Vergrößerter Ausschnitt der Höhenskala an der Unterkante der Kugel" />
          </div>
        )}
        {wurf && z.sperre === 0 && z.partner === 0 && (fertig
          ? <div style={schmal}><AbleseLupe fenster={lupenFenster(wurfweite(z) * 100, 6, 0, 200, 1)} teil={0.1} zahlenJe={10} skalaVon={0} marke={wurfweite(z) * 100} einheit="cm" markenName="Abdruck" beschreibung="Vergrößerter Ausschnitt des Maßbands beim Abdruck" /></div>
          : <p className="sp-hinweis" role="status">Noch kein Abdruck auf dem Kohlepapier: Schieße eine Kugel ab.</p>)}
      </section>
    </div>
  );
}

/** Stroboskopbild aus der Aufnahme (alle Einzelbilder bis zum gewählten) und die Lupe am Maßstab der gesuchten Richtung */
function Video({ z }: { z: FallZustand }) {
  const B = 340, L = 44, T = 30, px = (B - L - 16) / 0.8;
  const H = Math.round(T + 1.05 * px + 8);
  const X = (m: number) => L + m * px, Y = (m: number) => T + m * px;
  const bilder = Array.from({ length: z.bild + 1 }, (_, i) => i);
  const jetzt = bildOrt(z, z.bild);
  const rechts = z.video === 1;
  const wert = (rechts ? jetzt.x : jetzt.y) * 100;
  const zahl = { fill: "#e2e8f0", fontSize: 17 } as const;
  return (
    <section className="sp-karte" aria-labelledby="fa-bild" style={{ overflowY: "auto" }}>
      <h3 id="fa-bild" data-kurz="Videobild">Videoaufnahme: Bild {z.bild}</h3>
      <div style={{ ...reihe, flexWrap: "wrap" }}>
        <div style={{ flex: "2 1 260px", maxWidth: 420 }}>
          <AbleseLupe fenster={lupenFenster(wert, 6, 0, 120, 1)} teil={0.1} zahlenJe={10} skalaVon={0} marke={wert} einheit="cm" markenName={rechts ? "x" : "y"} beschreibung={`Vergrößerter Ausschnitt des Maßstabs ${rechts ? "nach rechts" : "nach unten"} an der gelben Kugel`} />
          <p className="sp-hinweis" role="status">{`Bild ${z.bild}: ${de(jetzt.t, 2)} s nach dem Abschuss. Die Lupe zeigt den Maßstab ${rechts ? "nach rechts" : "nach unten"} an der gelben Kugel.`}</p>
        </div>
        <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" style={{ width: "100%", maxWidth: 205, flex: "1 1 180px" }}
          aria-label={`Einzelbilder der fliegenden Kugel auf einem Raster mit 10 cm Abstand. Gezeigt sind die Bilder 0 bis ${z.bild}.`}>
          <rect x={0} y={0} width={B} height={H} rx={10} style={{ fill: "#101826" }} />
          {Array.from({ length: 9 }, (_, i) => (
            <g key={"x" + i}>
              <line x1={X(i / 10)} x2={X(i / 10)} y1={Y(0)} y2={Y(1.05)} stroke={i % 5 === 0 ? "#64748b" : "#2b374b"} strokeWidth={1} />
              {i % 2 === 0 && <text x={X(i / 10)} y={T - 8} textAnchor="middle" style={zahl}>{i * 10}</text>}
            </g>
          ))}
          {Array.from({ length: 11 }, (_, i) => (
            <g key={"y" + i}>
              <line x1={X(0)} x2={X(0.8)} y1={Y(i / 10)} y2={Y(i / 10)} stroke={i % 5 === 0 ? "#64748b" : "#2b374b"} strokeWidth={1} />
              {i % 2 === 0 && i > 0 && <text x={L - 9} y={Y(i / 10) + 5} textAnchor="end" style={zahl}>{i * 10}</text>}
            </g>
          ))}
          <text x={6} y={T + 24} style={zahl}>cm</text>
          {bilder.map((i) => {
            const o = bildOrt(z, i);
            return <circle key={i} cx={X(o.x)} cy={Y(o.y)} r={i === z.bild ? 8 : 6} fill={i === z.bild ? "#fbbf24" : "#cbd5e1"} />;
          })}
        </svg>
      </div>
    </section>
  );
}
