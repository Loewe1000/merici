// Brett für Schiffe versenken: eigenes Meer (blaue Flotte, Schüsse des Gegners) und fremdes Meer (eigene Schüsse,
// versenkte Schiffe des Gegners rot). Vor dem Spiel stellt das Kind seine Flotte selbst auf: Schiff ziehen oder
// antippen und dann einen Punkt antippen, nochmal antippen dreht es. Geschossen wird mit Koordinaten über ein kleines
// Tastenfeld (mit Minus); den Schuss des Gegners sucht das Kind danach selbst auf dem eigenen Meer. Beides ist der
// Lerninhalt: Koordinaten in vier Quadranten schreiben und lesen.
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { flotteFehler, punktText, zufallsFlotte, type Pt, type SchiffeStand, type SchiffeZug, type Schuss } from "../../spiele/schiffe";
import { anderer } from "../../spiele/types";
import type { Partie } from "./partie";
import blau2 from "./bilder/schiff-blau-2.webp";
import blau3 from "./bilder/schiff-blau-3.webp";
import rot2 from "./bilder/schiff-rot-2.webp";
import rot3 from "./bilder/schiff-rot-3.webp";

const ZELLE = 34;
type Farbe = "blau" | "rot";
const BILDER: Record<Farbe, Record<number, string>> = { blau: { 2: blau2, 3: blau3 }, rot: { 2: rot2, 3: rot3 } };
/** Länge : Breite der Bilder (Bug zeigt nach rechts) */
const SEITEN: Record<number, number> = { 2: 2.65, 3: 3.95 };

export function SchiffeBrett({ partie }: { partie: Partie<SchiffeStand, SchiffeZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const meine = stand.flotte[sitz];
  const fremdeSchuesse = stand.schuesse[anderer(sitz)];
  const [gefunden, setGefunden] = useState(0);
  const [fehlversuche, setFehlversuche] = useState(0);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [x, setX] = useState("");
  const [y, setY] = useState("");
  const [feld, setFeld] = useState<"x" | "y">("x");
  const [sendet, setSendet] = useState(false);

  // erster Stand (z. B. Seite neu geladen): Schüsse, die schon da waren, gelten als gefunden
  useEffect(() => { setGefunden((g) => (g === 0 ? Math.max(0, fremdeSchuesse.length - 1) : g)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!meine) return <Aufstellen stand={stand} onFertig={(schiffe) => partie.zug({ t: "flotte", schiffe })} />;

  const suchen: Schuss | null = fremdeSchuesse.length > gefunden && sieger === null ? fremdeSchuesse[fremdeSchuesse.length - 1] : null;
  const ichDran = amZug === sitz && !sendet;
  const gegnerFlotte = stand.flotte[anderer(sitz)];
  const gegnerBereit = !!gegnerFlotte;
  const schiessen = async () => {
    const xs = zahl(x), ys = zahl(y);
    if (xs === null || ys === null) { setMeldung("Trage x und y ein."); return; }
    setSendet(true);
    const fehler = await partie.zug({ t: "schuss", x: xs, y: ys });
    setSendet(false);
    setMeldung(fehler);
    if (!fehler) { setX(""); setY(""); setFeld("x"); }
  };
  const tippeEigenes = (p: Pt) => {
    if (!suchen) return;
    if (p[0] === suchen.x && p[1] === suchen.y) { setGefunden(fremdeSchuesse.length); setFehlversuche(0); setMeldung(null); return; }
    setFehlversuche((f) => f + 1);
    setMeldung(`Das ist der Punkt ${punktText(p[0], p[1])}. Gesucht ist ${punktText(suchen.x, suchen.y)}.`);
  };
  const letzter = stand.schuesse[sitz][stand.schuesse[sitz].length - 1];
  const sichtbareFremde = suchen ? fremdeSchuesse.slice(0, -1) : fremdeSchuesse;
  const eigeneVersenkt = meine.map((s) => s.every((p) => sichtbareFremde.some((t) => t.x === p[0] && t.y === p[1])));
  // vom Gegner sehen wir nur versenkte Schiffe (am Ende alle)
  const gegnerSchiffe = (gegnerFlotte ?? []).map((pts) => ({ pts, versenkt: pts.every((p) => stand.schuesse[sitz].some((t) => t.treffer && t.x === p[0] && t.y === p[1])) }));

  const status = sieger !== null
    ? (sieger === sitz ? "Gewonnen! Du hast alle Schiffe versenkt." : `${gross(gegner)} hat alle deine Schiffe versenkt.`)
    : !gegnerBereit ? `Warte, bis ${gegner} die Flotte aufgestellt hat …`
      : suchen ? `${gross(gegner)} schießt auf ${punktText(suchen.x, suchen.y)}. Tippe den Punkt auf deinem Meer an.`
        : amZug === sitz ? "Du bist dran. Wohin schießt du?" : `${gross(gegner)} zielt …`;
  const ton = sieger !== null ? (sieger === sitz ? " gut" : " schlecht") : suchen ? " achtung" : amZug === sitz && gegnerBereit ? " dran" : "";

  return (
    <div className="spiel-schiffe">
      {/* feste Höhe: kommt eine Zeile dazu, springt das Meer nicht weg (sonst geht ein Tipp daneben) */}
      <div className="spiel-kopfzeilen">
        <p className={"spiel-status schiffe-banner" + ton} aria-live="polite">{status}</p>
        {letzter && sieger === null && (suchen || amZug !== sitz) && (
          <p className={"spiel-schuss" + (letzter.treffer ? " treffer" : "")}>Dein Schuss auf {punktText(letzter.x, letzter.y)}: <strong>{letzter.versenkt ? "versenkt!" : letzter.treffer ? "Treffer!" : "daneben."}</strong></p>
        )}
      </div>
      <div className={"spiel-meere" + (suchen ? " suchen-modus" : "")}>
        <div className="spiel-spalte">
          <Meer g={stand.g} farbe="rot" titel={gegner === "die App" ? "Meer der App" : `Meer von ${gegner}`}
            kopf={<FlottenLeiste farbe="rot" laengen={stand.laengen} versenkt={gegnerSchiffe.filter((s) => s.versenkt).map((s) => s.pts.length)} />}
            schiffe={gegnerSchiffe} schuesse={stand.schuesse[sitz]} />
          {sieger === null && gegnerBereit && !suchen && (
            <div className={"spiel-zielen" + (ichDran ? "" : " aus")}>
              <div className="spiel-koord" role="group" aria-label="Koordinaten für den Schuss">
                <span>(</span>
                <button type="button" className={"koord-feld" + (feld === "x" ? " aktiv" : "")} onClick={() => setFeld("x")} aria-label={`x-Koordinate ${x || "leer"}`}>{anzeige(x) || "x"}</button>
                <span>|</span>
                <button type="button" className={"koord-feld" + (feld === "y" ? " aktiv" : "")} onClick={() => setFeld("y")} aria-label={`y-Koordinate ${y || "leer"}`}>{anzeige(y) || "y"}</button>
                <span>)</span>
              </div>
              <Tasten g={stand.g} onTaste={(t) => {
                const set = feld === "x" ? setX : setY;
                const wert = feld === "x" ? x : y;
                if (t === "⌫") set(wert.slice(0, -1));
                else if (t === "−") set(wert.startsWith("-") ? wert.slice(1) : "-" + wert);
                else { set((wert.startsWith("-") ? "-" : "") + t); if (feld === "x") setFeld("y"); }
              }} />
              <button type="button" className="button primary schiessen" disabled={!ichDran} onClick={() => void schiessen()}>Feuer!</button>
            </div>
          )}
          {meldung && <p className="spiel-meldung" role="alert">{meldung}</p>}
        </div>
        <Meer g={stand.g} farbe="blau" titel="Dein Meer"
          kopf={<FlottenLeiste farbe="blau" laengen={stand.laengen} versenkt={meine.filter((_, i) => eigeneVersenkt[i]).map((s) => s.length)} />}
          schiffe={meine.map((pts, i) => ({ pts, versenkt: eigeneVersenkt[i] }))} schuesse={sichtbareFremde}
          onTippen={suchen ? tippeEigenes : undefined} markiert={suchen && fehlversuche >= 2 ? [suchen.x, suchen.y] : null} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Aufstellen: ziehen, antippen + Punkt antippen, nochmal antippen = drehen; Pfeiltasten verschieben

function Aufstellen({ stand, onFertig }: { stand: SchiffeStand; onFertig: (schiffe: Pt[][]) => Promise<string | null> }) {
  const [flotte, setFlotte] = useState<Pt[][]>(() => zufallsFlotte(stand, Math.random));
  const [wahl, setWahl] = useState<number | null>(null);
  const [sendet, setSendet] = useState(false);
  const [meldung, setMeldung] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zug = useRef<{ i: number; start: Pt; original: Pt[]; bewegt: boolean; warSchonGewaehlt: boolean } | null>(null);
  const g = stand.g;
  const fehler = flotteFehler(stand, flotte);
  const konflikte = useMemo(() => konfliktSchiffe(flotte), [flotte]);

  const setze = (i: number, schiff: Pt[]) => setFlotte((f) => f.map((s, k) => (k === i ? einpassen(schiff, g) : s)));
  const drehen = (i: number) => setze(i, gedreht(flotte[i], stand.schraeg));
  const schieben = (i: number, dx: number, dy: number) => setze(i, flotte[i].map((p) => [p[0] + dx, p[1] + dy] as Pt));

  const runter = (e: ReactPointerEvent<SVGSVGElement>) => {
    const p = punktAus(svgRef.current, e, g);
    if (!p) return;
    const i = flotte.findIndex((s) => s.some((q) => q[0] === p[0] && q[1] === p[1]));
    if (i < 0) {
      // freier Punkt: gewähltes Schiff mit der Mitte dorthin setzen
      if (wahl !== null) { const m = flotte[wahl][mitte(flotte[wahl])]; schieben(wahl, p[0] - m[0], p[1] - m[1]); }
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    zug.current = { i, start: p, original: flotte[i], bewegt: false, warSchonGewaehlt: wahl === i };
    setWahl(i);
  };
  const ziehen = (e: ReactPointerEvent<SVGSVGElement>) => {
    const z = zug.current;
    const p = z && punktAus(svgRef.current, e, g);
    if (!z || !p) return;
    const dx = p[0] - z.start[0], dy = p[1] - z.start[1];
    if (!dx && !dy && !z.bewegt) return;
    z.bewegt = true;
    setze(z.i, z.original.map((q) => [q[0] + dx, q[1] + dy] as Pt));
  };
  const hoch = () => {
    const z = zug.current;
    zug.current = null;
    if (z && !z.bewegt && z.warSchonGewaehlt) drehen(z.i);
  };

  const fertig = async () => {
    setSendet(true);
    const f = await onFertig(flotte);
    setSendet(false);
    setMeldung(f);
  };

  return (
    <div className="spiel-schiffe spiel-aufstellen">
      <p className="spiel-status schiffe-banner dran">Stell deine Flotte auf.</p>
      <div className="spiel-meere">
        <Meer g={g} farbe="blau" titel="Dein Meer" svgRef={svgRef}
          kopf={<FlottenLeiste farbe="blau" laengen={stand.laengen} versenkt={[]} />}
          schiffe={flotte.map((pts, i) => ({ pts, gewaehlt: wahl === i, konflikt: konflikte.has(i) }))} schuesse={[]}
          zeiger={{ onPointerDown: runter, onPointerMove: ziehen, onPointerUp: hoch, onPointerCancel: hoch }} />
        <div className="spiel-spalte aufstellen-hilfe">
          <ol className="aufstellen-schritte">
            <li>Zieh ein Schiff an seinen Platz. Oder tippe es an und dann einen freien Punkt.</li>
            <li>Tippst du ein gewähltes Schiff nochmal an, dreht es sich{stand.schraeg ? ", auch schräg" : ""}.</li>
            <li>Schiffe dürfen sich nicht berühren, auch nicht an den Ecken.</li>
          </ol>
          <div className="aufstellen-steuer" aria-label="Gewähltes Schiff bewegen">
            <button type="button" className="button" disabled={wahl === null} onClick={() => wahl !== null && schieben(wahl, 0, 1)} aria-label="nach oben">↑</button>
            <button type="button" className="button" disabled={wahl === null} onClick={() => wahl !== null && schieben(wahl, -1, 0)} aria-label="nach links">←</button>
            <button type="button" className="button" disabled={wahl === null} onClick={() => wahl !== null && drehen(wahl)}>Drehen</button>
            <button type="button" className="button" disabled={wahl === null} onClick={() => wahl !== null && schieben(wahl, 1, 0)} aria-label="nach rechts">→</button>
            <button type="button" className="button" disabled={wahl === null} onClick={() => wahl !== null && schieben(wahl, 0, -1)} aria-label="nach unten">↓</button>
          </div>
          <p className={"aufstellen-pruefung" + (fehler ? " fehler" : " ok")} aria-live="polite">{fehler ?? "Alles passt. Deine Flotte ist bereit."}</p>
          <div className="spiel-knoepfe">
            <button type="button" className="button" onClick={() => { setFlotte(zufallsFlotte(stand, Math.random)); setWahl(null); }}>Zufällig verteilen</button>
            <button type="button" className="button primary" disabled={sendet || !!fehler} onClick={() => void fertig()}>So spielen</button>
          </div>
          {meldung && <p className="spiel-meldung" role="alert">{meldung}</p>}
        </div>
      </div>
    </div>
  );
}

/** Schiffe, die ein anderes berühren oder überlappen (auch an den Ecken) */
function konfliktSchiffe(flotte: Pt[][]): Set<number> {
  const out = new Set<number>();
  flotte.forEach((a, i) => flotte.forEach((b, k) => {
    if (k <= i) return;
    if (a.some((p) => b.some((q) => Math.abs(p[0] - q[0]) <= 1 && Math.abs(p[1] - q[1]) <= 1))) { out.add(i); out.add(k); }
  }));
  return out;
}

const mitte = (s: Pt[]) => Math.floor((s.length - 1) / 2);

/** nächste Richtung (waagerecht → senkrecht, bei schrägen Schiffen mit den Diagonalen dazwischen) um die Mitte */
function gedreht(s: Pt[], schraeg: boolean): Pt[] {
  const reihe: Pt[] = schraeg ? [[1, 0], [1, 1], [0, 1], [-1, 1]] : [[1, 0], [0, 1]];
  let d: Pt = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
  if (d[1] < 0 || (d[1] === 0 && d[0] < 0)) d = [-d[0], -d[1]];
  const k = reihe.findIndex((r) => r[0] === d[0] && r[1] === d[1]);
  const r = reihe[(k + 1) % reihe.length];
  const m = mitte(s);
  const c = s[m];
  return s.map((_, i) => [c[0] + r[0] * (i - m), c[1] + r[1] * (i - m)] as Pt);
}

/** ganz ins Meer schieben */
function einpassen(s: Pt[], g: number): Pt[] {
  const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]);
  const dx = Math.max(0, -g - Math.min(...xs)) - Math.max(0, Math.max(...xs) - g);
  const dy = Math.max(0, -g - Math.min(...ys)) - Math.max(0, Math.max(...ys) - g);
  return s.map((p) => [p[0] + dx, p[1] + dy] as Pt);
}

function punktAus(svg: SVGSVGElement | null, e: { clientX: number; clientY: number }, g: number): Pt | null {
  const m = svg?.getScreenCTM();
  if (!svg || !m) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  const px = Math.round(p.x / ZELLE - g - 1), py = Math.round(g + 1 - p.y / ZELLE);
  return Math.abs(px) <= g && Math.abs(py) <= g ? [px, py] : null;
}

// ---------------------------------------------------------------------------
// Darstellung

function Tasten({ g, onTaste }: { g: number; onTaste: (t: string) => void }) {
  const tasten = [...Array.from({ length: g + 1 }, (_, i) => String(i)), "−", "⌫"];
  return <div className="spiel-tasten">{tasten.map((t) => <button key={t} type="button" className={"button" + (t === "−" || t === "⌫" ? " sonder" : "")} onClick={() => onTaste(t)} aria-label={t === "⌫" ? "löschen" : t === "−" ? "Minus" : t}>{t}</button>)}</div>;
}

/** kleine Leiste mit den Schiffen einer Flotte; versenkte sind grau und durchgestrichen */
function FlottenLeiste({ farbe, laengen, versenkt }: { farbe: Farbe; laengen: number[]; versenkt: number[] }) {
  const rest = [...versenkt];
  const liste = [...laengen].sort((a, b) => b - a).map((l) => { const k = rest.indexOf(l); if (k >= 0) rest.splice(k, 1); return { l, weg: k >= 0 }; });
  const uebrig = liste.filter((s) => !s.weg).length;
  return (
    <span className="flotten-leiste" aria-label={`${uebrig} von ${liste.length} Schiffen übrig`}>
      {liste.map((s, i) => <img key={i} src={BILDER[farbe][s.l] ?? BILDER[farbe][3]} alt="" className={s.weg ? "weg" : ""} style={{ width: `${(s.l - 0.1) * 0.9}em` }} />)}
    </span>
  );
}

interface SchiffAnsicht { pts: Pt[]; versenkt?: boolean; gewaehlt?: boolean; konflikt?: boolean }

function Meer({ g, titel, farbe, kopf, schiffe, schuesse, onTippen, markiert, svgRef, zeiger }: {
  g: number; titel: string; farbe: Farbe; kopf?: ReactNode; schiffe: SchiffAnsicht[]; schuesse: Schuss[]; onTippen?: (p: Pt) => void; markiert?: Pt | null;
  svgRef?: RefObject<SVGSVGElement | null>; zeiger?: Partial<Record<"onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel", (e: ReactPointerEvent<SVGSVGElement>) => void>>;
}) {
  const n = 2 * g;
  const groesse = (n + 2) * ZELLE;
  const px = (v: number) => (v + g + 1) * ZELLE;
  const py = (v: number) => (g + 1 - v) * ZELLE;
  const werte = Array.from({ length: n + 1 }, (_, k) => k - g);
  const punkte = useMemo(() => werte.flatMap((i) => werte.map((j) => [i, j] as Pt)), [g]); // eslint-disable-line react-hooks/exhaustive-deps
  const letzter = schuesse[schuesse.length - 1];
  const gesunken = new Set(schiffe.filter((s) => s.versenkt).flatMap((s) => s.pts.map((p) => p.join("|"))));
  return (
    <figure className={`spiel-meer meer-${farbe}` + (onTippen ? " suchen" : "") + (zeiger ? " bearbeiten" : "")}>
      <figcaption><span className="meer-titel">{titel}</span>{kopf}</figcaption>
      <svg ref={svgRef} viewBox={`0 0 ${groesse} ${groesse}`} role="img" aria-label={titel} {...zeiger}>
        <rect x={px(-g) - ZELLE / 2} y={py(g) - ZELLE / 2} width={(n + 1) * ZELLE} height={(n + 1) * ZELLE} rx={12} className="wasser" />
        {werte.map((v) => (
          <g key={v}>
            <line x1={px(v)} x2={px(v)} y1={py(g)} y2={py(-g)} className="gitter" />
            <line y1={py(v)} y2={py(v)} x1={px(-g)} x2={px(g)} className="gitter" />
          </g>
        ))}
        <line x1={px(-g) - ZELLE * 0.6} x2={px(g) + ZELLE * 0.6} y1={py(0)} y2={py(0)} className="achse" />
        <line y1={py(-g) + ZELLE * 0.6} y2={py(g) - ZELLE * 0.6} x1={px(0)} x2={px(0)} className="achse" />
        <path d={`M ${px(g) + ZELLE * 0.6} ${py(0)} l -7 -4 v 8 z M ${px(0)} ${py(g) - ZELLE * 0.6} l -4 7 h 8 z`} className="achsen-pfeil" />
        <text x={px(g) + ZELLE * 0.55} y={py(0) + 18} className="achsen-name">x</text>
        <text x={px(0) + 9} y={py(g) - ZELLE * 0.4} className="achsen-name">y</text>
        {werte.filter((v) => v !== 0).map((v) => (
          <g key={"z" + v} className="achsen-zahl">
            <text x={px(v)} y={py(0) + 16} textAnchor="middle">{v < 0 ? "−" + -v : v}</text>
            <text x={px(0) - 6} y={py(v) + 4} textAnchor="end">{v < 0 ? "−" + -v : v}</text>
          </g>
        ))}
        {werte.flatMap((i) => werte.map((j) => <circle key={`${i}|${j}`} cx={px(i)} cy={py(j)} r={1.8} className="gitterpunkt" />))}
        {schiffe.map((s, i) => <SchiffBild key={i} schiff={s} farbe={farbe} px={px} py={py} />)}
        {schuesse.map((s, i) => s.treffer
          ? <g key={i} className={"treffer" + (s.versenkt || gesunken.has(`${s.x}|${s.y}`) ? " versenkt" : "")}><circle cx={px(s.x)} cy={py(s.y)} r={10} className="glut" /><circle cx={px(s.x)} cy={py(s.y)} r={5} className="kern" /></g>
          : <g key={i} className="daneben"><circle cx={px(s.x)} cy={py(s.y)} r={7} /><circle cx={px(s.x)} cy={py(s.y)} r={2.5} className="tropfen" /></g>)}
        {letzter && <circle key={schuesse.length} cx={px(letzter.x)} cy={py(letzter.y)} r={14} className="zuletzt" />}
        {markiert && <circle cx={px(markiert[0])} cy={py(markiert[1])} r={13} className="markiert" />}
        {onTippen && punkte.map((p) => (
          <rect key={p.join()} x={px(p[0]) - ZELLE / 2} y={py(p[1]) - ZELLE / 2} width={ZELLE} height={ZELLE} className="tippfeld" onClick={() => onTippen(p)} />
        ))}
      </svg>
    </figure>
  );
}

function SchiffBild({ schiff, farbe, px, py }: { schiff: SchiffAnsicht; farbe: Farbe; px: (v: number) => number; py: (v: number) => number }) {
  const { pts } = schiff;
  const a = pts[0], b = pts[pts.length - 1];
  const cx = (px(a[0]) + px(b[0])) / 2, cy = (py(a[1]) + py(b[1])) / 2;
  const laenge = Math.hypot(px(b[0]) - px(a[0]), py(b[1]) - py(a[1])) + ZELLE * 0.92;
  const hoehe = laenge / (SEITEN[pts.length] ?? SEITEN[3]);
  const winkel = (Math.atan2(py(b[1]) - py(a[1]), px(b[0]) - px(a[0])) * 180) / Math.PI;
  const klasse = "schiff" + (schiff.versenkt ? " versenkt" : "") + (schiff.gewaehlt ? " gewaehlt" : "") + (schiff.konflikt ? " konflikt" : "");
  return (
    <g className={klasse} transform={`rotate(${winkel} ${cx} ${cy})`}>
      {(schiff.gewaehlt || schiff.konflikt) && <rect x={cx - laenge / 2 - 3} y={cy - hoehe / 2 - 3} width={laenge + 6} height={hoehe + 6} rx={hoehe / 2 + 3} className="schiff-rahmen" />}
      <image href={BILDER[farbe][pts.length] ?? BILDER[farbe][3]} x={cx - laenge / 2} y={cy - hoehe / 2} width={laenge} height={hoehe} preserveAspectRatio="none" />
    </g>
  );
}

const zahl = (s: string) => (/^-?\d+$/.test(s) ? Number(s) : null);
const anzeige = (s: string) => s.replace("-", "−");
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
