// Gesprächsbögen für den Elternsprechtag (Paket 18, F1): #/uebersicht/bogen/<Klasse>[/<Kind>], nur in der Verwaltung an der Wurzel. Schritt 1 wählt die Kinder,
// erst der Knopf lädt die Bögen (jeder geladene Bogen steht im Zugriffsprotokoll), Schritt 2 passt sie an und druckt sie über den Browser (auch als PDF).
// Nichts wird gespeichert: Texte leben nur im Zustand dieser Seite. Logik ohne React: bogen-logik.ts, das Blatt selbst: BogenBlatt.tsx.
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight, Info, Printer, RotateCcw, Unlink } from "lucide-react";
import { BOGEN_MAX_KINDER, type GespraechsbogenAntwort, type KlasseGesamt } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import type { UebersichtFehlerArt } from "../../uebersicht-api";
import { ConfirmDialog, ErrorBox } from "../common";
import { PageHead } from "../layout";
import { uebersichtKrumen, uebersichtName, useUebersichtQuelle } from "../quellen";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { klassenNamen } from "./adressen";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { BlattHinweis, FelderHinweis } from "./BlattHinweis";
import { BogenBlatt } from "./BogenBlatt";
import {
  BOGEN_BLOECKE, NUR_FACH_GRUND, aenderungVon, aendereThema, anfangsBloecke, cssText, druckSperre, druckTitel, entferneThema, ergaenzeThema, etwasGeaendert, istGeaendert, liesDatum, schalteBlock, setzeText, stelleWiederHer,
  vorbereitenText, wahlListe, zuVieleKinder, type Aenderungen, type BlockWahl, type WahlKind,
} from "./bogen-logik";
import { useDruckTitel } from "./druckTitel";
import { Laden, Seite } from "./Seite";
import { fehlerText, klassenAnzeige } from "./text";
import { useAnsicht } from "./useAnsicht";
import { useVerlassenSchutz } from "./verlassenSchutz";
import "./uebersicht.css";
import "./bogen.css";

/** Kein Zugriff: für wen es die Seite gibt (auch für Lehrkräfte, denen der Menüeintrag fehlt: VerwaltungsApp.tsx) */
export const NUR_KLASSENLEITUNG = {
  bogen: "Gesprächsbögen gibt es nur für die Klassenleitung der Klasse.",
  elternabend: "Das Blatt für den Elternabend gibt es nur für die Klassenleitung der Klasse.",
} as const;
export const NICHT_EINGETRAGEN = "Für diese Klasse sind Sie nicht eingetragen, oder es gibt sie nicht mehr. Wenn Sie die Klassenleitung haben, wenden Sie sich an die Administration.";
export const KLASSE_WEG = "Diese Klasse gibt es nicht mehr.";

export const keinZugriff = (art: UebersichtFehlerArt | null): boolean => art === "keine-berechtigung" || art === "nicht-gefunden";

export function Fehler({ art, seite, nochmal }: { art: UebersichtFehlerArt; seite: keyof typeof NUR_KLASSENLEITUNG; nochmal: () => void }) {
  const quelle = useUebersichtQuelle();
  if (art === "anmeldung") return <Anmeldehinweis />;
  if (!keinZugriff(art)) return <ErrorBox message={fehlerText(art)} onRetry={nochmal} />;
  // Plattform-Admins (Link zu den Konten) sehen jede Klasse: Dann fehlt die Klasse, nicht das Recht
  const admin = !!quelle.verwaltung?.konten;
  return (
    <HinweisKarte zurueck={{ href: quelle.href.start(), label: `Zurück zu „${uebersichtName(quelle)}“` }}>
      {admin ? <p><strong>{KLASSE_WEG}</strong></p> : <><p><strong>{NUR_KLASSENLEITUNG[seite]}</strong></p><p>{NICHT_EINGETRAGEN}</p></>}
    </HinweisKarte>
  );
}

/** Statt der Seite: warum es hier nichts zu sehen gibt, mit dem Weg zurück */
export function HinweisKarte({ children, zurueck }: { children: ReactNode; zurueck: { href: string; label: string } }) {
  return (
    <div className="gb-karte" role="status">
      <Info size={22} aria-hidden="true" />
      <div>{children}<a href={zurueck.href}>{zurueck.label}</a></div>
    </div>
  );
}

// --- Schritt 1 ---------------------------------------------------------------------------------------------------------------------------

/** Kinder der Klasse ankreuzen (ohne Laden, für Render-Tests exportiert) */
export function BogenAuswahl({ kinder, gewaehlt, setGewaehlt, vorbereiten, rechnet = false }: { kinder: readonly WahlKind[]; gewaehlt: ReadonlySet<string>; setGewaehlt: (g: ReadonlySet<string>) => void; vorbereiten: () => void; rechnet?: boolean }) {
  const n = kinder.filter((k) => gewaehlt.has(k.schluessel)).length;
  const schalte = (schluessel: string, an: boolean) => { const neu = new Set(gewaehlt); if (an) neu.add(schluessel); else neu.delete(schluessel); setGewaehlt(neu); };
  return (
    <section className="gb-auswahl" aria-labelledby="gb-l-auswahl">
      <div className="gb-auswahl-kopf">
        <h2 id="gb-l-auswahl" className="ue-h2">Kinder auswählen</h2>
        <button type="button" className="link-button small" onClick={() => setGewaehlt(new Set(kinder.map((k) => k.schluessel)))}>Alle</button>
        <button type="button" className="link-button small" onClick={() => setGewaehlt(new Set())}>Keine</button>
      </div>
      {rechnet && <p className="ue-teil" role="status"><span className="spinner" aria-hidden="true" />Ein Fach rechnet noch. Es können noch Kinder dazukommen.</p>}
      {kinder.length === 0 && !rechnet && <p className="muted">Für diese Klasse liegen noch keine Daten vor.</p>}
      {kinder.some((k) => k.faecher?.length) && <p>Kinder mit gleichem Namen unterscheiden Sie an den Fächern daneben.</p>}
      <ul className="gb-kinder">
        {kinder.map((k) => (
          <li key={k.schluessel}>
            <label>
              <input type="checkbox" checked={gewaehlt.has(k.schluessel)} onChange={(e) => schalte(k.schluessel, e.target.checked)} />
              <span>{k.name}{k.nurFach ? <small>nur in {fachName(k.nurFach)}</small> : k.faecher?.length ? <small>in {k.faecher.map(fachName).join(", ")}</small> : null}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="gb-leiste">
        <button type="button" className="button primary" disabled={n === 0 || zuVieleKinder(n)} aria-describedby="gb-grund gb-protokoll" onClick={vorbereiten}>{vorbereitenText(n)}</button>
        <div>
          <p id="gb-grund" role="status">{n === 0 ? "Wählen Sie mindestens ein Kind." : zuVieleKinder(n) ? `Höchstens ${BOGEN_MAX_KINDER} Bögen auf einmal.` : ""}</p>
          <p id="gb-protokoll">Beim Öffnen wird für jedes gewählte Kind ein Eintrag im Zugriffsprotokoll gespeichert.</p>
        </div>
      </div>
    </section>
  );
}

/** Die Klassenansicht liefert die Liste; sie bleibt geladen, auch wenn gerade die Bögen zu sehen sind (`sichtbar`), und zählt so nur einmal */
function AuswahlLaden({ gruppenKey, sichtbar, gewaehlt, setGewaehlt, vorbereiten, setKlasse, setFehlt }: { gruppenKey: string; sichtbar: boolean; gewaehlt: ReadonlySet<string>; setGewaehlt: (g: ReadonlySet<string>) => void; vorbereiten: (kinder: readonly WahlKind[]) => void; setKlasse: (name: string) => void; setFehlt: (f: boolean) => void }) {
  const { api } = useUebersichtQuelle();
  const { daten, fehler, rechnet, gedrosselt, neuLaden } = useAnsicht<KlasseGesamt>((nachfrage, signal) => api.klasse(gruppenKey, nachfrage, signal), (k) => k.faecher, `bogen-klasse:${gruppenKey}`);
  useEffect(() => { if (daten) setKlasse(klassenAnzeige(daten.name, daten.jahrgang)); }, [daten, setKlasse]);
  useEffect(() => { if (sichtbar) setFehlt(keinZugriff(fehler)); }, [fehler, sichtbar, setFehlt]);
  const kinder = useMemo(() => (daten ? wahlListe(daten) : []), [daten]);
  if (!sichtbar) return null;
  if (fehler) return <Fehler art={fehler} seite="bogen" nochmal={neuLaden} />;
  if (!daten) return gedrosselt ? <ErrorBox message={fehlerText("gedrosselt")} /> : <Laden />;
  return (
    <>
      <AusfallHinweis faecher={daten.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach)} folge={(n) => `Kinder, die es nur in ${n} gibt, fehlen in der Liste.`} neuLaden={neuLaden} />
      <BogenAuswahl kinder={kinder} gewaehlt={gewaehlt} setGewaehlt={setGewaehlt} rechnet={rechnet} vorbereiten={() => vorbereiten(kinder.filter((k) => gewaehlt.has(k.schluessel)))} />
    </>
  );
}

// --- Schritt 2 ---------------------------------------------------------------------------------------------------------------------------

export interface BogenStand { aenderungen: Aenderungen; bloecke: BlockWahl; datum: string }

/** Datum des Gesprächs für alle Bögen; ob es stimmt, steht erst nach dem Verlassen des Feldes da */
function DatumFeld({ wert, aendern }: { wert: string; aendern: (t: string) => void }) {
  const id = useId();
  const [verlassen, setVerlassen] = useState(false);
  const falsch = verlassen && wert.trim() !== "" && liesDatum(wert) === "";
  return (
    <div className="gb-datum">
      <label htmlFor={id}>Datum des Gesprächs</label>
      <input
        id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="TT.MM.JJJJ" maxLength={12} value={wert} aria-invalid={falsch || undefined} aria-describedby={falsch ? `${id}-f` : `${id}-h`}
        onFocus={() => setVerlassen(false)} onChange={(e) => aendern(e.target.value)} onBlur={() => { setVerlassen(true); aendern(liesDatum(wert) || wert); }}
      />
      {falsch ? <small id={`${id}-f`} role="alert">Bitte als TT.MM.JJJJ eingeben, sonst bleibt die Zeile auf dem Bogen leer.</small> : <small id={`${id}-h`}>Leer lassen: Linie zum Ausfüllen von Hand.</small>}
    </div>
  );
}

/** Bögen ansehen, anpassen, drucken (ohne Laden, für Render-Tests exportiert) */
export function BogenBearbeiten({ antwort, namen, stand, setStand, rechnet = false, nochmal, druckZaehlen }: {
  antwort: GespraechsbogenAntwort;
  /** Namen aus der Klassenliste, falls ein Bogen gerade keinen liefert */
  namen: ReadonlyMap<string, string>;
  stand: BogenStand;
  setStand: (aendern: (alt: BogenStand) => BogenStand) => void;
  /** Es wird noch nachgefragt; meldet ein Fach „wird gerechnet“ und ist `rechnet` falsch, hat die Oberfläche aufgegeben */
  rechnet?: boolean;
  nochmal: () => void;
  druckZaehlen: () => void;
}) {
  const { boegen } = antwort;
  const { verwaltung } = useUebersichtQuelle();
  const { aenderungen, bloecke, datum } = stand;
  const [stelle, setStelle] = useState(0);
  const [rueckfrage, setRueckfrage] = useState(false);
  const [alle, setAlle] = useState(false);
  const i = Math.min(stelle, boegen.length - 1);
  const bogen = boegen[i]!;
  const name = (b: typeof bogen) => b.name ?? namen.get(b.schluessel) ?? null;
  const gleicherName = (b: typeof bogen) => name(b) !== null && boegen.some((x) => x !== b && !x.nurFach && name(x) === name(b));
  const klasse = klassenAnzeige(antwort.klasse.name, antwort.klasse.jahrgang);
  const sperre = druckSperre(antwort);
  const aendere = (neu: (a: Aenderungen) => Aenderungen) => setStand((s) => ({ ...s, aenderungen: neu(s.aenderungen) }));
  const geaendert = istGeaendert(aenderungen, bogen.schluessel, bogen);

  // Der Name der PDF-Datei kommt aus dem Dokumenttitel: während des Druckens ohne Kindernamen
  const setzeTitel = useDruckTitel(druckTitel(klasse), () => setAlle(false));
  const drucke = (alleBoegen: boolean) => {
    flushSync(() => setAlle(alleBoegen));
    druckZaehlen();
    setzeTitel();
    window.print();
  };

  // Fußzeile jeder Druckseite: wessen Bogen es ist, falls die Blätter durcheinandergeraten; Seitenzahl nur bei einem Bogen (der Browser zählt über alle Bögen weiter)
  const gedruckt = alle ? boegen : [bogen];
  const druckseiten = gedruckt.map((b, n) => `@page gb-kind-${n} { size: A4 portrait; margin: 14mm 15mm; @bottom-left { content: ${cssText([name(b) ?? "Ohne Namen", klasse].join(", "))}; font-size: 8pt; } ${gedruckt.length === 1 ? `@bottom-right { content: "Seite " counter(page); font-size: 8pt; } ` : ""}}`).join("\n");

  const blatt = (b: typeof bogen, bearbeiten: boolean, stelleImDruck = 0) => (
    <BogenBlatt
      key={b.schluessel} antwort={antwort} bogen={b} name={name(b)} datum={datum} bloecke={bloecke} aenderung={aenderungVon(aenderungen, b.schluessel)}
      druckseite={bearbeiten ? undefined : `gb-kind-${stelleImDruck}`}
      bearbeiten={bearbeiten ? {
        thema: (block, fach, n, text) => aendere((a) => aendereThema(a, b, block, fach, n, text)),
        entfernen: (block, fach, n) => aendere((a) => entferneThema(a, b, block, fach, n)),
        ergaenzen: (block, fach) => aendere((a) => ergaenzeThema(a, b, block, fach)),
        text: (feld, text) => aendere((a) => setzeText(a, b.schluessel, feld, text)),
      } : undefined}
    />
  );
  return (
    <>
      <div className="gb-schirm gb-arbeit">
        <BlattHinweis />
        <AusfallHinweis faecher={antwort.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach)} folge={(n) => `Sie können auch ohne ${n} drucken. Auf dem Bogen steht ein Satz dazu.`} neuLaden={nochmal} />
        {sperre && (
          <p className="ue-teil" role="status" id="gb-sperre">
            {rechnet && <span className="spinner" aria-hidden="true" />}{sperre}
            {!rechnet && <button type="button" className="link-button small" onClick={nochmal}>Erneut versuchen</button>}
          </p>
        )}
        {bogen.nurFach && (
          <div className="notice gb-nur-fach" role="note">
            <Unlink size={20} aria-hidden="true" />
            <p>{NUR_FACH_GRUND} {verwaltung?.konten ? <a href={verwaltung.konten}>Konten verbinden</a> : "Bitte der Administration melden."}</p>
          </div>
        )}
        <div className="gb-spalten">
          <div className="gb-neben">
            {boegen.length > 1 && (
              <nav className="gb-liste" aria-label="Bögen">
                <ol>
                  {boegen.map((b, n) => (
                    <li key={b.schluessel}>
                      <button type="button" aria-current={n === i ? "true" : undefined} onClick={() => setStelle(n)}>
                        <span>{name(b) ?? "Ohne Namen"}</span>
                        {b.nurFach ? <small>nur in {fachName(b.nurFach)}</small> : gleicherName(b) && b.faecher.length > 0 && <small>gleicher Name, in {b.faecher.map((f) => fachName(f.fach)).join(", ")}</small>}
                        {istGeaendert(aenderungen, b.schluessel, b) && <small className="gb-bearbeitet">bearbeitet</small>}
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <section className="gb-einstellungen" aria-labelledby="gb-l-alle">
              <h2 id="gb-l-alle" className="ue-h2">{boegen.length > 1 ? `Einstellungen für alle ${boegen.length} Bögen` : "Einstellungen"}</h2>
              <DatumFeld wert={datum} aendern={(wert) => setStand((s) => ({ ...s, datum: wert }))} />
              <fieldset>
                <legend>{boegen.length > 1 ? "Auf allen Bögen zeigen" : "Auf dem Bogen zeigen"}</legend>
                {BOGEN_BLOECKE.map((b) => (
                  <label key={b.id}>
                    <input
                      type="checkbox" aria-label={b.label} aria-describedby={b.zusatz ? `gb-z-${b.id}` : undefined} disabled={!!b.braucht && !bloecke[b.braucht]} checked={bloecke[b.id] && (!b.braucht || bloecke[b.braucht])}
                      onChange={(e) => { const an = e.target.checked; setStand((s) => ({ ...s, bloecke: schalteBlock(s.bloecke, b.id, an) })); }}
                    />
                    <span>{b.label}{b.zusatz && <small id={`gb-z-${b.id}`}>{b.zusatz}</small>}</span>
                  </label>
                ))}
              </fieldset>
            </section>
          </div>
          <div className="gb-mitte">
            <div className="gb-druckknoepfe">
              <button type="button" className={"button " + (boegen.length > 1 ? "secondary" : "primary")} disabled={!!sperre} aria-describedby={sperre ? "gb-sperre" : undefined} onClick={() => drucke(false)}><Printer size={18} aria-hidden="true" /> Diesen Bogen drucken</button>
              {boegen.length > 1 && <button type="button" className="button primary" disabled={!!sperre} aria-describedby={sperre ? "gb-sperre" : undefined} onClick={() => drucke(true)}><Printer size={18} aria-hidden="true" /> Alle {boegen.length} Bögen drucken</button>}
              <button type="button" className="link-button small gb-wieder" disabled={!geaendert} onClick={() => setRueckfrage(true)}><RotateCcw size={16} aria-hidden="true" /> Vorschlag wiederherstellen</button>
            </div>
            {boegen.length > 1 && (
              <div className="gb-blaettern">
                <button type="button" className="button small secondary gb-schritt" disabled={i === 0} onClick={() => setStelle(i - 1)}><ChevronLeft size={18} aria-hidden="true" /> Zurück</button>
                <span role="status">Bogen {i + 1} von {boegen.length}<span className="sr-only">: {name(bogen) ?? "ohne Namen"}</span>{geaendert && <small className="gb-bearbeitet">bearbeitet</small>}</span>
                <button type="button" className="button small secondary gb-schritt" disabled={i === boegen.length - 1} onClick={() => setStelle(i + 1)}>Weiter <ChevronRight size={18} aria-hidden="true" /></button>
              </div>
            )}
            <FelderHinweis />
            {blatt(bogen, true)}
          </div>
        </div>
        {rueckfrage && (
          <ConfirmDialog
            title="Vorschlag wiederherstellen?" text="Geänderte Themen, Bemerkung und Vereinbarungen dieses Bogens gehen verloren. Die anderen Bögen bleiben, wie sie sind."
            confirmLabel="Wiederherstellen" safeDefault onCancel={() => setRueckfrage(false)}
            onConfirm={() => { setRueckfrage(false); aendere((a) => stelleWiederHer(a, bogen.schluessel)); }}
          />
        )}
      </div>
      {/* Nur im Druck: dieselben Bögen als Text. Auch Strg+P druckt den aktuellen Bogen, aber nie, solange Zahlen fehlen. */}
      <div className="gb-druck" aria-hidden="true">{sperre ? <p>{sperre}</p> : <><style>{druckseiten}</style>{gedruckt.map((b, n) => blatt(b, false, n))}</>}</div>
    </>
  );
}

function BoegenLaden({ gruppenKey, kinder, sichtbar, namen, stand, setStand, setAntwort, setFehlt }: { gruppenKey: string; kinder: readonly string[]; sichtbar: boolean; namen: ReadonlyMap<string, string>; stand: BogenStand; setStand: (aendern: (alt: BogenStand) => BogenStand) => void; setAntwort: (a: GespraechsbogenAntwort) => void; setFehlt: (f: boolean) => void }) {
  const { api } = useUebersichtQuelle();
  const { daten, fehler, rechnet, gedrosselt, neuLaden } = useAnsicht<GespraechsbogenAntwort>((nachfrage, signal) => api.bogen(gruppenKey, kinder, nachfrage, signal), (a) => a.faecher, `bogen:${gruppenKey}:${kinder.join(" ")}`);
  useEffect(() => { if (daten) setAntwort(daten); }, [daten, setAntwort]);
  useEffect(() => { if (sichtbar) setFehlt(keinZugriff(fehler)); }, [fehler, sichtbar, setFehlt]);
  if (!sichtbar) return null;
  // Ist das Recht weg, verschwinden auch schon geladene Zahlen; bei einem Ausfall während des Nachfragens bleiben die Bögen und Texte stehen
  const ohneRecht = fehler === "anmeldung" || fehler === "keine-berechtigung" || fehler === "nicht-gefunden";
  if (fehler && (ohneRecht || !daten)) return <Fehler art={fehler} seite="bogen" nochmal={neuLaden} />;
  if (!daten) return gedrosselt ? <ErrorBox message={fehlerText("gedrosselt")} /> : <Laden text="Die Bögen werden vorbereitet …" />;
  return (
    <>
      {fehler && <div className="gb-schirm"><Fehler art={fehler} seite="bogen" nochmal={neuLaden} /></div>}
      <BogenBearbeiten antwort={daten} namen={namen} stand={stand} setStand={setStand} rechnet={rechnet} nochmal={neuLaden} druckZaehlen={() => void api.druck({ gegenstand: "klasse", gruppenKey })} />
    </>
  );
}

export function BogenSeite({ gruppenKey, schluessel }: { gruppenKey: string; schluessel: string | null }) {
  const quelle = useUebersichtQuelle();
  const [gewaehlt, setGewaehlt] = useState<ReadonlySet<string>>(() => new Set(schluessel ? [schluessel] : []));
  /** Kinder, deren Bögen geladen sind; mit einem Kind in der Adresse sofort */
  const [geladen, setGeladen] = useState<readonly string[] | null>(schluessel ? [schluessel] : null);
  const [schritt, setSchritt] = useState<"auswahl" | "boegen">(schluessel ? "boegen" : "auswahl");
  /** Die Klassenansicht wird erst geladen, wenn die Auswahl das erste Mal zu sehen ist */
  const [auswahlOffen, setAuswahlOffen] = useState(!schluessel);
  const [namen, setNamen] = useState<ReadonlyMap<string, string>>(new Map());
  const [klasse, setKlasse] = useState(() => klassenNamen.get(gruppenKey) ?? "Klasse");
  const [stand, setStand] = useState<BogenStand>(() => ({ aenderungen: {}, bloecke: anfangsBloecke(), datum: "" }));
  const [antwort, setAntwort] = useState<GespraechsbogenAntwort | null>(null);
  useEffect(() => { if (antwort) setKlasse(klassenAnzeige(antwort.klasse.name, antwort.klasse.jahrgang)); }, [antwort]);
  /** Klasse ohne Recht oder nicht mehr da: nur der Grund, ohne Untertitel, Knopf und Krume einer Klasse */
  const [fehlt, setFehlt] = useState(false);
  const schutz = useVerlassenSchutz(etwasGeaendert(stand.aenderungen, antwort?.boegen ?? []), "Die geänderten Texte der Gesprächsbögen sind nirgends gespeichert und gehen verloren.");
  const vorbereiten = (kinder: readonly WahlKind[]) => {
    setNamen(new Map(kinder.map((k) => [k.schluessel, k.name])));
    const neu = kinder.map((k) => k.schluessel);
    // dieselbe Auswahl lädt nicht noch einmal (sonst stünde jeder Bogen zweimal im Protokoll)
    setGeladen((alt) => (alt && alt.length === neu.length && neu.every((k) => alt.includes(k)) ? alt : neu));
    setSchritt("boegen");
  };
  return (
    <Seite klasse="gb-seite">
      <div className="gb-schirm">
        <PageHead
          crumbs={[...uebersichtKrumen(quelle), ...(fehlt ? [] : [{ label: klasse, href: quelle.href.klasse(gruppenKey) }])]}
          title="Gesprächsbögen"
          meta={fehlt ? undefined : schritt === "auswahl" ? "Für den Elternsprechtag: ein Bogen je Kind über alle Fächer. Erst auswählen, dann anpassen und drucken." : "Themen, Bemerkung und Vereinbarungen können Sie anpassen, die Zahlen nicht."}
          actions={schritt === "boegen" && !fehlt ? <button type="button" className="button secondary" onClick={() => { setAuswahlOffen(true); setSchritt("auswahl"); }}>Andere Kinder wählen</button> : undefined}
        />
        {schritt === "auswahl" && !fehlt && <BlattHinweis />}
      </div>
      {auswahlOffen && <AuswahlLaden gruppenKey={gruppenKey} sichtbar={schritt === "auswahl"} gewaehlt={gewaehlt} setGewaehlt={setGewaehlt} vorbereiten={vorbereiten} setKlasse={setKlasse} setFehlt={setFehlt} />}
      {geladen && <BoegenLaden key={geladen.join(" ")} gruppenKey={gruppenKey} kinder={geladen} sichtbar={schritt === "boegen"} namen={namen} stand={stand} setStand={setStand} setAntwort={setAntwort} setFehlt={setFehlt} />}
      {schutz}
    </Seite>
  );
}
