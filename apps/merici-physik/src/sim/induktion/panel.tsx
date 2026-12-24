// Diagramme zur Induktion: Fluss Φ(t) und Induktionsspannung U_ind(t) laufen synchron mit der Szene (gemeinsame Uhr), die senkrechte Linie zeigt „jetzt“.
// Die Steigung von Φ(t) lässt sich als Tangente zeigen: Sie bestimmt die Spannung (U_ind = −N · Steigung). Thomson-Ring: Höhe über der Zeit und die
// Schritte der Lenzschen Regel. Selbstinduktion: Strom und Spannung der Spule beim Ein- und Ausschalten. Alles geschlossene Funktionen (physik.ts).
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { Kurvenbild, Legende, type Marke, type Punkte, type Reihe } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useUhr } from "../ui/useUhr";
import { ZeitSteuerung } from "../ui/ZeitSteuerung";
import { BuehnenPlatz } from "../ui/buehnenSlot";
import { Draht, Knoten, QuelleSenkrecht, SpuleWaagerecht, WiderstandWaagerecht, Zeichen } from "../ui/schaltsymbole";
import { Raster } from "./raster";
import {
  K, bFeld, dauer, massstab, eintauchlaenge, fluss, flussAenderung, ringHoehe, spannungInd, sprungHoehe, stromSpule, tauSpule, windungen,
  normalisiere, type InduktionZustand,
} from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const FARBE = { phi: "#2563eb", u: "#d97706", jetzt: "#d23b2f", tang: "#138a5c" };

/** Einheit und Faktor für Größen mit Vorsätzen (Wb, mWb, µWb; V, mV) */
function einheit(maxBetrag: number, basis: "Wb" | "V" | "A"): { faktor: number; einheit: string } {
  if (maxBetrag >= 1) return { faktor: 1, einheit: basis };
  if (maxBetrag >= 1e-3) return { faktor: 1e3, einheit: "m" + basis };
  return { faktor: 1e6, einheit: "µ" + basis };
}

function kurve(f: (t: number) => number, t1: number, faktor: number, n = 400): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k <= n; k++) { const t = (t1 * k) / n; out.push([t, f(t) * faktor]); }
  return out;
}

export default function InduktionPanel({ zustand, uhr, gesperrt }: PanelProps) {
  const z = normalisiere(zustand);
  useUhr(uhr);
  const [tangente, setTangente] = useState(false);
  const [tauMarke, setTauMarke] = useState(true);

  // Die Erklärschritte zum Ring stehen nur im freien Versuch: In den Kurs-Leveln verrieten sie Vorhersage und Fehlersuche
  if (z.versuch === 3) return <Ring z={z} t={uhr.t} uhr={uhr} erklaeren={gesperrt.length === 0} />;
  if (z.versuch === 4) return <Spule z={z} t={uhr.t} uhr={uhr} tauMarke={tauMarke} setTauMarke={setTauMarke} />;

  // Ablesen (Leiterschleife): Die Spannung steht nur als Kurve im Raster. Zahlen und Tangente mit der Spannung entfallen. Beim unbekannten Magneten bleibt
  // auch der Fluss verborgen, denn aus ihm ließe sich B ablesen.
  const lesen = z.versuch === 0 && z.ablesen > 0;
  const zm = massstab(z);
  const W = z.versuch === 2 ? 2 / z.f : dauer(zm);
  const t = z.versuch === 2 ? uhr.t % W : Math.min(uhr.t, W);
  const phiMax = Math.max(...kurve((x) => fluss(zm, x), W, 1, 120).map((p) => Math.abs(p[1])), 1e-12);
  const uMax = Math.max(...kurve((x) => spannungInd(zm, x), W, 1, 120).map((p) => Math.abs(p[1])), 1e-9);
  const eP = einheit(phiMax, "Wb"), eU = einheit(uMax, "V");
  const phiPkt = kurve((x) => fluss(z, x), W, eP.faktor);
  const uPkt = kurve((x) => spannungInd(z, x), W, eU.faktor);
  const phiJetzt = fluss(z, t), uJetzt = spannungInd(z, t);
  const marke = (y: number): Marke[] => [{ x: t, farbe: FARBE.jetzt }, { x: t, y, farbe: FARBE.jetzt }];
  const phiReihen: Reihe[] = [{ name: "Φ", farbe: FARBE.phi, punkte: phiPkt }];
  if (tangente && !lesen) {
    const steig = flussAenderung(z, t), d = W * 0.12;
    const tang: Punkte = [[t - d, (phiJetzt - steig * d) * eP.faktor], [t + d, (phiJetzt + steig * d) * eP.faktor]];
    phiReihen.push({ name: "Tangente", farbe: FARBE.tang, punkte: tang, dicke: 3.4 });
  }
  const phiAchse = z.versuch === 2 ? { min: -phiMax * eP.faktor * 1.15, max: phiMax * eP.faktor * 1.15 } : { min: 0, max: phiMax * eP.faktor * 1.15 };
  const uAchse = { min: -uMax * eU.faktor * 1.2, max: uMax * eU.faktor * 1.2 };

  const phase = z.versuch === 0 ? phaseSchleife(z, uhr.t) : "";
  const N = windungen(z);
  const steig = flussAenderung(z, t);

  const phiKarte = (
    <>
      {lesen && z.magnet === 1 ? (
        <section className="sp-karte" aria-labelledby="in-phi">
          <h3 id="in-phi">Magnetischer Fluss</h3>
          <p className="sp-hinweis"><RichText text="Beim unbekannten Magneten bleibt der Fluss verborgen. Du bestimmst die Flussdichte $B$ aus deinen Messwerten." /></p>
        </section>
      ) : (
      <section className="sp-karte" aria-labelledby="in-phi">
        <h3 id="in-phi">Magnetischer Fluss</h3>
        <Kurvenbild
          titel="Diagramm: magnetischer Fluss durch eine Windung gegen die Zeit"
          reihen={phiReihen} x={{ min: 0, max: W }} y={phiAchse} marken={marke(phiJetzt * eP.faktor)}
          xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "\\Phi", einheit: eP.einheit }} yFein
        />
        {!lesen && <div className="sp-knoepfe" role="group" aria-label="Steigung">
          <button type="button" className={"sp-knopf nach-vorhersage" + (tangente ? " gewaehlt" : "")} aria-pressed={tangente} onClick={() => setTangente(!tangente)}>Steigung als Tangente zeigen</button>
        </div>}
        <p className="sp-hinweis nach-vorhersage"><RichText text={tangente && !lesen ? `Die Steigung der grünen Tangente ist $\\frac{\\Delta \\Phi}{\\Delta t} = ${tex(steig * (z.versuch === 1 ? 1e6 : 1e3), 2)}\\,\\mathsf{${z.versuch === 1 ? "\\mu Wb" : "mWb"}/s}$. Mit $N = ${N}$ Windungen ist $-N \\cdot \\frac{\\Delta \\Phi}{\\Delta t} = ${tex(uJetzt * 1000, 2)}\\,\\mathsf{mV}$.` : "Je steiler die Kurve, desto größer die Spannung. Ist die Kurve waagerecht, ist die Spannung null."} /></p>
      </section>
      )}
    </>
  );
  // Zeitsteuerung und Momentanwerte liegen im Laborplatz auf der Bühne (BuehnenPlatz), sonst hier im Panel
  const steuerung = (
    <>
        <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={W / 100} /></BuehnenPlatz>
        <BuehnenPlatz ort="werte">
          <div className="sp-kasten" data-werte role="group" aria-label="Momentanwerte">
            <div><b>Zeit</b><RichText text={`$t = ${tex(t, W < 2 ? 3 : 2)}\\,\\mathsf{s}$`} /></div>
            {!lesen && <div><b>Fluss durch eine Windung</b><RichText text={`$\\Phi = ${tex(phiJetzt * eP.faktor, 2)}\\,\\mathsf{${eP.einheit}}$`} /></div>}
            {!lesen && <div className="nach-vorhersage"><b>Induktionsspannung</b><RichText text={`$U_{\\mathrm{ind}} = ${tex(uJetzt * eU.faktor, 2)}\\,\\mathsf{${eU.einheit}}$`} /></div>}
            {z.versuch === 0 && <div><b>Fläche im Feld</b><RichText text={`$A = ${tex(K.b * eintauchlaenge(z, uhr.t) * 1e4, 1)}\\,\\mathsf{cm}^{2}$`} /></div>}
          </div>
        </BuehnenPlatz>
        <p className="sp-hinweis nach-vorhersage" role="status" aria-live="polite" style={lesen ? { paddingRight: 44 } : undefined}>{phase}</p>
        {lesen
          ? z.ablesen === 1 && <ol className="sp-hinweis" style={{ paddingLeft: "1.2em", margin: 0 }}>
              <li>Zähle beim Eintauchen die Kästchen bis zum flachen Stück.</li>
              <li>Nimm die Zahl mal „mV je Kästchen“.</li>
              <li>Trage den Betrag ohne Minus ein.</li>
            </ol>
          : <p className="sp-hinweis"><RichText text={geraet(z)} /></p>}
    </>
  );
  const uKarte = (
      <section className={"sp-karte" + (lesen ? "" : " nach-vorhersage")} aria-labelledby="in-u">
        <h3 id="in-u">{lesen ? "Messverstärker und Oszilloskop" : "Induktionsspannung"}</h3>
        {lesen ? <Raster z={z} t={uhr.t} /> : (
          <Kurvenbild
            titel="Diagramm: Induktionsspannung gegen die Zeit, im Gleichschritt mit dem Fluss"
            reihen={[{ name: "U", farbe: FARBE.u, punkte: uPkt }]} x={{ min: 0, max: W }} y={uAchse} marken={marke(uJetzt * eU.faktor)}
            xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "U_{\\mathrm{ind}}", einheit: eU.einheit }} yFein
          />
        )}
        {!lesen && steuerung}
      </section>
  );

  // Beim Ablesen steht das Oszilloskop vorn (im Einstieg ohne Fluss-Karte: ein Chip weniger, das Raster passt ohne Scrollen auf den Schirm): Es braucht die Breite (kleine Teilstriche) und ist das, was das Kind liest
  return (
    <div className="sim-panel zweispaltig" aria-label={lesen ? "Oszilloskop und Fluss zur Induktion" : "Diagramme zur Induktion"}>
      {lesen
        ? <>{uKarte}<div style={{ display: "grid", gap: 14, alignContent: "start", minWidth: 0 }}><section className="sp-karte" aria-label="Zeitsteuerung und Hinweise">{steuerung}</section>{z.magnet === 1 || z.ablesen === 1 ? null : phiKarte}</div></>
        : <>{phiKarte}{uKarte}</>}
    </div>
  );
}

function phaseSchleife(z: InduktionZustand, t: number): string {
  const e = eintauchlaenge(z, t);
  const dt = 1e-3;
  const de0 = eintauchlaenge(z, t + dt) - e;
  if (e <= 0 && de0 <= 1e-9) return t < dauer(z) / 2 ? "Die Schleife ist noch vor dem Feld: kein Fluss, keine Spannung." : "Die Schleife ist hinter dem Feld: kein Fluss, keine Spannung.";
  if (de0 > 1e-9) return "Die Schleife fährt ins Feld: Die Fläche im Feld wächst gleichmäßig, also ist die Spannung konstant.";
  if (de0 < -1e-9) return "Die Schleife verlässt das Feld: Die Fläche im Feld schrumpft gleichmäßig, die Spannung hat das umgekehrte Vorzeichen.";
  return "Die Schleife ist ganz im Feld: Der Fluss ist konstant, also ist die Spannung null.";
}

/** Hinweis unter den Diagrammen: nur Angaben zum Aufbau, keine Zusammenhänge (die sollen die Kinder selbst finden) */
function geraet(z: InduktionZustand): string {
  switch (z.versuch) {
    case 0: return `Die Schleife ist $4{,}0\\,\\mathsf{cm}$ breit.${z.magnet === 0 ? ` Eingestellt ist $B = ${tex(bFeld(z) * 1000, 0)}\\,\\mathsf{mT}$.` : ""}`;
    case 1: return "Der Strom der Feldspule steigt $2\\,\\mathsf{s}$ lang und bleibt dann gleich.";
    default: return "Den Höchstwert der Spannung liest du im Diagramm ab.";
  }
}

/** Thomson-Ring: Höhe über der Zeit und die Schritte der Lenzschen Regel */
function Ring({ z, t, uhr, erklaeren }: { z: InduktionZustand; t: number; uhr: PanelProps["uhr"]; erklaeren: boolean }) {
  const h = ringHoehe(z, t) * 100;
  const hMax = sprungHoehe(z) * 100;
  const pkt = kurve((x) => ringHoehe(z, x), K.ringDauer, 100, 240);
  return (
    <div className="sim-panel zweispaltig" aria-label="Thomson-Ring">
      <section className="sp-karte" aria-labelledby="in-ring">
        <h3 id="in-ring">Höhe des Rings</h3>
        <Kurvenbild
          titel="Diagramm: Höhe des Rings über dem Eisenkern gegen die Zeit"
          reihen={[{ name: "h", farbe: FARBE.phi, punkte: pkt }]} x={{ min: 0, max: K.ringDauer }} y={{ min: 0, max: hMax * 1.2 }}
          marken={[{ x: Math.min(t, K.ringDauer), y: h, farbe: FARBE.jetzt }]}
          xAchse={{ tex: "t", einheit: "s" }} yAchse={{ tex: "h", einheit: "cm" }} yFein
        />
        <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={K.ringDauer / 60} /></BuehnenPlatz>
        <p className="sp-hinweis" role="status" aria-live="polite">{z.an ? (z.ring === 0 ? `Der geschlossene Ring springt etwa ${de(hMax, 0)} cm hoch und fällt zurück (Zeitlupe).` : "Der Ring bleibt liegen.") : "Schalte die Spule ein."}</p>
      </section>
      {erklaeren && <section className="sp-karte" aria-labelledby="in-lenz">
        <h3 id="in-lenz" data-kurz="Ring">Warum springt der Ring?</h3>
        <ol className="in-schritte">
          <li><RichText text="Du schaltest ein: Der Strom in der Spule und das Magnetfeld im Eisenkern wachsen. Der Fluss $\Phi$ durch den Ring nimmt zu." /></li>
          <li><RichText text="Der Fluss ändert sich, also wird im Ring eine Spannung induziert: $U_{\mathrm{ind}} = -N \cdot \frac{\Delta \Phi}{\Delta t}$. Im geschlossenen Ring fließt dadurch ein Strom." /></li>
          <li><RichText text="Lenzsche Regel: Der Strom im Ring wirkt der Flussänderung entgegen. Sein Magnetfeld zeigt dem Spulenfeld entgegen." /></li>
          <li><RichText text="Gleiche Pole stoßen sich ab. Die Kraft treibt den Ring nach oben." /></li>
          <li><RichText text="Beim aufgeschnittenen Ring wird zwar auch eine Spannung induziert, aber es fließt kein Strom. Darum gibt es keine Kraft." /></li>
        </ol>
      </section>}
    </div>
  );
}

/** Schaltbild der Selbstinduktion: Quelle, Umschalter (Quelle oder Kurzschlussbrücke), Widerstand, Spule; die Teile mit Strom sind farbig */
function Schaltbild({ z }: { z: InduktionZustand }) {
  const an = z.an;
  const blatt: [number, number] = an ? [80, 30] : [80, 62];
  return (
    <svg className="sp-svg" viewBox="0 0 380 140" role="img" aria-label={`Schaltbild: Quelle, Umschalter, Widerstand und Spule in Reihe. Der Schalter liegt ${an ? "an der Quelle" : "an der Brücke ohne Quelle"}.`}>
      <Draht punkte={[[40, 55], [40, 30], [80, 30]]} aktiv={an} />
      <Draht punkte={[[80, 62], [80, 120]]} aktiv={!an} />
      <Draht punkte={[[120, 30], [137, 30]]} aktiv />
      <Draht punkte={[[193, 30], [218, 30]]} aktiv />
      <Draht punkte={[[282, 30], [340, 30], [340, 120], [80, 120]]} aktiv />
      <Draht punkte={[[80, 120], [40, 120], [40, 95]]} aktiv={an} />
      <QuelleSenkrecht x={40} y={75} />
      <WiderstandWaagerecht x={165} y={30} />
      <SpuleWaagerecht x={250} y={30} kern={z.kern} />
      <line className="sp-linie" x1={120} y1={30} x2={blatt[0]} y2={blatt[1]} style={{ stroke: "var(--accent)", strokeWidth: 4 }} />
      <Knoten x={120} y={30} /><Knoten x={80} y={30} /><Knoten x={80} y={62} /><Knoten x={80} y={120} />
      <polygon points="199,24 211,30 199,36" style={{ fill: "var(--accent)" }} />
      <Zeichen x={205} y={16} s="I" anker="middle" klasse="t14" />
      <Zeichen x={62} y={92} s="U" idx="0" klasse="t14" />
      <Zeichen x={165} y={12} s="R" anker="middle" klasse="t14" />
      <Zeichen x={250} y={12} s="L" anker="middle" klasse="t14" />
      <text className="t13" x={128} y={54} textAnchor="start">Schalter</text>
      <text className="t13" x={250} y={72} textAnchor="middle">{z.kern ? "Spule mit Eisenkern" : "Spule ohne Kern"}</text>
      <text className="t13" x={210} y={108} textAnchor="middle">{an ? "Quelle treibt den Strom" : "Spule treibt den Strom weiter"}</text>
    </svg>
  );
}

/** Selbstinduktion: Strom und Spannung der Spule beim Ein- oder Ausschalten */
function Spule({ z, t, uhr, tauMarke, setTauMarke }: { z: InduktionZustand; t: number; uhr: PanelProps["uhr"]; tauMarke: boolean; setTauMarke: (b: boolean) => void }) {
  const tau = tauSpule(z);
  const W = 6 * tauSpule(massstab(z));
  const tt = Math.min(t, W);
  const iMax = z.U0 / z.Rv;
  const eU = einheit(iMax, "A");
  const iPkt = kurve((x) => stromSpule(z, x), W, eU.faktor);
  // Induktionsspannung U_ind = −L·dI/dt, in Stromrichtung gezählt: beim Einschalten negativ (Gegenspannung), beim Ausschalten positiv
  const uPkt = kurve((x) => spannungInd(z, x), W, 1);
  const tf = W >= 1 ? 1 : 1e3;
  const marken: Marke[] = tauMarke && !z.ohneTau && !z.fest ? [1, 2, 3].map((k) => ({ x: k * tau * tf, farbe: "#8a8f98" })) : [];
  const skal = (p: Punkte): Punkte => p.map((q) => [q[0] * tf, q[1]] as [number, number]);
  // Vergleich vorher und nachher (festes Maß): Ist der Kern drin, bleibt die Kurve ohne Kern gestrichelt stehen
  const ohne = z.fest && z.kern ? { ...z, kern: false } : null;
  const vorher = (punkte: Punkte): Reihe[] => [{ name: "ohne Kern", farbe: "#8a8f98", punkte: skal(punkte), art: "gestrichelt" }];
  const legende = ohne && <Legende eintraege={[{ farbe: FARBE.u, tex: "\\mathsf{mit\\ Eisenkern}" }, { farbe: "#8a8f98", tex: "\\mathsf{ohne\\ Eisenkern}", gestrichelt: true }]} />;
  return (
    <div className="sim-panel zweispaltig" aria-label="Selbstinduktion">
      <section className="sp-karte" aria-labelledby="sl-i">
        <h3 id="sl-i" data-kurz="Schaltung und Strom">Schaltung und Strom in der Spule</h3>
        <Schaltbild z={z} />
        {legende}
        <Kurvenbild
          titel={`Diagramm: Strom in der Spule gegen die Zeit nach dem ${z.an ? "Einschalten" : "Ausschalten"}`}
          reihen={[...(ohne ? vorher(kurve((x) => stromSpule(ohne, x), W, eU.faktor)) : []), { name: "I", farbe: FARBE.u, punkte: skal(iPkt) }]} x={{ min: 0, max: W * tf }} y={{ min: 0, max: iMax * eU.faktor * 1.1 }}
          marken={[...marken, { x: tt * tf, y: stromSpule(z, tt) * eU.faktor, farbe: FARBE.jetzt }]}
          xAchse={{ tex: "t", einheit: tf === 1 ? "s" : "ms" }} yAchse={{ tex: "I", einheit: eU.einheit }} yFein
        />
        <BuehnenPlatz ort="steuerung"><ZeitSteuerung uhr={uhr} schritt={W / 60} /></BuehnenPlatz>
      </section>
      <section className="sp-karte" aria-labelledby="sl-u">
        <h3 id="sl-u" data-kurz="Induktionsspannung">Induktionsspannung der Spule</h3>
        <Kurvenbild
          titel="Diagramm: Induktionsspannung der Spule gegen die Zeit"
          reihen={[...(ohne ? vorher(kurve((x) => spannungInd(ohne, x), W, 1)) : []), { name: "U", farbe: FARBE.phi, punkte: skal(uPkt) }]} x={{ min: 0, max: W * tf }} y={{ min: -z.U0 * 1.15, max: z.U0 * 1.15 }}
          marken={[...marken, { x: tt * tf, y: spannungInd(z, tt), farbe: FARBE.jetzt }]}
          xAchse={{ tex: "t", einheit: tf === 1 ? "s" : "ms" }} yAchse={{ tex: "U_{\\mathrm{ind}}", einheit: "V" }} yFein
        />
        {!z.ohneTau && <div className="sp-knoepfe" role="group" aria-label="Markierungen">
          <button type="button" className={"sp-knopf nach-vorhersage" + (tauMarke ? " gewaehlt" : "")} aria-pressed={tauMarke} onClick={() => setTauMarke(!tauMarke)}>τ, 2τ, 3τ markieren</button>
        </div>}
        {!z.ohneTau && <p className="sp-hinweis"><RichText text={`Zeitkonstante $\\tau = \\frac{L}{R} = ${tex(tau * 1000, 2)}\\,\\mathsf{ms}$. Der Vorgang läuft in Zeitlupe, etwa ${Math.round(1 / (0.6 * tau))}-mal langsamer als in Wirklichkeit. Die Achse zeigt die Zeit der Schaltung in Millisekunden.`} /></p>}
        <p className="sp-hinweis"><RichText text={`Die Induktionsspannung $U_{\\mathrm{ind}} = -L \\cdot \\frac{\\Delta I}{\\Delta t}$ ist in Richtung des Stroms gezählt. ${z.an ? `Beim Einschalten ist sie negativ: Sie wirkt dem Strom entgegen (Gegenspannung). Am Anfang hat sie den Betrag der Quellenspannung $U_{0} = ${tex(z.U0, 0)}\\,\\mathsf{V}$, deshalb beginnt der Strom bei null.` : `Beim Ausschalten ist sie positiv: Sie treibt den Strom noch eine Weile weiter. Am Anfang hat sie den Betrag $U_{0} = ${tex(z.U0, 0)}\\,\\mathsf{V}$.`}`} /></p>
      </section>
    </div>
  );
}
