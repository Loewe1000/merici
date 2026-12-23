// Ein Level eines Simulations-Kurses: Aufgabe, Simulation (Regler aus setup gesperrt), Ziel je nach Zieltyp, „Prüfen“, Tipps nacheinander,
// Rückmeldung, Verständnisfrage und weiter zum nächsten Level. Der Fortschritt geht über die Schnittstelle in fortschritt.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, Lightbulb, RotateCcw, X } from "lucide-react";
import { UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { RichText } from "../../ui/content/richText";
import { MehrAntworten } from "./MehrAntworten";
import { SymbolMath } from "../../ui/content/symbolMath";
import { levelStart, messplanStimmt, messwerteFuerZiel, pruefeLevel, type Eingabe, type KursKapitel, type KursLevel, type Pruefung } from "../kern/kurs";
import type { KursEintrag } from "../kurse";
import { folgeLevel, aktualisiere, type LevelStand } from "./fortschritt";
import { fortschrittSpeicher } from "./speicher";
import { SIMS } from "../registry";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { SimPlayer } from "../ui/SimPlayer";
import { Auswahl } from "./Auswahl";
import { Kapitelschluss } from "./Kapitelschluss";
import { levelAusEntwurf, levelEntwurf } from "./entwurf";
import { leseEntwurf } from "./serverSpeicher";
import { useEntwurf } from "./useEntwurf";
import { parseZahl } from "./zahl";
import "./kursui.css";

export function LevelAnsicht({ kurs, kapitel, level, nummer: nr, vorschau = false }: { kurs: KursEintrag; kapitel: KursKapitel; level: KursLevel; /** Nummer im ganzen Kurs (über alle Kapitel gezählt) */ nummer?: number; /** Lehrkraft sieht das Level als Vorschau */ vorschau?: boolean }) {
  const def = SIMS[level.sim]!.def;
  const ziel = level.ziel;
  const speicher = fortschrittSpeicher();
  const [alt] = useState<LevelStand | null>(() => speicher.lesen(kurs.id)[level.id] ?? null);
  /** begonnenes Level von vorhin (nach dem Abmelden durch Inaktivität) */
  const [entwurf] = useState(() => levelAusEntwurf(def, level, leseEntwurf(level.id)));
  const [neustart, setNeustart] = useState(0);
  const [z, setZ] = useState<SimZustand>(() => entwurf?.zustand ?? levelStart(def, level));
  const [tab, setTab] = useState<Messtabelle>(entwurf?.tabelle ?? { zeilen: [] });
  /** auch Zeilen eines anderen Aufbaus, die gerade ausgeblendet sind */
  const alleZeilen = useRef<Messtabelle>(tab);
  const [tipps, setTipps] = useState(entwurf?.tipps ?? 0);
  const [pruefung, setPruefung] = useState<Pruefung | null>(null);
  const [text, setText] = useState(entwurf?.text ?? "");
  const [wahl, setWahl] = useState<number | null>(entwurf?.wahl ?? null);
  const [wahlFest, setWahlFest] = useState(entwurf?.wahlFest ?? false);
  const [vorherErinnern, setVorherErinnern] = useState(false);
  const messplan = level.messplan;
  const [planWahl, setPlanWahl] = useState<(number | null)[]>(() => entwurf?.plan ?? messplan?.map(() => null) ?? []);
  const [planFest, setPlanFest] = useState(entwurf?.planFest ?? false);
  /** Wahl beim letzten Prüfen des Plans: nur sie wird markiert und erklärt, bis das Kind neu wählt */
  const [planGeprueft, setPlanGeprueft] = useState<(number | null)[] | null>(null);
  const [planErinnern, setPlanErinnern] = useState(false);
  const [begruendung, setBegruendung] = useState<number | null>(entwurf?.begruendung ?? null);
  const [ursache, setUrsache] = useState<number | null>(entwurf?.ursache ?? null);
  /** Auswahl, die beim letzten Prüfen galt: nur dann wird sie als richtig oder falsch markiert */
  const [geprueft, setGeprueft] = useState<{ begruendung: number | null; ursache: number | null } | null>(null);
  const [verstanden, setVerstanden] = useState<number | null>(null);
  // „Noch nicht“ gilt für den geprüften Stand: verstellt das Kind danach etwas, verschwindet die alte Meldung
  const zBeimPruefen = useRef<SimZustand | null>(null);
  const tabBeimPruefen = useRef<Messtabelle | null>(null);
  useEffect(() => { if (pruefung && !pruefung.ok && ((zBeimPruefen.current && JSON.stringify(zBeimPruefen.current) !== JSON.stringify(z)) || (tabBeimPruefen.current && tabBeimPruefen.current !== tab))) setPruefung(null); }, [z, tab, pruefung]);
  const geschafft = pruefung?.ok === true;
  useEntwurf(level.id, () => (geschafft ? null : levelEntwurf(def, level, { zustand: z, tabelle: alleZeilen.current, text, wahl, wahlFest, begruendung, ursache, tipps, ...(messplan ? { plan: planWahl, planFest } : {}) })));
  const werkzeuge = level.setup.werkzeuge ?? [];
  const folge = useMemo(() => folgeLevel(kurs.kapitel, level.id), [kurs, level.id]);
  const nummer = nr ?? kurs.kapitel.flatMap((k) => k.level).findIndex((l) => l.id === level.id) + 1;
  const vorhersagePhase = ziel.typ === "vorhersage" && !wahlFest;
  /** Messplan noch offen (nach der Vorhersage, falls es eine gibt) */
  const planPhase = !!messplan && !planFest && !vorhersagePhase;
  /** vor dem Versuch: zu sehen, aber noch nicht bedienbar */
  const gesperrtVorab = vorhersagePhase || planPhase;
  const zeigeTabelle = werkzeuge.includes("tabelle") || ziel.typ === "ergebnis" || ziel.typ === "messreihe" || ziel.typ === "kontrollreihe";
  const anzeige = ziel.typ === "ergebnis" ? ziel.anzeige : undefined;

  const pruefen = () => {
    const e: Eingabe = { zustand: z };
    if (ziel.typ === "ergebnis") { const v = parseZahl(text); e.ergebnis = anzeige ? v / anzeige.faktor : v; }
    if (ziel.typ === "messreihe" || ziel.typ === "kontrollreihe" || ziel.typ === "ergebnis" || ziel.typ === "vorhersage") e.tabelle = tab;
    if (ziel.typ === "vorhersage") { e.wahl = wahl ?? undefined; e.begruendung = begruendung ?? undefined; }
    if (ziel.typ === "fehlersuche") e.ursache = ursache ?? undefined;
    // ohne Antwort auf die Auswahlfrage nur erinnern, das zählt nicht als Versuch
    if (ziel.typ === "vorhersage" && begruendung === null) { setPruefung({ ok: false, meldung: "Wähle noch eine Begründung.", teile: [] }); return; }
    if (ziel.typ === "fehlersuche" && ursache === null) { setPruefung({ ok: false, meldung: "Wähle auch, was falsch eingestellt war.", teile: [] }); return; }
    const p = pruefeLevel(level, def, e);
    zBeimPruefen.current = z;
    tabBeimPruefen.current = tab;
    setPruefung(p);
    setGeprueft({ begruendung, ursache });
    if (!p.zaehltNicht) aktualisiere(speicher, kurs.id, level.id, (a) => ({ versuche: a.versuche + 1, geschafft: p.ok, tipps: p.ok && !a.geschafft ? tipps : a.tipps }));
  };

  const von = () => {
    setNeustart((n) => n + 1);
    setPruefung(null); setGeprueft(null); setTab({ zeilen: [] }); setZ(levelStart(def, level)); setText("");
  };

  const planPruefen = () => {
    if (!messplan) return;
    if (planWahl.some((w) => w === null)) { setPlanErinnern(true); return; }
    setPlanErinnern(false);
    setPlanGeprueft(planWahl);
    if (messplanStimmt(messplan, planWahl)) setPlanFest(true);
  };

  /** Markierung der gewählten Antwort, solange sie beim letzten Prüfen gewählt war */
  const urteil = (richtig: number, aktuell: number | null, beimPruefen: number | null | undefined): "richtig" | "falsch" | null =>
    aktuell !== null && beimPruefen === aktuell ? (aktuell === richtig ? "richtig" : "falsch") : null;
  const kannPruefen = ziel.typ === "vorhersage" ? wahlFest : true;
  const imBereich = ziel.typ === "messreihe" || ziel.typ === "kontrollreihe" ? messwerteFuerZiel(ziel, tab) : 0;

  const geschafftEl = useRef<HTMLElement>(null);
  const rueckEl = useRef<HTMLDivElement>(null);
  const tippsEl = useRef<HTMLElement>(null);
  // Rückmeldung und neuer Tipp stehen im Antwortbereich, der innen scrollt: dorthin rollen, damit sie nicht unter der Kante liegen
  useEffect(() => { if (pruefung && !pruefung.ok) rueckEl.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [pruefung]);
  useEffect(() => { if (tipps > 0) tippsEl.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [tipps]);
  useEffect(() => { if (geschafft) geschafftEl.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, [geschafft]);
  const planEl = useRef<HTMLElement>(null);
  // nach dem Prüfen des Plans zur ersten falschen Antwort und ihrer Erklärung rollen
  useEffect(() => { planEl.current?.querySelector(".kurs-plan-erklaerung")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [planGeprueft]);
  /** In der Vorhersage ist der Versuch schon zu sehen, aber noch nicht bedienbar */
  const alleRegler = useMemo(() => def.regler.map((r) => r.id), [def]);

  const navigation = (
    <>
      <a className="labor-chip" href={`#/kurs/${kurs.id}`}><ChevronLeft size={18} aria-hidden="true" /> Kurs</a>
      <span className="labor-chip" aria-label={`${kapitel.titel}, Level ${nummer}`}>Level {nummer}</span>
      {vorschau && <span className="labor-chip labor-vorschau" title="So sehen es die Kinder. Als Lehrkraft sind alle Level offen.">Vorschau</span>}
    </>
  );

  // Aufgaben-Kopf (immer sichtbar): Titel einzeilig, darunter die Frage zum Nachdenken und die Vorhersage; der volle Text klappt auf.
  // Das Lernziel steht in der Kursübersicht (für Kinder dort lesbar), nicht hier.
  const aufgabeKopf = {
    titel: level.titel,
    plakette: alt?.geschafft ? <span className="kurs-schon-schild"><Check size={14} aria-hidden="true" /> schon geschafft</span> : undefined,
    frage: !vorhersagePhase && ziel.typ === "vorhersage" && wahl !== null
      ? <p className="kurs-vorhersage-fest"><strong>Deine Vorhersage:</strong> <RichText text={ziel.vorhersage.optionen[wahl]!} /></p>
      : undefined,
    inhalt: (
      <div className="kurs-labor-aufgabe">
        {level.anknuepfung && <p className="kurs-anknuepfung"><RichText text={level.anknuepfung} /></p>}
        <p className="kurs-aufgabe-text"><RichText text={level.aufgabe} /></p>
        {level.fragen?.vorher && !geschafft && <p className="kurs-frage"><strong>Überlege zuerst:</strong> <RichText text={level.fragen.vorher} /></p>}
        {messplan && planFest && (
          <div className="kurs-plan-fest">
            <strong>Dein Messplan:</strong>
            <ul>{messplan.map((f, i) => <li key={i}><RichText text={f.optionen[f.richtig]!} /></li>)}</ul>
          </div>
        )}
      </div>
    ),
  };

  const antwort = vorhersagePhase && ziel.typ === "vorhersage" ? (
    <section className="kurs-labor-teil" aria-label="Vorhersage">
      <Auswahl def={ziel.vorhersage} saat={level.id + ":vorhersage"} wahl={wahl} onWahl={setWahl} />
    </section>
  ) : planPhase && messplan ? (
    <section ref={planEl} className="kurs-labor-teil kurs-plan" aria-label="Messplan">
      <h2>Erst planen, dann messen</h2>
      {messplan.map((f, i) => {
        const w = planWahl[i] ?? null;
        const geprueftW = w !== null && planGeprueft?.[i] === w;
        return (
          <div key={i} className="kurs-plan-frage">
            <Auswahl def={f} saat={`${level.id}:plan:${i}`} wahl={w} urteil={geprueftW ? (w === f.richtig ? "richtig" : "falsch") : null} onWahl={(neu) => setPlanWahl((alt2) => messplan.map((_, j) => (j === i ? neu : alt2[j] ?? null)))} />
            {geprueftW && w !== f.richtig && <p className="kurs-plan-erklaerung" role="status">{f.erklaerung ? <RichText text={f.erklaerung} /> : "Das passt noch nicht. Wähle neu."}</p>}
          </div>
        );
      })}
    </section>
  ) : (
    <>
      <section className={"kurs-labor-teil kurs-ziel" + (ziel.typ === "zustand" ? " kompakt" : "") + (geschafft ? " erreicht" : "")} aria-label="Ziel und Prüfung">
        {ziel.typ === "zustand" && <ZielListe titel="Das musst du erreichen" texte={ziel.bedingungen.map((b) => b.beschreibung)} pruefung={pruefung} />}
        {ziel.typ === "fehlersuche" && (
          <>
            <ZielListe titel="Das musst du erreichen" texte={ziel.bedingungen.map((b) => b.beschreibung)} pruefung={pruefung} />
            <Auswahl def={ziel.ursache} saat={level.id + ":ursache"} wahl={ursache} onWahl={setUrsache} urteil={urteil(ziel.ursache.richtig, ursache, geprueft?.ursache)} />
          </>
        )}
        {(ziel.typ === "messreihe" || ziel.typ === "kontrollreihe") && (
          <p className="kurs-messstand" role="status">
            <strong><RichText text={ziel.beschreibung} />.</strong>
            <span className="kurs-messzaehler"><span className="kurs-messzahl">{Math.min(imBereich, ziel.n)} von {ziel.n}</span> Messwerten{imBereich > ziel.n ? ` (${imBereich} aufgenommen)` : ""}</span>
            <progress max={ziel.n} value={Math.min(imBereich, ziel.n)} aria-label={`Messwerte im Bereich: ${Math.min(imBereich, ziel.n)} von ${ziel.n}`} />
          </p>
        )}
        {ziel.typ === "ergebnis" && (
          <div className="kurs-ergebnis">
            <label htmlFor="kurs-ergebnis-feld"><SymbolMath symbol={ziel.groesse} suffix=" =" /></label>
            <span className="kurs-feldgruppe">
              <input
                id="kurs-ergebnis-feld" className="kurs-zahlfeld" inputMode="decimal" autoComplete="off" value={text}
                placeholder="Zahl"
                aria-describedby="kurs-ergebnis-hilfe"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") pruefen(); }}
              />
              {(anzeige?.einheit ?? ziel.einheit) && <span className="kurs-einheit"><UnitMath unit={anzeige?.einheit ?? ziel.einheit} slash={false} /></span>}
            </span>
            <p id="kurs-ergebnis-hilfe" className="muted small-print">{(anzeige?.einheit ?? ziel.einheit) ? "Gib die Zahl in der Einheit hinter dem Feld ein. " : "Gib die Zahl ein. "}Zehnerpotenzen schreibst du so: {zehnerBeispiel(ziel.wert * (anzeige?.faktor ?? 1))}. Das Ergebnis darf um {String(Number((ziel.relTol * 100).toPrecision(2))).replace(".", ",")} % abweichen.</p>
          </div>
        )}
        {ziel.typ === "vorhersage" && (
          <>
            {ziel.versuch && <ZielListe titel="Das musst du erreichen" texte={ziel.versuch.map((b) => b.beschreibung)} pruefung={pruefung} />}
            <Auswahl def={ziel.begruendung} saat={level.id + ":begruendung"} wahl={begruendung} onWahl={setBegruendung} urteil={urteil(ziel.begruendung.richtig, begruendung, geprueft?.begruendung)} />
          </>
        )}

        <div ref={rueckEl} className={"kurs-rueck" + (pruefung ? (pruefung.ok ? " ok" : " nein") : "")} role="status" aria-live="polite">
          {pruefung && (pruefung.ok ? <Check size={22} aria-hidden="true" /> : <X size={22} aria-hidden="true" />)}
          {pruefung && <span><RichText text={pruefung.meldung} /></span>}
        </div>
        {tipps > 0 && (
        <section ref={tippsEl} className="kurs-tipps" aria-label="Tipps">
          <ol>{level.tipps.slice(0, tipps).map((t, i) => <li key={i}><span className="kurs-tipp-nr">Tipp {i + 1}</span> <RichText text={t} /></li>)}</ol>
        </section>
      )}
        <div className="kurs-knoepfe">
          {!geschafft && <MehrAntworten />}
          <button type="button" className="button primary big kurs-pruefen" disabled={!kannPruefen} onClick={pruefen}>Prüfen</button>
          <button type="button" className="button secondary kurs-klein" onClick={von} aria-label="Von vorn" title="Von vorn: alles zurück auf den Anfang"><RotateCcw size={18} aria-hidden="true" /><span className="kk-text">Von vorn</span></button>
          {tipps < 3 && !geschafft && (
            <button type="button" className="button ghost kurs-klein kurs-tipp-knopf" onClick={() => setTipps(tipps + 1)} aria-label={tipps === 0 ? "Tipp" : `Noch ein Tipp (${tipps + 1} von 3)`} title={tipps === 0 ? "Tipp" : `Noch ein Tipp (${tipps + 1} von 3)`}><Lightbulb size={18} aria-hidden="true" /><span className="kk-tipp">{tipps === 0 ? "Tipp" : `Tipp ${tipps + 1}/3`}</span></button>
          )}
        </div>

      </section>


      {geschafft && (
        <section className="kurs-labor-teil kurs-fertig" aria-label="Geschafft" ref={geschafftEl}>
          <h2>Geschafft</h2>
          {ziel.typ === "fehlersuche" && ziel.ursache.erklaerung && <p><RichText text={ziel.ursache.erklaerung} /></p>}
          {ziel.typ === "vorhersage" && ziel.begruendung.erklaerung && <p><RichText text={ziel.begruendung.erklaerung} /></p>}
          {level.fragen?.nachher && <p className="kurs-frage"><strong>Überlege:</strong> <RichText text={level.fragen.nachher} /></p>}
          {level.verstaendnis && (
            <div>
              <Auswahl
                def={level.verstaendnis} saat={level.id + ":verstaendnis"}
                wahl={verstanden}
                fest={verstanden !== null}
                aufloesen={verstanden !== null}
                onWahl={(i) => { setVerstanden(i); aktualisiere(speicher, kurs.id, level.id, () => ({ verstanden: i === level.verstaendnis!.richtig, antwort: i })); }}
              />
              {verstanden !== null && (
                <p className={"kurs-rueck " + (verstanden === level.verstaendnis.richtig ? "ok" : "nein")} role="status">
                  {verstanden === level.verstaendnis.richtig ? "Richtig. " : "Nicht ganz. "}{level.verstaendnis.erklaerung && <RichText text={level.verstaendnis.erklaerung} />}
                </p>
              )}
            </div>
          )}
          <Kapitelschluss kurs={kurs} levelId={level.id} />
          <div className="kurs-knoepfe">
            {folge
              ? <a className="button primary big" href={`#/kurs/${kurs.id}/${folge}`}>Nächstes Level <ArrowRight size={20} aria-hidden="true" /></a>
              : <a className="button primary big" href={`#/kurs/${kurs.id}`}>Kurs fertig, zur Übersicht</a>}
            <a className="button secondary" href={`#/kurs/${kurs.id}`}>Zur Übersicht</a>
          </div>
        </section>
      )}
    </>
  );

  /** Vor dem Versuch: der Knopf steht fest unter der Spalte mit Aufgabe und Fragen.
   *  Er ist nicht gesperrt (blasse Knöpfe sind schlecht lesbar): ohne Wahl erinnert er an die Wahl */
  const erinnerung = vorhersagePhase
    ? (vorherErinnern && wahl === null ? "Wähle zuerst, was du erwartest. Danach kannst du den Versuch bedienen." : "")
    : (planErinnern && planWahl.some((w) => w === null) ? "Beantworte zuerst alle Fragen. Danach kannst du den Versuch bedienen." : "");
  const antwortFuss = gesperrtVorab ? (
    <>
      <p className="kurs-labor-hinweis erinnern" role="status">{erinnerung}</p>
      {vorhersagePhase
        ? <button type="button" className="button primary big" onClick={() => { if (wahl === null) setVorherErinnern(true); else setWahlFest(true); }}>Festlegen und ausprobieren</button>
        : <button type="button" className="button primary big" onClick={planPruefen}>Plan prüfen und messen</button>}
    </>
  ) : undefined;

  return (
    <main className="kurs-level">
      <SimPlayer
        key={neustart}
        simId={level.sim}
        start={neustart === 0 && entwurf ? entwurf.zustand : level.setup.start}
        ansicht={level.setup.ansicht}
        startTabelle={neustart === 0 ? entwurf?.tabelle : undefined}
        gesperrt={gesperrtVorab ? alleRegler : level.setup.gesperrt}
        modus={level.setup.schema ? "schema" : "real"}
        tabelle={zeigeTabelle && !gesperrtVorab}
        auswertung={werkzeuge.includes("auswertung")}
        auswertungen={level.setup.auswertungen}
        fehlerquellen={ziel.typ === "fehlersuche" || werkzeuge.includes("fehlerquellen")}
        spulendaten={werkzeuge.includes("spulendaten") || werkzeuge.includes("geraetedaten")}
        mindestMessungen={ziel.typ === "messreihe" || ziel.typ === "kontrollreihe" ? ziel.n : ziel.typ === "ergebnis" ? ziel.mindest : undefined}
        ergebnisVerbergen={level.setup.ergebnisVerbergen}
        steigungVerbergen={level.setup.steigungVerbergen}
        onZustand={setZ}
        onTabelle={(t, alle) => { setTab(t); alleZeilen.current = alle; }}
        fehlersuche={ziel.typ === "fehlersuche"}
        anzeigen={level.anzeigen}
        levelId={level.id}
        vorhersage={gesperrtVorab}
        freigegeben={!gesperrtVorab && (ziel.typ === "vorhersage" || !!messplan)}
        ohneErklaerung={level.setup.ohneErklaerung}
        labor={{ navigation, aufgabe: aufgabeKopf, antwort, antwortFuss, einSpalte: gesperrtVorab }}
      />
    </main>
  );
}

/** Beispiel zur Schreibweise: Vorzeichen des Exponenten wie beim Ergebnis, aber nie dessen Exponent (das Beispiel verrät nichts) */
function zehnerBeispiel(wert: number): string {
  const e = Math.floor(Math.log10(Math.abs(wert)));
  // kleine Ergebnisse bis 10⁻⁶ bekommen ein Beispiel in ihrer Nähe, sehr kleine eines weit unten
  const bsp = e < -6 ? (e === -8 ? -10 : -8) : e < 0 ? (e === -3 ? -5 : -3) : Math.abs(e - 3) <= 1 ? 6 : 3;
  return `2,5e${bsp} oder 2,5 · 10^${bsp}`;
}

function ZielListe({ titel, texte, pruefung }: { titel: string; texte: string[]; pruefung: Pruefung | null }) {
  const eintrag = (t: string, i: number) => {
    const teil = pruefung?.teile.find((x) => x.text === t);
    return (
      <li key={i} className={teil ? (teil.ok ? "ok" : "nein") : ""}>
        {teil ? (teil.ok ? <Check size={18} aria-label="erreicht" /> : <X size={18} aria-label="noch nicht" />) : <span className="kurs-punkt" aria-hidden="true" />}
        <RichText text={t} />
      </li>
    );
  };
  // Ein Ziel: Überschrift und Ziel stehen in einem Absatz (spart Höhe); mehrere Ziele als kurze Liste
  return (
    <div className={"kurs-zielliste" + (texte.length === 1 ? " einzeln" : "")}>
      <h2>{titel}</h2>
      <ul>{texte.map(eintrag)}</ul>
    </div>
  );
}
