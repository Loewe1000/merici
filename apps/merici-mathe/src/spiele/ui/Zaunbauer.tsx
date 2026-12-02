// Zaunbauer (Klasse 5, Kapitel 4). Regeln und Aufgaben: ../zaunbauer.ts.
// Bedienung ohne Ziehen: Schieber oder − und + stellt die Seite ein, Fläche und Zaun werden live gezeigt. Eine Tabelle sammelt
// die Versuche. „Das ist …“ gibt die Wahl ab.
import { useMemo, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, leseZahl, useRunden, zufall, type Runden } from "./runden";
import { ZAUNBAUER_RUNDEN, beurteile, erzeugeZaunRunden, gesuchtName, knopfText, mussRechnen, pruefeEintrag, type ZaunRunde } from "../zaunbauer";
import "./zaunbauer.css";

function Zeichnung({ runde, index }: { runde: ZaunRunde; index: number }) {
  const o = runde.optionen[index];
  const wand = runde.modus === "hauswand";
  // Breite waagerecht (a), Länge senkrecht (b); bei der Hauswand: Tiefe (a) senkrecht, Breite an der Wand (b) waagerecht
  const w = wand ? o.b : o.a, h = wand ? o.a : o.b;
  const m = runde.maxSeite;
  const links = 1.2, rechts = 3.4, oben = wand ? 2.2 : 1.0, unten = 2.2;
  const x0 = links, y0 = oben;
  const breite = links + m + rechts, hoehe = oben + m + unten;
  const gitter = Array.from({ length: m + 1 }, (_, i) => i);
  return (
    <svg className="zb-svg" viewBox={`0 0 ${breite} ${hoehe}`} role="img" aria-label={`Rechteck mit ${w} m Breite und ${h} m Höhe`}>
      {gitter.map((i) => (
        <g key={i}>
          <line x1={x0 + i} x2={x0 + i} y1={y0} y2={y0 + m} className="zb-gitter" />
          <line x1={x0} x2={x0 + m} y1={y0 + i} y2={y0 + i} className="zb-gitter" />
        </g>
      ))}
      <rect x={x0} y={y0} width={w} height={h} className="zb-flaeche" />
      {wand
        ? <>
          <rect x={x0 - 0.5} y={y0 - 0.55} width={w + 1} height={0.55} className="zb-wand" />
          <polyline points={`${x0},${y0} ${x0},${y0 + h} ${x0 + w},${y0 + h} ${x0 + w},${y0}`} className="zb-zaun" />
          <text x={x0 + w / 2} y={y0 - 0.7} className="zb-etikett">Hauswand</text>
        </>
        : <rect x={x0} y={y0} width={w} height={h} className="zb-zaun zb-zu" />}
      <text x={x0 + w / 2} y={y0 + h + 1.0} className="zb-mass">{w} m</text>
      <text x={x0 + w + 0.5} y={y0 + h / 2 + 0.3} className="zb-mass zb-rechts">{h} m</text>
    </svg>
  );
}

function Brett({ runde, r }: { runde: ZaunRunde; r: Runden }) {
  const [index, setIndex] = useState(0);
  const [gesehen, setGesehen] = useState<number[]>([0]);
  const [eingetragen, setEingetragen] = useState<number[]>([]);
  const [eingabe, setEingabe] = useState("");
  const rechnen = mussRechnen(runde);
  const sperre = r.wartet || r.vorbei;
  const n = runde.optionen.length;
  const o = runde.optionen[index];
  const flaecheMode = runde.modus === "flaeche";

  const setze = (i: number) => {
    if (sperre) return;
    const k = Math.max(0, Math.min(n - 1, i));
    setIndex(k);
    setEingabe("");
    setGesehen((g) => (g.includes(k) ? g : [...g, k]));
  };
  const eintragen = () => {
    if (sperre) return;
    const z = leseZahl(eingabe);
    if (z === null) { r.info("Schreibe eine Zahl ohne Einheit."); return; }
    const p = pruefeEintrag(runde, o, z);
    if (!p.ok) { r.daneben(p.hinweis); return; }
    setEingetragen((e) => (e.includes(index) ? e : [...e, index]));
    setEingabe("");
    r.gut("Stimmt. Der Versuch steht in der Tabelle.");
  };
  const abgeben = () => {
    if (sperre) return;
    if (rechnen && !eingetragen.includes(index)) { r.info(`Trage zuerst ein, wie groß die ${gesuchtName(runde) === "Zaun" ? "Zaunlänge" : "Fläche"} hier ist.`); return; }
    const u = beurteile(runde, index, rechnen ? eingetragen : gesehen);
    if (u.ok) r.richtig(u.text); else r.falsch(u.hinweis);
  };
  const seiteName = runde.modus === "hauswand" ? "Tiefe" : "Breite";
  const andere = runde.modus === "hauswand" ? "Breite an der Wand" : "Länge";
  const versuche = [...(rechnen ? eingetragen : gesehen)].sort((x, y) => x - y).map((i) => runde.optionen[i]);
  const schonEingetragen = eingetragen.includes(index);
  const satz = flaecheMode ? "Welches Rechteck braucht den kürzesten Zaun?" : "Baue ein Rechteck mit möglichst viel Fläche.";
  const angaben = runde.modus === "umfang" ? `Du hast ${runde.vorgabe} m Zaun rundherum.`
    : runde.modus === "hauswand" ? `Du hast ${runde.vorgabe} m Zaun. Die Hauswand ist eine Seite und braucht keinen Zaun.`
    : `Die Weide soll ${runde.vorgabe} m² groß sein.`;

  return (
    <div className="zb-brett">
      <Auftrag angaben={angaben}>{satz}</Auftrag>
      <Rueckmeldung r={r} />

      <div className="zb-live" aria-live="polite">
        <div className="zb-box"><span className="zb-name">{seiteName}</span><b>{o.a} m</b></div>
        <div className="zb-box"><span className="zb-name">{andere}</span><b>{o.b} m</b></div>
        {rechnen
          ? <div className={"zb-box zb-ergebnis" + (flaecheMode ? " zaun" : " flaeche")}><span className="zb-name">{gesuchtName(runde)}</span><b>{schonEingetragen ? `${flaecheMode ? o.zaun : o.flaeche} ${flaecheMode ? "m" : "m²"}` : "?"}</b></div>
          : <div className={"zb-box zb-ergebnis" + (flaecheMode ? "" : " flaeche")}><span className="zb-name">Fläche</span><b>{o.flaeche} m²</b></div>}
        {flaecheMode
          ? (rechnen ? <div className="zb-box"><span className="zb-name">Fläche (fest)</span><b>{o.flaeche} m²</b></div> : <div className="zb-box zb-ergebnis zaun"><span className="zb-name">Zaun</span><b>{o.zaun} m</b></div>)
          : <div className="zb-box"><span className="zb-name">Zaun (fest)</span><b>{o.zaun} m</b></div>}
      </div>

      <Zeichnung runde={runde} index={index} />

      {rechnen && (
        <form className="zb-eintrag" onSubmit={(e) => { e.preventDefault(); eintragen(); }}>
          <label>{gesuchtName(runde) === "Zaun" ? "Zaunlänge in m" : "Fläche in m²"}
            <input inputMode="numeric" autoComplete="off" value={eingabe} onChange={(e) => setEingabe(e.target.value)} disabled={sperre || schonEingetragen} />
          </label>
          <button type="submit" className="button" disabled={sperre || schonEingetragen || eingabe.trim() === ""}>Eintragen</button>
        </form>
      )}

      <div className="zb-regler">
        <button type="button" className="button sm-knopf" onClick={() => setze(index - 1)} disabled={sperre || index <= 0} aria-label={`${seiteName} kleiner`}><Minus size={20} aria-hidden="true" /></button>
        <input
          type="range" min={0} max={n - 1} step={1} value={index} disabled={sperre}
          onChange={(e) => setze(Number(e.target.value))}
          aria-label={`${seiteName} einstellen`} aria-valuetext={`${seiteName} ${o.a} m`}
        />
        <button type="button" className="button sm-knopf" onClick={() => setze(index + 1)} disabled={sperre || index >= n - 1} aria-label={`${seiteName} größer`}><Plus size={20} aria-hidden="true" /></button>
      </div>

      <div className="zb-versuche">
        <ul className="zb-liste">
          {versuche.map((v) => (
            <li key={v.a} className={v.a === o.a ? "aktuell" : ""}>
              <span>{v.a} m · {v.b} m</span>
              <b>{flaecheMode ? `Zaun ${v.zaun} m` : `${v.flaeche} m²`}</b>
            </li>
          ))}
        </ul>
      </div>

      <Knopfleiste>
        <button type="button" className="button primary" onClick={abgeben} disabled={sperre}><Check size={18} aria-hidden="true" /> {knopfText(runde)}</button>
      </Knopfleiste>
    </div>
  );
}

export function Zaunbauer({ stufe, onFertig }: SoloProps) {
  const cfg = ZAUNBAUER_RUNDEN[stufe];
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 2200 });
  const runden = useMemo(() => erzeugeZaunRunden(stufe, zufall()), [stufe]);
  return (
    <div className="zb">
      <RundenKopf r={r} />
      <Brett key={r.runde} runde={runden[Math.min(r.runde, runden.length - 1)]} r={r} />
    </div>
  );
}
