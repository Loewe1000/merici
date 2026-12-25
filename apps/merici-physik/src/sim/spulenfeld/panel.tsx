// Anzeige des Magnetfeld-Labors: auf dem Tisch die Draufsicht mit Kompassnadel (antippen setzt sie um), an der Messbank das Teslameter
// mit Nullabgleich und die Lage der Sonde an der Schiene (Seitenansicht).
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { PanelProps } from "../ui/panelTyp";
import { anzeigeText } from "../kern/geraete";
import { Kompass, TischBild } from "./tisch";
import { angeschlossen, anzeige, einstellungsKennung, nadel, normalisiere, rohwert, type SpulenfeldZustand } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");

/** Schiene mit Spule und Sonde von der Seite; x in cm ablesbar */
function Bank({ z }: { z: SpulenfeldZustand }) {
  const sx = (x: number) => x * 1000; // mm
  const halb = sx(z.l / 2);
  const a = (z.winkel * Math.PI) / 180;
  return (
    <svg viewBox="-380 -52 760 134" role="img" aria-label={`Seitenansicht: Spule von ${-z.l * 50} bis ${z.l * 50} Zentimeter, Sonde bei ${de(z.x * 100, 1)} Zentimeter, um ${z.winkel} Grad gedreht.`} style={{ display: "block", width: "100%", flex: "1 1 0", minHeight: 56 }}>
      {z.kern && <rect x={-halb} y={-13} width={2 * halb} height={26} fill="#7d8591" />}
      <rect x={-halb} y={-30} width={2 * halb} height={60} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {z.spule === 1 && (
        <g>
          <rect x={-halb} y={-30} width={2 * halb} height={60} fill="#5d6673" />
          <text x={-halb / 2} y={7} fontSize={20} textAnchor="middle" fill="#fff">Wicklung verdeckt</text>
        </g>
      )}
      {Array.from({ length: z.spule === 1 ? 0 : Math.round(z.N / 10) }, (_, i) => {
        const n = Math.round(z.N / 10);
        const x = -halb + (2 * halb * (i + 0.5)) / n;
        return <line key={i} x1={x - 3} y1={-30} x2={x + 3} y2={30} stroke="#c8763a" strokeWidth={2.5} />;
      })}
      <line x1={sx(z.x)} y1={0} x2={380} y2={0} stroke="#8b93a1" strokeWidth={5} />
      <g transform={`translate(${sx(z.x)} 0)`}>
        {/* Plättchen: bei 0° quer zur Achse */}
        <line x1={-18 * Math.sin(a)} y1={-18 * Math.cos(a)} x2={18 * Math.sin(a)} y2={18 * Math.cos(a)} stroke="#e0a800" strokeWidth={8} />
        <line x1={0} y1={-38} x2={0} y2={-22} stroke="#d22f27" strokeWidth={3} />
      </g>
      <line x1={-360} x2={360} y1={44} y2={44} stroke="currentColor" strokeWidth={1.5} />
      {Array.from({ length: 71 }, (_, i) => (i - 35) * 10).map((mmx) => (
        <g key={mmx}>
          <line x1={mmx} x2={mmx} y1={44} y2={mmx % 100 === 0 ? 58 : mmx % 50 === 0 ? 54 : 49} stroke="currentColor" strokeWidth={1} />
          {mmx % 100 === 0 && <text x={mmx} y={76} fontSize={18} textAnchor="middle" fill="currentColor">{de(mmx / 10, 0)}</text>}
        </g>
      ))}
      <text x={378} y={76} fontSize={16} textAnchor="end" fill="currentColor">cm</text>
    </svg>
  );
}

export default function SpulenfeldPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  if (z.versuch === 0) {
    const r = nadel(z, z.kx, z.kz);
    const fest = gesperrt.includes("kx");
    return (
      <div className="sim-panel" aria-label="Draufsicht auf den Tisch">
        <section className="sp-karte" aria-labelledby="sf-tisch">
          <h3 id="sf-tisch" data-kurz="Draufsicht">Draufsicht auf den Tisch</h3>
          <TischBild
            quelle={z.quelle} strom={z.strom} umgepolt={z.umgepolt} mitSpaenen={z.spaene}
            label={`Draufsicht. Die rote Spitze der Kompassnadel zeigt nach ${richtungsName(r)}.`}
            onOrt={fest ? undefined : (x, zz) => { onAendern("kx", x); onAendern("kz", zz); }}
            kinder={<Kompass x={z.kx} z={z.kz} richtung={r} />}
          />
          <p className="sp-hinweis">Tippe auf den Tisch, um die Kompassnadel dorthin zu setzen.</p>
        </section>
      </div>
    );
  }
  const a = anzeige(z);
  const fest = gesperrt.includes("tara");
  return (
    <div className="sim-panel" aria-label="Teslameter und Schiene">
      <section className="sp-karte" data-flach="" aria-labelledby="sf-tesla">
        <h3 id="sf-tesla" data-kurz="Teslameter">Teslameter und Lage der Sonde</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <div style={{ flex: "1 1 240px", minWidth: 0 }}>
            <DigitalAnzeige
              name="Flussdichte an der Sonde" einheit="mT"
              wert={a ? anzeigeText(a.wert, a.aufloesung, 1000) : null}
              zusatz={!angeschlossen(z) ? "Teslameter noch nicht angeschlossen" : a ? undefined : "Messbereich überschritten"}
            />
          </div>
          {!angeschlossen(z) && (
            <button type="button" className="button secondary" style={{ flex: "0 1 auto" }} disabled={gesperrt.includes("I")} onClick={() => onAendern("nach", einstellungsKennung(z))}>Nachmessen</button>
          )}
          {z.tesla && (
            <button type="button" className="button secondary" style={{ flex: "0 1 auto" }} disabled={fest} onClick={() => { const roh = rohwert(z); if (roh !== null) onAendern("tara", roh); }}>Nullabgleich</button>
          )}
        </div>
        <Bank z={z} />
        <p className="sp-hinweis">Roter Strich: Sonde. Spule: {de(-z.l * 50, 0)} bis {de(z.l * 50, 0)} cm.</p>
      </section>
    </div>
  );
}

function richtungsName([x, z]: [number, number]): string {
  const namen = ["rechts", "vorn rechts", "vorn", "vorn links", "links", "hinten links", "hinten (Norden)", "hinten rechts"];
  return namen[((Math.round((Math.atan2(z, x) * 4) / Math.PI) % 8) + 8) % 8]!;
}
