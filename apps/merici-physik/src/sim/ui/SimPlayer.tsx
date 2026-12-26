// Simulation als Ganzes: Bühne (3D), Ansichten, Realansicht/Schema, Statuszeile, Regler-Leiste, Spulendaten, Messtabelle mit Auswertung.
// Der Zustand ist ein serialisierbares Objekt (SimZustand); wer den Player einbindet, kann ihn über onZustand lesen (Level, Prüfung).
// Diese Datei wird mit three.js zusammen erst bei Bedarf geladen (lazy in ui/content/sim.tsx und SimSeite).
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, Minus, Plus, RotateCcw } from "lucide-react";
import { RichText } from "../../ui/content/richText";
import { simDef } from "../registry";
import { reglerDa } from "../kern/ablauf";
import { ablesungEintragen, leereTabelle, nurAufbau, uebernehmen } from "../kern/messtabelle";
import { Uhr } from "../kern/uhr";
import type { Messtabelle, SimZustand, Zeile } from "../kern/typen";
import { MessTabelle } from "./MessTabelle";
import { PANELE } from "./panelTyp";
import { Aufklapp } from "./Aufklapp";
import { FestListe, ReglerLeiste } from "./ReglerLeiste";
import { KursRahmen, type RahmenBild, type RahmenSchritt } from "./KursRahmen";
import { schilderAn, setzeSchilderAn } from "./schilder";
import { BuehnenPlatzKontext, type BuehnenPlaetze } from "./buehnenSlot";
import { VorhersageKontext } from "./vorhersage";
import { NUR_EINE_DARSTELLUNG, SZENEN, type Modus, type SzeneHandle } from "./szenentyp";
import { KurvenFuellt } from "./Kurvenbild";
import "./sim.css";

/** Was der Player dem Text und den Knöpfen des Rahmens bereitstellt */
export interface LaborApi {
  /** Messwert übernehmen */
  messen: () => void;
  /** Messtabelle; null, wenn das Level oder der Versuch keine hat */
  tabelle: ReactNode;
  /** Gerätedaten zum Aufklappen, falls vorhanden */
  daten: ReactNode;
  /** feste Einstellungen als Liste, falls es welche gibt */
  fest: ReactNode;
}

/** Kurs-Rahmen (KursRahmen.tsx): was der Einbettende beisteuert. Ohne `labor` zeigt der Player den Aufbau der Übungen. */
export interface SimLabor {
  titel: string;
  zurueck?: { href: string; text: string };
  vorschau?: string;
  schritte?: RahmenSchritt[];
  onSchritt?: (i: number) => void;
  /** aktueller Schritt: welche Regler er zeigt (ohne Angabe alle freien), womit das Bild beginnt */
  schritt?: { nr: number; regler?: readonly string[]; /** Regler, die irgendein Schritt nennt; die übrigen freien stehen unter „Mehr“ */ genannt?: readonly string[]; bild?: string; dazu?: string; ansicht?: string };
  inhalt?: (a: LaborApi) => ReactNode;
  fuss?: (a: LaborApi) => ReactNode;
  /** Rückmeldung über dem Hauptknopf (geht Meldungen des Players vor) */
  meldung?: ReactNode;
  onVonVorn?: () => void;
  /** „Fehler melden“ als letzter Eintrag unter „Mehr“: stand beschreibt die Einstellungen, danach() lässt die Uhr des Versuchs weiterlaufen */
  onMelden?: (stand: string, danach: () => void) => void;
  /** ohne Schritte: alle Regler neben dem Bild, alle Karten als Reiter (freies Experimentieren, Entwicklerseite) */
  frei?: boolean;
  /** Platzhalterzeilen der Messtabelle bis zu dieser Zahl */
  messziel?: number;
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
  /** im Kurs-Rahmen über den ganzen Bildschirm (Kurs-Level, Entwicklerseite) */
  labor?: SimLabor;
  /** Kurs-Rahmen: Ids der Karten, die das Level braucht. Karten mit Bild stehen als Reiter über dem Bild, reine Zahlenkarten darunter. Weitere Karten lassen sich unter „Mehr“ zuschalten. */
  anzeigen?: readonly string[];
  /** Kurs-Rahmen: Vorhersage oder Messplan ist noch nicht festgelegt. Zu sehen sind nur die Karten aus `anzeigen` und nichts, was die Antwort verrät (siehe vorhersage.tsx). */
  vorhersage?: boolean;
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
  /** Melde-Dialog offen: Die Zeit steht */
  const angehalten = useRef(false);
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
      if (document.hidden || angehalten.current) { letzte = 0; return; }
      const dt = letzte ? Math.min(0.1, (ts - letzte) / 1000) : 0;
      letzte = ts;
      if (uhr.laeuft && !uhr.fertig && dt > 0) { uhr.vor(dt); uhr.aendere(); }
    };
    raf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(raf);
  }, [def, uhr]);
  useEffect(() => { szene.current?.setModus(modus); }, [modus, lade]);

  const vorhersageAn = !!props.vorhersage;
  // schon beim Zeichnen setzen: Die Effekte der Panels laufen vor denen des Players
  uhr.gesperrt = vorhersageAn;
  useEffect(() => { if (vorhersageAn) uhr.zuruecksetzen(); }, [vorhersageAn, uhr]);
  const aendern = useCallback((id: string, wert: number | boolean) => {
    setZ((alt) => def.normalisiere({ ...alt, [id]: wert }));
    setMeldung("");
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
    setTab(e.tabelle);
    meldungSeit.current = Date.now();
    // Ablesen: Die Zeit hält an, damit das Bild beim Ablesen stehen bleibt (weiter geht es mit dem Startknopf der Zeitsteuerung)
    if (e.offen?.length && def.zeit && uhr.laeuft) uhr.setLaeuft(false);
    // die wartende Zeile bekommt wieder den Cursor (eine neue holt ihn sich selbst)
    if (e.wartet) window.setTimeout(() => wurzel.current?.querySelector<HTMLInputElement>(".mt-ablese-feld")?.focus(), 0);
    setMeldung(e.fehler ? (props.fehlersuche ? "Gerade lässt sich nichts messen. Finde heraus, woran das liegt." : e.fehler) : e.wartet ? "Diese Messung wartet noch auf deinen Wert. Trag ihn zuerst in die Tabelle ein." : e.ersetzt && e.offen?.length ? "Die offene Zeile zeigt jetzt die neue Messung. Lies ab und trag den Wert ein." : e.offen?.length ? "Lies jetzt ab und trag den Wert in die Tabelle ein." : props.labor ? "" : "Die Messwerte stehen in der Tabelle.");
    // Die neue Zeile ins Bild holen (die Tabelle steht neben dem Bild und rollt mit dem Text)
    if (props.labor && !e.fehler) window.setTimeout(() => { const zeilen = wurzel.current?.querySelectorAll(".kr-inhalt .sim-tabelle tbody tr:not(.mt-platz)"); zeilen?.[zeilen.length - 1]?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 60);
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

  const istLabor = !!props.labor;
  /** Karten des Panels: Karten mit Bild sind Reiter, reine Zahlenkarten (Zeitmessgerät, Zähler) stehen immer unter dem Bild */
  const [karten, setKarten] = useState<{ id: string; titel: string; zahlen: boolean; /** verrät die Antwort: erst nach dem Festlegen */ danach: boolean }[]>([]);
  /** unter „Mehr“ zugeschaltete Karten */
  const [dazu, setDazu] = useState<string[]>([]);
  useEffect(() => {
    const el = wurzel.current;
    if (!istLabor || !el || typeof MutationObserver === "undefined") return;
    let rahmen = 0;
    const lies = () => {
      rahmen = 0;
      const neu = [...el.querySelectorAll<HTMLElement>(".sp-karte[aria-labelledby]")].map((k) => {
        const id = k.getAttribute("aria-labelledby")!;
        const h = document.getElementById(id);
        return { id, titel: (h?.dataset.kurz ?? h?.textContent ?? id).trim(), zahlen: !k.querySelector("svg:not(.lucide), canvas, img, table, figure:not(.sim-digital)"), danach: k.classList.contains("nach-vorhersage") };
      });
      setKarten((alt) => (JSON.stringify(alt) === JSON.stringify(neu) ? alt : neu));
    };
    const mo = new MutationObserver(() => { if (!rahmen) rahmen = requestAnimationFrame(lies); });
    mo.observe(el, { childList: true, subtree: true });
    lies();
    return () => { mo.disconnect(); if (rahmen) cancelAnimationFrame(rahmen); };
  }, [istLabor]);
  const schritt = props.labor?.schritt;
  /** gewähltes Bild: „buehne“, „auswertung“ oder die Id einer Karte */
  const [bildWahl, setBildWahl] = useState(schritt?.bild ?? "buehne");
  /** Karten, die nur einen flachen Teil der Fläche füllen (Skala, Spektrum, Zähler mit Knopf): über ihnen bleibt der Versuch zu sehen */
  const [flach, setFlach] = useState<{ id: string; mass: string; hoehe: string } | null>(null);
  const waehleBild = (id: string) => {
    const [art, wert] = id.split(":");
    if (art === "buehne" && wert !== undefined && def.bildRegler) aendern(def.bildRegler.id, Number(wert));
    setBildWahl(wert !== undefined ? art! : id);
  };
  const schrittNr = schritt?.nr;
  useEffect(() => {
    if (schrittNr === undefined) return;
    if (schritt?.bild) waehleBild(schritt.bild);
    else setBildWahl((alt) => (alt === "auswertung" ? "buehne" : alt));
    if (schritt?.ansicht) waehleAnsicht(schritt.ansicht);
  }, [schrittNr]);
  // Nach dem Aufbau der Karte messen: Wie viel der Fläche nutzt sie? (Diagramme und Lupen dehnen sich und füllen sie, flache Karten nicht)
  useEffect(() => {
    const flaeche = wurzel.current?.querySelector<HTMLElement>(".kr-bild");
    if (!istLabor || !flaeche || !hatSzene || typeof ResizeObserver === "undefined") return;
    let rahmen = 0;
    const messen = () => {
      rahmen = 0;
      const karte = document.getElementById(bildWahl)?.closest<HTMLElement>(".sp-karte");
      const mass = `${flaeche.clientWidth}x${Math.round(flaeche.clientHeight / 40)}`;
      const gross = karte?.closest(".labor-anzeige.gross:not(.flach)");
      if (!karte || !gross || !karte.offsetHeight) return;
      // Karten mit dehnbarem Bild, neben dem man den Versuch sehen soll (data-flach): gut zwei Fünftel der Höhe
      if (karte.dataset.flach !== undefined) { setFlach(flaeche.clientHeight > 460 ? { id: bildWahl, mass, hoehe: `${Math.round(0.4 * flaeche.clientHeight)}px` } : null); return; }
      const oben = karte.getBoundingClientRect().top;
      const unten = Math.max(oben, ...[...karte.children].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 1).map((r) => r.bottom));
      const frei = flaeche.clientHeight - (unten - oben) - 60;
      setFlach(frei > 200 && frei > 0.45 * flaeche.clientHeight ? { id: bildWahl, mass, hoehe: `${Math.ceil(unten - oben) + 8}px` } : null);
    };
    const plane = () => { if (!rahmen) rahmen = requestAnimationFrame(messen); };
    const ro = new ResizeObserver(() => { setFlach((alt) => (alt && alt.mass !== `${flaeche.clientWidth}x${Math.round(flaeche.clientHeight / 40)}` ? null : alt)); plane(); });
    ro.observe(flaeche);
    plane();
    return () => { ro.disconnect(); if (rahmen) cancelAnimationFrame(rahmen); };
  }, [istLabor, bildWahl, karten, hatSzene, schrittNr]);
  /** Plätze unter dem Bild (ui/buehnenSlot.tsx): Zeitsteuerung und Live-Werte sind dort zu sehen, welches Bild auch gewählt ist */
  const [slotSteuerung, setSlotSteuerung] = useState<HTMLElement | null>(null);
  const [slotWerte, setSlotWerte] = useState<HTMLElement | null>(null);
  const bueplaetze = useMemo<BuehnenPlaetze | null>(() => (istLabor ? { steuerung: slotSteuerung, werte: slotWerte } : null), [istLabor, slotSteuerung, slotWerte]);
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
          {!istLabor && <>{chipsAnsicht}{chipsModus}</>}
          <button type="button" className={"sim-zurueck" + (bewegt ? " aktiv" : "")} aria-label="Zurück zur Ansicht" title="Zurück zur Ansicht" onClick={() => { szene.current?.zuruecksetzen(); setBewegt(false); }}><RotateCcw size={18} aria-hidden="true" /><span className="sim-zurueck-text">Zurück zur Ansicht</span></button>
          {!istLabor && zeigeBuehne && lade === "bereit" && <KameraKnoepfe host={host} />}
        </div>
  );
  const panelEl = Panel && props.panel !== false && (
    <Suspense fallback={<p className="sim-lade-inline" role="status">Die Anzeige wird geladen …</p>}>
      <Panel def={def} zustand={z} uhr={uhr} gesperrt={gesperrt} onAendern={(id, wert) => { if (!gesperrt.includes(id)) aendern(id, wert); }} />
    </Suspense>
  );
  const ablesen = (zeile: Zeile, spalte: string, eingabe: number) => {
    const x = ablesungEintragen(def, tab, zeile, spalte, eingabe);
    setTab(x.tabelle);
    return x.urteil;
  };
  // Namen für Meldungen der Auswertung (Wächter: „… muss N bei allen Messungen gleich sein“): Formelzeichen oder Name des Reglers
  const namen = useMemo(() => Object.fromEntries([...spalten.map((sp) => [sp.id, `$${sp.tex ?? sp.symbol}$`] as const), ...def.regler.map((r) => [r.id, r.name] as const)]), [def, spalten]);
  const tabelleEl = (teil: "tabelle" | "auswertung") => <MessTabelle teil={teil} leer={teil === "tabelle" ? Math.max(0, (props.labor?.messziel ?? 0) - sichtbar.zeilen.length) : 0} gewaehlt={auswertungWahl} onWaehlen={setAuswertungWahl} onAblesen={ablesen} namen={namen} spalten={spalten} tabelle={sichtbar} onLoeschen={loesche} onUebernehmen={messen} meldung={meldung} knopf={false} ausgeblendet={ausgeblendet} auswertungen={props.auswertung ? angebot : []} mindest={props.mindestMessungen} ergebnisVerbergen={props.ergebnisVerbergen} steigungVerbergen={props.steigungVerbergen} kennung={def.zeilenKennung} />;
  const zeigeDaten = props.spulendaten !== false && !!daten;

  if (props.labor) {
    const l = props.labor;
    const vorab = vorhersageAn;
    // vor dem Festlegen nur, was das Level nennt (nichts verrät die Antwort); ohne Schritte alles
    const erlaubt = karten.filter((k) => !(vorab && k.danach) && (l.frei || props.anzeigen?.includes(k.id) || (!vorab && (dazu.includes(k.id) || k.id === schritt?.bild))));
    const wahlBilder = def.bildRegler && !gesperrt.includes(def.bildRegler.id) ? def.regler.find((r) => r.id === def.bildRegler!.id)!.optionen!.filter((o) => def.bildRegler!.erlaubt(z, o.wert)) : [];
    const mitAuswertung = zeigeTabelle && !vorab && !!props.auswertung && angebot.length > 0;
    const bilder: RahmenBild[] = [
      ...(!zeigeBuehne ? [] : wahlBilder.length > 1 ? wahlBilder.map((o) => ({ id: `buehne:${o.wert}`, name: o.name })) : [{ id: "buehne", name: "Versuch" }]),
      ...erlaubt.filter((k, i) => !k.zahlen && (!def.kartenZusammen || i === 0)).map((k) => ({ id: k.id, name: def.kartenZusammen ? "Versuch" : k.titel })),
      ...(mitAuswertung ? [{ id: "auswertung", name: "Diagramm" }] : []),
    ];
    const gewaehlt = bildWahl === "buehne" && wahlBilder.length > 1 ? `buehne:${z[def.bildRegler!.id]}` : bildWahl;
    const bild = bilder.some((b) => b.id === gewaehlt) ? gewaehlt : bilder[0]?.id ?? "";
    const aufBuehne = bild.startsWith("buehne"), alsKarte = !!bild && !aufBuehne && bild !== "auswertung";
    const zahlen = bild === "auswertung" ? [] : erlaubt.filter((k) => k.zahlen).map((k) => k.id);
    const zuSehen = def.kartenZusammen && alsKarte ? erlaubt.map((k) => k.id) : [...(alsKarte ? [bild] : []), ...(alsKarte && bild === schritt?.bild && schritt.dazu ? [schritt.dazu] : []), ...zahlen];
    /** ohne Bühne und ohne Bildkarte füllen die Zahlenkarten die Fläche */
    const gross = alsKarte || bild === "";
    /** flache Karte: der Versuch steht darüber */
    const mitBuehne = alsKarte && !(bild === schritt?.bild && schritt.dazu) && flach?.id === bild && bilder.some((b) => b.id.startsWith("buehne"));
    const kannDazu = l.frei || vorab ? [] : karten.filter((k) => !props.anzeigen?.includes(k.id) && k.id !== schritt?.bild);
    const da = def.regler.filter((r) => reglerDa(r, z) && r.id !== def.bildRegler?.id);
    const frei = da.filter((r) => !gesperrt.includes(r.id) && !r.imBild);
    const imBild = !vorab && !!def.hinweisImBild && da.some((r) => r.imBild && !gesperrt.includes(r.id) && (l.frei || !schritt?.regler || schritt.regler.includes(r.id)));
    const imSchritt = l.frei ? [] : frei.filter((r) => (schritt?.regler ? schritt.regler.includes(r.id) : (r.gruppe ?? "haupt") === "haupt" || (r.gruppe === "fehler" && !!props.fehlerquellen)));
    const weitere = l.frei || vorab ? [] : frei.filter((r) => (r.gruppe === "zusatz" || (!!schritt?.genannt && (r.gruppe ?? "haupt") === "haupt" && !schritt.genannt.includes(r.id))) && !imSchritt.includes(r));
    const fest = da.filter((r) => gesperrt.includes(r.id) && (r.gruppe ?? "haupt") === "haupt" && !r.zahlVerbergen?.(z));
    const text = (a: string[]) => a.map((t, i) => <p key={i} className="sim-absatz"><RichText text={t} /></p>);
    const api: LaborApi = {
      messen,
      tabelle: zeigeTabelle ? tabelleEl("tabelle") : null,
      daten: zeigeDaten ? <details className="sim-info"><summary>{daten!.titel}</summary>{text(daten!.absaetze)}</details> : null,
      fest: fest.length && !props.fehlersuche ? <FestListe regler={fest} zustand={z} /> : null,
    };
    const schalter = (name: string, an: boolean, tun: () => void) => <button key={name} type="button" role="switch" aria-checked={an} className="kr-mehr-zeile" onClick={tun}>{name}<b>{an ? "an" : "aus"}</b></button>;
    const kannVoll = !!document.fullscreenEnabled;
    const mehr = (zu: () => void) => (
      <>
        {zeigeBuehne && schalter("Beschriftungen im Bild", schilder, () => { setzeSchilderAn(!schilder); setSchilder(!schilder); })}
        {zeigeBuehne && hatReal && schalter("Schemabild", modus === "schema", () => waehleModus(modus === "schema" ? "real" : "schema"))}
        {kannDazu.map((k) => schalter(k.titel, dazu.includes(k.id), () => { const an = dazu.includes(k.id); setDazu(an ? dazu.filter((x) => x !== k.id) : [...dazu, k.id]); setBildWahl(an || k.zahlen ? "buehne" : k.id); if (!an) zu(); }))}
        {kannVoll && schalter("Vollbild", !!document.fullscreenElement, () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); zu(); })}
        {l.onVonVorn && <button type="button" className="kr-mehr-zeile" onClick={() => { zu(); l.onVonVorn!(); }}>Von vorn beginnen</button>}
        {zeigeBuehne && ansichten.length > 1 && (
          <div role="group" aria-label="Blick auf den Versuch"><h2>Blick auf den Versuch</h2>
            {ansichten.map((a) => <button key={a.id} type="button" className="kr-mehr-zeile" aria-pressed={a.id === ansicht} onClick={() => { waehleAnsicht(a.id); setBildWahl("buehne"); zu(); }}>{def.ansichtName?.(z, a.id) ?? a.name}{a.id === ansicht && <b>gewählt</b>}</button>)}
          </div>
        )}
        {weitere.length > 0 && <details><summary>Weitere Einstellungen</summary><div><ReglerLeiste nur regler={weitere} zustand={z} gesperrt={gesperrt} fehlerquellen onAendern={aendern} /></div></details>}
        {api.fest && <details><summary>Fest eingestellt</summary><div>{api.fest}</div></details>}
        {erklaerung && !vorab && <details><summary>{erklaerung.titel}</summary><div>{text(erklaerung.absaetze)}</div></details>}
        {zeigeDaten && <details><summary>{daten!.titel}</summary><div>{text(daten!.absaetze)}</div></details>}
        {l.onMelden && <button type="button" className="kr-mehr-zeile" onClick={() => {
          zu();
          angehalten.current = true;
          l.onMelden!([`Bild: ${bilder.find((b) => b.id === bild)?.name ?? "Versuch"}`, zeigeTabelle ? `Messungen: ${sichtbar.zeilen.length}` : "", `Einstellungen: ${JSON.stringify(z, (_, w: unknown) => (typeof w === "number" ? Number(w.toPrecision(5)) : w))}`].filter(Boolean).join("\n"), () => { angehalten.current = false; });
        }}>Fehler melden</button>}
      </>
    );
    return (
      <BuehnenPlatzKontext.Provider value={bueplaetze}>
      <VorhersageKontext.Provider value={vorhersageAn}>
      <KurvenFuellt.Provider value={true}>
      <div className="sim sim-labor" data-sim={props.simId} data-anzeige-braucht={alsKarte ? "" : undefined} data-vorhersage={vorab ? "" : undefined} ref={wurzel}>
        <p className="visually-hidden" role="status" aria-live="polite">{props.fehlersuche ? "" : status}</p>
        <style>{`.sim-labor .sp-karte[aria-labelledby]${zuSehen.map((id) => `:not([aria-labelledby="${CSS.escape(id)}"])`).join("")}{display:none!important}` + (alsKarte && !def.kartenZusammen ? `.sim-labor .sp-karte[aria-labelledby="${CSS.escape(bild)}"]{order:-1;flex:${mitBuehne ? `0 0 ${flach!.hoehe}` : "1 0 auto"}!important;min-height:${mitBuehne ? flach!.hoehe : "min(100%,240px)"}!important}` : "") + (alsKarte && bild === schritt?.bild && schritt.dazu ? `.sim-labor .sp-karte[aria-labelledby="${CSS.escape(bild)}"]{flex:none!important;min-height:0!important}.sim-labor .sp-karte[aria-labelledby="${CSS.escape(schritt.dazu)}"]{flex:1 1 0!important;min-height:200px!important;display:flex;flex-direction:column}.sim-labor .sp-karte[aria-labelledby="${CSS.escape(schritt.dazu)}"]>svg{flex:1 1 0;min-height:0;height:auto}` : "")}</style>
        <KursRahmen
          titel={l.titel} zurueck={l.zurueck} vorschau={l.vorschau} mehr={mehr}
          bilder={bilder} bild={bild} onBild={waehleBild}
          flaeche={<>
            {hatSzene && <div className="labor-buehne" hidden={!aufBuehne && !mitBuehne}>{buehnenRahmen}</div>}
            {panelEl && <div className={"labor-anzeige" + (gross ? " gross" : " streifen") + (mitBuehne ? " flach" : "")} hidden={!zuSehen.length}>{panelEl}</div>}
            {bild === "auswertung" && <div className="kr-diagramm">{tabelleEl("auswertung")}</div>}
          </>}
          leiste={<>
            {imBild && <p className="kr-hinweis"><RichText text={def.hinweisImBild!} /></p>}
            <div className="kr-zeile"><span className="kr-zeile-name">Messgeräte</span><div className="sim-slot-werte" ref={setSlotWerte} /></div>
            <div className="kr-zeile"><span className="kr-zeile-name">Ablauf</span><div className="sim-slot-steuerung" ref={setSlotSteuerung} /></div>
            {!vorab && imSchritt.length > 0 && <ReglerLeiste nur regler={imSchritt} zustand={z} gesperrt={gesperrt} fehlerquellen onAendern={aendern} />}
          </>}
          schritte={l.schritte} schrittNr={schrittNr} onSchritt={l.onSchritt}
          inhalt={l.frei
            ? <><ReglerLeiste regler={def.regler.filter((r) => r.id !== def.bildRegler?.id && !r.imBild)} zustand={z} gesperrt={gesperrt} fehlerquellen={props.fehlerquellen ?? false} onAendern={aendern} />{api.tabelle}{l.inhalt?.(api)}</>
            : l.inhalt?.(api)}
          meldung={l.meldung ?? (meldung ? <p><RichText text={meldung} /></p> : null)}
          fuss={l.fuss?.(api)}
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
