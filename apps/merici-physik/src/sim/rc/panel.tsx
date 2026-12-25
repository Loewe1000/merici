// Hauptfläche des RC-Kreises (2D, ohne 3D-Bühne): Schaltung, Kurven I(t) (mit Fläche unter der Kurve = Q), U_C(t) und ln(I) gegen t, Zeitkonstante und
// Halbwertszeit zum Markieren. Gerechnet wird mit dem ODE-Löser (kern/schaltung.ts) in festen Schritten der Uhr; gezeichnet wird die Aufzeichnung.
import { useEffect, useRef, useState } from "react";
import { RichText } from "../../ui/content/richText";
import { SkalaView } from "../../ui/content/skala";
import { deZahl } from "../../content/physik/skalaGeo";
import { Loeser, rcKreis } from "../kern/schaltung";
import { Kurvenbild, type Marke, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { Draht, KondensatorSenkrecht, WiderstandWaagerecht, Zeichen } from "../ui/schaltsymbole";
import { useUhr } from "../ui/useUhr";
import { useVorhersage } from "../ui/vorhersage";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { messbereich } from "./ablese";
import { K, halbwert, laufDauer, normalisiere, strom, strom0, tau, uC, type RcZustand, einzelSchritt, zeitRate } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const FARBE = { i: "#d97706", u: "#2563eb", ln: "#138a5c" };

class Lauf {
  readonly loeser: Loeser;
  readonly tt: number[] = [0];
  readonly uC: number[];
  readonly i: number[];
  /** Ladung, die bisher geflossen ist (Fläche unter der Kurve I(t), Trapezregel) */
  q = 0;
  private zaehler = 0;
  private iLetzt: number;
  constructor(readonly z: RcZustand, readonly epoche: number) {
    const e = z.entladen ? () => 0 : () => z.U0;
    this.loeser = new Loeser(rcKreis(z.R, z.C, e), [z.entladen ? z.U0 : 0]);
    this.iLetzt = this.strom();
    this.uC = [this.loeser.y[0]!];
    this.i = [this.iLetzt];
  }
  /** Betrag des Stroms aus der Spannung am Kondensator */
  strom(): number { return Math.abs(((this.z.entladen ? 0 : this.z.U0) - this.loeser.y[0]!) / this.z.R); }
  schritt(ds: number, t: number) {
    this.loeser.schritt(ds);
    const iNeu = this.strom();
    this.q += 0.5 * (iNeu + this.iLetzt) * ds;
    this.iLetzt = iNeu;
    if (++this.zaehler % 3 === 0) { this.tt.push(t); this.uC.push(this.loeser.y[0]!); this.i.push(iNeu); }
  }
}

export default function RcPanel({ zustand, uhr }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const vorher = useVorhersage();
  const schluessel = JSON.stringify([z.R, z.C, z.U0, z.entladen, z.unbekannt]) + ":" + uhr.epoche;
  const lauf = useRef<{ k: string; l: Lauf } | null>(null);
  if (!lauf.current || lauf.current.k !== schluessel) lauf.current = { k: schluessel, l: new Lauf(z, uhr.epoche) };
  const L = lauf.current.l;
  useEffect(() => {
    uhr.schritt = (ds, t) => lauf.current?.l.schritt(ds, t);
    return () => { uhr.schritt = null; };
  }, [uhr]);
  // Ablesen: Der Ablauf beginnt angehalten, das Kind startet ihn selbst oder geht mit „Einzelschritt“ zur gewünschten Zeit
  useEffect(() => { if (normalisiere(zustand).ablesen > 0 && uhr.t === 0 && uhr.laeuft) { uhr.laeuft = false; uhr.aendere(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Während der Vorhersage steht die Zeit bei null: Der Versuch soll die Antwort nicht vorwegnehmen
  useEffect(() => { if (vorher) { uhr.laeuft = false; uhr.zuruecksetzen(); } }, [vorher, uhr]);
  // Es ist immer nur eine Gruppe von Linien sichtbar: 2τ und 3·T½ liegen sonst fast übereinander
  const [marke, setMarke] = useState<"keine" | "tau" | "halb">("keine");
  // Ablesen am Strommesser: Zeitkonstante, Halbwertszeit und ihre Markierungen stehen nirgends (das Kind bestimmt τ selbst), I und U_C auch nicht als Zahl
  const liest = z.ablesen > 0;
  const neutral = !!z.neutral;
  const tauMarke = !liest && !neutral && marke === "tau", halbMarke = !liest && !neutral && marke === "halb";

  const T = tau(z), tEnde = laufDauer(z);
  // Achsen festhalten: Die Bereiche bleiben, wenn R oder C verstellt werden, so lassen sich Kurven vergleichen (sonst reicht die Zeitachse immer bis 6τ)
  const [fest, setFest] = useState<{ t: number; i0: number; u0: number } | null>(null);
  // Feste Zeitachse: Der Aufbau vom Anfang bleibt gestrichelt stehen, sobald R, C oder U0 anders sind
  const anfang = useRef(normalisiere(zustand));
  const a0 = anfang.current;
  const vergleich = !!z.fenster && (a0.R !== z.R || a0.C !== z.C || a0.U0 !== z.U0 || a0.entladen !== z.entladen);
  const alt = (f: (s: number) => number): Punkte => Array.from({ length: 121 }, (_, k) => [(k * tEnde) / 120, f((k * tEnde) / 120)] as [number, number]);
  const achsen = fest ?? { t: tEnde, i0: vergleich ? Math.max(strom0(z), strom0(a0)) : strom0(z), u0: vergleich ? Math.max(z.U0, a0.U0) : z.U0 };
  // Ohne Messen und ohne feste Zeitachse dauert der Ablauf immer etwa 12 s (bei Grundtempo): kleine τ laufen also langsamer als echt, große schneller
  const rate = zeitRate(z);
  const tempoSatz = rate < 0.9 ? "Die Zeit läuft langsamer als echt." : rate > 1.1 + 1e-9 ? "Die Zeit läuft schneller als echt." : Math.abs(rate - 1) < 0.02 ? "Die Zeit läuft in Echtzeit." : "Die Zeit läuft etwa in Echtzeit.";
  const uJetzt = L.loeser.y[0]!, iJetzt = L.strom();
  const t = uhr.t;

  const iPkt: Punkte = L.tt.map((x, k) => [x, L.i[k]! * 1000] as [number, number]);
  const uPkt: Punkte = L.tt.map((x, k) => [x, L.uC[k]!] as [number, number]);
  const lnPkt: Punkte = L.tt.map((x, k) => [x, Math.log(Math.max(L.i[k]!, 1e-12) * 1e6)] as [number, number]);
  const zeitMarken: Marke[] = [
    ...(tauMarke ? [1, 2, 3].map((k) => ({ x: k * T, farbe: "#6b7280", text: k === 1 ? "τ" : `${k}τ` })) : []),
    ...(halbMarke ? [1, 2, 3].map((k) => ({ x: k * halbwert(z), farbe: "#7c3aed", text: k === 1 ? "T½" : `${k}T½` })) : []),
  ];
  // Keine ausgerechneten Zeiten im Text (τ ist das Ziel von Leveln): Die Linien tragen ihre Namen, die Zeitachse zeigt, wo sie liegen
  const markenText = tauMarke
    ? "Graue Linien: $\\tau$, $2\\tau$ und $3\\tau$ nach dem Start."
    : halbMarke
      ? "Violette Linien: $T_{\\frac{1}{2}}$, $2\\,T_{\\frac{1}{2}}$ und $3\\,T_{\\frac{1}{2}}$ nach dem Start."
      : "";
  const jetzt = (y: number): Marke[] => [{ x: Math.min(t, tEnde), y, farbe: "#d23b2f" }];
  const lnMax = Math.log(achsen.i0 * 1e6);

  return (
    <div className="sim-panel s5rc">
      <section className="sp-karte" aria-labelledby="rc-schaltung">
        <h3 id="rc-schaltung">{z.unbekannt ? "Schaltung und Stoppuhr" : "Schaltung"}</h3>
        <Schaltbild z={z} uC={uJetzt} i={iJetzt} />
        {!vorher && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={einzelSchritt(z)} /></BuehnenPlatz>}
        <div className="sp-kasten" aria-label="Momentanwerte">
          <div><b>{z.unbekannt ? "Stoppuhr" : "Zeit"}</b><RichText text={`$t = ${tex(t, 2)}\\,\\mathsf{s}$`} /></div>
          {!liest && <div><b>Stromstärke</b><RichText text={`$I = ${tex(iJetzt * 1000, 3)}\\,\\mathsf{mA}$`} /></div>}
          {!liest && <div><b>Kondensatorspannung</b><RichText text={`$U_{C} = ${tex(uJetzt, 2)}\\,\\mathsf{V}$`} /></div>}
          {!liest && <div><b>Bisher geflossene Ladung</b><RichText text={`$Q = ${tex(L.q * 1000, 2)}\\,\\mathsf{mC}$`} /></div>}
        </div>
        <p className="sp-hinweis" role="status" aria-live="polite" hidden={vorher}>
          {uhr.fertig ? "Der Ablauf ist zu Ende. Mit „Neustart“ beginnt er von vorn. " : ""}
          <RichText text={z.unbekannt ? "Die Stoppuhr läuft in echter Zeit." : liest ? "" : vorher || neutral ? tempoSatz : `Zeitkonstante $\\tau = R \\cdot C$. ${tempoSatz}`} />
        </p>
      </section>

      {liest && (z.volt ? <Spannungsmesser z={z} u={uJetzt} /> : <Strommesser z={z} t={Math.min(t, tEnde)} />)}

      {!liest && <section className="sp-karte" aria-labelledby="rc-i">
        <h3 id="rc-i">Strom über der Zeit</h3>
        <Kurvenbild
          titel="Diagramm: Stromstärke gegen Zeit, fallende Kurve; die Fläche darunter ist die Ladung"
          reihen={[{ name: "Fläche", farbe: FARBE.i, art: "flaeche", punkte: iPkt }, ...(vergleich ? [{ name: "vorher", farbe: "#6b7280", art: "gestrichelt" as const, punkte: alt((s) => strom(a0, s) * 1000) }] : []), { name: "I", farbe: FARBE.i, punkte: iPkt }]}
          x={{ min: 0, max: achsen.t }} y={{ min: 0, max: achsen.i0 * 1000 * 1.05 }} marken={[...zeitMarken, ...jetzt(iJetzt * 1000)]}
          xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "I", einheit: "mA" }} yFein
        />
        <p className="sp-hinweis"><RichText text={`${fest ? "Die Achsen sind festgehalten: Ändere $R$ oder $C$ und vergleiche die Kurven." : z.fenster ? "Die Zeitachse bleibt gleich. Gestrichelt: der Aufbau vom Anfang." : "Die Achsen passen sich an $R$ und $C$ an: Lies die Zahlen ab."} Die Fläche unter der Kurve ist die geflossene Ladung. Am Ende ist $Q = C \\cdot U_{0}$.`} /></p>
      </section>}

      {!liest && <section className="sp-karte" aria-labelledby="rc-u">
        <h3 id="rc-u" data-kurz="Spannung">Spannung am Kondensator</h3>
        <Kurvenbild
          titel="Diagramm: Spannung am Kondensator gegen Zeit"
          reihen={[...(vergleich ? [{ name: "vorher", farbe: "#6b7280", art: "gestrichelt" as const, punkte: alt((s) => uC(a0, s)) }] : []), { name: "U_C", farbe: FARBE.u, punkte: uPkt }]}
          x={{ min: 0, max: achsen.t }} y={{ min: 0, max: achsen.u0 * 1.05 }} marken={[...zeitMarken, ...jetzt(uJetzt)]}
          xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "U_{C}", einheit: "V" }} yFein
        />
        <div className="sp-knoepfe" role="group" aria-label="Markierungen">
          {!neutral && <button type="button" className={"sp-knopf nach-vorhersage" + (tauMarke ? " gewaehlt" : "")} aria-pressed={tauMarke} onClick={() => setMarke(tauMarke ? "keine" : "tau")}>τ, 2τ, 3τ markieren</button>}
          {!neutral && <button type="button" className={"sp-knopf nach-vorhersage" + (halbMarke ? " gewaehlt" : "")} aria-pressed={halbMarke} onClick={() => setMarke(halbMarke ? "keine" : "halb")}>Halbwertszeit markieren</button>}
          <button type="button" className={"sp-knopf" + (fest ? " gewaehlt" : "")} aria-pressed={!!fest} onClick={() => setFest(fest ? null : { t: tEnde, i0: strom0(z), u0: z.U0 })}>Achsen festhalten</button>
        </div>
        {markenText && <p className="sp-hinweis"><RichText text={markenText} /></p>}
        {vergleich && <p className="sp-hinweis">Gestrichelt: der Aufbau vom Anfang.</p>}
        {!neutral && <p className="sp-hinweis"><RichText text={`Nach der Halbwertszeit $T_{\\frac{1}{2}} = \\tau \\cdot \\ln(2)$ hat sich der Strom halbiert.`} /></p>}
      </section>}

      {!liest && !neutral && <section className="sp-karte" aria-labelledby="rc-ln">
        <h3 id="rc-ln" data-kurz="Logarithmus">Der Logarithmus des Stroms</h3>
        <Kurvenbild
          titel="Diagramm: Logarithmus der Stromstärke gegen Zeit, eine fallende Gerade"
          reihen={[{ name: "ln I", farbe: FARBE.ln, punkte: lnPkt }]}
          x={{ min: 0, max: achsen.t }} y={{ min: lnMax - K.laufTau - 0.5, max: lnMax + 0.5 }} marken={[...zeitMarken, ...jetzt(Math.log(Math.max(iJetzt, 1e-12) * 1e6))]}
          xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "\\ln\\left(\\frac{I}{\\mathsf{\\mu A}}\\right)" }} yFein
        />
        <p className="sp-hinweis"><RichText text="Trägst du $\ln(I)$ gegen $t$ auf, liegen die Punkte auf einer Geraden. Ihre Steigung ist $-\frac{1}{\tau}$. Damit kannst du $\tau$ aus Messwerten bestimmen." /></p>
      </section>}
    </div>
  );
}

/** Strommesser zum Ablesen: Zeigerinstrument (Baustein der Aufgabenwelt) mit selbstgewähltem Messbereich. Der Zeiger zeigt den Strom zur Zeit t, der Wert steht nirgends als Zahl. */
function Strommesser({ z, t }: { z: RcZustand; t: number }) {
  const iMy = strom(z, t) * 1e6;
  const b = messbereich(iMy);
  return (
    <section className="sp-karte" aria-labelledby="rc-messer">
      <h3 id="rc-messer">Strommesser</h3>
      <SkalaView node={{ t: "skala", geraet: { art: "zeiger", einheit: "µA", bereiche: [b], bereich: 0, wert: iMy }, caption: `Messbereich 0 bis ${deZahl(b.max)} µA, das Gerät wählt ihn selbst` }} />
      <p className="sp-hinweis">Halte den Ablauf an, dann steht der Zeiger still. Wert eines kleinen Strichs: Abstand zweier Zahlen geteilt durch die Zahl der Striche dazwischen.</p>
    </section>
  );
}

/** Spannungsmesser parallel zum Kondensator, fester Bereich 0 bis 10 V (0,2 V je kleinem Strich), bei mehr als 10 V bis 20 V */
function Spannungsmesser({ z, u }: { z: RcZustand; u: number }) {
  const max = z.U0 > 10 ? 20 : 10;
  const b = { max, teile: 50, zahlenJe: 10 };
  return (
    <section className="sp-karte" aria-labelledby="rc-messer">
      <h3 id="rc-messer">Spannungsmesser</h3>
      <SkalaView node={{ t: "skala", geraet: { art: "zeiger", einheit: "V", bereiche: [b], bereich: 0, wert: u }, caption: `Messbereich 0 bis ${max} V` }} />
      <p className="sp-hinweis">{z.volt === 2 ? "Halte an, wenn der Zeiger bei der halben Startspannung steht. Übernimm dann den Wert." : "Halte den Ablauf an, dann steht der Zeiger still."}</p>
    </section>
  );
}

/** Spannungsquelle wie QuelleSenkrecht, das „+“ sitzt aber dicht an der oberen Klemme (nicht neben dem offenen Schalterkontakt) */
function QuelleRc({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line className="sp-linie" x1={x} y1={y - 20} x2={x} y2={y - 5} /><line className="sp-linie" x1={x} y1={y + 5} x2={x} y2={y + 20} />
      <line className="sp-linie sp-plus" x1={x - 15} y1={y - 5} x2={x + 15} y2={y - 5} />
      <line className="sp-linie sp-minus" x1={x - 8} y1={y + 5} x2={x + 8} y2={y + 5} />
      <text className="sp-zeichen" x={x + 6} y={y - 12}>+</text>
    </g>
  );
}

function Instrument({ x, y, zeichen }: { x: number; y: number; zeichen: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={14} style={{ fill: "var(--surface)", stroke: "var(--ink)", strokeWidth: 2 }} />
      <text x={x} y={y + 5} fontSize="15" textAnchor="middle">{zeichen}</text>
    </g>
  );
}

/** RC-Kreis: Quelle links, Schalter oben (Laden oder Entladen), Widerstand oben rechts, Kondensator rechts */
function Schaltbild({ z, uC, i }: { z: RcZustand; uC: number; i: number }) {
  const lade = !z.entladen;
  const a = Math.min(1, i / Math.max(strom0(z), 1e-12));
  return (
    <svg className="sp-svg" viewBox="0 0 440 200" role="img" aria-label={`Schaltung: Quelle, Widerstand und Kondensator in Reihe, Schalter auf ${lade ? "Laden" : "Entladen"}`}>
      <Draht aktiv={lade} punkte={[[60, 70], [60, 40], [110, 40]]} />
      <Draht aktiv={lade} punkte={[[60, 112], [60, 168], [110, 168]]} />
      <Draht aktiv punkte={[[110, 168], [380, 168], [380, 150]]} />
      <Draht aktiv punkte={[[230, 40], [380, 40], [380, 106]]} />
      {!lade && <Draht aktiv punkte={[[110, 78], [110, 168]]} />}
      <QuelleRc x={60} y={91} />
      {/* Umschalter: Drehpunkt bei 140, Kontakt oben zur Quelle (Laden), Kontakt unten zur Leitung zurück (Entladen) */}
      <circle className="sp-punkt" cx={140} cy={40} r={5} />
      <circle className="sp-rund" cx={110} cy={40} r={5} />
      <circle className="sp-rund" cx={110} cy={78} r={5} />
      <line className="sp-linie sp-blatt" x1={140} y1={40} x2={110} y2={lade ? 40 : 78} style={{ stroke: "var(--accent)", strokeWidth: 4.5 }} />
      <Draht aktiv punkte={[[140, 40], [174, 40]]} />
      <WiderstandWaagerecht x={202} y={40} />
      <KondensatorSenkrecht x={380} y={128} q={uC / z.U0} />
      {/* Messgeräte: Strommesser in Reihe, Spannungsmesser parallel zum Kondensator */}
      <line className="sp-linie" x1={380} y1={92} x2={320} y2={92} /><line className="sp-linie" x1={320} y1={92} x2={320} y2={168} />
      <Instrument x={320} y={130} zeichen="V" />
      <Instrument x={270} y={40} zeichen="A" />
      {/* Strompfeil: technische Stromrichtung (Plus nach Minus). Beim Laden fließt der Strom unten nach links zur Quelle zurück, beim Entladen nach rechts zum Kondensator */}
      <g transform={`translate(215 168) scale(${(0.6 + 0.6 * a).toFixed(3)}) translate(-215 -168)`}><polygon points="206,160 224,168 206,176" fill={FARBE.i} stroke="var(--ink)" strokeWidth={1.2} transform={lade ? "translate(430 0) scale(-1 1)" : ""} /></g>
      <Zeichen x={40} y={100} s="U" idx="0" anker="end" />
      <Zeichen x={202} y={22} s="R" anker="middle" />
      <Zeichen x={408} y={132} s="C" />
      {!!z.unbekannt && <text x={424} y={132} fontSize="15" fontWeight={700}>?</text>}
      <Zeichen x={216} y={196} s="I" anker="middle" />
      <text x={100} y={26} fontSize="13" fontWeight={lade ? 700 : 400} opacity={lade ? 1 : 0.55}>Laden</text>
      <text x={124} y={96} fontSize="13" fontWeight={lade ? 400 : 700} opacity={lade ? 0.55 : 1}>Entladen</text>
    </svg>
  );
}
