// Spiel-Level eines Kurses: das Lernspiel „Energiemaschine“ (../energiemaschine/spiel) füllt die Seite. Aufgabe, Prüfung und Rückmeldung bringt es selbst mit;
// Merici bestimmt das Level und die Nummer, merkt den Stand und führt zurück zum Kurs und weiter zum nächsten Level.
// Das Spiel läuft in einem Shadow DOM: Seine Stile und Element-Ids berühren die App nicht und umgekehrt.
// Geschafft ist ein Level mit zwei Sternen (Maschine erreicht das Ziel, Diagramm richtig beschriftet).
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { profil } from "@schule/kern/src/shared/profil";
import { useKursMelden, type MeldendePerson } from "@schule/kern/src/ui/useKursMelden";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { localUserKey } from "../../ui/localData";
import type { Spiel, SpielVorgabe } from "../energiemaschine/spiel/app.js";
import type { SpielLevel } from "../kern/kurs";
import { kursEintrag, type KursEintrag } from "../kurse";
import { aktualisiere, folgeLevel } from "./fortschritt";
import { Kapitelschluss } from "./Kapitelschluss";
import { kapitelSchluss } from "./rotfaden";
import { leseEntwurf } from "./serverSpeicher";
import { fortschrittSpeicher } from "./speicher";
import { ablageMitEntwurf, spielAblage, spielEntwurf } from "./spielstand";
import { useEntwurf } from "./useEntwurf";
import "./kursui.css";

/** Läufe kurz hintereinander zählen als ein Versuch: Beim Bauen wird oft nur nachgerückt, sonst gälte bald jedes Kind als „hängt“ */
const VERSUCH_ABSTAND_MS = 60_000;

const lade = () => Promise.all([import("../energiemaschine/spiel/app.js"), import("../energiemaschine/spiel/geruest.js"), import("../energiemaschine/spiel/styles.css?inline")]);

const FAHNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4h13l-3 4.500 3 4.500H5"/></svg>';

/** „Fehler melden“ als letzter Knopf im Menü des Spiels. Eine laufende Maschine macht Pause, solange der Dialog offen ist. */
function meldeKnopf(wurzel: HTMLElement, melde: (stand: string, danach: () => void) => void) {
  const suche = <T extends HTMLElement = HTMLElement>(q: string) => wurzel.querySelector<T>(q);
  const knopf = document.createElement("button");
  knopf.type = "button";
  knopf.id = "fehler-melden";
  knopf.className = "icon-knopf";
  knopf.title = "Fehler melden";
  knopf.setAttribute("aria-label", "Fehler melden");
  knopf.innerHTML = `${FAHNE}<span class="knopf-text">Fehler melden</span>`;
  knopf.onclick = () => {
    const pause = suche<HTMLButtonElement>("#pause");
    const lief = !!pause && !pause.disabled && pause.getAttribute("aria-pressed") !== "true";
    const auftrag = suche("#auftrag")?.textContent?.trim();
    if (lief) pause.click();
    melde([auftrag && `Auftrag: ${auftrag}`, `Lage: ${lief ? "Maschine läuft" : "Maschine steht"}`].filter(Boolean).join("\n"), () => {
      if (lief && pause.getAttribute("aria-pressed") === "true") pause.click();
      knopf.focus({ preventScroll: true });
    });
  };
  suche(".kopf-menue")?.append(knopf);
}

export function SpielAnsicht({ kurs, level, nummer, person }: { person: MeldendePerson; kurs: KursEintrag; level: SpielLevel; /** Nummer im ganzen Kurs */ nummer: number }) {
  const platz = useRef<HTMLDivElement>(null);
  const spiel = useRef<Spiel | null>(null);
  const { oeffne: meldeFehler, dialog } = useKursMelden(person);
  const [bereit, setBereit] = useState(false);
  const [fehler, setFehler] = useState(false);
  const [anlauf, setAnlauf] = useState(0);
  /** Level, an dessen Ende gerade das Fazit des Kapitels steht */
  const [schluss, setSchluss] = useState<string | null>(null);
  const [ablage] = useState(() => spielAblage(`${profil.storage.dot}.energiemaschine.${localUserKey()}.`));
  const letzterLauf = useRef(0);
  const weiterEl = useRef<HTMLAnchorElement>(null);
  const folge = folgeLevel(kurs.kapitel, level.id);
  const ziel = folge ? `#/kurs/${kurs.id}/${folge}` : `#/kurs/${kurs.id}`;

  const stand = () => fortschrittSpeicher().lesen(kurs.id)[level.id];
  const melde = (aenderung: { versuch?: boolean; geschafft?: boolean }) =>
    aktualisiere(fortschrittSpeicher(), kurs.id, level.id, (a) => ({ versuche: a.versuche + (aenderung.versuch ? 1 : 0), geschafft: a.geschafft || aenderung.geschafft === true }));
  const vorgabe = (): SpielVorgabe => {
    ablageMitEntwurf(ablage, level.spielLevel, leseEntwurf(level.id));
    return { id: level.spielLevel, nummer, umgebung: level.umgebung, sterne: stand()?.geschafft ? 2 : 0 };
  };
  // Das Spiel überlebt den Levelwechsel; seine Rückrufe sollen immer das jetzige Level meinen
  const aktuell = useRef({ melde, vorgabe, level, ziel, kursId: kurs.id, kursTitel: kurs.titel });
  aktuell.current = { melde, vorgabe, level, ziel, kursId: kurs.id, kursTitel: kurs.titel };

  useEffect(() => {
    let weg = false;
    const huelle = document.createElement("div");
    huelle.className = "kurs-spiel-huelle";
    platz.current!.append(huelle);
    lade().then(async ([{ starteSpiel }, { GERUEST }, { default: css }]) => {
      if (weg) return;
      const wurzel = document.createElement("div");
      wurzel.className = "werkstatt";
      wurzel.innerHTML = GERUEST;
      const stil = document.createElement("style");
      stil.textContent = css;
      huelle.attachShadow({ mode: "open" }).append(stil, wurzel);
      const geladen = aktuell.current.level.id;
      const neu = starteSpiel(wurzel, {
        level: aktuell.current.vorgabe(),
        speicher: ablage,
        zurueck: () => { location.hash = `#/kurs/${aktuell.current.kursId}`; },
        zurueckText: "Kurs",
        weiter: () => {
          const a = aktuell.current;
          if (kapitelSchluss(kursEintrag(a.kursId)?.kapitel ?? [], a.level.id)) setSchluss(a.level.id);
          else location.hash = a.ziel;
        },
        weiterText: "Weiter im Kurs",
        ereignis: (art, daten) => {
          if (art === "start") {
            if (Date.now() - letzterLauf.current < VERSUCH_ABSTAND_MS) return;
            letzterLauf.current = Date.now();
            aktuell.current.melde({ versuch: true });
          } else if (art === "pruefung") aktuell.current.melde({ versuch: true });
          else if (daten?.anzahl === 2) aktuell.current.melde({ geschafft: true });
        },
      });
      spiel.current = neu;
      if (import.meta.env.DEV) (window as unknown as { __spiel?: unknown }).__spiel = neu.demo; // Prüfen im Browser
      await neu.bereit;
      if (weg) return;
      // während des Ladens weitergeblättert
      if (aktuell.current.level.id !== geladen) neu.ladeLevel(aktuell.current.vorgabe());
      meldeKnopf(wurzel, (stand, danach) => {
        const a = aktuell.current;
        meldeFehler({ id: a.kursId, titel: a.kursTitel, level: { id: a.level.id, titel: a.level.titel }, art: "spiel", stand: `${stand}\nAufbau: ${JSON.stringify(spielEntwurf(ablage, a.level.spielLevel))}` }, danach);
      });
      setBereit(true);
    }).catch((e: unknown) => { console.error(e); if (!weg) setFehler(true); });
    return () => { weg = true; spiel.current?.beende(); spiel.current = null; huelle.remove(); setBereit(false); };
  }, [ablage, anlauf]);

  const gezeigt = useRef(level.id);
  useEffect(() => {
    if (gezeigt.current === level.id) return;
    gezeigt.current = level.id;
    letzterLauf.current = 0;
    setSchluss(null);
    if (bereit) spiel.current?.ladeLevel(aktuell.current.vorgabe());
  }, [level.id, bereit]);
  useEffect(() => { if (schluss) weiterEl.current?.focus(); }, [schluss]);

  // Der Aufbau liegt im Browser; mit Konto-Sitzung sichert ihn auch der Server
  useEntwurf(level.id, () => (stand()?.geschafft ? null : spielEntwurf(ablage, level.spielLevel)));

  return (
    <main className="kurs-spiel">
      <h1 className="visually-hidden">{level.titel}</h1>
      <div ref={platz} className="kurs-spiel-platz" hidden={fehler} />
      {!bereit && !fehler && <div className="kurs-spiel-laedt"><Loading /></div>}
      {fehler && (
        <div className="kurs-spiel-laedt">
          <ErrorBox message="Die Maschine konnte nicht geladen werden." onRetry={() => { setFehler(false); setAnlauf((n) => n + 1); }} />
          <p><a href={`#/kurs/${kurs.id}`}>Zurück zum Kurs</a></p>
        </div>
      )}
      {dialog}
      {schluss === level.id && (
        <div className="kurs-spiel-schluss" role="dialog" aria-modal="true" aria-labelledby="kurs-spiel-schluss-h" onKeyDown={(e) => { if (e.key === "Escape") setSchluss(null); }}>
          <div>
            <h2 id="kurs-spiel-schluss-h">Kapitel geschafft</h2>
            <Kapitelschluss kurs={kurs} levelId={level.id} />
            <div className="kurs-knoepfe">
              <a ref={weiterEl} className="button primary big" href={ziel}>{folge ? "Nächstes Level" : "Kurs fertig, zur Übersicht"} <ArrowRight size={20} aria-hidden="true" /></a>
              <button type="button" className="button secondary" onClick={() => setSchluss(null)}>Zurück zur Maschine</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
