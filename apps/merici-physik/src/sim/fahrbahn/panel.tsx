// Anzeigen zur Fahrbahn: Zeitmessgerät (Zeit seit dem Start und Verdunkelungszeit je Schranke), Kraftsensor, Diagramme, Energiebalken.
import { Kurvenbild, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { useVorhersage } from "../ui/vorhersage";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { RichText } from "../../ui/content/richText";
import { EnergieBalken } from "./balken";
import { FAHNE, beschleunigung, dauer, energien, fadenKraft, gemesseneDunkelzeit, gemesseneZeit, lage, normalisiere, vorbei, type FahrbahnZustand } from "./physik";

const de = (v: number, s: number) => v.toFixed(s).replace(".", ",").replace("-", "−");

export default function FahrbahnPanel({ zustand, uhr }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const vorher = useVorhersage();
  const t = uhr.t;
  const orte = z.zwei ? [{ nr: "1", s: z.s1 }, { nr: "2", s: z.s2 }] : [{ nr: "", s: z.s2 }];
  return (
    <div className={"sim-panel" + (z.diagramm || z.energie || z.sensor ? " zweispaltig" : "")} aria-label="Anzeigen zur Fahrbahn">
      <section className="sp-karte" aria-labelledby="fb-zeit">
        <h3 id="fb-zeit">Zeitmessgerät</h3>
        {orte.map(({ nr, s }) => {
          const da = vorbei(z, s, t);
          const zeit = da ? gemesseneZeit(z, s) : null, dunkel = da ? gemesseneDunkelzeit(z, s) : null;
          return (
            <div key={nr} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <DigitalAnzeige name={`Zeit bis Schranke ${nr}`.trim()} wert={zeit === null ? null : de(zeit, 3)} einheit="s" />
              <DigitalAnzeige name={`Verdunkelung ${nr}`.trim()} wert={dunkel === null ? null : de(dunkel * 1000, 1)} einheit="ms" />
            </div>
          );
        })}
        {!vorher && !z.halt && <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={0.05} /></BuehnenPlatz>}
      </section>
      {z.sensor === 1 && (
        <section className="sp-karte" aria-labelledby="fb-kraft">
          <h3 id="fb-kraft">Kraftsensor am Gleiter</h3>
          <DigitalAnzeige name="Kraft im Faden" wert={vorher ? null : de(fadenKraft(z), 3)} einheit="N" zusatz="Wert während der Fahrt" />
        </section>
      )}
      {z.diagramm === 1 && !vorher && <Diagramme z={z} t={t} />}
      {z.energie === 1 && !vorher && <Energie z={z} t={t} />}
    </div>
  );
}

function Diagramme({ z, t }: { z: FahrbahnZustand; t: number }) {
  const T = Math.max(0.5, Math.ceil(dauer(z) * 2) / 2);
  const punkte = (f: (x: number) => number): Punkte => (t > 0 ? Array.from({ length: 121 }, (_, i) => { const x = (t * i) / 120; return [x, f(x)] as [number, number]; }) : []);
  return (
    <section className="sp-karte" aria-labelledby="fb-diagramm">
      <h3 id="fb-diagramm">Weg gegen Zeit</h3>
      <Kurvenbild titel="Diagramm: Ort des Gleiters gegen Zeit" reihen={[{ name: "s", farbe: "#2563eb", punkte: punkte((x) => lage(z, x).s * 100) }]}
        x={{ min: 0, max: T }} y={{ min: 0, max: 140 }} xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "s", einheit: "cm" }} />
    </section>
  );
}

function Energie({ z, t }: { z: FahrbahnZustand; t: number }) {
  // Nach der Schranke bleibt der Stand in der Mitte der Fahne stehen: Dorthin gehört v aus der gemessenen Verdunkelungszeit,
  // also gilt auch die Lageenergie für diesen Ort. Vorher kommt v aus der Rechnung.
  const mitte = z.s2 + FAHNE / 2;
  const dunkel = vorbei(z, z.s2, t) ? gemesseneDunkelzeit(z, z.s2) : null;
  const ort = dunkel === null ? Math.min(mitte, lage(z, t).s) : mitte;
  const v = dunkel === null ? Math.sqrt(2 * beschleunigung(z) * ort) : FAHNE / dunkel;
  const e = energien(z, ort, v);
  const max = 1.05 * (energien(z, mitte, 0).lage || 1);
  return (
    <section className="sp-karte" aria-labelledby="fb-energie">
      <h3 id="fb-energie">Energie</h3>
      <EnergieBalken name="Lage: abgegeben" wert={e.lage} max={max} farbe="#2563eb" />
      <EnergieBalken name="Bewegung: Gleiter" wert={e.gleiter} max={max} farbe="#138a5c" />
      <EnergieBalken name="Bewegung: Zugstück" wert={e.zugstueck} max={max} farbe="#d97706" />
      {dunkel !== null && <p className="muted small-print"><RichText text="Stand in der Mitte der Fahne, $1\,\mathsf{cm}$ hinter der Schranke. Tempo aus der Verdunkelungszeit: $v = \frac{b}{\Delta t}$" /></p>}
    </section>
  );
}
