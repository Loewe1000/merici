import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import {
  mitTemps,
  pruefeTakt,
  regelInfo,
  sollListe,
  type AktorName,
  type HausSetup,
  type HausState,
  type Sensor,
} from "../../../course/universes/haus";
import { createStage } from "./stage3d";
import type { UniverseViewProps } from "./UniverseView";
import { Kette, Taktplan, zahlText, type AktorWert, type TaktZeile } from "./HausLeiste";
import { HausRueckfall } from "./HausRueckfall";
import { ordneSchilder } from "./hausSchilder";
import { HausSzene, type HausStand } from "./hausSzene";
import type { Geraet } from "./hausModelle";
import "./haus.css";

/**
 * Smarthaus: ein aufgeschnittenes Puppenhaus in 3D (Szene in hausSzene.ts, Modelle in hausModelle.ts) mit Sensoren (Eingabe) und
 * Aktoren (Ausgabe). Darüber schwebt die Kette Eingabe, Programm, Ausgabe (nur die Werte, die das Level braucht), darunter die
 * Tabelle der Takte mit einem Häkchen oder Kreuz je Takt. Geräte ohne Bezug zum Level treten zurück. Die Szene fährt jede Änderung
 * unterbrechbar an, darum wartet der Lauf nicht auf sie.
 */

const SCHILDER: { name: Geraet; text: string; art: "sensor" | "aktor"; seiten: ("unten" | "oben" | "links" | "rechts")[] }[] = [
  { name: "regen", text: "Regensensor", art: "sensor", seiten: ["rechts", "oben", "links", "unten"] },
  { name: "hell", text: "Lichtsensor", art: "sensor", seiten: ["links", "oben", "rechts", "unten"] },
  { name: "fenster", text: "Fenster", art: "aktor", seiten: ["unten", "oben", "links", "rechts"] },
  { name: "temp", text: "Thermometer", art: "sensor", seiten: ["unten", "oben", "rechts", "links"] },
  { name: "bewegung", text: "Bewegungsmelder", art: "sensor", seiten: ["rechts", "unten", "oben", "links"] },
  { name: "stunde", text: "Uhr", art: "sensor", seiten: ["unten", "rechts", "links", "oben"] },
  { name: "tuer", text: "Türkontakt", art: "sensor", seiten: ["unten", "rechts", "links", "oben"] },
  { name: "lampe", text: "Lampe", art: "aktor", seiten: ["unten", "rechts", "links", "oben"] },
  { name: "heizung", text: "Heizung", art: "aktor", seiten: ["unten", "rechts", "links", "oben"] },
  { name: "anzeige", text: "Anzeige", art: "aktor", seiten: ["unten", "oben", "links", "rechts"] },
  { name: "alarm", text: "Alarm", art: "aktor", seiten: ["links", "rechts", "oben", "unten"] },
];

export default function HausView({ task, state, speed, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as HausSetup;
  const initial = useMemo(() => createState(task).universe as HausState, [task]);
  const welt = (state.universe ?? initial) as HausState;
  const wurzel = useRef<HTMLDivElement>(null);
  const buehne = useRef<HTMLDivElement>(null);
  const szene = useRef<HausSzene | null>(null);
  const [flach, setFlach] = useState(false);

  const n = setup.takte.length;
  const mehrere = n > 1;
  const jetzt = Math.min(welt.takt, n - 1);
  const echt = mitTemps(setup, welt.temps);
  const m = echt.takte[jetzt];
  const info = regelInfo(setup);
  const fertig = state.status === "success" || state.status === "error";
  const { aktoren } = welt;

  // Ergebnis je Takt: abgeschlossene durch warte(); der letzte laufende Takt zählt, wenn das Programm beendet ist.
  const takte: TaktZeile[] = echt.takte.map((messwerte, t) => {
    let stand: TaktZeile["stand"] = "offen";
    if (t < welt.ergebnis.length) stand = welt.ergebnis[t].ok ? "ok" : "falsch";
    else if (fertig && t === welt.takt && t === n - 1) stand = pruefeTakt(echt, t, aktoren).length ? "falsch" : "ok";
    return { stand, messwerte, fehler: stand === "falsch" ? welt.ergebnis[t]?.fehler[0] : undefined, tempOffen: !!setup.wirkung && t > jetzt };
  });

  // Nur das, was das Level braucht: Sensoren aus der Regel, Aktoren, die sich im Tag ändern (oder gerade falsch stehen).
  const sensorRel = new Set<Sensor>(info.zeigt);
  const soll = sollListe(setup);
  const aktorRel = new Set<AktorName>(info.variiert);
  for (const name of Object.keys(aktoren) as AktorName[])
    if (soll.some((x) => x[name] !== initial.aktoren[name]) || aktoren[name] !== initial.aktoren[name]) aktorRel.add(name);
  const alle: AktorWert[] = [
    { schluessel: "lampe", name: "Lampe", wert: aktoren.lampe ? "an" : "aus", an: aktoren.lampe },
    { schluessel: "heizung", name: "Heizung", wert: aktoren.heizung ? "an" : "aus", an: aktoren.heizung },
    { schluessel: "fenster", name: "Fenster", wert: aktoren.fenster ? "auf" : "zu", an: aktoren.fenster },
    { schluessel: "alarm", name: "Alarm", wert: aktoren.alarm ? "an" : "aus", an: aktoren.alarm },
    { schluessel: "anzeige", name: "Anzeige", wert: zahlText(aktoren.anzeige), an: aktoren.anzeige !== null },
  ];
  const flurlampe = info.zeigt.includes("bewegung") && info.variiert.includes("lampe");
  /** Bestimmt die Bauweise der Szene; nur wenn sie sich ändert, entsteht das Haus neu. */
  const bauart = [[...sensorRel].join(), [...aktorRel].sort().join(), flurlampe].join("|");

  const stand: HausStand = { messwerte: m, aktoren, text: aktoren.anzeige === null ? "" : zahlText(aktoren.anzeige) };
  const aktuell = useRef({ stand, takt: welt.takt, speed });
  aktuell.current = { stand, takt: welt.takt, speed };

  /** Schildchen an ihre Geräte setzen (nach jeder Änderung der Sicht) */
  const beschrifte = useCallback(() => {
    const [w, s, b] = [wurzel.current, szene.current, buehne.current];
    if (!w || !s || !b) return;
    const oben = parseFloat(b.style.getPropertyValue("--w-oben")) || 0;
    const unten = parseFloat(b.style.getPropertyValue("--w-unten")) || 0;
    const schilder = [...w.querySelectorAll<HTMLElement>(".haus-schild")].sort((a, c) => Number(a.dataset.egal) - Number(c.dataset.egal));
    const raeume = [...w.querySelectorAll<HTMLElement>(".haus-raum")].map((e) => {
      const { x, y } = s.raumOrt(e.dataset.raum as "wohnen" | "flur");
      const [b, h] = [e.offsetWidth, e.offsetHeight];
      const feld = { x: Math.round(x - b / 2), y: Math.round(y - h / 2), b, h };
      e.style.transform = `translate(${feld.x}px, ${feld.y}px)`;
      return feld;
    });
    const orte = ordneSchilder(
      schilder.map((e) => ({ geraet: s.feld(e.dataset.geraet as Geraet), b: e.offsetWidth, h: e.offsetHeight, seiten: SCHILDER.find((x) => x.name === e.dataset.geraet)!.seiten, verzichtbar: e.dataset.egal === "1" })),
      { x: 6, y: oben + 2, b: b.clientWidth - 12, h: b.clientHeight - oben - unten - 6 },
      [...s.figurFelder(), ...raeume],
    );
    schilder.forEach((e, i) => {
      const o = orte[i];
      e.style.visibility = o ? "visible" : "hidden";
      if (o) e.style.transform = `translate(${o.x}px, ${o.y}px)`;
    });
  }, []);

  // Freie Fläche der Szene: unter der Kette, über der Tabelle
  useLayoutEffect(() => {
    const w = wurzel.current;
    const b = buehne.current;
    if (!w || !b) return;
    const miss = () => {
      const kette = w.querySelector<HTMLElement>(".haus-kette")!;
      const plan = w.querySelector<HTMLElement>(".haus-plan");
      const oben = `${kette.offsetTop + kette.offsetHeight + 4}px`;
      const unten = `${plan ? w.clientHeight - plan.offsetTop + 4 : 8}px`;
      if (b.style.getPropertyValue("--w-oben") === oben && b.style.getPropertyValue("--w-unten") === unten) return;
      b.style.setProperty("--w-oben", oben);
      b.style.setProperty("--w-unten", unten);
      window.dispatchEvent(new Event("weltrand"));
    };
    miss();
    const beobachter = new ResizeObserver(miss);
    for (const e of [w, ...w.querySelectorAll(".haus-kette, .haus-plan")]) beobachter.observe(e);
    window.addEventListener("weltrand", miss);
    return () => {
      beobachter.disconnect();
      window.removeEventListener("weltrand", miss);
    };
  }, [mehrere, flach]);

  // Haus bauen: einmal je Bauart, nicht je Runde
  const zuletzt = useRef<unknown>(null);
  useEffect(() => {
    const element = buehne.current;
    if (!element) return;
    const stage = createStage(element, { background: "#cfeaf0", rotate: "limited", randlos: true });
    if (!stage) {
      setFlach(true);
      return;
    }
    const neu = new HausSzene(stage, { sensoren: sensorRel, aktoren: aktorRel, flurlampe }, beschrifte);
    szene.current = neu;
    zuletzt.current = null;
    void document.fonts?.ready.then(() => szene.current === neu && beschrifte());
    return () => {
      szene.current = null;
      neu.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.id, bauart]);

  // Neuer Stand: weich anfahren, bei einer neuen Runde oder neuem Haus sofort zeigen
  useEffect(() => {
    const s = szene.current;
    if (!s) return;
    const { stand: neu, takt, speed: tempo } = aktuell.current;
    s.zeige(neu, takt, tempo, zuletzt.current !== task);
    zuletzt.current = task;
  }, [task, welt, m, bauart]);

  useEffect(() => {
    szene.current?.reagiere(state.status === "success" ? "geschafft" : state.status === "error" ? "fehler" : null);
  }, [state.status, bauart]);

  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);

  const lage = `Lampe ${aktoren.lampe ? "an" : "aus"}, Heizung ${aktoren.heizung ? "an" : "aus"}, Fenster ${aktoren.fenster ? "auf" : "zu"}, Alarm ${aktoren.alarm ? "an" : "aus"}, Anzeige ${zahlText(aktoren.anzeige)}`;
  return (
    <div ref={wurzel} className="haus-view w-voll" role="group" aria-label={`Smarthaus, Takt ${jetzt + 1} von ${n}, ${m.stunde} Uhr`}>
      <div ref={buehne} className="universe-canvas haus-buehne" role="img" aria-label={`Aufgeschnittenes Haus mit Wohnzimmer und Flur. ${lage}.`}>
        {flach && <HausRueckfall m={m} aktoren={aktoren} sensorRel={sensorRel} aktorRel={aktorRel} />}
      </div>
      {!flach && (
        <div className="haus-schilder" aria-hidden="true">
          <span className="haus-raum" data-raum="wohnen">Wohnzimmer</span>
          <span className="haus-raum" data-raum="flur">Flur</span>
          {SCHILDER.map(({ name, text, art }) => {
            const egal = !sensorRel.has(name as Sensor) && !aktorRel.has(name as AktorName);
            const an = art === "aktor" && alle.find((a) => a.schluessel === name)!.an;
            return (
              <span key={name} className={`haus-schild is-${art}${egal ? " is-egal" : ""}${an ? " is-an" : ""}`} data-geraet={name} data-egal={egal ? 1 : 0}>
                {text}
              </span>
            );
          })}
        </div>
      )}
      <Kette m={m} sensoren={sensorRel} aktoren={alle.filter((a) => aktorRel.has(a.schluessel))} />
      {mehrere && <Taktplan takte={takte} jetzt={jetzt} sensoren={sensorRel} />}
    </div>
  );
}
