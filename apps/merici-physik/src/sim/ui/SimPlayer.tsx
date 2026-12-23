// Simulation als Ganzes: Bühne (3D), Ansichten, Realansicht/Schema, Statuszeile, Regler-Leiste, Spulendaten, Messtabelle mit Auswertung.
// Der Zustand ist ein serialisierbares Objekt (SimZustand); wer den Player einbindet, kann ihn über onZustand lesen (Level, Prüfung).
// Diese Datei wird mit three.js zusammen erst bei Bedarf geladen (lazy in ui/content/sim.tsx und SimSeite).
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Eye, EyeOff, Info, Minus, Plus, RotateCcw, Tag } from "lucide-react";
import { RichText } from "../../ui/content/richText";
import { simDef } from "../registry";
import { ablesungEintragen, leereTabelle, nurAufbau, uebernehmen } from "../kern/messtabelle";
import { Uhr } from "../kern/uhr";
import type { Messtabelle, SimZustand, Zeile } from "../kern/typen";
import { MessTabelle } from "./MessTabelle";
import { PANELE } from "./panelTyp";
import { Aufklapp } from "./Aufklapp";
import { ReglerLeiste } from "./ReglerLeiste";
import { schilderAn, setzeSchilderAn } from "./schilder";
import { BuehnenPlatzKontext, type BuehnenPlaetze } from "./buehnenSlot";
import { VorhersageKontext } from "./vorhersage";
import { NUR_EINE_DARSTELLUNG, SZENEN, type Modus, type SzeneHandle } from "./szenentyp";
import { Laborplatz, VollbildKnopf } from "@schule/kern/src/ui/teilung/Laborplatz";
import type { AkkordeonAbschnitt } from "@schule/kern/src/ui/teilung/Akkordeon";
import type { AufgabenKopfInhalt } from "@schule/kern/src/ui/teilung/AufgabenKopf";
import { KurvenFuellt } from "./Kurvenbild";
import "./sim.css";

/** Laborplatz (Vollbild): was der Einbettende beisteuert. Ohne `labor` zeigt der Player den alten Aufbau (Übungen). */
export interface SimLabor {
  /** schwebt oben links über der Bühne („‹ Kurs“, „Level 3 von 8“) */
  navigation?: ReactNode;
  /** Aufgaben-Kopf der Bedienspalte: kompakt und immer sichtbar (Titel einzeilig, die Frage zum Nachdenken), der volle Text klappt auf */
  aufgabe?: AufgabenKopfInhalt;
  /** Antwortbereich unten in der Bedienspalte */
  antwort?: ReactNode;
  /** weitere Abschnitte am Ende (Entwicklerseite) */
  weitere?: AkkordeonAbschnitt[];
  /** Vor dem Versuch (Vorhersage, Messplan): Aufgabe und Fragen in einer scrollenden Spalte */
  einSpalte?: boolean;
  /** feste Zeile darunter (Knopf) */
  antwortFuss?: ReactNode;
}

export interface SimPlayerProps {
  simId: string;
  /** Startzustand (nur die genannten Größen, Rest aus dem Standard der Simulation) */
  start?: Partial<SimZustand>;
  /** Regler, die das Kind nicht ändern kann (Ids) */
  gesperrt?: readonly string[];
  modus?: Modus;
  ansicht?: string;
  /** Messtabelle zeigen */
  tabelle?: boolean;
  /** Auswertung (Diagramm, Ausgleichsgerade, Ergebnis) unter der Tabelle */
  auswertung?: boolean;
  /** Auswertungen (Ids aus SimDef.auswertungen), die angeboten werden; ohne Angabe alle */
  auswertungen?: readonly string[];
  /** Fehlerquellen zuschaltbar */
  fehlerquellen?: boolean;
  /** Auswertungsfläche unter der Bühne (Schirmbild, Zeiger, Schema), falls die Simulation eine hat (Standard ja) */
  panel?: boolean;
  /** Infokasten des Versuchs (SimDef.erklaerung) nicht zeigen (LevelSetup.ohneErklaerung) */
  ohneErklaerung?: boolean;
  /** Gerätedaten (bei Fadenstrahlrohr: Spulendaten mit Formel) zum Aufklappen */
  spulendaten?: boolean;
  /** Mindestzahl der Messungen, die das Level verlangt (Hinweis in der Auswertung) */
  mindestMessungen?: number;
  /** Auswertung ohne fertiges Ergebnis (nur Steigung und Achsenabschnitt) */
  ergebnisVerbergen?: boolean;
  /** Auswertung ohne Steigungszeile (die Steigung wäre schon das Ergebnis) */
  steigungVerbergen?: boolean;
  onZustand?: (z: SimZustand) => void;
  /** Messtabelle zu Beginn (gesicherter Entwurf eines Levels) */
  startTabelle?: Messtabelle;
  /** Messtabelle des Kindes (für Kurs-Ziele „messreihe“): Zeilen des aktuellen Aufbaus, dazu alle Zeilen (auch ausgeblendete) */
  onTabelle?: (t: Messtabelle, alle: Messtabelle) => void;
  /** Fehlersuche: Statuszeile und Messmeldungen nennen die Ursache nicht (das Kind soll sie finden) */
  fehlersuche?: boolean;
  /** Vorhersage bzw. Messplan ist festgelegt, jetzt wird bedient: Aufgabentext zuklappen und das freie Bedienelement ins Bild holen */
  freigegeben?: boolean;
  /** als Laborplatz über den ganzen Bildschirm (Kurs-Level, Entwicklerseite) */
  labor?: SimLabor;
  /** Laborplatz: Ids der Karten der Anzeige, die beim Start an sind (die übrigen starten aus, bleiben per Chip einschaltbar). Gesetzt = das Level braucht die Anzeige; leer = braucht keine (die Anzeige startet eingeklappt). */
  anzeigen?: readonly string[];
  /** Laborplatz: Kennung des Levels; bei `anzeigen` merkt sich das Gerät die Wahl der Karten je Level, nicht je Simulation */
  levelId?: string;
  /** Laborplatz: Die Vorhersage ist noch nicht festgelegt. Einstellungen sind zugeklappt, die Anzeige zeigt nur die Karten aus `anzeigen` und nichts, was die Antwort verrät (siehe vorhersage.tsx). */
  vorhersage?: boolean;
}

/** Laborplatz quer (Bühne links, Bedienspalte rechts): Gegenstück zu den Abfragen „hoch“ und „schublade“ im Laborplatz */
const ABFRAGE_QUER = "(min-aspect-ratio: 1001/1000) and (min-width: 761px) and (min-height: 521px)";

function useQuerformat(): boolean {
  const [quer, setQuer] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(ABFRAGE_QUER).matches);
  useEffect(() => {
    const m = window.matchMedia?.(ABFRAGE_QUER);
    if (!m) return;
    const neu = () => setQuer(m.matches);
    m.addEventListener("change", neu);
    return () => m.removeEventListener("change", neu);
  }, []);
  return quer;
}

/** Sichtbare Knöpfe zum Drehen und Zoomen (Touch): geben der Bühne dieselben Tasten wie die Tastatur, gedrückt halten wiederholt */
function KameraKnoepfe({ host }: { host: RefObject<HTMLDivElement | null> }) {
  const timer = useRef(0);
  const sende = (key: string) => host.current?.querySelector("canvas")?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  const stop = () => { window.clearInterval(timer.current); timer.current = 0; };
  useEffect(() => stop, []);
  const knopf = (key: string, name: string, icon: ReactNode) => (
    <button
      type="button" className="sim-kamera-knopf" aria-label={name} title={name}
      onPointerDown={(e) => { e.preventDefault(); sende(key); stop(); timer.current = window.setInterval(() => sende(key), 90); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sende(key); } }}
    >{icon}</button>
  );
  return (
    <div className="sim-kamera" role="group" aria-label="Ansicht drehen und zoomen">
      {knopf("ArrowLeft", "Nach links drehen", <ArrowLeft size={22} aria-hidden="true" />)}
      {knopf("ArrowRight", "Nach rechts drehen", <ArrowRight size={22} aria-hidden="true" />)}
      {knopf("ArrowUp", "Nach oben kippen", <ArrowUp size={22} aria-hidden="true" />)}
      {knopf("ArrowDown", "Nach unten kippen", <ArrowDown size={22} aria-hidden="true" />)}
      {knopf("+", "Hineinzoomen", <Plus size={22} aria-hidden="true" />)}
      {knopf("-", "Herauszoomen", <Minus size={22} aria-hidden="true" />)}
    </div>
  );
}

/** Meldung und Statuszeile wechseln zwischen zwei, drei und mehr Zeilen: Die Höhe wächst nur (nie zurück), damit Knopf und Regler darunter nicht springen. */
function useNurWachsen(ref: RefObject<HTMLElement | null>, text: string) {
  const hoehe = useRef(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const h = Math.ceil(el.getBoundingClientRect().height);
    if (h > hoehe.current) { hoehe.current = h; el.style.minHeight = `${h}px`; }
  }, [ref, text]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > hoehe.current) { hoehe.current = h; el.style.minHeight = `${h}px`; }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
}

/** Ist gerade ein Finger oder die Maus auf dem Bildschirm? (für das Zuklappen der Aufgabe nach dem ersten Bedienen) */
let zeigerUnten = false;
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", () => { zeigerUnten = true; }, true);
  window.addEventListener("pointerup", () => { zeigerUnten = false; }, true);
  window.addEventListener("pointercancel", () => { zeigerUnten = false; }, true);
}

/** Pro Simulation ein eigener Player: Wechselt simId (z. B. über die Adresse), beginnt alles neu. Sonst bliebe der Zustand der vorigen Simulation stehen (NaN in Reglern und Tabelle). */
export function SimPlayer(props: SimPlayerProps) {
  return <SimPlayerInnen key={props.simId} {...props} />;
}

function SimPlayerInnen(props: SimPlayerProps) {
  const def = simDef(props.simId)!;
  const gesperrt = props.gesperrt ?? [];
  const [z, setZ] = useState<SimZustand>(() => def.normalisiere({ ...def.start, ...props.start }));
  const [tab, setTab] = useState<Messtabelle>(() => props.startTabelle ?? leereTabelle());
  const [meldung, setMeldung] = useState("");
  /** gewählte Auswertung: steht hier, weil Tabelle und Bedienspalte beim Drehen des Geräts neu aufgebaut werden */
  const [auswertungWahl, setAuswertungWahl] = useState<string>();
  const meldungSeit = useRef(0);
  const [modus, setModus] = useState<Modus>(props.modus ?? "real");
  /** Darstellung, die das Kind gewählt hat (in der Ansicht „Draufsicht“ ist es immer das Schema, danach gilt wieder die Wahl) */
  const modusWahl = useRef<Modus>(props.modus ?? "real");
  const [ansicht, setAnsicht] = useState(props.ansicht ?? def.ansichten[0]!.id);
  const [bewegt, setBewegt] = useState(false);
  /** Schilder in der 3D-Szene (gilt für alle Simulationen, die Bühne liest die Wahl bei jedem Bild) */
  const [schilder, setSchilder] = useState(schilderAn);
  /** Kamera-Knöpfe: je Versuch oder Zustand eigene möglich (SimDef.ansichtenFuer) */
  const ansichten = def.ansichtenFuer?.(z) ?? def.ansichten;
  const hatSzene = !!SZENEN[props.simId];
  const [lade, setLade] = useState<"laedt" | "bereit" | "fehler" | "verloren">(hatSzene ? "laedt" : "bereit");
  /** Zähler: jeder Wert baut die Szene neu auf (Knopf „3D-Ansicht neu starten“ und der eine automatische Versuch), Regler und Tabelle bleiben */
  const [aufbau, setAufbau] = useState(0);
  /** Der eine automatische Neuaufbau nach Kontextverlust ist verbraucht (wird nach 20 s ruhigem Lauf wieder frei) */
  const autoVersucht = useRef(false);
  const uhr = useMemo(() => new Uhr(), []);
  const host = useRef<HTMLDivElement>(null);
  const szene = useRef<SzeneHandle | null>(null);
  const anfang = useRef({ z, modus, ansicht });
  const zVorher = useRef(z);
  const aenderRef = useRef<(id: string, wert: number | boolean) => void>(() => {});
  const onZustand = useRef(props.onZustand);
  onZustand.current = props.onZustand;
  const onTabelle = useRef(props.onTabelle);
  onTabelle.current = props.onTabelle;

  // Szene laden (three.js erst jetzt) und aufbauen. Die alte Szene wird im Aufräumen immer zuerst entsorgt, bevor die neue entsteht.
  useEffect(() => {
    let tot = false;
    let handle: SzeneHandle | null = null;
    let wiederholen = 0;
    let ruhe = 0;
    const el = host.current;
    const laden = SZENEN[props.simId];
    if (!laden) { setLade("bereit"); return; }
    setLade("laedt");
    if (!el) { setLade("fehler"); return; }
    laden().then((mod) => {
      if (tot || !host.current) return;
      try {
        handle = mod.baueSzene(host.current, {
          label: `${def.titel}: dreh- und zoombare 3D-Ansicht. Pfeiltasten drehen, Plus und Minus zoomen, Null setzt die Ansicht zurück.`,
          zustand: anfang.current.z, uhr, modus: anfang.current.modus, ansicht: anfang.current.ansicht,
          onBewegt: (b) => setBewegt(b),
          onVerloren: (verloren = true) => {
            if (tot) return;
            window.clearTimeout(wiederholen);
            if (!verloren) { setLade("bereit"); return; }
            if (autoVersucht.current) { setLade("verloren"); return; }
            // erst nach etwa 1,5 s neu aufbauen, bevor die Meldung erscheint (oft kommt der Kontext von selbst zurück: dann entfällt der Neuaufbau)
            setLade("laedt");
            wiederholen = window.setTimeout(() => { autoVersucht.current = true; setAufbau((n) => n + 1); }, 1500);
          },
          onAendern: (id, wert) => aenderRef.current(id, wert),
        });
        szene.current = handle;
        setLade("bereit");
        // nach 20 s ohne Verlust darf der automatische Versuch wieder greifen
        ruhe = window.setTimeout(() => { autoVersucht.current = false; }, 20000);
      } catch {
        // halbfertige Bühne (Szene scheiterte nach dem Aufbau der Bühne) sicher entsorgen, sonst bliebe ihr Grafikkontext offen
        void import("./buehne").then((b) => b.entsorgeBuehne(el)).catch(() => {});
        // nach einem Neuaufbau (Kontext gerade verloren) ist ein neuer Versuch per Knopf sinnvoll, sonst kann das Gerät es wirklich nicht
        setLade(aufbau > 0 ? "verloren" : "fehler");
      }
    }).catch(() => { if (!tot) setLade("fehler"); });
    return () => {
      tot = true; window.clearTimeout(wiederholen); window.clearTimeout(ruhe);
      try { handle?.dispose(); } catch { /* Kontext war schon weg */ }
      szene.current = null;
    };
  }, [props.simId, def.titel, uhr, aufbau]);

  const kennLetzte = useRef("");
  const zAktuell = useRef(z);
  zAktuell.current = z;
  useEffect(() => { szene.current?.setZustand(z); onZustand.current?.(z); try { kennLetzte.current = JSON.stringify(def.kennzahlen(z)); } catch { kennLetzte.current = ""; } }, [z, lade, def]);
  // Kennzahlen, die nicht nur vom Zustand abhängen (Treffer auf dem Schirm): Ändern sie sich von allein, bekommt sie, wer den Zustand prüft
  // (Level-Ziele), erneut gemeldet (höchstens alle 200 ms). Die Meldung unter „Messwert übernehmen“ bleibt dabei
  // mindestens 5 s stehen (lesbar), danach verschwindet sie, weil sie zu den neuen Treffern nicht mehr passt
  useEffect(() => {
    let warte = 0;
    const melde = () => { warte = 0; onZustand.current?.({ ...zAktuell.current }); };
    const aus = uhr.abonnieren(() => {
      let k = "";
      try { k = JSON.stringify(def.kennzahlen(zAktuell.current)); } catch { return; }
      if (k === kennLetzte.current) return;
      kennLetzte.current = k;
      if (Date.now() - meldungSeit.current > 5000) setMeldung("");
      if (!warte) warte = window.setTimeout(melde, 200);
    });
    return () => { aus(); window.clearTimeout(warte); };
  }, [def, uhr]);
  // Der Neuaufbau startet mit dem aktuellen Zustand (Regler, Modus, Ansicht), nicht mit dem Start der Aufgabe
  anfang.current = { z, modus, ansicht };

  // Uhr: Zeitverlauf aus dem Zustand, Neustart bei bestimmten Reglern
  useEffect(() => {
    const zd = def.zeit;
    if (!zd) return;
    uhr.ds = zd.ds(z); uhr.tempo = zd.tempo(z); uhr.dauer = zd.dauer(z); uhr.schleife = zd.schleife(z);
    if (zd.neustartBei.some((id) => zVorher.current[id] !== z[id])) { uhr.fertig = false; uhr.zuruecksetzen(); }
    else if (uhr.fertig && uhr.t < uhr.dauer) uhr.fertig = false;
    zVorher.current = z;
    uhr.aendere();
  }, [z, def, uhr]);
  useEffect(() => {
    if (!def.zeit) return;
    let raf = 0, letzte = 0;
    const bild = (ts: number) => {
      raf = requestAnimationFrame(bild);
      if (document.hidden) { letzte = 0; return; }
      const dt = letzte ? Math.min(0.1, (ts - letzte) / 1000) : 0;
      letzte = ts;
      if (uhr.laeuft && !uhr.fertig && dt > 0) { uhr.vor(dt); uhr.aendere(); }
    };
    raf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(raf);
  }, [def, uhr]);
  useEffect(() => { szene.current?.setModus(modus); }, [modus, lade]);

  /** Laborplatz: Nach dem ersten Bedienen klappt die Aufgabe zu (erst nach dem Loslassen, damit nichts unter dem Finger springt) */
  const [aufgabeZu, setAufgabeZu] = useState(0);
  /** Laborplatz: wartet eine Ablesung, wird „Messen“ gezeigt (im Hochformat steht das Eingabefeld dort im Reiter); nach dem Festlegen der Vorhersage werden die Einstellungen geöffnet */
  const [zeigen, setZeigen] = useState<{ id: string; nr: number }>({ id: "messen", nr: 0 });
  const vorhersageAn = !!props.vorhersage;
  // schon beim Zeichnen setzen: Die Effekte der Panels laufen vor denen des Players
  uhr.gesperrt = vorhersageAn;
  useEffect(() => { if (vorhersageAn) uhr.zuruecksetzen(); }, [vorhersageAn, uhr]);
  const vorhersageVorher = useRef(vorhersageAn);
  useEffect(() => {
    if (vorhersageVorher.current && !vorhersageAn) setZeigen((alt) => ({ id: "einstellen", nr: alt.nr + 1 }));
    vorhersageVorher.current = vorhersageAn;
  }, [vorhersageAn]);
  const freigegeben = !!props.freigegeben && !!props.labor;
  useEffect(() => {
    if (!freigegeben) return;
    setAufgabeZu((n) => n + 1);
    // erst nach dem Aufklappen der Einstellungen rollen; nur die Spalte selbst, nie die ganze Seite
    const t = window.setTimeout(() => {
      const spalte = wurzel.current?.querySelector<HTMLElement>(".labor-abschnitte");
      const frei = spalte?.querySelector<HTMLElement>(".rg-zeile:not(.gesperrt)");
      if (spalte && frei) spalte.scrollTop += frei.getBoundingClientRect().top - spalte.getBoundingClientRect().top - 8;
    }, 400);
    return () => window.clearTimeout(t);
  }, [freigegeben]);
  const aufgabeZuGetan = useRef(false);
  const aendern = useCallback((id: string, wert: number | boolean) => {
    setZ((alt) => def.normalisiere({ ...alt, [id]: wert }));
    setMeldung("");
    if (!aufgabeZuGetan.current) {
      aufgabeZuGetan.current = true;
      const zu = () => { window.removeEventListener("pointerup", zu); window.removeEventListener("keyup", zu); setAufgabeZu((n) => n + 1); };
      // Ziehen am Regler: erst beim Loslassen; Tippen (+, Schalter) kommt nach dem Loslassen an: dann gleich zuklappen
      if (zeigerUnten) { window.addEventListener("pointerup", zu); window.addEventListener("keyup", zu); }
      else window.setTimeout(zu, 0);
    }
  }, [def]);

  aenderRef.current = (id, wert) => { if (!gesperrt.includes(id)) aendern(id, wert); };

  const waehleAnsicht = (id: string) => {
    setAnsicht(id);
    setModus(id === "schema" ? "schema" : modusWahl.current);
    szene.current?.setAnsicht(id);
  };
  const waehleModus = (m: Modus) => { modusWahl.current = m; setModus(m); };
  // Gibt es die gewählte Ansicht im neuen Zustand nicht mehr, gilt die erste
  useEffect(() => { if (!ansichten.some((a) => a.id === ansicht)) waehleAnsicht(ansichten[0]!.id); });
  /** Die Ansicht „schema“ gibt es nur als Schema: Dort entfällt der Schalter für die Darstellung */
  const hatReal = ansicht !== "schema" && !NUR_EINE_DARSTELLUNG.has(props.simId);

  const status = useMemo(() => def.status(z), [def, z]);
  const statusEl = useRef<HTMLParagraphElement>(null);
  const meldungEl = useRef<HTMLParagraphElement>(null);
  useNurWachsen(statusEl, status);
  useNurWachsen(meldungEl, meldung);
  const Panel = PANELE[props.simId];
  const zeigeBuehne = hatSzene && (def.buehne?.(z) ?? true);
  const zeigeTabelle = props.tabelle !== false && (def.messbar?.(z) ?? true);
  const panelOben = !zeigeBuehne && !!Panel && props.panel !== false;

  const kennung = def.aufbau?.(z);
  const sichtbar = useMemo(() => nurAufbau(tab, kennung), [tab, kennung]);
  const ausgeblendet = tab.zeilen.length - sichtbar.zeilen.length;
  // Kurs-Ziele sehen nur die Zeilen des aktuellen Aufbaus
  useEffect(() => { onTabelle.current?.(sichtbar, tab); }, [sichtbar, tab]);
  const spalten = def.spaltenFuer?.(z) ?? def.spalten;
  const angebot = useMemo(() => (props.auswertungen ? def.auswertungen.filter((a) => props.auswertungen!.includes(a.id)) : def.auswertungen).filter((a) => def.auswertungGilt?.(a.id, z) ?? true), [def, props.auswertungen, z]);
  const daten = def.datenFuer?.(z) ?? def.daten;
  const erklaerung = props.ohneErklaerung ? undefined : def.erklaerung;
  const loesche = (zeile: Zeile) => setTab((alt) => ({ zeilen: alt.zeilen.filter((x) => x !== zeile) }));
  const messen = () => {
    const e = uebernehmen(def, z, tab, 30, uhr.t, undefined, true);
    // auch Messen ist Bedienen: Die Aufgabe klappt zu, damit die Tabelle Platz hat
    if (!aufgabeZuGetan.current) { aufgabeZuGetan.current = true; setAufgabeZu((n) => n + 1); }
    setTab(e.tabelle);
    meldungSeit.current = Date.now();
    // Ablesen: Die Zeit hält an, damit das Bild beim Ablesen stehen bleibt (weiter geht es mit dem Startknopf der Zeitsteuerung)
    if (e.offen?.length && def.zeit && uhr.laeuft) uhr.setLaeuft(false);
    if (e.offen?.length) setZeigen((alt) => ({ id: "messen", nr: alt.nr + 1 }));
    // die wartende Zeile bekommt wieder den Cursor (eine neue holt ihn sich selbst)
    if (e.wartet) window.setTimeout(() => wurzel.current?.querySelector<HTMLInputElement>(".mt-ablese-feld")?.focus(), 0);
    setMeldung(e.fehler ? (props.fehlersuche ? "Gerade lässt sich nichts messen. Finde heraus, woran das liegt." : e.fehler) : e.wartet ? "Diese Messung wartet noch auf deinen Wert. Trag ihn zuerst in die Tabelle ein." : e.ersetzt && e.offen?.length ? "Die offene Zeile zeigt jetzt die neue Messung. Lies ab und trag den Wert ein." : e.offen?.length ? "Lies jetzt ab und trag den Wert in die Tabelle ein." : "Die Messwerte stehen in der Tabelle.");
    // Laborplatz: Die Meldung auf der Bühne ist ein kurzer Hinweis (die Spalte bleibt, wo das Kind gerade einstellt; Zähler stehen in „Messen“ und im Ziel)
    if (props.labor) { const seit = meldungSeit.current; window.setTimeout(() => { if (meldungSeit.current === seit) setMeldung(""); }, 3500); }
  };

  // Mindestschrift in SVG-Panels: je Bild der Verkleinerungsfaktor (Breite der viewBox : Breite auf dem Bildschirm) als --sk; sim.css hebt die Schrift auf ~12 px
  const wurzel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wurzel.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let rahmen = 0;
    const beobachtet = new WeakSet<SVGSVGElement>();
    const messen = () => {
      rahmen = 0;
      el.querySelectorAll<SVGSVGElement>("svg.sp-svg").forEach((svg) => {
        const vb = svg.viewBox.baseVal;
        const { width: w, height: h } = svg.getBoundingClientRect();
        if (!vb || !vb.width || w < 1 || h < 1) return;
        // „meet“: Die engere Seite bestimmt die Verkleinerung, in flachen Karten also die Höhe
        const sk = Math.min(1.8, Math.max(1, vb.width / w, vb.height / h)).toFixed(2);
        // nur einmal anmelden: erneutes observe meldet sofort wieder (Endlosschleife)
        if (!beobachtet.has(svg)) { beobachtet.add(svg); ro.observe(svg); }
        if (svg.style.getPropertyValue("--sk") !== sk) svg.style.setProperty("--sk", sk);
      });
    };
    const plane = () => { if (!rahmen) rahmen = requestAnimationFrame(messen); };
    const ro = new ResizeObserver(plane);
    ro.observe(el);
    const mo = new MutationObserver(plane);
    mo.observe(el, { childList: true, subtree: true });
    plane();
    return () => { ro.disconnect(); mo.disconnect(); if (rahmen) cancelAnimationFrame(rahmen); };
  }, []);

  /** Karten der Anzeige (Oszilloskop, Energie, Vergleich …) zum Ein- und Ausblenden im Laborplatz; die Wahl merkt sich das Gerät je Simulation */
  const [karten, setKarten] = useState<{ id: string; titel: string }[]>([]);
  /** Die Anzeige besteht nur aus Text (kein Diagramm, keine Zeichnung): Sie bekommt nur ihre Höhe. Einmal beim ersten Lesen entschieden (kein Springen später). */
  const [anzeigeKlein, setAnzeigeKlein] = useState(false);
  const kleinGeprueft = useRef(false);
  /** Querformat, und die Anzeige zeigt nur Zahlen: Unter der Bühne ist Platz, dort stehen Messtabelle und Diagramm statt im kleinen Fenster der Bedienspalte */
  const [nurZahlen, setNurZahlen] = useState(false);
  const quer = useQuerformat();
  const kartenSchluessel = props.anzeigen ? `angelektron.sim.karten.${props.simId}.${props.levelId ?? "level"}` : `angelektron.sim.karten.${props.simId}`; // Speicher-Schlüssel: alter Name aus Kompatibilität
  /** Wahl des Kindes (Ids der ausgeblendeten Karten); null = noch nicht gewählt: Dann gilt das Standard des Levels (`anzeigen`), sonst alle an */
  const [kartenWahl, setKartenWahl] = useState<string[] | null>(() => {
    try {
      const roh = localStorage.getItem(kartenSchluessel);
      if (roh === null) return props.anzeigen ? null : [];
      const v = JSON.parse(roh);
      return Array.isArray(v) ? v.filter((x) => typeof x === "string") : props.anzeigen ? null : [];
    } catch { return props.anzeigen ? null : []; }
  });
  // Standard des Levels: nur die genannten Karten an. Leere Liste (braucht keine Anzeige): Die Anzeige startet eingeklappt, öffnet das Kind sie, sind alle Karten an.
  const kartenAus = kartenWahl ?? (props.anzeigen?.length ? karten.map((k) => k.id).filter((id) => !props.anzeigen!.includes(id)) : []);
  const setzeKartenAus = (v: string[]) => { setKartenWahl(v); try { localStorage.setItem(kartenSchluessel, JSON.stringify(v)); } catch { /* privates Fenster */ } };
  const istLabor = !!props.labor;
  useEffect(() => {
    const el = wurzel.current;
    if (!istLabor || !el || typeof MutationObserver === "undefined") return;
    let rahmen = 0;
    const lies = () => {
      rahmen = 0;
      const neu = [...el.querySelectorAll<HTMLElement>(".sp-karte[aria-labelledby]")].map((k) => {
        const id = k.getAttribute("aria-labelledby")!;
        return { id, titel: (document.getElementById(id)?.textContent ?? id).trim() };
      });
      setKarten((alt) => (JSON.stringify(alt) === JSON.stringify(neu) ? alt : neu));
      // sichtbare Karten der Anzeige: ausgeblendete und eine eingeklappte Anzeige zählen nicht
      const sichtbare = [...el.querySelectorAll<HTMLElement>(".labor-anzeige .sim-panel .sp-karte")].filter((k) => k.getClientRects().length > 0);
      setNurZahlen(sichtbare.length > 0 && !sichtbare.some((k) => k.querySelector("svg:not(.lucide), canvas, img, table, figure:not(.sim-digital)")));
      if (!kleinGeprueft.current && neu.length > 0) {
        kleinGeprueft.current = true;
        setAnzeigeKlein(!el.querySelector(".labor-anzeige svg:not(.lucide), .labor-anzeige canvas, .labor-anzeige table, .labor-anzeige img"));
      }
    };
    const mo = new MutationObserver(() => { if (!rahmen) rahmen = requestAnimationFrame(lies); });
    mo.observe(el, { childList: true, subtree: true });
    lies();
    return () => { mo.disconnect(); if (rahmen) cancelAnimationFrame(rahmen); };
  }, [istLabor]);
  /** kleine Bühne im Laborplatz (Handy): Ansicht und Darstellung hinter einem Knopf, damit die Knöpfe den Versuch nicht zudecken */
  const [kompakt, setKompakt] = useState(false);
  const [menueAuf, setMenueAuf] = useState(false);
  useEffect(() => {
    if (!menueAuf) return;
    const aussen = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest?.(".sim-leiste-rechts")) setMenueAuf(false); };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") setMenueAuf(false); };
    document.addEventListener("pointerdown", aussen);
    document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("pointerdown", aussen); document.removeEventListener("keydown", taste); };
  }, [menueAuf]);
  useEffect(() => {
    const el = host.current;
    if (!istLabor || !el || typeof ResizeObserver === "undefined") return;
    const pruefe = () => { const r = el.getBoundingClientRect(); if (r.width > 0) setKompakt(r.width < (def.ansichten.length > 1 ? 700 : 560) || r.height < 300); };
    const ro = new ResizeObserver(pruefe);
    ro.observe(el);
    pruefe();
    return () => ro.disconnect();
  }, [istLabor, lade, zeigeBuehne, def]);
  /** Bühnen-Platz (ui/buehnenSlot.tsx): Zeitsteuerung unten, Live-Werte in der Ecke; nur mit sichtbarer Bühne im Laborplatz (die Werte nur, wenn die Bühne nicht winzig ist: sonst bleiben sie im Panel) */
  const [slotSteuerung, setSlotSteuerung] = useState<HTMLElement | null>(null);
  const [slotWerte, setSlotWerte] = useState<HTMLElement | null>(null);
  const bueplaetze = useMemo<BuehnenPlaetze | null>(() => (istLabor && hatSzene && zeigeBuehne ? { steuerung: slotSteuerung, werte: kompakt ? null : slotWerte } : null), [istLabor, hatSzene, zeigeBuehne, slotSteuerung, slotWerte, kompakt]);
  const chipsAnsicht = (
    <div className="sim-ansichten" role="group" aria-label="Ansicht">
            <span className="sim-gruppe" aria-hidden="true">Ansicht</span>
            {ansichten.map((a) => <button key={a.id} type="button" className={"sim-chip" + (a.id === ansicht ? " selected" : "")} aria-pressed={a.id === ansicht} onClick={() => waehleAnsicht(a.id)}>{def.ansichtName?.(z, a.id) ?? a.name}</button>)}
            <button type="button" className={"sim-chip" + (schilder ? " selected" : "")} aria-pressed={schilder} onClick={() => { setzeSchilderAn(!schilder); setSchilder(!schilder); }}>Beschriftung</button>
          </div>
  );
  const chipsModus = hatReal && (
    <div className="sim-modus" role="group" aria-label="Darstellung">
              <span className="sim-gruppe" aria-hidden="true">Darstellung</span>
              <button type="button" className={"sim-chip" + (modus === "real" ? " selected" : "")} aria-pressed={modus === "real"} onClick={() => waehleModus("real")}><Eye size={16} aria-hidden="true" /> Realansicht</button>
              <button type="button" className={"sim-chip" + (modus === "schema" ? " selected" : "")} aria-pressed={modus === "schema"} onClick={() => waehleModus("schema")}>Schema</button>
            </div>
  );
  // Laborplatz: Ansicht und Darstellung als Umschalter (gewählt = hell gefüllt, ohne Häkchen: die Breite bleibt gleich), Beschriftung als runder Symbolknopf
  const segAnsicht = (
    <div className="sim-seg" role="group" aria-label="Ansicht">
      {ansichten.map((a) => <button key={a.id} type="button" className={"sim-seg-knopf" + (a.id === ansicht ? " an" : "")} aria-pressed={a.id === ansicht} onClick={() => waehleAnsicht(a.id)}>{def.ansichtName?.(z, a.id) ?? a.name}</button>)}
    </div>
  );
  const segModus = hatReal && (
    <div className="sim-seg" role="group" aria-label="Darstellung">
      <button type="button" className={"sim-seg-knopf" + (modus === "real" ? " an" : "")} aria-pressed={modus === "real"} onClick={() => waehleModus("real")}>Realansicht</button>
      <button type="button" className={"sim-seg-knopf" + (modus === "schema" ? " an" : "")} aria-pressed={modus === "schema"} onClick={() => waehleModus("schema")}>Schema</button>
    </div>
  );
  const schildKnopf = (
    <button type="button" className={"sim-rund" + (schilder ? " an" : "")} aria-pressed={schilder} aria-label="Beschriftung" title={schilder ? "Beschriftung ausblenden" : "Beschriftung zeigen"} onClick={() => { setzeSchilderAn(!schilder); setSchilder(!schilder); }}><Tag size={18} aria-hidden="true" /></button>
  );
  const messKnopf = (
    <div className="sim-messen">
      <button type="button" className="button primary mt-uebernehmen" onClick={messen}><Plus size={18} aria-hidden="true" /> Messwert übernehmen</button>
      <p className="mt-meldung" ref={meldungEl} role="status" aria-live="polite"><RichText text={meldung} /></p>
    </div>
  );
  const buehnenRahmen = (
        <div className="sim-buehne-rahmen" hidden={!zeigeBuehne}>
          <div className="sim-buehne" ref={host} data-modus={modus} />
          {lade === "laedt" && <p className="sim-lade spaeter" role="status">Die Simulation wird geladen …</p>}
          {(lade === "fehler" || lade === "verloren") && (
            <div className="sim-lade fehler" role="alert">
              <p>{lade === "verloren" ? "Die 3D-Ansicht ist ausgefallen." : "Dein Gerät kann die 3D-Ansicht nicht zeigen. Du kannst trotzdem Messwerte aufnehmen."}</p>
              {lade === "verloren" && <button type="button" className="button primary" onClick={() => { autoVersucht.current = false; setAufbau((n) => n + 1); }}><RotateCcw size={18} aria-hidden="true" /> 3D-Ansicht neu starten</button>}
            </div>
          )}
          {props.labor
            ? (
              <div className="sim-labor-leiste">
                <div className="sim-leiste-nav">{props.labor.navigation}<VollbildKnopf /></div>
                <div className="sim-leiste-rechts">
                {kompakt
                  ? <>
                    <button type="button" className={"sim-rund sim-menue-knopf" + (menueAuf ? " an" : "")} aria-expanded={menueAuf} aria-label="Ansicht und Darstellung" title="Ansicht und Darstellung" onClick={() => setMenueAuf(!menueAuf)}><Eye size={18} aria-hidden="true" /></button>
                    {menueAuf && (
                      <div className="sim-labor-menue" role="group" aria-label="Ansicht und Darstellung">
                        <p className="sim-menue-titel">Ansicht</p>
                        {ansichten.map((a) => <button key={a.id} type="button" className={"sim-menue-zeile" + (a.id === ansicht ? " an" : "")} aria-pressed={a.id === ansicht} onClick={() => { waehleAnsicht(a.id); setMenueAuf(false); }}><span className="sim-menue-punkt" aria-hidden="true" />{def.ansichtName?.(z, a.id) ?? a.name}</button>)}
                        {hatReal && <>
                          <p className="sim-menue-titel">Darstellung</p>
                          <button type="button" className={"sim-menue-zeile" + (modus === "real" ? " an" : "")} aria-pressed={modus === "real"} onClick={() => { waehleModus("real"); setMenueAuf(false); }}><span className="sim-menue-punkt" aria-hidden="true" />Realansicht</button>
                          <button type="button" className={"sim-menue-zeile" + (modus === "schema" ? " an" : "")} aria-pressed={modus === "schema"} onClick={() => { waehleModus("schema"); setMenueAuf(false); }}><span className="sim-menue-punkt" aria-hidden="true" />Schema</button>
                        </>}
                        <button type="button" className="sim-menue-zeile sim-menue-schalter" role="switch" aria-checked={schilder} onClick={() => { setzeSchilderAn(!schilder); setSchilder(!schilder); }}><Tag size={18} aria-hidden="true" />Beschriftung<span className={"sim-menue-switch" + (schilder ? " an" : "")} aria-hidden="true" /></button>
                      </div>
                    )}
                  </>
                  : <>{segAnsicht}{segModus}{schildKnopf}</>}
                </div>
              </div>
            )
            : <>{chipsAnsicht}{chipsModus}</>}
          <button type="button" className={"sim-zurueck" + (bewegt ? " aktiv" : "")} aria-label="Zurück zur Ansicht" title="Zurück zur Ansicht" onClick={() => { szene.current?.zuruecksetzen(); setBewegt(false); }}><RotateCcw size={18} aria-hidden="true" /><span className="sim-zurueck-text">Zurück zur Ansicht</span></button>
          {zeigeBuehne && lade === "bereit" && <KameraKnoepfe host={host} />}
          {props.labor && <div className="sim-slot-werte" ref={setSlotWerte} />}
          {props.labor && (
            <div className="sim-buehne-unten">
              {zeigeBuehne && zeigeTabelle && <div className="sim-labor-messen">{messKnopf}</div>}
              <div className="sim-slot-steuerung" ref={setSlotSteuerung} />
            </div>
          )}
        </div>
  );
  const panelEl = Panel && props.panel !== false && (
    <Suspense fallback={<p className="sim-lade-inline" role="status">Die Anzeige wird geladen …</p>}>
      <Panel def={def} zustand={z} uhr={uhr} gesperrt={gesperrt} onAendern={(id, wert) => { if (!gesperrt.includes(id)) aendern(id, wert); }} />
    </Suspense>
  );
  // Langer Erklärtext (z. B. „Die Spule dreht sich …“) steht zugeklappt als Info, kurze Hinweise („Die Heizung ist aus“) bleiben sichtbar
  const statusZeile = props.fehlersuche ? null : status.length > 80
    ? <details className="sim-info"><summary><Info size={16} aria-hidden="true" /> Info zum Versuch</summary><p className="sim-status" ref={statusEl} role="status" aria-live="polite">{status}</p></details>
    : <p className="sim-status" ref={statusEl} role="status" aria-live="polite">{status}</p>;
  const regler = <ReglerLeiste regler={def.regler} zustand={z} gesperrt={gesperrt} fehlerquellen={props.fehlerquellen ?? false} onAendern={aendern} />;
  const ablesen = (zeile: Zeile, spalte: string, eingabe: number) => {
    const x = ablesungEintragen(def, tab, zeile, spalte, eingabe);
    setTab(x.tabelle);
    return x.urteil;
  };
  // Namen für Meldungen der Auswertung (Wächter: „… muss N bei allen Messungen gleich sein“): Formelzeichen oder Name des Reglers
  const namen = useMemo(() => Object.fromEntries([...spalten.map((sp) => [sp.id, `$${sp.tex ?? sp.symbol}$`] as const), ...def.regler.map((r) => [r.id, r.name] as const)]), [def, spalten]);
  const tabelleEl = <MessTabelle gewaehlt={auswertungWahl} onWaehlen={setAuswertungWahl} onAblesen={ablesen} namen={namen} spalten={spalten} tabelle={sichtbar} onLoeschen={loesche} onUebernehmen={messen} meldung={meldung} knopf={false} ausgeblendet={ausgeblendet} auswertungen={props.auswertung ? angebot : []} mindest={props.mindestMessungen} ergebnisVerbergen={props.ergebnisVerbergen} steigungVerbergen={props.steigungVerbergen} kennung={def.zeilenKennung} />;
  const zeigeDaten = props.spulendaten !== false && !!daten;

  if (props.labor) {
    const l = props.labor;
    // Vorhersage: nur die Karten aus `anzeigen` (ohne Chips zum Zuschalten); ohne `anzeigen` bleibt die Anzeige ganz verborgen (die Panels bleiben eingehängt: Zeitsteuerung und Live-Werte der Bühne)
    const verengt = vorhersageAn && !!props.anzeigen?.length;
    const anzeigeLeer = vorhersageAn && !props.anzeigen?.length;
    const sichtbareKarten = verengt ? karten.filter((k) => props.anzeigen!.includes(k.id)).length : karten.length - kartenAus.length;
    const tabelleUnten = quer && nurZahlen && zeigeTabelle;
    const anzeigeMitWahl = panelEl && (
      <>
        {karten.length > 1 && !vorhersageAn && (
          <div className="sim-karten-wahl" role="group" aria-label="Anzeigen ein- und ausblenden">
            {karten.map((k) => {
              const an = !kartenAus.includes(k.id);
              return <button key={k.id} type="button" className={"sim-karten-chip" + (an ? " an" : "")} aria-pressed={an} onClick={() => setzeKartenAus(an ? [...kartenAus, k.id] : kartenAus.filter((x) => x !== k.id))}>{an ? <Check size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}{k.titel}<span className="sim-karten-zustand">{an ? "an" : "aus"}</span></button>;
            })}
          </div>
        )}
        {/* Standard des Levels gilt schon vor dem ersten Lesen der Karten (kein Aufblitzen); ist nur eine Karte übrig, bekommt sie die ganze Breite */}
        <style>{
          (verengt || (kartenWahl === null && props.anzeigen?.length) ? `.sim-labor .sp-karte[aria-labelledby]${props.anzeigen!.map((id) => `:not([aria-labelledby="${CSS.escape(id)}"])`).join("")}{display:none!important}` : "")
          + (verengt ? "" : kartenAus.map((id) => `.sim-labor .sp-karte[aria-labelledby="${CSS.escape(id)}"]{display:none!important}`).join(""))
          + (karten.length > 0 && sichtbareKarten === 1 ? ".sim-labor .sim-panel[class]{grid-template-columns:minmax(0,1fr)}" : "")
        }</style>
        {!vorhersageAn && karten.length > 0 && karten.every((k) => kartenAus.includes(k.id)) && <p className="sim-karten-leer">Alle Anzeigen sind ausgeblendet. Tippe oben auf eine, um sie zu zeigen.</p>}
        {panelEl}
        {tabelleUnten && <div className="sim-anzeige-tabelle">{tabelleEl}</div>}
      </>
    );
    const abschnitte: AkkordeonAbschnitt[] = [];
    abschnitte.push({ id: "einstellen", titel: "Einstellungen", kurz: "Einstellen", inhalt: status.length > 80 ? <>{regler}{statusZeile}</> : <>{statusZeile}{regler}</>, offen: !vorhersageAn, hochVorn: true });
    // Auf der Bühne liegt der Messknopf unten mittig (immer erreichbar, wie am Gerät); ohne Bühne schwebt er unten rechts über der Anzeige
    if (zeigeTabelle && !tabelleUnten) abschnitte.push({ id: "messen", titel: "Messen", zusatz: sichtbar.zeilen.length ? `${sichtbar.zeilen.length} ${sichtbar.zeilen.length === 1 ? "Messwert" : "Messwerte"}` : undefined, inhalt: <>{tabelleEl}</>, offen: true });
    if (erklaerung) abschnitte.push({ id: "erklaerung", titel: erklaerung.titel, kurz: "Erklärung", inhalt: erklaerung.absaetze.map((t, i) => <p key={i} className="sim-absatz"><RichText text={t} /></p>) });
    if (zeigeDaten) abschnitte.push({ id: "daten", titel: daten!.titel, kurz: "Gerätedaten", inhalt: daten!.absaetze.map((t, i) => <p key={i} className="sim-absatz"><RichText text={t} /></p>) });
    abschnitte.push(...(l.weitere ?? []));
    return (
      <BuehnenPlatzKontext.Provider value={bueplaetze}>
      <VorhersageKontext.Provider value={vorhersageAn}>
      <KurvenFuellt.Provider value={!!props.anzeigen?.length}>
      <div className="sim sim-labor" data-sim={props.simId} data-anzeige-braucht={props.anzeigen?.length ? "" : undefined} data-vorhersage={vorhersageAn ? "" : undefined} data-anzeige-leer={anzeigeLeer ? "" : undefined} ref={wurzel}>
        <Laborplatz
          buehne={hatSzene ? buehnenRahmen : undefined}
          buehneVerborgen={!zeigeBuehne}
          anzeige={anzeigeMitWahl || undefined}
          anzeigeName="Anzeige"
          anzeigeBraucht={props.anzeigen ? props.anzeigen.length > 0 : undefined}
          anzeigeKlein={anzeigeKlein && !tabelleUnten}
          kopf={l.aufgabe}
          navigation={zeigeBuehne ? undefined : l.navigation}
          navigationAufBuehne={zeigeBuehne}
          abschnitte={abschnitte}
          schliessen={l.aufgabe ? { id: "aufgabe", nr: aufgabeZu } : undefined}
          zeigen={zeigen}
          antwort={l.antwort}
          einSpalte={l.einSpalte}
          antwortFuss={l.antwortFuss}
          schwebend={zeigeTabelle && !zeigeBuehne ? messKnopf : undefined}
          handyHinweis="Am besten geht das auf dem iPad oder am Computer."
          seitenName="Bedienung"
        />
      </div>
      </KurvenFuellt.Provider>
      </VorhersageKontext.Provider>
      </BuehnenPlatzKontext.Provider>
    );
  }

  return (
    <div className="sim" data-sim={props.simId} ref={wurzel}>
      <div className="sim-oben">
        {buehnenRahmen}
        {panelOben && (
          <div className="sim-flaeche">
            <Suspense fallback={<p className="sim-lade-inline" role="status">Die Simulation wird geladen …</p>}>
              <Panel def={def} zustand={z} uhr={uhr} gesperrt={gesperrt} onAendern={(id, wert) => { if (!gesperrt.includes(id)) aendern(id, wert); }} />
            </Suspense>
          </div>
        )}
        <div className="sim-seite">
          <p className="sim-status" ref={statusEl} role="status" aria-live="polite">{status}</p>
          {zeigeTabelle && (
            <div className="sim-messen">
              <button type="button" className="button primary mt-uebernehmen" onClick={messen}><Plus size={18} aria-hidden="true" /> Messwert übernehmen</button>
              <p className="mt-meldung" ref={meldungEl} role="status" aria-live="polite"><RichText text={meldung} /></p>
            </div>
          )}
          <ReglerLeiste regler={def.regler} zustand={z} gesperrt={gesperrt} fehlerquellen={props.fehlerquellen ?? false} onAendern={aendern} />
          {erklaerung && (
            <Aufklapp klasse="sim-daten" titel={erklaerung.titel}>
              {erklaerung.absaetze.map((t, i) => <p key={i}><RichText text={t} /></p>)}
            </Aufklapp>
          )}
          {props.spulendaten !== false && daten && (
            <Aufklapp klasse="sim-daten" titel={daten.titel}>
              {daten.absaetze.map((t, i) => <p key={i}><RichText text={t} /></p>)}
            </Aufklapp>
          )}
        </div>
      </div>
      {Panel && props.panel !== false && !panelOben && (
        <Suspense fallback={<p className="sim-lade-inline" role="status">Die Auswertungsflächen werden geladen …</p>}>
          <Panel def={def} zustand={z} uhr={uhr} gesperrt={gesperrt} onAendern={(id, wert) => { if (!gesperrt.includes(id)) aendern(id, wert); }} />
        </Suspense>
      )}
      {zeigeTabelle && (
        <MessTabelle gewaehlt={auswertungWahl} onWaehlen={setAuswertungWahl} spalten={spalten} tabelle={sichtbar} onLoeschen={loesche} onUebernehmen={messen} meldung={meldung} knopf={false} ausgeblendet={ausgeblendet} auswertungen={props.auswertung ? angebot : []} mindest={props.mindestMessungen} ergebnisVerbergen={props.ergebnisVerbergen} steigungVerbergen={props.steigungVerbergen} kennung={def.zeilenKennung} />
      )}
    </div>
  );
}
