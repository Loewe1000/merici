import { useEffect, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import type { RaketeSetup, RaketeState } from "../../../course/universes/rakete";
import { misch, verlauf } from "../welt";
import Rakete2D, { FlugHinweise } from "./Rakete2D";
import { ANSTOSS, baueFlugszene, type Flugszene } from "./rakete3d";
import { fahrt, haltePlatz } from "./raketeBuehne";
import RaketeFunkraum from "./RaketeFunkraum";
import { reducedMotion } from "./stage3d";
import type { UniverseViewProps } from "./UniverseView";
import "./rakete.css";

/** Schräglage nach einem Aufprall (Anteil einer vollen Kurve) */
const LIEGT = -0.85;

/** Raketenflug durch das Asteroidenfeld; Funk-Aufgaben zeigen stattdessen den Funkraum an Bord. */
export default function RaketeView(props: UniverseViewProps) {
  return (props.task.universeSetup as RaketeSetup).funk ? <RaketeFunkraum {...props} /> : <Flug {...props} />;
}

function Flug({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const flaeche = useRef<HTMLDivElement>(null);
  const zeile = useRef<HTMLDivElement>(null);
  const szene = useRef<Flugszene | null>(null);
  const gezeigt = useRef<RaketeState | null>(null);
  const tempo = useRef(speed);
  tempo.current = speed;
  const [ersatz, setErsatz] = useState(false);
  // Beim Bauen zeigt die Ansicht das ganze Feld, solange die Zellen groß genug sind (sonst die nächsten Reihen von hinten); läuft das
  // Programm, fährt sie nur dann hinter der Rakete mit, wenn das Feld sonst zu klein würde. Der Schalter überstimmt das bis zum nächsten Start oder Zurücksetzen.
  const [wahl, setWahl] = useState<boolean | null>(null);
  const [uebersicht, setUebersicht] = useState(true);
  const [planbar, setPlanbar] = useState(true);
  const bauen = state.steps === 0;
  useEffect(() => setWahl(null), [bauen, task]);
  const anfang = useMemo(() => createState(task).universe as RaketeState, [task]);
  const setup = task.universeSetup as RaketeSetup;
  const stand = (state.universe ?? anfang) as RaketeState;
  const oben = anfang.field.length - 1;
  const sterneSoll = setup.stars === "all" ? anfang.field.join("").split("*").length - 1 : (setup.stars ?? 0);

  // Szene einmal pro Aufgabe aufbauen.
  useEffect(() => {
    const element = flaeche.current;
    if (!element) return;
    const platz = haltePlatz(element, zeile.current);
    const w = baueFlugszene(element, setup, anfang);
    if (!w) {
      platz();
      setErsatz(true);
      return;
    }
    szene.current = w;
    gezeigt.current = null;
    if (bauen ? !w.planbar() : !w.passtGanz()) w.setzeBlende(0);
    setUebersicht(w.blende === 1);
    setPlanbar(w.planbar());
    w.beiMass(() => setPlanbar(w.planbar()));
    onReady?.(true);
    return () => {
      szene.current = null;
      platz();
      w.dispose();
      onReady?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Nach dem Andocken zeigt die Ansicht wieder den ganzen Weg.
  useEffect(() => {
    if (szene.current) setUebersicht(wahl ?? (bauen ? planbar : stand.docked || szene.current.passtGanz()));
  }, [wahl, bauen, planbar, stand.docked, task]);

  // „Ganzes Feld“ ein- und ausblenden.
  useEffect(() => {
    const w = szene.current;
    const ziel = uebersicht ? 1 : 0;
    if (!w || w.blende === ziel) return;
    const von = w.blende;
    void w.regie.fahre(700, (t) => w.setzeBlende(misch(von, ziel, t)), { name: "blick" });
  }, [uebersicht]);

  // Vom gezeigten zum neuen Zustand fliegen.
  useEffect(() => {
    const w = szene.current;
    if (!w) return;
    const von = gezeigt.current;
    const nach = stand;
    const ruhig = reducedMotion();
    const stelle = (s: RaketeState) => {
      if (szene.current !== w) return; // die Szene ist schon abgebaut
      w.zeigeSterne(s);
      // Nach einem Aufprall liegt die Rakete schief in ihrer Zelle und raucht; die Zelle, in die sie wollte, trägt den Zackenkranz.
      const c = s.crash;
      w.schub(c ? 0 : s.docked ? 0.12 : 0.3);
      w.markiere(c ?? null);
      w.ruettle(-1, -1, 0);
      w.wackle(0);
      w.neige(c ? LIEGT : 0, c ? 0.12 : 0);
      if (s.row === 0 && s.moves === 0) w.spur.leere();
      w.spur.steht(s.lane, s.row);
      w.stelleRakete(s.lane, s.row);
      w.fahreZu(s.row);
      if (ruhig) w.stage.render(); // sonst zeichnet die Regie
      gezeigt.current = structuredClone(s);
    };
    // Die Figur im Bullauge freut sich über Sterne und die Station und erschrickt beim Aufprall.
    if (von && nach.crash && !von.crash) w.pilot.react("scared", 0.32);
    else if (von && (nach.stars > von.stars || (nach.docked && !von.docked))) w.pilot.react("happy", 0.15);
    else w.pilot.react("idle");
    if (ruhig) w.pilot.tick(0);

    const gleicherOrt = !!von && von.row === nach.row && von.lane === nach.lane;
    const prallt = gleicherOrt && !!nach.crash && !von.crash;
    const steigt = !!von && nach.row === von.row + 1 && Math.abs(nach.lane - von.lane) <= 1;
    if (!von || ruhig || state.steps === 0 || !(prallt || steigt)) {
      stelle(nach);
      return;
    }

    onAnimationBusyChange(true);
    w.schub(1);
    const fertig = () => {
      stelle(nach);
      onAnimationBusyChange(false);
    };
    const takt = 1 / Math.max(tempo.current, 0.25);
    if (prallt) {
      const c = nach.crash!;
      let geknallt = false;
      w.neige(c.lane - nach.lane, 0.1);
      return fahrt(w.regie, "flug", 720 * takt, (t) => {
        const hin = Math.min(1, t / 0.4);
        const danach = Math.max(0, (t - 0.4) / 0.6);
        // hinfliegen, anstoßen, in die eigene Zelle zurückprallen
        const f = hin < 1 ? ANSTOSS * hin * hin : ANSTOSS * (1 - danach) ** 3 - Math.sin(danach * Math.PI) * 0.1;
        w.stelleRakete(misch(nach.lane, c.lane, f), nach.row + f);
        w.fahreZu(nach.row + Math.max(0, f) * 0.6);
        if (hin < 1) return;
        if (!geknallt) {
          geknallt = true;
          w.schub(0);
          w.markiere(c);
          w.knall(c);
        }
        const kraft = (1 - danach) ** 2;
        w.neige(LIEGT * danach + Math.sin(danach * 22) * kraft * 0.9, 0.12 * danach - 0.25 * kraft);
        w.ruettle(c.row, c.lane, kraft);
        w.wackle(kraft);
      }, fertig);
    }

    const seite = nach.lane - von.lane;
    const sammelt = nach.stars > von.stars;
    let gefunkelt = false;
    w.zeigeSterne(von);
    w.neige(seite, 0.07);
    return fahrt(w.regie, "flug", 380 * takt, (t) => {
      // sanft an und aus, dazwischen gleichmäßig: Mehrere Befehle hintereinander wirken wie ein Flug
      const e = misch(t, verlauf.weich(t), 0.55);
      const [l, r] = [von.lane + seite * verlauf.weich(t), von.row + e];
      w.stelleRakete(l, r);
      w.spur.fliegt(l, r);
      w.fahreZu(r);
      if (t > 0.6) w.neige(0);
      if (!sammelt || t < 0.35) return;
      const s = (t - 0.35) / 0.65;
      w.sammle(nach.row, nach.lane, s);
      if (s > 0.55 && !gefunkelt) {
        gefunkelt = true;
        w.funken(nach.row, nach.lane);
      }
    }, (abbruch) => {
      fertig();
      if (!abbruch && szene.current === w && nach.docked && !von.docked) w.gruss();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stand, task]);

  if (ersatz) return <Rakete2D task={task} state={state} speed={speed} onAnimationBusyChange={onAnimationBusyChange} onReady={onReady} />;
  return (
    <div className="rakete-view w-voll">
      <div
        ref={flaeche}
        className="rakete3d-canvas"
        role="img"
        aria-label={`Raketenflug in 3D: Spur ${stand.lane}, Reihe ${stand.row} von ${oben}, ${stand.stars} Sterne${stand.docked ? ", angedockt" : ""}${stand.crash ? ", zusammengestoßen" : ""}`}
      />
      <div ref={zeile} className="w-auf-buehne rakete-zeile">
        <FlugHinweise station={setup.station} sterne={stand.stars} soll={sterneSoll} />
        <button
          type="button"
          className="rakete-schalter"
          aria-pressed={uebersicht}
          title={uebersicht ? "Wieder hinter der Rakete mitfliegen" : "Die ganze Bahn von oben zeigen"}
          onClick={() => setWahl(!uebersicht)}
        >
          {uebersicht ? "Mitfliegen" : "Ganzes Feld"}
        </button>
      </div>
    </div>
  );
}
