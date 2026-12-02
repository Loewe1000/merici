// Hauptfläche des Gitterspektrometers (2D, ohne 3D-Bühne): Aufbau von oben mit Teilkreis, Blick durch das Fernrohr (Fadenkreuz, Linien mit Ordnung),
// Termschema der Atome (Übergang antippen zeigt die Linie) mit Übersichtsspektrum. Rechnet nur mit physik.ts.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { spektralRgb } from "../kern/welle";
import type { PanelProps } from "../ui/panelTyp";
import { K, ORDNUNGEN, alpha, energieEv, kontinuumHell, lampeVon, niveau, normalisiere, sichtLinien, teilkreisHinweis, winkelAblesen, type Lampe, type SpektroZustand } from "./physik";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const tex = (v: number, stellen: number) => de(v, stellen).replace(",", "{,}");
const RAD = Math.PI / 180;
const rgb = (nm: number, hell = 1): string => { const c = spektralRgb(nm * 1e-9); return `rgb(${Math.round(c[0] * 255 * hell)}, ${Math.round(c[1] * 255 * hell)}, ${Math.round(c[2] * 255 * hell)})`; };
const farbName = (nm: number): string => (nm < 380 ? "ultraviolett" : nm < 450 ? "violett" : nm < 495 ? "blau" : nm < 520 ? "türkis" : nm < 565 ? "grün" : nm < 590 ? "gelb" : nm < 625 ? "orange" : nm <= 780 ? "rot" : "infrarot");

export default function SpektrometerPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  const lampe = lampeVon(z);
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const uebergaenge = lampe.linien.filter((l) => l.von && l.nach);
  const wahl = uebergaenge.find((l) => `${l.von}-${l.nach}` === gewaehlt) ?? null;

  return (
    <div className="sim-panel s17">
      {/* Der Blick durch das Fernrohr steht zuerst: Auf dem Hochformat (unter 900 px) steht nur die erste Karte vor den Reglern, so liegt er möglichst nah an grobem Trieb und Feintrieb */}
      <section className="sp-karte" aria-labelledby="sp-fernrohr">
        <h3 id="sp-fernrohr">Blick durch das Fernrohr</h3>
        <p className="sp-hinweis" style={{ marginTop: 0 }}>Die Zahl über einer Linie ist ihre Ordnung <span className="kursiv">k</span>. Das Gesichtsfeld zeigt etwa 2° Breite. Führe eine Linie mit dem Feintrieb ans Fadenkreuz und lies den Winkel ab.</p>
        {/* Platz bleibt reserviert (zwei Zeilen), damit die Regler nicht springen, wenn der Hinweis erscheint */}
        <p className="sp-hinweis" role="status" style={{ minHeight: "3em" }}>{teilkreisHinweis(z)}</p>
        <div className="sp-kasten" aria-label="Skalenwerte">
          <div><b>{z.ablesefehler ? "Winkel am Teilkreis (abgelesen, ±0,02°)" : "Winkel am Teilkreis"}</b><RichText text={`$\\alpha = ${tex(winkelAblesen(z), 2)}^{\\circ}$`} /></div>
          <div><b>Gitter</b><RichText text={`$g = ${tex(1e3 / z.gitter, 3)}\\,\\mathsf{\\mu m}$`} /></div>
        </div>
        <Fernrohr z={z} />
      </section>

      <section className="sp-karte" aria-labelledby="sp-aufbau">
        <h3 id="sp-aufbau">Aufbau von oben</h3>
        <Aufbau z={z} />
      </section>

      <section className="sp-karte sp-breit" aria-labelledby="sp-term">
        <h3 id="sp-term">{lampe.niveaus.length ? `Termschema ${lampe.name}` : "Termschema"}</h3>
        {lampe.niveaus.length > 0 ? (
          <>
            <Termschema lampe={lampe} gewaehlt={gewaehlt} onWahl={setGewaehlt} />
            <div className="sp-knoepfe" role="group" aria-label="Übergang wählen">
              {uebergaenge.map((l) => {
                const id = `${l.von}-${l.nach}`;
                const von = niveau(lampe, l.von!), nach = niveau(lampe, l.nach!);
                return <button key={id} type="button" className={"sp-knopf" + (gewaehlt === id ? " gewaehlt" : "")} aria-pressed={gewaehlt === id} onClick={() => setGewaehlt(gewaehlt === id ? null : id)}>{von.name} → {nach.name}</button>;
              })}
            </div>
            <Uebersicht lampe={lampe} wahl={wahl} />
            <p className="sp-hinweis" role="status" aria-live="polite">
              {wahl
                ? <RichText text={`Übergang ${niveau(lampe, wahl.von!).name} nach ${niveau(lampe, wahl.nach!).name}: $\\Delta E = ${tex(niveau(lampe, wahl.von!).e - niveau(lampe, wahl.nach!).e, 2)}\\,\\mathsf{eV}$, das Photon hat die Wellenlänge $\\lambda = \\frac{h \\cdot c}{\\Delta E} = ${tex(wahl.nm, 1)}\\,\\mathsf{nm}$ (${farbName(wahl.nm)}).`} />
                : "Das Termschema zeigt die Energieniveaus des Atoms; ein Pfeil ist ein Sprung des Elektrons, bei dem ein Photon ausgesendet wird. Tippe auf einen Übergang im Schema. Die zugehörige Linie leuchtet dann im Spektrum unter dem Schema auf."}
            </p>
          </>
        ) : lampe.kontinuum ? (
          <p>Eine Glühlampe hat kein Termschema: Ihr glühender Draht sendet alle Wellenlängen aus. Schalte den Natriumdampf ein und such die dunkle Linie im Spektrum.</p>
        ) : (
          <>
            <p>Für {lampe.name} zeigt die Simulation kein Termschema. Du erkennst das Gas an den Wellenlängen seiner Linien, die du mit dem Fernrohr ausmisst.</p>
            <Uebersicht lampe={lampe} wahl={null} />
          </>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Aufbau({ z }: { z: SpektroZustand }) {
  const cx = 190, cy = 190, R = 150;
  const a = alpha(z);
  const sichtbar = ORDNUNGEN.flatMap((k) => sichtLinien(z, k)).filter((l) => l.winkel <= K.winkelMax);
  const kont = lampeVon(z).kontinuum === true;
  const ende = (grad: number, r: number) => ({ x: cx + r * Math.cos(grad * RAD), y: cy - r * Math.sin(grad * RAD) });
  const teile = Array.from({ length: 7 }, (_, i) => i * 10);
  const fern = ende(a, R + 6);
  const halo = { paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 4, strokeLinejoin: "round" } as const;
  // „Fernrohr“ neben dem Arm: Der Abstand zur Armachse richtet sich nach dem Winkel (halbe Textbreite 33, halbe Höhe 10 auf die Armnormale projiziert, dazu die Armbreite),
  // so läuft der Arm nie durch das Wort. Bei kleinem Winkel unter dem Arm, sonst darüber.
  const seite = a < 12 ? -1 : 1;
  const abstand = 9 + 33 * Math.sin(a * RAD) + 11 * Math.cos(a * RAD);
  // unter dem Arm (kleiner Winkel) weiter außen, damit das α (bei kleinem Winkel unter dem Arm) frei bleibt
  const rf = (seite < 0 ? 0.76 : 0.62) * R;
  const fp = { x: cx + rf * Math.cos(a * RAD) - seite * abstand * Math.sin(a * RAD), y: cy - rf * Math.sin(a * RAD) - seite * abstand * Math.cos(a * RAD) + 5 };
  const wp = a >= 16 ? ende(a / 2, 64) : { x: cx + 58, y: cy + 20 };
  return (
    <svg className="sp-svg" viewBox="0 0 460 262" role="img" aria-label={`Aufbau von oben: Spaltlampe und Kollimator links, Strichgitter in der Mitte, Fernrohr auf dem Teilkreis bei ${de(winkelAblesen(z), 2)} Grad`}>
      <rect x={14} y={cy - 12} width={34} height={24} rx={4} fill="#c8a24a" stroke="#10151b" strokeWidth={2} />
      <text x={31} y={cy + 28} textAnchor="middle" className="t19">Lampe</text>
      <rect x={48} y={cy - 7} width={cx - 56} height={14} fill="#aeb7c2" stroke="#4b5563" strokeWidth={2} />
      <text x={(48 + cx - 8) / 2} y={cy - 32} textAnchor="middle" className="t19">Kollimator</text>
      {/* Teilkreis */}
      <path d={`M ${cx + R} ${cy} A ${R} ${R} 0 0 0 ${ende(60, R).x} ${ende(60, R).y}`} fill="none" stroke="var(--line-strong)" strokeWidth={2} />
      {teile.map((g) => { const p = ende(g, R), q = ende(g, R - 9), t = ende(g, R + 26); return <g key={g}><line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--ink)" strokeWidth={1.5} /><text x={t.x} y={t.y + 5} textAnchor="middle" className="t19">{g}°</text></g>; })}
      {/* Spektrum als Lichtfächer */}
      {!kont && sichtbar.map((l, i) => { const p = ende(l.winkel, R - 2); return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={rgb(l.nm)} strokeWidth={1.4} opacity={l.hell > 0.05 ? 0.4 + 0.5 * l.hell : 0.1} />; })}
      {kont && ORDNUNGEN.map((k) => { const sg = (k * 400e-9) / (1e-3 / z.gitter), sr = (k * 700e-9) / (1e-3 / z.gitter); if (sg >= 1 || Math.asin(sg) / RAD > K.winkelMax) return null; const gruen = ende(Math.asin(sg) / RAD, R - 2), rot = ende(Math.min(K.winkelMax, sr < 1 ? Math.asin(sr) / RAD : 90), R - 2); return <path key={k} d={`M ${cx} ${cy} L ${gruen.x} ${gruen.y} A ${R} ${R} 0 0 0 ${rot.x} ${rot.y} Z`} fill="url(#sp-regenbogen)" opacity={0.55} />; })}
      <defs>
        <linearGradient id="sp-regenbogen" x1="0" x2="1" y1="0" y2="1">
          {[400, 450, 500, 550, 600, 650, 700].map((nm, i) => <stop key={nm} offset={i / 6} stopColor={rgb(nm)} />)}
        </linearGradient>
      </defs>
      <line x1={cx} y1={cy} x2={cx + R - 4} y2={cy} stroke="var(--muted)" strokeWidth={1.2} strokeDasharray="4 4" />
      <rect x={cx - 3} y={cy - 22} width={6} height={44} fill="#9ec9ee" stroke="#4b6a88" strokeWidth={1.5} />
      <text x={cx - 8} y={cy + 40} textAnchor="end" className="t19">Gitter</text>
      {z.dampf && <g><rect x={78} y={cy - 22} width={22} height={44} rx={4} fill="#f4c542" opacity={0.55} stroke="#8a6a00" strokeWidth={1.5} /><text x={89} y={cy + 60} textAnchor="middle" className="t19">Na-Dampf</text></g>}
      {/* Fernrohr */}
      <line x1={cx} y1={cy} x2={fern.x} y2={fern.y} stroke="#10151b" strokeWidth={9} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={fern.x} y2={fern.y} stroke="#4b6a88" strokeWidth={5} strokeLinecap="round" />
            <path d={`M ${cx + 44} ${cy} A 44 44 0 0 0 ${ende(a, 44).x} ${ende(a, 44).y}`} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
      <text x={wp.x} y={wp.y + 5} textAnchor="middle" className="kursiv t19" style={halo}>α</text>
      <text x={fp.x} y={fp.y} textAnchor="middle" className="t19" style={halo}>Fernrohr</text>
    </svg>
  );
}

function Fernrohr({ z }: { z: SpektroZustand }) {
  const B = 460, H = 130, mitte = B / 2, pxProGrad = (B - 20) / (2 * K.feld);
  const a = alpha(z);
  const kont = lampeVon(z).kontinuum === true;
  const linien = ORDNUNGEN.flatMap((k) => sichtLinien(z, k)).filter((l) => Math.abs(l.winkel - a) <= K.feld + 0.15);
  // Ordnungsmarken: dicht beieinanderliegende Linien derselben Ordnung teilen sich eine Marke
  const ordnungen: { x: number; text: string }[] = [];
  for (const l of linien) {
    const x = mitte + (l.winkel - a) * pxProGrad, text = `${l.ordnung}.`;
    const vor = ordnungen[ordnungen.length - 1];
    if (vor && vor.text === text && x - vor.x < 24) vor.x = (vor.x + x) / 2; else ordnungen.push({ x, text });
  }
  const streifen: { x: number; nm: number; hell: number }[] = [];
  if (kont) for (let i = 0; i < 92; i++) {
    const w = a - K.feld + ((i + 0.5) / 92) * 2 * K.feld;
    for (const k of ORDNUNGEN) { const c = kontinuumHell(z, w, k); if (c) { streifen.push({ x: 10 + ((i + 0.5) / 92) * (B - 20), nm: c.nm, hell: c.hell }); break; } }
  }
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Gesichtsfeld des Fernrohrs bei ${de(a, 2)} Grad: ${kont ? "ein kontinuierliches Spektrum" : linien.length === 0 ? "keine Linie im Feld" : linien.length + " Linie" + (linien.length === 1 ? "" : "n") + " im Feld"}`}>
      <defs><clipPath id="sp-feld"><rect x={10} y={22} width={B - 20} height={88} rx={10} /></clipPath></defs>
      <rect x={10} y={22} width={B - 20} height={88} rx={10} fill="#05080e" />
      <g clipPath="url(#sp-feld)">
        {streifen.map((s, i) => <rect key={i} x={s.x - 3.2} y={22} width={6.4} height={88} fill={rgb(s.nm, s.hell)} />)}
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
      {ordnungen.map((o, i) => <text key={"t" + i} x={o.x} y={15} textAnchor="middle" className="kursiv t19">{o.text}</text>)}
      <line x1={mitte} y1={22} x2={mitte} y2={110} stroke="#f2f6fb" strokeWidth={1.4} />
      <line x1={10} y1={66} x2={B - 10} y2={66} stroke="#f2f6fb" strokeWidth={1.1} opacity={0.5} />
      <circle cx={mitte} cy={66} r={16} fill="none" stroke="#f2f6fb" strokeWidth={1.2} opacity={0.7} />
      <rect x={10} y={22} width={B - 20} height={88} rx={10} fill="none" stroke="#4b5563" strokeWidth={3} />
      {!kont && linien.length === 0 && <g><rect x={mitte - 135} y={24} width={270} height={28} rx={6} fill="#05080e" /><text x={mitte} y={44} textAnchor="middle" style={{ fill: "#c3cad5" }} className="t17">keine Linie im Gesichtsfeld</text></g>}
    </svg>
  );
}

function Termschema({ lampe, gewaehlt, onWahl }: { lampe: Lampe; gewaehlt: string | null; onWahl: (id: string | null) => void }) {
  const B = 460, H = 352, yO = 62, xL = 160, xR = B - 8;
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
        const farbe = sichtbar ? rgb(l.nm, 0.9) : "#7c3aed";
        return (
          <g key={id} role="button" tabIndex={0} aria-pressed={an} aria-label={`Übergang von ${o.name} nach ${u.name}, ${de(energieEv(l.nm), 2)} Elektronenvolt, ${de(l.nm, 1)} Nanometer`} style={{ cursor: "pointer" }}
            onClick={() => onWahl(an ? null : id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onWahl(an ? null : id); } }}>
            <rect x={x - 34} y={14} width={68} height={yb - 14 + 12} fill="transparent" />
            <line x1={x} y1={36} x2={x} y2={ya} stroke={farbe} strokeWidth={1.5} strokeDasharray="1 4" strokeLinecap="round" opacity={0.8} />
            <line x1={x} y1={ya} x2={x} y2={yb - 7} stroke={farbe} strokeWidth={an ? 5 : 3} strokeDasharray={sichtbar ? undefined : "5 4"} />
            <polygon points={`${x - 6},${yb - 10} ${x + 6},${yb - 10} ${x},${yb}`} fill={farbe} />
            <text x={x} y={30} textAnchor="middle" className="t17" style={{ ...halo, fontWeight: an ? 700 : 400 }}>{de(l.nm, 1)} nm</text>
            {an && <circle cx={x} cy={(ya + yb) / 2} r={11} fill="none" stroke="var(--focus)" strokeWidth={2.5} />}
          </g>
        );
      })}
      {hatUv && <text x={B - 8} y={H - 4} textAnchor="end" className="t17" style={{ fill: "var(--muted)" }}>gestrichelt: Ultraviolett, nicht sichtbar</text>}
    </svg>
  );
}

/** Übersichtsspektrum 400 bis 700 nm mit den Linien der Lampe; der gewählte Übergang ist hervorgehoben */
function Uebersicht({ lampe, wahl }: { lampe: Lampe; wahl: Lampe["linien"][number] | null }) {
  const B = 460, H = 90, x0 = 10, x1 = B - 10, n0 = 400, n1 = 720;
  const px = (nm: number) => x0 + ((nm - n0) / (n1 - n0)) * (x1 - x0);
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={wahl ? `Spektrum von 400 bis 720 Nanometer, die Linie bei ${de(wahl.nm, 1)} Nanometer ist markiert` : "Spektrum von 400 bis 720 Nanometer mit den Linien der Lampe"}>
      <defs><linearGradient id="sp-ueber" x1="0" x2="1">{[400, 450, 500, 550, 600, 650, 700, 720].map((nm) => <stop key={nm} offset={(nm - 400) / 320} stopColor={rgb(nm, 0.45)} />)}</linearGradient></defs>
      <rect x={x0} y={36} width={x1 - x0} height={30} fill="url(#sp-ueber)" stroke="#4b5563" strokeWidth={1.5} />
      {lampe.linien.filter((l) => l.nm >= n0 && l.nm <= n1).map((l, i) => <line key={i} x1={px(l.nm)} y1={36} x2={px(l.nm)} y2={66} stroke={rgb(l.nm)} strokeWidth={2.2} opacity={0.4 + 0.6 * l.hell} />)}
      {wahl && wahl.nm >= n0 && wahl.nm <= n1 && (
        <g>
          <line x1={px(wahl.nm)} y1={30} x2={px(wahl.nm)} y2={72} stroke="#fff" strokeWidth={4} /><line x1={px(wahl.nm)} y1={30} x2={px(wahl.nm)} y2={72} stroke={rgb(wahl.nm)} strokeWidth={2} />
          <text x={Math.max(34, Math.min(B - 34, px(wahl.nm)))} y={24} textAnchor="middle" className="t19">{de(wahl.nm, 1)} nm</text>
        </g>
      )}
      {[400, 500, 600, 700].map((nm) => <text key={nm} x={px(nm)} y={86} textAnchor={nm === 400 ? "start" : "middle"} className="t19">{nm}</text>)}
    </svg>
  );
}
