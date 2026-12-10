import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { NoteSetzen } from "@schule/noten/src/NoteSetzen";
import type { NotenKopf } from "@schule/noten/src/Notensystem";
import type { TastenMarke } from "@schule/noten/src/Klaviatur";
import { entsperren, spieleTon } from "@schule/noten/src/klang";
import { gleich, midi, positionVon, tonAn, type Ton } from "@schule/noten/src/tonhoehe";
import { vzSpalten } from "@schule/noten/src/vorzeichnung";
import Zuordnen from "@schule/kern/src/ui/Zuordnen";
import { oktavLagen } from "../../../content/musik/kapitel/jg5-2-tonhoehe";
import type { Aufgabe, AufgabeK, AufgabeN, Eingaben, MusikLog, Pruefung } from "../../../content/musik/aufgaben";
import { pruefeAufgabe, pruefeFolge, pruefeZ } from "../../../content/musik/pruefen";
import { antwortText, fehlerArten, type MusikFehler } from "../../../content/musik/zusammenfassung";
import type { ExerciseOutcome } from "../../../content/types";
import type { ExerciseMistake, ExerciseMode } from "../registry";
import MusikAufgabe, { type Rueckmeldung } from "./MusikAufgabe";
import KetteRunde from "./KetteRunde";
import AnzeigeBild, { bildBreite, KlaviaturBild, NotenBild, notenBeschreibung } from "./AnzeigeBild";

/** Breiter als die linke Spalte (bei 1024 px etwa 400 px): Das Bild bekommt die volle Kartenbreite unter dem Auftrag */
const BUEHNE_SPALTE = 400;
/** Antwortbilder breiter als ein Knopf in der rechten Spalte: Antworten in voller Kartenbreite (zwei Spalten) */
const OPTION_RECHTS = 300;
/** Antwortbilder breiter als ein Knopf bei zwei Spalten in voller Kartenbreite: Antworten untereinander */
const OPTION_SPALTE = 640;
const anordnungFuer = (reiz: Parameters<typeof bildBreite>[0], optionBreite = 0) =>
  bildBreite(reiz) > BUEHNE_SPALTE || optionBreite > OPTION_RECHTS ? ("untereinander" as const) : undefined;

interface Props {
  aufgabe: Aufgabe;
  modus: ExerciseMode;
  /** Ergebnis melden: nach dem 1. Versuch (first), dem 2. (second) oder nach zwei Fehlversuchen (failed) */
  onErgebnis: (outcome: ExerciseOutcome, log: MusikLog, mistakes?: ExerciseMistake[]) => void;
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
  fehler?: MusikFehler[];
}

const MAX_VERSUCHE = 2;

/** Ton beim Setzen und Tippen: leise und kurz, erst nach einer Berührung (Autoplay-Regeln der Browser) */
function klingen(m: number) {
  try {
    entsperren();
    spieleTon(m, { dauer: 0.6, pegel: 0.5 });
  } catch {
    /* ohne Web Audio geht es auch */
  }
}

/** Positionsbereich des Notensystems zum Setzen: von a (unter dem System) bis c‴ (darüber) */
const SETZEN_MIN = -5;
const SETZEN_MAX = 13;

/**
 * Verbindet eine Musik-Aufgabe mit ihrer Ansicht: Bühne und Antwortbereich je Format, Antwort halten, mit pruefen.ts prüfen,
 * Ergebnis melden. Zwei Versuche: richtig im ersten = first, im zweiten = second, beide falsch = failed, dann steht der
 * Lösungsweg da. Jede neue Aufgabe (Kennung, Seed) beginnt leer, weil die Hülle den Inhalt neu aufbaut.
 */
export default function MusikRunde(props: Props) {
  if (props.aufgabe.format === "C") return <KetteRunde key={`${props.aufgabe.id}-${props.aufgabe.seed}`} {...props} aufgabe={props.aufgabe} />;
  return <MusikRundeInnen key={`${props.aufgabe.id}-${props.aufgabe.seed}`} {...props} aufgabe={props.aufgabe} />;
}

function MusikRundeInnen({ aufgabe, modus, onErgebnis, log, draft, onDraft, autoHint, onTouched }: Props & { aufgabe: Exclude<Aufgabe, { format: "C" }> }) {
  const rueckschau = modus === "review";
  const gespeichert = rueckschau ? (log as Partial<MusikLog> | undefined) : undefined;
  const entwurf: Entwurf | undefined = rueckschau ? (gespeichert?.antwort ? { antwort: gespeichert.antwort } : undefined) : (draft as Entwurf | undefined);
  const start: Eingaben = entwurf?.antwort ?? {};

  const [versuche, setVersuche] = useState(entwurf?.versuche ?? 0);
  const [tipp, setTipp] = useState(entwurf?.tipps ?? (autoHint ? 1 : 0));
  const [fehler, setFehler] = useState<MusikFehler[]>(entwurf?.fehler ?? []);
  const [ausgang, setAusgang] = useState<ExerciseOutcome | null>(gespeichert?.ergebnis ?? null);
  const [rueck, setRueck] = useState<Rueckmeldung>(() =>
    gespeichert?.ergebnis
      ? { stand: gespeichert.ergebnis === "failed" ? "gescheitert" : "richtig" }
      : (entwurf?.versuche ?? 0) > 0
          ? { stand: "nochmal", text: "Noch ein Versuch." }
          : { stand: "offen" },
  );

  const [wahl, setWahl] = useState<string | undefined>(start.wahl);
  const [ton, setTon] = useState<Ton | null>(start.ton ?? null);
  const [taste, setTaste] = useState<number | undefined>(start.taste);
  const [tasten, setTasten] = useState<number[]>(start.tasten ?? []);
  const [paare, setPaare] = useState<Record<string, string>>(start.paare ?? (rueckschau && !gespeichert && aufgabe.format === "Z" ? { ...aufgabe.loesung } : {}));
  const [meldung, setMeldung] = useState("");

  const sammle = (): Eingaben => {
    switch (aufgabe.format) {
      case "S":
        return wahl === undefined ? {} : { wahl };
      case "N":
        return ton ? { ton: { ...ton } } : {};
      case "K":
        if (aufgabe.ziele) return tasten.length ? { tasten: [...tasten] } : {};
        return taste === undefined ? {} : { taste };
      case "Z":
        return Object.keys(paare).length ? { paare: { ...paare } } : {};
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

  const gesperrt = rueckschau || ausgang !== null;
  const fertig = gesperrt;

  const abschluss = (ergebnis: ExerciseOutcome, alleFehler: readonly MusikFehler[]) => {
    const protokoll: MusikLog = {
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
    onErgebnis(ergebnis, protokoll, eindeutig.size ? [...eindeutig.values()] : undefined);
  };

  const auswerten = (p: Pruefung) => {
    const n = versuche + 1;
    setVersuche(n);
    const arten = fehlerArten(aufgabe, p);
    const alle = arten.length ? [...fehler, ...arten] : fehler;
    if (p.richtig) {
      setRueck({ stand: "richtig", text: n === 1 ? "Richtig, gleich beim ersten Mal!" : "Richtig. Im zweiten Versuch geschafft." });
      abschluss(n === 1 ? "first" : "second", n === 1 ? [] : alle);
    } else if (n >= MAX_VERSUCHE) {
      setFehler(alle);
      setRueck({ stand: "gescheitert", text: "Das hat nicht geklappt. Sieh dir an, wie es geht." });
      abschluss("failed", alle);
    } else {
      setFehler(alle);
      setRueck({ stand: "nochmal", text: `Noch ein Versuch. ${p.hinweis ?? ""}`.trim() });
    }
  };
  const pruefe = () => {
    const p = pruefeAufgabe(aufgabe, sammle());
    // Fehlende Eingabe zählt nicht als Versuch
    if (p.fehlercode === "leer" || p.fehlercode === "keine-auswahl" || p.fehlercode === "unvollstaendig") return;
    auswerten(p);
  };
  const aendere = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    if (rueck.stand === "nochmal") setRueck({ stand: "offen" });
  };

  const gemeinsam = {
    format: aufgabe.format,
    station: aufgabe.station,
    kompetenz: aufgabe.kompetenz,
    titel: aufgabe.titel,
    auftrag: aufgabe.auftrag,
    info: aufgabe.info,
    regel: aufgabe.regel,
    tipps: aufgabe.tipps,
    erklaerung: aufgabe.erklaerung,
    loesung: <Loesungsweg aufgabe={aufgabe} />,
    onTipp: (s: 1 | 2 | 3) => setTipp((a) => Math.max(a, s)),
    hatFehlversuch: versuche > 0,
    startTipp: (autoHint ? 1 : 0) as 0 | 1,
    nurLesen: rueckschau,
    rueckschau: gespeichert?.antwort ? <p className="mu-klein">Deine Antwort: {antwortText(aufgabe, gespeichert.antwort) || "keine"}</p> : undefined,
  };

  switch (aufgabe.format) {
    case "S": {
      const ids = aufgabe.optionen.map((o) => o.id);
      const optionBreite = Math.max(0, ...aufgabe.optionen.map((o) => bildBreite(o.anzeige, true)));
      const lang = aufgabe.optionen.some((o) => !o.anzeige && o.text.length > 28) || optionBreite > OPTION_SPALTE;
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
        <MusikAufgabe
          {...gemeinsam}
          rueckmeldung={rueck}
          anordnung={anordnungFuer(aufgabe.reiz, optionBreite)}
          buehne={aufgabe.reiz ? <AnzeigeBild anzeige={aufgabe.reiz} /> : undefined}
          pruefbar={wahl !== undefined}
          onPruefen={pruefe}
        >
          <ul className="mu-auswahl" role="radiogroup" aria-label="Welche Antwort ist richtig?" data-lang={lang ? "ja" : undefined}>
            {aufgabe.optionen.map((o, i) => (
              <li key={o.id} role="none">
                <button
                  type="button"
                  role="radio"
                  aria-checked={wahl === o.id}
                  aria-label={o.text}
                  tabIndex={wahl === o.id || (wahl === undefined && i === 0) ? 0 : -1}
                  className="mu-option"
                  data-stand={
                    gesperrt && o.id === aufgabe.richtig ? "richtig" : wahl === o.id && o.id !== aufgabe.richtig && (gesperrt || rueck.stand === "nochmal") ? "falsch" : undefined
                  }
                  disabled={gesperrt}
                  onClick={() => waehle(o.id)}
                  onKeyDown={(e) => pfeil(e, i)}
                >
                  {o.anzeige ? (
                    <span className="mu-option__bild">
                      <AnzeigeBild anzeige={o.anzeige} klein />
                    </span>
                  ) : (
                    <span className="mu-anzeige-text">{o.text}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </MusikAufgabe>
      );
    }
    case "N": {
      const rueckNoten = fertig ? setzRueckmeldung(aufgabe, rueckschau && !gespeichert ? aufgabe.ziel : ton) : null;
      // feste Noten: NoteSetzen berechnet die Vorzeichenspalten für feste und gesetzte Note zusammen, bei jeder Eingabe neu
      const feste = aufgabe.gegeben?.map((t) => ({ ton: t }));
      return (
        <MusikAufgabe {...gemeinsam} rueckmeldung={rueck} anordnung="untereinander" pruefbar={ton !== null} onPruefen={pruefe}>
          <NoteSetzen
            feste={feste}
            schluessel={aufgabe.schluessel}
            abstand={16}
            versatz={56}
            minPos={SETZEN_MIN}
            maxPos={SETZEN_MAX}
            wert={ton}
            onWert={aendere(setTon)}
            rueckmeldung={rueckNoten}
            deaktiviert={gesperrt}
            nameZeigen="nie"
            vorzeichenKnoepfe={aufgabe.vorzeichen}
            onTon={(t, art) => {
              if (art === "lang") klingen(midi(t));
            }}
            breiteInAbstaenden={16}
          />
        </MusikAufgabe>
      );
    }
    case "K": {
      if (aufgabe.ziele) return folgeTippen({ ...aufgabe, ziele: aufgabe.ziele });
      const marken: Record<number, TastenMarke> = Object.fromEntries((aufgabe.vorgabe ?? []).map((m) => [m, "vorgabe" as const]));
      const gezeigt = rueckschau && !gespeichert ? aufgabe.ziel : taste;
      if (gezeigt !== undefined) marken[gezeigt] = fertig ? (gezeigt === aufgabe.ziel ? "richtig" : "falsch") : rueck.stand === "nochmal" ? "falsch" : "aktiv";
      if (fertig) marken[aufgabe.ziel] = "richtig";
      return (
        <MusikAufgabe {...gemeinsam} rueckmeldung={rueck} anordnung={anordnungFuer(aufgabe.reiz)} buehne={<AnzeigeBild anzeige={aufgabe.reiz} />} pruefbar={taste !== undefined} onPruefen={pruefe}>
          <KlaviaturBild
            von={aufgabe.von}
            bis={aufgabe.bis}
            namen={aufgabe.namen}
            marken={marken}
            deaktiviert={gesperrt}
            beschreibung="Klaviatur: Tippe die passende Taste"
            onTaste={(m) => {
              if (gesperrt) return;
              klingen(m);
              aendere(setTaste)(m);
            }}
          />
          {!gesperrt && (
            <p className="mu-klein" aria-live="polite">
              {taste === undefined ? "Noch keine Taste gewählt." : "Taste gewählt. Du kannst sie noch ändern, dann prüfe."}
            </p>
          )}
        </MusikAufgabe>
      );
    }
    case "Z": {
      // Stand der Paare: nach einem Fehlversuch und am Ende; Hinweise nur nach einem Fehlversuch mit weiterem Versuch
      const pz = fertig || rueck.stand === "nochmal" ? pruefeZ(aufgabe, paare) : null;
      const stand: Record<string, "richtig" | "falsch"> = {};
      for (const k of aufgabe.links) stand[k.id] = pz ? (pz.richtig || pz.paare?.find((x) => x.links === k.id)?.richtig ? "richtig" : "falsch") : "richtig";
      const hinweise: Record<string, string> = {};
      if (rueck.stand === "nochmal") for (const x of pz?.paare ?? []) if (!x.richtig && x.hinweis) hinweise[x.links] = x.hinweis;
      const karte = (k: (typeof aufgabe.links)[number]) => ({ id: k.id, inhalt: <AnzeigeBild anzeige={k.anzeige} klein />, beschreibung: k.text });
      return (
        <MusikAufgabe
          {...gemeinsam}
          rueckmeldung={rueck}
          anordnung="untereinander"
          pruefbar={aufgabe.links.every((k) => paare[k.id])}
          onPruefen={pruefe}
        >
          <Zuordnen
            links={aufgabe.links.map(karte)}
            rechts={aufgabe.rechts.map(karte)}
            paare={paare}
            onChange={aendere(setPaare)}
            gesperrt={gesperrt}
            stand={pz ? stand : undefined}
            hinweise={hinweise}
            koepfe={aufgabe.koepfe}
            idPrefix={`mu-zu-${aufgabe.id}`}
          />
        </MusikAufgabe>
      );
    }
  }

  /** Folge tippen (K mit `ziele`): die Tasten der Reihe nach, jede klingt; geprüft wird bis zum ersten Fehler */
  function folgeTippen(a: AufgabeK & { ziele: readonly number[] }) {
    const n = a.ziele.length;
    const gezeigt = rueckschau && !gespeichert ? [...a.ziele] : tasten;
    const pr = fertig || rueck.stand === "nochmal" ? pruefeFolge(a, gezeigt) : null;
    const stelle = pr?.richtig ? n : (pr?.stelle ?? n);
    const marken: Record<number, TastenMarke> = Object.fromEntries((a.vorgabe ?? []).map((m) => [m, "vorgabe" as const]));
    gezeigt.forEach((m, i) => {
      marken[m] = !pr ? "aktiv" : i < stelle ? "richtig" : i === stelle ? "falsch" : "aktiv";
    });
    const tippe = (m: number) => {
      if (gesperrt) return;
      klingen(m);
      if (tasten.length >= n) {
        setMeldung(`Es sind genau ${n} Tasten. Lösche die letzte, wenn du etwas ändern willst.`);
        return;
      }
      setMeldung("");
      aendere(setTasten)([...tasten, m]);
    };
    const letzteWeg = () => {
      setMeldung("");
      aendere(setTasten)(tasten.slice(0, -1));
    };
    const vonVorn = () => {
      setMeldung("");
      aendere(setTasten)([]);
    };
    return (
      <MusikAufgabe
        {...gemeinsam}
        rueckmeldung={rueck}
        buehne={<AnzeigeBild anzeige={a.reiz} />}
        anordnung="untereinander"
        formatHinweis={`Tippe die Tasten der Reihe nach. Es sind ${n} Tasten, jede klingt.`}
        pruefbar={tasten.length === n}
        onPruefen={pruefe}
      >
        <KlaviaturBild von={a.von} bis={a.bis} namen={a.namen} marken={marken} deaktiviert={gesperrt} beschreibung="Klaviatur: Tippe die Tasten der Reihe nach" onTaste={tippe} />
        {!gesperrt && (
          <div className="mu-folge">
            <p className="mu-klein" aria-live="polite">
              {meldung || `${tasten.length} von ${n} Tasten getippt.`}
            </p>
            <div className="mu-folge__knoepfe">
              <button type="button" className="mu-folge__knopf" onClick={letzteWeg} disabled={tasten.length === 0}>
                Letzte löschen
              </button>
              <button type="button" className="mu-folge__knopf" onClick={vonVorn} disabled={tasten.length === 0}>
                Von vorn
              </button>
            </div>
          </div>
        )}
      </MusikAufgabe>
    );
  }
}

/** Notenköpfe nach dem Prüfen: die eigene Note (grün oder rot) und, wenn sie falsch war, die Lösungsnote daneben */
function setzRueckmeldung(a: AufgabeN, ton: Ton | null): NotenKopf[] {
  if (!ton) return [{ ton: a.ziel, art: "loesung" }];
  const richtig = a.nurName ? ton.stamm === a.ziel.stamm && ton.vz === a.ziel.vz : gleich(ton, a.ziel);
  if (richtig) return [{ ton, art: "richtig" }];
  // Lösung: bei „nur der Name zählt“ die Oktave, die der eigenen Note am nächsten liegt
  let ziel = a.ziel;
  if (a.nurName) {
    const kandidaten = [-2, -1, 0, 1, 2].map((o) => ({ ...a.ziel, oktave: a.ziel.oktave + o })).filter((t) => {
      const p = positionVon(t, a.schluessel);
      return p >= SETZEN_MIN && p <= SETZEN_MAX;
    });
    ziel = kandidaten.reduce((best, t) => (Math.abs(midi(t) - midi(ton)) < Math.abs(midi(best) - midi(ton)) ? t : best), a.ziel);
  }
  return [
    { ton, art: "falsch" },
    { ton: ziel, art: "loesung", dx: 2.6 },
  ];
}

/** Lösungsweg: das Bild mit der Lösung und die Erklärung („So geht es“) */
function Loesungsweg({ aufgabe }: { aufgabe: Exclude<Aufgabe, { format: "C" }> }) {
  let bild = null;
  if (aufgabe.format === "N") {
    // „Nur der Name zählt“: dieselbe Note in jeder Oktave zeigen, damit das Kind seine eigene wiederfindet
    const toene = aufgabe.nurName ? oktavLagen(positionVon(aufgabe.ziel, aufgabe.schluessel)).map((p) => tonAn(p, aufgabe.schluessel, aufgabe.ziel.vz)) : [aufgabe.ziel];
    // mit festen Noten steht die Lösungsnote in derselben Spalte; sonst nebeneinander wie bisher
    const bildToene = [...(aufgabe.gegeben ?? []), ...toene];
    const spalten = vzSpalten(bildToene, aufgabe.schluessel);
    const feste = (aufgabe.gegeben ?? []).map((ton, i) => ({ ton, vzSpalte: spalten[i] }));
    bild = aufgabe.gegeben?.length ? (
      <NotenBild
        schluessel={aufgabe.schluessel}
        noten={[...feste, ...toene.map((ton, i) => ({ ton, art: "loesung" as const, vzSpalte: spalten[feste.length + i], dx: 0 }))]}
        beschreibung={notenBeschreibung(aufgabe.schluessel, bildToene)}
      />
    ) : (
      <NotenBild schluessel={aufgabe.schluessel} noten={toene.map((ton) => ({ ton, art: "loesung" as const }))} beschreibung={notenBeschreibung(aufgabe.schluessel, toene)} />
    );
  } else if (aufgabe.format === "K") {
    const ziele = aufgabe.ziele ?? [aufgabe.ziel];
    bild = <KlaviaturBild von={aufgabe.von} bis={aufgabe.bis} namen={aufgabe.namen} marken={{ ...Object.fromEntries((aufgabe.vorgabe ?? []).map((m) => [m, "vorgabe" as const])), ...Object.fromEntries(ziele.map((m) => [m, "richtig" as const])) }} beschreibung={aufgabe.ziele ? "Klaviatur mit den richtigen Tasten" : "Klaviatur mit der richtigen Taste"} />;
  } else if (aufgabe.format === "Z") {
    bild = (
      <ul className="mu-paarliste" aria-label="Richtige Paare">
        {aufgabe.links.map((k) => {
          const r = aufgabe.rechts.find((x) => x.id === aufgabe.loesung[k.id]);
          return (
            <li key={k.id}>
              <span className="mu-paarliste__karte"><AnzeigeBild anzeige={k.anzeige} klein /></span>
              <span className="mu-paarliste__mit" aria-label="gehört zu">=</span>
              <span className="mu-paarliste__karte">{r && <AnzeigeBild anzeige={r.anzeige} klein />}</span>
            </li>
          );
        })}
      </ul>
    );
  } else {
    const richtig = aufgabe.optionen.find((o) => o.id === aufgabe.richtig);
    if (richtig?.anzeige) bild = <AnzeigeBild anzeige={richtig.anzeige} />;
  }
  return (
    <div className="mu-erklaerung" role="note">
      {bild && <div className="mu-loesung__bild">{bild}</div>}
      <strong>So geht es:</strong> {aufgabe.erklaerung}
    </div>
  );
}
