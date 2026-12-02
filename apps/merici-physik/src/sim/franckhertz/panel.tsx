// Auswertungsfläche des Franck-Hertz-Versuchs (2D): Kennlinie I_A(U₁), die live mitgeschrieben wird (Aufnahme von Hand oder automatisch), und die
// Elektronen-Ansicht mit Energiebalken (Elektronen gewinnen Energie und geben beim Stoß genau E_a ab). Rechnet nur mit physik.ts.
import { useEffect, useRef, useState } from "react";
import { RichText } from "../../ui/content/richText";
import { Kurvenbild, type Marke, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { ElektronenLauf, K, auffaengerStrom, elektronEnergie, gasVon, kennlinie, leuchtProfil, maxima, normalisiere, stromAblesen, u1, u1Id, u2 } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const FARBE = { strom: "#d97706", marke: "#d23b2f", maxima: "#7c3aed" };

/** Farbe eines Elektrons nach seiner Energie (blau = langsam, orange = kurz vor der Anregung) */
const energieFarbe = (e: number, ea: number): string => {
  const t = Math.max(0, Math.min(1, e / ea));
  return `rgb(${Math.round(37 + 190 * t)}, ${Math.round(99 + 30 * t)}, ${Math.round(235 - 200 * t)})`;
};

export default function FranckHertzPanel({ zustand, uhr, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const gas = gasVon(z);
  const U = u1(z);
  const schluessel = JSON.stringify([z.gas, z.U2, z.U2h, z.T]);

  // ---- Kennlinie: bis zur größten bisher eingestellten Spannung gezeichnet
  const [erreicht, setErreicht] = useState(U);
  const [marken, setMarken] = useState(false);
  const [auto, setAuto] = useState(false);
  const letzterSchluessel = useRef(schluessel);
  useEffect(() => {
    if (letzterSchluessel.current !== schluessel) { letzterSchluessel.current = schluessel; setErreicht(U); setAuto(false); }
    else if (U > erreicht) setErreicht(U);
  }, [U, erreicht, schluessel]);
  const aktuell = useRef({ z, onAendern, gesperrt });
  aktuell.current = { z, onAendern, gesperrt };
  useEffect(() => {
    if (!auto) return;
    let raf = 0, letzte = 0, wert = u1(aktuell.current.z);
    const bild = (ts: number) => {
      const dt = letzte ? Math.min(0.1, (ts - letzte) / 1000) : 0;
      letzte = ts;
      const a = aktuell.current;
      const g = gasVon(a.z);
      wert = Math.min(g.u1Max, wert + (g.u1Max / 9) * dt);
      a.onAendern(u1Id(a.z), wert);
      if (wert >= g.u1Max) { setAuto(false); return; }
      raf = requestAnimationFrame(bild);
    };
    raf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(raf);
  }, [auto]);
  const gesperrtU = gesperrt.includes(u1Id(z));
  const starteAufnahme = () => { setErreicht(0); onAendern(u1Id(z), 0); setAuto(true); };

  const I = kennlinie(z);
  const iMax = Math.max(...I, 1e-9);
  const bis = Math.min(I.length - 1, Math.round(Math.max(erreicht, U) / K.rasterU));
  const spur: [number, number][] = [];
  const schrittSpur = Math.max(1, Math.floor(bis / 400));
  for (let i = 0; i <= bis; i += schrittSpur) spur.push([i * K.rasterU, I[i]!]);
  if (bis % schrittSpur !== 0) spur.push([bis * K.rasterU, I[bis]!]);
  const iJetzt = auffaengerStrom(z);
  const mx = maxima(z).filter((m) => m <= Math.max(erreicht, U) + 0.05);
  const kennMarken: Marke[] = [
    ...(marken ? mx.map((m) => ({ x: m, farbe: FARBE.maxima })) : []),
    { x: U, y: iJetzt, farbe: FARBE.marke },
  ];
  const yMax = Math.ceil((iMax * 1.1) / 5) * 5;

  // ---- Elektronen-Ansicht
  const lauf = useRef<{ k: string; l: ElektronenLauf } | null>(null);
  // Neu angelegt wird der Lauf nur bei anderem Gas, anderer Gegenspannung oder Temperatur und bei „Neustart“ der Uhr (Epoche); U₁ ändert sich laufend
  // (Aufnahme der Kennlinie) und wird dem Lauf nur nachgeführt.
  const kLauf = schluessel + "|" + uhr.epoche;
  if (!lauf.current || lauf.current.k !== kLauf) lauf.current = { k: kLauf, l: new ElektronenLauf(z, 10, 7) };
  const L = lauf.current.l;
  L.setzeZustand(z);
  useEffect(() => {
    uhr.schritt = (ds) => lauf.current?.l.schritt(ds);
    return () => { uhr.schritt = null; };
  }, [uhr]);
  const { profil, helligkeit } = leuchtProfil(z, 48);

  const BW = 460, X0 = 30, X1 = 400;
  const sx = (x: number) => X0 + x * (X1 - X0);
  const bandB = (X1 - X0) / 48;
  const farbeBand = z.gas === 0 ? "#ff7a1f" : "#8b5cf6";
  const balkenH = 96;
  const schrittE = gas.Ea > 10 ? 5 : 2;
  const teilstriche = Array.from({ length: Math.floor((gas.Ea * 1.25) / schrittE) + 1 }, (_, i) => i * schrittE);

  return (
    <div className="sim-panel s7">
      <section className="sp-karte" aria-labelledby="fh-kennlinie">
        <h3 id="fh-kennlinie">Kennlinie des Auffängerstroms</h3>
        <Kurvenbild
          titel={`Diagramm: Auffängerstrom gegen Beschleunigungsspannung bei ${gas.name}. Die Kurve ist bis ${de(Math.max(erreicht, U), 1)} V gezeichnet.`}
          reihen={[{ name: "I_A", farbe: FARBE.strom, punkte: spur as Punkte }]}
          x={{ min: 0, max: gas.u1Max }} y={{ min: 0, max: yMax }} marken={kennMarken}
          xAchse={{ tex: "U_{1}", einheit: "V" }} yAchse={{ tex: "I_{A}", einheit: "nA" }} yFein
        />
        <div className="sp-kasten" aria-label="Momentanwerte">
          <div><b>Beschleunigungsspannung</b><RichText text={`$U_{1} = ${tex(U, 1)}\\,\\mathsf{V}$`} /></div>
          <div><b>Auffängerstrom</b><RichText text={`$I_{A} = ${tex(stromAblesen(iJetzt), iJetzt < 10 ? 2 : 1)}\\,\\mathsf{nA}$`} /></div>
        </div>
        <div className="sp-knoepfe" role="group" aria-label="Aufnahme der Kennlinie">
          <button type="button" className="sp-knopf" disabled={gesperrtU} onClick={starteAufnahme}>Kennlinie aufnehmen</button>
          <button type="button" className="sp-knopf" disabled={!auto} onClick={() => setAuto(false)}>Anhalten</button>
          <button type="button" className="sp-knopf" onClick={() => setErreicht(U)}>Kurve löschen</button>
          <button type="button" className={"sp-knopf" + (marken ? " gewaehlt" : "")} aria-pressed={marken} onClick={() => setMarken(!marken)}>Maxima markieren</button>
        </div>
        <p className="sp-hinweis" role="status" aria-live="polite">{auto ? <RichText text={`Die Kennlinie läuft und die Spannung steigt gerade (jetzt $U_{1} = ${tex(U, 1)}\\,\\mathsf{V}$). Mit „Anhalten“ bleibt der erreichte Wert stehen.`} /> : "Stelle die Beschleunigungsspannung hoch: Die Kurve wird live mitgeschrieben. Der rote Punkt zeigt den aktuellen Wert. Der Abstand der Maxima ist die Anregungsenergie in eV. Kontaktspannung und Anfangsenergie der Elektronen verschieben die ganze Kurve im Modell nur um etwa 0,1 V."}</p>
      </section>

      <section className="sp-karte" aria-labelledby="fh-elektronen">
        <h3 id="fh-elektronen">Elektronen im Rohr</h3>
        <svg className="sp-svg" viewBox={`0 0 ${BW} 168`} role="img" aria-label={`Rohr von der Kathode zum Gitter. Zehn Elektronen laufen nach rechts. Bisher kamen ${L.gesamt} am Gitter an, ${L.anode} erreichten den Auffänger.`}>
          <text x={BW / 2} y={18} textAnchor="middle" className="t19">{z.gas === 0 ? "Orange Schichten:" : "Violett (Falschfarbe, in Wirklichkeit UV):"}</text>
          <text x={BW / 2} y={40} textAnchor="middle" className="t19">Hier regen Stöße die Atome an</text>
          <g transform="translate(0, 30)">
          <rect x={X0 - 10} y={22} width={X1 - X0 + 44} height={64} rx={8} fill="none" stroke="var(--line-strong)" strokeWidth={2} />
          {profil.map((p, i) => <rect key={i} x={X0 + i * bandB} y={24} width={bandB + 0.5} height={60} fill={farbeBand} opacity={Math.min(0.85, p * helligkeit * 1.3)} />)}
          <line x1={X0} y1={24} x2={X0} y2={84} stroke="#8a8f98" strokeWidth={5} />
          <line x1={X1} y1={24} x2={X1} y2={84} stroke="#4b5563" strokeWidth={2.5} strokeDasharray="3 3" />
          <line x1={X1 + 24} y1={24} x2={X1 + 24} y2={84} stroke="#4b5563" strokeWidth={5} />
          {L.elektronen.map((el, i) => {
            const e = elektronEnergie(z, el);
            const y = 32 + ((i * 7) % 11) * 4.6;
            return (
              <g key={i}>
                {el.blitz > 0 && <circle cx={sx(el.x)} cy={y} r={7 + 14 * el.blitz} fill="none" stroke={farbeBand} strokeWidth={2.5} opacity={el.blitz / 0.3} />}
                <circle cx={sx(el.x)} cy={y} r={5.5} fill={energieFarbe(e, gas.Ea)} stroke="#10151b" strokeWidth={1} />
              </g>
            );
          })}
          <text x={X0} y={108} textAnchor="middle" className="kursiv t19">K</text>
          <text x={X1} y={108} textAnchor="middle" className="kursiv t19">G</text>
          <text x={X1 + 24} y={108} textAnchor="middle" className="kursiv t19">A</text>
          </g>
          <text x={BW / 2} y={162} textAnchor="middle" className="t19">K Kathode, G Gitter, A Auffänger</text>
        </svg>
        <svg className="sp-svg" viewBox={`0 0 ${BW} ${balkenH + 38}`} role="img" aria-label="Energiebalken der zehn Elektronen mit Skala in Elektronvolt; eine rote Linie zeigt die Anregungsenergie">
          <g transform="translate(0, 22)">
            <text x={4} y={-4} className="t19"><tspan className="kursiv">E</tspan> in eV</text>
            {teilstriche.map((t) => {
              const y = balkenH + 6 - (t / (gas.Ea * 1.25)) * balkenH;
              return (
                <g key={t}>
                  <line x1={42} y1={y} x2={BW - 20} y2={y} stroke="var(--line)" strokeWidth={1} opacity={0.6} />
                  <text x={38} y={y + 6} textAnchor="end" className="t19" style={{ fontSize: 22 }}>{t}</text>
                </g>
              );
            })}
            {L.elektronen.map((el, i) => {
              const e = Math.max(0, elektronEnergie(z, el));
              const h = Math.min(balkenH, (e / (gas.Ea * 1.25)) * balkenH);
              return <rect key={i} x={56 + i * 36} y={balkenH + 6 - h} width={26} height={h} rx={3} fill={energieFarbe(e, gas.Ea)} />;
            })}
            <line x1={42} y1={balkenH + 6 - balkenH / 1.25} x2={BW - 20} y2={balkenH + 6 - balkenH / 1.25} stroke="#d23b2f" strokeWidth={2} strokeDasharray="6 4" />
            <text x={BW - 4} y={-4} textAnchor="end" className="t19" style={{ fill: "#d23b2f" }}>Anregung ab <tspan className="kursiv">E</tspan><tspan baselineShift="sub" fontSize="14">a</tspan></text>
            <line x1={42} y1={balkenH + 6} x2={BW - 20} y2={balkenH + 6} stroke="var(--ink)" strokeWidth={1.5} />
          </g>
        </svg>
        <p className="sp-hinweis">Jeder Balken ist ein Elektron. Bei einem Stoß mit Anregung sinkt sein Balken um die Höhe der roten Linie.</p>
        {/* Zeitsteuerung und Zähler liegen im Laborplatz auf der Bühne (BuehnenPlatz), sonst hier im Panel */}
        <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.05} /></BuehnenPlatz>
        <BuehnenPlatz ort="werte">
          <div className="sp-kasten" data-werte role="group" aria-label="Zähler">
            <div><b>Elektronen am Gitter</b><span>{L.gesamt}</span></div>
            <div><b>davon am Auffänger</b><span>{L.anode}</span></div>
            <div><b>Stöße mit Anregung</b><span>{L.stoesse}</span></div>
          </div>
        </BuehnenPlatz>
        <p className="sp-hinweis">Das Gitter beschleunigt die Elektronen, doch die meisten fliegen durch die Maschen hindurch. Der Auffänger fängt die Elektronen ein, die dahinter ankommen. Sein Strom ist der Auffängerstrom. Im Modell liegen die Leuchtschichten dort, wo die Elektronen die Anregungsenergie erreicht haben.</p>
        <p className="sp-hinweis"><RichText text={`Die Gegenspannung ist $U_{2} = ${tex(u2(z), 1)}\\,\\mathsf{V}$: Elektronen, die am Gitter weniger Energie haben, kehren um und erreichen den Auffänger nicht.`} /></p>
      </section>
    </div>
  );
}
