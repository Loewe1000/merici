// Bilder und kleine Widgets für die Erklär-Level des Kondensatorkurses (Register: src/sim/erklaer/register.ts). Jedes hat seinen eigenen Zustand und eigene Regler,
// kennt kein three.js und rechnet mit physik.ts und den Stufen-Dateien in typst/. Die Zeichnungen sind Typst-Abbildungen (typst/, svg/).
import { useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { TypstBild, useTypstStufe, type TypstStufen } from "@schule/kern/src/ui/TypstBild";
import { ErklaerRegler } from "../erklaer/Regler";
import aufbau from "./svg/aufbau.svg?raw";
import feldlinien from "./svg/feldlinien.svg?raw";
import potenzial from "./svg/potenzial.svg?raw";
import { EPS0 } from "../kern/schaltung";
import { ABSTAENDE_MM, D_BASIS_MM, U_QUELLE, abstandSchluessel, ladungenImBild } from "./typst/abstand.stufen";
import { N_FREI, STOFFE, linienImStoff, type StoffSchluessel } from "./typst/dielektrikum.stufen";
import { D_MM, G, M_PROBE, Q_PROBE, U_MAX, U_MIN, U_SCHRITT, ausschlagGrad, feldstaerkeVonU, kraftAufProbe } from "./typst/feld.stufen";
import { de, tex } from "./zahlen";

const ABSTAND = import.meta.glob("./svg/abstand/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const DIELEKTRIKUM = import.meta.glob("./svg/dielektrikum/*.svg", { query: "?raw", import: "default" }) as TypstStufen;
const FELD = import.meta.glob("./svg/feld/*.svg", { query: "?raw", import: "default" }) as TypstStufen;

/** Fläche der Platten in den Widgets: 250 cm² wie im Grundaufbau der Simulation */
const FLAECHE = 2.5e-2;
/** Kapazität in F bei Plattenabstand d (m) und Dielektrizitätszahl */
const kap = (d: number, eps = 1): number => (EPS0 * FLAECHE * eps) / d;

/** Aufbau eines Plattenkondensators: Seitenansicht mit Platten, Abstand, Ladung, Spannung, Feldlinien und die Plattenfläche von oben */
export function AufbauBild() {
  return (
    <TypstBild svg={aufbau} label="Plattenkondensator von der Seite: zwei waagerechte Platten im Abstand d. Die obere trägt die Ladung plus Q, die untere minus Q. Eine Spannungsquelle mit der Spannung U ist mit beiden Platten verbunden. Zwischen den Platten verlaufen Feldlinien von oben nach unten, also von Plus nach Minus. Rechts die Platte von oben gesehen: ein Quadrat mit der Fläche A." />
  );
}

/** Plattenabstand als Regler; `umschaltbar`: Quelle angeschlossen oder getrennt (sonst immer angeschlossen) */
function AbstandMitQuelle({ umschaltbar }: { umschaltbar: boolean }) {
  const [idx, setIdx] = useState(2);
  const [modus, setModus] = useState<"an" | "ab">("an");
  const m = umschaltbar ? modus : "an";
  const dMm = ABSTAENDE_MM[idx]!;
  const d = dMm * 1e-3;
  const bild = useTypstStufe(ABSTAND, abstandSchluessel(m, dMm));
  const C = kap(d);
  const Q0 = kap(D_BASIS_MM * 1e-3) * U_QUELLE;
  const Q = m === "an" ? C * U_QUELLE : Q0;
  const U = Q / C;
  const E = U / d;
  const n = ladungenImBild(m, dMm);
  const fest = (ist: boolean) => (ist ? " (bleibt gleich)" : "");
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Plattenkondensator im Abstand ${de(dMm, 1)} Millimeter, Quelle ${m === "an" ? "angeschlossen mit 200 Volt" : "getrennt"}. Auf jeder Platte sitzen im Bild ${n} Ladungen, zu jeder gehört eine Feldlinie. Spannung ${de(U, 0)} Volt, Ladung ${de(Q * 1e9, 1)} Nanocoulomb.`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Plattenabstand $d$ =" wert={idx} text={`${de(dMm, 1)} mm`} min={0} max={ABSTAENDE_MM.length - 1} schritt={1} onChange={setIdx} />
        {umschaltbar && (
          <div className="sp-knoepfe" role="group" aria-label="Quelle">
            <button type="button" className={"sp-knopf" + (m === "an" ? " gewaehlt" : "")} aria-pressed={m === "an"} onClick={() => setModus("an")}>Quelle angeschlossen</button>
            <button type="button" className={"sp-knopf" + (m === "ab" ? " gewaehlt" : "")} aria-pressed={m === "ab"} onClick={() => setModus("ab")}>Quelle getrennt</button>
          </div>
        )}
        <ul className="sp-werte erkl-werte">
          <li><span className="sp-bez">Kapazität</span><RichText text={`$C = \\varepsilon_{0} \\cdot \\frac{A}{d} = ${tex(C * 1e12, 1)}\\,\\mathsf{pF}$`} /></li>
          <li><span className="sp-bez">{`Ladung${fest(m === "ab")}`}</span><RichText text={`$Q = ${tex(Q * 1e9, 2)}\\,\\mathsf{nC}$`} /></li>
          <li><span className="sp-bez">{`Spannung${fest(m === "an")}`}</span><RichText text={`$U = ${tex(U, 0)}\\,\\mathsf{V}$`} /></li>
          {umschaltbar && <li><span className="sp-bez">{`Feldstärke${fest(m === "ab")}`}</span><RichText text={`$E = \\frac{U}{d} = ${tex(E / 1000, 1)}\\,\\mathsf{\\frac{kV}{m}}$`} /></li>}
        </ul>
        <p className="erkl-zeile erkl-status erkl-status-fest" role="status" aria-live="polite">
          {m === "an"
            ? <RichText text={`Die Quelle hält $U = 200\\,\\mathsf{V}$. Halber Abstand heißt doppeltes $C$, also doppelte Ladung $Q = C \\cdot U$.`} />
            : <RichText text={`Die Ladung kann nirgends hin. $C$ sinkt mit wachsendem $d$, also steigt $U = \\frac{Q}{C}$ im selben Verhältnis.`} />}
        </p>
      </div>
    </div>
  );
}

/** Kapazität und Ladung bei angeschlossener Quelle: Abstand einstellen, Ladungen und Feldlinien zählen */
export function AbstandWidget() {
  return <AbstandMitQuelle umschaltbar={false} />;
}

/** Abstand und Quelle: angeschlossen oder getrennt umschalten, sehen, welche Größe bleibt */
export function QuelleWidget() {
  return <AbstandMitQuelle umschaltbar />;
}

/** Dielektrikum bei getrennter Quelle: Stoff wählen, gebundene Ladung und Feldlinien sehen, Werte ablesen */
export function DielektrikumWidget() {
  const [stoff, setStoff] = useState<StoffSchluessel>("kunststoff");
  const s = STOFFE.find((x) => x.schluessel === stoff)!;
  const bild = useTypstStufe(DIELEKTRIKUM, stoff);
  const d = D_BASIS_MM * 1e-3;
  const U0 = 100;
  const Q = kap(d) * U0;
  const C = kap(d, s.eps);
  const U = Q / C;
  const E = U / d;
  const n = linienImStoff(s.eps);
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Zwei geladene Platten bei getrennter Quelle, dazwischen ${s.name} mit der Dielektrizitätszahl ${de(s.eps, 1)}. Auf den Platten sitzen ${N_FREI} freie Ladungen je Platte. ${s.eps === 1 ? "Alle Feldlinien laufen von Platte zu Platte." : `An der Oberfläche des Stoffes sitzt gebundene Ladung, sie lässt von ${N_FREI} Feldlinien nur ${n} durch den Stoff laufen. Die Feldstärke im Stoff ist um den Faktor ${de(s.eps, 1)} kleiner.`}`}
      />
      <div className="erkl-bedienung">
        <div className="sp-knoepfe" role="group" aria-label="Stoff zwischen den Platten">
          {STOFFE.map((x) => (
            <button key={x.schluessel} type="button" className={"sp-knopf" + (stoff === x.schluessel ? " gewaehlt" : "")} aria-pressed={stoff === x.schluessel} onClick={() => setStoff(x.schluessel)}>
              {x.name} ({de(x.eps, 1)})
            </button>
          ))}
        </div>
        <ul className="sp-werte erkl-werte">
          <li><span className="sp-bez">Kapazität</span><RichText text={`$C = ${tex(C * 1e12, 1)}\\,\\mathsf{pF}$`} /></li>
          <li><span className="sp-bez">Ladung (bleibt gleich)</span><RichText text={`$Q = ${tex(Q * 1e9, 2)}\\,\\mathsf{nC}$`} /></li>
          <li><span className="sp-bez">Spannung</span><RichText text={`$U = \\frac{Q}{C} = ${tex(U, 1)}\\,\\mathsf{V}$`} /></li>
          <li><span className="sp-bez">Feldstärke</span><RichText text={`$E = \\frac{U}{d} = ${tex(E / 1000, 1)}\\,\\mathsf{\\frac{kV}{m}}$`} /></li>
        </ul>
        <p className="erkl-zeile erkl-status erkl-status-fest" role="status" aria-live="polite">
          <RichText text={s.eps === 1
            ? `Ohne Stoff gilt $\\varepsilon_{r} = 1$. Das ist der Ausgangswert: $U = 100\\,\\mathsf{V}$. Wähle einen Stoff und beobachte, was mit $U$ und den Feldlinien geschieht.`
            : `Das Feld ist um den Faktor ${de(s.eps, 1)} kleiner, deshalb auch $U$. Im Bild bleiben ${n} von ${N_FREI} Feldlinien übrig (gerundet).`} />
        </p>
      </div>
    </div>
  );
}

/** Feldlinien zwischen den Platten: homogenes Feld in der Mitte, Randfeld am Rand */
export function FeldlinienBild() {
  return (
    <TypstBild svg={feldlinien} label="Feldlinien eines Plattenkondensators von der Seite: Die obere Platte ist positiv, die untere negativ. In der Mitte verlaufen die Feldlinien senkrecht, parallel und gleich dicht, das ist das homogene Feld. Am linken und rechten Rand wölben sie sich nach außen, das ist das Randfeld. Rechts der Plattenabstand d." />
  );
}

/** Linien gleichen Potenzials zwischen den Platten, quer zu den Feldlinien */
export function PotenzialBild() {
  return (
    <TypstBild svg={potenzial} label="Plattenkondensator von der Seite: oben die Plus-Platte, unten die Minus-Platte, dazwischen senkrechte Feldlinien von oben nach unten. Quer dazu gestrichelte Linien gleichen Potenzials mit 0 Volt an der Minus-Platte, 50, 100, 150 und 200 Volt an der Plus-Platte, in gleichen Abständen. Die Punkte P und R liegen beide auf der Linie mit 100 Volt." />
  );
}

/** Probeladung im Feld: Spannung einstellen, Feldstärke, Kraft und Ausschlag sehen und nachrechnen */
export function FeldWidget() {
  const [u, setU] = useState(4000);
  const bild = useTypstStufe(FELD, String(u));
  const E = feldstaerkeVonU(u);
  const F = kraftAufProbe(u);
  const alpha = ausschlagGrad(u);
  const rechnung = [
    `E = \\frac{U}{d} = \\frac{${u}\\,\\mathsf{V}}{${tex(D_MM / 1000, 3)}\\,\\mathsf{m}} = ${tex(E / 1000, 0)}\\,\\mathsf{\\frac{kV}{m}}`,
    `F = q \\cdot E = ${tex(Q_PROBE * 1e9, 0)}\\,\\mathsf{nC} \\cdot ${tex(E / 1000, 0)}\\,\\mathsf{\\frac{kV}{m}} = ${tex(F * 1000, 2)}\\,\\mathsf{mN}`,
    `\\tan(\\alpha) = \\frac{F}{m \\cdot g} = \\frac{${tex(F * 1000, 2)}\\,\\mathsf{mN}}{${tex(M_PROBE * G * 1000, 2)}\\,\\mathsf{mN}} = ${tex(F / (M_PROBE * G), 3)} \\quad\\Rightarrow\\quad \\alpha = ${tex(alpha, 1)}^{\\circ}`,
  ];
  return (
    <div className="erkl-widget">
      <TypstBild
        svg={bild.svg}
        glyphen={bild.glyphen}
        label={`Probeladung am Faden zwischen zwei senkrechten Platten bei ${u} Volt. Die Feldlinien laufen waagerecht von der linken Platte zur rechten. Der Faden schlägt um ${de(alpha, 1)} Grad aus. An der Kugel greifen die Gewichtskraft nach unten und die Kraft des Feldes zur Seite an, im gleichen Maßstab gezeichnet.`}
      />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Spannung $U$ =" wert={u} text={`${de(u / 1000, 1)} kV`} min={U_MIN} max={U_MAX} schritt={U_SCHRITT} onChange={setU} />
        <p className="erkl-zeile">Rechnung für diese Spannung:</p>
        <div className="erkl-rechnung">
          {rechnung.map((t) => <MathView key={t} tex={t} align="left" />)}
        </div>
      </div>
    </div>
  );
}

/** Energie als Fläche im U-Q-Diagramm (250 cm², 5 mm): Die Gerade U = Q / C, darunter das Dreieck bis zur eingestellten Spannung */
export function EnergieWidget() {
  const [u, setU] = useState(200);
  const C = kap(D_BASIS_MM * 1e-3);
  const uMax = 400;
  const q = C * u;
  const x = (v: number) => 60 + (v / (C * uMax)) * 300;
  const y = (v: number) => 200 - (v / uMax) * 170;
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 400 240" role="img" aria-label={`U-Q-Diagramm: Gerade durch den Ursprung. Das Dreieck darunter reicht bis ${u} Volt und ${de(q * 1e9, 1)} Nanocoulomb.`} style={{ width: "100%", maxWidth: 520, fill: "currentColor", fontSize: 15 }}>
        <polygon points={`${x(0)},${y(0)} ${x(q)},${y(0)} ${x(q)},${y(u)}`} fill="#2563eb" opacity={0.25} />
        <line x1={x(0)} y1={y(0)} x2={x(C * uMax)} y2={y(uMax)} stroke="#2563eb" strokeWidth={2.5} />
        <line x1={60} y1={200} x2={385} y2={200} stroke="currentColor" />
        <line x1={60} y1={200} x2={60} y2={15} stroke="currentColor" />
        <line x1={60} y1={y(u)} x2={x(q)} y2={y(u)} stroke="currentColor" strokeDasharray="4 4" />
        <text x={385} y={222} textAnchor="end" fontStyle="italic">Q</text>
        <text x={40} y={22} fontStyle="italic">U</text>
        <text x={54} y={y(u) + 5} textAnchor="end">{u} V</text>
        <text x={x(q)} y={222} textAnchor="middle">{de(q * 1e9, 1)} nC</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Spannung $U$ =" wert={u} text={`${u} V`} min={50} max={uMax} schritt={50} onChange={setU} />
        <ul className="sp-werte erkl-werte">
          <li><span className="sp-bez">Ladung</span><RichText text={`$Q = ${tex(q * 1e9, 1)}\\,\\mathsf{nC}$`} /></li>
          <li><span className="sp-bez">Energie (Dreiecksfläche)</span><RichText text={`$W = \\frac{1}{2} \\cdot Q \\cdot U = ${tex(0.5 * q * u * 1e6, 2)}\\,\\mathsf{\\mu J}$`} /></li>
        </ul>
      </div>
    </div>
  );
}
