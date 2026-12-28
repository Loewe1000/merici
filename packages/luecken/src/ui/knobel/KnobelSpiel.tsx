// Ein Rätsel spielen: Brett, das eigene Ergebnis sofort daneben, beliebig viele Versuche, Tipps nur auf Wunsch, Lösung nur auf Wunsch.
// Der Rahmen (Kopfzeile, Weiter, Pause, Aufhören) gehört dem Kern; diese Ansicht setzt nur den Bereich unten (Zurück, Neu, Prüfen).
// Ergebnis: gelöst = „first“ (gleich, wie viele Versuche es waren), Lösung angesehen = „failed“.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronsUp, Eye, Lightbulb, RotateCcw, Undo2 } from "lucide-react";
import { beiSichern } from "@schule/kern/src/leerlauf/leerlauf-kern.mjs";
import type { ExerciseViewProps } from "@schule/kern/src/ui/player/types";
import { ConfirmDialog } from "@schule/kern/src/ui/common";
import { fromCore } from "../../adapter";
import { bestwerte, type Befund, gleicherStand, istLeer, leererStand, messText, naechsteLoesung, pruefeVersuch, raetselVon, standPasst, tippsVon, ueberraschungVon, zettelZeile, type KnobelRaetsel, type Stand } from "../../content/knobel";
import type { GapInput, Task } from "../../content/types";
import type { CheckLog, StepLog } from "../../shared/logs";
import { ContentView } from "../content/ContentView";
import { RichText } from "../content/richText";
import type { LueckenResultLog } from "../snapshotCompat";
import { WorkedWay } from "../worked";
import { Satz, satzGesprochen } from "./Gesetzt";
import { KnobelBrett } from "./KnobelBrett";
import { wenigerBewegung, type Ablauf } from "./lage";
import { mindestMasse } from "./masse";
import { Messwerte } from "./Messwerte";
import "./knobel.css";

/** gesicherter Zustand einer Aufgabe (Pause) */
interface SpielZustand {
  knobel: 1; stand: Stand; versuche: number; tipps: number; checks: CheckLog[]; fertig: "geloest" | "angesehen" | null;
  /** bester Wert je Zeile der Anzeige, Zettel mit den letzten Versuchen, Lösung, zu der Tipp 3 gehört */
  best?: (number | null)[]; zettel?: string[]; tippZu?: number;
  /** zuletzt geprüfter Stand (nur Rätsel mit Ablauf oder erst: "geprueft"); laeuft = der Ablauf lief noch, die Antwort steht aus */
  geprueft?: Stand; laeuft?: true;
}
type Meldung = { ton: "falsch" | "mehr" | "offen" | "gut" | "info"; text: string; n: number; stellen?: number[][] } | null;

/** so viele Prüfungen behält das Protokoll (die letzten), so viele Züge gehen zurück */
const PROTOKOLL = 30, ZUEGE = 200;
/** so lange liegt ein Versuch, bevor er auf den Zettel kommt (beim Tippen soll nicht jede Zwischenzahl darauf stehen) */
const ZETTELRUHE = 700;

/** Am kleinen Handy liegen Tipp und Meldung sonst unter der Leiste */
const zeigTipp = (e: HTMLElement | null) => e?.parentElement?.scrollIntoView({ block: "nearest" });

/** Handy hoch: dort rollt die Aufgabe, siehe „Gelöst am Handy hoch“ in gemeinsam.css */
const handyHoch = (): boolean => window.matchMedia("(max-width: 599px) and (orientation: portrait)").matches;
/** der Bereich, der rollt */
const rollt = (e: HTMLElement): HTMLElement | null => { let r = e.parentElement; while (r && !/auto|scroll/.test(getComputedStyle(r).overflowY)) r = r.parentElement; return r; };
/** Der Tipp rückt am Handy nur so weit herauf wie nötig, damit eine Markierung auf dem Brett möglichst im Bild bleibt */
const zeigTipptext = (e: HTMLElement | null) => {
  const rahmen = e && handyHoch() ? rollt(e.parentElement!) : null, weit = rahmen ? e!.getBoundingClientRect().bottom + 12 - rahmen.getBoundingClientRect().bottom : 0;
  if (!rahmen) zeigTipp(e); else if (weit > 0) rahmen.scrollBy({ top: weit, behavior: "instant" });
};
/** So viele px unten im Brettfeld zeigen nichts mehr (unsichtbare Knöpfe, freier Rand): Zeichnungen (bis zu ihrem Teil mit data-unten), Texte und gefüllte Kästen zählen als sichtbar */
function leerUnten(feld: HTMLElement): number {
  let unten = 0;
  const besuche = (e: Element) => {
    const s = getComputedStyle(e);
    if (e.classList.contains("visually-hidden") || s.display === "none") return;
    const malt = e.tagName === "svg" || s.backgroundColor !== "rgba(0, 0, 0, 0)" || parseFloat(s.borderBottomWidth) > 0 || [...e.childNodes].some((k) => k.nodeType === 3 && !!k.nodeValue?.trim());
    if (malt && s.visibility === "visible") unten = Math.max(unten, ((e.tagName === "svg" && e.querySelector("[data-unten]")) || e).getBoundingClientRect().bottom);
    if (e.tagName !== "svg") [...e.children].forEach(besuche);
  };
  [...feld.children].forEach(besuche);
  // noch nichts da (die Ansicht lädt nach einer Pause erst): keine Lücke
  return unten ? Math.max(0, Math.floor(feld.getBoundingClientRect().bottom - unten)) : 0;
}

const eingabe = (stand: Stand): GapInput => ({ kind: "knobel", stand });

/** gezeigte Lösung und Weiterspielen: Bild wie nach dem Ablauf */
const ENDBILD: Ablauf = { n: -1, status: "ok", dauer: 1, laeuft: false };
const mitAblauf = (raetsel: KnobelRaetsel, befund: Befund): boolean => !!raetsel.ablauf && (befund.status === "ok" || (raetsel.ablauf.wann !== "geloest" && (raetsel.ablauf.wann !== "entschieden" || befund.status !== "mehr")));

export function KnobelSpiel({ task: core, host, viewState, draft, onDraft, onResult, onViewState, onTouched }: ExerciseViewProps & { host: NonNullable<ExerciseViewProps["host"]> }) {
  const task = useMemo(() => fromCore(core as never) as Task, [core]);
  const raetsel = raetselVon(task)!;
  const step = task.steps[0];
  const tipps = useMemo(() => tippsVon(step), [step]);
  const { brett } = raetsel;

  const alt = useRef((viewState as SpielZustand | undefined)?.knobel === 1 ? (viewState as SpielZustand) : null).current;
  const [stand, setStand] = useState<Stand>(() => {
    const entwurf = (draft as GapInput[] | null | undefined)?.[0];
    if (!alt?.fertig && entwurf?.kind === "knobel" && standPasst(brett, entwurf.stand)) return entwurf.stand;
    return alt && standPasst(brett, alt.stand) ? alt.stand : leererStand(brett);
  });
  const [zurueck, setZurueck] = useState<Stand[]>([]);
  const [versuche, setVersuche] = useState(alt?.versuche ?? 0);
  const [offen, setOffen] = useState(alt?.tipps ?? 0);
  const [tipp, setTipp] = useState(alt?.tipps ?? 0);
  const [fertig, setFertig] = useState<SpielZustand["fertig"]>(alt?.fertig ?? null);
  const [meldung, setMeldung] = useState<Meldung>(null);
  const [frage, setFrage] = useState(false);
  const [zeigtEigenen, setZeigtEigenen] = useState(false);
  const [best, setBest] = useState<(number | null)[]>(alt?.best ?? []);
  const [zettel, setZettel] = useState<string[]>(alt?.zettel ?? []);
  const [tippZu, setTippZu] = useState(alt?.tippZu ?? -1);
  const [pruefung, setPruefung] = useState<{ n: number; status: string } | null>(null);
  /** nach dem Lösen weiter probieren: zählt nicht mehr und wird nicht gesichert */
  const [nachher, setNachher] = useState<Stand | null>(null);
  const checks = useRef<CheckLog[]>(alt?.checks ?? []);
  const geprueft = useRef<Stand | null>(null);
  /** Ergebnisse kommen erst mit „Prüfen“: zuletzt geprüfter Stand, laufende Bewegung und die Antwort, die danach kommt */
  const verdeckt = useMemo(() => !!raetsel.ablauf || JSON.stringify([raetsel.brett, raetsel.anzeige, raetsel.verlauf]).includes('"erst":"geprueft"'), [raetsel]);
  const [zuletzt, setZuletzt] = useState<Stand | null>(() => (alt?.geprueft && standPasst(brett, alt.geprueft) ? alt.geprueft : null));
  const [ablauf, setAblauf] = useState<Ablauf | null>(null);
  const wartet = useRef<{ befund: Befund; stand: Stand } | null>(null);
  const laeuft = !!ablauf?.laeuft;
  const zaehler = useRef(0);
  const melde = (ton: NonNullable<Meldung>["ton"], text: string, stellen?: number[][]) => setMeldung({ ton, text, n: ++zaehler.current, ...(stellen ? { stellen } : {}) });
  const spielt = fertig === null;

  const schritt = (geloest: boolean): StepLog => ({ checks: checks.current, hintOpened: offen > 0, solutionShown: !geloest, ...(offen ? { hintLevel: Math.min(3, offen) as 1 | 2 | 3 } : {}) });
  const [festeHoehe, setFesteHoehe] = useState<number | null>(null);
  const beende = (geloest: boolean) => {
    // Handy hoch: danach rollt alles unter dem Brett mit der Seite, das Brett bleibt dabei so hoch wie im Spiel
    setFesteHoehe(brettfeld.current?.offsetHeight ?? null);
    setFertig(geloest ? "geloest" : "angesehen");
    onResult(geloest ? "first" : "failed", { steps: [schritt(geloest)] } satisfies LueckenResultLog);
  };

  const ziehe = (neu: Stand, mit = false) => {
    if (!spielt || laeuft || gleicherStand(neu, stand)) return;
    if (!mit) setZurueck((liste) => [...liste, stand].slice(-ZUEGE));
    setStand(neu);
    // die Meldung gilt dem geprüften Versuch: beim Weiterbauen verschwindet sie
    setMeldung(null);
    setAblauf(null);
    setBest(bestwerte(raetsel, neu, best, false));
    bewegt.current = true;
    onTouched?.();
    onDraft?.([eingabe(neu)]);
  };
  // Zettel: ein Versuch, der kurz liegen bleibt oder geprüft wird, bekommt eine Zeile; derselbe zweimal hintereinander nur eine
  const bewegt = useRef(false);
  const notiere = (was: Stand) => {
    const zeile = zettelZeile(raetsel, was), hoechstens = raetsel.verlauf?.hoechstens ?? 0;
    if (zeile !== null) setZettel((liste) => (liste.at(-1) === zeile ? liste : [...liste, zeile].slice(-hoechstens)));
  };
  useEffect(() => {
    if (!raetsel.verlauf || raetsel.verlauf.erst || !spielt || !bewegt.current) return;
    const uhr = window.setTimeout(() => notiere(stand), ZETTELRUHE);
    return () => window.clearTimeout(uhr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stand, spielt]);
  const nimmZurueck = () => {
    const letzter = zurueck.at(-1);
    if (!letzter || laeuft) return;
    setZurueck(zurueck.slice(0, -1));
    setStand(letzter);
    setMeldung(null);
    setAblauf(null);
    onDraft?.([eingabe(letzter)]);
  };

  /** Antwort auf einen geprüften Versuch: sofort oder nach dem Ablauf */
  const antworte = ({ befund, stand: was }: { befund: Befund; stand: Stand }) => {
    wartet.current = null;
    setAblauf(mitAblauf(raetsel, befund) ? { n: ++zaehler.current, status: befund.status, dauer: raetsel.ablauf!.dauer, laeuft: false } : null);
    if (verdeckt) setZuletzt(was);
    setBest(bestwerte(raetsel, was, best));
    notiere(was);
    if (befund.status === "mehr") { melde("mehr", befund.meldung ?? "Das stimmt schon. Es geht noch mehr.", befund.stellen); return; }
    if (befund.status === "falsch") { melde("falsch", befund.meldung ?? "Das passt noch nicht.", befund.stellen); return; }
    melde("gut", "Das passt.");
    beende(true);
  };
  const jetztAntworten = useRef(() => {});
  jetztAntworten.current = () => { if (wartet.current) antworte(wartet.current); };
  useEffect(() => {
    if (!laeuft || !ablauf) return;
    const uhr = window.setTimeout(() => jetztAntworten.current(), Math.min(4, ablauf.dauer) * 1000);
    return () => window.clearTimeout(uhr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laeuft, ablauf?.n]);
  // mitten im Ablauf pausiert oder neu geladen: der Versuch ist schon gezählt, die Antwort kommt sofort
  useEffect(() => {
    if (geprueft.current || !alt?.laeuft || alt.fertig || !standPasst(brett, alt.stand)) return;
    geprueft.current = alt.stand;
    try { const befund = pruefeVersuch(raetsel, alt.stand); if (befund.status !== "offen") antworte({ befund, stand: alt.stand }); } catch { /* unprüfbar: neu prüfen lassen */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pruefe = () => {
    if (!spielt) return;
    // noch einmal „Prüfen“ überspringt den Ablauf; ein doppelter Tipp auf den Knopf zählt nicht
    if (laeuft) { if (performance.now() - beginn.current > 400) jetztAntworten.current(); return; }
    let befund;
    try { befund = pruefeVersuch(raetsel, stand); } catch { melde("info", "Dieses Rätsel lässt sich gerade nicht prüfen."); return; }
    if (befund.status === "offen") { melde("offen", befund.meldung ?? "Leg zuerst los."); return; }
    const neu = !geprueft.current || !gleicherStand(geprueft.current, stand);
    geprueft.current = stand;
    if (neu) {
      checks.current = [...checks.current, { inputs: [eingabe(stand)], status: [befund.status === "ok" ? "ok" : befund.status === "mehr" ? "remark" : "error"], at: new Date().toISOString() } satisfies CheckLog].slice(-PROTOKOLL);
      setVersuche((n) => n + 1);
    }
    setPruefung({ n: ++zaehler.current, status: befund.status });
    wartet.current = { befund, stand };
    if (!mitAblauf(raetsel, befund) || wenigerBewegung()) { antworte(wartet.current); return; }
    setMeldung(null);
    beginn.current = performance.now();
    setAblauf({ n: ++zaehler.current, status: befund.status, dauer: raetsel.ablauf!.dauer, laeuft: true });
    brettfeld.current?.scrollIntoView({ block: "nearest" });
  };
  const brettfeld = useRef<HTMLDivElement>(null), beginn = useRef(0);

  // Gelöst am Handy hoch: „Das passt.“ rückt bis ans Bild heran, dann rollt nur der Auftrag weg, bis Meldung und Schlusssatz zu sehen sind, und nie
  // weiter als bis zur Oberkante des Bretts. Ist das Brett höher als der Schirm (Zahlenmaschine), steht die Meldung stattdessen darüber.
  const [ende, setEnde] = useState<{ luecke: number; oben: boolean } | null>(null);
  useLayoutEffect(() => {
    const feld = brettfeld.current, rahmen = feld && rollt(feld);
    if (fertig !== "geloest" || !rahmen || !handyHoch()) return;
    const luecke = raetsel.weiterspielen ? 0 : leerUnten(feld);
    setEnde({ luecke, oben: feld.offsetHeight - luecke + 46 > rahmen.clientHeight });
  }, [fertig, raetsel]);
  useLayoutEffect(() => {
    const feld = brettfeld.current, rahmen = feld && rollt(feld);
    if (!ende || !rahmen) return;
    const sicht = rahmen.getBoundingClientRect(), ort = (q: string) => feld.parentElement!.querySelector(q)?.getBoundingClientRect(), unten = (q: string) => (ort(q)?.bottom ?? 0) - sicht.bottom + 8;
    const weit = ende.oben ? (ort(".knobel-oben")?.top ?? 0) - sicht.top - 4 : Math.min(Math.max(unten(".knobel-meldung"), unten(".knobel-ueberraschung")), feld.getBoundingClientRect().top - sicht.top - 4);
    if (Math.abs(weit) >= 1) rahmen.scrollBy({ top: weit, behavior: wenigerBewegung() ? "instant" : "smooth" });
  }, [ende]);

  const holeTipp = () => {
    if (offen >= tipps.length) { setFrage(true); return; }
    // der dritte Tipp passt zur Lösung, die dem Brett gerade am nächsten ist, und bleibt dann dabei
    if (offen === 2) setTippZu(naechsteLoesung(raetsel, stand));
    setOffen(offen + 1);
    setTipp(offen + 1);
    onTouched?.();
  };

  // Bereich unten: immer dieselbe Leiste
  useLayoutEffect(() => {
    host.setDock({
      status: (
        <div className="knobel-werkzeug">
          <button type="button" className="button ghost knobel-knopf" onClick={nimmZurueck} disabled={!spielt || laeuft || zurueck.length === 0} aria-label="Einen Zug zurück" data-keep-enter><Undo2 size={22} aria-hidden="true" /><span>Zurück</span></button>
          <button type="button" className="button ghost knobel-knopf" onClick={() => ziehe(leererStand(brett))} disabled={!spielt || laeuft || istLeer(brett, stand)} aria-label="Brett leeren" data-keep-enter><RotateCcw size={20} aria-hidden="true" /><span>Leeren</span></button>
        </div>
      ),
      ...(spielt ? { primary: { label: "Prüfen", onClick: pruefe, ...(laeuft ? { ariaDisabled: true } : {}) } } : {}),
      ariaLabel: "Rätsel",
    });
  });
  useLayoutEffect(() => () => host.setDock(null), [host]);

  // Eingabetaste prüft, solange kein Knopf im Brett gemeint ist
  const taste = useRef<(e: KeyboardEvent) => void>(() => {});
  taste.current = (e) => {
    if (host.overlay() || frage || document.querySelector("[role=dialog]")) return;
    if (e.key === "Escape") { host.requestQuit(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key === "z") { e.preventDefault(); nimmZurueck(); return; }
    if (e.key === "Enter" && spielt && !(e.target as HTMLElement | null)?.closest?.("button, a, [role=checkbox], [role=application]")) { e.preventDefault(); pruefe(); }
  };
  useEffect(() => {
    const hoere = (e: KeyboardEvent) => taste.current(e);
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, []);

  // Pause, „Aufhören?“, „Aufgabe melden“
  const tippText = (nr: number) => (nr === 3 ? raetsel.tippJeLoesung?.[raetsel.tippFolgt ? naechsteLoesung(raetsel, stand) : tippZu]?.tipp : undefined) ?? tipps[nr - 1];
  const jetzt = useRef({ stand, versuche, offen, fertig, meldung });
  jetzt.current = { stand, versuche, offen, fertig, meldung };
  useEffect(() => {
    const zustand: SpielZustand = { knobel: 1, stand, versuche, tipps: offen, checks: fertig ? [] : checks.current, fertig, ...(best.length ? { best } : {}), ...(zettel.length ? { zettel } : {}), ...(tippZu >= 0 ? { tippZu } : {}), ...(verdeckt && zuletzt ? { geprueft: zuletzt } : {}), ...(laeuft ? { laeuft: true as const } : {}) };
    onViewState?.(zustand, { step: 0, tries: Math.min(versuche, 200) }, versuche > 0 || offen > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versuche, offen, fertig, best, zettel, zuletzt, laeuft]);
  const begonnen = spielt && !istLeer(brett, stand);
  useEffect(() => { host.setBegun(begonnen); }, [host, begonnen]);
  useEffect(() => { if (fertig) onDraft?.(null); }, [fertig]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    host.setReportContext(() => {
      const s = jetzt.current;
      return {
        stepIdx: 0, inputs: [eingabe(s.stand)], mode: s.fertig === "geloest" ? "done" : s.fertig === "angesehen" ? "solution" : "edit", failed: s.fertig === "angesehen",
        remark: false, hintShown: s.offen > 0, whyShown: false, wayShown: s.fertig === "angesehen",
        steps: [{ checks: checks.current, hintOpened: s.offen > 0, solutionShown: s.fertig === "angesehen", ...(s.offen ? { hintLevel: Math.min(3, s.offen) } : {}) }],
      };
    });
    return () => host.setReportContext(null);
  }, [host]);
  const sichern = useRef(() => {});
  sichern.current = () => { if (begonnen) onDraft?.([eingabe(stand)]); };
  useEffect(() => beiSichern(() => sichern.current()), []);

  const loesungDa = fertig === "angesehen";
  const gezeigt = loesungDa && !zeigtEigenen ? raetsel.loesung : nachher ?? stand;
  const spieltNach = fertig === "geloest" && !!raetsel.weiterspielen;
  // der Satz nach dem Lösen folgt beim Weiterspielen jedem Versuch, der wieder eine Lösung ist
  const ueberraschung = fertig === "geloest" ? ueberraschungVon(raetsel, nachher && pruefeVersuch(raetsel, nachher).status === "ok" ? nachher : stand) : null;
  const davor = step.content.filter((node) => node.t !== "knobel");
  const alleTipps = offen >= tipps.length;
  // im Spiel zählt der zuletzt geprüfte Stand; gezeigte Lösung und Weiterspielen gelten sofort als geprüft
  const frei = loesungDa || !!nachher, geprueftGezeigt = frei ? gezeigt : zuletzt;
  const laufGezeigt = frei ? ENDBILD : fertig === "geloest" ? ablauf ?? ENDBILD : ablauf;
  const text = raetsel.formeln ? satzGesprochen(messText(raetsel, stand, geprueftGezeigt)) : messText(raetsel, stand, geprueftGezeigt);

  const gut = <><Check size={22} strokeWidth={3} aria-hidden="true" /><span>Das passt.{versuche > 1 ? ` Gelöst nach ${versuche} Versuchen.` : ""}</span></>;
  return (
    <div className={"knobel-spiel" + (fertig ? ` ${fertig}` : "") + (raetsel.formeln ? " mit-formeln" : "") + (laeuft ? " laeuft" : "")} data-art={brett.art} style={{ ...mindestMasse(brett, raetsel.verlauf?.hoechstens), ...(festeHoehe ? { "--brett-fest": `${festeHoehe}px` } : {}), ...(ende?.luecke ? { "--luecke": `${ende.luecke}px` } : {}) } as CSSProperties}>
      <section className="knobel-frage" aria-label="Rätsel">
        <p className="knobel-text"><RichText text={step.instruction} formulas /></p>
        {raetsel.regelzeile && <p className="knobel-regelzeile"><RichText text={raetsel.regelzeile} formulas /></p>}
        {davor.length > 0 && <div className="knobel-davor"><ContentView content={davor} /></div>}
        {ende?.oben && <p className="knobel-satz gut knobel-oben" role="status">{gut}</p>}
      </section>

      <div ref={brettfeld} className="knobel-brettfeld">
        <KnobelBrett brett={brett} stand={gezeigt} onStand={spielt ? ziehe : spieltNach ? setNachher : undefined} imSpiel fertig={!spielt} stellen={meldung?.stellen} pruefung={pruefung} geloest={!spielt} zettel={raetsel.verlauf ? { titel: raetsel.verlauf.titel, zeilen: zettel, hoechstens: raetsel.verlauf.hoechstens } : undefined} ablauf={laufGezeigt} geprueft={verdeckt ? geprueftGezeigt : undefined} formeln={raetsel.formeln} tipps={spielt ? offen : 0} />
        <span className="visually-hidden" aria-live="polite">{spielt ? text : ""}</span>
      </div>
      {laeuft && <button type="button" className="knobel-ueberspringen" aria-label="Überspringen" onClick={() => jetztAntworten.current()} />}

      <section className="knobel-seite" aria-label="Dein Versuch">
        <Messwerte raetsel={raetsel} stand={gezeigt} best={best} geprueft={verdeckt ? geprueftGezeigt : undefined} />
        <div className="knobel-meldung" role="status" aria-live="polite">
          {fertig === "geloest"
            ? ende?.oben ? null : <p key="gut" ref={handyHoch() ? undefined : zeigTipp} className="knobel-satz gut">{gut}</p>
            : loesungDa
              ? <p key="loesung" className="knobel-satz info"><Eye size={22} aria-hidden="true" /><span>{zeigtEigenen ? "Das ist dein letzter Versuch." : "Das ist eine Lösung."}</span></p>
              : laeuft ? <p key="laeuft" className="knobel-satz info"><span>Antippen überspringt.</span></p>
              : meldung && <p key={meldung.n} ref={zeigTipp} className={`knobel-satz ${meldung.ton}`}>{meldung.ton === "mehr" && <ChevronsUp size={24} strokeWidth={2.6} aria-hidden="true" />}<span><Satz text={meldung.text} formeln={raetsel.formeln} /></span></p>}
        </div>
        <div className="knobel-tipps">
          {spielt ? (
            <>
              <div className="knobel-tippleiste">
                <span className="knobel-tippwahl" role="group" aria-label="Tipps">
                  {tipps.map((_, i) => (i < offen
                    ? <button key={i} type="button" className={"knobel-tippnr" + (tipp === i + 1 ? " an" : "")} aria-pressed={tipp === i + 1} aria-label={`Tipp ${i + 1}`} onClick={() => setTipp(i + 1)} data-keep-enter>{i + 1}</button>
                    : null))}
                </span>
                <button type="button" className="button ghost knobel-knopf knobel-tippholen" onClick={holeTipp} data-keep-enter>
                  {alleTipps ? <><Eye size={20} aria-hidden="true" /><span>Lösung ansehen</span></> : <><Lightbulb size={20} aria-hidden="true" /><span>{offen === 0 ? "Tipp" : "Noch ein Tipp"}</span></>}
                </button>
              </div>
              <div className="knobel-tipptext" aria-live="polite">{tipp > 0 && <p key={tipp} ref={zeigTipptext}><RichText text={tippText(tipp)} formulas /></p>}</div>
            </>
          ) : fertig === "geloest" ? (
            <>
              {ueberraschung && <p key={ueberraschung} ref={nachher || handyHoch() ? undefined : zeigTipp} className="knobel-ueberraschung"><RichText text={ueberraschung} formulas /></p>}
              {spieltNach && <p className="knobel-weiter">Du kannst auf dem Brett weiter ausprobieren.</p>}
            </>
          ) : (
            <div className="knobel-weg" tabIndex={0} role="group" aria-label="So kommst du darauf">
              <button type="button" className="button ghost knobel-knopf" onClick={() => setZeigtEigenen(!zeigtEigenen)} data-keep-enter>{zeigtEigenen ? "Lösung zeigen" : "Meinen Versuch zeigen"}</button>
              <WorkedWay step={step} />
            </div>
          )}
        </div>
      </section>

      {frage && (
        <ConfirmDialog
          title="Lösung ansehen?" text="Dann ist dieses Rätsel zu Ende." confirmLabel="Lösung ansehen" cancelLabel="Weiter knobeln" safeDefault
          onCancel={() => setFrage(false)} onConfirm={() => { setFrage(false); setMeldung(null); beende(false); }}
        />
      )}
    </div>
  );
}
