import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createState } from "../../../course/engine";
import { type KuecheSetup, type KuecheState } from "../../../course/universes/kueche";
import { pageLook } from "../gardenAssets/nutrottoLook";
import { baueKueche, type KuecheSzene, type Lage } from "./kueche3d";
import KuechePlan, { balkenText, hatTeller, planMass } from "./KuechePlan";
import { reducedMotion } from "./stage3d";
import type { UniverseViewProps } from "./UniverseView";
import "./kueche.css";

/**
 * Nutrottos Küche: Die 3D-Küche füllt den Rahmen, davor liegen Rezept und Zeitplan auf zwei Papierstreifen. Beide teilen sich die Höhe so, dass
 * nichts scrollt. Ohne WebGL bleiben die Streifen allein, sie enthalten alles, was für die Aufgabe nötig ist.
 */

/** So lange dauert eine Küchenminute in der Animation (bei Tempo 1). */
const MS_JE_MINUTE = 120;
/** Kurze Handgriffe brauchen wenigstens so lange, damit man sie sieht. */
const MS_HANDGRIFF = 300;
/** Abstand der Streifen zum Rand und Höhe der Leiste mit den Bestellungen */
const RAND = 8;
const LEISTE = 38;

/** Die angezeigte Uhr läuft der Welt-Uhr weich hinterher; solange meldet die Ansicht „beschäftigt“. */
function useUhr(uhr: number, mitHand: boolean, speed: number, onBusy: (busy: boolean) => void) {
  const [zeit, setZeit] = useState(uhr);
  const gezeigt = useRef(uhr);
  const aktuell = useRef({ speed, onBusy, mitHand });
  aktuell.current = { speed, onBusy, mitHand };
  useLayoutEffect(() => {
    const von = gezeigt.current;
    const setze = (wert: number) => {
      gezeigt.current = wert;
      setZeit(wert);
    };
    // Zurücksetzen und „weniger Bewegung“: sofort.
    if (uhr <= von || reducedMotion()) {
      setze(uhr);
      return undefined;
    }
    const { speed: tempo, mitHand: hand } = aktuell.current;
    const dauer = Math.max(hand ? MS_HANDGRIFF : 0, Math.min(1500, (uhr - von) * MS_JE_MINUTE)) / Math.max(tempo, 0.25);
    const start = performance.now();
    let bild = 0;
    let fertig = false;
    const melde = aktuell.current.onBusy;
    melde(true);
    const ende = () => {
      if (!fertig) melde(false);
      fertig = true;
    };
    const takt = (jetzt: number) => {
      const t = Math.min(1, Math.max(0, (jetzt - start) / dauer));
      setze(von + (uhr - von) * t);
      if (t < 1) bild = requestAnimationFrame(takt);
      else ende();
    };
    bild = requestAnimationFrame(takt);
    return () => {
      cancelAnimationFrame(bild);
      ende();
    };
  }, [uhr]);
  return Math.min(zeit, uhr);
}

/** Größe der Bühne und der Rand unter der Leiste mit dem Stand (setzt UniverseView als `--w-oben`) */
function useMass() {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [mass, setMass] = useState({ w: 0, h: 0, oben: 58 });
  useLayoutEffect(() => {
    if (!element) return undefined;
    const miss = () => {
      const oben = parseFloat(getComputedStyle(element.parentElement ?? element).getPropertyValue("--w-oben")) || 58;
      const neu = { w: element.clientWidth, h: element.clientHeight, oben };
      setMass((alt) => (alt.w === neu.w && alt.h === neu.h && alt.oben === neu.oben ? alt : neu));
    };
    // Noch vor dem nächsten Bild übernehmen, sonst zeigt eine neue Höhe einen Augenblick lang den alten Ausschnitt.
    const beobachter = new ResizeObserver(() => flushSync(miss));
    beobachter.observe(element);
    window.addEventListener("weltrand", miss);
    miss();
    return () => {
      beobachter.disconnect();
      window.removeEventListener("weltrand", miss);
    };
  }, [element]);
  return [setElement, mass] as const;
}

export default function KuecheView({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as KuecheSetup;
  const anfang = useMemo(() => createState(task).universe as KuecheState, [task]);
  const welt = (state.universe ?? anfang) as KuecheState;
  const letzter = welt.balken[welt.balken.length - 1];
  const zeit = useUhr(welt.uhr, letzter?.zeile === "nutrotto" && letzter.bis === welt.uhr, speed, onAnimationBusyChange);
  const [ref, mass] = useMass();
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  useEffect(() => setGewaehlt(null), [task, welt.balken.length]);
  const figur = pageLook() === "nutrina" ? "Nutrina" : "Nutrotto";

  const bestellt = zettel(setup, welt, zeit);
  const oben = mass.oben + (bestellt.length ? LEISTE : 0);
  const m = mass.w > 0 && mass.h > 0 ? planMass(setup, mass.w - 2 * RAND, Math.max(120, mass.h - oben - RAND)) : null;
  const unten = m ? m.hoehe + RAND + 4 : 0;

  // ---------------------------------------------------------------- Bühne
  const buehne = useRef<HTMLDivElement>(null);
  const szene = useRef<KuecheSzene | null>(null);
  const [ohneBild, setOhneBild] = useState(false);
  useEffect(() => {
    if (!buehne.current) return undefined;
    const neu = baueKueche(buehne.current, setup);
    szene.current = neu;
    setOhneBild(!neu);
    return () => {
      szene.current = null;
      neu?.dispose();
    };
  }, [setup]);
  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);
  useLayoutEffect(() => {
    const element = buehne.current;
    if (!element || !mass.w) return;
    element.style.setProperty("--w-oben", `${oben}px`);
    element.style.setProperty("--w-unten", `${unten}px`);
    window.dispatchEvent(new Event("weltrand"));
    szene.current?.richte(mass.w, mass.h, { oben, unten });
  }, [mass, oben, unten]);
  const lage: Lage = state.status === "success" ? "geschafft" : state.status === "error" ? "fehler" : state.status === "running" ? "laeuft" : "ruhe";
  // Nach dem Aufbau einer neuen Bühne ist alles einmal zu stellen, danach nur, was sich ändert.
  const gestellt = useRef<KuecheSzene | null>(null);
  useEffect(() => {
    const s = szene.current;
    if (!s) return;
    if (gestellt.current !== s) {
      gestellt.current = s;
      s.richte(mass.w, mass.h, { oben, unten });
    }
    s.tempo(speed);
    s.zeige(welt, zeit, zeit < welt.uhr ? "laeuft" : lage);
  }, [welt, zeit, lage, speed, setup, mass, oben, unten]);

  return (
    <div className={`ku-view w-voll${ohneBild ? " is-ohne-bild w-wand" : ""}`} role="group" aria-label={`Küche, Minute ${welt.uhr}`} ref={ref}>
      <div className="ku-buehne" ref={buehne} aria-hidden="true" />
      <div className="ku-oben" style={{ top: mass.oben }}>
        {bestellt.length > 0 && (
          <ul className="ku-bons" aria-label="Bestellungen">
            {bestellt.map((c, i) => (
              <li key={i} className={c.minute === undefined ? "ku-bon" : "ku-bon is-da"}>
                {c.gericht}
                {c.minute !== undefined && <b>✓ {c.minute}</b>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {m && (
        <div className="ku-unten" style={{ left: RAND, bottom: RAND }}>
          <KuechePlan setup={setup} welt={welt} zeit={zeit} w={mass.w - 2 * RAND} m={m} figur={figur} geschafft={state.status === "success"} gewaehlt={gewaehlt} waehle={setGewaehlt} />
        </div>
      )}
      <ul className="ku-nur-vorlesen">
        {welt.balken.map((b, i) => (
          <li key={i}>{balkenText(b, figur)}</li>
        ))}
      </ul>
    </div>
  );
}

/** Bestellungen mit Häkchen und Servierminute, nur wenn Teller, Plan und „Eingabe“ das nicht schon zeigen. */
function zettel(setup: KuecheSetup, welt: KuecheState, zeit: number) {
  const bons: { gericht: string; minute?: number }[] = [];
  // Teller zählen selbst mit; dann braucht es die Liste nur, wenn die Reihenfolge zählt.
  const zaehlt = !hatTeller(setup) || setup.reihenfolge;
  if (!zaehlt || setup.inputs || setup.mengeUnbekannt || new Set(setup.bestellung).size < 2) return bons;
  const offen = welt.serviert.filter((s) => s.minute <= zeit);
  for (const gericht of setup.bestellung) {
    const i = offen.findIndex((s) => s.gericht === gericht);
    bons.push({ gericht, minute: i < 0 ? undefined : offen.splice(i, 1)[0].minute });
  }
  return bons;
}
