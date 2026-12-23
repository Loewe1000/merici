import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  type ComponentType,
  type RefObject,
} from "react";
import type { Task, WorldState } from "../../../course/engine";
import type { UniverseId } from "../../../course/universes";
import "./universes.css";
import "../welt/welt.css";

/**
 * Contract for every world view. `state.universe` holds the world's JSON state.
 * A view reports busy while it animates a transition so the runner waits, and
 * ready once it can show the world.
 */
export interface UniverseViewProps {
  task: Task;
  state: WorldState;
  speed: number;
  onAnimationBusyChange: (busy: boolean) => void;
  onReady?: (ready: boolean) => void;
}

const views: Partial<
  Record<UniverseId, ComponentType<UniverseViewProps>>
> = {
  lager: lazy(() => import("./LagerView")),
  rakete: lazy(() => import("./RaketeView")),
  turtle: lazy(() => import("./TurtleView")),
  pixel: lazy(() => import("./PixelView")),
  musik: lazy(() => import("./MusikView")),
  archiv: lazy(() => import("./ArchivView")),
  automat: lazy(() => import("./AutomatView")),
  haus: lazy(() => import("./HausView")),
  netz: lazy(() => import("./NetzView")),
  ki: lazy(() => import("./KiView")),
  kueche: lazy(() => import("./KuecheView")),
};

export function registerUniverseView(
  id: UniverseId,
  view: ComponentType<UniverseViewProps>,
) {
  views[id] = view;
}

/** Places the world view in the visible part of the stage (beside the editor). */
export default function UniverseView({
  focusArea,
  ...props
}: UniverseViewProps & { focusArea: RefObject<HTMLDivElement | null> }) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = frame.current,
      stage = element?.parentElement;
    if (!element || !stage) return;
    const resize = () => {
      const bounds = stage.getBoundingClientRect();
      const focus = focusArea.current?.getBoundingClientRect() ?? bounds;
      // Status bar, input board and the closed value inspector sit above the
      // world; they may wrap, so the world starts below the lowest of them.
      const bars = [
        ...(focusArea.current?.querySelectorAll(
          ".world-stats, .world-inputs, .state-inspector:not([open]) > summary",
        ) ?? []),
      ];
      const statsBottom = bars.length
        ? Math.max(...bars.map((bar) => bar.getBoundingClientRect().bottom)) -
          focus.top +
          8
        : 58;
      Object.assign(element.style, {
        left: `${focus.left - bounds.left}px`,
        top: `${focus.top - bounds.top}px`,
        width: `${focus.width}px`,
        height: `${focus.height}px`,
      });
      // Freier Rand unter der Leiste: Innenabstand (universes.css) oder, bei randlosen Bühnen, Abstand der Kamera (stage3d.ts)
      const oben = `${Math.max(58, statsBottom)}px`;
      if (element.style.getPropertyValue("--w-oben") !== oben) {
        element.style.setProperty("--w-oben", oben);
        window.dispatchEvent(new Event("weltrand"));
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    if (focusArea.current) observer.observe(focusArea.current);
    for (const bar of focusArea.current?.querySelectorAll(
      ".world-stats, .world-inputs, .state-inspector",
    ) ?? [])
      observer.observe(bar);
    resize();
    return () => observer.disconnect();
  }, [focusArea]);
  const View = props.task.universe ? views[props.task.universe] : undefined;
  return (
    <div ref={frame} className={`universe-frame universe-${props.task.universe}`}>
      {View ? (
        <Suspense fallback={<div className="platform-loading">Welt lädt …</div>}>
          <View {...props} />
        </Suspense>
      ) : (
        <div className="universe-missing">Diese Welt hat noch keine Ansicht.</div>
      )}
    </div>
  );
}
