// Laborplatz: Vollbild-Player für Versuche (Simulationen). Füllt immer den ganzen Bildschirm, die Seite scrollt nicht.
//   • quer (iPad quer, Computer): Hauptbereich (Bühne, darunter Anzeige) links, Bedienspalte rechts (Akkordeon, unten Antwort)
//   • hoch (iPad hoch, Handy hoch): Hauptbereich oben, darunter Bedienung als Reiter, Antwort ganz unten
//   • schublade (Handy quer, wenig Höhe): Hauptbereich über den ganzen Bildschirm, Bedienung fährt von rechts herein
// Alle Trennlinien lassen sich ziehen; das Gerät merkt sich die Stellungen. Fachneutral: was auf Bühne und in den Abschnitten steht, liefert die App.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronUp, EyeOff, Maximize, Minimize, PanelBottomClose, PanelBottomOpen, PanelRightClose, PanelRightOpen, SlidersHorizontal, X } from "lucide-react";
import { Akkordeon, type AkkordeonAbschnitt } from "./Akkordeon";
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
  /** schwebt oben links über dem Hauptbereich (z. B. „‹ Kurs“, Level) */
  navigation?: ReactNode;
  /** Abschnitte der Bedienspalte */
  abschnitte: AkkordeonAbschnitt[];
  /** Antwortbereich unten in der Bedienspalte (immer sichtbar) */
  antwort?: ReactNode;
  /** Abschnitt von außen einmal zuklappen (neue Nummer = zuklappen), z. B. die Aufgabe nach dem ersten Bedienen */
  schliessen?: { id: string; nr: number };
  /** Abschnitt von außen öffnen bzw. als Reiter wählen (z. B. „Messen“, wenn eine Ablesung wartet) */
  zeigen?: { id: string; nr: number };
  /** Hinweis für Handys im Hochformat (einmal, wegklickbar) */
  handyHinweis?: string;
  /** Die Bühne zeigt Navigation und Vollbild selbst (in ihrer Knopfleiste) */
  navigationAufBuehne?: boolean;
  /** Vorsilbe der gespeicherten Stellungen */
  schluessel?: string;
  /** Beschriftung der Bedienspalte für Bildschirmleser */
  seitenName?: string;
}

export function Laborplatz({ buehne, buehneVerborgen = false, anzeige, anzeigeName = "Anzeige", navigation, navigationAufBuehne = false, abschnitte, schliessen, zeigen, antwort, handyHinweis, schluessel = "labor", seitenName = "Bedienung" }: LaborplatzProps) {
  const form = useForm();
  const hoch = form === "hoch";
  const [seite, setSeite] = useTeilung(`${schluessel}.seite`, 0.64);
  // Handy hoch: der Bühne etwas weniger geben, damit Reiter und Antwort Platz haben
  // mit Anzeigen (Diagramme) unter der Bühne braucht der obere Bereich mehr Höhe, sonst bleiben Bühne oder Diagramm zu flach
  const obenStandard = typeof window !== "undefined" && window.innerWidth < 600 ? 0.42 : anzeige ? 0.62 : 0.5;
  const [oben, setOben] = useTeilung(`${schluessel}.oben${anzeige ? ".anzeige" : ""}`, obenStandard);
  const [antwortAnteil, setAntwort, antwortGezogen] = useTeilung(`${schluessel}.antwort`, 0.42);
  // im Hochformat bekommt die Bühne über den Anzeigen mehr Höhe (sonst bleibt sie zu flach)
  const [buehnenAnteil, setBuehne] = useTeilung(`${schluessel}.anzeige${hoch ? ".hoch2" : ""}`, hoch ? 0.54 : 0.56);
  const [seiteZu, setSeiteZu] = useMerker(`${schluessel}.seiteZu`, false);
  const [anzeigeZu, setAnzeigeZu] = useMerker(`${schluessel}.anzeigeZu`, false);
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

  const mitBuehne = !!buehne && !buehneVerborgen;
  const anzeigeTeil = anzeige && (
    mitBuehne
      ? (anzeigeZu
        ? <button type="button" className="labor-anzeige-zu" onClick={() => setAnzeigeZu(false)}><ChevronUp size={18} aria-hidden="true" /> {anzeigeName} einblenden</button>
        : <>
          <Teiler richtung="waagrecht" wert={buehnenAnteil} standard={hoch ? 0.54 : 0.56} min={0.25} max={0.85} onWert={setBuehne} name={`Höhe der Bühne über der ${anzeigeName}`} />
          <div className="labor-anzeige" style={{ flexGrow: 1 - buehnenAnteil }}>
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
    <div className="labor" ref={wurzel} data-form={form} data-seite={zeigeSeite ? "offen" : "zu"}>
      <div className="labor-haupt" style={zeigeSeite && form !== "schublade" ? { flexGrow: anteil } : undefined}>
        {buehne && <div className="labor-buehne" hidden={buehneVerborgen} style={anzeige && !anzeigeZu ? { flexGrow: buehnenAnteil } : undefined}>{buehne}</div>}
        {anzeigeTeil}
        {!(navigationAufBuehne && mitBuehne) && <div className="labor-nav">{navigation}<VollbildKnopf /></div>}
        {umschalter}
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
          <div className="labor-abschnitte" style={antwort && antwortGezogen ? { flexGrow: 1 - antwortAnteil } : undefined}>
            <Akkordeon abschnitte={abschnitte} art={hoch || form === "schublade" ? "reiter" : "akkordeon"} schliessen={schliessen} zeigen={zeigen} />
          </div>
          {antwort && (
            <>
              <Teiler richtung="waagrecht" vomEnde wert={antwortAnteil} standard={0.42} min={0.24} max={0.6} onWert={setAntwort} name="Höhe des Antwortbereichs" />
              {/* bis zum ersten Ziehen so hoch wie ihr Inhalt (höchstens die Hälfte), danach nach der Trennlinie */}
              <div className={"labor-antwort" + (antwortGezogen ? "" : " nach-inhalt")} style={antwortGezogen ? { flexGrow: antwortAnteil } : undefined}>{antwort}</div>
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
