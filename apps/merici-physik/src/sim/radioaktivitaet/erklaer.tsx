// Bilder und kleine Widgets der Erklär-Level zur Radioaktivität (SVG, eigener Zustand, ohne three.js).
import { useState, type ReactNode } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { zufallszahl } from "../kern/zufall";

const ALPHA = "#d97706", BETA = "#2563eb", GAMMA = "#7c3aed";
const de = (v: number, s = 0) => v.toFixed(s).replace(".", ",");

function Bild({ b, h, label, children }: { b: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${b} ${h}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: b * 1.4, height: "auto", display: "block", margin: "0 auto", fill: "currentColor", fontSize: 16 }}>
      {children}
    </svg>
  );
}

export function ZaehlrohrBild() {
  return (
    <Bild b={520} h={250} label="Schaltung eines Geiger-Müller-Zählrohrs: Ein Metallrohr mit Draht in der Mitte liegt an einer Spannungsquelle. Ein Teilchen tritt durch das Fenster ein und erzeugt Elektronen, die zum Draht wandern. Ein Widerstand im Stromkreis führt zum Zählgerät.">
      <rect x={90} y={40} width={250} height={90} rx={6} fill="none" stroke="currentColor" strokeWidth={3} />
      <line x1={90} y1={52} x2={90} y2={118} stroke="#60a5fa" strokeWidth={6} />
      <line x1={110} y1={85} x2={340} y2={85} stroke="currentColor" strokeWidth={2.5} />
      <line x1={20} y1={66} x2={300} y2={66} stroke={BETA} strokeWidth={3} strokeDasharray="8 5" />
      <path d="M312 66l-13 -6v12z" fill={BETA} />
      <text x={20} y={56}>Teilchen</text>
      {[140, 185, 230, 275].map((x) => (
        <g key={x}><circle cx={x} cy={66} r={5} fill={BETA} /><line x1={x} y1={70} x2={x} y2={77} stroke={BETA} strokeWidth={1.8} /><path d={`M${x} 83l-4 -7h8z`} fill={BETA} /></g>
      ))}
      <text x={215} y={28} textAnchor="middle">Rohr (Minuspol), Draht (Pluspol)</text>
      <g stroke="currentColor" strokeWidth={1.8} fill="none">
        <path d="M340 85H390V140M390 180V210H253M237 210H215V130" />
        <rect x={383} y={140} width={14} height={40} />
        <path d="M390 115H410" />
      </g>
      <line x1={253} y1={198} x2={253} y2={222} stroke="currentColor" strokeWidth={2} />
      <line x1={237} y1={204} x2={237} y2={216} stroke="currentColor" strokeWidth={5} />
      <text x={262} y={198}>+</text><text x={228} y={199} textAnchor="middle">−</text>
      <text x={245} y={244} textAnchor="middle">Hochspannung</text>
      <text x={404} y={165}>Widerstand</text>
      <text x={414} y={112}>zum Zählgerät</text>
    </Bild>
  );
}

export function DurchdringungBild() {
  const zeile = (y: number, farbe: string, name: string, ende: number) => (
    <g>
      <text x={8} y={y + 6}>{name}</text>
      <line x1={60} y1={y} x2={ende} y2={y} stroke={farbe} strokeWidth={5} />
      <path d={`M${ende + 8} ${y}l-12 -7v14z`} fill={farbe} />
    </g>
  );
  return (
    <Bild b={440} h={200} label="Durchdringung: α-Strahlung bleibt im Papier stecken, β-Strahlung im Aluminium, γ-Strahlung wird auch durch dickes Blei nur geschwächt.">
      <rect x={130} y={30} width={6} height={140} fill="#e5e7eb" stroke="currentColor" />
      <rect x={220} y={30} width={26} height={140} fill="#9ca3af" />
      <rect x={325} y={30} width={50} height={140} fill="#4b5563" />
      <text x={133} y={190} textAnchor="middle">Papier</text>
      <text x={233} y={190} textAnchor="middle">Aluminium</text>
      <text x={350} y={190} textAnchor="middle">Blei</text>
      {zeile(55, ALPHA, "α", 122)}
      {zeile(100, BETA, "β", 224)}
      {zeile(145, GAMMA, "γ", 410)}
      <line x1={376} y1={145} x2={410} y2={145} stroke="var(--surface)" strokeWidth={3} />
      <line x1={376} y1={145} x2={410} y2={145} stroke={GAMMA} strokeWidth={2} />
    </Bild>
  );
}

/** Würfelmodell: Jeder Würfel ist ein Kern, bei „6“ zerfällt er. Je Wurf zerfällt im Mittel ein Sechstel */
export function WuerfelWidget() {
  const [wuerfe, setWuerfe] = useState(0);
  const [lauf, setLauf] = useState(1);
  const N = 100, verlauf = [N];
  const lebt = Array.from({ length: N }, () => true);
  for (let w = 1; w <= wuerfe; w++) {
    let n = 0;
    lebt.forEach((l, i) => { if (l && zufallszahl(lauf + w * 17, i) < 1 / 6) lebt[i] = false; if (lebt[i]) n++; });
    verlauf.push(n);
  }
  const rest = verlauf[verlauf.length - 1]!;
  const px = (w: number) => 40 + w * 19, py = (n: number) => 160 - n * 1.25;
  return (
    <div>
      <p style={{ textAlign: "center" }}>100 Würfel stehen für 100 Kerne. Wer eine Sechs würfelt, ist zerfallen und wird weggelegt.</p>
      <Bild b={440} h={200} label={`Würfelmodell: Nach ${wuerfe} Würfen sind noch ${rest} von 100 Würfeln übrig.`}>
        <line x1={40} y1={160} x2={430} y2={160} stroke="currentColor" /><line x1={40} y1={160} x2={40} y2={15} stroke="currentColor" />
        <text x={430} y={196} textAnchor="end">Würfe</text>
        {Array.from({ length: 11 }, (_, i) => <text key={i} x={px(2 * i)} y={177} textAnchor="middle">{2 * i}</text>)}
        <line x1={40} y1={py(50)} x2={430} y2={py(50)} stroke="currentColor" opacity={0.2} /><text x={44} y={14}>übrige Würfel</text>
        {[0, 50, 100].map((n) => <text key={n} x={34} y={py(n) + 5} textAnchor="end">{n}</text>)}
        <polyline fill="none" stroke="var(--muted)" strokeDasharray="5 4" points={Array.from({ length: 21 }, (_, w) => `${px(w)},${py(N * (5 / 6) ** w)}`).join(" ")} />
        {verlauf.map((n, w) => <circle key={w} cx={px(w)} cy={py(n)} r={4.5} fill={ALPHA} />)}
      </Bild>
      <p style={{ textAlign: "center" }}>Würfe: {wuerfe}, übrig: {rest}. Gestrichelt: die Erwartung.</p>
      <p style={{ textAlign: "center" }}>Würfle und lies ab: Nach wie vielen Würfen ist etwa die Hälfte übrig?</p>
      <div className="sp-knoepfe" style={{ justifyContent: "center" }}>
        <button type="button" className="sp-knopf" disabled={wuerfe >= 20} onClick={() => setWuerfe(wuerfe + 1)}>Einmal würfeln</button>
        <button type="button" className="sp-knopf" onClick={() => { setWuerfe(0); setLauf(lauf + 1); }}>Neu beginnen</button>
      </div>
    </div>
  );
}

const NUKLIDE = [
  { id: "U238", name: "U-238", Z: 92, N: 146, art: "α", t: "4,5 Milliarden Jahre", farbe: ALPHA },
  { id: "Th234", name: "Th-234", Z: 90, N: 144, art: "β⁻", t: "24 Tage", farbe: BETA },
  { id: "Pa234m", name: "Pa-234m", Z: 91, N: 143, art: "β⁻", t: "1,2 min", farbe: BETA },
  { id: "U234", name: "U-234", Z: 92, N: 142, art: "α", t: "246 000 Jahre", farbe: ALPHA },
];
export function NuklidWidget() {
  const [wahl, setWahl] = useState(0);
  const n = NUKLIDE[wahl]!;
  const x = (N: number) => 34 + (N - 142) * 82, y = (Z: number) => 146 - (Z - 90) * 58;
  const pfeil = (d: string) => <path d={d} fill="none" stroke="currentColor" strokeWidth={2} markerEnd="url(#ra-nk)" />;
  return (
    <div>
      <Bild b={440} h={215} label="Ausschnitt der Nuklidkarte mit der Zerfallsreihe: Uran-238 zerfällt durch α zu Thorium-234, dieses durch β⁻ zu Protactinium-234m und weiter durch β⁻ zu Uran-234.">
        <defs><marker id="ra-nk" markerWidth={8} markerHeight={8} refX={7} refY={4} orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L8 4L0 8z" fill="currentColor" /></marker></defs>
        {NUKLIDE.map((k, i) => (
          <g key={k.id}>
            <rect x={x(k.N)} y={y(k.Z)} width={66} height={42} rx={5} fill={k.farbe} opacity={i === wahl ? 1 : 0.55} stroke="currentColor" strokeWidth={i === wahl ? 3 : 1} />
            <text x={x(k.N) + 33} y={y(k.Z) + 18} textAnchor="middle" fill="#fff" fontWeight={700} fontSize={14}>{k.name}</text>
            <text x={x(k.N) + 33} y={y(k.Z) + 35} textAnchor="middle" fill="#fff">{k.art}</text>
          </g>
        ))}
        {pfeil(`M${x(146) + 20} ${y(92) + 44}Q${x(146)} ${y(90) + 20} ${x(144) + 66} ${y(90) + 22}`)}
        {pfeil(`M${x(144) + 6} ${y(90) - 2}L${x(143) + 48} ${y(91) + 46}`)}
        {pfeil(`M${x(143) + 6} ${y(91) - 2}L${x(142) + 48} ${y(92) + 46}`)}
        <text x={2} y={14}>Z</text><text x={438} y={190} textAnchor="end">N →</text>
        {[90, 91, 92].map((Z) => <text key={Z} x={2} y={y(Z) + 26}>{Z}</text>)}
        {[142, 143, 144, 145, 146].map((N) => <text key={N} x={x(N) + 31} y={208} textAnchor="middle">{N}</text>)}
      </Bild>
      <div className="sp-knoepfe" style={{ justifyContent: "center" }} role="group" aria-label="Nuklid wählen">
        {NUKLIDE.map((k, i) => <button key={k.id} type="button" className={"sp-knopf" + (i === wahl ? " gewaehlt" : "")} aria-pressed={i === wahl} onClick={() => setWahl(i)}>{k.name}</button>)}
      </div>
      <p style={{ textAlign: "center" }} aria-live="polite">{n.name}: {n.Z} Protonen, {n.N} Neutronen, Zerfall {n.art}, Halbwertszeit {n.t}.</p>
    </div>
  );
}

const SPEKTREN = [
  { name: "Cs-137", linien: [{ E: 0.662, h: 90 }], stufen: [{ E: 0.662, t: "Ba-137m" }, { E: 0, t: "Ba-137" }] },
  { name: "Co-60", linien: [{ E: 1.173, h: 80 }, { E: 1.332, h: 72 }], stufen: [{ E: 2.505, t: "Ni-60*" }, { E: 1.332, t: "Ni-60*" }, { E: 0, t: "Ni-60" }] },
];
/** γ-Spektrum (vereinfacht) neben dem Niveauschema des Tochterkerns */
export function DetektorWidget() {
  const [i, setI] = useState(0);
  const s = SPEKTREN[i]!;
  const sx = (E: number) => 30 + E * 135, sy = (E: number) => 160 - E * 52;
  return (
    <div>
      <Bild b={460} h={200} label={`γ-Spektrum von ${s.name}: ${s.linien.length} scharfe Linien, daneben die Energiestufen des Tochterkerns.`}>
        <line x1={30} y1={160} x2={240} y2={160} stroke="currentColor" />
        <line x1={30} y1={160} x2={30} y2={25} stroke="currentColor" />
        <text x={34} y={20}>Häufigkeit</text><text x={240} y={196} textAnchor="end">Energie in MeV</text>
        {[0.5, 1, 1.5].map((E) => <text key={E} x={sx(E)} y={176} textAnchor="middle">{de(E, 1)}</text>)}
        <path d={`M30 138 Q60 120 ${sx(s.linien[0]!.E * 0.7)} 134 L${sx(s.linien[0]!.E * 0.82)} 156 L${sx(s.linien[0]!.E * 0.9)} 158`} fill="none" stroke="var(--muted)" />
        {s.linien.map((l) => <path key={l.E} d={`M${sx(l.E) - 5} 160 Q${sx(l.E)} ${160 - l.h * 2.6} ${sx(l.E) + 5} 160`} fill={GAMMA} />)}
        {s.stufen.map((k) => (
          <g key={k.E}>
            <line x1={275} y1={sy(k.E)} x2={365} y2={sy(k.E)} stroke="currentColor" strokeWidth={2.5} />
            <text x={372} y={sy(k.E) + 5}>{k.t}</text>
          </g>
        ))}
        {s.stufen.slice(0, -1).map((k, n) => (
          <g key={k.E} stroke={GAMMA} fill={GAMMA}>
            <line x1={300 + n * 25} y1={sy(k.E)} x2={300 + n * 25} y2={sy(s.stufen[n + 1]!.E) - 6} strokeWidth={2.5} />
            <path d={`M${300 + n * 25} ${sy(s.stufen[n + 1]!.E)}l-6 -10h12z`} stroke="none" />
          </g>
        ))}
      </Bild>
      <div className="sp-knoepfe" style={{ justifyContent: "center" }} role="group" aria-label="Nuklid wählen">
        {SPEKTREN.map((k, n) => <button key={k.name} type="button" className={"sp-knopf" + (n === i ? " gewaehlt" : "")} aria-pressed={n === i} onClick={() => setI(n)}>{k.name}</button>)}
      </div>
      <p style={{ textAlign: "center" }}>Jeder Sprung im Niveauschema (rechts) gehört zu einer Linie im Spektrum (links).</p>
    </div>
  );
}

/** Differenzenverfahren gegen e-Funktion: je kleiner der Zeitschritt, desto besser */
export function ExpWidget() {
  const [dt, setDt] = useState(20);
  const T = 70, lambda = Math.LN2 / T, ende = 210;
  const schritte: [number, number][] = [[0, 100]];
  for (let t = 0, n = 100; t < ende; t += dt) { n = n - lambda * n * dt; schritte.push([t + dt, n]); }
  const px = (t: number) => 40 + (t / ende) * 370, py = (n: number) => 150 - n * 1.2;
  const nVgl = Math.round(70 / dt), tVgl = nVgl * dt;
  const proz = (v: number) => de(v, 1).replace(",", "{,}");
  return (
    <div>
      <Bild b={440} h={196} label="Vergleich: schrittweise berechneter Zerfall und die e-Funktion. Bei kleinen Zeitschritten liegen beide fast übereinander.">
        <line x1={40} y1={150} x2={420} y2={150} stroke="currentColor" /><line x1={40} y1={150} x2={40} y2={15} stroke="currentColor" />
        <text x={420} y={190} textAnchor="end">Zeit in s</text><text x={44} y={14}>N in %</text>
        {[0, 70, 140, 210].map((t) => <text key={t} x={px(t)} y={166} textAnchor="middle">{t}</text>)}
        {[50, 100].map((n) => <text key={n} x={34} y={py(n) + 5} textAnchor="end">{n}</text>)}
        <polyline fill="none" stroke="currentColor" strokeWidth={2} points={Array.from({ length: 71 }, (_, i) => `${px(i * 3)},${py(100 * Math.exp(-lambda * i * 3))}`).join(" ")} />
        <polyline fill="none" stroke={ALPHA} strokeWidth={2.5} points={schritte.filter((s) => s[0] <= ende + 0.1).map(([t, n]) => `${px(t)},${py(n)}`).join(" ")} />
      </Bild>
      <ErklaerRegler label="Zeitschritt $\Delta t$" wert={dt} text={`${dt} s`} min={2} max={35} schritt={1} onChange={setDt} />
      <p style={{ textAlign: "center" }}><RichText text={`Nach $${tVgl}\\,\\mathsf{s}$: schrittweise $${proz(100 * (1 - lambda * dt) ** nVgl)}\\,\\%$, e-Funktion $${proz(100 * Math.exp(-lambda * tVgl))}\\,\\%$.`} /></p>
    </div>
  );
}

export function HalbleiterBild() {
  return (
    <Bild b={460} h={220} label="Halbleiterdetektor: eine Diode in Sperrrichtung. In der Sperrschicht erzeugt ein α-Teilchen Elektron-Loch-Paare. Die Spannung zieht die Elektronen zum Pluspol und die Löcher zum Minuspol, ein Messgerät im Stromkreis zählt den Stromstoß.">
      <rect x={100} y={30} width={60} height={110} fill="none" stroke="currentColor" strokeWidth={2} />
      <rect x={160} y={30} width={150} height={110} fill={BETA} opacity={0.12} stroke="currentColor" />
      <rect x={310} y={30} width={60} height={110} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={130} y={22} textAnchor="middle">p</text><text x={340} y={22} textAnchor="middle">n</text>
      <text x={235} y={22} textAnchor="middle">Sperrschicht</text>
      <line x1={14} y1={85} x2={215} y2={85} stroke={ALPHA} strokeWidth={4} /><path d="M226 85l-13 -7v14z" fill={ALPHA} />
      <text x={14} y={76}>α-Teilchen</text>
      {[180, 206, 232].map((x) => (
        <g key={x}>
          <circle cx={x} cy={62} r={8} fill="none" stroke="currentColor" /><text x={x} y={67} textAnchor="middle">+</text>
          <circle cx={x + 8} cy={112} r={8} fill={BETA} /><text x={x + 8} y={117} textAnchor="middle" fill="#fff">−</text>
        </g>
      ))}
      <path d="M170 62h-20M149 62l8 -5v10z M262 112h30M300 112l-9 -5v10z" stroke="currentColor" fill="currentColor" />
      <g stroke="currentColor" strokeWidth={1.8} fill="none">
        <path d="M100 120H70V180H190M206 180H300M356 180H400V120H370" />
        <circle cx={328} cy={180} r={28} />
      </g>
      <line x1={190} y1={173} x2={190} y2={187} stroke="currentColor" strokeWidth={5} />
      <line x1={206} y1={165} x2={206} y2={195} stroke="currentColor" strokeWidth={2} />
      <text x={176} y={206}>−</text><text x={212} y={206}>+</text>
      <text x={328} y={186} textAnchor="middle">Puls</text>
    </Bild>
  );
}

export function BraggBild() {
  const kurve = "M50 130 C120 128 200 122 250 112 C290 102 310 70 325 40 C335 25 345 45 352 90 C356 120 362 150 375 158";
  return (
    <Bild b={440} h={200} label="Bragg-Kurve: Die Ionisation je Wegstück steigt mit der Eindringtiefe zuerst langsam, erreicht kurz vor dem Ende der Bahn ein hohes Maximum und fällt dann steil auf null.">
      <line x1={50} y1={160} x2={420} y2={160} stroke="currentColor" /><line x1={50} y1={160} x2={50} y2={18} stroke="currentColor" />
      <path d={kurve} fill="none" stroke={ALPHA} strokeWidth={3} />
      <text x={56} y={18}>Ionisation je Wegstück</text>
      <text x={420} y={184} textAnchor="end">Eindringtiefe</text>
      <text x={316} y={34} textAnchor="end">Maximum</text>
      <text x={382} y={146}>Ende</text>
    </Bild>
  );
}

/** Mutter und Tochter, Schritt für Schritt: Anteil λ·Δt der Mutter je Schritt, `lt` derselbe Anteil für die Tochter */
function mutterTochter(lt: number, schritte = 12): [number, number][] {
  const l: [number, number][] = [[1000, 0]];
  for (let i = 0; i < schritte; i++) {
    const [m, t] = l[i]!;
    l.push([m * 0.8, t + 0.2 * m - lt * t]);
  }
  return l;
}
/** „Messpunkte“ der Tochter: Modell mit λ_T·Δt = 0,5 und kleiner Streuung */
const TOCHTER_MESS = mutterTochter(0.5).map(([, t], i) => (i ? Math.round(t * (1 + (zufallszahl(31, i) - 0.5) * 0.08)) : 0));

/** Differenzenverfahren selbst: zwei Zeilen ausrechnen, dann λ der Tochter an Messpunkte anpassen */
export function TochterBild() {
  const [ein, setEin] = useState(["", "", "", ""]);
  const [lt, setLt] = useState(0.3);
  const soll = [640, 300, 512, 338];
  const ok = ein.map((e, i) => e.trim() !== "" && Math.abs(Number(e.replace(",", ".")) - soll[i]!) <= 1);
  const fertig = ok.every(Boolean);
  const verlauf = mutterTochter(lt);
  const px = (i: number) => 50 + i * 30, py = (n: number) => 160 - n * 0.135;
  const zelle = (i: number, name: string) => (
    <td>
      <input inputMode="decimal" aria-label={name} value={ein[i]} onChange={(e) => setEin(ein.map((w, j) => (j === i ? e.target.value : w)))} style={{ width: "5.5em", fontSize: 18, padding: 4 }} />
      <span aria-live="polite">{ein[i] === "" ? "" : ok[i] ? " ✓" : " ✗"}</span>
    </td>
  );
  return (
    <div>
      <p style={{ textAlign: "center" }}><RichText text="Je Schritt zerfällt der Anteil $0{,}2$ der Mutter und der Anteil $0{,}3$ der Tochter." /></p>
      <table style={{ margin: "0 auto", textAlign: "center", borderSpacing: "14px 4px", borderCollapse: "separate" }}>
        <thead><tr><th>Schritt</th><th>Mutter</th><th>Tochter</th></tr></thead>
        <tbody>
          <tr><td>0</td><td>1000</td><td>0</td></tr>
          <tr><td>1</td><td>800</td><td>200</td></tr>
          <tr><td>2</td>{zelle(0, "Mutter nach Schritt 2")}{zelle(1, "Tochter nach Schritt 2")}</tr>
          <tr><td>3</td>{zelle(2, "Mutter nach Schritt 3")}{zelle(3, "Tochter nach Schritt 3")}</tr>
        </tbody>
      </table>
      {!fertig && <p style={{ textAlign: "center" }}>Fülle die vier Felder aus, auf ganze Zahlen gerundet.</p>}
      {fertig && (
        <>
          <p style={{ textAlign: "center" }}>Richtig. So rechnet das Programm weiter. Die Punkte sind Messwerte der Tochter: Stelle ihren Anteil so ein, dass die Kurve passt.</p>
          <Bild b={440} h={200} label={`Modell mit dem Anteil ${de(lt, 2)} für die Tochter und Messpunkte der Tochter über zwölf Zeitschritte.`}>
            <line x1={50} y1={160} x2={420} y2={160} stroke="currentColor" /><line x1={50} y1={160} x2={50} y2={18} stroke="currentColor" />
            {[0, 500, 1000].map((n) => <text key={n} x={44} y={py(n) + 5} textAnchor="end">{n}</text>)}
            {[0, 4, 8, 12].map((i) => <text key={i} x={px(i)} y={178} textAnchor="middle">{i}</text>)}
            <polyline points={verlauf.map(([m], i) => `${px(i)},${py(m)}`).join(" ")} fill="none" stroke={ALPHA} strokeWidth={2} />
            <polyline points={verlauf.map(([, t], i) => `${px(i)},${py(t)}`).join(" ")} fill="none" stroke={BETA} strokeWidth={3} strokeDasharray="8 4" />
            {TOCHTER_MESS.map((n, i) => <circle key={i} cx={px(i)} cy={py(n)} r={4.5} fill="currentColor" />)}
            <text x={80} y={44}>Mutter</text>
            <text x={430} y={196} textAnchor="end">Zeitschritte</text>
          </Bild>
          <ErklaerRegler label="Anteil der Tochter $\lambda_{T} \cdot \Delta t$" wert={lt} text={de(lt, 2)} min={0.1} max={0.8} schritt={0.05} onChange={(v) => setLt(Math.round(v * 100) / 100)} />
          <p style={{ textAlign: "center" }} aria-live="polite">{Math.abs(lt - 0.5) < 0.01 ? "Die gestrichelte Kurve läuft durch die Messpunkte." : lt < 0.5 ? "Die Kurve liegt noch über den Punkten." : "Die Kurve liegt unter den Punkten."}</p>
        </>
      )}
    </div>
  );
}

/** Erst schätzen, dann die Rechnung: Proton im Kern gegen Elektron im Atom */
export function KernTopfWidget() {
  const [wahl, setWahl] = useState<number | null>(null);
  const optionen = ["etwa gleich groß", "etwa 1000-mal so groß", "etwa 200 000-mal so groß"];
  return (
    <div style={{ textAlign: "center" }}>
      <p><RichText text="Schätze zuerst: Ein Proton im Kern ($L = 10^{-14}\,\mathsf{m}$) und ein Elektron im Atom ($L = 2 \cdot 10^{-10}\,\mathsf{m}$). Wie groß ist $E_{1}$ des Protons im Vergleich?" /></p>
      <p><RichText text="Das Proton ist rund $1800$-mal so schwer wie das Elektron." /></p>
      <div className="sp-knoepfe" style={{ justifyContent: "center" }} role="group" aria-label="Schätzung">
        {optionen.map((o, i) => <button key={o} type="button" className={"sp-knopf" + (wahl === i ? " gewaehlt" : "")} aria-pressed={wahl === i} onClick={() => setWahl(i)}>{o}</button>)}
      </div>
      {wahl !== null && (
        <div aria-live="polite">
          <p>{wahl === 2 ? "Gut geschätzt." : "Rechne beide Einflüsse zusammen: Die Masse verkleinert die Energie, die Enge vergrößert sie noch viel stärker."}</p>
          <p><RichText text="Proton im Kern: $E_{1} \approx 3{,}3 \cdot 10^{-13}\,\mathsf{J} \approx 2\,\mathsf{MeV}$" /></p>
          <p><RichText text="Elektron im Atom: $E_{1} \approx 1{,}5 \cdot 10^{-18}\,\mathsf{J} \approx 9\,\mathsf{eV}$" /></p>
        </div>
      )}
    </div>
  );
}
