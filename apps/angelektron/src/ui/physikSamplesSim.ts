// Beispiele für die Simulationen der Oberstufe: „sim-messen“ (Fadenstrahlrohr, Radius messen und e/m bestimmen) und eine Aufgabe mit der Simulation
// im Schema (Startzustand und gesperrte Regler aus der Aufgabe, Antwort in einem Zahlenfeld). Entwickler-Vorschau, Galerie und Selbsttest.
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";
import type { Step } from "../content";
import { SIM_MESSEN_STANDARD, simMessen } from "../content/physik/simMessen";
import { simMessenBeugung, simMessenInterferenz } from "../content/physik/simMessenWelle";
import { simMessenInduktion, simMessenKondensator, simMessenRc, simMessenSchwingkreis } from "../content/physik/simMessenSchaltung";
import { simMessenEinzelobjekte, simMessenFotoeffekt, simMessenFranckHertz, simMessenPotenzialtopf, simMessenSpektrometer } from "../content/physik/simMessenQuanten";

const rngFest = (): (() => number) => { let x = 11; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };

const messen = simMessen(SIM_MESSEN_STANDARD, rngFest());
const messenInterferenz = simMessenInterferenz(rngFest());
const messenBeugung = simMessenBeugung(rngFest());
const messenSchwingkreis = simMessenSchwingkreis(rngFest());
const messenKondensator = simMessenKondensator(rngFest());
const messenRc = simMessenRc(rngFest());
const messenInduktion = simMessenInduktion(rngFest());
const messenFoto = simMessenFotoeffekt(rngFest());
const messenFranckHertz = simMessenFranckHertz(rngFest());
const messenSpektrometer = simMessenSpektrometer(rngFest());
const messenTopf = simMessenPotenzialtopf(rngFest());
const messenEinzel = simMessenEinzelobjekte(rngFest());

/** Kreisbahn deuten: Schema an, Strom und Winkel gesperrt, nur die Spannung ist frei */
const SCHEMA_STEP: Step = {
  instruction: "Stelle die Spannung auf $200\\,\\mathsf{V}$ ein. In welche Richtung zeigt die Lorentzkraft $F_{\\mathrm{L}}$ auf das Elektron?",
  content: [{ t: "choice", options: ["zum Mittelpunkt des Kreises", "nach außen, vom Mittelpunkt weg", "in Richtung der Geschwindigkeit", "entgegen der Geschwindigkeit"], answer: [0] }],
  hint: "Die Lorentzkraft steht immer senkrecht auf der Geschwindigkeit. Wohin muss eine Kraft zeigen, damit sich das Elektron auf einem Kreis bewegt?",
  explanation: "Auf einer Kreisbahn zeigt die Kraft immer zum Mittelpunkt. Die Lorentzkraft ist hier die Zentripetalkraft.",
};

export const SIM_SAMPLE_SPECS: SampleSpec[] = [
  { name: "Simulation messen: Fadenstrahlrohr, Radius und e/m (sim-messen)", intro: messen.intro, steps: messen.steps },
  { name: "Simulation messen: Interferenz am Doppelspalt, Wellenlänge von Laser X (sim-messen)", intro: messenInterferenz.intro, steps: messenInterferenz.steps },
  { name: "Simulation messen: Elektronenbeugung, Ringdurchmesser und Netzebenenabstand (sim-messen)", intro: messenBeugung.intro, steps: messenBeugung.steps },
  { name: "Simulation messen: Schwingkreis, Periodendauer und Induktivität (sim-messen)", intro: messenSchwingkreis.intro, steps: messenSchwingkreis.steps },
  { name: "Simulation messen: Plattenkondensator, Ladung und Kapazität (sim-messen)", intro: messenKondensator.intro, steps: messenKondensator.steps },
  { name: "Simulation messen: RC-Kreis, Zeitkonstante und Ladung beim Entladen (sim-messen)", intro: messenRc.intro, steps: messenRc.steps },
  { name: "Simulation messen: Induktion, Leiterschleife im Magnetfeld (sim-messen)", intro: messenInduktion.intro, steps: messenInduktion.steps },
  { name: "Simulation messen: Fotoeffekt, Grenzspannung und Austrittsarbeit (sim-messen)", intro: messenFoto.intro, steps: messenFoto.steps },
  { name: "Simulation messen: Franck-Hertz-Versuch, Anregungsenergie und Wellenlänge (sim-messen)", intro: messenFranckHertz.intro, steps: messenFranckHertz.steps },
  { name: "Simulation messen: Gitterspektrometer, Quecksilberlinie (sim-messen)", intro: messenSpektrometer.intro, steps: messenSpektrometer.steps },
  { name: "Simulation messen: Potenzialtopf, Übergang und Grundzustandsenergie (sim-messen)", intro: messenTopf.intro, steps: messenTopf.steps },
  { name: "Simulation messen: Doppelspalt mit einzelnen Elektronen (sim-messen)", intro: messenEinzel.intro, steps: messenEinzel.steps },
  {
    name: "Simulation im Schema: Lorentzkraft am Fadenstrahlrohr",
    intro: [
      { t: "text", parts: ["Im Fadenstrahlrohr läuft ein Elektronenstrahl auf einem Kreis. Schau dir das Schema an: Dort sind die Geschwindigkeit $v$, das Magnetfeld $B$ und die Kraft $F_{\\mathrm{L}}$ eingezeichnet."] },
      { t: "sim", sim: "fadenstrahlrohr", start: { heizung: true, U: 100, I: 1.5, umgepolt: false, winkel: 90 }, gesperrt: ["I", "umgepolt", "winkel", "heizung"], schema: true, ansicht: "messblick", tabelle: false, spulendaten: false },
    ],
    steps: [SCHEMA_STEP],
  },
];
