import { useEffect, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import { PIXEL_COLOUR_NAMES, targetOf, type PixelSetup, type PixelState } from "../../../course/universes/pixel";
import type { UniverseViewProps } from "./UniverseView";
import Pixel2D from "./Pixel2D";
import type { Kasten } from "./pixelAufbau";
import { PixelSzene } from "./pixelSzene";
import PixelZettel, { zettelUmfang } from "./PixelZettel";
import "./pixel.css";

/** Zielbild als Text für Vorlesehilfen: „Zeile 0: schwarz, leer, rot …“ */
const zielText = (setup: PixelSetup): string =>
  `Zielbild. ${targetOf(setup)
    .map((zeile, row) => `Zeile ${row}: ${zeile.map((c) => (c ? PIXEL_COLOUR_NAMES[c] : "leer")).join(", ")}.`)
    .join(" ")}`;

/** Der Malroboter im Atelier (3D). Szene und Bewegung stehen in pixelSzene.ts; ohne WebGL zeigt Pixel2D dieselbe Welt gezeichnet. */
export default function PixelView(props: UniverseViewProps) {
  const { task, state, speed, onAnimationBusyChange, onReady } = props;
  const host = useRef<HTMLDivElement>(null);
  const szene = useRef<PixelSzene | null>(null);
  const [ohneWebGL, setOhneWebGL] = useState(false);
  const [zettel, setZettel] = useState<{ kasten: Kasten; massstab: number } | null>(null);
  const setup = task.universeSetup as PixelSetup;
  const initial = useMemo(() => createState(task).universe as PixelState, [task]);
  const current = (state.universe ?? initial) as PixelState;
  const ziel = useMemo(() => zielText(setup), [setup]);

  // Eine Szene je Aufgabenrunde
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const gebaut = PixelSzene.baue(element, setup, initial, { ...zettelUmfang(setup), variablen: task.available.includes("set") && !Object.keys(state.variables).length }, (kasten, massstab) => setZettel(kasten && { kasten, massstab }));
    if (!gebaut) {
      setOhneWebGL(true);
      return;
    }
    szene.current = gebaut;
    onReady?.(true);
    const observer = new ResizeObserver(gebaut.richteEin);
    observer.observe(element);
    return () => {
      observer.disconnect();
      szene.current = null;
      onReady?.(false);
      gebaut.raeume();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  // Neuer Stand: den Schritt vom zuletzt gezeigten aus vorführen
  useEffect(
    () => szene.current?.spiele(current, state.steps, speed, onAnimationBusyChange),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current, task],
  );

  if (ohneWebGL) return <Pixel2D {...props} />;
  return (
    <div className="pixel3d-view w-voll">
      <div
        ref={host}
        className="pixel3d-canvas"
        role="img"
        aria-label={`Leinwand in 3D mit ${current.cols} mal ${current.rows} Feldern, Roboter auf Spalte ${current.x}, Zeile ${current.y}`}
      />
      <div className="pixel-vorlesen" role="img" aria-label={ziel} />
      {zettel && (
        <PixelZettel
          setup={setup}
          style={{ left: zettel.kasten.x * zettel.massstab, top: zettel.kasten.y * zettel.massstab, maxWidth: zettel.kasten.b, scale: String(zettel.massstab) }}
        />
      )}
    </div>
  );
}
