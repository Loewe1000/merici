// Akkord-Schleuse, Oberfläche (Regeln: ../akkord-schleuse.ts). Ein Boot mit einem Dreiklang fährt auf die Schleuse zu, das Kind tippt
// das Tor: Dur, Moll oder vermindert. Alles in SVG und CSS, ohne Ton spielbar (Ton nur als Zusatz), mit Finger und Tastatur.
// Tasten: ← Dur, ↓ Moll, → vermindert (Stufe 1: → ist Moll) oder d, m, v; z = Halbtöne zählen; P oder Esc = Spiel anhalten.
// Die Leertaste löst nie etwas aus, auch nicht auf einem fokussierten Knopf.
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Check, Pause, Play, Wrench, X } from "lucide-react";
import { Notensystem } from "@schule/noten/src/Notensystem";
import { midi, positionVon } from "@schule/noten/src/tonhoehe";
import { spieleTon } from "@schule/noten/src/klang";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import {
  ART_NAME, beruehrung, DRAENGT_MS, fahrtAnteil, FLUT_SERIE, haeufigsteFehler, hilfeAnAus, kannWaehlen, neuesSpiel, SPIEL_ID, sichtbareMeldungen, schritt, tastenAktion, vorderstes,
  waehle, wartende, type Akkord, type Art, type Stand,
} from "../akkord-schleuse";
import { BREITE_KARTE, kartenNoten, lageText, spielGeometrie } from "../notation";
import { abzeichenSetzen } from "../abzeichen";
import { freischaltungen, neueFreischaltungen, type Freischaltung } from "../sammlung";
import { bewegungReduziert, REDUZIERT_TEMPO, useSpielUhr } from "./uhr";
import { useBenutzerId } from "./benutzer";
import { TonSchalter } from "./TonSchalter";
import { Rueckmeldung, type MeldungAnzeige } from "./Rueckmeldung";
import { Endkarte } from "./Endkarte";
import { MiniKlaviatur } from "./MiniKlaviatur";
import "./akkord-schleuse.css";

/** Namen der drei Freischaltungen (Bootsformen): ein Abzeichen je Stufe */
export const BOOTSFORMEN = ["Segelboot", "Dampfer", "Festtagsboot"] as const;

const GROSS = spielGeometrie("violin", BREITE_KARTE, 12);
const KLEIN = spielGeometrie("violin", BREITE_KARTE, 8);

const BESCHREIBUNG: Record<Art, string> = { dur: "Dur", moll: "Moll", vermindert: "vermindert" };

/** Notenkarte mit den drei Köpfen übereinander (die Vorzeichen stehen gestaffelt) */
function AkkordNoten({ akkord, klein }: { akkord: Akkord; klein?: boolean }) {
  const g = klein ? KLEIN : GROSS;
  const lagen = akkord.toene.map((t) => lageText(positionVon(t, "violin")));
  return <Notensystem g={g} schluessel="violin" noten={kartenNoten(akkord.toene, "violin")} beschreibung={`Dreiklang, unten ${lagen[0]}, dann ${lagen[1]}, oben ${lagen[2]}`} />;
}

/** Bootsrumpf mit den Zutaten der freigeschalteten Form (0 Kahn, 1 Segelboot, 2 Dampfer, 3 Festtagsboot) */
function BootRumpf({ form }: { form: number }) {
  return (
    <svg className={"sl-rumpf form" + form} viewBox="0 0 260 44" aria-hidden="true">
      {form >= 1 && <g className="sl-segel"><line x1={228} y1={2} x2={228} y2={26} /><path d="M 230 4 L 252 24 L 230 24 Z" /></g>}
      {form >= 2 && <g className="sl-schlot"><rect x={18} y={4} width={12} height={20} rx={2} /><rect x={16} y={2} width={16} height={4} rx={1} /><circle cx={12} cy={0} r={4} className="rauch" /></g>}
      {form >= 3 && <g className="sl-fest"><line x1={4} y1={14} x2={256} y2={14} /><circle cx={30} cy={14} r={4} /><circle cx={80} cy={14} r={4} /><circle cx={130} cy={14} r={4} /><circle cx={180} cy={14} r={4} /><circle cx={230} cy={14} r={4} /></g>}
      <path className="sl-bauch" d="M 6 24 L 254 24 L 236 42 L 24 42 Z" />
      <path className="sl-streifen" d="M 10 29 L 250 29" />
    </svg>
  );
}

type BootStatus = "fahrt" | "wartet" | "durch" | "stoss" | "grund";

function Boot({ akkord, status, form }: { akkord: Akkord; status: BootStatus; form: number }) {
  return (
    <div className={"sl-boot " + status}>
      <div className="sl-karte musik-notenpapier">
        <AkkordNoten akkord={akkord} />
        {status === "durch" && <span className="sl-marke richtig" aria-hidden="true"><Check size={22} strokeWidth={3.5} /></span>}
        {status === "stoss" && <span className="sl-marke falsch" aria-hidden="true"><X size={22} strokeWidth={3.5} /></span>}
        {status === "grund" && <span className="sl-marke falsch text" aria-hidden="true">aufgelaufen</span>}
      </div>
      <BootRumpf form={form} />
    </div>
  );
}

/** Symbol eines Tores: Form zusätzlich zur Farbe */
function TorSymbol({ art }: { art: Art }) {
  return (
    <svg className="sl-symbol" viewBox="0 0 24 24" width={26} height={26} aria-hidden="true">
      {art === "dur" && <path d="M 12 3 L 22 20 L 2 20 Z" />}
      {art === "moll" && <path d="M 2 4 L 22 4 L 12 21 Z" />}
      {art === "vermindert" && <path d="M 12 2 L 22 12 L 12 22 L 2 12 Z" />}
    </svg>
  );
}

function Planken({ anzahl, max }: { anzahl: number; max: number }) {
  return (
    <span className="sl-planken" role="img" aria-label={`${anzahl} von ${max} Planken`}>
      {Array.from({ length: max }, (_, i) => <span key={i} className={"sl-plank" + (i < anzahl ? "" : " weg")} aria-hidden="true">{i < anzahl ? "" : "×"}</span>)}
    </span>
  );
}

const TASTE_HINWEIS: Record<number, Record<Art, string>> = {
  1: { dur: "←", moll: "→", vermindert: "" },
  2: { dur: "←", moll: "↓", vermindert: "→" },
  3: { dur: "←", moll: "↓", vermindert: "→" },
};

const signatur = (s: Stand) => `${s.phase}|${s.nr}|${s.planken}|${s.meldungen.length}|${s.hochwasser}|${s.serie}|${s.fluten}|${sichtbareMeldungen(s).length}|${s.rest < DRAENGT_MS}`;

function spieleAkkord(a: Akkord) {
  for (const ton of a.toene) spieleTon(midi(ton), { dauer: 1.2, pegel: 0.55 });
}

export function AkkordSchleuse({ stufe, onFertig }: SoloProps) {
  const benutzer = useBenutzerId();
  const [stand] = useState(() => neuesSpiel(stufe, Math.floor(Math.random() * 2 ** 31), { tempo: bewegungReduziert() ? REDUZIERT_TEMPO : 1 }));
  const [, neuZeichnen] = useReducer((n: number) => n + 1, 0);
  const [ton, setTon] = useState(false);
  const [flut, setFlut] = useState(false);
  const [ende, setEnde] = useState<{ abzeichenNeu: boolean; neu: Freischaltung[] } | null>(null);
  const kanal = useRef<HTMLDivElement>(null);
  const wurzel = useRef<HTMLDivElement>(null);
  const gemeldet = useRef(false);
  const vorher = useRef<Freischaltung[]>(freischaltungen(benutzer, SPIEL_ID));
  const form = Math.max(0, ...vorher.current.map((f) => f.stufe));

  const reduziertRef = useRef(false);
  const setzeFahrt = useCallback(() => {
    if (!kanal.current) return;
    const anteil = fahrtAnteil(stand);
    kanal.current.style.setProperty("--fahrt", String(reduziertRef.current ? Math.floor(anteil * 6) / 6 : anteil));
    kanal.current.classList.toggle("draengt", stand.phase === "fahrt" && stand.rest < DRAENGT_MS);
  }, [stand]);

  const onSchritt = useCallback((dt: number) => {
    const davor = signatur(stand);
    schritt(stand, dt);
    if (davor !== signatur(stand)) neuZeichnen();
    setzeFahrt();
  }, [stand, setzeFahrt]);

  const { pausiert, anhalten, weiter, reduziert } = useSpielUhr({ laeuft: stand.phase !== "ende", onSchritt });
  reduziertRef.current = reduziert;

  const entscheide = useCallback((tor: Art) => {
    if (!waehle(stand, tor)) return;
    setzeFahrt();
    neuZeichnen();
  }, [stand, setzeFahrt]);

  const zaehlen = useCallback(() => {
    if (hilfeAnAus(stand)) neuZeichnen();
  }, [stand]);

  // Tastatur
  useEffect(() => {
    const imSpiel = (e: KeyboardEvent) => !!(e.target as HTMLElement | null)?.closest?.(".schleuse");
    const runter = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const ziel = e.target as HTMLElement | null;
      if (ziel && (ziel.tagName === "INPUT" || ziel.tagName === "TEXTAREA" || ziel.isContentEditable)) return;
      const aktion = tastenAktion(stand.stufe, e.key);
      if (aktion.typ === "schlucken") { if (imSpiel(e)) e.preventDefault(); return; }
      if (aktion.typ === "pause") {
        if (stand.phase === "ende") return;
        e.preventDefault();
        if (pausiert) weiter(); else anhalten();
        return;
      }
      if (pausiert || stand.phase === "ende" || aktion.typ === "nichts") return;
      e.preventDefault();
      beruehrung(stand);
      if (aktion.typ === "hilfe") zaehlen(); else entscheide(aktion.tor);
    };
    const hoch = (e: KeyboardEvent) => { if (e.key === " " && imSpiel(e)) e.preventDefault(); };
    window.addEventListener("keydown", runter);
    window.addEventListener("keyup", hoch);
    return () => { window.removeEventListener("keydown", runter); window.removeEventListener("keyup", hoch); };
  }, [stand, pausiert, anhalten, weiter, entscheide, zaehlen]);

  // Ton (Zusatz): beim Einfahren klingt der Dreiklang
  const vorne = vorderstes(stand);
  const ersteKey = vorne && stand.phase === "fahrt" ? `${stand.nr}` : "";
  useEffect(() => {
    if (ton && vorne && stand.phase === "fahrt") spieleAkkord(vorne);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ersteKey, ton]);

  // Flut: Hinweis kurz zeigen
  useEffect(() => {
    if (stand.fluten === 0) return;
    setFlut(true);
    const t = setTimeout(() => setFlut(false), 2800);
    return () => clearTimeout(t);
  }, [stand.fluten]);

  // Ende: Abzeichen speichern und onFertig melden (die Endkarte steht dann schon)
  useEffect(() => {
    if (stand.phase !== "ende" || gemeldet.current) return;
    gemeldet.current = true;
    const geschafft = stand.ergebnis === true;
    let abzeichenNeu = false;
    let neu: Freischaltung[] = [];
    if (geschafft) {
      abzeichenNeu = abzeichenSetzen(benutzer, SPIEL_ID, stufe);
      neu = neueFreischaltungen(vorher.current, freischaltungen(benutzer, SPIEL_ID));
    }
    setEnde({ abzeichenNeu, neu });
    onFertig(geschafft);
  });

  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ende) endRef.current?.scrollIntoView({ block: "nearest", behavior: bewegungReduziert() ? "auto" : "smooth" });
  }, [ende]);

  const wart = wartende(stand);
  const letzte = stand.letzte;
  const durchfahrt = stand.phase === "durchfahrt" && letzte !== null;
  const status: BootStatus = durchfahrt ? (letzte.richtig ? "durch" : letzte.gewaehlt === null ? "grund" : "stoss") : stand.hochwasser ? "wartet" : "fahrt";
  const hilfeMoeglich = stand.cfg.hilfe !== "keine";
  const meldungen: MeldungAnzeige[] = sichtbareMeldungen(stand).map((m) => ({
    id: m.id, text: m.text, tipp: m.tipp, karte: <AkkordNoten akkord={m.akkord} klein />,
  }));
  const fertig = stand.phase === "ende";
  const geschafft = stand.ergebnis === true;
  const tasten = TASTE_HINWEIS[stand.stufe];

  return (
    <div ref={wurzel} className={"schleuse" + (reduziert ? " reduziert" : "") + (fertig && geschafft ? " leuchtet" : "")} onPointerDown={() => beruehrung(stand)}>
      <div className="sl-kopf">
        <Planken anzahl={stand.planken} max={stand.cfg.planken} />
        <span className="sl-zaehler" aria-label={`Boot ${Math.min(stand.nr + 1, stand.cfg.boote)} von ${stand.cfg.boote}`}>Boot {Math.min(stand.nr + 1, stand.cfg.boote)} von {stand.cfg.boote}</span>
        <span className="sl-kopf-rechts">
          <TonSchalter an={ton} onUmschalten={setTon} />
          <button type="button" className="sp-knopf" onClick={(e) => { anhalten(); e.currentTarget.blur(); }} disabled={fertig} aria-label="Spiel anhalten (P oder Esc)">
            <Pause size={22} aria-hidden="true" /><span>Anhalten</span>
          </button>
        </span>
      </div>

      <div className="sl-lichter" role="img" aria-label={`${stand.lichter.filter((l) => l === "richtig").length} Boote richtig durchgefahren`}>
        {stand.lichter.map((l, i) => <span key={i} className={"sl-licht " + (l ?? "offen") + (i === stand.nr && !fertig ? " jetzt" : "")} />)}
      </div>

      <div className="sl-buehne">
        <div className="sl-kanal" ref={kanal} style={{ ["--fahrt" as string]: String(fahrtAnteil(stand)) }}>
          {!fertig && (
            <div className="sl-wartende" aria-label={`${wart.length} Boote warten`}>
              {[...wart].reverse().map((a, i) => <svg key={a.id + i} className="sl-wartend" viewBox="0 0 60 18" aria-hidden="true"><path d="M 2 4 L 58 4 L 50 16 L 10 16 Z" /></svg>)}
            </div>
          )}
          {vorne && <Boot key={stand.nr} akkord={vorne} status={status} form={form} />}
          {stand.hochwasser && <p className="sl-pille sl-wartet-text">Das Boot wartet am Tor.</p>}
          {flut && !fertig && <p className="sl-pille sl-flut-banner" role="status"><Wrench size={18} aria-hidden="true" /> Planke repariert</p>}
          {fertig && <p className="sl-ende-text">{geschafft ? "Alle Boote sind durch. Der Kanal leuchtet!" : "Alle Planken sind weg."}</p>}
          {pausiert && !fertig && (
            <div className="sl-pause">
              <p><strong>Spiel angehalten</strong></p>
              <button type="button" className="button primary" onClick={() => weiter()} autoFocus><Play size={20} aria-hidden="true" /> Weiter</button>
              <p className="sl-pause-hinweis">Mit P oder Esc geht es auch.</p>
            </div>
          )}
        </div>

        <div className="sl-seite">
          <div className="sl-flut" role="img" aria-label={`Flutbecken: ${stand.serie} von ${FLUT_SERIE}`}>
            <span className="sl-flut-text">Flut</span>
            {Array.from({ length: FLUT_SERIE }, (_, i) => <span key={i} className={"sl-tropfen" + (i < stand.serie ? " voll" : "")} />)}
          </div>
          {hilfeMoeglich && (
            <div className="sl-hilfe">
              <button type="button" className={"sp-knopf" + (stand.hilfeOffen ? " an" : "")} aria-pressed={stand.hilfeOffen} disabled={fertig || pausiert || !kannWaehlen(stand)}
                onClick={(e) => { zaehlen(); e.currentTarget.blur(); }}>
                Halbtöne zählen<span className="sl-taste">z</span>
              </button>
              {stand.cfg.hilfe === "serie" && <p className="sl-hilfe-hinweis">Mit Hilfe zählt das Boot nicht für die Flut.</p>}
              {stand.hilfeOffen && vorne && (
                <div className="sl-klaviatur-box">
                  <MiniKlaviatur markiert={vorne.toene.map(midi)} beschreibung="Klaviatur: Grundton, Terz und Quinte des Bootes sind markiert (1, 2, 3)" />
                  <p>Zähle die Tasten von 1 bis 2 und von 2 bis 3. Jede Taste ist ein Halbton.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="sl-tore" style={{ ["--tore" as string]: stand.cfg.tore.length }} role="group" aria-label="Tore">
        {stand.cfg.tore.map((tor) => {
          const richtigTor = durchfahrt && letzte.akkord.art === tor;
          const falschTor = durchfahrt && !letzte.richtig && letzte.gewaehlt === tor;
          return (
            <button
              key={tor}
              type="button"
              className={"sl-tor " + tor + (richtigTor ? " richtig" : "") + (falschTor ? " falsch" : "")}
              aria-disabled={!kannWaehlen(stand) || pausiert}
              onPointerUp={(e) => { e.currentTarget.blur(); }}
              onClick={() => { if (!pausiert) entscheide(tor); }}
            >
              <TorSymbol art={tor} />
              <span className="sl-tor-name">{BESCHREIBUNG[tor]}</span>
              {tasten[tor] && <span className="sl-taste" aria-hidden="true">{tasten[tor]}</span>}
              {richtigTor && <Check size={20} strokeWidth={3.5} className="sl-tor-haken" aria-label="richtiges Tor" />}
              {falschTor && <X size={20} strokeWidth={3.5} className="sl-tor-haken" aria-label="falsch gewählt" />}
            </button>
          );
        })}
      </div>

      <Rueckmeldung meldungen={meldungen} leer={fertig ? "" : "Sortiere das Boot ein: Dur, Moll oder vermindert?"} />

      {fertig && ende && (
        <div ref={endRef}><Endkarte
          geschafft={geschafft}
          stufe={stufe}
          abzeichenNeu={ende.abzeichenNeu}
          freigeschaltet={ende.neu}
          gemerktTitel={geschafft ? "Das hast du dir gemerkt:" : "Das lohnt sich zu merken:"}
          gemerkt={haeufigsteFehler(stand).map((f) => <span key={f.akkord.id}>{f.text}</span>)}
        /></div>
      )}
    </div>
  );
}

/** Kleine feste Vorschau für „Aufgaben verteilen“: ein Boot mit drei Toren */
export function AkkordSchleuseVorschau() {
  const beispiel = neuesSpiel(2, 3).boote[0];
  return (
    <div className="sl-vorschau" role="img" aria-label="Vorschau: ein Boot mit einem Dreiklang vor drei Toren">
      <div className="sl-vorschau-boot"><div className="sl-karte musik-notenpapier"><AkkordNoten akkord={beispiel} klein /></div></div>
      <div className="sl-vorschau-tore">
        {(["dur", "moll", "vermindert"] as const).map((art) => <span key={art} className={"sl-tor-mini " + art}>{ART_NAME[art]}</span>)}
      </div>
    </div>
  );
}
