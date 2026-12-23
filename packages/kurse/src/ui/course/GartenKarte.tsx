import type { Task, WorldState } from "../../course/engine";
import { figurName } from "../../course/figur";
import { flagTarget } from "../../course/flag";
import { ICE_LABEL, REED_SITE_LABEL, nutriaCell } from "../../course/nutriaCell";
import { useFigur } from "../../course/useFigur";
import { usesReeds } from "./gardenAssets";
import { BodenBild, NutrottoZeichen, Zeichen, type Boden } from "./GartenZeichen";

const BODEN: Record<string, Boden> = { "~": "wasser", "#": "fels", i: "eis" };

/** Die ganze Gartenwelt als gezeichnete Karte: Ersatz, wenn das Gerät kein WebGL kann. */
export default function GartenKarte({ task, state }: { task: Task; state: WorldState }) {
  const figur = useFigur();
  const facing = ["Norden", "Osten", "Süden", "Westen"][state.direction];
  const reedLook = usesReeds(task);
  const target = flagTarget(task);
  const spalten = Math.max(...task.world.map((row) => row.length));
  return (
    <div
      className="garten-karte"
      style={{
        gridTemplateColumns: `repeat(${spalten}, minmax(0, 1fr))`,
        width: `min(100%, ${spalten * 64}px, calc((var(--focus-height) - 150px) * ${spalten / task.world.length}))`,
      }}
      aria-label="Spielfeld in der 2D-Ansicht"
    >
      {task.world.flatMap((row, z) =>
        [...row].map((tile, x) => {
          const here = state.x === x && state.z === z;
          const key = `${x},${z}`;
          const crushed = state.crushed?.includes(key);
          const bridge = task.bridges?.some(
            (p) => p.x === x && p.z === z,
          );
          const built = state.built?.includes(key);
          const station = task.stations?.find(
            (item) => item.position.x === x && item.position.z === z,
          );
          const serviced =
            station && state.serviced?.includes(station.id);
          const stationLabel = station
            ? {
                beacon: "Laterne",
                garden: "Blumenbeet",
                pickup: "Paketabholung",
                delivery: "Paketlieferung",
              }[station.kind] + (serviced ? ", erledigt" : ", offen")
            : "";
          const lever = task.switches?.find(
            (s) => s.position.x === x && s.position.z === z,
          );
          const gateOwners = task.switches?.filter((s) =>
            s.gates.some((p) => p.x === x && p.z === z),
          );
          const gate = !!gateOwners?.length;
          const gateOpen = gateOwners?.some((s) =>
            state.activated?.includes(s.id),
          );
          const carrot =
            task.carrots.some(
              (point) => point.x === x && point.z === z,
            ) &&
            !state.collected.includes(key) &&
            !crushed;
          const goal = target?.x === x && target.z === z;
          const nutria = nutriaCell(task, state, x, z);
          const label = here
            ? `${figurName(figur)}, Blick nach ${facing}`
            : nutria
              ? nutria.label
              : station
              ? stationLabel
              : crushed
                ? "Zerdrückte Karotte"
                : built
                  ? reedLook
                    ? "Schilfbrücke"
                    : "Brücke"
                  : bridge
                    ? reedLook
                      ? REED_SITE_LABEL
                      : "Hier kannst du eine Brücke bauen"
                    : lever
                      ? "Schalter"
                      : gate
                        ? gateOpen
                          ? "Offenes Tor"
                          : "Geschlossenes Tor"
                        : carrot
                          ? "Karotte"
                          : goal
                            ? "Ziel"
                            : tile === "~"
                              ? "Wasser"
                              : tile === "#"
                                ? "Felsen"
                                : tile === "i"
                                  ? ICE_LABEL
                                  : "Weg";
          const glyph = nutria
            ? nutria.glyph
            : station
              ? {
                  beacon: serviced ? "☀" : "◯",
                  garden: serviced ? "✿" : "♧",
                  pickup: serviced ? "✓" : "📦",
                  delivery: serviced ? "✓" : "▣",
                }[station.kind]
              : crushed
                ? "✹"
                : built
                  ? "≡"
                  : bridge
                    ? reedLook
                      ? "⌇"
                      : "+"
                    : lever
                      ? "⏚"
                      : gate
                        ? gateOpen
                          ? "⌜"
                          : "▥"
                        : carrot
                          ? "🥕"
                          : goal
                            ? "⚑"
                            : "";
          return (
            <div key={key} title={`Feld ${x + 1}, ${z + 1}: ${label}`} className={here ? "garten-karte__hier" : undefined}>
              <svg viewBox="0 0 100 100" role="img" aria-label={label}>
                <BodenBild boden={BODEN[tile] ?? "land"} schach={(x + z) % 2 === 1} />
                <Zeichen glyph={glyph} />
                {here && <NutrottoZeichen richtung={state.direction} />}
              </svg>
            </div>
          );
        }),
      )}
    </div>
  );
}
