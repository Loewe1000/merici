import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import type { NetzSetup, NetzState } from "../../../course/universes/netz";
import NetzBuehne from "./NetzBuehne";
import NetzKarten from "./NetzKarten";
import NetzProtokoll from "./NetzProtokoll";
import { kartenNeben, kartenUnten, mehrereServer } from "./netzOrte";
import type { UniverseViewProps } from "./UniverseView";
import "./netz.css";

/** Karten und Kartenteile mit eigener Überschrift */
const TEILE = ".netz-karte:not(:has(> div > h3)), .netz-karte > div:has(> h3)";

/**
 * Netzwerkzentrale: Das Diorama (NetzBuehne) füllt den Rahmen, davor liegen Tabellen und Streifen als Papierkarten. Die Ansicht rechnet
 * nichts nach: Sie zeigt den Zustand der Welt und das letzte Ereignis (`state.letzte`). Ist das Bild flach, liegen die Karten rechts neben
 * dem Diorama (bei hohen Karten immer, bei breiten Szenen nie); ist es schmal (Handy), stehen sie darunter und rollen dort.
 */
export default function NetzView({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as NetzSetup;
  const initial = useMemo(() => createState(task).universe as NetzState, [task]);
  const welt = (state.universe ?? initial) as NetzState;
  const rahmen = useRef<HTMLDivElement>(null);
  const karten = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<"unten" | "neben" | "gestapelt">("unten");
  const busy = useCallback((an: boolean) => onAnimationBusyChange(an), [onAnimationBusyChange]);

  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);

  // Reicht der Platz nicht: am Rand weich ausblenden und den Teil ins Bild holen, der sich gerade geändert hat. Nur die Karten rollen, das
  // Diorama bleibt stehen.
  const texte = useRef<{ text: string; zeilen: string[] }[]>([]);
  const ziel = useRef<HTMLElement | null>(null);
  const blende = useCallback(() => {
    const k = karten.current;
    if (!k) return;
    k.dataset.mehr = String(k.scrollHeight - k.scrollTop - k.clientHeight > 4);
    k.dataset.oben = String(k.scrollTop > 4);
  }, []);
  const rolle = useCallback(() => {
    const [k, z] = [karten.current, ziel.current];
    if (!k) return;
    if (z && k.scrollHeight > k.clientHeight + 4) {
      const lage = (e: HTMLElement) => e.getBoundingClientRect().top - k.getBoundingClientRect().top + k.scrollTop;
      // So wenig wie möglich rollen. Passt der Anfang der Karte mit hinein, ist er zu sehen.
      const oben = lage(z);
      const unten = oben + z.offsetHeight + 12 - k.clientHeight;
      const anfang = lage(z.closest<HTMLElement>(TEILE) ?? z) - 6;
      k.scrollTop = unten <= anfang ? Math.min(Math.max(k.scrollTop, unten), anfang) : Math.min(Math.max(k.scrollTop, unten), oben - 6);
    }
    blende();
  }, [blende]);
  useEffect(() => {
    const k = karten.current;
    if (!k) return;
    const vorher = texte.current;
    const teile = [...k.querySelectorAll<HTMLElement>(TEILE)].map((e) => ({ e, zeilen: [...e.querySelectorAll<HTMLElement>("li, dd, tr")] }));
    texte.current = teile.map(({ e, zeilen }) => ({ text: e.textContent ?? "", zeilen: zeilen.map((z) => z.textContent ?? "") }));
    // Haben sich mehrere geändert, zählt der oberste, darin die erste geänderte Zeile. Bei DHCP bleiben immer die Adressen im Bild.
    const i = teile.map((_, n) => n).filter((n) => (setup.dienst !== "dhcp" || teile[n].e.querySelector(".ist-adressen")) && vorher[n] && vorher[n].text !== texte.current[n].text).sort((a, b) => teile[a].e.getBoundingClientRect().top - teile[b].e.getBoundingClientRect().top)[0];
    if (state.steps === 0) {
      ziel.current = null;
      k.scrollTop = 0;
    } else if (i !== undefined) ziel.current = teile[i].zeilen.find((_, n) => vorher[i].zeilen[n] !== texte.current[i].zeilen[n]) ?? teile[i].e;
    rolle();
  }, [setup, welt, state.steps, rolle]);

  // Der Bildausschnitt bleibt über den Karten frei (`--w-unten`, siehe stage3d.ts).
  useEffect(() => {
    const [r, k] = [rahmen.current, karten.current];
    if (!r || !k) return undefined;
    let vorher = "";
    let jetzt: typeof form = "unten";
    let hoch = 0;
    setForm("unten");
    const miss = () => {
      const oben = parseFloat(getComputedStyle(r).getPropertyValue("--w-oben")) || 58;
      const frei = r.clientHeight - oben;
      const eng = r.clientWidth < 460 || (r.clientWidth < 560 && frei < 330);
      if (jetzt === "unten") hoch = k.scrollHeight + 12;
      // Bei „client“ kommen im Lauf Variablen und Ausgabe dazu, das Bild wird viel flacher: Dort liegt die Grenze höher.
      const grenze = setup.art === "client" ? 300 : 230;
      // Neben und unter dem Diorama wechseln die Karten erst bei deutlichem Unterschied, damit der Lauf nicht springt.
      const neu = eng ? "gestapelt" : kartenNeben(setup) ? "neben" : !kartenUnten(setup) && frei - hoch < (jetzt === "unten" && vorher ? 150 : grenze) ? "neben" : "unten";
      if (neu !== jetzt) { jetzt = neu; setForm(neu); }
      rolle();
      const unten = neu === "unten" ? `${k.offsetHeight + 12}px` : "0px";
      if (unten === vorher) return;
      vorher = unten;
      r.style.setProperty("--w-unten", unten);
      window.dispatchEvent(new Event("weltrand"));
    };
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(r);
    beobachter.observe(k);
    miss();
    return () => beobachter.disconnect();
  }, [setup, rolle]);

  return (
    <div ref={rahmen} className={`netz-view w-voll art-${setup.art} ist-${form}${(setup.ports?.length ?? 0) > 3 || mehrereServer(setup) ? " ist-viele" : ""}`}>
      <NetzBuehne setup={setup} state={welt} start={state.steps === 0} geschafft={state.status === "success"} speed={speed} ausgabe={setup.art === "ausgabe" ? state.output[0] : undefined} anteil={form !== "neben" ? 1 : mehrereServer(setup) ? 0.6 : 0.55} onBusy={busy} />
      <div ref={karten} className="netz-karten" onScroll={blende}>
        {setup.art === "protokoll" ? <NetzProtokoll setup={setup} state={welt} /> : <NetzKarten setup={setup} state={welt} />}
      </div>
    </div>
  );
}
