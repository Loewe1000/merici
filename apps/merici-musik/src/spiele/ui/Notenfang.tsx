// Notenfang (Oberfläche). Regeln, Texte und Tests: ../notenfang.ts. Glühwürmchen fliegen von rechts zum Tor am Notenschlüssel, das
// Kind tippt den Notennamen. Bedienung: Antippen oder die Tasten c d e f g a h; Anhalten mit P oder Esc oder der Taste „Spiel anhalten“
// (nie die Leertaste). Ohne Ton komplett spielbar; der Ton ist ein Zusatz (Lautsprecher-Taste, Standard aus).
//
// Flugbahn: Das Notensystem ist ein ruhiges, unveränderliches SVG. Das vorderste Glühwürmchen ist ein eigener SVG-Kopf darüber, dessen
// x-Position pro Bild direkt am DOM gesetzt wird (kein React-Neuaufbau je Frame). React zeichnet nur bei Ereignissen neu
// (Fang, Fehler, Auflösung, Nachrücken, Meldung läuft ab).
import type { RefObject } from "react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { Check, CircleHelp, Lightbulb, Pause, Play, Sparkles, Star, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { ImSpielKopf } from "@schule/kern/src/ui/spiele/kopfSlot";
import { Notensystem, GLYPH } from "@schule/noten/src/Notensystem";
import { spieleTon } from "@schule/noten/src/klang";
import { lageText, midi, tonAn, type Schluessel, type Stamm } from "@schule/noten/src/tonhoehe";
import "../../ui/exercise/musik/schrift";
import { abzeichenSetzen } from "../abzeichen";
import { BREITE_NOTENFANG, KOPF_BREITE, spielGeometrie } from "../notation";
import { freischaltungen, istFrei, neueFreischaltungen, registriereSammlung, type Freischaltung } from "../sammlung";
import {
  type Meldung, antworte, aktuelleArt, aktuellePos, blitzfaenger, erzeugeRunde, FUNKEN_VOLL, ganzerHimmel, hilfeSichtbar, hilfeZeigen, hilfslinienFuer, knifflig,
  MAX_KAEFER_SCHWAERME, MERKREIHE, SCHLUESSEL_HINWEIS, SPIEL_ID, stammAn, start, sterneAn, STAMM_TASTEN, STUFEN, tick, vorschauNoten, type Stufe, type Zustand,
} from "../notenfang";
import { TonSchalter } from "./TonSchalter";
import { Endkarte as EndkarteBaustein } from "./Endkarte";
import { REDUZIERT_TEMPO, useSpielUhr } from "./uhr";
import { useBenutzerId } from "./benutzer";
import "./notenfang.css";

registriereSammlung(SPIEL_ID, ["Mond", "Polarlicht", "Sternschnuppen"]);

const ABSTAND = 20;
/** Tor und Start in Linienabständen (von links) */
const TOR_X = 5.6;
const SPALTE = 2.8;

const startX = (stufe: Stufe) => 20 - SPALTE * STUFEN[stufe].vorschau;

/** x-Position (Pixel) des vordersten für einen Flugfortschritt 0 bis 1; bei reduzierter Bewegung springt der Kopf in Schritten */
function kopfX(stufe: Stufe, anteil: number, dauer: number, reduziert: boolean): number {
  let a = Math.max(0, Math.min(1, anteil));
  if (reduziert) { const schritte = Math.max(4, Math.round(dauer / 1.5)); a = Math.floor(a * schritte) / schritte; }
  return (startX(stufe) - (startX(stufe) - TOR_X) * a) * ABSTAND;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Kleine Bausteine

function Herz({ stand }: { stand: 0 | 1 | 2 }) {
  // stand: 2 = voll, 1 = halb (links gefüllt, Mittellinie), 0 = leer (nur Umriss); Zustand nie allein über die Farbe
  const id = useId();
  const pfad = "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" className={"nf-herz s" + stand}>
      <defs><clipPath id={id}><rect x="0" y="0" width="12" height="24" /></clipPath></defs>
      {stand === 2 && <path d={pfad} fill="currentColor" />}
      {stand === 1 && <path d={pfad} fill="currentColor" clipPath={`url(#${id})`} />}
      <path d={pfad} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      {stand === 1 && <line x1="12" y1="4" x2="12" y2="20" stroke="var(--nf-herz-linie, #fff)" strokeWidth="1.6" />}
      {stand === 0 && <path d="M8.5 9 L15.5 16 M15.5 9 L8.5 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

function Herzen({ z }: { z: Zustand }) {
  const d = STUFEN[z.runde.stufe];
  const frei = Math.max(0, d.schluss - z.punkte);
  const stand = (i: number): 0 | 1 | 2 => (frei >= (i + 1) * 2 ? 2 : frei === i * 2 + 1 ? 1 : 0);
  return (
    <span className="nf-herzen" role="img" aria-label={`Herzen: ${frei / 2 === Math.floor(frei / 2) ? frei / 2 : `${Math.floor(frei / 2)} und ein halbes`} von ${d.herzen}`}>
      {Array.from({ length: d.herzen }, (_, i) => <Herz key={i} stand={stand(i)} />)}
    </span>
  );
}

function Laterne({ z }: { z: Zustand }) {
  const id = useId();
  const voll = z.laterne >= FUNKEN_VOLL;
  const anteil = Math.min(1, z.laterne / FUNKEN_VOLL);
  const gerufen = z.kaeferGerufen >= MAX_KAEFER_SCHWAERME;
  return (
    <div className={"nf-laterne" + (voll ? " voll" : "")} role="img" aria-label={voll ? "Laterne voll" : `Laterne: ${z.laterne} von ${FUNKEN_VOLL} Funken`}>
      <svg viewBox="0 0 40 56" width="40" height="56" aria-hidden="true">
        <defs><clipPath id={id}><path d="M10 14 H30 L34 44 Q34 50 28 50 H12 Q6 50 6 44 Z" /></clipPath></defs>
        <path d="M14 14 Q14 4 20 4 Q26 4 26 14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M10 14 H30 L34 44 Q34 50 28 50 H12 Q6 50 6 44 Z" fill="rgba(255,255,255,.08)" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="0" y={50 - 36 * anteil} width="40" height={36 * anteil + 6} fill="var(--nf-funke, #ffd24a)" clipPath={`url(#${id})`} />
        <line x1="12" y1="53" x2="28" y2="53" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className="nf-laterne-zahl">{gerufen && !voll ? "alle da" : voll ? "voll" : `${z.laterne}/${FUNKEN_VOLL}`}</span>
    </div>
  );
}

const STERN_PFAD = "M12 2.5l2.9 6.2 6.7.8-4.9 4.6 1.3 6.6L12 17.4 6 20.7l1.3-6.6L2.4 9.5l6.7-.8z";

/** Sternbild: je Schwarm ein Stern (leuchtet bei fehlerfreiem Fang), dazu Funkelsterne der Leuchtkäfer */
function Sternbild({ z }: { z: Zustand }) {
  const normale = z.folge.map((sw, i) => ({ sw, i })).filter((e) => e.sw.art !== "kaefer");
  const n = normale.length;
  const breite = 300;
  const punkt = (k: number) => ({ x: 22 + (k * (breite - 44)) / Math.max(1, n - 1), y: 40 - 17 * Math.sin((k / Math.max(1, n - 1)) * Math.PI * 1.15 + 0.3) + (k % 2 === 0 ? 4 : -4) });
  const ereignis = (e: { i: number }) => (z.erledigt[e.i] ? (z.fehlerfrei[e.i] ? "an" : "aus") : "offen");
  const lichter = normale.filter((e) => ereignis(e) === "an");
  const linien = z.melodieOk && lichter.length > 1;
  return (
    <svg className="nf-sternbild" viewBox={`0 0 ${breite} 66`} role="img" aria-label={`Sternbild: ${sterneAn(z).an} von ${n} Sternen leuchten${z.kaeferGefangen > 0 ? `, dazu ${z.kaeferGefangen} Funkelsterne` : ""}`}>
      {linien && normale.map((e, k) => {
        const naechster = normale[k + 1];
        if (!naechster || ereignis(e) !== "an" || ereignis(naechster) !== "an") return null;
        const a = punkt(k), b = punkt(k + 1);
        return <line key={`l${k}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="nf-linie" />;
      })}
      {normale.map((e, k) => {
        const p = punkt(k);
        const stand = ereignis(e);
        return (
          <g key={e.i} transform={`translate(${p.x - 11} ${p.y - 11}) scale(.92)`} className={"nf-stern " + stand}>
            {stand === "aus" ? <circle cx="12" cy="12" r="3.2" /> : <path d={STERN_PFAD} />}
          </g>
        );
      })}
      {Array.from({ length: z.kaeferGefangen }, (_, k) => (
        <path key={`f${k}`} className="nf-funkel" transform={`translate(${14 + k * 15} 52) scale(.55)`} d="M12 1 L14 10 L23 12 L14 14 L12 23 L10 14 L1 12 L10 10 Z" />
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------
// Spielfeld

function Kopf({ z, schluessel }: { z: Zustand; schluessel: Schluessel }) {
  const g = useMemo(() => spielGeometrie(schluessel, BREITE_NOTENFANG, ABSTAND), [schluessel]);
  const pos = aktuellePos(z);
  if (pos === null) return null;
  const s = g.abstand;
  const kaefer = aktuelleArt(z) === "kaefer";
  const versucht = z.falsch.length > 0;
  const gefangen = z.phase === "weiter" && z.letzt?.art === "treffer";
  const y = g.yVon(pos);
  return (
    <g className={"nf-kopf-y" + (kaefer ? " kaefer" : "") + (versucht ? " versucht" : "") + (gefangen ? " gefangen" : "")} transform={`translate(0 ${y})`}>
      {hilfslinienFuer(pos).map((p) => (
        <line key={p} x1={-(KOPF_BREITE / 2 + 0.4) * s} x2={(KOPF_BREITE / 2 + 0.4) * s} y1={g.yVon(p) - y} y2={g.yVon(p) - y} stroke="var(--noten-tinte)" strokeWidth={Math.max(1, 0.16 * s)} />
      ))}
      <circle className="nf-glut" r={1.6 * s} />
      {versucht && <circle className="nf-ring" r={1.35 * s} />}
      <text className="noten-glyph nf-kopf-glyph" x={-(KOPF_BREITE / 2) * s} y={0} fontSize={4 * s}>{GLYPH.ganze}</text>
      {versucht && !gefangen && <text className="nf-marke" x={0} y={-1.5 * s} fontSize={1.5 * s} textAnchor="middle">?</text>}
      {kaefer && !gefangen && <path className="nf-kaefer-marke" transform={`translate(${1.9 * s} ${-1.5 * s}) scale(${s / 24 * 1.4})`} d="M12 1 L14 10 L23 12 L14 14 L12 23 L10 14 L1 12 L10 10 Z" />}
      {gefangen && <text className="nf-marke ok" x={0} y={-1.5 * s} fontSize={1.6 * s} textAnchor="middle" fontWeight={700}>✓</text>}
    </g>
  );
}

function Buehne({ z, kopfRef, schluessel }: { z: Zustand; kopfRef: RefObject<SVGGElement | null>; schluessel: Schluessel }) {
  const g = useMemo(() => spielGeometrie(schluessel, BREITE_NOTENFANG, ABSTAND), [schluessel]);
  const system = useMemo(() => <Notensystem g={g} schluessel={schluessel} beschreibung="Notensystem" />, [g, schluessel]);
  const s = g.abstand;
  const stufe = z.runde.stufe;
  const vorschau = vorschauNoten(z);
  const pos = aktuellePos(z);
  const kopfDa = z.phase === "flug" || (z.phase === "weiter" && z.letzt?.art === "treffer");
  const geist = z.geist;
  const geistX = geist ? kopfX(stufe, geist.anteil, 1, false) : 0;
  return (
    <div className="nf-buehne">
      {system}
      <svg className="nf-ueber" viewBox={`0 0 ${g.breite} ${g.hoehe}`} role="img" aria-label={pos !== null && kopfDa ? `Glühwürmchen ${lageText(pos)}` : "Glühwürmchen"}>
        <line className="nf-tor" x1={TOR_X * s - 1.1 * s} x2={TOR_X * s - 1.1 * s} y1={g.yVon(g.maxPos + 1)} y2={g.yVon(g.minPos - 1)} />
        {vorschau.map((p, k) => (
          <g key={k} transform={`translate(${(startX(stufe) + SPALTE * (k + 1)) * s} ${g.yVon(p)})`} className="nf-vorschau-note">
            {hilfslinienFuer(p).map((h) => <line key={h} x1={-(KOPF_BREITE / 2 + 0.4) * s} x2={(KOPF_BREITE / 2 + 0.4) * s} y1={g.yVon(h) - g.yVon(p)} y2={g.yVon(h) - g.yVon(p)} stroke="var(--noten-tinte)" strokeWidth={Math.max(1, 0.16 * s)} />)}
            <text className="noten-glyph" x={-(KOPF_BREITE / 2) * s} y={0} fontSize={4 * s}>{GLYPH.ganze}</text>
          </g>
        ))}
        {geist && (
          <g className="nf-geist" transform={`translate(${geistX} ${g.yVon(geist.pos)})`}>
            {hilfslinienFuer(geist.pos).map((h) => <line key={h} x1={-(KOPF_BREITE / 2 + 0.4) * s} x2={(KOPF_BREITE / 2 + 0.4) * s} y1={g.yVon(h) - g.yVon(geist.pos)} y2={g.yVon(h) - g.yVon(geist.pos)} stroke="var(--noten-tinte)" strokeWidth={Math.max(1, 0.16 * s)} />)}
            <text className="noten-glyph" x={-(KOPF_BREITE / 2) * s} y={0} fontSize={4 * s}>{GLYPH.ganze}</text>
            <ellipse cx={0} cy={0} rx={(KOPF_BREITE / 2 + 0.55) * s} ry={0.72 * s} fill="none" strokeDasharray="4 3" />
            <text className="nf-geist-name" x={0} y={-1.5 * s} fontSize={1.5 * s} textAnchor="middle" fontWeight={700}>{stammAn(geist.pos, schluessel)}</text>
          </g>
        )}
        {/* x-Position setzt die Uhr direkt am DOM, y und Aussehen kommen aus React */}
        <g ref={kopfRef} className="nf-kopf-x">{kopfDa && <Kopf z={z} schluessel={schluessel} />}</g>
      </svg>
    </div>
  );
}

/** Rückmeldung: die letzten zwei Meldungen untereinander (die neueste oben), feste Mindesthöhe; jede Art hat ihr eigenes Symbol */
function Meldungen({ liste }: { liste: readonly Meldung[] }) {
  const neu = [...liste].reverse();
  return (
    <div className="nf-meldungen" role="status" aria-live="polite">
      {neu.length === 0 && <p className="nf-meldung leer">Tippe den Namen der hellsten Note ganz vorn.</p>}
      {neu.map((m, i) => (
        <p key={m.nr} className={"nf-meldung " + m.art + (i > 0 ? " alt" : "")}>
          {m.art === "hinweis" ? <Lightbulb size={20} aria-hidden="true" /> : m.art === "info" ? <Sparkles size={20} aria-hidden="true" /> : <X size={20} strokeWidth={3} aria-hidden="true" />}
          <span>{m.text}</span>
        </p>
      ))}
    </div>
  );
}

function Taste({ stamm, z, onTippe }: { stamm: Stamm; z: Zustand; onTippe: (s: Stamm) => void }) {
  const falsch = z.falsch.includes(stamm);
  const loesung = z.loesung?.stamm === stamm;
  return (
    <button
      type="button"
      className={"nf-taste" + (falsch ? " falsch" : "") + (loesung ? " loesung" : "")}
      aria-label={`${stamm}${falsch ? ", falsch" : loesung ? ", richtig" : ""}`}
      aria-disabled={falsch || undefined}
      onClick={(e) => { onTippe(stamm); if (e.detail > 0) e.currentTarget.blur(); }}
    >
      <span className="nf-taste-name">{stamm}</span>
      {falsch && <X size={18} strokeWidth={3} aria-hidden="true" className="nf-taste-ic" />}
      {loesung && <Check size={18} strokeWidth={3} aria-hidden="true" className="nf-taste-ic" />}
    </button>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------
// Endkarte (rein lesend: ruft beim Anzeigen onFertig und speichert das Abzeichen, der Kern zeigt darunter „Stufe geschafft“)

function Endkarte({ z, userId, onFertig }: { z: Zustand; userId: string | null; onFertig: (geschafft: boolean) => void }) {
  const geschafft = z.ausgang === "geschafft";
  const stufe = z.runde.stufe;
  const gemeldet = useRef(false);
  const vorher = useRef<Freischaltung[]>(freischaltungen(userId, SPIEL_ID));
  const [abzeichenNeu, setAbzeichenNeu] = useState(false);
  const [neu, setNeu] = useState<Freischaltung[]>([]);
  useEffect(() => {
    if (gemeldet.current) return;
    gemeldet.current = true;
    if (geschafft) {
      setAbzeichenNeu(abzeichenSetzen(userId, SPIEL_ID, stufe));
      setNeu(neueFreischaltungen(vorher.current, freischaltungen(userId, SPIEL_ID)));
    }
    onFertig(geschafft);
  }, [geschafft, userId, stufe, onFertig]);
  const sterne = sterneAn(z);
  const schwer = knifflig(z);
  return (
    <div className={"nf-ende" + (geschafft ? " geschafft" : "")}>
      <p className="nf-ende-kopf">
        {geschafft ? <Sparkles size={20} aria-hidden="true" /> : <Star size={20} aria-hidden="true" />}
        <span>
          {geschafft
            ? `Der Himmel leuchtet. ${sterne.an} von ${sterne.gesamt} Sternen leuchten.`
            : `Die Nacht war lang. Du hast ${z.gefangen} von ${z.normalFertig} Glühwürmchen gefangen.${sterne.an > 0 ? ` ${sterne.an} ${sterne.an === 1 ? "Stern leuchtet" : "Sterne leuchten"}.` : ""}`}
        </span>
      </p>
      {(ganzerHimmel(z) || blitzfaenger(z)) && (
        <ul className="nf-ende-chips">
          {ganzerHimmel(z) && <li><Star size={16} aria-hidden="true" /> Ganzer Himmel: alle Sterne leuchten</li>}
          {blitzfaenger(z) && <li><Sparkles size={16} aria-hidden="true" /> Blitzfänger: alle Leuchtkäfer gefangen</li>}
        </ul>
      )}
      <EndkarteBaustein
        geschafft={geschafft} stufe={stufe} abzeichenNeu={abzeichenNeu} freigeschaltet={neu} gemerktTitel="Noch knifflig"
        gemerkt={schwer.map((e) => <span key={e.pos}><strong>{e.name}</strong> {e.platz}</span>)}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------
// Das Spiel

export function NotenfangSpiel({ stufe, onFertig, schluessel = "violin" }: SoloProps & { schluessel?: Schluessel }) {
  const userId = useBenutzerId();
  const zRef = useRef<Zustand>(null as unknown as Zustand);
  if (zRef.current === null) zRef.current = start(erzeugeRunde(stufe, schluessel, Math.floor(Math.random() * 2147483647)));
  const [, neuZeichnen] = useReducer((n: number) => n + 1, 0);
  const gezeichnet = useRef(0);
  const kopfRef = useRef<SVGGElement>(null);
  const reduziertRef = useRef(false);
  const [ton, setTon] = useState(false);
  const tonRef = useRef(ton);
  tonRef.current = ton;
  const z = zRef.current;
  const frei = useMemo(() => freischaltungen(userId, SPIEL_ID), [userId]);

  const setzeKopf = useCallback(() => {
    const el = kopfRef.current;
    const n = zRef.current;
    if (!el) return;
    const x = kopfX(n.runde.stufe, n.dauer > 0 ? n.flug / n.dauer : 0, n.dauer, reduziertRef.current);
    el.setAttribute("transform", `translate(${x.toFixed(1)} 0)`);
  }, []);

  const uebernehmen = useCallback((n: Zustand) => {
    zRef.current = n;
    if (n.ereignis !== gezeichnet.current) { gezeichnet.current = n.ereignis; neuZeichnen(); } else setzeKopf();
  }, [setzeKopf]);

  const uhr = useSpielUhr({
    laeuft: z.phase !== "ende",
    onSchritt: (dtMs) => { uebernehmen(tick(zRef.current, (dtMs / 1000) * (reduziertRef.current ? REDUZIERT_TEMPO : 1))); },
  });
  reduziertRef.current = uhr.reduziert;
  useLayoutEffect(setzeKopf);

  const tippe = useCallback((stamm: Stamm) => {
    const n = zRef.current;
    if (n.phase !== "flug") return;
    uebernehmen(antworte(n, stamm));
  }, [uebernehmen]);

  // Tastatur: c d e f g a h; P und Esc halten an; die Leertaste löst nie etwas aus
  const pausiertRef = useRef(false);
  pausiertRef.current = uhr.pausiert;
  useEffect(() => {
    const unten = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " " || e.code === "Space") { e.preventDefault(); return; }
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === "p" || k === "Escape") {
        e.preventDefault();
        if (e.repeat || zRef.current.phase === "ende") return;
        if (pausiertRef.current) uhr.weiter(); else uhr.anhalten();
        return;
      }
      if ((STAMM_TASTEN as readonly string[]).includes(k)) {
        e.preventDefault();
        if (e.repeat || pausiertRef.current) return;
        tippe(k as Stamm);
      }
    };
    const oben = (e: KeyboardEvent) => { if (e.key === " " || e.code === "Space") e.preventDefault(); };
    window.addEventListener("keydown", unten);
    window.addEventListener("keyup", oben);
    return () => { window.removeEventListener("keydown", unten); window.removeEventListener("keyup", oben); };
  }, [tippe, uhr]);

  // Ton (nur Zusatz): Der gefangene Ton erklingt, ein fehlerfreier Melodie-Schwarm als kleine Melodie
  const letzteNr = z.letzt?.nr ?? 0;
  useEffect(() => {
    const n = zRef.current;
    if (!tonRef.current || n.letzt?.art !== "treffer" || n.letzt.pos === undefined) return;
    try { spieleTon(midi(tonAn(n.letzt.pos, schluessel)), { dauer: 0.7, pegel: 0.7 }); } catch { /* ohne Ton weiterspielen */ }
  }, [letzteNr, schluessel]);
  const melodieNr = z.melodieTon?.nr ?? 0;
  useEffect(() => {
    const n = zRef.current;
    if (!tonRef.current || !n.melodieTon) return;
    n.melodieTon.positionen.forEach((p, i) => { try { spieleTon(midi(tonAn(p, schluessel)), { dauer: 0.45, pegel: 0.6, nach: 0.3 + i * 0.4 }); } catch { /* ohne Ton */ } });
  }, [melodieNr, schluessel]);

  const ende = z.phase === "ende";
  // Neustart: Tasten in den Blick holen (der Rahmen scrollt nur beim ersten Start)
  const fussRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const el = fussRef.current;
      if (el && el.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({ block: "end", behavior: "smooth" });
    }, 500);
    return () => window.clearTimeout(id);
  }, []);
  const merkreihe = hilfeSichtbar(z);
  const mitHilfeTaste = stufe === 1 && schluessel === "violin";
  const funkeln = z.serie >= 4 ? z.serie : 0;
  const morgen = ende && z.ausgang === "geschafft";

  return (
    <div className={"nf" + (morgen ? " morgen" : "") + (funkeln ? " funkelt" : "")} data-stufe={stufe}>
      <ImSpielKopf>
        <span className="nf-kopf">
          <Herzen z={z} />
          {funkeln > 0 && <span className="nf-funkeln"><Sparkles size={16} aria-hidden="true" /> x{funkeln} Funkeln</span>}
        </span>
      </ImSpielKopf>
      <div className="nf-himmel">
        {istFrei(frei, 1) && <span className="nf-mond" aria-hidden="true" />}
        {istFrei(frei, 2) && <span className="nf-polar" aria-hidden="true" />}
        {istFrei(frei, 3) && <span className="nf-schnuppen" aria-hidden="true"><i /><i /><i /></span>}
        <div className="nf-oben">
          <Sternbild z={z} />
          <Laterne z={z} />
          <div className="nf-knoepfe">
            <TonSchalter an={ton} onUmschalten={setTon} />
            {!ende && (
              <button type="button" className="nf-anhalten" onClick={(e) => { uhr.anhalten(); if (e.detail > 0) e.currentTarget.blur(); }}>
                <Pause size={20} aria-hidden="true" /><span>Spiel anhalten</span>
              </button>
            )}
          </div>
        </div>
        {!ende ? (
          <>
            <div className="musik-notenpapier nf-papier">
              <Buehne z={z} kopfRef={kopfRef} schluessel={schluessel} />
              {schluessel === "bass" && <p className="nf-schluessel">{SCHLUESSEL_HINWEIS}</p>}
              <p className={"nf-merkreihe" + (merkreihe ? " an" : "")} aria-hidden={!merkreihe || undefined}>{MERKREIHE[schluessel]}</p>
            </div>
            <Meldungen liste={z.meldungen} />
            <div className="nf-tasten" role="group" aria-label="Notennamen">
              {STAMM_TASTEN.map((s) => <Taste key={s} stamm={s} z={z} onTippe={tippe} />)}
            </div>
            {mitHilfeTaste && (
              <button type="button" className="nf-hilfe" disabled={merkreihe} onClick={(e) => { uebernehmen(hilfeZeigen(zRef.current)); if (e.detail > 0) e.currentTarget.blur(); }}>
                <CircleHelp size={20} aria-hidden="true" /> Hilfe
              </button>
            )}
          </>
        ) : (
          <Endkarte z={z} userId={userId} onFertig={onFertig} />
        )}
      </div>
      <div ref={fussRef} aria-hidden="true" />
      {uhr.pausiert && !ende && (
        <div className="nf-pause" role="dialog" aria-label="Spiel angehalten">
          <p><Pause size={22} aria-hidden="true" /> Spiel angehalten</p>
          <button type="button" className="button primary big" autoFocus onClick={() => uhr.weiter()}><Play size={20} aria-hidden="true" /> Weiter</button>
          <span className="nf-pause-tipp">Mit P oder Esc geht es auch.</span>
        </div>
      )}
    </div>
  );
}

/** Kleine, feste Vorschau für „Aufgaben verteilen“ */
export function NotenfangVorschau() {
  const g = useMemo(() => spielGeometrie("violin", 14, 12), []);
  const s = g.abstand;
  const pos = 3;
  return (
    <div className="nf-vorschau-karte" aria-hidden="true">
      <div className="musik-notenpapier">
        <Notensystem g={g} schluessel="violin" noten={[]} beschreibung="Vorschau: Notenfang">
          <circle cx={g.notenX + 3 * s} cy={g.yVon(pos)} r={1.8 * s} fill="rgba(255,210,74,.55)" />
          <text className="noten-glyph" x={g.notenX + 3 * s - (KOPF_BREITE / 2) * s} y={g.yVon(pos)} fontSize={4 * s} fill="var(--noten-tinte)">{GLYPH.ganze}</text>
        </Notensystem>
      </div>
    </div>
  );
}
