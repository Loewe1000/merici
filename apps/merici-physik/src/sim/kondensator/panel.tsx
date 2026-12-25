// Zahlen und Diagramm zum Plattenkondensator: C, U, Q, E, W und die Probeladung mit ihren Formeln; ein Diagramm zeigt, wie C (Quelle angeschlossen) oder
// U (Quelle getrennt) vom Plattenabstand abhängt. Zeichnet nur aus dem Zustand (physik.ts).
import { useState } from "react";
import { groesseMath } from "../../content/physik/formelLatex";
import { RichText } from "../../ui/content/richText";
import { SkalaView } from "../../ui/content/skala";
import { AbleseLupe } from "../ui/AbleseLupe";
import { Kurvenbild, Legende, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useVorhersage } from "../ui/vorhersage";
import { GRADBOGEN, geraet, lupeGradbogen } from "./ablese";
import { K, energie, feldstaerke, kapazitaet, kraftProbe, normalisiere, spannung, winkelProbe } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const zahl = (v: number, stellen: number) => de(v, stellen);
/** TeX-Zahl mit Komma */
const tex = (v: number, stellen: number) => zahl(v, stellen).replace(",", "{,}");
/** Wert mit passender Einheit (aus der Liste die größte, die noch ≥ 1 ergibt): nie eine irreführende Null */
function mitEinheit(v: number, einheiten: readonly (readonly [string, number])[]): string {
  const e = einheiten.find(([, f]) => Math.abs(v) >= f) ?? einheiten[einheiten.length - 1]!;
  const x = v / e[1];
  return `${tex(x, x >= 100 ? 0 : x >= 10 ? 1 : 2)}\\,\\mathsf{${e[0]}}`;
}
const ENERGIE = [["J", 1], ["mJ", 1e-3], ["\\mu J", 1e-6], ["nJ", 1e-9], ["pJ", 1e-12]] as const;
const LADUNG = [["\\mu C", 1e-6], ["nC", 1e-9], ["pC", 1e-12]] as const;

export default function KondensatorPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  // Vorhersage: Zahlen ja, Formeln und Zusammenhänge erst nach dem Festlegen
  const vorher = useVorhersage();
  const C = kapazitaet(z.d, z.A, z.eps, z.einschub);
  const U = spannung(z), E = feldstaerke(z), W = energie(z);
  const sprung = E > K.eDurch;
  // Teil-Einschub: zwei parallele Teilkondensatoren (Anteil x mit Dielektrikum, Rest Luft)
  const teil = z.eps !== 1 && z.einschub < 1;
  const formelC = teil
    ? `$C = \\varepsilon_{0} \\cdot \\frac{A}{d} \\cdot \\left(x \\cdot \\varepsilon_{r} + (1 - x)\\right)$`
    : z.eps === 1 ? `$C = \\varepsilon_{0} \\cdot \\frac{A}{d}$` : `$C = \\varepsilon_{0} \\cdot \\varepsilon_{r} \\cdot \\frac{A}{d}$`;

  // Diagramm über d: angeschlossen C(d), getrennt U(d) bei fester Ladung
  const kurve: [number, number][] = [];
  const [dVon, dBis] = z.probe ? [K.dMinFeld, K.dMaxFeld] : [K.dMin, K.dMax];
  for (let k = 0; k <= 80; k++) {
    const d = dVon + ((dBis - dVon) * k) / 80;
    const c = kapazitaet(d, z.A, z.eps, z.einschub);
    kurve.push([d * 1000, z.getrennt ? z.Q / c : c * 1e12]);
  }
  const yMax = Math.max(...kurve.map((p) => p[1]));
  const jetzt: Punkte = [[z.d * 1000, z.getrennt ? U : C * 1e12]];

  // Ablesen: Die Ladung steht nur am Messverstärker. Zahlen, aus denen man sie ausrechnen könnte (C, Q, W), und das Diagramm mit dem roten Punkt entfallen.
  const lesen = z.ablesen === 1 || z.ablesen === 2;
  // Gradbogen (ablesen = 3): α und F stehen nicht als Zahl da, die Lupe zeigt den Faden am Gradbogen
  const winkel = z.ablesen === 3;
  const lupe = lupeGradbogen(z);
  const g = geraet(z);
  const bereich = g.bereiche[0]!;
  const deB = (v: number) => String(Number(v.toPrecision(6))).replace(".", ",");
  // Der Messbereich wechselt von selbst: Das Kind muss die Teilstriche dann neu zählen
  const [merk, setMerk] = useState({ max: bereich.max, neu: false });
  if (lesen && merk.max !== bereich.max) setMerk({ max: bereich.max, neu: true });

  return (
    <div className="sim-panel zweispaltig" aria-label={lesen ? "Messverstärker und Zahlen zum Kondensator" : winkel ? "Lupe zum Gradbogen und Zahlen zum Kondensator" : "Zahlen und Diagramm zum Kondensator"}>
      <section className="sp-karte" aria-labelledby="kd-zahlen">
        <h3 id="kd-zahlen">Zahlen zum Kondensator</h3>
        <div className="sp-kasten" aria-label="Werte des Kondensators">
          {!lesen && !winkel && <div><b>Kapazität</b>{z.eps !== 1 && !vorher && <RichText text={formelC} />}{teil && <div><RichText text={`$x = ${zahl(z.einschub * 100, 0)}\\,\\%$`} /></div>}<div><RichText text={`$C = ${zahl(C * 1e12, 1).replace(",", "{,}")}\\,\\mathsf{pF}$`} /></div></div>}
          <div><b>Spannung</b><RichText text={groesseMath(U < 100 ? zahl(U, 1).replace(/,0$/, "") : zahl(U, 0), "V", "U")} /></div>
          {!lesen && !winkel && <div><b>Ladung</b><RichText text={vorher ? `$Q = ${mitEinheit(z.Q, LADUNG)}$` : `$Q = C \\cdot U = ${mitEinheit(z.Q, LADUNG)}$`} /></div>}
          {(z.probe || z.getrennt) && !winkel && <div><b>Feldstärke</b><RichText text={`$E = ${vorher ? "" : "\\frac{U}{d} = "}${zahl(E / 1000, 1).replace(",", "{,}")}\\,\\mathsf{\\frac{kV}{m}}$`} /></div>}
          {!lesen && z.getrennt && !z.probe && z.energie && <div><b>Energie im Feld</b><RichText text={`$W = ${mitEinheit(W, ENERGIE)}$`} /></div>}
          {z.probe && winkel && <div><b>Probeladung</b><div><RichText text={`$m = 0{,}20\\,\\mathsf{g}$`} /></div><div><RichText text={`$g = 9{,}81\\,\\mathsf{\\frac{N}{kg}}$`} /></div></div>}
          {z.probe && !winkel && <div><b>Probeladung</b><div><RichText text={`$F = q \\cdot E = ${zahl(kraftProbe(z) * 1000, 2).replace(",", "{,}")}\\,\\mathsf{mN}$`} /></div><div><RichText text={`$\\alpha = ${zahl(winkelProbe(z), 1).replace(",", "{,}")}^{\\circ}$`} /></div></div>}
        </div>
        {z.probe && <p className="sp-hinweis"><RichText text={"$\\alpha$ ist der Ausschlagwinkel der Probeladung am Faden, gemessen von der Senkrechten. " + (winkel ? "Die Kraft $F$ des Feldes" : "Die Kraft $F = q \\cdot E$") + " zieht die Ladung zur Seite, ihr Gewicht zieht sie nach unten. Es gilt $\\tan(\\alpha) = \\frac{F}{m \\cdot g}$."} /></p>}
        {teil && <p className="sp-hinweis"><RichText text={"Das Dielektrikum füllt nur den Anteil $x$ der Plattenfläche. Der Teil mit Dielektrikum und der Teil mit Luft sind zwei parallele Teilkondensatoren, ihre Kapazitäten addieren sich."} /></p>}
        {sprung && <p className="sp-hinweis" role="status">Bei dieser Feldstärke würde die Luft zwischen den Platten leitend: Es gäbe Funken. Echte Kondensatoren dieser Art halten das nicht aus.</p>}
        <p className="sp-hinweis"><RichText text={z.getrennt ? "Die Quelle ist getrennt: Die Ladung $Q$ kann weder zu den Platten noch von ihnen weg." : "Die Quelle ist angeschlossen und hält die Spannung $U$ fest."} /></p>
      </section>
      {winkel ? (
        <section className="sp-karte" aria-labelledby="kd-gradbogen">
          <h3 id="kd-gradbogen">Lupe zum Gradbogen</h3>
          {lupe.marke === null
            ? <p className="sp-hinweis" role="status">Schalte die Probeladung am Faden ein, dann zeigt die Lupe den Gradbogen.</p>
            : (
              <AbleseLupe
                fenster={lupe.fenster} teil={GRADBOGEN.teil} zahlenJe={GRADBOGEN.zahlenJe} skalaVon={GRADBOGEN.von} marke={lupe.marke} einheit="°" markenName="Faden"
                beschreibung="Gradbogen in Grad mit Teilung 1°, vergrößert. Der Faden der Probeladung steht auf dem Ausschlagwinkel."
              />
            )}
          <svg viewBox="0 0 260 170" role="img" aria-label="Kräftedreieck: Das Gewicht m mal g zeigt nach unten, die Feldkraft F zur Seite. Der Faden liegt in Richtung der Summe, sein Winkel zur Senkrechten ist alpha." style={{ width: 260, height: 170, maxWidth: "100%", flexShrink: 0, fill: "currentColor", fontSize: 15 }}>
            <line x1={60} y1={8} x2={60} y2={150} stroke="currentColor" strokeDasharray="4 4" />
            <line x1={60} y1={8} x2={140} y2={142} stroke="currentColor" strokeWidth={2.5} />
            <line x1={60} y1={142} x2={140} y2={142} stroke="#138a5c" strokeWidth={3} />
            <line x1={60} y1={8} x2={60} y2={142} stroke="#2563eb" strokeWidth={3} />
            <path d="M 60 48 A 40 40 0 0 0 80.6 42.3" fill="none" stroke="currentColor" />
            <text x={66} y={66} fontStyle="italic">α</text>
            <text x={52} y={95} textAnchor="end" fontStyle="italic">m·g</text>
            <text x={100} y={162} textAnchor="middle" fontStyle="italic">F</text>
            <text x={112} y={80}>Faden</text>
          </svg>
          <p className="sp-hinweis"><RichText text={"Im rechtwinkligen Dreieck gilt Gegenkathete durch Ankathete: $\\tan(\\alpha) = \\frac{F}{m \\cdot g}$."} /></p>
          <p className="sp-hinweis"><RichText text="Der Gradbogen hängt hinter der Probeladung. Die Null liegt senkrecht unter dem Aufhängepunkt. Lies den Winkel $\alpha$ in Grad dort ab, wo der Faden den Gradbogen kreuzt. Liegt der Faden zwischen zwei Strichen, schätze die Mitte." /></p>
        </section>
      ) : lesen ? (
        <section className="sp-karte" aria-labelledby="kd-geraet">
          <h3 id="kd-geraet" data-kurz="Messverstärker">Messverstärker für die Ladung</h3>
          <div style={{ maxWidth: 290 }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: "1.15em" }}><RichText text={`Messbereich $0$ bis $${deB(bereich.max).replace(",", "{,}")}\\,\\mathsf{nC}$`} /></p>
          {merk.neu && <p className="sp-hinweis" role="status"><b>Neuer Messbereich: Zähle die Teilstriche neu.</b></p>}
          <SkalaView node={{ t: "skala", geraet: g }} />
          </div>
          <p className="sp-hinweis"><RichText text={`Das Gerät stellt den Bereich selbst so ein, dass der Zeiger nicht am Anschlag steht.`} /></p>
          {z.ablesen === 1 && <p className="sp-hinweis">Wie viel nC ein kleiner Teilstrich ist, bestimmst du selbst: Zähle die Teile zwischen zwei Zahlen.</p>}
          <p className="sp-hinweis"><RichText text="Lies den Zeiger senkrecht von vorn ab und trage die Ladung $Q$ in nC in die Tabelle ein. Liegt der Zeiger zwischen zwei Strichen, schätze die Mitte." /></p>
        </section>
      ) : (
      <section className="sp-karte" aria-labelledby="kd-bild">
        <h3 id="kd-bild" data-kurz={z.getrennt ? "Spannung" : "Kapazität"}>{z.getrennt ? "Spannung über dem Plattenabstand" : "Kapazität über dem Plattenabstand"}</h3>
        {vorher ? <p className="sp-hinweis">Das Diagramm erscheint, sobald du deine Vorhersage festgelegt hast.</p> : <>
        <Kurvenbild
          titel={z.getrennt ? "Diagramm: Spannung gegen Plattenabstand bei getrennter Quelle, eine Gerade durch den Ursprung" : "Diagramm: Kapazität gegen Plattenabstand, fallende Kurve"}
          reihen={[{ name: "Kurve", farbe: "#2563eb", punkte: kurve }, { name: "jetzt", farbe: "#d23b2f", art: "punkte", punkte: jetzt }]}
          x={{ min: 0, max: dBis * 1000 }} y={{ min: 0, max: yMax * 1.05 }}
          xAchse={{ tex: "d", einheit: "mm" }} yAchse={z.getrennt ? { tex: "U", einheit: "V" } : { tex: "C", einheit: "pF" }} yFein
        />
        <Legende eintraege={[{ farbe: "#2563eb", tex: z.getrennt ? "U(d)" : "C(d)" }]} />
        <p className="sp-hinweis">Der rote Punkt zeigt deine aktuelle Einstellung.</p>
        </>}
      </section>
      )}
    </div>
  );
}
