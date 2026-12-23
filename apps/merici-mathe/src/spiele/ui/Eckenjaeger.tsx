// Eckenjäger (Klasse 5, Kapitel 3). Regeln und Generator: ../eckenjaeger.ts.
// Welt: Sternenhimmel. A, B und C sind Sterne, das Kind fängt den vierten Stern D, damit das gesuchte Sternbild entsteht
// (Gitterpunkt antippen oder mit − und + für x und y einstellen, dann prüfen). Beim Treffer zeichnen sich die Linien und die
// Eigenschaften leuchten auf (rechte Winkel, gleich lange Seiten, Parallelen). Beim Daneben sieht man kurz, welche Figur
// wirklich entstanden ist, mit denselben Zeichen. Jede gefangene Figur bekommt ihren festen Platz am Nachthimmel. Nach der letzten
// Runde verbinden sich alle zu einem benannten Sternbild. Ein Bonusstern zählt für jeden Fang beim ersten Wurf.
import { useMemo, useRef, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { useSpaeter } from "./a1-teile";
import { ECKENJAEGER_RUNDEN, aufgabeText, artAkkusativ, erzeugeEckenRunden, punktText, pruefeEcke, viereck, type EckenRunde, type Pt } from "../eckenjaeger";
import "./eckenjaeger.css";

const BUCHSTABEN = ["A", "B", "C"];
const gleich = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
const STERN = "M0 -13 L3.8 -4.2 L13 -3.4 L6 2.8 L8.2 12 L0 7 L-8.2 12 L-6 2.8 L-13 -3.4 L-3.8 -4.2 Z";

interface Fang { figur: string; ecken: Pt[]; glanz: boolean }

/** Sternbilder, die am Ende aus den vier gefangenen Figuren entstehen: Plätze am Himmel und ihre Verbindungen */
const STERNBILDER: { name: string; plaetze: Pt[]; linien: [number, number][] }[] = [
  { name: "Die Himmelskrone", plaetze: [[46, 130], [112, 55], [208, 55], [274, 130]], linien: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  { name: "Der Lenkdrachen", plaetze: [[160, 40], [262, 92], [172, 150], [62, 82]], linien: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]] },
  { name: "Der Schwan", plaetze: [[48, 52], [128, 116], [206, 60], [272, 138]], linien: [[0, 1], [1, 2], [2, 3], [1, 3]] },
];

function Himmel({ bild, album, gross }: { bild: (typeof STERNBILDER)[number]; album: Fang[]; gross?: boolean }) {
  const voll = album.length >= bild.plaetze.length;
  const sterne = album.filter((f) => f.glanz).length;
  return (
    <figure className={"ej-nacht" + (gross ? " gross" : "") + (voll ? " voll" : "")}>
      <svg viewBox="0 0 320 190" role="img" aria-label={voll ? `Dein Sternbild: ${bild.name}` : `Dein Nachthimmel: ${album.length} von ${bild.plaetze.length} Figuren`}>
        <rect width="320" height="190" rx="14" className="ej-himmel" />
        {Array.from({ length: 34 }, (_, i) => <circle key={i} className={"ej-fern" + (i % 4 ? "" : " funkelt")} cx={(i * 137.5) % 320} cy={(i * 59.3 + 11) % 190} r={i % 6 ? .9 : 1.6} style={{ animationDelay: `${(i % 7) * .3}s` }} />)}
        {bild.linien.map(([a, b], i) => <line key={i} x1={bild.plaetze[a][0]} y1={bild.plaetze[a][1]} x2={bild.plaetze[b][0]} y2={bild.plaetze[b][1]} pathLength={1} className={"ej-band" + (voll ? " an" : a < album.length && b < album.length ? " halb" : "")} />)}
        {bild.plaetze.map(([x, y], i) => {
          const f = album[i];
          if (!f) return <g key={i} className="ej-platz"><circle cx={x} cy={y} r="20" /><text x={x} y={y + 6}>?</text></g>;
          const xs = f.ecken.map((e) => e[0]), ys = f.ecken.map((e) => e[1]);
          const k = 46 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
          const pts = f.ecken.map((e) => [x + (e[0] - (Math.min(...xs) + Math.max(...xs)) / 2) * k, y - (e[1] - (Math.min(...ys) + Math.max(...ys)) / 2) * k]);
          return (
            <g key={i} className="ej-figur">
              <polygon points={pts.map((p) => p.join(",")).join(" ")} />
              {pts.map((p, n) => <circle key={n} cx={p[0]} cy={p[1]} r="3.2" />)}
              {f.glanz && <path d={STERN} transform={`translate(${x} ${y}) scale(.6)`} className="ej-bonus" />}
            </g>
          );
        })}
      </svg>
      <figcaption>{voll ? <b>{bild.name}</b> : <span>Dein Nachthimmel</span>}<span className="ej-bonuszahl">★ Bonussterne: {sterne}</span></figcaption>
    </figure>
  );
}
interface Wurf { nr: number; ziel: Pt; trifft: boolean }

/** Zeichen an den Eigenschaften: rechte Winkel, gleich lange Seiten (Querstriche), parallele Seiten (Pfeile) */
function Zeichen({ q, X, Y }: { q: Pt[]; X: (x: number) => number; Y: (y: number) => number }) {
  const p = q.map((e) => [X(e[0]), Y(e[1])] as const);
  const seiten = p.map((a, i) => {
    const b = p[(i + 1) % 4];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const };
  });
  const gitter = q.map((a, i) => [q[(i + 1) % 4][0] - a[0], q[(i + 1) % 4][1] - a[1]] as const);
  const lang = gitter.map((v) => v[0] * v[0] + v[1] * v[1]);
  const gruppen = [...new Set(lang)].filter((x) => lang.filter((y) => y === x).length > 1);
  const parallel = (i: number, j: number) => gitter[i][0] * gitter[j][1] - gitter[i][1] * gitter[j][0] === 0;
  const paare = [[0, 2], [1, 3]].filter(([i, j]) => parallel(i, j));
  return (
    <g className="ej-zeichen" aria-hidden="true">
      {p.map((e, i) => {
        const v = gitter[(i + 3) % 4], w = gitter[i];
        if (v[0] * w[0] + v[1] * w[1] !== 0) return null;
        const u = seiten[(i + 3) % 4].d, s = seiten[i].d, g = 18;
        return <polyline key={"r" + i} className="recht" points={`${e[0] - u[0] * g},${e[1] - u[1] * g} ${e[0] - u[0] * g + s[0] * g},${e[1] - u[1] * g + s[1] * g} ${e[0] + s[0] * g},${e[1] + s[1] * g}`} />;
      })}
      {seiten.map((s, i) => {
        const k = gruppen.indexOf(lang[i]);
        if (k < 0) return null;
        return Array.from({ length: k + 1 }, (_, t) => {
          const o = (t - k / 2) * 7 - 12, cx = s.m[0] + s.d[0] * o, cy = s.m[1] + s.d[1] * o;
          return <line key={`${i}-${t}`} className="gleich" x1={cx - s.d[1] * 9} y1={cy + s.d[0] * 9} x2={cx + s.d[1] * 9} y2={cy - s.d[0] * 9} />;
        });
      })}
      {paare.map(([i, j], k) => [i, j].map((n) => {
        // beide Pfeile zeigen in dieselbe Richtung
        const s = seiten[n], sgn = n === j && gitter[i][0] * gitter[j][0] + gitter[i][1] * gitter[j][1] < 0 ? -1 : 1;
        const d = [s.d[0] * sgn, s.d[1] * sgn];
        return Array.from({ length: k + 1 }, (_, t) => {
          const o = 12 + t * 8, cx = s.m[0] + s.d[0] * o, cy = s.m[1] + s.d[1] * o;
          return <polyline key={`p${n}-${t}`} className="par" points={`${cx - d[0] * 7 - d[1] * 7},${cy - d[1] * 7 + d[0] * 7} ${cx},${cy} ${cx - d[0] * 7 + d[1] * 7},${cy - d[1] * 7 - d[0] * 7}`} />;
        });
      }))}
    </g>
  );
}

function Gitter({ runde, kandidat, gefunden, falsch, sperre, onWahl, wurf }: { runde: EckenRunde; kandidat: Pt | null; gefunden: Pt[]; falsch: Pt | null; sperre: boolean; onWahl: (p: Pt) => void; wurf: Wurf | null }) {
  const n = runde.n;
  const S = n <= 8 ? 56 : 46, M = 40, T = 36, R = 34;
  const X = (x: number) => M + x * S, Y = (y: number) => T + (n - y) * S;
  const breite = M + n * S + R, hoehe = T + n * S + M;
  const gut = gefunden.length > 0 ? viereck([...runde.gegeben, gefunden[gefunden.length - 1]]) : null;
  const schlecht = falsch ? viereck([...runde.gegeben, falsch]) : null;
  const zahlen = Array.from({ length: n + 1 }, (_, i) => i);
  const druck = useRef<[number, number] | null>(null);
  const punkte = (q: Pt[]) => q.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");
  return (
    <svg className="ej-svg" viewBox={`0 0 ${breite} ${hoehe}`} role="group" aria-label={`Koordinatensystem mit Gitterpunkten von 0 bis ${n}`}>
      <rect width={breite} height={hoehe} className="ej-himmel" />
      <g aria-hidden="true">{Array.from({ length: 46 }, (_, i) => <circle key={i} className={"ej-fern" + (i % 5 ? "" : " funkelt")} cx={(i * 137.5) % breite} cy={(i * 89.3 + 17) % hoehe} r={i % 7 ? 1 : 1.8} style={{ animationDelay: `${(i % 9) * .3}s` }} />)}</g>
      {zahlen.map((i) => (
        <g key={i}>
          <line x1={X(i)} x2={X(i)} y1={Y(0)} y2={Y(n)} className="ej-linie" />
          <line x1={X(0)} x2={X(n)} y1={Y(i)} y2={Y(i)} className="ej-linie" />
          <text x={X(i)} y={Y(0) + 26} className="ej-zahl">{i}</text>
          <text x={X(0) - 11} y={Y(i) + 6} className="ej-zahl ej-links">{i}</text>
        </g>
      ))}
      <line x1={X(0)} x2={X(n) + 14} y1={Y(0)} y2={Y(0)} className="ej-achse" />
      <line x1={X(0)} x2={X(0)} y1={Y(0)} y2={Y(n) - 14} className="ej-achse" />
      <text x={X(n) + 22} y={Y(0) - 8} className="ej-achsname">x</text>
      <text x={X(0) + 16} y={Y(n) - 16} className="ej-achsname">y</text>

      {runde.seiten && <polyline points={punkte(runde.gegeben)} className="ej-seiten" />}
      {schlecht && <><polygon points={punkte(schlecht)} className="ej-falsch" /><Zeichen q={schlecht} X={X} Y={Y} /></>}
      {gut && <><polygon key={punkte(gut)} points={punkte(gut)} className="ej-viereck" pathLength={1} /><Zeichen q={gut} X={X} Y={Y} /></>}

      {zahlen.flatMap((x) => zahlen.map((y) => <circle key={`${x}-${y}`} cx={X(x)} cy={Y(y)} r={2.6} className="ej-gitterpunkt" />))}
      {!sperre && zahlen.flatMap((x) => zahlen.map((y) => (
        <circle key={`h${x}-${y}`} cx={X(x)} cy={Y(y)} r={S / 2} className="ej-treffer" onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const d = druck.current; druck.current = null; if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return; onWahl([x, y]); }} />
      )))}

      {gefunden.map((p, i) => (
        <g key={`g${i}`} className="ej-gefunden" transform={`translate(${X(p[0])} ${Y(p[1])})`}><path d={STERN} /><text x={15} y={-11}>D</text></g>
      ))}
      {runde.gegeben.map((p, i) => (
        <g key={i} className="ej-gegeben" transform={`translate(${X(p[0])} ${Y(p[1])})`}><path d={STERN} /><text x={15} y={-11}>{BUCHSTABEN[i]}</text></g>
      ))}
      {kandidat && !gefunden.some((g) => gleich(g, kandidat)) && (
        <g className="ej-kandidat" transform={`translate(${X(kandidat[0])} ${Y(kandidat[1])})`}><circle className="ring" r={17} /><circle r={7} /><text x={18} y={-13}>D</text></g>
      )}
      {wurf && (
        <g key={wurf.nr} className={"ej-wurf" + (wurf.trifft ? " trifft" : "")} transform={`translate(${X(wurf.ziel[0])} ${Y(wurf.ziel[1])})`} aria-hidden="true">
          <g className="ej-schnuppe" style={{ ["--dx" as string]: `${breite - X(wurf.ziel[0])}px`, ["--dy" as string]: `${-Y(wurf.ziel[1])}px` }}>
            <path className="schweif" d={`M0 0 L${(breite - X(wurf.ziel[0])) * .22} ${-Y(wurf.ziel[1]) * .22}`} />
            <circle r="7" />
          </g>
          {wurf.trifft && <g className="ej-blitz">{Array.from({ length: 10 }, (_, i) => <line key={i} x1="0" y1="-20" x2="0" y2="-36" transform={`rotate(${i * 36})`} />)}</g>}
        </g>
      )}
    </svg>
  );
}

function Stepper({ name, wert, max, onAendern }: { name: "x" | "y"; wert: number | null; max: number; onAendern: (d: number) => void }) {
  return (
    <div className="ej-stepper" role="group" aria-label={`${name}-Wert von D`}>
      <button type="button" className="button sm-knopf" onClick={() => onAendern(-1)} disabled={wert !== null && wert <= 0} aria-label={`${name} kleiner`}><Minus size={18} aria-hidden="true" /></button>
      <span className="ej-wert"><i>{name}</i> = <b>{wert ?? "?"}</b></span>
      <button type="button" className="button sm-knopf" onClick={() => onAendern(1)} disabled={wert !== null && wert >= max} aria-label={`${name} größer`}><Plus size={18} aria-hidden="true" /></button>
    </div>
  );
}

function Brett({ runde, r, album, sammle, bild }: { runde: EckenRunde; r: Runden; album: Fang[]; sammle: (f: Fang) => void; bild: (typeof STERNBILDER)[number] }) {
  const [kandidat, setKandidat] = useState<Pt | null>(null);
  const [gefunden, setGefunden] = useState<Pt[]>([]);
  const [falsch, setFalsch] = useState<Pt | null>(null);
  const [fertig, setFertig] = useState(false);
  const [wurf, setWurf] = useState<Wurf | null>(null);
  const [finale, setFinale] = useState(false);
  const sauber = useRef(true);
  const spaeter = useSpaeter();
  const sperre = r.wartet || r.vorbei || fertig;

  const waehle = (p: Pt | null) => { if (!sperre) { setFalsch(null); setKandidat(p); } };
  const aendere = (achse: 0 | 1, d: number) => {
    const basis: Pt = kandidat ?? [Math.floor(runde.n / 2), Math.floor(runde.n / 2)];
    const neu: [number, number] = [basis[0], basis[1]];
    neu[achse] = Math.max(0, Math.min(runde.n, neu[achse] + d));
    waehle(neu);
  };

  const pruefen = () => {
    if (sperre) return;
    if (!kandidat) { r.info("Tippe zuerst einen Gitterpunkt an."); return; }
    if (gefunden.some((g) => gleich(g, kandidat))) { r.info("Diesen Punkt hast du schon gefunden. Suche einen anderen."); return; }
    const p = pruefeEcke(runde, kandidat);
    if (!p.ok) { if (p.ohneHerz) r.info(p.hinweis); else { sauber.current = false; setWurf((w) => ({ nr: (w?.nr ?? 0) + 1, ziel: kandidat, trifft: false })); setFalsch(kandidat); r.falsch(p.hinweis); } return; }
    setWurf((w) => ({ nr: (w?.nr ?? 0) + 1, ziel: kandidat, trifft: true }));
    const neu = [...gefunden, kandidat];
    setFalsch(null);
    setGefunden(neu);
    if (neu.length >= runde.verlangt) {
      const mehr = runde.verlangt === 1 && runde.loesungen.length > 1 ? ` Es gibt noch ${runde.loesungen.length - 1} weitere Möglichkeiten.` : "";
      const ecken = viereck([...runde.gegeben, kandidat]);
      const letzte = r.runde + 1 >= r.runden;
      const sterne = album.filter((f) => f.glanz).length + (sauber.current ? 1 : 0);
      if (ecken) sammle({ figur: p.art, ecken, glanz: sauber.current });
      const ende = letzte ? ` Dein Sternbild ist fertig: ${bild.name}. Bonussterne: ${sterne} von ${r.runden}.` : sauber.current ? " Ein Bonusstern für den ersten Wurf." : "";
      const text = `Gefangen. D${punktText(kandidat)} ergibt ${artAkkusativ(p.art)}.${mehr}${ende}`;
      setFertig(true);
      klang("fanfare");
      r.info(text);
      if (letzte) spaeter(1600, () => { setFinale(true); klang("treffer"); });
      spaeter(letzte ? 4800 : 1800, () => r.richtig(text));
    } else {
      const rest = runde.verlangt - neu.length;
      r.gut(`Richtig. D${punktText(kandidat)} passt. ${rest === 1 ? "Es fehlt noch eine Möglichkeit" : `Es fehlen noch ${rest} Möglichkeiten`}.`);
      setKandidat(null);
    }
  };

  return (
    <div className="ej-brett">
      <div className="ej-gitterbox">
        <Gitter runde={runde} kandidat={kandidat} gefunden={gefunden} falsch={falsch} sperre={sperre} onWahl={waehle} wurf={wurf} />
        {finale && <div className="ej-finale"><Himmel bild={bild} album={album} gross /></div>}
      </div>
      <div className="ej-seite">
        <Auftrag kennzahl={runde.verlangt > 1 ? <>Gefunden: <strong>{gefunden.length}</strong> von {runde.verlangt}</> : undefined}>
          {aufgabeText(runde)}
        </Auftrag>
        <Rueckmeldung r={r} />
        <div className="ej-steuerung">
          <Stepper name="x" wert={kandidat ? kandidat[0] : null} max={runde.n} onAendern={(d) => aendere(0, d)} />
          <Stepper name="y" wert={kandidat ? kandidat[1] : null} max={runde.n} onAendern={(d) => aendere(1, d)} />
        </div>
        <Knopfleiste>
          <button type="button" className="button primary" onClick={pruefen} disabled={sperre || !kandidat || (!!falsch && gleich(falsch, kandidat))}><Check size={18} aria-hidden="true" /> Stern fangen</button>
        </Knopfleiste>
        {!finale && <Himmel bild={bild} album={album} />}
      </div>
    </div>
  );
}

export function Eckenjaeger({ stufe, onFertig }: SoloProps) {
  const cfg = ECKENJAEGER_RUNDEN[stufe];
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 900 });
  const runden = useMemo(() => erzeugeEckenRunden(stufe, zufall()), [stufe]);
  const [album, setAlbum] = useState<Fang[]>([]);
  const bild = useMemo(() => STERNBILDER[Math.floor(Math.random() * STERNBILDER.length)], []);
  return (
    <div className="ej">
      <RundenKopf r={r} />
      <Brett key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} bild={bild} album={album} sammle={(f) => setAlbum((a) => [...a, f])} />
    </div>
  );
}
