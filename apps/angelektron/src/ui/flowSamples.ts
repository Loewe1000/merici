// Handgebaute Beispiele für das Energieflussdiagramm (t: "flow", Logik src/content/flow.ts, Ansicht src/ui/content/flow.tsx) –
// für die Entwickler-Vorschau (#/dev) und die Galerie (#/dev/galerie). Je Lückenart ein Beispiel (Pfeil, Kästchen, Umgebung,
// Fehlersuche), dazu die Ketten aus dem Unterricht (docs/physik/MATERIAL-ENERGIE-7.md, 3.3–3.6). Reine Daten, ohne Browser prüfbar.
import type { Content, FlowBox, Step } from "../content";
import { deviceSelect, energySelect, envChoice } from "../content/flow";
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";

type Flow = Extract<Content, { t: "flow" }>;
const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });
const box = (name: string | FlowBox["name"], extra: Partial<FlowBox> = {}): FlowBox => ({ name, ...extra });

/** alle Energiearten des Unterrichts außer Kernenergie (Auswahl am Pfeil) */
const ALL = ["chemisch", "elektrisch", "bewegung", "strahlung", "thermisch", "hoehe", "spann", "schall"] as const;
const SOME = ["chemisch", "elektrisch", "bewegung", "strahlung", "thermisch"] as const;

// 1. Taschenlampe mit Batterie: der Pfeil zwischen Batterie und Lampe ist gesucht (Stufe 1: Bild und Animation als Stütze)
const torch: Flow = {
  t: "flow",
  animate: "solved",
  chain: [
    "chemisch",
    box("Batterie", { storage: true, sub: "(Speicher)" }),
    energySelect("elektrisch", [...SOME], [{ option: "chemisch", message: "Die Batterie speichert chemische Energie – aber hier fließt Energie von der Batterie zur Lampe.", tag: "Speicher" }]),
    box("Glühlampe", { env: ["thermisch"] }),
    "strahlung",
  ],
};

// 2. Solarauto: das Kästchen „Elektromotor“ ist gesucht (Wandler wählen, mit Bild); Motor ↔ Generator ist die typische Verwechslung
const solarCar: Flow = {
  t: "flow",
  animate: "solved",
  chain: [
    "strahlung",
    box("Solarzelle", { env: ["thermisch"] }),
    "elektrisch",
    box(deviceSelect("Elektromotor", ["Elektromotor", "Generator", "Glühlampe", "Heizplatte"], [{ option: "Generator", message: "Ein Generator macht aus Bewegung elektrische Energie. Hier ist es umgekehrt: Aus elektrischer Energie wird Bewegung.", tag: "Motor ↔ Generator", code: "ener.motor-generator" }]), { env: ["thermisch", "schall"] }),
    "bewegung",
    box("Auto", { sub: "(fährt bergauf)", picture: "auto" }),
    "hoehe",
  ],
};

// 3. Wasserkraftwerk: alle Pfeile beschriften (Auswahl aus allen Energiearten)
const hydro: Flow = {
  t: "flow",
  animate: "solved",
  chain: [
    "hoehe",
    box("Wasserrad", { sub: "(Turbine)" }),
    energySelect("bewegung", [...ALL]),
    box("Generator"),
    energySelect("elektrisch", [...ALL], [{ option: "thermisch", message: "Zwischen Generator und Herdplatte fließt elektrische Energie. Die thermische Energie entsteht erst in der Herdplatte.", tag: "Pfeil verwechselt" }]),
    box("Herdplatte"),
    "thermisch",
  ],
};

// 4. Kerze: zwei Ausgänge am Ende (thermische Energie und Strahlungsenergie), der zweite ist gesucht
const candle: Flow = {
  t: "flow",
  animate: "solved",
  chain: [
    "chemisch",
    box("Kerze"),
    ["thermisch", energySelect("strahlung", [...SOME], [{ option: "elektrisch", message: "Eine Kerze braucht keinen Strom. Denk an das Licht der Flamme.", tag: "elektrisch" }])],
  ],
};

// 5. Kurbel-Taschenlampe: lange Kette, Energie an die Umgebung bei jedem Wandler; der Pfeil zwischen Dynamo und Lampe ist gesucht
const crank: Flow = {
  t: "flow",
  animate: "always",
  chain: [
    "chemisch",
    box("Muskel", { env: ["thermisch"] }),
    "bewegung",
    box("Dynamo", { env: ["thermisch", "schall"] }),
    energySelect("elektrisch", [...SOME], [{ option: "thermisch", message: "Zwischen Dynamo und Lampe fließt elektrische Energie. Die thermische Energie des Dynamos geht an die Umgebung (der gestrichelte Pfeil).", tag: "thermisch statt elektrisch", code: "ener.dynamo-lampe" }]),
    box("Glühlampe", { env: ["thermisch"] }),
    "strahlung",
  ],
};

// 6. Speicher zweimal: „Akku (wird geladen)“ und „Akku (gibt ab)“; der Pfeil dazwischen trägt die gespeicherte Energieart
const accu: Flow = {
  t: "flow",
  animate: "solved",
  chain: [
    "bewegung",
    box("Windkraftanlage", { env: ["thermisch", "schall"] }),
    "elektrisch",
    box("Akku", { sub: "(wird geladen)", storage: true, picture: "batterie" }),
    energySelect("chemisch", [...SOME], [{ option: "elektrisch", message: "Der Akku speichert nicht elektrische, sondern chemische Energie.", tag: "Speicherart", code: "ener.akku-elektrisch" }]),
    box("Akku", { sub: "(gibt ab)", storage: true, picture: "batterie" }),
    "elektrisch",
    box("Lampe", { env: ["thermisch"] }),
    "strahlung",
  ],
};

// 7. Kästchen als Lücke: Welcher Wandler passt zu Strahlungsenergie → elektrische Energie?
const pickDevice: Flow = {
  t: "flow",
  animate: "solved",
  chain: ["strahlung", box(deviceSelect("Solarzelle", ["Solarzelle", "Glühlampe", "Elektromotor", "Generator"])), "elektrisch"],
};

// 8. Umgebung als Lücke: Mehrfachauswahl (genaue Menge) beim Elektromotor
const envGap: Flow = {
  t: "flow",
  animate: "solved",
  chain: [
    "elektrisch",
    box("Elektromotor", {
      env: envChoice(["thermisch", "schall"], ["thermisch", "schall", "strahlung", "chemisch"], [
        { option: "thermisch", message: "Ein Teil der Energie wird immer warm – denk an die Umgebung.", tag: "thermisch vergessen" },
        { option: "schall", message: "Ein Elektromotor brummt – dabei geht auch Schallenergie an die Umgebung.", tag: "Schall vergessen" },
      ]),
    }),
    "bewegung",
  ],
};

// 9. Fehlersuche (Fahrrad mit Dynamo): zwei Fehler antippen – der Pfeil Dynamo → Lampe und der Pfeil „elektrische Energie“ des Muskels
const findErrors: Flow = {
  t: "flow",
  wrong: {
    answer: ["1.0", "4"],
    mistakes: [{ id: "3", message: "Der Dynamo ist richtig: Er macht aus Bewegungsenergie elektrische Energie." }],
  },
  chain: [
    "chemisch",
    box("Muskel", { env: ["elektrisch"] }),
    "bewegung",
    box("Dynamo", { env: ["thermisch", "schall"] }),
    "thermisch",
    box("Lampe", { env: ["thermisch"] }),
    "strahlung",
  ],
};

export const FLOW_SAMPLE_SPECS: SampleSpec[] = [
  { name: "Energiefluss: Taschenlampe mit Batterie (Pfeil)", steps: [step("Welche Energieart fließt von der Batterie zur Lampe? Wähle unter dem Diagramm.", [torch], "Die Batterie speichert chemische Energie. Was fließt durch das Kabel?", "Von der Batterie zur Lampe fließt elektrische Energie. Die Glühlampe wandelt sie in Strahlungsenergie um; ein Teil geht als thermische Energie an die Umgebung.")] },
  { name: "Energiefluss: Solarauto (Kästchen wählen)", steps: [step("Welcher Wandler gehört in das Kästchen zwischen elektrischer Energie und Bewegungsenergie?", [solarCar], "Der Wandler macht aus elektrischer Energie Bewegungsenergie.", "Der Elektromotor wandelt elektrische Energie in Bewegungsenergie um. Er wird warm und macht Geräusche – das sind die gestrichelten Pfeile.")] },
  { name: "Energiefluss: Wasserkraftwerk (alle Pfeile)", steps: [step("Beschrifte die beiden leeren Pfeile.", [hydro], "Das Wasserrad dreht sich. Der Generator erzeugt Strom.", "Wasserrad: Höhenenergie wird zu Bewegungsenergie. Generator: Bewegungsenergie wird zu elektrischer Energie. Die Herdplatte macht daraus thermische Energie.")] },
  { name: "Energiefluss: Kerze (zwei Ausgänge)", steps: [step("Eine Kerze gibt zwei Energiearten ab. Welche fehlt?", [candle], "Die Flamme leuchtet.", "Die Kerze wandelt chemische Energie in thermische Energie und in Strahlungsenergie um.")] },
  { name: "Energiefluss: Kurbel-Taschenlampe (Energie an die Umgebung)", steps: [step("Welche Energieart fließt vom Dynamo zur Lampe?", [crank], "Die Lampe leuchtet nur mit Strom.", "Zwischen Dynamo und Lampe fließt elektrische Energie. Jeder Wandler gibt außerdem Energie an die Umgebung ab (gestrichelte Pfeile).")] },
  { name: "Energiefluss: Akku zweimal (Speicher)", steps: [step("Welche Energieart steckt im Akku? Sie steht auf dem Pfeil zwischen „wird geladen“ und „gibt ab“.", [accu], "Der Pfeil zwischen den beiden Akku-Kästchen trägt die gespeicherte Energieart.", "Der Akku speichert chemische Energie. Beim Laden und Entladen wandelt er um, deshalb steht er zweimal in der Kette.")] },
  { name: "Energiefluss: Wandler wählen (Kästchen-Lücke)", steps: [step("Welcher Wandler macht aus Strahlungsenergie elektrische Energie?", [pickDevice], "Er steht auf Dächern oder in Taschenrechnern.", "Die Solarzelle wandelt Strahlungsenergie in elektrische Energie um.")] },
  { name: "Energiefluss: Energie an die Umgebung (Mehrfachauswahl)", steps: [step("Welche Energiearten gibt der Elektromotor an die Umgebung ab? Wähle alle richtigen.", [envGap], "Der Motor wird warm und brummt.", "Der Elektromotor gibt thermische Energie und Schallenergie an die Umgebung ab.")] },
  { name: "Energiefluss: Fehlersuche (Fahrrad mit Dynamo)", steps: [step("In diesem Diagramm stecken zwei Fehler. Tippe auf die falschen Pfeile oder Kästchen.", [findErrors], "Was fließt durch das Kabel zur Lampe? Was gibt ein Muskel an die Umgebung ab?", "Zwischen Dynamo und Lampe fließt elektrische Energie, nicht thermische. Der Muskel gibt thermische Energie an die Umgebung ab (man schwitzt), keine elektrische.")] },
];
