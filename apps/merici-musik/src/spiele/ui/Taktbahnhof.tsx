// Oberfläche von „Taktbahnhof“ (Klasse 5) und „Taktbahnhof für Profis“ (Klasse 6). Die Regeln stehen in ../taktbahnhof.ts.
// Bedienung: Waggon im Lager antippen, dann ein Gleis antippen (der Waggon wird hinten angehängt). Ein Waggon auf dem Gleis
// geht mit einem Tipp zurück. Tastatur: ← → Waggon, ↑ ↓ oder 1 bis 3 Gleis, Enter legt, Rücktaste nimmt den letzten zurück,
// P und Esc halten an. Die Leertaste löst nur auf Knöpfen etwas aus. Ohne Ton spielbar (der Ton ist nur ein Zusatz bei der Abfahrt).
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type KeyboardEvent } from "react";
import { BookOpen, Check, Clock, Eraser, Info, Lightbulb, Pause, Play, Undo2, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { ImSpielKopf } from "@schule/kern/src/ui/spiele/kopfSlot";
import { Rhythmus } from "@schule/noten/src/RhythmusZeile";
import { spieleTon } from "@schule/noten/src/klang";
import "../../ui/exercise/musik/schrift";
import {
  ARTEN, LOESUNG_NACH, T44, T68, aktuellerZug, dauerText, fahrplanMs, gleisInfo, klangFolge, lagerIds, lege, leereGleis, letzterZurueck,
  loesungMoeglich, loesungZeigen, neuesSpiel, nimmWaggon, ruecknahmeKostet, tafelKostet, tafelOeffnen, tick, waggon, weiter, zufall,
  type Art, type ArtId, type Ergebnis, type KartenId, type Meldung, type Stand, type Stufe, type Takt, type Variante,
} from "../taktbahnhof";
import { abzeichenSetzen } from "../abzeichen";
import { freischaltungen, istFrei, neueFreischaltungen, registriereSammlung, type Freischaltung } from "../sammlung";
import { Endkarte } from "./Endkarte";
import { TonSchalter } from "./TonSchalter";
import { useBenutzerId } from "./benutzer";
import { useSpielUhr } from "./uhr";
import "./taktbahnhof.css";

/** Pixel je Sechzehntel im maßstäblichen Raster (ein Achtel ist so 56 px breit) */
const PX = 28;

const SPIEL_ID: Record<Variante, string> = { "5": "taktbahnhof", "6": "taktbahnhof-6" };

/** Loks der Sammlung: Stufe 1, 2, 3 schalten je eine andere Lok frei */
const LOKS: Record<Variante, readonly [string, string, string]> = {
  "5": ["Rote Lok", "Blaue Lok", "Goldene Lok"],
  "6": ["Grüne Lok", "Silberne Lok", "Violette Lok"],
};
const LOK_FARBE: Record<Variante, readonly [string, string, string]> = {
  "5": ["#c2413a", "#2f6db5", "#d4a017"],
  "6": ["#2e8b57", "#8d99a6", "#7b4bb0"],
};
const LOK_STANDARD = "#5f6f84";
registriereSammlung(SPIEL_ID["5"], LOKS["5"]);
registriereSammlung(SPIEL_ID["6"], LOKS["6"]);

interface Anzeige extends Meldung {
  id: number;
  /** „wahl“: der Hinweis, zuerst einen Waggon zu wählen (verschwindet, sobald einer gewählt ist) */
  tag?: "wahl";
}

/** Neue Meldung anhängen. Dieselbe Meldung nicht doppelt stapeln, höchstens zwei zeigen. */
function mitMeldung(liste: Anzeige[], m: Meldung, id: number, tag?: "wahl"): Anzeige[] {
  const alt = liste.find((x) => x.text === m.text);
  const neu: Anzeige = { ...m, karte: m.karte ?? alt?.karte, id, tag };
  return [...liste.filter((x) => x !== alt), neu].slice(-2);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Bausteine
// ---------------------------------------------------------------------------------------------------------------------------------

function Lok({ farbe }: { farbe: string }) {
  return (
    <svg className="tb-lok" viewBox="0 0 70 38" width={70} height={38} aria-hidden="true">
      <rect x="2" y="12" width="42" height="18" rx="4" fill={farbe} />
      <rect x="40" y="3" width="26" height="27" rx="4" fill={farbe} />
      <rect x="46" y="8" width="12" height="10" rx="2" fill="#fbf8f1" />
      <rect x="9" y="3" width="9" height="11" rx="2" fill="#3b3b3b" />
      <rect x="0" y="30" width="70" height="3" rx="1.5" fill="#3b3b3b" />
      <circle cx="14" cy="31" r="5.5" fill="#2a2a2a" /><circle cx="32" cy="31" r="5.5" fill="#2a2a2a" /><circle cx="54" cy="31" r="5.5" fill="#2a2a2a" />
      <circle cx="14" cy="31" r="1.8" fill="#bbb" /><circle cx="32" cy="31" r="1.8" fill="#bbb" /><circle cx="54" cy="31" r="1.8" fill="#bbb" />
    </svg>
  );
}

/** Notenbild eines Waggons (Bravura-Zeichen aus dem Notenpaket) */
function Notenbild({ art, abstand }: { art: Art; abstand: number }) {
  return (
    <Rhythmus
      elemente={art.elemente} abstand={abstand} ohneLinie knapp
      takt={art.id === "dreiachtel" ? T68 : undefined} taktartZeigen={false}
      beschreibung={art.name}
    />
  );
}

/** Zahl am Waggon: „2 Schläge“ (lang) oder „2“ (kurz, für schmale Waggons auf dem Gleis) */
function zahlVon(art: Art, takt: Takt, kurz: boolean): string {
  const text = dauerText(art.d, takt);
  return kurz ? text.split(" ")[0] : text;
}

function WaggonBild({ art, zahl, abstand = 7 }: { art: Art; zahl?: string; abstand?: number }) {
  return (
    <span className={"tb-wg" + (art.pause ? " pause" : "")}>
      <span className="tb-fenster"><Notenbild art={art} abstand={abstand} /></span>
      {art.pause && <span className="tb-pausenband">Pause</span>}
      {zahl && <span className="tb-zahl">{zahl}</span>}
    </span>
  );
}

function Bildkarte({ id }: { id: KartenId }) {
  if (id === "partner") {
    // Nur die Schlagaufteilung, kein Notenzeichen für die freie Hälfte (sonst wäre der fehlende Waggon verraten)
    return (
      <figure className="tb-karte" aria-label="Ein Schlag ist erst zur Hälfte belegt. Was passt in die freie Hälfte?">
        <div className="tb-karte-bild">
          <span className="tb-karte-teil">
            <svg viewBox="0 0 104 36" width={104} height={36} aria-hidden="true">
              <rect x="2" y="2" width="100" height="32" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
              <rect x="3" y="3" width="49" height="30" rx="4" fill="currentColor" opacity="0.28" />
              <line x1="52" y1="2" x2="52" y2="34" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
              <text x="77" y="25" textAnchor="middle" fontSize="20" fontWeight="700" fill="currentColor">?</text>
            </svg>
            <small>ein Schlag: belegt und ?</small>
          </span>
        </div>
      </figure>
    );
  }
  return (
    <figure className="tb-karte" aria-label="Im 6/8-Takt stehen zweimal drei Achtel.">
      <div className="tb-karte-bild">
        <span className="tb-karte-teil">
          <Rhythmus elemente={[{ wert: 8 }, { wert: 8 }, { wert: 8 }, { wert: 8 }, { wert: 8 }, { wert: 8 }]} takt={T68} taktartZeigen={false} abstand={8} ohneLinie />
          <small>drei Achtel, dann drei Achtel</small>
        </span>
      </div>
    </figure>
  );
}

function Tafel({ stand, onZu }: { stand: Stand; onZu: () => void }) {
  const k = stand.konfig;
  const zu = useRef<HTMLButtonElement>(null);
  useEffect(() => { zu.current?.focus(); }, []);
  const zeilen = (ids: readonly ArtId[], takt: Takt) => ids.map((id) => ({ art: ARTEN[id], text: dauerText(ARTEN[id].d, takt) }));
  const teile: { titel: string; zeilen: ReturnType<typeof zeilen> }[] = [];
  if (k.arten4.length) teile.push({ titel: k.arten68.length ? "In 4/4, 3/4 und 2/4 zählt ein Viertel 1" : "Ein Viertel zählt 1", zeilen: zeilen(k.arten4, T44) });
  if (k.arten68.length) teile.push({ titel: "In 6/8 zählt ein Achtel 1", zeilen: zeilen(k.arten68, T68) });
  return (
    <div className="tb-tafel" role="dialog" aria-label="Notenwerte">
      <div className="tb-tafel-kopf">
        <h3>Notenwerte</h3>
        <button type="button" className="tb-knopf" ref={zu} onClick={onZu}><X size={20} aria-hidden="true" /> Schließen</button>
      </div>
      <div className="tb-tafel-teile">
        {teile.map((t) => (
          <section key={t.titel}>
            <h4>{t.titel}</h4>
            <ul>
              {t.zeilen.map(({ art, text }) => (
                <li key={art.id}>
                  <span className="tb-tafel-bild"><Notenbild art={art} abstand={7} /></span>
                  <span className="tb-tafel-name">{art.name}</span>
                  <strong>{text}</strong>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {!k.tafelFrei && <p className="tb-tafel-hinweis">Die Tafel ist einmal je Zug frei. Danach kostet jedes Öffnen einen Fehlerpunkt.</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Ein Gleis
// ---------------------------------------------------------------------------------------------------------------------------------

function Gleis({ stand, g, bereit, gewaehlt, wackelt, onLegen, onZurueck, onLeeren, gesperrt }: {
  stand: Stand;
  g: number;
  bereit: boolean;
  gewaehlt: boolean;
  wackelt: number | null;
  onLegen: (g: number) => void;
  onZurueck: (id: number) => void;
  onLeeren: (g: number) => void;
  gesperrt: boolean;
}) {
  const k = stand.konfig;
  const gi = gleisInfo(stand, g);
  const takt = gi.takt;
  const einheiten = takt.d / takt.einheit;
  const breite = takt.d * PX;
  return (
    <div
      onClick={(e) => { if (!(e.target as HTMLElement).closest("button")) onLegen(g); }}
      className={"tb-gleis" + (gi.voll ? " voll" : "") + (gewaehlt ? " gewaehlt" : "") + (wackelt !== null ? ` w${wackelt % 2}` : "")}>
      <div className="tb-gleis-kopf">
        <strong>Gleis {g + 1}</strong>
        <span className="tb-takt">{takt.text}</span>
        <span className="tb-einheit">Einheit {takt.sechsAcht ? "Achtel" : "Viertel"}</span>
      </div>
      <div className={"tb-schiene" + (k.fuellstand ? " mass" : "") + (bereit ? " bereit" : "")} style={k.fuellstand ? { width: breite } : undefined}>
        <button type="button" className="tb-ablage" disabled={gesperrt} onClick={() => onLegen(g)} aria-label={`Gleis ${g + 1}, ${takt.text}, Waggon hier ablegen`}>
          {!k.fuellstand && gi.arten.length === 0 && <span aria-hidden="true">Hier ablegen</span>}
        </button>
        {k.fuellstand && (
          <div className="tb-raster" aria-hidden="true">
            {Array.from({ length: einheiten }, (_, i) => (
              <span key={i} className={"tb-zelle" + (takt.sechsAcht && i === 3 ? " mitte" : "")} style={{ left: i * takt.einheit * PX, width: takt.einheit * PX }}>{i + 1}</span>
            ))}
          </div>
        )}
        <div className="tb-wagen">
          {stand.gleise[g].map((id) => {
            const art = ARTEN[waggon(stand, id).art];
            return (
              <button
                key={id} type="button" disabled={gesperrt} onClick={() => onZurueck(id)}
                className={"tb-auf" + (k.fuellstand ? " mass" : "")} style={k.fuellstand ? { width: Math.max(44, art.d * PX) } : undefined}
                aria-label={`${art.name} zurücknehmen`} title="Zurücknehmen"
              >
                <WaggonBild art={art} abstand={k.fuellstand ? 8 : 6} zahl={k.zahlen ? zahlVon(art, takt, true) : undefined} />
              </button>
            );
          })}
        </div>
      </div>
      <div className="tb-gleis-ende">
        {gi.voll && <span className="tb-haken" role="img" aria-label="Gleis voll"><Check size={22} strokeWidth={3.2} aria-hidden="true" /></span>}
        {stand.gleise[g].length > 0 && !gesperrt && (
          <button type="button" className="tb-icon" onClick={() => onLeeren(g)} aria-label={`Gleis ${g + 1} leeren`} title="Gleis leeren"><Eraser size={20} aria-hidden="true" /></button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Das Spiel
// ---------------------------------------------------------------------------------------------------------------------------------

export function Taktbahnhof({ variante, stufe, onFertig }: SoloProps & { variante: Variante }) {
  const spielId = SPIEL_ID[variante];
  const userId = useBenutzerId();
  const start = useMemo(() => neuesSpiel(variante, stufe as Stufe, zufall(Math.floor(Math.random() * 2147483647))), [variante, stufe]);
  const [stand, setStand] = useState<Stand>(start);
  const ref = useRef(stand);
  const [meldungen, setMeldungen] = useState<Anzeige[]>([]);
  const meldeId = useRef(1);
  const [wahlId, setWahlId] = useState<number | null>(null);
  const wahlRef = useRef<number | null>(null);
  wahlRef.current = wahlId;
  const [gleisWahl, setGleisWahl] = useState(0);
  const gleisWahlRef = useRef(0);
  gleisWahlRef.current = gleisWahl;
  const [tafelOffen, setTafelOffen] = useState(false);
  const tafelRef = useRef(false);
  tafelRef.current = tafelOffen;
  const [ton, setTon] = useState(false);
  const tonRef = useRef(false);
  tonRef.current = ton;
  const [wackeln, setWackeln] = useState<{ g: number; n: number } | null>(null);
  const meldRef = useRef<HTMLDivElement>(null);
  const [, neuZeichnen] = useReducer((n: number) => n + 1, 0);
  const root = useRef<HTMLDivElement>(null);
  const viaTaste = useRef(false);
  const k = stand.konfig;
  const zug = aktuellerZug(stand);
  const frei = useMemo(() => freischaltungen(userId, spielId), [userId, spielId]);
  const lokFarbe = useMemo(() => {
    for (const s of [3, 2, 1] as const) if (istFrei(frei, s)) return LOK_FARBE[variante][s - 1];
    return LOK_STANDARD;
  }, [frei, variante]);

  const anwenden = useCallback((r: Ergebnis) => {
    const alt = ref.current;
    ref.current = r.stand;
    setStand(r.stand);
    const m = r.meldung;
    // Eine gültige Ablage oder Rücknahme macht alte Fehlermeldungen (samt Bildkarte) und den Wahl-Hinweis überholt
    const geaendert = r.stand.gleise.some((x, i) => x.length !== alt.gleise[i]?.length) || r.stand.nr !== alt.nr;
    setMeldungen((l) => {
      const rest = geaendert ? l.filter((x) => x.art !== "fehler" && x.tag !== "wahl") : l;
      return m ? mitMeldung(rest, m, meldeId.current++) : rest;
    });
  }, []);

  const melde = useCallback((m: Meldung, tag?: "wahl") => setMeldungen((l) => mitMeldung(l, m, meldeId.current++, tag)), []);

  // Uhr: läuft nur beim Legen, nicht bei geöffneter Tafel, steht beim Anhalten (Tab-Wechsel, P, Esc)
  const acc = useRef(0);
  const uhr = useSpielUhr({
    laeuft: stand.phase === "legen" && !tafelOffen,
    onSchritt: (dt) => {
      acc.current += dt;
      if (acc.current < 250) return;
      const d = acc.current;
      acc.current = 0;
      anwenden(tick(ref.current, d));
    },
  });
  const pausiertRef = useRef(false);
  pausiertRef.current = uhr.pausiert;
  const { anhalten, weiter: uhrWeiter } = uhr;

  // Eine neue Fehlermeldung muss zu sehen sein, auch auf einem niedrigen Tablet-Fenster (tut nichts, wenn sie schon im Bild ist)
  const neueste = meldungen[meldungen.length - 1];
  useEffect(() => {
    if (neueste?.art === "fehler") meldRef.current?.scrollIntoView({ block: "nearest", behavior: "auto" });
  }, [neueste?.id, neueste?.art]);

  // Ton nur als Zusatz: bei der Abfahrt spielt der Zug den Rhythmus
  const abgefahren = useRef(0);
  useEffect(() => {
    if (stand.abgefahren === abgefahren.current) return;
    abgefahren.current = stand.abgefahren;
    if (!tonRef.current) return;
    for (const n of klangFolge(stand)) spieleTon(72, { dauer: n.dauer, nach: n.nach, pegel: 0.6 });
  }, [stand]);

  // Ende: einmal melden, Abzeichen speichern (die Endkarte ist rein lesend, der Kern zeigt „Stufe geschafft“)
  const geschafft = stand.ergebnis === "geschafft";
  const gemeldet = useRef(false);
  const vorher = useRef<Freischaltung[]>(frei);
  const [abzeichenNeu, setAbzeichenNeu] = useState(false);
  const [neu, setNeu] = useState<Freischaltung[]>([]);
  useEffect(() => {
    if (stand.ergebnis === null || gemeldet.current) return;
    gemeldet.current = true;
    if (geschafft) {
      setAbzeichenNeu(abzeichenSetzen(userId, spielId, stufe));
      setNeu(neueFreischaltungen(vorher.current, freischaltungen(userId, spielId)));
    }
    onFertig(geschafft);
  }, [stand.ergebnis, geschafft, userId, spielId, stufe, onFertig]);

  // ----- Handlungen
  const waehle = useCallback((id: number | null) => {
    setWahlId(id);
    wahlRef.current = id;
    if (id !== null) setMeldungen((l) => (l.some((x) => x.tag === "wahl") ? l.filter((x) => x.tag !== "wahl") : l));
  }, []);

  const legeAuf = useCallback((g: number) => {
    const s = ref.current;
    if (s.phase !== "legen" || pausiertRef.current || tafelRef.current) return;
    const id = wahlRef.current;
    if (id === null) { viaTaste.current = false; melde({ art: "info", text: "Tippe zuerst einen Waggon im Lager an." }, "wahl"); return; }
    const vorherLager = lagerIds(s);
    const r = lege(s, id, g);
    anwenden(r);
    if (r.meldung?.art === "fehler") setWackeln((w) => ({ g, n: (w?.n ?? 0) + 1 }));
    const nachLager = lagerIds(r.stand);
    if (nachLager.length < vorherLager.length && viaTaste.current) {
      const i = Math.min(vorherLager.indexOf(id), nachLager.length - 1);
      waehle(nachLager[i] ?? null);
    } else if (nachLager.length < vorherLager.length) waehle(null);
    viaTaste.current = false;
  }, [anwenden, melde, waehle]);

  const zurueck = useCallback((id: number) => {
    if (ref.current.phase !== "legen" || pausiertRef.current || tafelRef.current) return;
    anwenden(nimmWaggon(ref.current, id));
  }, [anwenden]);

  const letzten = useCallback(() => {
    if (ref.current.phase !== "legen" || pausiertRef.current || tafelRef.current) return;
    anwenden(letzterZurueck(ref.current));
  }, [anwenden]);

  const leeren = useCallback((g: number) => {
    if (ref.current.phase !== "legen" || pausiertRef.current || tafelRef.current) return;
    anwenden(leereGleis(ref.current, g));
  }, [anwenden]);

  const tafelAuf = useCallback(() => {
    if (ref.current.phase !== "legen" || pausiertRef.current) return;
    anwenden(tafelOeffnen(ref.current));
    setTafelOffen(true);
  }, [anwenden]);

  const tafelZu = useCallback(() => { setTafelOffen(false); root.current?.focus({ preventScroll: true }); }, []);

  const loesung = useCallback(() => {
    if (!loesungMoeglich(ref.current) || pausiertRef.current) return;
    waehle(null);
    anwenden(loesungZeigen(ref.current));
  }, [anwenden, waehle]);

  const weiterGehen = useCallback(() => {
    const s = ref.current;
    if (s.phase !== "fahrt" && s.phase !== "loesung") return;
    const n = weiter(s);
    ref.current = n;
    setStand(n);
    setMeldungen([]);
    waehle(null);
    setGleisWahl(0);
    acc.current = 0;
    neuZeichnen();
    root.current?.focus({ preventScroll: true });
  }, [waehle]);

  // P und Esc halten an (Esc schließt zuerst die Tafel); die Leertaste wirkt nur auf Knöpfen
  useEffect(() => {
    const unten = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "p" && e.key !== "P" && e.key !== "Escape") return;
      if (e.key === "Escape" && tafelRef.current) { e.preventDefault(); tafelZu(); return; }
      if (ref.current.phase === "ende") return;
      e.preventDefault();
      if (pausiertRef.current) uhrWeiter(); else anhalten();
    };
    window.addEventListener("keydown", unten);
    return () => window.removeEventListener("keydown", unten);
  }, [anhalten, uhrWeiter, tafelZu]);

  const taste = (e: KeyboardEvent<HTMLDivElement>) => {
    if (pausiertRef.current || tafelRef.current) return;
    const s = ref.current;
    const direkt = e.target === e.currentTarget;
    if (s.phase === "fahrt" || s.phase === "loesung") {
      if (e.key === "Enter" && direkt) { e.preventDefault(); weiterGehen(); }
      return;
    }
    if (s.phase !== "legen") return;
    const lager = lagerIds(s);
    const anzahl = s.gleise.length;
    switch (e.key) {
      case "ArrowRight": case "ArrowLeft": {
        e.preventDefault();
        if (lager.length === 0) return;
        const i = lager.indexOf(wahlRef.current ?? -1);
        const naechst = e.key === "ArrowRight" ? (i + 1) % lager.length : (i <= 0 ? lager.length - 1 : i - 1);
        waehle(lager[naechst]);
        return;
      }
      case "ArrowDown": case "ArrowUp":
        e.preventDefault();
        setGleisWahl((g) => (e.key === "ArrowDown" ? (g + 1) % anzahl : (g + anzahl - 1) % anzahl));
        return;
      case "1": case "2": case "3":
        if (Number(e.key) <= anzahl) { e.preventDefault(); setGleisWahl(Number(e.key) - 1); }
        return;
      case "Enter":
        if (!direkt) return;
        e.preventDefault();
        viaTaste.current = true;
        if (wahlRef.current === null && lager.length) { waehle(lager[0]); viaTaste.current = false; return; }
        legeAuf(gleisWahlRef.current);
        return;
      case "Backspace":
        e.preventDefault();
        letzten();
        return;
    }
  };
  const leertaste = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " " && !(e.target as HTMLElement).closest("button")) { e.preventDefault(); e.stopPropagation(); }
  };

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    // Falls beim Start etwas anderes den Fokus nimmt (zum Beispiel der Knopf „So geht’s“), holen wir ihn kurz danach zurück
    const t = window.setTimeout(() => {
      const a = document.activeElement;
      if (!root.current?.contains(a) && (!a || a === document.body || (a as HTMLElement).classList?.contains("spiel-hilfe"))) root.current?.focus({ preventScroll: true });
    }, 150);
    return () => window.clearTimeout(t);
  }, []);

  // ----- Anzeige
  const lager = lagerIds(stand);
  const legen = stand.phase === "legen";
  const gesperrt = !legen || uhr.pausiert || tafelOffen;
  const zahlTakt = zug.takte[0];
  const fahrplan = k.fahrplan && legen;
  const plan = fahrplanMs(stand) / 1000;
  const gebraucht = stand.zugZeit / 1000;
  const lampen = Array.from({ length: k.grenze }, (_, i) => i < stand.punkte);

  return (
    <div
      className={`tb stufe${stufe}${k.fuellstand ? " mass" : ""}`} ref={root} tabIndex={0} role="application"
      aria-label="Taktbahnhof: Pfeiltasten wählen Waggon und Gleis, Enter legt, Rücktaste nimmt den letzten Waggon zurück, P hält an"
      onKeyDown={taste} onKeyDownCapture={leertaste} onKeyUpCapture={leertaste}
    >
      <ImSpielKopf>
        <span className="tb-kopfwert">Zug {Math.min(stand.nr + 1, stand.zuege.length)} von {stand.zuege.length}</span>
        <span className="tb-kopfwert tb-punkte" aria-label={`Fehlerpunkte: ${stand.punkte} von ${k.grenze} erlaubt`}>
          Fehler <span className="tb-lampen" aria-hidden="true">{lampen.map((an, i) => <i key={i} className={an ? "an" : ""} />)}</span>
          <span className="tb-lampen-zahl">{stand.punkte} von {k.grenze}</span>
        </span>
      </ImSpielKopf>

      <div className="tb-leiste">
        <ol className="tb-strecke" aria-label="Züge">
          {stand.zuege.map((_, i) => {
            const fertig = i < stand.nr || (i === stand.nr && stand.phase !== "legen" && stand.abgefahren > i);
            return (
              <li key={i} className={fertig ? "fertig" : i === stand.nr ? "jetzt" : ""} aria-label={`Zug ${i + 1}${fertig ? ", abgefahren" : i === stand.nr ? ", jetzt" : ""}`}>
                {fertig ? <Check size={16} strokeWidth={3.2} aria-hidden="true" /> : i + 1}
              </li>
            );
          })}
        </ol>
        {fahrplan && (
          <div className={"tb-fahrplan" + (gebraucht > plan ? " spaet" : "")}>
            <Clock size={18} aria-hidden="true" />
            <span>Fahrplan</span>
            <span className="tb-balken" aria-hidden="true"><i style={{ width: `${Math.min(100, (gebraucht / plan) * 100)}%` }} /></span>
            <span className="tb-fahrplan-text">{gebraucht > plan ? "verspätet" : "pünktlich"}</span>
          </div>
        )}
        <div className="tb-leiste-rechts">
          <TonSchalter an={ton} onUmschalten={setTon} />
          <button type="button" className="tb-knopf" onClick={anhalten} disabled={stand.phase === "ende"}><Pause size={20} aria-hidden="true" /> <span>Anhalten</span></button>
        </div>
      </div>

      <div className="tb-gleise">
        {stand.gleise.map((_, g) => (
          <Gleis
            key={`${stand.nr}-${g}`} stand={stand} g={g} bereit={wahlId !== null && legen} gewaehlt={g === gleisWahl && legen}
            wackelt={wackeln?.g === g ? wackeln.n : null} onLegen={(x) => { setGleisWahl(x); legeAuf(x); root.current?.focus({ preventScroll: true }); }} onZurueck={zurueck} onLeeren={leeren} gesperrt={gesperrt}
          />
        ))}
      </div>

      <div className="tb-meldungen" ref={meldRef} role="status" aria-live="polite">
        {meldungen.length === 0 && <p className="tb-meldung leer">{legen ? "Waggon antippen, dann Gleis antippen." : " "}</p>}
        {[...meldungen].reverse().map((m, i) => (
          <div key={m.id} className={`tb-meldung ${m.art}${i > 0 ? " alt" : ""}`}>
            {m.art === "fehler" ? <X size={20} strokeWidth={3} aria-hidden="true" /> : m.art === "gut" ? <Check size={20} strokeWidth={3} aria-hidden="true" /> : <Info size={20} aria-hidden="true" />}
            <span className="tb-meldung-text">{m.text}</span>
            {m.karte && <Bildkarte id={m.karte} />}
          </div>
        ))}
      </div>

      {legen && (
        <section className="tb-lager" aria-label="Lager">
          <h3>Lager</h3>
          <div className="tb-lager-reihe">
            {lager.length === 0 && <p className="tb-leer">Das Lager ist leer.</p>}
            {lager.map((id) => {
              const art = ARTEN[waggon(stand, id).art];
              const an = id === wahlId;
              return (
                <button
                  key={id} type="button" className={"tb-lagerwagen" + (an ? " gewaehlt" : "")} aria-pressed={an} disabled={gesperrt}
                  onClick={() => { viaTaste.current = false; waehle(an ? null : id); root.current?.focus({ preventScroll: true }); }}
                  aria-label={k.zahlen ? `${art.name}, ${zahlVon(art, zahlTakt, false)}` : art.name}
                >
                  <WaggonBild art={art} abstand={7} zahl={k.zahlen ? zahlVon(art, zahlTakt, false) : undefined} />
                </button>
              );
            })}
          </div>
          <div className="tb-aktionen">
            <button type="button" className="tb-knopf" onClick={letzten} disabled={gesperrt || stand.verlauf.length === 0}>
              <Undo2 size={20} aria-hidden="true" /> <span>Letzten zurück</span>{ruecknahmeKostet(stand) && <small>1 Punkt</small>}
            </button>
            <button type="button" className="tb-knopf" onClick={tafelAuf} disabled={gesperrt}>
              <BookOpen size={20} aria-hidden="true" /> <span>Notenwerte</span>{tafelKostet(stand) && <small>1 Punkt</small>}
            </button>
            {stand.ruhe >= LOESUNG_NACH && (
              <button type="button" className="tb-knopf hilfe" onClick={loesung} disabled={gesperrt}>
                <Lightbulb size={20} aria-hidden="true" /> <span>Lösung zeigen</span><small>3 Punkte</small>
              </button>
            )}
          </div>
        </section>
      )}

      {stand.phase === "fahrt" && (
        <section className="tb-abfahrt" aria-label="Der Zug fährt ab">
          <div className="tb-fahrt-bahn" aria-hidden="true"><span className="tb-fahrt-lok"><Lok farbe={lokFarbe} /></span></div>
          <p><strong>Zug {stand.nr + 1} fährt ab.</strong> Alle Gleise sind voll.</p>
          <button type="button" className="tb-gross" onClick={weiterGehen} autoFocus>Zug {stand.nr + 2}</button>
        </section>
      )}

      {stand.phase === "loesung" && (
        <section className="tb-abfahrt loesung" aria-label="Die Lösung">
          <p><Lightbulb size={20} aria-hidden="true" /> <strong>So geht es auf.</strong> Die Gleise zeigen eine Lösung.</p>
          <button type="button" className="tb-gross" onClick={weiterGehen} autoFocus>Weiter</button>
        </section>
      )}

      {stand.phase === "ende" && (
        <section className={"tb-ende" + (geschafft ? " geschafft" : "")} aria-label="Ergebnis">
          <div className="tb-ende-lok"><Lok farbe={lokFarbe} /></div>
          <p className="tb-ende-kopf">
            {geschafft
              ? `${stand.abgefahren === stand.zuege.length ? "Alle Züge sind abgefahren." : "Geschafft."} Fehlerpunkte: ${stand.punkte} von ${k.grenze} erlaubten.`
              : `Diese Fahrt ist zu Ende. Das waren zu viele Fehlerpunkte: ${stand.punkte}, erlaubt sind ${k.grenze}.`}
          </p>
          <ul className="tb-ende-chips">
            {geschafft && stand.punkte === 0 && <li><Check size={16} strokeWidth={3} aria-hidden="true" /> Fehlerfrei</li>}
            {geschafft && k.fahrplan && stand.puenktlich === stand.zuege.length && <li><Clock size={16} aria-hidden="true" /> Pünktlich</li>}
          </ul>
          <Endkarte geschafft={geschafft} stufe={stufe} abzeichenNeu={abzeichenNeu} freigeschaltet={neu} gemerkt={[]} gemerktTitel="Das hast du dir gemerkt" />
        </section>
      )}

      {tafelOffen && <Tafel stand={stand} onZu={tafelZu} />}

      {uhr.pausiert && stand.phase !== "ende" && (
        <div className="tb-pause" role="dialog" aria-label="Spiel angehalten">
          <div className="tb-pause-karte">
            <p><strong>Spiel angehalten</strong></p>
            <button type="button" className="tb-gross" onClick={() => { uhrWeiter(); root.current?.focus({ preventScroll: true }); }} autoFocus><Play size={22} aria-hidden="true" /> Weiter</button>
            <p className="tb-pause-hinweis">Mit P oder Esc geht es auch weiter.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export const TaktbahnhofSpiel = (p: SoloProps) => <Taktbahnhof variante="5" {...p} />;
export const TaktbahnhofProfis = (p: SoloProps) => <Taktbahnhof variante="6" {...p} />;

// ---------------------------------------------------------------------------------------------------------------------------------
// Vorschau (Aufgaben verteilen): zwei Gleise mit Waggons
// ---------------------------------------------------------------------------------------------------------------------------------

function VorschauBild({ profis }: { profis: boolean }) {
  const gleise: { text: string; arten: ArtId[] }[] = profis
    ? [{ text: "4/4", arten: ["punktviertel", "achtel", "sechzehntel4", "viertel"] }, { text: "6/8", arten: ["dreiachtel", "viertel", "achtel"] }]
    : [{ text: "4/4", arten: ["halbe", "viertel", "viertel"] }, { text: "3/4", arten: ["viertel", "achtelpaar", "viertel"] }];
  return (
    <div className="tb-vorschau" aria-hidden="true">
      {gleise.map((g) => (
        <div key={g.text} className="tb-vorschau-gleis">
          <span className="tb-takt">{g.text}</span>
          <span className="tb-vorschau-reihe">{g.arten.map((id, i) => <span key={i} className="tb-auf mass" style={{ width: ARTEN[id].d * 9 }}><WaggonBild art={ARTEN[id]} abstand={4} /></span>)}</span>
          <Check size={18} strokeWidth={3} className="tb-haken-klein" />
        </div>
      ))}
    </div>
  );
}

export const TaktbahnhofVorschau = () => <VorschauBild profis={false} />;
export const TaktbahnhofProfisVorschau = () => <VorschauBild profis />;
