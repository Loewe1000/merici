// Zaunbauer (Klasse 5, Kapitel 4). Regeln und Aufgaben: ../zaunbauer.ts.
// Welt: ein Bauernhof. Die Weide liegt auf einer Wiese aus Meterquadraten. In Stufe 1 und 2 zieht man die Zaunecke mit dem
// Finger (oder − und +), in Stufe 3 tippt man die Breite ein. Sobald die Fläche bekannt ist, laufen Schafe auf die Weide: je mehr
// Fläche, desto mehr Schafe. Beim Treffer laufen die Schafe durch das Tor herein. Nach der dritten Runde stehen die drei besten
// Formen nebeneinander. Die Versuche stehen als Säulen nebeneinander, so sieht man die Spitze. Nach der richtigen Wahl
// bleibt die Erklärung stehen, bis das Kind weitergeht.
import { useMemo, useRef, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, leseZahl, useRunden, zufall, type Runden } from "./runden";
import { VERSUCHE_STUFE1, ZAUNBAUER_RUNDEN, beurteile, erzeugeZaunRunden, gesuchtName, knopfText, kuerzester, messe, mussRechnen, pruefeEintrag, waehleBreite, type ZaunRunde } from "../zaunbauer";
import "./zaunbauer.css";

function Schaf({ x, y, k, froh }: { x: number; y: number; k: number; froh: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(.042)`}>
      <g className={"zn-schaf" + (froh ? " froh" : "")} style={{ animationDelay: `${(k % 8) * .07}s` }}>
        <path d="M-9 8 V16 M7 8 V16" stroke="#33302c" strokeWidth="4" strokeLinecap="round" />
        <g fill="#fff" stroke="#9b968c" strokeWidth="1.5"><ellipse cx="0" cy="0" rx="15" ry="11" /><circle cx="-10" cy="-5" r="6" /><circle cx="0" cy="-9" r="7" /><circle cx="9" cy="-5" r="6" /></g>
        <ellipse cx="15" cy="-6" rx="7" ry="8" fill="#33302c" />
        <circle cx="17" cy="-8" r="1.5" fill="#fff" />
      </g>
    </g>
  );
}

/** Schmuck rund um die Weide: Himmel, Hügel, Scheune, Bäume, Grasbüschel und Blumen (zählt nicht mit) */
function Landschaft({ breite, himmel, hoehe }: { breite: number; himmel: number; hoehe: number }) {
  const u = himmel / 30;
  return (
    <g aria-hidden="true">
      {/* Himmel und Wiese reichen über den Bildrand hinaus, falls das Bild breiter ist als die Zeichnung */}
      <rect x={-breite} width={3 * breite} height={himmel} className="zn-himmel" />
      <rect x={-breite} y={himmel} width={breite} height={hoehe - himmel} className="zn-wiese" />
      <rect x={breite} y={himmel} width={breite} height={hoehe - himmel} className="zn-wiese" />
      <g transform={`scale(${u})`}>
        <circle cx={breite / u - 17} cy="9" r="6" fill="#ffd84a" />
        <g fill="#fff"><ellipse cx={breite / u * .42} cy="9" rx="11" ry="4" /><ellipse cx={breite / u * .42 + 7} cy="7" rx="6" ry="4" /></g>
        <path d={`M0 30 Q${breite / u * .2} 8 ${breite / u * .45} 27 Q${breite / u * .7} 12 ${breite / u} 26 V31 H0 Z M${breite / u} 26 Q${breite / u * 1.3} 10 ${breite / u * 2} 28 V31 H${breite / u} Z M0 30 Q${-breite / u * .4} 8 ${-breite / u} 28 V31 H0 Z`} fill="#6fb04c" />
        <g transform="translate(14 12)"><path d="M0 18 V7 L11 0 L22 7 V18 Z" fill="#c2503c" /><path d="M-1 8 L11 -1 L23 8" fill="none" stroke="#f4ecd8" strokeWidth="2" /><rect x="7" y="9" width="8" height="9" fill="#6b2a1e" /></g>
        {[.62, .69, .9].map((p, i) => <g key={p} transform={`translate(${breite / u * p} ${18 + (i % 2) * 3})`}><rect x="-1" y="3" width="2" height="8" fill="#7a5230" /><circle r="6" fill="#3f8a3a" /></g>)}
      </g>
      {Array.from({ length: 26 }, (_, i) => {
        const x = (i * 7.31) % breite, y = himmel + .5 + ((i * 3.77) % (hoehe - himmel - 1));
        return i % 4 === 0
          ? <g key={i} transform={`translate(${x} ${y})`}><circle r=".16" fill={i % 8 ? "#fff" : "#ffe14a"} /><circle r=".06" fill="#d98a00" /></g>
          : <path key={i} d={`M${x} ${y} l-.15 -.35 M${x} ${y} v-.45 M${x} ${y} l.15 -.35`} className="zn-gras" />;
      })}
    </g>
  );
}

function Weide({ runde, index, schafe, froh, onZiehen }: { runde: ZaunRunde; index: number; schafe: boolean; froh: boolean; onZiehen?: (a: number) => void }) {
  const o = runde.optionen[index];
  const wand = runde.modus === "hauswand" || runde.modus === "flaecheWand";
  const ecke = runde.modus === "ecke";
  const tor = runde.tor ?? 0;
  // Breite waagerecht (a), Länge senkrecht (b); bei der Hauswand: Tiefe (a) senkrecht, Breite an der Wand (b) waagerecht
  const w = wand ? o.b : o.a, h = wand ? o.a : o.b;
  const mx = Math.max(...runde.optionen.map((p) => (wand ? p.b : p.a))), my = Math.max(...runde.optionen.map((p) => (wand ? p.a : p.b)));
  const links = ecke ? 2.6 : 1, rechts = 3.6, unten = 2.2;
  const breite = links + mx + rechts;
  /** Himmel mit Hügeln, Scheune und Bäumen über der Wiese */
  const himmel = breite * .15;
  const oben = himmel + (wand || ecke ? 3 : 1.2), hoehe = oben + my + unten;
  /** Schriftgröße passend zur Weide: kleine Wiesen werden stärker vergrößert */
  const fs = breite / 19;
  const zieht = useRef(false);
  const ziehe = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!zieht.current || !onZiehen) return;
    const svg = e.currentTarget, m = svg.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    onZiehen(wand ? p.y - oben : p.x - links);
  };
  const pfosten: [number, number][] = [];
  const tx = Math.floor((w - tor) / 2);
  for (let i = 0; i <= w; i++) { if (!wand && !ecke) pfosten.push([i, 0]); if (!(tor && i > tx && i < tx + tor)) pfosten.push([i, h]); }
  for (let i = wand || ecke ? 0 : 1; i < h; i++) { if (!ecke) pfosten.push([0, i]); pfosten.push([w, i]); }
  const zaunPfad = wand ? `M${links} ${oben} V${oben + h} H${links + w} V${oben}`
    : ecke ? `M${links + w} ${oben} V${oben + h} H${links}`
    : tor ? `M${links + tx} ${oben + h} H${links} V${oben} H${links + w} V${oben + h} H${links + tx + tor}`
    : `M${links} ${oben} H${links + w} V${oben + h} H${links} Z`;
  // Schafe: eines je 4 Quadratmeter, auf festen Plätzen verteilt
  const zahl = schafe ? Math.max(1, Math.floor(o.flaeche / 4)) : 0;
  const spalten = Math.max(1, Math.min(zahl, Math.round(Math.sqrt((zahl * w) / h))));
  const zeilen = Math.max(1, Math.ceil(zahl / spalten));
  return (
    <svg className={"zn-svg" + (onZiehen ? " zieh" : "")} viewBox={`0 0 ${breite} ${hoehe}`} role="img" aria-label={`Weide mit ${w} m Breite und ${h} m Höhe`}
      onPointerDown={(e) => { if (!onZiehen) return; zieht.current = true; e.currentTarget.setPointerCapture(e.pointerId); ziehe(e); }}
      onPointerMove={ziehe} onPointerUp={() => { zieht.current = false; }} onPointerCancel={() => { zieht.current = false; }}>
      <rect width={breite} height={hoehe} className="zn-wiese" />
      <Landschaft breite={breite} himmel={himmel} hoehe={hoehe} />
      {Array.from({ length: mx + 1 }, (_, i) => <line key={"x" + i} x1={links + i} x2={links + i} y1={oben} y2={oben + my} className="zn-gitter" />)}
      {Array.from({ length: my + 1 }, (_, i) => <line key={"y" + i} x1={links} x2={links + mx} y1={oben + i} y2={oben + i} className="zn-gitter" />)}
      <rect x={links} y={oben} width={w} height={h} className="zn-flaeche" />
      {Array.from({ length: zahl }, (_, k) => {
        const x = links + (((k % spalten) + .5) / spalten) * w, y = oben + ((Math.floor(k / spalten) + .5) / zeilen) * h;
        // beim Treffer laufen die Schafe eines nach dem anderen von unten durchs Tor herein
        const lauf = { ["--dx" as string]: `${links + (tor ? tx + tor / 2 : w / 2) - x}px`, ["--dy" as string]: `${oben + h + 1.4 - y}px`, animationDelay: `${Math.min(k * .09, 1.6)}s` };
        return <g key={`${froh}-${k}`} className={froh ? "zn-lauf" : undefined} style={froh ? lauf : undefined}><Schaf k={k} froh={froh} x={x} y={y} /></g>;
      })}
      {wand && (
        <g>
          <path d={`M${links - .5} ${oben - 1.2} L${links + w / 2} ${oben - 2.8} L${links + w + .5} ${oben - 1.2} Z`} className="zn-dach" />
          <rect x={links - .25} y={oben - 1.3} width={w + .5} height={1.3} className="zn-wand" />
          <text x={links + w / 2} y={oben - .35} className="zn-etikett" style={{ fontSize: fs * .85 }}>Hauswand</text>
        </g>
      )}
      {ecke && (
        <g>
          <path d={`M${links - 1.4} ${oben - 1.3} H${links + w + .25} V${oben} H${links} V${oben + h + .25} H${links - 1.4} Z`} className="zn-wand rot" />
          <text x={links + w / 2} y={oben - .35} className="zn-etikett hell" style={{ fontSize: fs * .85 }}>Scheune</text>
        </g>
      )}
      <path d={zaunPfad} className="zn-zaun" />
      {tor > 0 && (
        <g className={"zn-tor" + (froh ? " auf" : "")}>
          <g style={{ transformOrigin: `${links + tx}px ${oben + h}px` }}>
            <path d={`M${links + tx} ${oben + h - .12} h${tor} M${links + tx} ${oben + h + .22} h${tor} M${links + tx} ${oben + h + .22} l${tor} -.34`} />
          </g>
          <text x={links + tx + tor / 2} y={oben + h - .55} style={{ fontSize: fs * .7 }}>Tor {tor} m</text>
        </g>
      )}
      {pfosten.map(([x, y]) => <rect key={`${x}-${y}`} x={links + x - .13} y={oben + y - .42} width={.26} height={.56} rx={.09} className="zn-pfosten" />)}
      <text x={links + w / 2} y={oben + h + .2 + fs + (tor ? .35 : 0)} className="zn-mass" style={{ fontSize: fs }}>{w} m</text>
      <text x={links + w + 0.55} y={oben + h / 2 + fs * .35} className="zn-mass zn-rechts" style={{ fontSize: fs }}>{h} m</text>
      {onZiehen && <g className="zn-griff"><circle cx={links + w} cy={oben + h} r={.75} /><path d={wand ? `M${links + w} ${oben + h - .42} v.84 m-.22 -.62 l.22 -.22 .22 .22 m-.44 .4 l.22 .22 .22 -.22` : `M${links + w - .42} ${oben + h} h.84 m-.62 -.22 l-.22 .22 .22 .22 m.4 -.44 l.22 .22 -.22 .22`} /></g>}
    </svg>
  );
}

/** die besten Weiden aller Runden im gleichen Maßstab: so sieht man die Form */
interface Form { w: number; h: number; art: "" | "wand" | "ecke"; text: string }
function Formen({ formen }: { formen: Form[] }) {
  const max = Math.max(...formen.flatMap((f) => [f.w, f.h]));
  return (
    <div className="zn-formen" role="group" aria-label="Deine besten Weiden">
      {formen.map((f, i) => (
        <figure key={i}>
          <svg viewBox={`-1.5 -1.5 ${max + 3} ${max + 3}`} aria-hidden="true">
            <g transform={`translate(${(max - f.w) / 2} ${(max - f.h) / 2})`}>
              <rect width={f.w} height={f.h} className="flaeche" />
              {f.art && <path d={f.art === "ecke" ? `M0 ${f.h} V0 H${f.w}` : `M0 0 H${f.w}`} className="wand" />}
            </g>
          </svg>
          <figcaption>{f.text}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Brett({ runde, r, herde, rein, formen }: { runde: ZaunRunde; r: Runden; herde: number; rein: (schafe: number, form: Form) => void; formen: Form[] }) {
  const [index, setIndex] = useState(0);
  const [gesehen, setGesehen] = useState<readonly number[]>([]);
  const [eingetragen, setEingetragen] = useState<number[]>([]);
  const [eingabe, setEingabe] = useState("");
  const [breite, setBreite] = useState("");
  const [fehlversuche, setFehlversuche] = useState(0);
  /** Lob mit Erklärung, solange es stehen bleibt */
  const [geloest, setGeloest] = useState<string | null>(null);
  /** schon abgelehnte Rechtecke: dieselbe Wahl kostet kein zweites Herz */
  const [abgelehnt, setAbgelehnt] = useState<number[]>([]);
  const rechnen = mussRechnen(runde);
  const sperre = r.wartet || r.vorbei || geloest !== null;
  const n = runde.optionen.length;
  const o = runde.optionen[index];
  const flaecheMode = kuerzester(runde.modus);
  const quer = runde.modus === "hauswand" || runde.modus === "flaecheWand";

  const setze = (i: number) => {
    if (sperre) return;
    const k = Math.max(0, Math.min(n - 1, i));
    if (k === index) return;
    setIndex(k);
    setEingabe("");
  };
  const budget = VERSUCHE_STUFE1 + 2 * fehlversuche;
  /** Stufe 1: Fläche nur für die gemessenen Rechtecke (und nach der Lösung) */
  const sichtbar = runde.modus !== "umfang" || gesehen.includes(index) || geloest !== null;
  const messen = () => { if (!sperre) { setGesehen((g) => messe(g, index, budget)); klang("plopp"); } };
  const baue = () => {
    if (sperre) return;
    const z = leseZahl(breite);
    if (z === null) { r.info("Schreibe eine Zahl ohne Einheit."); return; }
    const w = waehleBreite(runde, z);
    if ("hinweis" in w) { r.info(w.hinweis); return; }
    setBreite("");
    setze(w.index);
  };
  const eintragen = () => {
    if (sperre) return;
    const z = leseZahl(eingabe);
    if (z === null) { r.info("Schreibe eine Zahl ohne Einheit."); return; }
    const p = pruefeEintrag(runde, o, z);
    if (!p.ok) { r.daneben(p.hinweis); return; }
    setEingetragen((e) => (e.includes(index) ? e : [...e, index]));
    setEingabe("");
    r.gut("Stimmt. Der Versuch steht als Säule in deiner Liste.");
  };
  const abgeben = () => {
    if (sperre || abgelehnt.includes(index)) return;
    if (rechnen && !eingetragen.includes(index)) { r.info(`Trage zuerst ein, wie groß die ${gesuchtName(runde) === "Zaun" ? "Zaunlänge" : "Fläche"} hier ist.`); return; }
    const u = beurteile(runde, index, rechnen ? eingetragen : gesehen);
    if (u.ok) {
      const schafe = Math.max(1, Math.floor(o.flaeche / 4));
      rein(schafe, { w: quer ? o.b : o.a, h: quer ? o.a : o.b, art: runde.modus === "ecke" ? "ecke" : quer ? "wand" : "", text: `${quer ? o.b : o.a} m · ${quer ? o.a : o.b} m` });
      setGeloest(u.text); klang("fanfare"); r.gut(u.text);
    } else { setAbgelehnt((a) => [...a, index]); setFehlversuche(fehlversuche + 1); r.falsch(u.hinweis); }
  };
  const seiteName = quer ? "Tiefe" : "Breite";
  const andere = quer ? "Breite an der Wand" : "Länge";
  const versuche = [...(rechnen ? eingetragen : gesehen)].sort((x, y) => x - y);
  const wertVon = (i: number) => (flaecheMode ? runde.optionen[i].zaun : runde.optionen[i].flaeche);
  const hoechste = Math.max(1, ...versuche.map(wertVon));
  const schonEingetragen = eingetragen.includes(index);
  const satz = flaecheMode ? "Welche Weide braucht den kürzesten Zaun?" : "Baue eine Weide mit möglichst viel Fläche.";
  const angaben = runde.tor ? `Du hast ${runde.vorgabe} m Zaun. Dazu kommt ein ${runde.tor} m breites Tor, das braucht keinen Zaun.`
    : runde.modus === "umfang" ? `Du hast ${runde.vorgabe} m Zaun rundherum.`
    : runde.modus === "hauswand" ? `Du hast ${runde.vorgabe} m Zaun. Die Hauswand ist eine Seite und braucht keinen Zaun.`
    : runde.modus === "ecke" ? `Du hast ${runde.vorgabe} m Zaun. Zwei Scheunenwände bilden eine Ecke, dort braucht es keinen Zaun.`
    : runde.modus === "flaecheWand" ? `Die Weide soll ${runde.vorgabe} m² groß sein. An der Hauswand braucht es keinen Zaun.`
    : `Die Weide soll ${runde.vorgabe} m² groß sein.`;
  const flaecheBekannt = flaecheMode || geloest !== null || (rechnen ? schonEingetragen : sichtbar);
  const zieheAuf = (a: number) => {
    let best = 0;
    runde.optionen.forEach((p, i) => { if (Math.abs(p.a - a) < Math.abs(runde.optionen[best].a - a)) best = i; });
    setze(best);
  };

  return (
    <div className="zn-brett">
      <div className="zn-links">
        <Weide runde={runde} index={index} schafe={flaecheBekannt} froh={geloest !== null} onZiehen={!flaecheMode && !sperre ? zieheAuf : undefined} />
        {!flaecheMode && <div className="zn-regler">
          <button type="button" className="button sm-knopf" onClick={() => setze(index - 1)} disabled={sperre || index <= 0} aria-label={`${seiteName} kleiner`}><Minus size={20} aria-hidden="true" /></button>
          <input type="range" min={0} max={n - 1} step={1} value={index} disabled={sperre} onChange={(e) => setze(Number(e.target.value))} aria-label={`${seiteName} einstellen`} aria-valuetext={`${seiteName} ${o.a} m`} />
          <button type="button" className="button sm-knopf" onClick={() => setze(index + 1)} disabled={sperre || index >= n - 1} aria-label={`${seiteName} größer`}><Plus size={20} aria-hidden="true" /></button>
        </div>}
        {herde > 0 && <p className="zn-herde"><svg viewBox="-19 -18 42 36" aria-hidden="true"><g transform="scale(23.8)"><Schaf x={0} y={0} k={0} froh={false} /></g></svg> Deine Herde: <b>{herde}</b> Schafe</p>}
      </div>
      <div className="zn-seite">
        <Auftrag angaben={angaben}>{satz}</Auftrag>
        <Rueckmeldung r={r} />

        {!(geloest !== null && runde.letzte) && <div className="zn-live" aria-live="polite">
          <div className="zn-box"><span className="zn-name">{seiteName}</span><b>{o.a} m</b></div>
          <div className="zn-box"><span className="zn-name">{andere}</span><b>{o.b} m</b></div>
          {rechnen && !flaecheMode && <div className="zn-box zn-ergebnis"><span className="zn-name">Fläche</span><b>{schonEingetragen ? `${o.flaeche} m²` : "?"}</b></div>}
          {!rechnen && <div className="zn-box zn-ergebnis"><span className="zn-name">Fläche</span><b>{sichtbar ? `${o.flaeche} m²` : "?"}</b></div>}
          {flaecheMode && <div className="zn-box zn-ergebnis"><span className="zn-name">Zaun</span><b>{schonEingetragen ? `${o.zaun} m` : "?"}</b></div>}
        </div>}

        {runde.modus === "umfang" && geloest === null && (
          <button type="button" className="button zn-messen" onClick={messen} disabled={sperre || sichtbar || gesehen.length >= budget}>Fläche messen (noch {Math.max(0, budget - gesehen.length)} mal)</button>
        )}
        {flaecheMode && geloest === null && (
          <form className="zn-eintrag" onSubmit={(e) => { e.preventDefault(); baue(); }}>
            <label>Breite in m
              <input inputMode="numeric" autoComplete="off" value={breite} onChange={(e) => setBreite(e.target.value)} disabled={sperre} />
            </label>
            <button type="submit" className="button" disabled={sperre || breite.trim() === ""}>Weide abstecken</button>
          </form>
        )}
        {rechnen && geloest === null && (
          <form className="zn-eintrag" onSubmit={(e) => { e.preventDefault(); eintragen(); }}>
            <label>{gesuchtName(runde) === "Zaun" ? "Zaunlänge in m" : "Fläche in m²"}
              <input inputMode="numeric" autoComplete="off" value={eingabe} onChange={(e) => setEingabe(e.target.value)} disabled={sperre || schonEingetragen} />
            </label>
            <button type="submit" className="button" disabled={sperre || schonEingetragen || eingabe.trim() === ""}>Eintragen</button>
          </form>
        )}

        {geloest !== null && runde.letzte && <Formen formen={formen} />}
        {versuche.length > 0 && !(geloest !== null && runde.letzte) && (
          <ul className="zn-saeulen" aria-label={flaecheMode ? "Deine Versuche: Zaunlängen" : "Deine Versuche: Flächen"}>
            {versuche.map((i) => (
              <li key={i} className={(i === index ? "aktuell" : "") + (geloest !== null && runde.beste.includes(i) ? " beste" : "")}>
                <b>{wertVon(i)}</b>
                <i style={{ height: `${(wertVon(i) / hoechste) * 66}px` }} />
                <span>{runde.optionen[i].a}·{runde.optionen[i].b}</span>
              </li>
            ))}
          </ul>
        )}

        <Knopfleiste>
          {geloest !== null
            ? <button type="button" className="button primary" onClick={() => r.richtig(geloest)} disabled={r.wartet || r.vorbei}>{r.runde + 1 >= r.runden ? "Fertig" : "Nächster Auftrag"}</button>
            : <button type="button" className="button primary" onClick={abgeben} disabled={sperre || abgelehnt.includes(index)}><Check size={18} aria-hidden="true" /> {abgelehnt.includes(index) ? "Stelle erst eine andere Weide ein" : knopfText(runde)}</button>}
        </Knopfleiste>
      </div>
    </div>
  );
}

export function Zaunbauer({ stufe, onFertig }: SoloProps) {
  const cfg = ZAUNBAUER_RUNDEN[stufe];
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 300 });
  const runden = useMemo(() => erzeugeZaunRunden(stufe, zufall()), [stufe]);
  const [herde, setHerde] = useState(0);
  const [formen, setFormen] = useState<Form[]>([]);
  return (
    <div className="zn">
      <RundenKopf r={r} />
      <Brett key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} herde={herde} formen={formen} rein={(n, form) => { setHerde((h) => h + n); setFormen((f) => [...f, form]); }} />
    </div>
  );
}
