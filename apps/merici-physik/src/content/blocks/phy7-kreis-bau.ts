// Physik 7, Abschnitt 4.3: Aufbau und Schaltplan des Stromkreises (kreis-aufbau, kreis-schaltplan-lesen, kreis-schaltplan-zeichnen).
// Format „schaltplan“ (bauen, lesen, stellen) auf Jahrgang-7-Niveau: nur Lampen, Motoren, Schalter und Batterie, rein qualitativ (keine Spannung,
// kein Widerstand). Energetisch gedacht: Die Quelle gibt Energie ab, der Verbraucher wandelt sie um, die Elektronen laufen im Kreis.
import type { BlockDef, Content, Level, Rng, SchaltAufbau, SchaltDraht, SchaltFest, SchaltGap, SchaltPlatz, SchaltSzenario, SchaltTeil } from "../types";
import { nameMath } from "../physik/schaltplan";
import { aufgabe, block, einName, koerbe, pick, sample, shuffled, step, vorhersageSchritte, wahl, type Falsch, type Gen, type KorbKarte } from "./phy5-kit";
import { BUCHSTABEN, P, bauenC, lam, leuchten, lesenC, liste, mot, paare, parallel, reihe, reiheBauen, sch, stellenC, zeichenKarte, zeige, type Bt } from "./phy5-strom-kit";
import { sb } from "./phy5-strom-bild";
import { verbraucherKetteSchritt, type KetteFrage, type KetteVerbraucher } from "./phy7-kreis-energie";

const n = nameMath;
/** Anzeige ohne Leuchten und Laufen: Der Schein verriete Zustand und Antwort (schaltplan.tsx, animate: false) */
const still = (a: SchaltAufbau): Content => ({ ...zeige(a), animate: false }) as unknown as Content;
const F = (t: string, grund: string): Falsch => ({ text: t, grund });

// ---------------------------------------------------------------------------
// kreis-aufbau: Bauteile und geschlossener Kreis

const BT_KOERBE = ["Quelle", "Verbraucher", "Schalter", "Leitung"];
const BT_MELDUNG = [
  "Das ist eine Quelle: Sie gibt Energie in den Stromkreis ab.",
  "Das ist ein Verbraucher: Er wandelt elektrische Energie um. Die Elektronen laufen danach weiter im Kreis.",
  "Das ist ein Schalter: Er öffnet und schließt den Stromkreis.",
  "Das ist eine Leitung: Sie verbindet die Bauteile, in ihr bewegen sich die Elektronen.",
];
const BT_KARTEN: KorbKarte[] = [
  ...["Batterie", "Akku", "Solarzelle", "Fahrraddynamo", "Netzgerät", "Handgenerator"].map((text) => ({ text, korb: 0 })),
  ...["Glühlampe", "LED", "Elektromotor", "Heizdraht im Toaster", "Lautsprecher", "Türklingel", "Ventilator"].map((text) => ({ text, korb: 1 })),
  ...["Kippschalter", "Taster", "Lichtschalter", "Wippschalter", "Schiebeschalter"].map((text) => ({ text, korb: 2 })),
  ...["Kupferkabel", "Aluminiumdraht", "Experimentierkabel", "Anschlussleitung", "Eisendraht"].map((text) => ({ text, korb: 3 })),
];
const BT_FRAGEN: { frage: string; richtig: string; falsch: Falsch[]; hint: string; weg?: string }[] = [
  { frage: "Welche Aufgabe hat die Quelle in einem Stromkreis?", richtig: "Sie gibt Energie in den Stromkreis ab.",
    falsch: [F("Sie wandelt elektrische Energie in Licht um.", "Das macht ein Verbraucher, zum Beispiel die Lampe."), F("Sie öffnet und schließt den Stromkreis.", "Das macht der Schalter."), F("Sie verbindet die anderen Bauteile.", "Dafür sind die Leitungen da.")], hint: "Woher kommt die Energie, die später zum Beispiel Licht macht?" },
  { frage: "Welche Aufgabe hat der Verbraucher?", richtig: "Er wandelt elektrische Energie um.",
    falsch: [F("Er gibt Energie in den Stromkreis ab.", "Das macht die Quelle, zum Beispiel die Batterie."), F("Er sorgt dafür, dass Elektronen neu entstehen.", "Elektronen entstehen nicht neu. Sie sind schon im Draht und laufen im Kreis."), F("Er speichert die Elektronen.", "Die Elektronen bleiben nicht im Verbraucher, sie laufen weiter im Kreis.")], hint: "Denk an eine Lampe: Was passiert dort mit der Energie?" },
  { frage: "Wozu ist ein Schalter im Stromkreis da?", richtig: "Er öffnet und schließt den Stromkreis.",
    falsch: [F("Er liefert die Energie für die Lampe.", "Die Energie kommt aus der Quelle."), F("Er macht den Strom stärker.", "Ein Schalter ändert nichts an der Energie, er unterbricht oder schließt nur den Weg."), F("Er wandelt Energie in thermische Energie um.", "Dafür ist ein Verbraucher da.")], hint: "Was passiert mit dem Weg der Elektronen, wenn du ihn umlegst?" },
  { frage: "Was gehört zu jedem Stromkreis, der etwas bewirken soll?", richtig: "eine Quelle, ein Verbraucher und Leitungen",
    falsch: [F("nur eine Batterie und ein Schalter", "Ohne Verbraucher wird die Energie nirgends umgewandelt. Mit geschlossenem Schalter wäre das sogar ein Kurzschluss."), F("nur ein Verbraucher und ein Schalter", "Ohne Quelle gibt es keine Energie, die übertragen wird."), F("nur ein Verbraucher und Leitungen", "Ohne Quelle fehlt die Energie.")], hint: "Es braucht jemanden, der Energie liefert, jemanden, der sie nutzt, und einen Weg dazwischen." },
  { frage: "In einer Taschenlampe leuchtet eine Glühlampe. Wo ist dort die Quelle?", richtig: "in der Batterie",
    falsch: [F("in der Glühlampe", "Die Glühlampe wandelt Energie um. Sie ist der Verbraucher."), F("im Schalter", "Der Schalter öffnet und schließt den Kreis. Er liefert keine Energie."), F("im Gehäuse", "Das Gehäuse hält alles zusammen, es liefert keine Energie.")], hint: "Welches Bauteil gibt die Energie ab?", weg: "Die Batterie gibt die Energie ab. Sie ist darum die Quelle." },
  { frage: "Ein Fahrrad hat einen Dynamo und ein Licht. Was ist hier der Verbraucher?", richtig: "das Licht",
    falsch: [F("der Dynamo", "Der Dynamo gibt elektrische Energie ab. Er ist die Quelle."), F("das Vorderrad", "Das Rad treibt den Dynamo an, es gehört nicht zum Stromkreis."), F("die Kette", "Die Kette überträgt Bewegung, sie gehört nicht zum Stromkreis.")], hint: "Welches Bauteil wandelt die elektrische Energie in Strahlungsenergie um?", weg: "Das Licht wandelt elektrische Energie in Strahlungsenergie um. Es ist der Verbraucher." },
  { frage: "Ein Radio spielt Musik. Welche Energieart gibt der Lautsprecher ab?", richtig: "Schallenergie",
    falsch: [F("Strahlungsenergie", "Ein Lautsprecher macht Schall, nicht Licht."), F("chemische Energie", "Chemische Energie steckt in der Batterie, nicht im Lautsprecher."), F("Höhenenergie", "Der Lautsprecher bewegt sich nicht nach oben.")], hint: "Der Lautsprecher ist der Verbraucher. Was nimmst du von ihm wahr?", weg: "Der Lautsprecher wandelt elektrische Energie in Schallenergie um." },
  { frage: "Welche Energieart überträgt der Stromkreis von der Quelle zum Verbraucher?", richtig: "elektrische Energie",
    falsch: [F("chemische Energie", "Chemische Energie steckt in der Batterie. Übertragen wird sie als elektrische Energie."), F("Bewegungsenergie", "Die Elektronen bewegen sich zwar, übertragen wird aber elektrische Energie."), F("Schallenergie", "Schallenergie entsteht erst, wenn der Verbraucher ein Lautsprecher ist.")], hint: "Batterie und Akku speichern chemische Energie, Lampe und Motor geben andere Arten ab. Welche Art wird dazwischen übertragen?", weg: "Zwischen der Quelle und dem Verbraucher wird elektrische Energie übertragen." },
];

/** Schaltplan mit einem Fehler im Aufbau, damit der Ausfall eine Ursache hat */
type Ursache = "geschlossen" | "schalter" | "lampe" | "leitung";

function kreisAufbauStufe(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const f = pick(rng, BT_FRAGEN);
    const geraet = pick(rng, ["lampe", "motor", "klingel"] as const);
    // gelegentlich statt der Textfrage ein Energiediagramm Batterie → Verbraucher mit einer Lücke
    const mitKette = rng() < 0.3;
    const kv = pick(rng, ["gluehlampe", "led", "motor", "lautsprecher", "ventilator"] as KetteVerbraucher[]);
    const kf = pick(rng, ["ab", "auf"] as KetteFrage[]);
    return aufgabe(null, [
      step("Sortiere die Bauteile nach ihrer Aufgabe im Stromkreis.", [sb({ art: "bauteile", geraet }, ""), koerbe(rng, BT_KOERBE, BT_KARTEN, 7, Object.fromEntries(BT_KARTEN.map((k) => [k.text, BT_MELDUNG[k.korb]!])))],
        "Wer liefert Energie, wer wandelt sie um, wer öffnet und schließt, wer verbindet?", "Die Quelle gibt Energie ab. Der Verbraucher wandelt sie um. Der Schalter öffnet und schließt den Kreis."),
      mitKette ? verbraucherKetteSchritt(rng, kv, kf) : step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.weg ?? (f.richtig.endsWith(".") ? f.richtig : f.richtig + ".")),
    ], `aufbau 1 ${geraet} ${mitKette ? `kette ${kv} ${kf}` : f.frage} ${name}`);
  }
  if (level === 2) {
    const ursache0 = pick(rng, ["geschlossen", "schalter", "lampe", "leitung", "schalter", "lampe", "leitung"] as Ursache[]);
    const lampenZahl = pick(rng, [1, 2]);
    const verbr: Bt[] = lampenZahl === 1 ? [pick(rng, [lam("L"), lam("L"), mot("M")])] : pick(rng, [[lam("L_1"), lam("L_2")], [lam("L"), mot("M")]]);
    const echteUrsache: Ursache = ursache0 === "lampe" && !verbr.some((v) => v.art === "lampe") ? "leitung" : ursache0;
    const mitSchalter = echteUrsache === "schalter" || rng() < 0.5;
    const teile = shuffled(rng, [...verbr, ...(mitSchalter ? [sch("S", echteUrsache !== "schalter")] : [])]);
    if (echteUrsache === "lampe") teile.find((t) => t.art === "lampe")!.weg = true;
    const luecke = echteUrsache === "leitung" ? pick(rng, Array.from({ length: teile.length }, (_, i) => i)) : -1;
    const a = reihe(teile, luecke);
    const gesch = echteUrsache === "geschlossen";
    // bei genau einem Verbraucher steht alles in der Einzahl
    const eins = verbr.length === 1;
    const steps = [
      step("Ist der Stromkreis geschlossen?", [still(a), wahl(rng, gesch ? "Ja, der Stromkreis ist geschlossen." : "Nein, der Stromkreis ist offen.", [F(gesch ? "Nein, der Stromkreis ist offen." : "Ja, der Stromkreis ist geschlossen.", gesch ? "Prüfe jeden Schalter, jede Lampe und jede Leitung: Ist der Weg wirklich irgendwo unterbrochen?" : "Verfolge den Weg von der Batterie durch alle Bauteile und zurück. Ist er überall frei?")])],
        "Ein Stromkreis ist geschlossen, wenn die Elektronen durch alle Bauteile zur Batterie zurückkommen.", gesch ? "Der Weg durch alle Bauteile ist frei: Der Stromkreis ist geschlossen." : "Der Weg ist unterbrochen: Der Stromkreis ist offen."),
    ];
    if (gesch) {
      steps.push(step(eins ? "Welcher Verbraucher bekommt jetzt Energie? Tippe ihn an." : "Welche Verbraucher bekommen jetzt Energie? Tippe sie an.", [lesenC(a)], eins ? "Folge dem Weg der Elektronen durch den Plan: Ist er frei?" : "Folge dem Weg der Elektronen durch den Plan: Ist er bei jedem Verbraucher frei?", eins ? "Der Weg zum Verbraucher ist frei: Er bekommt Energie." : "Der Weg zu jedem Verbraucher ist frei: Er bekommt Energie."));
      steps.push(step("Was geschieht im geschlossenen Kreis mit den Elektronen und mit der Energie?", [wahl(rng, eins ? "Die Elektronen kreisen, die Energie geht zum Verbraucher." : "Die Elektronen kreisen, die Energie geht zu den Verbrauchern.", [
        F("Die Elektronen bleiben in der Batterie, nur die Energie läuft im Kreis.", "Die Elektronen laufen im ganzen Kreis, auch durch die Batterie."),
        F(eins ? "Die Elektronen laufen zum Verbraucher und bleiben dort." : "Die Elektronen laufen zu den Verbrauchern und bleiben dort.", "Sie bleiben nirgends hängen. Der Kreis ist geschlossen, sie laufen weiter zur Batterie zurück."),
      ])], "Denk an Elektronenstrom und Energiestrom.", eins ? "Der Elektronenstrom kreist, der Energiestrom geht von der Batterie zum Verbraucher." : "Der Elektronenstrom kreist, der Energiestrom geht von der Batterie zu den Verbrauchern."));
    } else {
      // Die Stelle der Unterbrechung zeigt der Plan schon (offener Schalter, gestrichelte Lampe, Lücke): Schritt 2 fragt nach den Elektronen im offenen Kreis
      steps.push(step("Was geschieht im offenen Kreis mit den Elektronen?", [wahl(rng, "Keines bewegt sich, auch nicht hinter der Unterbrechung.", [
        F("Die Elektronen laufen weiter bis zur Unterbrechung.", "Die Elektronen setzen sich nur alle gemeinsam in Bewegung. Ist der Kreis offen, steht jedes still."),
        F("Nur die Elektronen hinter der Unterbrechung laufen weiter.", "Auch dort stehen sie still. Ohne geschlossenen Kreis kann sich kein Elektron bewegen."),
      ])], "Was passiert mit den Elektronen, wenn der Weg an einer Stelle endet?", "Im offenen Kreis stehen alle Elektronen still."));
      const reparatur: Falsch[] = [F("Eine zweite Batterie einbauen.", "Die Batterie ist nicht das Problem. Der Weg ist unterbrochen."), F("Eine weitere Lampe anschließen.", "Eine weitere Lampe schließt den Kreis nicht.")];
      steps.push(echteUrsache === "leitung"
        ? step(eins ? "Wie bekommt der Verbraucher wieder Energie?" : "Wie bekommen die Verbraucher wieder Energie?", [wahl(rng, "Die fehlende Leitung anschließen.", reparatur)], "Der Weg der Elektronen muss wieder durchgehend sein.", "Die Leitung schließt den Kreis, die Elektronen laufen wieder im Kreis.")
        : step("Repariere den Stromkreis: Tippe auf das Bauteil, das du verändern musst.",
          [stellenC(a, teile.filter((t) => t.art !== "schalter").map((t) => t.name!), echteUrsache === "schalter" ? "schalter" : "lampen")], "Der Kreis muss wieder geschlossen sein.", echteUrsache === "schalter" ? "Mit geschlossenem Schalter ist der Kreis geschlossen." : "Mit der eingedrehten Lampe ist der Weg wieder frei."));
    }
    return aufgabe(null, steps, `aufbau 2 ${echteUrsache} ${teile.map((t) => `${t.name}${t.weg ? "w" : ""}${t.zu ? "z" : ""}`).join("")} ${luecke} ${name}`);
  }
  // Stufe 3: Fehler im Aufbau finden
  const fehler = pick(rng, ["rueckleitung", "ohne-verbraucher", "ueberbrueckt", "weg", "ueberbrueckt", "rueckleitung"] as const);
  let a: SchaltAufbau;
  let teile: Bt[];
  if (fehler === "ohne-verbraucher") { teile = [sch("S", true)]; a = reihe(teile); }
  else if (fehler === "rueckleitung") {
    const vs = pick(rng, [[lam("L")], [mot("M")], [lam("L_1"), lam("L_2")], [lam("L"), mot("M")]]);
    teile = shuffled(rng, [...vs, ...(rng() < 0.5 ? [sch("S", true)] : [])]); a = reihe(teile, teile.length);
  } else if (fehler === "weg") {
    const l = lam("L_1", true);
    teile = shuffled(rng, [l, pick(rng, [lam("L_2"), mot("M")]), ...(rng() < 0.4 ? [sch("S", true)] : [])]); a = reihe(teile);
  } else {
    const zwei = pick(rng, [[lam("L_1"), lam("L_2")], [lam("L"), mot("M")], [mot("M_1"), mot("M_2")]]);
    teile = shuffled(rng, [...zwei, ...(rng() < 0.4 ? [sch("S", true)] : [])]);
    const roh = reihe(teile);
    const idx = 1 + teile.findIndex((t) => t.name === zwei[0]!.name);
    a = { ...roh, drahte: [...roh.drahte!, [idx, 0, idx, 1]] };
  }
  const ver = teile.filter((t) => t.art !== "schalter");
  const FE = {
    rueckleitung: { diag: "Die Leitung zurück zur Batterie fehlt.", folge: "Der Kreis ist offen, kein Verbraucher bekommt Energie.", repa: "Die fehlende Leitung anschließen." },
    "ohne-verbraucher": { diag: "Es gibt keinen Verbraucher im Kreis.", folge: "Kurzschluss: Es fließt ein sehr starker Strom, die Kabel werden heiß.", repa: "Einen Verbraucher in den Kreis einbauen." },
    ueberbrueckt: { diag: "Ein Draht umgeht einen Verbraucher.", folge: "Die Elektronen laufen am Verbraucher vorbei, nur der andere bekommt Energie.", repa: "Den Umgehungsdraht entfernen." },
    weg: { diag: "Eine Lampe ist nicht eingeschraubt.", folge: "Der Kreis ist an der Fassung unterbrochen, kein Verbraucher bekommt Energie.", repa: "Die Lampe in die Fassung schrauben." },
  } as const;
  const hatLampe3 = teile.some((t) => t.art === "lampe");
  const gegen = (k: keyof typeof FE) => (k === "rueckleitung" ? "Alle Leitungen sind angeschlossen, der Weg zurück zur Batterie ist da." : k === "ohne-verbraucher" ? "In diesem Aufbau gibt es mindestens einen Verbraucher." : k === "ueberbrueckt" ? "Kein Draht umgeht einen Verbraucher." : "Alle Lampen sitzen fest in der Fassung.");
  // Falsche Ursachen: „Lampe nicht eingeschraubt“ nur, wenn im Bild eine Lampe sitzt (sonst steht im Text eine Lampe, im Bild aber ein Motor)
  const diagFalsch: Falsch[] = [
    ...(Object.keys(FE) as (keyof typeof FE)[]).filter((k) => k !== fehler && (k !== "weg" || hatLampe3)).map((k) => F(FE[k].diag, gegen(k))),
    ...(hatLampe3 ? [] : [F("Die Batterie ist leer.", "Eine leere Batterie siehst du im Schaltplan nicht. Hier ist der Aufbau falsch.")]),
  ];
  const tippFolge = fehler === "ohne-verbraucher" ? "Bremst ein Verbraucher den Strom, oder fließt ein sehr starker Strom?" : fehler === "ueberbrueckt" ? "Laufen die Elektronen durch den Verbraucher oder am Draht vorbei?" : "Ist der Weg für die Elektronen frei, oder ist er unterbrochen?";
  const folgeFalsch: Falsch[] = [
    F(fehler === "ohne-verbraucher" ? "Es fließt nur ein schwacher Strom, weil nichts im Kreis ist." : "Es fließt trotzdem ein schwacher Strom, die Verbraucher arbeiten nur schwach.", fehler === "ohne-verbraucher" ? "Ohne Verbraucher ist der Strom nicht schwach, sondern sehr stark." : fehler === "ueberbrueckt" ? "Durch den Draht laufen die Elektronen ungehindert, der überbrückte Verbraucher bekommt gar nichts." : "Ohne einen Weg für die Elektronen gibt es auch keinen schwachen Strom."),
    F("Die Batterie lädt sich dabei auf.", "Eine Batterie gibt Energie ab. Sie lädt sich im Stromkreis nicht auf."),
    F("Die Elektronen werden im Kreis aufgebraucht.", "Elektronen werden nicht aufgebraucht, sie kreisen."),
  ];
  const repaFalsch: Falsch[] = [F("Eine zweite Batterie einbauen.", "Die Batterie ist nicht das Problem."), F("Die Batterie umdrehen.", "Umdrehen ändert nur die Richtung der Elektronen. Am Fehler im Aufbau ändert es nichts."), F("Dickere Kabel nehmen.", "Dickere Kabel ändern nichts am Fehler im Aufbau.")];
  return aufgabe(null, [
    step("Was ist an diesem Aufbau falsch?", [still(a), wahl(rng, FE[fehler].diag, diagFalsch)],
      "Verfolge den Weg von Plus durch alle Bauteile zurück nach Minus. Wo stimmt er nicht?", FE[fehler].diag),
    step("Was geschieht in diesem Aufbau?", [wahl(rng, FE[fehler].folge, folgeFalsch)], tippFolge, FE[fehler].folge),
    step("Wie behebst du den Fehler?", [wahl(rng, FE[fehler].repa, repaFalsch)], "Was fehlt oder stört, damit Energie beim Verbraucher ankommt?", FE[fehler].repa),
  ], `aufbau 3 ${fehler} ${teile.map((t) => `${t.name}${t.weg ? "w" : ""}`).join("")} ${ver.length} ${name}`);
}

// ---------------------------------------------------------------------------
// kreis-schaltplan-lesen

interface Zeichen { name: string; art: SchaltFest["art"]; zu?: boolean; tut: string; gruppe: string }
const ZEICHEN: Zeichen[] = [
  { name: "Batterie", art: "quelle", tut: "Es gibt Energie in den Stromkreis ab.", gruppe: "quelle" },
  { name: "Glühlampe", art: "lampe", tut: "Es wandelt elektrische Energie in Strahlungsenergie um und wird nebenbei warm.", gruppe: "licht" },
  { name: "Elektromotor", art: "motor", tut: "Es wandelt elektrische Energie in Bewegungsenergie um.", gruppe: "motor" },
  { name: "LED", art: "led", tut: "Es wandelt elektrische Energie in Strahlungsenergie um.", gruppe: "licht" },
  { name: "offener Schalter", art: "schalter", zu: false, tut: "Es unterbricht den Stromkreis.", gruppe: "schalter" },
  { name: "geschlossener Schalter", art: "schalter", zu: true, tut: "Es schließt den Stromkreis.", gruppe: "schalter" },
];
const karte = (z: Zeichen): Content => zeichenKarte(z.art, z.zu);
const mitArtikel = (x: Zeichen) => (x.art === "schalter" ? (x.zu ? "der geschlossene Schalter" : "der offene Schalter") : x.name === "LED" ? "die LED" : x.art === "quelle" ? "die Batterie" : x.art === "motor" ? "der Elektromotor" : "die Glühlampe");
/** „der offene Schalter“ → „den offenen Schalter“ (Akkusativ) */
const akk = (t: string) => t.replace(/^der (\w+)e /, "den $1en ").replace(/^der /, "den ");

interface Zweig { ver: Bt; sw?: Bt; swOben?: boolean }
function planParallel(zw: Zweig[], haupt?: Bt): SchaltAufbau {
  return parallel(zw.map((z) => (z.sw ? (z.swOben ? [z.sw, z.ver] : [z.ver, z.sw]) : [z.ver])), haupt);
}

/** Zufallsplan mit Parallelzweigen; Schalter-Zustände werden von zust bestimmt (true = geschlossen) */
interface Plan { zweige: { ver: Bt; sw?: string; swOben?: boolean }[]; haupt?: string }
function zufallsPlan(rng: Rng, opt: { zweige: number; mitHaupt: boolean; schalterZahl: number }): Plan {
  const motor = rng() < 0.3 ? Math.floor(rng() * opt.zweige) : -1;
  const lampenZahl = opt.zweige - (motor >= 0 ? 1 : 0);
  let nr = 0;
  const zweige: Plan["zweige"] = Array.from({ length: opt.zweige }, (_, i) => ({ ver: i === motor ? mot("M") : lam(lampenZahl > 1 ? `L_${++nr}` : "L"), swOben: rng() < 0.5 }));
  const mitSw = shuffled(rng, zweige.map((_, i) => i)).slice(0, Math.min(opt.schalterZahl, opt.zweige));
  mitSw.forEach((i, k) => { zweige[i]!.sw = `S_${k + 1}`; });
  return { zweige, ...(opt.mitHaupt ? { haupt: "S_0" } : {}) };
}
const planAufbau = (p: Plan, zu: Record<string, boolean>): SchaltAufbau =>
  planParallel(p.zweige.map((z) => ({ ver: z.ver, swOben: !!z.swOben, ...(z.sw ? { sw: sch(z.sw, !!zu[z.sw]) } : {}) })), p.haupt ? sch(p.haupt, !!zu[p.haupt]) : undefined);
const schalterNamen = (p: Plan) => [...(p.haupt ? [p.haupt] : []), ...p.zweige.flatMap((z) => (z.sw ? [z.sw] : []))];
const vname = (b: Bt) => b.name!;

/** Plan mit zufälligen Schalterstellungen, bei dem mindestens ein Gerät läuft und mindestens eins nicht (bei mehreren) */
function planMitZustand(rng: Rng, p: Plan, bedingung: (an: string[]) => boolean): { a: SchaltAufbau; zu: Record<string, boolean>; an: string[] } {
  const namen = schalterNamen(p);
  for (let i = 0; i < 80; i++) {
    const zu = Object.fromEntries(namen.map((s) => [s, rng() < 0.55]));
    const a = planAufbau(p, zu);
    const an = leuchten(a);
    if (bedingung(an)) return { a, zu, an };
  }
  const zu = Object.fromEntries(namen.map((s) => [s, true]));
  const a = planAufbau(p, zu);
  return { a, zu, an: leuchten(a) };
}

function schaltplanLesenStufe(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const ziel = sample(rng, ZEICHEN, pick(rng, [3, 4]));
    const karten = shuffled(rng, ziel.map((z, i) => ({ z, i })));
    const answer = ziel.map((_, k) => karten.findIndex((c) => c.i === k));
    const match: Content = { t: "match", left: ziel.map((z) => z.name), right: karten.map((_, i) => BUCHSTABEN[i]!), answer, rightCards: karten.map((c) => karte(c.z)) };
    // Schritt 2 fragt nach einem Bauteil, das in Schritt 1 nicht zugeordnet wurde (sonst steht die Antwort schon da)
    const z = pick(rng, ZEICHEN.filter((x) => !ziel.includes(x)));
    const andere = sample(rng, ZEICHEN.filter((x) => x.gruppe !== z.gruppe), 3);
    const rueckwaerts = rng() < 0.45;
    const eins = step("Ordne jedem Bauteil sein Schaltzeichen zu.", [match], "Achte in jedem Zeichen auf die Form: Was steht im Kreis, wo ist eine Lücke?", "Jedes Bauteil hat sein eigenes Schaltzeichen. Beim Schalter zeigt die Lücke, ob er offen ist.");
    if (rueckwaerts) {
      // Aufgabe nennen, Schaltzeichen wählen (Bildkarten)
      const ordnung = shuffled(rng, [z, ...andere]);
      const bildwahl: Content = {
        t: "choice", options: ordnung.map((_, i) => BUCHSTABEN[i]!), answer: [ordnung.indexOf(z)], cards: ordnung.map(karte),
        mistakes: ordnung.flatMap((x, option) => (x === z ? [] : [{ option, message: `Dieses Schaltzeichen steht für ${akk(mitArtikel(x))}. Gesucht ist ein anderes Bauteil.` }])),
      };
      return aufgabe(null, [eins, step(`Welches Bauteil ${z.tut.replace(/^Es /, "").replace(/\.$/, "")}? Wähle sein Schaltzeichen.`, [bildwahl],
        "Überlege, ob das Bauteil Energie abgibt, umwandelt oder den Weg öffnet und schließt.", `Das gesuchte Bauteil ist ${mitArtikel(z)}. ${z.tut}`)], `lesen 1 ${ziel.map((x) => x.name).join(",")} ${z.name} bild ${name}`);
    }
    return aufgabe(null, [eins,
      step(`Was tut dieses Bauteil im Stromkreis?`, [karte(z), wahl(rng, z.tut, andere.map((x) => F(x.tut, `Das beschreibt ${akk(mitArtikel(x))}, nicht dieses Bauteil.`)))],
        "Überlege, ob das Bauteil Energie abgibt, umwandelt oder den Weg öffnet und schließt.", z.tut),
    ], `lesen 1 ${ziel.map((x) => x.name).join(",")} ${z.name} ${name}`);
  }
  if (level === 2) {
    const zw = pick(rng, [2, 3]);
    const p = zufallsPlan(rng, { zweige: zw, mitHaupt: rng() < 0.4, schalterZahl: Math.max(1, zw - pick(rng, [0, 1])) });
    const alle = p.zweige.map((z) => vname(z.ver));
    const { a, zu, an } = planMitZustand(rng, p, (x) => x.length < alle.length);
    const dunkel = alle.filter((x) => !an.includes(x));
    const intro = pick(rng, [`${name} zeichnet den Schaltplan einer Schaltung mit mehreren Verbrauchern.`, `Im Physikraum hängen mehrere Verbraucher an einer Batterie.`, `${name} hat diese Schaltung gebaut.`, "Das ist der Schaltplan einer Beleuchtung."]);
    const tipp = "Verfolge den Weg durch jeden Zweig. Ist darauf ein Schalter offen, bekommt dieser Zweig keine Energie.";
    const steps = [step("Welche Verbraucher arbeiten? Tippe sie an.", [lesenC(a)], tipp, an.length ? `${liste(an.map(n))} ${an.length > 1 ? "bekommen" : "bekommt"} Energie.` : "Kein Verbraucher bekommt Energie.")];
    const z0 = dunkel[0]!;
    const zweig = p.zweige.find((z) => vname(z.ver) === z0)!;
    const hauptOffen = p.haupt && !zu[p.haupt];
    const ursache = hauptOffen ? `Der Schalter ${n(p.haupt!)} im Hauptkreis ist offen. Dann bekommt kein Zweig Energie.` : `Der Schalter ${n(zweig.sw!)} ist offen: Der Zweig mit ${n(z0)} ist unterbrochen.`;
    const nachbar = an[0];
    const falsch: Falsch[] = [
      F("Die Batterie ist leer.", an.length ? `Dann würde auch ${n(nachbar!)} nicht arbeiten.` : "Dass die Batterie leer ist, siehst du im Plan nicht. Hier ist ein Schalter offen."),
      F(`${n(z0)} wandelt zu viel Energie um und arbeitet darum nicht.`, "Ein Verbraucher hört nicht auf zu arbeiten, weil er viel Energie umwandelt. Hier ist der Weg unterbrochen."),
      ...(an.length ? [F(`Die Elektronen sind in ${n(nachbar!)} aufgebraucht, für ${n(z0)} bleiben keine.`, "Elektronen werden nicht aufgebraucht. Sie kreisen durch jeden Zweig, dessen Weg geschlossen ist.")] : [F("Alle Verbraucher sind kaputt.", "Du siehst im Plan den offenen Schalter. Das erklärt, warum alle aus sind.")]),
    ];
    steps.push(step(`Warum arbeitet ${n(z0)} nicht?`, [wahl(rng, ursache, falsch)], "Verfolge den Weg zu diesem Verbraucher. Wo kommen die Elektronen nicht weiter?", ursache));
    return aufgabe(intro, steps, `lesen 2 ${zw} ${p.haupt ?? "-"} ${p.zweige.map((z) => `${vname(z.ver)}${z.sw ?? ""}`).join(",")} ${Object.entries(zu).map(([k, v]) => `${k}${v ? 1 : 0}`).join("")} ${name}`);
  }
  // Stufe 3: Schalter in zwei Stellungen
  const zw = pick(rng, [2, 3]);
  const p = zufallsPlan(rng, { zweige: zw, mitHaupt: rng() < 0.45, schalterZahl: zw });
  const namen = schalterNamen(p);
  const alle = p.zweige.map((z) => vname(z.ver));
  const start = planMitZustand(rng, p, (an) => an.length >= 1 && an.length < alle.length);
  const s = pick(rng, namen);
  const zuOffen = { ...start.zu, [s]: false }, zuZu = { ...start.zu, [s]: true };
  const aOffen = planAufbau(p, zuOffen), aZu = planAufbau(p, zuZu);
  const anOffen = leuchten(aOffen), anZu = leuchten(aZu);
  // Ziel: andere Stellung als jetzt, mit mindestens einem arbeitenden Verbraucher
  const ziel = planMitZustand(rng, p, (an) => an.length >= 1 && an.length < alle.length && an.join() !== leuchten(planAufbau(p, start.zu)).join());
  const zielAn = ziel.an;
  const lesenStep = (a: SchaltAufbau, an: string[], zustand: string) => step(`${zustand} Welche Verbraucher arbeiten? Tippe sie an.`, [lesenC(a)], "Prüfe jeden Zweig: Ist auf dem Weg ein Schalter offen?", an.length ? `${liste(an.map(n))} ${an.length > 1 ? "bekommen" : "bekommt"} Energie.` : "Der Kreis ist unterbrochen, kein Verbraucher bekommt Energie.");
  return aufgabe(pick(rng, [`${name} untersucht eine Schaltung und legt einen Schalter in beide Stellungen um.`, "In dieser Schaltung kannst du einen Schalter in zwei Stellungen bringen.", `${name} fragt: Was ändert sich, wenn man einen Schalter umlegt?`]), [
    lesenStep(aOffen, anOffen, `Der Schalter ${n(s)} ist offen (die anderen Schalter bleiben, wie sie sind).`),
    lesenStep(aZu, anZu, `Jetzt wird ${n(s)} geschlossen.`),
    step(`Stelle die Schalter so, dass genau ${liste(zielAn.map(n))} ${zielAn.length > 1 ? "arbeiten" : "arbeitet"}.`, [stellenC(planAufbau(p, start.zu), zielAn, "schalter")],
      "Ein Verbraucher arbeitet, wenn auf seinem ganzen Weg alle Schalter geschlossen sind.", "Die Schalter lassen die Elektronen nur durch die gewünschten Zweige laufen."),
  ], `lesen 3 ${zw} ${p.haupt ?? "-"} ${p.zweige.map((z) => `${vname(z.ver)}${z.sw ?? ""}`).join(",")} ${Object.entries(start.zu).map(([k, v]) => `${k}${v ? 1 : 0}`).join("")} ${s} ${zielAn.join("")}`);
}

// ---------------------------------------------------------------------------
// kreis-schaltplan-zeichnen

const KONTEXT_LICHT = ["eine Taschenlampe", "ein Fahrradlicht", "ein Nachtlicht", "eine Zeltlampe", "eine Laterne für Sankt Martin", "eine Stirnlampe", "ein Puppenhaus mit Licht", "eine Schreibtischlampe mit Batterie"];
const KONTEXT_MOTOR = ["ein Handventilator", "ein Modellauto", "ein Spielzeugboot", "ein Rührstab für Kakao", "ein kleines Windrad", "ein Modellhubschrauber"];

const EN_FRAGE: Record<"lampe" | "motor", { frage: string; richtig: string; falsch: Falsch[]; hint: string; warum: string }[]> = {
  lampe: [
    { frage: "Welche Energieart gibt die Lampe ab, damit du sie sehen kannst?", richtig: "Strahlungsenergie", falsch: [F("Schallenergie", "Eine Lampe leuchtet, sie macht keinen Schall."), F("chemische Energie", "Chemische Energie steckt in der Batterie, die Lampe gibt sie nicht ab."), F("Bewegungsenergie", "Die Lampe bewegt sich nicht.")], hint: "Was siehst du an der Lampe?", warum: "Die Lampe wandelt elektrische Energie in Strahlungsenergie um. Das Licht siehst du." },
    { frage: "Welche Energieart nimmt die Lampe aus dem Stromkreis auf?", richtig: "elektrische Energie", falsch: [F("chemische Energie", "Chemische Energie steckt in der Batterie. Im Stromkreis wird elektrische Energie übertragen."), F("Strahlungsenergie", "Strahlungsenergie gibt die Lampe ab."), F("Höhenenergie", "Höhenenergie hat mit der Höhe zu tun, nicht mit dem Stromkreis.")], hint: "Welche Energieart überträgt der Stromkreis?", warum: "Der Stromkreis überträgt elektrische Energie von der Batterie zur Lampe." },
    { frage: "Was geht beim Leuchten der Lampe nebenbei an die Umgebung?", richtig: "thermische Energie", falsch: [F("Schallenergie", "Eine Lampe ist leise."), F("elektrische Energie", "Elektrische Energie wird in der Lampe umgewandelt."), F("Höhenenergie", "Die Lampe wird nicht angehoben.")], hint: "Was spürst du, wenn du die Hand an eine Glühlampe hältst?", warum: "Die Lampe wird warm: Ein Teil der Energie geht als thermische Energie an die Umgebung." },
  ],
  motor: [
    { frage: "Welche Energieart gibt der Motor ab, wenn er sich dreht?", richtig: "Bewegungsenergie", falsch: [F("Strahlungsenergie", "Ein Motor leuchtet nicht."), F("chemische Energie", "Chemische Energie steckt in der Batterie."), F("Spannenergie", "Der Motor spannt keine Feder.")], hint: "Was tut der Motor?", warum: "Der Motor wandelt elektrische Energie in Bewegungsenergie um." },
    { frage: "Welche Energieart nimmt der Motor aus dem Stromkreis auf?", richtig: "elektrische Energie", falsch: [F("Bewegungsenergie", "Bewegungsenergie gibt der Motor ab."), F("chemische Energie", "Chemische Energie steckt in der Batterie. Im Stromkreis wird elektrische Energie übertragen."), F("Höhenenergie", "Höhenenergie hat hier keine Rolle.")], hint: "Welche Energieart überträgt der Stromkreis?", warum: "Der Stromkreis überträgt elektrische Energie von der Batterie zum Motor." },
    { frage: "Was geht nebenbei an die Umgebung, wenn der Motor läuft?", richtig: "thermische Energie und Schallenergie", falsch: [F("nur Strahlungsenergie", "Ein Motor leuchtet nicht."), F("chemische Energie", "Chemische Energie steckt in der Batterie."), F("nichts", "Ein Motor wird warm und brummt.")], hint: "Was spürst und hörst du am laufenden Motor?", warum: "Der Motor wird warm und brummt: Nebenbei gehen thermische Energie und Schallenergie an die Umgebung." },
  ],
};

/** Verbraucher parallel (Lampen und Motoren), optional mit gemeinsamem Hauptschalter S */
function parallelGap(vs: Bt[], haupt: boolean): SchaltGap {
  const leiste: SchaltTeil[] = [{ art: "quelle", name: "B" }, ...(haupt ? [{ art: "schalter" as const, name: "S" }] : []), ...vs.map((v) => ({ art: v.art as SchaltTeil["art"], name: v.name }))];
  const x0 = haupt ? 4 : 3;
  const teile: SchaltPlatz[] = [P(0, 0, 90), ...(haupt ? [P(1, 0)] : []), ...vs.map((_, i) => P(x0 + 3 * i, 0, 90))];
  const li = (i: number) => (haupt ? 2 : 1) + i;
  const drahte: SchaltDraht[] = [];
  if (haupt) drahte.push([0, 0, 1, 0]);
  drahte.push(haupt ? [1, 1, li(0), 0] : [0, 0, li(0), 0], [0, 1, li(0), 1]);
  for (let i = 1; i < vs.length; i++) drahte.push([li(i - 1), 0, li(i), 0], [li(i - 1), 1, li(i), 1]);
  const zu: Record<string, 0 | 1> = haupt ? { S: 1 } : {};
  const namen = vs.map((v) => v.name!);
  const szenarien: SchaltSzenario[] = [{ schalter: zu, leuchtet: namen }, ...(haupt ? [{ schalter: { S: 0 as const }, leuchtet: [] }] : []), ...vs.filter((v) => v.art === "lampe").map((v) => ({ schalter: zu, weg: [v.name!], leuchtet: namen.filter((x) => x !== v.name) }))];
  return { gap: "schaltplan", modus: "bauen", aufbau: { breite: x0 + 3 * (vs.length - 1) + 1, hoehe: 3 }, leiste, struktur: paare(namen).map(([a, b]) => ({ art: "parallel" as const, a, b })), szenarien, loesung: { teile, drahte } };
}

/** zwei Verbraucher parallel, jeder mit eigenem Schalter S_1 und S_2 in seinem Zweig */
function einzelSchalterGap(vs: [Bt, Bt]): SchaltGap {
  const leiste: SchaltTeil[] = [{ art: "quelle", name: "B" }, ...vs.flatMap((v, i) => [{ art: v.art as SchaltTeil["art"], name: v.name }, { art: "schalter" as const, name: `S_${i + 1}` }])];
  const teile: SchaltPlatz[] = [P(0, 0, 90), ...vs.flatMap((_, i) => [P(3 + 3 * i, 0, 90), P(3 + 3 * i, 3, 90)])];
  const V = (i: number) => 1 + 2 * i, S = (i: number) => 2 + 2 * i;
  const drahte: SchaltDraht[] = [[0, 0, V(0), 0], [V(0), 0, V(1), 0], [V(0), 1, S(0), 0], [V(1), 1, S(1), 0], [0, 1, S(0), 1], [S(0), 1, S(1), 1]];
  const kombis: [0 | 1, 0 | 1][] = [[1, 1], [1, 0], [0, 1], [0, 0]];
  const szenarien: SchaltSzenario[] = kombis.map(([a, b]) => ({ schalter: { S_1: a, S_2: b }, leuchtet: [...(a ? [vs[0].name!] : []), ...(b ? [vs[1].name!] : [])] }));
  return { gap: "schaltplan", modus: "bauen", aufbau: { breite: 7, hoehe: 6 }, leiste, szenarien, loesung: { teile, drahte } };
}

function schaltplanZeichnenStufe(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const motor = rng() < 0.35;
    const g = motor ? mot("M") : lam("L");
    const kontext = motor ? pick(rng, KONTEXT_MOTOR) : pick(rng, KONTEXT_LICHT);
    const mitS = rng() < 0.5;
    const teile: Bt[] = mitS ? (rng() < 0.5 ? [sch("S"), g] : [g, sch("S")]) : [g];
    const frage = pick(rng, ["ab", "auf", "neben"] as KetteFrage[]);
    const wirkt = motor ? "dreht sich" : "leuchtet";
    return aufgabe(`${name} baut ${kontext}.`, [
      step(`Zeichne den Schaltplan. Die Batterie ${n("B")} versorgt ${motor ? "den Motor" : "die Lampe"} ${n(g.name!)}.${mitS ? ` Der Schalter ${n("S")} schaltet ${motor ? "ihn" : "sie"} ein und aus.` : ""}`,
        [bauenC(reiheBauen(teile))], "Die Elektronen müssen im Kreis laufen können: von der Batterie durch alle Bauteile und zurück.", mitS ? `Bei geschlossenem Schalter ist der Kreis geschlossen und ${motor ? "der Motor" : "die Lampe"} ${wirkt}.` : `Der Kreis ist geschlossen: ${motor ? "Der Motor" : "Die Lampe"} ${wirkt}.`),
      verbraucherKetteSchritt(rng, motor ? "motor" : "gluehlampe", frage),
    ], `zeichnen 1 ${kontext} ${teile.map((t) => t.name).join("")} ${frage}`);
  }
  if (level === 2) {
    const motor = rng() < 0.4;
    const offen = rng() < 0.5;
    const g = motor ? mot("M") : lam("L");
    const teile: Bt[] = rng() < 0.5 ? [sch("S"), g] : [g, sch("S")];
    const f = pick(rng, EN_FRAGE[motor ? "motor" : "lampe"]);
    const intro = pick(rng, [`${name} hat einen Stromkreis aufgebaut und fotografiert.`, "Das Foto zeigt einen Versuchsaufbau aus dem Physikraum.", `${name} zeigt dir das Foto vom Aufbau.`, "Auf dem Foto siehst du den Aufbau eines Stromkreises."]);
    return aufgabe(intro, [
      step("Zeichne den Schaltplan zum Foto. Der Schalter gehört dazu.",
        [sb({ art: "foto", aufbau: motor ? "motor" : "lampe", offen }), bauenC(reiheBauen(teile))],
        "Ein Schaltplan zeigt, welche Bauteile verbunden sind. Farbe und Länge der Kabel zählen nicht.", "Im Plan stehen Schaltzeichen und gerade Leitungen. Quelle, Schalter und Verbraucher sind durch Leitungen verbunden."),
      step(offen ? `Auf dem Foto ist der Schalter offen. Was passiert im Aufbau?` : f.frage, [wahl(rng, offen ? `Der Kreis ist offen: ${motor ? "Der Motor bekommt" : "Die Lampe bekommt"} keine Energie.` : f.richtig, offen
        ? [F(`${motor ? "Der Motor läuft" : "Die Lampe leuchtet"} trotzdem, nur schwächer.`, "Bei offenem Schalter ist der Weg unterbrochen. Die Elektronen laufen nicht, es wird keine Energie übertragen."), F("Die Batterie gibt jetzt besonders viel Energie ab.", "Ohne geschlossenen Kreis gibt die Batterie keine Energie ab.")]
        : f.falsch)],
        offen ? "Kann ein Weg durch den offenen Schalter führen?" : f.hint, offen ? "Offener Schalter, offener Kreis: keine Energie für den Verbraucher." : f.warum),
      offen
        ? step(`Jetzt soll ${motor ? "der Motor laufen" : "die Lampe leuchten"}. Tippe auf das Bauteil, das du verändern musst.`, [stellenC(reihe(teile), [g.name!], "schalter")],
          "Woran erkennst du auf dem Foto, dass der Kreis offen ist?", "Mit geschlossenem Schalter ist der Kreis geschlossen, die Elektronen kreisen und der Verbraucher bekommt Energie.")
        : step(`Der Schalter ist geschlossen. Tippe ${motor ? "den Motor" : "die Lampe"} an, wenn ${motor ? "er läuft" : "sie leuchtet"}.`, [lesenC(reihe(teile.map((t) => (t.art === "schalter" ? sch("S", true) : t))))],
          "Ist der Weg der Elektronen durch alle Bauteile frei?", "Bei geschlossenem Schalter ist der Kreis geschlossen, der Verbraucher bekommt Energie."),
    ], `zeichnen 2 ${motor ? "m" : "l"} ${offen} ${teile.map((t) => t.name).join("")} ${name} ${f.frage}`);
  }
  const art = pick(rng, ["reihe", "parallel", "einzel", "parallel", "einzel"] as const);
  // Reihe und parallel: Die erste Lampe wird herausgedreht (so zeigt das Bild die Beobachtung), beim Einzelschalter sind auch Motoren möglich
  const paar: [Bt, Bt] = art === "einzel" ? pick(rng, [[lam("L_1"), lam("L_2")], [lam("L"), mot("M")], [mot("M_1"), mot("M_2")]] as [Bt, Bt][]) : pick(rng, [[lam("L_1"), lam("L_2")], [lam("L"), mot("M")]] as [Bt, Bt][]);
  const [v1, v2] = paar;
  const w = (b: Bt) => (b.art === "motor" ? "dreht sich" : "leuchtet");
  const bezeichnung = (b: Bt) => `${b.art === "motor" ? "Motor" : "Lampe"} ${n(b.name!)}`;
  const weiter = `${bezeichnung(v2)} ${w(v2)} weiter.`;
  const aus = `${bezeichnung(v2)} ${v2.art === "motor" ? "steht still" : "geht auch aus"}.`;
  const herausgedreht = { ...v1, weg: true };
  let gap: SchaltGap, beschr: string, frage: string, vermutungen: string[], richtig: number, vorher: SchaltAufbau, nachher: SchaltAufbau, erklRichtig: string, erklFalsch: Falsch[], erkl: string, tipp: string;
  if (art === "reihe") {
    gap = reiheBauen([sch("S"), v1, v2]);
    beschr = `Batterie ${n("B")}, Schalter ${n("S")}, ${bezeichnung(v1)} und ${bezeichnung(v2)} liegen hintereinander in einem Kreis.`;
    frage = `Was geschieht mit ${bezeichnung(v2)}, wenn du ${bezeichnung(v1)} herausdrehst?`;
    vermutungen = [weiter, aus]; richtig = 1;
    vorher = reihe([sch("S", true), v1, v2]); nachher = reihe([sch("S", true), herausgedreht, v2]);
    erklRichtig = "Es gibt nur einen Weg für die Elektronen, er ist unterbrochen.";
    erklFalsch = [F("Die Batterie gibt jetzt der anderen Lampe die ganze Energie.", "Ohne geschlossenen Kreis gibt die Batterie keine Energie ab."), F("Die Elektronen bleiben in der herausgedrehten Lampe hängen.", "Elektronen bleiben nirgends hängen. Der einzige Weg ist unterbrochen, darum kreisen sie nicht mehr.")];
    erkl = "In einer Reihenschaltung gibt es nur einen Weg. Fällt ein Teil aus, ist der Kreis offen."; tipp = "Es gibt nur einen Weg für die Elektronen, der durch alle Bauteile führt.";
  } else if (art === "parallel") {
    gap = parallelGap([v1, v2], true);
    beschr = `${bezeichnung(v1)} und ${bezeichnung(v2)} liegen nebeneinander an der Batterie ${n("B")}. Ein Schalter ${n("S")} schaltet beide.`;
    frage = `Was geschieht mit ${bezeichnung(v2)}, wenn du ${bezeichnung(v1)} herausdrehst?`;
    vermutungen = [weiter, aus]; richtig = 0;
    vorher = parallel([[v1], [v2]], sch("S", true)); nachher = parallel([[herausgedreht], [v2]], sch("S", true));
    erklRichtig = `Jeder Verbraucher hat seinen eigenen Weg zur Batterie. Der Weg von ${bezeichnung(v2)} bleibt geschlossen.`;
    erklFalsch = [F("Alle Verbraucher teilen sich einen einzigen Weg.", "Hier liegen die Verbraucher nebeneinander. Jeder hat seinen eigenen Weg zur Batterie."), F("Die Batterie gibt nur noch Energie ab, wenn beide Verbraucher da sind.", `Die Batterie gibt Energie an jeden geschlossenen Weg ab. Der Weg durch ${bezeichnung(v2)} bleibt geschlossen.`)];
    erkl = "Jeder Zweig bildet mit der Batterie einen eigenen Kreis. Ist ein Zweig offen, arbeitet der andere weiter."; tipp = `Verfolge den Weg durch ${bezeichnung(v2)} bis zur Batterie. Musst du dabei auch durch ${bezeichnung(v1)}?`;
  } else {
    gap = einzelSchalterGap(paar);
    beschr = `${bezeichnung(v1)} und ${bezeichnung(v2)} liegen nebeneinander an der Batterie ${n("B")}. ${n("S_1")} schaltet ${n(v1.name!)}, ${n("S_2")} schaltet ${n(v2.name!)}.`;
    frage = `Du öffnest ${n("S_1")} und lässt ${n("S_2")} geschlossen. Was geschieht?`;
    const opt = [`${bezeichnung(v1)} bekommt keine Energie, ${bezeichnung(v2)} ${w(v2)} weiter.`, "Beide Verbraucher bekommen keine Energie.", `${bezeichnung(v2)} bekommt keine Energie, ${bezeichnung(v1)} ${w(v1)} weiter.`];
    const ord = shuffled(rng, [0, 1, 2]);
    vermutungen = ord.map((i) => opt[i]!); richtig = ord.indexOf(0);
    vorher = planParallel([{ ver: v1, sw: sch("S_1", true) }, { ver: v2, sw: sch("S_2", true) }]); nachher = planParallel([{ ver: v1, sw: sch("S_1", false) }, { ver: v2, sw: sch("S_2", true) }]);
    erklRichtig = "Jeder Schalter unterbricht nur den Zweig seines Verbrauchers.";
    erklFalsch = [F("Ein offener Schalter unterbricht die ganze Schaltung.", `Hier hat jeder Verbraucher seinen eigenen Zweig. ${n("S_2")} bildet mit der Batterie weiter einen geschlossenen Kreis.`), F("Jeder Schalter schaltet beide Verbraucher.", `Jeder Schalter liegt nur im Zweig eines Verbrauchers: ${n("S_1")} bei ${n(v1.name!)}, ${n("S_2")} bei ${n(v2.name!)}.`)];
    erkl = "Ein offener Schalter unterbricht nur den Zweig, in dem er liegt."; tipp = "Welcher Schalter liegt in welchem Zweig?";
  }
  return aufgabe(`${name} plant eine Schaltung.`, [
    step(`Zeichne den Schaltplan. ${beschr}`, [bauenC(gap)], "Fange mit der Batterie an und folge dem Weg der Elektronen bis zurück zur Batterie.", "Der Plan zeigt, welche Wege die Elektronen nehmen können."),
    ...vorhersageSchritte({
      frage, situation: [zeige(vorher)], vermutungen, richtig, beobachtung: vermutungen[richtig]!, beobachtungBild: [zeige(nachher)], warum: "Warum ist das so?",
      erklaerung: wahl(rng, erklRichtig, erklFalsch), hint: tipp, explanation: erkl,
    }, 1),
  ], `zeichnen 3 ${art} ${v1.name}${v2.name} ${name}`);
}

export const phy7KreisBauBlocks: BlockDef[] = [
  block("kreis-aufbau", kreisAufbauStufe),
  block("kreis-schaltplan-lesen", schaltplanLesenStufe),
  block("kreis-schaltplan-zeichnen", schaltplanZeichnenStufe),
];
