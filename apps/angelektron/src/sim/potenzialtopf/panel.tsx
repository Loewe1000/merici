// Hauptfläche des Potenzialtopfs (2D, ohne 3D-Bühne): Topf mit Niveaus, ψ und |ψ|² (Niveaus antippen wählt den Übergang), Photon beim Übergang,
// Kurve der Aufenthaltswahrscheinlichkeit, Zahlen und bei der Farbstoffkette die Besetzung und die Farbe des Stoffs. Rechnet nur mit physik.ts.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { spektralRgb } from "../kern/welle";
import { Kurvenbild, type Punkte } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { K, bereich, breite, dichte, emission, energieEv, kettenLambda, literaturLambda, niveauZahl, normalisiere, photonEnergie, photonLambda, psi, stoffFarbe, type TopfZustand } from "./physik";
import { E_LADUNG } from "../kern/welle";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const rgb = (c: readonly [number, number, number]): string => `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
const farbeLicht = (lam: number): string => {
  return rgb(spektralRgb(lam));
};

export default function TopfPanel({ zustand, onAendern, gesperrt }: PanelProps) {
  const z = normalisiere(zustand);
  const [darstellung, setDarstellung] = useState<"psi" | "dichte">("psi");
  const [achse, setAchse] = useState<"fest" | "angepasst">("fest");
  const [erster, setErster] = useState<number | null>(null);
  const L = breite(z);
  const nZahl = niveauZahl(z);
  const kette = z.versuch === 1;
  const lam = photonLambda(z.von, z.nach, L);

  // Sind Anfangs- oder Endniveau gesperrt (Level), zeigt Antippen nur die Wellenfunktion des Niveaus.
  const uebergangFrei = !gesperrt.includes("von") && !gesperrt.includes("nach");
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

  return (
    <div className="sim-panel s19">
      <section className="sp-karte sp-breit" aria-labelledby="pt-topf">
        <h3 id="pt-topf">Topf mit Niveaus und Wellenfunktionen</h3>
        <TopfBild z={z} L={L} nZahl={nZahl} darstellung={darstellung} achse={achse} erster={erster} onTippen={tippen} />
        <div className="sp-knoepfe" role="group" aria-label="Darstellung der Wellenfunktion">
          <button type="button" className={"sp-knopf" + (darstellung === "psi" ? " gewaehlt" : "")} aria-pressed={darstellung === "psi"} onClick={() => setDarstellung("psi")}><RichText text="$\psi$" /></button>
          <button type="button" className={"sp-knopf" + (darstellung === "dichte" ? " gewaehlt" : "")} aria-pressed={darstellung === "dichte"} onClick={() => setDarstellung("dichte")}><RichText text="$|\psi|^{2}$" /></button>
        </div>
        {!kette && (
          <div className="sp-knoepfe" role="group" aria-label="Energieachse">
            <button type="button" className={"sp-knopf" + (achse === "fest" ? " gewaehlt" : "")} aria-pressed={achse === "fest"} onClick={() => setAchse("fest")}>Feste Achse</button>
            <button type="button" className={"sp-knopf" + (achse === "angepasst" ? " gewaehlt" : "")} aria-pressed={achse === "angepasst"} onClick={() => setAchse("angepasst")}>Achse angepasst</button>
          </div>
        )}
        {!kette && achse === "fest" && <p className="sp-hinweis">Die Energieachse bleibt für jede Breite gleich (0 bis 20 eV): Ein schmalerer Topf hebt alle Niveaus und spreizt sie, ein breiterer senkt sie und rückt sie zusammen. Bei großer Breite liegen die Niveaus dicht über dem Boden, dann hilft „Achse angepasst“.</p>}
        {!kette && achse === "angepasst" && <p className="sp-hinweis">Die Achse passt sich dem obersten Niveau an. Lies die Energien an der Achse und an den Niveaus ab: Sie ändern sich mit der Breite.</p>}
        {!kette && <p className="sp-hinweis" role="status" aria-live="polite">{!uebergangFrei ? "Tippe ein Niveau an, um seine Wellenfunktion zu zeigen." : erster === null ? "Tippe zwei Niveaus nacheinander an: Das Elektron springt vom ersten zum zweiten." : `Anfangsniveau ${erster} gewählt. Tippe jetzt das Endniveau an.`}</p>}
      </section>

      <section className="sp-karte" aria-labelledby="pt-dichte">
        <h3 id="pt-dichte">Aufenthaltswahrscheinlichkeit im Zustand {z.n}</h3>
        <Dichte z={z} L={L} />
        <p className="sp-hinweis"><RichText text={`Der Zustand $n = ${z.n}$ hat ${z.n - 1 === 0 ? "keinen Knoten" : z.n - 1 === 1 ? "einen Knoten" : `${z.n - 1} Knoten`}: Dort ist die Wahrscheinlichkeit, das Elektron zu finden, null.`} /></p>
      </section>

      <section className="sp-karte" aria-labelledby="pt-zahlen">
        <h3 id="pt-zahlen">Zahlen</h3>
        <ul className="sp-werte">
          <li><RichText text={`Breite: $L = ${tex(L * 1e9, 2)}\\,\\mathsf{nm}$`} /></li>
          {Array.from({ length: Math.min(nZahl, 5) }, (_, i) => i + 1).map((n) => <li key={n}><RichText text={`$E_{${n}} = ${eText(energieEv(n, L)).replace(",", "{,}")}\\,\\mathsf{eV}$`} /></li>)}
        </ul>
        {lam !== null ? (
          <p role="status" aria-live="polite">
            <RichText text={`Übergang ${z.von} nach ${z.nach}: $\\Delta E = ${tex(photonEnergie(z.von, z.nach, L) / E_LADUNG, 3)}\\,\\mathsf{eV}$, ${emission(z) ? "Photon wird ausgesendet" : "Photon wird aufgenommen"} mit $\\lambda = \\frac{h \\cdot c}{\\Delta E} = ${tex(lam * 1e9, 1)}\\,\\mathsf{nm}$.`} />
          </p>
        ) : <p>Kein Übergang: Anfangs- und Endniveau sind gleich.</p>}
        {!kette && <p className="sp-hinweis"><RichText text={`Die Breite lässt sich von $${tex(K.lMin * 1e9, 1)}\\,\\mathsf{nm}$ bis $${tex(K.lMax * 1e9, 1)}\\,\\mathsf{nm}$ einstellen. Ein schmalerer Topf hat weiter auseinanderliegende Niveaus, das Photon hat mehr Energie und eine kleinere Wellenlänge.`} /></p>}
        {kette && <Kette z={z} />}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------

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
  const lit = literaturLambda(z.Z);
  const bindungen = 2 * z.Z + 1;
  const B = 460, H = 112, dx = Math.min(30, 420 / (bindungen + 1));
  const x = (i: number) => 20 + i * dx;
  const y = (i: number) => (i % 2 === 0 ? 70 : 38);
  return (
    <div>
      <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Kette aus Atomen mit ${2 * z.Z} π-Elektronen`}>
        {Array.from({ length: bindungen }, (_, b) => {
          const dopp = b % 2 === 1;
          return (
            <g key={b}>
              <line x1={x(b)} y1={y(b)} x2={x(b + 1)} y2={y(b + 1)} stroke="var(--ink)" strokeWidth={dopp ? 2.5 : 3.5} />
              {dopp && <line x1={x(b) + 4} y1={y(b) + (y(b) < y(b + 1) ? 5 : -5)} x2={x(b + 1) + 4} y2={y(b + 1) + (y(b) < y(b + 1) ? 5 : -5)} stroke="var(--ink)" strokeWidth={2.5} />}
            </g>
          );
        })}
        {Array.from({ length: bindungen + 1 }, (_, i) => <circle key={i} cx={x(i)} cy={y(i)} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />)}
        <text x={20} y={104} className="t19">Kette mit {2 * z.Z} π-Elektronen, Länge {de((2 * z.Z + 1) * K.bindung * 1e9, 2)} nm</text>
      </svg>
      <p className="sp-hinweis">Jeder Kreis ist ein Atom der Kette. Zwei Striche zwischen den Atomen bedeuten eine Doppelbindung mit zwei <RichText text={"$\\pi$"} />-Elektronen.</p>
      <div className="pt-stoff">
        <span className="pt-probe" style={{ background: farbe ? rgb(farbe) : "var(--surface)" }} aria-hidden="true" />
        <p className="pt-stofftext">{farbe ? <>Im Modell ist die Lösung farbig. Sie nimmt Licht der Wellenlänge <strong>{de(lam * 1e9, 0)} nm</strong> auf, du siehst die Ergänzungsfarbe.</> : <>Im Modell ist die Lösung farblos. Sie nimmt Licht der Wellenlänge <strong>{de(lam * 1e9, 0)} nm</strong> auf, das ist {bereich(lam) === "uv" ? "ultraviolett" : "infrarot"}.</>}</p>
      </div>
      <p className="sp-hinweis"><RichText text={lit === null ? "Das Kuhn-Modell ist eine grobe Näherung und passt nur zu Cyanin-Farbstoffen. Für diese Kettenlänge gibt es hier keinen Vergleichswert." : `Das Kuhn-Modell ist nur eine Näherung für Cyanin-Farbstoffe. Gemessen wurden bei dieser Kettenlänge etwa $${lit}\\,\\mathsf{nm}$, das Modell liefert $${tex(lam * 1e9, 0)}\\,\\mathsf{nm}$ (${Math.round((Math.abs(lam * 1e9 - lit) / lit) * 100)} Prozent ${lam * 1e9 > lit ? "zu hoch" : "zu niedrig"}).`} /></p>
    </div>
  );
}
