// Spiel „Gauß-Werkstatt“ (Q Kapitel 1): Zeilenoperationen wählen, Stufenform erreichen, Lösbarkeit benennen. Logik: ../gauss.ts.
// Das Kind entscheidet, was gerechnet wird, und sagt vor dem Zug selbst die neuen Zahlen voraus (Stufe 3: die ganze Zeile). Alle Knöpfe mindestens 44 px, kein Ziehen.
import { useMemo, useState, type CSSProperties } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import {
  ARTEN, GAUSS_STUFEN, MAX_FAKTOR, artHinweis, fuehrend, gaussArten, gaussRunde, istStufenform, kopie, prognoseSpalten, tausche, wende, zeilenName,
  type Art, type GaussRunde, type Matrix,
} from "../gauss";
import { Sterne } from "./q-szene";
import "./gauss.css";

/** Nullen links unten: (Zeile, Spalte), die in der Stufenform leer sein sollen */
const UNTEN: [number, number][] = [[1, 0], [2, 0], [2, 1]];

type Marke = [number, number];

function Schema({ m, vorher, zug, von, geschafft, marke, onMarke }: { m: Matrix; vorher: Matrix | null; zug: number; /** Zeile, aus der der letzte Zug Zahlen geholt hat (sie fließen in die neue Zeile) */ von: number; geschafft: boolean; marke: Marke | null; onMarke: (m: Marke) => void }) {
  return (
    <table className={"gw-schema" + (geschafft ? " fertig" : "")} aria-label="Zahlenschema des Gleichungssystems">
      <thead>
        <tr><th /><th>x</th><th>y</th><th>z</th><th className="gw-strich" aria-hidden="true" /><th>rechts</th></tr>
      </thead>
      <tbody>
        {m.map((z, i) => {
          const zelle = (k: number) => {
            const neu = !!vorher && vorher[i][k] !== z[k];
            const stufe = k < 3 && UNTEN.some(([a, b]) => a === i && b === k) && z[k] === 0 && (k === 0 || z[0] === 0);
            const kante = geschafft && k === fuehrend(z);
            const offen = !geschafft && k < 3 && z[k] !== 0 && UNTEN.some(([a, b]) => a === i && b === k);
            const ziel = offen && marke?.[0] === i && marke[1] === k;
            return (
              <td key={neu ? `${k}-${zug}` : k} className={(z[k] === 0 ? "null" : "") + (stufe ? " stufe" : "") + (neu ? " neu" : "") + (kante ? " fuehrend" : "") + (offen ? " offen" : "") + (ziel ? " ziel" : "")}
                style={neu ? ({ animationDelay: `${k * 130}ms`, "--von": `${(von - i) * 62}px` } as CSSProperties) : undefined}>
                {offen ? <button type="button" aria-pressed={ziel} aria-label={`${zahl(z[k])} in Zeile ${zeilenName(i)} zu null machen`} onClick={() => onMarke([i, k])}>{zahl(z[k])}</button> : zahl(z[k])}
              </td>
            );
          };
          return (
            <tr key={i}>
              <th scope="row">{zeilenName(i)}</th>
              {[0, 1, 2].map(zelle)}
              <td className="gw-strich" aria-hidden="true" />
              {zelle(3)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Faktor einstellen wie an einem Drehrad: −, Zahl, +. Beim ersten Faktor wird die 0 übersprungen */
function Faktor({ wert, name, onWert, aus, ohneNull }: { wert: number; name: string; onWert: (v: number) => void; aus: boolean; ohneNull?: boolean }) {
  const dreh = (d: number) => {
    let v = wert + d;
    if (ohneNull && v === 0) v += d;
    onWert(Math.max(-MAX_FAKTOR, Math.min(MAX_FAKTOR, v)));
  };
  return (
    <span className="gw-rad" role="group" aria-label={name}>
      <button type="button" className="button gw-knopf" disabled={aus || wert <= -MAX_FAKTOR} aria-label={`${name} verringern`} onClick={() => dreh(-1)}>−</button>
      <output key={wert} className="gw-rad-wert qz-pop">{zahl(wert)}</output>
      <button type="button" className="button gw-knopf" disabled={aus || wert >= MAX_FAKTOR} aria-label={`${name} erhöhen`} onClick={() => dreh(1)}>+</button>
    </span>
  );
}

/** Was die drei Ebenen machen: ein Schnittpunkt, eine gemeinsame Gerade oder nirgends alle drei */
function Ebenen({ art }: { art: Art }) {
  const E = ["#4f8dff", "#f2a900", "#2fb574"];
  return (
    <figure className="gw-ebenen qz-pop">
      <svg viewBox="0 0 240 150" role="img" aria-label={ARTEN[art]}>
        <rect width="240" height="150" rx="14" fill="#101a33" />
        {art === "eindeutig" && <g fillOpacity=".55"><path d="M40 45L150 25L200 105L90 125Z" fill={E[0]} /><path d="M70 20H165V130H70Z" fill={E[1]} transform="skewX(-8) translate(20 0)" /><path d="M25 80L190 55L215 90L50 118Z" fill={E[2]} /><circle cx="120" cy="80" r="7" fill="#fff" fillOpacity="1" className="qz-glimmen" /></g>}
        {art === "unendlich" && <g>{[-55, 5, 65].map((w, i) => <path key={w} d="M-85 -12L75 -28L85 12L-75 28Z" fill={E[i]} fillOpacity=".55" transform={`translate(120 75) rotate(${w})`} />)}<line x1="70" y1="98" x2="170" y2="52" stroke="#fff" strokeWidth="5" strokeLinecap="round" className="qz-glimmen" /></g>}
        {art === "keine" && <g strokeWidth="12" strokeOpacity=".8" strokeLinecap="round"><line x1="35" y1="115" x2="205" y2="115" stroke={E[0]} /><line x1="55" y1="135" x2="140" y2="15" stroke={E[1]} /><line x1="185" y1="135" x2="100" y2="15" stroke={E[2]} /></g>}
      </svg>
      <figcaption>{art === "eindeutig" ? "Drei Ebenen, ein Punkt" : art === "unendlich" ? "Drei Ebenen, eine gemeinsame Gerade" : "Kein Punkt liegt auf allen drei Ebenen"}</figcaption>
    </figure>
  );
}

function Zeilenwahl({ wert, onWert, aus, name }: { wert: number; onWert: (i: number) => void; aus: boolean; name: string }) {
  return (
    <span className="gw-zeilen" role="group" aria-label={name}>
      {[0, 1, 2].map((i) => (
        <button key={i} type="button" className={"button gw-knopf gw-zeile" + (wert === i ? " an" : "")} aria-pressed={wert === i} disabled={aus} onClick={() => onWert(i)}>{zeilenName(i)}</button>
      ))}
    </span>
  );
}

/** Der vorbereitete Zug: die neue Zeile steht fest, das Kind sagt die offenen Zahlen voraus */
interface Guss { ziel: number; a: number; quelle: number; b: number; neu: Matrix; spalten: number[]; werte: string[]; fehlversuche: number }
const SPALTEN = ["x", "y", "z", "rechts"];

function gussText(g: Guss): string {
  const faktor = (v: number) => (Math.abs(v) === 1 ? "" : `${Math.abs(v)} · `);
  const erst = `${g.a < 0 ? "−" : ""}${faktor(g.a)}${zeilenName(g.ziel)}`;
  return g.b === 0 ? erst : `${erst} ${g.b < 0 ? "−" : "+"} ${faktor(g.b)}${zeilenName(g.quelle)}`;
}

function GussForm({ m, guss, aus, onWert, onFertig }: { m: Matrix; guss: Guss; aus: boolean; onWert: (k: number, t: string) => void; onFertig: () => void }) {
  return (
    <div className="gw-guss qz-pop">
      <p className="gw-guss-titel">Neue Zeile {zeilenName(guss.ziel)} = <strong>{gussText(guss)}</strong></p>
      <table className="gw-guss-tab">
        <thead><tr><th />{SPALTEN.map((n) => <th key={n}>{n}</th>)}</tr></thead>
        <tbody>
          {guss.fehlversuche > 0 && (
            <>
              <tr><th>{zahl(guss.a)} · {zeilenName(guss.ziel)}</th>{m[guss.ziel].map((v, k) => <td key={k}>{zahl(guss.a * v)}</td>)}</tr>
              {guss.b !== 0 && <tr><th>{zahl(guss.b)} · {zeilenName(guss.quelle)}</th>{m[guss.quelle].map((v, k) => <td key={k}>{zahl(guss.b * v)}</td>)}</tr>}
            </>
          )}
          <tr className="gw-guss-neu">
            <th>neu</th>
            {SPALTEN.map((n, k) => (
              <td key={n}>{guss.spalten.includes(k)
                ? <input inputMode="text" autoComplete="off" value={guss.werte[k]} disabled={aus} aria-label={`neue Zahl in Spalte ${n}`} onChange={(e) => onWert(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onFertig(); }} />
                : <span aria-label="rechnet die Werkstatt">…</span>}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Rechenfeld({ runde, r, lohnPlus }: { runde: GaussRunde; r: Runden; lohnPlus: (n: number) => void }) {
  const [m, setM] = useState<Matrix>(() => kopie(runde.start));
  const [verlauf, setVerlauf] = useState<Matrix[]>([]);
  const [ziel, setZiel] = useState(1);
  const [quelle, setQuelle] = useState(0);
  const [a, setA] = useState(1);
  const [b, setB] = useState(0);
  /** die angetippte Zahl, die null werden soll */
  const [marke, setMarke] = useState<Marke | null>(null);
  const [phase, setPhase] = useState<"umformen" | "antwort">("umformen");
  const [art, setArt] = useState<Art | null>(null);
  /** Stand vor dem letzten Zug (für die Rechen-Animation) und Lösung gefunden */
  const [vorher, setVorher] = useState<Matrix | null>(null);
  const [geloest, setGeloest] = useState<number | null>(null);
  const [nr, setNr] = useState(0);
  const [fehlte, setFehlte] = useState(false);
  const [werte, setWerte] = useState(["", "", ""]);
  const aus = r.wartet || r.vorbei;
  // gezählt wird jeder Zug, auch ein zurückgenommener: sonst wäre das Zugziel wirkungslos
  const [zuege, setZuege] = useState(0);
  const umformen = phase === "umformen";

  const [guss, setGuss] = useState<Guss | null>(null);
  const [von, setVon] = useState(0);

  const zug = (neu: Matrix) => {
    const anzahl = zuege + 1;
    setZuege(anzahl);
    setVerlauf([...verlauf, m]);
    setVorher(m);
    setNr((x) => x + 1);
    setMarke(null);
    const nullen = (a: Matrix) => UNTEN.filter(([i, k]) => a[i][k] === 0).length;
    if (nullen(neu) > nullen(m)) { const el = document.querySelector(".gw-schema"); if (el) funken(el, { anzahl: 9, weite: 90 }); }
    setM(neu);
    if (istStufenform(neu)) {
      setPhase("antwort");
      lohnPlus(10 + 5 * Math.max(0, runde.budget - anzahl));
      r.gut(`Stufenform erreicht, nach ${anzahl} ${anzahl === 1 ? "Zug" : "Zügen"} (erlaubt waren ${runde.budget}).`);
    } else if (anzahl >= runde.budget) {
      setFehlte(true);
      setVorher(null);
      r.falsch(`Die ${runde.budget} Züge sind aufgebraucht, das System beginnt neu. Welche Zahl soll zuerst null werden?`);
      setM(kopie(runde.start));
      setVerlauf([]);
      setZuege(0);
    } else r.info("");
  };

  const anwenden = () => {
    if (aus || !umformen) return;
    if (a === 0) { r.info("Mit 0 malzunehmen löscht die Zeile. Das ist keine erlaubte Umformung, wähle einen Faktor ungleich 0."); return; }
    if (a === 1 && b === 0) { r.info("Das verändert nichts. Wähle einen anderen Faktor oder addiere ein Vielfaches einer anderen Zeile."); return; }
    if (ziel === quelle && b !== 0) { r.info("Wähle als zweite Zeile eine andere als die, die ersetzt wird."); return; }
    const neu = wende(m, ziel, a, quelle, b);
    const spalten = prognoseSpalten(runde.stufe, m, neu, ziel, marke && marke[0] === ziel ? marke[1] : null);
    setGuss({ ziel, a, quelle, b, neu, spalten, werte: ["", "", "", ""], fehlversuche: 0 });
    r.info(spalten.length === 4 ? "Rechne die neue Zeile selbst aus." : "Sag zuerst voraus, was in der neuen Zeile steht.");
  };
  const giessen = () => {
    if (aus || !guss) return;
    const zs = guss.spalten.map((k) => leseZahl(guss.werte[k]));
    if (zs.some((z) => z == null)) { r.info("Fülle zuerst alle offenen Felder aus."); return; }
    const falsch = guss.spalten.filter((k, i) => zs[i] !== guss.neu[guss.ziel][k]);
    if (falsch.length > 0) {
      setFehlte(true);
      setGuss({ ...guss, fehlversuche: guss.fehlversuche + 1 });
      r.daneben(`In Spalte ${falsch.map((k) => SPALTEN[k]).join(", ").replace(/, ([^,]*)$/, " und $1")} stimmt es noch nicht. Jetzt siehst du die beiden Teilzeilen. Das kostet kein Herz.`);
      return;
    }
    if (guss.fehlversuche === 0) lohnPlus(3 * guss.spalten.length);
    setVon(guss.quelle);
    setGuss(null);
    zug(guss.neu);
    setA(1); setB(0);
  };
  const tauschen = () => {
    if (aus || !umformen) return;
    if (ziel === quelle) { r.info("Wähle zwei verschiedene Zeilen zum Tauschen."); return; }
    setVon(quelle);
    zug(tausche(m, ziel, quelle));
  };
  const zurueck = () => {
    if (aus || verlauf.length === 0) return;
    setVorher(null);
    setM(verlauf[verlauf.length - 1]);
    setVerlauf(verlauf.slice(0, -1));
  };
  const neu = () => {
    if (aus) return;
    setVorher(null);
    setM(kopie(runde.start));
    setVerlauf([]);
  };

  const gleichzeitig = runde.stufe === 1;
  const braucheWerte = (runde.art === "eindeutig" && (gleichzeitig || art === "eindeutig")) || (runde.art === "unendlich" && art === "unendlich");

  const waehleArt = (x: Art) => {
    if (aus) return;
    if (x !== runde.art) { setFehlte(true); r.falsch(artHinweis(runde, x, m)); return; }
    if (x === "eindeutig") { setArt(x); r.gut("Richtig, genau eine Lösung."); return; }
    if (x === "unendlich") { setArt(x); r.gut("Richtig, unendlich viele Lösungen."); return; }
    setArt(x);
    setGeloest(zuege);
    r.richtig("Richtig: Eine Zeile ist ein Widerspruch.");
  };

  const pruefeWerte = () => {
    if (aus) return;
    const zs = werte.map(leseZahl);
    // ganze Zahlen
    if (zs.some((z) => z == null || !Number.isInteger(z))) { r.info("Trage für x, y und z je eine ganze Zahl ein."); return; }
    const [x, y, z] = zs as number[];
    if (runde.art === "unendlich") {
      const schlecht = runde.start.findIndex((zl) => zl[0] * x + zl[1] * y + zl[2] * z !== zl[3]);
      if (schlecht < 0) { setGeloest(zuege); r.richtig("Richtig, deine Werte erfüllen alle drei Gleichungen. Es gibt unendlich viele solche Lösungen."); return; }
      setFehlte(true);
      r.falsch(`Deine Werte passen nicht in Zeile ${zeilenName(schlecht)} des Starts. Nutze die letzte Zeile der Stufenform: Eine Unbekannte darfst du frei wählen.`);
      return;
    }
    const [lx, ly, lz] = runde.loesung!;
    if (x === lx && y === ly && z === lz) { setGeloest(zuege); r.richtig(`Richtig, die Probe stimmt. Gelöst in ${zuege} ${zuege === 1 ? "Zug" : "Zügen"}.`); return; }
    const falsch = runde.start.findIndex((zl) => zl[0] * x + zl[1] * y + zl[2] * z !== zl[3]);
    const zl = runde.start[falsch];
    setFehlte(true);
    r.falsch(`Setze deine Werte in Zeile ${zeilenName(falsch)} des Starts ein. Links kommt ${zahl(zl[0] * x + zl[1] * y + zl[2] * z)} heraus, rechts steht ${zahl(zl[3])}. Löse von unten nach oben.`);
  };

  const sterne = !fehlte && zuege <= runde.par ? 3 : !fehlte && zuege <= runde.budget ? 2 : 1;
  return (
    <>
      <Auftrag
        angaben={umformen ? `Par ${runde.par}: So viele Züge braucht man mindestens beim üblichen Weg. Erlaubt sind ${runde.budget}.` : undefined}
        kennzahl={geloest != null ? <Sterne n={sterne} /> : <span aria-live="polite">Züge: <strong>{zuege}</strong> (Par {runde.par})</span>}
      >
        {umformen
          ? "Bringe das System in Stufenform: links unten lauter Nullen."
          : gleichzeitig
            ? "Treppe fertig! Löse das System von unten nach oben."
            : art === "eindeutig" && runde.art === "eindeutig"
              ? "Genau eine Lösung. Bestimme sie von unten nach oben."
              : art === "unendlich" && runde.art === "unendlich"
                ? "Unendlich viele Lösungen. Gib eine davon an."
                : "Treppe fertig! Was sagt sie über die Lösungsmenge?"}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <div className="gw-links">
          <Schema m={m} vorher={vorher} zug={nr} von={von} geschafft={!umformen} marke={marke} onMarke={(x) => { if (!aus && !guss) { setMarke(x); setZiel(x[0]); setQuelle(x[1]); } }} />
          <p className="gw-lampen" aria-label="Nullen links unten">
            {UNTEN.map(([i, k]) => <span key={`${i}${k}`} className={m[i][k] === 0 && (k === 0 || m[i][0] === 0) ? "an" : ""}>0</span>)}
          </p>
          {art && !gleichzeitig && <Ebenen art={art} />}
          {gleichzeitig && geloest != null && <Ebenen art="eindeutig" />}
        </div>
        {umformen ? (
          <div className="gw-steuer">
            {guss ? <GussForm m={m} guss={guss} aus={aus} onFertig={giessen} onWert={(k, t) => setGuss((g) => g && { ...g, werte: g.werte.map((w, j) => (j === k ? t : w)) })} /> : (
              <>
                <div className="gw-maschine">
                  <div className="gw-zeile-z"><span className="gw-label">Neue Zeile</span><Zeilenwahl wert={ziel} onWert={(i) => { setZiel(i); setMarke(null); }} aus={aus} name="Zeile, die ersetzt wird" /><span className="gw-label">=</span></div>
                  <div className="gw-zeile-z"><Faktor wert={a} ohneNull name="Faktor a" onWert={setA} aus={aus} /><span className="gw-mal">· Zeile {zeilenName(ziel)}</span></div>
                  <div className="gw-zeile-z"><span className="gw-label gw-plus">+</span><Faktor wert={b} name="Faktor b" onWert={setB} aus={aus} /><span className="gw-zweite"><span className="gw-mal">· Zeile</span><Zeilenwahl wert={quelle} onWert={setQuelle} aus={aus} name="zweite Zeile" /></span></div>
                </div>
                <p className="gw-vorschau" aria-live="polite">{marke ? `Wie wird aus der ${zahl(m[marke[0]][marke[1]])} eine 0? Stelle die Faktoren ein.` : "Tippe links eine Zahl an, die 0 werden soll."}</p>
              </>
            )}
          </div>
        ) : (
          <div className="gw-steuer">
            {!gleichzeitig && art === null && (
              <div className="gw-arten" role="group" aria-label="Lösungsmenge">
                {(Object.keys(ARTEN) as Art[]).map((x) => (
                  <button key={x} type="button" className="button sm-knopf gw-art" disabled={aus} onClick={() => waehleArt(x)}>{ARTEN[x]}</button>
                ))}
              </div>
            )}
            {braucheWerte && (
              <div className="sm-eingabe gw-loesung">
                {["x", "y", "z"].map((n, i) => (
                  <label key={n}>{n} = <input inputMode="text" value={werte[i]} disabled={aus} aria-label={`Wert für ${n}`}
                    onChange={(e) => setWerte((w) => w.map((t, k) => (k === i ? e.target.value : t)))}
                    onKeyDown={(e) => { if (e.key === "Enter") pruefeWerte(); }} /></label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <Knopfleiste>
        {guss && <button type="button" className="button" disabled={aus} onClick={() => { setGuss(null); r.info(""); }}>Anders wählen</button>}
        {guss && <button type="button" className="button primary" disabled={aus} onClick={giessen}>Zeile gießen</button>}
        {umformen && !guss && <button type="button" className="button" disabled={aus || verlauf.length === 0} onClick={zurueck}><Undo2 size={18} aria-hidden="true" /> Rückgängig</button>}
        {umformen && !guss && <button type="button" className="button" disabled={aus || verlauf.length === 0} onClick={neu}><RotateCcw size={18} aria-hidden="true" /> Neu beginnen</button>}
        {umformen && !guss && <button type="button" className="button" disabled={aus} onClick={tauschen}>Zeilen {zeilenName(ziel)} und {zeilenName(quelle)} tauschen</button>}
        {umformen && !guss && <button type="button" className="button primary" disabled={aus} onClick={anwenden}>Rechnen</button>}
        {!umformen && braucheWerte && <button type="button" className="button primary" disabled={aus} onClick={pruefeWerte}>Prüfen</button>}
      </Knopfleiste>
    </>
  );
}

export function GaussWerkstatt({ stufe, onFertig }: SoloProps) {
  const cfg = GAUSS_STUFEN[stufe];
  const runden = useMemo(() => {
    const rnd = zufall();
    return gaussArten(stufe, rnd).slice(0, cfg.runden).map((art) => gaussRunde(stufe, rnd, art));
  }, [stufe, cfg.runden]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 3000 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  const [lohn, setLohn] = useState(0);
  return (
    <div className="qz gw">
      <RundenKopf r={r} extra={<span key={lohn} className="gw-lohn qz-pop" aria-label={`Werkstattlohn ${lohn} Münzen`}>{lohn} Münzen</span>} />
      <Rechenfeld key={r.runde} runde={runde} r={r} lohnPlus={(n) => setLohn((l) => l + n)} />
    </div>
  );
}
