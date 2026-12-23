// Einheitentastatur: eigene QWERTZ-Bildschirmtastatur für Größen und Einheiten (und Formelzeichen) im MathLive-Feld, unten am
// Bildschirmrand angedockt (Portal, volle Breite). Belegung als Daten in einheitenBelegung.ts, nie von der Aufgabe abhängig.
// Umschalt: einmal = ein Großbuchstabe, zweimal = feststellen. „αβγ“ öffnet die griechische Ebene, langes Drücken (400 ms) eines
// Buchstabens öffnet eine Leiste mit den Alternativen (m → µ, o → ω, …), Auswahl per Antippen, ohne Ziehen.
// Der Fokus bleibt im Feld (pointerdown/mousedown werden abgefangen), keine Autokorrektur, keine automatische Großschreibung.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { MathfieldElement } from "mathlive";
import { abstandVorEinheit, bruchEinfuegen, fuegeGroesseEin } from "./einheitenFeld";
import { BELEGUNG, BELEGUNG_SCHMAL, type Aktion, type Belegung, type Ebene, type Taste } from "./einheitenBelegung";
import "./einheitenTastatur.css";

const LANG_MS = 400;
/** Seitenende bekommt unten so viel Platz, wie die Tastatur hoch ist (html.ek-offen, Wert --ek-hoehe); mehrere Tastaturen zählen mit */
let offeneTastaturen = 0;

interface Props {
  /** das Feld, in das die Tasten schreiben */
  field: RefObject<MathfieldElement | null>;
  /** Element, das über der Tastatur sichtbar bleiben soll (das Feld samt Rahmen) */
  anchor: RefObject<HTMLElement | null>;
  /** nach jeder Taste, die das Feld geändert hat */
  onChange: () => void;
  /** „Prüfen“ (= Eingabetaste) */
  onEnter: () => void;
  /** „Tastatur weg“ */
  onClose: () => void;
  belegung?: Belegung;
}

type Umschalt = "aus" | "einmal" | "fest";

/** letzter Fingertipp auf IRGENDEINE Taste: wechselt eine Taste die Ebene, trifft der nachfolgende Klick schon eine andere Taste */
let letzterZeiger = 0;

export function EinheitenTastatur({ field, anchor, onChange, onEnter, onClose, belegung = BELEGUNG }: Props) {
  const [griechisch, setGriechisch] = useState(false);
  const [umschalt, setUmschalt] = useState<Umschalt>("aus");
  const [lang, setLang] = useState<{ taste: Taste; links: number; unten: number } | null>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const sichtbarRef = useRef<() => void>(() => {});
  /** der Cursor steht in einer Hochzahl, die über die Tasten geöffnet wurde: Ziffern und Minus bleiben darin, jede andere Taste verlässt sie */
  const inHoch = useRef(false);
  const latest = useRef({ onChange, onEnter, onClose });
  latest.current = { onChange, onEnter, onClose };

  const ebene: Ebene = griechisch ? (umschalt === "aus" ? "griechisch" : "griechischGross") : umschalt === "aus" ? "klein" : "gross";

  // Seitenende: Platz unten lassen, Feld über der Tastatur sichtbar halten
  useLayoutEffect(() => {
    const pad = padRef.current;
    if (!pad) return;
    const root = document.documentElement;
    const sichtbar = () => {
      const el = anchor.current;
      if (!el) return;
      el.style.scrollMarginBottom = `${pad.offsetHeight + 16}px`;
      el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    };
    sichtbarRef.current = sichtbar;
    const hoehe = () => { root.style.setProperty("--ek-hoehe", `${pad.offsetHeight}px`); sichtbar(); };
    offeneTastaturen++;
    root.classList.add("ek-offen");
    hoehe();
    const beobachter = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(hoehe);
    beobachter?.observe(pad);
    window.addEventListener("resize", hoehe);
    const el = anchor.current;
    return () => {
      beobachter?.disconnect();
      window.removeEventListener("resize", hoehe);
      if (el) el.style.scrollMarginBottom = "";
      if (--offeneTastaturen <= 0) { offeneTastaturen = 0; root.classList.remove("ek-offen"); root.style.removeProperty("--ek-hoehe"); }
    };
  }, [anchor]);

  // Tippen ins Feld setzt den Cursor neu: die Hochzahl-Merkung gilt nicht mehr
  useEffect(() => {
    const mf = field.current;
    if (!mf) return;
    const vergessen = () => { inHoch.current = false; };
    mf.addEventListener("pointerdown", vergessen);
    return () => mf.removeEventListener("pointerdown", vergessen);
  }, [field]);

  // Leiste mit Alternativen schließt bei jedem Tipp außerhalb
  useEffect(() => {
    if (!lang) return;
    const zu = (event: PointerEvent) => { if (!(event.target as Element | null)?.closest?.(".ek-lang")) setLang(null); };
    document.addEventListener("pointerdown", zu, true);
    return () => document.removeEventListener("pointerdown", zu, true);
  }, [lang]);

  const verlasseHoch = (mf: MathfieldElement) => {
    if (!inHoch.current) return;
    mf.executeCommand("moveToNextChar");
    inHoch.current = false;
  };

  const tun = (aktion: Aktion) => {
    setLang(null);
    switch (aktion.a) {
      case "umschalt": setUmschalt((u) => (u === "aus" ? "einmal" : u === "einmal" ? "fest" : "aus")); return;
      case "ebene": setGriechisch(aktion.ebene === "griechisch"); return;
      case "enter": latest.current.onEnter(); return;
      case "weg": latest.current.onClose(); return;
      case "einfuegen": {
        const mf = field.current;
        if (!mf || !navigator.clipboard?.readText) return;
        // auf dem iPad fragt das System einmal nach („Einfügen“); abgelehnt oder leer: nichts tun
        void navigator.clipboard.readText().then((text) => {
          if (!text.trim()) return;
          fuegeGroesseEin(mf, text);
          mf.focus();
          latest.current.onChange();
        }, () => {});
        return;
      }
    }
    const mf = field.current;
    if (!mf) return;
    mf.focus();
    switch (aktion.a) {
      case "befehl":
        if (aktion.befehl === "deleteBackward") {
          mf.executeCommand("deleteBackward");
          if (inHoch.current && !mf.getValue("latex").includes("^")) inHoch.current = false;
        } else { inHoch.current = false; mf.executeCommand(aktion.befehl); }
        break;
      case "hoch":
        // zweites Antippen in der Hochzahl verlässt sie wieder
        if (inHoch.current) verlasseHoch(mf);
        else { mf.executeCommand("moveToSuperscript"); inHoch.current = true; }
        break;
      case "pot10":
        verlasseHoch(mf);
        mf.insert("\\cdot 10", { format: "latex" });
        mf.executeCommand("moveToSuperscript");
        inHoch.current = true;
        break;
      case "bruch":
        verlasseHoch(mf);
        bruchEinfuegen(mf);
        break;
      case "text":
        if (!/^[0-9-]$/.test(aktion.text)) verlasseHoch(mf);
        if (!/^[0-9-]$/.test(aktion.text)) abstandVorEinheit(mf);
        mf.executeCommand(["typedText", aktion.text]);
        break;
      case "latex":
        if (aktion.latex !== "{,}") verlasseHoch(mf);
        if (/^\\(mu|Omega|degree|%)/.test(aktion.latex)) abstandVorEinheit(mf);
        mf.insert(aktion.latex, aktion.platz ? { format: "latex", selectionMode: "placeholder" } : { format: "latex" });
        break;
    }
    // Umschalt einmal = ein Großbuchstabe
    if (umschalt === "einmal") setUmschalt("aus");
    // Handy: nach einem Zeichen der zweiten Seite („µ“) geht es mit den Buchstaben weiter
    if (griechisch && belegung === BELEGUNG_SCHMAL && (aktion.a === "text" || aktion.a === "latex")) setGriechisch(false);
    latest.current.onChange();
    requestAnimationFrame(() => sichtbarRef.current());
  };

  const langOeffnen = (taste: Taste, rect: DOMRect) => {
    const breite = (taste.lang?.length ?? 1) * 52 + 12;
    const links = Math.max(4, Math.min(window.innerWidth - breite - 4, rect.left + rect.width / 2 - breite / 2));
    setLang({ taste, links, unten: window.innerHeight - rect.top + 6 });
  };

  return createPortal(
    <div
      ref={padRef}
      className="ek-pad"
      role="group"
      aria-label="Einheitentastatur"
      // Fokus bleibt im Feld
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
    >
      {belegung[ebene].map((reihe, r) => (
        <div className="ek-row" key={r}>
          {reihe.map((taste) => (
            <Knopf key={taste.id} taste={taste} umschalt={taste.tun.a === "umschalt" ? umschalt : undefined} onTun={tun} onLang={langOeffnen} />
          ))}
        </div>
      ))}
      {lang && (
        <div className="ek-lang" role="group" aria-label="Weitere Zeichen" style={{ left: lang.links, bottom: lang.unten }}>
          {lang.taste.lang!.map((alt) => (
            <button key={alt.label} type="button" className="ek-key ek-alt" aria-label={alt.name} onClick={() => tun(alt.tun)}>{alt.label}</button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}

function Knopf({ taste, umschalt, onTun, onLang }: { taste: Taste; umschalt?: Umschalt; onTun: (aktion: Aktion) => void; onLang: (taste: Taste, rect: DOMRect) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const gedrueckt = useRef(false);
  const langGeoeffnet = useRef(false);
  const ruhe = () => window.clearTimeout(timer.current);
  useEffect(() => ruhe, []);

  const down = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    gedrueckt.current = true;
    langGeoeffnet.current = false;
    ruhe();
    if (!taste.lang?.length) return;
    timer.current = window.setTimeout(() => {
      langGeoeffnet.current = true;
      if (ref.current) onLang(taste, ref.current.getBoundingClientRect());
    }, LANG_MS);
  };
  const up = (event: React.PointerEvent) => {
    ruhe();
    if (event.button !== 0 || !gedrueckt.current) return;
    gedrueckt.current = false;
    letzterZeiger = Date.now();
    if (langGeoeffnet.current) { langGeoeffnet.current = false; return; }
    onTun(taste.tun);
  };
  const ab = () => { ruhe(); gedrueckt.current = false; };
  // Tastatur und Vorlesen lösen nur click aus; nach einem Fingertipp (pointerup) nicht doppelt
  const klick = () => { if (Date.now() - letzterZeiger > 700) onTun(taste.tun); };

  const aktiv = umschalt === "einmal" || umschalt === "fest";
  const label = taste.tun.a === "umschalt" && umschalt === "fest" ? "⇪" : taste.label;
  return (
    <button
      ref={ref}
      type="button"
      className={"ek-key" + (taste.fn ? " is-fn" : "") + (aktiv ? " is-an" : "") + (umschalt === "fest" ? " is-fest" : "") + (taste.lang ? " hat-lang" : "")}
      style={taste.breit && taste.breit !== 1 ? { flexGrow: taste.breit } : undefined}
      aria-label={taste.name}
      aria-pressed={taste.tun.a === "umschalt" ? aktiv : undefined}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={ab}
      onPointerLeave={ab}
      onClick={klick}
    >
      {/* Bruch als Bruch, nie als Schrägstrich */}
      {taste.tun.a === "bruch" ? <span className="ek-bruch" aria-hidden="true"><i /><i /></span> : label}
    </button>
  );
}
