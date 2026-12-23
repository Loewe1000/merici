// Kennwert-Schmiede (Kl. 11 · Kap. 1), Oberfläche. Logik: ../kennwert-schmiede.ts. Das Kind wählt einen Punkt (antippen)
// und schiebt ihn mit −5, −1, +1, +5 oder tippt eine Stelle auf dem Strahl an. Rechts zeigen Kennwerte live, was noch fehlt.
// Ist alles erfüllt, ist der Auftrag geschafft. Kein Ziehen nötig, alle Knöpfe mindestens 44 px.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag as AuftragKarte, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, mischen, useRunden, zahl, zufall, type Runden } from "./runden";
import { KENNWERT_TEXT, PRUEFUNGEN, RUNDEN, VORHERSAGE, baueAuftraege, kennwerte, pruefe, richtung, wertText, type Auftrag, type Pruefung, type Stufe } from "../kennwert-schmiede";
import "./kennwert-schmiede.css";

const B = 640;
const RAND = { l: 24, r: 24 };
const SPUR = 40; // Höhe je gestapeltem Punkt
const R = 18;

const buchstabe = (i: number) => String.fromCharCode(65 + i);

function Strahl({ a, punkte, sel, onWahl, onStelle, ruhe, marken }: {
  a: Auftrag; punkte: number[]; sel: number; onWahl: (i: number) => void; onStelle: (i: number, v: number) => void; ruhe: boolean; marken: boolean;
}) {
  const n = punkte.length;
  const hoehe = 24 + n * SPUR * 0.75 + 56;
  const basis = hoehe - 44;
  const sx = (B - RAND.l - RAND.r) / (a.max - a.min);
  const px = (v: number) => RAND.l + (v - a.min) * sx;
  const teil = a.max - a.min <= 20 ? 2 : a.max - a.min <= 40 ? 5 : 10;
  const ticks: number[] = [];
  for (let v = a.min; v <= a.max; v += teil) ticks.push(v);
  // auch nahe Punkte stapeln, sonst verdeckt einer den anderen: je Punkt die unterste freie Lage
  const stapel: number[] = [];
  punkte.forEach((p, i) => {
    let lage = 0;
    while (punkte.slice(0, i).some((q, j) => stapel[j] === lage && Math.abs(px(q) - px(p)) < 2 * R)) lage++;
    stapel.push(lage);
  });
  const k = kennwerte(punkte);
  const zeigeMittel = marken && a.ziele.some((z) => z.kennwert === "mittel");
  const zeigeMedian = marken && a.ziele.some((z) => z.kennwert === "median");
  const hoeheStapel = SPUR * 0.75;

  const druck = useRef<[number, number] | null>(null);
  /** gezogener Punkt */
  const zug = useRef<number | null>(null);
  const stelle = (e: React.PointerEvent<SVGElement>) => {
    const svg = e.currentTarget.closest("svg");
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * B;
    return Math.min(a.max, Math.max(a.min, Math.round(a.min + (x - RAND.l) / sx)));
  };
  const tippe = (e: React.PointerEvent<SVGRectElement>) => {
    const d = druck.current;
    druck.current = null;
    if (ruhe || !d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return;
    const v = stelle(e);
    if (v != null) onStelle(sel, v);
  };

  return (
    <svg viewBox={`0 0 ${B} ${hoehe}`} className={"ks-svg" + (ruhe ? "" : " ziehbar")} role="img" aria-label="Zahlenstrahl mit den Punkten">
      <rect x={0} y={0} width={B} height={hoehe} className="ks-flaeche" onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={tippe} />
      {ticks.map((v) => (
        <g key={v}>
          <line x1={px(v)} x2={px(v)} y1={basis - 5} y2={basis + 6} className="ks-tick" />
          <text x={px(v)} y={basis + 24} textAnchor="middle" className="ks-ticktext">{v}</text>
        </g>
      ))}
      <line x1={RAND.l - 6} x2={B - RAND.r + 6} y1={basis} y2={basis} className="ks-achse" />
      {zeigeMedian && <polygon points={`${px(k.median)},${basis + 6} ${px(k.median) + 8},${basis + 14} ${px(k.median)},${basis + 22} ${px(k.median) - 8},${basis + 14}`} className="ks-median"><title>Median</title></polygon>}
      {zeigeMittel && <polygon points={`${px(k.mittel)},${basis + 4} ${px(k.mittel) + 9},${basis + 20} ${px(k.mittel) - 9},${basis + 20}`} className="ks-mittel"><title>Mittelwert</title></polygon>}
      {punkte.map((p, i) => {
        const cy = basis - R - 4 - stapel[i] * hoeheStapel;
        const geaendert = p !== a.start[i];
        return (
          <g key={i} className={"ks-punkt" + (i === sel ? " gewaehlt" : "") + (geaendert && a.verschieben !== null ? " geaendert" : "")} onClick={(e) => { e.stopPropagation(); onWahl(i); }}
            onPointerDown={(e) => { onWahl(i); if (ruhe) return; zug.current = i; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (ruhe || zug.current !== i) return; const v = stelle(e); if (v != null) onStelle(i, v); }}
            onPointerUp={() => { zug.current = null; }} onPointerCancel={() => { zug.current = null; }}>
            <circle cx={px(p)} cy={cy} r={R + 6} className="ks-treff" />
            <circle cx={px(p)} cy={cy} r={R} className="ks-kreis" />
            <text x={px(p)} y={cy + 5} textAnchor="middle" className="ks-buchstabe">{buchstabe(i)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Schmiede({ auftrag, r }: { auftrag: Auftrag; r: Runden }) {
  const budget = PRUEFUNGEN[auftrag.stufe];
  const live = budget === null;
  const [punkte, setPunkte] = useState<number[]>(auftrag.start);
  const [sel, setSel] = useState(0);
  const [gepruft, setGepruft] = useState<Pruefung | null>(null);
  const [anzahl, setAnzahl] = useState(0);
  const [frei, setFrei] = useState(auftrag.stufe !== 3 || r.runde > 0); // die Vorhersagefrage kommt nur im ersten Auftrag
  const optionen = useMemo(() => mischen(zufall(auftrag.beispiel.reduce((a, b) => a * 31 + b, 7)), VORHERSAGE.optionen.map((o, i) => ({ ...o, i }))), [auftrag]);
  const fertig = useRef(false);
  const zuletzt = useRef<string | null>(null);
  const aktuell = useMemo(() => pruefe(auftrag, punkte), [auftrag, punkte]);
  const p = live ? aktuell : gepruft;
  const ruhe = r.wartet || r.vorbei;
  const gesperrt = ruhe || !frei;

  const setze = (i: number, v: number) => setPunkte((ps) => ps.map((q, j) => (j === i ? Math.min(auftrag.max, Math.max(auftrag.min, v)) : q)));
  const schiebe = (d: number) => { if (!gesperrt) setze(sel, punkte[sel] + d); };

  // Meldungen zu den Regeln (nur wenn die Kennwerte schon stimmen)
  const regelMeldung = (q: Pruefung): boolean => {
    if (q.kennwerteOk && !q.verschiedenOk) { r.info("Zwei Punkte haben denselben Wert. In diesem Auftrag darf jeder Wert nur einmal vorkommen."); return true; }
    if (q.kennwerteOk && !q.veraendertOk) { r.info(`Die Kennwerte stimmen, aber du hast ${q.veraendert} Punkte bewegt. Erlaubt sind höchstens ${auftrag.verschieben}.`); return true; }
    return false;
  };

  useEffect(() => {
    if (!live || fertig.current) return;
    if (aktuell.ok) { fertig.current = true; r.richtig("Geschafft. Alle Kennwerte stimmen."); }
    else regelMeldung(aktuell);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, aktuell.ok, aktuell.kennwerteOk, aktuell.verschiedenOk, aktuell.veraendertOk, aktuell.veraendert]);

  const pruefen = () => {
    if (ruhe || live || budget === null) return;
    const stand = punkte.join(",");
    if (zuletzt.current === stand) { r.info("Du hast nichts geändert. Verschiebe erst einen Punkt."); return; }
    zuletzt.current = stand;
    const q = aktuell;
    const n = anzahl + 1;
    setAnzahl(n);
    setGepruft(q);
    if (q.ok) { fertig.current = true; r.richtig(`Geschafft mit ${n} ${n === 1 ? "Prüfung" : "Prüfungen"}.`); return; }
    if (n >= budget) {
      r.info(`Alle Prüfungen sind verbraucht. Eine Lösung wäre gewesen: ${auftrag.beispiel.map((v, i) => `${buchstabe(i)} = ${v}`).join(", ")}.`);
      r.beenden(false);
      return;
    }
    if (!regelMeldung(q)) r.info("Noch nicht. Rechne nach und verschiebe gezielt.");
  };

  const regeln: string[] = [];
  if (auftrag.verschieden) regeln.push("Jeder Wert nur einmal.");
  if (auftrag.verschieben !== null) regeln.push(`Höchstens ${auftrag.verschieben} Punkte bewegen.`);
  const aufgabe = auftrag.stufe === 3
    ? "Bewege höchstens zwei Punkte, sodass alle Kennwerte die Zielwerte haben."
    : live ? "Verschiebe die Punkte, bis alle Kennwerte die Zielwerte haben." : "Verschiebe die Punkte auf die Zielwerte. Die Kennwerte siehst du erst nach dem Prüfen, rechne vorher.";
  const hatQuartil = auftrag.ziele.some((z) => z.kennwert === "q1" || z.kennwert === "q3");

  return (
    <div className="ks">
      <RundenKopf r={r} />
      <AuftragKarte
        angaben={frei && regeln.length > 0 ? regeln.join(" ") : undefined}
        kennzahl={!live && budget !== null ? <span>Prüfungen übrig: <strong>{budget - anzahl}</strong></span> : undefined}
      ><RichText text={frei ? aufgabe : VORHERSAGE.frage} /></AuftragKarte>
      <Rueckmeldung r={r} />
      {!frei && (
        <div className="ks-frage" role="group" aria-label="Vorhersage">
          {optionen.map((o) => (
            <button key={o.i} type="button" className="button ks-option" disabled={ruhe} onClick={() => { if (o.richtig) { setFrei(true); r.gut("Richtig. Nutze das für den Auftrag."); } else r.info(o.warum); }}>{o.text}</button>
          ))}
        </div>
      )}
      <div className="ks-bereich">
        <div className="ks-links">
          <div className="sm-brett ks-brett">
            <Strahl a={auftrag} punkte={punkte} sel={sel} onWahl={setSel} onStelle={setze} ruhe={gesperrt} marken={live} />
          </div>
          <div className="ks-chips" role="group" aria-label="Punkt wählen">
            {punkte.map((v, i) => (
              <button key={i} type="button" className={"button ks-chip" + (i === sel ? " gewaehlt" : "")} aria-pressed={i === sel} disabled={gesperrt} onClick={() => setSel(i)}>
                <b>{buchstabe(i)}</b> {zahl(v)}
              </button>
            ))}
          </div>
          <div className="ks-schieben" role="group" aria-label={`Punkt ${buchstabe(sel)} verschieben`}>
            {[-5, -1, 1, 5].map((d) => (
              <button key={d} type="button" className="button ks-knopf" disabled={gesperrt || (d > 0 ? punkte[sel] >= auftrag.max : punkte[sel] <= auftrag.min)} onClick={() => schiebe(d)}>
                {d > 0 ? "+" + d : "−" + Math.abs(d)}
              </button>
            ))}
          </div>
        </div>
        <div className="ks-tafel" role="table" aria-label="Kennwerte">
          <div className="ks-zeile ks-kopf" role="row"><span role="columnheader">Kennwert</span><span role="columnheader">{live ? "jetzt" : "geprüft"}</span><span role="columnheader">Ziel</span><span role="columnheader" className="ks-st"> </span></div>
          {auftrag.ziele.map((zl, k) => {
            const z = p?.zeilen[k];
            return (
              <div key={zl.kennwert} className={"ks-zeile" + (z?.ok ? " ok" : "")} role="row">
                <span role="cell">{KENNWERT_TEXT[zl.kennwert]}</span>
                <span role="cell" className="ks-zahl">{z ? wertText(z.ist) : "?"}</span>
                <span role="cell" className="ks-zahl">{wertText(zl.wert)}</span>
                <span role="cell" className="ks-st">{!z ? "" : z.ok ? <Check size={20} aria-label="passt" /> : <span className="ks-rich">{richtung(z)}</span>}</span>
              </div>
            );
          })}
          {auftrag.verschieben !== null && (
            <div className={"ks-zeile" + (aktuell.veraendertOk ? " ok" : " schlecht")} role="row">
              <span role="cell">bewegte Punkte</span>
              <span role="cell" className="ks-zahl">{aktuell.veraendert}</span>
              <span role="cell" className="ks-zahl">≤ {auftrag.verschieben}</span>
              <span role="cell" className="ks-st">{aktuell.veraendertOk ? <Check size={20} aria-label="passt" /> : <span className="ks-rich">zu viele</span>}</span>
            </div>
          )}
        </div>
      </div>
      <Knopfleiste>
        <button type="button" className="button" disabled={gesperrt} onClick={() => { setPunkte(auftrag.start); setGepruft(null); }}>
          <RotateCcw size={18} aria-hidden="true" /> Zum Start
        </button>
        {!live && <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}><Check size={20} aria-hidden="true" /> Prüfen</button>}
      </Knopfleiste>
      {(hatQuartil || live) && (
        <Tipp offen={live}>
          {hatQuartil && <p className="ks-legende">Quartile: Median der unteren und der oberen Hälfte, bei ungerader Anzahl ohne den Median.</p>}
          {live && <p className="ks-legende"><span className="ks-sym mittel" aria-hidden="true" /> Mittelwert <span className="ks-sym median" aria-hidden="true" /> Median</p>}
        </Tipp>
      )}
    </div>
  );
}

export function KennwertSchmiede({ stufe, onFertig }: SoloProps) {
  const auftraege = useMemo(() => baueAuftraege(stufe as Stufe, RUNDEN, zufall()), [stufe]);
  const r = useRunden({ runden: RUNDEN, fehler: 0, onFertig, pause: 2200 });
  return <Schmiede key={r.runde} auftrag={auftraege[Math.min(r.runde, RUNDEN - 1)]} r={r} />;
}
