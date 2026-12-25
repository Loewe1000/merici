// Anzeige des Fotoeffekts unter der 3D-Bühne (szene.ts): Messgeräte groß (mit Lupe zum Ablesen), Schaltbild bzw. Elektroskop, Teilchen-Ansicht
// (Photonen treffen die Kathode, Elektronen mit Energieverteilung), Kennlinien mit Energiebilanz. Beim Ablesen (Zustand `ablesen`) stehen keine Zahlen
// der Spannung und keine Kennlinien da. Rechnet nur mit physik.ts.
import { useState, type ReactElement } from "react";
import { RichText } from "../../ui/content/richText";
import { spektralRgb } from "../kern/welle";
import { Kurvenbild, type Marke, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { AbleseLupe } from "../ui/AbleseLupe";
import { lupenFenster } from "../kern/ablese";
import { useUhr } from "../ui/useUhr";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import {
  K, ausgeloest, eMaxEv, ereignis, fotostrom, grenzspannung, kathode, ledBegrenzt, ledSpannung, ledStrom, ledVon, lichtFrequenz, linie, normalisiere, photonEv, spannungAblesen, stromAblesen,
  uvAmPlatte, type FotoZustand,
} from "./physik";
import { elektroskopLadung } from "./elektroskop";
import "./fotoeffekt.css";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const css = (nm: number, hell = 1): string => { const c = spektralRgb(nm * 1e-9); return `rgb(${Math.round(c[0] * 255 * hell)}, ${Math.round(c[1] * 255 * hell)}, ${Math.round(c[2] * 255 * hell)})`; };

export default function FotoPanel({ zustand, uhr }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const t = uhr.t;
  const [vergleich, setVergleich] = useState(false);
  const [bilanz, setBilanz] = useState(false);
  const liest = z.ablesen === 1;
  const q = z.versuch === 0 ? elektroskopLadung(uhr, z) : 1;

  return (
    <div className="sim-panel s6">
      {z.versuch !== 0 && (
        <section className="sp-karte" data-flach="" aria-labelledby="ft-messer">
          <h3 id="ft-messer">Messgeräte</h3>
          <Messgeraete z={z} />
        </section>
      )}

      <section className="sp-karte" aria-labelledby="ft-aufbau">
        <h3 id="ft-aufbau">{z.versuch === 0 ? "Elektroskop mit Zinkplatte" : "Schaltbild"}</h3>
        {z.versuch === 0 && <HallwachsBild z={z} q={q} t={t} />}
        {z.versuch === 1 && <FotozelleBild z={z} />}
        {z.versuch === 2 && <LedBild z={z} />}
        {z.versuch === 0 && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.2} extra={null} /></BuehnenPlatz>}
        {z.versuch === 0 && (
          <p className="sp-hinweis" role="status" aria-live="polite">
            {q < 0.02 ? "Das Elektroskop ist entladen. Mit „Neustart“ lädst du es neu auf." : q < 0.98 ? "Der Zeiger sinkt: Das Elektroskop verliert Ladung." : "Der Zeiger ist weit ausgeschlagen: Das Elektroskop ist geladen."}
          </p>
        )}
      </section>

      {z.versuch === 1 && (
        <section className="sp-karte" aria-labelledby="ft-teilchen">
          <h3 id="ft-teilchen">Teilchen-Ansicht</h3>
          <TeilchenBild z={z} t={t} />
          <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.2} /></BuehnenPlatz>
          <p className="sp-hinweis"><RichText text="Die Kugeln zeigen, wo eine Portion Licht ankommt. Löst sie ein Elektron aus, fliegt es mit mehr oder weniger Energie los, ein grauer Ring heißt: nichts passiert." /></p>
        </section>
      )}

      {z.versuch === 1 && !liest && (
        <section className="sp-karte" aria-labelledby="ft-kennlinie">
          <h3 id="ft-kennlinie" data-kurz="Kennlinie">Strom über der Gegenspannung</h3>
          <Kennlinie z={z} vergleich={vergleich} />
          <div className="sp-knoepfe nach-vorhersage" role="group" aria-label="Darstellung">
            <button type="button" className={"sp-knopf" + (vergleich ? " gewaehlt" : "")} aria-pressed={vergleich} onClick={() => setVergleich(!vergleich)}>Vergleich mit halber Helligkeit</button>
            <button type="button" className={"sp-knopf" + (bilanz ? " gewaehlt" : "")} aria-pressed={bilanz} onClick={() => setBilanz(!bilanz)}>Energiebilanz zeigen</button>
          </div>
          {bilanz && <Energiebilanz z={z} />}
        </section>
      )}

      {z.versuch === 2 && !liest && (
        <section className="sp-karte" aria-labelledby="ft-led">
          <h3 id="ft-led">Kennlinie der LED</h3>
          <LedKennlinie z={z} />
          <p className="sp-hinweis"><RichText text="Unterhalb einer bestimmten Spannung fließt praktisch kein Strom. Die Einsatzspannung $U_{\mathrm{E}}$ liest du dort ab, wo die LED gerade eben leuchtet." /></p>
        </section>
      )}
    </div>
  );
}

/** Die Anzeigen der Geräte groß. Beim Ablesen zeigt die Fotozelle den Spannungsmesser als vergrößerte Skala mit Zeiger statt einer Zahl */
function Messgeraete({ z }: { z: FotoZustand }) {
  const liest = z.ablesen === 1;
  if (z.versuch === 1) {
    const I = stromAblesen(fotostrom(z));
    const u = spannungAblesen(z);
    return (
      <>
        <div className="sp-kasten" aria-label="Anzeigen">
          <div><b>Strom am Messverstärker</b><RichText text={`$I = ${tex(I, 3)}\\,\\mathsf{nA}$`} /></div>
          {!liest && <div><b>Gegenspannung</b><RichText text={`$U_{\\mathrm{G}} = ${tex(u, 2)}\\,\\mathsf{V}$`} /></div>}
        </div>
        {liest && (
          <>
            <p className="sp-hinweis">Spannungsmesser, Skala vergrößert. Die Striche haben den Abstand 0,02 V.</p>
            <AbleseLupe fenster={lupenFenster(u, 0.3, K.ucMin, K.ucMax, 0.02)} teil={0.02} zahlenJe={5} skalaVon={K.ucMin} marke={u} einheit="V" markenName="Zeiger" beschreibung="Vergrößerter Ausschnitt der Skala des Spannungsmessers mit Zeiger" />
          </>
        )}
      </>
    );
  }
  const I = ledStrom(z);
  const u = z.ablesefehler ? spannungAblesen(z) : ledSpannung(z);
  return (
    <>
      <svg className="sp-svg" viewBox="0 0 440 112" role="img" aria-label={`Zwei Vielfachmessgeräte. Spannung an der LED ${de(u, 2)} Volt, Strom ${de(I, I < 9.995 ? 2 : 1)} Milliampere${ledBegrenzt(z) ? ", die Strombegrenzung der Quelle greift" : ""}.`}>
        <Anzeige x={20} y={36} w={190} text={de(u, 2)} einheit="V" titel="Spannung an der LED" />
        <Anzeige x={230} y={36} w={190} text={de(I, I < 9.995 ? 2 : 1)} einheit="mA" titel="Stromstärke" />
        {ledBegrenzt(z) && <text x={325} y={104} textAnchor="middle" className="t19" style={{ fill: "#b45309" }}>Strom begrenzt</text>}
      </svg>
    </>
  );
}

// ---------------------------------------------------------------------------
// Hallwachs-Versuch

function HallwachsBild({ z, q, t }: { z: FotoZustand; q: number; t: number }) {
  const winkel = 8 + 52 * q;
  const rad = (winkel * Math.PI) / 180;
  const uv = uvAmPlatte(z);
  const px = 120, py = 112, pivotY = 196;
  const ladungen = Array.from({ length: 7 }, (_, i) => i).filter((i) => i < Math.ceil(7 * q));
  const farbeLadung = z.negativ ? "#2563eb" : "#d23b2f";
  const zeichen = z.negativ ? "−" : "+";
  const lampeAn = z.lampe > 0;
  const glasX = 250;
  // Strahlen von der Lampe (links unten an der Lampe) zur Platte; mit Glas enden die UV-Strahlen an der Scheibe
  const strahlen = [0, 1, 2].map((i) => ({ x0: 318, y0: 52 + i * 12, x1: px + 38 - i * 26, y1: py - 6 + i * 4 }));
  const am = (st: { x0: number; y0: number; x1: number; y1: number }, x: number) => ({ x, y: st.y0 + ((st.y1 - st.y0) * (x - st.x0)) / (st.x1 - st.x0) });
  const elektronen = z.negativ && uv ? Array.from({ length: 5 }, (_, i) => { const ph = (t * 0.9 + i / 5) % 1; return { x: px - 30 + i * 15 + ph * 30, y: py - 14 - ph * 46, a: 1 - ph }; }) : [];
  const zurueck = !z.negativ && uv ? Array.from({ length: 4 }, (_, i) => { const ph = (t * 0.9 + i / 4) % 1; return { x: px - 24 + i * 16, y: py - 12 - Math.sin(ph * Math.PI) * 22 }; }) : [];
  return (
    <svg className="sp-svg" viewBox="0 0 460 290" role="img" aria-label={`Elektroskop mit Zinkplatte, ${z.negativ ? "negativ" : "positiv"} geladen. Der Zeiger steht bei ${Math.round(winkel)} Grad. ${z.lampe === 0 ? "Die Lampe ist aus." : z.lampe === 1 ? "Eine Glühlampe leuchtet auf die Platte." : "Eine Quecksilberlampe leuchtet auf die Platte."}${z.glas ? " Eine Glasscheibe steht davor." : ""}`}>
      {/* Elektroskop */}
      <rect x={64} y={150} width={112} height={110} rx={10} fill="var(--surface)" stroke="#4b5563" strokeWidth={3} />
      <line x1={px} y1={py + 8} x2={px} y2={pivotY} stroke="#4b5563" strokeWidth={5} />
      <ellipse cx={px} cy={py} rx={50} ry={9} fill="#aeb7c2" stroke="#4b5563" strokeWidth={2.5} />
      <text x={12} y={134} className="t19">Zinkplatte</text>
      <line x1={px} y1={pivotY} x2={px + 52 * Math.sin(rad)} y2={pivotY + 52 * Math.cos(rad)} stroke="#10151b" strokeWidth={4} strokeLinecap="round" />
      <circle cx={px} cy={pivotY} r={4} fill="#10151b" />
      <path d={`M ${px} ${pivotY + 34} A 34 34 0 0 0 ${px + 34 * Math.sin(rad)} ${pivotY + 34 * Math.cos(rad)}`} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="3 3" />
      {ladungen.map((i) => <text key={i} x={px - 42 + i * 14} y={py - 11} className="t19" style={{ fill: farbeLadung, fontWeight: 700 }}>{zeichen}</text>)}
      {/* Lampe, Strahlen, Glasscheibe */}
      <rect x={318} y={20} width={110} height={50} rx={8} fill={z.lampe === 2 ? "#6d28d9" : "#c8a24a"} opacity={lampeAn ? 1 : 0.35} stroke="#10151b" strokeWidth={2} />
      <text x={373} y={50} textAnchor="middle" className="t19" style={{ fill: lampeAn ? "#fff" : "var(--ink)" }}>{z.lampe === 2 ? "Hg-Lampe" : z.lampe === 1 ? "Glühlampe" : "Lampe aus"}</text>
      {lampeAn && strahlen.map((st, i) => {
        const ende = z.glas && z.lampe === 2 ? am(st, glasX) : { x: st.x1, y: st.y1 };
        return <line key={i} x1={st.x0} y1={st.y0} x2={ende.x} y2={ende.y} stroke={z.lampe === 2 ? "#7c3aed" : "#e8b923"} strokeWidth={3} strokeDasharray="7 5" />;
      })}
      {lampeAn && z.glas && z.lampe === 2 && strahlen.map((st, i) => { const a = am(st, glasX - 14); return <line key={"h" + i} x1={a.x} y1={a.y} x2={st.x1} y2={st.y1} stroke="#cbd5e1" strokeWidth={2.5} strokeDasharray="2 6" />; })}
      {z.glas && <rect x={glasX - 4} y={30} width={10} height={100} rx={3} fill="#9ec9ee" opacity={0.65} stroke="#4b6a88" strokeWidth={2} />}
      {z.glas && <text x={glasX + 1} y={146} textAnchor="middle" className="t19">Glas</text>}
      {elektronen.map((e, i) => <circle key={"e" + i} cx={e.x} cy={e.y} r={4.5} fill="#2563eb" opacity={e.a} />)}
      {zurueck.map((e, i) => <circle key={"r" + i} cx={e.x} cy={e.y} r={4.5} fill="#2563eb" opacity={0.85} />)}
      <text x={196} y={210} className="t19" style={{ fill: "var(--muted)" }}>Zeigerausschlag = Ladung</text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Fotozelle

function Anzeige({ x, y, w, text, einheit, titel }: { x: number; y: number; w: number; text: string; einheit: string; titel: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={42} rx={6} fill="#10151b" stroke="#4b5563" strokeWidth={2} />
      <text x={x + w - 52} y={y + 28} textAnchor="end" style={{ fill: "#8ef0b0", fontFamily: "ui-monospace, Menlo, monospace" }} className="t20">{text}</text>
      <text x={x + w - 44} y={y + 28} style={{ fill: "#9aa3ae" }} className="t19">{einheit}</text>
      <text x={x + w / 2} y={y - 6} textAnchor="middle" className="t19">{titel}</text>
    </g>
  );
}

function FotozelleBild({ z }: { z: FotoZustand }) {
  const lin = linie(z);
  const farbe = css(lin.nm);
  const geraet = (x: number, y: number, zeichen: string) => (
    <g>
      <circle cx={x} cy={y} r={19} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
      <text x={x} y={y + 7} textAnchor="middle" className="t19">{zeichen}</text>
    </g>
  );
  return (
    <svg className="sp-svg" viewBox="0 0 460 320" role="img" aria-label={`Schaltbild der Fotozelle mit ${kathode(z).name}-Kathode, beleuchtet mit der Linie bei ${lin.nm} Nanometer. Strommesser in Reihe, Spannungsmesser parallel zur Spannungsquelle.`}>
      <text x={10} y={24} className="t19" style={{ fill: "var(--muted)" }}>Linie: {lin.name}, {de(lin.nm, 1)} nm, Kathode: {kathode(z).name}</text>
      <rect x={8} y={98} width={60} height={44} rx={6} fill="#6d28d9" stroke="#10151b" strokeWidth={2} />
      <text x={38} y={166} textAnchor="middle" className="t19">Lampe</text>
      <rect x={86} y={90} width={10} height={60} fill={farbe} stroke="#10151b" strokeWidth={1.5} />
      <text x={91} y={80} textAnchor="middle" className="t19">Filter</text>
      <ellipse cx={240} cy={120} rx={104} ry={60} fill="#cfe8ff" fillOpacity={0.18} stroke="#4b5563" strokeWidth={2.5} />
      <path d="M 168 80 Q 154 120 168 160" fill="none" stroke="#8a8f98" strokeWidth={8} strokeLinecap="round" />
      <text x={158} y={196} textAnchor="end" className="t19">Kathode</text>
      <line x1={312} y1={90} x2={312} y2={150} stroke="#4b5563" strokeWidth={5} />
      <text x={326} y={172} className="t19">Anode</text>
      {[0, 1, 2].map((i) => <line key={i} x1={100} y1={108 + i * 12} x2={158} y2={92 + i * 28} stroke={farbe} strokeWidth={3} strokeDasharray="6 4" />)}
      <polyline points="312,150 312,240 252,240" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <polyline points="168,160 168,240 196,240" fill="none" stroke="var(--ink)" strokeWidth={2} />
      {/* Spannungsquelle (einstellbar) */}
      <line x1={218} y1={226} x2={218} y2={254} stroke="var(--ink)" strokeWidth={3} /><line x1={230} y1={232} x2={230} y2={248} stroke="var(--ink)" strokeWidth={5} />
      <line x1={196} y1={240} x2={218} y2={240} stroke="var(--ink)" strokeWidth={2} /><line x1={230} y1={240} x2={252} y2={240} stroke="var(--ink)" strokeWidth={2} />
      <path d="M 206 262 L 244 222" stroke="var(--ink)" strokeWidth={2} /><path d="M 244 222 l -9 3 m 9 -3 l -2 9" stroke="var(--ink)" strokeWidth={2} fill="none" />
      {/* Spannungsmesser parallel */}
      <polyline points="182,240 182,290 205,290" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <polyline points="268,240 268,290 243,290" fill="none" stroke="var(--ink)" strokeWidth={2} />
      {geraet(224, 290, "V")}
      {/* Strommesser in Reihe zwischen Anode und Kathode */}
      <polyline points="312,90 312,52 262,52" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <polyline points="224,52 168,52 168,80" fill="none" stroke="var(--ink)" strokeWidth={2} />
      {geraet(243, 52, "A")}
    </svg>
  );
}

function TeilchenBild({ z, t }: { z: FotoZustand; t: number }) {
  const W = 460, xK = 70, xA = 390, hoehe = 220;
  const farbe = css(linie(z).nm);
  const takt = 0.6 / Math.max(0.1, z.I / 100);
  const ug = grenzspannung(z);
  const b = ug > 0 ? z.Uc / ug : 0;
  const s = 1.25;
  const bs = (b * s * s) / 2;
  const i0 = Math.max(0, Math.floor((t - 2.2) / takt));
  const i1 = Math.floor(t / takt) + 1;
  const photonen: ReactElement[] = [];
  const elektronen: ReactElement[] = [];
  for (let i = i0; i <= i1; i++) {
    const e = ereignis(z, i);
    const tau = t - e.start;
    if (tau < 0) continue;
    const yK = 30 + e.ort * (hoehe - 60);
    const flug = 0.4;
    if (tau < flug) {
      const f = tau / flug;
      const xP = xK - 120 + f * 120, yP = yK - 70 + f * 70;
      photonen.push(<g key={"p" + i}><line x1={xP - 20} y1={yP - 14} x2={xP} y2={yP} stroke={farbe} strokeWidth={3.5} strokeLinecap="round" /><circle cx={xP} cy={yP} r={4.5} fill={farbe} /></g>);
    } else if (!e.elektron) {
      if (tau < flug + 0.5) photonen.push(<circle key={"w" + i} cx={xK + 2} cy={yK} r={4 + 14 * (tau - flug)} fill="none" stroke="#8a8f98" strokeWidth={1.5} opacity={1 - (tau - flug) / 0.5} />);
    } else {
      const u = e.u, tt = tau - flug;
      const x = Math.sqrt(u) * s * tt - bs * tt * tt;
      const tStopp = bs > 0 ? (Math.sqrt(u) * s) / bs : Infinity;
      if (tt > 2 * tStopp || (x >= 1 && tt > 0.01)) continue;
      const px = xK + 4 + Math.max(0, x) * (xA - xK - 8);
      elektronen.push(<g key={"e" + i}><circle cx={px} cy={yK + (px - xK) * 0.05 * (e.ort - 0.5)} r={5} fill={`hsl(${200 - 40 * u}, 85%, ${50 + 10 * u}%)`} stroke="#10151b" strokeWidth={1} /></g>);
    }
  }
  return (
    <svg className="sp-svg" viewBox={`0 0 ${W} ${hoehe}`} role="img" aria-label="Teilchen-Ansicht: Photonen treffen von links auf die Kathode, ausgelöste Elektronen fliegen zur Anode oder kehren im Gegenfeld um.">
      <rect x={xK - 8} y={14} width={8} height={hoehe - 40} fill="#8a8f98" />
      <rect x={xA} y={14} width={8} height={hoehe - 40} fill="#4b5563" />
      <text x={xK - 4} y={hoehe - 6} textAnchor="middle" className="t19">Kathode</text>
      <text x={xA + 4} y={hoehe - 6} textAnchor="middle" className="t19">Anode</text>
      {z.Uc > 0 && <text x={(xK + xA) / 2} y={20} textAnchor="middle" className="t19">Gegenfeld bremst: Anode negativ</text>}
      {z.Uc < 0 && <text x={(xK + xA) / 2} y={20} textAnchor="middle" className="t19">Feld beschleunigt: Anode positiv</text>}
      {photonen}
      {elektronen}
    </svg>
  );
}

function Kennlinie({ z, vergleich }: { z: FotoZustand; vergleich: boolean }) {
  const n = 120;
  const kurve = (zz: FotoZustand): Punkte => Array.from({ length: n + 1 }, (_, i) => { const u = K.ucMin + ((K.ucMax - K.ucMin) * i) / n; return [u, fotostrom(zz, u)] as const; });
  const halb: FotoZustand = { ...z, I: z.I / 2 };
  const reihen = [{ name: "I", farbe: "#d97706", punkte: kurve(z) }, ...(vergleich ? [{ name: "halbe Helligkeit", farbe: "#7c3aed", art: "gestrichelt" as const, punkte: kurve(halb) }] : [])];
  const marken: Marke[] = [{ x: z.Uc, y: fotostrom(z), farbe: "#d23b2f" }];
  return (
    <>
      <Kurvenbild titel={`Diagramm: Fotostrom gegen Gegenspannung bei ${kathode(z).name} und ${lichtFrequenzText(z)}. ${ausgeloest(z) ? "Der Strom fällt bei wachsender Gegenspannung auf null." : "Es fließt kein Fotostrom."}`}
        reihen={reihen} x={{ min: K.ucMin, max: K.ucMax }} y={{ min: 0, max: K.iSaett * 1.1 }} marken={marken}
        xAchse={{ tex: "U_{\\mathrm{G}}", einheit: "V" }} yAchse={{ tex: "I", einheit: "nA" }} yFein />
      <p className="sp-hinweis"><RichText text="Der rote Punkt zeigt deine Einstellung. Links von null beschleunigt das Feld die Elektronen, rechts bremst es sie. Die Form der Kurve ist ein vereinfachtes Modell: Gesichert sind der Sättigungsstrom und die Grenzspannung $U_{\mathrm{G}}$, bei der der Strom null wird." /></p>
    </>
  );
}
const lichtFrequenzText = (z: FotoZustand): string => `${Math.round(lichtFrequenz(z) / 1e12)} Terahertz`;

function Energiebilanz({ z }: { z: FotoZustand }) {
  const hf = photonEv(linie(z).nm), w = kathode(z).W, em = eMaxEv(z);
  const skala = 3.6;
  const B = 420;
  const px = (e: number) => 20 + (e / skala) * (B - 30);
  return (
    <div>
      <svg className="sp-svg" viewBox={`0 0 ${B + 20} 120`} role="img" aria-label={`Energiebilanz: Photon ${de(hf, 2)} Elektronenvolt, Austrittsarbeit ${de(w, 2)}, größte kinetische Energie ${de(em, 2)}`}>
        <rect x={px(0)} y={14} width={px(hf) - px(0)} height={26} fill="#f1c24b" stroke="#10151b" strokeWidth={1.5} />
        <text x={px(hf / 2)} y={32} textAnchor="middle" className="t19">Photon</text>
        <rect x={px(0)} y={58} width={px(Math.min(w, hf)) - px(0)} height={26} fill="#8a8f98" stroke="#10151b" strokeWidth={1.5} />
        <text x={px(Math.min(w, hf) / 2)} y={76} textAnchor="middle" className="t19">Austritt</text>
        {em > 0 && <rect x={px(w)} y={58} width={px(hf) - px(w)} height={26} fill="#2563eb" stroke="#10151b" strokeWidth={1.5} />}
        {em > 0 && <text x={px(hf)} y={108} textAnchor="end" style={{ fill: "#2563eb" }} className="t19">Bewegungsenergie</text>}
      </svg>
      <p className="sp-hinweis"><RichText text={`$h \\cdot f = ${tex(hf, 2)}\\,\\mathsf{eV}$, $W_{\\mathrm{A}} = ${tex(w, 2)}\\,\\mathsf{eV}$, also $E_{\\mathrm{max}} = h \\cdot f - W_{\\mathrm{A}}$. Die Bremsspannung muss also $e \\cdot U_{\\mathrm{G}} = E_{\\mathrm{max}}$ aufbringen.`} /></p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LED

function LedBild({ z }: { z: FotoZustand }) {
  const led = ledVon(z);
  const I = ledStrom(z);
  const glimmen = Math.max(0, Math.min(1, Math.log10(Math.max(I, 1e-6) / 0.02) / 2.2));
  const farbe = css(led.nm);
  return (
    <svg className="sp-svg" viewBox="0 0 460 250" role="img" aria-label={`Schaltbild: Quelle, Vorwiderstand, ${led.name}e LED und Strommesser in Reihe, Spannungsmesser parallel zur LED. Die LED ${glimmen > 0.05 ? "leuchtet" : "ist dunkel"}.`}>
      <polyline points="70,70 70,40 120,40" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <rect x={120} y={30} width={48} height={20} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
      <polyline points="168,40 205,40" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <polyline points="240,40 400,40 400,100" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <polyline points="400,140 400,210 70,210 70,130" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <line x1={50} y1={92} x2={90} y2={92} stroke="var(--ink)" strokeWidth={3} /><line x1={58} y1={108} x2={82} y2={108} stroke="var(--ink)" strokeWidth={5} />
      <line x1={70} y1={70} x2={70} y2={92} stroke="var(--ink)" strokeWidth={2} /><line x1={70} y1={108} x2={70} y2={130} stroke="var(--ink)" strokeWidth={2} />
      <text x={100} y={105} className="t19">Quelle</text>
      {glimmen > 0 && <circle cx={222} cy={40} r={34} fill={farbe} opacity={0.08 + 0.55 * glimmen} />}
      <polygon points="205,22 205,58 240,40" fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />
      <line x1={240} y1={20} x2={240} y2={60} stroke="var(--ink)" strokeWidth={3} />
      <circle cx={222} cy={40} r={11} fill={farbe} opacity={glimmen} />
      <text x={222} y={160} textAnchor="middle" className="t19">LED ({led.name})</text>
      <polyline points="186,40 186,110 206,110" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <polyline points="260,40 260,110 242,110" fill="none" stroke="var(--ink)" strokeWidth={2} />
      <circle cx={224} cy={110} r={19} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
      <text x={224} y={117} textAnchor="middle" className="t19">V</text>
      <circle cx={400} cy={120} r={20} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
      <text x={400} y={127} textAnchor="middle" className="t19">A</text>
    </svg>
  );
}

function LedKennlinie({ z }: { z: FotoZustand }) {
  const n = 140;
  const pk: Punkte = Array.from({ length: n + 1 }, (_, i) => { const u = (3.5 * i) / n; return [u, ledStrom(z, u)] as const; });
  const marken: Marke[] = [{ x: ledSpannung(z), y: ledStrom(z), farbe: "#d23b2f" }];
  return (
    <>
      <Kurvenbild titel={`Diagramm: Strom durch die LED gegen die Spannung. Der Strom steigt ab einer bestimmten Spannung steil an und wird bei 20 Milliampere von der Quelle begrenzt.`} reihen={[{ name: "I", farbe: "#d97706", punkte: pk }]}
        x={{ min: 0, max: 3.5 }} y={{ min: 0, max: 20 }} marken={marken} xAchse={{ tex: "U", einheit: "V" }} yAchse={{ tex: "I", einheit: "mA" }} yFein />
      <p className="sp-hinweis" role="status" aria-live="polite">
        {ledBegrenzt(z)
          ? `Strombegrenzung: Die Quelle hält den Strom bei ${K.iLedMax} mA fest. Obwohl du ${de(z.Ul, 2)} V eingestellt hast, liegen nur ${de(ledSpannung(z), 2)} V an der LED. Der flache Teil der Kurve ist kein Messwert der LED, sondern die Grenze der Quelle.`
          : `Die Quelle begrenzt den Strom auf ${K.iLedMax} mA, damit die LED nicht zerstört wird.`}
      </p>
    </>
  );
}

