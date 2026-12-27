// Bilder in einer Kartenanordnung: Tüte, Abreißstreifen, Zahlband, Hunderterfeld, Froschteich, Pflaumenkorb, gefalteter Würfel, Eckensummen.
// Jedes zeigt, was die gelegten Karten ergeben. Zeichenfläche: 1 Einheit = eine Karte.
import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { eigenesBild } from "./ansichten";
import { anfaenge, eckensummen, falte, folgeZahl, genau, karteAuf, korbKette, passendeZahlen, zeigZahl, type KartenBild, type KartenBrett, type Stand, type versuch } from "../../content/knobel";

type Versuch = ReturnType<typeof versuch>;
export interface BildProps {
  bild: KartenBild; b: number; h: number; v: Versuch;
  /** zuletzt geprüft: n zählt hoch, daran startet der Sprung des Froschs */
  pruefung?: { n: number; status: string } | null;
  /** angetippte Ecke: Kästchen des Netzes */
  ecke?: readonly number[] | null;
  waehleEcke?: (felder: readonly number[] | null) => void;
  ort: CSSProperties;
  /** nur für neue Bilder (ansichten.tsx) */
  brett?: KartenBrett; onStand?: (stand: Stand, mit?: boolean) => void;
}

const Flaeche = ({ b, h, ort, klasse, name, children }: { b: number; h: number; ort: CSSProperties; klasse: string; name?: string; children: ReactNode }) => (
  <svg className={"knb-kbild " + klasse} viewBox={`0 0 ${b} ${h}`} style={ort} {...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true })}>{children}</svg>
);

function Tuete({ b, h, name, ort }: { b: number; h: number; name: string; ort: CSSProperties }) {
  const n = Math.round(b / 0.2), zacken = Array.from({ length: n + 1 }, (_, i) => `${((i / n) * b).toFixed(3)},${i % 2 ? 0.13 : 0.02}`).join(" L");
  return (
    <Flaeche b={b} h={h} ort={ort} klasse="kb-tuete">
      <path className="papier" d={`M${zacken} L${b},${h - 0.1} Q${b},${h} ${b - 0.1},${h} L0.1,${h} Q0,${h} 0,${h - 0.1} Z`} />
      <path className="falz" d={`M${b - 0.13},0.16 V${h - 0.03}`} />
      <text className="schrift" x={b / 2} y={0.36} fontSize={0.3}>{name}</text>
    </Flaeche>
  );
}

/** ein Streifen je Anfangsstück; mit Rest ist er am Ende eingerissen */
function Streifen({ b, h, v, plaetze, schritt = 1.06, ort }: { b: number; h: number; v: Versuch; plaetze: number[]; schritt?: number; ort: CSSProperties }) {
  const da = anfaenge(v, plaetze), reihe = h / (plaetze.length - 1), hoch = reihe - 0.12, gross = Math.min(0.42, schritt * 0.62);
  return (
    <Flaeche b={b} h={h} ort={ort} klasse="kb-streifen" name={da.map((a) => `${a.zahl} : ${a.durch} ${a.rest ? `Rest ${a.rest}` : "geht auf"}`).join(", ") || "Noch kein Anfangsstück"}>
      {plaetze.slice(1).map((_, i) => {
        const a = da[i], n = i + 2, w = n * schritt - 0.06, y = i * reihe + 0.06, x = w + 0.16;
        // Riss: gezackte Linie vor der letzten Ziffer, das Ende ist etwas abgesackt
        const riss = (n - 1) * schritt - 0.03, zick = [0, 1, 2, 3, 4].map((k) => `${(riss + (k % 2 ? 0.07 : -0.05)).toFixed(2)},${(y + (hoch * k) / 4).toFixed(2)}`), kippt = `rotate(5 ${riss} ${y}) translate(.07 .03)`;
        return (
          <g key={n} className={a ? (a.rest ? "rest" : "auf") : "leer"}>
            {!a ? <rect className="blatt" x={0.03} y={y} width={w - 0.03} height={hoch} rx={0.06} />
              : a.rest === 0 ? <rect className="blatt" x={0.03} y={y} width={w - 0.03} height={hoch} rx={0.06} />
                : <><path className="blatt" d={`M0.03,${y} L${zick.join(" L")} L0.03,${y + hoch} Z`} /><path className="blatt" transform={kippt} d={`M${w},${y} L${zick.join(" L")} L${w},${y + hoch} Z`} /></>}
            {a && [...a.zahl].map((z, k) => <g key={k} transform={a.rest && k === n - 1 ? kippt : undefined}><text className="zahl" x={k * schritt + schritt / 2 - 0.03} y={y + hoch / 2} fontSize={gross}>{z}</text></g>)}
            <text className={"links" + (a ? "" : " leise")} x={x} y={y + hoch / 2} fontSize={0.34}>: {n}</text>
            {a && <text className="links urteil" x={x + 0.56} y={y + hoch / 2} fontSize={0.34}>{a.rest ? `Rest ${a.rest}` : "geht auf"}</text>}
          </g>
        );
      })}
    </Flaeche>
  );
}

/** Bänder hinter den Ziffern: ohne Zeichen dazwischen wachsen sie zu einer Zahl zusammen */
function Zahlband({ b, h, v, ziffern, ab, ort }: { b: number; h: number; v: Versuch; ziffern: [number, number][]; ab: number; ort: CSSProperties }) {
  const stuecke: ReactNode[] = [];
  let von = 0;
  for (let i = 0; i < ziffern.length; i++) {
    const [x, y] = ziffern[i], ende = i === ziffern.length - 1, zeichen = !ende && v.text(ab + i) !== null, bricht = !ende && ziffern[i + 1][1] !== y;
    if (!ende && !zeichen && !bricht) continue;
    const links = ziffern[von][0], offen = bricht && !zeichen, fort = von > 0 && ziffern[von - 1][1] !== ziffern[von][1] && v.text(ab + von - 1) === null;
    // läuft eine Zahl über den Zeilenumbruch, bleibt das Band dort offen
    const l = links + (fort ? 0 : 0.02), r = x + (offen ? 1.62 : 0.64), o = y + 0.08, u = y + 0.92, k = 0.18;
    const rechts = `H${r - k} Q${r},${o} ${r},${o + k} V${u - k} Q${r},${u} ${r - k},${u}`, anfang = `H${l + k} Q${l},${u} ${l},${u - k} V${o + k} Q${l},${o} ${l + k},${o}`;
    stuecke.push(<path key={i} className="band" d={offen ? `M${r},${u} ${fort ? `H${l} V${o}` : anfang} H${r}` : fort ? `M${l},${o} ${rechts} H${l}` : `M${l + k},${o} ${rechts} ${anfang} Z`} />);
    von = i + 1;
  }
  return <Flaeche b={b} h={h} ort={ort} klasse="kb-zahlband">{stuecke}</Flaeche>;
}

function Hunderterfeld({ v, plaetze, ziel, ort }: { v: Versuch; plaetze: number[]; ziel?: number; ort: CSSProperties }) {
  const da = new Set(passendeZahlen(v, plaetze));
  return (
    <Flaeche b={10} h={10} ort={ort} klasse="kb-hunderter" name={da.size > 12 ? `${da.size} Zahlen übrig` : da.size ? `Übrig: ${[...da].join(", ")}` : "Keine Zahl übrig"}>
      {Array.from({ length: 100 }, (_, i) => {
        const n = i + 1, x = i % 10, y = Math.floor(i / 10);
        return (
          <g key={n} className={da.has(n) ? "da" : "weg"}>
            <rect x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.14} />
            <text x={x + 0.5} y={y + 0.53} fontSize={n === 100 ? 0.4 : 0.48}>{n}</text>
          </g>
        );
      })}
      {ziel !== undefined && <rect className="ziel" x={((ziel - 1) % 10) + 0.02} y={Math.floor((ziel - 1) / 10) + 0.02} width={0.96} height={0.96} rx={0.16} />}
    </Flaeche>
  );
}

const ruhig = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Drei Steine im Teich, zwei Bögen. Beim Prüfen springt der Frosch den ersten Bogen und dann noch einmal genauso weit. */
function Froschteich({ b, h, v, zahlen, bis, pruefung, ort }: { b: number; h: number; v: Versuch; zahlen: (number | string)[][]; bis: number; pruefung?: BildProps["pruefung"]; ort: CSSProperties }) {
  const w = zahlen.map((f) => folgeZahl(v, f)), wasser = 1.72, x = (z: number) => 0.45 + (z / bis) * (b - 0.9);
  const [a, m, c] = w, voll = a !== null && m !== null && c !== null && a < m && m < c;
  const [t, setT] = useState<number | null>(null), gesehen = useRef(pruefung?.n ?? 0);
  const lage = JSON.stringify(w);
  useEffect(() => { setT(null); }, [lage]);
  useEffect(() => {
    if (!pruefung || pruefung.n === gesehen.current) return;
    gesehen.current = pruefung.n;
    if (!voll) return;
    if (ruhig()) { setT(2.2); return; }
    const start = performance.now();
    let bild = 0;
    const lauf = (jetzt: number) => { const s = Math.min(2.2, ((jetzt - start) / 1400) * 2.2); setT(s); if (s < 2.2) bild = requestAnimationFrame(lauf); };
    bild = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(bild);
  }, [pruefung, voll]);
  const weite = voll ? genau(m - a) : 0, ziel2 = voll ? genau(m + weite) : 0, trifft = voll && ziel2 === c;
  const bogen = (von: number, nach: number) => { const l = x(von), r = x(nach), hoch = Math.min(1.05, 0.35 + Math.abs(r - l) * 0.28); return { d: `M${l},${wasser - 0.2} Q${(l + r) / 2},${wasser - 0.2 - hoch * 2} ${r},${wasser - 0.2}`, mx: (l + r) / 2, my: wasser - 0.2 - hoch, l, r, hoch }; };
  let frosch: { x: number; y: number; nass: boolean } | null = a === null ? null : { x: x(a), y: wasser - 0.2, nass: false };
  if (voll && t !== null) {
    const erster = bogen(a, m), zweiter = bogen(m, ziel2), teil = t < 1 ? t : Math.min(1, Math.max(0, t - 1.15)), g = t < 1 ? erster : zweiter;
    frosch = { x: g.l + (g.r - g.l) * teil, y: wasser - 0.2 - g.hoch * 4 * teil * (1 - teil), nass: t >= 2.15 && !trifft };
  }
  const gelandet = voll && t !== null && t >= 2.15;
  const boegen = voll ? [bogen(a, m), bogen(m, c)] : [], weiten = voll ? [m - a, c - m].map(zeigZahl) : [];
  // Kurze Sprünge: die zwei Weiten auseinanderrücken, sonst liest man sie als eine Zahl
  const halb = weiten.map((text) => text.length * 0.1), enge = voll ? Math.max(0, halb[0] + halb[1] + 0.22 - (boegen[1].mx - boegen[0].mx)) / 2 : 0;
  const rueck = voll ? Math.min(0, b - halb[1] - boegen[1].mx - enge) + Math.max(0, halb[0] - boegen[0].mx + enge) : 0;
  return (
    <Flaeche b={b} h={h} ort={ort} klasse="kb-teich" name={voll ? `Steine bei ${w.map((z) => zeigZahl(z!)).join(", ")}. Erster Sprung ${zeigZahl(m - a)}, zweiter Sprung ${zeigZahl(c - m)}.` : `Zahlenstrahl von 0 bis ${bis}`}>
      <rect className="wasser" x={0} y={wasser} width={b} height={h - wasser} rx={0.2} />
      <path className="welle" d={`M0.3,${h - 0.16} q.2,-.1 .4,0 t.4,0 M${b * 0.42},${h - 0.14} q.2,-.1 .4,0 t.4,0 M${b - 1.3},${h - 0.17} q.2,-.1 .4,0 t.4,0`} />
      <line className="strahl" x1={x(0)} y1={wasser + 0.22} x2={x(bis)} y2={wasser + 0.22} />
      {Array.from({ length: bis + 1 }, (_, i) => <g key={i}><line className="strahl" x1={x(i)} y1={wasser + 0.14} x2={x(i)} y2={wasser + 0.3} /><text x={x(i)} y={wasser + 0.52} fontSize={0.3}>{i}</text></g>)}
      {gelandet && !trifft && <path className="bogen neu" d={bogen(m!, ziel2).d} />}
      {boegen.map((g, i) => <g key={i}><path className="bogen" d={g.d} /><text className="weite" x={g.mx + (i ? enge : -enge) + rueck} y={g.my - 0.27} fontSize={0.34}>{weiten[i]}</text></g>)}
      {w.map((z, i) => z !== null && <ellipse key={i} className="stein" cx={x(z)} cy={wasser + 0.02} rx={0.27} ry={0.13} />)}
      {gelandet && !trifft && ziel2 <= bis + 0.4 && (
        <g className="platsch" transform={`translate(${x(ziel2)} ${wasser + 0.02})`}><ellipse rx={0.38} ry={0.13} /><ellipse rx={0.24} ry={0.08} /><path d="M-.16,-.12 l-.08,-.24 M0,-.14 v-.32 M.16,-.12 l.08,-.24" /></g>
      )}
      {frosch && <g className={"kb-frosch" + (frosch.nass ? " nass" : "")} transform={`translate(${Math.min(frosch.x, b - 0.25)} ${frosch.y + (frosch.nass ? 0.16 : 0.08)})`}><Frosch /></g>}
    </Flaeche>
  );
}
const Frosch = () => (
  <>
    <path className="bein" d="M-.2,-.04 q-.16,.02 -.12,.12 h.2 M.2,-.04 q.16,.02 .12,.12 h-.2" />
    <ellipse className="leib" cx={0} cy={-0.12} rx={0.23} ry={0.17} />
    <circle className="leib" cx={-0.11} cy={-0.29} r={0.08} /><circle className="leib" cx={0.11} cy={-0.29} r={0.08} />
    <circle className="auge" cx={-0.1} cy={-0.3} r={0.035} /><circle className="auge" cx={0.12} cy={-0.3} r={0.035} />
    <path className="mund" d="M-.1,-.12 q.1,.07 .2,0" />
  </>
);

/** Kiste mit Pflaumen und Anzahl darunter. Geht ein Dieb nicht auf, bleiben die Kisten danach offen. */
function Korb({ b, h, v, start, plaetze, nach, ort }: { b: number; h: number; v: Versuch; start: number; plaetze: number[]; nach: number; ort: CSSProperties }) {
  const k = korbKette(start, plaetze.map((p) => karteAuf(v, p))), n = k.mengen[nach], stockt = k.dieb !== null && nach === k.dieb + 1;
  const kiste = h - 0.52, breit = b - 0.24, hoch = kiste - 0.2;
  const spalten = Math.max(4, Math.ceil(Math.sqrt((start * breit) / hoch))), reihen = Math.ceil(start / spalten), s = Math.min(breit / spalten, hoch / reihen);
  return (
    <Flaeche b={b} h={h} ort={ort} klasse={"kb-korb" + (n === undefined ? " offen" : "")} name={n === undefined ? (stockt ? "geht nicht auf" : "noch offen") : `${n} Pflaumen`}>
      <path className="holz" d={`M0.04,0.06 L0.09,${kiste} Q0.1,${kiste + 0.04} 0.16,${kiste + 0.04} H${b - 0.16} Q${b - 0.1},${kiste + 0.04} ${b - 0.09},${kiste} L${b - 0.04},0.06`} />
      {n !== undefined && Array.from({ length: n }, (_, i) => <circle key={i} className="pflaume" cx={b / 2 + ((i % spalten) - (spalten - 1) / 2) * s} cy={kiste - 0.06 - s / 2 - Math.floor(i / spalten) * s} r={s * 0.42} />)}
      {stockt && <path className="stockt" d={`M${b / 2 - 0.2},${kiste / 2 - 0.2} l.4,.4 m0,-.4 l-.4,.4`} />}
      <text className="menge" x={b / 2} y={h - 0.23} fontSize={0.42}>{n ?? ""}</text>
    </Flaeche>
  );
}

const projekt = ([x, y, z]: readonly number[]): [number, number] => [(x - z) * 0.866, (x + z) * 0.5 - y];
/** ein gefalteter Würfel von oben und von unten: zusammen sieht man alle sechs Flächen */
function Faltwuerfel({ b, h, v, netz, seiten, ecke, ort }: { b: number; h: number; v: Versuch; netz: [number, number][]; seiten: (number | string)[]; ecke?: readonly number[] | null; ort: CSSProperties }) {
  const f = falte(netz), quer = b > h, platz = quer ? [b / 2, h] : [b, h / 2], s = Math.min((platz[0] - 0.12) / 1.74, (platz[1] - 0.42) / 2.02);
  if (!f) return null;
  const ansicht = (richtung: 1 | -1) => {
    const cx = quer ? (richtung === 1 ? b / 4 : (b * 3) / 4) : b / 2, cy = (quer || richtung === 1 ? 0 : h / 2) + (platz[1] - 0.34) / 2;
    return (
      <g key={richtung}>
        {f.map((g, i) => {
          if (g.nach.reduce((a, x) => a + x, 0) !== richtung) return null;
          // von unten gesehen dreht sich die Blickrichtung um: rechts und links tauschen
          const p = (q: readonly number[]): [number, number] => { const [px, py] = projekt(q); return richtung === 1 ? [px, py] : [-px, py]; };
          const m = p(g.nach.map((x) => x / 2)), r = p(g.rechts), u = p(g.unten), t = seiten[i], text = typeof t === "number" ? v.text(t) : t;
          const eck = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i1, i2]) => `${cx + s * (m[0] + (i1 * r[0] + i2 * u[0]) / 2)},${cy + s * (m[1] + (i1 * r[1] + i2 * u[1]) / 2)}`);
          const seite = g.nach[1] !== 0 ? "oben" : g.nach[0] !== 0 ? "rechts" : "links";
          return (
            <g key={i} className={`flaeche ${seite}` + (ecke?.includes(i) ? " an" : "")}>
              <polygon points={eck.join(" ")} />
              {text && (
                <g transform={`matrix(${r[0] * s} ${r[1] * s} ${u[0] * s} ${u[1] * s} ${cx + s * m[0]} ${cy + s * m[1]})`}>
                  <text fontSize={text.length > 2 ? 0.4 : 0.58}>{text}</text>
                  {/* gedreht sehen 6 und 9 gleich aus: der Strich zeigt, wo unten ist */}
                  {/^[69]$/.test(text) && <line className="unten" x1={-0.17} y1={0.3} x2={0.17} y2={0.3} />}
                </g>
              )}
            </g>
          );
        })}
        <text className="ansicht" x={cx} y={(quer || richtung === 1 ? 0 : h / 2) + platz[1] - 0.14} fontSize={0.28}>{richtung === 1 ? "von oben" : "von unten"}</text>
      </g>
    );
  };
  return <Flaeche b={b} h={h} ort={ort} klasse="kb-faltwuerfel">{([1, -1] as const).map(ansicht)}</Flaeche>;
}

/** die acht Eckensummen der Größe nach; antippen zeigt, welche drei Flächen dort zusammenstoßen */
function Ecken({ v, netz, seiten, ecke, waehleEcke, ort }: { v: Versuch; netz: [number, number][]; seiten: (number | string)[]; ecke?: readonly number[] | null; waehleEcke?: BildProps["waehleEcke"]; ort: CSSProperties }) {
  const alle = eckensummen(v, netz, seiten);
  return (
    <div className="knb-ecken" style={ort} role="group" aria-label="Die acht Eckensummen">
      <span className="knb-eckentitel" aria-hidden="true">Eckensummen, der Größe nach</span>
      {Array.from({ length: 8 }, (_, i) => {
        const e = alle[i], an = !!e && !!ecke && e.felder.every((f) => ecke.includes(f));
        if (!e) return <span key={i} className="knb-ecke offen" aria-hidden="true">?</span>;
        const inhalt = <><b>{zeigZahl(e.summe)}</b><small>{e.zahlen.map(zeigZahl).join(" ")}</small></>, name = `Ecke mit ${e.zahlen.map(zeigZahl).join(", ")}: zusammen ${zeigZahl(e.summe)}`;
        return waehleEcke
          ? <button key={i} type="button" className={"knb-ecke" + (an ? " an" : "")} aria-pressed={an} aria-label={name} onClick={() => waehleEcke(an ? null : e.felder)} data-keep-enter>{inhalt}</button>
          : <span key={i} className="knb-ecke" aria-label={name}>{inhalt}</span>;
      })}
    </div>
  );
}

export function KartenBildAnsicht({ bild, b, h, v, pruefung, ecke, waehleEcke, ort, brett, onStand }: BildProps) {
  const Eigen = eigenesBild("karten", bild.art)?.Bild as ComponentType<Omit<BildProps, "pruefung" | "ecke" | "waehleEcke">> | undefined;
  if (Eigen) return <Eigen bild={bild} b={b} h={h} v={v} ort={ort} brett={brett} onStand={onStand} />;
  switch (bild.art) {
    case "tuete": return <Tuete b={b} h={h} name={bild.name} ort={ort} />;
    case "streifen": return <Streifen b={b} h={h} v={v} plaetze={bild.plaetze} schritt={bild.schritt} ort={ort} />;
    case "zahlband": return <Zahlband b={b} h={h} v={v} ziffern={bild.ziffern} ab={bild.ab} ort={ort} />;
    case "hunderterfeld": return <Hunderterfeld v={v} plaetze={bild.plaetze} ziel={bild.ziel} ort={ort} />;
    case "froschteich": return <Froschteich b={b} h={h} v={v} zahlen={bild.zahlen} bis={bild.bis} pruefung={pruefung} ort={ort} />;
    case "korb": return <Korb b={b} h={h} v={v} start={bild.start} plaetze={bild.plaetze} nach={bild.nach} ort={ort} />;
    case "faltwuerfel": return <Faltwuerfel b={b} h={h} v={v} netz={bild.netz} seiten={bild.seiten} ecke={ecke} ort={ort} />;
    case "ecken": return <Ecken v={v} netz={bild.netz} seiten={bild.seiten} ecke={ecke} waehleEcke={waehleEcke} ort={ort} />;
    default: return null;
  }
}

/** Dieb auf einer Karte: Kopf mit Mütze und Augenmaske */
export const DiebKopf = () => (
  <svg className="knb-dieb" viewBox="0 0 40 34" aria-hidden="true">
    <path className="hemd" d="M6,34 q2,-8 14,-8 t14,8 z" /><circle className="haut" cx={20} cy={17} r={10.5} />
    <path className="maske" d="M9.2,13.5 q10.8,-3 21.6,0 q.6,6.5 -5,6.5 q-4,0 -5.8,-3 q-1.8,3 -5.8,3 q-5.6,0 -5,-6.5 z" />
    <circle className="blick" cx={15} cy={16} r={1.9} /><circle className="blick" cx={25} cy={16} r={1.9} />
    <path className="muetze" d="M8.6,11.5 q1,-10 11.4,-10 t11.4,10 q-11.4,-3.4 -22.8,0 z" /><path className="mund" d="M16.5,23 q3.5,2 7,0" />
  </svg>
);

/** Zeichen für gleiche Zahlen: Form und Farbe, damit es ohne Farbensehen geht */
export const GLEICH = ["M5,0.6 A4.4,4.4 0 1 1 4.99,0.6 Z", "M1,1 H9 V9 H1 Z", "M5,0.6 L9.6,9 H0.4 Z", "M5,0.2 L9.8,5 L5,9.8 L0.2,5 Z", "M3.4,0.6 H6.6 V3.4 H9.4 V6.6 H6.6 V9.4 H3.4 V6.6 H0.6 V3.4 H3.4 Z"];
export const Zeichen = ({ nr }: { nr: number }) => <svg className={`knb-gleich g${(nr % GLEICH.length) + 1}`} viewBox="0 0 10 10" aria-hidden="true"><path d={GLEICH[nr % GLEICH.length]} /></svg>;
