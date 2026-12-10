// Kette (Format C): mehrere Schritte nacheinander. Der nächste Schritt erscheint erst, wenn der vorige stimmt; erledigte Schritte
// bleiben mit ihrer Antwort sichtbar. Je Schritt zwei Versuche; wer einen Schritt zweimal verfehlt, sieht den Lösungsweg der ganzen Kette.
// Geprüft wird mit pruefen.ts (pruefeSchritt), Fehlercode und Stichwort tragen den Schritt („s2-…“, „Schritt 2: …“).
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, X } from "lucide-react";
import { NoteSetzen } from "@schule/noten/src/NoteSetzen";
import type { TastenMarke } from "@schule/noten/src/Klaviatur";
import { entsperren, spieleTon } from "@schule/noten/src/klang";
import { midi } from "@schule/noten/src/tonhoehe";
import type { Anzeige, AufgabeC, AufgabeH, AufgabeV, Eingaben, MusikLog, Pruefung } from "../../../content/musik/aufgaben";
import { richtigeAntwort } from "../../../content/musik/antworten";
import { schrittAlsAufgabe } from "../../../content/musik/kette";
import { pruefeSchritt } from "../../../content/musik/pruefen";
import { antwortText, fehlerArten, loesungText, type MusikFehler } from "../../../content/musik/zusammenfassung";
import type { ExerciseOutcome } from "../../../content/types";
import type { ExerciseMistake, ExerciseMode } from "../registry";
import MusikAufgabe, { type Rueckmeldung } from "./MusikAufgabe";
import AnzeigeBild, { bildBreite, KlaviaturBild } from "./AnzeigeBild";
import { naechstesZeichen, ReiheH, ReiheV } from "./Reihe";

const MAX_VERSUCHE = 2;

interface Props {
  aufgabe: AufgabeC;
  modus: ExerciseMode;
  onErgebnis: (outcome: ExerciseOutcome, log: MusikLog, mistakes?: ExerciseMistake[]) => void;
  log?: unknown;
  draft?: unknown;
  onDraft?: (draft: unknown) => void;
  autoHint?: boolean;
  onTouched?: () => void;
}

interface Entwurf {
  /** Eingaben der Schritte bis zum aktuellen (der aktuelle zuletzt) */
  schritte?: Eingaben[];
  /** der Schritt, an dem die Runde steht (0 = erster) */
  schritt?: number;
  /** gemachte Prüfungen je Schritt */
  versuche?: number[];
  tipps?: number;
  fehler?: MusikFehler[];
}

function klingen(m: number) {
  try {
    entsperren();
    spieleTon(m, { dauer: 0.6, pegel: 0.5 });
  } catch {
    /* ohne Web Audio geht es auch */
  }
}

const SETZEN_MIN = -5;
const SETZEN_MAX = 13;

export default function KetteRunde(props: Props) {
  return <KetteInnen key={`${props.aufgabe.id}-${props.aufgabe.seed}`} {...props} />;
}

function KetteInnen({ aufgabe, modus, onErgebnis, log, draft, onDraft, autoHint, onTouched }: Props) {
  const n = aufgabe.schritte.length;
  const rueckschau = modus === "review";
  const gespeichert = rueckschau ? (log as Partial<MusikLog> | undefined) : undefined;
  const entwurf: Entwurf | undefined = rueckschau
    ? gespeichert?.antwort?.schritte
      ? { schritte: gespeichert.antwort.schritte, versuche: gespeichert.versucheJeSchritt }
      : undefined
    : (draft as Entwurf | undefined);

  const [eingaben, setEingaben] = useState<Eingaben[]>(entwurf?.schritte ?? []);
  const [versuche, setVersuche] = useState<number[]>(entwurf?.versuche ?? []);
  const [tipp, setTipp] = useState(entwurf?.tipps ?? (autoHint ? 1 : 0));
  const [fehler, setFehler] = useState<MusikFehler[]>(entwurf?.fehler ?? []);
  const [ausgang, setAusgang] = useState<ExerciseOutcome | null>(gespeichert?.ergebnis ?? null);
  const [meldung, setMeldung] = useState("");

  // Schritt, an dem die Runde steht: ohne Ergebnis der letzte mit Eingabe oder Versuch; Rückschau ohne Protokoll: Musterlösung
  const musterloesung = rueckschau && !gespeichert;
  const muster = (): Eingaben[] => aufgabe.schritte.map((_, i) => richtigeAntwort(schrittAlsAufgabe(aufgabe, i)));
  const gezeigt: Eingaben[] = musterloesung ? muster() : eingaben;
  const geprueft = (i: number) => (versuche[i] ?? 0) > 0;
  // Schritt, an dem die Runde steht: ein Schritt gilt erst nach „Prüfen“ als erledigt (nicht schon, wenn die Eingabe stimmt)
  const [weiter, setWeiter] = useState<number>(entwurf?.schritt ?? 0);
  const aktuell = musterloesung ? n - 1 : weiter;
  const aktuellRichtig = !musterloesung && geprueft(aktuell) && pruefeSchritt(aufgabe, aktuell, gezeigt[aktuell]).richtig;
  const fertig = rueckschau || ausgang !== null;
  const gesperrt = fertig;

  const [rueck, setRueck] = useState<Rueckmeldung>(() =>
    gespeichert?.ergebnis
      ? { stand: gespeichert.ergebnis === "failed" ? "gescheitert" : "richtig" }
      : (entwurf?.versuche?.[aktuell] ?? 0) > 0 && !aktuellRichtig
        ? { stand: "nochmal", text: "Noch ein Versuch." }
        : { stand: "offen" },
  );

  const schrittA = schrittAlsAufgabe(aufgabe, aktuell);
  const eingabe: Eingaben = gezeigt[aktuell] ?? {};
  const setzeEingabe = (e: Eingaben) => {
    setEingaben((alt) => {
      const neu = [...alt];
      neu[aktuell] = e;
      return neu;
    });
    if (rueck.stand !== "offen" || rueck.text) setRueck({ stand: "offen" });
  };

  // Entwurf melden (pausierte Runde)
  const entwurfsText = JSON.stringify([eingaben, versuche, tipp, weiter]);
  const ersterLauf = useRef(true);
  useEffect(() => {
    if (ersterLauf.current) {
      ersterLauf.current = false;
      return;
    }
    if (rueckschau || ausgang) return;
    onTouched?.();
    onDraft?.({ schritte: eingaben, schritt: weiter, versuche, tipps: tipp, fehler } satisfies Entwurf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entwurfsText]);

  const abschluss = (ergebnis: ExerciseOutcome, je: number[], alleFehler: readonly MusikFehler[], antwort: Eingaben[]) => {
    const protokoll: MusikLog = {
      v: 1,
      ergebnis,
      versuche: je.reduce((a, b) => a + b, 0),
      tipps: tipp,
      antwort: { schritte: antwort },
      versucheJeSchritt: je,
      ...(alleFehler.length ? { fehler: alleFehler.map((f) => f.code.split(".").slice(2).join(".")) } : {}),
    };
    const eindeutig = new Map<string, ExerciseMistake>();
    for (const f of alleFehler) if (!eindeutig.has(f.code)) eindeutig.set(f.code, { code: f.code, tag: f.tag });
    setAusgang(ergebnis);
    onErgebnis(ergebnis, protokoll, eindeutig.size ? [...eindeutig.values()] : undefined);
  };

  const pruefe = () => {
    // Beim Vorzeichensetzen ist „kein Zeichen“ eine Antwort (C-Dur): ohne Tippen zählt es als lauter Nullen
    const eing: Eingaben = schrittA.format === "V" && !eingabe.zeichen ? { zeichen: schrittA.toene.map(() => 0) } : eingabe;
    const p: Pruefung = pruefeSchritt(aufgabe, aktuell, eing);
    // Unvollständige Eingabe zählt nicht als Versuch, die Rückmeldung sagt, was fehlt
    if (p.fehlercode === "leer" || p.fehlercode === "keine-auswahl" || p.fehlercode === "unvollstaendig") {
      if (p.hinweis) setRueck({ stand: "offen", text: p.hinweis });
      return;
    }
    const je = [...versuche];
    je[aktuell] = (je[aktuell] ?? 0) + 1;
    setVersuche(je);
    setMeldung("");
    const arten = fehlerArten(aufgabe, p);
    const alle = arten.length ? [...fehler, ...arten] : fehler;
    const antwort = eingaben.slice(0, aktuell).concat([eing]);
    if (p.richtig) {
      if (aktuell === n - 1) {
        setRueck({ stand: "richtig", text: "Richtig, alle Schritte geschafft!" });
        abschluss(je.every((x) => x === 1) ? "first" : "second", je, alle, antwort);
      } else {
        setFehler(alle);
        setRueck({ stand: "offen", ton: "good", text: `Richtig! Jetzt Schritt ${aktuell + 2} von ${n}.` });
        setWeiter(aktuell + 1);
      }
    } else if (je[aktuell] >= MAX_VERSUCHE) {
      setFehler(alle);
      setRueck({ stand: "gescheitert", text: "Das hat nicht geklappt. Sieh dir an, wie es geht." });
      abschluss("failed", je, alle, antwort);
    } else {
      setFehler(alle);
      setRueck({ stand: "nochmal", text: `Noch ein Versuch (Schritt ${aktuell + 1}). ${p.hinweis ?? ""}`.trim() });
    }
  };

  const pruefbar = ((): boolean => {
    switch (schrittA.format) {
      case "S":
        return eingabe.wahl !== undefined;
      case "N":
        return eingabe.ton !== undefined;
      case "K":
        return schrittA.ziele ? (eingabe.tasten?.length ?? 0) === schrittA.ziele.length : eingabe.taste !== undefined;
      case "H":
        return (eingabe.luecken?.length ?? 0) > 0;
      case "V":
        return true;
    }
  })();

  const schrittReiz = (schrittA as { reiz?: Anzeige }).reiz;
  // Im Lösungsweg steht die Klaviatur schon im Lösungsbild: nicht doppelt zeigen
  const schrittBild = schrittReiz && schrittA.format !== "H" && schrittA.format !== "V" && !(fertig && aufgabe.loesungsbild) ? schrittReiz : undefined;
  const buehne =
    aufgabe.reiz || schrittBild ? (
      <>
        {aufgabe.reiz && <AnzeigeBild anzeige={aufgabe.reiz} />}
        {schrittBild && <AnzeigeBild anzeige={schrittBild} />}
      </>
    ) : undefined;
  // Schritte H und V tragen ihre Reihe im Antwortbereich; ein Bild dazu (Klaviatur) steht auf der Bühne
  // Bei V zeigt die Klaviatur, was die Noten gerade meinen: die Tasten der Reihe mit den bisher gesetzten Zeichen
  const reizH: Anzeige | undefined =
    schrittReiz && schrittA.format === "V" && schrittReiz.art === "klaviatur"
      ? { ...schrittReiz, markiert: [...new Set(schrittA.toene.map((t, i) => midi({ ...t, vz: (eingabe.zeichen?.[i] ?? 0) as -1 | 0 | 1 })))] }
      : schrittReiz;
  const buehneH = (schrittA.format === "H" || schrittA.format === "V") && reizH ? <AnzeigeBild anzeige={reizH} /> : null;

  const breit = Math.max(bildBreite(aufgabe.reiz), bildBreite(schrittReiz));
  const reiheBreit = schrittA.format === "H" || schrittA.format === "V";

  // Erledigte Schritte: ✓ mit Antwort, bei einem gescheiterten Schritt ✗
  const erreicht = musterloesung ? n : fertig ? Math.min(n, Math.max(1, versuche.length)) : aktuell;
  const zeilen = Array.from({ length: erreicht }, (_, i) => i);
  const erledigt = zeilen.length > 0 && (
    <ol className="mu-kette__erledigt" aria-label="Erledigte Schritte">
      {zeilen.map((i) => {
        const sa = schrittAlsAufgabe(aufgabe, i);
        const ok = musterloesung || pruefeSchritt(aufgabe, i, gezeigt[i]).richtig;
        return (
          <li key={i} data-stand={ok ? "richtig" : "falsch"}>
            {ok ? <Check size={18} aria-label="richtig" /> : <X size={18} aria-label="falsch" />}
            <span>
              <strong>{i + 1}. {sa.titel}:</strong> {antwortText(sa, gezeigt[i] ?? {}) || "keine Antwort"}
            </span>
          </li>
        );
      })}
    </ol>
  );

  const loesungsbilder: readonly Anzeige[] = aufgabe.loesungsbild ? (Array.isArray(aufgabe.loesungsbild) ? aufgabe.loesungsbild : [aufgabe.loesungsbild]) : [];
  const loesung = (
    <div className="mu-erklaerung" role="note">
      <ol className="mu-kette__loesung">
        {aufgabe.schritte.map((s, i) => (
          <li key={i}>
            <strong>
              {i + 1}. {s.titel}:
            </strong>{" "}
            {loesungText(schrittAlsAufgabe(aufgabe, i))}
            <br />
            <span className="mu-klein">{s.erklaerung}</span>
          </li>
        ))}
      </ol>
      {loesungsbilder.map((bild, i) => (
        <div className="mu-loesung__bild" key={i}>
          <AnzeigeBild anzeige={bild} />
        </div>
      ))}
      <p>
        <strong>So geht es:</strong> {aufgabe.erklaerung}
      </p>
    </div>
  );

  const schrittNr = aktuell + 1;
  const kopf = fertig ? null : (
    <p className="mu-kette__kopf">
      <strong>
        Schritt {schrittNr} von {n}: {schrittA.titel}
      </strong>
    </p>
  );

  const gesperrtSchritt = gesperrt || (rueckschau && !gespeichert);
  const eingabeFeld = fertig ? null : (
    <SchrittEingabe
      key={aktuell}
      a={schrittA}
      wert={eingabe}
      onWert={setzeEingabe}
      gesperrt={gesperrtSchritt}
      nochmal={rueck.stand === "nochmal"}
      meldung={meldung}
      setMeldung={setMeldung}
    />
  );

  return (
    <MusikAufgabe
      key={fertig ? "ende" : `schritt-${aktuell}`}
      format="C"
      station={aufgabe.station}
      kompetenz={aufgabe.kompetenz}
      titel={aufgabe.titel}
      auftrag={fertig ? aufgabe.auftrag : `${aufgabe.auftrag}\n${schrittA.auftrag}`}
      tipps={fertig ? aufgabe.tipps : schrittA.tipps}
      erklaerung={aufgabe.erklaerung}
      loesung={loesung}
      buehne={buehne}
      anordnung={breit > 400 || reiheBreit ? "untereinander" : undefined}
      rueckmeldung={rueck}
      pruefbar={pruefbar}
      onPruefen={pruefe}
      onTipp={(s) => setTipp((a) => Math.max(a, s))}
      hatFehlversuch={(versuche[aktuell] ?? 0) > 0}
      startTipp={(autoHint && aktuell === 0 ? 1 : 0) as 0 | 1}
      nurLesen={rueckschau}
      rueckschau={gespeichert?.antwort ? <p className="mu-klein">Deine Antwort: {antwortText(aufgabe, gespeichert.antwort) || "keine"}</p> : undefined}
    >
      {erledigt}
      {/* feste Mindesthöhe: Beim Wechsel des Schritts springt die Seite nicht */}
      <div className={fertig ? "mu-kette__schritt" : "mu-kette__schritt mu-kette__schritt--offen"}>
        {kopf}
        {!fertig && buehneH}
        {eingabeFeld}
      </div>
    </MusikAufgabe>
  );
}

// ---------------------------------------------------------------- Eingabe je Schritt

interface EingabeProps {
  a: ReturnType<typeof schrittAlsAufgabe>;
  wert: Eingaben;
  onWert: (e: Eingaben) => void;
  gesperrt: boolean;
  /** nach einem Fehlversuch (mit weiterem Versuch) */
  nochmal: boolean;
  meldung: string;
  setMeldung: (t: string) => void;
}

function SchrittEingabe({ a, wert, onWert, gesperrt, nochmal, meldung, setMeldung }: EingabeProps) {
  switch (a.format) {
    case "S": {
      const ids = a.optionen.map((o) => o.id);
      const optionBreite = Math.max(0, ...a.optionen.map((o) => bildBreite(o.anzeige, true)));
      const lang = a.optionen.some((o) => !o.anzeige && o.text.length > 28) || optionBreite > 640;
      const waehle = (id: string) => onWert({ wahl: id });
      const pfeil = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
        const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!schritt || gesperrt) return;
        e.preventDefault();
        const neu = (i + schritt + ids.length) % ids.length;
        waehle(ids[neu]);
        e.currentTarget.parentElement?.parentElement?.querySelectorAll<HTMLButtonElement>("button")[neu]?.focus();
      };
      return (
        <ul className="mu-auswahl" role="radiogroup" aria-label="Welche Antwort ist richtig?" data-lang={lang ? "ja" : undefined}>
          {a.optionen.map((o, i) => (
            <li key={o.id} role="none">
              <button
                type="button"
                role="radio"
                aria-checked={wert.wahl === o.id}
                aria-label={o.text}
                tabIndex={wert.wahl === o.id || (wert.wahl === undefined && i === 0) ? 0 : -1}
                className="mu-option"
                data-stand={wert.wahl === o.id && o.id !== a.richtig && (gesperrt || nochmal) ? "falsch" : undefined}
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
      );
    }
    case "N":
      return (
        <NoteSetzen
          feste={a.gegeben?.map((t) => ({ ton: t }))}
          schluessel={a.schluessel}
          abstand={16}
          versatz={56}
          minPos={SETZEN_MIN}
          maxPos={SETZEN_MAX}
          wert={wert.ton ?? null}
          onWert={(t) => onWert(t ? { ton: t } : {})}
          rueckmeldung={null}
          deaktiviert={gesperrt}
          nameZeigen="nie"
          vorzeichenKnoepfe={a.vorzeichen}
          onTon={(t, art) => {
            if (art === "lang") klingen(midi(t));
          }}
          breiteInAbstaenden={16}
        />
      );
    case "K": {
      const marken: Record<number, TastenMarke> = Object.fromEntries((a.vorgabe ?? []).map((m) => [m, "vorgabe" as const]));
      if (a.ziele) {
        const tasten = wert.tasten ?? [];
        const k = a.ziele.length;
        for (const m of tasten) marken[m] = nochmal ? "falsch" : "aktiv";
        return (
          <>
            <KlaviaturBild
              von={a.von}
              bis={a.bis}
              namen={a.namen}
              marken={marken}
              deaktiviert={gesperrt}
              beschreibung="Klaviatur: Tippe die Tasten der Reihe nach"
              onTaste={(m) => {
                if (gesperrt) return;
                klingen(m);
                if (tasten.length >= k) {
                  setMeldung(`Es sind genau ${k} Tasten. Lösche die letzte, wenn du etwas ändern willst.`);
                  return;
                }
                setMeldung("");
                onWert({ tasten: [...tasten, m] });
              }}
            />
            {!gesperrt && (
              <div className="mu-folge">
                <p className="mu-klein" aria-live="polite">
                  {meldung || `${tasten.length} von ${k} Tasten getippt.`}
                </p>
                <div className="mu-folge__knoepfe">
                  <button type="button" className="mu-folge__knopf" onClick={() => onWert({ tasten: tasten.slice(0, -1) })} disabled={tasten.length === 0}>
                    Letzte löschen
                  </button>
                  <button type="button" className="mu-folge__knopf" onClick={() => onWert({ tasten: [] })} disabled={tasten.length === 0}>
                    Von vorn
                  </button>
                </div>
              </div>
            )}
          </>
        );
      }
      if (wert.taste !== undefined) marken[wert.taste] = nochmal ? "falsch" : "aktiv";
      return (
        <KlaviaturBild
          von={a.von}
          bis={a.bis}
          namen={a.namen}
          marken={marken}
          deaktiviert={gesperrt}
          beschreibung="Klaviatur: Tippe die passende Taste"
          onTaste={(m) => {
            if (gesperrt) return;
            klingen(m);
            onWert({ taste: m });
          }}
        />
      );
    }
    case "H":
      return <HFeld a={a} wert={wert} onWert={onWert} gesperrt={gesperrt} nochmal={nochmal} />;
    case "V":
      return <VFeld a={a} wert={wert} onWert={onWert} gesperrt={gesperrt} nochmal={nochmal} />;
  }
}

type AufgabeHSchritt = AufgabeH;
type AufgabeVSchritt = AufgabeV;
type FeldProps = { a: Extract<ReturnType<typeof schrittAlsAufgabe>, { format: "H" | "V" }>; wert: Eingaben; onWert: (e: Eingaben) => void; gesperrt: boolean; nochmal: boolean };

/** Halbtonschritte markieren. Nach einem Fehlversuch stehen die falsch gesetzten Häkchen rot; wo die richtigen liegen, bleibt offen. */
function HFeld({ a, wert, onWert, gesperrt, nochmal }: FeldProps) {
  const h = a as AufgabeHSchritt;
  const markiert = wert.luecken ?? [];
  const [rot, setRot] = useState<number[]>([]);
  useEffect(() => {
    if (nochmal) setRot(markiert.filter((k) => !h.halbtoene.includes(k)));
    // nur beim Wechsel zu „noch ein Versuch“: der Stand der Prüfung, nicht der spätere Zustand
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nochmal]);
  const stand: Record<number, "falsch"> = {};
  if (nochmal) for (const k of rot) if (markiert.includes(k)) stand[k] = "falsch";
  const n = markiert.length;
  return (
    <>
      <ReiheH
        schluessel={h.schluessel}
        toene={h.toene}
        markiert={markiert}
        stand={stand}
        onToggle={gesperrt ? undefined : (k) => onWert({ luecken: markiert.includes(k) ? markiert.filter((x) => x !== k) : [...markiert, k].sort((x, y) => x - y) })}
        loesung={gesperrt ? h.halbtoene : undefined}
      />
      {!gesperrt && <p className="mu-klein">{n === 0 ? "Tippe auf die Kreise zwischen den Noten. Tippe noch einmal, um ein Häkchen wegzunehmen." : `${n} ${n === 1 ? "Stelle" : "Stellen"} markiert.`}</p>}
    </>
  );
}

/** Vorzeichen setzen. Nach einem Fehlversuch stehen Zeichen, die nicht stimmen, rot; fehlende Zeichen und die richtigen Werte bleiben offen. */
function VFeld({ a, wert, onWert, gesperrt, nochmal }: FeldProps) {
  const v = a as AufgabeVSchritt;
  const zeichen = wert.zeichen ?? v.toene.map(() => 0);
  const [rot, setRot] = useState<number[]>([]);
  useEffect(() => {
    if (nochmal) setRot(zeichen.map((z, i) => (z !== 0 && z !== v.ziel[i] ? i : -1)).filter((i) => i >= 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nochmal]);
  const stand: Record<number, "falsch"> = {};
  if (nochmal) for (const i of rot) if (zeichen[i] !== 0 && zeichen[i] !== v.ziel[i]) stand[i] = "falsch";
  return (
    <>
      <ReiheV
        schluessel={v.schluessel}
        toene={v.toene}
        zeichen={zeichen}
        stand={stand}
        onTippe={gesperrt ? undefined : (i) => onWert({ zeichen: zeichen.map((z, j) => (j === i ? naechstesZeichen(z) : z)) })}
      />
      {!gesperrt && <p className="mu-klein">Tippe eine Note: Jedes Tippen schaltet weiter, ohne Zeichen, ♯, ♭. Danach prüfe.</p>}
    </>
  );
}
