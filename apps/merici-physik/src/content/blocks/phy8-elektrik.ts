// Physik Jahrgang 8, Kapitel 5 „Elektrik 1b“ nach KATALOG-JG07-08.md.
// Die Zahlen rechnen die Formate (ggfra, messreihe, rechenformate), nicht der Generator.
// Stoffgrenze: kein P = U · I, keine elektrische Leistung, kein kWh.
import type { BlockDef, Content, Level, Rng, SchaltArt, SchaltAufbau, SchaltDraht, SchaltFest, SkalaGeraet } from "../types";
import { einheitUmrechnen, schaetzen, zehnerpotenzVorsatz } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { koerbe } from "./phy5-kit";
import { selectGap } from "../physik/formatkit";
import { between, block, deutsch, F, frage, G, pick, poolAufgabe, rechne, sample, shuffled, schritt, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel, type Rechnung } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
const FALSCH = (text: string, grund: string) => ({ text, grund, gleichung: text });

// ---------------------------------------------------------------------------
// Schaltpläne (Anzeige)

type Teil = { art: SchaltArt; name?: string };
const fest = (t: Teil, x: number, y: number, dreh: 0 | 90 | 180 | 270): SchaltFest => ({ art: t.art, x, y, dreh, ...(t.name ? { name: t.name } : {}) });

function reiheAufbau(teile: Teil[]): SchaltAufbau {
  const k = teile.length;
  const f: SchaltFest[] = [{ art: "quelle", x: 0, y: 0, dreh: 90, name: "B" }];
  const drahte: SchaltDraht[] = [[0, 0, 1, 0]];
  teile.forEach((t, i) => {
    const letzt = i === k - 1;
    f.push(fest(t, letzt ? 3 * k : 2 + 3 * i, 0, letzt ? 90 : 0));
    drahte.push(letzt ? [i + 1, 1, 0, 1] : [i + 1, 1, i + 2, 0]);
  });
  return { breite: 3 * k + 1, hoehe: 3, fest: f, drahte };
}

function parallelAufbau(zweige: ([Teil] | [Teil, Teil])[], vorn: Teil): SchaltAufbau {
  const abstand = 4;
  // vorn = Bauteil in der Hauptleitung. Steht dasselbe Bauteil schon in einem Zweig, ist die Hauptleitung nur ein Draht (sonst wäre die
  // „Parallelschaltung“ in Wahrheit eine gemischte Schaltung mit doppeltem Bauteil)
  const nurDraht = zweige.some((z) => z.some((t) => t.name !== undefined && t.name === vorn.name));
  const f: SchaltFest[] = [{ art: "quelle", x: 0, y: 3, dreh: 90, name: "B" }, nurDraht ? { art: "knoten", x: 0, y: 0, dreh: 0 } : fest(vorn, 0, 0, 90)];
  const drahte: SchaltDraht[] = [nurDraht ? [0, 0, 1, 0] : [0, 0, 1, 1]];
  let oben: [number, number] = [1, 0], unten: [number, number] = [0, 1];
  zweige.forEach((z, i) => {
    const x = abstand * (i + 1), o = f.length;
    if (z.length === 2) { f.push(fest(z[0]!, x, 0, 90), fest(z[1]!, x, 3, 90)); drahte.push([o, 1, o + 1, 0]); }
    else { f.push({ art: "knoten", x, y: 0, dreh: 0 }, fest(z[0]!, x, 3, 90)); drahte.push([o, 0, o + 1, 0]); }
    drahte.push([oben[0], oben[1], o, 0], [unten[0], unten[1], o + 1, 1]);
    oben = [o, 0]; unten = [o + 1, 1];
  });
  return { breite: abstand * zweige.length + 1, hoehe: 6, fest: f, drahte };
}

const plan = (aufbau: SchaltAufbau, caption?: string): Content => ({ t: "schaltplan", aufbau, ...(caption ? { caption } : {}) });
/** Schaltplan ohne Leuchten: wenn Helligkeit oder Zustand der Lampen die Antwort verraten würde */
const planStill = (aufbau: SchaltAufbau): Content => ({ t: "schaltplan", aufbau, animate: false } as Content);
const lampe = (name = "L"): Teil => ({ art: "lampe", name });

/** Auswahl mit Bildkärtchen */
function kartenWahl(rng: Rng, items: { karte: Content; ok: boolean; grund?: string }[], wort = "Aufbau"): Content {
  const m = shuffled(rng, items);
  const namen = m.map((_, i) => `${wort} ${i + 1}`);
  const mistakes = m.flatMap((a, option) => (a.ok || !a.grund ? [] : [{ option, message: `${namen[option]}: ${a.grund}` }]));
  return { t: "choice", options: namen, answer: [m.findIndex((a) => a.ok)], cards: m.map((a) => a.karte), ...(mistakes.length ? { mistakes } : {}) };
}

// ---------------------------------------------------------------------------
// 5.1 Die elektrische Spannung

const EINHEITEN = [
  { name: "Spannung", einheit: "V" }, { name: "Stromstärke", einheit: "A" }, { name: "Widerstand", einheit: "Ω" },
  { name: "Energie", einheit: "J" }, { name: "Masse", einheit: "kg" },
  { name: "Zeit", einheit: "s" }, { name: "Länge", einheit: "m" },
];

function spannungSymbolEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = sample(rng, EINHEITEN, 4);
    return {
      intro: [{ t: "text", parts: ["Jede physikalische Größe hat ein Formelzeichen und eine Einheit.", "Ordne die Einheiten zu."] }],
      steps: [schritt("Verbinde jede Größe mit ihrer Einheit.", [{ t: "match", left: paare.map((g) => g.name), right: paare.map((g) => g.einheit), answer: paare.map((g) => paare.findIndex((x) => x.einheit === g.einheit)), mistakes: paare.flatMap((g, left) => paare.filter((x) => x.einheit !== g.einheit).map((x) => ({ left, right: paare.indexOf(x), message: `$${x.einheit}$ gehört zu einer anderen Größe, nicht zum ${g.name}.` }))) }], "Die Einheit der Spannung ist Volt.", paare.map((g) => `${g.name}: $${g.einheit}$`).join(", "))],
      context: `spannung-symbol-einheit 1 ${paare.map((p) => p.einheit).join("")}`,
    };
  }
  if (level === 2) {
    const w1 = pick(rng, [0.4, 0.5, 0.8, 1.2, 1.5, 2, 2.5, 3, 4.5, 5, 8, 10]);
    const w2 = pick(rng, [250, 400, 450, 500, 750, 800, 1200, 1500, 2500, 3000, 4500, 5000]);
    const a = einheitUmrechnen({ stufe: 2, wert: w1, von: "kV", nach: "V", symbol: "U", kette: [{ zaehler: "1000 V", nenner: "1 kV" }] }, rng);
    const b = einheitUmrechnen({ stufe: 2, wert: w2, von: "mV", nach: "V", symbol: "U", kette: [{ zaehler: "1 V", nenner: "1000 mV" }] }, rng);
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `spannung-symbol-einheit 2 ${w1}${w2}` };
  }
  const werte = sample(rng, [
    { wert: 0.045, einheit: "V" }, { wert: 1.5, einheit: "V" }, { wert: 12, einheit: "V" }, { wert: 230, einheit: "V" },
    { wert: 0.00025, einheit: "V" }, { wert: 15000, einheit: "V" }, { wert: 0.6, einheit: "V" }, { wert: 400, einheit: "V" },
  ], 4);
  const a = zehnerpotenzVorsatz({ art: "vergleich", werte }, rng);
  return { intro: a.intro, steps: a.steps, context: `spannung-symbol-einheit 3 ${werte.map((w) => w.wert + w.einheit).join(",")}` };
}

const SPANNUNGEN = [
  { name: "Eine Mignon-Zelle (AA)", wert: 1.5, korb: 0 },
  { name: "Eine Micro-Zelle (AAA)", wert: 1.5, korb: 0 },
  { name: "Eine Knopfzelle (CR2032)", wert: 3, korb: 0 },
  { name: "Eine Blockbatterie (9V)", wert: 9, korb: 0 },
  { name: "Eine Flachbatterie", wert: 4.5, korb: 0 },
  { name: "Eine Autobatterie (PKW)", wert: 12, korb: 0 },
  { name: "Eine LKW-Batterie", wert: 24, korb: 0 },
  { name: "Eine Steckdose im Haushalt", wert: 230, korb: 0 },
  { name: "Ein Starkstromanschluss (Herd)", wert: 400, korb: 0 },
  { name: "Eine Taschenlampe mit LED", wert: 3, korb: 0 },
  { name: "Ein Handy-Akku (Li-Ion)", wert: 3.7, korb: 0 },
  { name: "Ein USB-Anschluss", wert: 5, korb: 0 },
  { name: "Ein Laptop-Netzteil", wert: 19, korb: 0 },
  { name: "Ein E-Bike-Akku", wert: 36, korb: 0 },
  { name: "Ein Fahrrad-Nabendynamo", wert: 6, korb: 0 },
  { name: "Eine Modelleisenbahn", wert: 16, korb: 0 },
  { name: "Ein Akkubohrer", wert: 18, korb: 0 },
  { name: "Eine einzelne Solarzelle", wert: 0.5, korb: 0 },
  { name: "Ein Hörgeräte-Akku", wert: 1.4, korb: 0 },
  { name: "Eine Telefonleitung", wert: 60, korb: 0 },
  { name: "Ein Camping-Akkupack", wert: 12, korb: 0 },
  { name: "Eine Straßenbahn-Oberleitung", wert: 600, korb: 0 },
  { name: "Ein Zündfunke beim Benzinmotor", wert: 20000, korb: 1 },
  { name: "Ein Weidezaungerät", wert: 8000, korb: 1 },
  { name: "Eine Hochspannungsleitung", wert: 110000, korb: 1 },
  { name: "Eine Höchstspannungsleitung", wert: 380000, korb: 1 },
  { name: "Eine Bahn-Oberleitung (Fernverkehr)", wert: 15000, korb: 1 },
  { name: "Ein Blitz bei einem Gewitter", wert: 100000000, korb: 1 },
  { name: "Ein Umspannwerk", wert: 220000, korb: 1 },
  { name: "Ein Kraftwerks-Generator", wert: 21000, korb: 1 },
];

function spannungGroessenordnung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    let a = pick(rng, SPANNUNGEN), b = pick(rng, SPANNUNGEN);
    for (let i = 0; i < 30 && (a === b || Math.max(a.wert, b.wert) / Math.min(a.wert, b.wert) < 10); i++) { a = pick(rng, SPANNUNGEN); b = pick(rng, SPANNUNGEN); }
    if (a === b) b = SPANNUNGEN.find((s) => s.korb !== a.korb)!;
    const gross = rng() < 0.5;
    const [r, f] = (a.wert > b.wert) === gross ? [a, b] : [b, a];
    return {
      intro: [{ t: "text", parts: [`Ein Vergleich: ${r.name} und ${f.name}.`, "Welche Spannung ist größer?"] }],
      steps: [schritt("Wähle die größere Spannung.", [wahl(rng, r.name, [FALSCH(f.name, "Ist das eine kleine Batterie oder eine Leitung und ein Netz für viele Geräte? Wo ist die Spannung größer?")])], "Denke an die Größe der Quelle: eine kleine Batterie oder eine Leitung mit hoher Spannung.", `${r.name} hat etwa ${deutsch(r.wert)} V, ${f.name} etwa ${deutsch(f.wert)} V.`)],
      context: `spannung-groessenordnung 1 ${a.name}${b.name}`,
    };
  }
  if (level === 2) {
    const k = koerbe(rng, ["unter 1000 V", "1000 V und mehr (Kilovolt)"], SPANNUNGEN.map((s) => ({ text: s.name, korb: s.korb })), 6,
      Object.fromEntries(SPANNUNGEN.map((s) => [s.name, "Ist das eine Batterie, ein Netzteil oder die Steckdose? Oder eine Leitung über Land, ein Blitz, ein Zündfunke?"])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Spannungen haben ganz verschiedene Größen.", "Ordne die Quellen den Bereichen zu."] }],
      steps: [schritt("Ziehe jede Quelle in den passenden Bereich.", [k], "Batterien, Akkus und die Steckdose liegen unter 1000 V. Wo braucht man viel größere Spannungen?", "Batterien, Akkus, Netzteile, Steckdose und Straßenbahn liegen unter 1000 V. Überlandleitungen, Blitze, Zündfunken und Weidezäune haben 1000 V und mehr.")],
      context: `spannung-groessenordnung 2 ${k.left.join("|")}`,
    };
  }
  const fall = pick(rng, SPANNUNGEN.filter((s) => s.korb === 0 && !/Mignon|Micro/.test(s.name)));
  const a = schaetzen({ stufe: 3, frage: `Schätze die Spannung bei dieser Quelle: ${fall.name}.`, wert: fall.wert, einheit: "V", faktor: 3, vergleich: "Eine Mignon-Zelle hat etwa 1,5 V.", bezug: [{ name: "Mignon-Zelle", wert: 1.5, einheit: "V" }] }, rng);
  return { intro: a.intro, steps: a.steps, context: `spannung-groessenordnung 3 ${fall.name}` };
}

/** spannung-energie-je-elektron (Katalog): Stufe 1 Je-desto-Satz, Stufe 2 zwei Quellen vergleichen, Stufe 3 Quelle gibt Energie an die Elektronen, das Gerät nimmt sie ab.
 *  Nur qualitativ: keine Joule je Elektron (1 V wäre 1 J je Coulomb, nicht je Elektron). */
const JE_DESTO_U: Frage[] = [
  { frage: "Welcher Je-desto-Satz zur Spannung stimmt?", richtig: "Je größer die Spannung, desto mehr Energie je Elektron.", falsch: [FALSCH("Je größer die Spannung, desto mehr Elektronen.", "Die Zahl der Elektronen im Kreis ändert sich nicht. Was gibt die Spannung an?"), FALSCH("Je größer die Spannung, desto weniger Energie je Elektron.", "Eine Quelle mit größerer Spannung gibt den Elektronen mehr mit. Passt das?")], hint: "Die Spannung ist ein Maß für etwas, das jedes Elektron übertragen kann. Was ist das?", erklaerung: "Die Spannung ist ein Maß für die Energie, die jedes Elektron übertragen kann: Je größer die Spannung, desto mehr Energie je Elektron." },
  { frage: "Eine Lampe wird an eine Quelle mit größerer Spannung angeschlossen und leuchtet heller. Welcher Satz erklärt das?", richtig: "Je größer die Spannung, desto mehr Energie gibt jedes Elektron ab.", falsch: [FALSCH("Je größer die Spannung, desto schwerer sind die Elektronen.", "Die Elektronen bleiben dieselben. Was ändert sich je Elektron?"), FALSCH("Je größer die Spannung, desto weniger Elektronen fließen.", "Die Lampe leuchtet heller. Bekommt sie dann weniger oder mehr Energie?")], hint: "Was bekommt die Lampe von jedem Elektron, wenn die Spannung größer ist?", erklaerung: "Bei größerer Spannung überträgt jedes Elektron mehr Energie an die Lampe, sie leuchtet heller." },
  { frage: "Ein Motor läuft an 3 V langsam, an 6 V schneller. Welcher Satz passt?", richtig: "Je größer die Spannung, desto mehr Energie je Elektron.", falsch: [FALSCH("Je größer die Spannung, desto langsamer der Motor.", "Der Motor läuft bei 6 V schneller. Passt der Satz zur Beobachtung?"), FALSCH("Je größer die Spannung, desto weniger Energie je Elektron.", "Der Motor läuft schneller, er bekommt also mehr Energie. Passt das?")], hint: "Bekommt der Motor bei 6 V mehr oder weniger Energie je Elektron?", erklaerung: "Bei 6 V überträgt jedes Elektron mehr Energie an den Motor als bei 3 V." },
  { frage: "Wie hängt die Energie, die ein Elektron übertragen kann, von der Spannung ab?", richtig: "Je kleiner die Spannung, desto weniger.", falsch: [FALSCH("Je kleiner die Spannung, desto mehr.", "Eine kleine Spannung heißt: Die Quelle gibt den Elektronen wenig mit. Passt das?"), FALSCH("Sie hängt nicht von der Spannung ab.", "Die Spannung ist gerade ein Maß für diese Energie. Hängt sie dann davon ab?")], hint: "Wofür ist die Spannung ein Maß?", erklaerung: "Die Spannung ist ein Maß für die Energie je Elektron: kleine Spannung, wenig Energie je Elektron." },
  { frage: "Eine 9-V-Batterie wird gegen eine 1,5-V-Zelle getauscht. Was gilt für die Elektronen?", richtig: "Jedes überträgt weniger Energie.", falsch: [FALSCH("Jedes überträgt mehr Energie.", "Die Spannung ist kleiner geworden. Was folgt daraus für die Energie je Elektron?"), FALSCH("Es sind weniger Elektronen im Kreis.", "Die Elektronen sind schon im Draht. Was gibt die Spannung an?")], hint: "Ist die Spannung größer oder kleiner geworden? Wofür ist sie ein Maß?", erklaerung: "Die Spannung ist kleiner, also kann jedes Elektron weniger Energie übertragen." },
  { frage: "Was gibt die Spannung einer Quelle an?", richtig: "Wie viel Energie jedes Elektron übertragen kann.", falsch: [FALSCH("Wie viele Elektronen in der Quelle sind.", "Die Elektronen sind überall im Kreis. Was gibt die Quelle jedem Elektron mit?"), FALSCH("Wie schnell sich die Elektronen bewegen.", "Die Spannung sagt nichts über die Geschwindigkeit. Was gibt die Quelle jedem Elektron mit?")], hint: "Die Quelle gibt jedem Elektron etwas mit. Was ist das?", erklaerung: "Die Spannung ist ein Maß für die Energie, die jedes Elektron übertragen kann." },
];
const QUELLE_GERAET: Frage[] = [
  { frage: "Was geschieht mit den Elektronen in der Quelle?", richtig: "Sie bekommen Energie.", falsch: [FALSCH("Sie werden neu erzeugt.", "Elektronen entstehen nicht neu. Sie sind schon im Draht. Was gibt ihnen die Quelle?"), FALSCH("Sie geben Energie ab.", "Wo geben die Elektronen Energie ab: in der Quelle oder im Gerät?")], hint: "Was gibt die Quelle den Elektronen, die durch sie hindurchkommen?", erklaerung: "In der Quelle bekommen die Elektronen Energie. Die Spannung der Quelle ist ein Maß dafür, wie viel." },
  { frage: "Was geschieht mit den Elektronen in einer leuchtenden Lampe?", richtig: "Sie geben Energie ab.", falsch: [FALSCH("Sie bleiben in der Lampe stecken.", "Die Elektronen fließen weiter zur Quelle zurück. Was geben sie in der Lampe ab?"), FALSCH("Sie bekommen dort Energie.", "Energie bekommen sie in der Quelle. Was geschieht in der Lampe?")], hint: "Die Lampe leuchtet. Woher bekommt sie die Energie dafür?", erklaerung: "In der Lampe geben die Elektronen Energie ab. Die Elektronen selbst fließen weiter zurück zur Quelle." },
  { frage: "Woher kommt die Energie, die die Elektronen zur Lampe bringen?", richtig: "Aus der Quelle.", falsch: [FALSCH("Aus der Lampe.", "In der Lampe wird Energie abgegeben. Wo bekommen die Elektronen sie?"), FALSCH("Aus dem Draht.", "Der Draht leitet nur. Wo bekommen die Elektronen Energie?")], hint: "Wo im Stromkreis bekommen die Elektronen Energie?", erklaerung: "Die Quelle gibt den Elektronen Energie, in der Lampe geben sie sie wieder ab." },
  { frage: "Ein Elektron kommt aus der Lampe zurück zur Quelle. Was gilt?", richtig: "Es hat seine Energie abgegeben.", falsch: [FALSCH("Es ist in der Lampe geblieben.", "Die Elektronen fließen im Kreis. Was haben sie in der Lampe abgegeben?"), FALSCH("Es hat mehr Energie als vorher.", "In der Lampe wird Energie abgegeben, nicht aufgenommen. Was gilt also?")], hint: "Was geschieht in der Lampe mit der Energie der Elektronen?", erklaerung: "In der Lampe hat das Elektron seine Energie abgegeben. In der Quelle bekommt es neue." },
  { frage: "Was geschieht mit den Elektronen in einem idealen Verbindungsdraht?", richtig: "Ihre Energie bleibt fast gleich.", falsch: [FALSCH("Sie geben viel Energie ab.", "Der Draht wird kaum warm und leuchtet nicht. Geben die Elektronen dort viel ab?"), FALSCH("Sie bekommen Energie dazu.", "Energie bekommen die Elektronen nur in der Quelle. Was geschieht im Draht?")], hint: "Wird ein guter Verbindungsdraht warm oder leuchtet er?", erklaerung: "Im guten Verbindungsdraht geben die Elektronen fast keine Energie ab. Das geschieht im Gerät." },
  { frage: "Warum hört eine Lampe auf zu leuchten, wenn die Batterie leer ist?", richtig: "Die Elektronen bekommen keine Energie mehr.", falsch: [FALSCH("Es gibt keine Elektronen mehr.", "Die Elektronen sind noch im Draht. Was fehlt ihnen?"), FALSCH("Die Lampe hat alle Elektronen behalten.", "Die Elektronen fließen im Kreis. Was gibt ihnen die Batterie nicht mehr?")], hint: "Die Elektronen sind noch da. Was gibt ihnen die leere Batterie nicht mehr?", erklaerung: "Die leere Batterie kann den Elektronen keine Energie mehr geben. Ohne Energie leuchtet die Lampe nicht." },
  { frage: "Ein Elektron durchläuft eine Quelle mit größerer Spannung. Was gilt im Vergleich zu einer kleineren Spannung?", richtig: "Es bekommt mehr Energie.", falsch: [FALSCH("Es bekommt weniger Energie.", "Die Spannung ist ein Maß für die Energie je Elektron. Was bedeutet eine größere Spannung?"), FALSCH("Es wird schneller.", "Die Spannung sagt nichts über die Geschwindigkeit. Was bekommt das Elektron?")], hint: "Wofür ist die Spannung der Quelle ein Maß?", erklaerung: "Bei größerer Spannung bekommt jedes Elektron in der Quelle mehr Energie." },
  { frage: "Eine Batterie und eine Lampe sind verbunden. Wo nimmt die Energie der Elektronen ab?", richtig: "In der Lampe.", falsch: [FALSCH("In der Batterie.", "In der Batterie bekommen die Elektronen Energie. Wo geben sie sie ab?"), FALSCH("Gleichmäßig in allen Drähten.", "Die Drähte werden kaum warm. Wo wird die Energie abgegeben?")], hint: "Welches Bauteil leuchtet und wird warm?", erklaerung: "Die Elektronen geben ihre Energie in der Lampe ab, die leuchtet und warm wird." },
];

function spannungEnergieJeElektron(level: Level, rng: Rng): Gen {
  if (level === 2) {
    let a = pick(rng, SPANNUNGEN), b = pick(rng, SPANNUNGEN);
    for (let i = 0; i < 30 && (a.wert === b.wert || a.korb || b.korb); i++) { a = pick(rng, SPANNUNGEN); b = pick(rng, SPANNUNGEN); }
    const [hoch, tief] = a.wert > b.wert ? [a, b] : [b, a];
    const bei = (n: string) => n.replace(/ \([^)]*\)/, "").replace(/^Eine /, "Bei der ").replace(/^Ein /, "Beim ");
    return {
      intro: [{ t: "text", parts: [`${hoch.name} hat ${deutsch(hoch.wert)} V, ${tief.name.replace(/^Ein/, "ein")} hat ${deutsch(tief.wert)} V.`] }],
      steps: [schritt("Bei welcher Quelle kann jedes Elektron mehr Energie übertragen?", [wahl(rng, `${bei(hoch.name)} (${deutsch(hoch.wert)} V)`, [
        FALSCH(`${bei(tief.name)} (${deutsch(tief.wert)} V)`, "Vergleiche die Spannungen. Wofür ist die Spannung ein Maß?"),
        FALSCH("Bei beiden gleich viel", "Die Spannungen sind verschieden. Was folgt daraus für die Energie je Elektron?"),
      ])], "Die Spannung ist ein Maß für die Energie je Elektron. Welche Quelle hat die größere Spannung?", `Die größere Spannung hat die Quelle mit ${deutsch(hoch.wert)} V. Dort kann jedes Elektron mehr Energie übertragen.`)],
      context: `spannung-energie-je-elektron 2 ${hoch.name} ${tief.name}`,
    };
  }
  return poolAufgabe(level === 1 ? JE_DESTO_U : QUELLE_GERAET, rng, `spannung-energie-je-elektron ${level}`);
}

/** spannung-quelle-verbraucher (Katalog): Stufe 1 Messwerte an Quelle und Lampe zuordnen, Stufe 2 Spannung an der Lampe bei offenem und geschlossenem Kreis, Stufe 3 begründen */
function spannungQuelleVerbraucher(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const U = pick(rng, [3, 4.5, 6, 9, 12, 24]);
    const reihe = rng() < 0.5;
    const welche = pick(rng, ["L_1", "L_2"]);
    const UL = reihe ? U / 2 : U;
    return {
      intro: [{ t: "text", parts: [`Eine Quelle mit $${deutsch(U)}$ V versorgt zwei gleiche Lampen ${reihe ? "in Reihe" : "parallel"}. Die Leitungen sind ideal.`] }, plan(reihe ? reiheAufbau([lampe("L_1"), lampe("L_2")]) : parallelAufbau([[lampe("L_1")], [lampe("L_2")]], lampe("L_1")))],
      steps: [schritt(`Wie groß ist die Spannung an Lampe ${welche}?`, [zahlFeld(UL, "V", { label: welche === "L_1" ? "$U_1 =$" : "$U_2 =$", fehler: reihe ? [{ wert: U, frage: "Das ist die Spannung der Quelle. Bei zwei Lampen in Reihe teilen sie sich die Energie je Elektron. Wie viel bekommt eine?", tag: "Quellenspannung statt Teilspannung" }] : [{ wert: U / 2, frage: "Bei Parallelschaltung durchläuft jedes Elektron nur eine Lampe. Wie viel Energie gibt es dort ab?", tag: "Spannung halbiert statt voll" }] })],
        reihe ? "Jedes Elektron durchläuft beide Lampen. Wie teilt sich seine Energie auf zwei gleiche Lampen auf?" : "Jedes Elektron durchläuft nur eine der beiden Lampen. Wie viel Energie gibt es dort ab?",
        reihe ? `In Reihe teilen sich zwei gleiche Lampen die Quellenspannung:\n${deutsch(U)} V : 2 = ${deutsch(UL)} V` : `Parallel liegt an jeder Lampe die volle Quellenspannung: ${deutsch(U)} V.`)],
      context: `spannung-quelle-verbraucher 1 ${U} ${reihe} ${welche}`,
    };
  }
  if (level === 2) {
    const U = pick(rng, [3, 4.5, 6, 9, 12, 24]);
    const offen = rng() < 0.5;
    const ort = pick(rng, ["an der Lampe", "am Schalter"] as const);
    const wert = offen ? (ort === "am Schalter" ? U : 0) : (ort === "am Schalter" ? 0 : U);
    return {
      intro: [{ t: "text", parts: [`Eine Lampe ist über einen Schalter an eine Quelle mit $${deutsch(U)}$ V angeschlossen. Der Schalter ist ${offen ? "offen, die Lampe leuchtet nicht" : "geschlossen, die Lampe leuchtet"}.`] }],
      steps: [schritt(`Was zeigt ein Spannungsmesser ${ort}?`, [wahl(rng, `${deutsch(wert)} V`, [`${deutsch(U - wert)} V`, `${deutsch(U / 2)} V`].map((w) => FALSCH(w, ort === "an der Lampe" ? "Geben die Elektronen in der Lampe gerade Energie ab? Leuchtet sie?" : "Am Schalter geben die Elektronen keine Energie ab. Aber ist der Kreis überhaupt geschlossen?")))],
        offen ? "Bei offenem Schalter fließt kein Strom. Wo liegt dann die ganze Spannung der Quelle an?" : "Bei geschlossenem Schalter fließt Strom. Wo geben die Elektronen ihre Energie ab?",
        offen ? `Bei offenem Schalter fließt kein Strom, die Lampe gibt keine Energie ab: an der Lampe 0 V, am offenen Schalter die volle Quellenspannung ${deutsch(U)} V.` : `Bei geschlossenem Schalter geben die Elektronen ihre Energie in der Lampe ab: an der Lampe ${deutsch(U)} V, am geschlossenen Schalter 0 V.`)],
      context: `spannung-quelle-verbraucher 2 ${U} ${offen} ${ort}`,
    };
  }
  return poolAufgabe(BEGRUENDEN_U, rng, `spannung-quelle-verbraucher 3`, "Wähle die richtige Begründung.");
}
const BEGRUENDEN_U: Frage[] = [
  { frage: "An der Quelle misst man 12 V, an der einzigen Lampe ebenfalls 12 V. Warum?", richtig: "Die Lampe nimmt die ganze Energie je Elektron auf.", falsch: [FALSCH("Die Lampe erzeugt selbst eine Spannung von 12 V.", "Eine Lampe ist keine Quelle. Was geschieht in ihr mit der Energie der Elektronen?"), FALSCH("Durch die Lampe fließen genau 12 Elektronen.", "Die Spannung zählt keine Elektronen. Wofür ist sie ein Maß?")], hint: "Wo geben die Elektronen ihre Energie ab, wenn nur eine Lampe im Kreis ist?", erklaerung: "Die Elektronen geben ihre ganze Energie in der Lampe ab: Ihre Spannung ist so groß wie die der Quelle." },
  { frage: "Zwei gleiche Lampen liegen in Reihe an 12 V. An jeder misst man 6 V. Warum?", richtig: "Jede bekommt die halbe Energie je Elektron.", falsch: [FALSCH("Jede bekommt die Hälfte der Elektronen.", "In Reihe fließen alle Elektronen durch beide Lampen. Wie teilt sich ihre Energie auf?"), FALSCH("Die Quelle liefert nur noch 6 V.", "Die Quelle hat weiter 12 V. Wie teilt sich die Energie je Elektron auf zwei Lampen auf?")], hint: "Jedes Elektron durchläuft beide Lampen. Wie teilt sich seine Energie auf?", erklaerung: "Jedes Elektron gibt in jeder der beiden gleichen Lampen die Hälfte seiner Energie ab: je 6 V." },
  { frage: "Zwei gleiche Lampen liegen parallel an 12 V. An jeder misst man 12 V. Warum?", richtig: "Jedes Elektron läuft nur durch eine Lampe.", falsch: [FALSCH("Die Quelle verdoppelt ihre Spannung.", "Die Quelle hat 12 V, nicht 24 V. Durch wie viele Lampen läuft ein Elektron?"), FALSCH("Die beiden Lampen teilen sich die Energie.", "Dann wären es je 6 V. Durch wie viele Lampen läuft ein Elektron?")], hint: "Durch wie viele Lampen läuft ein einzelnes Elektron in der Parallelschaltung?", erklaerung: "Jedes Elektron durchläuft nur einen Zweig und gibt dort seine ganze Energie ab: 12 V an jeder Lampe." },
  { frage: "Am offenen Schalter misst man die volle Quellenspannung, an der Lampe 0 V. Warum?", richtig: "Es fließt kein Strom, die Lampe bekommt nichts.", falsch: [FALSCH("Der offene Schalter nimmt die ganze Energie auf.", "Am offenen Schalter fließt kein Strom. Kann dort Energie abgegeben werden?"), FALSCH("Die Lampe ist kaputt, deshalb misst man dort nichts.", "Die Lampe ist heil, aber der Kreis ist offen. Was folgt daraus?")], hint: "Fließt bei offenem Schalter ein Strom?", erklaerung: "Bei offenem Schalter fließt kein Strom, die Lampe gibt keine Energie ab: 0 V. Die Quellenspannung liegt am offenen Schalter an." },
  { frage: "An einem Verbindungsdraht misst man fast 0 V. Warum?", richtig: "Dort geben die Elektronen kaum Energie ab.", falsch: [FALSCH("Durch den dünnen Draht fließt gar kein Strom.", "Durch den Draht fließt derselbe Strom wie durch die Lampe. Wofür ist die Spannung ein Maß?"), FALSCH("Im Metalldraht gibt es keine freien Elektronen.", "Ein Metalldraht enthält viele freie Elektronen. Wofür ist die Spannung ein Maß?")], hint: "Wird der Draht warm oder leuchtet er? Was sagt das über die abgegebene Energie?", erklaerung: "Im guten Draht geben die Elektronen fast keine Energie ab. Deshalb ist die Spannung dort fast 0 V." },
  { frage: "Eine 6-V-Lampe wird an 12 V angeschlossen und brennt durch. Warum?", richtig: "Sie bekommt zu viel Energie je Elektron.", falsch: [FALSCH("Es fließen zu wenige Elektronen durch sie.", "Die Lampe brennt durch, sie bekommt also zu viel. Was gibt die Spannung an?"), FALSCH("Die Spannung von 12 V ist zu klein für sie.", "12 V ist mehr als 6 V. Was folgt daraus für die Energie je Elektron?")], hint: "Ist 12 V mehr oder weniger als die Spannung, für die die Lampe gebaut ist?", erklaerung: "Bei 12 V gibt jedes Elektron in der Lampe doppelt so viel Energie ab wie vorgesehen. Der Draht wird zu heiß." },
  { frage: "Eine Lampe für 230 V bleibt an einer 1,5-V-Zelle dunkel. Warum?", richtig: "Je Elektron kommt viel zu wenig Energie an.", falsch: [FALSCH("Es fließen viel zu viele Elektronen durch sie.", "Die Lampe bleibt dunkel, sie bekommt zu wenig. Was gibt die Spannung an?"), FALSCH("Die kleine Zelle zerstört den Glühdraht.", "Die Lampe bleibt heil, nur dunkel. Was gibt die Spannung an?")], hint: "Wofür ist die Spannung ein Maß? Ist 1,5 V viel oder wenig im Vergleich zu 230 V?", erklaerung: "Bei 1,5 V bekommt jedes Elektron viel weniger Energie mit, als die Lampe zum Leuchten braucht." },
  { frage: "In einer Reihenschaltung aus Lampe und Motor misst man 4 V an der Lampe und 8 V am Motor. Die Quelle hat 12 V. Warum passt das?", richtig: "Die Energie je Elektron teilt sich auf.", falsch: [FALSCH("Die Elektronen teilen sich auf beide auf.", "In Reihe fließen alle Elektronen durch beide Geräte. Was teilt sich auf?"), FALSCH("Der Motor erzeugt selbst 8 V Spannung.", "Ein Motor ist keine Quelle. Was geschieht in ihm mit der Energie der Elektronen?")], hint: "Jedes Elektron durchläuft Lampe und Motor. Wo gibt es wie viel Energie ab?", erklaerung: "Jedes Elektron gibt einen Teil seiner Energie in der Lampe ab und den Rest im Motor: 4 V + 8 V = 12 V." },
];

function spannungMessenEinsetzen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const obj = pick(rng, [
      { name: "der Lampe L", teil: lampe("L"), k: "L" },
      { name: "der Lampe L_1", teil: lampe("L_1"), k: "L_1" },
      { name: "der Lampe L_2", teil: lampe("L_2"), k: "L_2" },
      { name: "der Lampe A", teil: lampe("A"), k: "A" },
      { name: "der Lampe B", teil: lampe("B"), k: "B" },
      { name: "dem Widerstand R", teil: { art: "widerstand", name: "R" } as Teil, k: "R" },
      { name: "dem Widerstand R_1", teil: { art: "widerstand", name: "R_1" } as Teil, k: "R_1" },
      { name: "dem Widerstand R_2", teil: { art: "widerstand", name: "R_2" } as Teil, k: "R_2" },
      { name: "dem Motor M", teil: { art: "motor", name: "M" } as Teil, k: "M" },
      { name: "der Glühlampe G", teil: lampe("G"), k: "G" },
      { name: "der Heizung H", teil: { art: "widerstand", name: "H" } as Teil, k: "H" },
    ]);
    const v: Teil = { art: "spannungsmesser", name: "V" };
    const richtig = parallelAufbau([[obj.teil], [v]], obj.teil);
    const falschInReihe = reiheAufbau([obj.teil, v]);
    const falschVorher = reiheAufbau([v, obj.teil]);
    const falsche = pick(rng, [
      { karte: plan(falschInReihe), ok: false, grund: "Hier liegt der Spannungsmesser in Reihe hinter dem Bauteil. Ein Spannungsmesser liegt parallel zum Bauteil." },
      { karte: plan(falschVorher), ok: false, grund: "Hier liegt der Spannungsmesser in Reihe vor dem Bauteil. Ein Spannungsmesser liegt parallel zum Bauteil." },
    ]);
    return {
      intro: [{ t: "text", parts: [`Ein Spannungsmesser soll die Spannung an ${obj.name} messen.`, "Zwei Aufbauten stehen zur Auswahl."] }],
      steps: [schritt(`Welcher Aufbau misst die Spannung an ${obj.name} richtig?`, [kartenWahl(rng, [
        { karte: plan(richtig), ok: true },
        falsche,
      ])], "Der Spannungsmesser liegt parallel zum Bauteil, dessen Spannung du messen willst.", `Richtig ist der Aufbau, in dem der Spannungsmesser parallel zu ${obj.k} liegt.`)],
      context: `spannung-messen-einsetzen 1 ${obj.k} ${falsche.grund.slice(0, 15)}`,
    };
  }
  if (level === 2) {
    const circuits = [
      { t1: lampe("L_1"), t2: lampe("L_2"), target: "L_1", art: "reihe" },
      { t1: lampe("L_1"), t2: lampe("L_2"), target: "L_2", art: "reihe" },
      { t1: lampe("A"), t2: lampe("B"), target: "A", art: "reihe" },
      { t1: lampe("A"), t2: lampe("B"), target: "B", art: "reihe" },
      { t1: { art: "widerstand", name: "R_1" } as Teil, t2: { art: "widerstand", name: "R_2" } as Teil, target: "R_1", art: "reihe" },
      { t1: { art: "widerstand", name: "R_1" } as Teil, t2: { art: "widerstand", name: "R_2" } as Teil, target: "R_2", art: "reihe" },
      { t1: lampe("L"), t2: { art: "widerstand", name: "R" } as Teil, target: "L", art: "reihe" },
      { t1: lampe("L"), t2: { art: "widerstand", name: "R" } as Teil, target: "R", art: "reihe" },
      { t1: { art: "widerstand", name: "R" } as Teil, t2: lampe("L"), target: "R", art: "reihe" },
      { t1: { art: "widerstand", name: "R" } as Teil, t2: lampe("L"), target: "L", art: "reihe" },
      { t1: lampe("L_1"), t2: lampe("L_2"), target: "L_1", art: "parallel" },
      { t1: lampe("L_1"), t2: lampe("L_2"), target: "L_2", art: "parallel" },
      { t1: { art: "widerstand", name: "R_1" } as Teil, t2: { art: "widerstand", name: "R_2" } as Teil, target: "R_1", art: "parallel" },
      { t1: { art: "widerstand", name: "R_1" } as Teil, t2: { art: "widerstand", name: "R_2" } as Teil, target: "R_2", art: "parallel" },
      { t1: lampe("L"), t2: { art: "widerstand", name: "R" } as Teil, target: "L", art: "parallel" },
      { t1: lampe("L"), t2: { art: "widerstand", name: "R" } as Teil, target: "R", art: "parallel" },
      { t1: lampe("L_1"), t2: lampe("L_3"), target: "L_1", art: "reihe" },
      { t1: lampe("L_1"), t2: lampe("L_3"), target: "L_3", art: "reihe" },
      { t1: { art: "motor", name: "M" } as Teil, t2: lampe("L"), target: "M", art: "reihe" },
      { t1: { art: "motor", name: "M" } as Teil, t2: lampe("L"), target: "L", art: "reihe" },
      { t1: { art: "motor", name: "M" } as Teil, t2: { art: "widerstand", name: "R" } as Teil, target: "M", art: "parallel" },
      { t1: { art: "motor", name: "M" } as Teil, t2: { art: "widerstand", name: "R" } as Teil, target: "R", art: "parallel" },
    ];
    const c = pick(rng, circuits);
    const aufbau = c.art === "reihe" ? reiheAufbau([c.t1, c.t2]) : parallelAufbau([[c.t1], [c.t2]], c.t1);
    const andres = c.target === c.t1.name ? c.t2.name : c.t1.name;
    const a = plan(aufbau);
    return {
      intro: [{ t: "text", parts: [`Zwei Bauteile (${c.t1.name} und ${c.t2.name}) liegen ${c.art === "reihe" ? "in Reihe" : "parallel"} an einer Spannungsquelle.`, `Du willst die Spannung an ${c.target} messen.`] }, a],
      steps: [schritt(`Zwischen welchen Punkten schließt du den Spannungsmesser an?`, [wahl(rng, `Parallel zu ${c.target}.`, [FALSCH(`In Reihe zu ${c.target}.`, "Ein Spannungsmesser liegt parallel, nicht in Reihe."), FALSCH(`Parallel zu ${andres}.`, `Dann misst du die Spannung an ${andres}, nicht an ${c.target}.`)])], "Der Spannungsmesser liegt parallel zum Bauteil.", `Der Spannungsmesser liegt parallel zu ${c.target}.`)],
      context: `spannung-messen-einsetzen 2 ${c.art} ${c.t1.name} ${c.t2.name} ${c.target}`,
    };
  }
  // Stufe 3 (Katalog): Fehler in einer Messschaltung finden
  const pool: Frage[] = [
    { frage: "Ein Spannungsmesser wurde in Reihe zur Lampe eingebaut. Die Lampe leuchtet kaum. Was ist der Fehler?", richtig: "Er gehört parallel zur Lampe.", falsch: [FALSCH("Die Batterie ist zu schwach.", "Mit dem Messgerät in Reihe leuchtet die Lampe kaum. Wie gehört ein Spannungsmesser angeschlossen?"), FALSCH("Die Lampe ist kaputt.", "Die Lampe leuchtet ja noch ein wenig. Wie gehört ein Spannungsmesser angeschlossen?")], hint: "Wie schließt man einen Spannungsmesser an ein Bauteil an?", erklaerung: "Ein Spannungsmesser wird parallel zum Bauteil angeschlossen. In Reihe lässt er fast keinen Strom durch." },
    { frage: "Der Zeiger eines Spannungsmessers schlägt nach links aus. Was ist der Fehler?", richtig: "Plus und Minus sind vertauscht.", falsch: [FALSCH("Der Messbereich ist zu groß.", "Dann wäre der Ausschlag klein, aber nach rechts. Was lässt den Zeiger nach links ausschlagen?"), FALSCH("Die Lampe ist kaputt.", "Dann zeigte das Gerät etwas anderes, aber nicht nach links. Was lässt den Zeiger nach links ausschlagen?")], hint: "Was muss beim Anschließen an Plus- und Minuspol beachtet werden?", erklaerung: "Der Pluspol des Messgeräts gehört zur Plusseite. Bei vertauschten Anschlüssen schlägt der Zeiger nach links aus." },
    { frage: "Du erwartest etwa 9 V, hast aber den Bereich bis 3 V gewählt. Was passiert?", richtig: "Der Zeiger schlägt am Ende an.", falsch: [FALSCH("Das Gerät zeigt genau 9 V an.", "Die Skala reicht nur bis 3 V. Kann der Zeiger 9 V anzeigen?"), FALSCH("Das Gerät zeigt 0 V an.", "Es liegt Spannung an. Was passiert, wenn sie größer ist als das Skalenende?")], hint: "Wie weit reicht die Skala im gewählten Bereich?", erklaerung: "9 V liegen außerhalb des Bereichs bis 3 V. Der Zeiger schlägt an. Man beginnt deshalb mit dem größten Bereich." },
    { frage: "Jemand will die Spannung an Lampe L_1 messen, schließt den Spannungsmesser aber an L_2 an. Was misst er?", richtig: "Die Spannung an L_2.", falsch: [FALSCH("Die Spannung an L_1.", "Ein Spannungsmesser misst zwischen den Punkten, an die er angeschlossen ist. Welche sind das?"), FALSCH("Die Spannung der Quelle.", "Er ist nicht an die Quelle angeschlossen. Zwischen welchen Punkten misst er?")], hint: "Zwischen welchen beiden Punkten misst ein Spannungsmesser?", erklaerung: "Ein Spannungsmesser misst die Spannung zwischen den Punkten, an denen er angeschlossen ist: hier an L_2." },
    { frage: "Für eine Spannungsmessung schneidet jemand den Draht auf. Was ist daran falsch?", richtig: "Man muss den Kreis nicht öffnen.", falsch: [FALSCH("Nichts, so misst man Spannung.", "Den Kreis öffnet man für den Strommesser. Wie schließt man einen Spannungsmesser an?"), FALSCH("Man muss zwei Drähte aufschneiden.", "Ein Spannungsmesser wird an zwei Punkte angelegt. Muss dafür etwas aufgetrennt werden?")], hint: "Wie schließt man einen Spannungsmesser an ein Bauteil an?", erklaerung: "Der Spannungsmesser wird parallel an die beiden Anschlüsse des Bauteils gelegt. Den Kreis muss man dafür nicht öffnen." },
    { frage: "Am Vielfachmessgerät steht der Wahlschalter auf A, gemessen werden soll eine Spannung. Was ist der Fehler?", richtig: "Er gehört auf V.", falsch: [FALSCH("Er gehört auf Ω.", "Ω steht für den Widerstand. Welche Einheit hat die Spannung?"), FALSCH("Es ist kein Fehler.", "A steht für die Stromstärke. Welche Einheit hat die Spannung?")], hint: "Welche Einheit hat die Spannung?", erklaerung: "Für eine Spannungsmessung steht der Wahlschalter auf V (Volt). A ist für die Stromstärke." },
    { frage: "Ein Spannungsmesser liegt parallel zu einem geschlossenen Schalter und zeigt 0 V. Ist das Gerät kaputt?", richtig: "Nein, das ist zu erwarten.", falsch: [FALSCH("Ja, es müsste die Quellenspannung zeigen.", "Am geschlossenen Schalter geben die Elektronen keine Energie ab. Was folgt daraus?"), FALSCH("Ja, es ist falsch gepolt.", "Bei falscher Polung schlägt der Zeiger nach links aus. Was zeigt er hier?")], hint: "Geben die Elektronen an einem geschlossenen Schalter Energie ab?", erklaerung: "Am geschlossenen Schalter geben die Elektronen keine Energie ab. 0 V ist richtig." },
    { frage: "Jemand misst mit dem Spannungsmesser direkt an den Polen einer Batterie 4,5 V. Ist das ein Messfehler?", richtig: "Nein, das ist die Spannung der Quelle.", falsch: [FALSCH("Ja, man darf nie an der Batterie messen.", "Ein Spannungsmesser darf parallel zur Quelle liegen. Was misst er dort?"), FALSCH("Ja, er misst dort den Strom.", "Ein Spannungsmesser misst Spannung. Was misst er an den Polen?")], hint: "Was misst ein Spannungsmesser zwischen den beiden Polen einer Batterie?", erklaerung: "Parallel zur Batterie misst der Spannungsmesser die Spannung der Quelle, hier 4,5 V." },
  ];
  return poolAufgabe(pool, rng, `spannung-messen-einsetzen 3`);
}

function spannungAblesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const max = 15, teil = 0.5, n = Math.round(max / teil);
    const k = between(rng, 4, n - 4);
    const wert = Number(((k * teil) / 1).toPrecision(6));
    const geraet: SkalaGeraet = { art: "zeiger", einheit: "V", bereiche: [{ max, teile: n, zahlenJe: 10 }], bereich: 0, wert };
    return {
      intro: [{ t: "text", parts: ["Ein Spannungsmesser zeigt einen Wert an.", "Der Messbereich ist 0 bis 15 V."] }, { t: "skala", geraet, caption: "Messbereich 0 bis 15 V" }],
      steps: [schritt("Lies die Spannung ab.", [{ t: "groesse", draw: { gap: "groesse", answer: wert, unit: "V", unitMode: "any", absTolerance: teil * 0.5 * 1.001, label: "$U =$", units: ["V", "mV", "A"] } }], "Gehe vom letzten Strich mit Zahl bis zum Zeiger und zähle die kleinen Skalenteile.", `Der Zeiger steht bei $${deutsch(wert)}$ V.`)],
      context: `spannung-ablesen 1 ${wert}`,
    };
  }
  const bereiche = level === 2
    ? [{ max: 3, teile: 30, zahlenJe: 10 }, { max: 15, teile: 30, zahlenJe: 10 }]
    : [{ max: 3, teile: 30, zahlenJe: 10 }, { max: 15, teile: 30, zahlenJe: 10 }];
  const bereich = between(rng, 0, 1);
  const b = bereiche[bereich]!;
  const teil = b.max / b.teile;
  const k = between(rng, 4, b.teile - 4);
  const wert = Number(((k * teil) / 1).toPrecision(6));
  const geraet: SkalaGeraet = { art: "zeiger", einheit: "V", bereiche, bereich, wert };
  const bild: Content = { t: "skala", geraet, caption: `Der Wahlschalter steht auf 0 bis ${deutsch(b.max)} V.` };
  const feld = (w: number, symbol = "U"): Content => ({ t: "groesse", draw: { gap: "groesse", answer: w, unit: "V", unitMode: "any", absTolerance: teil * 0.5 * 1.001, label: `$${symbol} =$`, units: ["V", "mV", "A"] } });
  if (level === 2) {
    return {
      intro: [{ t: "text", parts: ["Der Spannungsmesser hat zwei Messbereiche.", "Der Wahlschalter zeigt, welcher Bereich gilt."] }, bild],
      steps: [
        schritt("Wie groß ist ein kleiner Skalenteil?", [{ t: "groesse", draw: { gap: "groesse", answer: Number(teil.toPrecision(6)), unit: "V", unitMode: "any", relTolerance: 0.011, label: "$1\\,\\mathrm{Teil} =$", units: ["V", "mV", "A"] } }], "Zähle die kleinen Striche zwischen zwei Zahlen und teile den Unterschied durch ihre Anzahl.", `Ein kleiner Skalenteil ist $${deutsch(teil)}$ V.`),
        schritt("Lies die Spannung ab.", [feld(wert)], "Lies auf der Skala des eingestellten Bereichs.", `Der Zeiger steht bei $${deutsch(wert)}$ V.`),
      ],
      context: `spannung-ablesen 2 ${wert} ${teil}`,
    };
  }
  const zwischen = Number((wert + teil / 2).toPrecision(6));
  return {
    intro: [{ t: "text", parts: ["Der Spannungsmesser hat zwei Messbereiche.", "Der Zeiger steht zwischen zwei Strichen."] }, bild],
    steps: [
      schritt("Wie groß ist ein kleiner Skalenteil?", [{ t: "groesse", draw: { gap: "groesse", answer: Number(teil.toPrecision(6)), unit: "V", unitMode: "any", relTolerance: 0.011, label: "$1\\,\\mathrm{Teil} =$", units: ["V", "mV", "A"] } }], "Zähle die kleinen Striche zwischen zwei Zahlen.", `Ein kleiner Skalenteil ist $${deutsch(teil)}$ V.`),
      schritt("Lies die Spannung ab. Der Zeiger steht genau in der Mitte zwischen zwei Strichen.", [{ t: "groesse", draw: { gap: "groesse", answer: zwischen, unit: "V", unitMode: "any", absTolerance: teil * 0.3, label: "$U =$", units: ["V", "mV", "A"] } }], "Schätze den Wert in der Mitte zwischen zwei Strichen.", `Der Zeiger steht bei etwa $${deutsch(zwischen)}$ V.`),
    ],
    context: `spannung-ablesen 3 ${zwischen}`,
  };
}

// ---------------------------------------------------------------------------
// 5.2 Der elektrische Widerstand, ohmsches Gesetz

function widerstandSymbolEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = sample(rng, EINHEITEN, 4);
    return {
      intro: [{ t: "text", parts: ["Jede physikalische Größe hat ein Formelzeichen und eine Einheit.", "Ordne die Einheiten zu."] }],
      steps: [schritt("Verbinde jede Größe mit ihrer Einheit.", [{ t: "match", left: paare.map((g) => g.name), right: paare.map((g) => g.einheit), answer: paare.map((g) => paare.findIndex((x) => x.einheit === g.einheit)), mistakes: paare.flatMap((g, left) => paare.filter((x) => x.einheit !== g.einheit).map((x) => ({ left, right: paare.indexOf(x), message: `$${x.einheit}$ gehört zu einer anderen Größe, nicht zum ${g.name}.` }))) }], "Die Einheit des Widerstands ist Ohm.", paare.map((g) => `${g.name}: $${g.einheit}$`).join(", "))],
      context: `widerstand-symbol-einheit 1 ${paare.map((p) => p.einheit).join("")}`,
    };
  }
  if (level === 2) {
    const w1 = pick(rng, [0.2, 0.4, 0.5, 0.8, 1.2, 1.5, 2.2, 2.5, 3.3, 3.5, 4.7, 5.6]);
    const w2 = pick(rng, [220, 330, 470, 500, 680, 1200, 1500, 2200, 2500, 3300, 4000, 4700]);
    const a = einheitUmrechnen({ stufe: 2, wert: w1, von: "kΩ", nach: "Ω", symbol: "R", kette: [{ zaehler: "1000 Ω", nenner: "1 kΩ" }] }, rng);
    const b = einheitUmrechnen({ stufe: 2, wert: w2, von: "Ω", nach: "kΩ", symbol: "R", kette: [{ zaehler: "1 kΩ", nenner: "1000 Ω" }] }, rng);
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `widerstand-symbol-einheit 2 ${w1}${w2}` };
  }
  // Stufe 3: Größenordnungen; je Klasse ein Bauteil, damit jede Zuordnung eindeutig ist
  const klassen = [
    { rechts: "unter 1 Ω", teile: ["Ein kurzes Stück Kupferdraht", "Ein Verlängerungskabel"] },
    { rechts: "etwa 10 Ω", teile: ["Eine kleine Glühlampe (6 V)", "Eine Fahrradlampe"] },
    { rechts: "etwa 30 Ω", teile: ["Eine Herdplatte", "Ein Wasserkocher", "Ein Föhn"] },
    { rechts: "einige tausend Ω", teile: ["Trockene Haut zwischen zwei Fingern", "Ein Widerstand auf einer Platine"] },
    { rechts: "über 1 000 000 Ω", teile: ["Ein Isolator aus Porzellan", "Ein Kunststoffgriff"] },
  ];
  const gewaehlt = sample(rng, klassen, 4).map((k) => ({ links: pick(rng, k.teile), rechts: k.rechts }));
  return {
    intro: [{ t: "text", parts: ["Bauteile und Stoffe haben ganz verschiedene Widerstände."] }],
    steps: [schritt("Verbinde jedes Bauteil mit seinem Widerstand.", [{ t: "match", left: gewaehlt.map((p) => p.links), right: gewaehlt.map((p) => p.rechts), answer: gewaehlt.map((_, i) => i), mistakes: gewaehlt.flatMap((_p, left) => gewaehlt.map((_, right) => right).filter((r) => r !== left).map((right) => ({ left, right, message: "Leitet dieser Gegenstand sehr gut, gut, schlecht oder fast gar nicht? Je schlechter, desto größer der Widerstand." }))) } as Content],
      "Ein Draht leitet sehr gut, ein Heizgerät schwächer, die Haut schlecht, ein Isolator fast gar nicht. Welcher Widerstand passt jeweils?", gewaehlt.map((p) => `${p.links}: ${p.rechts}`).join("\n"))],
    context: `widerstand-symbol-einheit 3 ${gewaehlt.map((p) => p.rechts).join("")}`,
  };
}

/** widerstand-modell (Katalog): Stufe 1 Aussage wählen, Stufe 2 je-desto Länge und Querschnitt, Stufe 3 Energie geht als thermische Energie an die Umgebung */
const R_MODELL: Frage[][] = [
  [
    { frage: "Was bedeutet ein Widerstand im Elektronenmodell?", richtig: "Die Elektronen werden behindert.", falsch: [FALSCH("Die Elektronen werden gespeichert.", "Die Elektronen fließen durch den Widerstand hindurch. Was geschieht dabei mit ihnen?"), FALSCH("Die Elektronen werden schneller.", "Ein Widerstand erschwert den Durchgang. Was bedeutet das für die Elektronen?")], hint: "Was geschieht mit Elektronen, die durch einen Widerstand müssen?", erklaerung: "Im Widerstand stoßen die Elektronen immer wieder an die Atome des Leiters und werden behindert." },
    { frage: "Womit stoßen die Elektronen in einem Metalldraht zusammen?", richtig: "Mit den Atomen des Metalls.", falsch: [FALSCH("Mit der Luft um den Draht.", "Die Elektronen bewegen sich im Draht. Was ist dort im Weg?"), FALSCH("Mit der Batterie.", "Die Elektronen bewegen sich durch den ganzen Draht. Was ist dort im Weg?")], hint: "Woraus besteht ein Metalldraht außer den freien Elektronen?", erklaerung: "Die Elektronen stoßen im Draht an die Atome des Metalls. Das ist der Widerstand." },
    { frage: "Was bedeutet ein großer Widerstand?", richtig: "Die Elektronen werden stark behindert.", falsch: [FALSCH("Die Elektronen kommen leicht durch.", "Das beschreibt einen kleinen Widerstand. Was heißt groß?"), FALSCH("Es fließen mehr Elektronen.", "Ein großer Widerstand erschwert den Durchgang. Fließen dann mehr?")], hint: "Ist es für die Elektronen leicht oder schwer, durch einen großen Widerstand zu kommen?", erklaerung: "Bei großem Widerstand werden die Elektronen stark behindert, bei gleicher Spannung fließt ein kleiner Strom." },
    { frage: "Warum hat ein Kupferkabel einen kleinen Widerstand?", richtig: "Die Elektronen kommen leicht hindurch.", falsch: [FALSCH("Es enthält keine Elektronen.", "Kupfer enthält sehr viele freie Elektronen. Warum leitet es gut?"), FALSCH("Es speichert die Elektronen.", "Die Elektronen fließen durch das Kabel. Warum leitet es gut?")], hint: "Was bedeutet ein kleiner Widerstand für die Elektronen?", erklaerung: "In Kupfer werden die Elektronen wenig behindert, deshalb ist der Widerstand klein." },
    { frage: "Was passiert mit der Stromstärke, wenn bei gleicher Spannung der Widerstand größer ist?", richtig: "Sie wird kleiner.", falsch: [FALSCH("Sie wird größer.", "Ein größerer Widerstand behindert die Elektronen stärker. Was folgt daraus für den Strom?"), FALSCH("Sie bleibt gleich.", "Der Widerstand behindert die Elektronen. Bleibt der Strom dann gleich?")], hint: "Was bedeutet ein größerer Widerstand für die Elektronen?", erklaerung: "Größerer Widerstand, stärkere Behinderung: Bei gleicher Spannung fließt ein kleinerer Strom." },
    { frage: "Was ist ein Isolator im Elektronenmodell?", richtig: "Ein Stoff fast ohne freie Elektronen.", falsch: [FALSCH("Ein Stoff mit sehr vielen freien Elektronen.", "Viele freie Elektronen machen einen Stoff zum guten Leiter. Was ist ein Isolator?"), FALSCH("Ein Stoff, der Elektronen erzeugt.", "Elektronen werden nicht erzeugt. Warum leitet ein Isolator nicht?")], hint: "Was braucht ein Stoff, damit ein Strom fließen kann?", erklaerung: "In einem Isolator gibt es fast keine frei beweglichen Elektronen, deshalb ist sein Widerstand sehr groß." },
  ],
  [
    { frage: "Zwei Drähte aus demselben Metall sind gleich dick. Draht A ist doppelt so lang wie B. Welcher hat den größeren Widerstand?", richtig: "Draht A.", falsch: [FALSCH("Draht B.", "Im längeren Draht müssen die Elektronen an mehr Atomen vorbei. Welcher ist länger?"), FALSCH("Beide gleich.", "Die Drähte sind verschieden lang. Spielt die Länge eine Rolle?")], hint: "In welchem Draht stoßen die Elektronen auf ihrem Weg öfter an Atome?", erklaerung: "Je länger der Draht, desto größer der Widerstand: Die Elektronen stoßen auf einem längeren Weg öfter an." },
    { frage: "Zwei gleich lange Drähte aus demselben Metall: A ist dick, B dünn. Welcher hat den größeren Widerstand?", richtig: "Der dünne Draht B.", falsch: [FALSCH("Der dicke Draht A.", "Im dicken Draht haben die Elektronen mehr Platz. Wo werden sie stärker behindert?"), FALSCH("Beide gleich.", "Die Drähte sind verschieden dick. Spielt die Dicke eine Rolle?")], hint: "In welchem Draht haben die Elektronen mehr Platz nebeneinander?", erklaerung: "Je dünner der Draht, desto größer der Widerstand: Die Elektronen haben weniger Platz." },
    { frage: "Welcher Je-desto-Satz über die Länge eines Drahtes stimmt?", richtig: "Je länger, desto größer der Widerstand.", falsch: [FALSCH("Je länger, desto kleiner der Widerstand.", "Auf einem längeren Weg stoßen die Elektronen öfter an. Passt das?"), FALSCH("Die Länge spielt keine Rolle.", "Auf einem längeren Weg stoßen die Elektronen öfter an. Spielt die Länge dann eine Rolle?")], hint: "Stoßen die Elektronen in einem längeren Draht öfter oder seltener an?", erklaerung: "Je länger der Draht, desto größer der Widerstand." },
    { frage: "Welcher Je-desto-Satz über die Dicke eines Drahtes stimmt?", richtig: "Je dicker, desto kleiner der Widerstand.", falsch: [FALSCH("Je dicker, desto größer der Widerstand.", "Im dicken Draht haben die Elektronen mehr Platz. Passt das?"), FALSCH("Die Dicke spielt keine Rolle.", "Im dicken Draht haben die Elektronen mehr Platz. Spielt die Dicke dann eine Rolle?")], hint: "Haben die Elektronen in einem dicken Draht mehr oder weniger Platz?", erklaerung: "Je dicker der Draht, desto kleiner der Widerstand." },
    { frage: "Warum ist der Glühdraht einer Lampe dünn und lang?", richtig: "Damit sein Widerstand groß ist.", falsch: [FALSCH("Damit sein Widerstand klein ist.", "Dünn und lang: Was bedeutet das für die Behinderung der Elektronen?"), FALSCH("Damit er leichter ist.", "Es geht um die Elektronen im Draht. Was bewirken dünn und lang beim Widerstand?")], hint: "Was bewirken eine große Länge und ein kleiner Querschnitt beim Widerstand?", erklaerung: "Der dünne, lange Draht hat einen großen Widerstand. Dort geben die Elektronen viel Energie ab, er glüht." },
    { frage: "Warum sind Verlängerungskabel für große Geräte dick?", richtig: "Damit ihr Widerstand klein ist.", falsch: [FALSCH("Damit ihr Widerstand groß ist.", "Im Kabel sollen die Elektronen möglichst wenig behindert werden. Was bewirkt die Dicke?"), FALSCH("Damit mehr Elektronen entstehen.", "Elektronen entstehen nicht. Was bewirkt ein dicker Draht beim Widerstand?")], hint: "Sollen die Elektronen im Kabel stark oder wenig behindert werden?", erklaerung: "Ein dickes Kabel hat einen kleinen Widerstand. Es wird kaum warm, die Energie kommt im Gerät an." },
  ],
  [
    { frage: "Was geschieht mit der Energie der Elektronen in einem Widerstand?", richtig: "Sie wird zu thermischer Energie.", falsch: [FALSCH("Sie verschwindet im Widerstand.", "Energie verschwindet nie. Was merkst du, wenn du einen Widerstand anfasst?"), FALSCH("Sie wird zu Höhenenergie.", "Im Widerstand wird nichts angehoben. Was merkst du, wenn du ihn anfasst?")], hint: "Fasse nach einer Weile einen Widerstand an. Was merkst du?", erklaerung: "Bei den Stößen geben die Elektronen Energie an die Atome ab. Der Widerstand wird warm und gibt thermische Energie an die Umgebung ab." },
    { frage: "Warum wird ein Draht mit großem Widerstand warm, wenn Strom fließt?", richtig: "Die Elektronen geben bei Stößen Energie ab.", falsch: [FALSCH("Die Elektronen werden immer schneller.", "Im Widerstand werden die Elektronen behindert. Was geben sie bei den Stößen ab?"), FALSCH("Der Draht erzeugt Elektronen.", "Elektronen entstehen nicht. Was geben sie bei den Stößen ab?")], hint: "Was geschieht bei den Stößen der Elektronen mit den Atomen?", erklaerung: "Bei jedem Stoß geben die Elektronen etwas Energie an die Atome ab. Die Atome schwingen stärker, der Draht wird warm." },
    { frage: "Warum bleibt das Zuleitungskabel kühl, während der Draht im Wasserkocher heiß wird?", richtig: "Das Kabel hat einen viel kleineren Widerstand.", falsch: [FALSCH("Durch das Kabel fließen keine Elektronen.", "Durch Kabel und Heizdraht fließt derselbe Strom. Was ist verschieden?"), FALSCH("Das Kabel ist aus Kunststoff.", "Innen ist es aus Kupfer und leitet den Strom. Was ist verschieden?")], hint: "Durch beide fließt derselbe Strom. Wo werden die Elektronen stärker behindert?", erklaerung: "Im Heizdraht mit großem Widerstand geben die Elektronen viel Energie ab, im dicken Kabel fast keine." },
    { frage: "Was zeigt das Energieflussdiagramm eines Widerstands?", richtig: "Elektrische Energie wird zu thermischer.", falsch: [FALSCH("Thermische Energie wird zu elektrischer.", "Der Widerstand wird warm. In welche Richtung fließt die Energie?"), FALSCH("Elektrische Energie wird zu Bewegungsenergie.", "Im Widerstand bewegt sich nichts sichtbar. Was merkt man stattdessen?")], hint: "Welche Energie kommt mit dem Strom an, welche gibt der Widerstand an die Umgebung ab?", erklaerung: "Der Widerstand nimmt elektrische Energie auf und gibt thermische Energie an die Umgebung ab." },
    { frage: "In welchem Bauteil eines Stromkreises geben die Elektronen am meisten Energie ab?", richtig: "Im Bauteil mit großem Widerstand.", falsch: [FALSCH("Im Kabel mit kleinem Widerstand.", "Das Kabel wird kaum warm. Wo werden die Elektronen stark behindert?"), FALSCH("Überall gleich viel.", "Kabel bleiben kühl, Heizdrähte werden heiß. Ist das überall gleich?")], hint: "Wo werden die Elektronen am stärksten behindert?", erklaerung: "Wo der Widerstand groß ist, geben die Elektronen viel Energie ab. Dort wird es warm oder hell." },
    { frage: "Ein Heizlüfter enthält einen Draht mit großem Widerstand. Wozu?", richtig: "Damit dort viel thermische Energie entsteht.", falsch: [FALSCH("Damit möglichst wenig Strom fließt.", "Der Heizlüfter soll heizen. Was geschieht mit der Energie im Draht?"), FALSCH("Damit der Draht Elektronen speichert.", "Elektronen werden nicht gespeichert. Was geschieht mit der Energie im Draht?")], hint: "Was soll ein Heizlüfter abgeben? Was geschieht im Draht mit großem Widerstand?", erklaerung: "Im Draht mit großem Widerstand geben die Elektronen viel Energie ab. Er wird heiß und heizt die Luft." },
  ],
];

function widerstandModell(level: Level, rng: Rng): Gen {
  return poolAufgabe(R_MODELL[level - 1]!, rng, `widerstand-modell ${level}`);
}

function widerstandDefinition(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const U = pick(rng, [2, 4, 6, 8, 10, 12]);
    const I = pick(rng, [0.5, 1, 1.5, 2, 2.5, 4]);
    return rechne({
      kontext: `widerstand-definition 1 ${U}${I}`,
      aufgabe: `An einem Widerstand liegt die Spannung $${deutsch(U)}$ V. Es fließt der Strom $${deutsch(I)}$ A. Wie groß ist der Widerstand?`,
      gegeben: [G("U", "Spannung", U, "V"), G("I", "Stromstärke", I, "A")],
      gesucht: ["R", "Widerstand", "Ω"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], [FALSCH("R = U·I", "Der Widerstand ist Spannung durch Stromstärke, nicht mal."), FALSCH("R = I/U", "Verwechselt: oben steht die Spannung.")]),
      antwort: "Der Widerstand beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
    }, level, rng);
  }
  if (level === 2) {
    const U = pick(rng, [3, 6, 9, 12]);
    const I = pick(rng, [0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
    return rechne({
      kontext: `widerstand-definition 2 ${U}${I}`,
      aufgabe: `An einem Widerstand liegt die Spannung $${deutsch(U)}$ V. Es fließt der Strom $${deutsch(I * 1000)}$ mA. Wie groß ist der Widerstand?`,
      gegeben: [G("U", "Spannung", U, "V"), G("I", "Stromstärke", Math.round(I * 1000), "mA")],
      gesucht: ["R", "Widerstand", "Ω"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], [FALSCH("R = U·I", "Der Widerstand ist Spannung durch Stromstärke."), FALSCH("R = I/U", "Verwechselt: oben steht die Spannung.")]),
      antwort: "Der Widerstand beträgt {wert}.",
      zusammen: true,
      tipp: "Rechne den Strom zuerst in Ampere um. 1000 mA sind 1 A.",
    }, level, rng);
  }
  // Stufe 3 (Katalog): Wert aus einer Messtabelle und Mittelwert
  const R = pick(rng, [4, 5, 10, 20]);
  const Us = [2, 4, 6];
  const abw = Us.map(() => pick(rng, [-0.04, -0.02, 0, 0.02, 0.04]));
  const Is = Us.map((u, i) => Number(((u / R) * (1 + abw[i]!)).toPrecision(2)));
  const Rs = Us.map((u, i) => Math.round((u / Is[i]!) * 100) / 100);
  const mittel = Math.round(((Rs[0]! + Rs[1]! + Rs[2]!) / 3) * 100) / 100;
  const tabelle: Content = { t: "table", head: [["$U$ in $\\mathsf{V}$"], ["$I$ in $\\mathsf{A}$"]], rows: Us.map((u, i) => [[deutsch(u)], [deutsch(Is[i]!)]]), rowHeads: false } as Content;
  return {
    intro: [{ t: "text", parts: ["An einem Widerstand wurden drei Messungen gemacht."] }, tabelle],
    steps: [
      schritt("Berechne den Widerstand für jede Messung.", Us.map((_, i) => zahlFeld(Rs[i]!, "Ω", { label: `$R_{${i + 1}} =$`, relTolerance: 0.02, units: ["Ω", "kΩ"] })),
        "Teile bei jeder Messung die Spannung durch die Stromstärke.", Us.map((u, i) => `$R_{${i + 1}} = \\frac{${deutsch(u)}\\,\\mathsf{V}}{${deutsch(Is[i]!)}\\,\\mathsf{A}} \\approx ${deutsch(Rs[i]!, 3)}\\,\\Omega$`).join("\n")),
      schritt("Bilde den Mittelwert der drei Widerstände.", [zahlFeld(mittel, "Ω", { label: "$\\bar R =$", relTolerance: 0.02, units: ["Ω", "kΩ"] })],
        "Addiere die drei Werte und teile durch die Anzahl der Messungen.", `$\\bar R = \\frac{R_1 + R_2 + R_3}{3} \\approx ${deutsch(mittel, 3)}\\,\\Omega$`),
    ],
    context: `widerstand-definition 3 ${R} ${Is.join(",")}`,
  };
}

function widerstandUmstellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const R = pick(rng, [2, 4, 5, 10, 20]);
    const I = pick(rng, [0.5, 1, 1.5, 2]);
    return rechne({
      kontext: `widerstand-umstellen 1 ${R}${I}`,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ Ω wird von einem Strom von $${deutsch(I)}$ A durchflossen. Wie groß ist die Spannung?`,
      gegeben: [G("R", "Widerstand", R, "Ω"), G("I", "Stromstärke", I, "A")],
      gesucht: ["U", "Spannung", "V"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], [FALSCH("R = U·I", "Der Widerstand ist Spannung durch Stromstärke."), FALSCH("R = I/U", "Verwechselt: oben steht die Spannung.")], "R*I"),
      antwort: "Die Spannung beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
      tipp: "Stelle die Formel nach U um.",
    }, level, rng);
  }
  if (level === 2) {
    const R = pick(rng, [2, 4, 5, 10, 20]);
    const I = pick(rng, [0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
    return rechne({
      kontext: `widerstand-umstellen 2 ${R}${I}`,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ Ω wird von einem Strom von $${deutsch(I * 1000)}$ mA durchflossen. Wie groß ist die Spannung?`,
      gegeben: [G("R", "Widerstand", R, "Ω"), G("I", "Stromstärke", Math.round(I * 1000), "mA")],
      gesucht: ["U", "Spannung", "V"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], [FALSCH("R = U·I", "Der Widerstand ist Spannung durch Stromstärke."), FALSCH("R = I/U", "Verwechselt: oben steht die Spannung.")], "R*I"),
      antwort: "Die Spannung beträgt {wert}.",
      zusammen: true,
      tipp: "Rechne den Strom zuerst in Ampere um.",
    } as Rechnung, level, rng);
  }
  const R = pick(rng, [2, 4, 5, 10, 20]);
  const U = pick(rng, [3, 6, 9, 12]);
  const a = rechne({
    kontext: `widerstand-umstellen 3 ${R}${U}`,
    aufgabe: `Ein Widerstand von $${deutsch(R)}$ Ω liegt an einer Spannung von $${deutsch(U)}$ V. Wie groß ist der Strom?`,
    gegeben: [G("R", "Widerstand", R, "Ω"), G("U", "Spannung", U, "V")],
    gesucht: ["I", "Stromstärke", "A"],
    formel: F("R = U/I", "U/I", ["R", "U", "I"], [FALSCH("R = U·I", "Der Widerstand ist Spannung durch Stromstärke."), FALSCH("R = I/U", "Verwechselt: oben steht die Spannung.")], "U/R"),
    antwort: "Die Stromstärke beträgt {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Stelle die Formel nach I um.",
  }, 3, rng);
  return a;
}

function widerstandKennlinieLesen(level: Level, rng: Rng): Gen {
  const R = pick(rng, [2, 4, 5, 10, 20]);
  const Umax = pick(rng, [6, 12]);
  const Imax = Umax / R;
  const yStep = Number((Imax / 6).toPrecision(6));
  const yMax = Number((8 * yStep).toPrecision(6));
  const yLabelEvery = Number((2 * yStep).toPrecision(6));
  const xStep = Umax / 6;
  const xLabelEvery = Umax / 2;
  const koord = (extra: Record<string, unknown> = {}): Content => ({
    t: "coord", xMin: 0, xMax: Umax, xStep, xLabelEvery, yMin: 0, yMax, yStep, yLabelEvery,
    xLabel: "$U$ in $\\mathsf{V}$", yLabel: "$I$ in $\\mathsf{A}$", lines: [{ points: [[0, 0], [Umax, Imax]] }], ...extra,
  }) as Content;
  if (level === 1) {
    const U = pick(rng, [2, 3, 4, 5]);
    const I = Number(((U / R) * 1).toPrecision(4));
    return {
      intro: [{ t: "text", parts: ["Die Kennlinie eines Widerstands zeigt den Strom über der Spannung."] }, koord()],
      steps: [schritt(`Wie groß ist der Strom bei $${deutsch(U)}$ V?`, [wahl(rng, `${deutsch(I)} A`, [`${deutsch(Number((I * 2).toPrecision(4)))} A`, `${deutsch(Number((I / 2).toPrecision(4)))} A`].map((f) => FALSCH(f, "Der Strom ist proportional zur Spannung. Prüfe den Quotienten.")))], "Suche die Spannung auf der waagerechten Achse. Welcher Strom gehört an der Geraden dazu?", `Bei $${deutsch(U)}$ V fließen $${deutsch(I)}$ A.`)],
      context: `widerstand-kennlinie-lesen 1 ${R}${U}`,
    };
  }
  if (level === 2) {
    const U = pick(rng, [2, 3, 4, 5]);
    const I = Number(((U / R) * 1).toPrecision(4));
    return {
      intro: [{ t: "text", parts: ["Die Kennlinie eines Widerstands zeigt den Strom über der Spannung."] }, koord()],
      steps: [
        schritt(`Lies den Strom bei $${deutsch(U)}$ V ab.`, [zahlFeld(I, "A", { label: "$I =$", tolerance: 0.02 })], "Suche die Spannung auf der waagerechten Achse und lies den Strom an der Geraden ab.", `Bei $${deutsch(U)}$ V fließen $${deutsch(I)}$ A.`),
        schritt("Wie groß ist der Widerstand?", [zahlFeld(R, "Ω", { label: "$R =$" })], "Welche Spannung und welche Stromstärke gehören zu diesem Punkt? Wie berechnet man daraus den Widerstand?", `R = U : I = $${deutsch(U)}$ V : $${deutsch(I)}$ A = $${deutsch(R)}$ Ω.`),
      ],
      context: `widerstand-kennlinie-lesen 2 ${R}${U}`,
    };
  }
  const R2 = pick(rng, [2, 4, 5, 10, 20].filter((x) => x !== R));
  const Imax3 = Umax / Math.min(R, R2);
  const yStep3 = Number((Imax3 / 6).toPrecision(6));
  const koord2: Content = {
    t: "coord", xMin: 0, xMax: Umax, xStep, xLabelEvery, yMin: 0, yMax: Number((8 * yStep3).toPrecision(6)), yStep: yStep3, yLabelEvery: Number((2 * yStep3).toPrecision(6)),
    xLabel: "$U$ in $\\mathsf{V}$", yLabel: "$I$ in $\\mathsf{A}$", lines: [{ points: [[0, 0], [Umax, Umax / R]], label: "A" }, { points: [[0, 0], [Umax, Umax / R2]], label: "B", color: "accent" }],
  } as unknown as Content;
  const groesser = R > R2 ? "A" : "B", kleiner = groesser === "A" ? "B" : "A";
  return {
    intro: [{ t: "text", parts: ["Das Diagramm zeigt die Kennlinien von zwei Bauteilen A und B."] }, koord2],
    steps: [schritt("Welches Bauteil hat den größeren Widerstand?", [wahl(rng, `Bauteil ${groesser}`, [
      FALSCH(`Bauteil ${kleiner}`, "Vergleiche bei derselben Spannung: Durch welches Bauteil fließt weniger Strom?"),
      FALSCH("Beide gleich", "Die Kennlinien sind verschieden steil. Fließt bei gleicher Spannung derselbe Strom?"),
    ])], "Gehe bei einer Spannung senkrecht nach oben: Bei welchem Bauteil fließt weniger Strom?", `Bei gleicher Spannung fließt durch ${groesser} weniger Strom: Seine Kennlinie ist flacher, sein Widerstand größer (${deutsch(Math.max(R, R2))} Ω gegen ${deutsch(Math.min(R, R2))} Ω).`)],
    context: `widerstand-kennlinie-lesen 3 ${R}${R2}`,
  };
}

function widerstandKennlinieAufnehmen(level: Level, rng: Rng): Gen {
  const R = pick(rng, [2, 4, 5, 10, 20]);
  const a = messreihe({
    aufgabe: "Du misst den Strom durch einen Widerstand bei verschiedenen Spannungen.",
    stufe: level,
    x: { symbol: "U", name: "Spannung", einheit: "V" },
    y: { symbol: "I", name: "Stromstärke", einheit: "A" },
    xs: [1, 2, 3, 4, 5, 6],
    modell: "proportional",
    params: [1 / R],
    rauschen: 0.02,
    punkteSelbst: level === 3 ? 2 : 0,
    steigung: { einheit: "A/V", symbol: "k", units: ["A/V", "1/Ω", "V/A"] },
    ergebnis: { symbol: "R", name: "Widerstand", einheit: "Ω", aus: (m) => 1 / m, formel: "R = 1/k", relTolerance: 0.05 },
    deutung: {
      frage: "Was bedeutet die Steigung der Geraden?",
      richtig: "Die Steigung ist der Kehrwert des Widerstands.",
      falsch: [FALSCH("Die Steigung ist der Widerstand ¤R¤.", "Der Widerstand ist der Kehrwert der Steigung."), FALSCH("Die Steigung ist die Spannung ¤U¤.", "Die Spannung steht auf der waagerechten Achse.")],
    },
  }, rng);
  return { intro: a.intro, steps: a.steps, context: `widerstand-kennlinie-aufnehmen ${level}` };
}

/** widerstand-ohm-gueltig (Katalog): Stufe 1 Ursprungsgerade ja oder nein, Stufe 2 Bauteil aus der Kennlinie bestimmen, Stufe 3 Temperatur der Lampe und R = U : I */
const KENNLINIEN = {
  draht: { name: "Konstantandraht", xMax: 6, yMax: 0.8, yStep: 0.1, pts: [[0, 0], [6, 0.6]] as [number, number][] },
  lampe: { name: "Glühlampe", xMax: 6, yMax: 0.6, yStep: 0.1, pts: [[0, 0], [1, 0.15], [2, 0.25], [3, 0.32], [4, 0.38], [5, 0.43], [6, 0.47]] as [number, number][] },
  led: { name: "Leuchtdiode (LED)", xMax: 3, yMax: 0.04, yStep: 0.005, pts: [[0, 0], [1.6, 0], [1.8, 0.002], [2, 0.01], [2.1, 0.02], [2.2, 0.035]] as [number, number][] },
};
const kennBild = (k: (typeof KENNLINIEN)[keyof typeof KENNLINIEN], name?: string): Content => ({
  t: "coord", xMin: 0, xMax: k.xMax, xStep: k.xMax / 6, xLabelEvery: k.xMax / 3, yMin: 0, yMax: k.yMax, yStep: k.yStep, yLabelEvery: k.yStep * 2,
  xLabel: "$U$ in $\\mathsf{V}$", yLabel: "$I$ in $\\mathsf{A}$", lines: [{ points: k.pts, ...(name ? { label: name } : {}) }],
}) as unknown as Content;
const OHM_TEMPERATUR: Frage[] = [
  { frage: "Warum ist die Kennlinie einer Glühlampe keine Ursprungsgerade?", richtig: "Der Draht wird heiß, sein Widerstand steigt.", falsch: [FALSCH("Die Lampe hat keinen Widerstand.", "Durch die Lampe fließt ein begrenzter Strom. Was ändert sich mit der Spannung am Draht?"), FALSCH("Die Spannung ist zu klein.", "Auch bei großen Spannungen bleibt die Kennlinie gekrümmt. Was ändert sich am Draht?")], hint: "Was geschieht mit dem Glühdraht, wenn die Spannung steigt?", erklaerung: "Mit der Spannung wird der Draht heißer. Die Atome schwingen stärker, der Widerstand steigt." },
  { frage: "Darf man bei einer Glühlampe R = U : I berechnen?", richtig: "Ja, für jeden einzelnen Messpunkt.", falsch: [FALSCH("Nein, nur bei ohmschen Bauteilen.", "R = U : I ist die Definition des Widerstands. Gilt sie für einen einzelnen Messpunkt?"), FALSCH("Ja, und der Wert gilt immer.", "Der Widerstand der Lampe ändert sich mit der Temperatur. Gilt ein Wert dann für alle Spannungen?")], hint: "Ist R = U : I eine Definition oder ein Gesetz, das nur manchmal gilt?", erklaerung: "R = U : I definiert den Widerstand. Bei der Lampe gilt der Wert aber nur für diesen einen Messpunkt." },
  { frage: "Was ist der Unterschied zwischen R = U : I und dem ohmschen Gesetz?", richtig: "Das ohmsche Gesetz sagt: R bleibt konstant.", falsch: [FALSCH("Es gibt keinen Unterschied.", "R = U : I kann man immer bilden. Was behauptet das ohmsche Gesetz zusätzlich?"), FALSCH("R = U : I gilt nur bei ohmschen Bauteilen.", "Den Quotienten kann man bei jedem Messpunkt bilden. Was behauptet das ohmsche Gesetz zusätzlich?")], hint: "Was behauptet das ohmsche Gesetz über den Widerstand bei verschiedenen Spannungen?", erklaerung: "R = U : I definiert den Widerstand. Das ohmsche Gesetz sagt: Bei manchen Bauteilen ist dieser Wert konstant." },
  { frage: "Warum nimmt man für Versuche zum ohmschen Gesetz Konstantandraht?", richtig: "Sein Widerstand ändert sich bei Erwärmung kaum.", falsch: [FALSCH("Er leitet überhaupt nicht.", "Durch den Draht fließt Strom. Was ist an Konstantan besonders?"), FALSCH("Er wird besonders heiß.", "Wird ein Draht heiß, ändert sich meist sein Widerstand. Was ist an Konstantan besonders?")], hint: "Was ändert bei Metallen den Widerstand, und wie verhält sich Konstantan dabei?", erklaerung: "Der Widerstand von Konstantan hängt kaum von der Temperatur ab. Deshalb bleibt R konstant." },
  { frage: "Eine Glühlampe hat bei 2 V den Widerstand 8 Ω, bei 6 V 13 Ω. Was folgt daraus?", richtig: "Sie gehorcht nicht dem ohmschen Gesetz.", falsch: [FALSCH("Sie gehorcht dem ohmschen Gesetz.", "Das ohmsche Gesetz verlangt einen konstanten Widerstand. Ist er hier konstant?"), FALSCH("Die Messung ist sicher falsch.", "Bei Glühlampen ist das zu erwarten. Was ändert sich am Draht?")], hint: "Bleibt der Widerstand gleich, wenn die Spannung steigt?", erklaerung: "Der Widerstand steigt mit der Spannung, weil der Draht heißer wird. Das ohmsche Gesetz gilt hier nicht." },
  { frage: "Ein Metalldraht wird mit einer Flamme stark erwärmt. Was geschieht mit seinem Widerstand?", richtig: "Er wird größer.", falsch: [FALSCH("Er wird kleiner.", "Im heißen Draht schwingen die Atome stärker. Werden die Elektronen dann mehr oder weniger behindert?"), FALSCH("Er bleibt gleich.", "Im heißen Draht schwingen die Atome stärker. Ändert das etwas für die Elektronen?")], hint: "Was machen die Atome im heißen Draht? Was bedeutet das für die Elektronen?", erklaerung: "Die Atome schwingen stärker, die Elektronen stoßen öfter an: Der Widerstand wird größer." },
  { frage: "Bei 2 V fließen 0,4 A, bei 6 V fließen 1,2 A. Gehorcht das Bauteil dem ohmschen Gesetz?", richtig: "Ja, R ist beide Male 5 Ω.", falsch: [FALSCH("Nein, der Strom hat sich geändert.", "Dass sich der Strom ändert, ist normal. Was gilt für den Quotienten U : I?"), FALSCH("Nein, R ist verschieden.", "Rechne beide Male U : I. Sind die Werte verschieden?")], hint: "Berechne U : I für beide Messungen.", erklaerung: "2 V : 0,4 A = 5 Ω und 6 V : 1,2 A = 5 Ω. Der Widerstand ist konstant." },
  { frage: "Bei 2 V fließen 0,1 A, bei 4 V fließen 0,5 A. Gehorcht das Bauteil dem ohmschen Gesetz?", richtig: "Nein, R ändert sich.", falsch: [FALSCH("Ja, mehr Spannung, mehr Strom.", "Das gilt fast immer. Ist der Quotient U : I konstant?"), FALSCH("Ja, R ist beide Male gleich.", "Rechne beide Male U : I. Sind die Werte gleich?")], hint: "Berechne U : I für beide Messungen.", erklaerung: "2 V : 0,1 A = 20 Ω, aber 4 V : 0,5 A = 8 Ω. Der Widerstand ist nicht konstant." },
];

function widerstandOhmGueltig(level: Level, rng: Rng): Gen {
  // Varianten: Faktor für die Stromachse, damit nicht immer dasselbe Bild erscheint
  const variante = (art: keyof typeof KENNLINIEN, k: number) => {
    const b = KENNLINIEN[art];
    return { ...b, yMax: Number((b.yMax * k).toPrecision(6)), yStep: Number((b.yStep * k).toPrecision(6)), pts: b.pts.map(([x, y]) => [x, Number((y * k).toPrecision(6))] as [number, number]) };
  };
  const faktoren = [0.5, 1, 2, 4];
  if (level === 1) {
    const nicht = pick(rng, ["lampe", "led"] as const);
    const kA = pick(rng, faktoren), kB = pick(rng, faktoren);
    const drahtIstA = rng() < 0.5;
    const bildA = kennBild(drahtIstA ? variante("draht", kA) : variante(nicht, kA), "A"), bildB = kennBild(drahtIstA ? variante(nicht, kB) : variante("draht", kB), "B");
    const richtig = drahtIstA ? "Bauteil A" : "Bauteil B", falsch = drahtIstA ? "Bauteil B" : "Bauteil A";
    return {
      intro: [{ t: "text", parts: ["Die Diagramme zeigen die Kennlinien von zwei Bauteilen A und B."] }, bildA, bildB],
      steps: [schritt("Bei welchem Bauteil gilt das ohmsche Gesetz?", [wahl(rng, richtig, [FALSCH(falsch, "Schau genau hin: Ist diese Kennlinie überall gerade, und geht sie gleichmäßig vom Nullpunkt aus?"), FALSCH("Bei beiden", "Vergleiche die Formen: Sind beide Kennlinien Ursprungsgeraden?")])],
        "Beim ohmschen Gesetz sind U und I proportional. Welche Kennlinie ist dann eine Ursprungsgerade?", `Die Kennlinie von ${richtig} ist eine Ursprungsgerade: U und I sind proportional. Die andere ist gekrümmt.`)],
      context: `widerstand-ohm-gueltig 1 ${nicht} ${kA} ${kB} ${drahtIstA}`,
    };
  }
  if (level === 2) {
    const namen = ["Konstantandraht", "Glühlampe", "Leuchtdiode (LED)"];
    const gruende: Record<string, string> = {
      "Konstantandraht": "Ein Konstantandraht hat eine gerade Kennlinie durch den Nullpunkt. Ist die Kennlinie hier so?",
      "Glühlampe": "Bei einer Glühlampe steigt der Strom erst schnell, dann immer langsamer. Ist das hier so?",
      "Leuchtdiode (LED)": "Bei einer LED fließt erst ab einer bestimmten Spannung ein Strom. Ist das hier so?",
    };
    const zwei = sample(rng, ["draht", "lampe", "led"] as const, 2);
    return {
      intro: [{ t: "text", parts: ["Bestimme zu jeder Kennlinie das Bauteil."] }],
      steps: zwei.map((art, i) => {
        const richtig = KENNLINIEN[art].name;
        return schritt(`Welches Bauteil gehört zu Kennlinie ${i + 1}?`, [kennBild(variante(art, pick(rng, faktoren))), wahl(rng, richtig, namen.filter((n) => n !== richtig).map((n) => FALSCH(n, gruende[n]!)))],
          "Ist die Kennlinie gerade? Wird sie flacher? Fließt erst ab einer bestimmten Spannung ein Strom?",
          art === "draht" ? "Gerade durch den Nullpunkt: konstanter Widerstand, ein Konstantandraht." : art === "lampe" ? "Die Kennlinie wird flacher: Der Widerstand steigt, weil der Draht heißer wird. Das ist eine Glühlampe." : "Erst ab etwa 1,8 V fließt ein Strom, dann steigt er steil: Das ist eine LED.");
      }),
      context: `widerstand-ohm-gueltig 2 ${zwei.join(",")}`,
    };
  }
  return poolAufgabe(OHM_TEMPERATUR, rng, `widerstand-ohm-gueltig 3`);
}

function widerstandOhmRechnen(level: Level, rng: Rng): Gen {
  const U = pick(rng, [3, 6, 9, 12]);
  const R = pick(rng, [2, 4, 5, 10, 20]);
  if (level === 1) {
    return rechne({
      kontext: `widerstand-ohm-rechnen 1 ${U}${R}`,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ Ω liegt an einer Spannung von $${deutsch(U)}$ V. Wie groß ist der Strom?`,
      gegeben: [G("U", "Spannung", U, "V"), G("R", "Widerstand", R, "Ω")],
      gesucht: ["I", "Stromstärke", "A"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], [FALSCH("R = U·I", "Der Widerstand ist Spannung durch Stromstärke."), FALSCH("R = I/U", "Verwechselt: oben steht die Spannung.")], "U/R"),
      antwort: "Die Stromstärke beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
      tipp: "Stelle die Formel nach I um.",
    }, 1, rng);
  }
  if (level === 2) {
    const a = rechne({
      kontext: `widerstand-ohm-rechnen 2a ${U}${R}`,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ Ω liegt an einer Spannung von $${deutsch(U)}$ V. Wie groß ist der Strom?`,
      gegeben: [G("U", "Spannung", U, "V"), G("R", "Widerstand", R, "Ω")],
      gesucht: ["I", "Stromstärke", "A"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], [FALSCH("R = U·I", "Der Widerstand ist Spannung durch Stromstärke."), FALSCH("R = I/U", "Verwechselt: oben steht die Spannung.")], "U/R"),
      antwort: "Die Stromstärke beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
      tipp: "Stelle die Formel nach I um.",
    }, 2, rng);
    const b = frage([
      { frage: "Derselbe Widerstand liegt jetzt an einer doppelt so großen Spannung. Wie groß ist der Strom?", richtig: "Der Strom ist doppelt so groß.", falsch: [FALSCH("Der Strom bleibt gleich.", "Bei doppelter Spannung und gleichem Widerstand ist der Strom doppelt so groß."), FALSCH("Der Strom ist halb so groß.", "Bei doppelter Spannung wird der Strom größer, nicht kleiner.")], hint: "Der Widerstand bleibt gleich. Was passiert mit dem Strom, wenn die Spannung doppelt so groß ist?", erklaerung: "Der Strom ist doppelt so groß." },
    ], rng);
    return { intro: a.intro, steps: [...a.steps, ...b.steps], context: `widerstand-ohm-rechnen 2 ${U}${R}` };
  }
  // Stufe 3 (Katalog): Messreihe prüfen; ohmsches Bauteil, ein Wert fehlt
  const U3 = U * 2;
  const tabelle: Content = { t: "table", head: [["$U$ in $\\mathsf{V}$"], ["$I$ in $\\mathsf{A}$"]], rows: [[[deutsch(U)], [deutsch(U / R)]], [[deutsch(U3)], ["?"]]], rowHeads: false } as Content;
  return {
    intro: [{ t: "text", parts: ["Ein Konstantandraht gehorcht dem ohmschen Gesetz. Ein Messwert fehlt in der Tabelle."] }, tabelle],
    steps: [
      schritt("Wie groß ist der Widerstand des Drahtes?", [zahlFeld(R, "Ω", { label: "$R =$", relTolerance: 0.01, units: ["Ω", "kΩ"], fehler: [{ wert: (U / R) / U, frage: "Du hast Stromstärke durch Spannung gerechnet. Der Widerstand ist Spannung durch Stromstärke.", tag: "Kehrwert" }] })],
        "Nutze die vollständige Zeile: Spannung durch Stromstärke.", `$R = \\frac{${deutsch(U)}\\,\\mathsf{V}}{${deutsch(U / R)}\\,\\mathsf{A}} = ${deutsch(R)}\\,\\Omega$`),
      schritt(`Welche Stromstärke fließt bei $${deutsch(U3)}$ V?`, [zahlFeld(U3 / R, "A", { label: "$I =$", relTolerance: 0.01, units: ["A", "mA"], fehler: [{ wert: U / R, frage: "Das ist der Strom bei der kleineren Spannung. Der Widerstand bleibt gleich, die Spannung ist größer.", tag: "Strom unverändert" }] })],
        "Der Widerstand bleibt gleich. Wievielmal so groß ist die Spannung jetzt?", `Der Widerstand bleibt ${deutsch(R)} Ω:\n$I = \\frac{${deutsch(U3)}\\,\\mathsf{V}}{${deutsch(R)}\\,\\Omega} = ${deutsch(U3 / R)}\\,\\mathsf{A}$`),
    ],
    context: `widerstand-ohm-rechnen 3 ${U}${R}`,
  };
}

// ---------------------------------------------------------------------------
// 5.3 Parallel- und Reihenschaltung, Knoten- und Maschenregel

function schaltReiheParallel(level: Level, rng: Rng): Gen {
  const bauteilPaare: { t1: Teil; t2: Teil; t3?: Teil; bez: string }[] = [
    { t1: lampe("L_1"), t2: lampe("L_2"), bez: "Zwei Lampen (L_1 und L_2)" },
    { t1: lampe("A"), t2: lampe("B"), bez: "Zwei Lampen (A und B)" },
    { t1: lampe("L"), t2: lampe("G"), bez: "Zwei Glühlampen (L und G)" },
    { t1: { art: "widerstand", name: "R_1" } as Teil, t2: { art: "widerstand", name: "R_2" } as Teil, bez: "Zwei Widerstände (R_1 und R_2)" },
    { t1: { art: "widerstand", name: "R_A" } as Teil, t2: { art: "widerstand", name: "R_B" } as Teil, bez: "Zwei Widerstände (R_A und R_B)" },
    { t1: lampe("L"), t2: { art: "widerstand", name: "R" } as Teil, bez: "Eine Lampe L und ein Widerstand R" },
    { t1: { art: "widerstand", name: "R" } as Teil, t2: lampe("L"), bez: "Ein Widerstand R und eine Lampe L" },
    { t1: lampe("L"), t2: { art: "motor", name: "M" } as Teil, bez: "Eine Lampe L und ein Motor M" },
    { t1: { art: "widerstand", name: "R" } as Teil, t2: { art: "motor", name: "M" } as Teil, bez: "Ein Widerstand R und ein Motor M" },
    { t1: lampe("L_1"), t2: lampe("L_2"), t3: lampe("L_3"), bez: "Drei Lampen (L_1, L_2 und L_3)" },
    { t1: { art: "widerstand", name: "R_1" } as Teil, t2: { art: "widerstand", name: "R_2" } as Teil, t3: { art: "widerstand", name: "R_3" } as Teil, bez: "Drei Widerstände (R_1, R_2 und R_3)" },
    { t1: lampe("L_1"), t2: lampe("L_2"), t3: { art: "widerstand", name: "R" } as Teil, bez: "Zwei Lampen und ein Widerstand" },
  ];
  if (level === 1) {
    const p = pick(rng, bauteilPaare);
    const teile = p.t3 ? [p.t1, p.t2, p.t3] : [p.t1, p.t2];
    const reihe = reiheAufbau(teile);
    const parallel = p.t3 ? parallelAufbau([[p.t1], [p.t2], [p.t3]], p.t1) : parallelAufbau([[p.t1], [p.t2]], p.t1);
    const sucheReihe = rng() < 0.5;
    return {
      intro: [{ t: "text", parts: [`${p.bez} sollen an einer Quelle betrieben werden.`, sucheReihe ? "Welche Schaltung ist eine Reihenschaltung?" : "Welche Schaltung ist eine Parallelschaltung?"] }],
      steps: [schritt(sucheReihe ? "Wähle die Reihenschaltung." : "Wähle die Parallelschaltung.", [kartenWahl(rng, [
        { karte: plan(sucheReihe ? reihe : parallel), ok: true },
        { karte: plan(sucheReihe ? parallel : reihe), ok: false, grund: sucheReihe ? "Hier gibt es Verzweigungen. Das ist eine Parallelschaltung." : "Hier gibt es nur einen einzigen Stromweg. Das ist eine Reihenschaltung." },
      ])], sucheReihe ? "Bei einer Reihenschaltung gibt es nur einen einzigen Weg für den Strom." : "Bei einer Parallelschaltung teilt sich der Strom auf verschiedene Zweige auf.", sucheReihe ? "Die Reihenschaltung hat einen einzigen Stromweg ohne Verzweigung." : "Die Parallelschaltung hat eigene Zweige für die Bauteile.")],
      context: `schalt-reihe-parallel 1 ${p.bez} ${sucheReihe}`,
    };
  }
  if (level === 2) {
    const circuits = [
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2"), lampe("L_3")]], lampe("L_1")), name: "L_1 parallel zu L_2 und L_3", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("L_1"), lampe("L_2")], [lampe("L_3")]], lampe("L_1")), name: "L_1 und L_2 in Reihe, parallel zu L_3", typ: "gemischt" },
      { aufbau: parallelAufbau([[{ art: "widerstand", name: "R_1" } as Teil], [{ art: "widerstand", name: "R_2" } as Teil, { art: "widerstand", name: "R_3" } as Teil]], { art: "widerstand", name: "R_1" } as Teil), name: "R_1 parallel zu R_2 und R_3", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("L")], [{ art: "widerstand", name: "R_1" } as Teil, { art: "widerstand", name: "R_2" } as Teil]], lampe("L")), name: "L parallel zu R_1 und R_2", typ: "gemischt" },
      { aufbau: parallelAufbau([[{ art: "widerstand", name: "R" } as Teil], [lampe("L_1"), lampe("L_2")]], { art: "widerstand", name: "R" } as Teil), name: "R parallel zu L_1 und L_2", typ: "gemischt" },
      { aufbau: parallelAufbau([[{ art: "motor", name: "M" } as Teil], [lampe("L_1"), lampe("L_2")]], { art: "motor", name: "M" } as Teil), name: "M parallel zu L_1 und L_2", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("L_1"), { art: "widerstand", name: "R" } as Teil], [lampe("L_2")]], lampe("L_1")), name: "L_1 und R in Reihe, L_2 parallel", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]], lampe("L_1")), name: "Drei Lampen parallel", typ: "parallel" },
      { aufbau: parallelAufbau([[{ art: "widerstand", name: "R_1" } as Teil], [{ art: "widerstand", name: "R_2" } as Teil], [{ art: "widerstand", name: "R_3" } as Teil]], { art: "widerstand", name: "R_1" } as Teil), name: "Drei Widerstände parallel", typ: "parallel" },
      { aufbau: reiheAufbau([lampe("L_1"), lampe("L_2"), lampe("L_3")]), name: "Drei Lampen in Reihe", typ: "reihe" },
      { aufbau: reiheAufbau([{ art: "widerstand", name: "R_1" } as Teil, { art: "widerstand", name: "R_2" } as Teil, { art: "widerstand", name: "R_3" } as Teil]), name: "Drei Widerstände in Reihe", typ: "reihe" },
      { aufbau: reiheAufbau([lampe("L_1"), { art: "widerstand", name: "R" } as Teil, lampe("L_2")]), name: "Lampe, Widerstand, Lampe in Reihe", typ: "reihe" },
      { aufbau: parallelAufbau([[lampe("A")], [lampe("B"), lampe("C")]], lampe("A")), name: "A parallel zu B und C", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("A"), lampe("B")], [{ art: "widerstand", name: "R" } as Teil]], lampe("A")), name: "A und B in Reihe, R parallel", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")], [{ art: "widerstand", name: "R" } as Teil]], lampe("L_1")), name: "L_1, L_2 und R alle parallel", typ: "parallel" },
      { aufbau: parallelAufbau([[lampe("L")], [{ art: "motor", name: "M" } as Teil]], lampe("L")), name: "L und M parallel", typ: "parallel" },
      { aufbau: reiheAufbau([lampe("L"), { art: "motor", name: "M" } as Teil]), name: "L und M in Reihe", typ: "reihe" },
      { aufbau: parallelAufbau([[lampe("L_1"), lampe("L_2")], [{ art: "motor", name: "M" } as Teil]], lampe("L_1")), name: "L_1 und L_2 in Reihe, M parallel", typ: "gemischt" },
      { aufbau: parallelAufbau([[{ art: "widerstand", name: "R_1" } as Teil, { art: "widerstand", name: "R_2" } as Teil], [{ art: "widerstand", name: "R_3" } as Teil]], { art: "widerstand", name: "R_1" } as Teil), name: "R_1 und R_2 in Reihe, R_3 parallel", typ: "gemischt" },
      { aufbau: reiheAufbau([lampe("A"), lampe("B")]), name: "A und B in Reihe", typ: "reihe" },
      { aufbau: parallelAufbau([[lampe("A")], [lampe("B")]], lampe("A")), name: "A und B parallel", typ: "parallel" },
    ];
    const c = pick(rng, circuits);
    const richtig = c.typ === "gemischt"
      ? "Eine gemischte Schaltung aus Reihen- und Parallelschaltung."
      : c.typ === "parallel"
        ? "Eine reine Parallelschaltung."
        : "Eine reine Reihenschaltung.";
    const falsche = c.typ === "gemischt"
      ? [FALSCH("Eine reine Reihenschaltung.", "Es gibt Verzweigungen, also keine reine Reihenschaltung."), FALSCH("Eine reine Parallelschaltung.", "Zwei Bauteile liegen hintereinander im selben Zweig.")]
      : c.typ === "parallel"
        ? [FALSCH("Eine reine Reihenschaltung.", "Alle Bauteile liegen in eigenen Zweigen."), FALSCH("Eine gemischte Schaltung.", "In keinem Zweig liegen Bauteile hintereinander in Reihe.")]
        : [FALSCH("Eine reine Parallelschaltung.", "Es gibt keine Verzweigung."), FALSCH("Eine gemischte Schaltung.", "Alle Bauteile liegen in einem einzigen ungeteilten Stromweg.")];
    return {
      intro: [{ t: "text", parts: ["Betrachte den folgenden Schaltplan:", "Wie heißt diese Schaltung?"] }, plan(c.aufbau)],
      steps: [schritt("Wähle die passende Bezeichnung.", [wahl(rng, richtig, falsche)], "Gibt es Verzweigungen und liegen Bauteile im selben Zweig hintereinander?", `Richtig: ${richtig}`)],
      context: `schalt-reihe-parallel 2 ${c.name}`,
    };
  }
  const szenarien = [
    { text: "Drei Deckenlampen in einem Zimmer sollen unabhängig voneinander ein- und ausgeschaltet werden können.", n: 3, parallel: true },
    { text: "Drei Lampen einer einfachen Lichterkette sollen alle gleichzeitig ausgehen, wenn eine Lampe herausgeschraubt wird.", n: 3, parallel: false },
    { text: "Zwei Scheinwerfer an einem Auto müssen weiterleuchten, falls einer der beiden ausfällt.", n: 2, parallel: true },
    { text: "Zwei Kontrollleuchten sollen zwingend hintereinander im selben Strompfad liegen.", n: 2, parallel: false },
    { text: "Drei Steckdosen in einer Küche sollen jeweils die volle Netzspannung liefern.", n: 3, parallel: true },
    { text: "Eine Lampe und ein Ventilator im Badezimmer sollen unabhängig voneinander laufen können.", n: 2, parallel: true },
    { text: "Zwei Computer-Monitore sollen getrennt voneinander mit Strom versorgt werden.", n: 2, parallel: true },
    { text: "Vier Warnblinker an einem Anhänger sollen parallel versorgt werden.", n: 3, parallel: true },
    { text: "Zwei Experimentier-Lampen sollen in Reihe an einer Batterie betrieben werden.", n: 2, parallel: false },
    { text: "Zwei Leselampen am Bett sollen jeweils einen eigenen Schalter haben und die volle Spannung erhalten.", n: 2, parallel: true },
    { text: "Drei Labor-Messgeräte sollen parallel an dasselbe Netzgerät angeschlossen werden.", n: 3, parallel: true },
    { text: "Zwei Batteriezellen in einer Fernbedienung sollen hintereinander liegen, um ihre Spannung zu addieren.", n: 2, parallel: false },
    { text: "Zwei Blinklichter an einer Schranke sollen unabhängig leuchten können.", n: 2, parallel: true },
    { text: "Drei Signallampen an einer Maschine sollen in Reihe geschaltet werden.", n: 3, parallel: false },
    { text: "Zwei Lampen in Reihe an 24 V teilen sich die Spannung.", n: 2, parallel: false },
    { text: "Drei Wandleuchten im Flur sollen parallel geschaltet werden.", n: 3, parallel: true },
    { text: "Zwei Lämpchen in einer Fahrrad-Rückleuchte liegen in Reihe.", n: 2, parallel: false },
    { text: "Zwei USB-Ladebuchsen im Auto sollen unabhängig voneinander 5 V bereitstellen.", n: 2, parallel: true },
  ];
  const s = pick(rng, szenarien);
  const pPlan = s.n === 3
    ? parallelAufbau([[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]], lampe("L_1"))
    : parallelAufbau([[lampe("L_1")], [lampe("L_2")]], lampe("L_1"));
  const rPlan = s.n === 3
    ? reiheAufbau([lampe("L_1"), lampe("L_2"), lampe("L_3")])
    : reiheAufbau([lampe("L_1"), lampe("L_2")]);
  return {
    intro: [{ t: "text", parts: [s.text, "Welche Schaltung passt zu dieser Anforderung?"] }],
    steps: [schritt("Wähle die passende Schaltung.", [kartenWahl(rng, [
      { karte: plan(s.parallel ? pPlan : rPlan), ok: true },
      { karte: plan(s.parallel ? rPlan : pPlan), ok: false, grund: s.parallel ? "In Reihe fällt alles aus, wenn ein Bauteil defekt ist." : "Hier liegen die Bauteile parallel, nicht hintereinander in Reihe." },
    ])], "Sollen die Bauteile unabhängig voneinander arbeiten, oder sollen sie einen gemeinsamen Weg haben?", s.parallel ? "Bei einer Parallelschaltung hat jedes Bauteil einen eigenen Zweig." : "Bei einer Reihenschaltung gibt es nur einen einzigen Stromweg.")],
    context: `schalt-reihe-parallel 3 ${s.text.slice(0, 20)}`,
  };
}

function schaltKnoten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const I1 = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]);
    const I2 = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]);
    return rechne({
      kontext: `schalt-knoten 1 ${I1}${I2}`,
      aufgabe: `An einem Knoten fließen $${deutsch(I1)}$ A und $${deutsch(I2)}$ A hinein. Wie groß ist der Strom, der herausfließt?`,
      gegeben: [G("I_1", "Strom hinein", I1, "A"), G("I_2", "Strom hinein", I2, "A")],
      gesucht: ["I_0", "Strom heraus", "A"],
      formel: F("I_0 = I_1 + I_2", "I_1 + I_2", ["I_0", "I_1", "I_2"], [FALSCH("I_0 = I_1 − I_2", "Am Knoten werden die hineinfließenden Ströme addiert."), FALSCH("I_0 = I_1 · I_2", "Ströme werden nicht multipliziert.")]),
      antwort: "Der Strom beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
      tipp: "Die Knotenregel: Summe hinein gleich Summe heraus.",
    }, level, rng);
  }
  if (level === 2) {
    const I0 = pick(rng, [0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2.0]);
    const I1 = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5]);
    const gesucht = rng() < 0.5;
    return rechne({
      kontext: `schalt-knoten 2 ${I0}${I1}${gesucht}`,
      aufgabe: gesucht
        ? `An einem Knoten fließen $${deutsch(I0)}$ A hinein und $${deutsch(I1)}$ A in einen Zweig hinaus. Wie groß ist der Strom im anderen Zweig?`
        : `An einem Knoten fließen $${deutsch(I1)}$ A hinein und $${deutsch(I0)}$ A hinaus. Wie groß ist der andere hineinfließende Strom?`,
      gegeben: gesucht ? [G("I_0", "Strom hinein", I0, "A"), G("I_1", "Strom in einen Zweig", I1, "A")] : [G("I_1", "Strom hinein", I1, "A"), G("I_0", "Strom heraus", I0, "A")],
      gesucht: gesucht ? ["I_2", "Strom im anderen Zweig", "A"] : ["I_2", "anderer Strom hinein", "A"],
      formel: gesucht
        ? F("I_0 = I_1 + I_2", "I_1 + I_2", ["I_0", "I_1", "I_2"], [FALSCH("I_0 = I_1 − I_2", "Am Knoten werden die hineinfließenden Ströme addiert."), FALSCH("I_0 = I_1 · I_2", "Ströme werden nicht multipliziert.")], "I_0 - I_1")
        : F("I_0 = I_1 + I_2", "I_1 + I_2", ["I_0", "I_1", "I_2"], [FALSCH("I_0 = I_1 − I_2", "Am Knoten werden die hineinfließenden Ströme addiert."), FALSCH("I_0 = I_1 · I_2", "Ströme werden nicht multipliziert.")], "I_0 - I_1"),
      antwort: "Der Strom beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
      tipp: "Die Knotenregel: Summe hinein gleich Summe heraus.",
    }, level, rng);
  }
  const U0 = pick(rng, [6, 8, 9, 10, 12, 15, 24]);
  const U1 = pick(rng, [1, 2, 3, 4]);
  const U2 = pick(rng, [1, 2, 3, 4]);
  return rechne({
    kontext: `schalt-knoten 3 ${U0}${U1}${U2}`,
    aufgabe: `In einer Masche mit drei Verbrauchern beträgt die Quellenspannung $${deutsch(U0)}$ V. An zwei Verbrauchern liegen $${deutsch(U1)}$ V und $${deutsch(U2)}$ V. Wie groß ist die Spannung am dritten Verbraucher?`,
    gegeben: [G("U_0", "Quellenspannung", U0, "V"), G("U_1", "Spannung am ersten Verbraucher", U1, "V"), G("U_2", "Spannung am zweiten Verbraucher", U2, "V")],
    gesucht: ["U_3", "Spannung am dritten Verbraucher", "V"],
    formel: F("U_0 = U_1 + U_2 + U_3", "U_1 + U_2 + U_3", ["U_0", "U_1", "U_2", "U_3"], [FALSCH("U_0 = U_1 + U_2 − U_3", "Die Teilspannungen werden addiert."), FALSCH("U_0 = U_1 · U_2 · U_3", "Spannungen werden nicht multipliziert.")], "U_0 - U_1 - U_2"),
    antwort: "Die Spannung beträgt {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Die Maschenregel: Quellenspannung gleich Summe der Teilspannungen.",
  } as Rechnung, level, rng);
}

/** schalt-knoten-modell (Katalog): Stufe 1 Begründung wählen, Stufe 2 Lücken im Begründungstext, Stufe 3 vollständige Begründung wählen */
const KNOTEN_WAHL: Frage[] = [
  { frage: "Warum gilt an einem Knoten: Summe hinein gleich Summe heraus?", richtig: "Elektronen entstehen und verschwinden nicht.", falsch: [FALSCH("Im Knoten werden Elektronen aufgebraucht.", "Würden Elektronen aufgebraucht, käme weniger heraus. Was misst man aber?"), FALSCH("Im Knoten entstehen neue Elektronen.", "Dann käme mehr heraus als hinein. Was misst man aber?")], hint: "Können am Knoten Elektronen verschwinden oder dazukommen?", erklaerung: "Elektronen entstehen und verschwinden nicht. Was in den Knoten hineinfließt, fließt auch wieder heraus." },
  { frage: "Warum ist die Stromstärke in der Hauptleitung größer als in einem Zweig?", richtig: "Die Elektronen verteilen sich auf die Zweige.", falsch: [FALSCH("In der Hauptleitung entstehen Elektronen.", "Elektronen entstehen nicht. Was geschieht mit ihnen am Knoten?"), FALSCH("In den Zweigen werden Elektronen aufgebraucht.", "Elektronen werden nicht aufgebraucht. Was geschieht mit ihnen am Knoten?")], hint: "Was geschieht mit den Elektronen der Hauptleitung am Knoten?", erklaerung: "Am Knoten teilen sich die Elektronen auf die Zweige auf. Jeder Zweig führt nur einen Teil des Stroms." },
  { frage: "Warum fließt in einem unverzweigten Stromkreis überall derselbe Strom?", richtig: "Alle Elektronen müssen denselben Weg nehmen.", falsch: [FALSCH("Die Lampe hält einige Elektronen fest.", "Dann wäre der Strom hinter der Lampe kleiner. Was misst man aber?"), FALSCH("Die Batterie gibt immer neue Elektronen ab.", "Elektronen entstehen nicht neu. Warum ist der Strom überall gleich?")], hint: "Gibt es im unverzweigten Kreis eine Stelle, an der Elektronen abbiegen oder verschwinden können?", erklaerung: "Ohne Verzweigung gibt es nur einen Weg. Kein Elektron verschwindet, also ist der Strom überall gleich." },
  { frage: "Ein Kind sagt: „Hinter der Lampe fließt weniger Strom, weil sie Strom aufbraucht.“ Was ist richtig?", richtig: "Der Strom ist vor und hinter der Lampe gleich.", falsch: [FALSCH("Hinter der Lampe fließt weniger Strom.", "Verschwinden in der Lampe Elektronen? Was geben sie dort ab?"), FALSCH("Hinter der Lampe fließt mehr Strom.", "Entstehen in der Lampe Elektronen? Was geben sie dort ab?")], hint: "Verschwinden in der Lampe Elektronen, oder geben sie nur etwas ab?", erklaerung: "In der Lampe geben die Elektronen Energie ab, aber kein Elektron verschwindet. Der Strom ist vor und hinter der Lampe gleich." },
  { frage: "Was geschieht mit den Elektronen an einem Knoten, an dem sich die Leitung in zwei Zweige teilt?", richtig: "Sie teilen sich auf beide Zweige auf.", falsch: [FALSCH("Sie bleiben im Knoten stehen.", "Dann würden sich dort immer mehr Elektronen sammeln. Was geschieht stattdessen?"), FALSCH("Sie nehmen alle den kürzeren Weg.", "Durch beide Zweige fließt ein Strom. Was geschieht also?")], hint: "Fließt in beiden Zweigen ein Strom?", erklaerung: "Die Elektronen teilen sich auf die Zweige auf. Zusammen sind es so viele wie in der Hauptleitung." },
  { frage: "Welche Erhaltung steckt hinter der Knotenregel?", richtig: "Die Zahl der Elektronen bleibt erhalten.", falsch: [FALSCH("Die Spannung bleibt erhalten.", "Die Knotenregel handelt von Strömen. Was zählt ein Strom?"), FALSCH("Die Geschwindigkeit bleibt erhalten.", "Die Knotenregel handelt von Strömen. Was zählt ein Strom?")], hint: "Ein Strom gibt an, wie viele Elektronen in jeder Sekunde vorbeikommen. Was bleibt am Knoten erhalten?", erklaerung: "Elektronen entstehen und verschwinden nicht. Deshalb ist die Summe der Ströme am Knoten hinein und heraus gleich." },
];
const KNOTEN_LUECKEN = [
  { vor: "An einem Knoten können Elektronen weder", richtig: "verschwinden", falsch: ["schneller werden", "Energie abgeben"], nach: "noch neu entstehen." },
  { vor: "Deshalb fließen aus einem Knoten genauso viele Elektronen", richtig: "heraus", falsch: ["zurück", "hindurch"], nach: "wie hinein." },
  { vor: "In der Hauptleitung ist der Strom so groß wie die", richtig: "Summe", falsch: ["Differenz", "Hälfte"], nach: "der Ströme in den Zweigen." },
  { vor: "In einer Lampe geben die Elektronen", richtig: "Energie", falsch: ["Elektronen", "Strom"], nach: "ab, aber keines verschwindet." },
  { vor: "In einem unverzweigten Kreis ist der Strom an allen Stellen", richtig: "gleich groß", falsch: ["verschieden groß", "null"], nach: "." },
];
const KNOTEN_BEGRUENDUNG: Frage[] = [
  { frage: "Welche Begründung der Knotenregel ist vollständig und richtig?", richtig: "Elektronen entstehen und verschwinden nicht, also fließt aus dem Knoten heraus, was hineinfließt.", falsch: [FALSCH("Im Knoten wird Strom aufgebraucht, deshalb fließt weniger heraus, als hineinfließt.", "Strom wird nicht aufgebraucht. Was gilt für die Elektronen am Knoten?"), FALSCH("Der Knoten verteilt die Spannung gleichmäßig, deshalb sind die Ströme in allen Zweigen gleich groß.", "Die Ströme in den Zweigen können verschieden sein. Worum geht es bei der Knotenregel?")], hint: "Was gilt für die Zahl der Elektronen, die in den Knoten hinein- und aus ihm herausfließen?", erklaerung: "Elektronen bleiben erhalten. Was hineinfließt, muss wieder herausfließen: Summe hinein gleich Summe heraus." },
  { frage: "Welche Begründung erklärt, warum der Strom vor und hinter einer Lampe gleich groß ist?", richtig: "Die Elektronen geben in der Lampe nur Energie ab, keines verschwindet.", falsch: [FALSCH("Die Lampe braucht einen Teil des Stroms auf, der Rest fließt zur Quelle zurück.", "Ein Strom wird nicht aufgebraucht. Was geben die Elektronen in der Lampe ab?"), FALSCH("Die Lampe erzeugt so viele Elektronen, wie sie zum Leuchten braucht.", "Elektronen entstehen nicht. Was geben die Elektronen in der Lampe ab?")], hint: "Was geben die Elektronen in der Lampe ab, und was bleibt erhalten?", erklaerung: "In der Lampe geben die Elektronen Energie ab. Die Elektronen selbst fließen alle weiter, der Strom bleibt gleich." },
  { frage: "Welche Begründung erklärt, warum die Ströme zweier Zweige zusammen den Strom der Hauptleitung ergeben?", richtig: "Die Elektronen der Hauptleitung teilen sich am Knoten auf die Zweige auf.", falsch: [FALSCH("Jeder Zweig bekommt den vollen Strom der Hauptleitung, weil Strom sich vervielfacht.", "Elektronen vervielfachen sich nicht. Wie verteilen sie sich am Knoten?"), FALSCH("Die Zweige erzeugen zusammen neuen Strom, deshalb ist die Summe größer.", "Elektronen entstehen nicht. Wie verteilen sie sich am Knoten?")], hint: "Was geschieht mit den Elektronen der Hauptleitung am Knoten?", erklaerung: "Am Knoten teilen sich die Elektronen auf. Zusammen fließen in den Zweigen so viele wie in der Hauptleitung." },
  { frage: "Welche Begründung erklärt, warum sich an einem Knoten keine Elektronen ansammeln?", richtig: "Es fließen in jeder Sekunde genauso viele hinaus, wie hineinfließen.", falsch: [FALSCH("Die Elektronen werden im Knoten in Energie umgewandelt.", "Elektronen werden nicht umgewandelt. Was gilt für hinein- und herausfließende Elektronen?"), FALSCH("Der Knoten ist so klein, dass dort kein Elektron Platz hat.", "Auf die Größe kommt es nicht an. Was gilt für hinein- und herausfließende Elektronen?")], hint: "Wie viele Elektronen fließen in jeder Sekunde hinein, wie viele hinaus?", erklaerung: "Hinein und hinaus fließen in jeder Sekunde gleich viele Elektronen. Deshalb sammeln sie sich nirgends an." },
  { frage: "Welche Begründung erklärt, warum der Strom in der Hauptleitung größer wird, wenn ein weiterer Zweig dazukommt?", richtig: "Durch den neuen Zweig fließen zusätzliche Elektronen, die alle durch die Hauptleitung müssen.", falsch: [FALSCH("Der neue Zweig nimmt den anderen Zweigen Elektronen weg, die Hauptleitung bleibt gleich.", "An den anderen Zweigen liegt dieselbe Spannung wie vorher. Ändert sich ihr Strom?"), FALSCH("Der neue Zweig erzeugt Elektronen, die in die Hauptleitung zurückfließen.", "Elektronen entstehen nicht. Woher kommen die Elektronen im neuen Zweig?")], hint: "Ändert sich der Strom in den anderen Zweigen? Woher kommt der Strom im neuen Zweig?", erklaerung: "Die alten Zweige behalten ihren Strom. Der neue Zweig kommt dazu, und alle Elektronen fließen durch die Hauptleitung." },
  { frage: "Welche Begründung erklärt, warum ein Strommesser an jeder Stelle eines unverzweigten Kreises dasselbe zeigt?", richtig: "Es gibt nur einen Weg, und kein Elektron verschwindet unterwegs.", falsch: [FALSCH("Der Strommesser misst immer nur den Strom an der Quelle.", "Er misst den Strom an der Stelle, an der er eingebaut ist. Warum ist er überall gleich?"), FALSCH("Die Elektronen werden auf dem Weg langsamer, aber es kommen neue dazu.", "Elektronen entstehen nicht neu. Warum ist der Strom überall gleich?")], hint: "Gibt es im unverzweigten Kreis eine Stelle, an der Elektronen abzweigen oder verschwinden?", erklaerung: "Im unverzweigten Kreis gibt es nur einen Weg. Kein Elektron verschwindet, deshalb ist der Strom überall gleich." },
];

function schaltKnotenModell(level: Level, rng: Rng): Gen {
  if (level === 2) {
    const zwei = sample(rng, KNOTEN_LUECKEN, 2);
    return {
      intro: [{ t: "text", parts: ["Ergänze die Begründung der Knotenregel."] }],
      steps: zwei.map((l) => schritt("Ergänze die Lücke.", [{ t: "text", parts: [l.vor, " ", selectGap(rng, l.richtig, l.falsch.map((f) => FALSCH(f, "Was geschieht am Knoten mit den Elektronen, die hineinfließen? Passt das Wort dazu?"))), /^[.,]/.test(l.nach) ? l.nach : ` ${l.nach}`] }],
        "Was geschieht mit den Elektronen, die in den Knoten hineinfließen?", `${l.vor} ${l.richtig}${/^[.,]/.test(l.nach) ? "" : " "}${l.nach}`)),
      context: `schalt-knoten-modell 2 ${zwei.map((l) => l.richtig).join("")}`,
    };
  }
  return poolAufgabe(level === 1 ? KNOTEN_WAHL : KNOTEN_BEGRUENDUNG, rng, `schalt-knoten-modell ${level}`);
}

function schaltMasche(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = [
      [4.5, 1.5], [4.5, 3], [6, 2], [6, 4], [6, 1.5], [6, 3],
      [9, 2], [9, 3], [9, 4.5], [9, 6], [10, 2], [10, 5], [10, 7],
      [12, 3], [12, 4], [12, 6], [12, 8], [12, 9], [15, 5], [15, 10],
      [18, 6], [18, 12], [24, 6], [24, 8], [24, 12], [24, 16],
    ];
    const [U0, U1] = pick(rng, paare);
    return rechne({
      kontext: `schalt-masche 1 ${U0}${U1}`,
      aufgabe: `In einer Reihenschaltung beträgt die Quellenspannung $${deutsch(U0)}$ V. An der ersten Lampe liegen $${deutsch(U1)}$ V. Wie groß ist die Spannung an der zweiten Lampe?`,
      gegeben: [G("U_0", "Quellenspannung", U0, "V"), G("U_1", "Spannung an der ersten Lampe", U1, "V")],
      gesucht: ["U_2", "Spannung an der zweiten Lampe", "V"],
      formel: F("U_0 = U_1 + U_2", "U_1 + U_2", ["U_0", "U_1", "U_2"], [FALSCH("U_0 = U_1 − U_2", "Die Teilspannungen werden addiert."), FALSCH("U_0 = U_1 · U_2", "Spannungen werden nicht multipliziert.")], "U_0 - U_1"),
      antwort: "Die Spannung beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
      tipp: "Die Maschenregel: Quellenspannung gleich Summe der Teilspannungen.",
    }, level, rng);
  }
  if (level === 2) {
    const spannungen = [3, 4.5, 5, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 24, 30, 36, 40, 48, 60, 110, 230];
    const U0 = pick(rng, spannungen);
    const bauteile = pick(rng, [
      "Zwei Lampen", "Drei Lampen", "Zwei Widerstände", "Drei Widerstände", "Ein Motor und eine Lampe", "Zwei Heizwiderstände"
    ]);
    return rechne({
      kontext: `schalt-masche 2 ${U0}${bauteile}`,
      aufgabe: `${bauteile} hängen parallel an einer Quelle mit $${deutsch(U0)}$ V. Wie groß ist die Spannung an jedem Zweig?`,
      gegeben: [G("U_0", "Quellenspannung", U0, "V")],
      gesucht: ["U_1", "Spannung an jedem Zweig", "V"],
      formel: F("U_1 = U_0", "U_0", ["U_1", "U_0"], [FALSCH("U_1 = U_0/2", "Bei Parallelschaltung liegt an jedem Zweig die volle Quellenspannung."), FALSCH("U_1 = 2·U_0", "Die Spannung wird nicht verdoppelt.")]),
      antwort: "Die Spannung beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
      tipp: "Bei einer Parallelschaltung liegt an jedem Zweig die volle Quellenspannung.",
    }, level, rng);
  }
  // Stufe 3: gemischte Schaltung mit Plan: L_1 in der Hauptleitung, dahinter L_2 parallel zu L_3
  const paare3 = [[4.5, 1.5], [6, 2], [6, 4], [9, 3], [9, 4], [9, 5], [10, 4], [10, 6], [12, 3], [12, 4], [12, 5], [12, 7], [12, 8], [15, 6], [15, 9], [18, 6], [18, 10], [24, 9], [24, 10], [24, 16]] as const;
  const [U0, U1] = pick(rng, paare3);
  const a = rechne({
    kontext: `schalt-masche 3 ${U0}${U1}`,
    aufgabe: `Die Quelle hat $${deutsch(U0)}$ V. An Lampe L_1 in der Hauptleitung misst man $${deutsch(U1)}$ V. Wie groß ist die Spannung an Lampe L_3?`,
    gegeben: [G("U_0", "Quellenspannung", U0, "V"), G("U_1", "Spannung an L_1", U1, "V")],
    gesucht: ["U_3", "Spannung an L_3", "V"],
    formel: F("U_0 = U_1 + U_3", "U_1 + U_3", ["U_0", "U_1", "U_3"], [FALSCH("U_0 = U_1 + U_2 + U_3", "L_2 und L_3 liegen parallel. Durch wie viele davon läuft ein Elektron?"), FALSCH("U_3 = U_0", "L_3 liegt nicht allein an der Quelle. Was gibt jedes Elektron schon in L_1 ab?")], "U_0 - U_1"),
    antwort: "Die Spannung an L_3 beträgt {wert}.",
    zusammen: true,
    umrechnen: false,
    tipp: "Ein Elektron läuft durch L_1 und dann entweder durch L_2 oder durch L_3. Wie viel Energie bleibt nach L_1 übrig?",
  } as Rechnung, level, rng);
  return { intro: [...(a.intro ?? []), plan(parallelAufbau([[lampe("L_2")], [lampe("L_3")]], lampe("L_1")))], steps: a.steps, context: `schalt-masche 3 ${U0}${U1}` };
}

/** schalt-masche-modell (Katalog): Stufe 1 Aussage wählen, Stufe 2 Energie je Elektron in der Masche ergänzen, Stufe 3 vollständige Begründung wählen */
const MASCHE_WAHL: Frage[] = [
  { frage: "Warum ist in einer Reihenschaltung die Summe der Teilspannungen gleich der Quellenspannung?", richtig: "Die Elektronen geben ihre ganze Energie ab.", falsch: [FALSCH("Die Elektronen verschwinden in den Lampen.", "Elektronen verschwinden nicht. Was geben sie in den Lampen ab?"), FALSCH("Die Lampen erzeugen zusätzliche Spannung.", "Lampen sind keine Quellen. Was geschieht in ihnen mit der Energie der Elektronen?")], hint: "Was bekommt jedes Elektron in der Quelle, und wo gibt es das wieder ab?", erklaerung: "Jedes Elektron gibt die Energie, die es in der Quelle bekommen hat, auf dem Weg durch die Lampen vollständig ab." },
  { frage: "Warum liegt an zwei parallelen Lampen jeweils die volle Quellenspannung?", richtig: "Jedes Elektron durchläuft nur eine Lampe.", falsch: [FALSCH("Die Quelle verdoppelt ihre Spannung.", "Die Quelle hat nur ihre eigene Spannung. Durch wie viele Lampen läuft ein Elektron?"), FALSCH("Die beiden Lampen teilen sich die Energie.", "Dann wäre die Spannung an jeder kleiner. Durch wie viele Lampen läuft ein Elektron?")], hint: "Durch wie viele Lampen läuft ein einzelnes Elektron in der Parallelschaltung?", erklaerung: "Jedes Elektron durchläuft nur einen Zweig und gibt dort seine ganze Energie ab." },
  { frage: "Warum leuchten zwei gleiche Lampen in Reihe schwächer als eine einzelne an derselben Quelle?", richtig: "Jede bekommt nur die halbe Energie je Elektron.", falsch: [FALSCH("Es fließen weniger Elektronen durch die Quelle, aber jede bekommt gleich viel Energie.", "Was teilt sich auf, wenn jedes Elektron durch zwei Lampen läuft?"), FALSCH("Die Quelle hat dann weniger Spannung.", "Die Quelle bleibt dieselbe. Was teilt sich auf zwei Lampen auf?")], hint: "Jedes Elektron läuft durch beide Lampen. Wie teilt sich seine Energie auf?", erklaerung: "Die Energie je Elektron teilt sich auf zwei Lampen auf. Jede bekommt die Hälfte und leuchtet schwächer." },
  { frage: "Warum kann die Summe der Teilspannungen in einer Masche nicht größer sein als die Quellenspannung?", richtig: "Mehr als die Quelle gibt, kann nicht abgegeben werden.", falsch: [FALSCH("Weil die Drähte die zusätzliche Energie aufnehmen.", "Die Drähte geben fast keine Energie ab. Woher kommt die Energie der Elektronen überhaupt?"), FALSCH("Doch, große Lampen können mehr Spannung haben.", "Energie entsteht nicht aus dem Nichts. Woher kommt die Energie der Elektronen?")], hint: "Woher kommt die Energie, die die Elektronen in den Lampen abgeben?", erklaerung: "Die Elektronen können nur die Energie abgeben, die sie in der Quelle bekommen haben." },
  { frage: "Warum misst man an einem Verbindungsdraht fast 0 V?", richtig: "Dort geben die Elektronen kaum Energie ab.", falsch: [FALSCH("Durch den dünnen Draht fließt gar kein Strom.", "Durch den Draht fließt derselbe Strom wie durch die Lampe. Was gibt die Spannung an?"), FALSCH("Im Metalldraht gibt es keine freien Elektronen.", "Ein Metalldraht enthält viele freie Elektronen. Was gibt die Spannung an?")], hint: "Wird der Draht warm oder leuchtet er? Was sagt das über die abgegebene Energie?", erklaerung: "Im guten Draht geben die Elektronen fast keine Energie ab, deshalb ist die Spannung dort fast 0 V." },
  { frage: "In einer Reihenschaltung wird eine dritte gleiche Lampe dazugeschaltet. Was geschieht mit der Spannung an jeder Lampe?", richtig: "Sie wird kleiner.", falsch: [FALSCH("Sie bleibt gleich.", "Die Energie je Elektron muss jetzt auf drei Lampen verteilt werden. Bleibt dann für jede gleich viel?"), FALSCH("Sie wird größer.", "Die Quelle gibt nicht mehr Energie je Elektron. Was geschieht, wenn sie sich auf mehr Lampen verteilt?")], hint: "Die Energie je Elektron verteilt sich jetzt auf mehr Lampen. Was bleibt für jede?", erklaerung: "Die Energie je Elektron verteilt sich auf drei Lampen: Jede bekommt ein Drittel der Quellenspannung." },
];
const MASCHE_BEGRUENDUNG: Frage[] = [
  { frage: "Welche Begründung der Maschenregel ist vollständig und richtig?", richtig: "Jedes Elektron gibt in den Bauteilen genau die Energie ab, die es in der Quelle bekommen hat.", falsch: [FALSCH("Jedes Bauteil braucht einen Teil der Elektronen auf, bis an der Quelle keine mehr ankommen.", "Elektronen verschwinden nicht. Was geben sie in den Bauteilen ab?"), FALSCH("Jedes Bauteil erzeugt eine eigene Spannung, und alle zusammen ergeben die Quellenspannung.", "Bauteile sind keine Quellen. Was geschieht in ihnen mit der Energie der Elektronen?")], hint: "Was bekommt ein Elektron in der Quelle, und was geschieht damit auf dem Rest des Weges?", erklaerung: "Die Energie je Elektron aus der Quelle wird in den Bauteilen vollständig abgegeben. Deshalb ist die Summe der Teilspannungen gleich der Quellenspannung." },
  { frage: "Welche Begründung erklärt, warum zwei gleiche Lampen in Reihe an 12 V je 6 V haben?", richtig: "Jedes Elektron durchläuft beide Lampen und gibt in jeder die Hälfte seiner Energie ab.", falsch: [FALSCH("Die Hälfte der Elektronen fließt durch die erste Lampe, die andere Hälfte durch die zweite.", "In Reihe gibt es nur einen Weg. Durch welche Lampen läuft jedes Elektron?"), FALSCH("Die erste Lampe nimmt 6 V auf und gibt die anderen 6 V an die Quelle zurück.", "Energie fließt nicht zur Quelle zurück. Wo gibt das Elektron den Rest ab?")], hint: "Durch welche Lampen läuft jedes einzelne Elektron?", erklaerung: "In Reihe läuft jedes Elektron durch beide Lampen. Bei gleichen Lampen gibt es in jeder die Hälfte ab: je 6 V." },
  { frage: "Welche Begründung erklärt, warum an zwei parallelen Zweigen dieselbe Spannung liegt?", richtig: "Jedes Elektron läuft nur durch einen Zweig und gibt dort die ganze Energie aus der Quelle ab.", falsch: [FALSCH("Die Elektronen laufen durch beide Zweige nacheinander und teilen ihre Energie auf.", "Parallel gibt es mehrere Wege. Durch wie viele Zweige läuft ein Elektron?"), FALSCH("Die Zweige erzeugen zusammen doppelt so viel Spannung wie die Quelle.", "Zweige sind keine Quellen. Was geschieht in jedem Zweig mit der Energie?")], hint: "Durch wie viele Zweige läuft ein einzelnes Elektron?", erklaerung: "Jedes Elektron nimmt nur einen Zweig und gibt dort die ganze Energie ab. Deshalb liegt an jedem Zweig die Quellenspannung." },
  { frage: "Welche Begründung erklärt, warum an einer Lampe in Reihe die Spannung sinkt, wenn man eine zweite Lampe dazuschaltet?", richtig: "Die Energie je Elektron muss sich jetzt auf zwei Lampen verteilen.", falsch: [FALSCH("Die zweite Lampe nimmt der ersten einen Teil der Elektronen weg.", "In Reihe fließen alle Elektronen durch beide Lampen. Was verteilt sich?"), FALSCH("Die Quelle gibt den Elektronen jetzt insgesamt weniger Energie mit.", "Die Quelle ist dieselbe. Was geschieht mit ihrer Energie je Elektron?")], hint: "Was verteilt sich auf beide Lampen, wenn jedes Elektron durch beide läuft?", erklaerung: "Jedes Elektron gibt seine Energie jetzt in zwei Lampen ab. Für die erste bleibt weniger, ihre Spannung sinkt." },
  { frage: "Welche Begründung erklärt, warum an einer einzelnen Lampe die volle Quellenspannung liegt?", richtig: "Die Elektronen geben ihre ganze Energie in dieser einen Lampe ab.", falsch: [FALSCH("Die Lampe erzeugt genauso viel Spannung wie die Quelle.", "Eine Lampe ist keine Quelle. Was geschieht in ihr mit der Energie?"), FALSCH("Alle Elektronen bleiben in der Lampe, deshalb ist die Spannung dort groß.", "Die Elektronen fließen weiter. Was geben sie in der Lampe ab?")], hint: "Wo gibt das Elektron seine Energie ab, wenn nur eine Lampe im Kreis ist?", erklaerung: "Es gibt nur ein Bauteil. Dort geben die Elektronen ihre ganze Energie ab: Die Spannung ist so groß wie die der Quelle." },
  { frage: "Welche Begründung erklärt, warum an einem 20-Ω-Widerstand mehr Spannung liegt als an einem 10-Ω-Widerstand in derselben Reihe?", richtig: "Im größeren Widerstand werden die Elektronen stärker behindert und geben mehr Energie ab.", falsch: [FALSCH("Durch den größeren Widerstand fließen mehr Elektronen als durch den kleineren.", "In Reihe fließt durch beide derselbe Strom. Wo geben die Elektronen mehr Energie ab?"), FALSCH("Der größere Widerstand erzeugt zusätzliche Energie für die Elektronen.", "Ein Widerstand ist keine Quelle. Wo geben die Elektronen mehr Energie ab?")], hint: "In Reihe fließt durch beide derselbe Strom. Wo werden die Elektronen stärker behindert?", erklaerung: "Im größeren Widerstand werden die Elektronen stärker behindert und geben mehr Energie ab: Dort ist die Spannung größer." },
];

function schaltMascheModell(level: Level, rng: Rng): Gen {
  if (level === 2) {
    const U0 = pick(rng, [6, 9, 12, 24]);
    const U1 = pick(rng, [1, 2, 3, 4, 5].filter((u) => u < U0));
    return {
      intro: [{ t: "text", parts: [`Die Quelle gibt jedem Elektron so viel Energie, dass ihre Spannung $${U0}$ V beträgt. Das Elektron läuft durch zwei Lampen in Reihe. In Lampe L_1 gibt es den Anteil für $${U1}$ V ab.`] }, plan(reiheAufbau([lampe("L_1"), lampe("L_2")]))],
      steps: [schritt("Welche Spannung liegt an Lampe L_2?", [zahlFeld(U0 - U1, "V", { label: "$U_2 =$", fehler: [{ wert: U0, frage: "Das ist die ganze Energie je Elektron aus der Quelle. Einen Teil hat das Elektron schon in L_1 abgegeben.", tag: "Quellenspannung statt Rest" }, { wert: U0 + U1, frage: "Das Elektron kann nicht mehr abgeben, als es in der Quelle bekommen hat.", tag: "addiert statt subtrahiert" }] })],
        "Wie viel Energie je Elektron hat das Elektron nach L_1 noch übrig? Wo gibt es den Rest ab?", `Der Rest wird in L_2 abgegeben:\n$U_2 = ${U0}\\,\\mathsf{V} - ${U1}\\,\\mathsf{V} = ${U0 - U1}\\,\\mathsf{V}$`)],
      context: `schalt-masche-modell 2 ${U0}${U1}`,
    };
  }
  return poolAufgabe(level === 1 ? MASCHE_WAHL : MASCHE_BEGRUENDUNG, rng, `schalt-masche-modell ${level}`);
}

/** schalt-skizze: Stufe 1 Stromweg im Plan, Stufe 2 Messgeräte im Plan, Stufe 3 Messplan für einen Versuch.
 *  Jede falsche Option hat ihren eigenen Grund; Optionen ähnlich lang. */
const G_AP = "Ein Strommesser parallel schließt das Bauteil kurz. Wie muss er eingebaut sein, damit der Strom durch ihn fließt?";
const G_VR = "Ein Spannungsmesser in Reihe lässt kaum Strom durch. Wie misst er die Spannung zwischen zwei Punkten?";
const G_TAUSCH = "Die beiden Geräte sind vertauscht. Welches Gerät muss vom Strom durchflossen werden?";
const G_KNOTEN = "Aufteilen kann sich der Strom nur an einem Knoten. Siehst du im Plan einen Knoten?";
const G_VORBEI = "Im Plan führt kein Draht an diesem Bauteil vorbei. Kann der Strom es auslassen?";
const G_NACHEINANDER = "Am Knoten gibt es mehrere Wege. Muss jedes Elektron durch alle Bauteile?";
const G_ZWEIG = "Auch dieser Zweig ist geschlossen. Fließt dort kein Strom?";
const G_STROM_FUER_U = "Strommesser messen keine Spannung und dürfen nie parallel liegen. Welches Gerät brauchst du?";
const G_U_FUER_I = "Spannungsmesser messen keine Stromstärke. Welches Gerät brauchst du?";
type Opt = readonly [string, string];
const R = (name: string): Teil => ({ art: "widerstand", name });
const M = (): Teil => ({ art: "motor", name: "M" });
const S = (name = "S"): Teil => ({ art: "schalter", name });

function schaltSkizze(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const circuits: { aufbau: ReturnType<typeof reiheAufbau>; b: string; r: string; f: Opt[] }[] = [
      { aufbau: reiheAufbau([lampe("L_1"), lampe("L_2")]), b: "zwei Lampen in Reihe", r: "Von der Quelle durch L_1, dann durch L_2 zurück.", f: [["Von der Quelle durch L_1, an L_2 vorbei zurück.", G_VORBEI], ["Auf zwei getrennten Wegen, je einer pro Lampe.", G_KNOTEN]] },
      { aufbau: reiheAufbau([lampe("L"), R("R")]), b: "eine Lampe L und einen Widerstand R in Reihe", r: "Nacheinander durch die Lampe L und den Widerstand R.", f: [["Getrennt: ein Teil durch L, ein Teil durch R.", G_KNOTEN], ["Nur durch die Lampe L, der Widerstand bleibt stromlos.", G_VORBEI]] },
      { aufbau: reiheAufbau([R("R_1"), R("R_2")]), b: "zwei Widerstände in Reihe", r: "Auf einem einzigen Weg durch R_1 und R_2.", f: [["Auf zwei getrennten Wegen durch R_1 und R_2.", G_KNOTEN], ["Durch R_1, danach an R_2 vorbei zurück.", G_VORBEI]] },
      { aufbau: reiheAufbau([lampe("L_1"), lampe("L_2"), lampe("L_3")]), b: "drei Lampen in Reihe", r: "Nacheinander durch L_1, L_2 und L_3.", f: [["Auf drei Wegen, durch jede Lampe einer.", G_KNOTEN], ["Durch L_1 und L_2, an L_3 vorbei.", G_VORBEI]] },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")]], lampe("L_1")), b: "zwei Lampen parallel", r: "Er teilt sich am Knoten auf L_1 und L_2 auf.", f: [["Nacheinander erst durch L_1, danach durch L_2.", G_NACHEINANDER], ["Nur durch L_1, weil sie näher an der Quelle liegt.", G_ZWEIG]] },
      { aufbau: parallelAufbau([[R("R_1")], [R("R_2")]], R("R_1")), b: "zwei Widerstände parallel", r: "Er teilt sich am Knoten auf R_1 und R_2 auf.", f: [["Nacheinander erst durch R_1, danach durch R_2.", G_NACHEINANDER], ["Nur durch R_1, weil der Weg dorthin kürzer ist.", G_ZWEIG]] },
      { aufbau: parallelAufbau([[lampe("L")], [R("R")]], lampe("L")), b: "eine Lampe L parallel zu einem Widerstand R", r: "Ein Teil fließt durch L, der andere Teil durch R.", f: [["Der ganze Strom fließt erst durch L, dann durch R.", G_NACHEINANDER], ["Nur durch L, der Widerstand R bleibt stromlos.", G_ZWEIG]] },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]], lampe("L_1")), b: "drei Lampen parallel", r: "Er teilt sich am Knoten auf drei Zweige auf.", f: [["Er fließt nacheinander durch alle drei Lampen.", G_NACHEINANDER], ["Er teilt sich nur auf zwei der drei Zweige auf.", "Zähle die Zweige zwischen den Knoten. Wie viele davon sind geschlossen?"]] },
      { aufbau: reiheAufbau([lampe("L"), M()]), b: "eine Lampe L und einen Motor M in Reihe", r: "Nacheinander durch die Lampe L und den Motor M.", f: [["Getrennt: ein Teil durch L, ein Teil durch M.", G_KNOTEN], ["Nur durch den Motor M, an der Lampe vorbei.", G_VORBEI]] },
      { aufbau: parallelAufbau([[lampe("L")], [M()]], lampe("L")), b: "eine Lampe L und einen Motor M parallel", r: "Ein Teil fließt durch L, der andere Teil durch M.", f: [["Der ganze Strom fließt erst durch L, dann durch M.", G_NACHEINANDER], ["Nur durch den Motor M, die Lampe bleibt dunkel.", G_ZWEIG]] },
      { aufbau: reiheAufbau([S(), lampe("L")]), b: "einen Schalter S und eine Lampe L in Reihe", r: "Bei geschlossenem Schalter S durch S und L.", f: [["Durch L, auch wenn der Schalter S offen ist.", "Ein offener Schalter unterbricht den einzigen Weg. Kann dann Strom fließen?"], ["Durch S, an der Lampe L vorbei zurück.", G_VORBEI]] },
      { aufbau: reiheAufbau([S(), lampe("L_1"), lampe("L_2")]), b: "einen Schalter S und zwei Lampen in Reihe", r: "Bei geschlossenem S nacheinander durch L_1 und L_2.", f: [["Durch L_2 auch bei offenem S, durch L_1 nicht.", "Alle Bauteile liegen in einem Weg. Was bewirkt der offene Schalter für beide Lampen?"], ["Bei geschlossenem S nur durch L_1, nicht durch L_2.", G_VORBEI]] },
      { aufbau: parallelAufbau([[S("S_1"), lampe("L_1")], [lampe("L_2")]], lampe("L_1")), b: "L_1 mit Schalter S_1 in einem Zweig und L_2 parallel dazu", r: "Durch L_2 immer, durch L_1 nur bei geschlossenem S_1.", f: [["Durch beide Lampen nur bei geschlossenem S_1.", "S_1 liegt nur im Zweig von L_1. Ist der Zweig von L_2 davon betroffen?"], ["Durch L_1 immer, durch L_2 nur bei geschlossenem S_1.", "In welchem Zweig liegt der Schalter S_1?"]] },
      { aufbau: reiheAufbau([lampe("A"), lampe("B")]), b: "zwei Lampen A und B in Reihe", r: "Auf einem einzigen Weg nacheinander durch A und B.", f: [["In zwei Stromkreisen, je einer für A und für B.", G_KNOTEN], ["Durch A und dann an B vorbei zurück zur Quelle.", G_VORBEI]] },
      { aufbau: parallelAufbau([[lampe("A")], [lampe("B")]], lampe("A")), b: "zwei Lampen A und B parallel", r: "Er teilt sich am Knoten auf die Zweige A und B auf.", f: [["Nacheinander erst durch A und danach durch B.", G_NACHEINANDER], ["Nur durch A, weil der Zweig von B länger ist.", G_ZWEIG]] },
      { aufbau: reiheAufbau([R("R"), lampe("L_1"), lampe("L_2")]), b: "einen Widerstand R und zwei Lampen in Reihe", r: "Nacheinander durch R, L_1 und L_2.", f: [["Durch R, dann teilt er sich auf L_1 und L_2.", G_KNOTEN], ["Durch L_1 und L_2, an R vorbei.", G_VORBEI]] },
      { aufbau: parallelAufbau([[R("R_1")], [R("R_2")], [R("R_3")]], R("R_1")), b: "drei Widerstände parallel", r: "Er teilt sich am Knoten auf drei Widerstände auf.", f: [["Nacheinander durch alle drei Widerstände.", G_NACHEINANDER], ["Nur durch zwei Widerstände, R_3 bleibt stromlos.", G_ZWEIG]] },
      { aufbau: parallelAufbau([[lampe("L_1"), lampe("L_2")], [lampe("L_3")]], lampe("L_1")), b: "L_1 und L_2 in Reihe in einem Zweig und L_3 parallel dazu", r: "Ein Teil durch L_1 und L_2, der andere durch L_3.", f: [["Je ein eigener Teil durch L_1, L_2 und L_3.", "L_1 und L_2 liegen im selben Zweig. Können sie verschiedene Teilströme haben?"], ["Nacheinander durch L_1, L_2 und L_3.", G_NACHEINANDER]] },
      { aufbau: parallelAufbau([[M()], [R("R")]], M()), b: "einen Motor M und einen Widerstand R parallel", r: "Ein Teil fließt durch M, der andere Teil durch R.", f: [["Der ganze Strom fließt erst durch M, dann durch R.", G_NACHEINANDER], ["Nur durch R, der Motor M bleibt stromlos.", G_ZWEIG]] },
      { aufbau: reiheAufbau([lampe("L"), R("R_1"), R("R_2")]), b: "eine Lampe L und zwei Widerstände in Reihe", r: "Nacheinander durch L, R_1 und R_2.", f: [["Durch L, dann teilt er sich auf R_1 und R_2.", G_KNOTEN], ["Durch R_1 und R_2, an der Lampe vorbei.", G_VORBEI]] },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2"), R("R")]], lampe("L_1")), b: "L_1 parallel zu einem Zweig mit L_2 und R", r: "Ein Teil durch L_1, der andere durch L_2 und R.", f: [["Nacheinander durch L_1, L_2 und R.", G_NACHEINANDER], ["Je ein eigener Teil durch L_1, L_2 und R.", "L_2 und R liegen im selben Zweig. Können sie verschiedene Teilströme haben?"]] },
    ];
    const c = pick(rng, circuits);
    return {
      intro: [{ t: "text", parts: [`Der Schaltplan zeigt ${c.b} an einer Quelle.`] }, planStill(c.aufbau)],
      steps: [schritt("Wo fließt der Strom lang?", [wahl(rng, c.r, c.f.map(([txt, grund]) => FALSCH(txt, grund)))], "Verfolge den Weg von einem Pol der Quelle durch die Bauteile zum anderen Pol. Gibt es Knoten?", c.r)],
      context: `schalt-skizze 1 ${c.b}`,
    };
  }
  if (level === 2) {
    const messAufgaben: { aufbau: ReturnType<typeof reiheAufbau>; ziel: string; r: string; f: Opt[] }[] = [
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")]], lampe("L_1")), ziel: "die Spannung an L_1 und den Strom in der Hauptleitung messen", r: "Strommesser in die Hauptleitung, Spannungsmesser parallel zu L_1.", f: [["Spannungsmesser in die Hauptleitung, Strommesser parallel zu L_1.", G_TAUSCH], ["Strommesser in den Zweig von L_1, Spannungsmesser parallel zu L_1.", "Im Zweig von L_1 fließt nur ein Teilstrom. Wo fließt der ganze Strom?"]] },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")]], lampe("L_1")), ziel: "die Teilströme durch beide Lampen messen", r: "Je ein Strommesser in Reihe in den Zweig von L_1 und von L_2.", f: [["Je ein Strommesser parallel zu L_1 und parallel zu L_2.", G_AP], ["Ein Strommesser in der Hauptleitung für beide Teilströme.", "In der Hauptleitung fließt die Summe. Kennst du daraus jeden Teilstrom?"]] },
      { aufbau: reiheAufbau([lampe("L_1"), lampe("L_2")]), ziel: "die Stromstärke und die Spannung an L_2 messen", r: "Strommesser in Reihe in den Kreis, Spannungsmesser parallel zu L_2.", f: [["Strommesser parallel zu L_2, Spannungsmesser in Reihe in den Kreis.", G_TAUSCH], ["Strommesser in Reihe in den Kreis, Spannungsmesser parallel zur Quelle.", "Parallel zur Quelle misst du die Quellenspannung. Welche Spannung ist gesucht?"]] },
      { aufbau: reiheAufbau([lampe("L_1"), lampe("L_2")]), ziel: "die Quellenspannung und die Spannung an L_1 messen", r: "Ein Spannungsmesser parallel zur Quelle, ein zweiter parallel zu L_1.", f: [["Ein Spannungsmesser in Reihe zur Quelle, ein zweiter in Reihe zu L_1.", G_VR], ["Ein Spannungsmesser parallel zu L_1, ein zweiter parallel zu L_2.", "Die Spannung an L_2 ist nicht gefragt. Wo misst man die Quellenspannung?"]] },
      { aufbau: parallelAufbau([[R("R_1")], [R("R_2")]], R("R_1")), ziel: "den Strom durch R_1 und die Spannung an R_2 messen", r: "Strommesser in Reihe zu R_1, Spannungsmesser parallel zu R_2.", f: [["Spannungsmesser in Reihe zu R_1, Strommesser parallel zu R_2.", G_TAUSCH], ["Strommesser in die Hauptleitung, Spannungsmesser parallel zu R_2.", "In der Hauptleitung fließt der Strom durch beide Widerstände. Welcher Strom ist gesucht?"]] },
      { aufbau: reiheAufbau([lampe("L"), R("R")]), ziel: "die Stromstärke durch die Lampe und die Spannung am Widerstand messen", r: "Strommesser in Reihe in den Kreis, Spannungsmesser parallel zu R.", f: [["Strommesser parallel zu L, Spannungsmesser parallel zu R.", G_AP], ["Strommesser in Reihe in den Kreis, Spannungsmesser parallel zu L.", "Parallel zu L misst du die Spannung an der Lampe. Wo liegt die gesuchte Spannung?"]] },
      { aufbau: parallelAufbau([[lampe("L")], [M()]], lampe("L")), ziel: "den Strom durch den Motor und die Spannung am Motor messen", r: "Strommesser in Reihe im Motorzweig, Spannungsmesser parallel zu M.", f: [["Strommesser in die Hauptleitung, Spannungsmesser parallel zu M.", "In der Hauptleitung fließt auch der Strom der Lampe. Wo fließt nur der Motorstrom?"], ["Strommesser parallel zu M, Spannungsmesser in Reihe im Motorzweig.", G_TAUSCH]] },
      { aufbau: reiheAufbau([lampe("L_1"), lampe("L_2"), lampe("L_3")]), ziel: "die Stromstärke und die Spannung an allen drei Lampen zusammen messen", r: "Strommesser in Reihe, Spannungsmesser parallel zu allen drei Lampen.", f: [["Strommesser in Reihe, Spannungsmesser nur parallel zu L_1.", "Parallel zu L_1 misst du nur die Spannung an einer Lampe. Wie erfasst du alle drei?"], ["Strommesser parallel zu allen drei Lampen, Spannungsmesser in Reihe.", G_TAUSCH]] },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]], lampe("L_1")), ziel: "den Gesamtstrom vor der Verzweigung messen", r: "Ein Strommesser in Reihe in die Zuleitung vor dem Knoten.", f: [["Ein Strommesser in Reihe in den Zweig von L_1.", "Im Zweig von L_1 fließt nur ein Teilstrom. Wo fließt der ganze Strom?"], ["Ein Strommesser parallel zur Quelle vor dem Knoten.", "Parallel zur Quelle schließt der Strommesser sie kurz. Wie muss er eingebaut sein?"]] },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]], lampe("L_1")), ziel: "die Spannung an Lampe L_3 messen", r: "Ein Spannungsmesser parallel zu Lampe L_3.", f: [["Ein Spannungsmesser in Reihe im Zweig von L_3.", G_VR], ["Ein Strommesser parallel zu Lampe L_3.", G_STROM_FUER_U]] },
      { aufbau: reiheAufbau([R("R_1"), R("R_2")]), ziel: "den Widerstand R_1 nach dem ohmschen Gesetz bestimmen", r: "Strommesser in Reihe in den Kreis, Spannungsmesser parallel zu R_1.", f: [["Strommesser in Reihe in den Kreis, Spannungsmesser parallel zur Quelle.", "Parallel zur Quelle misst du die Spannung an beiden Widerständen. Welche brauchst du für R_1?"], ["Strommesser und Spannungsmesser beide parallel zu R_1.", G_AP]] },
      { aufbau: parallelAufbau([[S(), lampe("L_1")], [lampe("L_2")]], lampe("L_1")), ziel: "prüfen, ob durch L_2 Strom fließt, wenn S offen ist", r: "Ein Strommesser in Reihe im Zweig von L_2.", f: [["Ein Strommesser in Reihe im Zweig von L_1.", "Im Zweig von L_1 liegt der offene Schalter. Welcher Zweig ist gefragt?"], ["Ein Strommesser parallel zum offenen Schalter S.", "Parallel zum offenen Schalter schließt der Strommesser ihn. Ist S dann noch offen?"]] },
      { aufbau: parallelAufbau([[lampe("A")], [lampe("B")]], lampe("A")), ziel: "den Strom in Zweig A und die Quellenspannung messen", r: "Strommesser in Reihe im Zweig A, Spannungsmesser parallel zur Quelle.", f: [["Strommesser in der Zuleitung, Spannungsmesser parallel zur Quelle.", "In der Zuleitung fließt auch der Strom durch B. Wo fließt nur der Strom durch A?"], ["Strommesser parallel zu A, Spannungsmesser in Reihe im Zweig A.", G_TAUSCH]] },
      { aufbau: reiheAufbau([lampe("A"), lampe("B")]), ziel: "die Spannungen an A und an B gleichzeitig messen", r: "Zwei Spannungsmesser, einer parallel zu A, einer parallel zu B.", f: [["Zwei Spannungsmesser, einer in Reihe vor A, einer hinter B.", G_VR], ["Zwei Strommesser, einer parallel zu A, einer parallel zu B.", G_STROM_FUER_U]] },
      { aufbau: parallelAufbau([[lampe("L_1"), lampe("L_2")], [lampe("L_3")]], lampe("L_1")), ziel: "den Strom durch die Lampen L_1 und L_2 messen", r: "Ein Strommesser in Reihe im Zweig von L_1 und L_2.", f: [["Ein Strommesser in Reihe im Zweig von L_3.", "Durch L_3 fließt ein anderer Teilstrom. Welcher Zweig ist gefragt?"], ["Ein Strommesser parallel zu L_1 und L_2.", G_AP]] },
      { aufbau: parallelAufbau([[lampe("L_1"), lampe("L_2")], [lampe("L_3")]], lampe("L_1")), ziel: "nur die Spannung an Lampe L_1 messen", r: "Ein Spannungsmesser parallel nur zu Lampe L_1.", f: [["Ein Spannungsmesser parallel zu L_1 und L_2 zusammen.", "So misst du die Spannung an beiden Lampen. Welche ist gefragt?"], ["Ein Spannungsmesser in Reihe zu Lampe L_1.", G_VR]] },
      { aufbau: parallelAufbau([[R("R_1")], [R("R_2")], [R("R_3")]], R("R_1")), ziel: "den Strom durch R_2 messen", r: "Ein Strommesser in Reihe im Zweig von R_2.", f: [["Ein Strommesser in der Zuleitung vor dem Knoten.", "In der Zuleitung fließt der Strom aller drei Zweige. Wo fließt nur der Strom durch R_2?"], ["Ein Spannungsmesser in Reihe im Zweig von R_2.", G_U_FUER_I]] },
      { aufbau: parallelAufbau([[lampe("L")], [R("R")]], lampe("L")), ziel: "nachweisen, dass an L und R dieselbe Spannung anliegt", r: "Je ein Spannungsmesser parallel zu L und parallel zu R.", f: [["Je ein Strommesser in Reihe zu L und in Reihe zu R.", "Strommesser messen die Stromstärke. Welche Größe sollst du vergleichen?"], ["Je ein Spannungsmesser in Reihe zu L und zu R.", G_VR]] },
      { aufbau: reiheAufbau([lampe("L_1"), lampe("L_2")]), ziel: "prüfen, ob vor L_1 und hinter L_2 derselbe Strom fließt", r: "Je ein Strommesser in Reihe vor L_1 und hinter L_2.", f: [["Je ein Spannungsmesser parallel zu L_1 und zu L_2.", G_U_FUER_I], ["Je ein Strommesser parallel zu L_1 und zu L_2.", G_AP]] },
      { aufbau: reiheAufbau([lampe("L"), M()]), ziel: "die Spannung am Motor messen", r: "Ein Spannungsmesser parallel zum Motor M.", f: [["Ein Spannungsmesser in Reihe zum Motor M.", G_VR], ["Ein Spannungsmesser parallel zur Lampe L.", "Parallel zur Lampe misst du deren Spannung. Wo liegt der Motor?"]] },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")]], lampe("L_1")), ziel: "den Strom durch L_2 messen", r: "Ein Strommesser in Reihe im Zweig von L_2.", f: [["Ein Strommesser parallel zu Lampe L_2.", G_AP], ["Ein Strommesser in Reihe in der Hauptleitung.", "In der Hauptleitung fließt auch der Strom durch L_1. Wo fließt nur der Strom durch L_2?"]] },
      { aufbau: reiheAufbau([R("R"), lampe("L")]), ziel: "die Spannung an R und an L gleichzeitig messen", r: "Je ein Spannungsmesser parallel zu R und parallel zu L.", f: [["Je ein Spannungsmesser in Reihe vor R und hinter L.", G_VR], ["Ein Spannungsmesser parallel zur Quelle für beide.", "So misst du nur die Summe. Wie erhältst du jede Teilspannung?"]] },
      { aufbau: parallelAufbau([[lampe("L")], [R("R")]], lampe("L")), ziel: "den Strom durch den Widerstand messen", r: "Ein Strommesser in Reihe im Zweig von R.", f: [["Ein Strommesser parallel zum Widerstand R.", G_AP], ["Ein Strommesser in Reihe im Zweig von L.", "Im Zweig von L fließt der Strom der Lampe. Welcher Strom ist gesucht?"]] },
    ];
    const m = pick(rng, messAufgaben);
    return {
      intro: [{ t: "text", parts: [`Du willst ${m.ziel}.`] }, planStill(m.aufbau)],
      steps: [schritt("Welche Messgeräte setzt du wo ein?", [wahl(rng, m.r, m.f.map(([txt, grund]) => FALSCH(txt, grund)))], "Muss für die gesuchte Größe der Strom durch das Messgerät fließen, oder misst es zwischen zwei Punkten?", m.r)],
      context: `schalt-skizze 2 ${m.ziel.slice(0, 40)}`,
    };
  }
  const versuche: { aufgabe: string; r: string; f: Opt[] }[] = [
    { aufgabe: "Du willst prüfen, ob in einer Reihenschaltung die Teilspannungen zusammen die Quellenspannung ergeben.", r: "Spannungsmesser parallel zur Quelle und parallel zu jeder Lampe.", f: [["Strommesser parallel zur Quelle und parallel zu jeder Lampe.", G_STROM_FUER_U], ["Ein Spannungsmesser parallel zur Quelle, sonst keiner.", "Damit kennst du nur die Quellenspannung. Was fehlt zum Vergleich?"]] },
    { aufgabe: "Du willst prüfen, ob in einer Parallelschaltung die Zweigströme zusammen den Gesamtstrom ergeben.", r: "Strommesser in Reihe in der Hauptleitung und in jedem Zweig.", f: [["Strommesser parallel zu jedem Zweig und zur Quelle.", G_AP], ["Spannungsmesser in Reihe in der Hauptleitung und in jedem Zweig.", G_U_FUER_I]] },
    { aufgabe: "Du willst die Kennlinie eines Widerstands aufnehmen.", r: "Spannung schrittweise erhöhen, jeweils Spannung und Stromstärke messen.", f: [["Bei einer einzigen Spannung Spannung und Stromstärke messen.", "Eine Kennlinie braucht viele Messpunkte. Reicht ein Wertepaar?"], ["Spannung schrittweise erhöhen, Strommesser parallel zum Widerstand.", G_AP]] },
    { aufgabe: "Du willst prüfen, ob vor und hinter einer Lampe derselbe Strom fließt.", r: "Ein Strommesser in Reihe vor der Lampe, ein zweiter dahinter.", f: [["Ein Strommesser parallel zur Lampe, ein zweiter dahinter.", G_AP], ["Ein Spannungsmesser vor der Lampe, ein zweiter dahinter.", G_U_FUER_I]] },
    { aufgabe: "Du willst nachweisen, dass an zwei parallelen Zweigen dieselbe Spannung anliegt.", r: "Je ein Spannungsmesser parallel zum ersten und zum zweiten Zweig.", f: [["Je ein Strommesser parallel zum ersten und zum zweiten Zweig.", G_STROM_FUER_U], ["Ein Spannungsmesser in Reihe in die Zuleitung beider Zweige.", G_VR]] },
    { aufgabe: "Du willst prüfen, wie sich eine zweite Lampe in Reihe auf die Stromstärke auswirkt.", r: "Ein Strommesser in Reihe, Strom mit einer und mit zwei Lampen vergleichen.", f: [["Ein Spannungsmesser in Reihe, Wert mit einer und mit zwei Lampen vergleichen.", G_U_FUER_I], ["Ein Strommesser in Reihe, nur die Messung mit zwei Lampen ablesen.", "Ohne die Messung mit einer Lampe fehlt der Vergleich. Was willst du herausfinden?"]] },
    { aufgabe: "Du willst die Knotenregel an einem Knoten mit drei abzweigenden Leitungen prüfen.", r: "Strommesser in Reihe in der Zuleitung und in allen drei Abzweigen.", f: [["Strommesser in Reihe in allen drei Abzweigen, nicht in der Zuleitung.", "Ohne den Strom in der Zuleitung fehlt eine Seite der Knotenregel. Was vergleichst du?"], ["Spannungsmesser parallel zur Zuleitung und zu allen drei Abzweigen.", "Die Knotenregel handelt von Stromstärken. Welches Gerät brauchst du?"]] },
    { aufgabe: "Du willst prüfen, ob die Maschenregel auch für eine gemischte Schaltung gilt.", r: "Quellenspannung und alle Teilspannungen entlang eines Umlaufs messen.", f: [["Alle Ströme in den Zweigen eines Umlaufs messen und addieren.", "Die Maschenregel handelt von Spannungen. Welche Größe musst du messen?"], ["Nur die Spannungen an den parallelen Zweigen messen und addieren.", "Parallele Zweige liegen nicht im selben Umlauf. Welche Spannungen gehören zu einem Umlauf?"]] },
    { aufgabe: "Du willst herausfinden, ob eine Glühlampe dem ohmschen Gesetz folgt.", r: "Bei mehreren Spannungen messen und jeweils $U : I$ vergleichen.", f: [["Bei einer einzigen Spannung messen und $U : I$ berechnen.", "Ein Wertepaar zeigt nicht, ob $U : I$ gleich bleibt. Was brauchst du dafür?"], ["Bei mehreren Spannungen nur die Helligkeit vergleichen.", "Die Helligkeit ist kein Messwert für das ohmsche Gesetz. Was musst du messen?"]] },
    { aufgabe: "Du willst messen, welchen Strom ein Spielzeugmotor im Leerlauf und beim Bremsen der Achse aufnimmt.", r: "Strommesser in Reihe zum Motor, bei freier und gebremster Achse ablesen.", f: [["Spannungsmesser in Reihe zum Motor, bei freier und gebremster Achse ablesen.", G_U_FUER_I], ["Strommesser parallel zum Motor, bei freier und gebremster Achse ablesen.", G_AP]] },
    { aufgabe: "Du willst den Widerstand eines Drahtes bestimmen, ohne dass er sich erwärmt.", r: "Kurz messen, Strom in Reihe und Spannung parallel, dann $R = U : I$.", f: [["Lange messen, damit sich die Werte einpendeln, dann $R = U : I$.", "Bei langer Messung wird der Draht warm und sein Widerstand ändert sich. Was soll gleich bleiben?"], ["Kurz messen, Strom parallel und Spannung in Reihe, dann $R = U : I$.", G_TAUSCH]] },
    { aufgabe: "Du willst nachweisen, dass durch zwei verschiedene Widerstände in Reihe derselbe Strom fließt.", r: "Je ein Strommesser vor R_1, zwischen R_1 und R_2 und hinter R_2.", f: [["Je ein Spannungsmesser parallel zu R_1 und parallel zu R_2.", G_U_FUER_I], ["Je ein Strommesser parallel zu R_1 und parallel zu R_2.", G_AP]] },
    { aufgabe: "Du willst zeigen, dass der Gesamtstrom bei zwei gleichen parallelen Lampen doppelt so groß ist wie bei einer.", r: "Strom in der Hauptleitung mit einer, dann mit zwei Lampen messen.", f: [["Strom im Zweig der ersten Lampe mit einer, dann mit zwei Lampen messen.", "Im Zweig der ersten Lampe ändert sich der Strom kaum. Wo fließt der Gesamtstrom?"], ["Spannung an der Quelle mit einer, dann mit zwei Lampen messen.", "Gesucht ist eine Stromstärke. Welches Gerät brauchst du, und wo?"]] },
    { aufgabe: "Du willst herausfinden, an welchem von drei Bauteilen in Reihe die größte Spannung anliegt.", r: "Je einen Spannungsmesser parallel zu jedem Bauteil, Werte vergleichen.", f: [["Je einen Strommesser in Reihe zu jedem Bauteil, Werte vergleichen.", "In Reihe ist die Stromstärke überall gleich. Welche Größe unterscheidet sich?"], ["Einen Spannungsmesser in Reihe zu allen Bauteilen, Wert ablesen.", G_VR]] },
    { aufgabe: "Du willst prüfen, ob ein geschlossener Schalter gut leitet.", r: "Spannung am geschlossenen Schalter messen, sie muss fast 0 V sein.", f: [["Spannung am offenen Schalter messen, sie muss fast 0 V sein.", "Am offenen Schalter liegt die Quellenspannung an. In welchem Zustand soll er leiten?"], ["Spannung am geschlossenen Schalter, sie muss gleich der Quellenspannung sein.", "Ein guter Leiter nimmt kaum Energie je Elektron auf. Wie groß ist dann die Spannung an ihm?"]] },
    { aufgabe: "Du willst prüfen, ob durch zwei gleiche parallele Lampen gleich viel Strom fließt.", r: "In jeden Zweig einen Strommesser in Reihe, Werte vergleichen.", f: [["In jeden Zweig einen Spannungsmesser in Reihe, Werte vergleichen.", G_U_FUER_I], ["Nur einen Strommesser in die Hauptleitung, Wert halbieren.", "So setzt du voraus, was du prüfen willst. Was musst du in jedem Zweig messen?"]] },
    { aufgabe: "Du willst zeigen, dass die Spannung an einer Lampe mit der Quellenspannung wächst.", r: "Quellenspannung erhöhen, jeweils Spannung parallel zur Lampe messen.", f: [["Quellenspannung erhöhen, jeweils Spannungsmesser in Reihe zur Lampe.", G_VR], ["Quellenspannung erhöhen und nur die Helligkeit beobachten.", "Die Helligkeit ist keine Spannung. Was musst du messen?"]] },
    { aufgabe: "Du willst prüfen, ob in einer Reihenschaltung aus Lampe und Motor überall derselbe Strom fließt.", r: "Strommesser in Reihe vor, zwischen und hinter Lampe und Motor.", f: [["Spannungsmesser parallel zur Lampe, zum Motor und zur Quelle.", G_U_FUER_I], ["Strommesser parallel zur Lampe und parallel zum Motor.", G_AP]] },
    { aufgabe: "Du willst messen, wie sich der Strom in der Hauptleitung ändert, wenn ein dritter paralleler Zweig dazukommt.", r: "Strommesser in Reihe in der Hauptleitung, vor und nach dem Zuschalten.", f: [["Strommesser in Reihe im neuen Zweig, vor und nach dem Zuschalten.", "Vor dem Zuschalten fließt im neuen Zweig gar kein Strom. Wo fließt der Gesamtstrom?"], ["Spannungsmesser in Reihe in der Hauptleitung, vor und nach dem Zuschalten.", G_U_FUER_I]] },
    { aufgabe: "Du willst die Spannung einer Batterie messen, während eine Lampe an ihr leuchtet.", r: "Spannungsmesser parallel zur Batterie, während die Lampe leuchtet.", f: [["Spannungsmesser in Reihe zur Batterie, während die Lampe leuchtet.", G_VR], ["Strommesser parallel zur Batterie, während die Lampe leuchtet.", "Ein Strommesser parallel schließt die Batterie kurz. Welches Gerät misst die Spannung?"]] },
  ];
  const v = pick(rng, versuche);
  return {
    intro: [{ t: "text", parts: [v.aufgabe] }],
    steps: [schritt("Welcher Messplan passt?", [wahl(rng, v.r, v.f.map(([txt, grund]) => FALSCH(txt, grund)))], "Welche Größen brauchst du für die Frage? Wie baut man dafür Strommesser und Spannungsmesser ein?", v.r)],
    context: `schalt-skizze 3 ${v.aufgabe.slice(9, 50)}`,
  };
}

/** schalt-lampen-ausfall (Katalog): Stufe 1 Aussage prüfen, Stufe 2 Wirkung auf die anderen Lampen (mit Plan), Stufe 3 begründen mit Knoten- und Maschenregel */
const AUSFALL_PRUEFEN: Frage[] = [
  { frage: "Jemand sagt: „Wenn in einer Reihenschaltung eine Lampe durchbrennt, leuchten die anderen weiter.“ Stimmt das?", richtig: "Nein, alle gehen aus.", falsch: [FALSCH("Ja, sie leuchten weiter.", "In Reihe gibt es nur einen Weg für den Strom. Was passiert, wenn er unterbrochen ist?"), FALSCH("Nur die nächste Lampe geht aus.", "In Reihe gibt es nur einen Weg für den Strom. Fließt dann noch irgendwo Strom?")], hint: "Wie viele Wege gibt es in einer Reihenschaltung für den Strom?", erklaerung: "In Reihe gibt es nur einen Weg. Ist er an einer Stelle unterbrochen, fließt nirgends mehr Strom." },
  { frage: "Jemand sagt: „Wenn in einer Parallelschaltung eine Lampe durchbrennt, gehen alle aus.“ Stimmt das?", richtig: "Nein, die anderen leuchten weiter.", falsch: [FALSCH("Ja, alle gehen aus.", "Jede Lampe hat einen eigenen Zweig. Ist der Weg durch die anderen Zweige unterbrochen?"), FALSCH("Ja, die Sicherung löst aus.", "Eine durchgebrannte Lampe lässt keinen Strom mehr durch. Wird der Strom dadurch größer?")], hint: "Hat jede Lampe einen eigenen Zweig?", erklaerung: "In der Parallelschaltung hat jede Lampe ihren eigenen Zweig. Die anderen Zweige bleiben geschlossen." },
  { frage: "Bei einer alten Lichterkette geht kein Lämpchen mehr, weil eines kaputt ist. Wie sind die Lämpchen geschaltet?", richtig: "In Reihe.", falsch: [FALSCH("Parallel.", "Dann würden die anderen Lämpchen weiterleuchten. Was passt zur Beobachtung?"), FALSCH("Das kann man nicht sagen.", "Alle gehen aus, wenn eines kaputt ist. Welche Schaltung passt dazu?")], hint: "Bei welcher Schaltung geht alles aus, wenn ein Bauteil fehlt?", erklaerung: "Alle gehen aus, also gibt es nur einen Weg: Die Lämpchen sind in Reihe geschaltet." },
  { frage: "Im Wohnzimmer ist eine Lampe kaputt, die anderen Lampen leuchten. Was folgt daraus?", richtig: "Die Lampen sind parallel geschaltet.", falsch: [FALSCH("Die Lampen sind in Reihe geschaltet.", "In Reihe würden alle ausgehen. Was passt zur Beobachtung?"), FALSCH("Die kaputte Lampe ist noch heil.", "Sie leuchtet nicht, sie ist kaputt. Welche Schaltung erklärt, dass die anderen leuchten?")], hint: "Bei welcher Schaltung leuchten die anderen Lampen weiter?", erklaerung: "Die anderen Lampen leuchten weiter, also hat jede einen eigenen Zweig: Sie sind parallel geschaltet." },
  { frage: "Jemand sagt: „Brennt in einer Parallelschaltung eine Lampe durch, leuchten die anderen heller.“ Stimmt das?", richtig: "Nein, sie leuchten gleich hell.", falsch: [FALSCH("Ja, sie bekommen mehr Strom.", "An den anderen Zweigen liegt dieselbe Spannung wie vorher. Ändert sich ihr Strom?"), FALSCH("Nein, sie leuchten dunkler.", "An den anderen Zweigen liegt dieselbe Spannung wie vorher. Ändert sich ihre Helligkeit?")], hint: "Ändert sich die Spannung an den anderen Zweigen?", erklaerung: "An jedem Zweig liegt weiter die volle Quellenspannung. Die anderen Lampen leuchten gleich hell." },
  { frage: "In einer Reihenschaltung wird eine Lampe aus der Fassung geschraubt. Was zeigt ein Strommesser im Kreis?", richtig: "0 A.", falsch: [FALSCH("Den halben Strom.", "Der Kreis ist an der Fassung unterbrochen. Kann dann noch ein Teil fließen?"), FALSCH("Den gleichen Strom wie vorher.", "Der Kreis ist an der Fassung unterbrochen. Fließt dann noch Strom?")], hint: "Ist der Kreis noch geschlossen, wenn eine Lampe fehlt?", erklaerung: "Der einzige Weg ist unterbrochen. Es fließt kein Strom mehr: 0 A." },
];
const AUSFALL_BEGRUENDEN: Frage[] = [
  { frage: "Zwei Lampen sind parallel. Eine fällt aus. Warum wird der Strom in der Zuleitung kleiner?", richtig: "Ein Zweigstrom fällt weg, die Summe sinkt.", falsch: [FALSCH("Die Spannung der Quelle sinkt.", "Die Quelle bleibt dieselbe. Was sagt die Knotenregel über den Strom in der Zuleitung?"), FALSCH("Die andere Lampe braucht weniger Strom.", "An der anderen Lampe liegt dieselbe Spannung wie vorher. Was sagt die Knotenregel?")], hint: "Der Strom in der Zuleitung ist die Summe der Zweigströme. Was fehlt jetzt?", erklaerung: "Nach der Knotenregel ist der Strom in der Zuleitung die Summe der Zweigströme. Fällt ein Zweig weg, wird sie kleiner." },
  { frage: "Zwei Lampen sind parallel. Eine fällt aus. Warum leuchtet die andere gleich hell?", richtig: "An ihr liegt weiter die volle Spannung.", falsch: [FALSCH("Sie bekommt den Strom der kaputten Lampe dazu.", "Der Strom einer Lampe hängt von der Spannung an ihr ab. Ändert sich diese Spannung?"), FALSCH("Die Quelle gibt dann weniger Energie ab.", "Die Energie je Elektron in diesem Zweig bleibt gleich. Was gilt für die Spannung?")], hint: "Was sagt die Maschenregel über die Spannung an einem Zweig der Parallelschaltung?", erklaerung: "Jeder Zweig liegt direkt an der Quelle. Die Spannung an der Lampe bleibt gleich, also auch ihre Helligkeit." },
  { frage: "Drei Lampen sind in Reihe. Die mittlere brennt durch. Wo misst man die volle Quellenspannung?", richtig: "An der durchgebrannten Lampe.", falsch: [FALSCH("An den beiden heilen Lampen.", "Es fließt kein Strom. Geben die Elektronen in den heilen Lampen dann Energie ab?"), FALSCH("Nirgends, alles ist 0 V.", "Die Quelle hat weiter Spannung. Wo liegt sie an, wenn der Kreis unterbrochen ist?")], hint: "Wo ist der Kreis unterbrochen? Dort liegt die Spannung der Quelle an.", erklaerung: "Ohne Strom geben die heilen Lampen keine Energie ab (0 V). Die ganze Quellenspannung liegt an der Unterbrechung." },
  { frage: "Zwei gleiche Lampen sind in Reihe an 12 V. Eine wird mit einem Draht überbrückt. Warum leuchtet die andere heller?", richtig: "Sie bekommt jetzt die vollen 12 V.", falsch: [FALSCH("Sie bekommt jetzt weniger Spannung.", "Am Draht geben die Elektronen fast keine Energie ab. Wo geben sie sie jetzt ab?"), FALSCH("Die Quelle hat jetzt 24 V.", "Die Quelle bleibt bei 12 V. Wie verteilt sich ihre Spannung jetzt?")], hint: "Wie verteilt sich die Quellenspannung, wenn eine Lampe überbrückt ist?", erklaerung: "Am Draht fällt fast keine Spannung ab. Die ganze Quellenspannung liegt nun an der einen Lampe, sie leuchtet heller." },
  { frage: "L_1 liegt in der Hauptleitung, dahinter L_2 parallel zu L_3. L_2 fällt aus. Warum leuchtet L_3 weiter?", richtig: "Über L_1 und L_3 bleibt ein Weg.", falsch: [FALSCH("L_3 hat eine eigene Quelle.", "Es gibt nur eine Quelle. Gibt es noch einen geschlossenen Weg?"), FALSCH("L_3 liegt in Reihe zu L_2.", "L_2 und L_3 liegen parallel. Gibt es noch einen geschlossenen Weg?")], hint: "Gibt es noch einen geschlossenen Weg von der Quelle durch L_1 zurück zur Quelle?", erklaerung: "Der Weg durch L_1 und L_3 bleibt geschlossen. Nur der Zweig mit L_2 ist unterbrochen." },
  { frage: "L_1 liegt in der Hauptleitung, dahinter L_2 parallel zu L_3. L_1 fällt aus. Warum gehen alle Lampen aus?", richtig: "L_1 unterbricht den einzigen Zugang.", falsch: [FALSCH("L_2 und L_3 hängen an L_1 als Quelle.", "L_1 ist eine Lampe, keine Quelle. Warum fließt kein Strom mehr?"), FALSCH("Nur L_1 geht aus.", "Durch L_1 müssen alle Elektronen. Was folgt, wenn sie unterbrochen ist?")], hint: "Durch welche Lampe müssen alle Elektronen fließen?", erklaerung: "Alle Elektronen müssen durch L_1. Ist sie unterbrochen, fließt in keinem Zweig mehr Strom." },
];

function schaltLampenAusfall(level: Level, rng: Rng): Gen {
  if (level === 2) {
    // Zweige: Liste von Lampengruppen in Reihe; haupt = Lampe in der Hauptleitung (oder keine)
    const art = pick(rng, ["reihe2", "reihe3", "par2", "par3", "haupt", "zweigreihe"] as const);
    let aufbau: SchaltAufbau, alle: string[], weiter: (aus: string) => string[];
    if (art === "reihe2" || art === "reihe3") {
      alle = art === "reihe2" ? ["L_1", "L_2"] : ["L_1", "L_2", "L_3"];
      aufbau = reiheAufbau(alle.map((n) => lampe(n)));
      weiter = () => [];
    } else if (art === "par2" || art === "par3") {
      alle = art === "par2" ? ["L_1", "L_2"] : ["L_1", "L_2", "L_3"];
      aufbau = parallelAufbau(alle.map((n) => [lampe(n)] as [Teil]), lampe(alle[0]!));
      weiter = (aus) => alle.filter((n) => n !== aus);
    } else if (art === "haupt") {
      alle = ["L_1", "L_2", "L_3"];
      aufbau = parallelAufbau([[lampe("L_2")], [lampe("L_3")]], lampe("L_1"));
      weiter = (aus) => (aus === "L_1" ? [] : alle.filter((n) => n !== aus));
    } else {
      alle = ["L_1", "L_2", "L_3"];
      aufbau = parallelAufbau([[lampe("L_1"), lampe("L_2")], [lampe("L_3")]], lampe("L_1"));
      weiter = (aus) => (aus === "L_3" ? ["L_1", "L_2"] : ["L_3"]);
    }
    const aus = pick(rng, alle);
    const andere = alle.filter((n) => n !== aus);
    const an = weiter(aus);
    const text = (liste: string[]) => (liste.length === 0 ? "Alle anderen Lampen gehen aus." : liste.length === andere.length ? "Alle anderen Lampen leuchten weiter." : `Nur ${liste.join(" und ")} ${liste.length === 1 ? "leuchtet" : "leuchten"} weiter.`);
    const richtig = text(an);
    const kandidaten = [text([]), text(andere), ...andere.map((n) => text([n]))].filter((t, i, a) => t !== richtig && a.indexOf(t) === i);
    const falsch = shuffled(rng, kandidaten).slice(0, 2);
    return {
      intro: [{ t: "text", parts: [`Im Schaltplan fällt Lampe ${aus} aus.`] }, plan(aufbau)],
      steps: [schritt("Was passiert mit den anderen Lampen?", [wahl(rng, richtig, falsch.map((t) => FALSCH(t, `Verfolge die Wege von der Quelle aus: Welche führen nicht durch ${aus}?`)))], `Suche alle geschlossenen Wege von der Quelle zurück zur Quelle, die nicht durch ${aus} führen.`,
        an.length === 0 ? `Alle Wege führen durch ${aus}. Ist ${aus} unterbrochen, fließt nirgends mehr Strom.` : `Es gibt noch einen geschlossenen Weg durch ${an.join(" und ")}. ${an.length === andere.length ? "Alle anderen Lampen" : an.join(" und ")} ${an.length === 1 ? "leuchtet" : "leuchten"} weiter.`)],
      context: `schalt-lampen-ausfall 2 ${art} ${aus}`,
    };
  }
  return poolAufgabe(level === 1 ? AUSFALL_PRUEFEN : AUSFALL_BEGRUENDEN, rng, `schalt-lampen-ausfall ${level}`);
}

// ---------------------------------------------------------------------------
// 5.4 Schaltungen im Haushalt

/** haushalt-parallel (Katalog): Stufe 1 Aussage wählen, Stufe 2 Schaltung im Plan erkennen, Stufe 3 Reihenschaltung im Haus: Folgen begründen */
const HAUS_AUSSAGE: Frage[] = [
  { frage: "Warum sind die Geräte im Haus parallel geschaltet?", richtig: "Jedes bekommt die volle Spannung.", falsch: [FALSCH("Damit sie sich die Spannung teilen.", "Jedes Gerät ist für 230 V gebaut. Wie viel Spannung braucht es also?"), FALSCH("Damit weniger Strom fließt.", "Parallel addieren sich die Ströme. Was ist der Vorteil für jedes Gerät?")], hint: "Für welche Spannung ist jedes Gerät im Haus gebaut?", erklaerung: "Parallel liegt jedes Gerät direkt an der Netzspannung und bekommt die vollen 230 V." },
  { frage: "Warum kann man im Haus jede Lampe einzeln einschalten?", richtig: "Jede hat einen eigenen Zweig mit Schalter.", falsch: [FALSCH("Alle hängen in einer Reihe.", "In Reihe würde ein Schalter alle Lampen schalten. Wie sind sie also angeschlossen?"), FALSCH("Jede hat eine eigene Batterie.", "Alle hängen am selben Netz. Wie sind sie also angeschlossen?")], hint: "Was müsste in Reihe passieren, wenn man einen Schalter öffnet?", erklaerung: "Jede Lampe liegt in einem eigenen Zweig. Der Schalter in diesem Zweig schaltet nur sie." },
  { frage: "Ein Toaster und ein Wasserkocher laufen an derselben Steckdosenleiste. Was gilt?", richtig: "Beide liegen parallel an 230 V.", falsch: [FALSCH("Beide teilen sich die 230 V.", "Dann würde keines richtig funktionieren. Wie sind sie an der Leiste angeschlossen?"), FALSCH("Beide liegen in Reihe.", "Dann ginge der Toaster aus, wenn man den Wasserkocher ausschaltet. Wie sind sie angeschlossen?")], hint: "Wie sind die Steckplätze einer Steckdosenleiste miteinander verbunden?", erklaerung: "Die Steckplätze sind parallel verbunden. Jedes Gerät liegt an den vollen 230 V." },
  { frage: "Im Flur geht eine Lampe kaputt. Was passiert mit dem Kühlschrank in der Küche?", richtig: "Er läuft weiter.", falsch: [FALSCH("Er geht aus.", "Kühlschrank und Lampe liegen in verschiedenen Zweigen. Wird der Zweig des Kühlschranks unterbrochen?"), FALSCH("Er läuft schneller.", "An seinem Zweig liegt weiter die Netzspannung. Ändert sich etwas für ihn?")], hint: "Liegen Lampe und Kühlschrank im selben Zweig?", erklaerung: "Jedes Gerät hat einen eigenen Zweig. Der Kühlschrank bekommt weiter die volle Spannung." },
  { frage: "Was geschieht mit dem Strom in der Zuleitung zum Haus, wenn man ein weiteres Gerät einschaltet?", richtig: "Er wird größer.", falsch: [FALSCH("Er wird kleiner.", "Ein weiterer Zweig kommt dazu. Was sagt die Knotenregel über die Summe?"), FALSCH("Er bleibt gleich.", "Ein weiterer Zweig kommt dazu. Was sagt die Knotenregel über die Summe?")], hint: "Der Strom in der Zuleitung ist die Summe der Zweigströme. Was kommt dazu?", erklaerung: "Nach der Knotenregel addieren sich die Ströme aller Zweige. Mit jedem Gerät wird der Strom in der Zuleitung größer." },
  { frage: "Welche Spannung liegt an einer Lampe im Haus, wenn gleichzeitig der Fernseher läuft?", richtig: "Die vollen 230 V.", falsch: [FALSCH("Die Hälfte, also 115 V.", "Lampe und Fernseher liegen parallel. Teilen sie sich die Spannung?"), FALSCH("Weniger, je mehr Geräte laufen.", "Jedes Gerät liegt direkt an der Netzspannung. Ändert sich daran etwas?")], hint: "Wie sind Lampe und Fernseher geschaltet? Was gilt dann für die Spannung?", erklaerung: "Alle Geräte liegen parallel an der Netzspannung. An der Lampe liegen die vollen 230 V." },
];
const HAUS_REIHE: Frage[] = [
  { frage: "Was wäre, wenn alle Geräte im Haus in Reihe geschaltet wären? Ein Gerät wird ausgeschaltet.", richtig: "Alle anderen gingen auch aus.", falsch: [FALSCH("Nur dieses Gerät ginge aus.", "In Reihe gibt es nur einen Weg. Was passiert, wenn er an einer Stelle unterbrochen ist?"), FALSCH("Die anderen liefen schneller.", "In Reihe gibt es nur einen Weg. Fließt nach dem Ausschalten noch Strom?")], hint: "Wie viele Wege gibt es in einer Reihenschaltung?", erklaerung: "In Reihe gibt es nur einen Weg. Wird er an einem Gerät unterbrochen, steht alles still." },
  { frage: "Was wäre, wenn Kühlschrank und Herd in Reihe am Netz hingen?", richtig: "Keines bekäme die vollen 230 V.", falsch: [FALSCH("Beide bekämen die vollen 230 V.", "In Reihe teilen sich die Geräte die Spannung. Bekommt dann jedes 230 V?"), FALSCH("Sie bekämen zusammen 460 V.", "Die Netzspannung bleibt 230 V. Wie verteilt sie sich in Reihe?")], hint: "Wie verteilt sich die Spannung in einer Reihenschaltung?", erklaerung: "In Reihe teilen sich die Geräte die 230 V. Keines bekäme die Spannung, für die es gebaut ist." },
  { frage: "Was wäre, wenn die Lampen im Haus in Reihe hingen und eine durchbrennt?", richtig: "Alle Lampen gingen aus.", falsch: [FALSCH("Nur die kaputte Lampe ginge aus.", "In Reihe gibt es nur einen Weg. Was passiert, wenn er unterbrochen ist?"), FALSCH("Die anderen leuchteten heller.", "In Reihe gibt es nur einen Weg. Fließt nach dem Durchbrennen noch Strom?")], hint: "Wie viele Wege gibt es in einer Reihenschaltung?", erklaerung: "Der einzige Weg wäre unterbrochen. Alle Lampen gingen aus, bis man die kaputte findet." },
  { frage: "Warum könnte man in einer Reihenschaltung im Haus nicht nur den Toaster einschalten?", richtig: "Strom fließt nur, wenn alle eingeschaltet sind.", falsch: [FALSCH("Der Toaster wäre zu schwach.", "Es geht um den Weg des Stroms. Was müsste in Reihe alles geschlossen sein?"), FALSCH("Doch, das ginge problemlos.", "In Reihe gibt es nur einen Weg. Was müsste alles geschlossen sein, damit Strom fließt?")], hint: "Was muss in einer Reihenschaltung alles geschlossen sein, damit Strom fließt?", erklaerung: "In Reihe fließt nur Strom, wenn alle Schalter geschlossen sind. Ein Gerät allein könnte man nicht betreiben." },
  { frage: "Was wäre, wenn man in einer Reihenschaltung im Haus ein weiteres Gerät dazuschaltet?", richtig: "Alle bekämen weniger Spannung.", falsch: [FALSCH("Alle bekämen mehr Spannung.", "In Reihe teilen sich die Geräte die Netzspannung. Was passiert, wenn eines dazukommt?"), FALSCH("Nichts würde sich ändern.", "In Reihe teilen sich die Geräte die Netzspannung. Ändert sich das, wenn eines dazukommt?")], hint: "Wie viele Geräte teilen sich in Reihe die Netzspannung?", erklaerung: "In Reihe müsste sich die Netzspannung auf noch mehr Geräte verteilen. Jedes bekäme weniger." },
  { frage: "Warum ist eine Reihenschaltung für die Hausinstallation unpraktisch?", richtig: "Geräte wären nicht einzeln schaltbar.", falsch: [FALSCH("Sie braucht mehr Kabel.", "Eine Reihenschaltung braucht eher weniger Kabel. Was ist der eigentliche Nachteil?"), FALSCH("Sie ist zu teuer.", "Es geht um die Funktion. Was könnte man in Reihe nicht tun?")], hint: "Was könnte man in einer Reihenschaltung nicht tun, was man im Haus ständig tut?", erklaerung: "In Reihe könnte man kein Gerät einzeln schalten, und jedes bekäme nur einen Teil der Spannung." },
];

function haushaltParallel(level: Level, rng: Rng): Gen {
  if (level === 2) {
    const paare: { g1: Teil; g2: Teil; text: string }[] = [
      { g1: lampe("L"), g2: { art: "motor", name: "M" }, text: "Eine Lampe L und ein Ventilator mit Motor M" },
      { g1: lampe("L_1"), g2: lampe("L_2"), text: "Zwei Lampen L_1 und L_2" },
      { g1: { art: "widerstand", name: "H" }, g2: lampe("L"), text: "Eine Heizung H und eine Lampe L" },
      { g1: { art: "motor", name: "M" }, g2: { art: "widerstand", name: "H" }, text: "Ein Mixer mit Motor M und ein Wasserkocher mit Heizdraht H" },
      { g1: lampe("L"), g2: { art: "widerstand", name: "H" }, text: "Eine Leselampe L und ein Heizlüfter H" },
      { g1: { art: "motor", name: "M_1" }, g2: { art: "motor", name: "M_2" }, text: "Zwei Ventilatoren mit den Motoren M_1 und M_2" },
      { g1: lampe("L_1"), g2: { art: "motor", name: "M" }, text: "Eine Deckenlampe L_1 und eine Dunstabzugshaube mit Motor M" },
    ];
    const p0 = pick(rng, paare);
    const s1: Teil = { art: "schalter", name: "S_1" }, s2: Teil = { art: "schalter", name: "S_2" };
    const falsche = sample(rng, [
      { karte: plan(reiheAufbau([s1, p0.g1, p0.g2])), ok: false, grund: "Hier liegen beide Geräte in Reihe. Bekommt jedes die volle Spannung? Kann man eines allein einschalten?" },
      { karte: plan(parallelAufbau([[p0.g1], [p0.g2]], s1)), ok: false, grund: "Hier schaltet ein Schalter in der Hauptleitung beide Geräte gemeinsam. Ist jedes einzeln schaltbar?" },
      { karte: plan(parallelAufbau([[s1, p0.g1], [p0.g2]], p0.g1)), ok: false, grund: "Hier hat nur ein Gerät einen eigenen Schalter. Kann man auch das andere einzeln ausschalten?" },
    ], 2);
    return {
      intro: [{ t: "text", parts: [`${p0.text} sollen im Haus angeschlossen werden. Jedes Gerät soll einzeln schaltbar sein und die volle Spannung bekommen.`] }],
      steps: [schritt("Welcher Schaltplan passt dazu?", [kartenWahl(rng, [{ karte: plan(parallelAufbau([[s1, p0.g1], [s2, p0.g2]], p0.g1)), ok: true }, ...falsche], "Plan")],
        "Jedes Gerät braucht einen eigenen Zweig an der Quelle und einen eigenen Schalter in diesem Zweig.", "Richtig ist der Plan mit zwei parallelen Zweigen, in jedem ein Gerät und ein eigener Schalter.")],
      context: `haushalt-parallel 2 ${p0.text.slice(0, 20)} ${falsche.map((f) => f.grund.slice(5, 15)).join("|")}`,
    };
  }
  return poolAufgabe(level === 1 ? HAUS_AUSSAGE : HAUS_REIHE, rng, `haushalt-parallel ${level}`);
}

/** haushalt-sicherung (Katalog): Stufe 1 Wirkung der Sicherung, Stufe 2 Gesamtstrom aus Teilströmen, Stufe 3 Überlastung beurteilen */
const SICHERUNG_WIRKUNG: Frage[] = [
  { frage: "Was macht eine Sicherung im Stromkreis?", richtig: "Sie unterbricht bei zu großem Strom.", falsch: [FALSCH("Sie macht den Strom größer.", "Eine Sicherung soll schützen. Was tut sie, wenn der Strom zu groß wird?"), FALSCH("Sie speichert Energie für später.", "Eine Sicherung ist kein Speicher. Was tut sie, wenn der Strom zu groß wird?")], hint: "Wovor schützt eine Sicherung die Leitungen?", erklaerung: "Wird der Strom zu groß, unterbricht die Sicherung den Stromkreis, bevor die Leitungen zu heiß werden." },
  { frage: "Warum braucht man im Haus Sicherungen?", richtig: "Zu großer Strom macht Leitungen heiß.", falsch: [FALSCH("Damit die Geräte heller leuchten.", "Eine Sicherung ändert nichts an der Helligkeit. Was kann bei zu großem Strom passieren?"), FALSCH("Damit weniger Energie übertragen wird.", "Im Normalbetrieb merkt man die Sicherung gar nicht. Was kann bei zu großem Strom passieren?")], hint: "Was passiert mit einer Leitung, durch die ein zu großer Strom fließt?", erklaerung: "Ein zu großer Strom erwärmt die Leitungen stark. Die Sicherung schaltet vorher ab und verhindert einen Brand." },
  { frage: "Was ist nach dem Auslösen einer Sicherung mit dem Stromkreis?", richtig: "Er ist unterbrochen.", falsch: [FALSCH("Er führt doppelten Strom.", "Die Sicherung soll schützen. Was tut sie mit dem Stromkreis?"), FALSCH("Er läuft normal weiter.", "Dann hätte die Sicherung nichts bewirkt. Was tut sie mit dem Stromkreis?")], hint: "Was ist die Aufgabe einer Sicherung, wenn sie auslöst?", erklaerung: "Die Sicherung trennt den Stromkreis. Alle Geräte darin sind ohne Strom." },
  { frage: "Warum darf man eine Sicherung nie mit einem Draht überbrücken?", richtig: "Dann fehlt der Schutz vor Überlastung.", falsch: [FALSCH("Der Draht leitet schlechter.", "Ein Draht leitet gut. Was passiert dann bei zu großem Strom?"), FALSCH("Dann fließt gar kein Strom mehr.", "Ein Draht leitet. Was fehlt dann bei zu großem Strom?")], hint: "Was passiert bei zu großem Strom, wenn keine Sicherung mehr da ist?", erklaerung: "Ohne Sicherung schaltet bei Überlastung niemand ab. Die Leitungen können überhitzen und brennen." },
  { frage: "Warum gibt es im Verteilerkasten mehrere Sicherungen?", richtig: "Jede schützt einen eigenen Stromkreis.", falsch: [FALSCH("Damit der Strom größer wird.", "Sicherungen begrenzen den Strom. Was ist der Vorteil von mehreren?"), FALSCH("Damit alle zugleich auslösen.", "Gerade das soll nicht passieren. Was ist der Vorteil von mehreren?")], hint: "Was ist besser: Bei Überlastung fällt das ganze Haus aus oder nur ein Raum?", erklaerung: "Jede Sicherung schützt einen Stromkreis, etwa die Küche. Bei Überlastung fällt nur dieser aus." },
  { frage: "Eine Sicherung löst aus. Was sollte man tun, bevor man sie wieder einschaltet?", richtig: "Die Ursache suchen und beheben.", falsch: [FALSCH("Sofort wieder einschalten.", "Die Ursache ist dann noch da. Was würde passieren?"), FALSCH("Eine stärkere Sicherung einbauen.", "Dann wären die Leitungen nicht mehr geschützt. Was ist richtig?")], hint: "Was passiert, wenn die Ursache der Überlastung noch besteht?", erklaerung: "Erst die Ursache beheben, etwa ein Gerät ausstecken. Sonst löst die Sicherung gleich wieder aus." },
];
const GERAETE_I = [
  { name: "Wasserkocher", I: 9 }, { name: "Toaster", I: 4 }, { name: "Kaffeemaschine", I: 5 }, { name: "Heizlüfter", I: 9 }, { name: "Föhn", I: 8 },
  { name: "Staubsauger", I: 6 }, { name: "Bügeleisen", I: 8 }, { name: "Mikrowelle", I: 5 }, { name: "Fernseher", I: 0.5 }, { name: "Lampe", I: 0.3 },
  { name: "Laptop", I: 0.4 }, { name: "Spielkonsole", I: 1 }, { name: "Drucker", I: 1.5 }, { name: "Waschmaschine", I: 9 },
];
const UEBERLAST: { geraete: { name: string; I: number }[]; sicherung: number }[] = [
  { geraete: [{ name: "Wasserkocher", I: 9 }, { name: "Toaster", I: 4 }, { name: "Kaffeemaschine", I: 5 }], sicherung: 16 },
  { geraete: [{ name: "Heizlüfter", I: 9 }, { name: "Föhn", I: 8 }], sicherung: 16 },
  { geraete: [{ name: "Fernseher", I: 0.5 }, { name: "Lampe", I: 0.3 }, { name: "Spielkonsole", I: 1 }], sicherung: 10 },
  { geraete: [{ name: "Staubsauger", I: 6 }, { name: "Bügeleisen", I: 8 }], sicherung: 10 },
  { geraete: [{ name: "Waschmaschine", I: 9 }, { name: "Wäschetrockner", I: 10 }], sicherung: 16 },
  { geraete: [{ name: "Laptop", I: 0.4 }, { name: "Drucker", I: 1.5 }, { name: "Schreibtischlampe", I: 0.2 }], sicherung: 10 },
  { geraete: [{ name: "Mikrowelle", I: 5 }, { name: "Wasserkocher", I: 9 }], sicherung: 16 },
  { geraete: [{ name: "Heizlüfter", I: 9 }, { name: "Lampe", I: 0.3 }], sicherung: 10 },
];

function haushaltSicherung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return poolAufgabe(SICHERUNG_WIRKUNG, rng, `haushalt-sicherung 1`);
  }
  if (level === 2) {
    const varianten = [
      { I1: 0.5, I2: 1, I3: 1.5 },
      { I1: 1, I2: 1.5, I3: 2 },
      { I1: 2, I2: 2, I3: 2 },
      { I1: 0.5, I2: 0.5, I3: 1 },
      { I1: 1.5, I2: 2, I3: 2.5 },
      { I1: 3, I2: 4, I3: 5 },
      { I1: 0.8, I2: 1.2, I3: 1.6 },
      { I1: 2.5, I2: 3.5, I3: 4 },
      { I1: 1, I2: 1, I3: 1 },
      { I1: 4, I2: 5, I3: 6 },
      { I1: 0.5, I2: 2, I3: 3 },
      { I1: 1.5, I2: 1.5, I3: 1.5 },
      { I1: 2, I2: 3, I3: 4 },
      { I1: 0.7, I2: 1.3, I3: 1.8 },
      { I1: 5, I2: 5, I3: 5 },
      { I1: 1.2, I2: 2.2, I3: 3.2 },
      { I1: 6, I2: 7, I3: 8 },
      { I1: 0.5, I2: 0.5, I3: 0.5 },
      { I1: 8, I2: 9, I3: 10 },
      { I1: 1.5, I2: 2.5, I3: 3.5 },
    ];
    const v = pick(rng, varianten);
    return rechne({
      kontext: `haushalt-sicherung 2 ${v.I1}${v.I2}${v.I3}`,
      aufgabe: `Drei Geräte hängen an einer Steckdosenleiste. Sie ziehen $${deutsch(v.I1)}$ A, $${deutsch(v.I2)}$ A und $${deutsch(v.I3)}$ A. Wie groß ist der Gesamtstrom?`,
      gegeben: [G("I_1", "Strom des ersten Geräts", v.I1, "A"), G("I_2", "Strom des zweiten Geräts", v.I2, "A"), G("I_3", "Strom des dritten Geräts", v.I3, "A")],
      gesucht: ["I", "Gesamtstrom", "A"],
      formel: F("I = I_1 + I_2 + I_3", "I_1 + I_2 + I_3", ["I", "I_1", "I_2", "I_3"], [FALSCH("I = I_1 − I_2 − I_3", "Die Ströme werden addiert."), FALSCH("I = I_1 · I_2 · I_3", "Ströme werden nicht multipliziert.")]),
      antwort: "Der Gesamtstrom beträgt {wert}.",
      zusammen: true,
      umrechnen: false,
      tipp: "Am Knoten addieren sich die hineinfließenden Ströme.",
    } as Rechnung, level, rng);
  }
  // Stufe 3: Überlastung beurteilen
  const fall = rng() < 0.4 ? pick(rng, UEBERLAST) : { geraete: sample(rng, GERAETE_I, pick(rng, [2, 3])), sicherung: pick(rng, [10, 16]) };
  const summe = Math.round(fall.geraete.reduce((s, g) => s + g.I, 0) * 10) / 10;
  const loest = summe > fall.sicherung;
  return {
    intro: [{ t: "text", parts: [`An einer Steckdose mit ${fall.sicherung}-A-Sicherung laufen gleichzeitig: ${fall.geraete.map((g) => `${g.name} (${deutsch(g.I)} A)`).join(", ")}.`] }],
    steps: [
      schritt("Wie groß ist der Strom in der Zuleitung?", [zahlFeld(summe, "A", { label: "$I =$", relTolerance: 0.01, units: ["A", "mA"] })], "Die Geräte liegen parallel. Was sagt die Knotenregel über den Strom in der Zuleitung?", `$I = ${fall.geraete.map((g) => `${deutsch(g.I)}\\,\\mathsf{A}`).join(" + ")} = ${deutsch(summe)}\\,\\mathsf{A}$`),
      schritt("Löst die Sicherung aus?", [wahl(rng, loest ? "Ja, die Sicherung löst aus." : "Nein, die Sicherung hält.", [
        FALSCH(loest ? "Nein, die Sicherung hält." : "Ja, die Sicherung löst aus.", `Vergleiche genau: Ist ${deutsch(summe)} A größer oder kleiner als ${fall.sicherung} A?`),
        FALSCH("Das hängt nur vom stärksten Gerät ab.", "Durch die Zuleitung fließt der Strom aller Geräte zusammen. Worauf reagiert die Sicherung also?"),
      ])], "Vergleiche den Strom in der Zuleitung mit dem Wert der Sicherung.", loest ? `${deutsch(summe)} A sind mehr als ${fall.sicherung} A: Die Sicherung löst aus. Ein Gerät muss an einen anderen Stromkreis.` : `${deutsch(summe)} A sind weniger als ${fall.sicherung} A: Die Sicherung hält.`),
    ],
    context: `haushalt-sicherung 3 ${fall.geraete.map((g) => g.name).join(",")}`,
  };
}
export const phy8ElektrikBlocks: BlockDef[] = [
  block("spannung-symbol-einheit", spannungSymbolEinheit),
  block("spannung-groessenordnung", spannungGroessenordnung),
  block("spannung-energie-je-elektron", spannungEnergieJeElektron),
  block("spannung-quelle-verbraucher", spannungQuelleVerbraucher),
  block("spannung-messen-einsetzen", spannungMessenEinsetzen),
  block("spannung-ablesen", spannungAblesen),
  block("widerstand-symbol-einheit", widerstandSymbolEinheit),
  block("widerstand-modell", widerstandModell),
  block("widerstand-definition", widerstandDefinition, WTR),
  block("widerstand-umstellen", widerstandUmstellen, WTR),
  block("widerstand-kennlinie-lesen", widerstandKennlinieLesen, WTR),
  block("widerstand-kennlinie-aufnehmen", widerstandKennlinieAufnehmen, WTR),
  block("widerstand-ohm-gueltig", widerstandOhmGueltig),
  block("widerstand-ohm-rechnen", widerstandOhmRechnen, WTR),
  block("schalt-reihe-parallel", schaltReiheParallel),
  block("schalt-knoten", schaltKnoten, WTR),
  block("schalt-knoten-modell", schaltKnotenModell),
  block("schalt-masche", schaltMasche, WTR),
  block("schalt-masche-modell", schaltMascheModell),
  block("schalt-skizze", schaltSkizze),
  block("schalt-lampen-ausfall", schaltLampenAusfall),
  block("haushalt-parallel", haushaltParallel),
  block("haushalt-sicherung", haushaltSicherung, WTR),
];