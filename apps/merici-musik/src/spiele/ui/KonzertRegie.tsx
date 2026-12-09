// „Konzert-Regie“: Karten auf Leiter und Fächer ordnen, Szenen einstellen. Regeln: ../konzert-regie.ts. Ohne Ton spielbar,
// ohne Uhr; Bedienung mit Finger (Karte antippen, dann Platz antippen), Tastatur (Pfeile wählen die Karte, Zahlen den Platz,
// Esc löst die Wahl). Jede gelöste Aufgabe holt ein Orchestermitglied auf die Bühne.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Award, Check, CloudLightning, CloudSun, Car, Footprints, Info, Lightbulb, Moon, Music, PartyPopper, PawPrint, Rabbit, Sparkles, TrainFront, Volume2, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { ImSpielKopf } from "@schule/kern/src/ui/spiele/kopfSlot";
import { entsperren, spieleTon } from "@schule/noten/src/klang";
import {
  aktuelle, bestaetige, erlaubteFehler, hoerprobe, LAUTSTAERKE, lege, LEERE_EINSTELLUNG, neueRunde, SPIEL_ID, TEMPO, VERAENDERUNGEN, weiter,
  type Einstellung, type ErgebnisArt, type Karte, type Platz, type Runde, type Stufe, type SzenenAufgabe, type SzenenSymbol, type ZuordnenAufgabe,
} from "../konzert-regie";
import { haeufigste } from "../fehlerbuch";
import { abzeichenSetzen } from "../abzeichen";
import { freischaltungen, istFrei, neueFreischaltungen, type Freischaltung } from "../sammlung";
import { useBenutzerId } from "./benutzer";
import "./konzert-regie.css";

// ---------- Bühne ----------

const FARBEN = ["#5b7fd1", "#c4623a", "#4f9a7c", "#a05cb4", "#d1a13a", "#4a8fb0", "#b8566e", "#6c8f3d", "#7a6bd0"];

/** Eine kleine Figur mit Instrument; jede hat eine eigene Form (Farbe allein ist es nicht) */
function Figur({ i }: { i: number }) {
  const farbe = FARBEN[i % FARBEN.length];
  const instrument = [
    <g key="geige"><ellipse cx={-9} cy={-30} rx={9} ry={5} transform="rotate(-25 -9 -30)" fill="#b8742f" /><line x1={-24} y1={-16} x2={14} y2={-40} stroke="#efe6cc" strokeWidth={2} /></g>,
    <g key="floete"><line x1={-18} y1={-37} x2={26} y2={-41} stroke="#e4e8ea" strokeWidth={3.5} strokeLinecap="round" /></g>,
    <g key="trompete"><line x1={-6} y1={-34} x2={18} y2={-34} stroke="#e8b93a" strokeWidth={3} /><path d="M18 -34 L32 -44 L32 -24 Z" fill="#e8b93a" /></g>,
    <g key="trommel"><rect x={-13} y={-24} width={26} height={15} rx={3} fill="#c4453b" stroke="#f1e4c8" strokeWidth={1.5} /><line x1={-18} y1={-40} x2={-4} y2={-26} stroke="#efe6cc" strokeWidth={2} /><line x1={18} y1={-40} x2={4} y2={-26} stroke="#efe6cc" strokeWidth={2} /></g>,
    <g key="cello"><ellipse cx={0} cy={-14} rx={11} ry={17} fill="#9a5b2a" /><line x1={0} y1={-31} x2={0} y2={-62} stroke="#6b3d1b" strokeWidth={3} /></g>,
    <g key="harfe"><path d="M-16 -4 L-16 -62 Q14 -66 18 -4 Z" fill="none" stroke="#e8c870" strokeWidth={2.5} /><line x1={-8} y1={-10} x2={-8} y2={-56} stroke="#e8c870" /><line x1={0} y1={-10} x2={0} y2={-58} stroke="#e8c870" /><line x1={9} y1={-10} x2={9} y2={-56} stroke="#e8c870" /></g>,
    <g key="triangel"><path d="M-9 -42 L9 -42 L0 -22 Z" fill="none" stroke="#e4e8ea" strokeWidth={2.5} strokeLinejoin="round" /></g>,
    <g key="posaune"><line x1={-10} y1={-36} x2={26} y2={-36} stroke="#e8b93a" strokeWidth={3} /><line x1={-10} y1={-30} x2={26} y2={-30} stroke="#e8b93a" strokeWidth={2} /><circle cx={30} cy={-33} r={8} fill="#e8b93a" /></g>,
    <g key="klavier"><rect x={-22} y={-24} width={44} height={13} rx={2} fill="#f6f2e8" /><path d="M-14 -24 V-16 M-6 -24 V-16 M2 -24 V-16 M10 -24 V-16" stroke="#2b2433" strokeWidth={2} /></g>,
  ];
  return (
    <>
      <path d="M-15 0 L-11 -34 Q0 -41 11 -34 L15 0 Z" fill={farbe} stroke="rgba(0,0,0,.35)" strokeWidth={1} />
      <circle cx={0} cy={-47} r={9} fill="#f1c9a4" stroke="rgba(0,0,0,.3)" strokeWidth={1} />
      {instrument[i % instrument.length]}
    </>
  );
}

const BREITE = 640;
const BODEN = 132;

/** Die Konzertbühne. Freischaltungen aus der Sammlung ändern Vorhang (Quasten, Sterne) und Boden (Parkett). */
export function Buehne({ plaetze, besetzt, frei, applaus }: { plaetze: number; besetzt: number; frei: readonly Freischaltung[]; applaus: boolean }) {
  const quasten = istFrei(frei, 1);
  const parkett = istFrei(frei, 2);
  const sterne = istFrei(frei, 3);
  const xs = Array.from({ length: plaetze }, (_, i) => 92 + (i * (BREITE - 184)) / Math.max(1, plaetze - 1));
  return (
    <svg className={"kr-buehne" + (applaus ? " applaus" : "")} viewBox={`0 0 ${BREITE} 170`} role="img" aria-label={`Konzertbühne: ${besetzt} von ${plaetze} Orchestermitgliedern sind da`}>
      <defs>
        <linearGradient id="kr-vorhang" x1="0" x2="1"><stop offset="0" stopColor="#6f1a2a" /><stop offset=".5" stopColor="#8d2536" /><stop offset="1" stopColor="#6f1a2a" /></linearGradient>
        <linearGradient id="kr-wand" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2c2540" /><stop offset="1" stopColor="#3d3358" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={BREITE} height={170} fill="url(#kr-wand)" />
      <rect x={0} y={BODEN} width={BREITE} height={38} fill={parkett ? "#a9763f" : "#7a5a3a"} />
      {parkett && Array.from({ length: 13 }, (_, i) => <line key={i} x1={i * 50 + 8} y1={BODEN} x2={i * 50 - 6} y2={170} stroke="#7e5328" strokeWidth={1.5} />)}
      <line x1={0} y1={BODEN} x2={BREITE} y2={BODEN} stroke="rgba(0,0,0,.4)" strokeWidth={2} />
      {/* Vorhänge */}
      <rect x={0} y={0} width={70} height={BODEN} fill="url(#kr-vorhang)" />
      <rect x={BREITE - 70} y={0} width={70} height={BODEN} fill="url(#kr-vorhang)" />
      {[14, 30, 46, 58].map((x) => <line key={"l" + x} x1={x} y1={10} x2={x - 3} y2={BODEN} stroke="rgba(0,0,0,.28)" strokeWidth={2} />)}
      {[14, 30, 46, 58].map((x) => <line key={"r" + x} x1={BREITE - x} y1={10} x2={BREITE - x + 3} y2={BODEN} stroke="rgba(0,0,0,.28)" strokeWidth={2} />)}
      <path d={`M0 0 H${BREITE} V22 ${Array.from({ length: 16 }, (_, i) => `Q${BREITE - i * 40 - 20} 36 ${BREITE - (i + 1) * 40} 22`).join(" ")} Z`} fill="#5a1422" />
      {sterne && [[24, 50], [46, 82], [20, 106], [BREITE - 24, 54], [BREITE - 46, 88], [BREITE - 20, 108]].map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y - 2} L${x + 3} ${y + 2} L${x + 5} ${y + 7} L${x} ${y + 4} L${x - 5} ${y + 7} L${x - 3} ${y + 2} L${x - 7} ${y - 2} L${x - 2} ${y - 2} Z`} fill="#f5d36b" />)}
      {quasten && [66, BREITE - 66].map((x) => <g key={x}><line x1={x} y1={BODEN - 40} x2={x} y2={BODEN - 18} stroke="#e0b341" strokeWidth={2} /><circle cx={x} cy={BODEN - 14} r={6} fill="#e0b341" /><path d={`M${x - 4} ${BODEN - 9} L${x - 5} ${BODEN + 4} M${x} ${BODEN - 8} L${x} ${BODEN + 5} M${x + 4} ${BODEN - 9} L${x + 5} ${BODEN + 4}`} stroke="#e0b341" strokeWidth={1.5} /></g>)}
      {/* Orchester */}
      {xs.map((x, i) => (
        <g key={i} transform={`translate(${x} ${BODEN - 2})`}>
          {i < besetzt
            ? <g className="kr-mitglied" style={{ animationDelay: applaus ? `${i * 70}ms` : undefined }}><Figur i={i} /></g>
            : <ellipse cx={0} cy={-6} rx={11} ry={5} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth={1.5} strokeDasharray="3 3" />}
        </g>
      ))}
    </svg>
  );
}

// ---------- Kleinteile ----------

const SYMBOLE: Record<SzenenSymbol, typeof Moon> = {
  moon: Moon, footprints: Footprints, "cloud-lightning": CloudLightning, "cloud-sun": CloudSun, rabbit: Rabbit, car: Car, "train-front": TrainFront, "party-popper": PartyPopper, "paw-print": PawPrint, music: Music,
};

type Meldung = { art: ErgebnisArt | "info"; text: string };

function Rueckmeldung({ meldung, aktion, frei }: { meldung: Meldung | null; aktion?: React.ReactNode; /** ohne feste Mindesthöhe (Szenen: die Meldung steht unter den Reglern) */ frei?: boolean }) {
  const art = meldung?.art ?? "info";
  const box = useRef<HTMLDivElement>(null);
  // Die Meldung steht manchmal unter dem sichtbaren Bereich (Szenen, Tablet im Querformat): ins Bild holen
  useEffect(() => {
    const knapp = typeof window !== "undefined" && window.matchMedia?.("(max-height: 700px)").matches;
    if (meldung && (frei || knapp)) box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [meldung, frei]);
  const Zeichen = art === "richtig" ? Check : art === "falsch" ? X : art === "hilfe" ? Lightbulb : Info;
  return (
    <div ref={box} className={"kr-meldung " + (meldung ? art : "leer") + (frei ? " frei" : "")} role="status" aria-live="polite">
      {meldung && (
        <>
          <Zeichen size={22} aria-hidden="true" />
          <div className="kr-meldung-text">{meldung.text.split("\n").map((zeile, i) => <p key={i}>{zeile}</p>)}</div>
          {aktion}
        </>
      )}
    </div>
  );
}

function KartenText({ karte }: { karte: Pick<Karte, "text" | "art"> }) {
  return <span className={"kr-text " + karte.art}>{karte.text}</span>;
}

function KartenKnopf({ karte, gewaehlt, huepft, onWahl }: { karte: Karte; gewaehlt: boolean; huepft: boolean; onWahl: () => void }) {
  return (
    <button type="button" className={"kr-karte" + (gewaehlt ? " gewaehlt" : "") + (huepft ? " huepft" : "")} aria-pressed={gewaehlt} onClick={onWahl}
      aria-label={karte.art === "zeichen" ? `Zeichen ${karte.text === "<" ? "kleiner als" : "größer als"}` : undefined}>
      <KartenText karte={karte} />
      {gewaehlt && <Check className="kr-haken" size={16} aria-hidden="true" />}
      {huepft && <X className="kr-kreuz" size={16} aria-hidden="true" />}
    </button>
  );
}

// ---------- Aufgaben ----------

function Zuordnen({ a, runde, auswahl, huepft, onKarte, onPlatz }: {
  a: ZuordnenAufgabe; runde: Runde; auswahl: string | null; huepft: string | null; onKarte: (id: string) => void; onPlatz: (id: string) => void;
}) {
  const gelegt = new Set(Object.values(runde.belegung));
  const vorrat = a.karten.filter((k) => !gelegt.has(k.id));
  const kartenZu = (platz: Platz): Karte | undefined => a.karten.find((k) => k.id === runde.belegung[platz.id]);
  const platzKnopf = (p: Platz, n: number) => {
    const k = kartenZu(p);
    const name = a.art === "leiter" && a.achse === "laut" ? `Sprosse ${n}` : `Platz ${n}`;
    return (
      <button key={p.id} type="button" className={"kr-platz" + (k ? " belegt" : "") + (auswahl && !k ? " bereit" : "")} onClick={() => onPlatz(p.id)}
        aria-label={`${name}${p.text ? `, ${p.text}` : ""}${k ? `, belegt mit ${k.text}` : ", frei"}`}>
        <span className="kr-nr" aria-hidden="true">{n}</span>
        {p.text && <span className={"kr-platz-text " + (p.art ?? "")}>{p.text}</span>}
        {k && <span className="kr-chip"><KartenText karte={k} /><Check size={16} aria-hidden="true" /></span>}
      </button>
    );
  };
  return (
    <div className={"kr-zuordnen " + a.art + (a.achse ? " " + a.achse : "")}>
      <div className="kr-plaetze">
        {a.art === "leiter" && a.achse === "laut" && (
          <div className="kr-leiter" role="group" aria-label="Leiter: unten leise, oben laut">
            <span className="kr-achse">laut ↑</span>
            {a.plaetze.map((p, i) => ({ p, n: i + 1 })).reverse().map(({ p, n }) => platzKnopf(p, n))}
            <span className="kr-achse">↓ leise</span>
          </div>
        )}
        {a.art === "leiter" && a.achse === "tempo" && (
          <div className="kr-strecke-block" role="group" aria-label="Tempostrecke: links langsam, rechts schnell">
            <div className="kr-strecke">{a.plaetze.map((p, i) => platzKnopf(p, i + 1))}</div>
            <div className="kr-achse-zeile"><span>langsam</span><span className="kr-pfeil" aria-hidden="true" /><span>schnell</span></div>
          </div>
        )}
        {a.art === "faecher" && <div className="kr-faecher" role="group" aria-label="Plätze">{a.plaetze.map((p, i) => platzKnopf(p, i + 1))}</div>}
      </div>
      <div className="kr-vorrat" role="group" aria-label="Karten im Vorrat">
        <span className="kr-vorrat-titel">Vorrat</span>
        <div className="kr-karten">
          {vorrat.map((k) => <KartenKnopf key={k.id} karte={k} gewaehlt={auswahl === k.id} huepft={huepft === k.id} onWahl={() => onKarte(k.id)} />)}
          {vorrat.length === 0 && <span className="muted">Alle Karten liegen.</span>}
        </div>
      </div>
    </div>
  );
}

const VERAEND_WAHL: { id: Einstellung["veraend"] & string; text: string; zeichen?: string }[] = [
  { id: "keine", text: "bleibt gleich" },
  ...VERAENDERUNGEN.map((v) => ({ id: v.id, text: v.id, zeichen: v.zeichen })),
];

function Regler({ titel, optionen, wert, gesperrt, onWahl }: {
  titel: string; optionen: { id: string | number; text: string; zeichen?: string }[]; wert: string | number | null; gesperrt: boolean; onWahl: (id: string | number) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const aktiv = optionen.findIndex((o) => o.id === wert);
  const taste = (e: React.KeyboardEvent, i: number) => {
    if (gesperrt) return;
    const ziffer = /^[1-9]$/.test(e.key) && Number(e.key) <= optionen.length ? Number(e.key) - 1 : -1;
    const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!schritt && ziffer < 0) return;
    e.preventDefault();
    e.stopPropagation();
    const ziel = ziffer >= 0 ? ziffer : (i + schritt + optionen.length) % optionen.length;
    refs.current[ziel]?.focus();
    onWahl(optionen[ziel].id);
  };
  return (
    <div className="kr-regler" role="radiogroup" aria-label={titel}>
      <span className="kr-regler-titel">{titel}</span>
      <div className="kr-regler-reihe">
        {optionen.map((o, i) => (
          <button key={o.id} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={wert === o.id} tabIndex={aktiv === i || (aktiv < 0 && i === 0) ? 0 : -1}
            className={"kr-stufe" + (wert === o.id ? " an" : "")} disabled={gesperrt && wert !== o.id} onClick={() => onWahl(o.id)} onKeyDown={(e) => taste(e, i)}
            aria-label={o.zeichen ? `${o.text}, Zeichen ${o.zeichen === "<" ? "kleiner als" : "größer als"}` : o.text}>
            {o.zeichen && <span className="kr-zeichen" aria-hidden="true">{o.zeichen}</span>}
            <span className="kr-stufe-text">{o.text}</span>
            {wert === o.id && <Check className="kr-haken" size={14} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function Szene({ a, runde, e, onAendern, onBestaetigen }: { a: SzenenAufgabe; runde: Runde; e: Einstellung; onAendern: (teil: Partial<Einstellung>) => void; onBestaetigen: () => void }) {
  const Bild = SYMBOLE[a.szene.symbol];
  const gesperrt = runde.phase === "fertig";
  const zeige = runde.gezeigt ?? e;
  const probe = () => {
    try {
      entsperren();
      for (const t of hoerprobe(zeige)) spieleTon(t.midi, { dauer: t.dauer, pegel: t.pegel, nach: t.nach });
    } catch { /* ohne Ton geht das Spiel genauso */ }
  };
  return (
    <div className="kr-szene">
      <div className="kr-szene-karte">
        <span className="kr-szene-bild" aria-hidden="true"><Bild size={34} /></span>
        <div><h3>{a.szene.titel}</h3><p>{a.szene.text}</p></div>
      </div>
      <Regler titel="Lautstärke" optionen={LAUTSTAERKE.map((b) => ({ id: b.rang, text: b.id }))} wert={zeige.laut} gesperrt={gesperrt} onWahl={(id) => onAendern({ laut: Number(id) })} />
      <Regler titel="Tempo" optionen={TEMPO.map((b) => ({ id: b.rang, text: b.id }))} wert={zeige.tempo} gesperrt={gesperrt} onWahl={(id) => onAendern({ tempo: Number(id) })} />
      <Regler titel="Veränderung" optionen={VERAEND_WAHL} wert={zeige.veraend} gesperrt={gesperrt} onWahl={(id) => onAendern({ veraend: id as Einstellung["veraend"] })} />
      <div className="kr-szene-knoepfe">
        {!gesperrt && <button type="button" className="button primary kr-gross" onClick={onBestaetigen}>Einstellen</button>}
        <button type="button" className="button secondary kr-gross" onClick={probe} disabled={zeige.laut === null || zeige.tempo === null}>
          <Volume2 size={18} aria-hidden="true" /> Probe hören
        </button>
      </div>
    </div>
  );
}

// ---------- Spiel ----------

const startwert = () => Math.floor(Math.random() * 2147483647) + 1;

export function KonzertRegie({ stufe, onFertig }: SoloProps) {
  const benutzer = useBenutzerId();
  const [runde, setRunde] = useState<Runde>(() => neueRunde(stufe as Stufe, startwert()));
  const [auswahl, setAuswahl] = useState<string | null>(null);
  const [huepft, setHuepft] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<Meldung | null>(null);
  const [einstellung, setEinstellung] = useState<Einstellung>(LEERE_EINSTELLUNG);
  const [vorher] = useState<Freischaltung[]>(() => freischaltungen(benutzer, SPIEL_ID));
  const [nachher, setNachher] = useState<Freischaltung[] | null>(null);
  const letzte = useRef<ErgebnisArt | null>(null);
  /** Erklärung der letzten Hilfe: bleibt bei „richtig“ stehen, bis die Aufgabe wechselt oder ein neuer Fehler kommt */
  const hilfeText = useRef<string | null>(null);
  const gemeldet = useRef(false);
  const [abzeichenNeu, setAbzeichenNeu] = useState(false);
  const rundeRef = useRef(runde);
  rundeRef.current = runde;
  const auswahlRef = useRef<string | null>(null);
  auswahlRef.current = auswahl;

  const aufgabe = aktuelle(runde);
  const aktiv = runde.status === "laeuft";
  const sichtbar = nachher ?? vorher;
  const alsText = runde.aufgaben.length;

  // Nach einer sauberen Lösung geht es von selbst weiter; nach einer Hilfe wartet die Erklärung auf „Weiter“
  useEffect(() => {
    if (runde.phase !== "fertig" || !aktiv || letzte.current !== "richtig" || hilfeText.current) return;
    const t = setTimeout(() => setRunde((r) => weiter(r)), 1300);
    return () => clearTimeout(t);
  }, [runde.phase, runde.index, aktiv]);

  // Neue Aufgabe: Wahl und Regler zurücksetzen
  useEffect(() => { setAuswahl(null); setEinstellung(LEERE_EINSTELLUNG); setMeldung(null); hilfeText.current = null; }, [runde.index]);
  useEffect(() => { if (!huepft) return; const t = setTimeout(() => setHuepft(null), 900); return () => clearTimeout(t); }, [huepft]);

  // Ende: Abzeichen speichern und melden (der Kern zeigt danach seinen Block mit Stern und „Nochmal“)
  useEffect(() => {
    if (runde.status === "laeuft" || gemeldet.current) return;
    gemeldet.current = true;
    const geschafft = runde.status === "geschafft";
    if (geschafft) setAbzeichenNeu(abzeichenSetzen(benutzer, SPIEL_ID, stufe));
    setNachher(freischaltungen(benutzer, SPIEL_ID));
    onFertig(geschafft);
  }, [runde.status, benutzer, stufe, onFertig]);

  const gebe = useCallback((art: ErgebnisArt, text: string) => {
    letzte.current = art;
    if (art === "hilfe") hilfeText.current = text.replace(/^Die Karte rastet an der richtigen Stelle ein\. /, "");
    else if (art === "falsch") hilfeText.current = null;
    const mitHilfe = art === "richtig" && hilfeText.current && !text.includes(hilfeText.current) ? `${text}\n${hilfeText.current}` : text;
    setMeldung(mitHilfe ? { art, text: mitHilfe } : null);
  }, []);

  const legeKarte = useCallback((kartenId: string, platzId: string) => {
    const r = rundeRef.current;
    const erg = lege(r, kartenId, platzId);
    if (erg.art === "ignoriert") return;
    setRunde(erg.runde);
    gebe(erg.art, erg.meldung);
    // Nach einem Fehler bleibt die Karte gewählt (Tastatur: gleich ein anderer Platz); sonst liegt sie
    if (erg.art !== "falsch") setAuswahl(null);
    if (erg.art === "falsch" || erg.art === "hilfe") setHuepft(kartenId);
  }, [gebe]);

  const wahlKarte = useCallback((id: string) => {
    if (rundeRef.current.status !== "laeuft" || rundeRef.current.phase !== "arbeit") return;
    setAuswahl((a) => (a === id ? null : id));
  }, []);

  const wahlPlatz = useCallback((platzId: string) => {
    const r = rundeRef.current;
    if (r.status !== "laeuft" || r.phase !== "arbeit") return;
    if (r.belegung[platzId]) return;
    if (!auswahl) { gebe("besetzt", "Tippe zuerst eine Karte aus dem Vorrat."); return; }
    legeKarte(auswahl, platzId);
  }, [auswahl, gebe, legeKarte]);

  const einstellen = () => {
    const erg = bestaetige(rundeRef.current, einstellung);
    if (erg.art === "ignoriert") return;
    setRunde(erg.runde);
    gebe(erg.art, erg.meldung);
  };

  // Tastatur: Pfeile wählen die Karte, Zahlen den Platz, Esc löst die Wahl. Anhalten gibt es nicht: Das Spiel hat keine Uhr.
  useEffect(() => {
    const ab = (e: KeyboardEvent) => {
      const r = rundeRef.current;
      const ziel = e.target instanceof Element ? e.target : null;
      if (e.ctrlKey || e.metaKey || e.altKey || r.status !== "laeuft" || r.phase !== "arbeit") return;
      if (ziel && ["INPUT", "TEXTAREA", "SELECT"].includes(ziel.tagName)) return;
      if (ziel?.closest("[role=radiogroup]")) return;
      const a = r.aufgaben[r.index];
      if (a.art === "szene") return;
      const gelegt = new Set(Object.values(r.belegung));
      const vorrat = a.karten.filter((k) => !gelegt.has(k.id));
      if (e.key === "Escape") { setAuswahl(null); return; }
      const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (schritt && vorrat.length > 0) {
        e.preventDefault();
        setAuswahl((alt) => {
          const i = vorrat.findIndex((k) => k.id === alt);
          return vorrat[i < 0 ? (schritt > 0 ? 0 : vorrat.length - 1) : (i + schritt + vorrat.length) % vorrat.length].id;
        });
        return;
      }
      if (/^[1-9]$/.test(e.key)) {
        const platz = a.plaetze[Number(e.key) - 1];
        if (!platz) return;
        e.preventDefault();
        const karte = auswahlRef.current ?? (vorrat.length === 1 ? vorrat[0].id : null);
        if (!karte) { gebe("besetzt", "Wähle zuerst eine Karte mit den Pfeiltasten."); return; }
        if (r.belegung[platz.id]) { gebe("besetzt", "Dort liegt schon eine Karte. Wähle einen freien Platz."); return; }
        legeKarte(karte, platz.id);
      }
    };
    window.addEventListener("keydown", ab);
    return () => window.removeEventListener("keydown", ab);
  }, [gebe, legeKarte]);

  const eintraege = useMemo(() => haeufigste(runde.fehlerbuch, 3), [runde.fehlerbuch]);
  const neu = nachher ? neueFreischaltungen(vorher, nachher) : [];
  const erlaubt = erlaubteFehler(stufe as Stufe);
  const geschafft = runde.status === "geschafft";

  const rueckmeldung = (
    <Rueckmeldung meldung={meldung} frei={aufgabe.art === "szene"}
      aktion={runde.phase === "fertig" && (letzte.current !== "richtig" || hilfeText.current) ? <button type="button" className="button primary kr-gross" autoFocus onClick={() => setRunde((r) => weiter(r))}>Weiter</button> : undefined} />
  );

  return (
    <div className="kr">
      <ImSpielKopf>
        <span className="kr-kennzahlen">
          <span>Aufgabe {Math.min(runde.index + 1, alsText)} von {alsText}</span>
          <span className="kr-fehler-titel">Fehler</span>
          <span className="kr-fehler" role="img" aria-label={`${runde.fehler} von ${erlaubt} erlaubten Fehlern`}>
            {Array.from({ length: erlaubt }, (_, i) => <span key={i} className={"kr-punkt" + (i < runde.fehler ? " voll" : "")}>{i < runde.fehler ? "✗" : ""}</span>)}
          </span>
        </span>
      </ImSpielKopf>

      <Buehne plaetze={alsText} besetzt={runde.geloest} frei={sichtbar} applaus={geschafft} />

      {aktiv && (
        <section className="kr-aufgabe" aria-label="Aufgabe">
          <p className="kr-auftrag">{aufgabe.auftrag}</p>
          {aufgabe.art !== "szene" && rueckmeldung}
          {aufgabe.art === "szene"
            ? <Szene a={aufgabe} runde={runde} e={einstellung} onAendern={(teil) => setEinstellung((alt) => ({ ...alt, ...teil }))} onBestaetigen={einstellen} />
            : <Zuordnen a={aufgabe} runde={runde} auswahl={auswahl} huepft={huepft} onKarte={wahlKarte} onPlatz={wahlPlatz} />}
          {aufgabe.art === "szene" && rueckmeldung}
        </section>
      )}

      {!aktiv && meldung && meldung.art === "hilfe" && <Rueckmeldung meldung={meldung} />}

      {!aktiv && (
        <section className={"kr-ende" + (geschafft ? " geschafft" : "")} aria-label="Ergebnis">
          <h3>{geschafft ? "Applaus! Das ganze Orchester spielt." : "Das Konzert braucht noch eine Probe."}</h3>
          <p>{runde.fehler === 0 ? "Kein einziger Fehler." : `Du hast ${runde.fehler} Fehler gemacht, erlaubt waren ${erlaubt}.`}</p>
          {geschafft && abzeichenNeu && <p className="kr-neu"><Award size={18} aria-hidden="true" /> <strong>Abzeichen für Stufe {stufe}</strong></p>}
          {neu.length > 0 && <p className="kr-neu"><Sparkles size={18} aria-hidden="true" /> Neu freigeschaltet: <strong>{neu.map((f) => f.name).join(", ")}</strong></p>}
          {eintraege.length > 0 && (
            <div className="kr-gemerkt">
              <h4>{geschafft ? "Das hast du dir gemerkt" : "Das solltest du dir merken"}</h4>
              <ul>{eintraege.map((e) => <li key={e.schluessel}>{e.erklaerung}</li>)}</ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** Kleine Vorschau für „Aufgaben verteilen“: die Bühne mit drei Orchestermitgliedern */
export function KonzertRegieVorschau() {
  return <div className="kr-vorschau"><Buehne plaetze={5} besetzt={3} frei={[]} applaus={false} /></div>;
}
