// „Intervall-Sprungturm“: Oberfläche. Regeln und Texte: ../intervall-sprungturm.ts (rein, getestet).
// Bedienung: Antworttasten (Finger) oder Zifferntasten 1 bis 8, in Stufe 3 danach G (groß) und K (klein), T und D für Tür und Dach,
// P oder Esc hält das Spiel an. Die Leertaste tut hier nie etwas. Ohne Ton komplett spielbar (Lautsprecher-Schalter, Standard aus).
import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Notensystem } from "@schule/noten/src/Notensystem";
import { Klaviatur } from "@schule/noten/src/Klaviatur";
import { entsperren, spieleTon } from "@schule/noten/src/klang";
import { midi } from "@schule/noten/src/tonhoehe";
import { abzeichenSetzen } from "../abzeichen";
import { freischaltungen, istFrei, neueFreischaltungen, registriereSammlung } from "../sammlung";
import { BREITE_KARTE, lageText, spielGeometrie } from "../notation";
import {
  antworte, bildKoepfe, dachStatus, ETAPPE, haeufigsteFehler, HALBTON_TABELLE, MAX_DACH, neuesSpiel, nimmKlaviatur, optionenFuer, REGELN,
  SONNE_SEKUNDEN, SPIEL_ID, TEXTE, zahlName, zaehlPositionen, zeigeTabelle, zusatzAbzeichen,
  type Aufgabe, type Art, type Groesse, type Stufe, type Zustand,
} from "../intervall-sprungturm";
import { useBenutzerId } from "./benutzer";
import "../../ui/exercise/musik/schrift";
import "../../ui/exercise/musik/musik.css";
import "./intervall-sprungturm.css";

/** Freischaltungen der Sammlung: das Kostüm der Akrobatin wechselt mit jedem Abzeichen */
const KOSTUEME = ["Rotes Trikot", "Blaues Trikot", "Goldenes Trikot"] as const;
registriereSammlung(SPIEL_ID, KOSTUEME);

const KARTEN_BREITE = 15;

// ---------------------------------------------------------------- Notenkarte

function beschreibung(a: Aufgabe): string {
  if (a.uebereinander) return `Zwei Noten klingen zusammen: die untere ${lageText(Math.min(a.posErst, a.posZweit))}, die obere ${lageText(Math.max(a.posErst, a.posZweit))}.`;
  return `Zwei Noten nacheinander: die erste ${lageText(a.posErst)}, die zweite ${lageText(a.posZweit)}.`;
}

/** Zwei Noten auf der Notenpapier-Karte; mit Zählpunkten (Stufe 1) und in der Fehlerkarte mit Zahlen */
function Notenkarte({ a, abstand, zahlen = false }: { a: Aufgabe; abstand: number; zahlen?: boolean }) {
  const g = useMemo(() => spielGeometrie("violin", zahlen ? KARTEN_BREITE + 5 : KARTEN_BREITE, abstand), [abstand, zahlen]);
  const koepfe = bildKoepfe(a);
  const s = g.abstand;
  const mitPunkten = a.punkte || zahlen;
  const positionen = zaehlPositionen(a);
  // gezählt wird vom ersten zum zweiten Ton, so wie sie gezeigt werden
  const reihe = a.posErst <= a.posZweit ? positionen : [...positionen].reverse();
  const x = g.notenX + 4.8 * s;
  return (
    <div className="musik-notenpapier isp-papier">
      <Notensystem
        g={g}
        schluessel="violin"
        noten={koepfe.map((k) => ({ ton: k.ton, dx: k.dx, vzSpalte: k.vzSpalte }))}
        beschreibung={beschreibung(a) + (mitPunkten ? " Rechts daneben zeigen Zählpunkte jede Linie und jeden Zwischenraum dazwischen." : "")}
      >
        {mitPunkten && reihe.map((p, i) => (
          <g key={p} className="isp-punkt">
            <circle cx={x} cy={g.yVon(p)} r={Math.max(2.2, 0.2 * s)} />
            {zahlen && <text x={x + (i % 2 === 0 ? 0.9 : 2.5) * s} y={g.yVon(p) + 0.3 * s} fontSize={Math.max(9, 0.72 * s)}>{i + 1}</text>}
          </g>
        ))}
      </Notensystem>
    </div>
  );
}

// ---------------------------------------------------------------- Turm

type Kostuem = "grau" | "rot" | "blau" | "gold";
const KOSTUEM_FARBE: Record<Kostuem, string> = { grau: "#7b8089", rot: "#d9453b", blau: "#2f6fdf", gold: "#d99a00" };

function Akrobatin({ kostuem }: { kostuem: Kostuem }) {
  const farbe = KOSTUEM_FARBE[kostuem];
  return (
    <g className="isp-akrobatin" aria-hidden="true">
      <line x1={-2.5} y1={-9} x2={-4} y2={0} stroke="#2b2b33" strokeWidth={2.4} strokeLinecap="round" />
      <line x1={2.5} y1={-9} x2={4} y2={0} stroke="#2b2b33" strokeWidth={2.4} strokeLinecap="round" />
      <line x1={0} y1={-8} x2={0} y2={-16} stroke={farbe} strokeWidth={6} strokeLinecap="round" />
      <line x1={0} y1={-15} x2={-7} y2={-22} stroke={farbe} strokeWidth={2.4} strokeLinecap="round" />
      <line x1={0} y1={-15} x2={7} y2={-22} stroke={farbe} strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={0} cy={-20} r={3.6} fill="#f1c9a5" stroke="#2b2b33" strokeWidth={0.8} />
      <path d="M-3.6 -20.4 a3.6 3.6 0 0 1 7.2 0 z" fill="#3a2a22" />
      {kostuem === "gold" && <text x={0} y={-12.6} fontSize={6} textAnchor="middle" fill="#fff">★</text>}
    </g>
  );
}

const ZEILE = 11;
const OBEN = 54;
const BREIT = 150;

function Turm({ z, kostuem, sonne }: { z: Zustand; kostuem: Kostuem; sonne: number }) {
  const boden = OBEN + z.ziel * ZEILE;
  const hoehe = boden + 34;
  const yOben = (stock: number) => OBEN + (z.ziel - stock) * ZEILE;
  const letzter = useRef(z.stock);
  const [bewegung, setBewegung] = useState<"" | "springt" | "faellt">("");
  const [plus, setPlus] = useState<{ n: number; id: number } | null>(null);
  useEffect(() => {
    if (z.stock === letzter.current) return;
    setBewegung(z.stock > letzter.current ? "springt" : "faellt");
    setPlus(z.stock > letzter.current ? { n: z.stock - letzter.current, id: z.antworten } : null);
    letzter.current = z.stock;
    const t = window.setTimeout(() => { setBewegung(""); setPlus(null); }, 900);
    return () => window.clearTimeout(t);
  }, [z.stock]);
  const etappen: number[] = [];
  for (let f = ETAPPE; f <= z.ziel; f += ETAPPE) etappen.push(f);
  // Abendsonne sinkt mit der Zeit (nur Stufe 3), rein zur Zierde
  const sonneY = 18 + Math.min(1, sonne) * 70;
  return (
    <svg className="isp-turm" viewBox={`0 0 ${BREIT} ${hoehe}`} role="img"
      aria-label={`Turm mit ${z.ziel} Stockwerken. Die Akrobatin steht auf Stockwerk ${z.stock}. ${z.netze} von ${z.netzeMax} Netzen sind noch ganz.`}>
      {REGELN[z.stufe].sonne && <circle cx={128} cy={sonneY} r={9} className={"isp-sonne" + (sonne >= 1 ? " unter" : "")} />}
      <rect x={30} y={OBEN} width={80} height={z.ziel * ZEILE} className="isp-mauer" />
      {Array.from({ length: z.ziel }, (_, i) => {
        const f = i + 1;
        const y = yOben(f);
        return (
          <g key={f}>
            <line x1={30} x2={110} y1={y} y2={y} className="isp-stock-linie" />
            <rect x={44} y={y + 3} width={9} height={ZEILE - 6} rx={1.5} className="isp-fenster" />
            <rect x={87} y={y + 3} width={9} height={ZEILE - 6} rx={1.5} className="isp-fenster" />
          </g>
        );
      })}
      <rect x={26} y={OBEN - 4} width={88} height={5} rx={2} className="isp-dach" />
      <line x1={0} x2={BREIT} y1={boden} y2={boden} className="isp-boden" />
      {etappen.map((f) => {
        const da = z.faehnchen >= f;
        const y = yOben(f);
        return (
          <g key={f} className={"isp-fahne" + (da ? " da" : "")}>
            <line x1={114} x2={114} y1={y} y2={y - 14} />
            <path d={`M114 ${y - 14} l14 4 l-14 4 z`} />
            {da && <text x={121} y={y - 7.5} fontSize={5.5} fill="#fff" textAnchor="middle">✓</text>}
            <text x={136} y={y - 3} fontSize={7} className="isp-fahne-zahl">{f}</text>
          </g>
        );
      })}
      <g className="isp-ziel">
        <text x={70} y={OBEN - 28} fontSize={9} textAnchor="middle">Ziel {z.ziel}</text>
      </g>
      <g className="isp-figur" style={{ transform: `translate(70px, ${yOben(z.stock)}px)` }}>
        <g className={bewegung}><Akrobatin kostuem={kostuem} /></g>
        {plus && <text key={plus.id} className="isp-plus" x={12} y={-14} fontSize={11} aria-hidden="true">+{plus.n}</text>}
      </g>
      <g className="isp-netze" aria-hidden="true">
        {Array.from({ length: z.netzeMax }, (_, i) => {
          const ganz = i < z.netze;
          const breit = 126 / z.netzeMax;
          const cx = 12 + breit * i + breit / 2;
          return (
            <g key={i} className={ganz ? "ganz" : "gerissen"} transform={`translate(${cx} ${boden + 6})`}>
              <path d="M-8 0 Q0 18 8 0" />
              {ganz ? <><line x1={-4} y1={2.2} x2={4} y2={2.2} /><line x1={0} y1={0} x2={0} y2={9} /></> : <text y={11} fontSize={11} textAnchor="middle">✕</text>}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------- Hilfen

/** Niedrige Fenster (Tablet quer, etwa 650 px nutzbar): kleinere Notenkarten, damit Aufgabe, Tasten und Rückmeldung zusammen sichtbar bleiben */
function useKompakt(): boolean {
  const [kompakt, setKompakt] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-height: 720px) and (min-width: 641px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(max-height: 720px) and (min-width: 641px)");
    const f = () => setKompakt(m.matches);
    m.addEventListener("change", f);
    f();
    return () => m.removeEventListener("change", f);
  }, []);
  return kompakt;
}

const reduziert = (): boolean => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const mmss = (sekunden: number): string => `${Math.floor(sekunden / 60)}:${String(Math.floor(sekunden % 60)).padStart(2, "0")}`;

function Federn({ n }: { n: number }) {
  return <span className="isp-federn" aria-label={`${n} von 3 Federn: ${n === 1 ? "schwer" : n === 2 ? "schwerer" : "am schwersten"}`}>{Array.from({ length: 3 }, (_, i) => <span key={i} className={i < n ? "an" : ""}>{i < n ? "◆" : "◇"}</span>)}</span>;
}

function spielAufgabe(a: Aufgabe) {
  const m1 = midi(a.erst);
  const m2 = midi(a.zweit);
  if (a.uebereinander) { spieleTon(m1, { dauer: 1.2 }); spieleTon(m2, { dauer: 1.2 }); return; }
  spieleTon(m1, { dauer: 0.8 });
  spieleTon(m2, { dauer: 1.0, nach: 0.7 });
}

interface Endstand { geschafft: boolean; neu: string[]; zusatz: string[]; fehler: { satz: string; anzahl: number }[]; fehlerZahl: number }

// ---------------------------------------------------------------- Spiel

export function IntervallSprungturm({ stufe, onFertig }: SoloProps) {
  const benutzer = useBenutzerId();
  const kompakt = useKompakt();
  const [z, setZ] = useState<Zustand>(() => neuesSpiel(stufe as Stufe, 1 + Math.floor(Math.random() * 2147483000)));
  const [wahl, setWahl] = useState<Art>("tuer");
  const [zwischen, setZwischen] = useState<number | null>(null);
  const [ton, setTon] = useState(false);
  const [angehalten, setAngehalten] = useState(false);
  // aktueller Stand für die Eingaben (State und Ref werden gemeinsam gesetzt)
  const live = useRef({ z, wahl: "tuer" as Art, zwischen: null as number | null, angehalten: false });
  const setzeZ = (neu: Zustand) => { live.current.z = neu; setZ(neu); };
  const setzeWahl = (v: Art) => { live.current.wahl = v; setWahl(v); };
  const setzeZwischen = (v: number | null) => { live.current.zwischen = v; setZwischen(v); };
  const setzeAnhalten = (v: boolean) => { live.current.angehalten = v; setAngehalten(v); };
  const [zeigeKlav, setZeigeKlav] = useState(false);
  const [aktiv, setAktiv] = useState(0);
  const [ende, setEnde] = useState<Endstand | null>(null);
  const wurzel = useRef<HTMLDivElement>(null);
  const aktivMs = useRef(0);
  const ruheBis = useRef(0);
  const gemeldet = useRef(false);

  const optionen = optionenFuer(z.stufe);
  const aufgabe: Aufgabe = wahl === "dach" && z.dach ? z.dach : z.tuer;
  const liste = useMemo(() => freischaltungen(benutzer, SPIEL_ID), [benutzer, ende]);
  const kostuem: Kostuem = istFrei(liste, 3) ? "gold" : istFrei(liste, 2) ? "blau" : istFrei(liste, 1) ? "rot" : "grau";

  // ---- Abendsonne (nur Stufe 3): zählt aktive Zeit, ruht beim Anhalten und kurz nach einem Fehler (Lesezeit)
  useEffect(() => {
    if (!REGELN[z.stufe].sonne || z.ausgang || angehalten) return;
    let letzte = performance.now();
    const id = window.setInterval(() => {
      const jetzt = performance.now();
      const dt = jetzt - letzte;
      letzte = jetzt;
      if (jetzt < ruheBis.current) return;
      aktivMs.current += dt;
      setAktiv(Math.floor(aktivMs.current / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [z.stufe, z.ausgang, angehalten]);

  // ---- Anhalten bei Tab-Wechsel und wenn das Fenster den Fokus verliert
  useEffect(() => {
    const halt = () => { if (!live.current.z.ausgang) setzeAnhalten(true); };
    const sichtbar = () => { if (document.hidden) halt(); };
    document.addEventListener("visibilitychange", sichtbar);
    window.addEventListener("blur", halt);
    return () => { document.removeEventListener("visibilitychange", sichtbar); window.removeEventListener("blur", halt); };
  }, []);

  // ---- Ton: neue Aufgabe oder Wechsel der Karte spielt die beiden Töne
  useEffect(() => {
    if (ton && !z.ausgang && !angehalten) spielAufgabe(aufgabe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ton, z.nr, wahl]);

  // ---- Ende: Abzeichen speichern und onFertig sofort melden (der Stern darf nicht verloren gehen)
  useEffect(() => {
    if (!z.ausgang || gemeldet.current) return;
    gemeldet.current = true;
    const geschafft = z.ausgang === "geschafft";
    const vorher = freischaltungen(benutzer, SPIEL_ID);
    if (geschafft) abzeichenSetzen(benutzer, SPIEL_ID, z.stufe);
    const nachher = freischaltungen(benutzer, SPIEL_ID);
    setEnde({
      geschafft,
      neu: neueFreischaltungen(vorher, nachher).map((f) => f.name),
      zusatz: zusatzAbzeichen(z, aktivMs.current / 1000),
      fehler: haeufigsteFehler(z),
      fehlerZahl: z.fehler,
    });
    onFertig(geschafft);
  }, [z, benutzer, onFertig]);

  // ---- Fehlerkarte und Endkarte ins Bild holen (auf niedrigen Fenstern liegen sie sonst unter dem Rand)
  const meldungenRef = useRef<HTMLDivElement>(null);
  const endeRef = useRef<HTMLDivElement>(null);
  const karteNr = z.karte ? z.antworten : 0;
  useEffect(() => {
    if (!karteNr) return;
    const t = window.setTimeout(() => meldungenRef.current?.scrollIntoView({ block: "nearest", behavior: reduziert() ? "auto" : "smooth" }), 60);
    return () => window.clearTimeout(t);
  }, [karteNr]);
  useEffect(() => {
    if (!ende) return;
    const t = window.setTimeout(() => endeRef.current?.scrollIntoView({ block: "nearest", behavior: reduziert() ? "auto" : "smooth" }), 60);
    return () => window.clearTimeout(t);
  }, [ende]);

  // ---- Antworten (lesen den aktuellen Stand aus `live`, damit schnell aufeinanderfolgende Eingaben nichts verlieren)
  const gebeAntwort = (zahl: number, groesse: Groesse | null = null) => {
    const l = live.current;
    if (l.z.ausgang || l.angehalten) return;
    const neu = antworte(l.z, l.wahl, zahl, groesse);
    if (neu.fehler > l.z.fehler) ruheBis.current = performance.now() + 3000;
    setzeWahl("tuer");
    setzeZwischen(null);
    setZeigeKlav(false);
    setzeZ(neu);
  };

  const tippeName = (zahl: number) => {
    const l = live.current;
    if (l.z.ausgang || l.angehalten || l.zwischen !== null) return;
    const a = l.wahl === "dach" && l.z.dach ? l.z.dach : l.z.tuer;
    if (l.z.stufe === 3 && a.mitGroesse && zahl === a.zahl) { setzeZwischen(zahl); return; }
    gebeAntwort(zahl);
  };

  const tippeGroesse = (g: Groesse) => {
    const l = live.current;
    if (l.z.ausgang || l.angehalten || l.zwischen === null) return;
    gebeAntwort(l.zwischen, g);
  };

  const waehleKarte = (art: Art) => {
    const l = live.current;
    if (l.z.ausgang || l.angehalten || l.zwischen !== null) return;
    if (art === "dach" && !l.z.dach) return;
    setzeWahl(art);
  };

  const klaviatur = () => {
    const l = live.current;
    if (l.z.ausgang || l.angehalten) return;
    if (!zeigeKlav) setzeZ(nimmKlaviatur(l.z));
    setZeigeKlav((v) => !v);
  };

  const umschalten = () => { if (!live.current.z.ausgang) setzeAnhalten(!live.current.angehalten); };
  const tonUmschalten = () => {
    if (!ton) entsperren();
    setTon((v) => !v);
  };

  // ---- Tastatur: Ziffern, G und K, T und D, P und Esc; die Leertaste nie
  const tasten = useRef({ tippeName, tippeGroesse, waehleKarte, umschalten });
  tasten.current = { tippeName, tippeGroesse, waehleKarte, umschalten };
  useEffect(() => {
    const unten = (e: KeyboardEvent) => {
      if (e.key === " " || e.code === "Space") { e.preventDefault(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const l = live.current;
      const t = tasten.current;
      if (k === "p" || k === "escape") { e.preventDefault(); t.umschalten(); return; }
      if (l.z.ausgang || l.angehalten) return;
      if (l.zwischen !== null) {
        if (k === "g") { e.preventDefault(); t.tippeGroesse("gross"); }
        else if (k === "k") { e.preventDefault(); t.tippeGroesse("klein"); }
        return;
      }
      if (/^[1-8]$/.test(k) && optionenFuer(l.z.stufe).includes(Number(k))) { e.preventDefault(); t.tippeName(Number(k)); }
      else if (k === "t") { e.preventDefault(); t.waehleKarte("tuer"); }
      else if (k === "d") { e.preventDefault(); t.waehleKarte("dach"); }
    };
    const hoch = (e: KeyboardEvent) => { if (e.key === " " || e.code === "Space") e.preventDefault(); };
    window.addEventListener("keydown", unten);
    window.addEventListener("keyup", hoch, true);
    return () => { window.removeEventListener("keydown", unten); window.removeEventListener("keyup", hoch, true); };
  }, []);

  // Bildschirmtasten verlieren nach dem Antippen den Fokus (damit keine Taste ein zweites Mal ausgelöst wird)
  const ohneFokus = (e: ReactMouseEvent<HTMLElement>) => { if (e.detail > 0) e.currentTarget.blur(); };

  // Klaviatur-Ausschnitt passend zu beiden Tönen (mindestens c′ bis g″)
  const m1 = midi(aufgabe.erst);
  const m2 = midi(aufgabe.zweit);
  const klavVon = Math.min(60, Math.min(m1, m2) - 1);
  const klavBis = Math.max(79, Math.max(m1, m2) + 1);
  const dach = dachStatus(z);
  const mitDachWahl = REGELN[z.stufe].dach;
  const sonneAnteil = aktiv / SONNE_SEKUNDEN;
  const aktuell = z.meldungen.filter((m) => m.nr === z.antworten);
  const vorher = z.meldungen.filter((m) => m.nr === z.antworten - 1 && m.nr > 0);
  const aufgabeAlsText = aufgabe.uebereinander ? "Die beiden Töne stehen übereinander." : "Die beiden Töne stehen nacheinander.";

  return (
    <div className="isp" ref={wurzel}>
      <div className="isp-kopf">
        <p className="isp-stand" aria-live="off">
          <strong>Stockwerk {z.stock}</strong> von {z.ziel}
          <span className="isp-netzzahl">{TEXTE.netzLabel}: {z.netze} von {z.netzeMax}</span>
          {z.serie >= 2 && <span className="isp-serie">{z.serie} richtig in Folge</span>}
          {REGELN[z.stufe].sonne && (
            <span className={"isp-uhr" + (aktiv >= SONNE_SEKUNDEN ? " vorbei" : "")}>
              {TEXTE.sonneLabel}: {aktiv >= SONNE_SEKUNDEN ? "untergegangen" : `noch ${mmss(SONNE_SEKUNDEN - aktiv)}`}
            </span>
          )}
        </p>
        <div className="isp-werkzeuge">
          <button type="button" className={"isp-werkzeug" + (ton ? " an" : "")} aria-pressed={ton} onClick={(e) => { tonUmschalten(); ohneFokus(e); }} title={ton ? TEXTE.tonAus : TEXTE.tonAn}>
            {ton ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
            <span>{ton ? TEXTE.tonAus : TEXTE.tonAn}</span>
          </button>
          <button type="button" className="isp-werkzeug" onClick={(e) => { umschalten(); ohneFokus(e); }} disabled={!!z.ausgang} title="P oder Esc">
            {angehalten ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
            <span>{angehalten ? TEXTE.weiter : TEXTE.anhalten}</span>
          </button>
        </div>
      </div>

      <div className="isp-feld">
        <div className="isp-links">
          <p className="isp-auftrag">{z.stufe === 3 ? TEXTE.start3 : TEXTE.start}</p>

          <div className={"isp-karten" + (mitDachWahl ? " zwei" : "")} role={mitDachWahl ? "group" : undefined} aria-label={mitDachWahl ? "Tür oder Dach wählen" : undefined}>
            <KarteTuer z={z} kompakt={kompakt} gewaehlt={wahl === "tuer"} waehlbar={mitDachWahl} onWahl={(e) => { waehleKarte("tuer"); ohneFokus(e); }} />
            {mitDachWahl && !z.ausgang && (
              <KarteDach z={z} kompakt={kompakt} status={dach} gewaehlt={wahl === "dach"} onWahl={(e) => { waehleKarte("dach"); ohneFokus(e); }} />
            )}
          </div>
          <p className="isp-sr" aria-live="polite">{aufgabeAlsText}</p>

          {zwischen === null ? (
            <div className="isp-tasten" role="group" aria-label="Intervall wählen">
              {optionen.map((o) => (
                <button key={o} type="button" className="isp-taste" disabled={angehalten || !!z.ausgang} onClick={(e) => { tippeName(o); ohneFokus(e); }}>
                  <span className="isp-taste-name">{zahlName(o)}</span>
                  <kbd aria-hidden="true">{o}</kbd>
                </button>
              ))}
            </div>
          ) : (
            <div className="isp-groesse" role="group" aria-label="Rein, groß oder klein wählen">
              <p><strong>{zahlName(zwischen)}</strong> stimmt. Ist sie groß oder klein?</p>
              <div className="isp-tasten zwei">
                <button type="button" className="isp-taste" onClick={(e) => { tippeGroesse("gross"); ohneFokus(e); }}><span className="isp-taste-name">groß</span><kbd aria-hidden="true">G</kbd></button>
                <button type="button" className="isp-taste" onClick={(e) => { tippeGroesse("klein"); ohneFokus(e); }}><span className="isp-taste-name">klein</span><kbd aria-hidden="true">K</kbd></button>
              </div>
            </div>
          )}

          <div className="isp-meldungen" role="status" aria-live="polite" ref={meldungenRef}>
            {vorher.map((m, i) => <p key={`v${i}`} className={"isp-vorher " + m.art}>{m.art === "fehler" ? "✗ " : "✓ "}{m.text}</p>)}
            {z.karte && <Fehlerkarte z={z} kompakt={kompakt} />}
            {aktuell.filter((m) => m.art !== "fehler").map((m, i) => <p key={`a${i}`} className={"isp-gut " + m.art}>✓ {m.text}</p>)}
          </div>

          {z.stufe === 3 && zeigeTabelle(z) && (
            <div className="isp-tabelle" aria-label={TEXTE.tabelleTitel}>
              <strong>{TEXTE.tabelleTitel}</strong>
              <ul>{HALBTON_TABELLE.map((t) => <li key={t.name}><span>{t.name}</span><b>{t.halbtoene}</b></li>)}</ul>
            </div>
          )}

          {z.stufe === 3 && !z.ausgang && (
            <div className="isp-klav">
              <button type="button" className="isp-werkzeug" aria-expanded={zeigeKlav} onClick={(e) => { klaviatur(); ohneFokus(e); }} disabled={angehalten}>
                {TEXTE.hilfeKlaviatur}
              </button>
              <span className="isp-klav-info">{TEXTE.hilfeKlaviaturInfo}</span>
              {zeigeKlav && (
                <div className="isp-klav-bild">
                  <Klaviatur von={klavVon} bis={klavBis} weissBreite={24} hoehe={84} deaktiviert
                    marken={{ [midi(aufgabe.erst)]: "aktiv", [midi(aufgabe.zweit)]: "aktiv" }} />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="isp-rechts">
          <Turm z={z} kostuem={kostuem} sonne={REGELN[z.stufe].sonne ? sonneAnteil : 0} />
        </div>
      </div>

      {ende && <div ref={endeRef}><Endkarte stufe={z.stufe} ende={ende} /></div>}

      {angehalten && !z.ausgang && (
        <div className="isp-pause" role="dialog" aria-label={TEXTE.angehalten}>
          <p><strong>{TEXTE.angehalten}</strong></p>
          <button type="button" className="button primary big" autoFocus onClick={(e) => { umschalten(); ohneFokus(e); }}>{TEXTE.weiter}</button>
          <p className="muted">P oder Esc</p>
        </div>
      )}
    </div>
  );
}

function KarteTuer({ z, kompakt, gewaehlt, waehlbar, onWahl }: { z: Zustand; kompakt: boolean; gewaehlt: boolean; waehlbar: boolean; onWahl: (e: ReactMouseEvent<HTMLElement>) => void }) {
  const inhalt = (
    <>
      <span className="isp-karte-kopf">
        <strong>{TEXTE.tuer}</strong>
        {waehlbar && <kbd className="isp-kbd" aria-hidden="true">T</kbd>}
        {z.stufe >= 2 && <span className="isp-karte-info">{TEXTE.tuerInfo}</span>}
        {waehlbar && gewaehlt && <span className="isp-haken" aria-hidden="true">✓</span>}
      </span>
      <Notenkarte a={z.tuer} abstand={kompakt ? 11 : waehlbar ? 13 : 16} />
      {z.stufe === 1 && !z.tuer.punkte && <span className="isp-karte-info">{TEXTE.ohnePunkte}</span>}
    </>
  );
  if (!waehlbar) return <div className="isp-karte gewaehlt">{inhalt}</div>;
  return <button type="button" className={"isp-karte" + (gewaehlt ? " gewaehlt" : "")} aria-pressed={gewaehlt} onClick={onWahl}>{inhalt}</button>;
}

function KarteDach({ z, kompakt, status, gewaehlt, onWahl }: { z: Zustand; kompakt: boolean; status: ReturnType<typeof dachStatus>; gewaehlt: boolean; onWahl: (e: ReactMouseEvent<HTMLElement>) => void }) {
  if (!z.dach) {
    return (
      <div className="isp-karte dach gesperrt" aria-disabled="true">
        <span className="isp-karte-kopf"><strong>{TEXTE.dach}</strong><span className="isp-schloss" aria-hidden="true">🔒</span></span>
        <p className="isp-karte-info">{status === "aus" ? `${TEXTE.dachAus} (${MAX_DACH} von ${MAX_DACH})` : `${TEXTE.dachGesperrt} Noch ${z.dachSperre === 0 ? "kurz" : `${z.dachSperre} ${z.dachSperre === 1 ? "Aufgabe" : "Aufgaben"}`}.`}</p>
      </div>
    );
  }
  return (
    <button type="button" className={"isp-karte dach" + (gewaehlt ? " gewaehlt" : "")} aria-pressed={gewaehlt} onClick={onWahl}>
      <span className="isp-karte-kopf">
        <strong>{TEXTE.dach}</strong>
        <kbd className="isp-kbd" aria-hidden="true">D</kbd>
        <Federn n={z.dach.federn} />
        {gewaehlt && <span className="isp-haken" aria-hidden="true">✓</span>}
      </span>
      <Notenkarte a={z.dach} abstand={kompakt ? 11 : 13} />
      <span className="isp-karte-info">{TEXTE.dachInfo}</span>
    </button>
  );
}

function Fehlerkarte({ z, kompakt }: { z: Zustand; kompakt: boolean }) {
  const k = z.karte!;
  return (
    <div className={"isp-fehler " + k.art}>
      <p className="isp-fehler-kopf"><span aria-hidden="true">✗</span> {k.art === "dach" ? "Vom Dach gefallen" : "Daneben"}</p>
      <div className="isp-fehler-inhalt">
        <Notenkarte a={k.aufgabe} abstand={kompakt ? 12 : 14} zahlen />
        <div className="isp-fehler-text">
          {k.zeilen.map((zeile, i) => <p key={i} className={i === 0 ? "loesung" : ""}>{zeile}</p>)}
          <p className="isp-folge">{k.folge}</p>
        </div>
      </div>
    </div>
  );
}

function Endkarte({ stufe, ende }: { stufe: Stufe; ende: Endstand }) {
  return (
    <section className={"isp-endkarte" + (ende.geschafft ? " geschafft" : "")} aria-label="Rückblick">
      <p className="isp-end-titel">{ende.geschafft ? TEXTE.geschafft : TEXTE.verloren}</p>
      <p className="isp-end-zahl">{ende.fehlerZahl === 0 ? "Kein einziger Fehler." : `${ende.fehlerZahl === 1 ? "Ein Fehler" : `${ende.fehlerZahl} Fehler`} in dieser Runde.`}</p>
      {ende.zusatz.length > 0 && (
        <ul className="isp-zusatz" aria-label="Zusatz-Abzeichen">{ende.zusatz.map((a) => <li key={a}>★ {a}</li>)}</ul>
      )}
      {ende.neu.length > 0 && <p className="isp-neu"><strong>{TEXTE.neuFrei}:</strong> {ende.neu.join(", ")}</p>}
      {ende.fehler.length > 0 && (
        <div className="isp-gemerkt">
          <strong>{TEXTE.neuGelernt}</strong>
          <ul>{ende.fehler.map((f) => <li key={f.satz}>{f.satz}</li>)}</ul>
        </div>
      )}
      {stufe === 3 && <p className="isp-zusatz-hinweis muted">Zusatz für Jg 7</p>}
    </section>
  );
}

// ---------------------------------------------------------------- Vorschau (Karte in „Aufgaben verteilen“)

export function IntervallSprungturmVorschau() {
  const g = useMemo(() => spielGeometrie("violin", BREITE_KARTE, 8), []);
  return (
    <div className="isp-vorschau" role="img" aria-label="Vorschau: zwei Noten und ein Turm mit der Akrobatin">
      <div className="musik-notenpapier isp-papier">
        <Notensystem g={g} schluessel="violin" noten={[{ ton: { stamm: "c", oktave: 5, vz: 0 }, dx: -2.4 }, { ton: { stamm: "e", oktave: 5, vz: 0 }, dx: 2.4 }]} />
      </div>
      <svg viewBox="0 0 60 70" className="isp-vorschau-turm" aria-hidden="true">
        <rect x={14} y={14} width={32} height={50} className="isp-mauer" />
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={14} x2={46} y1={24 + i * 10} y2={24 + i * 10} className="isp-stock-linie" />)}
        <rect x={11} y={11} width={38} height={4} rx={2} className="isp-dach" />
        <g transform="translate(30 11) scale(0.7)"><Akrobatin kostuem="rot" /></g>
      </svg>
    </div>
  );
}
