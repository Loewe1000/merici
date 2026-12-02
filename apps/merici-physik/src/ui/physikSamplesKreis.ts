// Beispiele für das Format „elektronenkreis“ (Stromkreis im Elektronenmodell, Klasse 7) für die Entwickler-Vorschau (#/dev) und den Selbsttest „beispiele“.
// Noch keine Katalog-Blöcke; die Aufgaben stehen hier, bis die Abschnitte 4.2 und 4.3 sie nutzen.
import type { Content, Step } from "../content";
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";
import { elektronenkreisBild, elektronenkreisGap, elektronenkreisKarte } from "../content/blocks/phy7-kreis";

const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });

const VERSUCH: SampleSpec = {
  name: "Elektronenkreis: Versuch Schalter schließen (Elektronen, Energie oder beides)",
  steps: [
    step("Schließe den Schalter und beobachte die Elektronen. Was passiert mit ihnen?", [
      elektronenkreisBild({ szene: { last: "lampe", strommesser: true }, zeigen: "elektronen", wahl: true }),
      { t: "choice", options: ["Alle Elektronen im Kreis setzen sich gleichzeitig in Bewegung", "Nur die Elektronen an der Batterie starten, die anderen folgen später", "Die Batterie schickt neue Elektronen in den Draht"], answer: [0] },
    ], "Stell den Regler langsamer, dann kannst du einzelne Elektronen verfolgen.", "Alle Elektronen setzen sich gleichzeitig in Bewegung. Es entstehen keine neuen und keines verschwindet. Die Lampe leuchtet sofort, weil die Elektronen im ganzen Kreis schon da sind."),
  ],
};
const VERSUCH_PARALLEL: SampleSpec = {
  name: "Elektronenkreis: Versuch mit zwei Lampen parallel (Strommesser, beides zeigen)",
  steps: [
    step("Schließe den Schalter. Wo bewegen sich die Elektronen schneller, im Hauptleiter oder in den Zweigen?", [
      elektronenkreisBild({ szene: { last: "lampe", zweite: "parallel", strommesser: true }, zeigen: "beides", wahl: true, an: true }),
      { t: "choice", options: ["Im Hauptleiter", "In den Zweigen", "Überall gleich schnell"], answer: [0] },
    ], "Schau auf den Abstand der Elektronen und auf ihre Geschwindigkeit.", "Im unverzweigten Teil fließt doppelt so viel wie in jedem Zweig, dort bewegen sich die Elektronen schneller."),
  ],
};
const VERSUCH_MOTOR: SampleSpec = {
  name: "Elektronenkreis: Versuch Motor und Lampe in Reihe",
  steps: [
    step("Schließe den Schalter und schau, was Motor und Lampe an die Umgebung abgeben.", [
      elektronenkreisBild({ szene: { last: "motor", zweite: "reihe" }, zeigen: "beides", wahl: true }),
      { t: "choice", options: ["Bewegungsenergie und thermische Energie", "Nur elektrische Energie", "Chemische Energie"], answer: [0] },
    ], "Die Energie kommt aus der Batterie.", "Der Motor gibt Bewegungsenergie und thermische Energie ab."),
  ],
};
const ELEKTRONEN: SampleSpec = {
  name: "Elektronenkreis: Richtung der Elektronen einzeichnen (einfacher Kreis)",
  steps: [
    step("Zeichne an jeder markierten Stelle die Richtung der Elektronen ein.", [
      elektronenkreisGap({ art: "elektronen", szene: { last: "lampe" }, stellen: ["o1", "o2", "l1", "u1", "u2"] }),
    ], "Die Elektronen sind negativ. Wohin werden sie von der Batterie getrieben?", "Die Elektronen bewegen sich vom Minuspol durch die Leitungen und die Lampe zum Pluspol. Sie bleiben in der Lampe nicht hängen."),
  ],
};
const TECHNISCH: SampleSpec = {
  name: "Elektronenkreis: technische Stromrichtung (zwei Lampen in Reihe, Strommesser)",
  steps: [
    step("Zeichne die technische Stromrichtung ein.", [
      elektronenkreisGap({ art: "technisch", szene: { last: "lampe", zweite: "reihe", strommesser: true } }),
    ], "Die technische Stromrichtung wurde umgekehrt zur Bewegung der Elektronen festgelegt.", "Die technische Stromrichtung zeigt außen vom Pluspol zum Minuspol. Die Elektronen bewegen sich genau andersherum."),
  ],
};
const ENERGIE: SampleSpec = {
  name: "Elektronenkreis: Energiestrom einzeichnen (zwei Lampen parallel)",
  steps: [
    step("Zeichne den Energiestrom ein. Wo keine Energie übertragen wird, setzt du keinen Pfeil.", [
      elektronenkreisGap({ art: "energie", szene: { last: "lampe", zweite: "parallel" } }),
    ], "Wo wird die Energie in die Umgebung abgegeben?", "Die Elektronen nehmen in der Batterie Energie auf, tragen sie zu den Lampen und geben sie dort ab. Auf dem Rückweg zur Batterie tragen sie keine Energie mehr."),
  ],
};
const VERTAUSCHT: SampleSpec = {
  name: "Elektronenkreis: LED mit vertauschten Polen (Versuch)",
  steps: [
    step("Schließe den Schalter. Was geschieht mit der LED, wenn der Pluspol unten ist?", [
      elektronenkreisBild({ szene: { last: "led", polung: "vertauscht" }, zeigen: "beides" }),
      { t: "choice", options: ["Die LED bleibt dunkel", "Die LED leuchtet heller", "Die LED leuchtet wie sonst"], answer: [0] },
    ], "Eine LED lässt den Strom nur in einer Richtung durch.", "Die LED sperrt, wenn sie falsch herum angeschlossen ist. Es fließt nichts, sie bleibt dunkel."),
  ],
};
const KARTEN: SampleSpec = {
  name: "Elektronenkreis: Welches Bild zeigt die Elektronen richtig verteilt? (Bildkarten)",
  steps: [
    step("In einem Stromkreis sind die Elektronen im Draht. Welches Bild stimmt?", [
      { t: "choice", options: ["A", "B", "C", "D"], answer: [0], cards: [
        elektronenkreisKarte("gleichmaessig"), elektronenkreisKarte("haelfte"), elektronenkreisKarte("hinterLampeWeniger"), elektronenkreisKarte("nurBatterie"),
      ] },
    ], "Elektronen gibt es in jedem Stück Metalldraht, nicht nur in der Batterie.", "Im ganzen Kreis sind gleich viele Elektronen in jedem Stück Leitung. Hinter der Lampe sind nicht weniger, denn keines wird in der Lampe aufgebraucht."),
  ],
};
export const KREIS_SAMPLE_SPECS: SampleSpec[] = [VERSUCH, VERSUCH_PARALLEL, VERSUCH_MOTOR, ELEKTRONEN, TECHNISCH, ENERGIE, VERTAUSCHT, KARTEN];
