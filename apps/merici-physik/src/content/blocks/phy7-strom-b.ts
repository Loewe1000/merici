// Physik 7, Abschnitt 4.2 Ladung und Strom, Elektronenmodell (2): strom-richtung, strom-wirkungen.
// Elektronen laufen außen vom Minuspol zum Pluspol; die technische Stromrichtung zeigt umgekehrt (vom Pluspol zum Minuspol).
import type { BlockDef, Content, ElektronenkreisContent, Level, Rng, Step } from "../types";
import { aufgabe, block, koerbe, pick, sample, shuffled, step, text, vorhersageSchritte, type Gen, type KorbKarte } from "./phy5-kit";
import { ekBild as elektronenkreisBild, ekPfeile, ekSzene as elektronenkreisSzene } from "./phy7-ladung-kit";
import { sb } from "./phy5-strom-bild";
import { frageSchritt, waehle, type Fr, type Gr } from "./phy7-ladung-util";

const kreisBild = (c: Omit<ElektronenkreisContent, "t" | "draw">): Content => elektronenkreisBild(c);

// ---------------------------------------------------------------------------
// strom-richtung

const VERWECHSELT: Gr = { text: "", grund: "", code: "elektronenkreis.richtung-verwechselt", tag: "Richtungen verwechselt" };
const RICHTUNG_FRAGEN: Fr[] = [
  { frage: "In welche Richtung bewegen sich die Elektronen außerhalb der Batterie?", richtig: "Vom Minuspol durch den Kreis zum Pluspol.",
    falsch: [{ ...VERWECHSELT, text: "Vom Pluspol durch den Kreis zum Minuspol.", grund: "Das ist die technische Stromrichtung. Die Elektronen sind negativ und werden vom Minuspol abgestoßen und vom Pluspol angezogen." },
      { text: "Mal in die eine, mal in die andere Richtung.", grund: "Im Gleichstromkreis laufen alle Elektronen immer in dieselbe Richtung herum.", code: "strom.hin-und-her", tag: "hin und her" },
      { text: "Nur von der Batterie bis zum Verbraucher.", grund: "Die Elektronen laufen nicht nur bis zum Verbraucher, sondern im ganzen Kreis bis zurück zur Batterie.", code: "strom.nur-bis-verbraucher", tag: "nur bis zum Verbraucher" }],
    hint: "Elektronen sind negativ geladen. Was passiert zwischen gleichen und verschiedenen Ladungen?", erklaerung: "Der Minuspol stößt die negativen Elektronen ab, der Pluspol zieht sie an. Sie laufen außen vom Minuspol zum Pluspol." },
  { frage: "Warum bewegen sich die Elektronen im Draht zum Pluspol hin?", richtig: "Elektronen sind negativ, und der Pluspol zieht sie an.",
    falsch: [{ text: "Elektronen sind positiv, und der Pluspol zieht sie an.", grund: "Elektronen sind negativ geladen. Gerade deshalb werden sie vom Pluspol angezogen.", code: "strom.elektron-positiv", tag: "Elektron positiv" },
      { text: "Der Pluspol ist näher am Verbraucher.", grund: "Der Abstand spielt keine Rolle. Entscheidend ist: Verschiedene Ladungen ziehen sich an.", code: "strom.eigenschaft-statt-elektronen", tag: "Abstand" },
      { text: "Elektronen wollen immer zum Verbraucher.", grund: "Elektronen laufen durch den Verbraucher hindurch weiter. Sie werden vom Pluspol angezogen.", code: "strom.nur-bis-verbraucher", tag: "nur bis zum Verbraucher" }],
    hint: "Welche Ladung hat ein Elektron? Wie wirken verschiedene Ladungen aufeinander?", erklaerung: "Die negativen Elektronen werden vom positiven Pol angezogen." },
  { frage: "Der Pluspol der Batterie liegt oben, der Minuspol unten. Wie laufen die Elektronen außen im Draht?", richtig: "Vom unteren Pol, dem Minuspol, durch den Draht zum oberen Pol, dem Pluspol.",
    falsch: [{ ...VERWECHSELT, text: "Vom oberen Pol, dem Pluspol, durch den Draht zum unteren Pol, dem Minuspol.", grund: "So würden die Elektronen vom Pluspol wegwandern. Sie werden aber vom Pluspol angezogen und laufen darauf zu." },
      { text: "Das hängt vom Verbraucher ab.", grund: "Die Richtung hängt nur von den Polen der Batterie ab, nicht vom Verbraucher.", code: "strom.hin-und-her", tag: "hängt vom Verbraucher ab" }],
    hint: "Elektronen sind negativ. Welcher Pol zieht sie an?", erklaerung: "Die Elektronen laufen außen vom Minuspol zum Pluspol." },
  { frage: "Was gilt für die Elektronen innerhalb der Batterie?", richtig: "Sie laufen durch die Batterie vom Plus- zum Minuspol.",
    falsch: [{ text: "In der Batterie bleiben die Elektronen stehen.", grund: "Der Kreis ist geschlossen. Die Elektronen laufen auch durch die Batterie.", code: "strom.nur-bis-verbraucher", tag: "in der Batterie stehen" },
      { text: "In der Batterie entstehen die Elektronen neu.", grund: "Elektronen entstehen nicht neu. Es sind immer dieselben, die im Kreis laufen.", code: "strom.neue-elektronen", tag: "neue Elektronen" }],
    hint: "Der Stromkreis ist ein geschlossener Kreis.", erklaerung: "Die Elektronen kreisen durch den ganzen Kreis, auch durch die Batterie." },
];
const TECH_FRAGEN: Fr[] = [
  { frage: "Wie hängen die technische Stromrichtung und die Richtung der Elektronen zusammen?", richtig: "Sie sind entgegengesetzt.",
    falsch: [{ ...VERWECHSELT, text: "Sie sind gleich.", grund: "Sie sind genau entgegengesetzt. Die Elektronen laufen vom Minus- zum Pluspol. Die technische Stromrichtung zeigt vom Plus- zum Minuspol." },
      { text: "Sie haben nichts miteinander zu tun.", grund: "Doch, sie hängen zusammen: Die Elektronen laufen entgegengesetzt zur technischen Stromrichtung.", code: "strom.hin-und-her", tag: "kein Zusammenhang" }],
    hint: "In welche Richtung laufen die Elektronen? Und in welche zeigt die technische Stromrichtung?", erklaerung: "Die technische Stromrichtung zeigt vom Pluspol zum Minuspol, die Elektronen laufen vom Minuspol zum Pluspol." },
  { frage: "Die technische Stromrichtung wurde festgelegt, bevor man die Elektronen kannte. Wohin zeigt sie?", richtig: "Außerhalb der Batterie vom Pluspol zum Minuspol.",
    falsch: [{ ...VERWECHSELT, text: "Außerhalb der Batterie vom Minuspol zum Pluspol.", grund: "So laufen die Elektronen. Die technische Stromrichtung ist umgekehrt festgelegt." },
      { text: "Von der Batterie zum Verbraucher und dort enden.", grund: "Auch die technische Stromrichtung ist ein Kreis, sie zeigt durch den ganzen Stromkreis.", code: "strom.nur-bis-verbraucher", tag: "endet am Verbraucher" }],
    hint: "Wohin laufen die Elektronen außen im Draht?", erklaerung: "Außen zeigt sie vom Plus- zum Minuspol." },
  { frage: "Ein Pfeil der technischen Stromrichtung zeigt durch den Verbraucher nach rechts. In welche Richtung laufen die Elektronen dort?", richtig: "Nach links, entgegen dem Pfeil.",
    falsch: [{ ...VERWECHSELT, text: "Nach rechts, wie der Pfeil.", grund: "Die Elektronen laufen genau entgegengesetzt zur technischen Stromrichtung." },
      { text: "Sie laufen nicht durch den Verbraucher, sondern darum herum.", grund: "Die Elektronen laufen mitten durch den Verbraucher hindurch.", code: "strom.nur-bis-verbraucher", tag: "um den Verbraucher herum" }],
    hint: "Von welchem Pol laufen die Elektronen los, und wohin zeigt die technische Stromrichtung?", erklaerung: "Die Elektronen laufen entgegen der technischen Stromrichtung." },
  { frage: "Warum zeichnet man trotzdem oft die technische Stromrichtung ein?", richtig: "Sie wurde festgelegt, bevor man Elektronen kannte.",
    falsch: [{ text: "Weil sich die Elektronen eigentlich doch so bewegen.", grund: "Die Elektronen laufen entgegengesetzt. Man benutzt die technische Stromrichtung aus Gewohnheit.", code: "strom.elektron-positiv", tag: "Elektronen wie technisch" },
      { text: "Weil sie genauer ist.", grund: "Sie ist nicht genauer. Die wirkliche Bewegung der Elektronen ist umgekehrt.", code: "strom.elektron-positiv", tag: "genauer" }],
    hint: "Wer hat die Richtung zuerst festgelegt?", erklaerung: "Die Richtung wurde schon früh festgelegt und wird bis heute verwendet." },
];

/** Szenen für die Vorhersage mit vertauschten Polen: Vermutungen und Erklärung je Verbraucher */
interface Verb { last: "lampe" | "motor" | "led"; wort: string; vermutungen: string[]; richtig: number; beobachtung: string; frageWarum: string; warum: Fr["falsch"]; gut: string }
const VERB: Verb[] = [
  { last: "lampe", wort: "Glühlampe", vermutungen: ["Die Lampe leuchtet genauso hell.", "Die Lampe leuchtet nicht mehr.", "Die Lampe leuchtet schwächer."], richtig: 0, beobachtung: "Die Lampe leuchtet genauso hell.",
    frageWarum: "Warum spielt die Richtung bei der Glühlampe keine Rolle?", gut: "Der Glühdraht wird in beiden Richtungen heiß und leuchtet.",
    warum: [{ text: "Eine Lampe braucht den Strom immer von Plus nach Minus.", grund: "Beim Glühdraht ist die Stromrichtung egal. Er wird bei beiden Stromrichtungen heiß.", code: "strom.richtung-egal-lampe", tag: "Lampe braucht Richtung" }, { text: "Die Elektronen laufen weiter wie vorher.", grund: "Die Elektronen laufen jetzt andersherum, weil Plus- und Minuspol getauscht sind. Die Lampe leuchtet trotzdem.", code: "strom.richtung-egal-lampe", tag: "gleiche Richtung" }] },
  { last: "motor", wort: "Motor", vermutungen: ["Der Motor dreht sich genauso.", "Der Motor dreht sich andersherum.", "Der Motor bleibt stehen."], richtig: 1, beobachtung: "Der Motor dreht sich andersherum.",
    frageWarum: "Was legt fest, in welche Richtung sich der Motor dreht?", gut: "Die Richtung der Elektronen im Motor legt es fest.",
    warum: [{ text: "Nur die Stärke des Stroms, nicht seine Richtung.", grund: "Die Stärke ändert, wie schnell er sich dreht. Die Richtung der Elektronen legt fest, wohin er sich dreht.", code: "strom.richtung-egal-motor", tag: "Motor egal" }, { text: "Wie lange der Schalter geschlossen ist.", grund: "Die Dauer ändert die Drehrichtung nicht. Die Drehrichtung hängt von der Richtung der Elektronen ab.", code: "strom.richtung-egal-motor", tag: "Schalterdauer" }] },
  { last: "led", wort: "LED", vermutungen: ["Die LED leuchtet genauso hell.", "Die LED leuchtet nicht.", "Die LED leuchtet in einer anderen Farbe."], richtig: 1, beobachtung: "Die LED leuchtet nicht.",
    frageWarum: "Warum leuchtet die LED nicht?", gut: "Eine LED lässt die Elektronen nur in einer Richtung durch.",
    warum: [{ text: "Die LED braucht keine Richtung, wie die Glühlampe.", grund: "Bei der LED kommt es auf die Richtung an. Sie lässt die Elektronen nur in einer Richtung durch.", code: "strom.richtung-egal-lampe", tag: "LED wie Lampe" }, { text: "Die LED ist durch das Vertauschen kaputt gegangen.", grund: "Sie ist nicht kaputt. Sie lässt nur in dieser Richtung keinen Strom durch. Beim Zurückdrehen leuchtet sie wieder.", code: "strom.led-kaputt", tag: "LED kaputt" }] },
];

function stromRichtung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const szene = elektronenkreisSzene(rng, { zweite: "zufall" });
    const gap = step("Schließe den Schalter. Zeichne die Richtung der Elektronen mit Pfeilen ein.", [ekPfeile(rng, "elektronen", { szene, beobachten: true })],
      "Beobachte die blauen Minus-Kreise. Wohin laufen sie in der Leitung, die vom Minuspol wegführt?", "Die Elektronen laufen außen vom Minuspol der Batterie durch den Kreis zum Pluspol.");
    // Schritt 2 fragt nicht noch einmal die Richtung der Elektronen, die Schritt 1 gerade eingezeichnet hat
    const neu = RICHTUNG_FRAGEN.filter((f) => !f.frage.startsWith("In welche Richtung bewegen") && !f.frage.startsWith("Der Pluspol der Batterie liegt oben"));
    return aufgabe(null, [gap, frageSchritt(rng, pick(rng, neu))], `richtung 1 ${JSON.stringify(szene)}`);
  }
  if (level === 2) {
    const szene = elektronenkreisSzene(rng, { zweite: "zufall" });
    const gap = step("Schließe den Schalter. Zeichne dann die technische Stromrichtung ein.", [ekPfeile(rng, "technisch", { szene, beobachten: true })],
      "Wohin laufen die Elektronen? Wie hängt die technische Stromrichtung damit zusammen?", "Die technische Stromrichtung zeigt außen vom Pluspol durch die Bauteile zum Minuspol.");
    // „Wohin zeigt sie?“ fragt nur, was Schritt 1 gerade gezeichnet hat
    return aufgabe(null, [gap, frageSchritt(rng, pick(rng, TECH_FRAGEN.filter((f) => !f.frage.endsWith("Wohin zeigt sie?"))))], `richtung 2 ${JSON.stringify(szene)}`);
  }
  const v = pick(rng, VERB);
  const szene = elektronenkreisSzene(rng, { last: v.last, vertauscht: true });
  const steps = vorhersageSchritte({
    frage: `Du vertauschst die Anschlüsse der Batterie. Was passiert mit ${v.last === "motor" ? "dem" : v.last === "led" ? "der" : "der"} ${v.wort}?`,
    situation: [kreisBild({ szene: { ...szene, polung: "normal" }, zeigen: "elektronen", an: false })],
    vermutungen: v.vermutungen, richtig: v.richtig, beobachtung: v.beobachtung, beobachtungBild: [kreisBild({ szene, zeigen: "elektronen", an: true })],
    warum: v.frageWarum, erklaerung: waehle(rng, v.gut, v.warum as Gr[]), hint: "Welche Richtung haben die Elektronen jetzt? Was am Bauteil hängt davon ab?", explanation: v.gut,
  });
  const nachher: Step = v.last === "led"
    ? frageSchritt(rng, { frage: "Die LED lässt in dieser Richtung keinen Strom durch. Wie bewegen sich die Elektronen?", richtig: "Sie bewegen sich nicht, auch nicht vor und hinter der LED.",
      falsch: [{ text: "Sie laufen andersherum, aber die LED leuchtet nicht.", grund: "Lässt die LED nichts durch, gibt es keinen Elektronenstrom im ganzen Kreis. Alle Elektronen bleiben stehen.", code: "strom.led-kaputt", tag: "laufen trotzdem" }, { text: "Sie laufen vorwärts und kommen an der LED nicht weiter.", grund: "Alle Elektronen im Kreis bewegen sich nur gemeinsam. Lässt die LED nichts durch, steht der ganze Kreis still.", code: "strom.erst-dann", tag: "laufen bis zur LED" }],
      hint: "Wie hängen die Elektronen im ganzen Kreis zusammen?", erklaerung: "Lässt die LED nichts durch, steht der ganze Kreis still." }) as Step
    : step("Die Pole sind vertauscht. Zeichne die Richtung der Elektronen ein.", [ekPfeile(rng, "elektronen", { szene, beobachten: true })],
      "Schau, wo jetzt der Minuspol und wo der Pluspol liegt.", "Die Elektronen laufen außen vom Minuspol zum Pluspol, also jetzt in die andere Richtung herum.");
  // die Frage mit „Pluspol oben“ passt nicht zu einem Bild mit Pluspol unten
  // bei gesperrter LED bewegt sich nichts: nur Fragen ohne Bewegung als Voraussetzung
  const abschluss = frageSchritt(rng, pick(rng, v.last === "led" ? TECH_FRAGEN : [...RICHTUNG_FRAGEN.filter((f) => !f.frage.startsWith("Der Pluspol der Batterie liegt oben")), ...TECH_FRAGEN]));
  return aufgabe(null, [...steps, nachher, abschluss], `richtung 3 ${JSON.stringify(szene)}`);
}
export const stromRichtungBlock: BlockDef = block("strom-richtung", stromRichtung);

// ---------------------------------------------------------------------------
// strom-wirkungen

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const WARME = 0, LICHT = 1, MAGNET = 2, CHEMIE = 3;
const WIRKUNG = ["Wärme", "Licht", "Magnetfeld", "chemische Veränderung"];
interface Geraet { text: string; nom: string; dat: string; w: number; beob: string; energie: string }
const GERAETE: Geraet[] = [
  { text: "Toaster", nom: "Der Toaster", dat: "dem Toaster", w: WARME, beob: "Die Heizdrähte werden heiß und das Brot wird warm und braun.", energie: "thermische Energie" },
  { text: "Wasserkocher", nom: "Der Wasserkocher", dat: "dem Wasserkocher", w: WARME, beob: "Das Wasser wird heiß.", energie: "thermische Energie" },
  { text: "Bügeleisen", nom: "Das Bügeleisen", dat: "dem Bügeleisen", w: WARME, beob: "Die Sohle wird heiß.", energie: "thermische Energie" },
  { text: "Heizlüfter", nom: "Der Heizlüfter", dat: "dem Heizlüfter", w: WARME, beob: "Der Draht erwärmt die Luft.", energie: "thermische Energie" },
  { text: "Tauchsieder (Heizstab im Wasser)", nom: "Der Tauchsieder", dat: "dem Tauchsieder", w: WARME, beob: "Das Wasser um ihn herum wird heiß.", energie: "thermische Energie" },
  { text: "LED-Taschenlampe", nom: "Die LED-Taschenlampe", dat: "der LED-Taschenlampe", w: LICHT, beob: "Die LED strahlt Licht aus.", energie: "Strahlungsenergie" },
  { text: "Leuchtstoffröhre", nom: "Die Leuchtstoffröhre", dat: "der Leuchtstoffröhre", w: LICHT, beob: "Die Leuchtstoffröhre leuchtet.", energie: "Strahlungsenergie" },
  { text: "LED-Fahrradlicht", nom: "Das LED-Fahrradlicht", dat: "dem LED-Fahrradlicht", w: LICHT, beob: "Die LED leuchtet hell.", energie: "Strahlungsenergie" },
  { text: "Türklingel", nom: "Die Türklingel", dat: "der Türklingel", w: MAGNET, beob: "Ein Eisenstift wird von einer Spule angezogen und schlägt auf die Glocke.", energie: "Bewegungsenergie" },
  { text: "Elektromagnet am Schrottplatz-Kran", nom: "Der Elektromagnet am Schrottplatz-Kran", dat: "dem Elektromagneten am Schrottplatz-Kran", w: MAGNET, beob: "Eisenteile bleiben am Magneten hängen, bis der Strom abgeschaltet wird.", energie: "Höhenenergie" },
  { text: "Elektromotor im Ventilator", nom: "Der Elektromotor im Ventilator", dat: "dem Elektromotor im Ventilator", w: MAGNET, beob: "Das Flügelrad dreht sich, ohne dass du es anfasst.", energie: "Bewegungsenergie" },
  { text: "Akku beim Laden", nom: "Der Akku beim Laden", dat: "dem Akku beim Laden", w: CHEMIE, beob: "Im Akku verändern sich Stoffe, die Ladeanzeige steigt.", energie: "chemische Energie" },
  { text: "Münze mit Kupfer überziehen", nom: "Das Überziehen einer Münze mit Kupfer", dat: "dem Überziehen einer Münze mit Kupfer", w: CHEMIE, beob: "Auf der Münze setzt sich im Kupferbad eine Kupferschicht ab.", energie: "" },
  { text: "Zerlegen von Wasser", nom: "Das Zerlegen von Wasser", dat: "dem Zerlegen von Wasser", w: CHEMIE, beob: "Im Wasser steigen Gasbläschen auf.", energie: "chemische Energie" },
];
const AUFGABEN_G = (w: number, nom: string): string => (w === WARME ? `${nom} erzeugt Wärme.` : w === LICHT ? `${nom} sendet Licht aus.` : w === MAGNET ? `${nom} nutzt die magnetische Wirkung.` : `${nom} verändert Stoffe chemisch.`);
const KORB_KARTE: Record<string, string> = {
  [WIRKUNG[WARME]!]: "Was spürst du, wenn du die Hand in die Nähe hältst?",
  [WIRKUNG[LICHT]!]: "Was siehst du, wenn das Gerät eingeschaltet ist?",
  [WIRKUNG[MAGNET]!]: "Was passiert mit Eisenteilen in der Nähe, wenn Strom fließt?",
  [WIRKUNG[CHEMIE]!]: "Was passiert mit den Stoffen, durch die der Strom fließt?",
};
const geraetFehler = (v: Geraet[]) => Object.fromEntries(v.map((g) => [g.text, `${KORB_KARTE[WIRKUNG[g.w]!]}`]));

const MEHRFACH: { geraet: string; richtig: [number, number]; vergessen: string }[] = [
  { geraet: "Glühlampe", richtig: [LICHT, WARME], vergessen: "" },
  { geraet: "Taschenlampe mit Glühlampe", richtig: [LICHT, WARME], vergessen: "" },
  { geraet: "Halogenlampe", richtig: [LICHT, WARME], vergessen: "" },
  { geraet: "Glühbirne im Flur", richtig: [LICHT, WARME], vergessen: "" },
];

function mehrfach(rng: Rng, richtige: number[], vergessen: string, frage: string, bild: Content[] = [], weg = "Wärme und Licht: Der Glühdraht leuchtet und wird heiß."): Step {
  const alle = shuffled(rng, WIRKUNG.map((w, i) => ({ w, i, ok: richtige.includes(i) })));
  const mistakes = alle.flatMap((a, option) => (a.ok
    ? [{ option, message: vergessen ? `${a.w} fehlt: ${vergessen}` : a.i === LICHT ? "Licht fehlt: Du siehst es an der Lampe." : "Wärme fehlt: Du spürst sie an der Lampe.", code: "strom.wirkung-vergessen", tag: "Wirkung vergessen" }]
    : [{ option, message: a.i === MAGNET ? "Ein Magnetfeld gibt es zwar immer. Du merkst es hier aber nicht." : `${cap(a.w)} gehört hier nicht dazu. Dafür müssten sich Stoffe verändern, und das passiert hier nicht.`, code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" }]));
  return step(frage, [...bild, { t: "choice", options: alle.map((a) => a.w), answer: alle.flatMap((a, k) => (a.ok ? [k] : [])), multiple: true, mistakes }],
    "Es sind zwei Wirkungen. Eine siehst du, die andere spürst du, wenn du die Hand in die Nähe hältst.", weg);
}

function stromWirkungen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const aus = GERAETE;
    const vorrat: (KorbKarte & { text: string })[] = [];
    for (let w = 0; w < 4; w++) vorrat.push(...sample(rng, aus.filter((g) => g.w === w), 3).map((g) => ({ text: g.text, korb: g.w })));
    const s1 = step("Sortiere die Karten: Welche Wirkung des Stroms steckt darin?", [koerbe(rng, WIRKUNG, vorrat, 8, geraetFehler(aus))],
      "Frag dich: Was geschieht in dem Gerät, wenn Strom fließt? Wird es heiß, leuchtet es, zieht es Eisen an oder verändert sich ein Stoff?", "Wärme: Heizgeräte. Licht: Lampen. Magnetfeld: Klingel, Kranmagnet, Motor. Chemische Veränderung: Akku laden, Münzen mit Kupfer überziehen und Elektrolyse. Elektrolyse heißt: Strom zerlegt Wasser in Gase.");
    return aufgabe(null, [s1], `wirkungen 1 ${vorrat.map((v) => v.text).join(",")}`);
  }
  if (level === 2) {
    const wurf = rng();
    if (wurf < 0.25) {
      // Versuch zum Ausprobieren: Kompassnadel neben dem Draht oder glühender dünner Draht
      if (rng() < 0.5) {
        const mitSpule = rng() < 0.5;
        const bild = sb({ art: "wirkung", versuch: "kompass", spule: mitSpule }, "Schalte den Strom ein und aus und schau auf die Kompassnadel.");
        const s1 = step(`Welche Wirkung des Stroms zeigt die Kompassnadel${mitSpule ? " neben der Spule" : " neben dem Draht"}?`, [bild, waehle(rng, "Die magnetische Wirkung: Um den Draht entsteht ein Magnetfeld.", [
          { text: "Die Wärmewirkung: Der Draht wird heiß und dreht die Nadel.", grund: "Hitze dreht keine Kompassnadel. Die Nadel schlägt aus, weil um den Draht ein Magnetfeld entsteht.", code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" },
          { text: "Die Lichtwirkung: Die Nadel wird vom Licht des Drahtes bewegt.", grund: "Der Draht leuchtet hier gar nicht. Die Nadel schlägt aus, weil um den Draht ein Magnetfeld entsteht.", code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" },
          { text: "Die chemische Wirkung: Im Draht verändert sich ein Stoff.", grund: "Im Draht verändert sich kein Stoff. Die Nadel zeigt ein Magnetfeld an.", code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" },
        ])], "Was kann eine Kompassnadel zum Ausschlagen bringen?", "Fließt Strom, entsteht um den Draht ein Magnetfeld. Das ist die magnetische Wirkung.");
        return aufgabe(null, [s1], `wirkungen 2 kompass ${mitSpule}`);
      }
      const bild = sb({ art: "wirkung", versuch: "draht" }, "Schalte den Strom ein: Ein dünner und ein dicker Draht hängen im selben Stromkreis.");
      return aufgabe(null, [mehrfach(rng, [LICHT, WARME], "Der dünne Draht glüht: Er leuchtet und wird dabei heiß.", "Welche Wirkungen des Stroms zeigt der dünne Draht?", [bild])], "wirkungen 2 draht");
    }
    if (wurf < 0.45) {
      const m = pick(rng, MEHRFACH);
      const s2 = step(`Woran erkennst du bei der ${m.geraet} die Wärmewirkung?`, [waehle(rng, "Sie wird nach einiger Zeit heiß.", [
        { text: "Sie wird mit der Zeit immer kälter.", grund: "Wärmewirkung heißt: Es wird warm oder heiß, nicht kälter.", code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" },
        { text: "Sie zieht Eisenteile an.", grund: "Eisenteile anziehen ist die magnetische Wirkung. Die Wärmewirkung erkennst du an der Temperatur.", code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" },
      ])], "Was spürst du, wenn eine Lampe lange gebrannt hat?", "Der Draht wird heiß und gibt Wärme an die Umgebung ab.");
      return aufgabe(null, [mehrfach(rng, [...m.richtig], m.vergessen, `Welche Wirkungen des Stroms siehst oder spürst du bei der ${m.geraet}?`, [], "Wärme und Licht."), s2], `wirkungen 2 mehrfach ${m.geraet}`);
    }
    const g = pick(rng, GERAETE);
    const s1 = step(`${g.text}: Welche Wirkung des Stroms wird genutzt?`, [waehle(rng, WIRKUNG[g.w]!, WIRKUNG.map((w, i) => ({ w, i })).filter((x) => x.i !== g.w).map((x) => ({ text: x.w, grund: `Prüfe noch einmal: Was merkst du bei ${g.dat}, wenn Strom fließt?`, code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" })))],
      "Was passiert im Gerät, wenn Strom fließt?", `${g.text}: ${WIRKUNG[g.w]}.`);
    const falsche = sample(rng, GERAETE.filter((x) => x.w !== g.w && x.beob !== g.beob), 3);
    const s2 = step(`${g.text}: Woran erkennst du diese Wirkung?`, [waehle(rng, g.beob, falsche.map((f) => ({ text: f.beob, grund: `Das beobachtest du bei einer anderen Wirkung des Stroms (${WIRKUNG[f.w]}), nicht hier.`, code: "strom.wirkung-verwechselt", tag: "falsche Wirkung" })))],
      "Welche Beobachtung passt zu dieser Wirkung?", g.beob);
    return aufgabe(null, [s1, s2], `wirkungen 2 ${g.text} ${falsche.map((f) => f.text).join(",")}`);
  }
  // Stufe 3: Wirkung mit Energieart verbinden
  // Türklingel nicht: Im Kapitel Energie wandelt sie elektrische Energie in Schallenergie um (Gerätetabelle), die Bewegung des Stifts ist nur ein Zwischenschritt
  const eindeutig = (g: Geraet) => g.energie !== "Höhenenergie" && g.energie !== "" && g.text !== "Heizlüfter" && g.text !== "Türklingel";
  const gruppen = [WARME, LICHT, MAGNET, CHEMIE].map((w) => pick(rng, GERAETE.filter((g) => g.w === w && eindeutig(g))));
  const energien = ["thermische Energie", "Strahlungsenergie", "Bewegungsenergie", "chemische Energie"];
  const zeilen = shuffled(rng, gruppen);
  const rechts = shuffled(rng, energien);
  const mistakes = zeilen.flatMap((g, left) => rechts.map((r, right) => ({ left, right, e: r })).filter((x) => x.e !== g.energie)
    .map((x) => ({ left, right: x.right, message: g.energie === "Bewegungsenergie" && g.w === MAGNET ? "Der Motor dreht die Flügel. Welche Energieart gehört dazu?" : `${AUFGABEN_G(g.w, g.nom)} Welche Energieart gehört zu dieser Wirkung?` })));
  const zuordnung: Content = { t: "match", left: zeilen.map((g) => g.text), right: rechts, answer: zeilen.map((g) => rechts.indexOf(g.energie)), mistakes };
  const s1 = step("Welche Energieart wird bei jedem Gerät genutzt? Ordne zu.", [zuordnung],
    "Überlege bei jedem Gerät: Was merkst du, wenn Strom fließt? Es wird heiß, es leuchtet, es bewegt sich oder es speichert etwas in Stoffen.", // Der Weg nennt nur die zugeordneten Geräte, nicht die Regel „Heizgerät: thermische Energie“: Sie würde Schritt 2 schon beantworten
    zeilen.map((g) => `${g.text}: ${g.energie}`).join(". ") + ".");
  const noch = pick(rng, GERAETE.filter((g) => !gruppen.includes(g) && eindeutig(g)));
  const s2 = step(`Welche Energieart wird bei „${noch.text}“ genutzt?`, [waehle(rng, noch.energie, energien.filter((e) => e !== noch.energie).map((e) => ({ text: e, grund: `${AUFGABEN_G(noch.w, noch.nom)} Das ist keine ${e === "thermische Energie" ? "Heizwirkung" : e === "Strahlungsenergie" ? "Lichtwirkung" : e === "Bewegungsenergie" ? "Bewegung" : "Speicherung in Stoffen"}.`, code: "strom.energieart-verwechselt", tag: "Energieart verwechselt" })))],
    "Welche Wirkung hat das Gerät? Welche Energieart gehört dazu?", `${noch.text}: ${noch.energie}.`);
  void text;
  return aufgabe(null, [s1, s2], `wirkungen 3 ${zeilen.map((g) => g.text).join(",")} ${noch.text}`);
}
export const stromWirkungenBlock: BlockDef = block("strom-wirkungen", stromWirkungen);

export const phy7StromBBloecke: BlockDef[] = [stromRichtungBlock, stromWirkungenBlock];
