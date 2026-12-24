// Hauptfläche des Schwingkreises (2D, ohne 3D-Bühne): Schaltung mit Umschalter, Oszilloskop (U_C und I, Zeitbasis, Zeitdehnung, Einzelschuss),
// Energiebalken (Kondensator, Spule, Umgebung, Summe), Analogie-Ansicht Feder-Masse-Pendel, bei erzwungener Schwingung Resonanzkurve und Phase.
// Gerechnet wird mit dem ODE-Löser (kern/schaltung.ts) in festen Schritten der Uhr; gezeichnet wird, was der Löser aufgezeichnet hat.
import { useEffect, useMemo, useRef, useState } from "react";
import { groesseMath } from "../../content/physik/formelLatex";
import { RichText } from "../../ui/content/richText";
import { Loeser, erzwungen, feldEnergieC, feldEnergieL, reihenkreis, type Rlc } from "../kern/schaltung";
import { Kurvenbild, Legende, type Marke, type Punkte, type Reihe } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { Draht, Knoten, KondensatorSenkrecht, QuelleSenkrecht, SpuleWaagerecht, WiderstandSenkrecht, Zeichen } from "../ui/schaltsymbole";
import { useUhr } from "../ui/useUhr";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import "./schwingkreis.css";
import { K, ampereProKasten, eigenschaften, erzwungenAmplitude, bandVon, fBereich, fenster, kreis, maximaInKaesten, normalisiere, periodeThomson, resonanzfrequenz, standbildKurve, voltProKasten, type SchwingZustand } from "./physik";

/** Zahl mit Komma und Minuszeichen; ein Wert, der auf null rundet, bekommt kein Vorzeichen (nie „−0,0“) */
const de = (v: number, stellen: number) => {
  const s = v.toFixed(stellen);
  return (Number(s) === 0 ? s.replace("-", "") : s).replace(".", ",").replace("-", "−");
};
const FARBE = { uc: "#4ea1ff", i: "#ffb454", ug: "#9be37a", huell: "#8fb5d8" };

/** Rechnung für einen Durchlauf: Löser, aufgezeichnete Messpunkte für den Schirm, Energien */
class Lauf {
  readonly p: Rlc;
  readonly loeser: Loeser;
  readonly tt: number[] = [];
  readonly uC: number[] = [];
  readonly i: number[] = [];
  readonly uG: number[] = [];
  private zaehler = 0;
  private readonly alle: number;
  private readonly fenster: number;
  eRef: number;
  constructor(readonly z: SchwingZustand, readonly aktiv: boolean, readonly epoche: number) {
    this.p = kreis(z);
    const e = z.betrieb === 1 ? (t: number) => z.UG * Math.sin(2 * Math.PI * z.fG * t) : () => 0;
    this.loeser = new Loeser(reihenkreis(this.p, e), z.betrieb === 1 ? [0, 0, 0] : [z.U0, 0, 0]);
    this.fenster = fenster(z);
    this.alle = Math.max(1, Math.ceil(this.fenster / K.ds / 700));
    this.eRef = z.betrieb === 1 ? 1e-12 : feldEnergieC(z.C, z.U0);
    this.eintragen(0);
  }
  private eintragen(t: number) {
    const z = this.z;
    this.tt.push(t); this.uC.push(this.loeser.y[0]!); this.i.push(this.loeser.y[1]!);
    this.uG.push(z.betrieb === 1 ? z.UG * Math.sin(2 * Math.PI * z.fG * t) : 0);
    while (this.tt.length > 1 && this.tt[0]! < t - this.fenster * 1.02) { this.tt.shift(); this.uC.shift(); this.i.shift(); this.uG.shift(); }
  }
  schritt(ds: number, t: number) {
    if (!this.aktiv) return;
    this.loeser.schritt(ds);
    if (++this.zaehler % this.alle === 0) this.eintragen(t);
    if (this.z.betrieb === 1) {
      const s = this.energie().summe;
      if (s > this.eRef) this.eRef = s;
    }
  }
  energie() {
    const y = this.loeser.y;
    const ec = feldEnergieC(this.p.C, y[0]!), el = feldEnergieL(this.p.L, y[1]!), er = y[2]!;
    return { ec, el, er, summe: ec + el + er };
  }
}

/** Uhren, die beim Ablesen schon einmal angehalten wurden (danach entscheidet das Kind mit „Start“) */
const angehalten = new WeakSet<object>();

export default function SchwingkreisPanel({ zustand, uhr }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const aktiv = z.betrieb === 1 || z.schwingen;
  const schluessel = JSON.stringify([z.C, z.n, z.kern, z.R, z.U0, z.betrieb, z.fG, z.UG, z.zeitbasis, aktiv]) + ":" + uhr.epoche;
  const lauf = useRef<{ k: string; l: Lauf } | null>(null);
  if (!lauf.current || lauf.current.k !== schluessel) lauf.current = { k: schluessel, l: new Lauf(z, aktiv, uhr.epoche) };
  const L = lauf.current.l;
  useEffect(() => {
    uhr.schritt = (ds, t) => lauf.current?.l.schritt(ds, t);
    return () => { uhr.schritt = null; };
  }, [uhr]);

  // Beim Ablesen steht das Live-Oszilloskop am Anfang still (Text: „bleibt dunkel, bis du Start drückst“), wie beim RC-Kreis
  useEffect(() => { if (normalisiere(zustand).ablesen > 0 && normalisiere(zustand).betrieb === 0 && !angehalten.has(uhr)) { angehalten.add(uhr); if (uhr.laeuft) { uhr.laeuft = false; uhr.aendere(); } } }, [uhr]); // eslint-disable-line react-hooks/exhaustive-deps

  const e = eigenschaften(z);
  const W = fenster(z);
  const vk = voltProKasten(z), ik = ampereProKasten(z);
  // Die Generatorspannung ist in der Resonanz viel kleiner als U_C: eigene Skala, damit sie gut zu sehen bleibt (Ausschlag höchstens 2,5 Kästchen)
  const vkG = [0.5, 1, 2, 5].find((s) => z.UG / s <= 2.5) ?? 5;
  /** Resonanz am Generator untersuchen (Kurskurve nicht vorgezeichnet): nur Oszilloskop und Kurven, keine weiteren Anzeigen */
  const nurResonanz = z.betrieb === 1 && z.ablesen > 0;
  const t = uhr.t;
  const yAkt = L.loeser.y;
  const uCJetzt = aktiv ? yAkt[0]! : z.U0;
  const iJetzt = aktiv ? yAkt[1]! : 0;
  const en = L.energie();
  const rolling = !z.einzel && t > W;
  const x0 = rolling ? t - W : 0;

  // Spuren in Kästchen-Einheiten (x: 0 bis 10, y: −4 bis 4)
  const spur = (werte: readonly number[], skala: number): Punkte => {
    const out: [number, number][] = [];
    for (let k = 0; k < L.tt.length; k++) { const x = (L.tt[k]! - x0) / z.zeitbasis; if (x >= -0.01 && x <= K.kaesten + 0.01) out.push([x, werte[k]! / skala]); }
    return out;
  };
  const reihen: Reihe[] = [];
  if (aktiv) {
    if (z.betrieb === 1) reihen.push({ name: "U_G", farbe: FARBE.ug, punkte: spur(L.uG, vkG), dicke: 2.6 });
    reihen.push({ name: "U_C", farbe: FARBE.uc, punkte: spur(L.uC, vk), dicke: z.betrieb === 0 ? 5 : undefined });
    // I dünn über der dicken U_C-Linie: Liegen beide auf null, bleiben beide zu sehen
    // Bei Dämpfung liegen U_C und I am Ende beide auf der Nulllinie: I gestrichelt, so bleibt sie neben der dicken U_C-Linie zu erkennen
    if (z.betrieb === 0) reihen.push({ name: "I", farbe: FARBE.i, punkte: spur(L.i, ik), dicke: 2.4, art: e.art === "ungedaempft" ? undefined : "gestrichelt" });
    if (z.betrieb === 0 && e.art === "schwach") {
      const n = 120, plus: [number, number][] = [], minus: [number, number][] = [];
      for (let k = 0; k <= n; k++) { const tk = x0 + (W * k) / n; const a = (z.U0 * Math.exp(-e.delta * tk)) / vk; plus.push([(tk - x0) / z.zeitbasis, a]); minus.push([(tk - x0) / z.zeitbasis, -a]); }
      reihen.unshift({ name: "Einhüllende", farbe: FARBE.huell, punkte: plus, art: "gestrichelt", dicke: 1.8 }, { name: "Einhüllende", farbe: FARBE.huell, punkte: minus, art: "gestrichelt", dicke: 1.8 });
    }
  } else {
    reihen.push({ name: "U_C", farbe: FARBE.uc, punkte: [[0, z.U0 / vk], [K.kaesten, z.U0 / vk]] });
  }

  // Energie
  const eRef = Math.max(L.eRef, 1e-15);
  const eBalken = aktiv ? [en.ec, en.el, en.er, en.summe] : [feldEnergieC(z.C, z.U0), 0, 0, feldEnergieC(z.C, z.U0)];
  const eRefAnzeige = aktiv ? eRef : feldEnergieC(z.C, z.U0);

  const dehnungText = `${de(z.dehnung / 1000, z.dehnung >= 1000 ? 0 : 1)} s`;
  const thomsonT = periodeThomson(z);
  const fertig = uhr.fertig;
  // Ablesen am Standbild: T steht nirgends als Zahl (weder als Periodendauer noch nach Thomson), das Kind zählt Kästchen
  const liest = z.ablesen > 0 && z.betrieb === 0;

  return (
    <div className="sim-panel s4">
      <section className="sp-karte" aria-labelledby="s4-oszi" ref={z.betrieb === 1 ? breiterSchirm : undefined}>
        <h3 id="s4-oszi">Oszilloskop</h3>
        <Kurvenbild oszi titel={`Oszilloskop mit ${z.betrieb === 1 ? "Generatorspannung und " : ""}Kondensatorspannung${z.betrieb === 0 ? " und Strom" : ""}`} reihen={reihen} x={{ min: 0, max: K.kaesten }} y={{ min: -4, max: 4 }} />
        <ul className="s4-skala">
          <li><RichText text={`Zeit: ${groesseMath(de(z.zeitbasis * 1000, z.zeitbasis < 1e-3 ? 2 : 1), "ms")} pro Kästchen`} /></li>
          <li style={{ color: FARBE.uc }}><RichText text={`$U_{C}$: ${groesseMath(de(vk, vk < 1 ? 1 : 0), "V")} pro Kästchen`} /></li>
          {z.betrieb === 0 && <li style={{ color: FARBE.i }}><RichText text={`$I$: ${groesseMath(de(ik * 1000, ik < 0.01 ? 1 : 0), "mA")} pro Kästchen`} /></li>}
          {z.betrieb === 1 && <li style={{ color: FARBE.ug }}><RichText text={`$U_{G}$: ${groesseMath(de(vkG, vkG < 1 ? 1 : 0), "V")} pro Kästchen (eigene Skala)`} /></li>}
        </ul>
        {liest && <p className="sp-hinweis">Das Standbild unten genügt zum Ablesen. Dieses Oszilloskop steht still, bis du „Start“ drückst.</p>}
        {!nurResonanz && <p className="sp-hinweis">Die Skalen für Spannung und Strom passen sich deinen Einstellungen an: Die Kurve soll höchstens drei Kästchen hoch ausschlagen. Lies darum nach jeder Änderung die Werte „pro Kästchen“ neu ab.</p>}
        {z.betrieb === 0 && e.art === "schwach" && <Legende eintraege={[{ farbe: FARBE.huell, tex: z.schlicht ? "\\text{Grenze der Ausschläge}" : "\\pm U_{0} \\cdot \\mathrm{e}^{-\\delta \\cdot t}", gestrichelt: true }]} />}
        <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={W / 50} /></BuehnenPlatz>
        <p className="sp-hinweis" role="status" aria-live="polite">
          {fertig && aktiv ? "Einzelschuss fertig: Die Kurve bleibt stehen. Mit „Neustart“ beginnt sie von vorn. " : ""}
          <RichText text={`Zeitdehnung 1 : ${z.dehnung}: Der Vorgang läuft ${z.dehnung}-mal langsamer ab. Die Achse zeigt die Zeit der Schaltung, jetzt $t = ${de(t * 1000, 3).replace(",", "{,}")}\\,\\mathsf{ms}$. Du wartest also ${z.dehnung}-mal so lang: Eine Millisekunde der Schaltung dauert für dich ${dehnungText}.`} />
        </p>
      </section>

      {liest && <Standbild z={z} aktiv={aktiv} vk={vk} ik={ik} />}

      {!nurResonanz && <section className="sp-karte" aria-labelledby="s4-schaltung">
        <h3 id="s4-schaltung">Schaltung</h3>
        <Schaltbild z={z} uC={uCJetzt} i={iJetzt} iRef={Math.max(1e-9, aktiv ? (z.betrieb === 1 ? erzwungenAmplitude(z).iAmp : z.U0 * Math.sqrt(z.C / kreis(z).L)) : 1)} uRef={z.betrieb === 1 ? Math.max(z.UG, 1e-9) : z.U0} />
        <div className="sp-kasten" aria-label="Momentanwerte">
          <div><b>Kondensatorspannung</b><RichText text={`$U_{C} = ${de(uCJetzt, 2).replace(",", "{,}")}\\,\\mathsf{V}$`} /></div>
          <div><b>Stromstärke</b><RichText text={`$I = ${de(iJetzt * 1000, 1).replace(",", "{,}")}\\,\\mathsf{mA}$`} /></div>
          {z.betrieb === 0 && Number.isFinite(e.T) && !liest && !z.schlicht && <div><b>{e.art === "schwach" ? "Periodendauer (gedämpft)" : "Periodendauer"}</b><RichText text={`$T = ${de(e.T * 1000, 3).replace(",", "{,}")}\\,\\mathsf{ms}$`} /></div>}
          {z.betrieb === 0 && e.art === "schwach" && !liest && !z.schlicht && <div><b>Nach Thomson (ohne Widerstand)</b><RichText text={`$T_{0} = ${de(thomsonT * 1000, 3).replace(",", "{,}")}\\,\\mathsf{ms}$`} /></div>}
          {z.betrieb === 0 && e.art === "schwach" && !z.schlicht && <div><b>Abklingzeit</b><RichText text={`$\\frac{1}{\\delta} = ${de(1000 / e.delta, 2).replace(",", "{,}")}\\,\\mathsf{ms}$`} /></div>}
        </div>
      </section>}

      {!nurResonanz && <section className="sp-karte" aria-labelledby="s4-energie">
        <h3 id="s4-energie">Energie</h3>
        <EnergieBalken werte={eBalken} ref0={eRefAnzeige} />
        <p className="sp-hinweis"><RichText text={z.betrieb === 1 ? "Der Generator liefert ständig Energie nach. Die Summe der Balken ist die bisher gelieferte Energie." : e.art === "ungedaempft" ? "Ohne Widerstand bleibt die Summe der Balken gleich: Die Energie pendelt zwischen Kondensator und Spule." : "Der Widerstand wandelt Energie in Wärme um, sie geht an die Umgebung. Die Summe der Balken bleibt gleich der Anfangsenergie."} /></p>
      </section>}

      {z.pendel && !nurResonanz && <section className="sp-karte" aria-labelledby="s4-pendel">
        <h3 id="s4-pendel" data-kurz="Federpendel">Vergleich mit dem Feder-Masse-Pendel</h3>
        <Pendel x={uCJetzt / (z.betrieb === 1 ? Math.max(erzwungenAmplitude(z).uCAmp, z.UG) : z.U0)} v={iJetzt / Math.max(1e-9, z.betrieb === 1 ? erzwungenAmplitude(z).iAmp : z.U0 * Math.sqrt(z.C / kreis(z).L))} reibung={z.R > 0} />
        <ul className="s4-analogie nach-vorhersage">
          <li><RichText text="$U_{C}$ (und die Ladung $Q$) entspricht der Auslenkung $x$" /></li>
          <li><RichText text="Der Strom $I$ entspricht der Geschwindigkeit $v$" /></li>
          <li><RichText text="Die Induktivität $L$ entspricht der Masse $m$, denn beide wehren sich gegen Änderungen" /></li>
          <li><RichText text="$\frac{1}{C}$ entspricht der Federhärte $D$, der Widerstand $R$ der Reibung" /></li>
          <li><RichText text="Darum haben beide dieselbe Form: $T = 2\pi \cdot \sqrt{L \cdot C}$ und $T = 2\pi \cdot \sqrt{\frac{m}{D}}$" /></li>
        </ul>
      </section>}

      {z.betrieb === 1 && <Resonanz z={z} mitTabelle={z.ablesen === 2} />}
    </div>
  );
}

/** Mit Generator ist der Schirm in der Höhe begrenzt: Die Kästchen werden breiter statt kleiner, das Raster füllt die ganze Karte.
 *  Die Strichstärken bleiben (vector-effect in schwingkreis.css), Text steht keiner im Schirm. */
const breiterSchirm = (karte: HTMLElement | null) => { karte?.querySelector(".kv.oszi svg")?.setAttribute("preserveAspectRatio", "none"); };

/** Schaltbild: Netzgerät links, Kondensator in der Mitte, Spule mit Widerstand rechts, Umschalter oben; der benutzte Weg ist farbig */
export function Schaltbild({ z, uC, i, iRef, uRef }: { z: SchwingZustand; uC: number; i: number; iRef: number; uRef: number }) {
  const erz = z.betrieb === 1;
  const links = !erz && !z.schwingen;
  const rechts = erz || z.schwingen;
  const blattEnde = links ? [160, 48] : [280, 48];
  const pfeilA = Math.min(1, Math.abs(i) / iRef);
  return (
    <svg className="sp-svg" viewBox="0 0 440 220" role="img" aria-label={erz ? "Schaltung mit Generator, Kondensator, Spule und Widerstand" : `Schaltung: Umschalter steht auf ${z.schwingen ? "Schwingen" : "Laden"}`}>
      {/* Drähte */}
      {!erz && <Draht aktiv={links} punkte={[[160, 48], [60, 48], [60, 70]]} />}
      {!erz && <Draht aktiv={links} punkte={[[60, 112], [60, 172], [220, 172]]} />}
      {erz
        ? <><Draht aktiv punkte={[[220, 172], [308, 172]]} /><Draht aktiv punkte={[[352, 172], [380, 172], [380, 125]]} /></>
        : <Draht aktiv={rechts} punkte={[[220, 172], [380, 172], [380, 125]]} />}
      <Draht aktiv={rechts} punkte={[[380, 70], [380, 48], [344, 48]]} />
      <Draht aktiv={rechts} punkte={[[280, 48], [296, 48]]} />
      <Draht aktiv punkte={[[220, 150], [220, 172]]} />
      <Draht aktiv punkte={[[220, 106], [220, 64]]} />
      {!erz && <Knoten x={220} y={172} />}
      {/* Bauteile */}
      {!erz && <QuelleSenkrecht x={60} y={91} />}
      {erz && <><circle className="sp-rund" cx={330} cy={172} r={22} /><path d="M 316 172 q 7 -12 14 0 t 14 0" className="sp-linie" style={{ strokeWidth: 2.4 }} /></>}
      <KondensatorSenkrecht x={220} y={128} q={uC / uRef} />
      <SpuleWaagerecht x={320} y={48} kern={z.kern} />
      <WiderstandSenkrecht x={380} y={98} />
      {/* Umschalter: Drehpunkt, zwei Kontakte, Blatt; mit Generator gibt es nur einen Weg, also eine durchgehende Leitung */}
      {erz ? <Draht aktiv punkte={[[220, 64], [220, 48], [280, 48]]} /> : <>
        <circle className="sp-punkt" cx={220} cy={64} r={5} />
        <circle className="sp-rund" cx={160} cy={48} r={5} />
        <circle className="sp-rund" cx={280} cy={48} r={5} />
        <line className="sp-linie sp-blatt" x1={220} y1={64} x2={blattEnde[0]} y2={blattEnde[1]} style={{ stroke: "var(--accent)", strokeWidth: 4.5 }} />
      </>}
      {/* Strompfeil auf dem unteren Draht */}
      <g opacity={0.25 + 0.75 * pfeilA}>
        <polygon points={i >= 0 ? "246,160 264,172 246,184" : "264,160 246,172 264,184"} fill={FARBE.i} stroke="var(--ink)" strokeWidth={1.2} />
      </g>
      {/* Beschriftung */}
      {!erz && <Zeichen x={92} y={96} s="U" idx="0" />}
      {erz && <Zeichen x={330} y={208} s="U" idx="G" anker="middle" />}
      <Zeichen x={246} y={132} s="C" />
      <Zeichen x={312} y={30} s="L" anker="middle" />
      <Zeichen x={404} y={102} s="R" />
      <Zeichen x={255} y={206} s="I" anker="middle" />
      {!erz && <text x={128} y={34} textAnchor="middle">Laden</text>}
      {!erz && <text x={312} y={80} textAnchor="middle">Schwingen</text>}
    </svg>
  );
}

function EnergieBalken({ werte, ref0 }: { werte: number[]; ref0: number }) {
  const namen: { s: string; idx?: string; farbe: string }[] = [
    { s: "E", idx: "C", farbe: FARBE.uc }, { s: "E", idx: "L", farbe: FARBE.i }, { s: "E", idx: "Umgebung", farbe: "#8a8f98" }, { s: "Σ", farbe: "var(--ink)" },
  ];
  const H0 = 130, x0 = 28;
  // Einheit für alle Balken gleich: ab 10 000 µJ in mJ
  const mJ = werte[3]! * 1e6 >= 10000;
  const zeigeE = (v: number) => (mJ ? `${de(v * 1e3, 1)} mJ` : `${de(v * 1e6, werte[3]! * 1e6 < 10 ? 2 : 1)} µJ`);
  return (
    <svg className="sp-svg" viewBox="0 0 420 230" role="img" aria-label={`Energiebalken: Kondensator ${de((werte[0]! / ref0) * 100, 0)} Prozent, Spule ${de((werte[1]! / ref0) * 100, 0)} Prozent, Umgebung ${de((werte[2]! / ref0) * 100, 0)} Prozent, Summe ${de((werte[3]! / ref0) * 100, 0)} Prozent`}>
      <line x1={x0 - 6} x2={410} y1={170} y2={170} stroke="var(--ink)" strokeWidth={2} />
      {namen.map((n, k) => {
        const h = Math.min(1, Math.max(0, werte[k]! / ref0)) * H0;
        const bx = x0 + k * 96;
        return (
          <g key={k}>
            <rect x={bx} y={170 - h} width={64} height={h} fill={n.farbe} opacity={k === 3 ? 0.9 : 0.85} rx={3} />
            <text x={bx + 32} y={170 - h - 8} textAnchor="middle" className="s4-zahl">{zeigeE(werte[k]!)}</text>
            <Zeichen x={bx + 32} y={196} s={n.s} idx={n.idx} anker="middle" />
          </g>
        );
      })}
      <text x={x0 + 2 * 96 + 32} y={218} textAnchor="middle" fontSize="13">(Umgebung: in Wärme umgewandelt)</text>
    </svg>
  );
}

/** Feder-Masse-Pendel: Auslenkung x und Geschwindigkeit v (beide von −1 bis 1, bezogen auf den Höchstwert) */
function Pendel({ x, v, reibung }: { x: number; v: number; reibung: boolean }) {
  const mitte = 220, auslenk = Math.max(-1.1, Math.min(1.1, x)) * 90;
  const links = mitte + auslenk - 32;
  const n = 14;
  let d = `M 30 76`;
  for (let k = 0; k < n; k++) {
    const xa = 30 + ((links - 30) * (k + 0.5)) / n, xb = 30 + ((links - 30) * (k + 1)) / n;
    d += ` L ${xa.toFixed(1)} ${k % 2 ? 62 : 90} L ${xb.toFixed(1)} 76`;
  }
  const pf = Math.max(-1.1, Math.min(1.1, v)) * 70;
  return (
    <svg className="sp-svg" viewBox="0 0 440 150" role="img" aria-label="Feder-Masse-Pendel: Der Klotz schwingt wie die Kondensatorspannung">
      <rect x={14} y={40} width={10} height={72} fill="var(--ink)" opacity={0.7} />
      <line x1={14} x2={430} y1={116} y2={116} stroke="var(--ink)" strokeWidth={2} />
      <path d={d + ` L ${links} 76`} fill="none" stroke="var(--ink)" strokeWidth={2.6} strokeLinejoin="round" />
      <line x1={mitte} x2={mitte} y1={34} y2={116} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="4 4" opacity={0.6} />
      <rect x={links} y={54} width={64} height={44} rx={5} fill={FARBE.uc} opacity={0.85} stroke="var(--ink)" strokeWidth={2} />
      {reibung && <g stroke="var(--ink)" strokeWidth={1.6} opacity={0.7}><line x1={links + 4} x2={links + 14} y1={104} y2={112} /><line x1={links + 20} x2={links + 30} y1={104} y2={112} /><line x1={links + 36} x2={links + 46} y1={104} y2={112} /><line x1={links + 52} x2={links + 60} y1={104} y2={112} /></g>}
      {Math.abs(pf) > 3 && <g><line x1={links + 32} y1={44} x2={links + 32 + pf} y2={44} stroke={FARBE.i} strokeWidth={4.5} /><polygon points={pf > 0 ? `${links + 32 + pf + 11},44 ${links + 32 + pf},37 ${links + 32 + pf},51` : `${links + 32 + pf - 11},44 ${links + 32 + pf},37 ${links + 32 + pf},51`} fill={FARBE.i} /></g>}
      <Zeichen x={mitte + 4} y={30} s="x" />
      <text x={mitte + 18} y={30} fontSize="13">= 0</text>
      <Zeichen x={30} y={140} s="m" /><text x={46} y={140}>entspricht</text><Zeichen x={118} y={140} s="L" />
    </svg>
  );
}

/** Resonanzkurve Û_C/Û_G über f und Phase von U_C gegenüber U_G (nur erzwungene Schwingung); Messpunkte lassen sich notieren.
 *  Ist die Resonanz schmal, zeigt der Ausschnitt um f₀ den Gipfel (Halbwertsbreite ≈ f₀/Q mit Q = √(L/C)/R); die Abtastung liegt dicht um f₀. */
function Resonanz({ z, mitTabelle }: { z: SchwingZustand; mitTabelle: boolean }) {
  const p = kreis(z);
  const f0 = resonanzfrequenz(z);
  const fb = fBereich(z.fBand);
  // Messpunkte gehören zur Einstellung, mit der sie notiert wurden (C, n, Kern, R, U_G, Bereich); ändert sich eine davon, werden sie gelöscht
  const einstellung = JSON.stringify([z.C, z.n, z.kern, z.R, z.UG, z.fBand]);
  const [pkt, setPkt] = useState<{ k: string; p: [number, number, number][] }>({ k: einstellung, p: [] });
  const meine = pkt.k === einstellung ? pkt.p : [];
  const [geloescht, setGeloescht] = useState(false);
  useEffect(() => {
    if (pkt.k === einstellung) return;
    if (pkt.p.length > 0) setGeloescht(true);
    setPkt({ k: einstellung, p: [] });
  }, [einstellung, pkt]);
  const [zoomWahl, setZoomWahl] = useState<boolean | null>(null);
  const imBereich = f0 >= fb.min && f0 <= fb.max && z.ablesen === 0;
  const q = Math.sqrt(p.L / p.C) / Math.max(p.R, 1e-6);
  // Ausschnitt: f₀ ± 6 Halbwertsbreiten, dazu die eingestellte Frequenz, damit der rote Punkt im Bild bleibt
  const halb = Math.max(6 * (f0 / q), 0.03 * f0);
  const randZ = 0.04 * Math.max(1, 2 * halb);
  const zLo = Math.max(fb.min, Math.min(f0 - halb, z.fG) - randZ), zHi = Math.min(fb.max, Math.max(f0 + halb, z.fG) + randZ);
  const ausschnittSinnvoll = imBereich && zHi - zLo < 0.6 * (fb.max - fb.min);
  const zoom = imBereich && (zoomWahl ?? ausschnittSinnvoll);
  const lo = zoom ? zLo : fb.min, hi = zoom ? zHi : fb.max;
  const kurve = useMemo(() => {
    const fs: number[] = [];
    for (let k = 0; k <= 200; k++) fs.push(lo + ((hi - lo) * k) / 200);
    // dicht um f₀: Der Gipfel erscheint auch bei sehr kleiner Halbwertsbreite
    const br = Math.min(0.9, 3 / q);
    for (let k = -60; k <= 60; k++) { const f = f0 * (1 + (k / 60) * br); if (f > lo && f < hi) fs.push(f); }
    if (f0 > lo && f0 < hi) fs.push(f0);
    fs.sort((a, b) => a - b);
    const a: [number, number][] = [], ph: [number, number][] = [];
    for (const f of fs) { const e = erzwungen(p, z.UG, f); a.push([f / 1000, e.verhaeltnis]); ph.push([f / 1000, (e.phiC * 180) / Math.PI]); }
    return { a, ph };
  }, [p.R, p.L, p.C, z.UG, f0, lo, hi, q]);
  // Höchstwert ohne Kappung: Auch ein Gipfel von 300 passt ins Bild
  const hoechst = z.ablesen > 0 ? Math.max(erzwungenAmplitude(z).verhaeltnis, ...meine.map((r) => r[1])) : Math.max(...kurve.a.map((r) => r[1]));
  const ymax = Math.max(2, Math.ceil(hoechst * 1.1));
  const jetzt = erzwungenAmplitude(z);
  // Beim eigenen Messen wird die Kurve nicht vorgezeichnet: Zu sehen sind nur die notierten Punkte und der Wert bei der eingestellten Frequenz
  const selbst = z.ablesen > 0;
  const marken = (y: number): Marke[] => [{ x: z.fG / 1000, y, farbe: "#d23b2f" }];
  // Keine Linie bei der Eigenfrequenz: Sie ist das Ziel des Levels (der Gipfel der Kurve zeigt sie ohnehin)
  const resonanzMarke: Marke[] = [];
  const notieren = () => { setGeloescht(false); setPkt({ k: einstellung, p: [...meine.filter((r) => r[0] !== z.fG), [z.fG, jetzt.verhaeltnis, (jetzt.phiC * 180) / Math.PI] as [number, number, number]].slice(-24) }); };
  // Nur Punkte im Bild zeichnen: Nichts ragt über den Rahmen
  const sichtbar = meine.filter((r) => r[0] >= lo && r[0] <= hi);
  const sichtbarA = sichtbar.filter((r) => r[1] >= 0 && r[1] <= ymax);
  const sichtbarP = sichtbar.filter((r) => r[2] >= -200 && r[2] <= 20);
  // Liegt der Gipfel so nah an einer Bereichsgrenze, dass ein Flügel abgeschnitten wird: Hinweis
  // Echte Lage des Flügels: Die Kurve muss an der Kante deutlich über dem Grundwert 1 (f → 0) und über einem Viertel des Gipfels liegen
  const gipfel = Math.max(...kurve.a.map((r) => r[1]), erzwungen(p, z.UG, f0).verhaeltnis);
  const anKante = (f: number) => { const v = erzwungen(p, z.UG, f).verhaeltnis; return v > 1.25 && v > 0.25 * gipfel; };
  const randOben = imBereich && anKante(fb.max), randUnten = imBereich && anKante(fb.min);
  const nachbar = (f: number) => { const k = bandVon(f); return k === null ? "" : ` Den Flügel zeigt „${K.fBaender[k]!.name}“, dort liegt die Eigenfrequenz aber nicht mehr im Bild.`; };
  const randHinweis = randOben
    ? (fb.max < K.fMax ? `Die Resonanz liegt nahe am oberen Rand des Bereichs, der rechte Flügel der Kurve ist abgeschnitten.${nachbar(fb.max + 1)}` : "Die Resonanz liegt am oberen Rand des Geräts, der rechte Flügel der Kurve ist abgeschnitten.")
    : randUnten
      ? (fb.min > K.fMin ? `Die Resonanz liegt nahe am unteren Rand des Bereichs, der linke Flügel der Kurve ist abgeschnitten.${nachbar(fb.min - 1)}` : "Die Resonanz liegt am unteren Rand des Geräts, der linke Flügel der Kurve ist abgeschnitten.")
      : null;
  // Wechselt der Frequenzbereich, setzt der Regler die Frequenz in den neuen Bereich: kurz erklären
  const vorher = useRef({ band: z.fBand, fG: z.fG });
  const [sprung, setSprung] = useState<string | null>(null);
  useEffect(() => {
    const v = vorher.current;
    if (v.band !== z.fBand) setSprung(v.fG !== z.fG ? `Beim Wechsel des Frequenzbereichs wurde die Frequenz auf ${de(z.fG, 0)} Hz gesetzt, denn ${de(v.fG, 0)} Hz liegt außerhalb von ${fb.name}.` : null);
    else if (v.fG !== z.fG) setSprung(null);
    vorher.current = { band: z.fBand, fG: z.fG };
  }, [z.fBand, z.fG, fb.name]);
  const passend = bandVon(f0);
  return (
    <section className="sp-karte s4-resonanz" aria-labelledby="s4-res">
      <h3 id="s4-res" data-kurz="Resonanzkurve">Resonanzkurve und Phase</h3>
      <div className="sp-gitter2">
        <Kurvenbild
          titel="Resonanzkurve: Verhältnis der Amplituden von Kondensatorspannung und Generatorspannung über der Frequenz"
          reihen={[{ name: "Kurve", farbe: "#2563eb", punkte: selbst ? [] : kurve.a }, { name: "Messpunkte", farbe: "#d23b2f", art: "punkte", punkte: sichtbarA.map((r) => [r[0] / 1000, r[1]] as [number, number]) }]}
          x={{ min: lo / 1000, max: hi / 1000 }} y={{ min: 0, max: ymax }} marken={[...resonanzMarke, ...marken(Math.min(ymax, jetzt.verhaeltnis))]}
          xAchse={{ tex: "f", einheit: "kHz" }} yAchse={{ tex: "\\frac{\\hat{U}_{C}}{\\hat{U}_{G}}" }}
        />
        <Kurvenbild
          titel="Phasenverschiebung der Kondensatorspannung gegenüber der Generatorspannung über der Frequenz"
          reihen={[{ name: "Kurve", farbe: "#2563eb", punkte: selbst ? [] : kurve.ph }, { name: "Messpunkte", farbe: "#d23b2f", art: "punkte", punkte: sichtbarP.map((r) => [r[0] / 1000, r[2]] as [number, number]) }]}
          x={{ min: lo / 1000, max: hi / 1000 }} y={{ min: -200, max: 20 }} marken={[...resonanzMarke, ...marken((jetzt.phiC * 180) / Math.PI)]}
          xAchse={{ tex: "f", einheit: "kHz" }} yAchse={{ tex: "\\varphi", einheit: "°" }}
        />
      </div>
      {zoom &&<p className="sp-hinweis">Die Achse zeigt nur einen Ausschnitt um die Eigenfrequenz, weil die Resonanz schmal ist: von {de(lo, 0)} Hz bis {de(hi, 0)} Hz.</p>}
      {randHinweis && <p className="sp-hinweis">{randHinweis}</p>}
      {sprung && <p className="sp-hinweis" role="status">{sprung}</p>}
      {/* Die Eigenfrequenz steht nicht als Zahl da (sie ist das Ziel des Levels); gezeigt werden nur die Werte bei der eingestellten Frequenz */}
      <p className="s4-res-zeile"><RichText text={`${passend !== null && !imBereich && !selbst ? `Die Eigenfrequenz liegt außerhalb des eingestellten Frequenzbereichs: Wähle „${K.fBaender[passend]!.name}“. ` : ""}Bei der Frequenz des Generators ($f = ${de(z.fG, 0)}\\,\\mathsf{Hz}$) ist $\\frac{\\hat{U}_{C}}{\\hat{U}_{G}} = ${de(jetzt.verhaeltnis, 2).replace(",", "{,}")}$ und die Kondensatorspannung ist um $${de(-(jetzt.phiC * 180) / Math.PI, 0)}^{\\circ}$ gegen die Generatorspannung verzögert.`} /></p>
      <div className="sp-knoepfe">
        {imBereich && <button type="button" className="sp-knopf" aria-pressed={zoom} onClick={() => setZoomWahl(!zoom)}>{zoom ? "Ganzen Bereich zeigen" : "Ausschnitt um die Resonanz zeigen"}</button>}
        {!mitTabelle && <button type="button" className="sp-knopf" onClick={notieren}>Messpunkt notieren</button>}
        {!mitTabelle && <button type="button" className="sp-knopf" onClick={() => { setGeloescht(false); setPkt({ k: einstellung, p: [] }); }} disabled={meine.length === 0}>Punkte löschen</button>}
      </div>
      {geloescht && meine.length === 0 && <p className="sp-hinweis" role="status">Du hast die Einstellung des Kreises geändert (Kapazität, Windungen, Kern, Widerstand, Amplitude oder Frequenzbereich). Darum sind die alten Messpunkte gelöscht: Sie gehörten zu einer anderen Kurve.</p>}
      <p className="sp-hinweis">{selbst ? "Die Kurve wird hier nicht vorgezeichnet. " : ""}{mitTabelle ? "Fahre mit dem Regler für die Frequenz durch den Bereich. In die Tabelle schreibt „Messwert übernehmen“." : "Fahre mit dem Regler für die Frequenz durch den Bereich und notiere Punkte."} Der Regler stellt die Frequenz in Schritten von {fb.schritt} Hz ein, eingetippte Werte werden auf diesen Schritt gerundet. {selbst ? "" : " In der Resonanz ist die Schwingung am stärksten, und die Kondensatorspannung ist um 90° verzögert."}</p>
    </section>
  );
}

/** Standbild des Oszilloskops zum Ablesen von T: Die Aufnahme beginnt bei jeder Schwingung im ersten Maximum von U_C (Trigger), das Bild steht still.
 *  Die Teilstriche (0,2 Kästchen) liegen auf der mittleren Linie wie beim echten Gerät. Im Einstieg (ablesen 1) markieren Linien die Maxima. */
function Standbild({ z, aktiv, vk, ik }: { z: SchwingZustand; aktiv: boolean; vk: number; ik: number }) {
  const W = fenster(z);
  const T = eigenschaften(z).T;
  const reihen = useMemo((): Reihe[] => {
    if (!aktiv) return [{ name: "U_C", farbe: FARBE.uc, punkte: [[0, z.U0 / vk], [K.kaesten, z.U0 / vk]] }];
    const n = Number.isFinite(T) ? Math.min(6000, Math.max(500, Math.ceil((W / T) * 30))) : 500;
    const uc: [number, number][] = [], ii: [number, number][] = [];
    for (let k = 0; k <= n; k++) {
      const t = (W * k) / n;
      const f = standbildKurve(z, t);
      uc.push([(t / z.zeitbasis), f.uC / vk]);
      ii.push([(t / z.zeitbasis), f.i / ik]);
    }
    return [{ name: "U_C", farbe: FARBE.uc, punkte: uc, dicke: 3.2 }, { name: "I", farbe: FARBE.i, punkte: ii, dicke: 2.2, art: eigenschaften(z).art === "ungedaempft" ? undefined : "gestrichelt" }];
  }, [z, aktiv, vk, ik, W, T]);
  const marken: Marke[] = z.ablesen === 1 && aktiv ? maximaInKaesten(z).filter((x) => x <= K.kaesten + 1e-9).slice(0, 12).map((x) => ({ x, farbe: "#ffffff" })) : [];
  // Geometrie des Kurvenbilds im Schirm-Modus (B = 420, H = 270, Rand 6): Teilstriche zu 0,2 Kästchen auf der mittleren Waagerechten und Senkrechten
  const B = 420, H = 270, R = 6;
  const breite = B - 2 * R, hoehe = H - 2 * R;
  const feinX = Array.from({ length: K.kaesten * 5 + 1 }, (_, i) => i).filter((i) => i % 5 !== 0);
  const feinY = Array.from({ length: 8 * 5 + 1 }, (_, i) => i).filter((i) => i % 5 !== 0);
  return (
    <section className="sp-karte" aria-labelledby="s4-stand">
      <h3 id="s4-stand">Standbild zum Ablesen</h3>
      <Kurvenbild oszi titel="Standbild des Oszilloskops mit Kondensatorspannung und Strom, die Aufnahme beginnt im Maximum der Kondensatorspannung" reihen={reihen} marken={marken} x={{ min: 0, max: K.kaesten }} y={{ min: -4, max: 4 }}>
        {feinX.map((i) => <line key={"fx" + i} className="kv-gitter mitte" x1={R + (i / (K.kaesten * 5)) * breite} x2={R + (i / (K.kaesten * 5)) * breite} y1={H / 2 - 5} y2={H / 2 + 5} />)}
        {feinY.map((i) => <line key={"fy" + i} className="kv-gitter mitte" y1={R + (i / 40) * hoehe} y2={R + (i / 40) * hoehe} x1={B / 2 - 5} x2={B / 2 + 5} />)}
      </Kurvenbild>
      <ul className="s4-skala">
        <li><RichText text={`Zeit: ${groesseMath(de(z.zeitbasis * 1000, z.zeitbasis < 1e-3 ? 2 : 1), "ms")} pro Kästchen`} /></li>
        <li style={{ color: FARBE.uc }}><RichText text={`$U_{C}$: ${groesseMath(de(vk, vk < 1 ? 1 : 0), "V")} pro Kästchen`} /></li>
        <li style={{ color: FARBE.i }}><RichText text={`$I$: ${groesseMath(de(ik * 1000, ik < 0.01 ? 1 : 0), "mA")} pro Kästchen`} /></li>
      </ul>
      <p className="sp-hinweis">Das Bild steht still: Jede Aufnahme beginnt links im Maximum von <RichText text="$U_{C}$" />. Die kleinen Striche auf der mittleren Linie sind <RichText text="$0{,}2$" /> Kästchen. {z.ablesen === 1 ? "Die weißen Linien zeigen die Maxima. " : ""}{z.ablesen === 3 ? "Zähle die Schwingungen vom linken Rand aus: Jedes weitere Maximum der blauen Kurve beendet eine. Lies ab, wie viele Kästchen bis zum Ende der letzten vergehen, und rechne mit der Zeit pro Kästchen. Passe bei Bedarf die Zeit pro Kästchen an." : z.ablesen === 1 ? "Zähle die Kästchen von einem Maximum bis zum nächsten und rechne mit der Zeit pro Kästchen. Die Zeit pro Kästchen ist fest eingestellt." : "Zähle die Kästchen von einem Maximum bis zu einem späteren Maximum und rechne mit der Zeit pro Kästchen. Über mehrere Perioden liest du genauer ab: Teile die Zeit durch die Zahl der Perioden. Passe bei Bedarf die Zeitbasis an."}</p>
    </section>
  );
}
