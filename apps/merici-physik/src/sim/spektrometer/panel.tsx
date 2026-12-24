// Anzeigen des Gitterspektrometers neben der 3D-Bühne: Blick durch das Fernrohr (Fadenkreuz, Linien mit Ordnung), Nonius am Teilkreis,
// Spektrum auf einen Blick (1. Ordnung, mit Vergleichsspektrum beim Sternlicht) und Termschema (Übergang antippen). Rechnet nur mit physik.ts.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import type { PanelProps } from "../ui/panelTyp";
import { Nonius } from "./nonius";
import "./spektrometer.css";
import { de, farbName, mischFarbe, rgb, tex } from "./farbe";
import { K, LAMPEN, ORDNUNGEN, alpha, breiteHelligkeit, dunkleLinien, energieEv, hatBreit, kontinuumHell, lampeVon, niveau, noniusWinkel, normalisiere, sichtLinien, teilkreisHinweis, winkelAblesen, type Lampe, type SpektroZustand } from "./physik";

export default function SpektrometerPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  const lampe = lampeVon(z);
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const uebergaenge = lampe.linien.filter((l) => l.von && l.nach);
  const wahl = uebergaenge.find((l) => `${l.von}-${l.nach}` === gewaehlt) ?? null;
  const ablesen = z.ablesen === 1;
  /** Karte, die zum Ablesen groß über die ganze Breite steht */
  const [gross, setGross] = useState<"nonius" | "term" | null>(null);
  const lupe = (karte: "nonius" | "term", name: string) => (
    <button type="button" className={"sp-knopf s17-lupe" + (gross === karte ? " gewaehlt" : "")} aria-pressed={gross === karte} aria-label={gross === karte ? `${name} wieder kleiner` : `${name} vergrößern`} onClick={() => setGross(gross === karte ? null : karte)}>{gross === karte ? "−" : "+"}</button>
  );

  return (
    <div className={"sim-panel s17" + (lampe.niveaus.length > 0 ? " s17-mit-term" : "") + (gross ? ` s17-gross s17-gross-${gross}` : "")}>
      <section className="sp-karte" data-flach="" aria-labelledby="sp-fernrohr">
        <h3 id="sp-fernrohr" data-kurz="Fernrohr">Blick durch das Fernrohr</h3>
        <Fernrohr z={z} />
        <p className="sp-hinweis" role="status">{teilkreisHinweis(z) || <RichText text={`$g = ${tex(1e3 / z.gitter, 3)}\\,\\mathsf{\\mu m}$${ablesen ? "" : `, $\\alpha = ${tex(winkelAblesen(z), 2)}^{\\circ}$`}`} />}</p>
      </section>

      <section className="sp-karte s17-nonius" aria-labelledby="sp-nonius">
        <h3 id="sp-nonius" data-kurz="Nonius">Nonius am Teilkreis</h3>
        <Nonius winkel={ablesen ? noniusWinkel(z) : winkelAblesen(z)} />
        {lupe("nonius", "Nonius")}
      </section>

      {lampe.niveaus.length > 0 && (
        <section className="sp-karte s17-term" aria-labelledby="sp-term">
          <h3 id="sp-term" data-kurz="Termschema">Termschema {lampe.name}</h3>
          <div className="s17-termfeld">
          <Termschema lampe={lampe} gewaehlt={gewaehlt} onWahl={setGewaehlt} zeigen={z.lambdaZeigen} />
          <div className="sp-knoepfe" role="group" aria-label="Übergang wählen">
            {uebergaenge.map((l) => {
              const id = `${l.von}-${l.nach}`;
              const von = niveau(lampe, l.von!), nach = niveau(lampe, l.nach!);
              return <button key={id} type="button" className={"sp-knopf" + (gewaehlt === id ? " gewaehlt" : "")} aria-pressed={gewaehlt === id} onClick={() => setGewaehlt(gewaehlt === id ? null : id)}>{von.name} → {nach.name}</button>;
            })}
          </div>
          <p className="sp-hinweis" role="status" aria-live="polite">
            {wahl
              ? <RichText text={`Übergang ${niveau(lampe, wahl.von!).name} nach ${niveau(lampe, wahl.nach!).name}: $\\Delta E = ${tex(niveau(lampe, wahl.von!).e - niveau(lampe, wahl.nach!).e, 2)}\\,\\mathsf{eV}$${z.lambdaZeigen ? `, Wellenlänge $\\lambda = \\frac{h \\cdot c}{\\Delta E} = ${tex(wahl.nm, 1)}\\,\\mathsf{nm}$ (${farbName(wahl.nm)})` : ". Die Wellenlänge berechnest du selbst"}.`} />
              : "Jeder Pfeil ist ein Sprung nach unten. Tippe auf einen."}
          </p>
          </div>
          {lupe("term", "Termschema")}
        </section>
      )}
      <section className="sp-karte s17-flach" aria-labelledby="sp-uebersicht">
        <h3 id="sp-uebersicht" data-kurz="Spektrum">Spektrum auf einen Blick</h3>
        <Ueberblick z={z} />
      </section>

    </div>
  );
}

// ---------------------------------------------------------------------------

function Fernrohr({ z }: { z: SpektroZustand }) {
  const B = 460, H = 130, mitte = B / 2, pxProGrad = (B - 20) / (2 * K.feld);
  const a = alpha(z);
  const lampe = lampeVon(z);
  const breit = hatBreit(lampe);
  const linien = ORDNUNGEN.flatMap((k) => sichtLinien(z, k)).filter((l) => Math.abs(l.winkel - a) <= K.feld + 0.15);
  const dunkel = ORDNUNGEN.flatMap((k) => dunkleLinien(z, k)).filter((l) => Math.abs(l.winkel - a) <= K.feld);
  // Ordnungsmarken: dicht beieinanderliegende Linien derselben Ordnung teilen sich eine Marke
  const ordnungen: { x: number; text: string }[] = [];
  for (const l of [...linien, ...dunkel].sort((p, q) => p.winkel - q.winkel)) {
    const x = mitte + (l.winkel - a) * pxProGrad, text = `${l.ordnung}.`;
    const vor = ordnungen[ordnungen.length - 1];
    if (vor && vor.text === text && x - vor.x < 24) vor.x = (vor.x + x) / 2; else ordnungen.push({ x, text });
  }
  const streifen: { x: number; nm: number; hell: number }[] = [];
  if (breit) for (let i = 0; i < 92; i++) {
    const w = a - K.feld + ((i + 0.5) / 92) * 2 * K.feld;
    for (const k of ORDNUNGEN) { const c = kontinuumHell(z, w, k); if (c) { if (c.hell > 0.02) streifen.push({ x: 10 + ((i + 0.5) / 92) * (B - 20), nm: c.nm, hell: c.hell }); break; } }
  }
  // 0. Ordnung: geradeaus das Bild des Spalts in der Mischfarbe, hier wird nichts getrennt
  const null0 = a <= K.feld + 0.15;
  const nichts = !breit && linien.length === 0 && !null0;
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Gesichtsfeld des Fernrohrs${z.ablesen === 1 ? "" : ` bei ${de(a, 2)} Grad`}: ${null0 ? "gerade Richtung mit 0. Ordnung, " : ""}${breit ? "breite Farbbereiche" : linien.length === 0 ? "keine Linie im Feld" : linien.length + " Linie" + (linien.length === 1 ? "" : "n") + " im Feld"}`}>
      <defs><clipPath id="sp-feld"><rect x={10} y={22} width={B - 20} height={88} rx={10} /></clipPath></defs>
      <rect x={10} y={22} width={B - 20} height={88} rx={10} fill="#05080e" />
      <g clipPath="url(#sp-feld)">
        {streifen.map((s, i) => <rect key={i} x={s.x - 3.2} y={22} width={6.4} height={88} fill={rgb(s.nm, s.hell)} />)}
        {null0 && <rect x={mitte - a * pxProGrad - 6} y={22} width={12} height={88} fill={mischFarbe(lampe.linien)} />}
        {linien.map((l, i) => {
          const x = mitte + (l.winkel - a) * pxProGrad;
          const c = rgb(l.nm);
          return (
            <g key={i}>
              <rect x={x - 4} y={22} width={8} height={88} fill={c} opacity={l.hell > 0.05 ? 0.3 * l.hell : 0} />
              <rect x={x - 1.4} y={22} width={2.8} height={88} fill={c} opacity={l.hell > 0.05 ? Math.min(1, 0.45 + l.hell) : 0.12} />
            </g>
          );
        })}
      </g>
      {null0 && <text x={mitte - a * pxProGrad} y={16} textAnchor="middle" className="t20" style={{ fontWeight: 700 }}>0.</text>}
      {ordnungen.map((o, i) => <text key={"t" + i} x={o.x} y={16} textAnchor="middle" className="t20" style={{ fontWeight: 700 }}>{o.text}</text>)}
      {/* Fadenkreuz mit dunklem Rand, damit es auch auf Gelb und Grün zu sehen ist */}
      <line x1={mitte} y1={22} x2={mitte} y2={110} stroke="#05080e" strokeWidth={4.2} />
      <circle cx={mitte} cy={66} r={16} fill="none" stroke="#05080e" strokeWidth={3.8} />
      <line x1={mitte} y1={22} x2={mitte} y2={110} stroke="#f2f6fb" strokeWidth={1.6} />
      <line x1={10} y1={66} x2={B - 10} y2={66} stroke="#f2f6fb" strokeWidth={1.1} opacity={0.5} />
      <circle cx={mitte} cy={66} r={16} fill="none" stroke="#f2f6fb" strokeWidth={1.4} />
      <polygon points={`${mitte - 8},112 ${mitte + 8},112 ${mitte},123`} fill="var(--ink)" />
      <rect x={10} y={22} width={B - 20} height={88} rx={10} fill="none" stroke="#4b5563" strokeWidth={3} />
      {nichts && <g><rect x={mitte - 135} y={24} width={270} height={28} rx={6} fill="#05080e" /><text x={mitte} y={44} textAnchor="middle" style={{ fill: "#c3cad5" }} className="t17">keine Linie im Gesichtsfeld</text></g>}
    </svg>
  );
}

/** Spektrum der 1. Ordnung von 400 bis 700 nm, wie im Handspektroskop; beim Sternlicht lässt sich ein Vergleichsspektrum darunterlegen */
function Ueberblick({ z }: { z: SpektroZustand }) {
  const lampe = lampeVon(z);
  const [vergleich, setVergleich] = useState<number | null>(null);
  const stern = lampe.dunkel !== undefined;
  const vgl = stern && vergleich !== null ? LAMPEN[vergleich]! : null;
  return (
    <>
      <Streifen lampe={lampe} dampf={z.dampf} zahlen={z.lambdaZeigen} kurve={!stern && hatBreit(lampe)} />
      {/* keine Vergleichsspektren im Messauftrag am Sternlicht: Dort entscheidet die eigene Messung */}
      {stern && z.ablesen !== 1 && (
        <>
          <div className="sp-knoepfe" role="group" aria-label="Vergleichsspektrum darunterlegen">
            {[[0, "Wasserstoff"], [1, "Helium"], [2, "Natrium"], [3, "Quecksilber"]].map(([id, name]) => (
              <button key={id} type="button" className={"sp-knopf" + (vergleich === id ? " gewaehlt" : "")} aria-pressed={vergleich === id} onClick={() => setVergleich(vergleich === id ? null : (id as number))}>{name}</button>
            ))}
          </div>
          {vgl ? <Streifen lampe={vgl} dampf={false} zahlen={z.lambdaZeigen} /> : <p className="sp-hinweis">Lege zum Vergleich das Spektrum einer Lampe darunter.</p>}
        </>
      )}
    </>
  );
}

function Streifen({ lampe, dampf, zahlen, kurve = false }: { lampe: Lampe; dampf: boolean; zahlen: boolean; kurve?: boolean }) {
  const oben = kurve ? 72 : 0;
  const B = 700, H = (zahlen ? 62 : 40) + oben, x0 = 10, x1 = B - 10, n0 = 400, n1 = 710;
  const px = (nm: number) => x0 + ((nm - n0) / (n1 - n0)) * (x1 - x0);
  const dunkel = [...(lampe.dunkel ?? []), ...(dampf && lampe.kontinuum ? [K.resonanz] : [])];
  const breit = hatBreit(lampe);
  return (
    <svg className={"sp-svg" + (kurve ? " s17-kurve" : "")} viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Spektrum von ${lampe.id === 8 ? "Röhre X" : lampe.name}: ${breit ? "breite Farbbereiche" : "einzelne Linien"}${dunkel.length ? " mit dunklen Linien" : ""}${kurve ? ". Darüber die Intensität über der Wellenlänge" : ""}`}>
      {kurve && <Kurve lampe={lampe} dampf={dampf} px={px} n0={n0} n1={n1} />}
      <g transform={`translate(0 ${oben})`}>
      <rect x={x0} y={4} width={x1 - x0} height={32} fill="#05080e" />
      {breit && Array.from({ length: 150 }, (_, i) => {
        const nm = n0 + ((i + 0.5) / 150) * (n1 - n0);
        const h = breiteHelligkeit(lampe, nm);
        return h > 0.02 ? <rect key={i} x={px(nm) - (x1 - x0) / 300} y={4} width={(x1 - x0) / 150 + 0.8} height={32} fill={rgb(nm, h)} /> : null;
      })}
      {lampe.linien.filter((l) => l.nm >= n0 && l.nm <= n1).map((l, i) => <line key={i} x1={px(l.nm)} y1={4} x2={px(l.nm)} y2={36} stroke={rgb(l.nm)} strokeWidth={2.4} opacity={0.45 + 0.55 * l.hell} />)}
      {dunkel.filter((nm) => nm >= n0 && nm <= n1).map((nm) => <line key={nm} x1={px(nm)} y1={4} x2={px(nm)} y2={36} stroke="#05080e" strokeWidth={2.4} />)}
      <rect x={x0} y={4} width={x1 - x0} height={32} fill="none" stroke="#4b5563" strokeWidth={1.5} />
      {zahlen && [400, 500, 600, 700].map((nm) => <text key={nm} x={px(nm)} y={56} textAnchor={nm === 400 ? "start" : "middle"} className="t19">{nm === 700 ? "700 nm" : nm}</text>)}
      </g>
    </svg>
  );
}

/** Intensität über der Wellenlänge (Modell): Glühlampe steigt zum Roten hin an, Leuchtstoffe als Banden, Gaslinien als schmale Spitzen */
function Kurve({ lampe, dampf, px, n0, n1 }: { lampe: Lampe; dampf: boolean; px: (nm: number) => number; n0: number; n1: number }) {
  // Glühwendel bei etwa 2700 K (Plancksches Strahlungsgesetz, auf den Wert am roten Ende bezogen)
  const planck = (nm: number) => 1 / (nm ** 5 * (Math.exp(1.4388e7 / (nm * 2700)) - 1));
  const wert = (nm: number) => {
    const breit = lampe.kontinuum ? (planck(nm) / planck(n1)) * (dampf && Math.abs(nm - K.resonanz) < 2 ? K.durchlass : 1) : (lampe.baender ?? []).reduce((s, b) => s + b.hell * Math.exp(-((nm - b.nm) ** 2) / (2 * b.sigma ** 2)), 0);
    return breit + lampe.linien.reduce((s, l) => s + l.hell * Math.exp(-((nm - l.nm) ** 2) / 8), 0);
  };
  const werte = Array.from({ length: n1 - n0 + 1 }, (_, i) => wert(n0 + i));
  // höchster Punkt knapp unter dem oberen Rand, nichts wird abgeschnitten
  const hoch = Math.max(1, ...werte);
  const punkte = werte.map((v, i) => `${px(n0 + i).toFixed(1)},${(66 - (58 * v) / hoch).toFixed(1)}`).join(" ");
  return (
    <g>
      <line x1={px(n0)} y1={66} x2={px(n1)} y2={66} stroke="var(--muted)" strokeWidth={1.2} />
      <line x1={px(n0)} y1={66} x2={px(n0)} y2={4} stroke="var(--muted)" strokeWidth={1.2} />
      <polyline points={punkte} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
      <text x={px(n0) + 8} y={20} className="kursiv t19">I(λ)</text>
    </g>
  );
}

function Termschema({ lampe, gewaehlt, onWahl, zeigen }: { lampe: Lampe; gewaehlt: string | null; onWahl: (id: string | null) => void; zeigen: boolean }) {
  const B = 460, H = 280, yO = 62, xL = 160, xR = B - 8;
  const uebergaenge = lampe.linien.filter((l) => l.von && l.nach);
  // Energieachse: nur die beteiligten Niveaus bekommen Platz; ein tieferes unbeteiligtes Niveau (Wasserstoff n = 1) sitzt hinter einem Achsenbruch ganz unten
  const beteiligt = new Set(uebergaenge.flatMap((l) => [l.von!, l.nach!]));
  const eUnten = Math.min(...lampe.niveaus.filter((n) => beteiligt.has(n.id)).map((n) => n.e));
  const eMax = Math.max(...lampe.niveaus.map((n) => n.e));
  const bruch = lampe.niveaus.some((n) => n.e < eUnten - 1e-9);
  const yBasis = bruch ? H - 66 : H - 26, yAbseits = H - 24;
  const y = (e: number) => (e < eUnten - 1e-9 ? yAbseits : yBasis - ((e - eUnten) / (eMax - eUnten)) * (yBasis - yO));
  // Beschriftungszeilen: von oben nach unten mit mindestens 18 Einheiten Abstand, Hilfslinie zur Niveaulinie
  const zeilen = [...lampe.niveaus].sort((p, q) => y(p.e) - y(q.e));
  const ly: number[] = [];
  zeilen.forEach((n, i) => { ly[i] = i === 0 ? y(n.e) : Math.max(y(n.e), ly[i - 1]! + 18); });
  for (let i = zeilen.length - 1; i >= 0; i--) ly[i] = Math.min(ly[i]!, i === zeilen.length - 1 ? H - 10 : ly[i + 1]! - 18);
  const halo = { paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 4, strokeLinejoin: "round" } as const;
  const hatUv = uebergaenge.some((l) => l.nm < K.sichtbar[0] || l.nm > K.sichtbar[1]);
  // Pfeile mit mindestens 70 Einheiten Abstand: Die Wellenlängen stehen in einer Zeile über dem Schema (je eine über ihrem Pfeil, punktierte Linie zum Pfeilanfang), so liegt kein Text auf einer Niveaulinie oder einem Pfeil
  const xi = (i: number) => (uebergaenge.length === 1 ? 300 : xL + 32 + (i * (424 - xL - 32)) / (uebergaenge.length - 1));
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Termschema von ${lampe.name} mit ${lampe.niveaus.length} Energieniveaus und ${uebergaenge.length} Übergängen`}>
      <text x={8} y={22} className="t19"><tspan className="kursiv">E</tspan> in eV</text>
      {zeilen.map((n, i) => (
        <g key={n.id}>
          <line x1={xL} y1={y(n.e)} x2={xR} y2={y(n.e)} stroke="var(--ink)" strokeWidth={2} />
          <line x1={xL - 8} y1={ly[i]! - 5} x2={xL} y2={y(n.e)} stroke="var(--muted)" strokeWidth={1} />
          <text x={8} y={ly[i]!} className="t19">{n.name}</text>
          <text x={xL - 12} y={ly[i]!} textAnchor="end" className="t17" style={{ fill: "var(--muted)" }}>{de(n.e, 2)} eV</text>
        </g>
      ))}
      {bruch && (
        <g>
          <line x1={xL + 10} y1={yBasis} x2={xL + 10} y2={yAbseits} stroke="var(--muted)" strokeWidth={1.2} strokeDasharray="3 3" />
          <path d={`M ${xL + 3} ${(yBasis + yAbseits) / 2 - 1} l 14 -6 M ${xL + 3} ${(yBasis + yAbseits) / 2 + 7} l 14 -6`} stroke="var(--ink)" strokeWidth={1.6} fill="none" />
          <text x={xL + 24} y={(yBasis + yAbseits) / 2 + 4} className="t17" style={{ fill: "var(--muted)" }}>Achse unterbrochen</text>
        </g>
      )}
      {uebergaenge.map((l, i) => {
        const id = `${l.von}-${l.nach}`;
        const o = niveau(lampe, l.von!), u = niveau(lampe, l.nach!);
        const x = xi(i), ya = y(o.e), yb = y(u.e);
        const an = gewaehlt === id;
        const sichtbar = l.nm >= K.sichtbar[0] && l.nm <= K.sichtbar[1];
        // Sind die Wellenlängen verborgen, verraten auch die Pfeile keine Farbe
        const farbe = !zeigen ? "var(--ink)" : sichtbar ? rgb(l.nm, 0.9) : "#7c3aed";
        return (
          <g key={id} role="button" tabIndex={0} aria-pressed={an} aria-label={`Übergang von ${o.name} nach ${u.name}, ${de(energieEv(l.nm), 2)} Elektronenvolt${zeigen ? `, ${de(l.nm, 1)} Nanometer` : ""}`} style={{ cursor: "pointer" }}
            onClick={() => onWahl(an ? null : id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onWahl(an ? null : id); } }}>
            <rect x={x - 34} y={14} width={68} height={yb - 14 + 12} fill="transparent" />
            <line x1={x} y1={36} x2={x} y2={ya} stroke={farbe} strokeWidth={1.5} strokeDasharray="1 4" strokeLinecap="round" opacity={0.8} />
            <line x1={x} y1={ya} x2={x} y2={yb - 7} stroke={farbe} strokeWidth={an ? 5 : 3} strokeDasharray={sichtbar ? undefined : "5 4"} />
            <polygon points={`${x - 6},${yb - 10} ${x + 6},${yb - 10} ${x},${yb}`} fill={farbe} />
            <text x={x} y={30} textAnchor="middle" className="t17" style={{ ...halo, fontWeight: an ? 700 : 400 }}>{zeigen ? `${de(l.nm, 1)} nm` : "? nm"}</text>
            {an && <circle cx={x} cy={(ya + yb) / 2} r={11} fill="none" stroke="var(--focus)" strokeWidth={2.5} />}
          </g>
        );
      })}
      {hatUv && <text x={B - 8} y={H - 4} textAnchor="end" className="t17" style={{ fill: "var(--muted)" }}>gestrichelt: Ultraviolett, nicht sichtbar</text>}
    </svg>
  );
}

