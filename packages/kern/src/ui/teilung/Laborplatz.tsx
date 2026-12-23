// Laborplatz: Vollbild-Player für Versuche (Simulationen). Füllt immer den ganzen Bildschirm, die Seite scrollt nicht.
//   • quer (iPad quer, Computer): Hauptbereich (Bühne, darunter Anzeige) links, Bedienspalte rechts (Akkordeon, unten Antwort)
//   • hoch (iPad hoch, Handy hoch): drei Bänder: oben die Bühne, in der Mitte die Anzeige, unten die Bedienung (Einstellungen zuerst, ohne Reiter) mit der Antwort ganz unten.
//     Braucht das Level die Anzeige (anzeigeBraucht), sind es etwa 35 % / 35 % / 30 %; ohne Anzeige bekommt die Bühne den Platz.
//   • schublade (Handy quer, wenig Höhe): Hauptbereich über den ganzen Bildschirm, Bedienung fährt von rechts herein
// Alle Trennlinien lassen sich ziehen; das Gerät merkt sich die Stellungen. Fachneutral: was auf Bühne und in den Abschnitten steht, liefert die App.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronUp, EyeOff, Maximize, Minimize, PanelBottomClose, PanelBottomOpen, PanelRightClose, PanelRightOpen, SlidersHorizontal, X } from "lucide-react";
import { Akkordeon, type AkkordeonAbschnitt } from "./Akkordeon";
import { AufgabenKopf, type AufgabenKopfInhalt } from "./AufgabenKopf";
import { Teiler, useTeilung } from "./Teiler";
import "./teilung.css";
import "./laborplatz.css";

type Form = "quer" | "hoch" | "schublade";

const ABFRAGE_SCHUBLADE = "(orientation: landscape) and (max-height: 520px)";
const ABFRAGE_HOCH = "(max-aspect-ratio: 1/1), (max-width: 760px)";

function useForm(): Form {
  const lies = (): Form => {
    if (typeof window === "undefined" || !window.matchMedia) return "quer";
    if (window.matchMedia(ABFRAGE_SCHUBLADE).matches) return "schublade";
    return window.matchMedia(ABFRAGE_HOCH).matches ? "hoch" : "quer";
  };
  const [form, setForm] = useState<Form>(lies);
  useEffect(() => {
    if (!window.matchMedia) return;
    const a = window.matchMedia(ABFRAGE_SCHUBLADE), b = window.matchMedia(ABFRAGE_HOCH);
    const neu = () => setForm(lies());
    a.addEventListener("change", neu); b.addEventListener("change", neu);
    return () => { a.removeEventListener("change", neu); b.removeEventListener("change", neu); };
  }, []);
  return form;
}

function useMerker(schluessel: string, standard: boolean): [boolean, (v: boolean) => void] {
  const [wert, setWert] = useState(() => { try { const v = localStorage.getItem(schluessel); return v === null ? standard : v === "1"; } catch { return standard; } });
  return [wert, (v: boolean) => { setWert(v); try { localStorage.setItem(schluessel, v ? "1" : "0"); } catch { /* privates Fenster */ } }];
}

export interface LaborplatzProps {
  /** Bühne (füllt ihren Bereich ganz) */
  buehne?: ReactNode;
  /** Bühne gerade nicht zeigen, aber eingehängt lassen (z. B. 3D-Szene, die weiterlaufen soll) */
  buehneVerborgen?: boolean;
  /** Anzeige unter der Bühne (Diagramm, Messgerät); ohne Bühne füllt sie den Hauptbereich */
  anzeige?: ReactNode;
  /** Name der Anzeige für den Knopf zum Ein- und Ausblenden */
  anzeigeName?: string;
  /** Das Level braucht die Anzeige zum Lösen (Diagramm ablesen): Auf Tablets teilen sich Bühne und Anzeige die Höhe etwa je zur Hälfte (Startwert, das Kind kann ziehen).
   *  false: Das Level braucht keine Anzeige, sie startet eingeklappt und die Bühne bekommt den Platz. Ohne Angabe: wie bisher. */
  anzeigeBraucht?: boolean;
  /** schwebt oben links über dem Hauptbereich (z. B. „‹ Kurs“, Level) */
  navigation?: ReactNode;
  /** Kompakter Aufgaben-Kopf, immer sichtbar: quer oben in der Bedienspalte, hoch direkt über dem Antwortbereich. Der volle Text klappt auf; „schliessen“ klappt ihn einmal zu. */
  kopf?: AufgabenKopfInhalt;
  /** Anzeige ist klein (nur Text, kein Diagramm): Sie bekommt nur ihre Höhe, die Bühne den Rest */
  anzeigeKlein?: boolean;
  /** Abschnitte der Bedienspalte */
  abschnitte: AkkordeonAbschnitt[];
  /** Antwortbereich unten in der Bedienspalte (immer sichtbar) */
  antwort?: ReactNode;
  /** Abschnitt von außen einmal zuklappen (neue Nummer = zuklappen), z. B. die Aufgabe nach dem ersten Bedienen */
  schliessen?: { id: string; nr: number };
  /** Abschnitt von außen öffnen bzw. als Reiter wählen (z. B. „Messen“, wenn eine Ablesung wartet) */
  zeigen?: { id: string; nr: number };
  /** Erst lesen und wählen (Vorhersage, Messplan): Aufgabe, Antwortbereich und Abschnitte stehen untereinander in EINER scrollenden Spalte, `antwortFuss` darunter fest.
   *  Im Hochformat bekommt die Bedienung mehr Höhe */
  einSpalte?: boolean;
  /** feste Zeile unter der Spalte (z. B. „Plan prüfen“); sie verdeckt nichts */
  antwortFuss?: ReactNode;
  /** Schwebt unten rechts über dem Hauptbereich (z. B. „Messwert übernehmen“ ohne Bühne) */
  schwebend?: ReactNode;
  /** Hinweis für Handys im Hochformat (einmal, wegklickbar) */
  handyHinweis?: string;
  /** Die Bühne zeigt Navigation und Vollbild selbst (in ihrer Knopfleiste) */
  navigationAufBuehne?: boolean;
  /** Vorsilbe der gespeicherten Stellungen */
  schluessel?: string;
  /** Beschriftung der Bedienspalte für Bildschirmleser */
  seitenName?: string;
}

export function Laborplatz({ buehne, buehneVerborgen = false, anzeige, anzeigeName = "Anzeige", anzeigeBraucht, anzeigeKlein = false, navigation, navigationAufBuehne = false, kopf, abschnitte, schliessen, zeigen, antwort, einSpalte = false, antwortFuss, schwebend, handyHinweis, schluessel = "labor", seitenName = "Bedienung" }: LaborplatzProps) {
  const form = useForm();
  const hoch = form === "hoch";
  const [seite, setSeite] = useTeilung(`${schluessel}.seite`, 0.64);
  // Startwerte der Teiler. Hochformat (drei Bänder): Braucht das Level die Anzeige, oben 68 % (Bühne 50 % davon = 34 %, Anzeige 34 %), unten 32 % für Regler und Antwort;
  // ohne Anzeige bekommt die Bühne den Platz. Handy: etwas mehr für die Bedienung. Das Kind kann ziehen, der gezogene Wert bleibt (Schlüssel je Fall).
  const handy = typeof window !== "undefined" && window.innerWidth < 600;
  const tablet = typeof window !== "undefined" && (window.innerWidth < 1300 || (!!window.matchMedia && window.matchMedia("(pointer: coarse)").matches));
  const touch = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const braucht = !!anzeige && anzeigeBraucht === true;
  // Hochformat mit Anzeige: Bühne etwa 30 %, Anzeige etwa 35 %, der Rest für Aufgabe, Regler und Prüfen (Handy: die Bühne mindestens 240 px)
  // ohne Bühne (die Anzeige ist die ganze Fläche): oben weniger, damit die Regler Platz haben
  // Tablet hoch: Regler, Tabelle und Aufgabe brauchen Platz, die Anzeige (Lupe) darf kleiner sein
  const obenNormal = braucht ? (handy ? 0.6 : tablet ? 0.57 : 0.6) : handy ? (anzeigeKlein ? 0.42 : anzeige ? 0.5 : 0.52) : anzeige ? (tablet ? 0.54 : 0.62) : tablet ? 0.6 : 0.68;
  // Vorhersage und Messplan (einSpalte): Aufgabe und Antworten brauchen Höhe, darum weniger für den Hauptbereich
  const obenStandard = einSpalte ? Math.min(obenNormal, handy ? 0.42 : 0.46) : obenNormal;
  const [oben, setOben] = useTeilung(`${schluessel}.oben${anzeige ? ".anzeige" : ""}${braucht ? ".braucht" : ""}${braucht && !(buehne && !buehneVerborgen) ? ".allein" : ""}${einSpalte ? ".vorh" : ""}`, obenStandard);
  const [antwortAnteil, setAntwort, antwortGezogen] = useTeilung(`${schluessel}.antwort`, 0.42);
  // Bühne über der Anzeige: Braucht das Level die Anzeige und ist es ein Tablet, etwa 50/50
  const buehnenStandard = braucht ? (hoch ? (handy ? 0.42 : 0.55) : tablet ? 0.5 : 0.56) : hoch ? 0.54 : 0.56;
  const [buehnenAnteil, setBuehne, buehnenGezogen] = useTeilung(`${schluessel}.anzeige${hoch ? ".hoch2" : ""}${braucht ? ".braucht" : ""}`, buehnenStandard);
  const [seiteZu, setSeiteZu] = useMerker(`${schluessel}.seiteZu`, false);
  const [anzeigeZu, setAnzeigeZu] = useMerker(`${schluessel}.anzeigeZu`, anzeigeBraucht === false);
  // Handy: Eine kleine Anzeige (nur Text), die das Level nicht braucht, startet eingeklappt (mehr Platz für Regler); ein Tipp darauf zeigt sie
  const [kleinZu, setKleinZu] = useState(true);
  const [hinweisWeg, setHinweisWeg] = useMerker(`${schluessel}.handyHinweisWeg`, false);
  const [schublade, setSchublade] = useState(false);
  const wurzel = useRef<HTMLDivElement>(null);
  const [breite, setBreite] = useState(0);
  useEffect(() => {
    const el = wurzel.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setBreite(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Die Seite darunter scrollt nicht, solange der Laborplatz offen ist
  useEffect(() => {
    document.documentElement.classList.add("labor-offen");
    return () => document.documentElement.classList.remove("labor-offen");
  }, []);

  // Die Bedienspalte wird höchstens 560 px breit: Der Teiler lässt sich nicht weiter ziehen, als die Spalte füllen kann
  const minQuer = breite > 0 ? Math.min(0.78, Math.max(0.4, 1 - 560 / breite)) : 0.4;
  const anteilQuer = Math.max(minQuer, seite);

  const anteil = hoch ? oben : anteilQuer;
  const setAnteil = hoch ? setOben : setSeite;
  const zeigeSeite = form === "schublade" ? schublade : !seiteZu;

  // Hochformat: ohne Reiter, die Einstellungen stehen vorn, Abschnitte mit „hochZu“ beginnen zu (ihre Vorschau bleibt sichtbar)
  // Auf Touch-Geräten (und auf kleinen Fenstern, wenn das Level die Anzeige braucht) steht „vorn“ auch im Querformat zuerst: Die Regler sollen ohne Blättern erreichbar sein, die Aufgabe folgt
  const vorn = hoch || touch || (braucht && tablet);
  const abschnitteFuerForm = vorn
    ? [...abschnitte.filter((a) => a.hochVorn), ...abschnitte.filter((a) => !a.hochVorn)].map((a) => (hoch && a.hochZu ? { ...a, offen: false } : a))
    : abschnitte;
  const mitBuehne = !!buehne && !buehneVerborgen;
  const anzeigeZuWirksam = anzeigeZu || (anzeigeKlein && handy && !braucht && kleinZu);
  // Kleine Anzeige (nur Text): bis zum ersten Ziehen so hoch wie ihr Inhalt, die Bühne bekommt den Rest
  const anzeigeNachInhalt = anzeigeKlein && !braucht && !buehnenGezogen;
  const anzeigeTeil = anzeige && (
    mitBuehne
      ? (anzeigeZuWirksam
        ? <button type="button" className="labor-anzeige-zu" onClick={() => { setAnzeigeZu(false); setKleinZu(false); }}><ChevronUp size={18} aria-hidden="true" /> {anzeigeName} einblenden</button>
        : <>
          <Teiler richtung="waagrecht" wert={buehnenAnteil} standard={buehnenStandard} min={0.25} max={0.85} onWert={setBuehne} name={`Höhe der Bühne über der ${anzeigeName}`} />
          <div className={"labor-anzeige" + (anzeigeNachInhalt ? " nach-inhalt" : "")} style={anzeigeNachInhalt ? undefined : { flexGrow: 1 - buehnenAnteil }}>
            <button type="button" className="labor-anzeige-weg" onClick={() => setAnzeigeZu(true)} aria-label={`${anzeigeName} ausblenden`} title={`${anzeigeName} ausblenden`}><EyeOff size={18} aria-hidden="true" /></button>
            {anzeige}
          </div>
        </>)
      : <div className="labor-anzeige allein">{anzeige}</div>
  );

  // Knopf oben rechts auf dem Hauptbereich (wie die anderen runden Knöpfe der Bühne): Bedienspalte aus- und einblenden
  const umschalter = form !== "schublade" && (
    <button
      type="button" className={"labor-einklappen" + (seiteZu ? " zu" : "")}
      aria-label={seiteZu ? `${seitenName} zeigen` : `${seitenName} ausblenden`}
      title={seiteZu ? `${seitenName} zeigen` : `${seitenName} ausblenden`}
      aria-expanded={!seiteZu}
      onClick={() => setSeiteZu(!seiteZu)}
    >
      {hoch ? (seiteZu ? <PanelBottomOpen size={20} aria-hidden="true" /> : <PanelBottomClose size={20} aria-hidden="true" />) : (seiteZu ? <PanelRightOpen size={20} aria-hidden="true" /> : <PanelRightClose size={20} aria-hidden="true" />)}
    </button>
  );

  return (
    <div className="labor" ref={wurzel} data-form={form} data-seite={zeigeSeite ? "offen" : "zu"} data-vorn={vorn ? "" : undefined} data-braucht={braucht && !einSpalte ? "" : undefined}>
      <div className="labor-haupt" style={zeigeSeite && form !== "schublade" ? { flexGrow: anteil } : undefined}>
        {buehne && <div className="labor-buehne" hidden={buehneVerborgen} style={anzeige && !anzeigeZuWirksam && !anzeigeNachInhalt ? { flexGrow: buehnenAnteil } : undefined}>{buehne}</div>}
        {anzeigeTeil}
        {!(navigationAufBuehne && mitBuehne) && <div className="labor-nav">{navigation}<VollbildKnopf /></div>}
        {umschalter}
        {schwebend && <div className="labor-schwebend">{schwebend}</div>}
        {form === "schublade" && !schublade && (
          <button type="button" className="labor-schublade-auf" onClick={() => setSchublade(true)}><SlidersHorizontal size={18} aria-hidden="true" /> {seitenName}</button>
        )}
      </div>
      {form !== "schublade" && (zeigeSeite
        ? <div className={"labor-trenner " + (hoch ? "waagrecht" : "senkrecht")}><Teiler richtung={hoch ? "waagrecht" : "senkrecht"} wert={anteil} standard={hoch ? obenStandard : Math.max(minQuer, 0.64)} min={hoch ? 0.25 : minQuer} max={hoch ? 0.75 : Math.max(0.78, minQuer)} onWert={setAnteil} bezug=".labor" name={hoch ? "Höhe der Bühne" : "Breite der Bühne"} /></div>
        : null)}
      {(
        <aside className="labor-seite" aria-label={seitenName} hidden={!zeigeSeite} style={form !== "schublade" ? { flexGrow: 1 - anteil } : undefined}>
          {form === "schublade" && (
            <div className="labor-schublade-kopf">
              <span>{seitenName}</span>
              <button type="button" className="labor-schublade-zu" onClick={() => setSchublade(false)} aria-label={`${seitenName} schließen`}><X size={20} aria-hidden="true" /></button>
            </div>
          )}
          {handyHinweis && !hinweisWeg && (
            <p className="labor-hinweis" role="note">
              <span>{handyHinweis}</span>
              <button type="button" onClick={() => setHinweisWeg(true)} aria-label="Hinweis schließen"><X size={18} aria-hidden="true" /></button>
            </p>
          )}
          {einSpalte ? (
            <>
              <div className="labor-spalte">
                {kopf && <AufgabenKopf kopf={kopf} startOffen fest />}
                {antwort && <div className="labor-spalte-antwort">{antwort}</div>}
                <Akkordeon key="spalte" abschnitte={abschnitteFuerForm} />
              </div>
              {antwortFuss && <div className="labor-fuss">{antwortFuss}</div>}
            </>
          ) : (
            <>
              {kopf && !hoch && <AufgabenKopf kopf={kopf} startOffen schliessenNr={schliessen?.nr} />}
              <div className="labor-abschnitte" style={antwort && antwortGezogen ? { flexGrow: 1 - antwortAnteil } : undefined}>
                <Akkordeon key={form === "schublade" ? "reiter" : hoch ? "hoch" : "quer"} abschnitte={abschnitteFuerForm} art={form === "schublade" ? "reiter" : "akkordeon"} schliessen={kopf ? undefined : schliessen} zeigen={zeigen} />
              </div>
              {kopf && hoch && <AufgabenKopf kopf={kopf} startOffen={!handy} schliessenNr={schliessen?.nr} />}
              {antwort && (
                <>
                  <Teiler richtung="waagrecht" vomEnde wert={antwortAnteil} standard={0.42} min={0.24} max={0.6} onWert={setAntwort} name="Höhe des Antwortbereichs" />
                  {/* bis zum ersten Ziehen so hoch wie ihr Inhalt (höchstens die Hälfte), danach nach der Trennlinie */}
                  <div className={"labor-antwort" + (antwortGezogen ? "" : " nach-inhalt")} style={antwortGezogen ? { flexGrow: antwortAnteil } : undefined}>{antwort}</div>
                </>
              )}
              {antwortFuss && <div className="labor-fuss">{antwortFuss}</div>}
            </>
          )}
        </aside>
      )}
    </div>
  );
}

/** Vollbild (iPad, Computer): nur, wo das Gerät es kann (iPhone nicht); eine Ablehnung bleibt folgenlos */
export function VollbildKnopf() {
  const kann = typeof document !== "undefined" && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen;
  const [voll, setVoll] = useState(() => typeof document !== "undefined" && !!document.fullscreenElement);
  useEffect(() => {
    const neu = () => setVoll(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", neu);
    return () => document.removeEventListener("fullscreenchange", neu);
  }, []);
  if (!kann) return null;
  return (
    <button
      type="button" className="labor-chip labor-vollbild" aria-pressed={voll} aria-label={voll ? "Vollbild beenden" : "Vollbild"} title={voll ? "Vollbild beenden" : "Vollbild"}
      onClick={() => { (voll ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }}
    >{voll ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}</button>
  );
}
