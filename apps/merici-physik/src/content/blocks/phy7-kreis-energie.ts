// Physik 7, Abschnitt 4.3: Energie im Stromkreis (kreis-energiekette, kreis-elektronen-energie).
// kreis-energiekette: Energieflussdiagramme von Batterie, Solarzelle, Windkraftanlage und Dynamo zu Lampe, LED, Motor, Lautsprecher, Heizplatte …
// (Stufe 1 Pfeile beschriften, Stufe 2 mit Pfeilen an die Umgebung, Stufe 3 mit Akku als Speicher). Die Geräte kommen aus der gemeinsamen Tabelle.
// kreis-elektronen-energie: Elektronenstrom und Energiestrom getrennt (Sortierkörbe, Format „elektronenkreis“, Bildkarten, Klassenchat).
import { envChoice } from "../flow";
import { energyName } from "../physik/energie";
import type { BlockDef, Content, EnergyForm, FlowBox, FlowContent, Level, Rng, SelectGap, Step } from "../types";
import { elektronenkreisBild, elektronenkreisBeispiel, elektronenkreisKarte, elektronenkreisSzene } from "./phy7-kreis-kit";
import { ohneOffenenSchall } from "./energie-45-util";
import { GERAETE_TABELLE, SPEICHER_SATZ, type GeraetDef } from "./energie-geraete";
import { ART, G, arrowGap, boxOf, formOptions, type Glied, type Kette, FORMS8 } from "./util-energie";
import { aufgabe, einName, koerbe, pick, sample, shuffled, step, text, wahl, werHatRecht, type Falsch, type Gen, type KorbKarte, type RechtFall } from "./phy5-kit";
import { block } from "./phy11-util";

const E = energyName;
const F = (t: string, grund: string): Falsch => ({ text: t, grund });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const stripEnv = (g: Glied): Glied => { const { env: _e, ...r } = g; return r; };
/** „der Akku“, „die Batterie“ (Nominativ, klein) und „dem Akku“, „der Batterie“ (Dativ) */
const art = (g: Glied) => (ART[g.name] ?? "Der").toLowerCase();
const dat = (g: Glied) => `${({ der: "dem", die: "der", das: "dem" } as Record<string, string>)[art(g)]} ${g.name}`;
const nom = (g: Glied) => `${art(g)} ${g.name}`;
/** „von der Batterie“, „vom Dynamo“ und „zur Lampe“, „zum Toaster“ */
const zu = (g: Glied) => (art(g) === "die" ? `zur ${g.name}` : `zum ${g.name}`);

// ---------------------------------------------------------------------------
// Bausteine der Ketten: Quelle und Verbraucher

interface Quelle { id: string; im: string; glieder: Glied[]; arrows: EnergyForm[] }
const QUELLEN: Quelle[] = [
  { id: "batterie", im: "eine Batterie", glieder: [G.batterie], arrows: ["chemisch", "elektrisch"] },
  { id: "solar", im: "eine Solarzelle", glieder: [G.solarzelle], arrows: ["strahlung", "elektrisch"] },
  { id: "wind", im: "eine Windkraftanlage", glieder: [G.windkraft], arrows: ["bewegung", "elektrisch"] },
  { id: "dynamo", im: "ein Dynamo, den du mit der Hand antreibst", glieder: [G.muskel, G.dynamo], arrows: ["chemisch", "bewegung", "elektrisch"] },
];

interface Verbraucher { key: keyof typeof GERAETE_TABELLE; g: Glied; satz: string; spaeter: string; aus: EnergyForm; env: EnergyForm[]; sound?: string }
const mkV = (key: keyof typeof GERAETE_TABELLE, g: Glied, satz: string, spaeter: string): Verbraucher => {
  const t: GeraetDef = GERAETE_TABELLE[key];
  return { key, g: stripEnv(g), satz, spaeter, aus: t.to, env: ohneOffenenSchall(t.name, t.env), ...(t.sound ? { sound: t.sound } : {}) };
};
const VERBRAUCHER: Verbraucher[] = [
  mkV("gluehlampe", G.lampe, "Eine Glühlampe leuchtet", "lässt der Akku eine Glühlampe leuchten"),
  mkV("led", G.led, "Eine LED leuchtet", "lässt der Akku eine LED leuchten"),
  mkV("motor", G.motor, "Ein Elektromotor dreht sich", "treibt der Akku einen Elektromotor an"),
  mkV("ventilator", G.ventilator, "Ein Ventilator läuft", "treibt der Akku einen Ventilator an"),
  mkV("lautsprecher", G.lautsprecher, "Ein Lautsprecher spielt Musik", "spielt ein Lautsprecher mit dem Akku Musik"),
  mkV("heizplatte", G.heizplatte, "Eine Heizplatte wird heiß", "heizt der Akku eine Heizplatte"),
  mkV("herdplatte", G.herdplatte, "Eine Herdplatte wird heiß", "heizt der Akku eine Herdplatte"),
  mkV("toaster", G.toaster, "Ein Toaster röstet Brot", "röstet ein Toaster mit dem Akku Brot"),
  mkV("wasserkocher", G.wasserkocher, "Ein Wasserkocher erhitzt Wasser", "erhitzt ein Wasserkocher mit dem Akku Wasser"),
];
/** Heizgeräte brauchen viel Energie pro Sekunde: Sie hängen hier nur an der Windkraftanlage, nie an Batterie, Solarzelle oder Handdynamo */
const quelleFuer = (rng: Rng, v: Verbraucher): Quelle => (v.aus === "thermisch" ? QUELLEN.find((x) => x.id === "wind")! : pick(rng, QUELLEN));
/** Stufe 2 fragt, was nebenbei an die Umgebung geht: Heizgeräte kommen dort nicht vor (Wärme ist ihr Zweck, die Lösung „keine“ wirkte falsch) */
const mitEnv = VERBRAUCHER.filter((v) => v.env.length > 0);

/** Kette aus Quelle und Verbraucher (ohne Umgebungspfeile an den Kästchen) */
function kette(q: Quelle, v: Verbraucher, id: string): Kette {
  return { id, ctx: id, text: `${v.satz}. Im Stromkreis liegt ${q.im}.`, arrows: [...q.arrows, v.aus], glieder: [...q.glieder.map(stripEnv), v.g] };
}

const textOf = (k: Kette): Content => text(k.text);

// ---------------------------------------------------------------------------
// Diagramm mit Lücken an den Pfeilen

/** Pfeile, die das Kind beschriftet: der letzte Pfeil und der elektrische kommen bevorzugt dran */
function versteckt(rng: Rng, k: Kette, anzahl: number): number[] {
  const alle = k.arrows.map((_, i) => i);
  const bevor = shuffled(rng, [alle[alle.length - 1]!, alle.find((i) => k.arrows[i] === "elektrisch")!]);
  const wahlSet = new Set<number>(bevor.slice(0, Math.min(anzahl, 2)));
  for (const i of shuffled(rng, alle)) if (wahlSet.size < anzahl) wahlSet.add(i);
  return [...wahlSet].sort((x, y) => x - y);
}

/** Jede falsche Option am Pfeil bekommt einen Hinweis: die typischen Verwechslungen aus arrowMistakes, für den Rest ein Satz zur Stelle im Diagramm */
function mitMeldungen(k: Kette, i: number, gap: SelectGap): SelectGap {
  const schon = new Set((gap.mistakes ?? []).map((m) => m.option));
  const strom = k.arrows[i] === "elektrisch";
  const extra = gap.options.flatMap((_, option) => (option === gap.answer || schon.has(option) ? [] : [{
    option,
    message: strom
      ? "Das ist nicht die Energie, die der Stromkreis überträgt. Frage dich: Was gibt die Quelle in den Stromkreis ab?"
      : "Das passt nicht an diese Stelle. Prüfe, welche Energieart das Gerät davor aufnimmt und welche es danach abgibt.",
  }]));
  return extra.length ? { ...gap, mistakes: [...(gap.mistakes ?? []), ...extra] } : gap;
}

function kettenDiagramm(rng: Rng, k: Kette, luecken: number[], nOptionen: number): FlowContent {
  const chain: FlowContent["chain"] = [];
  const n = k.glieder.length;
  for (let i = 0; i <= n; i++) {
    const nachbarn = [k.arrows[i - 1], k.arrows[i + 1]].filter((x): x is EnergyForm => typeof x === "string");
    chain.push(luecken.includes(i) ? mitMeldungen(k, i, arrowGap(k, i, formOptions(rng, k.arrows[i] as EnergyForm, nOptionen, nachbarn, FORMS8), rng)) : k.arrows[i]!);
    if (i < n) chain.push(boxOf(k.glieder[i]!));
  }
  return { t: "flow", animate: "always", chain };
}

// ---------------------------------------------------------------------------
// Stufe 1: Pfeile beschriften

function aufgabeFragen(v: Verbraucher): { frage: string; richtig: string; falsch: Falsch[]; hint: string; weg?: string }[] {
  return [
    { frage: "Welche Aufgabe hat der Stromkreis in dieser Kette?", richtig: `Er überträgt Energie ${zu(v.g)}.`,
      falsch: [F("Er erzeugt neue Energie aus nichts.", "Energie wird nie neu erzeugt. Sie wird übertragen und umgewandelt."), F("Er speichert die Energie dauerhaft im Kabel.", "Im Kabel wird Energie nicht gespeichert, sie wird nur übertragen."), F("Er wandelt Strom in Elektronen um.", "Die Elektronen sind schon im Draht. Sie laufen im Kreis.")], hint: "Der Stromkreis bringt die Energie von dem, der sie liefert, zu dem, der sie nutzt." },
    { frage: "Was geschieht mit den Elektronen, während der Stromkreis Energie überträgt?", richtig: "Sie laufen im Kreis und bleiben alle erhalten.",
      falsch: [F("Sie bleiben im Verbraucher und werden dort weniger.", "Es sind nicht weniger Elektronen. Hinter dem Verbraucher laufen genauso viele wie davor."), F("Sie verwandeln sich in die übertragene Energie.", "Elektronen sind Teilchen, keine Energie. Sie übertragen die Energie nur."), F("Sie bleiben im Verbraucher hängen.", "Sie laufen durch den Verbraucher hindurch und weiter im Kreis.")], hint: "Kreisen die Elektronen, oder werden sie unterwegs weniger?", weg: "Die Elektronen kreisen und übertragen die Energie. Es bleiben immer alle im Kreis." },
  ];
}

function energiekette1(rng: Rng): Gen {
  const v = pick(rng, VERBRAUCHER);
  const q = quelleFuer(rng, v);
  const k = kette(q, v, `${q.id}-${v.key}`);
  const luecken = versteckt(rng, k, 2);
  const fd = kettenDiagramm(rng, k, luecken, pick(rng, [3, 4]));
  const f = pick(rng, aufgabeFragen(v));
  const name = einName(rng);
  return aufgabe(pick(rng, [`${name} zeichnet die Energiekette für einen Stromkreis.`, "Das Diagramm zeigt, wie die Energie durch den Stromkreis läuft.", `${name} hat ein Energieflussdiagramm gemalt, aber nicht ganz fertig.`]), [
    step("Beschrifte die Pfeile mit der passenden Energieart.", [textOf(k), fd], "Ein Gerät nimmt auf, was davor steht, und gibt ab, was danach steht.", luckenSaetze(k, luecken.slice(0, 1))),
    step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.weg ?? f.richtig.replace(/\.$/, "") + "."),
  ], `kette 1 ${k.id} ${luecken.join("")} ${f.frage} ${name}`);
}

// ---------------------------------------------------------------------------
// Stufe 2: mit Pfeilen an die Umgebung

function envMeldungen(v: Verbraucher, optionen: EnergyForm[]) {
  const wer = cap(nom(v.g));
  const out: { option: string; message: string }[] = [];
  for (const form of optionen) {
    if (v.env.includes(form)) {
      if (form === "thermisch") out.push({ option: form, message: `Es fehlt noch eine Energieart. ${wer} arbeitet: Was spürst du, wenn du die Hand daran hältst?` });
      else if (form === "schall") out.push({ option: form, message: `Es fehlt noch eine Energieart. ${wer} ${v.sound ?? "macht Geräusche"}: Was hörst du?` });
    } else if (form === v.aus) out.push({ option: form, message: `${cap(E(form))} ist hier der Zweck. Sie steht schon auf dem normalen Pfeil, nicht auf dem gestrichelten.` });
    else if (form === "elektrisch") out.push({ option: form, message: `Elektrische Energie nimmt ${nom(v.g)} auf und wandelt sie um. Sie geht nicht an die Umgebung.` });
    else if (form === "chemisch") out.push({ option: form, message: "Chemische Energie steckt in Batterie, Akku oder Nahrung. Sie geht hier nicht an die Umgebung." });
    else if (form === "schall") out.push({ option: form, message: `Schallenergie ist hier nicht die Energie, die nebenbei an die Umgebung geht.` });
    else if (form === "strahlung") out.push({ option: form, message: `Strahlungsenergie ist hier nicht die Energie, die nebenbei an die Umgebung geht.` });
    else if (form === "bewegung") out.push({ option: form, message: `Bewegungsenergie ist hier nicht die Energie, die nebenbei an die Umgebung geht.` });
    else out.push({ option: form, message: `${cap(E(form))} geht hier nicht an die Umgebung.` });
  }
  if (v.env.length > 0) out.push({ option: "keine", message: `${wer} gibt nebenbei etwas an die Umgebung ab. Was wird warm oder macht ein Geräusch?` });
  return out;
}

function energiekette2(rng: Rng): Gen {
  const v = pick(rng, mitEnv);
  const q = quelleFuer(rng, v);
  const k = kette(q, v, `${q.id}-${v.key}-env`);
  const letzter = k.arrows.length - 1;
  const luecken = rng() < 0.7 ? [letzter] : [k.arrows.findIndex((a) => a === "elektrisch"), letzter];
  const alleForm: EnergyForm[] = ["thermisch", "schall", "strahlung", "elektrisch", "bewegung", "chemisch"];
  const optionen = shuffled(rng, [...v.env, ...sample(rng, alleForm.filter((f) => !v.env.includes(f)), 4 - v.env.length)]);
  const fd = kettenDiagramm(rng, k, luecken, 4);
  const box = fd.chain[2 * q.glieder.length + 1] as FlowBox;
  box.env = envChoice(v.env, optionen, envMeldungen(v, optionen) as never);
  const wer = cap(nom(v.g));
  const nebenbei = v.env.map((f) => E(f)).join(" und ");
  const sagt = `${wer} gibt nebenbei ${nebenbei} an die Umgebung ab.`;
  const name = einName(rng);
  // Schritt 2 fragt nach der Erhaltung; die Energiearten nennt schon die Rückmeldung von Schritt 1
  const richtig = "Sie ist noch da, nur in anderen Energiearten.";
  const falsch: Falsch[] = [
    F("Sie ist einfach weg.", "Energie verschwindet nie. Sie wird umgewandelt und geht zum Teil an die Umgebung."),
    F("Sie ist zu Elektronen geworden.", "Elektronen sind keine Energie. Sie laufen im Draht im Kreis und übertragen Energie."),
    F("Sie fließt zurück in die Quelle.", "Hinter dem Verbraucher wird keine Energie mehr zurückgebracht. Sie steckt jetzt in anderen Energiearten."),
  ];
  return aufgabe(pick(rng, [`${name} untersucht, wohin die Energie geht.`, "Im Stromkreis wird nicht jede Energie so genutzt, wie man sie braucht.", `${name} ergänzt das Energieflussdiagramm.`]), [
    step(`${luecken.length > 1 ? "Beschrifte die Pfeile." : "Beschrifte den Pfeil."} Was geht am gestrichelten Pfeil nebenbei an die Umgebung?`, [textOf(k), fd],
      "Beim Verbraucher geht ein Teil der Energie an die Umgebung. Was spürst oder hörst du am Gerät?",
      `${sagt} Auf dem Hauptpfeil steht ${E(v.aus)}.`),
    step("Ist die elektrische Energie nach dem Verbraucher verschwunden?", [wahl(rng, richtig, falsch)], "Kann Energie verschwinden?", `${richtig} Energie bleibt immer erhalten.`),
  ], `kette 2 ${k.id} ${luecken.join("")} ${optionen.join("")} ${name}`);
}

// ---------------------------------------------------------------------------
// Stufe 3: Kette mit Speicher

function ketteAkku(q: Quelle, v: Verbraucher): Kette {
  // Handdynamo ohne den Muskel-Kasten (fünf Kästchen passen nicht ohne Wischen auf den Bildschirm); der Text nennt die Hand
  const hand = q.id === "dynamo";
  const arrows: EnergyForm[] = [...(hand ? q.arrows.slice(1) : q.arrows), "chemisch", "elektrisch", v.aus];
  // ohne Pfeile an die Umgebung: Die Kette mit Akku ist sonst breiter als der Bildschirm, und es geht hier um den Speicher
  const glieder = [...(hand ? [G.dynamo] : q.glieder).map(stripEnv), G.akkuLaden, G.akkuAbgeben, stripEnv(v.g)];
  const wer = q.id === "dynamo" ? "Du treibst einen Dynamo mit der Hand an. Er lädt einen Akku." : q.id === "solar" ? "Eine Solarzelle lädt einen Akku." : "Eine Windkraftanlage lädt einen Akku.";
  return { id: `akku-${q.id}-${v.key}`, ctx: "Akku", text: `${wer} Später ${v.spaeter}.`, arrows, glieder };
}

/** Lösungsweg nur zu den gefragten Pfeilen: ein kurzer Satz je Lücke */
function luckenSaetze(k: Kette, luecken: number[]): string {
  return luecken.map((i) => {
    const l = k.glieder[i - 1], r = k.glieder[i], e = E(k.arrows[i] as EnergyForm);
    if (l?.storage && r?.storage) return `Zwischen den Akku-Kästchen steckt die Energie als ${e}.`;
    if (l && r) return `${cap(nom(l))} gibt ${e} ab, ${nom(r)} nimmt sie auf.`;
    return l ? `${cap(nom(l))} gibt ${e} ab.` : `${cap(nom(r!))} nimmt ${e} auf.`;
  }).join(" ");
}

function energiekette3(rng: Rng): Gen {
  const q = pick(rng, QUELLEN.filter((x) => x.id !== "batterie"));
  const v = pick(rng, VERBRAUCHER.filter((x) => x.aus !== "thermisch"));
  const k = ketteAkku(q, v);
  const iChem = k.arrows.findIndex((a, i) => a === "chemisch" && k.glieder[i - 1]?.sub?.startsWith("(wird"));
  const iEl = k.arrows.length - 2;
  const kandidaten = [iChem, iEl, k.arrows.length - 1, 1].filter((i, idx, arr) => i >= 0 && arr.indexOf(i) === idx);
  // Der Speicher-Pfeil ist immer eine Lücke: Steht „chemische Energie“ schon da, verrät Schritt 1 die Antwort von Schritt 2
  const gemischt = shuffled(rng, kandidaten);
  const luecken = (iChem >= 0 ? [iChem, ...gemischt.filter((i) => i !== iChem).slice(0, 2)] : gemischt.slice(0, 3)).sort((x, y) => x - y);
  const fd = kettenDiagramm(rng, k, luecken, 4);
  const opts = shuffled(rng, [
    { label: "Er bewahrt die Energie auf, bis sie gebraucht wird.", ok: true, grund: "" },
    { label: "Er erzeugt zusätzliche Energie.", ok: false, grund: "Ein Akku erzeugt keine Energie. Er bewahrt sie auf und gibt sie später wieder ab." },
    { label: "Er macht die Energie stärker.", ok: false, grund: "Der Akku gibt höchstens so viel Energie ab, wie er beim Laden aufgenommen hat." },
    { label: "Er gibt die Energie gleich an die Umgebung ab.", ok: false, grund: "Beim Laden wird die Energie im Akku aufbewahrt, nicht an die Umgebung abgegeben." },
  ]);
  const wahlStep: Content = { t: "choice", options: opts.map((o) => o.label), answer: [opts.findIndex((o) => o.ok)], mistakes: opts.flatMap((o, option) => (o.ok ? [] : [{ option, message: o.grund }])) };
  const name = einName(rng);
  return aufgabe(pick(rng, [`${name} baut eine Anlage mit Akku.`, `${name} zeichnet die Kette einer Anlage mit Speicher.`]), [
    step("Beschrifte die Pfeile.", [textOf(k), fd],
      "Welche Energie gibt jeder Kasten ab, und welche nimmt der nächste auf?", luckenSaetze(k, luecken)),
    step("Wozu ist der Akku in dieser Anlage gut?", [wahlStep], "Die Quelle liefert nicht immer dann Energie, wenn du sie brauchst.", `${SPEICHER_SATZ} Der Akku nimmt elektrische Energie auf und bewahrt sie als chemische Energie auf.`),
  ], `kette 3 ${k.id} ${luecken.join("")} ${name}`);
}

// ---------------------------------------------------------------------------
// kreis-elektronen-energie

const ELEKTRONEN = 0, ENERGIE = 1;
const EE_KARTEN: KorbKarte[] = [
  ...["Die Elektronen wandern durch den Draht.", "Die Elektronen bewegen sich vom Minuspol zum Pluspol.", "Alle Elektronen setzen sich gleichzeitig in Bewegung.", "Es entstehen keine neuen Elektronen.", "Die Elektronen laufen auch durch die Batterie.", "Hinter dem Verbraucher sind genauso viele Elektronen unterwegs wie davor.", "Die Elektronen bewegen sich im Kupferdraht."]
    .map((t) => ({ text: t, korb: ELEKTRONEN })),
  ...["Die Energie kommt von der Batterie.", "Die Energie wird im Verbraucher umgewandelt.", "Die Energie geht von der Quelle zum Verbraucher.", "Der Verbraucher bekommt Energie.", "Die Energie wird übertragen.", "Im Verbraucher kommt Energie an, ein Teil geht nebenbei an die Umgebung."]
    .map((t) => ({ text: t, korb: ENERGIE })),
];
const EE_FEHLER = [
  "Worum geht es in dieser Aussage: um die Elektronen selbst oder um die Energie, die sie übertragen?",
  "Worum geht es in dieser Aussage: um die Elektronen selbst oder um die Energie, die sie übertragen?",
];

const BEOBACHTE: { frage: string; richtig: string; falsch: Falsch[]; hint: string }[] = [
  { frage: "Was passiert mit den Elektronen, wenn du den Schalter schließt?", richtig: "Alle Elektronen setzen sich gleichzeitig in Bewegung und kreisen.", hint: "Schau auf die blauen Minus-Kreise im ganzen Kreis, nicht nur an der Batterie.",
    falsch: [F("Die Elektronen starten bei der Batterie und laufen zum Verbraucher, davor ist der Draht leer.", "Der Draht ist auch vorher voller Elektronen. Sie setzen sich nur alle zugleich in Bewegung."), F("Die Elektronen bleiben in der Batterie.", "Sie bleiben nicht in der Batterie. Sie sind im ganzen Kreis unterwegs."), F("Es entstehen neue Elektronen im Verbraucher.", "Es entstehen keine neuen Elektronen. Es sind immer gleich viele im Kreis.")] },
  { frage: "Was passiert mit den Elektronen hinter dem Verbraucher?", richtig: "Es sind genauso viele, sie laufen weiter zur Batterie.", hint: "Vergleiche ungefähr, wie viele Elektronen vor und hinter dem Verbraucher sind.",
    falsch: [F("Es sind weniger, denn einige bleiben im Verbraucher.", "Elektronen bleiben nicht im Verbraucher hängen. Es sind überall gleich viele."), F("Es sind keine mehr, der Draht ist leer.", "Hinter dem Verbraucher sind genauso viele Elektronen im Draht wie davor."), F("Es sind mehr, weil sie sich dort sammeln.", "Sie sammeln sich nirgends, der Abstand der Elektronen bleibt gleich.")] },
  { frage: "Was zeigen die goldenen Energiepakete?", richtig: "Die Energie, die von der Batterie zum Verbraucher übertragen wird.", hint: "Wohin laufen die Pakete, und woher kommen sie?",
    falsch: [F("Die Elektronen, die vom Verbraucher zur Batterie zurücklaufen.", "Die Elektronen sind die blauen Minus-Kreise. Die goldenen Pakete stehen für die Energie."), F("Neue Elektronen, die die Batterie herstellt.", "Es entstehen keine neuen Elektronen."), F("Strom, der im Verbraucher verschwindet.", "Der Strom verschwindet nicht. Im Verbraucher wird Energie umgewandelt.")] },
];

/** je Beobachtungsfrage: Karten aus Schritt 2, die dieselbe Aussage wie die richtige Antwort von Schritt 1 sind */
const BEOB_KARTEN_DOPPELT: string[][] = [
  ["Alle Elektronen setzen sich gleichzeitig in Bewegung."],
  ["Hinter dem Verbraucher sind genauso viele Elektronen unterwegs wie davor."],
  ["Die Energie geht von der Quelle zum Verbraucher.", "Die Energie kommt von der Batterie."],
];

function elektronenEnergie1(rng: Rng): Gen {
  const szene = elektronenkreisSzene(rng, { zweite: pick(rng, [undefined, undefined, "reihe"] as const) });
  const b = pick(rng, BEOBACHTE);
  const name = einName(rng);
  // keine Karte, die schon die Antwort von Schritt 1 ist
  const doppelt = BEOB_KARTEN_DOPPELT[BEOBACHTE.indexOf(b)] ?? [];
  const karten = EE_KARTEN.filter((k) => !doppelt.includes(k.text));
  return aufgabe(pick(rng, [`${name} will wissen, was im Stromkreis eigentlich läuft.`, "Ein Stromkreis überträgt Energie, in ihm kreisen Elektronen.", `${name} schaut in einen Stromkreis hinein.`]), [
    // Umschalter Elektronen/Energie nur bei der Frage, die die Energiepakete braucht
    step(b.frage, [elektronenkreisBild(b === BEOBACHTE[2] ? { szene, zeigen: "beides", wahl: true } : { szene, zeigen: "elektronen" }), wahl(rng, b.richtig, b.falsch)], b.hint, b.richtig),
    step("Ordne die Aussagen zu: Beschreiben sie den Elektronenstrom oder den Energiestrom?", [koerbe(rng, ["Elektronenstrom", "Energiestrom"], karten, 6, Object.fromEntries(EE_KARTEN.map((k) => [k.text, EE_FEHLER[k.korb]!])))],
      "Geht es um die kreisenden Teilchen oder um die Energie?", "Die Elektronen laufen im Kreis (Elektronenstrom). Die Energie wird von der Quelle zum Verbraucher übertragen (Energiestrom)."),
  ], `ee 1 ${b.frage} ${JSON.stringify(szene)} ${name}`);
}

function elektronenEnergie2(rng: Rng): Gen {
  const szene = elektronenkreisSzene(rng, { zweite: "zufall" });
  const energieZuerst = rng() < 0.5;
  // Das Kind soll beobachten können, was es einzeichnet: beim Elektronenpfeil sind die Elektronen zu sehen, beim Energiepfeil die Energiepakete
  const zeigenEl = pick(rng, ["beides", "elektronen"] as const), zeigenEn = pick(rng, ["beides", "energie"] as const);
  const el = step("Zeichne die Richtung der Elektronen ein.", [elektronenkreisBeispiel(rng, "elektronen", { szene, beobachten: true, zeigen: zeigenEl })],
    "Von welchem Pol der Batterie laufen die Elektronen weg?", "Außerhalb der Batterie laufen die Elektronen vom Minuspol zum Pluspol. Durch die Batterie laufen sie zurück. Dabei bleiben sie alle im Kreis.");
  const en = step("Zeichne den Energiestrom ein. Pfeile nur dort, wo Energie übertragen wird.", [elektronenkreisBeispiel(rng, "energie", { szene, beobachten: true, zeigen: zeigenEn })],
    "Die Energie geht von der Quelle zum Verbraucher. Ist hinter dem Verbraucher noch Energie unterwegs?",
    `Die Energie wird von der Batterie zum Verbraucher übertragen. Pfeile stehen zwischen Batterie und Verbraucher${szene.strommesser ? ", auch an den Leitungen beim Strommesser" : ""}. Dahinter steht keiner.`);
  const name = einName(rng);
  return aufgabe(pick(rng, [`${name} zeichnet beide Ströme in den Schaltplan ein.`, "In diesem Stromkreis laufen Elektronen, und es wird Energie übertragen.", `${name} will Elektronenstrom und Energiestrom unterscheiden.`]),
    energieZuerst ? [en, el] : [el, en], `ee 2 ${energieZuerst} ${zeigenEl} ${zeigenEn} ${JSON.stringify(szene)} ${name}`);
}

/** Was nach dem Schließen sofort geschieht, passend zum gezeichneten Verbraucher (Einzahl und Mehrzahl) */
const SOFORT: Record<"lampe" | "motor" | "led", { eins: string; zwei: string; frageEins: string; frageZwei: string }> = {
  lampe: { eins: "die Lampe leuchtet sofort", zwei: "beide Lampen leuchten sofort", frageEins: "leuchtet die Lampe sofort", frageZwei: "leuchten beide Lampen sofort" },
  motor: { eins: "der Motor dreht sich sofort", zwei: "beide Motoren drehen sich sofort", frageEins: "dreht sich der Motor sofort", frageZwei: "drehen sich beide Motoren sofort" },
  led: { eins: "die LED leuchtet sofort", zwei: "beide LEDs leuchten sofort", frageEins: "leuchtet die LED sofort", frageZwei: "leuchten beide LEDs sofort" },
};
const RECHT_FAELLE: RechtFall[] = [
  { thema: "Wie schnell sind Elektronen?", richtig: "Die Elektronen wandern langsam durch den Draht. Trotzdem arbeitet der Verbraucher sofort, weil alle Elektronen zugleich losgehen.", falsch: "Die Elektronen flitzen schnell von der Batterie bis zum Verbraucher, darum arbeitet er sofort.",
    grund: "Alle Elektronen sind schon im Draht und setzen sich gleichzeitig in Bewegung. Die Energie wird sofort übertragen.", falscheGruende: [F("Die Elektronen sind so schnell wie das Licht.", "Die Elektronen sind sehr langsam unterwegs."), F("Der Verbraucher wartet, bis genug Elektronen angekommen sind.", "Der Verbraucher muss nicht warten, die Elektronen sind schon in ihm.")], irrtum: "Die Elektronen müssen nicht erst von der Batterie bis zum Verbraucher flitzen. Sie sind schon überall im Draht." },
  { thema: "Elektronen im Verbraucher", richtig: "Im Verbraucher bleiben keine Elektronen hängen. Sie laufen weiter und kommen zur Batterie zurück.", falsch: "Im Verbraucher bleiben die Elektronen hängen, darum arbeitet er.",
    grund: "Hinter dem Verbraucher sind genauso viele Elektronen im Draht wie davor.", falscheGruende: [F("Die Elektronen sind selbst die Energie, die im Verbraucher bleibt.", "Elektronen sind keine Energie. Sie übertragen Energie und laufen weiter."), F("Der Verbraucher braucht die Elektronen auf, damit er arbeitet.", "Elektronen werden nicht aufgebraucht, sie laufen weiter im Kreis.")], irrtum: "Die Elektronen bleiben nicht im Verbraucher." },
  { thema: "Woher kommt die Energie?", richtig: "Die Energie kommt aus der Batterie. Die Elektronen übertragen sie zum Verbraucher.", falsch: "Die Energie steckt schon im Verbraucher, die Batterie liefert nichts.",
    grund: "Die Batterie hat die Energie gespeichert und gibt sie ab.", falscheGruende: [F("Die Energie kommt aus dem Kabel.", "Das Kabel überträgt, es gibt keine Energie ab."), F("Die Energie entsteht neu, wenn der Schalter schließt.", "Energie entsteht nicht neu. Sie kommt aus dem, was die Quelle gespeichert hat.")], irrtum: "Der Verbraucher liefert keine Energie." },
  { thema: "Wohin laufen die Elektronen?", richtig: "Die Elektronen laufen im Kreis. Am Pluspol kommen sie an und gehen durch die Batterie wieder zum Minuspol.", falsch: "Die Elektronen laufen vom Minuspol zum Verbraucher und bleiben dort.",
    grund: "Elektronen gehen nicht verloren, in einem geschlossenen Kreis kommt jedes wieder an.", falscheGruende: [F("Die Elektronen laufen nur bis zum Schalter.", "Der Schalter ist geschlossen, die Elektronen laufen weiter."), F("Hinter dem Verbraucher sind weniger Elektronen unterwegs als davor.", "Hinter dem Verbraucher sind genauso viele Elektronen unterwegs wie davor.")], irrtum: "Der Weg der Elektronen endet nicht beim Verbraucher." },
];

function elektronenEnergie3(rng: Rng): Gen {
  const szene = elektronenkreisSzene(rng, { zweite: pick(rng, [undefined, undefined, "reihe", "parallel"] as const) });
  const so = SOFORT[szene.last ?? "lampe"];
  const zwei = !!szene.zweite;
  // „Wie schnell sind Elektronen?“ fragt dasselbe wie Schritt 2 und würde ihn verraten
  const fall = pick(rng, RECHT_FAELLE.filter((f) => f.thema !== "Wie schnell sind Elektronen?"));
  const grund: Record<string, string> = {
    haelfte: "Die Elektronen sind überall im Draht, nicht nur in einer Hälfte.",
    hinterLampeWeniger: "Im Bild fehlen Elektronen auf dem Rückweg zur Batterie. Der Verbraucher nimmt aber keine weg.",
    nurBatterie: "Die Elektronen sind auch vor dem Einschalten schon im ganzen Draht, nicht nur in der Batterie.",
  };
  const ordnung = shuffled(rng, ["gleichmaessig", "haelfte", "hinterLampeWeniger", "nurBatterie"] as const);
  const bildkarten: Content = {
    t: "choice", options: ordnung.map((_, i) => "ABCD"[i]!), answer: [ordnung.indexOf("gleichmaessig")],
    cards: ordnung.map((vt) => elektronenkreisKarte(vt, szene)),
    mistakes: ordnung.flatMap((vt, option) => (vt === "gleichmaessig" ? [] : [{ option, message: grund[vt]! }])),
  };
  const name = einName(rng);
  // ohne „schon überall im Draht“: Das hat die Rückmeldung zu Schritt 1 schon gesagt
  const richtigText = "Alle Elektronen laufen gleichzeitig los.";
  return aufgabe(`${name} schließt den Schalter, und ${zwei ? so.zwei : so.eins}.`, [
    step("Welches Bild zeigt die Elektronen im Stromkreis, kurz bevor du den Schalter schließt?", [text("Blaue Minus-Kreise sind Elektronen. Jedes Bild zeigt einen Augenblick."), bildkarten],
      "Schau dir jede Stelle des Drahts an. Was siehst du dort?", "Im Draht sind überall Elektronen, auch vor dem Einschalten."),
    step(`Die Elektronen wandern nur langsam. Warum ${zwei ? so.frageZwei : so.frageEins}?`, [wahl(rng, richtigText, [
      F("Die Elektronen sausen blitzschnell von der Batterie zum Verbraucher.", "Die Elektronen wandern nur langsam. Sie müssen nicht erst von der Batterie kommen, sie sind schon im Draht."),
      F("Der Verbraucher wartet, bis genug Elektronen angekommen sind, und arbeitet dann.", "Die Elektronen sind schon im Verbraucher. Es muss kein Elektron erst ankommen."),
      F("Die Elektronen entstehen erst im Verbraucher.", "Elektronen entstehen nicht neu. Sie sind immer schon da und kreisen."),
    ])], "Überlege, wo die Elektronen sind, bevor der Schalter geschlossen wird.", richtigText),
    ...werHatRecht(rng, fall),
  ], `ee 3 ${fall.thema} ${ordnung.join("")} ${JSON.stringify(szene)} ${name}`);
}

// ---------------------------------------------------------------------------
// Kleine Kette Batterie → Verbraucher mit einer Lücke (für die Übungen „zeichnen“ und „aufbau“ in blocks/phy7-kreis-bau.ts)

export type KetteFrage = "auf" | "ab" | "neben";
export type KetteVerbraucher = "gluehlampe" | "led" | "motor" | "lautsprecher" | "ventilator" | "heizplatte";

/** Ein Schritt mit dem Diagramm Batterie → Verbraucher: Pfeil davor (aufnehmen), Pfeil danach (abgeben) oder Energie an die Umgebung (neben) wird gewählt */
export function verbraucherKetteSchritt(rng: Rng, key: KetteVerbraucher, frage: KetteFrage): Step {
  const v = VERBRAUCHER.find((x) => x.key === key)!;
  const k = kette(QUELLEN[0]!, v, `batterie-${v.key}`);
  const f: KetteFrage = frage === "neben" && v.env.length === 0 ? "ab" : frage;
  const wer = cap(nom(v.g));
  if (f === "neben") {
    const alleForm: EnergyForm[] = ["thermisch", "schall", "strahlung", "elektrisch", "bewegung", "chemisch"];
    const optionen = shuffled(rng, [...v.env, ...sample(rng, alleForm.filter((x) => !v.env.includes(x)), 4 - v.env.length)]);
    const fd = kettenDiagramm(rng, k, [], 4);
    (fd.chain[3] as FlowBox).env = envChoice(v.env, optionen, envMeldungen(v, optionen) as never);
    const nebenbei = v.env.map((x) => E(x)).join(" und ");
    return step(`Was geht nebenbei an die Umgebung, wenn ${nom(v.g)} arbeitet? Wähle am gestrichelten Pfeil.`, [fd],
      "Was spürst oder hörst du am Gerät, wenn es läuft? Das ist nicht das, wofür man es benutzt.", `${wer} gibt nebenbei ${nebenbei} an die Umgebung ab.`);
  }
  const fd = kettenDiagramm(rng, k, [f === "auf" ? 1 : 2], pick(rng, [3, 4]));
  return f === "auf"
    ? step(`Welche Energieart nimmt ${nom(v.g)} aus dem Stromkreis auf? Beschrifte den Pfeil zwischen der Batterie und ${dat(v.g)}.`, [fd],
      "Welche Energieart überträgt der Stromkreis von der Quelle zum Verbraucher?", `Der Stromkreis überträgt elektrische Energie von der Batterie ${zu(v.g)}.`)
    : step(`Welche Energieart nutzt du an ${dat(v.g)}? Beschrifte den Hauptpfeil hinter ${dat(v.g)}.`, [fd],
      "Wozu benutzt du das Gerät? Was davon merkst du?", `${wer} gibt ${E(v.aus)} ab.`);
}

export const phy7KreisEnergieBlocks: BlockDef[] = [
  block("kreis-energiekette", (level: Level, rng: Rng) => (level === 1 ? energiekette1(rng) : level === 2 ? energiekette2(rng) : energiekette3(rng))),
  block("kreis-elektronen-energie", (level: Level, rng: Rng) => (level === 1 ? elektronenEnergie1(rng) : level === 2 ? elektronenEnergie2(rng) : elektronenEnergie3(rng))),
];
