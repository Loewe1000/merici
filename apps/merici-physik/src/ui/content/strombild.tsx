// Strombilder (t: "strombild", Klasse 5): Leitfähigkeitstester, Modell des Stromkreises (Autobahn oder Wasser), Schalter und Taster, Schmelzsicherung,
// Quellen mit Spannungsangabe und Typenschild. Bedienung mit Antippen (iPad), Tasten oder Maus; Ziele mindestens 44 px; mit reduzierter Bewegung
// stehen die Bilder still. Nichts davon wird gespeichert oder geprüft: Geprüft wird die Frage danach. Daten und Texte: content/physik/strombild.ts.
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { StromBild, StromBildContent, StromQuelleArt } from "../../content";
import { QUELLEN, stoffVon, type StoffDef } from "../../content/physik/strombild";
import { Birne, useReduziert } from "./strombild-kit";
import { BauteileBild, FotoBild, KlingelBild, WirkungBild } from "./strombild-neu";
import "./strombild.css";

export function StromBildView({ node }: { node: StromBildContent }) {
  const b: StromBild = node.bild;
  const key = JSON.stringify(b);
  switch (b.art) {
    case "tester": return <Tester key={key} stoffe={b.stoffe} probe={b.probe} caption={node.caption} />;
    case "kreis": return <Kreis key={key} modell={b.modell} offen={!!b.offen} caption={node.caption} />;
    case "schalter": return <SchalterTaster key={key} typ={b.typ} caption={node.caption} />;
    case "sicherung": return <Sicherung key={key} start={b.geraete ?? 2} caption={node.caption} />;
    case "quelle": return <Quelle quelle={b.quelle} wert={b.wert !== false} caption={node.caption} />;
    case "schild": return <Schild titel={b.titel} zeilen={b.zeilen} caption={node.caption} />;
    case "foto": return <FotoBild key={key} aufbau={b.aufbau} offen={!!b.offen} caption={node.caption} />;
    case "klingel": return <KlingelBild key={key} start={b.schritt ?? 0} caption={node.caption} />;
    case "bauteile": return <BauteileBild key={key} geraet={b.geraet ?? "lampe"} fehlt={b.fehlt} caption={node.caption} />;
    case "wirkung": return <WirkungBild key={key} versuch={b.versuch} spule={!!b.spule} caption={node.caption} />;
  }
}

/** Laufender Wert von 0 bis 1 (eine Runde in dauer Sekunden), solange laeuft; sonst bleibt er stehen */
function useRunde(laeuft: boolean, dauer: number): number {
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  useEffect(() => {
    if (!laeuft) return;
    let id = 0, letzte = 0;
    const tick = (jetzt: number) => {
      if (letzte) { tRef.current = (tRef.current + (jetzt - letzte) / 1000 / dauer) % 1; setT(tRef.current); }
      letzte = jetzt;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [laeuft, dauer]);
  return t;
}

// ---------------------------------------------------------------------------
// Leitfähigkeitstester

function StoffBild({ s }: { s: StoffDef }) {
  const c = s.farbe;
  switch (s.form) {
    case "draht": return <path d="M128 160 q9 -12 18 0 t18 0 t18 0 t18 0 t18 0 t14 0" className="sb-stoff" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />;
    case "nagel": return <g className="sb-stoff"><rect x="124" y="156" width="104" height="8" rx="2" fill={c} /><rect x="116" y="150" width="10" height="20" rx="3" fill={c} /><path d="M228 156 l8 4 l-8 4z" fill={c} /></g>;
    case "folie": return <rect x="126" y="156" width="108" height="7" rx="1.5" fill={c} className="sb-stoff" />;
    case "band": return <path d="M126 160 q27 -14 54 0 t54 0" fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" className="sb-stoff" />;
    case "stab": return <rect x="126" y="152" width="108" height="16" rx="4" fill={c} className="sb-stoff" />;
    case "muenze": return <g className="sb-stoff">{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={138 + i * 28} cy={160} rx="11" ry="18" fill={c} />)}</g>;
    case "klammer": return <path d="M130 166 h92 a8 8 0 0 0 0 -16 h-76 a5.5 5.5 0 0 0 0 11 h58" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" className="sb-stoff" />;
    case "stueck": return <g className="sb-stoff"><rect x="136" y="144" width="88" height="34" rx="5" fill={c} /><path d="M146 156 h30 M190 166 h24" stroke="rgba(0,0,0,.18)" strokeWidth="3" strokeLinecap="round" /></g>;
    case "glas": return (
      <g className="sb-stoff">
        <path d="M122 132 h116 l-8 64 a6 6 0 0 1 -6 5 h-88 a6 6 0 0 1 -6 -5z" fill={c} fillOpacity="0.55" stroke="var(--ink)" strokeWidth="2" />
        <path d="M126 150 h108" stroke="var(--ink)" strokeOpacity=".3" strokeWidth="1.5" />
      </g>
    );
  }
}

function Tester({ stoffe, probe, caption }: { stoffe: string[]; probe?: string; caption?: string }) {
  const liste = stoffe.map((id) => stoffVon(id)).filter((s): s is StoffDef => !!s);
  const [id, setId] = useState<string | null>(probe && stoffVon(probe) ? probe : null);
  const stoff = id ? stoffVon(id) ?? null : null;
  const an = !!stoff?.leitet;
  // Beobachtung ja (Lampe), Schluss („leitet“) nein: Den Schluss zieht das Kind selbst
  const text = !stoff
    ? "Zwischen den Klemmen liegt nichts. Die Lampe leuchtet nicht."
    : `${stoff.name} liegt zwischen den Klemmen. ${stoff.leitet ? (stoff.schwach ? "Die Lampe leuchtet nur schwach." : "Die Lampe leuchtet.") : "Die Lampe leuchtet nicht."}`;
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? "Lege einen Stoff zwischen die Klemmen. Tippe dazu auf den Namen. Noch einmal tippen nimmt ihn wieder weg."}</p>
      <svg className="sb-svg" viewBox="0 0 360 215" role="img" aria-label={`Leitfähigkeitstester: Batterie, Lampe und zwei Klemmen. ${text}`}>
        {/* Leitungen */}
        <path className={"sb-draht" + (an ? " strom" : "")} d="M52 128 V160 H140 M220 160 H312 V45 H206 M52 88 V45 H154" fill="none" />
        {/* Batterie */}
        <g aria-hidden="true">
          <rect x="30" y="88" width="44" height="40" rx="6" className="sb-batterie" />
          <text x="52" y="104" className="sb-pol plus">+</text>
          <text x="52" y="122" className="sb-pol">−</text>
        </g>
        <Birne x={180} y={45} an={an} schwach={!!stoff?.schwach} />
        {stoff && <StoffBild s={stoff} />}
        {/* Klemmen */}
        {[140, 220].map((x) => <g key={x} aria-hidden="true"><circle cx={x} cy={160} r="8" className="sb-klemme" /><circle cx={x} cy={160} r="2.5" fill="var(--surface)" /></g>)}
        <text x="180" y="22" className="sb-label">Lampe</text>
        <text x="180" y={stoff?.form === "glas" ? 120 : 140} className="sb-label hell">{stoff ? "" : "Klemmen"}</text>
      </svg>
      <div className="sb-chips" role="group" aria-label="Stoffe zum Prüfen">
        {liste.map((s) => (
          <button key={s.id} type="button" className={"sb-chip" + (id === s.id ? " an" : "")} aria-pressed={id === s.id} onClick={() => setId(id === s.id ? null : s.id)}>{s.name}</button>
        ))}
      </div>
      <p className="match-sr sb-status" role="status" aria-live="polite">{text}</p>
      <p className="sb-status" aria-hidden="true">{text}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modell des Stromkreises: Autobahn oder Wasser

const RX0 = 52, RY0 = 52, RX1 = 308, RY1 = 168, RW = RX1 - RX0, RH = RY1 - RY0, UMFANG = 2 * (RW + RH);

/** Punkt und Fahrtrichtung (Grad) auf dem Rechteck, im Uhrzeigersinn ab links oben; u von 0 bis 1 */
function aufRechteck(u: number): { x: number; y: number; w: number } {
  let d = ((u % 1) + 1) % 1 * UMFANG;
  if (d < RW) return { x: RX0 + d, y: RY0, w: 0 };
  d -= RW;
  if (d < RH) return { x: RX1, y: RY0 + d, w: 90 };
  d -= RH;
  if (d < RW) return { x: RX1 - d, y: RY1, w: 180 };
  d -= RW;
  return { x: RX0, y: RY1 - d, w: 270 };
}

const AUTO_FARBEN = ["#d94b4b", "#3b82c4", "#e0a526", "#3aa66b", "#8a5fc7", "#e8742a"];

function Kreis({ modell, offen, caption }: { modell: "auto" | "wasser"; offen: boolean; caption?: string }) {
  const [gesperrt, setGesperrt] = useState(offen);
  const reduziert = useReduziert();
  const t = useRunde(!gesperrt && !reduziert, modell === "auto" ? 9 : 7);
  const auto = modell === "auto";
  const N = auto ? 8 : 22;
  const namen = auto
    ? { antrieb: "Antrieb", verbraucher: "Baustelle", sperre: "Schranke", knopfZu: "Schranke schließen", knopfAuf: "Schranke öffnen" }
    : { antrieb: "Pumpe", verbraucher: "Wasserrad", sperre: "Hahn", knopfZu: "Hahn zudrehen", knopfAuf: "Hahn aufdrehen" };
  // nur der Zustand des Bedienteils, nicht die Folge (sie steht schon im Bild und ist Teil der Antwortsätze)
  const text = `${namen.sperre}: ${gesperrt ? "zu" : "offen"}`;
  const umschalten = () => setGesperrt((g) => !g);
  const taste = (e: ReactKeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); umschalten(); } };
  const rad = reduziert || gesperrt ? 0 : t * 360 * 4;
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? (auto ? "Das Autobahnmodell: Tippe auf die Schranke, um die Straße zu sperren oder freizugeben." : "Das Wassermodell: Tippe auf den Hahn, um ihn zu öffnen oder zu schließen.")}</p>
      <svg className="sb-svg" viewBox="0 0 360 220" role="img" aria-label={`${auto ? "Autobahnmodell" : "Wassermodell"}: ${text}`}>
        {/* Straße bzw. Rohr */}
        <rect x={RX0} y={RY0} width={RW} height={RH} rx="14" fill="none" className={auto ? "sb-strasse" : "sb-rohr"} />
        {auto && <rect x={RX0} y={RY0} width={RW} height={RH} rx="14" fill="none" className="sb-mittellinie" />}
        {!auto && <rect x={RX0} y={RY0} width={RW} height={RH} rx="14" fill="none" className="sb-wasserband" />}
        {/* Richtungspfeile */}
        {[0.125, 0.375, 0.625, 0.875].map((u) => { const p = aufRechteck(u); return <path key={u} d="M -4 -5 L 3 0 L -4 5" className="sb-pfeil" transform={`translate(${p.x} ${p.y}) rotate(${p.w})`} />; })}
        {/* Autos bzw. Tropfen */}
        {Array.from({ length: N }, (_, i) => {
          const p = aufRechteck(i / N + t);
          const nah = (x: number, y: number, rr: number) => Math.hypot(p.x - x, p.y - y) < rr;
          if (nah(RX0, 110, 30) || nah(180, RY0, 26) || nah(RX1, 110, 14)) return null;
          return auto
            ? <rect key={i} x={-8} y={-5} width={16} height={10} rx={3} fill={AUTO_FARBEN[i % AUTO_FARBEN.length]} stroke="rgba(0,0,0,.35)" strokeWidth="1" transform={`translate(${p.x} ${p.y}) rotate(${p.w})`} />
            : <circle key={i} cx={p.x} cy={p.y} r={3.6} className="sb-tropfen" />;
        })}
        {/* Antrieb bzw. Pumpe (links) */}
        <g aria-hidden="true" className="sb-bauteil">
          <rect x={RX0 - 21} y={80} width={42} height={60} rx={8} className="sb-kasten" />
          {auto ? <path d="M -6 0 H 8 M 2 -7 L 9 0 L 2 7" transform={`translate(${RX0} 110)`} className="sb-schub" /> : <g transform={`translate(${RX0} 110)`}><circle r="13" className="sb-pumpe" /><path d="M -7 0 H 7 M 2 -5 L 8 0 L 2 5" className="sb-schub" /></g>}
        </g>
        <text x={RX0 + 30} y={114} className="sb-label" style={{ textAnchor: "start" }}>{namen.antrieb}</text>
        {/* Verbraucher (oben) */}
        <g aria-hidden="true" className="sb-bauteil">
          {auto ? (
            <g transform={`translate(180 ${RY0})`}>
              <rect x={-27} y={-14} width={54} height={28} rx={6} className="sb-kasten warn" />
              <path d="M -17 10 L -5 -10 M -3 10 L 9 -10 M 11 10 L 23 -10" className="sb-streifen" />
            </g>
          ) : (
            <g transform={`translate(180 ${RY0})`}>
              <circle r={21} className="sb-kasten rund" />
              <g transform={`rotate(${rad})`}>{[0, 90, 180, 270].map((a) => <path key={a} d="M 0 0 L 0 -17" transform={`rotate(${a})`} className="sb-speiche" />)}<circle r="3.5" className="sb-nabe" /></g>
            </g>
          )}
        </g>
        <text x={180} y={RY0 + 38} className="sb-label" style={{ textAnchor: "middle" }}>{namen.verbraucher}</text>
        {/* Sperre (rechts): Schranke bzw. Hahn, antippbar */}
        <g role="button" tabIndex={0} aria-pressed={gesperrt} aria-label={`${namen.sperre}: ${gesperrt ? "zu" : "offen"}. Antippen ${gesperrt ? "öffnet" : "schließt"} ihn.`} className="sb-sperre" onClick={umschalten} onKeyDown={taste}>
          <rect x={RX1 - 30} y={78} width={60} height={64} rx={10} fill="transparent" />
          {auto ? (
            gesperrt
              ? <g transform={`translate(${RX1} 110)`}><rect x={-20} y={-4} width={40} height={8} rx={2} className="sb-bar zu" /><path d="M -12 -4 L -4 4 M 0 -4 L 8 4 M 12 -4 L 20 4" className="sb-streifen weiss" /><circle cx={-24} cy={0} r={5} className="sb-pfosten" /></g>
              : <g transform={`translate(${RX1} 110)`}><rect x={26} y={-38} width={6} height={42} rx={2} className="sb-bar auf" /><circle cx={29} cy={6} r={5} className="sb-pfosten" /></g>
          ) : (
            <g transform={`translate(${RX1} 110)`}>
              <circle r={13} className="sb-pumpe" />
              {gesperrt ? <rect x={-20} y={-3.5} width={40} height={7} rx={2} className="sb-bar zu" /> : <rect x={-3.5} y={-20} width={7} height={40} rx={2} className="sb-bar auf" />}
            </g>
          )}
          <text x={RX1 - 30} y={114} className="sb-label" style={{ textAnchor: "end" }}>{namen.sperre}</text>
        </g>
        <text x={180} y={RY1 + 30} className="sb-label hell" style={{ textAnchor: "middle" }}>{auto ? "Straße" : "Rohr"}</text>
      </svg>
      <div className="sb-knoepfe">
        <button type="button" className="sb-knopf" aria-pressed={gesperrt} onClick={umschalten}>{gesperrt ? namen.knopfAuf : namen.knopfZu}</button>
      </div>
      <p className="match-sr sb-status" role="status" aria-live="polite">{text}</p>
      <p className="sb-status" aria-hidden="true">{text}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Schalter und Taster

function Kreischen({ an, art }: { an: boolean; art: "schalter" | "taster" }) {
  // Mini-Stromkreis: Batterie links, Lampe oben, Schalter unten
  return (
    <svg className="sb-svg klein" viewBox="0 0 220 150" aria-hidden="true">
      <path className={"sb-draht" + (an ? " strom" : "")} d="M40 98 V122 H80 M140 122 H190 V40 H134 M40 58 V40 H86" fill="none" />
      <rect x="18" y="58" width="44" height="40" rx="6" className="sb-batterie" />
      <text x="40" y="74" className="sb-pol plus">+</text>
      <text x="40" y="92" className="sb-pol">−</text>
      <Birne x={110} y={40} an={an} r={17} />
      <circle cx="80" cy="122" r="4" className="sb-klemme" /><circle cx="140" cy="122" r="4" className="sb-klemme" />
      {an
        ? <path d="M80 122 H140" className="sb-hebel an" />
        : <path d="M80 122 L134 98" className="sb-hebel" />}
      {art === "taster" && <g><path d={an ? "M110 122 V108" : "M108 110 V92"} className="sb-hebel duenn" /><rect x={an ? 98 : 96} y={an ? 100 : 84} width="24" height="8" rx="3" className="sb-druck" /></g>}
    </svg>
  );
}

function SchalterTaster({ typ, caption }: { typ: "schalter" | "taster" | "beide"; caption?: string }) {
  const [schalterAn, setSchalterAn] = useState(false);
  const [tasterAn, setTasterAn] = useState(false);
  const zeigeS = typ !== "taster", zeigeT = typ !== "schalter";
  const taste = (e: ReactKeyboardEvent<HTMLButtonElement>, wert: boolean) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); setTasterAn(wert); } };
  const text = [
    zeigeS ? `Schalter: ${schalterAn ? "an" : "aus"}.` : "",
    zeigeT ? `Taster: ${tasterAn ? "gedrückt" : "nicht gedrückt"}.` : "",
  ].filter(Boolean).join(" ");
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? (typ === "beide" ? "Probiere beide aus: Tippe den Schalter an. Halte den Taster gedrückt und lass ihn wieder los." : typ === "schalter" ? "Tippe den Schalter an." : "Halte den Taster gedrückt und lass ihn wieder los.")}</p>
      <div className="sb-paar">
        {zeigeS && (
          <div className="sb-teil">
            <Kreischen an={schalterAn} art="schalter" />
            <button type="button" className={"sb-knopf gross" + (schalterAn ? " an" : "")} aria-pressed={schalterAn} onClick={() => setSchalterAn((a) => !a)}>Schalter: {schalterAn ? "an" : "aus"}</button>
          </div>
        )}
        {zeigeT && (
          <div className="sb-teil">
            <Kreischen an={tasterAn} art="taster" />
            <button type="button" className={"sb-knopf gross sb-taster" + (tasterAn ? " an" : "")} aria-pressed={tasterAn} aria-label={`Taster, gedrückt halten. Er ist ${tasterAn ? "gedrückt" : "nicht gedrückt"}.`}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); setTasterAn(true); }} onPointerUp={() => setTasterAn(false)} onPointerCancel={() => setTasterAn(false)} onLostPointerCapture={() => setTasterAn(false)}
              onKeyDown={(e) => taste(e, true)} onKeyUp={(e) => taste(e, false)} onBlur={() => setTasterAn(false)} onContextMenu={(e) => e.preventDefault()}>
              Taster: {tasterAn ? "gedrückt" : "loslassen"}
            </button>
          </div>
        )}
      </div>
      <p className="match-sr sb-status" role="status" aria-live="polite">{text}</p>
      {/* Statuszeile nur für Vorlesehilfe: der Zustand steht schon in Knöpfen und Regler */}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Schmelzsicherung

const GERAETE = [
  { name: "Lampe", farbe: "#e6c34a" }, { name: "Radio", farbe: "#6aa6d6" }, { name: "Toaster", farbe: "#e8864a" }, { name: "Wasserkocher", farbe: "#d9695f" }, { name: "Heizlüfter", farbe: "#b36bd0" },
];
const SCHWELLE = 4;

function Sicherung({ start, caption }: { start: number; caption?: string }) {
  const [n, setN] = useState(Math.max(0, Math.min(GERAETE.length, start)));
  const [kaputt, setKaputt] = useState(start >= SCHWELLE);
  const aendern = (wert: number) => { setN(wert); if (wert >= SCHWELLE) setKaputt(true); };
  const an = kaputt ? 0 : n;
  const heiss = kaputt ? 0 : an / (SCHWELLE - 1);
  const drahtFarbe = heiss < 0.34 ? "#9aa0a8" : heiss < 0.67 ? "#e8964a" : "#ff5a36";
  // Statuszeile nur mit dem, was der Regler schon zeigt: Zustand des Drahts und seine Folgen (warm, heiß, durchgebrannt, unterbrochen) bleiben dem Bild und der Antwort überlassen
  const text = kaputt ? "Alle Geräte sind aus." : an === 0 ? "Kein Gerät eingeschaltet." : an === 1 ? "Ein Gerät eingeschaltet." : `${an} Geräte eingeschaltet.`;
  return (
    <div className="ct-strom sb-bild">
      <p className="pb-caption">{caption ?? "Schalte immer mehr Geräte an der Steckdosenleiste ein. Was passiert mit dem dünnen Draht in der Sicherung?"}</p>
      <svg className="sb-svg" viewBox="0 0 360 200" role="img" aria-label={`Steckdosenleiste mit Geräten und Schmelzsicherung. ${text}`}>
        {/* Steckdosenleiste */}
        <rect x="14" y="70" width="190" height="34" rx="8" className="sb-leiste" aria-hidden="true" />
        {GERAETE.map((g, i) => {
          const x = 24 + i * 36;
          const ein = i < an;
          return (
            <g key={g.name} aria-hidden="true">
              <rect x={x} y={78} width={26} height={18} rx={3} className="sb-dose" />
              <rect x={x - 1} y={ein ? 36 : 44} width={28} height={30} rx={5} fill={ein ? g.farbe : "var(--surface-2)"} stroke="var(--ink)" strokeWidth="1.8" strokeOpacity={ein ? 0.9 : 0.45} />
              <text x={x + 13} y={ein ? 56 : 64} className={"sb-geraet" + (ein ? " an" : "")}>{g.name.slice(0, 2)}</text>
            </g>
          );
        })}
        {GERAETE.map((g, i) => <text key={g.name} x={37 + i * 36} y={124} className="sb-label klein" aria-hidden="true">{g.name === "Wasserkocher" ? "Kocher" : g.name === "Heizlüfter" ? "Heizer" : g.name}</text>)}
        {/* Leitung zur Sicherung */}
        <path d="M204 87 H238" className={"sb-draht" + (an > 0 ? " strom" : "")} fill="none" />
        {/* Sicherung: Glasröhrchen mit Draht */}
        <g aria-hidden="true">
          <rect x="238" y="70" width="104" height="34" rx="8" className="sb-glasrohr" />
          <rect x="228" y="74" width="16" height="26" rx="4" className="sb-kappe" /><rect x="336" y="74" width="16" height="26" rx="4" className="sb-kappe" />
          {kaputt ? (
            <g>
              <path d="M246 87 H278 l6 -6" stroke="#6b6f76" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M334 87 H302 l-6 6" stroke="#6b6f76" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M288 80 l4 -6 M293 88 l7 -2 M288 96 l4 6" stroke="#ff5a36" strokeWidth="2" strokeLinecap="round" />
              <rect x="238" y="70" width="104" height="34" rx="8" fill="rgba(60,50,40,.28)" />
            </g>
          ) : (
            <g>
              {heiss > 0.5 && <rect x="246" y="78" width="88" height="18" rx="9" fill="#ff7a3a" opacity={0.18 + 0.35 * heiss} />}
              <path d="M246 87 H334" stroke={drahtFarbe} strokeWidth={2.6} strokeLinecap="round" />
            </g>
          )}
        </g>
        <path d="M352 87 H356 V150 H14 V104" className="sb-draht" fill="none" opacity={an > 0 ? 1 : 0.55} />
        <text x="290" y="60" className="sb-label" aria-hidden="true">Schmelzsicherung</text>
        <text x="290" y="124" className="sb-label hell" aria-hidden="true">dünner Draht</text>
        {kaputt && <text x="290" y="144" className="sb-label warn" aria-hidden="true">durchgebrannt</text>}
      </svg>
      <div className="sb-regler">
        <label htmlFor="sb-geraete">Eingeschaltete Geräte: <strong>{kaputt ? 0 : n}</strong></label>
        <input id="sb-geraete" type="range" min={0} max={GERAETE.length} step={1} value={kaputt ? 0 : n} disabled={kaputt} aria-valuetext={`${n} Geräte eingeschaltet`} onChange={(e) => aendern(Number(e.target.value))} />
      </div>
      {kaputt && <div className="sb-knoepfe"><button type="button" className="sb-knopf" onClick={() => { setKaputt(false); setN(1); }}>Neue Sicherung einsetzen</button></div>}
      <p className="match-sr sb-status" role="status" aria-live="polite">{text}</p>
      {/* Statuszeile nur für Vorlesehilfe: der Zustand steht schon in Knöpfen und Regler */}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Quellen und Typenschild (Anzeige)

function QuelleZeichnung({ q, wert }: { q: StromQuelleArt; wert: boolean }) {
  const w = QUELLEN[q].wert;
  const T = (x: number, y: number, rot = 0, kl = false, dunkel = false) => (wert ? <text x={x} y={y} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} className={"sb-wert" + (kl ? " klein" : "") + (dunkel ? " dunkel" : "")} style={dunkel ? { fill: "#1d2430", stroke: "none" } : undefined}>{w}</text> : null);
  switch (q) {
    case "mignon": return (
      <g><rect x="52" y="18" width="16" height="10" rx="2" fill="#b9bec4" stroke="var(--ink)" strokeWidth="1.5" /><rect x="40" y="26" width="40" height="104" rx="6" fill="#2f3b52" stroke="var(--ink)" strokeWidth="2" />
        <rect x="40" y="26" width="40" height="22" rx="6" fill="#d9a62e" /><text x="60" y="42" className="sb-pol plus">+</text><text x="60" y="124" className="sb-pol hell">−</text>{T(60, 94, -90)}</g>);
    case "flach": return (
      <g><path d="M36 34 q0 -22 10 -22 q10 0 10 22" fill="none" stroke="#c9a23a" strokeWidth="5" strokeLinecap="round" /><path d="M64 34 q0 -22 10 -22 q10 0 10 22" fill="none" stroke="#c9a23a" strokeWidth="5" strokeLinecap="round" />
        <rect x="26" y="34" width="68" height="96" rx="4" fill="#5b4a3a" stroke="var(--ink)" strokeWidth="2" /><rect x="26" y="34" width="68" height="20" fill="#d9a62e" /><text x="46" y="50" className="sb-pol plus">+</text><text x="76" y="50" className="sb-pol">−</text>{T(60, 96, 0)}</g>);
    case "block": return (
      <g><circle cx="46" cy="30" r="7" fill="#b9bec4" stroke="var(--ink)" strokeWidth="1.5" /><path d="M66 22 h12 l4 8 l-4 8 h-12 l-4 -8z" fill="#b9bec4" stroke="var(--ink)" strokeWidth="1.5" />
        <rect x="34" y="36" width="52" height="94" rx="5" fill="#222a36" stroke="var(--ink)" strokeWidth="2" /><rect x="34" y="36" width="52" height="16" fill="#d9a62e" />{T(60, 98, -90)}</g>);
    case "knopf": return (
      <g><circle cx="60" cy="78" r="46" fill="#cfd4da" stroke="var(--ink)" strokeWidth="2" /><circle cx="60" cy="78" r="36" fill="#e4e7ea" stroke="#9aa0a8" strokeWidth="1.5" /><text x="60" y="62" className="sb-pol plus dunkel">+</text>{T(60, 92, 0, false, true)}</g>);
    case "steckdose": return (
      <g><rect x="18" y="26" width="84" height="84" rx="14" fill="#f2f2ee" stroke="var(--ink)" strokeWidth="2" /><circle cx="60" cy="68" r="31" fill="#e6e6e0" stroke="#b7b7ae" strokeWidth="1.5" /><circle cx="46" cy="68" r="5.5" fill="#2b2b2b" /><circle cx="74" cy="68" r="5.5" fill="#2b2b2b" /><rect x="56" y="38" width="8" height="6" rx="1" fill="#a8a8a0" /><rect x="56" y="92" width="8" height="6" rx="1" fill="#a8a8a0" />{T(60, 124, 0, false, true)}</g>);
    case "dynamo": return (
      <g><circle cx="86" cy="86" r="32" fill="none" stroke="var(--ink)" strokeWidth="4" strokeOpacity=".7" /><path d="M86 54 v64 M54 86 h64 M63 63 l46 46 M109 63 l-46 46" stroke="var(--ink)" strokeOpacity=".25" strokeWidth="1.5" />
        <rect x="26" y="68" width="48" height="36" rx="10" fill="#4a5568" stroke="var(--ink)" strokeWidth="2" /><rect x="68" y="78" width="12" height="16" rx="3" fill="#b9bec4" stroke="var(--ink)" strokeWidth="1.5" /><path d="M26 86 h-12 v36" fill="none" stroke="var(--ink)" strokeWidth="2.5" />{T(50, 90, 0, true)}</g>);
  }
}

function Quelle({ quelle, wert, caption }: { quelle: StromQuelleArt; wert: boolean; caption?: string }) {
  const q = QUELLEN[quelle];
  return (
    <figure className="ct-strom sb-quelle">
      <svg className="sb-svg quelle ct-svg" viewBox="0 0 120 140" role="img" aria-label={`${q.name}${wert ? `, Angabe ${q.wert}` : ""}`}><QuelleZeichnung q={quelle} wert={wert} /></svg>
      {(caption ?? q.name) && <figcaption>{(caption ?? q.name).replace(/(\d)-V-/g, "$1\u2011V\u2011")}</figcaption>}
    </figure>
  );
}

function Schild({ titel, zeilen, caption }: { titel: string; zeilen: [string, string][]; caption?: string }) {
  const h = 52 + zeilen.length * 26;
  return (
    <figure className="ct-strom sb-schild">
      <svg className="sb-svg schild ct-svg" viewBox={`0 0 280 ${h}`} role="img" aria-label={`Typenschild ${titel}: ${zeilen.map(([k, v]) => `${k} ${v}`).join(", ")}`}>
        <rect x="3" y="3" width="274" height={h - 6} rx="10" className="sb-platte" />
        <circle cx="16" cy="16" r="3" className="sb-niete" /><circle cx="264" cy="16" r="3" className="sb-niete" /><circle cx="16" cy={h - 16} r="3" className="sb-niete" /><circle cx="264" cy={h - 16} r="3" className="sb-niete" />
        <text x="140" y="31" className="sb-titel" style={{ textAnchor: "middle" }}>{titel}</text>
        <path d={`M24 40 H256`} className="sb-trenn" />
        {zeilen.map(([k, v], i) => (
          <g key={k + i}><text x="26" y={62 + i * 26} className="sb-zeile">{k}</text><text x="254" y={62 + i * 26} className="sb-zeile fett" style={{ textAnchor: "end" }}>{v}</text></g>
        ))}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

