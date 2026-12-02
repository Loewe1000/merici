import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Anzeige, Aufgabe, Pruefung, TafelArt } from "../../../content/kodier/aufgaben";
import { alsAnzeigeListe } from "../../../content/kodier/anzeigen";
import { eingabeZellen, luckenErgebnis, pruefeE, reihenfolgeRichtigBis, zellenErgebnis } from "../../../content/kodier/pruefen";
import { pruefeAufgabe } from "../../../content/kodier/diagnose";
import {
  antwortText,
  fehlerArt,
  type Eingaben,
  type KodierFehler,
  type KodierLog,
} from "../../../content/kodier/zusammenfassung";
import type { ExerciseOutcome } from "../../../content/types";
import type { ExerciseMistake, ExerciseMode } from "../registry";
import KodierAufgabe, { type Rueckmeldung } from "./KodierAufgabe";
import { kodierKopf } from "../../../content/kodier/defs";
import SchalterReihe from "./SchalterReihe";
import Denkfrage from "./Denkfrage";
import RechenFeld, { type RechenStand } from "./RechenFeld";
import SequenzFeld from "./SequenzFeld";
import StellenFeld from "./StellenFeld";
import Zuordnung from "./Zuordnung";
import Luecken from "./Luecken";
import Reihenfolge from "./Reihenfolge";
import TabellenEingabe from "./TabellenEingabe";
import Mehrfachauswahl from "./Mehrfachauswahl";
import RgbEingabe, { rgbVollstaendig } from "./RgbEingabe";
import Loesungsweg from "./Loesungsweg";
import { EigeneTafel, HilfeText, ZeichenTafel, useSchmal } from "./Codebuch";
import { liesCodebuch } from "../../../content/kodier/unbekannteHilfen";
import AnzeigeBild from "./Anzeige";
import Farbmischer, { Farbfeld, type Rgb } from "./Farbe";
import { MorseAnzeige, MorseEingabe, MorseTafel, WortgrenzeFeld } from "./Morse";
import { WinkerFeld, WinkerTafel } from "./WinkerFigur";
import ZeichenLeiste from "./ZeichenLeiste";
import { istMehrzeichen, leereEingabe, zeichenAnzahl, zeichenNamen, zeichenStimmt } from "../../../content/kodier/mehrzeichen";
import BrailleZelle, { BrailleTafel } from "./BrailleZelle";
import HexBloecke, { HexTafel } from "./HexBloecke";
import { FreimaurerTafel } from "./Freimaurer";
import Pixelraster, { BitStrom, BitZeilen } from "./Pixelraster";
import Lampen from "./Lampen";
import { lampenSoll } from "../../../content/kodier/lampenHilfe";
import { falscheZeilen } from "../../../content/kodier/raster";
import { TAFEL_TITEL } from "../../../content/kodier/tafeln";
import { bits as bitsListe, bitsZuZahl, zuBasis } from "../../../content/kodier/zahlen";

const KodierProgramm = lazy(() => import("./KodierProgramm"));
import { BUCHSTABEN, MORSE, type BraillePunkte, type Winkerpaar } from "../../../content/kodier/codes";

/** So viele Zeichen darf das Eingabefeld annehmen: reichlich mehr als die Lösung (Morse-Wörter haben über 20 Zeichen). */
const maxLaenge = (erwartet: readonly string[]): number => Math.max(40, ...erwartet.map((e) => e.length + 20));

/** Ein Platzhalter-Beispiel darf nie die Lösung der Aufgabe sein; dann steht nur die Art der Eingabe da. */
function platzhalterOhneLoesung(platzhalter: string, erwartet: readonly string[]): string {
  const beispiel = platzhalter.replace(/^z\.\s*B\.\s*/i, "").replace(/\s+/g, "").toUpperCase();
  const verraet = beispiel.length > 0 && erwartet.some((e) => e.replace(/\s+/g, "").toUpperCase() === beispiel);
  return verraet ? "Antwort tippen" : platzhalter;
}

/** Die Braille-Zelle startet leer: Kein Buchstabe hat null Punkte, der Start ist also nie die Lösung. */
const LEERE_ZELLE: BraillePunkte = [0, 0, 0, 0, 0, 0];

function CodeAnzeige({ label, text, klein }: { label: string; text: string; klein?: boolean }) {
  return (
    <div className={`kd-codeanzeige${label === "Zeichen" || label === "Wort" ? " kd-codeanzeige--schrift" : ""}`} data-klein={klein ? "ja" : undefined} role="img" aria-label={`${label}: ${text}`}>
      <span className="kd-codeanzeige__label">{label}</span>
      <strong className="kd-codeanzeige__wert kd-num">{text}</strong>
    </div>
  );
}

/** Die Bühne mit weiteren Anzeigen darunter (Format S und K: `zusatz`, Format O: `reiz`); ohne weitere Anzeigen bleibt sie, wie sie ist */
function mitZusatz(haupt: ReactNode, zusatz: readonly Anzeige[] | undefined): ReactNode {
  if (!zusatz?.length) return haupt;
  return (
    <>
      {haupt}
      {zusatz.map((a, i) => (
        <AnzeigeBild key={i} anzeige={a} />
      ))}
    </>
  );
}

function Tafel({ art, offen }: { art: TafelArt; offen?: boolean }) {
  const inhalt =
    art === "morse" ? <MorseTafel kompakt={offen} /> : art === "winker" ? <WinkerTafel klein={offen} /> : art === "braille" ? <BrailleTafel /> : art === "hex" ? <HexTafel /> : art === "freimaurer" ? <FreimaurerTafel /> : <ZeichenTafel art={art} />;
  const titel = TAFEL_TITEL[art];
  // Winkertafel (26 Figuren) ist auf dem Handy sehr lang: dort zum Aufklappen statt immer offen
  const schmal = useSchmal(560);
  if (offen && !(art === "winker" && schmal))
    return (
      <div className="kd-tafel-block">
        <p className="kd-tafel-block__titel">{titel}</p>
        {inhalt}
      </div>
    );
  return (
    <details className="kd-tafel-auf">
      <summary>Tafel ansehen</summary>
      <div>{inhalt}</div>
    </details>
  );
}

interface Props {
  aufgabe: Aufgabe;
  modus: ExerciseMode;
  /** Ergebnis melden: nach dem 1. Versuch (first), einem späteren (second) oder allen Fehlversuchen (failed) */
  onErgebnis: (outcome: ExerciseOutcome, log: KodierLog, mistakes?: ExerciseMistake[]) => void;
  /** Rückschau: das gespeicherte Protokoll (ohne: Musterlösung) */
  log?: unknown;
  /** fortgesetzte Runde: Eingaben beim Pausieren */
  draft?: unknown;
  onDraft?: (draft: unknown) => void;
  /** „Mit Tipp“: Tipp 1 steht von Anfang an offen */
  autoHint?: boolean;
  onTouched?: () => void;
}

interface Entwurf {
  antwort?: Eingaben;
  versuche?: number;
  tipps?: number;
  fehler?: KodierFehler[];
}

/** Wie oft ein Kind prüfen darf: Programme brauchen mehr Probieren als Ankreuzen oder Tippen. */
const maxVersuche = (aufgabe: Aufgabe): number => (aufgabe.format === "P" ? 3 : 2);

/** „Noch ein Versuch.“ nach einem Fehlversuch, mit der Zahl der übrigen Versuche, wenn es mehr als einen gibt */
const nochVersuche = (uebrig: number): string => (uebrig > 1 ? `Noch ${uebrig === 2 ? "zwei" : uebrig} Versuche.` : "Noch ein Versuch.");

const LEER_RECHEN: RechenStand = { zeilen: [], ergebnis: "", zeilenFertig: false };

/**
 * Verbindet eine Aufgabe mit ihrer Ansicht: wählt Bühne und Antwortbereich je Format, hält die Antwort, prüft mit den
 * Regeln aus `pruefen.ts` und meldet das Ergebnis. Zwei Versuche (Programme: drei): richtig im ersten = first, danach = second;
 * alle falsch = failed, dann steht der Lösungsweg da. Das „Noch ein Versuch“ ist freundlich, nie „Falsch“.
 * Jede neue Aufgabe (Kennung und Seed) beginnt mit leerem Zustand, weil die Hülle den Inhalt neu aufbaut.
 */
export default function KodierRunde(props: Props) {
  return <KodierRundeInnen key={`${props.aufgabe.id}-${props.aufgabe.seed}`} {...props} />;
}

function KodierRundeInnen({ aufgabe, modus, onErgebnis, log, draft, onDraft, autoHint, onTouched }: Props) {
  const rueckschau = modus === "review";
  const gespeichert = rueckschau ? (log as Partial<KodierLog> | undefined) : undefined;
  const entwurf: Entwurf | undefined = rueckschau
    ? gespeichert?.antwort ? { antwort: gespeichert.antwort } : undefined
    : (draft as Entwurf | undefined);
  const start: Eingaben = entwurf?.antwort ?? {};

  const [versuche, setVersuche] = useState(entwurf?.versuche ?? 0);
  const [tipp, setTipp] = useState(entwurf?.tipps ?? (autoHint ? 1 : 0));
  const [fehler, setFehler] = useState<KodierFehler[]>(entwurf?.fehler ?? []);
  const [ausgang, setAusgang] = useState<ExerciseOutcome | null>(gespeichert?.ergebnis ?? null);
  const [rueck, setRueck] = useState<Rueckmeldung>(() =>
    gespeichert?.ergebnis
      ? { stand: gespeichert.ergebnis === "failed" ? "gescheitert" : "richtig" }
      : (entwurf?.versuche ?? 0) > 0
        ? { stand: "nochmal", text: nochVersuche(maxVersuche(aufgabe) - (entwurf?.versuche ?? 0)) }
        : { stand: "offen" },
  );
  const [angezeigt, setAngezeigt] = useState(!!ausgang);

  // Antworten je Format
  const [paare, setPaare] = useState<Record<string, string>>(start.paare ?? {});
  const [bits, setBits] = useState<number[]>(() => start.bits ?? (aufgabe.format === "E" && aufgabe.start ? [...aufgabe.start] : []));
  const [bitsGeaendert, setBitsGeaendert] = useState(!!start.bits);
  const [schalterZahl, setSchalterZahl] = useState(start.schalterZahl ?? "");
  const [farbe, setFarbe] = useState<Rgb>(
    (start.farbe as unknown as Rgb | undefined) ??
      (aufgabe.format === "E" && aufgabe.geraet === "farbe" && aufgabe.start ? ([aufgabe.start[0], aufgabe.start[1], aufgabe.start[2]] as Rgb) : [0, 0, 0]),
  );
  const [farbeGeaendert, setFarbeGeaendert] = useState(!!start.farbe);
  const [lampen, setLampen] = useState<number[]>(() => start.lampen ?? (aufgabe.format === "E" && aufgabe.geraet === "lampen" ? [...(aufgabe.start ?? [0, 0, 0])] : [0, 0, 0]));
  const [lampenGeaendert, setLampenGeaendert] = useState(!!start.lampen);
  const [morse, setMorse] = useState(start.morse ?? "");
  const [punkte, setPunkte] = useState<BraillePunkte>((start.punkte as unknown as BraillePunkte | undefined) ?? LEERE_ZELLE);
  const [punkteGeaendert, setPunkteGeaendert] = useState(!!start.punkte);
  const [paar, setPaar] = useState<Winkerpaar>((start.paar as unknown as Winkerpaar | undefined) ?? [0, 0]);
  const [paarGeaendert, setPaarGeaendert] = useState(!!start.paar);
  const [pixel, setPixel] = useState<number[]>(
    () => start.pixel ?? (aufgabe.format === "E" && aufgabe.raster ? [...(aufgabe.rasterStart ?? new Array<number>(aufgabe.raster.pixel.length).fill(0))] : []),
  );
  // Ein wiederhergestellter Entwurf zählt nur als gemalt, wenn er vom Start abweicht (sonst war „Prüfen“ ohne Malen aktiv)
  const [pixelGeaendert, setPixelGeaendert] = useState(
    () => !!start.pixel && start.pixel.some((w, i) => w !== (aufgabe.format === "E" ? (aufgabe.rasterStart?.[i] ?? 0) : 0)),
  );
  const [fokusPixel, setFokusPixel] = useState<number | null>(null);
  // Mehrzeichen-Einstellen (content/kodier/mehrzeichen.ts): je Zeichen eine Eingabe, welche schon berührt wurden, welches dran ist
  const mehrzeichen = aufgabe.format === "E" && istMehrzeichen(aufgabe);
  const [folge, setFolge] = useState<(number[] | string)[]>(
    () =>
      start.folge ??
      (aufgabe.format === "E" && istMehrzeichen(aufgabe)
        ? Array.from({ length: zeichenAnzahl(aufgabe) }, () => {
            const leer = leereEingabe(aufgabe);
            return typeof leer === "string" ? leer : [...leer];
          })
        : []),
  );
  const [folgeBeruehrt, setFolgeBeruehrt] = useState<boolean[]>(() => folge.map(() => !!start.folge));
  const [aktZeichen, setAktZeichen] = useState(0);
  const [text, setText] = useState(start.text ?? "");
  const [zeile, setZeile] = useState<number | undefined>(start.zeile);
  const [wahl, setWahl] = useState<string | undefined>(start.wahl);
  // Mehrfachauswahl (Format S mit mehreren richtigen), Reihenfolge (O) und Tabelle ausfüllen (K)
  const [wahlen, setWahlen] = useState<string[]>(start.wahlen ?? []);
  const [ordnung, setOrdnung] = useState<string[]>(() => start.reihenfolge ?? (aufgabe.format === "O" ? aufgabe.karten.map((k) => k.id) : []));
  const [ordnungBeruehrt, setOrdnungBeruehrt] = useState(!!start.reihenfolge);
  const [zellen, setZellen] = useState<Record<string, string>>(start.zellen ?? {});
  const [falscheZellen, setFalscheZellen] = useState<string[]>([]);
  const [rechen, setRechen] = useState<RechenStand>(LEER_RECHEN);
  const [stellenWerte, setStellenWerte] = useState<string[]>(start.stellenWerte ?? []);
  const [stellenSumme, setStellenSumme] = useState(start.stellenSumme ?? "");
  const [farbRechen, setFarbRechen] = useState<[RechenStand, RechenStand, RechenStand]>([LEER_RECHEN, LEER_RECHEN, LEER_RECHEN]);
  const [farbErgebnis, setFarbErgebnis] = useState(start.farbErgebnis ?? "");
  const [luecken, setLuecken] = useState<string[]>(start.luecken ?? []);
  const [programm, setProgramm] = useState(start.programm ?? (aufgabe.format === "P" ? (rueckschau ? aufgabe.loesung : aufgabe.starter) : ""));

  /** Die Eingaben dieser Aufgabe (nur die Felder des Formats) – für Protokoll und Entwurf */
  const sammle = (): Eingaben => {
    switch (aufgabe.format) {
      case "Z":
        return { paare };
      case "E":
        if (mehrzeichen) return { folge: folge.map((z) => (typeof z === "string" ? z : [...z])) };
        if (aufgabe.geraet === "lampen") return { lampen: [...lampen] };
        if (aufgabe.geraet === "farbe") return { farbe: [...farbe] };
        if (aufgabe.geraet === "morse") return { morse };
        if (aufgabe.geraet === "raster") return { pixel: [...pixel] };
        if (aufgabe.geraet === "braille") return { punkte: [...punkte] };
        if (aufgabe.geraet === "winker") return { paar: [...paar] };
        return { bits, ...(aufgabe.zahlAbfrage ? { schalterZahl } : {}) };
      case "T":
        return { text };
      case "F":
        return zeile === undefined ? {} : { zeile };
      case "S":
        if (aufgabe.richtigMehrere) return { wahlen: [...wahlen] };
        return wahl === undefined ? {} : { wahl };
      case "O":
        return { reihenfolge: [...ordnung] };
      case "K":
        return { zellen: { ...zellen } };
      case "R":
        if (aufgabe.art === "stellen") return { stellenWerte, stellenSumme };
        if (aufgabe.art === "farben") return { farbErgebnis, farbRechen: farbRechen.map(({ ergebnis, zeilenFertig }) => ({ ergebnis, zeilenFertig })) };
        return { rechen: { ergebnis: rechen.ergebnis, zeilenFertig: rechen.zeilenFertig } };
      case "B":
        return { luecken };
      case "P":
        return { programm };
    }
  };

  // Entwurf melden (pausierte Runde) und „berührt“ anzeigen, sobald sich etwas ändert
  const entwurfsText = JSON.stringify([sammle(), versuche, tipp]);
  const ersterLauf = useRef(true);
  useEffect(() => {
    if (ersterLauf.current) {
      ersterLauf.current = false;
      return;
    }
    if (rueckschau || ausgang) return;
    onTouched?.();
    onDraft?.({ antwort: sammle(), versuche, tipps: tipp, fehler } satisfies Entwurf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entwurfsText]);

  // Ist der Startzustand schon die Lösung (Zahl 0, Hex-Ziffer 0, schwarz), darf man ohne Umschalten prüfen
  const startIstLoesung = useMemo(() => {
    if (aufgabe.format !== "E") return false;
    if (istMehrzeichen(aufgabe)) return false;
    switch (aufgabe.geraet) {
      case "lampen":
        return pruefeE(aufgabe, aufgabe.start ? [...aufgabe.start] : [0, 0, 0]).richtig;
      case "farbe":
        return pruefeE(aufgabe, aufgabe.start ? [...aufgabe.start] : [0, 0, 0]).richtig;
      case "morse":
        return false;
      case "raster":
        // das Zielbild ist nie leer, der Start (alles weiß) ist also nie schon die Lösung
        return pruefeE(aufgabe, aufgabe.rasterStart ? [...aufgabe.rasterStart] : new Array<number>(aufgabe.raster?.pixel.length ?? 0).fill(0)).richtig;
      case "braille":
        return pruefeE(aufgabe, [...LEERE_ZELLE]).richtig;
      case "winker":
        return pruefeE(aufgabe, [0, 0]).richtig;
      default:
        return pruefeE(aufgabe, aufgabe.start ? [...aufgabe.start] : [], aufgabe.zahlAbfrage ? String(aufgabe.ziel) : undefined).richtig;
    }
  }, [aufgabe]);
  const gesperrt = rueckschau || ausgang !== null;
  const geloest = ausgang === "first" || ausgang === "second";

  const abschluss = (ergebnis: ExerciseOutcome, alleFehler: readonly KodierFehler[]) => {
    const log: KodierLog = {
      v: 1,
      ergebnis,
      versuche: versuche + 1,
      tipps: tipp,
      antwort: sammle(),
      ...(alleFehler.length ? { fehler: alleFehler.map((f) => f.code.split(".").slice(2).join(".")) } : {}),
    };
    const eindeutig = new Map<string, ExerciseMistake>();
    for (const f of alleFehler) if (!eindeutig.has(f.code)) eindeutig.set(f.code, { code: f.code, tag: f.tag });
    setAusgang(ergebnis);
    onErgebnis(ergebnis, log, eindeutig.size ? [...eindeutig.values()] : undefined);
  };

  const auswerten = (p: Pruefung) => {
    const n = versuche + 1;
    setVersuche(n);
    setAngezeigt(true);
    const art = fehlerArt(aufgabe, p);
    const alle = art ? [...fehler, art] : fehler;
    if (p.richtig) {
      setRueck({ stand: "richtig", text: n === 1 ? "Richtig, gleich beim ersten Mal!" : "Richtig. Mit etwas Probieren hast du es geschafft." });
      abschluss(n === 1 ? "first" : "second", n === 1 ? [] : alle);
    } else if (n >= maxVersuche(aufgabe)) {
      setFehler(alle);
      setRueck({ stand: "gescheitert", text: "Das hat nicht geklappt. Sieh dir an, wie es geht." });
      abschluss("failed", alle);
    } else {
      setFehler(alle);
      setRueck({ stand: "nochmal", text: `${nochVersuche(maxVersuche(aufgabe) - n)} ${p.hinweis ?? ""}`.trim() });
    }
  };
  /** Die Antwort des Kindes prüfen: dieselbe Prüfung mit denselben Rückmeldungen wie auf dem Server (content/kodier/diagnose.ts) */
  const pruefe = () => {
    const p = pruefeAufgabe(aufgabe, sammle(), versuche);
    // Tabelle ausfüllen: Die falschen Zellen bleiben markiert, bis man sie ändert
    if (aufgabe.format === "K" && !p.richtig && p.fehlercode !== "unvollstaendig") {
      const erg = zellenErgebnis(aufgabe, zellen);
      setFalscheZellen(Object.keys(erg).filter((k) => !erg[k]));
    }
    auswerten(p);
  };
  const aendere = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
  };

  /** Was in der Leiste steht, solange „Prüfen“ noch nicht geht: sagt, was fehlt. */
  const offenText = (pruefbar: boolean, hinweis: string): Rueckmeldung =>
    rueck.stand === "offen" && !pruefbar ? { stand: "offen", text: hinweis } : rueck;

  // Beim Programm steht die Eingabe im Editor, nicht in der Zeile darüber.
  const eingegeben = rueckschau && gespeichert?.antwort && aufgabe.format !== "P" ? antwortText(aufgabe, gespeichert.antwort) : "";
  const wortErgebnis = (ergebnis: ExerciseOutcome, versuche?: number): string =>
    ergebnis === "failed" ? "nicht gelöst" : `im ${ergebnis === "first" ? 1 : Math.max(2, versuche ?? 2)}. Versuch gelöst`;

  const kopf = kodierKopf(aufgabe);
  const gemeinsam = {
    format: aufgabe.format,
    anordnung: anordnungFuer(aufgabe),
    // Kopfzeile nach Inhalt: „Kodierungen › Morsecode“, „Informatiksysteme › Hardware und ihre Aufgaben“ (statt Station und Kompetenz-Kürzel)
    station: kopf.kapitel,
    kompetenz: kopf.unterkapitel,
    titel: aufgabe.titel,
    auftrag: aufgabe.auftrag,
    info: aufgabe.info,
    regel: aufgabe.regel,
    tipps: aufgabe.tipps,
    erklaerung: aufgabe.erklaerung,
    loesung: <Loesungsweg aufgabe={aufgabe} />,
    onTipp: (s: 1 | 2 | 3) => setTipp((alt) => Math.max(alt, s)),
    hatFehlversuch: versuche > 0,
    startTipp: (autoHint ? 1 : 0) as 0 | 1,
    nurLesen: rueckschau,
    rueckschau: rueckschau ? (
      <p className="kd-rueckschau" role="note">
        {gespeichert?.ergebnis ? <strong>{wortErgebnis(gespeichert.ergebnis, gespeichert.versuche)}. </strong> : <strong>Musterlösung. </strong>}
        {eingegeben && <>Eingabe: {eingegeben}</>}
      </p>
    ) : undefined,
  };

  switch (aufgabe.format) {
    case "Z": {
      const pruefbar = Object.keys(paare).length === aufgabe.links.length;
      const fehlt = aufgabe.links.length - Object.keys(paare).length;
      const codebuchOben = !!aufgabe.hilfeText && liesCodebuch(aufgabe.hilfeText) !== null;
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(pruefbar, `Noch ${fehlt} ${fehlt === 1 ? "Karte" : "Karten"} zuordnen.`)}
          hilfe={
            aufgabe.tafel || (aufgabe.hilfeText && !codebuchOben) ? (
              <>
                {aufgabe.hilfeText && !codebuchOben && <HilfeText text={aufgabe.hilfeText} />}
                {aufgabe.tafel && <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} />}
              </>
            ) : undefined
          }
          pruefbar={pruefbar}
          onPruefen={pruefe}
        >
          {/* Das Codebuch steht über den Karten (der Auftrag sagt „mit diesem Codebuch“), nicht erst nach allen Karten */}
          {codebuchOben && aufgabe.hilfeText && <HilfeText text={aufgabe.hilfeText} />}
          <Zuordnung
            links={aufgabe.links}
            rechts={aufgabe.rechts}
            paare={paare}
            onChange={aendere(setPaare)}
            gesperrt={gesperrt}
            geloest={geloest}
            koepfe={aufgabe.id === "ck1-codebuch-zuordnen" ? ["Codes", "Wörter"] : undefined}
          />
        </KodierAufgabe>
      );
    }
    case "E": {
      const hilfeE = aufgabe.tafel ? <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} /> : undefined;
      if (aufgabe.geraet === "lampen") {
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(lampenGeaendert || startIstLoesung, "Schalte die Scheinwerfer, dann prüfe.")}
            buehne={
              <Lampen
                lampen={rueckschau && !gespeichert?.antwort ? lampenSoll(aufgabe) : lampen}
                onChange={
                  gesperrt
                    ? undefined
                    : (neu) => {
                        setLampenGeaendert(true);
                        aendere(setLampen)(neu);
                      }
                }
              />
            }
            hilfe={hilfeE}
            pruefbar={lampenGeaendert || startIstLoesung}
            onPruefen={pruefe}
          />
        );
      }
      if (aufgabe.geraet === "farbe") {
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(farbeGeaendert || startIstLoesung, "Stelle die Farbe ein, dann prüfe.")}
            buehne={
              <>
                {aufgabe.zielText && <CodeAnzeige label="Hex-Code" text={aufgabe.zielText} />}
                <Farbmischer
                  wert={farbe}
                  zeigeHex={!!aufgabe.zielText}
                  ziel={aufgabe.zielText ? (geloest ? aufgabe.zielRgb : undefined) : aufgabe.zielRgb}
                  zeigeZielZahlen={!aufgabe.zielVerdeckt}
                  onChange={
                    gesperrt
                      ? undefined
                      : (neu) => {
                          setFarbeGeaendert(true);
                          aendere(setFarbe)(neu);
                        }
                  }
                />
              </>
            }
            hilfe={hilfeE}
            pruefbar={farbeGeaendert || startIstLoesung}
            onPruefen={pruefe}
          />
        );
      }
      if (aufgabe.zielCodes) {
        // Mehrzeichen-Morse: oben die Zeichenleiste (Buchstaben und Wortgrenze), darunter die Tasten für das aktuelle Zeichen
        const namen = zeichenNamen(aufgabe);
        const aktCode = typeof folge[aktZeichen] === "string" ? (folge[aktZeichen] as string) : "";
        const istGrenze = aufgabe.zielCodes[aktZeichen] === "/";
        const setzeCode = (neu: string) => {
          setFolge(folge.map((z, i) => (i === aktZeichen ? neu : z)));
          setFolgeBeruehrt(folgeBeruehrt.map((b, i) => b || i === aktZeichen));
          if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
        };
        const weiter = { onClick: () => setAktZeichen(Math.min(aktZeichen + 1, namen.length - 1)), disabled: aktZeichen >= namen.length - 1 };
        const alleBeruehrt = folgeBeruehrt.every(Boolean);
        const naechstes = folgeBeruehrt.findIndex((b) => !b);
        const nachricht = folge.filter((z) => typeof z === "string" && z.length > 0).join(" ");
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(
              alleBeruehrt,
              naechstes >= 0 ? `Tippe noch das ${naechstes + 1}. Zeichen, dann prüfe.` : "Tippe die Zeichen, dann prüfe.",
            )}
            hilfe={hilfeE}
            pruefbar={alleBeruehrt}
            onPruefen={pruefe}
          >
            <div className="kd-morse-satz">
              <ZeichenLeiste
                namen={namen}
                aktuell={aktZeichen}
                gesetzt={folgeBeruehrt}
                richtig={gesperrt ? namen.map((_, i) => zeichenStimmt(aufgabe, folge, i)) : undefined}
                onWaehle={setAktZeichen}
              />
              {gesperrt ? (
                <MorseAnzeige code={nachricht} beschriftung="Deine Nachricht" />
              ) : istGrenze ? (
                <WortgrenzeFeld gesetzt={aktCode === "/"} onSetze={(an) => setzeCode(an ? "/" : "")} weiter={weiter} />
              ) : (
                <MorseEingabe wert={aktCode === "/" ? "" : aktCode} onChange={setzeCode} maxLaenge={6} weiter={weiter} />
              )}
            </div>
          </KodierAufgabe>
        );
      }
      if (aufgabe.geraet === "morse") {
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(morse.trim().length > 0, "Tippe die Morsezeichen, dann prüfe.")}
            buehne={
              <>
                <CodeAnzeige label="Wort" text={aufgabe.wort ?? ""} />
                {gesperrt ? <MorseAnzeige code={morse} beschriftung="Deine Eingabe" /> : <MorseEingabe wert={morse} onChange={aendere(setMorse)} />}
              </>
            }
            hilfe={hilfeE}
            pruefbar={morse.trim().length > 0}
            onPruefen={pruefe}
          />
        );
      }
      if (aufgabe.zielZellen) {
        // Mehrzeichen-Braille: oben die Zeichenleiste, darunter die Zelle für das aktuelle Zeichen
        const namen = zeichenNamen(aufgabe);
        const aktZelle = ((folge[aktZeichen] as number[] | undefined) ?? [0, 0, 0, 0, 0, 0]) as unknown as BraillePunkte;
        const setzeZelle = (neu: BraillePunkte) => {
          setFolge(folge.map((z, i) => (i === aktZeichen ? [...neu] : z)));
          setFolgeBeruehrt(folgeBeruehrt.map((b, i) => b || i === aktZeichen));
          if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
        };
        const alleBeruehrt = folgeBeruehrt.every(Boolean);
        const naechstes = folgeBeruehrt.findIndex((b) => !b);
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(
              alleBeruehrt,
              naechstes >= 0 ? `Stelle noch die ${naechstes + 1}. Zelle ein, dann prüfe.` : "Stelle die Punkte ein, dann prüfe.",
            )}
            hilfe={hilfeE}
            pruefbar={alleBeruehrt}
            onPruefen={pruefe}
          >
            <ZeichenLeiste
              namen={namen}
              aktuell={aktZeichen}
              gesetzt={folgeBeruehrt}
              richtig={gesperrt ? namen.map((_, i) => zeichenStimmt(aufgabe, folge, i)) : undefined}
              onWaehle={setAktZeichen}
            />
            <BrailleZelle
              punkte={aktZelle}
              zeigeNummern
              breite={150}
              maxBreite="60vw"
              beschriftung={`Zelle ${aktZeichen + 1}, ${namen[aktZeichen]}`}
              onChange={gesperrt ? undefined : setzeZelle}
            />
          </KodierAufgabe>
        );
      }
      if (aufgabe.geraet === "braille") {
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(punkteGeaendert || startIstLoesung, "Stelle die Punkte ein, dann prüfe.")}
            buehne={
              <>
                <CodeAnzeige label={aufgabe.zielText ? (aufgabe.zielLabel ?? "Ziel") : "Zeichen"} text={aufgabe.zielText ?? aufgabe.buchstabe ?? ""} />
                <BrailleZelle
                  punkte={punkte}
                  zeigeNummern={!aufgabe.ohneNummern}
                  breite={150}
                  onChange={
                    gesperrt
                      ? undefined
                      : (neu) => {
                          setPunkteGeaendert(true);
                          aendere(setPunkte)(neu);
                        }
                  }
                />
              </>
            }
            hilfe={hilfeE}
            pruefbar={punkteGeaendert || startIstLoesung}
            onPruefen={pruefe}
          />
        );
      }
      if (aufgabe.zielPaare) {
        // Mehrzeichen-Winker: oben die Zeichenleiste, darunter Figur und Steller für das aktuelle Zeichen
        const namen = zeichenNamen(aufgabe);
        const aktPaar = (folge[aktZeichen] as unknown as Winkerpaar | undefined) ?? [0, 0];
        const setzePaar = (neu: Winkerpaar) => {
          setFolge(folge.map((z, i) => (i === aktZeichen ? [...neu] : z)));
          setFolgeBeruehrt(folgeBeruehrt.map((b, i) => b || i === aktZeichen));
          if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
        };
        const alleBeruehrt = folgeBeruehrt.every(Boolean);
        const naechstes = folgeBeruehrt.findIndex((b) => !b);
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(
              alleBeruehrt,
              naechstes >= 0 ? `Stelle noch das ${naechstes + 1}. Zeichen ein, dann prüfe.` : "Stelle die Arme ein, dann prüfe.",
            )}
            hilfe={hilfeE}
            pruefbar={alleBeruehrt}
            onPruefen={pruefe}
          >
            <ZeichenLeiste
              namen={namen}
              aktuell={aktZeichen}
              gesetzt={folgeBeruehrt}
              richtig={gesperrt ? namen.map((_, i) => zeichenStimmt(aufgabe, folge, i)) : undefined}
              onWaehle={setAktZeichen}
            />
            <WinkerFeld
              paar={aktPaar}
              onLinks={gesperrt ? undefined : (wert) => setzePaar([wert as Winkerpaar[0], aktPaar[1]])}
              onRechts={gesperrt ? undefined : (wert) => setzePaar([aktPaar[0], wert as Winkerpaar[1]])}
            />
          </KodierAufgabe>
        );
      }
      if (aufgabe.geraet === "winker") {
        const setzeSeite = (seite: "links" | "rechts", wert: number) => {
          setPaarGeaendert(true);
          const neu: Winkerpaar = seite === "links" ? [wert as Winkerpaar[0], paar[1]] : [paar[0], wert as Winkerpaar[1]];
          aendere(setPaar)(neu);
        };
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(paarGeaendert || startIstLoesung, "Stelle die Arme ein, dann prüfe.")}
            hilfe={hilfeE}
            pruefbar={paarGeaendert || startIstLoesung}
            onPruefen={pruefe}
          >
            {/* Keine Bühne: Auftrag, Figur und beide Steller liegen untereinander und sind auf dem Handy zusammen im Blick. */}
            <WinkerFeld
              paar={paar}
              zeichen={aufgabe.buchstabe}
              onLinks={gesperrt ? undefined : (wert) => setzeSeite("links", wert)}
              onRechts={gesperrt ? undefined : (wert) => setzeSeite("rechts", wert)}
            />
          </KodierAufgabe>
        );
      }
      if (aufgabe.geraet === "raster" && aufgabe.raster) {
        const r = aufgabe.raster;
        const bpp = r.bitProPixel;
        // Mit dem zweiten Tipp (und nach dem Lösen) zeigt der Bit-Strom die Zeilen und bei zwei Bit die Zweierblöcke
        const zeilenAnsicht = tipp >= 2 || aufgabe.zeigeBitStrom === "zeilen" || geloest;
        const gezeigt = rueckschau && !gespeichert?.antwort ? r.pixel : pixel;
        const falsch = gesperrt || rueck.stand === "nochmal" ? falscheZeilen(r, gezeigt) : [];
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(pixelGeaendert || startIstLoesung, "Male das Bild, dann prüfe.")}
            buehneLabel="Die Bitfolge:"
            buehne={
              <>
                {aufgabe.breiteGenannt && <CodeAnzeige label="Breite" text={`${r.breite} Pixel`} klein />}
                {aufgabe.bitfolge && (
                  <BitStrom
                    bits={aufgabe.bitfolge}
                    bitProPixel={bpp}
                    gruppe={zeilenAnsicht ? (bpp === 2 ? 2 : undefined) : r.breite * bpp}
                    trennerNach={zeilenAnsicht ? r.breite * bpp : undefined}
                    aktiv={fokusPixel}
                  />
                )}
                <Pixelraster
                  breite={r.breite}
                  hoehe={r.hoehe}
                  bitProPixel={bpp}
                  pixel={gezeigt}
                  nummern
                  markiertZeilen={falsch}
                  beschriftung="Zeichenfläche"
                  onFokus={setFokusPixel}
                  onChange={
                    gesperrt
                      ? undefined
                      : (neu) => {
                          setPixelGeaendert(true);
                          aendere(setPixel)(neu);
                        }
                  }
                />
              </>
            }
            pruefbar={pixelGeaendert || startIstLoesung}
            onPruefen={pruefe}
          />
        );
      }
      const zielText = aufgabe.zielBits ?? aufgabe.zielText;
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText((bitsGeaendert || startIstLoesung) && (!aufgabe.zahlAbfrage || schalterZahl.trim() !== ""), "Stelle die Schalter ein, dann prüfe.")}
          buehne={
            <>
              {zielText && <CodeAnzeige label={aufgabe.anzeige === "viererbloecke" ? "Hex-Byte" : aufgabe.zielText ? "Ziel" : "Zielmuster"} text={zielText} />}
              {aufgabe.anzeige === "viererbloecke" ? (
                <HexBloecke
                  wert={bitsZuZahl(bits)}
                  zeigeDezimal
                  zeigeZiffer={tipp >= 3 || geloest}
                  onChange={
                    gesperrt
                      ? undefined
                      : (neu) => {
                          setBitsGeaendert(true);
                          aendere(setBits)(bitsListe(neu, 8));
                        }
                  }
                />
              ) : (
              <SchalterReihe
                bits={bits}
                onChange={
                  gesperrt
                    ? undefined
                    : (neu) => {
                        setBitsGeaendert(true);
                        aendere(setBits)(neu);
                      }
                }
                ziel={zielText || aufgabe.zielNichtZeigen ? undefined : aufgabe.ziel}
                zielGross={!zielText && !aufgabe.zielNichtZeigen}
                bitsGross
                zeigeDezimal={false}
                zeigeAbstand={false}
                zeigeSumme={aufgabe.id === "bi2-schalter-einstellen" && tipp >= 2}
                zeigeStellenwerte={aufgabe.id === "bi1-bitmuster-einstellen" ? tipp > 0 : true}
                beschriftung="Schalterreihe"
              />
              )}
              {aufgabe.zahlAbfrage && (
                <label className="kd-ergebnis kd-ergebnis--schalter">
                  <span>Dezimalzahl</span>
                  <input
                    className="kd-feld kd-num"
                    inputMode="numeric"
                    autoComplete="off"
                    value={schalterZahl}
                    disabled={gesperrt}
                    onChange={(e) => {
                      setSchalterZahl(e.target.value.replace(/[^0-9]/g, "").slice(0, 3));
                      if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
                    }}
                    aria-label="Dezimalzahl"
                  />
                </label>
              )}
            </>
          }
          hilfe={hilfeE}
          pruefbar={(bitsGeaendert || startIstLoesung) && (!aufgabe.zahlAbfrage || schalterZahl.trim() !== "")}
          onPruefen={pruefe}
        />
      );
    }
    case "T":
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(aufgabe.eingabe.art === "rgb" ? rgbVollstaendig(text) : text.trim().length > 0, aufgabe.eingabe.art === "rgb" ? "Fülle alle drei Felder, dann prüfe." : "Tippe deine Antwort, dann prüfe.")}
          buehneLabel={aufgabe.reiz.length > 1 && aufgabe.reiz[0]?.art === "bits" ? undefined : aufgabe.reiz[0]?.art === "raster" ? "Das Bild:" : aufgabe.reiz[0]?.art === "bits" || aufgabe.id === "hx1-bits-nach-hex" ? "Die Bitreihe:" : aufgabe.id === "hx2-hex-schreiben" ? "Die Zahl:" : aufgabe.eingabe.art === "rgb" ? "Der Farbcode:" : aufgabe.reiz.length === 1 && aufgabe.reiz[0].art === "text" && aufgabe.tafel === "hex" ? "Das Byte:" : "Gegeben:"}
          buehne={
            aufgabe.reiz[0]?.art === "bits" ? (
              (() => {
                const paar = aufgabe.reiz.length > 1;
                const bloecke = aufgabe.reiz.map((r, i) =>
                  r.art === "bits" ? (
                    <div key={i} className={`kd-bitreihe-block${paar ? " kd-bitreihe-block--paar" : ""}`}>
                      {paar && <p className="kd-klein kd-bitreihe-block__label">{i === 0 ? "Vorher" : "Nachher"}</p>}
                      <SchalterReihe
                        bits={r.bits}
                        zeigeDezimal={false}
                        zeigeSumme={false}
                        bitsGross
                        reineAnzeige
                        zeigeStellenwerte={aufgabe.id === "bi1-bitreihe-lesen" ? tipp > 0 : true}
                        beschriftung={paar ? (i === 0 ? "Bitreihe vorher" : "Bitreihe nachher") : "Bitreihe"}
                      />
                    </div>
                  ) : null,
                );
                // Vorher und Nachher stehen in einem gemeinsamen Block, so breit wie die längste Kette
                return paar ? (
                  <div className="kd-bitreihe-paar">
                    <div
                      className="kd-bitreihe-paar__innen"
                      style={{ "--kd-n": Math.max(...aufgabe.reiz.map((x) => (x.art === "bits" ? x.bits.length : 0))) } as CSSProperties}
                    >
                      {bloecke}
                    </div>
                  </div>
                ) : (
                  <>{bloecke}</>
                );
              })()
            ) : aufgabe.reiz.length === 1 && aufgabe.reiz[0].art === "text" && aufgabe.tafel === "hex" ? (
              aufgabe.eingabe.art === "rgb" ? (
                <>
                  <CodeAnzeige label="Hex-Farbe" text={aufgabe.reiz[0].text} />
                  {geloest && (() => {
                    const w = aufgabe.reiz[0].art === "text" ? aufgabe.reiz[0].text.replace("#", "") : "";
                    const rgb = [0, 2, 4].map((i) => parseInt(w.slice(i, i + 2), 16)) as unknown as Rgb;
                    return rgb.every((n) => Number.isFinite(n)) ? <Farbfeld rgb={rgb} name="So sieht die Farbe aus" zeigeZahlen={false} /> : null;
                  })()}
                </>
              ) : (
                <CodeAnzeige label={aufgabe.id === "hx2-hex-schreiben" ? "Dezimalzahl" : aufgabe.id === "hx1-bits-nach-hex" ? "Acht Bit" : "Hex-Byte"} text={aufgabe.reiz[0].text} />
              )
            ) : (
              aufgabe.reiz.map((a, i) =>
                GROSSE_ZAHL.has(aufgabe.id) ? (
                  <span key={i} className="kd-buehne-zahl">
                    <AnzeigeBild anzeige={a} />
                  </span>
                ) : (
                  <AnzeigeBild key={i} anzeige={a} />
                ),
              )
            )
          }
          hilfe={aufgabe.tafel ? <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} /> : undefined}
          pruefbar={aufgabe.eingabe.art === "rgb" ? rgbVollstaendig(text) : text.trim().length > 0}
          onPruefen={pruefe}
        >
          {aufgabe.eingabe.art === "bitzeilen" ? (
            <BitZeilen
              zeilen={aufgabe.eingabe.zeilen ?? 1}
              breite={aufgabe.eingabe.breite ?? 1}
              bitProPixel={aufgabe.eingabe.bitProPixel ?? 1}
              wert={text}
              onChange={aendere(setText)}
              gesperrt={gesperrt}
            />
          ) : aufgabe.eingabe.art === "rgb" ? (
            <RgbEingabe wert={text} onChange={aendere(setText)} gesperrt={gesperrt} />
          ) : aufgabe.eingabe.art === "morse" ? (
            gesperrt ? (
              <MorseAnzeige code={text.trim()} beschriftung="Deine Eingabe" />
            ) : (
              <MorseEingabe wert={text} onChange={aendere(setText)} maxLaenge={maxLaenge(aufgabe.erwartet)} />
            )
          ) : (
          <label className="kd-eingabe">
            <span>{aufgabe.eingabe.label}</span>
            <input
              className="kd-feld"
              value={text}
              disabled={gesperrt}
              placeholder={platzhalterOhneLoesung(aufgabe.eingabe.platzhalter, aufgabe.erwartet)}
              inputMode={aufgabe.eingabe.art === "zahl" || aufgabe.eingabe.art === "bits" ? "numeric" : undefined}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => aendere(setText)(e.target.value.slice(0, maxLaenge(aufgabe.erwartet)))}
            />
          </label>
          )}
        </KodierAufgabe>
      );
    case "F": {
      if (aufgabe.art === "sequenz") {
        // Morse: Gruppen als Punkte und Striche mit dem gemeinten Buchstaben darüber, beim Lesefehler die Gruppe über dem Buchstaben
        const morseFehler = aufgabe.fehlerCode === "morsezeichen-falsch";
        const morseLese = aufgabe.fehlerCode === "lesezeichen-falsch" && aufgabe.reiz?.art === "morse";
        const morseKopf = morseFehler ? (aufgabe.richtig ?? []).map((c) => BUCHSTABEN.find((b) => MORSE[b] === c) ?? "") : undefined;
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(zeile !== undefined, aufgabe.id === "hx3-rechenfehler" ? "Tippe den Schritt an, den du für falsch hältst." : aufgabe.id === "bi4-liste-fehler" ? "Tippe das Muster an, das du für falsch hältst." : `Tippe ${stelleFuer(aufgabe.fehlerCode)} an, ${stelleFuer(aufgabe.fehlerCode).split(" ")[0]} du für falsch hältst.`)}
            buehneLabel="Gegeben:"
            buehne={
              <>
                {aufgabe.reiz && !morseFehler && !morseLese &&
                  (GROSSE_ZAHL.has(aufgabe.id) ? (
                    <span className="kd-buehne-zahl">
                      <AnzeigeBild anzeige={aufgabe.reiz} />
                    </span>
                  ) : (
                    <AnzeigeBild anzeige={aufgabe.reiz} />
                  ))}
                <SequenzFeld
                  tokens={aufgabe.tokens ?? []}
                  punkte={aufgabe.punkte}
                  winker={aufgabe.winker}
                  oben={aufgabe.oben}
                  untereinander={aufgabe.id === "hx3-rechenfehler"}
                  morseTokens={morseFehler}
                  kopf={aufgabe.winker ? aufgabe.richtig : morseKopf ?? (aufgabe.fehlerCode === "bildzeile-falsch" ? (aufgabe.tokens ?? []).map((_, i) => `Zeile ${i + 1}`) : undefined)}
                  morseUeber={morseLese && aufgabe.reiz?.art === "morse" ? aufgabe.reiz.code.split(" ") : undefined}
                  gewaehlt={zeile}
                  onWaehle={aendere(setZeile)}
                  gesperrt={gesperrt}
                  aufloesung={gesperrt ? { fehlerIndex: aufgabe.fehlerIndex } : undefined}
                />
              </>
            }
            hilfe={aufgabe.tafel ? <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} /> : undefined}
            pruefbar={zeile !== undefined}
            onPruefen={pruefe}
          />
        );
      }
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(zeile !== undefined, "Tippe die Stelle an, die du für falsch hältst: eine Zeile oder das Ergebnis.")}
          buehneLabel={rueckschau ? undefined : "Die Rechnung:"}
          buehne={
            rueckschau ? undefined : <RechenFeld
              zahl={aufgabe.zahl!}
              basis={aufgabe.basis!}
              modus="anzeige"
              zeigeKopf={false}
              zeilen={aufgabe.zeilen!}
              ergebnis={aufgabe.ergebnis}
              markierbar
              gewaehlt={zeile}
              onWaehle={aendere(setZeile)}
              gesperrt={gesperrt}
              aufloesung={gesperrt ? { fehlerIndex: aufgabe.fehlerIndex } : undefined}
            />
          }
          hilfe={aufgabe.tafel ? <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} /> : undefined}
          pruefbar={zeile !== undefined}
          onPruefen={pruefe}
        />
      );
    }
    case "S": {
      if (aufgabe.richtigMehrere) {
        const sollIds = aufgabe.richtigMehrere;
        return (
          <KodierAufgabe
            {...gemeinsam}
            formatHinweis="Wähle alle richtigen aus"
            rueckmeldung={offenText(wahlen.length > 0, "Wähle mindestens eine Antwort.")}
            buehneLabel={aufgabe.ohneBuehne && !aufgabe.zusatz?.length ? undefined : "Gegeben:"}
            buehne={aufgabe.ohneBuehne && !aufgabe.zusatz?.length ? undefined : mitZusatz(aufgabe.ohneBuehne ? undefined : <AnzeigeBild anzeige={aufgabe.reiz} />, aufgabe.zusatz)}
            hilfe={aufgabe.tafel ? <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} /> : undefined}
            pruefbar={wahlen.length > 0}
            onPruefen={pruefe}
          >
            <Mehrfachauswahl optionen={aufgabe.optionen} richtig={sollIds} gewaehlt={wahlen} onChange={aendere(setWahlen)} gesperrt={gesperrt} />
          </KodierAufgabe>
        );
      }
      const zahlen = aufgabe.reiz.art === "text" ? aufgabe.reiz.text.split(",").map((x) => Number(x.trim())) : [];
      const rgb = zahlen.length === 3 && zahlen.every(Number.isFinite) ? (zahlen as unknown as Rgb) : undefined;
      const ids = aufgabe.optionen.map((o) => o.id);
      const waehle = (id: string) => aendere(setWahl)(id);
      const pfeil = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
        const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!schritt || gesperrt) return;
        e.preventDefault();
        const neu = (i + schritt + ids.length) % ids.length;
        waehle(ids[neu]);
        e.currentTarget.parentElement?.parentElement?.querySelectorAll<HTMLButtonElement>("button")[neu]?.focus();
      };
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(wahl !== undefined, "Wähle eine Antwort.")}
          buehneLabel={aufgabe.ohneBuehne && !aufgabe.zusatz?.length ? undefined : rgb ? "Die Farbe:" : aufgabe.reiz.art === "bits" ? "Die Bitreihe:" : aufgabe.reiz.art === "text" && aufgabe.reiz.text.trim().startsWith("#") ? "Der Code:" : aufgabe.reiz.art === "text" && /^[A-ZÄÖÜ]{2,12}$/.test(aufgabe.reiz.text.trim()) ? "Das Wort:" : "Gegeben:"}
          buehne={
            aufgabe.ohneBuehne && !aufgabe.zusatz?.length ? undefined : mitZusatz(aufgabe.ohneBuehne ? undefined : rgb ? (
              <Farbfeld rgb={rgb} zeigeZahlen />
            ) : aufgabe.reiz.art === "bits" ? (
              <SchalterReihe
                bits={aufgabe.reiz.bits}
                zeigeDezimal={false}
                zeigeSumme={false}
                bitsGross
                reineAnzeige
                zeigeStellenwerte={aufgabe.id === "bi1-bitreihe-auswaehlen" ? tipp > 0 : true}
                beschriftung="Bitreihe"
              />
            ) : aufgabe.reiz.art === "text" && aufgabe.reiz.text.trim().startsWith("#") ? (
              <CodeAnzeige label="Hex-Code" text={aufgabe.reiz.text} />
            ) : (
              <AnzeigeBild anzeige={aufgabe.reiz} />
            ), aufgabe.zusatz)
          }
          hilfe={
            aufgabe.tabelle ? (
              <div className="kd-tafel-block">
                <p className="kd-tafel-block__titel">Zeichentafel</p>
                <EigeneTafel tabelle={aufgabe.tabelle} />
              </div>
            ) : aufgabe.tafel ? (
              <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} />
            ) : undefined
          }
          pruefbar={wahl !== undefined}
          onPruefen={pruefe}
        >
          <ul className="kd-auswahl" role="radiogroup" aria-label="Welche Antwort ist richtig?">
            {aufgabe.optionen.map((o, i) => (
              <li key={o.id} role="none">
                <button
                  type="button"
                  role="radio"
                  aria-checked={wahl === o.id}
                  aria-label={o.text}
                  tabIndex={wahl === o.id || (wahl === undefined && i === 0) ? 0 : -1}
                  className="kd-option"
                  data-stand={gesperrt && o.id === aufgabe.richtig ? "richtig" : wahl === o.id && o.id !== aufgabe.richtig && (gesperrt || rueck.stand === "nochmal") ? "falsch" : undefined}
                  disabled={gesperrt}
                  onClick={() => waehle(o.id)}
                  onKeyDown={(e) => pfeil(e, i)}
                >
                  <AnzeigeBild anzeige={o.anzeige} ohneNummern />
                </button>
              </li>
            ))}
          </ul>
        </KodierAufgabe>
      );
    }
    case "R": {
      const hilfeR = aufgabe.tafel ? <Tafel art={aufgabe.tafel} offen={aufgabe.tafelOffen} /> : undefined;
      if (aufgabe.art === "stellen") {
        const sollAnzahl = aufgabe.basis === 16 ? (aufgabe.modus === "lesen" ? 4 : 2) : (aufgabe.stellen ?? 8);
        const alle = Array.from({ length: sollAnzahl }, (_, i) => (stellenWerte[i] ?? "").trim()).every(Boolean);
        const summeFehlt = Boolean(aufgabe.summe) && !stellenSumme.trim();
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(alle && !summeFehlt, summeFehlt ? "Trage auch die Summe ein, dann prüfe." : "Fülle alle Zeilen, dann prüfe.")}
            hilfe={hilfeR}
            buehne={
              <>
              {aufgabe.rgb && <CodeAnzeige label="Farbcode" text={`#${aufgabe.rgb.map((w) => zuBasis(w, 16, 2)).join("")}`} />}
              <StellenFeld
                zahl={aufgabe.zahl ?? 0}
                basis={aufgabe.basis === 16 ? 16 : 2}
                stellen={aufgabe.stellen ?? 8}
                modus={aufgabe.modus ?? "lesen"}
                werte={stellenWerte}
                onChange={(neu) => {
                  setStellenWerte(neu);
                  if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
                }}
                summe={aufgabe.summe ? { wert: stellenSumme, onChange: aendere(setStellenSumme) } : undefined}
                gesperrt={gesperrt}
              />
              {aufgabe.rgb && geloest && <Farbfeld rgb={aufgabe.rgb as unknown as Rgb} name="So sieht die Farbe aus" zeigeZahlen={false} />}
              </>
            }
            pruefbar={alle && !summeFehlt}
            onPruefen={pruefe}
          />
        );
      }
      if (aufgabe.art === "farben") {
        const rgb = aufgabe.rgb ?? [0, 0, 0];
        const alle = farbRechen.every((r) => r.zeilenFertig);
        const pruefbar = alle && farbErgebnis.length > 0;
        return (
          <KodierAufgabe
            {...gemeinsam}
            rueckmeldung={offenText(
              pruefbar,
              alle ? "Schreibe den Hex-Code, dann prüfe." : "Rechne alle drei Farbkanäle bis zum Quotienten 0.",
            )}
            hilfe={hilfeR}
            buehne={
              rueckschau ? undefined : <div className="kd-farben-rechen">
                {["Rot", "Grün", "Blau"].map((name, i) => (
                  <div key={name}>
                    <h4>{name}: {rgb[i]}</h4>
                    <RechenFeld
                      zahl={rgb[i]}
                      basis={16}
                      modus="eingabe"
                      huelle="voll"
                      mitErgebnis={false}
                      onChange={(s) => {
                        setFarbRechen((alt) => {
                          const neu: [RechenStand, RechenStand, RechenStand] = [alt[0], alt[1], alt[2]];
                          neu[i] = s;
                          return neu;
                        });
                        if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
                      }}
                      gesperrt={gesperrt}
                    />
                  </div>
                ))}
              </div>
            }
            pruefbar={pruefbar}
            onPruefen={pruefe}
          >
            {alle && (
              <label className="kd-ergebnis">
                <span>Hex-Code</span>
                <input
                  className="kd-feld kd-feld--breit kd-num"
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={farbErgebnis}
                  disabled={gesperrt}
                  onChange={(e) => aendere(setFarbErgebnis)(e.target.value.toUpperCase().replace(/[^#0-9A-F]/g, "").slice(0, 7))}
                  aria-label="Hex-Code"
                />
              </label>
            )}
            {geloest && <Farbfeld rgb={rgb} name="Das ist deine Farbe" zeigeZahlen={false} zeigeHex gross />}
          </KodierAufgabe>
        );
      }
      const pruefbar = rechen.zeilenFertig && rechen.ergebnis.length > 0;
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(
            pruefbar,
            rechen.zeilenFertig ? "Schreibe das Ergebnis, dann prüfe." : "Rechne die Zeilen, bis der Quotient 0 ist.",
          )}
          hilfe={hilfeR}
          buehne={
            rueckschau ? undefined : <RechenFeld
              zahl={aufgabe.zahl!}
              basis={aufgabe.basis!}
              modus="eingabe"
              huelle={aufgabe.huelle}
              quotientSteller={aufgabe.quotientModus === "stellen"}
              restKette={gesperrt ? false : rueck.stand === "nochmal" || tipp >= 3 ? "reihenfolge" : false}
              onChange={(s) => {
                setRechen(s);
                if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
              }}
              gesperrt={gesperrt}
            />
          }
          pruefbar={pruefbar}
          onPruefen={pruefe}
        />
      );
    }
    case "B": {
      const ergebnis = angezeigt ? luckenErgebnis(aufgabe, luecken) : undefined;
      const pruefbar = aufgabe.loesung.every((_, i) => !!luecken[i]);
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(pruefbar, "Fülle alle Lücken, dann prüfe.")}
          buehne={
            aufgabe.id === "kodier-luecken-hex-zwei-stellen" && aufgabe.buehne.art === "text" ? (
              // zwei Viererblöcke mit den Stellenwerten 8 4 2 1 als Stütze; die Hex-Ziffern darunter sind die gesuchte Antwort
              <HexBloecke wert={parseInt(aufgabe.buehne.text.replace(/\s+/g, ""), 2)} zeigeZiffer={false} zeigeDezimal={tipp >= 2} />
            ) : aufgabe.id === "kodier-luecken-grauton" && aufgabe.buehne.art === "farbe" ? (
              // die Unterschrift darf das Lösungswort („Grauton“) nicht verraten; die Zahlen stehen schon im Text
              <Farbfeld rgb={aufgabe.buehne.rgb} name="Die Farbe" zeigeZahlen={false} gross />
            ) : aufgabe.buehne.art === "bits" && (aufgabe.id === "bi4-verdoppeln-luecken" || aufgabe.id === "bi4-zahlenbereich") ? (
              // die Schalter als Reihe in Anzeigeform: Lampen und Bits, ohne Schalterkörper
              <SchalterReihe
                bits={aufgabe.buehne.bits}
                zeigeDezimal={false}
                zeigeSumme={false}
                zeigeStellenwerte={false}
                bitsGross
                reineAnzeige
                beschriftung="Die Schalter"
              />
            ) : (
              <AnzeigeBild anzeige={aufgabe.buehne} />
            )
          }
          buehneLabel={
            aufgabe.buehne.art === "bits" && (aufgabe.id === "bi4-verdoppeln-luecken" || aufgabe.id === "bi4-zahlenbereich") ? "Die Schalter:" : aufgabe.id === "bk3-bildgroesse-luecken" ? "Das Bild:" : undefined
          }
          hilfe={aufgabe.id === "kodier-luecken-hex-zwei-stellen" ? <Tafel art="hex" /> : undefined}
          pruefbar={pruefbar}
          onPruefen={pruefe}
        >
          <Luecken
            teile={aufgabe.teile}
            wortliste={aufgabe.wortliste}
            antworten={luecken}
            onChange={aendere(setLuecken)}
            gesperrt={gesperrt}
            ergebnis={rueck.stand !== "offen" ? ergebnis : undefined}
          />
        </KodierAufgabe>
      );
    }
    case "O": {
      // Musterlösung in der Rückschau ohne gespeicherte Antwort: die richtige Reihenfolge
      const gezeigt = rueckschau && !gespeichert?.antwort ? [...aufgabe.loesung] : ordnung;
      const richtigBis = rueck.stand === "nochmal" || gesperrt ? reihenfolgeRichtigBis(aufgabe, gezeigt) : undefined;
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(ordnungBeruehrt, "Bringe die Karten in eine Reihenfolge, dann prüfe.")}
          buehneLabel={aufgabe.reiz ? "Gegeben:" : undefined}
          buehne={aufgabe.reiz ? mitZusatz(undefined, alsAnzeigeListe(aufgabe.reiz)) : undefined}
          pruefbar={ordnungBeruehrt}
          onPruefen={pruefe}
        >
          <Reihenfolge
            karten={aufgabe.karten}
            ordnung={gezeigt}
            onChange={(neu) => {
              setOrdnungBeruehrt(true);
              aendere(setOrdnung)(neu);
            }}
            gesperrt={gesperrt}
            richtigBis={richtigBis}
            markeAnfang={aufgabe.markeAnfang}
            markeEnde={aufgabe.markeEnde}
          />
        </KodierAufgabe>
      );
    }
    case "K": {
      // Musterlösung in der Rückschau ohne gespeicherte Antwort: die richtigen Werte
      const eingaben = rueckschau && !gespeichert?.antwort ? Object.fromEntries(eingabeZellen(aufgabe).map((z) => [z.schluessel, z.erwartet[0]])) : zellen;
      const ergebnis = gesperrt ? zellenErgebnis(aufgabe, eingaben) : undefined;
      const alleGefuellt = eingabeZellen(aufgabe).every((z) => (zellen[z.schluessel] ?? "").trim() !== "");
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={offenText(alleGefuellt, "Fülle alle weißen Zellen aus, dann prüfe.")}
          buehneLabel={aufgabe.reiz || aufgabe.zusatz?.length ? "Gegeben:" : undefined}
          buehne={aufgabe.reiz || aufgabe.zusatz?.length ? mitZusatz(aufgabe.reiz ? <AnzeigeBild anzeige={aufgabe.reiz} /> : undefined, aufgabe.zusatz) : undefined}
          pruefbar={alleGefuellt}
          onPruefen={pruefe}
        >
          <TabellenEingabe
            kopf={aufgabe.kopf}
            zeilen={aufgabe.zeilen}
            werte={eingaben}
            unterschrift={aufgabe.unterschrift}
            gesperrt={gesperrt}
            falsch={ergebnis ? Object.keys(ergebnis).filter((k) => !ergebnis[k]) : falscheZellen}
            richtig={ergebnis ? Object.keys(ergebnis).filter((k) => ergebnis[k]) : undefined}
            onChange={(neu) => {
              // eine geänderte Zelle ist nicht mehr als falsch markiert
              setFalscheZellen((alt) => alt.filter((k) => neu[k] === zellen[k]));
              aendere(setZellen)(neu);
            }}
          />
        </KodierAufgabe>
      );
    }
    case "P":
      return (
        <KodierAufgabe
          {...gemeinsam}
          rueckmeldung={rueck}
          pruefbar={false}
          ohnePruefknopf
          onPruefen={() => undefined}
          abschluss={
            geloest && aufgabe.welt !== "werkstatt" ? (
              <Denkfrage seed={aufgabe.seed} />
            ) : undefined
          }
        >
          <Suspense fallback={<p className="kd-klein" role="status">Programmierfeld lädt …</p>}>
            <KodierProgramm
              aufgabe={aufgabe}
              code={programm}
              onCode={aendere(setProgramm)}
              gesperrt={gesperrt}
              onPruefung={auswerten}
              onHinweis={(t) => setRueck({ stand: "nochmal", text: `Noch nicht ausführbar. ${t}`.trim() })}
            />
          </Suspense>
        </KodierAufgabe>
      );
  }
}

/**
 * Auftrag oben, Bühne darunter, dann die Antwort: einheitlich für alle Übungen (Lehrkraft 02.11.2026, iPad und Beamer).
 * Nebeneinander (Bühne links) nur als Ausnahme für Übungen, deren Bühne hoch und schmal ist; hier eintragen.
 */
/** Was das Kind bei „Fehler finden“ antippt, je nach Art der Folge (für den Satz in der Leiste). */
function stelleFuer(fehlerCode: string): string {
  if (fehlerCode === "bildzeile-falsch") return "die Zeile";
  if (fehlerCode === "codebuch-falsch") return "den Buchstaben";
  if (fehlerCode === "morsezeichen-falsch") return "die Gruppe";
  return "das Zeichen";
}

const NEBENEINANDER: ReadonlySet<string> = new Set([]);
/** Aufgaben, deren gegebene Zahl allein in der Bühne steht: groß zeigen */
const GROSSE_ZAHL: ReadonlySet<string> = new Set(["bi2-binaer-schreiben", "bi4-schalter-noetig", "hx3-rechenfehler"]);
function anordnungFuer(aufgabe: Aufgabe): "nebeneinander" | "untereinander" {
  return NEBENEINANDER.has(aufgabe.id) ? "nebeneinander" : "untereinander";
}
