// Hauptfläche des Potenzialtopfs (ohne three.js): Welle im Topf, Niveaus mit Übergang und Photon (Niveaus antippen wählt ihn), Nachweise, Unbestimmtheit,
// Farbstoffkette und Fotometer, Nachweise im Wasserstoffatom und im Würfel. Welche Karten erscheinen, legen die Größen versuch, zeig, dichte … fest. Rechnet nur mit physik.ts.
import { useEffect, useMemo, useState } from "react";
import { RichText } from "../../ui/content/richText";
import { spektralRgb } from "../kern/welle";
import { Kurvenbild, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { useVorhersage } from "../ui/vorhersage";
import { K, ORBITALE, atomPunkt, bereich, bindungsZahl, breite, deltaP, deltaX, dichte, emission, energieEv, energieWasserstoff, energieWuerfel, extinktion, gleicheEnergie, kettenLambda, literaturLambda, nachweisKlassen, nachweisOrt, niveauZahl, normalisiere, photonEnergie, photonLambda, psi, quadratSumme, radialDichte, stoffFarbe, wuerfelPunkt, zufall, type TopfZustand } from "./physik";
import { Wolke, type Punkt3 } from "./wolke";
import { E_LADUNG } from "../kern/welle";
import { SvgUnitText } from "@schule/luecken/src/ui/content/svgUnit";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const rgb = (c: readonly [number, number, number]): string => `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
const farbeLicht = (lam: number): string => {
  return rgb(spektralRgb(lam));
};

export default function TopfPanel({ zustand, onAendern, gesperrt }: PanelProps) {
  const z = normalisiere(zustand);
  const vorher = useVorhersage();
  // Vor der Vorhersage nur, was nichts verrät: die Welle, eine Vergleichswolke oder der Würfel
  if (vorher) return <div className="sim-panel s19"><Vorschau z={z} /></div>;
  return (
    <div className="sim-panel s19">
      {z.versuch === 2 ? <Fotometer z={z} />
        : z.versuch === 3 ? <Atom z={z} onAendern={onAendern} />
        : z.versuch === 4 ? <Wuerfel z={z} onAendern={onAendern} />
        : <Topf z={z} onAendern={onAendern} gesperrt={gesperrt} />}
    </div>
  );
}

function Vorschau({ z }: { z: TopfZustand }) {
  const punkte = useMemo<Punkt3[]>(() => Array.from({ length: 900 }, (_, i) => {
    if (z.versuch === 4) { const [x, y, zz] = wuerfelPunkt(z, i); return [x - 0.5, y - 0.5, zz - 0.5] as const; }
    return atomPunkt(0, i);
  }), [z.versuch, z.nx, z.ny, z.nz]); // eslint-disable-line react-hooks/exhaustive-deps
  // Fotometer: schon beim Planen zu sehen, nur ohne Bedienung und ohne Diagramm
  if (z.versuch === 2) return (
    <section className="sp-karte sp-breit" aria-labelledby="pt-foto">
      <h3 id="pt-foto">Fotometer mit Küvette</h3>
      <FotometerGeraet z={z} />
    </section>
  );
  if (z.versuch === 3) return (
    <section className="sp-karte sp-breit" aria-labelledby="pt-orbital">
      <h3 id="pt-orbital">Zum Vergleich: der Zustand 1s</h3>
      <p className="sp-hinweis">Jeder Punkt ist ein Nachweis. Der gelbe Punkt ist der Kern. Rand des Bildes: {RAND} Bohr-Radien vom Kern.</p>
      <Wolke punkte={punkte} halb={RAND} titel="Punktwolke des Zustands 1s." gross />
    </section>
  );
  if (z.versuch === 4) return (
    <section className="sp-karte sp-breit" aria-labelledby="pt-wuerfel">
      <h3 id="pt-wuerfel">Zustand ({z.nx}{z.ny}{z.nz}) im Würfel</h3>
      <p className="sp-hinweis">Zustand ({z.nx}{z.ny}{z.nz}): Jeder Punkt ist ein Nachweis.</p>
      <Wolke punkte={punkte} halb={0.5} kasten titel="Punktwolke im Würfel." />
    </section>
  );
  return <WellenKarte z={z} L={breite(z)} id={z.nachweis === 1 ? "pt-nachweis" : z.unbest === 1 ? "pt-unbest" : "pt-topf"} />;
}

function Topf({ z, onAendern, gesperrt }: { z: TopfZustand; onAendern: PanelProps["onAendern"]; gesperrt: readonly string[] }) {
  const [darstellung, setDarstellung] = useState<"psi" | "dichte">("psi");
  const [achse, setAchse] = useState<"fest" | "angepasst">("fest");
  const [erster, setErster] = useState<number | null>(null);
  const L = breite(z);
  const nZahl = niveauZahl(z);
  const kette = z.versuch === 1;
  const uebergang = kette || z.zeig === 2;
  const bild = uebergang ? z : { ...z, nach: z.von };
  const lam = photonLambda(z.von, z.nach, L);
  const mitDichte = z.dichte === 1 && !kette;

  // Sind Anfangs- oder Endniveau gesperrt (Level), zeigt Antippen nur die Wellenfunktion des Niveaus.
  const uebergangFrei = uebergang && !gesperrt.includes("von") && !gesperrt.includes("nach");
  const tippen = (m: number) => {
    if (kette) return;
    if (!uebergangFrei) { if (!gesperrt.includes("n")) onAendern("n", m); return; }
    if (erster === null) {
      // erster Tipp setzt das Anfangsniveau sofort: Regler und Bild zeigen dasselbe
      setErster(m);
      onAendern("von", m);
    } else {
      if (erster !== m) {
        onAendern("nach", m);
        onAendern("n", m);
      }
      setErster(null);
    }
  };

  if (z.zeig === 0 && !kette) return z.nachweis === 1 ? <Nachweise z={z} onAendern={onAendern} /> : <WellenKarte z={z} L={L} />;
  if (z.unbest === 1 && !kette) return <Unbestimmtheit z={z} L={L} />;

  return (
    <>
      <section className="sp-karte sp-breit" aria-labelledby="pt-topf">
        <h3 id="pt-topf" data-kurz="Topf">Topf mit Niveaus und Wellen</h3>
        <TopfBild z={bild} L={L} nZahl={nZahl} darstellung={mitDichte ? darstellung : "psi"} achse={achse} erster={erster} onTippen={tippen} />
        {mitDichte && (
          <div className="sp-knoepfe" role="group" aria-label="Darstellung der Wellenfunktion">
            <button type="button" className={"sp-knopf" + (darstellung === "psi" ? " gewaehlt" : "")} aria-pressed={darstellung === "psi"} onClick={() => setDarstellung("psi")}><RichText text="$\psi$" /></button>
            <button type="button" className={"sp-knopf" + (darstellung === "dichte" ? " gewaehlt" : "")} aria-pressed={darstellung === "dichte"} onClick={() => setDarstellung("dichte")}><RichText text="$|\psi|^{2}$" /></button>
          </div>
        )}
        {!kette && (
          <div className="sp-knoepfe" role="group" aria-label="Energieachse">
            <button type="button" className={"sp-knopf" + (achse === "fest" ? " gewaehlt" : "")} aria-pressed={achse === "fest"} onClick={() => setAchse("fest")}>Feste Achse</button>
            <button type="button" className={"sp-knopf" + (achse === "angepasst" ? " gewaehlt" : "")} aria-pressed={achse === "angepasst"} onClick={() => setAchse("angepasst")}>Achse angepasst</button>
          </div>
        )}
        {uebergangFrei && !kette && <p className="sp-hinweis" role="status" aria-live="polite">{erster === null ? "Tippe zwei Niveaus nacheinander an: Das Elektron springt vom ersten zum zweiten." : `Anfangsniveau ${erster} gewählt. Tippe jetzt das Endniveau an.`}</p>}
      </section>

      {mitDichte && z.nachweis === 0 && (
        <section className="sp-karte" aria-labelledby="pt-dichte">
          <h3 id="pt-dichte" data-kurz="Aufenthalt">Aufenthaltswahrscheinlichkeit im Zustand {z.n}</h3>
          <Dichte z={z} L={L} />
          <p className="sp-hinweis"><RichText text={`Der Zustand $n = ${z.n}$ hat ${z.n - 1 === 0 ? "keinen Knoten" : z.n - 1 === 1 ? "einen Knoten" : `${z.n - 1} Knoten`}: Dort ist die Wahrscheinlichkeit, das Elektron zu finden, null.`} /></p>
        </section>
      )}

      {z.nachweis === 1 && !kette && <Nachweise z={z} onAendern={onAendern} />}

      <section className="sp-karte" aria-labelledby="pt-zahlen">
        <h3 id="pt-zahlen">Zahlen</h3>
        <ul className="sp-werte">
          <li><RichText text={`Breite: $L = ${tex(L * 1e9, 2)}\\,\\mathsf{nm}$`} /></li>
          {Array.from({ length: Math.min(nZahl, 5) }, (_, i) => i + 1).map((n) => <li key={n}><RichText text={`$E_{${n}} = ${eText(energieEv(n, L)).replace(",", "{,}")}\\,\\mathsf{eV}$`} /></li>)}
        </ul>
        {uebergang && (lam !== null ? (
          <p role="status" aria-live="polite">
            <RichText text={`Übergang ${z.von} nach ${z.nach}: $\\Delta E = ${tex(photonEnergie(z.von, z.nach, L) / E_LADUNG, 3)}\\,\\mathsf{eV}$, ${emission(z) ? "Photon wird ausgesendet" : "Photon wird aufgenommen"} mit $\\lambda = \\frac{h \\cdot c}{\\Delta E} = ${tex(lam * 1e9, 1)}\\,\\mathsf{nm}$.`} />
          </p>
        ) : <p>Kein Übergang: Anfangs- und Endniveau sind gleich.</p>)}
        {kette && <Kette z={z} />}
      </section>
    </>
  );
}

/** Nur die Welle im Topf, ohne Energien */
function WellenKarte({ z, L, id = "pt-topf" }: { z: TopfZustand; L: number; id?: string }) {
  const B = 640, H = 300, x0 = 60, x1 = 580, ym = 140, amp = 80;
  let d = "";
  for (let i = 0; i <= 200; i++) d += (i ? "L" : "M") + (x0 + (i / 200) * (x1 - x0)).toFixed(1) + " " + (ym - (psi(z.n, L, (i / 200) * L) / Math.sqrt(2 / L)) * amp).toFixed(1);
  return (
    <section className="sp-karte sp-breit" aria-labelledby={id}>
      <h3 id={id}>Elektronenwelle im Topf</h3>
      <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Welle des Zustands n = ${z.n} in einem Topf der Breite ${de(L * 1e9, 2)} Nanometer, an beiden Wänden null.`}>
        <rect x={x0} y={30} width={x1 - x0} height={220} fill="var(--accent-2-soft)" opacity={0.55} />
        <line x1={x0} y1={20} x2={x0} y2={250} stroke="var(--ink)" strokeWidth={7} /><line x1={x1} y1={20} x2={x1} y2={250} stroke="var(--ink)" strokeWidth={7} />
        <line x1={x0} y1={ym} x2={x1} y2={ym} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="6 5" />
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth={4} />
        <text x={x0 + 10} y={50} className="t19"><tspan className="kursiv">n</tspan> = {z.n}</text>
        <line x1={x0} y1={268} x2={x1} y2={268} stroke="var(--ink)" strokeWidth={1.5} />
        <text x={(x0 + x1) / 2} y={292} textAnchor="middle" className="t19"><tspan className="kursiv">L</tspan> = {de(L * 1e9, 2)} nm</text>
      </svg>
    </section>
  );
}

function Treffer({ z, onAendern, schritte = [1, 20, 200] }: { z: TopfZustand; onAendern: PanelProps["onAendern"]; schritte?: number[] }) {
  return (
    <div className="sp-knoepfe" role="group" aria-label="Elektronen nachweisen">
      {schritte.map((k) => <button key={k} type="button" className="sp-knopf" disabled={z.treffer >= K.trefferMax} onClick={() => onAendern("treffer", z.treffer + k)}>+{k}</button>)}
      <button type="button" className="sp-knopf" disabled={z.treffer === 0} onClick={() => onAendern("treffer", 0)}>Zurücksetzen</button>
    </div>
  );
}

function Nachweise({ z, onAendern }: { z: TopfZustand; onAendern: PanelProps["onAendern"] }) {
  const B = 640, H = 360, x0 = 40, x1 = 600, klassen = 40;
  let welle = "";
  for (let i = 0; i <= 120; i++) welle += (i ? "L" : "M") + (x0 + (i / 120) * (x1 - x0)).toFixed(1) + " " + (60 - (psi(z.n, 1, i / 120) / Math.SQRT2) * 42).toFixed(1);
  const h = nachweisKlassen(z.n, z.treffer, klassen);
  // ab 200 Nachweisen (vorher ist die Vorhersage noch zu prüfen): das Quadrat der Welle als Linie über den Häufigkeiten
  const mitQuadrat = z.treffer >= 200;
  const max = Math.max(4, ...h, mitQuadrat ? (2 * z.treffer) / klassen : 0);
  let quadrat = "";
  for (let i = 0; i <= 160; i++) quadrat += (i ? "L" : "M") + (x0 + (i / 160) * (x1 - x0)).toFixed(1) + " " + (325 - (((2 * z.treffer) / klassen) * Math.sin((z.n * Math.PI * i) / 160) ** 2 / max) * 105).toFixed(1);
  const bw = (x1 - x0) / klassen;
  const punkte = Array.from({ length: Math.min(z.treffer, 1500) }, (_, i) => [x0 + nachweisOrt(z.n, i) * (x1 - x0), 138 + zufall(i, 400) * 46] as const);
  return (
    <section className="sp-karte sp-breit" aria-labelledby="pt-nachweis">
      <h3 id="pt-nachweis" data-kurz="Nachweise">Nachweise im Topf, Zustand {z.n}</h3>
      <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`${z.treffer} Nachweise, verteilt über die Breite des Topfes: oben die einzelnen Orte, unten die Häufigkeit je Abschnitt.`}>
        <line x1={x0} y1={60} x2={x1} y2={60} stroke="var(--muted)" strokeDasharray="6 5" />
        <path d={welle} fill="none" stroke="var(--accent)" strokeWidth={3.5} />
        <text x={x0 + 8} y={20} className="t17">Welle</text>
        <rect x={x0} y={132} width={x1 - x0} height={58} fill="var(--accent-2-soft)" opacity={0.55} />
        {punkte.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.2} fill="var(--accent)" />)}
        {h.map((v, i) => <rect key={i} x={x0 + i * bw + 0.5} y={325 - (v / max) * 105} width={bw - 1} height={(v / max) * 105} fill="var(--accent-2)" />)}
        <line x1={x0} y1={325} x2={x1} y2={325} stroke="var(--ink)" strokeWidth={2} />
        {mitQuadrat && <path d={quadrat} fill="none" stroke="var(--ink)" strokeWidth={2.5} />}
        {mitQuadrat && <text x={x1 - 8} y={212} textAnchor="end" className="t17">Linie: |ψ|², das Quadrat der Welle</text>}
        <line x1={x0} y1={8} x2={x0} y2={325} stroke="var(--ink)" strokeWidth={5} /><line x1={x1} y1={8} x2={x1} y2={325} stroke="var(--ink)" strokeWidth={5} />
        <text x={x0 + 8} y={125} className="t17">Einzelne Nachweise: {z.treffer}</text>
        <text x={x0 + 8} y={212} className="t17">Häufigkeit je Abschnitt</text>
        <text x={x0} y={350} textAnchor="middle" className="t17">0</text>
        <text x={x1} y={350} textAnchor="middle" className="t17"><tspan className="kursiv">L</tspan></text>
        <text x={(x0 + x1) / 2} y={350} textAnchor="middle" className="t17">Ort im Topf</text>
      </svg>
      <Treffer z={z} onAendern={onAendern} />
    </section>
  );
}

function Unbestimmtheit({ z, L }: { z: TopfZustand; L: number }) {
  const dx = deltaX(z.n, L), dp = deltaP(z.n, L);
  const B = 640, x0 = 20, skalaX = 560 / 0.4e-9, skalaP = 560 / (5 * 6.626e-34 / (2 * 0.2e-9) / 2);
  return (
    <section className="sp-karte sp-breit" aria-labelledby="pt-unbest">
      <h3 id="pt-unbest" data-kurz="Ort und Impuls">Unbestimmtheit von Ort und Impuls</h3>
      <svg className="sp-svg" viewBox={`0 0 ${B} 280`} role="img" aria-label={`Unbestimmtheit des Ortes ${de(dx * 1e9, 3)} Nanometer, Unbestimmtheit des Impulses ${de(dp * 1e25, 1)} mal zehn hoch minus 25 Kilogramm Meter je Sekunde.`}>
        <line x1={x0} y1={10} x2={x0} y2={120} stroke="var(--ink)" strokeWidth={6} /><line x1={x0 + 600 * L / 0.8e-9} y1={10} x2={x0 + 600 * L / 0.8e-9} y2={120} stroke="var(--ink)" strokeWidth={6} />
        <path d={Array.from({ length: 81 }, (_, i) => `${i ? "L" : "M"}${(x0 + (600 * L / 0.8e-9) * (i / 80)).toFixed(1)} ${(110 - Math.sin(Math.PI * i / 80) * 80).toFixed(1)}`).join("")} fill="none" stroke="var(--accent)" strokeWidth={3.5} />
        <text x={x0 + 12} y={32} className="t19"><tspan className="kursiv">L</tspan> = {de(L * 1e9, 2)} nm</text>
        <g transform="translate(0,130)">
        <text x={x0} y={26} className="t19">Ort: Δ<tspan className="kursiv">x</tspan> = {de(dx * 1e9, 3)} nm</text>
        <rect x={x0} y={38} width={Math.min(590, dx * skalaX)} height={24} fill="var(--accent)" />
        <SvgUnitText x={x0} y={98} size={19} className="t19" text={`Impuls: Δ$p$ = ${de(dp * 1e25, 1)} · 10⁻²⁵ kg·m/s`} />
        <rect x={x0} y={110} width={Math.min(590, dp * skalaP)} height={24} fill="var(--accent-2)" />
        </g>
      </svg>
      <p className="sp-hinweis"><RichText text={`$\\Delta x$ und $\\Delta p$ sagen, wie weit die Ergebnisse vieler Messungen streuen. Produkt: $\\Delta x \\cdot \\Delta p = ${tex((dx * dp) * 1e35, 2)} \\cdot 10^{-35}\\,\\mathsf{J \\cdot s}$.`} /></p>
    </section>
  );
}

// --------------------------------------------------------------------------- Fotometer

function Fotometer({ z }: { z: TopfZustand }) {
  const [besucht, setBesucht] = useState<Record<number, number[]>>({});
  useEffect(() => {
    setBesucht((alt) => (alt[z.farbstoff]?.includes(z.lamP) ? alt : { ...alt, [z.farbstoff]: [...(alt[z.farbstoff] ?? []), z.lamP].slice(-200) }));
  }, [z.farbstoff, z.lamP]);
  const sicht = z.lamP >= 380 && z.lamP <= 750;
  const punkte: Punkte = [...(besucht[z.farbstoff] ?? [])].sort((a, b) => a - b).map((l) => [l, extinktion(z.farbstoff, l)] as const);
  return (
    <>
      <section className="sp-karte sp-breit" aria-labelledby="pt-foto">
        <h3 id="pt-foto">Fotometer mit Küvette</h3>
        <FotometerGeraet z={z} />
        <p className="sp-hinweis">Lösung mit dem Farbstoff, dessen Kette {bindungsZahl(z.farbstoff)} Bindungen lang ist. {sicht ? "" : "Dieses Licht ist ultraviolett und für das Auge unsichtbar."} Unten stehen die Stellen, die du schon abgelesen hast.</p>
        <Kurvenbild titel="Diagramm: Extinktion über der Wellenlänge an den Stellen, die du eingestellt hast." reihen={[{ name: "abgelesen", farbe: "#2563eb", art: "punkte", punkte }]}
          x={{ min: K.lamMin, max: K.lamMax }} y={{ min: 0, max: 1 }} xAchse={{ tex: "\\lambda", einheit: "nm" }} yAchse={{ tex: "\\text{Extinktion}" }} marken={[{ x: z.lamP, farbe: "#8a8f98" }]} />
      </section>
    </>
  );
}

/** Schulfotometer im Schnitt: Lampe, Monochromator mit Wellenlängenrad, Küvettenschacht, Empfänger, Digitalanzeige (Nullabgleich mit der Referenzküvette) */
function FotometerGeraet({ z }: { z: TopfZustand }) {
  const e = extinktion(z.farbstoff, z.lamP);
  const stoff = stoffFarbe(literaturLambda(z.farbstoff)! * 1e-9);
  const sicht = z.lamP >= 380 && z.lamP <= 750;
  const licht = sicht ? farbeLicht(z.lamP * 1e-9) : "#7c6a9c";
  const winkel = -135 + (270 * (z.lamP - K.lamMin)) / (K.lamMax - K.lamMin);
  const fluessig = stoff ? rgb(stoff) : "#dbe7f3";
  const hell = { fill: "#10151b" };
  return (
    <svg className="sp-svg" viewBox="0 0 640 230" style={{ maxHeight: "15rem" }} role="img" aria-label={`Fotometer bei ${z.lamP} Nanometern. Lampe, Monochromator, Küvette mit Lösung, Referenzküvette mit Lösungsmittel, Empfänger. Anzeige der Extinktion: ${de(e, 3)}.`}>
      <rect x={6} y={8} width={628} height={214} rx={18} fill="#cfd5dd" stroke="#4a5360" strokeWidth={2} />
      <circle cx={50} cy={96} r={24} fill="#ffe28a" stroke="#4a5360" strokeWidth={2} />
      <text x={50} y={148} textAnchor="middle" className="t17" style={hell}>Lampe</text>
      <line x1={74} y1={96} x2={132} y2={96} stroke="#fff3c4" strokeWidth={10} />
      <circle cx={176} cy={96} r={46} fill="#f4f6f8" stroke="#2b323c" strokeWidth={3} />
      {Array.from({ length: 11 }, (_, i) => <line key={i} x1={176} y1={54} x2={176} y2={62} stroke="#2b323c" strokeWidth={2} transform={`rotate(${-135 + i * 27} 176 96)`} />)}
      <line x1={176} y1={96} x2={176} y2={60} stroke="#c62828" strokeWidth={5} strokeLinecap="round" transform={`rotate(${winkel} 176 96)`} />
      <circle cx={176} cy={96} r={9} fill="#2b323c" />
      <text x={176} y={172} textAnchor="middle" className="t19" style={{ ...hell, fontWeight: 700 }}>{z.lamP} nm</text>
      <text x={176} y={38} textAnchor="middle" className="t17" style={hell}>Wellenlänge</text>
      <line x1={222} y1={96} x2={292} y2={96} stroke={licht} strokeWidth={9} />
      <rect x={284} y={52} width={76} height={100} rx={6} fill="#2b323c" />
      <rect x={302} y={38} width={40} height={96} rx={3} fill={fluessig} fillOpacity={0.85} stroke="#e8eef5" strokeWidth={3} />
      <line x1={292} y1={96} x2={352} y2={96} stroke={licht} strokeWidth={5} opacity={0.8} />
      <text x={322} y={172} textAnchor="middle" className="t17" style={hell}>Küvette</text>
      <rect x={376} y={70} width={26} height={62} rx={3} fill="#eef3f8" stroke="#4a5360" strokeWidth={2} />
      <text x={400} y={38} textAnchor="middle" className="t17" style={hell}>Referenz</text>
      <line x1={360} y1={96} x2={376} y2={96} stroke={licht} strokeWidth={9} opacity={Math.max(0.12, 10 ** -e)} />
      <line x1={402} y1={96} x2={424} y2={96} stroke={licht} strokeWidth={9} opacity={Math.max(0.12, 10 ** -e)} />
      <rect x={424} y={74} width={24} height={44} rx={4} fill="#2b323c" />
      <rect x={462} y={46} width={160} height={104} rx={10} fill="#10202b" />
      <text x={542} y={74} textAnchor="middle" className="t17" style={{ fill: "#bfe9c9" }}>Extinktion</text>
      <text x={542} y={128} textAnchor="middle" style={{ fill: "#7dfc9d", fontSize: 38, fontFamily: "ui-monospace, monospace" }}>{de(e, 3)}</text>
      <text x={448} y={172} textAnchor="middle" className="t17" style={hell}>Empfänger</text>
      <text x={320} y={208} textAnchor="middle" className="t17" style={hell}>Referenz: nur Lösungsmittel, damit auf 0 abgeglichen</text>
    </svg>
  );
}

/** Cyanin-Kette mit 2·Z π-Elektronen: zwei N-Atome, dazwischen abwechselnd Einfach- und Doppelbindungen. Gestrichelt: an jedem Ende eine Bindung, um die der Topf weiter reicht */
export function CyaninKette({ Z }: { Z: number }) {
  const n = 2 * Z, B = 460, dx = Math.min(36, 420 / n), links = (B - n * dx) / 2;
  const x = (i: number) => links + i * dx;
  const y = (i: number) => (i % 2 === 0 ? 58 : 30);
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} 82`} role="img" aria-label={`Kette zwischen zwei Stickstoffatomen mit ${n} π-Elektronen und ${Z - 1} Doppelbindungen, am linken Stickstoffatom ein freies Elektronenpaar. Der Topf reicht an jedem Ende eine Bindung weiter und ist ${n} Bindungen lang.`}>
      {Array.from({ length: n }, (_, i) => {
        const aussen = i === 0 || i === n - 1;
        const doppelt = !aussen && (i - 1) % 2 === 1;
        return (
          <g key={i}>
            <line x1={x(i)} y1={y(i)} x2={x(i + 1)} y2={y(i + 1)} stroke="var(--ink)" strokeWidth={aussen ? 1.8 : 3} strokeDasharray={aussen ? "4 4" : undefined} />
            {doppelt && <line x1={x(i) + 3} y1={y(i) + (y(i) < y(i + 1) ? 7 : -7)} x2={x(i + 1) - 3} y2={y(i + 1) + (y(i) < y(i + 1) ? 7 : -7)} stroke="var(--ink)" strokeWidth={2.5} />}
          </g>
        );
      })}
      {Array.from({ length: n - 1 }, (_, k) => k + 1).map((i) => (i === 1 || i === n - 1
        ? <g key={i}><circle cx={x(i)} cy={y(i)} r={11} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.5} /><text x={x(i)} y={y(i) + 6} textAnchor="middle" className="t17">N</text>{i === n - 1 && <text x={x(i) + 14} y={y(i) - 6} className="t17">+</text>}</g>
        : <circle key={i} cx={x(i)} cy={y(i)} r={4} fill="var(--ink)" />))}
      {/* freies Elektronenpaar am linken N: liefert zwei der π-Elektronen */}
      {[-5, 5].map((v) => <circle key={v} cx={x(1) + v} cy={y(1) - 17} r={3} fill="var(--ink)" />)}
    </svg>
  );
}

// --------------------------------------------------------------------------- Wasserstoffatom

/** Bildrand in Bohr-Radien: in beiden Ansichten und für alle Zustände gleich, damit sich 1s, 2s und 2p in der Größe vergleichen lassen */
const RAND = 11;

function Atom({ z, onAendern }: { z: TopfZustand; onAendern: PanelProps["onAendern"] }) {
  const o = ORBITALE[z.orbital]!;
  const punkte = useMemo<Punkt3[]>(() => {
    if (z.schnitt === 0) return Array.from({ length: z.treffer }, (_, i) => atomPunkt(z.orbital, i));
    // Schnitt: dünne Scheibe durch den Kern (x-z-Ebene). Es wird so lange weiter nachgewiesen, bis in der Scheibe so viele Punkte liegen wie eingestellt
    const scheibe: Punkt3[] = [];
    for (let i = 0; i < 60000 && scheibe.length < z.treffer; i++) { const p = atomPunkt(z.orbital, i); if (Math.abs(p[1]) < 0.6) scheibe.push([p[0], 0, p[2]]); }
    return scheibe;
  }, [z.orbital, z.treffer, z.schnitt]);
  return (
    <>
      <section className="sp-karte" aria-labelledby="pt-orbital">
        <h3 id="pt-orbital">Nachweise im Atom</h3>
        <Wolke punkte={punkte} halb={RAND} gross={z.schnitt === 1} drehbar={z.schnitt === 0} titel={`Punktwolke mit ${punkte.length} Nachweisen im Zustand ${o.name}.`} />
        <p className="sp-hinweis">Zustand {o.name}. {z.schnitt === 1 ? "Gezeigt: nur Nachweise aus einer dünnen Scheibe durch den Kern (gelber Punkt)." : "Zum Drehen mit dem Finger wischen."} Rand des Bildes: {RAND} Bohr-Radien vom Kern, bei jedem Zustand gleich. Nachweise: {punkte.length}. Energie: {de(energieWasserstoff(o.n), 1)} eV</p>
        <Treffer z={z} onAendern={onAendern} schritte={[20, 200, 1000]} />
      </section>
      <section className="sp-karte" aria-labelledby="pt-radial">
        <h3 id="pt-radial" data-kurz="Abstand vom Kern">Nachweise je Abstand vom Kern</h3>
        <Radial orbital={z.orbital} treffer={z.treffer} />
      </section>
    </>
  );
}

function Radial({ orbital, treffer }: { orbital: number; treffer: number }) {
  const rMax = 14, klassen = 42, d = rMax / klassen;
  const h = useMemo(() => {
    const k = new Array<number>(klassen).fill(0);
    for (let i = 0; i < treffer; i++) { const [x, y, zz] = atomPunkt(orbital, i); const j = Math.floor(Math.hypot(x, y, zz) / d); if (j < klassen) k[j]! += 1; }
    return k.map((v) => (treffer ? v / treffer / d : 0));
  }, [orbital, treffer, d]);
  // Säulen: je Abschnitt eine Stufe
  const punkte: Punkte = h.flatMap((v, i) => [[i * d, v] as const, [(i + 1) * d, v] as const]);
  const max = orbital === 0 ? 0.65 : 0.25;
  return (
    <Kurvenbild titel={`Diagramm: Anteil der Nachweise je Bohr-Radius über dem Abstand vom Kern, gemessen bis ${rMax} Bohr-Radien.`} reihen={[{ name: "Anteil", farbe: "#2563eb", art: "flaeche", punkte }, { name: "Anteil", farbe: "#2563eb", dicke: 1.8, punkte }]}
      x={{ min: 0, max: rMax }} y={{ min: 0, max: Math.max(max, ...h, ...Array.from({ length: 40 }, (_, i) => radialDichte(orbital, (i / 40) * rMax))) * 1.05 }} xAchse={{ tex: "\\text{Abstand } r \\text{ in Bohr-Radien}" }} yAchse={{ tex: "\\text{Anteil je Bohr-Radius}" }} />
  );
}

// --------------------------------------------------------------------------- Würfel

function Wuerfel({ z, onAendern }: { z: TopfZustand; onAendern: PanelProps["onAendern"] }) {
  const L = z.L;
  const punkte = useMemo<Punkt3[]>(() => Array.from({ length: z.treffer }, (_, i) => { const [x, y, zz] = wuerfelPunkt(z, i); return [x - 0.5, y - 0.5, zz - 0.5] as const; }), [z.nx, z.ny, z.nz, z.treffer]); // eslint-disable-line react-hooks/exhaustive-deps
  const summen = [3, 6, 9, 11, 12];
  const q = quadratSumme(z);
  return (
    <>
      <section className="sp-karte" aria-labelledby="pt-wuerfel">
        <h3 id="pt-wuerfel">Nachweise im Würfel</h3>
        <Wolke punkte={punkte} halb={0.5} kasten titel={`Punktwolke im Würfel, Zustand ${z.nx}, ${z.ny}, ${z.nz}, ${z.treffer} Nachweise.`} />
        <p className="sp-hinweis">Zum Drehen mit dem Finger wischen. Nachweise: {z.treffer}</p>
        <Treffer z={z} onAendern={onAendern} schritte={[20, 200, 1000]} />
      </section>
      <section className="sp-karte" aria-labelledby="pt-stufen">
        <h3 id="pt-stufen" data-kurz="Energien">Energien im Würfel (Breite {de(L * 1e9, 2)} nm)</h3>
        <WuerfelStufen z={z} L={L} summen={summen} q={q} />
        <ul className="sp-werte"><li><RichText text={`$E = \\frac{h^{2}}{8 \\cdot m \\cdot L^{2}} \\cdot (${z.nx}^{2} + ${z.ny}^{2} + ${z.nz}^{2}) = ${tex(energieWuerfel(z, L), 2)}\\,\\mathsf{eV}$`} /></li></ul>
        {!summen.includes(q) && <p className="sp-hinweis">Dieser Zustand liegt höher als die gezeigten Energien.</p>}
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------

/** Die tiefsten Energien im Würfel, maßstäblich auf einer Achse ab null. Zustände stehen rechts, durch eine Linie mit ihrer Höhe verbunden */
function WuerfelStufen({ z, L, summen, q }: { z: TopfZustand; L: number; summen: number[]; q: number }) {
  const eTop = energieEv(1, L) * Math.max(...summen) * 1.12;
  const y = (e: number) => 290 - (e / eTop) * 270;
  const teilung = achsenSchritt(eTop);
  const striche = Array.from({ length: Math.floor(eTop / teilung) + 1 }, (_, i) => Number((i * teilung).toPrecision(10)));
  let letzte = Infinity;
  const zeilen = summen.map((s) => { const yy = Math.min(y(energieEv(1, L) * s), letzte - 27); letzte = yy; return yy; });
  return (
    <svg className="sp-svg" viewBox="0 0 370 310" role="img" aria-label={`Die tiefsten Energien im Würfel auf einer maßstäblichen Achse, mit den Zuständen. Gewählt: ${z.nx}, ${z.ny}, ${z.nz}.`}>
      <text x={6} y={14} className="t17"><tspan className="kursiv">E</tspan> in eV</text>
      <line x1={34} y1={20} x2={34} y2={290} stroke="var(--ink)" strokeWidth={1.5} />
      {striche.map((e) => <g key={e}><line x1={29} y1={y(e)} x2={34} y2={y(e)} stroke="var(--ink)" strokeWidth={1.5} /><text x={26} y={y(e) + 5} textAnchor="end" className="t17">{de(e, teilung < 1 ? 1 : 0)}</text></g>)}
      <line x1={34} y1={290} x2={104} y2={290} stroke="var(--ink)" strokeWidth={2} />
      {summen.map((s, i) => {
        const e = energieEv(1, L) * s, yy = zeilen[i]!, hier = s === q;
        return (
          <g key={s}>
            <line x1={40} y1={y(e)} x2={104} y2={y(e)} stroke={hier ? "var(--accent)" : "var(--muted)"} strokeWidth={hier ? 3.5 : 2} />
            <polyline points={`104,${y(e)} 110,${y(e)} 124,${yy} 130,${yy}`} fill="none" stroke="var(--muted)" strokeWidth={1} />
            <text x={134} y={yy + 6} className="t17">{eText(e)} eV</text>
            {gleicheEnergie(s).map((t, j) => { const ich = t[0] === z.nx && t[1] === z.ny && t[2] === z.nz; return <text key={j} x={222 + j * 50} y={yy + 6} className="t17" style={{ fontWeight: ich ? 800 : 400, fill: ich ? "var(--accent)" : undefined }}>({t.join("")})</text>; })}
          </g>
        );
      })}
    </svg>
  );
}

/** Feste Energieachse (eV) des Versuchs „Elektron im Topf“: reicht für alle fünf Niveaus bis herab zu etwa 0,7 nm Breite */
const E_FEST = 20;

/** Schöner Teilungsabstand (1, 2, 5 mal Zehnerpotenz) für etwa 5 Striche bis eMax */
function achsenSchritt(eMax: number): number {
  const roh = eMax / 5, p = 10 ** Math.floor(Math.log10(roh)), m = roh / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
/** Energien in eV mit drei gültigen Ziffern, im Bild wie in der Karte „Zahlen“ */
const eText = (e: number): string => de(e, e >= 100 ? 0 : e >= 10 ? 1 : e >= 1 ? 2 : e >= 0.1 ? 3 : 4);

function TopfBild({ z, L, nZahl, darstellung, achse, erster, onTippen }: { z: TopfZustand; L: number; nZahl: number; darstellung: "psi" | "dichte"; achse: "fest" | "angepasst"; erster: number | null; onTippen: (n: number) => void }) {
  const B = 640, H = 350, xA = 60, x0 = 84, x1 = 300, yO = 28, yU = 300;
  const kette = z.versuch === 1;
  const fest = !kette && achse === "fest";
  const eTop = fest ? E_FEST : energieEv(nZahl, L) * 1.08;
  const y = (e: number) => yU - (e / eTop) * (yU - yO);
  const amp = 15;
  const lam = photonLambda(z.von, z.nach, L);
  const sichtbar = lam !== null && bereich(lam) === "sichtbar";
  const farbe = lam === null ? "#8a8f98" : sichtbar ? farbeLicht(lam) : "#6b7280";
  const eN = (n: number) => energieEv(n, L);
  const innen = (n: number) => eN(n) <= eTop;
  const wellen = (n: number): string => {
    let d = "";
    for (let i = 0; i <= 80; i++) {
      const xx = (i / 80) * L;
      const v = darstellung === "psi" ? psi(n, L, xx) / Math.sqrt(2 / L) : (dichte(n, L, xx) * L) / 2;
      const yy = y(eN(n)) - v * amp * (darstellung === "psi" ? 1 : 1.3);
      d += (i ? "L" : "M") + (x0 + (i / 80) * (x1 - x0)).toFixed(1) + " " + yy.toFixed(1);
    }
    return d;
  };
  // Niveaus in Reihenfolge von unten nach oben; Beschriftungen mit Mindestabstand (verschobene Zeilen werden durch eine Linie verbunden)
  const sichtN = Array.from({ length: nZahl }, (_, i) => i + 1).filter(innen);
  const aussen = Array.from({ length: nZahl }, (_, i) => i + 1).filter((n) => !innen(n));
  const abstand = 19;
  const zeile: Record<number, number> = {};
  let letzte = Infinity;
  for (const n of sichtN) { const yy = Math.min(y(eN(n)), letzte - abstand); zeile[n] = yy; letzte = yy; }
  const ueber = Math.min(...sichtN.map((n) => zeile[n]!), yU);
  if (ueber < yO) { const s = yO - ueber; for (const n of sichtN) zeile[n] = zeile[n]! + s; }
  const luecke = (n: number): number => {
    const mine = y(eN(n));
    const nb = [n - 1, n + 1].filter((m) => m >= 1 && m <= nZahl && innen(m)).map((m) => Math.abs(y(eN(m)) - mine));
    return Math.min(yU - mine, ...nb);
  };
  const lx = x1 + 14, px = lx + (kette ? 40 : 0), cx = 510;
  const teilung = achsenSchritt(eTop);
  const striche: number[] = [];
  for (let e = 0; e <= eTop + 1e-12; e += teilung) striche.push(Number(e.toPrecision(10)));
  const stellenAchse = Math.max(0, -Math.floor(Math.log10(teilung) + 1e-9));
  const yv = Math.max(yO, Math.min(yU, y(eN(z.von)))), yn = Math.max(yO, Math.min(yU, y(eN(z.nach))));
  const abgeschnitten = lam !== null && (!innen(z.von) || !innen(z.nach));
  const dir = yn > yv ? 1 : -1;
  const lamText = lam === null ? "" : de(lam * 1e9, lam * 1e9 < 10 ? 1 : 0);
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Potenzialtopf der Breite ${de(L * 1e9, 2)} Nanometer mit ${nZahl} Niveaus auf einer ${fest ? "festen " : ""}Energieachse von 0 bis ${eText(eTop)} Elektronenvolt. ${z.von !== z.nach ? `Gewählter Übergang von Niveau ${z.von} nach Niveau ${z.nach}.` : ""}`}>
      <defs><clipPath id="pt-klemme"><rect x={x0} y={yO - 8} width={x1 - x0} height={yU - yO + 8 + 18} /></clipPath></defs>
      {/* Energieachse */}
      <line x1={xA} y1={yO - 8} x2={xA} y2={yU} stroke="var(--ink)" strokeWidth={1.5} />
      {striche.map((e) => (
        <g key={e}>
          <line x1={xA - 4} y1={y(e)} x2={xA} y2={y(e)} stroke="var(--ink)" strokeWidth={1.5} />
          <text x={xA - 7} y={y(e) + 5} textAnchor="end" className="t17">{de(e, stellenAchse)}</text>
        </g>
      ))}
      <text x={6} y={14} className="t17"><tspan className="kursiv">E</tspan> in eV{fest ? " (feste Achse)" : ""}</text>
      <rect x={x0} y={yO - 8} width={x1 - x0} height={yU - yO + 8} fill="var(--accent-2-soft)" opacity={0.55} />
      <line x1={x0} y1={yO - 8} x2={x0} y2={yU} stroke="var(--ink)" strokeWidth={5} /><line x1={x1} y1={yO - 8} x2={x1} y2={yU} stroke="var(--ink)" strokeWidth={5} /><line x1={x0} y1={yU} x2={x1} y2={yU} stroke="var(--ink)" strokeWidth={4} />
      <text x={(x0 + x1) / 2} y={H - 8} textAnchor="middle" className="t19"><tspan className="kursiv">L</tspan> = {de(L * 1e9, 2)} nm</text>
      {sichtN.map((n) => {
        const ist = n === z.n;
        const von = n === z.von && z.von !== z.nach, nach = n === z.nach && z.von !== z.nach;
        const yn_ = y(eN(n)), yz = zeile[n]!;
        const eng = luecke(n) < 2 * amp + 4;
        const zeichneWelle = ist || !eng;
        const fett = ist || von || nach;
        return (
          <g key={n}>
            <line x1={x0} y1={yn_} x2={x1} y2={yn_} stroke={ist ? "var(--accent)" : "var(--muted)"} strokeWidth={ist ? 3 : 1.5} strokeDasharray={ist ? undefined : "5 4"} />
            {zeichneWelle && <path d={wellen(n)} clipPath="url(#pt-klemme)" fill="none" stroke={ist ? "var(--accent)" : "var(--muted)"} strokeWidth={ist ? 2.8 : 1.4} opacity={ist ? 1 : 0.55} />}
            {Math.abs(yz - yn_) > 1 && <polyline points={`${x1},${yn_} ${x1 + 6},${yn_} ${lx - 3},${yz} ${lx},${yz}`} fill="none" stroke="var(--muted)" strokeWidth={1} />}
            {kette && n <= z.Z && <g><circle cx={lx + 6} cy={yz - 1} r={4.5} fill="#2563eb" /><circle cx={lx + 20} cy={yz - 1} r={4.5} fill="#2563eb" /></g>}
            <text x={px} y={yz + 5} className="t17" style={{ fontWeight: fett ? 700 : 400 }}><tspan className="kursiv">n</tspan> = {n}<tspan dx={8}>{eText(eN(n))} eV</tspan></text>
            {erster === n && <circle cx={x0 - 14} cy={yn_} r={6.5} fill="none" stroke="var(--focus)" strokeWidth={2.5} />}
            {!kette && <rect x={lx - 2} y={yz - 9} width={140} height={20} fill="transparent" style={{ cursor: "pointer" }} aria-hidden="true" onClick={() => onTippen(n)} />}
          </g>
        );
      })}
      {aussen.length > 0 && (
        <g>
          <text x={lx} y={yO - 10} className="t17" style={{ fontWeight: 400 }}>▲ außerhalb der Achse:</text>
          {aussen.map((n, i) => (
            <g key={n}>
              <text x={lx} y={yO + 8 + i * 19} className="t17"><tspan className="kursiv">n</tspan> = {n}<tspan dx={8}>{eText(eN(n))} eV</tspan></text>
              {!kette && <rect x={lx - 2} y={yO - 5 + i * 19} width={140} height={20} fill="transparent" style={{ cursor: "pointer" }} aria-hidden="true" onClick={() => onTippen(n)} />}
            </g>
          ))}
        </g>
      )}
      {/* Übergang mit Photon rechts: sichtbares Licht in Spektralfarbe, UV und IR grau gestrichelt */}
      {lam !== null && (
        <g>
          <line x1={cx} y1={yv} x2={cx} y2={yn - dir * 10} stroke={farbe} strokeWidth={4.5} strokeDasharray={sichtbar ? undefined : "7 5"} />
          <polygon points={`${cx - 8},${yn - dir * 14} ${cx + 8},${yn - dir * 14} ${cx},${yn}`} fill={farbe} />
          <path d={`M ${cx + 4} ${(yv + yn) / 2 - 24} q 8 -12 16 0 t 16 0`} fill="none" stroke={farbe} strokeWidth={3} strokeDasharray={sichtbar ? undefined : "5 4"} />
          {abgeschnitten && <text x={cx + 14} y={yO + 8} className="t17">Pfeil gekürzt</text>}
          <text x={cx + 14} y={(yv + yn) / 2 + 6} className="t17">{lamText} nm</text>
          {!sichtbar && <text x={cx + 14} y={(yv + yn) / 2 + 24} className="t17" style={{ fontWeight: 700 }}>{bereich(lam) === "uv" ? "UV" : "IR"}</text>}
          {!sichtbar && <text x={cx + 14} y={(yv + yn) / 2 + 42} className="t17">unsichtbar</text>}
        </g>
      )}
      {/* Antippen: nächstes Niveau zur Höhe des Fingers */}
      {!kette && (
        <rect x={xA} y={0} width={x1 - xA + 6} height={H} fill="transparent" style={{ cursor: "pointer" }} aria-hidden="true"
          onClick={(e) => {
            const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
            const py = ((e.clientY - r.top) / r.height) * H;
            let best = sichtN[0] ?? 1, d = Infinity;
            for (const n of sichtN) { const dd = Math.abs(py - y(eN(n))); if (dd < d) { d = dd; best = n; } }
            onTippen(best);
          }} />
      )}
    </svg>
  );
}

function Dichte({ z, L }: { z: TopfZustand; L: number }) {
  const N = 200;
  const pk: Punkte = Array.from({ length: N + 1 }, (_, i) => { const x = (i / N) * L; return [x * 1e9, dichte(z.n, L, x) * 1e-9] as const; });
  const mittel: Punkte = [[0, (1 / L) * 1e-9], [L * 1e9, (1 / L) * 1e-9]];
  return (
    <Kurvenbild titel={`Diagramm: Aufenthaltswahrscheinlichkeitsdichte im Zustand ${z.n} über dem Ort im Topf, mit ${z.n} Bäuchen und ${z.n - 1} Knoten`}
      reihen={[{ name: "Dichte", farbe: "#2563eb", art: "flaeche", punkte: pk }, { name: "Dichte", farbe: "#2563eb", punkte: pk }, { name: "gleichmäßig", farbe: "#8a8f98", art: "gestrichelt", dicke: 1.8, punkte: mittel }]}
      x={{ min: 0, max: L * 1e9 }} y={{ min: 0, max: ((2 / L) * 1e-9) * 1.1 }} xAchse={{ tex: "x", einheit: "nm" }} yAchse={{ tex: "|\\psi|^{2}", einheit: "1/nm" }} />
  );
}

function Kette({ z }: { z: TopfZustand }) {
  const lam = kettenLambda(z);
  const farbe = stoffFarbe(lam);
  const b = bindungsZahl(z.Z);
  return (
    <div>
      <CyaninKette Z={z.Z} />
      <p className="sp-hinweis"><RichText text={`Die Kette hat ${b} $\\pi$-Elektronen. Der Topf ist ${b} Bindungen lang, $L = ${tex(breite(z) * 1e9, 2)}\\,\\mathsf{nm}$.`} /></p>
      <div className="pt-stoff">
        <span className="pt-probe" style={{ background: farbe ? rgb(farbe) : "var(--surface)" }} aria-hidden="true" />
        <p className="pt-stofftext">{farbe ? <>Im Modell ist die Lösung farbig. Sie nimmt Licht der Wellenlänge <strong>{de(lam * 1e9, 0)} nm</strong> auf, du siehst die Ergänzungsfarbe.</> : <>Im Modell ist die Lösung farblos. Sie nimmt Licht der Wellenlänge <strong>{de(lam * 1e9, 0)} nm</strong> auf, das ist {bereich(lam) === "uv" ? "ultraviolett" : "infrarot"}.</>}</p>
      </div>
      <p className="sp-hinweis">Das Modell ist nur eine grobe Näherung für Cyanin-Farbstoffe. Wie gut es passt, prüfst du mit dem Fotometer.</p>
    </div>
  );
}
