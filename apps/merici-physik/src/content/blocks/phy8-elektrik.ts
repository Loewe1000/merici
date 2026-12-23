// Physik Jahrgang 8, Kapitel 5 „Elektrik 1b“ nach KATALOG-JG07-08.md.
// Die Zahlen rechnen die Formate (ggfra, messreihe, rechenformate), nicht der Generator.
// Stoffgrenze: kein P = U · I, keine elektrische Leistung, kein kWh.
import type { BlockDef, Content, Level, Rng, SchaltArt, SchaltAufbau, SchaltDraht, SchaltFest, SchaltStruktur, SchaltSzenario, SkalaGeraet } from "../types";
import { anfangsZustand, berechne, gesamtnetz, leuchtende } from "../physik/schaltplan";
import { einheitUmrechnen, schaetzen, zehnerpotenzVorsatz } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { koerbe } from "./phy5-kit";
import { selectGap, zahlGap } from "../physik/formatkit";
import { between, block, deutsch, F, frage, G, pick, poolAufgabe, rechne, sample, shuffled, schritt, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
const FALSCH = (text: string, grund: string) => ({ text, grund, gleichung: text });

// ---------------------------------------------------------------------------
// Schaltpläne (Anzeige)

type Teil = { art: SchaltArt; name?: string };
const fest = (t: Teil, x: number, y: number, dreh: 0 | 90 | 180 | 270): SchaltFest => ({ art: t.art, x, y, dreh, ...(t.name ? { name: t.name } : {}) });

/** Jeder Bauteilname darf im Plan nur einmal stehen; der Selbsttest erzeugt alle Aufgaben und stößt so auf Doppelte */
function eindeutig(aufbau: SchaltAufbau): SchaltAufbau {
  const namen = aufbau.fest!.flatMap((t) => (t.name ? [t.name] : []));
  if (new Set(namen).size !== namen.length) throw new Error(`doppelter Bauteilname im Schaltplan: ${namen.join(", ")}`);
  return aufbau;
}

function reiheAufbau(teile: Teil[]): SchaltAufbau {
  const k = teile.length;
  const f: SchaltFest[] = [{ art: "quelle", x: 0, y: 0, dreh: 90, name: "B" }];
  const drahte: SchaltDraht[] = [[0, 0, 1, 0]];
  teile.forEach((t, i) => {
    const letzt = i === k - 1;
    f.push(fest(t, letzt ? 3 * k : 2 + 3 * i, 0, letzt ? 90 : 0));
    drahte.push(letzt ? [i + 1, 1, 0, 1] : [i + 1, 1, i + 2, 0]);
  });
  return eindeutig({ breite: 3 * k + 1, hoehe: 3, fest: f, drahte });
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
  return eindeutig({ breite: abstand * zweige.length + 1, hoehe: 6, fest: f, drahte });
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
  { name: "Spannung", zeichen: "U", einheit: "V", zur: "zur Spannung", die: "die Spannung" },
  { name: "Stromstärke", zeichen: "I", einheit: "A", zur: "zur Stromstärke", die: "die Stromstärke" },
  { name: "Widerstand", zeichen: "R", einheit: "Ω", zur: "zum Widerstand", die: "den Widerstand" },
  { name: "Energie", zeichen: "E", einheit: "J", zur: "zur Energie", die: "die Energie" },
  { name: "Masse", zeichen: "m", einheit: "kg", zur: "zur Masse", die: "die Masse" },
  { name: "Zeit", zeichen: "t", einheit: "s", zur: "zur Zeit", die: "die Zeit" },
  { name: "Länge", zeichen: "l", einheit: "m", zur: "zur Länge", die: "die Länge" },
];

/** Stufe 1: die Pflichtgröße ist immer dabei; erst Formelzeichen, dann Einheit zuordnen */
function zeichenUndEinheit(pflicht: string, rng: Rng, hintEinheit: string, kontext: string): Gen {
  const p = EINHEITEN.find((g) => g.name === pflicht)!;
  const paare = shuffled(rng, [p, ...sample(rng, EINHEITEN.filter((g) => g.name !== pflicht), 3)]);
  const zuordnen = (rechts: string[], meldung: (g: (typeof EINHEITEN)[number], falsch: (typeof EINHEITEN)[number]) => string): Content =>
    ({ t: "match", left: paare.map((g) => g.name), right: rechts, answer: paare.map((_, i) => i), mistakes: paare.flatMap((g, left) => paare.map((x, right) => ({ x, right })).filter((r) => r.right !== left).map((r) => ({ left, right: r.right, message: meldung(g, r.x) }))) }) as Content;
  return {
    intro: [{ t: "text", parts: ["Jede physikalische Größe hat ein Formelzeichen und eine Einheit."] }],
    steps: [
      schritt("Verbinde jede Größe mit ihrem Formelzeichen.", [zuordnen(paare.map((g) => `$${g.zeichen}$`), (g, x) => `$${x.zeichen}$ steht für eine andere Größe, nicht für ${g.die}.`)],
        "Welche Buchstaben kennst du aus Formeln, und wofür stehen sie dort?", paare.map((g) => `${g.name}: $${g.zeichen}$`).join(", ")),
      schritt("Verbinde jede Größe mit ihrer Einheit.", [zuordnen(paare.map((g) => g.einheit), (g, x) => `$${x.einheit}$ gehört zu einer anderen Größe, nicht ${g.zur}.`)],
        hintEinheit, paare.map((g) => `${g.name}: $${g.einheit}$`).join(", ")),
    ],
    context: `${kontext} 1 ${paare.map((g) => g.zeichen).join("")}`,
  };
}

function spannungSymbolEinheit(level: Level, rng: Rng): Gen {
  if (level === 1) return zeichenUndEinheit("Spannung", rng, "Viele Einheiten sind nach Forschern benannt. Welchen Namen kennst du von Batterien und Steckdosen?", "spannung-symbol-einheit");
  if (level === 2) {
    const w1 = pick(rng, [0.4, 0.5, 0.8, 1.2, 1.5, 2, 2.5, 3, 4.5, 5, 8, 10]);
    const w2 = pick(rng, [250, 400, 450, 500, 750, 800, 1200, 1500, 2500, 3000, 4500, 5000]);
    const a = einheitUmrechnen({ stufe: 2, wert: w1, von: "kV", nach: "V", symbol: "U", kette: [{ zaehler: "1000 V", nenner: "1 kV" }] }, rng);
    const b = einheitUmrechnen({ stufe: 2, wert: w2, von: "mV", nach: "V", symbol: "U", kette: [{ zaehler: "1 V", nenner: "1000 mV" }] }, rng);
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `spannung-symbol-einheit 2 ${w1}${w2}` };
  }
  // Vorsätze gemischt: die größte Zahl ist nicht die größte Spannung
  const pool = [
    { wert: 0.25, einheit: "mV", v: 0.00025 }, { wert: 45, einheit: "mV", v: 0.045 }, { wert: 600, einheit: "mV", v: 0.6 },
    { wert: 1.5, einheit: "V", v: 1.5 }, { wert: 12, einheit: "V", v: 12 }, { wert: 230, einheit: "V", v: 230 },
    { wert: 0.4, einheit: "kV", v: 400 }, { wert: 15, einheit: "kV", v: 15000 }, { wert: 0.11, einheit: "kV", v: 110 },
  ];
  let werte = sample(rng, pool, 4);
  const falschNachZahl = (l: typeof pool) => [...l].sort((a, b) => a.wert - b.wert).some((w, i, sortiert) => i > 0 && w.v < sortiert[i - 1]!.v);
  for (let i = 0; i < 30 && !falschNachZahl(werte); i++) werte = sample(rng, pool, 4);
  const a = zehnerpotenzVorsatz({ art: "vergleich", werte: werte.map(({ wert, einheit }) => ({ wert, einheit })) }, rng);
  return { intro: a.intro, steps: a.steps, context: `spannung-symbol-einheit 3 ${werte.map((w) => w.wert + w.einheit).join(",")}` };
}

/** merk = Satz zur Verwendung (Rückmeldung), bei = Dativform für „Bei welcher Quelle“ */
const Q = (name: string, wert: number, korb: 0 | 1, bei: string, merk: string) => ({ name, wert, korb, bei, merk });
const SPANNUNGEN = [
  Q("Eine Mignon-Zelle (AA)", 1.5, 0, "Bei der Mignon-Zelle", "Eine Mignon-Zelle steckt in Fernbedienungen und Weckern."),
  Q("Eine Micro-Zelle (AAA)", 1.5, 0, "Bei der Micro-Zelle", "Eine Micro-Zelle steckt in kleinen Fernbedienungen."),
  Q("Eine Knopfzelle (CR2032)", 3, 0, "Bei der Knopfzelle", "Eine Knopfzelle versorgt Uhren und Autoschlüssel."),
  Q("Eine Blockbatterie", 9, 0, "Bei der Blockbatterie", "Eine Blockbatterie versorgt Rauchmelder und Messgeräte."),
  Q("Eine Flachbatterie", 4.5, 0, "Bei der Flachbatterie", "Eine Flachbatterie kennst du aus Versuchen mit Lampen."),
  Q("Eine Autobatterie (PKW)", 12, 0, "Bei der Autobatterie", "Eine Autobatterie startet den Motor eines PKW."),
  Q("Eine LKW-Batterie", 24, 0, "Bei der LKW-Batterie", "Eine LKW-Batterie startet einen großen Motor."),
  Q("Eine Steckdose im Haushalt", 230, 0, "Bei der Steckdose", "An der Steckdose hängen Staubsauger und Herd."),
  Q("Ein Starkstromanschluss (Herd)", 400, 0, "Beim Starkstromanschluss", "Am Starkstromanschluss hängen Herde und große Maschinen."),
  Q("Eine Taschenlampe mit LED", 3, 0, "Bei der Taschenlampe", "Eine Taschenlampe läuft mit wenigen kleinen Zellen."),
  Q("Ein Handy-Akku (Li-Ion)", 3.7, 0, "Beim Handy-Akku", "Ein Handy-Akku ist klein und flach."),
  Q("Ein USB-Anschluss", 5, 0, "Beim USB-Anschluss", "Am USB-Anschluss lädt man kleine Geräte."),
  Q("Ein Laptop-Netzteil", 19, 0, "Beim Laptop-Netzteil", "Ein Netzteil lädt den Akku eines Laptops."),
  Q("Ein E-Bike-Akku", 36, 0, "Beim E-Bike-Akku", "Ein E-Bike-Akku treibt einen Motor am Fahrrad an."),
  Q("Ein Elektroroller-Akku", 48, 0, "Beim Elektroroller-Akku", "Ein Elektroroller-Akku treibt ein kleines Fahrzeug an."),
  Q("Ein Fahrrad-Nabendynamo", 6, 0, "Beim Nabendynamo", "Ein Nabendynamo versorgt das Fahrradlicht."),
  Q("Eine Modelleisenbahn", 16, 0, "Bei der Modelleisenbahn", "An den Schienen einer Modelleisenbahn darf man nichts Gefährliches spüren."),
  Q("Ein Akkubohrer", 18, 0, "Beim Akkubohrer", "Ein Akkubohrer hat einen Akkupack aus mehreren Zellen."),
  Q("Eine einzelne Solarzelle", 0.5, 0, "Bei der einzelnen Solarzelle", "Eine einzelne Solarzelle ist so klein, dass man viele zusammenschaltet."),
  Q("Ein Hörgeräte-Akku", 1.4, 0, "Beim Hörgeräte-Akku", "Ein Hörgeräte-Akku ist winzig."),
  Q("Ein Camping-Akkupack", 12, 0, "Beim Camping-Akkupack", "Ein Camping-Akkupack versorgt Kühlbox und Licht."),
  Q("Eine Straßenbahn-Oberleitung", 600, 0, "Bei der Straßenbahn-Oberleitung", "Eine Straßenbahn fährt nur kurze Strecken durch die Stadt."),
  Q("Ein Zündfunke beim Benzinmotor", 20000, 1, "Beim Zündfunken", "Ein Zündfunke muss durch die Luft springen."),
  Q("Ein Weidezaungerät", 8000, 1, "Beim Weidezaungerät", "Ein Weidezaun soll auch durch Fell hindurch spürbar sein."),
  Q("Eine Hochspannungsleitung", 110000, 1, "Bei der Hochspannungsleitung", "Eine Hochspannungsleitung versorgt ganze Landkreise."),
  Q("Eine Höchstspannungsleitung", 380000, 1, "Bei der Höchstspannungsleitung", "Eine Höchstspannungsleitung bringt Energie quer durchs Land."),
  Q("Eine Bahn-Oberleitung (Fernverkehr)", 15000, 1, "Bei der Bahn-Oberleitung", "Ein Fernzug braucht sehr viel Energie auf langen Strecken."),
  Q("Ein Blitz bei einem Gewitter", 100000000, 1, "Beim Blitz", "Ein Blitz springt kilometerweit durch die Luft."),
  Q("Ein Umspannwerk", 220000, 1, "Beim Umspannwerk", "Ein Umspannwerk verbindet große Überlandleitungen."),
  Q("Ein Kraftwerks-Generator", 21000, 1, "Beim Kraftwerks-Generator", "Ein Kraftwerks-Generator versorgt viele Städte."),
];
/** Name mitten im Satz (Artikel klein) */
const klein = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

/** Rückmeldungen „zu klein“ und „zu groß“ für das Schätzfeld */
function schaetzHinweise(inhalte: Content[], wert: number): Content[] {
  const lo = wert / 3, hi = wert * 3;
  // Quellen bis 1,5 V sind nicht stärker als die Vergleichszelle: dort offen fragen
  const neutral = "Liegt diese Quelle darüber oder darunter, und wie weit?";
  const klein15 = wert <= 1.5;
  return inhalte.map((c) => (c.t !== "text" ? c : { ...c, parts: c.parts.map((part) => (typeof part === "object" && "gap" in part && part.gap === "number" ? { ...part, mistakes: [
    { value: lo / 2, near: lo / 2 - 1e-6, message: `Deine Schätzung ist zu klein. Eine Mignon-Zelle hat 1,5 V. ${klein15 ? neutral : "Ist diese Quelle stärker?"}` },
    { value: hi * 500, near: hi * 499 - 1e-6, message: `Deine Schätzung ist viel zu groß. Eine Mignon-Zelle hat 1,5 V. ${klein15 ? neutral : "Wie viele davon passen zu dieser Quelle?"}` },
  ] } : part)) }));
}

function spannungGroessenordnung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const passt = (a: (typeof SPANNUNGEN)[number], b: (typeof SPANNUNGEN)[number]) => { const v = Math.max(a.wert, b.wert) / Math.min(a.wert, b.wert); return v >= 2.5 && v <= 40; };
    let a = pick(rng, SPANNUNGEN), b = pick(rng, SPANNUNGEN);
    for (let i = 0; i < 80 && !passt(a, b); i++) { a = pick(rng, SPANNUNGEN); b = pick(rng, SPANNUNGEN); }
    if (!passt(a, b)) b = SPANNUNGEN.find((s) => passt(a, s))!;
    // markiert ist immer die größere Spannung; in welcher Reihenfolge die Quellen genannt werden, ist getrennt gemischt
    const [r, f] = a.wert > b.wert ? [a, b] : [b, a];
    const [erste, zweite] = rng() < 0.5 ? [r, f] : [f, r];
    return {
      intro: [{ t: "text", parts: [`Ein Vergleich: ${erste.name} und ${klein(zweite.name)}.`, "Welche Spannung ist größer?"] }],
      steps: [schritt("Wähle die größere Spannung.", [wahl(rng, r.name, [FALSCH(f.name, `${f.merk} Braucht man dafür mehr oder weniger Spannung als bei der anderen Quelle?`)])], "Wofür braucht man die beiden Quellen? Welche muss mehr Energie auf einmal liefern oder weiter transportieren?", `${r.name} hat etwa ${deutsch(r.wert)} V, ${klein(f.name)} etwa ${deutsch(f.wert)} V.`)],
      context: `spannung-groessenordnung 1 ${erste.name}${zweite.name}`,
    };
  }
  if (level === 2) {
    const k = koerbe(rng, ["unter 1000 V", "1000 V und mehr (Kilovolt)"], SPANNUNGEN.map((s) => ({ text: s.name, korb: s.korb })), 6,
      Object.fromEntries(SPANNUNGEN.map((s) => [s.name, `${s.merk} Reicht dafür eine Spannung wie im Haushalt, oder braucht es viel mehr?`])) as Record<string, string>);
    return {
      intro: [{ t: "text", parts: ["Spannungen haben ganz verschiedene Größen.", "Ordne die Quellen den Bereichen zu."] }],
      steps: [schritt("Ziehe jede Quelle in den passenden Bereich.", [k], "Muss die Quelle nur ein Gerät versorgen, oder muss Energie weit transportiert werden oder ein Funke durch die Luft springen?", "Batterien, Akkus, Netzteile, Steckdose und Straßenbahn liegen unter 1000 V. Überlandleitungen, Blitze, Zündfunken und Weidezäune haben 1000 V und mehr.")],
      context: `spannung-groessenordnung 2 ${k.left.join("|")}`,
    };
  }
  const fall = pick(rng, SPANNUNGEN.filter((s) => s.korb === 0 && !/Mignon|Micro/.test(s.name)));
  const a = schaetzen({ stufe: 3, frage: `Schätze die Spannung bei dieser Quelle: ${fall.name}.`, wert: fall.wert, einheit: "V", faktor: 3, vergleich: `${fall.name} hat etwa ${deutsch(fall.wert)} V. Eine Mignon-Zelle hat etwa 1,5 V.`, bezug: [{ name: "Mignon-Zelle", wert: 1.5, einheit: "V" }] }, rng);
  return { intro: a.intro, steps: a.steps.map((st) => ({ ...st, content: schaetzHinweise(st.content, fall.wert) })), context: `spannung-groessenordnung 3 ${fall.name}` };
}

/** spannung-energie-je-elektron (Katalog): Stufe 1 Je-desto-Satz, Stufe 2 zwei Quellen vergleichen, Stufe 3 Quelle gibt Energie an die Elektronen, das Gerät nimmt sie ab.
 *  Nur qualitativ: keine Joule je Elektron (1 V wäre 1 J je Coulomb, nicht je Elektron). */
const JE_DESTO_U: Frage[] = [
  { frage: "Welcher Je-desto-Satz zur Spannung stimmt?", richtig: "Je größer die Spannung, desto mehr Energie je Elektron.", falsch: [FALSCH("Je größer die Spannung, desto mehr Elektronen.", "Die Zahl der Elektronen im Kreis ändert sich nicht. Was gibt die Spannung an?"), FALSCH("Je größer die Spannung, desto weniger Energie je Elektron.", "Eine Quelle mit größerer Spannung gibt den Elektronen mehr mit. Passt das?")], hint: "Die Spannung ist ein Maß für etwas, das jedes Elektron übertragen kann. Was ist das?", erklaerung: "Die Spannung ist ein Maß für die Energie, die jedes Elektron übertragen kann: Je größer die Spannung, desto mehr Energie je Elektron." },
  { frage: "Eine Lampe wird an eine Quelle mit größerer Spannung angeschlossen und leuchtet heller. Welcher Satz erklärt das?", richtig: "Je größer die Spannung, desto mehr Energie gibt jedes Elektron ab.", falsch: [FALSCH("Je größer die Spannung, desto schwerer sind die Elektronen.", "Die Elektronen bleiben dieselben. Was ändert sich je Elektron?"), FALSCH("Je größer die Spannung, desto weniger Elektronen fließen.", "Die Lampe leuchtet heller. Bekommt sie dann weniger oder mehr Energie?")], hint: "Was bekommt die Lampe von jedem Elektron, wenn die Spannung größer ist?", erklaerung: "Bei größerer Spannung überträgt jedes Elektron mehr Energie an die Lampe, sie leuchtet heller." },
  { frage: "Ein Motor läuft an 3 V langsam, an 6 V schneller. Welcher Satz passt?", richtig: "Je größer die Spannung, desto mehr Energie je Elektron.", falsch: [FALSCH("Je größer die Spannung, desto langsamer der Motor.", "Der Motor läuft bei 6 V schneller. Passt der Satz zur Beobachtung?"), FALSCH("Je größer die Spannung, desto weniger Energie je Elektron.", "Der Motor läuft schneller, er bekommt also mehr Energie. Passt das?")], hint: "Bekommt der Motor bei 6 V mehr oder weniger Energie je Elektron?", erklaerung: "Bei 6 V überträgt jedes Elektron mehr Energie an den Motor als bei 3 V." },
  { frage: "Wie hängt die Energie, die ein Elektron übertragen kann, von der Spannung ab?", richtig: "Je kleiner die Spannung, desto weniger.", falsch: [FALSCH("Je kleiner die Spannung, desto mehr.", "Eine kleine Spannung heißt: Die Quelle gibt den Elektronen wenig mit. Passt das?"), FALSCH("Sie hängt nicht von der Spannung ab.", "Die Spannung ist gerade ein Maß für diese Energie. Hängt sie dann davon ab?")], hint: "Wofür ist die Spannung ein Maß?", erklaerung: "Die Spannung ist ein Maß für die Energie je Elektron: kleine Spannung, wenig Energie je Elektron." },
  { frage: "Eine 9-V-Batterie wird gegen eine 1,5-V-Zelle getauscht. Was gilt für die Elektronen?", richtig: "Jedes überträgt weniger Energie.", falsch: [FALSCH("Jedes überträgt mehr Energie.", "Die Spannung ist kleiner geworden. Was folgt daraus für die Energie je Elektron?"), FALSCH("Es sind weniger Elektronen im Kreis.", "Die Elektronen sind schon im Draht. Was gibt die Spannung an?")], hint: "Ist die Spannung größer oder kleiner geworden? Wofür ist sie ein Maß?", erklaerung: "Die Spannung ist kleiner, also kann jedes Elektron weniger Energie übertragen." },
  { frage: "Zwei gleiche Lampen: Eine hängt an 3 V, die andere an 12 V. Welcher Satz stimmt?", richtig: "An 12 V gibt jedes Elektron mehr Energie ab.", falsch: [FALSCH("An 3 V gibt jedes Elektron mehr Energie ab.", "Die kleinere Spannung gibt den Elektronen weniger mit. Passt das?"), FALSCH("Beide Male gibt jedes Elektron gleich viel ab.", "Die Spannungen sind verschieden. Wofür ist die Spannung ein Maß?")], hint: "Welche Quelle gibt jedem Elektron mehr mit?", erklaerung: "An der größeren Spannung gibt jedes Elektron mehr Energie ab." },
  { frage: "Ein Elektromotor bekommt eine Quelle mit halber Spannung. Was gilt für jedes Elektron?", richtig: "Es gibt weniger Energie an den Motor ab.", falsch: [FALSCH("Es gibt mehr Energie an den Motor ab.", "Die Spannung ist kleiner. Wofür ist sie ein Maß?"), FALSCH("Es gibt gleich viel Energie ab.", "Die Spannung hat sich geändert. Hängt die Energie je Elektron davon ab?")], hint: "Ist die neue Spannung größer oder kleiner? Wofür ist sie ein Maß?", erklaerung: "Halbe Spannung: Jedes Elektron überträgt weniger Energie." },
  { frage: "Welche Aussage über Spannung und Elektronen stimmt?", richtig: "Die Spannung sagt, wie viel Energie je Elektron zur Verfügung steht.", falsch: [FALSCH("Die Spannung sagt, wie viele Elektronen die Quelle herstellt.", "Elektronen werden nicht hergestellt. Was gibt die Quelle jedem Elektron mit?"), FALSCH("Die Spannung sagt, wie lang der Weg für jedes Elektron ist.", "Der Weg hängt von den Leitungen ab. Was gibt die Quelle jedem Elektron mit?")], hint: "Was bekommt jedes Elektron in der Quelle?", erklaerung: "Die Spannung ist ein Maß für die Energie je Elektron." },
  { frage: "Was gibt die Spannung einer Quelle an?", richtig: "Wie viel Energie jedes Elektron übertragen kann.", falsch: [FALSCH("Wie viele Elektronen in der Quelle sind.", "Die Elektronen sind überall im Kreis. Was gibt die Quelle jedem Elektron mit?"), FALSCH("Wie schnell sich die Elektronen bewegen.", "Die Spannung sagt nichts über die Geschwindigkeit. Was gibt die Quelle jedem Elektron mit?")], hint: "Die Quelle gibt jedem Elektron etwas mit. Was ist das?", erklaerung: "Die Spannung ist ein Maß für die Energie, die jedes Elektron übertragen kann." },
  // dieselbe Aussage an verschiedenen Geräten, beim Wechsel zu größerer oder kleinerer Spannung
  ...([["Ein Summer", "Der Summer"], ["Eine Klingel", "Die Klingel"], ["Ein Lüfter", "Der Lüfter"], ["Ein Heizdraht", "Der Heizdraht"], ["Eine Leuchtdiodenkette", "Die Leuchtdiodenkette"], ["Ein Spielzeugmotor", "Der Spielzeugmotor"]] as const).flatMap(([ein, der]) =>
    [true, false].map((mehr): Frage => ({
      frage: `${ein} wird erst an ${mehr ? "4,5 V" : "9 V"}, dann an ${mehr ? "9 V" : "4,5 V"} angeschlossen. Was gilt beim zweiten Anschluss für jedes Elektron?`,
      richtig: `${der} bekommt von jedem Elektron ${mehr ? "mehr" : "weniger"} Energie.`,
      falsch: [
        FALSCH(`${der} bekommt von jedem Elektron ${mehr ? "weniger" : "mehr"} Energie.`, "Vergleiche die beiden Spannungen. Wofür ist die Spannung ein Maß?"),
        FALSCH(`${der} bekommt von jedem Elektron gleich viel Energie.`, "Die Spannung hat sich geändert. Hängt die Energie je Elektron davon ab?"),
      ],
      hint: "Ist die zweite Spannung größer oder kleiner? Wofür ist sie ein Maß?",
      erklaerung: `Die Spannung ist ${mehr ? "größer" : "kleiner"} geworden, also überträgt jedes Elektron ${mehr ? "mehr" : "weniger"} Energie.`,
    }))),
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
  if (level === 1) {
    const f = pick(rng, JE_DESTO_U);
    return {
      intro: [],
      steps: [schritt(f.frage, [wahl(rng, f.richtig, f.falsch as Parameters<typeof wahl>[2])], f.hint!, f.erklaerung)],
      context: `spannung-energie-je-elektron 1 ${f.frage.slice(0, 40)}`,
    };
  }
  if (level === 2) {
    // Verhältnis der Spannungen: Energie je Elektron wächst im gleichen Maß
    const paare = [["Eine einzelne Solarzelle", "Eine Mignon-Zelle (AA)"], ["Eine Mignon-Zelle (AA)", "Eine Knopfzelle (CR2032)"], ["Eine Mignon-Zelle (AA)", "Eine Flachbatterie"], ["Eine Mignon-Zelle (AA)", "Eine Blockbatterie"],
      ["Eine Knopfzelle (CR2032)", "Eine Autobatterie (PKW)"], ["Eine Flachbatterie", "Eine Blockbatterie"], ["Ein Fahrrad-Nabendynamo", "Eine LKW-Batterie"], ["Eine Autobatterie (PKW)", "Ein E-Bike-Akku"],
      ["Eine Blockbatterie", "Ein Akkubohrer"], ["Eine Autobatterie (PKW)", "Eine LKW-Batterie"], ["Ein Fahrrad-Nabendynamo", "Ein Akkubohrer"], ["Eine Flachbatterie", "Ein Akkubohrer"]] as const;
    const [nTief, nHoch] = pick(rng, paare);
    const tief = SPANNUNGEN.find((q) => q.name === nTief)!, hoch = SPANNUNGEN.find((q) => q.name === nHoch)!;
    const k = Math.round((hoch.wert / tief.wert) * 1000) / 1000;
    const zuerstHoch = rng() < 0.5;
    const [a, b] = zuerstHoch ? [hoch, tief] : [tief, hoch];
    return {
      intro: [{ t: "text", parts: [`${a.name} hat ${deutsch(a.wert)} V, ${klein(b.name)} hat ${deutsch(b.wert)} V.`] }],
      steps: [schritt(`Wievielmal so viel Energie überträgt jedes Elektron ${klein(hoch.bei)} wie ${klein(tief.bei)}?`, [{ t: "text", parts: ["Faktor: ", { gap: "number", answer: k, decimal: true, relTolerance: 0.01, mistakes: [
        { value: hoch.wert - tief.wert, message: "Das ist der Unterschied der Spannungen. Gefragt ist, wievielmal so groß die eine ist." },
        { value: Math.round((1 / k) * 1000) / 1000, message: "Du hast die kleinere durch die größere Spannung geteilt. Überträgt ein Elektron dort mehr oder weniger Energie?" },
      ].filter((m) => Math.abs(m.value - k) > 0.02 * k) }] }], "Wievielmal passt die kleinere Spannung in die größere? Die Energie je Elektron wächst im gleichen Maß.", `Die Energie je Elektron wächst wie die Spannung:\n${deutsch(hoch.wert)} V : ${deutsch(tief.wert)} V = ${deutsch(k)}`)],
      context: `spannung-energie-je-elektron 2 ${a.name} ${b.name}`,
    };
  }
  return poolAufgabe(QUELLE_GERAET, rng, `spannung-energie-je-elektron ${level}`);
}

/** spannung-quelle-verbraucher (Katalog): Stufe 1 Messwerte an Quelle und Lampe zuordnen, Stufe 2 Spannung an der Lampe bei offenem und geschlossenem Kreis, Stufe 3 begründen */
function spannungQuelleVerbraucher(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const U = pick(rng, [3, 4.5, 6, 9, 12, 24]);
    const art = pick(rng, ["zwei", "drei", "parallel"] as const);
    const reihe = art !== "parallel";
    const n = art === "drei" ? 3 : 2;
    const welche = pick(rng, ["L_1", "L_2"]);
    const UL = reihe ? U / n : U;
    return {
      intro: [{ t: "text", parts: [`Eine Quelle mit $${deutsch(U)}$ V versorgt ${n === 3 ? "drei" : "zwei"} gleiche Lampen ${reihe ? "in Reihe" : "parallel"}. Die Leitungen sind ideal.`] }, plan(reihe ? reiheAufbau(n === 3 ? [lampe("L_1"), lampe("L_2"), lampe("L_3")] : [lampe("L_1"), lampe("L_2")]) : parallelAufbau([[lampe("L_1")], [lampe("L_2")]], lampe("L_1")))],
      steps: [schritt(`Wie groß ist die Spannung an Lampe ${welche}?`, [zahlFeld(UL, "V", { label: welche === "L_1" ? "$U_1 =$" : "$U_2 =$", fehler: reihe ? [{ wert: U, frage: "Das ist die Spannung der Quelle. In Reihe teilen sich die Lampen die Energie je Elektron. Wie viel bekommt eine?", tag: "Quellenspannung statt Teilspannung" }] : [{ wert: U / 2, frage: "Bei Parallelschaltung durchläuft jedes Elektron nur eine Lampe. Wie viel Energie gibt es dort ab?", tag: "Spannung halbiert statt voll" }] })],
        reihe ? "Jedes Elektron durchläuft alle Lampen. Wie teilt sich seine Energie auf die gleichen Lampen auf?" : "Jedes Elektron durchläuft nur eine der beiden Lampen. Wie viel Energie gibt es dort ab?",
        reihe ? `In Reihe teilen sich gleiche Lampen die Quellenspannung:\n${deutsch(U)} V : ${n} = ${deutsch(UL)} V` : `Parallel liegt an jeder Lampe die volle Quellenspannung: ${deutsch(U)} V.`)],
      context: `spannung-quelle-verbraucher 1 ${U} ${art} ${welche}`,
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

/** Schaltung zum Einbauen: Spannungsmesser setzen und mit zwei Leitungen anschließen (geprüft über den Netzgraphen, jede parallele Lage zählt) */
function messAufgabe(teile: Teil[], parallel: boolean, ziel: number, mitSchalter: boolean): Content {
  const leiste = [{ art: "spannungsmesser" as const, name: "V" }];
  let aufbau: SchaltAufbau;
  let idx: number, platz: { x: number; y: number; dreh: 0 | 90 };
  if (parallel) {
    aufbau = parallelAufbau([[teile[0]!], [teile[1]!]], teile[0]!);
    // vorn steht schon im Zweig: Knoten an Stelle 1, Zweige ab Stelle 2 (Knoten, Bauteil)
    idx = 3 + 2 * ziel;
    platz = { x: 2 + 4 * ziel, y: 2, dreh: 90 };
  } else {
    const quelle: SchaltFest = { art: "quelle", x: 0, y: 1, dreh: 90, name: "B" };
    const schalter: SchaltFest[] = mitSchalter ? [{ art: "schalter", x: 2, y: 1, dreh: 0, name: "S", zu: true }] : [];
    const xs = teile.length === 1 ? [6] : [3, 6];
    const bau = teile.map((t, i): SchaltFest => fest(t, xs[i]!, 1, 0));
    // der Leitungsknoten unten rechts führt die Rückleitung unter der Batterie entlang
    const fs: SchaltFest[] = [quelle, ...schalter, ...bau, { art: "knoten", x: 8, y: 3, dreh: 0 }];
    const k = fs.length - 1;
    const drahte: SchaltDraht[] = fs.slice(1, k).map((_, i): SchaltDraht => [i, i === 0 ? 0 : 1, i + 1, 0]);
    drahte.push([k - 1, 1, k, 0], [k, 0, 0, 1]);
    aufbau = { breite: 9, hoehe: 5, fest: fs, drahte };
    idx = 1 + schalter.length + ziel;
    platz = { x: xs[ziel]!, y: 2, dreh: 0 };
  }
  const v = aufbau.fest!.length;
  return { t: "schaltplan", draw: { gap: "schaltplan", modus: "bauen", aufbau, leiste, struktur: [{ art: "parallel", a: "V", b: teile[ziel]!.name! }], loesung: { teile: [platz], drahte: [[v, 0, idx, 0], [v, 1, idx, 1]] } } } as Content;
}
const mitArtikel = (t: Teil) => (t.art === "lampe" ? "an der Lampe" : t.art === "motor" ? "am Motor" : "am Widerstand");
const anZiel = (t: Teil) => `${mitArtikel(t)} $${t.name!.replace(/_(\d)/, "_{$1}")}$`;
const vmTipp = "Ein Spannungsmesser vergleicht zwei Punkte. Zwischen welchen Punkten geben die Elektronen die gesuchte Energie ab?";

function spannungMessenEinsetzen(level: Level, rng: Rng): Gen {
  const L = (n: string): Teil => lampe(n);
  const R = (n: string): Teil => ({ art: "widerstand", name: n });
  const M: Teil = { art: "motor", name: "M" };
  if (level === 1) {
    const obj = pick(rng, [L("L"), L("L_1"), L("L_2"), L("L_3"), R("R"), R("R_1"), R("R_2"), R("R_3"), M, { ...M, name: "M_1" }, { ...M, name: "M_2" }]);
    const mitSchalter = rng() < 0.5;
    return {
      intro: [{ t: "text", parts: [`Du willst die Spannung ${anZiel(obj)} messen.`] }],
      steps: [schritt("Baue den Spannungsmesser $V$ ein.", [messAufgabe([obj], false, 0, mitSchalter)], vmTipp, `Der Spannungsmesser wird mit beiden Anschlüssen an die zwei Seiten von $${obj.name!.replace(/_(\d)/, "_{$1}")}$ gelegt. Er liegt parallel.`)],
      context: `spannung-messen-einsetzen 1 ${obj.name} ${mitSchalter}`,
    };
  }
  if (level === 2) {
    const paare: [Teil, Teil][] = [[L("L_1"), L("L_2")], [R("R_1"), R("R_2")], [L("L"), R("R")], [R("R"), L("L")], [M, L("L")], [L("L_1"), L("L_3")]];
    const paar = pick(rng, paare);
    const parallel = rng() < 0.3;
    const ziel = between(rng, 0, 1);
    const t = paar[ziel]!;
    return {
      intro: [{ t: "text", parts: [`Zwei Bauteile liegen ${parallel ? "parallel" : "in Reihe"} an einer Quelle. Du willst die Spannung ${anZiel(t)} messen.`] }],
      steps: [schritt("Schließe den Spannungsmesser $V$ an die richtigen Punkte an.", [messAufgabe(paar, parallel, ziel, false)], vmTipp, parallel
        ? `Der Spannungsmesser liegt parallel zu $${t.name!.replace(/_(\d)/, "_{$1}")}$. In dieser Parallelschaltung liegt an beiden Zweigen dieselbe Spannung.`
        : `Der Spannungsmesser wird an die zwei Seiten von $${t.name!.replace(/_(\d)/, "_{$1}")}$ gelegt, also parallel zu diesem Bauteil.`)],
      context: `spannung-messen-einsetzen 2 ${parallel} ${paar[0].name} ${paar[1].name} ${ziel}`,
    };
  }
  // Stufe 3 (Katalog): Fehler in einer Messschaltung finden
  const pool: Frage[] = [
    { frage: "Ein Spannungsmesser wurde in Reihe zur Lampe eingebaut. Jetzt leuchtet die Lampe nicht. Was ist der Fehler?", richtig: "Er gehört parallel zur Lampe.", falsch: [FALSCH("Die Batterie ist zu schwach.", "Ohne das Messgerät leuchtet die Lampe. Was hat das Gerät in Reihe verändert?"), FALSCH("Die Lampe ist kaputt.", "Ohne das Messgerät leuchtet sie. Was hat das Gerät in Reihe verändert?")], hint: "Wie schließt man einen Spannungsmesser an ein Bauteil an?", erklaerung: "Ein Spannungsmesser wird parallel zum Bauteil angeschlossen. In Reihe lässt er fast keinen Strom durch." },
    { frage: "Der Zeiger eines Spannungsmessers schlägt nach links aus. Was ist der Fehler?", richtig: "Plus und Minus sind vertauscht.", falsch: [FALSCH("Der Messbereich ist zu groß.", "Dann wäre der Ausschlag klein, aber nach rechts. Was lässt den Zeiger nach links ausschlagen?"), FALSCH("Die Lampe ist kaputt.", "Dann zeigte das Gerät etwas anderes, aber nicht nach links. Was lässt den Zeiger nach links ausschlagen?")], hint: "Was muss beim Anschließen an Plus- und Minuspol beachtet werden?", erklaerung: "Der Pluspol des Messgeräts gehört zur Plusseite. Bei vertauschten Anschlüssen schlägt der Zeiger nach links aus." },
    { frage: "Du erwartest etwa 9 V, hast aber den Bereich bis 3 V gewählt. Was passiert?", richtig: "Der Zeiger schlägt am Ende an.", falsch: [FALSCH("Das Gerät zeigt genau 9 V an.", "Die Skala reicht nur bis 3 V. Kann der Zeiger 9 V anzeigen?"), FALSCH("Das Gerät zeigt 0 V an.", "Es liegt Spannung an. Was passiert, wenn sie größer ist als das Skalenende?")], hint: "Wie weit reicht die Skala im gewählten Bereich?", erklaerung: "9 V liegen außerhalb des Bereichs bis 3 V. Der Zeiger schlägt an. Man beginnt deshalb mit dem größten Bereich." },
    { frage: "Zwei verschiedene Lampen L_1 und L_2 liegen in Reihe. Jemand will die Spannung an L_1 messen, schließt den Spannungsmesser aber an L_2 an. Was misst er?", richtig: "Die Spannung an L_2.", falsch: [FALSCH("Die Spannung an L_1.", "Ein Spannungsmesser misst zwischen den Punkten, an die er angeschlossen ist. Welche sind das?"), FALSCH("Die Spannung der Quelle.", "Er ist nicht an die Quelle angeschlossen. Zwischen welchen Punkten misst er?")], hint: "Zwischen welchen beiden Punkten misst ein Spannungsmesser?", erklaerung: "Ein Spannungsmesser misst die Spannung zwischen den Punkten, an denen er angeschlossen ist: hier an L_2." },
    { frage: "Für eine Spannungsmessung schneidet jemand den Draht auf. Was ist daran falsch?", richtig: "Man muss den Kreis nicht öffnen.", falsch: [FALSCH("Nichts, so misst man Spannung.", "Den Kreis öffnet man für den Strommesser. Wie schließt man einen Spannungsmesser an?"), FALSCH("Man muss zwei Drähte aufschneiden.", "Ein Spannungsmesser wird an zwei Punkte angelegt. Muss dafür etwas aufgetrennt werden?")], hint: "Wie schließt man einen Spannungsmesser an ein Bauteil an?", erklaerung: "Der Spannungsmesser wird parallel an die beiden Anschlüsse des Bauteils gelegt. Den Kreis muss man dafür nicht öffnen." },
    { frage: "Am Vielfachmessgerät steht der Wahlschalter auf A, gemessen werden soll eine Spannung. Was ist der Fehler?", richtig: "Er gehört auf V.", falsch: [FALSCH("Er gehört auf Ω.", "Ω steht für den Widerstand. Welche Einheit hat die Spannung?"), FALSCH("Es ist kein Fehler.", "A steht für die Stromstärke. Welche Einheit hat die Spannung?")], hint: "Welche Einheit hat die Spannung?", erklaerung: "Für eine Spannungsmessung steht der Wahlschalter auf V (Volt). A ist für die Stromstärke." },
    { frage: "Ein Spannungsmesser liegt parallel zu einem geschlossenen Schalter und zeigt 0 V. Ist das Gerät kaputt?", richtig: "Nein, das ist zu erwarten.", falsch: [FALSCH("Ja, es müsste die Quellenspannung zeigen.", "Am geschlossenen Schalter geben die Elektronen keine Energie ab. Was folgt daraus?"), FALSCH("Ja, es ist falsch gepolt.", "Bei falscher Polung schlägt der Zeiger nach links aus. Was zeigt er hier?")], hint: "Geben die Elektronen an einem geschlossenen Schalter Energie ab?", erklaerung: "Am geschlossenen Schalter geben die Elektronen keine Energie ab. 0 V ist richtig." },
    { frage: "Jemand misst mit dem Spannungsmesser direkt an den Polen einer Batterie 4,5 V. Ist das ein Messfehler?", richtig: "Nein, das ist die Spannung der Quelle.", falsch: [FALSCH("Ja, man darf nie an der Batterie messen.", "Ein Spannungsmesser darf parallel zur Quelle liegen. Was misst er dort?"), FALSCH("Ja, er misst dort den Strom.", "Ein Spannungsmesser misst Spannung. Was misst er an den Polen?")], hint: "Was misst ein Spannungsmesser zwischen den beiden Polen einer Batterie?", erklaerung: "Parallel zur Batterie misst der Spannungsmesser die Spannung der Quelle, hier 4,5 V." },
  ];
  return poolAufgabe(pool, rng, `spannung-messen-einsetzen 3`);
}

/** Fehlerwerte beim Ablesen: Strich als 1 V gezählt, andere Skala abgelesen (nur, wenn klar außerhalb der Toleranz) */
function ableseFehler(k: number, teil: number, max: number, andererMax?: number): { value: number; message: string }[] {
  const wert = k * teil;
  const zahl = 10 * Math.floor(k / 10);
  const falsch = [
    { value: Number((zahl * teil + (k - zahl)).toPrecision(6)), message: "Du hast jeden kleinen Strich als 1 V gezählt. Wie viel ist ein Strich auf dieser Skala wert?" },
    ...(andererMax ? [{ value: Number(((wert * andererMax) / max).toPrecision(6)), message: "Das passt zur Skala des anderen Messbereichs. Wo steht der Wahlschalter?" }] : []),
  ];
  const [a, b] = falsch;
  const gemeinsam = a && b && Math.abs(a.value - b.value) < 1e-6
    ? [{ value: a.value, message: "Prüfe zwei Dinge: Auf welchen Messbereich ist der Wahlschalter gestellt, und wie viel ist dort ein kleiner Strich wert?" }]
    : falsch;
  return gemeinsam.filter((f) => Math.abs(f.value - wert) > teil);
}

function spannungAblesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const max = 15, teil = 0.5, n = Math.round(max / teil);
    const k = between(rng, 4, n - 4);
    const wert = Number(((k * teil) / 1).toPrecision(6));
    const geraet: SkalaGeraet = { art: "zeiger", einheit: "V", bereiche: [{ max, teile: n, zahlenJe: 10 }], bereich: 0, wert };
    return {
      intro: [{ t: "text", parts: ["Ein Spannungsmesser zeigt einen Wert an.", "Der Messbereich ist 0 bis 15 V."] }, { t: "skala", geraet, caption: "Messbereich 0 bis 15 V" }],
      steps: [schritt("Lies die Spannung ab.", [{ t: "groesse", draw: { gap: "groesse", answer: wert, unit: "V", unitMode: "any", absTolerance: teil * 0.5 * 1.001, label: "$U =$", units: ["V", "mV", "A"], fehler: ableseFehler(k, teil, max) } }], "Gehe vom letzten Strich mit Zahl bis zum Zeiger und zähle die kleinen Skalenteile.", `Der Zeiger steht bei $${deutsch(wert)}$ V.`)],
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
  const feld = (w: number, symbol = "U"): Content => ({ t: "groesse", draw: { gap: "groesse", answer: w, unit: "V", unitMode: "any", absTolerance: teil * 0.5 * 1.001, label: `$${symbol} =$`, units: ["V", "mV", "A"], fehler: ableseFehler(k, teil, b.max, bereiche[1 - bereich]!.max) } });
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
  if (level === 1) return zeichenUndEinheit("Widerstand", rng, "Viele Einheiten sind nach Forschern benannt, und eine wird mit einem griechischen Buchstaben geschrieben. Zu welcher Größe passt der?", "widerstand-symbol-einheit");
  if (level === 2) {
    const w1 = pick(rng, [0.2, 0.4, 0.5, 0.8, 1.2, 1.5, 2.2, 2.5, 3.3, 3.5, 4.7, 5.6]);
    // nie die Umrechnung aus dem ersten Schritt rückwärts, sonst steht die zweite Antwort schon da
    const w2 = pick(rng, [220, 330, 470, 500, 680, 1200, 1500, 2200, 2500, 3300, 4000, 4700].filter((w) => Math.abs(w - 1000 * w1) > 1e-6));
    const a = einheitUmrechnen({ stufe: 2, wert: w1, von: "kΩ", nach: "Ω", symbol: "R", kette: [{ zaehler: "1000 Ω", nenner: "1 kΩ" }] }, rng);
    const b = einheitUmrechnen({ stufe: 2, wert: w2, von: "Ω", nach: "kΩ", symbol: "R", kette: [{ zaehler: "1 kΩ", nenner: "1000 Ω" }] }, rng);
    return { intro: [...a.intro, ...b.intro.slice(1)], steps: [...a.steps, ...b.steps], context: `widerstand-symbol-einheit 2 ${w1}${w2}` };
  }
  // Stufe 3: Größenordnungen; je Klasse ein Bauteil, Klassen mit großem Abstand, damit jede Zuordnung eindeutig ist
  const klassen = [
    { rechts: "unter 1 Ω", teile: ["Ein kurzes Stück Kupferdraht", "Ein Verlängerungskabel"], grund: "Er soll die Elektronen fast nicht behindern." },
    { rechts: "etwa 30 Ω", teile: ["Eine Herdplatte", "Ein Wasserkocher", "Ein Föhn"], grund: "Es soll an der Steckdose kräftig heizen." },
    { rechts: "einige tausend Ω", teile: ["Der Körper zwischen zwei nassen Händen", "Ein Widerstandsbauteil auf einer Platine"], grund: "Es leitet, aber viel schlechter als ein Heizdraht." },
    { rechts: "über 1 000 000 Ω", teile: ["Ein Isolator aus Porzellan", "Ein Kunststoffgriff"], grund: "Er soll gerade keinen Strom durchlassen." },
  ];
  const gewaehlt = shuffled(rng, klassen).map((k) => ({ links: pick(rng, k.teile), rechts: k.rechts, grund: k.grund }));
  return {
    intro: [{ t: "text", parts: ["Bauteile und Stoffe haben ganz verschiedene Widerstände."] }],
    steps: [schritt("Verbinde jedes Bauteil mit seinem Widerstand.", [{ t: "match", left: gewaehlt.map((p) => p.links), right: gewaehlt.map((p) => p.rechts), answer: gewaehlt.map((_, i) => i), mistakes: gewaehlt.flatMap((p, left) => gewaehlt.map((_, right) => right).filter((r) => r !== left).map((right) => ({ left, right, message: `${p.links}: ${p.grund} Passt dazu ein Widerstand von „${gewaehlt[right]!.rechts}“?` }))) } as Content],
      "Welcher Gegenstand soll den Strom gut leiten, welcher soll ihn gar nicht durchlassen? Ordne zuerst diese beiden.", gewaehlt.map((p) => `${p.links}: ${p.rechts}`).join("\n"))],
    context: `widerstand-symbol-einheit 3 ${gewaehlt.map((p) => p.links).join("|")}`,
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
    { frage: "Welche Energieumwandlung findet in einem Widerstand statt?", richtig: "Elektrische Energie wird zu thermischer.", falsch: [FALSCH("Thermische Energie wird zu elektrischer.", "Der Widerstand wird warm. In welche Richtung fließt die Energie?"), FALSCH("Elektrische Energie wird zu Bewegungsenergie.", "Im Widerstand bewegt sich nichts sichtbar. Was merkt man stattdessen?")], hint: "Welche Energie kommt mit dem Strom an, welche gibt der Widerstand an die Umgebung ab?", erklaerung: "Der Widerstand nimmt elektrische Energie auf und gibt thermische Energie an die Umgebung ab." },
    { frage: "In einer Reihenschaltung liegen ein dicker Kupferdraht und ein dünner Heizdraht. Wo geben die Elektronen mehr Energie ab?", richtig: "Im dünnen Heizdraht.", falsch: [FALSCH("Im dicken Kupferdraht.", "Der Kupferdraht wird kaum warm. Wo werden die Elektronen stärker behindert?"), FALSCH("In beiden gleich viel.", "Durch beide laufen dieselben Elektronen. Werden sie in beiden gleich stark behindert?")], hint: "Wo werden die Elektronen stärker behindert?", erklaerung: "Der Heizdraht hat den größeren Widerstand. In Reihe geben die Elektronen dort mehr Energie ab, er wird heiß." },
    { frage: "Ein Heizlüfter enthält einen Draht mit großem Widerstand. Wozu?", richtig: "Damit dort viel Energie thermisch an die Luft abgegeben wird.", falsch: [FALSCH("Damit möglichst wenig Strom fließt.", "Der Heizlüfter soll heizen. Was geschieht mit der Energie im Draht?"), FALSCH("Damit der Draht Elektronen speichert.", "Elektronen werden nicht gespeichert. Was geschieht mit der Energie im Draht?")], hint: "Was soll ein Heizlüfter abgeben? Was geschieht im Draht mit großem Widerstand?", erklaerung: "Im Draht mit großem Widerstand geben die Elektronen viel Energie ab. Er wird heiß und heizt die Luft." },
  ],
];

function widerstandModell(level: Level, rng: Rng): Gen {
  return poolAufgabe(R_MODELL[level - 1]!, rng, `widerstand-modell ${level}`);
}

const FORMEL_FALSCH = [
  FALSCH("R = U·I", "Ein großer Widerstand lässt bei gleicher Spannung wenig Strom durch. Wird R nach deiner Formel dann größer?"),
  FALSCH("R = I/U", "Wird der Widerstand bei gleicher Spannung größer, wenn weniger Strom fließt? Passt deine Formel dazu?"),
];

/** Fehlerwerte im Ergebnisfeld (letztes Größenfeld der Aufgabe), in der Einheit der Lösung */
function mitFehlern(gen: Gen, falsch: { value: number; message: string }[]): Gen {
  const ziel = [...gen.steps].reverse().flatMap((st) => st.content).find((c) => c.t === "groesse" && !!c.draw);
  if (ziel?.t === "groesse" && ziel.draw) {
    const loesung = ziel.draw.answer;
    ziel.draw.fehler = falsch.filter((f, i) => Math.abs(f.value - loesung) > 0.03 * Math.abs(loesung) && falsch.findIndex((x) => Math.abs(x.value - f.value) < 1e-9) === i);
  }
  return gen;
}
const rund3 = (n: number) => Number(n.toPrecision(3));

function widerstandDefinition(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // nur Paare mit abbrechendem Ergebnis (höchstens eine Nachkommastelle)
    const [U, I] = pick(rng, [2, 4, 6, 8, 10, 12].flatMap((u) => [0.5, 1, 1.5, 2, 2.5, 4].map((i) => [u, i] as const))
      .filter(([u, i]) => Math.abs((u / i) * 10 - Math.round((u / i) * 10)) < 1e-9));
    return mitFehlern(rechne({
      kontext: `widerstand-definition 1 ${U}${I}`,
      aufgabe: `An einem Widerstand liegt die Spannung $${deutsch(U)}$ V. Es fließt der Strom $${deutsch(I)}$ A. Wie groß ist der Widerstand?`,
      gegeben: [G("U", "Spannung", U, "V"), G("I", "Stromstärke", I, "A")],
      gesucht: ["R", "Widerstand", "Ω"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], FORMEL_FALSCH),
      antwort: "Der Widerstand beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
      tipp: "Welche Zahl steht oben im Bruch, welche unten?",
    }, level, rng), [
      { value: rund3(I / U), message: "Du hast Stromstärke durch Spannung gerechnet. Welche Größe gehört nach oben?" },
      { value: rund3(U * I), message: "Du hast Spannung und Stromstärke malgenommen. Wie wird R aus beiden gebildet?" },
    ]);
  }
  if (level === 2) {
    const U = pick(rng, [3, 6, 9, 12]);
    const I = pick(rng, [0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
    return mitFehlern(rechne({
      kontext: `widerstand-definition 2 ${U}${I}`,
      aufgabe: `An einem Widerstand liegt die Spannung $${deutsch(U)}$ V. Es fließt der Strom $${deutsch(I * 1000)}$ mA. Wie groß ist der Widerstand?`,
      gegeben: [G("U", "Spannung", U, "V"), G("I", "Stromstärke", Math.round(I * 1000), "mA")],
      gesucht: ["R", "Widerstand", "Ω"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], FORMEL_FALSCH),
      antwort: "Der Widerstand beträgt {wert}.",
      zusammen: true,
      tipp: "Welche Einheit muss der Strom haben, damit am Ende Ω herauskommt?",
    }, level, rng), [
      { value: rund3(U / (I * 1000)), message: "Du hast mit Milliampere gerechnet. 1000 mA sind 1 A." },
      { value: rund3(I / U), message: "Du hast Stromstärke durch Spannung gerechnet. Welche Größe gehört nach oben?" },
      { value: rund3(U * I), message: "Du hast Spannung und Stromstärke malgenommen. Wie wird R aus beiden gebildet?" },
    ]);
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
      schritt("Berechne den Widerstand für jede Messung.", Us.map((_, i) => zahlFeld(Rs[i]!, "Ω", { label: `$R_{${i + 1}} =$`, relTolerance: 0.02, units: ["Ω", "kΩ"], fehler: [{ wert: rund3(Is[i]! / Us[i]!), frage: "Du hast Stromstärke durch Spannung gerechnet. Welche Größe gehört nach oben?", tag: "Kehrwert" }, { wert: rund3(Us[i]! * Is[i]!), frage: "Du hast Spannung und Stromstärke malgenommen. Wie wird R aus beiden gebildet?", tag: "Produkt" }] })),
        "Teile bei jeder Messung die Spannung durch die Stromstärke.", Us.map((u, i) => `$R_{${i + 1}} = \\frac{${deutsch(u)}\\,\\mathsf{V}}{${deutsch(Is[i]!)}\\,\\mathsf{A}} \\approx ${deutsch(Rs[i]!, 3)}\\,\\Omega$`).join("\n")),
      schritt("Bilde den Mittelwert der drei Widerstände.", [zahlFeld(mittel, "Ω", { label: "$\\bar R =$", relTolerance: 0.02, units: ["Ω", "kΩ"] })],
        "Addiere die drei Werte und teile durch die Anzahl der Messungen.", `$\\bar R = \\frac{R_1 + R_2 + R_3}{3} \\approx ${deutsch(mittel, 3)}\\,\\Omega$`),
    ],
    context: `widerstand-definition 3 ${R} ${Is.join(",")}`,
  };
}

function widerstandUmstellen(level: Level, rng: Rng): Gen {
  const uFehler = (R: number, I: number) => [
    { value: rund3(R / I), message: "Du hast R durch I geteilt. Stell die Formel noch einmal nach U um." },
    { value: rund3(I / R), message: "Du hast I durch R geteilt. Stell die Formel noch einmal nach U um." },
  ];
  const iFehler = (U: number, R: number) => [
    { value: rund3(R / U), message: "Du hast R durch U geteilt. Stell die Formel noch einmal nach I um." },
    { value: rund3(U * R), message: "Du hast U und R malgenommen. Stell die Formel noch einmal nach I um." },
  ];
  const uAufgabe = (R: number, rEinheit: "Ω" | "kΩ", I: number, stufe: Level, kontext: string, tipp: string): Gen => {
    const rOhm = rEinheit === "kΩ" ? R * 1000 : R;
    const U = (rOhm * I) / 1000;
    return mitFehlern(rechne({
      kontext,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ ${rEinheit} wird von einem Strom von $${deutsch(I)}$ mA durchflossen. Wie groß ist die Spannung?`,
      gegeben: [G("R", "Widerstand", R, rEinheit), G("I", "Stromstärke", I, "mA")],
      gesucht: ["U", "Spannung", "V"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], FORMEL_FALSCH, "R*I"),
      antwort: "Die Spannung beträgt {wert}.",
      zusammen: true,
      tipp,
    }, stufe, rng), [{ value: rund3(R * I), message: "Du hast die Zahlen ohne Blick auf die Vorsätze malgenommen. Welche Einheiten gehören zu Volt?" }, ...uFehler(rOhm, I / 1000)].filter((f) => Math.abs(f.value - U) > 1e-9));
  };
  if (level === 1) {
    const R = pick(rng, [2, 4, 5, 10, 20]);
    const I = pick(rng, [0.5, 1, 1.5, 2]);
    return mitFehlern(rechne({
      kontext: `widerstand-umstellen 1 ${R}${I}`,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ Ω wird von einem Strom von $${deutsch(I)}$ A durchflossen. Wie groß ist die Spannung?`,
      gegeben: [G("R", "Widerstand", R, "Ω"), G("I", "Stromstärke", I, "A")],
      gesucht: ["U", "Spannung", "V"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], FORMEL_FALSCH, "R*I"),
      antwort: "Die Spannung beträgt {wert}.",
      zusammen: true,
      antwortsatz: false,
      umrechnen: false,
      tipp: "Setze die Werte in deine umgestellte Formel ein. Welche Rechenart steht dort?",
    }, level, rng), uFehler(R, I));
  }
  if (level === 2) {
    const tipp = "Rechne mit den umgerechneten Werten. Welche Rechenart steht in deiner umgestellten Formel?";
    if (rng() < 0.5) {
      const R = pick(rng, [20, 40, 50, 100, 200]);
      const I = pick(rng, [30, 50, 60, 80, 100, 150]);
      return uAufgabe(R, "Ω", I, 2, `widerstand-umstellen 2 U ${R} ${I}`, tipp);
    }
    const R = pick(rng, [0.5, 1.5, 2, 2.5, 4, 5]);
    const U = pick(rng, [3, 6, 9, 12]);
    return mitFehlern(rechne({
      kontext: `widerstand-umstellen 2 I ${R} ${U}`,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ kΩ liegt an einer Spannung von $${deutsch(U)}$ V. Wie groß ist der Strom?`,
      gegeben: [G("R", "Widerstand", R, "kΩ"), G("U", "Spannung", U, "V")],
      gesucht: ["I", "Stromstärke", "A"],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], FORMEL_FALSCH, "U/R"),
      antwort: "Die Stromstärke beträgt {wert}.",
      zusammen: true,
      tipp,
    }, 2, rng), [{ value: rund3(U / R), message: "Du hast mit Kiloohm gerechnet. 1 kΩ sind 1000 Ω." }, ...iFehler(U, R * 1000)]);
  }
  // Stufe 3 (Katalog): umstellen und Einheitenprobe mit Vorsätzen
  const R = pick(rng, [0.5, 1.5, 2, 2.5, 4, 5]);
  const gesuchtI = rng() < 0.6;
  let a: Gen;
  if (gesuchtI) {
    const U = pick(rng, [3, 6, 9, 12, 24]);
    a = mitFehlern(rechne({
      kontext: `widerstand-umstellen 3 I ${R} ${U}`,
      aufgabe: `Ein Widerstand von $${deutsch(R)}$ kΩ liegt an einer Spannung von $${deutsch(U)}$ V. Wie groß ist der Strom in mA?`,
      gegeben: [G("R", "Widerstand", R, "kΩ"), G("U", "Spannung", U, "V")],
      gesucht: ["I", "Stromstärke", "mA", { units: ["mA", "A", "V"] }],
      formel: F("R = U/I", "U/I", ["R", "U", "I"], FORMEL_FALSCH, "U/R"),
      antwort: "Die Stromstärke beträgt {wert}.",
      zusammen: true,
      tipp: "Welche Einheit hat dein Ergebnis, wenn du Volt durch Kiloohm teilst?",
    }, 3, rng), iFehler(U, R));
  } else {
    const I = pick(rng, [2, 4, 6, 8, 10, 12]);
    a = uAufgabe(R, "kΩ", I, 3, `widerstand-umstellen 3 U ${R} ${I}`, "Kilo und Milli stehen hier zusammen. Was ergibt 1000 mal ein Tausendstel?");
  }
  // gleiche Dimension mit anderem Vorsatz ist hier gerade die Falle
  const einheit = (u: string) => `$\\mathsf{${u}}$`;
  const probe = gesuchtI
    ? schritt("Einheitenprobe: Du teilst eine Spannung in $\\mathsf{V}$ durch einen Widerstand in kΩ. Welche Einheit kommt heraus?", [wahl(rng, einheit("mA"), [{ text: einheit("A"), grund: "Im Nenner steht Kilo, also das Tausendfache. Was wird dann aus Ampere?" }, { text: einheit("kA"), grund: "Du teilst durch Kilo. Wird das Ergebnis dann größer oder kleiner?" }, { text: einheit("V"), grund: "Du teilst durch einen Widerstand. Die Einheit bleibt nicht Volt." }])],
      "Schreibe 1 kΩ als 1000 Ω und teile 1 V dadurch.", "$\\frac{1\\,\\mathsf{V}}{1000\\,\\Omega} = 0{,}001\\,\\mathsf{A}$, das ist 1 mA.")
    : schritt("Einheitenprobe: Du nimmst einen Widerstand in kΩ mit einem Strom in mA mal. Welche Einheit kommt heraus?", [wahl(rng, einheit("V"), [{ text: einheit("kV"), grund: "Kilo und Milli heben sich nicht zu Kilo auf. Rechne 1000 mal ein Tausendstel." }, { text: einheit("mV"), grund: "Kilo und Milli stehen zusammen. Rechne 1000 mal ein Tausendstel." }, { text: einheit("A"), grund: "Widerstand mal Stromstärke gibt eine andere Größe." }])],
      "Schreibe Kilo und Milli als Zahlen und multipliziere sie.", "1 kΩ sind 1000 Ω und 1 mA sind 0,001 A: 1000 mal 0,001 ergibt 1, also 1 V.");
  return { intro: a.intro, steps: [...a.steps, probe], context: a.context! };
}

function widerstandKennlinieLesen(level: Level, rng: Rng): Gen {
  const R = pick(rng, [4, 5, 10, 20]);
  const Umax = pick(rng, [6, 12]);
  const Imax = Umax / R;
  // ein Kästchen ist 1 V breit und 1 V : R hoch, jede ganze Spannung liegt auf einer Gitterkreuzung
  const yStep = Number((1 / R).toPrecision(6));
  const gitter = (max: number, step: number) => ({ xMin: 0, xMax: Umax, xStep: 1, xLabelEvery: Umax === 6 ? 1 : 2, yMin: 0, yMax: Number((max + 2 * step).toPrecision(6)), yStep: step, yLabelEvery: Number((2 * step).toPrecision(6)), xLabel: "$U$ in V", yLabel: "$I$ in A" });
  const koord: Content = { t: "coord", ...gitter(Imax, yStep), lines: [{ points: [[0, 0], [Umax, Imax]] }] } as unknown as Content;
  const U = between(rng, 2, Umax - 1);
  const I = Number((U / R).toPrecision(4));
  const nurI = (gesuchtU: boolean): Content => gesuchtU
    ? zahlFeld(U, "V", { label: "$U =$", tolerance: 0.2, fehler: [{ wert: rund3(I * R * R), frage: "Das passt nicht zum Diagramm. Geh vom Strom nach rechts bis zur Geraden und dann senkrecht nach unten.", tag: "falsch abgelesen" }] })
    : zahlFeld(I, "A", { label: "$I =$", tolerance: Number((0.2 * yStep).toPrecision(3)), units: ["A", "mA"], fehler: [{ wert: rund3(I + yStep), frage: "Zähle die Kästchen an der senkrechten Achse noch einmal. Wie viel ist eines wert?", tag: "Skala" }, { wert: rund3(I - yStep), frage: "Zähle die Kästchen an der senkrechten Achse noch einmal. Wie viel ist eines wert?", tag: "Skala" }] });
  if (level === 1) {
    const gesuchtU = rng() < 0.4;
    return {
      intro: [{ t: "text", parts: ["Die Kennlinie eines Widerstands zeigt den Strom über der Spannung."] }, koord],
      steps: [gesuchtU
        ? schritt(`Bei welcher Spannung fließen $${deutsch(I)}$ A?`, [nurI(true)], "Suche den Strom an der senkrechten Achse. Geh nach rechts bis zur Geraden.", `Bei $${deutsch(U)}$ V fließen $${deutsch(I)}$ A.`)
        : schritt(`Wie groß ist der Strom bei $${deutsch(U)}$ V?`, [nurI(false)], "Suche die Spannung an der waagerechten Achse. Geh senkrecht nach oben bis zur Geraden.", `Bei $${deutsch(U)}$ V fließen $${deutsch(I)}$ A.`)],
      context: `widerstand-kennlinie-lesen 1 ${R}${Umax} ${U} ${gesuchtU}`,
    };
  }
  if (level === 2) {
    return {
      intro: [{ t: "text", parts: ["Die Kennlinie eines Widerstands zeigt den Strom über der Spannung."] }, koord],
      steps: [
        schritt(`Lies den Strom bei $${deutsch(U)}$ V ab.`, [nurI(false)], "Suche die Spannung an der waagerechten Achse und lies den Strom an der Geraden ab.", `Bei $${deutsch(U)}$ V fließen $${deutsch(I)}$ A.`),
        // Toleranz passt zur Ablesetoleranz des Stroms: auch mit dem eigenen Wert zählt das richtig gerechnete R
        schritt("Wie groß ist der Widerstand?", [zahlFeld(R, "Ω", { label: "$R =$", relTolerance: Number((0.2 / (U - 0.2) + 0.005).toPrecision(3)), units: ["Ω", "kΩ"], fehler: [{ wert: rund3(I / U), frage: "Du hast Stromstärke durch Spannung gerechnet. Welche Größe gehört nach oben?", tag: "Kehrwert" }, { wert: rund3(U * I), frage: "Du hast Spannung und Stromstärke malgenommen. Wie wird R aus beiden gebildet?", tag: "Produkt" }] })], "Welche Spannung und welche Stromstärke gehören zu diesem Punkt? Wie berechnet man daraus den Widerstand?", `R = U : I = $${deutsch(U)}$ V : $${deutsch(I)}$ A = $${deutsch(R)}$ Ω.`),
      ],
      context: `widerstand-kennlinie-lesen 2 ${R}${Umax} ${U}`,
    };
  }
  const R2 = pick(rng, [4, 5, 10, 20].filter((x) => x !== R));
  const Imax3 = Umax / Math.min(R, R2);
  const yStep3 = Number((Imax3 / 6).toPrecision(6));
  const koord2: Content = {
    t: "coord", ...gitter(Imax3, yStep3), lines: [{ points: [[0, 0], [Umax, Umax / R]], label: "A" }, { points: [[0, 0], [Umax, Umax / R2]], label: "B", color: "accent" }],
  } as unknown as Content;
  const groesser = R > R2 ? "A" : "B", kleiner = groesser === "A" ? "B" : "A";
  // zu jeder Geraden ein Punkt auf einer Gitterkreuzung (für den Lösungsweg)
  const kreuzung = (r: number) => [...Array(Umax).keys()].map((k) => Umax - k).find((u) => Math.abs(u / r / yStep3 - Math.round(u / r / yStep3)) < 1e-4)!;
  const rFeld = (name: "A" | "B", r: number, anderer: number) => zahlFeld(r, "Ω", { label: `$R_\\mathsf{${name}} =$`, relTolerance: 0.03, units: ["Ω", "kΩ"], fehler: [
    { wert: rund3(1 / r), frage: "Du hast Stromstärke durch Spannung gerechnet. Welche Größe gehört nach oben?", tag: "Kehrwert" },
    { wert: anderer, frage: "Dieser Wert passt zur anderen Geraden. Welche Kennlinie trägt welchen Buchstaben?", tag: "Kennlinien vertauscht" },
  ] });
  const rechnung = (name: "A" | "B", r: number) => `$R_\\mathsf{${name}} = \\frac{${deutsch(kreuzung(r))}\\,\\mathsf{V}}{${deutsch(Number((kreuzung(r) / r).toPrecision(4)))}\\,\\mathsf{A}} = ${deutsch(r)}\\,\\Omega$`;
  return {
    intro: [{ t: "text", parts: ["Das Diagramm zeigt die Kennlinien von zwei Bauteilen A und B."] }, koord2],
    steps: [schritt("Welches Bauteil hat den größeren Widerstand?", [wahl(rng, `Bauteil ${groesser}`, [
      FALSCH(`Bauteil ${kleiner}`, "Vergleiche bei derselben Spannung: Durch welches Bauteil fließt weniger Strom?"),
      FALSCH("Beide gleich", "Die Kennlinien sind verschieden steil. Fließt bei gleicher Spannung derselbe Strom?"),
    ])], "Gehe bei einer Spannung senkrecht nach oben: Bei welchem Bauteil fließt weniger Strom?", `Bei gleicher Spannung fließt durch ${groesser} weniger Strom: Seine Kennlinie ist flacher, sein Widerstand größer.`),
      schritt("Bestimme beide Widerstände aus dem Diagramm.", [rFeld("A", R, R2), rFeld("B", R2, R)],
        "Suche auf jeder Geraden einen Punkt, der genau auf dem Gitter liegt. Wie berechnet man R aus U und I?", `${rechnung("A", R)}\n${rechnung("B", R2)}`)],
    context: `widerstand-kennlinie-lesen 3 ${R}${R2} ${Umax}`,
  };
}

function widerstandKennlinieAufnehmen(level: Level, rng: Rng): Gen {
  const R = pick(rng, [5, 10, 20, 50]);
  // Messstellen so, dass jeder Messwert gut auf dem Raster liegt
  const xs = R === 20 ? [2, 4, 6, 8, 10, 12] : [1, 2, 3, 4, 5, 6];
  const a = messreihe({
    aufgabe: "Du misst den Strom durch einen Widerstand bei verschiedenen Spannungen.",
    stufe: level === 1 ? 2 : level,
    x: { symbol: "U", name: "Spannung", einheit: "V" },
    y: { symbol: "I", name: "Stromstärke", einheit: "A" },
    xs,
    modell: "proportional",
    params: [1 / R],
    rauschen: 0.01,
    punkteSelbst: level === 1 ? 4 : level === 3 ? 2 : 0,
    steigung: { einheit: "A/V", symbol: "k", units: ["A/V", "1/Ω", "V/A"] },
    ergebnis: { symbol: "R", name: "Widerstand", einheit: "Ω", aus: (m) => 1 / m, formel: "R = 1/k" },
    deutung: {
      frage: "Was bedeutet die Steigung der Geraden?",
      richtig: "Die Steigung ist der Kehrwert des Widerstands.",
      falsch: [FALSCH("Die Steigung ist der Widerstand ¤R¤.", "Welche Einheit hat die Steigung? Passt sie zu Ω?"), FALSCH("Die Steigung ist die Spannung ¤U¤.", "Die Spannung steht auf der waagerechten Achse.")],
    },
  }, rng);
  // Stufe 1: Werte eintragen und die Ursprungsgerade zeichnen; Steigung und Widerstand ab Stufe 2
  if (level === 1) return { intro: a.intro, steps: a.steps.slice(0, 2), context: `widerstand-kennlinie-aufnehmen 1 ${R}` };
  // R = 1 : k: dieselbe Abweichung wie bei k, sonst wird das aus dem eigenen k richtig gerechnete R abgelehnt
  for (const st of a.steps) for (const c of st.content) if (c.t === "groesse" && c.draw?.unit === "Ω") c.draw.relTolerance = Number((a.relTol / (1 - a.relTol) + 0.01).toPrecision(2));
  return { intro: a.intro, steps: a.steps, context: `widerstand-kennlinie-aufnehmen ${level} ${R}` };
}

/** widerstand-ohm-gueltig (Katalog): Stufe 1 Ursprungsgerade ja oder nein, Stufe 2 Bauteil aus der Kennlinie bestimmen, Stufe 3 Temperatur der Lampe und R = U : I */
const KENNLINIEN = {
  draht: { name: "Konstantandraht", xMax: 6, yMax: 0.8, yStep: 0.1, pts: [[0, 0], [6, 0.6]] as [number, number][] },
  lampe: { name: "Glühlampe", xMax: 6, yMax: 0.6, yStep: 0.1, pts: [[0, 0], [1, 0.15], [2, 0.25], [3, 0.32], [4, 0.38], [5, 0.43], [6, 0.47]] as [number, number][] },
  led: { name: "Leuchtdiode (LED)", xMax: 3, yMax: 0.04, yStep: 0.005, pts: [[0, 0], [1.6, 0], [1.8, 0.002], [2, 0.01], [2.1, 0.02], [2.2, 0.035]] as [number, number][] },
};
const kennBild = (k: (typeof KENNLINIEN)[keyof typeof KENNLINIEN], name?: string): Content => ({
  t: "coord", xMin: 0, xMax: k.xMax, xStep: k.xMax / 6, xLabelEvery: k.xMax / 3, yMin: 0, yMax: k.yMax, yStep: k.yStep, yLabelEvery: k.yStep * 2,
  xLabel: "$U$ in V", yLabel: "$I$ in A", lines: [{ points: k.pts, ...(name ? { label: name } : {}) }],
}) as unknown as Content;
const OHM_TEMPERATUR: Frage[] = [
  { frage: "Warum ist die Kennlinie einer Glühlampe keine Ursprungsgerade?", richtig: "Der Draht wird heiß, sein Widerstand steigt.", falsch: [FALSCH("Die Lampe hat keinen Widerstand.", "Durch die Lampe fließt ein begrenzter Strom. Was ändert sich mit der Spannung am Draht?"), FALSCH("Die Spannung ist zu klein.", "Auch bei großen Spannungen bleibt die Kennlinie gekrümmt. Was ändert sich am Draht?")], hint: "Was geschieht mit dem Glühdraht, wenn die Spannung steigt?", erklaerung: "Mit der Spannung wird der Draht heißer. Die Atome schwingen stärker, der Widerstand steigt." },
  { frage: "Darf man bei einer Glühlampe R = U : I berechnen?", richtig: "Ja, für jeden einzelnen Messpunkt.", falsch: [FALSCH("Nein, nur bei ohmschen Bauteilen.", "R = U : I ist die Definition des Widerstands. Gilt sie für einen einzelnen Messpunkt?"), FALSCH("Ja, und der Wert gilt immer.", "Der Widerstand der Lampe ändert sich mit der Temperatur. Gilt ein Wert dann für alle Spannungen?")], hint: "Ist R = U : I eine Definition oder ein Gesetz, das nur manchmal gilt?", erklaerung: "R = U : I definiert den Widerstand. Bei der Lampe gilt der Wert aber nur für diesen einen Messpunkt." },
  { frage: "Was ist der Unterschied zwischen R = U : I und dem ohmschen Gesetz?", richtig: "Das ohmsche Gesetz sagt: R bleibt konstant.", falsch: [FALSCH("Es gibt keinen Unterschied.", "R = U : I kann man immer bilden. Was behauptet das ohmsche Gesetz zusätzlich?"), FALSCH("R = U : I gilt nur bei ohmschen Bauteilen.", "Den Quotienten kann man bei jedem Messpunkt bilden. Was behauptet das ohmsche Gesetz zusätzlich?")], hint: "Was behauptet das ohmsche Gesetz über den Widerstand bei verschiedenen Spannungen?", erklaerung: "R = U : I definiert den Widerstand. Das ohmsche Gesetz sagt: Bei manchen Bauteilen ist dieser Wert konstant." },
  { frage: "Warum nimmt man für Versuche zum ohmschen Gesetz Konstantandraht?", richtig: "Sein Widerstand ändert sich bei Erwärmung kaum.", falsch: [FALSCH("Er leitet überhaupt nicht.", "Durch den Draht fließt Strom. Was ist an Konstantan besonders?"), FALSCH("Er wird besonders heiß.", "Wird ein Draht heiß, ändert sich meist sein Widerstand. Was ist an Konstantan besonders?")], hint: "Was ändert bei Metallen den Widerstand, und wie verhält sich Konstantan dabei?", erklaerung: "Der Widerstand von Konstantan hängt kaum von der Temperatur ab. Deshalb bleibt R konstant." },
  { frage: "Eine Glühlampe hat bei 2 V den Widerstand 8 Ω, bei 6 V 13 Ω. Was folgt daraus?", richtig: "Sie gehorcht nicht dem ohmschen Gesetz.", falsch: [FALSCH("Sie gehorcht dem ohmschen Gesetz.", "Das ohmsche Gesetz verlangt einen konstanten Widerstand. Ist er hier konstant?"), FALSCH("Die Messung ist sicher falsch.", "Bei Glühlampen ist das zu erwarten. Was ändert sich am Draht?")], hint: "Bleibt der Widerstand gleich, wenn die Spannung steigt?", erklaerung: "Der Widerstand steigt mit der Spannung, weil der Draht heißer wird. Das ohmsche Gesetz gilt hier nicht." },
  { frage: "Ein Kupferdraht wird mit einer Flamme stark erwärmt. Was geschieht mit seinem Widerstand?", richtig: "Er wird größer.", falsch: [FALSCH("Er wird kleiner.", "Im heißen Draht schwingen die Atome stärker. Werden die Elektronen dann mehr oder weniger behindert?"), FALSCH("Er bleibt gleich.", "Im heißen Draht schwingen die Atome stärker. Ändert das etwas für die Elektronen?")], hint: "Was machen die Atome im heißen Draht? Was bedeutet das für die Elektronen?", erklaerung: "Die Atome schwingen stärker, die Elektronen stoßen öfter an: Der Widerstand wird größer." },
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
    // Faktoren gekoppelt: Beide Kennlinien erreichen mindestens ein Drittel der Achse; die LED höchstens mit Faktor 2
    const hoch = (art: keyof typeof KENNLINIEN, k: number) => Math.max(...variante(art, k * (art === "led" ? 10 : 1)).pts.map((p) => p[1]));
    const achse = (max: number) => { const step = [0.05, 0.1, 0.2, 0.5, 1].find((s) => max / s <= 8)!; return { step, max: Number((Math.ceil(max / step + 0.5) * step).toPrecision(6)) }; };
    const [kDraht, kAnders] = pick(rng, faktoren.flatMap((d) => faktoren.filter((k) => nicht !== "led" || k <= 2).map((k) => [d, k] as const))
      .filter(([d, k]) => Math.min(hoch("draht", d), hoch(nicht, k)) >= achse(Math.max(hoch("draht", d), hoch(nicht, k))).max / 3));
    const drahtIstA = rng() < 0.5;
    // beide Kennlinien in einem Diagramm, damit beide gleichzeitig sichtbar sind (die LED mit größerer Stromstärke)
    const linie = (art: keyof typeof KENNLINIEN, k: number) => variante(art, k * (art === "led" ? 10 : 1)).pts;
    const kA = drahtIstA ? kDraht : kAnders, kB = drahtIstA ? kAnders : kDraht;
    const ptsA = linie(drahtIstA ? "draht" : nicht, kA), ptsB = linie(drahtIstA ? nicht : "draht", kB);
    const { step: yStep, max: yMax } = achse(Math.max(...[...ptsA, ...ptsB].map((p) => p[1])));
    const bild: Content = { t: "coord", xMin: 0, xMax: 6, xStep: 1, xLabelEvery: 1, yMin: 0, yMax, yStep, yLabelEvery: Number((2 * yStep).toPrecision(6)), xLabel: "$U$ in V", yLabel: "$I$ in A", lines: [{ points: ptsA, label: "A" }, { points: ptsB, label: "B", color: "accent" }] } as unknown as Content;
    const richtig = drahtIstA ? "Bauteil A" : "Bauteil B", falsch = drahtIstA ? "Bauteil B" : "Bauteil A";
    return {
      intro: [{ t: "text", parts: ["Das Diagramm zeigt die Kennlinien von zwei Bauteilen A und B."] }, bild],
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

const OHM_SZENEN = [
  "Ein Heizdraht in einem Versuch", "Eine Spule in einer Klingel", "Ein Vorwiderstand in einer Schaltung",
  "Eine kleine Heizfolie", "Ein Bremswiderstand im Modellauto", "Ein Draht in einer Sitzheizung",
];
/** Spannung und Widerstand mit höchstens 2 A */
const OHM_PAARE: [number, number][] = [[3, 2], [3, 4], [3, 5], [3, 10], [3, 20], [6, 4], [6, 5], [6, 10], [6, 20], [9, 5], [9, 10], [9, 20], [12, 10], [12, 20], [4, 2], [4, 5], [8, 10], [2, 4]];

function widerstandOhmRechnen(level: Level, rng: Rng): Gen {
  const [U, R] = pick(rng, OHM_PAARE);
  const szene = pick(rng, OHM_SZENEN);
  const I = rund3(U / R);
  const strom = (stufe: Level, kontext: string): Gen => mitFehlern(rechne({
    kontext,
    aufgabe: `${szene} mit dem Widerstand $${deutsch(R)}$ Ω liegt an $${deutsch(U)}$ V. Wie groß ist der Strom?`,
    gegeben: [G("U", "Spannung", U, "V"), G("R", "Widerstand", R, "Ω")],
    gesucht: ["I", "Stromstärke", "A"],
    formel: F("R = U/I", "U/I", ["R", "U", "I"], FORMEL_FALSCH, "U/R"),
    antwort: "Die Stromstärke beträgt {wert}.",
    zusammen: true,
    antwortsatz: false,
    umrechnen: false,
    tipp: "Setze die Werte in deine umgestellte Formel ein. Welche Zahl steht oben?",
  }, stufe, rng), [
    { value: rund3(R / U), message: "Du hast R durch U geteilt. Stell die Formel noch einmal nach I um." },
    { value: rund3(U * R), message: "Du hast U und R malgenommen. Stell die Formel noch einmal nach I um." },
  ]);
  if (level === 1) return strom(1, `widerstand-ohm-rechnen 1 ${U}${R} ${szene}`);
  if (level === 2) {
    const k = pick(rng, [3, 0.5, 1.5, 2].filter((f) => I * f <= 2));
    const U2 = Number((U * k).toPrecision(4)), I2 = rund3(U2 / R);
    const a = strom(1, "");
    return {
      intro: a.intro,
      steps: [...a.steps, schritt(`Jetzt liegen $${deutsch(U2)}$ V an. Wie groß ist der Strom?`, [zahlFeld(I2, "A", { label: "$I_2 =$", relTolerance: 0.01, units: ["A", "mA"], fehler: [
        { wert: I, frage: "Das ist der Strom von vorher. Die Spannung hat sich geändert, der Widerstand nicht.", tag: "Strom unverändert" },
        { wert: rund3(I / k), frage: "Du hast den Strom in die falsche Richtung verändert. Wird er bei mehr Spannung größer oder kleiner?", tag: "Richtung vertauscht" },
      ] })], "Der Widerstand bleibt gleich. Wievielmal so groß ist die Spannung jetzt?", `Der Widerstand bleibt $${deutsch(R)}$ Ω:\n$I_2 = \\frac{${deutsch(U2)}\\,\\mathsf{V}}{${deutsch(R)}\\,\\Omega} = ${deutsch(I2)}\\,\\mathsf{A}$`)],
      context: `widerstand-ohm-rechnen 2 ${U}${R} ${k} ${szene}`,
    };
  }
  // Stufe 3 (Katalog): Messreihe mit ohmschem Bauteil prüfen, genau ein Wert ist falsch
  const Rm = pick(rng, [5, 10, 20]);
  const Us = [2, 4, 6, 8];
  const falschIdx = between(rng, 0, 3);
  const faktor = pick(rng, [0.5, 1.5, 1.25, 0.75]);
  const Is = Us.map((u) => rund3(u / Rm));
  const Igezeigt = Is.map((i, k) => (k === falschIdx ? rund3(i * faktor) : i));
  const tabelle: Content = { t: "table", head: [["$U$ in $\\mathsf{V}$"], ["$I$ in $\\mathsf{A}$"]], rows: Us.map((u, k) => [[deutsch(u)], [deutsch(Igezeigt[k]!)]]), rowHeads: false } as Content;
  const namen = Us.map((u) => `Messung bei ${deutsch(u)} V`);
  return {
    intro: [{ t: "text", parts: ["Ein Konstantandraht gehorcht dem ohmschen Gesetz. In der Messreihe ist genau ein Wert falsch."] }, tabelle],
    steps: [
      schritt("Welche Messung passt nicht zu den anderen?", [{ t: "choice", options: namen, answer: [falschIdx], mistakes: namen.flatMap((n, option) => (option === falschIdx ? [] : [{ option, message: `${n}: Teile die Spannung durch die Stromstärke und vergleiche mit den anderen Zeilen.` }])) } as Content],
        "Berechne für jede Zeile Spannung durch Stromstärke. Welcher Wert weicht ab?", `Die ${namen[falschIdx]} passt nicht: Dort ergibt sich nicht $${deutsch(Rm)}$ Ω.`),
      schritt("Welche Stromstärke müsste dort stehen?", [zahlFeld(Is[falschIdx]!, "A", { label: "$I =$", relTolerance: 0.01, units: ["A", "mA"], fehler: [{ wert: Igezeigt[falschIdx]!, frage: "Das ist der falsche Wert aus der Tabelle. Welcher Widerstand gilt in den anderen Zeilen?", tag: "Wert übernommen" }] })],
        "Welchen Widerstand haben die anderen Zeilen? Er gilt auch für diese Spannung.", `$I = \\frac{${deutsch(Us[falschIdx]!)}\\,\\mathsf{V}}{${deutsch(Rm)}\\,\\Omega} = ${deutsch(Is[falschIdx]!)}\\,\\mathsf{A}$`),
    ],
    context: `widerstand-ohm-rechnen 3 ${Rm} ${falschIdx} ${faktor}`,
  };
}

// ---------------------------------------------------------------------------
// 5.3 Parallel- und Reihenschaltung, Knoten- und Maschenregel

/** Teil einer Schaltung in diesem Abschnitt: zu = Schalter geschlossen, weg = Lampe herausgedreht */
type STeil = Teil & { zu?: boolean; weg?: boolean };
type Marke = [name: string, symbol: string, wert: string];
const R = (name: string): STeil => ({ art: "widerstand", name });
const M = (name = "M"): STeil => ({ art: "motor", name });
const S = (name = "S", zu = false): STeil => ({ art: "schalter", name, zu });
const amp = (): STeil => ({ art: "strommesser", name: "A" });
const volt = (): STeil => ({ art: "spannungsmesser", name: "V" });

/**
 * Schaltung aus Teilen in der Hauptleitung (vorn) und parallelen Zweigen (je ein oder zwei Teile untereinander); ohne Zweige eine
 * Reihenschaltung. Unter den senkrechten Teilen bleibt Platz für die Messwerte. voltAn = Name des Teils, neben dem der Spannungsmesser V
 * liegt. marken: [Name des Teils, Formelzeichen, Wert].
 */
function netzBau(vorn: STeil[], zweige: STeil[][] = [], marken: Marke[] = [], voltAn?: string): SchaltAufbau {
  const f: SchaltFest[] = [];
  const drahte: SchaltDraht[] = [];
  const setze = (t: STeil, x: number, y: number, dreh: 0 | 90): number =>
    f.push({ art: t.art, x, y, dreh, ...(t.name ? { name: t.name } : {}), ...(t.zu !== undefined ? { zu: t.zu } : {}), ...(t.weg ? { weg: true } : {}) }) - 1;
  const ecke = (x: number, y: number) => setze({ art: "knoten" }, x, y, 0);
  const w = (a: number, ak: number, b: number, bk: number) => drahte.push([a, ak, b, bk]);
  const hoch = zweige.some((z) => z.length === 2);
  const unten = hoch ? 6 : 3;
  const q = setze({ art: "quelle", name: "B" }, 0, hoch ? 2 : 0, 90);
  const minus = ecke(0, unten);
  w(q, 1, minus, 0);
  let oben: [number, number] = [q, 0], sohle = minus;
  // hoher Aufbau: Die Batterie steht in der Mitte, die obere Leitung braucht links eine eigene Ecke
  if (hoch) { const plus = ecke(0, 0); w(q, 0, plus, 0); oben = [plus, 0]; }
  let breite: number;
  if (!zweige.length) {
    const abstand = marken.length || voltAn ? 4 : 3, k = vorn.length;
    vorn.forEach((t, i) => {
      const letzt = i === k - 1;
      const n = setze(t, letzt ? abstand * k : 2 + abstand * i, 0, letzt ? 90 : 0);
      w(oben[0], oben[1], n, 0);
      oben = [n, 1];
    });
    const rechts = ecke(abstand * k, unten);
    w(oben[0], oben[1], rechts, 0);
    w(rechts, 0, sohle, 0);
    breite = abstand * k + (marken.length ? 3 : 1);
  } else {
    const abstand = voltAn ? 5 : 4;
    vorn.forEach((t, i) => { const n = setze(t, 2 + 3 * i, 0, 0); w(oben[0], oben[1], n, 0); oben = [n, 1]; });
    const x0 = Math.max(abstand, 3 * vorn.length + 2);
    zweige.forEach((z, i) => {
      const x = x0 + abstand * i;
      const kopf = ecke(x, 0), fuss = ecke(x, unten);
      w(oben[0], oben[1], kopf, 0);
      w(sohle, 0, fuss, 0);
      let von: [number, number] = [kopf, 0];
      z.forEach((t, j) => {
        const n = setze(t, x, z.length === 2 ? 3 * j : hoch ? 2 : 0, 90);
        w(von[0], von[1], n, 0);
        von = [n, 1];
      });
      w(von[0], von[1], fuss, 0);
      oben = [kopf, 0]; sohle = fuss;
    });
    breite = x0 + abstand * (zweige.length - 1) + (voltAn ? 4 : marken.length ? 3 : 1);
  }
  if (voltAn) {
    const j = f.findIndex((t) => t.name === voltAn), t = f[j]!;
    const v = t.dreh === 90 ? setze(volt(), t.x + 2, t.y, 90) : setze(volt(), t.x, t.y + 2, 0);
    w(v, 0, j, 0); w(v, 1, j, 1);
  }
  const mk = marken.map(([name, symbol, wert]) => ({ teil: f.findIndex((t) => t.name === name), symbol, wert }));
  return { breite, hoehe: unten + 1, fest: f, drahte, ...(mk.length ? { marken: mk } : {}) };
}

/** Bau-Lücke: die Teile der Schaltung kommen in die Leiste (Schalter offen), die Musterlösung ergibt sich aus den Netzen des Aufbaus */
function bauGap(aufbau: SchaltAufbau, szenarien: SchaltSzenario[], struktur: SchaltStruktur[] = []): Content {
  const fest = aufbau.fest!;
  const echte = fest.map((t, i) => ({ t, i })).filter(({ t }) => t.art !== "knoten");
  const neu = new Map(echte.map(({ i }, j) => [i, j]));
  const eltern = new Map<string, string>();
  const wurzel = (k: string): string => { const p = eltern.get(k); return p === undefined || p === k ? k : wurzel(p); };
  const klemmen: [number, number][] = [];
  for (const d of aufbau.drahte!) {
    for (const [i, k] of [[d[0], d[1]], [d[2], d[3]]] as const) if (!klemmen.some(([a, b]) => a === i && b === k)) klemmen.push([i, k]);
    eltern.set(wurzel(`${d[0]}.${d[1]}`), wurzel(`${d[2]}.${d[3]}`));
  }
  const drahte: SchaltDraht[] = [];
  const letzte = new Map<string, [number, number]>();
  for (const [i, k] of klemmen) {
    const j = neu.get(i);
    if (j === undefined) continue;
    const netz = wurzel(`${i}.${k}`), vor = letzte.get(netz);
    if (vor) drahte.push([vor[0], vor[1], j, k]);
    letzte.set(netz, [j, k]);
  }
  return {
    t: "schaltplan",
    draw: {
      gap: "schaltplan", modus: "bauen", aufbau: { breite: aufbau.breite, hoehe: aufbau.hoehe },
      leiste: echte.map(({ t }) => ({ art: t.art, ...(t.name ? { name: t.name } : {}) })),
      szenarien, ...(struktur.length ? { struktur } : {}),
      loesung: { teile: echte.map(({ t }) => ({ x: t.x, y: t.y, dreh: t.dreh ?? 0 })), drahte },
    },
  };
}

const lesen = (aufbau: SchaltAufbau): Content => ({ t: "schaltplan", draw: { gap: "schaltplan", modus: "lesen", aufbau } });

/** Verhalten beschreiben, nie „Reihe“ oder „parallel“: Jede Schaltung, die sich so verhält, zählt */
interface Bauauftrag { text: string; aufbau: () => SchaltAufbau; szenarien: SchaltSzenario[]; tipp: string; erkl: string; kurz: string }
const SZ = (schalter: Record<string, 0 | 1>, leuchtet: string[], weg?: string[]): SchaltSzenario => ({ schalter, leuchtet, ...(weg ? { weg } : {}) });
const eigeneSchalter = (a: STeil, b: STeil, text: string, kurz: string): Bauauftrag => ({
  text, kurz,
  aufbau: () => netzBau([], [[S("S_1"), a], [S("S_2"), b]]),
  szenarien: ([[1, 1], [1, 0], [0, 1], [0, 0]] as const).map(([x, y]) => SZ({ S_1: x, S_2: y }, [...(x ? [a.name!] : []), ...(y ? [b.name!] : [])])),
  tipp: "Was passiert mit dem einen Gerät, wenn du nur den Schalter des anderen öffnest? Jedes braucht seinen eigenen Weg zur Batterie.",
  erkl: `Jedes Gerät hat seinen eigenen Zweig mit eigenem Schalter: ${a.name} mit $S_1$, ${b.name} mit $S_2$. Die Zweige liegen parallel an der Batterie.`,
});
const dauerUndSchalter = (a: STeil, b: STeil, text: string, kurz: string): Bauauftrag => ({
  text, kurz,
  aufbau: () => netzBau([], [[a], [S("S"), b]]),
  szenarien: [SZ({ S: 1 }, [a.name!, b.name!]), SZ({ S: 0 }, [a.name!])],
  tipp: `Darf der Schalter auch im Weg von $${a.name}$ liegen?`,
  erkl: `Der Schalter liegt nur im Zweig von $${b.name}$. $${a.name}$ hat einen eigenen Zweig ohne Schalter.`,
});
const hauptschalterParallel = (text: string, kurz: string): Bauauftrag => ({
  text, kurz,
  aufbau: () => netzBau([S("S")], [[lampe("L_1")], [lampe("L_2")]]),
  szenarien: [SZ({ S: 1 }, ["L_1", "L_2"]), SZ({ S: 0 }, []), SZ({ S: 1 }, ["L_2"], ["L_1"]), SZ({ S: 1 }, ["L_1"], ["L_2"])],
  tipp: "Welcher Teil des Weges muss für beide Lampen gemeinsam sein, und welcher Teil darf es nicht sein?",
  erkl: "Der Schalter sitzt vor der Verzweigung, also im gemeinsamen Teil. Danach hat jede Lampe ihren eigenen Zweig.",
});
const eineKette = (namen: string[], mitSchalter: boolean, text: string, kurz: string): Bauauftrag => ({
  text, kurz,
  aufbau: () => netzBau([...(mitSchalter ? [S("S")] : []), ...namen.map((n) => lampe(n))]),
  szenarien: [...(mitSchalter ? [SZ({ S: 1 }, namen), SZ({ S: 0 }, [])] : [SZ({}, namen)]), ...namen.map((n) => SZ(mitSchalter ? { S: 1 } : {}, [], [n]))],
  tipp: "Fällt eine Lampe weg, darf kein Weg mehr übrig bleiben. Wie viele Wege darf es also geben?",
  erkl: `Es gibt nur einen einzigen Weg durch ${mitSchalter ? "den Schalter und " : ""}alle Lampen: Sie liegen in Reihe. Fehlt eine, ist der Weg unterbrochen.`,
});
const dreiFrei = (text: string, kurz: string): Bauauftrag => ({
  text, kurz,
  aufbau: () => netzBau([], [[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]]),
  szenarien: [SZ({}, ["L_1", "L_2", "L_3"]), SZ({}, ["L_2", "L_3"], ["L_1"]), SZ({}, ["L_1", "L_3"], ["L_2"]), SZ({}, ["L_1", "L_2"], ["L_3"])],
  tipp: "Kann eine Lampe dunkel werden, wenn eine andere fehlt, falls jede ihren eigenen Weg hat?",
  erkl: "Jede Lampe hat ihren eigenen Zweig an der Batterie: Die drei Lampen liegen parallel.",
});
const BAUAUFTRAEGE: Bauauftrag[] = [
  eigeneSchalter(lampe("L_1"), lampe("L_2"), "In einem Zimmer hängen die Lampen $L_1$ und $L_2$. Der Schalter $S_1$ schaltet nur $L_1$, der Schalter $S_2$ nur $L_2$.", "zimmer"),
  eigeneSchalter(lampe("L"), M(), "Im Bad gibt es eine Lampe $L$ und einen Lüfter mit dem Motor $M$. $S_1$ schaltet nur die Lampe, $S_2$ nur den Lüfter.", "bad"),
  hauptschalterParallel("Zwei Lampen $L_1$ und $L_2$ gehen gemeinsam mit dem Schalter $S$ an und aus. Ist eine Lampe kaputt, leuchtet die andere weiter.", "flur"),
  eineKette(["L_1", "L_2"], true, "Bei zwei Lampen $L_1$ und $L_2$ schaltet der Schalter $S$ beide. Schraubst du eine Lampe heraus, ist auch die andere dunkel.", "kette2"),
  eineKette(["L_1", "L_2", "L_3"], false, "Eine kleine Lichterkette hat die Lampen $L_1$, $L_2$ und $L_3$. Schraubst du irgendeine heraus, gehen alle aus.", "kette3"),
  dreiFrei("Drei Lampen $L_1$, $L_2$ und $L_3$ leuchten gleichzeitig. Jede leuchtet weiter, auch wenn du die anderen herausschraubst.", "drei"),
  {
    text: "Schraubst du die Lampe $L_1$ heraus, gehen alle aus. Schraubst du $L_2$ oder $L_3$ heraus, leuchten die übrigen Lampen weiter.", kurz: "haupt",
    aufbau: () => netzBau([lampe("L_1")], [[lampe("L_2")], [lampe("L_3")]]),
    szenarien: [SZ({}, ["L_1", "L_2", "L_3"]), SZ({}, [], ["L_1"]), SZ({}, ["L_1", "L_3"], ["L_2"]), SZ({}, ["L_1", "L_2"], ["L_3"])],
    tipp: "Durch welche Lampe muss der Strom immer fließen, egal welchen Weg er danach nimmt?",
    erkl: "$L_1$ liegt in der Hauptleitung. Dahinter teilt sich der Strom auf die Zweige mit $L_2$ und $L_3$.",
  },
  {
    text: "$L_1$ und $L_2$ gehen nur gemeinsam an und aus: Fehlt eine, ist die andere dunkel. $L_3$ leuchtet immer, auch wenn $L_1$ oder $L_2$ fehlt. Ohne $L_3$ leuchten die beiden anderen weiter.", kurz: "zweig",
    aufbau: () => netzBau([], [[lampe("L_1"), lampe("L_2")], [lampe("L_3")]]),
    szenarien: [SZ({}, ["L_1", "L_2", "L_3"]), SZ({}, ["L_3"], ["L_1"]), SZ({}, ["L_3"], ["L_2"]), SZ({}, ["L_1", "L_2"], ["L_3"])],
    tipp: "Welche zwei Lampen teilen sich einen Weg, und welche Lampe hat einen Weg für sich?",
    erkl: "$L_1$ und $L_2$ liegen zusammen in einem Zweig, $L_3$ in einem eigenen Zweig daneben.",
  },
  {
    text: "Der Schalter $S_1$ schaltet alles aus. Ist $S_1$ geschlossen, leuchtet $L_1$. Die Lampe $L_2$ lässt sich zusätzlich mit $S_2$ schalten.", kurz: "zusatz",
    aufbau: () => netzBau([S("S_1")], [[lampe("L_1")], [S("S_2"), lampe("L_2")]]),
    szenarien: [SZ({ S_1: 1, S_2: 1 }, ["L_1", "L_2"]), SZ({ S_1: 1, S_2: 0 }, ["L_1"]), SZ({ S_1: 0, S_2: 1 }, []), SZ({ S_1: 0, S_2: 0 }, [])],
    tipp: "Welcher Schalter muss im gemeinsamen Teil des Weges sitzen, welcher nur im Weg von $L_2$?",
    erkl: "$S_1$ sitzt vor der Verzweigung, $S_2$ nur im Zweig von $L_2$.",
  },
  {
    text: "Die Lampe $L_1$ leuchtet immer. Die Lampe $L_2$ leuchtet nur, wenn der Schalter $S$ geschlossen ist.", kurz: "dauer",
    aufbau: () => netzBau([], [[lampe("L_1")], [S("S"), lampe("L_2")]]),
    szenarien: [SZ({ S: 1 }, ["L_1", "L_2"]), SZ({ S: 0 }, ["L_1"])],
    tipp: "Darf der Schalter auch im Weg von $L_1$ liegen?",
    erkl: "Der Schalter liegt nur im Zweig von $L_2$. $L_1$ hat einen eigenen Zweig ohne Schalter.",
  },
  eigeneSchalter(lampe("L"), M(), "In der Küche hängen eine Lampe $L$ und eine Abzugshaube mit dem Motor $M$. Der Schalter $S_1$ schaltet nur $L$, der Schalter $S_2$ nur $M$.", "kueche"),
  eigeneSchalter(M("M_1"), M("M_2"), "In einer Werkstatt laufen zwei Lüfter mit den Motoren $M_1$ und $M_2$. $S_1$ schaltet nur den ersten, $S_2$ nur den zweiten.", "luefter"),
  eigeneSchalter(M(), lampe("L"), "Ein Modellkran hat einen Motor $M$ und eine Lampe $L$. Mit $S_1$ startest du nur den Motor, mit $S_2$ nur die Lampe.", "kran"),
  dauerUndSchalter(lampe("L"), M(), "Die Lampe $L$ leuchtet immer. Der Motor $M$ läuft nur, wenn der Schalter $S$ geschlossen ist.", "dauerlampe"),
  dauerUndSchalter(M(), lampe("L"), "Eine Pumpe mit dem Motor $M$ läuft immer. Die Lampe $L$ leuchtet nur, wenn der Schalter $S$ geschlossen ist.", "pumpe"),
  eineKette(["L_1", "L_2"], false, "Zwei Lampen $L_1$ und $L_2$ leuchten ohne Schalter. Schraubst du eine heraus, ist auch die andere dunkel.", "kette2ohne"),
  eineKette(["L_1", "L_2", "L_3"], true, "Eine Lichterkette mit den Lampen $L_1$, $L_2$ und $L_3$ wird mit dem Schalter $S$ eingeschaltet. Fehlt eine Lampe, bleiben alle dunkel.", "kette3schalter"),
  {
    text: "Zwei Lampen $L_1$ und $L_2$ leuchten ohne Schalter. Schraubst du eine heraus, leuchtet die andere weiter.", kurz: "zweiohne",
    aufbau: () => netzBau([], [[lampe("L_1")], [lampe("L_2")]]),
    szenarien: [SZ({}, ["L_1", "L_2"]), SZ({}, ["L_2"], ["L_1"]), SZ({}, ["L_1"], ["L_2"])],
    tipp: "Braucht jede Lampe einen eigenen Weg zur Batterie?",
    erkl: "Jede Lampe hat ihren eigenen Zweig an der Batterie: Die Lampen liegen parallel.",
  },
  {
    text: "Schraubst du $L_1$ heraus, sind alle dunkel. $L_2$ leuchtet, wenn $L_1$ eingeschraubt ist. $L_3$ leuchtet nur bei geschlossenem Schalter $S$.", kurz: "hauptschalterzweig",
    aufbau: () => netzBau([lampe("L_1")], [[lampe("L_2")], [S("S"), lampe("L_3")]]),
    szenarien: [SZ({ S: 1 }, ["L_1", "L_2", "L_3"]), SZ({ S: 0 }, ["L_1", "L_2"]), SZ({ S: 1 }, [], ["L_1"]), SZ({ S: 1 }, ["L_1", "L_3"], ["L_2"])],
    tipp: "Welche Lampe gehört in den gemeinsamen Teil des Weges, und in welchen Zweig gehört der Schalter?",
    erkl: "$L_1$ liegt in der Hauptleitung. Dahinter liegen zwei Zweige: einer mit $L_2$, einer mit $S$ und $L_3$.",
  },
  {
    text: "Der Schalter $S$ schaltet alles aus. $L_1$ und $L_2$ gehen nur gemeinsam an und aus. $L_3$ leuchtet auch dann, wenn $L_1$ fehlt.", kurz: "schalterzweig",
    aufbau: () => netzBau([S("S")], [[lampe("L_1"), lampe("L_2")], [lampe("L_3")]]),
    szenarien: [SZ({ S: 1 }, ["L_1", "L_2", "L_3"]), SZ({ S: 0 }, []), SZ({ S: 1 }, ["L_3"], ["L_1"]), SZ({ S: 1 }, ["L_3"], ["L_2"]), SZ({ S: 1 }, ["L_1", "L_2"], ["L_3"])],
    tipp: "Was liegt für alle gemeinsam, und welche zwei Lampen teilen sich einen Zweig?",
    erkl: "$S$ sitzt vor der Verzweigung. In einem Zweig liegen $L_1$ und $L_2$ hintereinander, im anderen $L_3$.",
  },
];

function schaltReiheParallel(level: Level, rng: Rng): Gen {
  const bauteilPaare: { t1: Teil; t2: Teil; t3?: Teil; bez: string }[] = [
    { t1: lampe("L_1"), t2: lampe("L_2"), bez: "Zwei Lampen ($L_1$ und $L_2$)" },
    { t1: lampe("C"), t2: lampe("D"), bez: "Zwei Lampen ($C$ und $D$)" },
    { t1: lampe("L"), t2: lampe("G"), bez: "Zwei Glühlampen ($L$ und $G$)" },
    { t1: R("R_1"), t2: R("R_2"), bez: "Zwei Widerstände ($R_1$ und $R_2$)" },
    { t1: R("R_A"), t2: R("R_B"), bez: "Zwei Widerstände ($R_A$ und $R_B$)" },
    { t1: lampe("L"), t2: R("R"), bez: "Eine Lampe $L$ und ein Widerstand $R$" },
    { t1: R("R"), t2: lampe("L"), bez: "Ein Widerstand $R$ und eine Lampe $L$" },
    { t1: lampe("L"), t2: M(), bez: "Eine Lampe $L$ und ein Motor $M$" },
    { t1: R("R"), t2: M(), bez: "Ein Widerstand $R$ und ein Motor $M$" },
    { t1: lampe("L_1"), t2: lampe("L_2"), t3: lampe("L_3"), bez: "Drei Lampen ($L_1$, $L_2$ und $L_3$)" },
    { t1: R("R_1"), t2: R("R_2"), t3: R("R_3"), bez: "Drei Widerstände ($R_1$, $R_2$ und $R_3$)" },
    { t1: lampe("L_1"), t2: lampe("L_2"), t3: R("R"), bez: "Zwei Lampen und ein Widerstand" },
  ];
  if (level === 1) {
    const p = pick(rng, bauteilPaare);
    const teile = p.t3 ? [p.t1, p.t2, p.t3] : [p.t1, p.t2];
    const reihe = reiheAufbau(teile);
    const parallel = p.t3 ? parallelAufbau([[p.t1], [p.t2], [p.t3]], p.t1) : parallelAufbau([[p.t1], [p.t2]], p.t1);
    const sucheReihe = rng() < 0.5;
    // dritte Karte: bei drei Bauteilen eine gemischte Schaltung, bei zweien eine Reihe, in der ein Draht ein Bauteil überbrückt
    const dritte = p.t3
      ? { karte: planStill(parallelAufbau([[p.t1], [p.t2, p.t3]], p.t1)), ok: false, grund: "Hier gibt es Verzweigungen, und in einem Zweig liegen zwei Bauteile hintereinander. Ist das die gesuchte Art?" }
      : { karte: planStill({ ...reihe, drahte: [...reihe.drahte!, [1, 0, 1, 1] as SchaltDraht] }), ok: false, grund: "Ein Draht überbrückt hier ein Bauteil. Fließt durch dieses Bauteil noch Strom?" };
    return {
      intro: [{ t: "text", parts: [`${p.bez} sollen an einer Quelle betrieben werden.`, sucheReihe ? "Welche Schaltung ist eine Reihenschaltung?" : "Welche Schaltung ist eine Parallelschaltung?"] }],
      steps: [schritt(sucheReihe ? "Wähle die Reihenschaltung." : "Wähle die Parallelschaltung.", [kartenWahl(rng, [
        { karte: planStill(sucheReihe ? reihe : parallel), ok: true },
        { karte: planStill(sucheReihe ? parallel : reihe), ok: false, grund: sucheReihe ? "Verfolge den Weg des Stroms. Gibt es hier nur einen?" : "Verfolge den Weg des Stroms. Kann er sich irgendwo aufteilen?" },
        dritte,
      ])], sucheReihe ? "Verfolge den Strom von der Batterie aus. Wo kann er sich aufteilen?" : "Verfolge den Strom von der Batterie aus. Wie viele Wege führen zurück?", sucheReihe ? "Die Reihenschaltung hat einen einzigen Stromweg ohne Verzweigung." : "Die Parallelschaltung hat für jedes Bauteil einen eigenen Zweig.")],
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
      { aufbau: parallelAufbau([[lampe("C")], [lampe("D"), lampe("E")]], lampe("C")), name: "C parallel zu D und E", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("C"), lampe("D")], [{ art: "widerstand", name: "R" } as Teil]], lampe("C")), name: "C und D in Reihe, R parallel", typ: "gemischt" },
      { aufbau: parallelAufbau([[lampe("L_1")], [lampe("L_2")], [{ art: "widerstand", name: "R" } as Teil]], lampe("L_1")), name: "L_1, L_2 und R alle parallel", typ: "parallel" },
      { aufbau: parallelAufbau([[lampe("L")], [{ art: "motor", name: "M" } as Teil]], lampe("L")), name: "L und M parallel", typ: "parallel" },
      { aufbau: reiheAufbau([lampe("L"), { art: "motor", name: "M" } as Teil]), name: "L und M in Reihe", typ: "reihe" },
      { aufbau: parallelAufbau([[lampe("L_1"), lampe("L_2")], [{ art: "motor", name: "M" } as Teil]], lampe("L_1")), name: "L_1 und L_2 in Reihe, M parallel", typ: "gemischt" },
      { aufbau: parallelAufbau([[{ art: "widerstand", name: "R_1" } as Teil, { art: "widerstand", name: "R_2" } as Teil], [{ art: "widerstand", name: "R_3" } as Teil]], { art: "widerstand", name: "R_1" } as Teil), name: "R_1 und R_2 in Reihe, R_3 parallel", typ: "gemischt" },
      { aufbau: reiheAufbau([lampe("C"), lampe("D")]), name: "C und D in Reihe", typ: "reihe" },
      { aufbau: parallelAufbau([[lampe("C")], [lampe("D")]], lampe("C")), name: "C und D parallel", typ: "parallel" },
    ];
    const c = pick(rng, circuits);
    const TEXT = { reihe: "Eine reine Reihenschaltung.", parallel: "Eine reine Parallelschaltung.", gemischt: "Eine gemischte Schaltung." } as const;
    const GRUND: Record<keyof typeof TEXT, Record<keyof typeof TEXT, string>> = {
      gemischt: { reihe: "Kann sich der Strom an einer Stelle aufteilen?", parallel: "Liegen irgendwo zwei Bauteile hintereinander im selben Weg?", gemischt: "" },
      parallel: { reihe: "Wie viele Wege führen von der Batterie zurück zur Batterie?", gemischt: "Liegen irgendwo zwei Bauteile hintereinander im selben Weg?", parallel: "" },
      reihe: { parallel: "Kann sich der Strom an einer Stelle aufteilen?", gemischt: "Gibt es irgendwo eine Verzweigung?", reihe: "" },
    };
    const typ = c.typ as keyof typeof TEXT;
    const falsche = (Object.keys(TEXT) as (keyof typeof TEXT)[]).filter((t) => t !== typ).map((t) => FALSCH(TEXT[t], GRUND[typ][t]));
    return {
      intro: [{ t: "text", parts: ["Sieh dir den Schaltplan an."] }, planStill(c.aufbau)],
      steps: [schritt("Wie heißt diese Schaltung?", [wahl(rng, TEXT[typ], falsche)], "Gibt es Verzweigungen? Liegen in einem Weg mehrere Bauteile hintereinander?", `Richtig: ${TEXT[typ]}`)],
      context: `schalt-reihe-parallel 2 ${c.name}`,
    };
  }
  const auftrag = pick(rng, BAUAUFTRAEGE);
  return {
    intro: [{ t: "text", parts: [auftrag.text] }],
    steps: [schritt("Baue die Schaltung mit einer Batterie.", [bauGap(auftrag.aufbau(), auftrag.szenarien)], auftrag.tipp, auftrag.erkl)],
    context: `schalt-reihe-parallel 3 ${auftrag.kurz}`,
  };
}

/** Rückmeldungen zu typischen falschen Werten; gleiche oder nicht positive Werte fallen weg */
const fehlerWerte = (richtig: number, ...f: [number, string, string][]) => f.flatMap(([wert, frage, tag], i) => (wert <= 0 || Math.abs(wert - richtig) < 1e-6 || f.slice(0, i).some((g) => Math.abs(g[0] - wert) < 1e-6) ? [] : [{ wert: Math.round(wert * 1000) / 1000, frage, tag }]));
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const wertA = (n: number) => `${deutsch(n)} A`;
const wertV = (n: number) => `${deutsch(n)} V`;
const feldA = (label: string, wert: number, ...f: [number, string, string][]) => zahlFeld(wert, "A", { label, relTolerance: 0.01, units: ["A", "mA"], fehler: fehlerWerte(wert, ...f) });
const feldV = (label: string, wert: number, ...f: [number, string, string][]) => zahlFeld(wert, "V", { label, relTolerance: 0.01, units: ["V", "mV"], fehler: fehlerWerte(wert, ...f) });
const mA = (n: number) => `${deutsch(n).replace(",", "{,}")}\\,\\mathsf{A}`;
const mV = (n: number) => `${deutsch(n).replace(",", "{,}")}\\,\\mathsf{V}`;

function schaltKnoten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const I1 = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]);
    const I2 = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].filter((i) => i !== I1));
    const I0 = r3(I1 + I2);
    const gesucht = pick(rng, [0, 1, 2]);
    const q = (n: number, wert: number) => (gesucht === n ? "?" : wertA(wert));
    const aufbau = netzBau([], [[lampe("L_1")], [lampe("L_2")]], [["B", "I_0", q(0, I0)], ["L_1", "I_1", q(1, I1)], ["L_2", "I_2", q(2, I2)]]);
    const andere = gesucht === 1 ? I2 : I1;
    const ziel = [I0, I1, I2][gesucht]!;
    const feld = gesucht === 0
      ? feldA("$I_0 =$", ziel, [Math.abs(I1 - I2), "Kommt am Knoten etwas weg? Beide Zweigströme fließen aus der Leitung mit $I_0$.", "Differenz statt Summe"], [I1, "Das ist nur ein Zweigstrom. Wohin geht der andere?", "nur ein Strom"], [I2, "Das ist nur ein Zweigstrom. Wohin geht der andere?", "nur ein Strom"])
      : feldA(`$I_${gesucht} =$`, ziel, [I0 + andere, "Ein Zweigstrom ist nur ein Teil des Stroms aus der Hauptleitung. Kann er größer als dieser sein?", "Summe statt Differenz"], [I0, "Das ist der Strom in der Hauptleitung. Er teilt sich auf.", "Gesamtstrom abgeschrieben"], [andere, "Das ist der Strom im anderen Zweig. Gesucht ist deiner.", "anderer Zweig"]);
    return {
      intro: [{ t: "text", parts: ["Im Schaltplan siehst du Stromstärken."] }, planStill(aufbau)],
      steps: [schritt("Lies die Werte im Plan ab und bestimme den fehlenden Strom.", [feld], "Am Knoten fließt genauso viel hinaus wie hinein. Welche Ströme fließen hinein, welche hinaus?",
        gesucht === 0 ? `Am Knoten teilt sich $I_0$ auf:\n$I_0 = I_1 + I_2 = ${mA(I1)} + ${mA(I2)} = ${mA(I0)}$` : `Der Strom aus der Hauptleitung teilt sich auf:\n$I_${gesucht} = I_0 - I_${gesucht === 1 ? 2 : 1} = ${mA(I0)} - ${mA(andere)} = ${mA(ziel)}$`)],
      context: `schalt-knoten 1 ${I1} ${I2} ${gesucht}`,
    };
  }
  if (level === 2) {
    const zweig = [0.1, 0.2, 0.3, 0.4, 0.5];
    const [I1, I2, I3] = [pick(rng, zweig), pick(rng, zweig), pick(rng, zweig)];
    const I4 = r3(I2 + I3), I0 = r3(I1 + I4);
    const vorwaerts = rng() < 0.5;
    const marken: Marke[] = vorwaerts
      ? [["B", "I_0", "?"], ["L_1", "I_1", wertA(I1)], ["L_2", "I_2", wertA(I2)], ["L_3", "I_3", wertA(I3)]]
      : [["B", "I_0", wertA(I0)], ["L_1", "I_1", wertA(I1)], ["L_2", "I_2", wertA(I2)], ["L_3", "I_3", "?"]];
    const aufbau = netzBau([], [[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]], marken);
    const zwischen = "Wie groß ist der Strom $I_4$ in der oberen Leitung zwischen den Abzweigen zu $L_1$ und zu $L_2$?";
    const schritte = vorwaerts
      ? [
        schritt(zwischen, [feldA("$I_4 =$", I4, [I1 + I2 + I3, "Ist der Strom für $L_1$ schon abgebogen, bevor du zu dieser Leitung kommst?", "alle Ströme addiert"], [I2, "Diese Leitung versorgt noch mehr als eine Lampe.", "nur ein Strom"], [Math.abs(I2 - I3), "Beide Ströme müssen durch diese Leitung. Was heißt das für die Summe?", "Differenz"])], "Welche Lampen bekommen ihren Strom über diese Leitung?", `$I_4 = I_2 + I_3 = ${mA(I2)} + ${mA(I3)} = ${mA(I4)}$`),
        schritt("Wie groß ist der Strom $I_0$ an der Batterie?", [feldA("$I_0 =$", I0, [I4, "Am ersten Knoten ist auch schon der Strom für $L_1$ abgebogen.", "Zweig vergessen"], [I1, "Das ist nur ein Zweigstrom.", "nur ein Strom"], [Math.abs(I4 - I1), "Beide Ströme kommen aus der Leitung mit $I_0$. Was heißt das für die Summe?", "Differenz"])], "Am ersten Knoten teilt sich der Strom auf zwei Wege auf. Welche sind das?", `$I_0 = I_1 + I_4 = ${mA(I1)} + ${mA(I4)} = ${mA(I0)}$`),
      ]
      : [
        schritt(zwischen, [feldA("$I_4 =$", I4, [I0 + I1, "Der Strom für $L_1$ ist vor dieser Leitung schon abgebogen. Wird der Rest größer?", "addiert"], [I0, "Ein Teil ist schon zu $L_1$ abgebogen.", "Gesamtstrom abgeschrieben"], [I2, "Diese Leitung versorgt noch mehr als eine Lampe.", "nur ein Strom"])], "Was ist am ersten Knoten aus der Hauptleitung schon abgebogen?", `$I_4 = I_0 - I_1 = ${mA(I0)} - ${mA(I1)} = ${mA(I4)}$`),
        schritt("Wie groß ist der Strom $I_3$ durch $L_3$?", [feldA("$I_3 =$", I3, [I4 + I2, "Am zweiten Knoten teilt sich $I_4$ auf. Kann ein Teil größer als das Ganze sein?", "addiert"], [I4, "Ein Teil von $I_4$ biegt zu $L_2$ ab.", "Zwischenstrom"], [I0 - I1, "Ein Teil davon fließt durch $L_2$.", "Zwischenstrom"])], "Wohin teilt sich $I_4$ am zweiten Knoten auf?", `$I_3 = I_4 - I_2 = ${mA(I4)} - ${mA(I2)} = ${mA(I3)}$`),
      ];
    return { intro: [{ t: "text", parts: ["Im Schaltplan liegen drei Lampen nebeneinander."] }, planStill(aufbau)], steps: schritte, context: `schalt-knoten 2 ${I1} ${I2} ${I3} ${vorwaerts}` };
  }
  const U0 = pick(rng, [6, 9, 12, 15]);
  const U2 = pick(rng, [2, 3, 4, 5].filter((u) => u <= U0 - 2 && u !== U0 / 2));
  const U1 = U0 - U2;
  const I2 = pick(rng, [0.1, 0.2, 0.3]), I3 = pick(rng, [0.2, 0.4, 0.5]), I1 = r3(I2 + I3);
  const aufbau = netzBau([lampe("L_1")], [[lampe("L_2")], [lampe("L_3")]], [["B", "U_0", wertV(U0)], ["L_1", "I_1", wertA(I1)], ["L_1", "U_1", "?"], ["L_2", "I_2", wertA(I2)], ["L_2", "U_2", wertV(U2)], ["L_3", "I_3", "?"]]);
  return {
    intro: [{ t: "text", parts: ["$L_2$ und $L_3$ liegen hinter $L_1$ nebeneinander. Im Plan stehen die bekannten Werte."] }, planStill(aufbau)],
    steps: [
      schritt("Wie groß ist der Strom $I_3$ durch $L_3$?", [feldA("$I_3 =$", I3, [I1 + I2, "$I_1$ teilt sich hinter $L_1$ auf. Kann ein Teil größer sein als das Ganze?", "Summe statt Differenz"], [I1, "Das ist der Strom vor der Verzweigung.", "Gesamtstrom abgeschrieben"], [I2, "Das ist der Strom durch $L_2$.", "anderer Zweig"])], "Wohin fließt $I_1$ nach der Lampe $L_1$?", `Knotenregel:\n$I_3 = I_1 - I_2 = ${mA(I1)} - ${mA(I2)} = ${mA(I3)}$`),
      schritt("Wie groß ist die Spannung $U_1$ an $L_1$?", [feldV("$U_1 =$", U1, [U0 + U2, "An $L_1$ kann nicht mehr Spannung liegen, als die Batterie hat.", "addiert"], [U0, "Ein Teil der Energie je Elektron wird noch in $L_2$ oder $L_3$ abgegeben.", "Quellenspannung abgeschrieben"], [U2, "Das ist die Spannung an $L_2$. Welche Spannung haben die Bauteile zusammen?", "andere Lampe"])], "Ein Elektron läuft durch $L_1$ und dann durch $L_2$. Was weißt du über beide Spannungen zusammen?", `Maschenregel:\n$U_1 = U_0 - U_2 = ${mV(U0)} - ${mV(U2)} = ${mV(U1)}$`),
    ],
    context: `schalt-knoten 3 ${U0} ${U2} ${I2} ${I3}`,
  };
}

/** schalt-knoten-modell: Stufe 1 Begründung wählen, Stufe 2 zwei Lücken im Begründungstext, Stufe 3 Elektronen im Modell zählen und begründen */
const KNOTEN_WAHL: Frage[] = [
  { frage: "Warum gilt an einem Knoten: Summe hinein gleich Summe heraus?", richtig: "Elektronen entstehen und verschwinden nicht.", falsch: [FALSCH("Im Knoten wird ein Teil der Elektronen aufgebraucht.", "Würden Elektronen aufgebraucht, käme weniger heraus. Was misst man aber?"), FALSCH("Im Knoten entstehen neue Elektronen.", "Dann käme mehr heraus als hinein. Was misst man aber?")], hint: "Können am Knoten Elektronen verschwinden oder dazukommen?", erklaerung: "Elektronen entstehen und verschwinden nicht. Was in den Knoten hineinfließt, fließt auch wieder heraus." },
  { frage: "Warum ist die Stromstärke in der Hauptleitung größer als in einem Zweig?", richtig: "Die Elektronen verteilen sich auf die Zweige.", falsch: [FALSCH("In der Hauptleitung entstehen Elektronen.", "Elektronen entstehen nicht. Was geschieht mit ihnen am Knoten?"), FALSCH("In den Zweigen werden Elektronen aufgebraucht.", "Elektronen werden nicht aufgebraucht. Was geschieht mit ihnen am Knoten?")], hint: "Was geschieht mit den Elektronen der Hauptleitung am Knoten?", erklaerung: "Am Knoten teilen sich die Elektronen auf die Zweige auf. Jeder Zweig führt nur einen Teil des Stroms." },
  { frage: "Warum fließt in einem unverzweigten Stromkreis überall derselbe Strom?", richtig: "Alle Elektronen müssen denselben Weg nehmen.", falsch: [FALSCH("Die Lampe hält einige Elektronen fest.", "Dann wäre der Strom hinter der Lampe kleiner. Was misst man aber?"), FALSCH("Die Batterie liefert unterwegs immer neue Elektronen.", "Elektronen entstehen nicht neu. Warum ist der Strom überall gleich?")], hint: "Gibt es im unverzweigten Kreis eine Stelle, an der Elektronen abbiegen oder verschwinden können?", erklaerung: "Ohne Verzweigung gibt es nur einen Weg. Kein Elektron verschwindet, also ist der Strom überall gleich." },
  { frage: "Ein Kind sagt: „Hinter der Lampe fließt weniger Strom, weil sie Strom aufbraucht.“ Was ist richtig?", richtig: "Der Strom ist vor und hinter der Lampe gleich.", falsch: [FALSCH("Hinter der Lampe fließt nur noch ein kleinerer Strom.", "Verschwinden in der Lampe Elektronen? Was geben sie dort ab?"), FALSCH("Hinter der Lampe fließt mehr Strom.", "Entstehen in der Lampe Elektronen? Was geben sie dort ab?")], hint: "Verschwinden in der Lampe Elektronen, oder geben sie nur etwas ab?", erklaerung: "In der Lampe geben die Elektronen Energie ab, aber kein Elektron verschwindet. Der Strom ist vor und hinter der Lampe gleich." },
  { frage: "Was geschieht mit den Elektronen an einem Knoten, an dem sich die Leitung in zwei Zweige teilt?", richtig: "Sie teilen sich auf beide Zweige auf.", falsch: [FALSCH("Sie bleiben im Knoten stehen.", "Dann würden sich dort immer mehr Elektronen sammeln. Was geschieht stattdessen?"), FALSCH("Sie nehmen alle nur den kürzeren Weg.", "Durch beide Zweige fließt ein Strom. Was geschieht also?")], hint: "Fließt in beiden Zweigen ein Strom?", erklaerung: "Die Elektronen teilen sich auf die Zweige auf. Zusammen sind es so viele wie in der Hauptleitung." },
  { frage: "Welche Erhaltung steckt hinter der Knotenregel?", richtig: "Die Zahl der Elektronen bleibt erhalten.", falsch: [FALSCH("Die Spannung bleibt erhalten.", "Die Knotenregel handelt von Strömen. Was zählt ein Strom?"), FALSCH("Die Geschwindigkeit der Elektronen bleibt gleich.", "Die Knotenregel handelt von Strömen. Was zählt ein Strom?")], hint: "Ein Strom gibt an, wie viele Elektronen in jeder Sekunde vorbeikommen. Was bleibt am Knoten erhalten?", erklaerung: "Elektronen entstehen und verschwinden nicht. Deshalb ist die Summe der Ströme am Knoten hinein und heraus gleich." },
  { frage: "Ein Strommesser zeigt vor einem Knoten 0,6 A. Die beiden Zweige dahinter sind gleich gebaut. Warum misst man in jedem 0,3 A?", richtig: "Die Elektronen teilen sich gleich auf.", falsch: [FALSCH("Jeder Zweig erzeugt neue Elektronen.", "Elektronen entstehen nicht. Wie viele kommen am Knoten an?"), FALSCH("Die Hälfte der Elektronen verschwindet am Knoten.", "Elektronen gehen nicht verloren. Was geschieht mit ihnen am Knoten?")], hint: "Wohin können die Elektronen am Knoten fließen?", erklaerung: "Gleiche Zweige bekommen gleich viele Elektronen. Zusammen sind es wieder alle aus der Hauptleitung." },
  { frage: "Zwei Zweige treffen an einem Knoten wieder zusammen. Was gilt für den Strom dahinter?", richtig: "Er ist so groß wie beide Zweigströme zusammen.", falsch: [FALSCH("Er ist so groß wie der größere Zweigstrom.", "Die Elektronen aus beiden Zweigen fließen weiter. Wohin gehen die aus dem kleineren?"), FALSCH("Er ist der Unterschied der Zweigströme.", "Die Ströme fließen in dieselbe Leitung. Kommt etwas weg?")], hint: "Wohin fließen die Elektronen aus beiden Zweigen?", erklaerung: "Am Knoten fließen beide Ströme zusammen. Kein Elektron verschwindet, also ist die Summe der Zweigströme der Strom dahinter." },
  { frage: "An einem Knoten kommen 0,9 A an, zwei Leitungen führen weg. Was ist unmöglich?", richtig: "Jede der beiden führt 0,9 A.", falsch: [FALSCH("Eine führt 0,5 A, die andere 0,4 A.", "Ergibt die Summe hier wieder den ankommenden Strom?"), FALSCH("Eine führt 0,8 A, die andere 0,1 A.", "Müssen beide Zweige gleich viel führen? Prüfe die Summe.")], hint: "Addiere in jeder Antwort beide Ströme.", erklaerung: "Zweimal 0,9 A wären 1,8 A. Am Knoten kommen aber nur 0,9 A an." },
  { frage: "Wozu passt die Knotenregel am besten als Vergleich?", richtig: "Autos an einer Straßengabelung.", falsch: [FALSCH("Wasser, das unterwegs verdunstet.", "Verschwinden am Knoten Elektronen?"), FALSCH("Ein Ofen, der Holz verbrennt.", "Verschwinden Elektronen wie Holz im Feuer?")], hint: "Gesucht ist etwas, das sich nur aufteilt, aber weder verschwindet noch entsteht.", erklaerung: "An der Gabelung geht kein Auto verloren: So viele, wie ankommen, fahren auch weiter." },
  { frage: "Zwei Zweige führen je 0,2 A zusammen. Ein Kind erwartet dahinter 0,2 A. Welcher Einwand stimmt?", richtig: "Dann gingen Elektronen verloren.", falsch: [FALSCH("Dann entstünden neue Elektronen.", "Wäre dahinter weniger oder mehr als die Summe?"), FALSCH("Die Elektronen wären dann zu langsam.", "Die Knotenregel zählt Elektronen je Sekunde.")], hint: "Vergleiche, was ankommt, mit dem, was wegfließen soll.", erklaerung: "Es kommen zusammen 0,4 A an. Bei 0,2 A dahinter müsste die Hälfte verschwinden." },
  { frage: "In einem Zweig wird der Strom doppelt so groß, der andere bleibt gleich. Was gilt für die Zuleitung?", richtig: "Ihr Strom steigt um den Zuwachs.", falsch: [FALSCH("Ihr Strom verdoppelt sich auf jeden Fall.", "Verdoppelt sich auch der Anteil des anderen Zweigs?"), FALSCH("Ihr Strom bleibt gleich.", "Die Zuleitung führt die Summe. Ändert sich ein Summand?")], hint: "Die Zuleitung führt die Summe beider Zweigströme.", erklaerung: "Nur ein Summand wächst. Die Summe wächst genau um diesen Zuwachs." },
  { frage: "Kann in einem Zweig mehr Strom fließen als in der Zuleitung, wenn alle Ströme vom Knoten wegfließen?", richtig: "Nein, jeder Zweig bekommt nur einen Teil.", falsch: [FALSCH("Ja, wenn der Zweig sehr gut leitet.", "Woher sollten die zusätzlichen Elektronen kommen?"), FALSCH("Ja, wenn die Lampe dort hell ist.", "Entstehen in einer Lampe Elektronen?")], hint: "Woher bekommt der Zweig seine Elektronen?", erklaerung: "Alle Elektronen eines Zweigs kommen aus der Zuleitung. Mehr als dort ankommt, geht nicht." },
  { frage: "Ein Draht verzweigt sich in einen dicken und einen dünnen Zweig. Was stimmt trotzdem?", richtig: "Beide Ströme ergeben den Zuleitungsstrom.", falsch: [FALSCH("Beide Ströme sind gleich groß.", "Müssen verschiedene Zweige gleich viel führen?"), FALSCH("Aus dem dünnen Zweig entweichen Elektronen.", "Entweichen aus einer Leitung Elektronen, weil sie dünn ist?")], hint: "Die Knotenregel gilt für jede Art von Zweig.", erklaerung: "Wie sich die Elektronen verteilen, hängt von den Zweigen ab. Die Summe bleibt gleich." },
  { frage: "Warum sammeln sich an einem Knoten keine Elektronen an?", richtig: "Es fließen so viele weg, wie ankommen.", falsch: [FALSCH("Der Knoten vernichtet die überzähligen.", "Elektronen verschwinden nicht. Was passiert mit ihnen?"), FALSCH("Die Elektronen stehen im Knoten still.", "Fließt hinter dem Knoten Strom?")], hint: "Vergleiche, was in einer Sekunde kommt und geht.", erklaerung: "Was in jeder Sekunde ankommt, fließt auch in jeder Sekunde weiter." },
  { frage: "Ein Kind rechnet am Knoten: 0,7 A an, weg 0,4 A und 0,4 A. Was folgt?", richtig: "Mindestens ein Wert ist falsch.", falsch: [FALSCH("Am Knoten sind 0,1 A entstanden.", "Können am Knoten Elektronen neu entstehen?"), FALSCH("Die Regel gilt nur manchmal.", "Gibt es einen Knoten, an dem Elektronen entstehen?")], hint: "Rechne die wegfließenden Ströme zusammen.", erklaerung: "0,4 A und 0,4 A sind 0,8 A. Es kommen nur 0,7 A an, also stimmt ein Wert nicht." },
  { frage: "Was zählt man bei der Stromstärke, wenn man die Knotenregel erklärt?", richtig: "Wie viel Ladung pro Sekunde vorbeifließt.", falsch: [FALSCH("Wie viel Energie jedes Elektron hat.", "Das beschreibt die Spannung. Was beschreibt der Strom?"), FALSCH("Wie schwer die Elektronen sind.", "Ändert sich das am Knoten?")], hint: "Die Einheit ist Ampere. Was wird dabei je Sekunde gezählt?", erklaerung: "Die Stromstärke gibt die Ladung an, die je Sekunde vorbeifließt. Diese Ladung bleibt am Knoten erhalten." },
  { frage: "Zwischen zwei Knoten liegen drei Zweige. Wie viel Strom fließt hinter dem zweiten Knoten?", richtig: "So viel wie vor dem ersten.", falsch: [FALSCH("Dreimal so viel wie vor dem ersten.", "Entstehen in den Zweigen Elektronen?"), FALSCH("Ein Drittel davon.", "Fließen nur die Elektronen eines Zweigs weiter?")], hint: "Die Zweige trennen sich und treffen sich wieder.", erklaerung: "Der Strom teilt sich am ersten Knoten und fließt am zweiten wieder vollständig zusammen." },
  { frage: "Warum darf man die Zweigströme am Knoten einfach addieren?", richtig: "Jedes Elektron fließt durch genau einen Zweig.", falsch: [FALSCH("Jedes Elektron fließt durch alle Zweige.", "Kann ein Elektron zugleich an zwei Orten sein?"), FALSCH("Die Zweige erzeugen eigene Elektronen.", "Entstehen in Leitungen Elektronen?")], hint: "Überlege, welchen Weg ein einzelnes Elektron nimmt.", erklaerung: "Jedes Elektron wählt einen Weg. Zählt man alle Zweige, zählt man jedes genau einmal." },
  { frage: "Ein Strommesser zeigt vor und hinter einer Parallelschaltung 1,2 A. Was zeigt das?", richtig: "Unterwegs geht keine Ladung verloren.", falsch: [FALSCH("Die Lampen nehmen keine Energie auf.", "Die Lampen leuchten. Was geben die Elektronen dort ab?"), FALSCH("Die Zweige führen gar keinen Strom.", "Wohin fließen die 1,2 A zwischen den Messstellen?")], hint: "Vergleiche, was hineingeht und herauskommt.", erklaerung: "Gleich viel Ladung kommt an und geht weg: Am Knoten geht nichts verloren." },
  { frage: "Drei Leitungen treffen sich. Durch zwei fließt Strom zum Knoten. Wohin fließt er in der dritten?", richtig: "Vom Knoten weg.", falsch: [FALSCH("Auch zum Knoten hin.", "Wo blieben dann die ankommenden Elektronen?"), FALSCH("Gar nicht, dort fließt nichts.", "Dann müssten sich die Elektronen im Knoten sammeln.")], hint: "Was ankommt, muss irgendwo weiter.", erklaerung: "Die ankommenden Elektronen müssen den Knoten verlassen, also über die dritte Leitung." },
];
/** Lückensatz: [davor, richtig, danach, falsche Wörter mit Rückmeldung, Tipp] */
type Luecke = [vor: string, richtig: string, nach: string, falsch: [string, string][], tipp: string];
const lk = (vor: string, richtig: string, nach: string, f1: string, g1: string, f2: string, g2: string, tipp: string): Luecke => [vor, richtig, nach, [[f1, g1], [f2, g2]], tipp];
const WEDER = lk("An einem Knoten können Elektronen weder", "verschwinden", "noch neu entstehen.", "langsamer werden", "Geht es in der Regel um das Tempo oder um die Zahl der Elektronen?", "sich in zwei Hälften teilen", "Ein Elektron lässt sich nicht zerlegen. Was passiert mit der Zahl der Elektronen?", "Kann sich die Zahl der Elektronen an einem Knoten ändern?");
const SUMMENSATZ = lk("In der Hauptleitung ist der Strom so groß wie die", "Summe", "der Ströme in den Zweigen.", "Differenz", "Fließen die Zweigströme gegeneinander oder zusammen?", "Hälfte", "Die Zweige können verschieden stark sein. Was tun ihre Ströme zusammen?", "Alle Elektronen aus den Zweigen kommen wieder in die Hauptleitung. Was tust du mit den Zahlen?");
const EIN_WEG = lk("In einem Kreis ohne Verzweigung gibt es für die Elektronen nur", "einen", "Weg.", "keinen", "Wenn es keinen Weg gäbe, flösse kein Strom.", "zwei", "Ohne Verzweigung kann sich nichts trennen.", "Wie viele Wege hat ein Kreis ohne Abzweigung?");
/** Jedes Paar ist ein eigener Zweisatz: Der zweite Satz folgt aus dem ersten */
const LUECKEN_PAARE: [Luecke, Luecke][] = [
  [WEDER, lk("Deshalb fließen aus einem Knoten genauso viele Elektronen", "heraus", "wie hinein.", "zurück", "Zurück hieße, sie kehren um. Wohin gehen sie durch den Knoten?", "im Kreis", "Gefragt ist die Gegenseite zu „hinein“.", "Was steht dem Wort „hinein“ gegenüber?")],
  [WEDER, lk("Deshalb ist die Summe der Ströme zum Knoten hin", "genauso groß wie", "die Summe der Ströme vom Knoten weg.", "größer als", "Woher kämen die zusätzlich ankommenden Elektronen wieder heraus?", "kleiner als", "Müssten dann im Knoten neue Elektronen entstehen?", "Alles, was ankommt, fließt auch weiter.")],
  [WEDER, SUMMENSATZ],
  [lk("Am Knoten", "teilen", "sich die Elektronen auf die Zweige auf.", "verwandeln", "Elektronen bleiben Elektronen. Was tun sie mit den Wegen?", "vermehren", "Neue Elektronen entstehen nicht. Was passiert mit ihnen stattdessen?", "Was geschieht mit den ankommenden Elektronen, wenn es zwei Wege gibt?"), SUMMENSATZ],
  [lk("Am Knoten kommt jedes Elektron in", "genau einen", "der Zweige.", "jeden", "Kann ein Elektron an zwei Orten zugleich sein?", "keinen", "Dann blieben die Elektronen im Knoten liegen. Was geschieht stattdessen?", "Ein Elektron ist unteilbar. Wie viele Wege kann es gehen?"), lk("In den Zweigen zusammen kommen also in jeder Sekunde", "gleich viele", "Elektronen vorbei wie davor.", "doppelt so viele", "Verdoppeln sich die Elektronen am Knoten?", "halb so viele", "Wo blieben die übrigen Elektronen?", "Geht am Knoten ein Elektron verloren?")],
  [lk("Durch Zweig 1 fließen in jeder Sekunde 5 Elektronen, durch Zweig 2 sind es 3. Am Knoten dahinter fließen sie", "zusammen", ".", "auseinander", "Die beiden Zweige treffen sich hier. Was tun die Elektronen dann?", "gegeneinander", "Beide Ströme fließen in dieselbe Richtung weiter.", "Was passiert, wenn zwei Wege wieder zu einem werden?"), lk("In der Hauptleitung zählt man dann in jeder Sekunde", "8", "Elektronen.", "2", "Die Elektronen aus beiden Zweigen fließen in dieselbe Leitung.", "5", "Wo bleiben die Elektronen aus dem zweiten Zweig?", "Was ergibt sich aus beiden Zweigen zusammen?")],
  [lk("In der Hauptleitung kommen in jeder Sekunde 9 Elektronen an, 4 davon gehen in den ersten Zweig. In den zweiten gehen", "5", ".", "13", "Kann in einen Zweig mehr gehen, als ankommt?", "4", "Müssen beide Zweige gleich viele bekommen?", "Wie viele bleiben für den zweiten Weg übrig?"), lk("Beide Zweige zusammen führen so viele Elektronen wie die", "Hauptleitung", ".", "Lampe allein", "Vergleiche beide Zweige mit der Leitung vor dem Knoten.", "Hälfte davon", "Geht am Knoten die Hälfte verloren?", "Woher kommen alle Elektronen der beiden Zweige?")],
  [lk("Je mehr Zweige es zwischen zwei Knoten gibt, desto", "mehr", "Wege haben die Elektronen.", "weniger", "Ein weiterer Zweig ist eine weitere Leitung.", "kürzere", "Geht es um die Länge oder um die Anzahl der Wege?", "Was kommt mit jedem Zweig dazu?"), lk("Bei gleicher Spannung wird der Strom in der Hauptleitung dann", "größer", ".", "kleiner", "Jeder Zweig führt seinen eigenen Strom. Was passiert mit der Summe?", "null", "Fließt in den Zweigen noch Strom?", "Die Ströme der Zweige addieren sich.")],
  [lk("Fällt ein Zweig aus, fließt durch ihn", "kein", "Strom mehr.", "doppelt so viel", "Der Zweig ist unterbrochen. Kommen dort noch Elektronen durch?", "derselbe", "Kann durch eine Unterbrechung Strom fließen?", "Was passiert an einer Unterbrechung?"), lk("Der Strom in der Hauptleitung wird um diesen Zweigstrom", "kleiner", ".", "größer", "Ein Summand fällt weg. Was geschieht mit der Summe?", "schwerer", "Gefragt ist, wie sich die Stromstärke ändert.", "Die Hauptleitung führt die Summe der Zweigströme.")],
  [lk("Zwei gleich gebaute Zweige behindern die Elektronen", "gleich stark", ".", "gar nicht", "In jedem Zweig liegt eine Lampe. Behindert sie die Elektronen?", "verschieden stark", "Die Zweige sind gleich gebaut.", "Was bedeutet „gleich gebaut“ für die Elektronen?"), lk("Deshalb bekommt jeder Zweig die", "Hälfte", "des Stroms aus der Hauptleitung.", "ganze Menge", "Dann wären es in beiden Zweigen zusammen doppelt so viele wie vorher.", "doppelte Menge", "Entstehen am Knoten neue Elektronen?", "Zwei gleiche Wege teilen sich die ankommenden Elektronen.")],
  [lk("Ein Zweig mit einem großen Widerstand lässt in jeder Sekunde", "weniger", "Elektronen durch.", "mehr", "Werden die Elektronen dort stärker oder schwächer behindert?", "genauso viele neue", "Entstehen im Widerstand Elektronen?", "Ein Widerstand behindert die Elektronen."), lk("Die übrigen Elektronen der Hauptleitung nehmen den", "anderen", "Zweig.", "alten", "Wohin können die Elektronen am Knoten noch?", "unterbrochenen", "Durch eine Unterbrechung kommt kein Elektron.", "Kein Elektron verschwindet. Wo bleibt der Rest?")],
  [lk("Der Strommesser vor dem Knoten zählt", "alle", "Elektronen, die später durch die Zweige fließen.", "keine der", "Kommen die Elektronen der Zweige nicht durch die Zuleitung?", "die Hälfte der", "Gibt es einen anderen Weg zu den Zweigen als durch die Zuleitung?", "Welchen Weg müssen die Elektronen zuerst nehmen?"), lk("Deshalb zeigt er mehr an als ein Strommesser", "in einem einzelnen Zweig", ".", "an jeder anderen Stelle", "Denke an eine zweite Stelle in der Zuleitung. Kommen dort weniger Elektronen vorbei?", "weiter vorn in der Zuleitung", "Zwischen den beiden Stellen zweigt nichts ab. Kann sich die Stromstärke ändern?", "An welcher Stelle kommt nur ein Teil der Elektronen vorbei?")],
  [lk("In einer Lampe geben die Elektronen", "Energie", "ab.", "Ladung", "Die Ladung behält das Elektron. Was macht die Lampe hell?", "Elektronen", "Die Lampe behält keine Elektronen. Was kommt aus ihr heraus?", "Die Lampe wird hell und warm. Was brauchte sie dafür?"), lk("Die Zahl der Elektronen bleibt dabei", "gleich", ".", "null", "Es fließen Elektronen. Was passiert mit ihrer Zahl in der Lampe?", "halb so groß", "Verschwindet in der Lampe die Hälfte?", "Gehen in der Lampe Elektronen verloren?")],
  [EIN_WEG, lk("Deshalb ist der Strom an allen Stellen", "gleich groß", ".", "verschieden", "Wo sollten Elektronen dazukommen oder wegfallen?", "null", "Fließt im geschlossenen Kreis Strom?", "Wenn kein Elektron abbiegt, was gilt für jede Stelle?")],
  [EIN_WEG, lk("Zwei Strommesser an verschiedenen Stellen zeigen darum", "denselben", "Wert.", "den doppelten", "Kommen hinter dem ersten Gerät neue Elektronen dazu?", "keinen", "Fließt im geschlossenen Kreis Strom?", "Durch beide Geräte müssen dieselben Elektronen.")],
  [lk("Die Elektronen werden in einer Lampe nicht verbraucht, sondern", "fließen hindurch", ".", "bleiben darin", "Dann kämen hinter der Lampe weniger Elektronen an als davor. Was misst man aber?", "werden zu Licht", "Licht und Wärme sind Energie. Was geschieht mit den Elektronen selbst?", "Kommen hinter der Lampe weniger Elektronen an als davor?"), lk("Hinter der Lampe fließt deshalb", "genauso viel", "Strom wie davor.", "weniger", "Wo sollten die fehlenden Elektronen geblieben sein?", "mehr", "Entstehen in der Lampe Elektronen?", "Die Zahl der Elektronen ändert sich nicht.")],
  [lk("Die Batterie erzeugt keine neuen Elektronen, sie", "treibt", "die vorhandenen nur an.", "zählt", "Was tut eine Quelle mit den Elektronen im Draht?", "vernichtet", "Kommen die Elektronen an der Batterie abhanden?", "Die Elektronen sind schon im Draht."), lk("In den Pluspol und aus dem Minuspol bewegen sich pro Sekunde", "gleich viele", "Ladungsträger.", "verschieden viele", "Sammeln sich in der Batterie immer mehr Ladungsträger?", "keine", "Fließt im geschlossenen Kreis Strom?", "Die Batterie ist auch nur eine Stelle im Stromkreis.")],
  [lk("Ein Ampere bedeutet, dass in jeder Sekunde eine bestimmte", "Ladung", "an einer Stelle vorbeifließt.", "Spannung", "Die Spannung misst man in Volt.", "Länge", "Eine Länge misst man in Metern.", "Was zählt die Stromstärke?"), lk("Am Knoten kann diese Ladung nicht", "einfach verschwinden", ".", "weiterfließen", "Hinter dem Knoten fließt doch Strom.", "aufgeteilt werden", "Bei zwei Zweigen verteilt sich der Strom sehr wohl.", "Ladung bleibt erhalten.")],
  [lk("Ein Knoten speichert", "keine", "Elektronen.", "alle", "Dann käme hinter dem Knoten nichts mehr an.", "immer mehr", "Sammeln sich an einer Verzweigung Elektronen an?", "Ist ein Knoten mehr als eine Verbindung von Leitungen?"), lk("Was in einer Sekunde ankommt, fließt in derselben Zeit auch", "weiter", ".", "rückwärts", "Die Elektronen kehren am Knoten nicht um.", "nicht", "Dann müsste sich im Knoten etwas sammeln.", "Was sich nicht sammelt, muss wohin?")],
  [lk("Fließen 0,8 A zum Knoten und 0,5 A in den einen Zweig, bleiben für den anderen", "0,3 A", ".", "1,3 A", "Kann ein Zweig mehr führen als die Zuleitung?", "0,5 A", "Die Zweige müssen nicht gleich sein. Was bleibt übrig?", "Was fehlt von 0,5 A bis zum ganzen Strom?"), lk("Beide Zweigströme zusammen ergeben wieder", "0,8 A", ".", "0,3 A", "Zähle beide Zweige zusammen.", "0,5 A", "Zähle beide Zweige zusammen.", "Kein Elektron verschwindet.")],
  [lk("Kommen an einem Knoten zwei Leitungen an und führt nur eine weiter, dann führt diese die", "beiden Ströme", "zusammen.", "halben Ströme", "Geht am Knoten die Hälfte verloren?", "gleichen Ströme doppelt", "Entstehen am Knoten neue Elektronen?", "Wohin sollen die Elektronen aus beiden Leitungen?"), lk("Ihr Strom ist deshalb", "größer", "als jeder der ankommenden Ströme.", "kleiner", "Die Ströme addieren sich.", "gleich", "Beide ankommenden Ströme fließen hinein. Reicht dann einer allein?", "Eine Summe ist größer als jeder ihrer Teile.")],
];

function schaltKnotenModell(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(KNOTEN_WAHL, rng);
  if (level === 2) {
    const paar = pick(rng, LUECKEN_PAARE);
    return {
      intro: [{ t: "text", parts: ["Ergänze die Begründung mit dem Elektronenmodell."] }],
      steps: paar.map(([vor, richtig, nach, falsch, tipp]) => schritt("Ergänze die Lücke.", [{ t: "text", parts: [vor, " ", selectGap(rng, richtig, falsch.map(([f, g]) => FALSCH(f, g))), /^[.,]/.test(nach) ? nach : ` ${nach}`] }],
        tipp, `${vor} ${richtig}${/^[.,]/.test(nach) ? "" : " "}${nach}`)),
      context: `schalt-knoten-modell 2 ${paar.map((l) => `${l[0].slice(0, 24)} ${l[1]}`).join(" ")}`,
    };
  }
  // Stufe 3: Elektronen im Modell zählen
  const art = pick(rng, ["zweig", "summe", "drei"] as const);
  const namen = art === "drei" ? ["L_1", "L_2", "L_3"] : ["L_1", "L_2"];
  const n = namen.map(() => between(rng, 2, 9));
  const n0 = n.reduce((a, b) => a + b, 0);
  const q = art === "zweig" ? 1 : 0;
  const marken: Marke[] = [["B", "N_0", art === "zweig" ? String(n0) : "?"], ...namen.map((name, i): Marke => [name, `N_${i + 1}`, art === "zweig" && i === q ? "?" : String(n[i])])];
  const richtig = art === "zweig" ? n[q]! : n0;
  const andere = art === "zweig" ? n0 - n[q]! : 0;
  const fehler = fehlerWerte(richtig, ...(art === "zweig"
    ? [[n0 + n[0]!, "Durch einen Zweig können nicht mehr Elektronen laufen als durch die Hauptleitung.", "addiert"], [n0, "Ein Teil der Elektronen nimmt den anderen Weg.", "Hauptleitung abgeschrieben"], [andere, "Das ist die Zahl im anderen Zweig.", "anderer Zweig"]] as [number, string, string][]
    : [[n[0]!, "Das ist nur ein Zweig. Wohin laufen die Elektronen aus den anderen?", "nur ein Zweig"], [Math.abs(n[0]! - n[1]!), "Alle Elektronen aus den Zweigen fließen wieder zusammen.", "Differenz"]] as [number, string, string][]));
  const feld: Content = { t: "text", parts: [`${art === "zweig" ? "$N_2 =$" : "$N_0 =$"} `, zahlGap(richtig, { mistakes: fehler.map((x) => ({ value: x.wert, message: x.frage })) })] };
  const begr = art === "zweig"
    ? { r: "Kein Elektron verschwindet: Die Zweige teilen sie unter sich auf.", f: [["Jeder Zweig bekommt für sich alle Elektronen der Hauptleitung.", "Dann wären es in beiden Zweigen zusammen mehr als vorher. Woher kämen sie?"], ["Die Lampe im anderen Zweig schluckt einige Elektronen.", "In der Lampe geben Elektronen Energie ab. Was geschieht mit ihrer Zahl?"]] }
    : { r: "Alle Elektronen aus den Zweigen fließen wieder zusammen.", f: [["Die Batterie erzeugt dafür unterwegs zusätzliche Elektronen.", "Die Batterie treibt Elektronen an, die schon im Draht sind. Was geschieht am Knoten?"], ["Der größere Zweig bestimmt, wie viele es sind.", "Zählen die Elektronen aus dem kleineren Zweig nicht mit?"]] };
  return {
    intro: [{ t: "text", parts: ["Modell: Die Zahlen im Plan zeigen, wie viele Elektronen in jeder Sekunde vorbeikommen."] }, planStill(netzBau([], namen.map((name) => [lampe(name)]), marken))],
    steps: [
      schritt(art === "zweig" ? "Wie viele Elektronen kommen in jeder Sekunde durch den Zweig mit $L_2$?" : "Wie viele Elektronen kommen in jeder Sekunde an der Batterie vorbei?", [feld], "Kann am Knoten ein Elektron dazukommen oder wegfallen?",
        art === "zweig" ? `$N_2 = N_0 - N_1 = ${n0} - ${n[0]} = ${n[1]}$` : `$N_0 = ${namen.map((_, i) => `N_${i + 1}`).join(" + ")} = ${n.join(" + ")} = ${n0}$`),
      schritt("Warum gilt das?", [wahl(rng, begr.r, begr.f.map(([t, g]) => FALSCH(t!, g!)))], "Was passiert mit den Elektronen am Knoten?", `${begr.r} Elektronen entstehen und verschwinden nicht.`),
    ],
    context: `schalt-knoten-modell 3 ${art} ${n.join(" ")}`,
  };
}

function schaltMasche(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [U0, U1] = pick(rng, [
      [4.5, 1.5], [4.5, 3], [6, 2], [6, 4], [6, 1.5], [9, 2], [9, 3], [9, 6], [10, 2], [10, 7],
      [12, 3], [12, 4], [12, 8], [12, 9], [15, 5], [15, 10], [18, 6], [18, 12], [24, 8], [24, 16],
    ] as const);
    const U2 = r3(U0 - U1);
    const erste = rng() < 0.5;
    const aufbau = netzBau([lampe("L_1"), lampe("L_2")], [], [["B", "U_0", wertV(U0)], ["L_1", "U_1", erste ? wertV(U1) : "?"], ["L_2", "U_2", erste ? "?" : wertV(U1)]]);
    const z = erste ? 2 : 1;
    return {
      intro: [{ t: "text", parts: ["Im Schaltplan stehen zwei Spannungen."] }, planStill(aufbau)],
      steps: [schritt("Lies die Werte im Plan ab und bestimme die fehlende Spannung.", [feldV(`$U_${z} =$`, U2, [U0 + U1, "Kann an einer Lampe mehr liegen, als die Batterie liefert?", "addiert"], [U0, "Ein Teil wird schon in der anderen Lampe abgegeben.", "Quellenspannung abgeschrieben"], [U1, "Das ist die Spannung an der anderen Lampe.", "andere Lampe"])],
        "Wo gibt ein Elektron seine Energie aus der Batterie ab, wenn es durch beide Lampen läuft?", `Maschenregel:\n$U_${z} = U_0 - U_${erste ? 1 : 2} = ${mV(U0)} - ${mV(U1)} = ${mV(U2)}$`)],
      context: `schalt-masche 1 ${U0} ${U1} ${erste}`,
    };
  }
  if (level === 2) {
    const U1 = pick(rng, [1.5, 2, 3, 4, 5]), U2 = pick(rng, [1, 2.5, 3.5, 4.5, 6, 7].filter((u) => u !== U1));
    const U3 = r3(U1 + U2);
    const suche = pick(rng, ["U_3", "U_2"] as const);
    const aufbau = netzBau([], [[lampe("L_1"), lampe("L_2")], [lampe("L_3")]], [["L_1", "U_1", wertV(U1)], ["L_2", "U_2", suche === "U_2" ? "?" : wertV(U2)], ["L_3", "U_3", suche === "U_3" ? "?" : wertV(U3)]]);
    const ziel = suche === "U_3" ? U3 : U2;
    const feld = suche === "U_3"
      ? feldV("$U_3 =$", ziel, [U1, "$L_3$ liegt nicht nur so wie $L_1$. Welche Lampen liegen zwischen denselben Punkten wie $L_3$?", "nur eine Teilspannung"], [U2, "Zwischen denselben Punkten wie $L_3$ liegen beide Lampen des anderen Wegs.", "nur eine Teilspannung"], [Math.abs(U1 - U2), "Ein Elektron gibt in beiden Lampen nacheinander Energie ab.", "Differenz"])
      : feldV("$U_2 =$", ziel, [U3 + U1, "An $L_2$ kann nicht mehr liegen als an beiden Zweigen.", "addiert"], [U3, "Das ist die Spannung an beiden Lampen zusammen.", "Zweigspannung abgeschrieben"], [U1, "Das ist die Spannung an $L_1$.", "andere Lampe"]);
    return {
      intro: [{ t: "text", parts: ["Zwischen denselben zwei Punkten liegen zwei Zweige. Im Plan stehen die Spannungen an zwei Lampen."] }, planStill(aufbau)],
      steps: [schritt("Bestimme die fehlende Spannung.", [feld], "Wie viele Bauteile durchläuft ein Elektron in jedem Zweig? Was gilt für die Spannung an beiden Zweigen?",
        suche === "U_3" ? `Beide Zweige haben dieselbe Spannung. Im ersten Zweig liegen $L_1$ und $L_2$:\n$U_3 = U_1 + U_2 = ${mV(U1)} + ${mV(U2)} = ${mV(U3)}$` : `Beide Zweige haben dieselbe Spannung, also liegen an $L_1$ und $L_2$ zusammen $${mV(U3)}$:\n$U_2 = U_3 - U_1 = ${mV(U3)} - ${mV(U1)} = ${mV(U2)}$`)],
      context: `schalt-masche 2 ${U1} ${U2} ${suche}`,
    };
  }
  // Stufe 3: gemischte Schaltung mit zwei Zweigen hinter L_1, einer davon mit zwei Lampen
  const [U0, U2, U3] = pick(rng, [
    [9, 6, 2], [9, 6, 4], [12, 8, 3], [12, 8, 5], [12, 9, 4], [12, 7, 3], [12, 6, 2], [15, 9, 4], [15, 9, 5], [15, 10, 3],
    [18, 12, 4], [18, 12, 7], [18, 10, 3], [24, 16, 6], [24, 16, 9], [24, 15, 5], [24, 18, 7], [6, 4, 1.5], [6, 4, 2.5], [9, 5, 2],
  ] as const);
  const U1 = r3(U0 - U2), U4 = r3(U2 - U3);
  const aufbau = netzBau([lampe("L_1")], [[lampe("L_2")], [lampe("L_3"), lampe("L_4")]], [["B", "U_0", wertV(U0)], ["L_1", "U_1", "?"], ["L_2", "U_2", wertV(U2)], ["L_3", "U_3", wertV(U3)], ["L_4", "U_4", "?"]]);
  return {
    intro: [{ t: "text", parts: ["Hinter $L_1$ liegen zwei Zweige. Im Plan stehen die bekannten Spannungen."] }, planStill(aufbau)],
    steps: [
      schritt("Wie groß ist die Spannung $U_1$ an $L_1$?", [feldV("$U_1 =$", U1, [U0 + U2, "An $L_1$ kann nicht mehr liegen, als die Batterie liefert.", "addiert"], [U0 - U3, "Ein Umlauf führt durch $L_1$ und dann durch $L_2$ allein. Welche Spannungen gehören dazu?", "falsche Masche"], [U2, "Das ist die Spannung an $L_2$.", "andere Lampe"])], "Ein Elektron läuft durch $L_1$ und dann durch $L_2$. Was weißt du über die Summe?", `$U_1 = U_0 - U_2 = ${mV(U0)} - ${mV(U2)} = ${mV(U1)}$`),
      schritt("Wie groß ist die Spannung $U_4$ an $L_4$?", [feldV("$U_4 =$", U4, [U0 - U3, "$L_3$ und $L_4$ liegen nur in ihrem Zweig. Welche Spannung hat dieser Zweig?", "Quellenspannung verwendet"], [U2, "Das ist die Spannung des ganzen Zweigs.", "Zweigspannung"], [U2 + U3, "Die Spannung an $L_4$ ist nur ein Teil der Zweigspannung.", "addiert"])], "Die beiden Zweige beginnen und enden an denselben Punkten. Was folgt für den Zweig mit $L_3$ und $L_4$?", `Beide Zweige haben die Spannung $${mV(U2)}$:\n$U_4 = U_2 - U_3 = ${mV(U2)} - ${mV(U3)} = ${mV(U4)}$`),
    ],
    context: `schalt-masche 3 ${U0} ${U2} ${U3}`,
  };
}

/** schalt-masche-modell: Stufe 1 Aussage wählen, Stufe 2 Energie je Elektron entlang der Masche ergänzen, Stufe 3 Begründung wählen */
const MASCHE_WAHL: Frage[] = [
  { frage: "Warum ist in einer Reihenschaltung die Summe der Teilspannungen gleich der Quellenspannung?", richtig: "Die Elektronen geben ihre ganze Energie ab.", falsch: [FALSCH("Die Elektronen verschwinden nach und nach in den Lampen.", "Elektronen verschwinden nicht. Was geben sie in den Lampen ab?"), FALSCH("Die Lampen erzeugen zusätzliche Spannung.", "Lampen sind keine Quellen. Was geschieht in ihnen mit der Energie der Elektronen?")], hint: "Was bekommt jedes Elektron in der Quelle, und wo gibt es das wieder ab?", erklaerung: "Jedes Elektron gibt die Energie, die es in der Quelle bekommen hat, auf dem Weg durch die Lampen vollständig ab." },
  { frage: "Warum liegt an zwei parallelen Lampen jeweils die volle Quellenspannung?", richtig: "Jedes Elektron durchläuft nur eine Lampe.", falsch: [FALSCH("Die Quelle verdoppelt ihre Spannung.", "Die Quelle hat nur ihre eigene Spannung. Durch wie viele Lampen läuft ein Elektron?"), FALSCH("Die beiden Lampen teilen sich die Energie.", "Dann wäre die Spannung an jeder kleiner. Durch wie viele Lampen läuft ein Elektron?")], hint: "Durch wie viele Lampen läuft ein einzelnes Elektron in der Parallelschaltung?", erklaerung: "Jedes Elektron durchläuft nur einen Zweig und gibt dort seine ganze Energie ab." },
  { frage: "Warum leuchten zwei gleiche Lampen in Reihe schwächer als eine einzelne an derselben Quelle?", richtig: "Jede bekommt nur die halbe Energie je Elektron.", falsch: [FALSCH("Die erste Lampe schluckt einen Teil des Stroms, die zweite bekommt weniger.", "Strom wird nicht weniger. Was teilt sich auf, wenn jedes Elektron durch beide Lampen läuft?"), FALSCH("Die Quelle hat dann weniger Spannung.", "Die Quelle bleibt dieselbe. Was teilt sich auf zwei Lampen auf?")], hint: "Jedes Elektron läuft durch beide Lampen. Wie teilt sich seine Energie auf?", erklaerung: "Die Energie je Elektron teilt sich auf zwei Lampen auf. Jede bekommt die Hälfte und leuchtet schwächer." },
  { frage: "Warum kann die Summe der Teilspannungen in einer Masche nicht größer sein als die Quellenspannung?", richtig: "Mehr als die Quelle gibt, kann nicht abgegeben werden.", falsch: [FALSCH("Weil die Drähte die zusätzliche Energie selbst aufnehmen.", "Die Drähte geben fast keine Energie ab. Woher kommt die Energie der Elektronen überhaupt?"), FALSCH("Doch, große Lampen können mehr Spannung haben.", "Energie entsteht nicht aus dem Nichts. Woher kommt die Energie der Elektronen?")], hint: "Woher kommt die Energie, die die Elektronen in den Lampen abgeben?", erklaerung: "Die Elektronen können nur die Energie abgeben, die sie in der Quelle bekommen haben." },
  { frage: "Warum misst man an einem Verbindungsdraht fast 0 V?", richtig: "Dort geben die Elektronen kaum Energie ab.", falsch: [FALSCH("Durch den dünnen Draht fließt gar kein Strom.", "Durch den Draht fließt derselbe Strom wie durch die Lampe. Was gibt die Spannung an?"), FALSCH("Im Metalldraht gibt es keine freien Elektronen.", "Ein Metalldraht enthält viele freie Elektronen. Was gibt die Spannung an?")], hint: "Wird der Draht warm oder leuchtet er? Was sagt das über die abgegebene Energie?", erklaerung: "Im guten Draht geben die Elektronen fast keine Energie ab, deshalb ist die Spannung dort fast 0 V." },
  { frage: "In einer Reihenschaltung wird eine dritte gleiche Lampe dazugeschaltet. Was geschieht mit der Spannung an jeder Lampe?", richtig: "Sie wird kleiner.", falsch: [FALSCH("Sie bleibt gleich.", "Die Energie je Elektron muss jetzt auf drei Lampen verteilt werden. Bleibt dann für jede gleich viel?"), FALSCH("Sie wird größer.", "Die Quelle gibt nicht mehr Energie je Elektron. Was geschieht, wenn sie sich auf mehr Lampen verteilt?")], hint: "Die Energie je Elektron verteilt sich jetzt auf mehr Lampen. Was bleibt für jede?", erklaerung: "Die Energie je Elektron verteilt sich auf drei Lampen: Jede bekommt ein Drittel der Quellenspannung." },
  { frage: "Zwei Lampen liegen in Reihe, und die erste ist heller. Was gilt für die Spannungen?", richtig: "An der ersten liegt die größere Spannung.", falsch: [FALSCH("An beiden liegt dieselbe Spannung.", "Die erste Lampe leuchtet heller. Bekommt sie dann gleich viel Energie je Elektron?"), FALSCH("An der ersten liegt die kleinere Spannung.", "Die erste leuchtet heller. Wo gibt das Elektron mehr Energie ab?")], hint: "Durch beide Lampen fließt derselbe Strom. Wo gibt das Elektron mehr Energie ab?", erklaerung: "Bei gleichem Strom leuchtet die Lampe heller, in der jedes Elektron mehr Energie abgibt: Dort ist die Spannung größer." },
  { frage: "Eine Schaltung hat zwei Zweige zwischen denselben zwei Punkten. Was misst man an jedem Zweig?", richtig: "Dieselbe Spannung.", falsch: [FALSCH("Die halbe Spannung der Quelle.", "Jedes Elektron läuft nur durch einen Zweig. Wie viel Energie gibt es dort ab?"), FALSCH("Verschiedene Spannungen je nach Strom.", "Beide Zweige beginnen und enden an denselben Punkten. Was gibt die Spannung an?")], hint: "Zwischen welchen Punkten misst du an jedem Zweig?", erklaerung: "Beide Zweige liegen zwischen denselben zwei Punkten. Zwischen ihnen gibt jedes Elektron dieselbe Energie ab." },
  { frage: "Welche Spannungen gehören zu einem Umlauf?", richtig: "Alle Bauteile entlang eines geschlossenen Weges.", falsch: [FALSCH("Alle Bauteile der ganzen Schaltung.", "Liegen parallele Zweige auf demselben Weg?"), FALSCH("Nur die zwei größten.", "Gehört die Größe einer Spannung zur Wahl?")], hint: "Gehe einen geschlossenen Weg ab.", erklaerung: "Ein Umlauf führt einmal im Kreis. Nur die Bauteile darauf zählen." },
  { frage: "An einer 9-V-Batterie liegen zwei Lampen in Reihe, an der einen 4 V. Was gilt für die andere?", richtig: "An ihr liegen 5 V.", falsch: [FALSCH("An ihr liegen 13 V.", "Kann an einer Lampe mehr liegen als an der Quelle?"), FALSCH("An ihr liegen 9 V.", "Ein Teil ist schon an der ersten Lampe.")], hint: "Beide Spannungen zusammen ergeben die Quellenspannung.", erklaerung: "9 V minus 4 V sind 5 V." },
  { frage: "Was gibt die Spannung an einer Lampe an?", richtig: "Wie viel Energie jedes Elektron dort abgibt.", falsch: [FALSCH("Wie viele Elektronen dort verschwinden.", "Verschwinden in der Lampe Elektronen?"), FALSCH("Wie schnell die Elektronen sind.", "Spannung beschreibt Energie je Elektron.")], hint: "Denke an das Modell mit den Energiepaketen.", erklaerung: "Die Spannung ist ein Maß für die Energie, die jedes Elektron in der Lampe abgibt." },
  { frage: "Zwei verschiedene Lampen liegen parallel an 6 V. Welche Aussage stimmt?", richtig: "An beiden liegen 6 V.", falsch: [FALSCH("An der helleren liegen mehr als 6 V.", "Kann an einem Zweig mehr liegen als an der Quelle?"), FALSCH("An jeder liegen 3 V.", "Durchläuft ein Elektron eine oder zwei Lampen?")], hint: "Jeder Zweig hängt direkt an der Quelle.", erklaerung: "Parallele Zweige haben dieselbe Spannung, egal wie die Lampen gebaut sind." },
  { frage: "Drei Lampen in Reihe haben zusammen 12 V. Welche Verteilung ist möglich?", richtig: "2 V, 4 V und 6 V.", falsch: [FALSCH("12 V, 12 V und 12 V.", "Könnte jedes Elektron dreimal seine ganze Energie abgeben?"), FALSCH("5 V, 5 V und 5 V.", "Addiere die drei Werte und vergleiche mit 12 V.")], hint: "Die drei Werte müssen zusammen 12 V ergeben.", erklaerung: "2 V + 4 V + 6 V sind 12 V. Gleich groß müssen die Werte nicht sein." },
  { frage: "Warum hat ein idealer Schalter, der geschlossen ist, 0 V?", richtig: "Die Elektronen geben dort keine Energie ab.", falsch: [FALSCH("Durch ihn fließt kein Strom.", "Ist der Kreis bei geschlossenem Schalter unterbrochen?"), FALSCH("Er nimmt die Quellenspannung auf.", "Dann bliebe für die Lampe nichts.")], hint: "Ein geschlossener Schalter ist wie ein Stück Draht.", erklaerung: "Im geschlossenen Schalter wird fast keine Energie abgegeben." },
  { frage: "Ein Schalter ist offen, der Kreis hat sonst nur eine Lampe. Welche Spannung liegt am Schalter?", richtig: "Die volle Quellenspannung.", falsch: [FALSCH("0 V.", "Fließt Strom? Wo liegt dann die ganze Spannung?"), FALSCH("Die halbe Quellenspannung.", "Gibt die Lampe ohne Strom Energie ab?")], hint: "Ohne Strom gibt die Lampe keine Energie ab.", erklaerung: "Die Lampe hat 0 V, also liegt die ganze Quellenspannung an der Unterbrechung." },
  { frage: "Was passiert mit der Summe der Teilspannungen, wenn man eine weitere Lampe in Reihe schaltet?", richtig: "Sie bleibt gleich der Quellenspannung.", falsch: [FALSCH("Sie wird größer.", "Gibt die Quelle jetzt mehr Energie je Elektron?"), FALSCH("Sie wird null.", "Fließt noch Strom?")], hint: "Die Quelle bleibt dieselbe.", erklaerung: "Die Energie verteilt sich nur anders. Die Summe bleibt so groß wie die Quellenspannung." },
  { frage: "Die Summe der Spannungen an zwei Lampen ist kleiner als die Quellenspannung. Was liegt nahe?", richtig: "Ein weiteres Bauteil im Umlauf hat auch Spannung.", falsch: [FALSCH("Die Elektronen behalten immer etwas für sich.", "Was geschieht mit der Energie im geschlossenen Umlauf?"), FALSCH("Die Maschenregel gilt nicht.", "Fehlt vielleicht ein Bauteil in der Rechnung?")], hint: "Gibt es im Umlauf noch etwas, das Energie aufnimmt?", erklaerung: "Fehlt ein Teil der Spannung, gibt es im Umlauf noch eine Stelle, an der Energie abgegeben wird." },
  { frage: "Zwei Lampen haben in Reihe 2 V und 8 V. Welche gibt je Sekunde mehr Energie ab?", richtig: "Die mit 8 V.", falsch: [FALSCH("Die mit 2 V.", "Durch beide fließt derselbe Strom. Wo ist die Energie je Elektron größer?"), FALSCH("Beide gleich viel.", "Die Spannungen sind verschieden.")], hint: "Gleicher Strom, verschiedene Spannung.", erklaerung: "Bei gleichem Strom gibt die Lampe mit der größeren Spannung mehr Energie ab." },
  { frage: "Was folgt aus der Maschenregel für zwei Zweige zwischen denselben Punkten?", richtig: "Ihre Spannungen sind gleich.", falsch: [FALSCH("Ihre Ströme sind gleich.", "Die Maschenregel handelt von Spannungen."), FALSCH("Ihre Spannungen addieren sich.", "Läuft ein Elektron durch beide Zweige nacheinander?")], hint: "Bilde einen Umlauf aus beiden Zweigen.", erklaerung: "Jeder Zweig verbindet dieselben Punkte, also hat jeder dieselbe Spannung." },
  { frage: "In einem Zweig liegen zwei Lampen mit 3 V und 6 V. Welche Spannung hat der Zweig daneben?", richtig: "9 V.", falsch: [FALSCH("3 V.", "Zwischen denselben Punkten liegen beide Lampen des ersten Zweigs."), FALSCH("4,5 V.", "Wird der Mittelwert gebraucht?")], hint: "Addiere im ersten Zweig.", erklaerung: "3 V + 6 V sind 9 V. Der Zweig daneben verbindet dieselben Punkte." },
];
const MASCHE_BEGRUENDUNG: Frage[] = [
  { frage: "Welche Begründung der Maschenregel ist vollständig und richtig?", richtig: "Jedes Elektron gibt in den Bauteilen genau die Energie ab, die es in der Quelle bekommen hat.", falsch: [FALSCH("Jedes Bauteil braucht einen Teil der Elektronen auf, bis an der Quelle keine mehr ankommen.", "Elektronen verschwinden nicht. Was geben sie in den Bauteilen ab?"), FALSCH("Jedes Bauteil erzeugt eine eigene Spannung, und alle zusammen ergeben dann die Quellenspannung.", "Bauteile sind keine Quellen. Was geschieht in ihnen mit der Energie der Elektronen?")], hint: "Was bekommt ein Elektron in der Quelle, und was geschieht damit auf dem Rest des Weges?", erklaerung: "Die Energie je Elektron aus der Quelle wird in den Bauteilen vollständig abgegeben. Deshalb ist die Summe der Teilspannungen gleich der Quellenspannung." },
  { frage: "Welche Begründung erklärt, warum zwei gleiche Lampen in Reihe an 12 V je 6 V haben?", richtig: "Jedes Elektron durchläuft beide Lampen und gibt in jeder die Hälfte seiner Energie ab.", falsch: [FALSCH("Die Hälfte der Elektronen fließt durch die erste Lampe, die andere Hälfte durch die zweite.", "In Reihe gibt es nur einen Weg. Durch welche Lampen läuft jedes Elektron?"), FALSCH("Die erste Lampe nimmt 6 V auf und gibt die anderen 6 V an die Quelle zurück.", "Energie fließt nicht zur Quelle zurück. Wo gibt das Elektron den Rest ab?")], hint: "Durch welche Lampen läuft jedes einzelne Elektron?", erklaerung: "In Reihe läuft jedes Elektron durch beide Lampen. Bei gleichen Lampen gibt es in jeder die Hälfte ab: je 6 V." },
  { frage: "Welche Begründung erklärt, warum an zwei parallelen Zweigen dieselbe Spannung liegt?", richtig: "Jedes Elektron läuft nur durch einen Zweig und gibt dort die ganze Energie aus der Quelle ab.", falsch: [FALSCH("Die Elektronen laufen durch beide Zweige nacheinander und teilen dabei ihre Energie gleich auf.", "Parallel gibt es mehrere Wege. Durch wie viele Zweige läuft ein Elektron?"), FALSCH("Die Zweige erzeugen zusammen doppelt so viel Spannung wie die Quelle.", "Zweige sind keine Quellen. Was geschieht in jedem Zweig mit der Energie?")], hint: "Durch wie viele Zweige läuft ein einzelnes Elektron?", erklaerung: "Jedes Elektron nimmt nur einen Zweig und gibt dort die ganze Energie ab. Deshalb liegt an jedem Zweig die Quellenspannung." },
  { frage: "Welche Begründung erklärt, warum an einer Lampe in Reihe die Spannung sinkt, wenn man eine zweite Lampe dazuschaltet?", richtig: "Die Energie je Elektron muss sich jetzt auf zwei Lampen verteilen.", falsch: [FALSCH("Die zweite Lampe nimmt der ersten einen Teil der Elektronen weg.", "In Reihe fließen alle Elektronen durch beide Lampen. Was verteilt sich?"), FALSCH("Die Quelle gibt den Elektronen jetzt insgesamt weniger Energie mit.", "Die Quelle ist dieselbe. Was geschieht mit ihrer Energie je Elektron?")], hint: "Was verteilt sich auf beide Lampen, wenn jedes Elektron durch beide läuft?", erklaerung: "Jedes Elektron gibt seine Energie jetzt in zwei Lampen ab. Für die erste bleibt weniger, ihre Spannung sinkt." },
  { frage: "Welche Begründung erklärt, warum an einer einzelnen Lampe die volle Quellenspannung liegt?", richtig: "Die Elektronen geben ihre ganze Energie in dieser einen Lampe ab.", falsch: [FALSCH("Die Lampe erzeugt genauso viel Spannung wie die Quelle.", "Eine Lampe ist keine Quelle. Was geschieht in ihr mit der Energie?"), FALSCH("Alle Elektronen bleiben in der Lampe, deshalb ist die Spannung dort groß.", "Die Elektronen fließen weiter. Was geben sie in der Lampe ab?")], hint: "Wo gibt das Elektron seine Energie ab, wenn nur eine Lampe im Kreis ist?", erklaerung: "Es gibt nur ein Bauteil. Dort geben die Elektronen ihre ganze Energie ab: Die Spannung ist so groß wie die der Quelle." },
  { frage: "Welche Begründung erklärt, warum an einem 20-Ω-Widerstand mehr Spannung liegt als an einem 10-Ω-Widerstand in derselben Reihe?", richtig: "Im größeren Widerstand werden die Elektronen stärker behindert und geben mehr Energie ab.", falsch: [FALSCH("Durch den größeren Widerstand fließen in jeder Sekunde mehr Elektronen als durch den kleineren.", "In Reihe fließt durch beide derselbe Strom. Wo geben die Elektronen mehr Energie ab?"), FALSCH("Der größere Widerstand erzeugt zusätzliche Energie für die Elektronen.", "Ein Widerstand ist keine Quelle. Wo geben die Elektronen mehr Energie ab?")], hint: "In Reihe fließt durch beide derselbe Strom. Wo werden die Elektronen stärker behindert?", erklaerung: "Im größeren Widerstand werden die Elektronen stärker behindert und geben mehr Energie ab: Dort ist die Spannung größer." },
  { frage: "Welche Begründung erklärt, warum man Teilspannungen in einer Reihenschaltung addieren darf?", richtig: "Ein Elektron gibt nacheinander in jedem Bauteil einen Teil ab, zusammen alles.", falsch: [FALSCH("Ein Elektron teilt sich an jedem Bauteil, und jeder Teil nimmt Energie mit.", "Elektronen teilen sich nicht. Was geschieht mit ihrer Energie?"), FALSCH("Jedes Bauteil gibt dem Elektron wieder Energie dazu.", "Nur die Quelle gibt Energie dazu. Was tun die Bauteile?")], hint: "Was geschieht mit einem Elektron auf dem Weg durch mehrere Bauteile?", erklaerung: "Jedes Bauteil bekommt einen Teil der Energie je Elektron. Die Teile zusammen sind das, was die Quelle gegeben hat." },
  { frage: "Welche Begründung erklärt, warum die Spannung an einer Lampe in der Parallelschaltung gleich bleibt, wenn ein Zweig dazukommt?", richtig: "Der Zweig liegt weiter direkt an der Quelle, jedes Elektron bekommt dort dieselbe Energie.", falsch: [FALSCH("Die Lampen teilen sich die Spannung der Quelle ab jetzt mit den Lampen im neuen Zweig.", "Liegen die Zweige hintereinander oder nebeneinander?"), FALSCH("Die Quelle erhöht ihre Spannung, damit alle Zweige genug bekommen.", "Die Quelle ändert ihre Spannung nicht. Wo liegen die Zweige?")], hint: "Womit ist jeder Zweig direkt verbunden?", erklaerung: "Jeder Zweig ist direkt mit der Quelle verbunden. Ein neuer Zweig ändert das nicht." },
  { frage: "Welche Begründung erklärt die Spannung 0 V an einem idealen Draht?", richtig: "Die Elektronen geben dort keine Energie ab.", falsch: [FALSCH("Durch den Draht fließen keine Elektronen.", "Fließt durch die Leitung kein Strom?"), FALSCH("Der Draht hat selbst eine Quelle.", "Ist ein Draht eine Quelle?")], hint: "Wovon ist die Spannung ein Maß?", erklaerung: "Ohne abgegebene Energie gibt es keine Spannung." },
  { frage: "Welche Begründung erklärt, warum an einem 30-Ω-Widerstand in Reihe mit 10 Ω dreimal so viel Spannung liegt?", richtig: "Bei gleichem Strom wird dort dreimal so viel Energie abgegeben.", falsch: [FALSCH("Durch ihn fließt dreimal so viel Strom.", "In Reihe fließt überall derselbe Strom."), FALSCH("Er erzeugt dreimal so viel Energie.", "Ist ein Widerstand eine Quelle?")], hint: "Durch beide fließt derselbe Strom.", erklaerung: "Die Energie je Elektron teilt sich so auf wie die Widerstände." },
  { frage: "Welche Begründung passt dazu, dass ein Spannungsmesser an der Quelle so viel zeigt wie alle Lampen in Reihe zusammen?", richtig: "Jedes Elektron gibt in den Lampen alles ab, was es von der Quelle bekam.", falsch: [FALSCH("Jede Lampe erzeugt einen Teil der Spannung der Quelle selbst.", "Sind Lampen Quellen?"), FALSCH("Die Elektronen verschwinden in der letzten Lampe.", "Verschwinden Elektronen?")], hint: "Was bekommt ein Elektron in der Quelle?", erklaerung: "Die Quelle gibt, die Lampen nehmen: zusammen gleich viel." },
  { frage: "Welche Begründung erklärt, warum zwischen den Lampen zweier Zweige die Umlaufregel gilt?", richtig: "Beide Wege verbinden dieselben Punkte, also ist die abgegebene Energie gleich.", falsch: [FALSCH("Die Elektronen nehmen zuerst den einen, dann den anderen Zweig.", "Durch wie viele Zweige läuft ein Elektron?"), FALSCH("Jeder Zweig bekommt nur die halbe Energie.", "Liegen die Zweige hintereinander?")], hint: "Zwischen welchen Punkten liegen die Zweige?", erklaerung: "Zwischen denselben Punkten gibt jedes Elektron gleich viel ab." },
  { frage: "Welche Begründung erklärt, warum die Teilspannungen bei einer größeren Quellenspannung alle wachsen?", richtig: "Jedes Elektron bringt mehr Energie mit, die es in den Bauteilen abgibt.", falsch: [FALSCH("Es entstehen mehr Elektronen, die Energie abgeben.", "Entstehen in der Quelle neue Elektronen?"), FALSCH("Die Bauteile werden größer.", "Ändern sich die Bauteile durch die Quelle?")], hint: "Was ändert die Quelle für ein einzelnes Elektron?", erklaerung: "Mehr Energie je Elektron verteilt sich auf dieselben Bauteile." },
  { frage: "Welche Begründung erklärt, warum man bei gemischten Schaltungen nur einen Zweig je Umlauf nehmen darf?", richtig: "Ein Elektron läuft beim Umlauf nur durch einen der Zweige.", falsch: [FALSCH("Die anderen Zweige haben immer 0 V.", "Parallele Zweige haben dieselbe Spannung, nicht 0 V."), FALSCH("Die Zweige erzeugen eigene Elektronen.", "Entstehen in Zweigen Elektronen?")], hint: "Welchen Weg nimmt ein einzelnes Elektron?", erklaerung: "Ein Elektron wählt an der Verzweigung einen Weg, nur dieser gehört zum Umlauf." },
  { frage: "Welche Begründung erklärt, warum bei Reihe die hellere Lampe die größere Spannung hat?", richtig: "Bei gleichem Strom gibt jedes Elektron dort mehr Energie ab.", falsch: [FALSCH("Durch die hellere Lampe fließt mehr Strom.", "In Reihe ist der Strom gleich."), FALSCH("Die hellere Lampe bekommt Energie von der anderen.", "Holt eine Lampe Energie aus der anderen?")], hint: "Durch beide fließt derselbe Strom.", erklaerung: "Helligkeit kommt von der Energie, die jedes Elektron abgibt: Dort ist die Spannung größer." },
  { frage: "Welche Begründung erklärt, warum an einer überbrückten Lampe 0 V liegen?", richtig: "Der Draht verbindet ihre Anschlüsse, dort wird keine Energie abgegeben.", falsch: [FALSCH("Die Lampe ist kaputt und leitet nicht.", "Die Lampe ist heil. Was tut der Draht?"), FALSCH("Die Quelle schaltet sich ab.", "Ändert sich die Quelle durch einen Draht?")], hint: "Was liegt zwischen den beiden Anschlüssen?", erklaerung: "Zwischen zwei mit Draht verbundenen Punkten liegt keine Spannung." },
  { frage: "Welche Begründung erklärt, warum die Quellenspannung bei zwei Zweigen nicht geteilt wird?", richtig: "Jeder Zweig verbindet beide Pole der Quelle direkt.", falsch: [FALSCH("Die Quelle erzeugt doppelt so viel Spannung.", "Wird die Quelle durch Zweige stärker?"), FALSCH("Die Elektronen nehmen nur den ersten Zweig.", "Leuchten die Lampen in beiden Zweigen?")], hint: "Womit ist jeder Zweig verbunden?", erklaerung: "Jeder Zweig liegt zwischen denselben Polen, also liegt an jedem die ganze Spannung." },
  { frage: "Welche Begründung erklärt, warum an zwei gleichen Lampen in Reihe an 9 V je 4,5 V liegen?", richtig: "Gleiche Lampen nehmen gleich viel Energie je Elektron ab.", falsch: [FALSCH("Jede Lampe bekommt die halbe Zahl der Elektronen.", "Durch beide fließen alle Elektronen."), FALSCH("Die erste Lampe nimmt alles, die zweite erzeugt neu.", "Ist eine Lampe eine Quelle?")], hint: "Gleiche Lampen verhalten sich gleich.", erklaerung: "Die Energie je Elektron teilt sich auf zwei gleiche Lampen zur Hälfte." },
  { frage: "Welche Begründung erklärt, warum man aus zwei Teilspannungen in Reihe die Quellenspannung bekommt?", richtig: "Die abgegebenen Energien je Elektron addieren sich zur Energie aus der Quelle.", falsch: [FALSCH("Man bildet den Mittelwert beider Spannungen.", "Gibt ein Elektron nur in einer Lampe Energie ab?"), FALSCH("Man nimmt die größere der beiden.", "Was ist mit der Energie in der anderen Lampe?")], hint: "Ein Elektron läuft durch beide nacheinander.", erklaerung: "Was die Quelle gibt, wird in beiden Lampen zusammen abgegeben." },
  { frage: "Welche Begründung erklärt, warum an einem sehr dünnen, langen Kabel Spannung abfällt?", richtig: "Es behindert die Elektronen, dort geben sie Energie ab.", falsch: [FALSCH("Es speichert Elektronen für später.", "Werden Elektronen im Kabel zurückgehalten?"), FALSCH("Es erzeugt eine eigene Spannung.", "Ist ein Kabel eine Quelle?")], hint: "Was tut ein Widerstand mit der Energie der Elektronen?", erklaerung: "Ein dünnes, langes Kabel hat Widerstand. Dort geben die Elektronen Energie ab." },
];

function schaltMascheModell(level: Level, rng: Rng): Gen {
  if (level === 2) {
    const U0 = pick(rng, [9, 12, 15, 18, 24]);
    const U1 = between(rng, 2, Math.floor(U0 / 3)), U2 = between(rng, 2, Math.floor(U0 / 3));
    const r1 = U0 - U1, r2 = r1 - U2;
    // Drei Muster: Keine gesuchte Zahl steht schon irgendwo, jede Lücke ist eine eigene Rechnung
    const muster = pick(rng, ["vorn", "mitte", "hinten"] as const);
    // die beiden gesuchten Zahlen: kein erwarteter Fehler darf gleich einer von ihnen sein
    const gesucht: number[] = muster === "vorn" ? [r1, U2] : muster === "mitte" ? [U1, r2] : [U1, U2];
    const g = (wert: number, falsch: [number, string][]) => zahlGap(wert, { mistakes: falsch.filter(([v], i) => !gesucht.includes(v) && v >= 0 && falsch.findIndex((f) => f[0] === v) === i).map(([value, message]) => ({ value, message })) });
    const uebrig1 = () => g(r1, [[U0 + U1, "Das Elektron gibt Energie ab. Wird sein Vorrat größer?"], [U1, "Das hat $L_1$ bekommen. Gesucht ist, was noch übrig ist."], [U0, "In $L_1$ hat das Elektron schon etwas abgegeben."]]);
    const in1 = () => g(U1, [[r1, "Das ist der Rest hinter $L_1$. Wie viel fehlt gegenüber vorher?"], [U0, "In $L_1$ gibt das Elektron nicht alles ab. Was bleibt übrig?"], [U0 + r1, "Vergleiche den Vorrat vor und hinter $L_1$."]]);
    const uebrig2 = () => g(r2, [[U0 - U2, "Vorher hat das Elektron schon in $L_1$ abgegeben."], [r1 + U2, "Das Elektron gibt Energie ab. Wird sein Vorrat größer?"], [U2, "Das hat $L_2$ bekommen. Gesucht ist, was noch übrig ist."]]);
    const in2 = () => g(U2, [[r1, "Das war der Vorrat vor $L_2$. Wie viel davon fehlt danach?"], [r2, muster === "mitte" ? "Das ist der Rest hinter $L_2$. Wie viel fehlt gegenüber vorher?" : "Das gibt das Elektron erst in $L_3$ ab."], [U0 - r2, "Ein Teil davon ging schon an $L_1$."]]);
    type Zelle = string | ReturnType<typeof zahlGap>;
    const rows: Zelle[][] = [
      ["hinter der Batterie", "0", String(U0)],
      ["hinter $L_1$", muster === "vorn" ? String(U1) : in1(), muster === "vorn" ? uebrig1() : String(r1)],
      ["hinter $L_2$", muster === "mitte" ? String(U2) : in2(), muster === "mitte" ? uebrig2() : String(r2)],
      ["hinter $L_3$", "der Rest", "0"],
    ];
    const gegeben: Marke[] = [["B", "U_0", wertV(U0)], ["L_1", "U_1", muster === "vorn" ? wertV(U1) : "?"], ["L_2", "U_2", muster === "mitte" ? wertV(U2) : "?"]];
    const erkl = muster === "vorn" ? `Hinter $L_1$ bleiben $${U0} - ${U1} = ${r1}$. In $L_2$ fehlen danach $${r1} - ${r2} = ${U2}$.`
      : muster === "mitte" ? `In $L_1$ wurden $${U0} - ${r1} = ${U1}$ abgegeben. Hinter $L_2$ bleiben $${r1} - ${U2} = ${r2}$.`
        : `In $L_1$ wurden $${U0} - ${r1} = ${U1}$ abgegeben, in $L_2$ dann $${r1} - ${r2} = ${U2}$.`;
    return {
      intro: [{ t: "text", parts: ["Ein Elektron läuft durch drei Lampen. Die Tabelle zeigt, was es in jeder Lampe abgibt und was es noch übrig hat."] }, planStill(netzBau([lampe("L_1"), lampe("L_2"), lampe("L_3")], [], gegeben))],
      steps: [schritt("Ergänze die Tabelle.", [{ t: "table", head: [["Stelle"], ["abgegeben in $\\mathsf{V}$"], ["übrig in $\\mathsf{V}$"]], rows: rows.map((r) => r.map((c) => [c])), rowHeads: true }],
        "Vergleiche immer den Vorrat vor und hinter einer Lampe. Hinter der letzten Lampe ist nichts mehr übrig.", erkl)],
      context: `schalt-masche-modell 2 ${U0} ${U1} ${U2} ${muster}`,
    };
  }
  return frage(level === 1 ? MASCHE_WAHL : MASCHE_BEGRUENDUNG, rng);
}

/** schalt-skizze: Stufe 1 Stromweg im Plan, Stufe 2 Messgeräte in die Schaltung einbauen, Stufe 3 Messstellen für Knoten- und Maschenregel wählen */
/** Schaltungen mit Schaltern für den Stromweg (Zustand der Schalter im Plan) */
const WEGE: { kurz: string; aufbau: () => SchaltAufbau; erkl: string }[] = [
  { kurz: "kette zu", aufbau: () => netzBau([S("S", true), lampe("L_1"), lampe("L_2")]), erkl: "Der Schalter ist zu: Der einzige Weg führt durch beide Lampen." },
  { kurz: "kette offen", aufbau: () => netzBau([S("S"), lampe("L_1"), lampe("L_2")]), erkl: "Der Schalter ist offen: Der einzige Weg ist unterbrochen, keine Lampe bekommt Strom." },
  { kurz: "zweig S1 offen", aufbau: () => netzBau([], [[S("S_1"), lampe("L_1")], [lampe("L_2")]]), erkl: "Im Zweig von $L_1$ ist der Schalter offen. Der Zweig von $L_2$ ist geschlossen." },
  { kurz: "zweig S1 zu", aufbau: () => netzBau([], [[S("S_1", true), lampe("L_1")], [lampe("L_2")]]), erkl: "Beide Zweige sind geschlossen." },
  { kurz: "zwei Schalter 10", aufbau: () => netzBau([], [[S("S_1", true), lampe("L_1")], [S("S_2"), lampe("L_2")]]), erkl: "$S_1$ ist zu, $S_2$ offen: Nur der Zweig von $L_1$ ist geschlossen." },
  { kurz: "zwei Schalter 01", aufbau: () => netzBau([], [[S("S_1"), lampe("L_1")], [S("S_2", true), lampe("L_2")]]), erkl: "$S_1$ ist offen, $S_2$ zu: Nur der Zweig von $L_2$ ist geschlossen." },
  { kurz: "zwei Schalter 00", aufbau: () => netzBau([], [[S("S_1"), lampe("L_1")], [S("S_2"), lampe("L_2")]]), erkl: "Beide Schalter sind offen: Kein Zweig ist geschlossen." },
  { kurz: "haupt zu", aufbau: () => netzBau([S("S", true)], [[lampe("L_1")], [lampe("L_2")]]), erkl: "Der Schalter in der Hauptleitung ist zu: Beide Zweige bekommen Strom." },
  { kurz: "haupt offen", aufbau: () => netzBau([S("S")], [[lampe("L_1")], [lampe("L_2")]]), erkl: "Der Schalter in der Hauptleitung ist offen: Kein Strom kommt bis zu den Zweigen." },
  { kurz: "gemischt S offen", aufbau: () => netzBau([lampe("L_1")], [[S("S"), lampe("L_2")], [lampe("L_3")]]), erkl: "Der Weg führt durch $L_1$ und $L_3$. Im Zweig von $L_2$ ist der Schalter offen." },
  { kurz: "gemischt S zu", aufbau: () => netzBau([lampe("L_1")], [[S("S", true), lampe("L_2")], [lampe("L_3")]]), erkl: "Alle Lampen bekommen Strom: erst $L_1$, dann teilt sich der Strom." },
  { kurz: "beide Zweige offen", aufbau: () => netzBau([lampe("L_1")], [[S("S_1"), lampe("L_2")], [S("S_2"), lampe("L_3")]]), erkl: "Beide Zweige hinter $L_1$ sind unterbrochen. Dann gibt es keinen Weg, auch $L_1$ bekommt keinen Strom." },
  { kurz: "ein Zweig zu", aufbau: () => netzBau([lampe("L_1")], [[S("S_1", true), lampe("L_2")], [S("S_2"), lampe("L_3")]]), erkl: "Der Weg führt durch $L_1$ und $L_2$." },
  { kurz: "doppelzweig offen", aufbau: () => netzBau([], [[lampe("L_1"), lampe("L_2")], [S("S"), lampe("L_3")]]), erkl: "$L_1$ und $L_2$ liegen im selben Zweig und bekommen Strom. Der Zweig von $L_3$ ist offen." },
  { kurz: "doppelzweig S vorn", aufbau: () => netzBau([], [[S("S"), lampe("L_1")], [lampe("L_2"), lampe("L_3")]]), erkl: "Der Zweig mit $L_2$ und $L_3$ ist geschlossen, der Zweig mit $L_1$ offen." },
  { kurz: "haupt S1 zu S2 offen", aufbau: () => netzBau([S("S_1", true)], [[lampe("L_1")], [S("S_2"), lampe("L_2")]]), erkl: "Durch $S_1$ kommt Strom zu den Zweigen, aber nur der Zweig von $L_1$ ist geschlossen." },
  { kurz: "kette drei zu", aufbau: () => netzBau([S("S", true), lampe("L_1"), lampe("L_2"), lampe("L_3")]), erkl: "Der Schalter ist zu: Der einzige Weg führt durch alle drei Lampen." },
  { kurz: "kette drei offen", aufbau: () => netzBau([S("S"), lampe("L_1"), lampe("L_2"), lampe("L_3")]), erkl: "Der Schalter ist offen: Der einzige Weg ist unterbrochen, keine Lampe bekommt Strom." },
  { kurz: "drei zweige 101", aufbau: () => netzBau([], [[S("S_1", true), lampe("L_1")], [S("S_2"), lampe("L_2")], [S("S_3", true), lampe("L_3")]]), erkl: "$S_1$ und $S_3$ sind zu: $L_1$ und $L_3$ bekommen Strom. $S_2$ ist offen." },
  { kurz: "drei zweige 010", aufbau: () => netzBau([], [[S("S_1"), lampe("L_1")], [S("S_2", true), lampe("L_2")], [S("S_3"), lampe("L_3")]]), erkl: "Nur $S_2$ ist zu: Nur $L_2$ bekommt Strom." },
  { kurz: "drei zweige mitte offen", aufbau: () => netzBau([], [[lampe("L_1")], [S("S"), lampe("L_2")], [lampe("L_3")]]), erkl: "Nur der Zweig mit $L_2$ ist unterbrochen. $L_1$ und $L_3$ haben eigene Wege." },
  { kurz: "haupt S1 offen S2 zu", aufbau: () => netzBau([S("S_1")], [[lampe("L_1")], [S("S_2", true), lampe("L_2")]]), erkl: "Ohne $S_1$ kommt kein Strom bis zu den Zweigen." },
];
interface Messbau { kurz: string; text: string; aufbau: () => SchaltAufbau; namen: string[]; kette?: boolean; struktur: SchaltStruktur[]; erkl: string }
const reihe = (a: string): SchaltStruktur => ({ art: "reihe", a: "A", b: a });
const parallel = (a: string): SchaltStruktur => ({ art: "parallel", a: "V", b: a });
const zwei = [[lampe("L_1")], [lampe("L_2")]];
const MESSBAUTEN: Messbau[] = [
  { kurz: "par haupt V1", text: "$L_1$ und $L_2$ liegen nebeneinander an der Batterie. Miss mit dem Strommesser $A$ den gesamten Strom und mit dem Spannungsmesser $V$ die Spannung an $L_1$.", aufbau: () => netzBau([amp()], zwei, [], "L_1"), namen: ["L_1", "L_2"], struktur: [reihe("B"), parallel("L_1")], erkl: "$A$ liegt in der Hauptleitung, vor der Verzweigung. $V$ liegt parallel zu $L_1$." },
  { kurz: "par zweig1 V2", text: "$L_1$ und $L_2$ liegen nebeneinander an der Batterie. Miss mit $A$ nur den Strom durch $L_1$ und mit $V$ die Spannung an $L_2$.", aufbau: () => netzBau([], [[amp(), lampe("L_1")], [lampe("L_2")]], [], "L_2"), namen: ["L_1", "L_2"], struktur: [reihe("L_1"), parallel("L_2")], erkl: "$A$ liegt im Zweig von $L_1$, $V$ parallel zu $L_2$." },
  { kurz: "par zweig2 V2", text: "$L_1$ und $L_2$ liegen nebeneinander an der Batterie. Miss mit $A$ nur den Strom durch $L_2$ und mit $V$ die Spannung an $L_2$.", aufbau: () => netzBau([], [[lampe("L_1")], [amp(), lampe("L_2")]], [], "L_2"), namen: ["L_1", "L_2"], struktur: [reihe("L_2"), parallel("L_2")], erkl: "$A$ liegt im Zweig von $L_2$, $V$ parallel zu $L_2$." },
  { kurz: "kette V2", text: "Der Strom fließt nacheinander durch $L_1$ und $L_2$. Miss mit $A$ den Strom und mit $V$ die Spannung an $L_2$.", aufbau: () => netzBau([amp(), lampe("L_1"), lampe("L_2")], [], [], "L_2"), namen: ["L_1", "L_2"], kette: true, struktur: [reihe("L_1"), parallel("L_2")], erkl: "$A$ liegt mit in dem einzigen Weg, $V$ parallel zu $L_2$." },
  { kurz: "kette V1", text: "Der Strom fließt nacheinander durch $L_1$ und $L_2$. Miss mit $A$ den Strom und mit $V$ die Spannung an $L_1$.", aufbau: () => netzBau([amp(), lampe("L_1"), lampe("L_2")], [], [], "L_1"), namen: ["L_1", "L_2"], kette: true, struktur: [reihe("L_1"), parallel("L_1")], erkl: "$A$ liegt mit in dem einzigen Weg, $V$ parallel zu $L_1$." },
  { kurz: "par drei V3", text: "$L_1$, $L_2$ und $L_3$ liegen nebeneinander an der Batterie. Miss mit $A$ den gesamten Strom und mit $V$ die Spannung an $L_3$.", aufbau: () => netzBau([amp()], [...zwei, [lampe("L_3")]], [], "L_3"), namen: ["L_1", "L_2", "L_3"], struktur: [reihe("B"), parallel("L_3")], erkl: "$A$ liegt vor der ersten Verzweigung, $V$ parallel zu $L_3$." },
  { kurz: "haupt V1", text: "$L_1$ liegt in der Hauptleitung, dahinter liegen $L_2$ und $L_3$ nebeneinander. Miss mit $A$ den Strom durch $L_1$ und mit $V$ die Spannung an $L_1$.", aufbau: () => netzBau([amp(), lampe("L_1")], [[lampe("L_2")], [lampe("L_3")]], [], "L_1"), namen: ["L_1", "L_2", "L_3"], struktur: [reihe("L_1"), parallel("L_1")], erkl: "$A$ liegt in der Hauptleitung, $V$ parallel zu $L_1$." },
  { kurz: "haupt zweig3", text: "$L_1$ liegt in der Hauptleitung, dahinter liegen $L_2$ und $L_3$ nebeneinander. Miss mit $A$ den Strom durch $L_3$ und mit $V$ die Spannung an $L_3$.", aufbau: () => netzBau([lampe("L_1")], [[lampe("L_2")], [amp(), lampe("L_3")]], [], "L_3"), namen: ["L_1", "L_2", "L_3"], struktur: [reihe("L_3"), parallel("L_3")], erkl: "$A$ liegt im Zweig von $L_3$, $V$ parallel zu $L_3$." },
  { kurz: "kette drei V2", text: "Der Strom fließt nacheinander durch $L_1$, $L_2$ und $L_3$. Miss mit $A$ den Strom und mit $V$ die Spannung an $L_2$.", aufbau: () => netzBau([amp(), lampe("L_1"), lampe("L_2"), lampe("L_3")], [], [], "L_2"), namen: ["L_1", "L_2", "L_3"], kette: true, struktur: [reihe("L_1"), parallel("L_2")], erkl: "$A$ liegt mit in dem einzigen Weg, $V$ parallel zu $L_2$." },
];
const NEBEN = "liegen nebeneinander an der Batterie.";
const KETTE = "Der Strom fließt nacheinander durch";
const HAUPT = "$L_1$ liegt in der Hauptleitung, dahinter liegen $L_2$ und $L_3$ nebeneinander.";
const paarText = (a: string) => `$L_1$ und $L_2$ ${NEBEN} ${a}`;
const dreiText = (a: string) => `$L_1$, $L_2$ und $L_3$ ${NEBEN} ${a}`;
/** weitere Messaufträge: ziel = Bauteil, an dem V misst; strom = "B" (gesamt) oder Lampe, deren Strom A misst */
function messbau(art: "par2" | "par3" | "kette2" | "kette3" | "haupt", strom: string, ziel: string): Messbau {
  const m = (n: string) => `$${n}$`;
  const stromText = strom === "B" ? "den gesamten Strom" : `${art === "haupt" ? "den Strom" : "nur den Strom"} durch ${m(strom)}`;
  const auftrag = `Miss mit dem Strommesser $A$ ${art.startsWith("kette") ? "den Strom" : stromText} und mit dem Spannungsmesser $V$ die Spannung an ${m(ziel)}.`;
  const namen = art === "par2" || art === "kette2" ? ["L_1", "L_2"] : ["L_1", "L_2", "L_3"];
  const mitA = (n: string): STeil[] => (n === strom ? [amp(), lampe(n)] : [lampe(n)]);
  const aufbau = () => (art === "kette2" || art === "kette3" ? netzBau([amp(), ...namen.map((n) => lampe(n))], [], [], ziel)
    : art === "haupt" ? netzBau(strom === "B" || strom === "L_1" ? [amp(), lampe("L_1")] : [lampe("L_1")], [mitA("L_2"), mitA("L_3")], [], ziel)
      : netzBau(strom === "B" ? [amp()] : [], namen.map(mitA), [], ziel));
  const text = art === "kette2" ? `${KETTE} $L_1$ und $L_2$. ${auftrag}`
    : art === "kette3" ? `${KETTE} $L_1$, $L_2$ und $L_3$. ${auftrag}`
      : art === "haupt" ? `${HAUPT} ${auftrag}` : (art === "par2" ? paarText : dreiText)(auftrag);
  const kette = art === "kette2" || art === "kette3";
  return {
    kurz: `${art} ${strom} V ${ziel}`, text, aufbau, namen, ...(kette ? { kette } : {}),
    struktur: [reihe(kette ? "L_1" : strom), parallel(ziel)],
    erkl: kette ? `$A$ liegt mit in dem einzigen Weg, $V$ parallel zu ${m(ziel)}.`
      : `$A$ liegt ${strom === "B" ? "in der Hauptleitung, vor der Verzweigung" : art === "haupt" && strom === "L_1" ? "in der Hauptleitung" : `im Zweig von ${m(strom)}`}, $V$ parallel zu ${m(ziel)}.`,
  };
}
MESSBAUTEN.push(
  messbau("par2", "B", "L_2"), messbau("par2", "L_1", "L_1"), messbau("par2", "L_2", "L_1"),
  messbau("kette3", "B", "L_1"), messbau("kette3", "B", "L_3"),
  messbau("par3", "B", "L_1"), messbau("par3", "B", "L_2"), messbau("par3", "L_1", "L_1"), messbau("par3", "L_2", "L_2"), messbau("par3", "L_3", "L_3"),
  messbau("haupt", "L_2", "L_2"), messbau("haupt", "B", "L_2"),
);
/** Verhalten der Lampen beim Herausschrauben: daraus folgt die Schaltung, unabhängig von der Lage im Raster */
function lampenVerhalten(aufbau: SchaltAufbau, namen: string[]): SchaltSzenario[] {
  const fest = aufbau.fest!;
  const an = (weg: string[]) => {
    const m = gesamtnetz({ aufbau: { ...aufbau, fest: fest.map((t) => (weg.includes(t.name ?? "") ? { ...t, weg: true } : t)) } });
    return leuchtende(m, berechne(m, anfangsZustand(m))).filter((n) => namen.includes(n));
  };
  return [SZ({}, an([])), ...namen.map((n) => SZ({}, an([n]), [n]))];
}

function schaltSkizze(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const w = pick(rng, WEGE);
    return {
      intro: [{ t: "text", parts: ["Im Schaltplan sind manche Schalter offen und manche geschlossen."] }],
      steps: [schritt("Tippe alle Lampen an, durch die Strom fließt.", [lesen(w.aufbau())], "Starte an einem Pol der Batterie. Kommst du von dort durch die Lampe zum anderen Pol, ohne an einem offenen Schalter zu hängen?", w.erkl)],
      context: `schalt-skizze 1 ${w.kurz}`,
    };
  }
  if (level === 2) {
    const b = pick(rng, MESSBAUTEN);
    const aufbau = b.aufbau();
    return {
      intro: [{ t: "text", parts: [b.text] }],
      steps: [schritt("Baue die Schaltung mit den Messgeräten.", [bauGap(aufbau, lampenVerhalten(aufbau, b.namen), b.struktur)],
        "Muss der gesuchte Strom durch das Gerät fließen, oder misst es zwischen zwei Punkten?", b.erkl)],
      context: `schalt-skizze 2 ${b.kurz}`,
    };
  }
  return messstellen(rng);
}

/** Schaltungen mit beschrifteten Messstellen (U_0 = Batterie); stroeme = Lampen, an denen eine Stromstärke markiert ist */
const MESSPLAENE = {
  par2: { aufbau: (m: Marke[]) => netzBau([], [[lampe("L_1")], [lampe("L_2")]], m), namen: ["L_1", "L_2"], stroeme: ["B", "L_1", "L_2"], wo: "$L_1$ und $L_2$ liegen nebeneinander." },
  par3: { aufbau: (m: Marke[]) => netzBau([], [[lampe("L_1")], [lampe("L_2")], [lampe("L_3")]], m), namen: ["L_1", "L_2", "L_3"], stroeme: ["B", "L_1", "L_2", "L_3"], wo: "Drei Lampen liegen nebeneinander." },
  haupt: { aufbau: (m: Marke[]) => netzBau([lampe("L_1")], [[lampe("L_2")], [lampe("L_3")]], m), namen: ["L_1", "L_2", "L_3"], stroeme: ["L_1", "L_2", "L_3"], wo: "Hinter $L_1$ liegen zwei Zweige." },
  zweigreihe: { aufbau: (m: Marke[]) => netzBau([], [[lampe("L_1"), lampe("L_2")], [lampe("L_3")]], m), namen: ["L_1", "L_2", "L_3"], stroeme: ["B", "L_1", "L_3"], wo: "Zwei Zweige liegen nebeneinander." },
  reihe2: { aufbau: (m: Marke[]) => netzBau([lampe("L_1"), lampe("L_2")], [], m), namen: ["L_1", "L_2"], stroeme: ["L_1"], wo: "$L_1$ und $L_2$ liegen hintereinander." },
  reihe3: { aufbau: (m: Marke[]) => netzBau([lampe("L_1"), lampe("L_2"), lampe("L_3")], [], m), namen: ["L_1", "L_2", "L_3"], stroeme: ["L_1"], wo: "Drei Lampen liegen hintereinander." },
  gemischt: { aufbau: (m: Marke[]) => netzBau([lampe("L_1")], [[lampe("L_2")], [lampe("L_3"), lampe("L_4")]], m), namen: ["L_1", "L_2", "L_3", "L_4"], stroeme: ["L_1", "L_2", "L_3"], wo: "Hinter $L_1$ liegen zwei Zweige." },
} as const;
/** [Plan, Auftrag, richtige Größen als Ziffern]; "I" = Knotenregel, "U" = Maschenregel */
const MESSFRAGEN: [keyof typeof MESSPLAENE, "I" | "U", string, number[]][] = [
  ["par2", "I", "Du willst die Knotenregel an der Verzweigung prüfen.", [0, 1, 2]],
  ["par2", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie und $L_1$ prüfen.", [0, 1]],
  ["par2", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie und $L_2$ prüfen.", [0, 2]],
  ["par3", "I", "Du willst prüfen, ob sich der Strom an der Batterie vollständig auf alle Zweige aufteilt.", [0, 1, 2, 3]],
  ["par3", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie und $L_1$ prüfen.", [0, 1]],
  ["par3", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie und $L_2$ prüfen.", [0, 2]],
  ["par3", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie und $L_3$ prüfen.", [0, 3]],
  ["par3", "U", "Du willst die Maschenregel für den Umlauf durch $L_1$ und $L_2$ prüfen.", [1, 2]],
  ["par3", "U", "Du willst die Maschenregel für den Umlauf durch $L_1$ und $L_3$ prüfen.", [1, 3]],
  ["par3", "U", "Du willst die Maschenregel für den Umlauf durch $L_2$ und $L_3$ prüfen.", [2, 3]],
  ["haupt", "I", "Du willst die Knotenregel an der Verzweigung hinter $L_1$ prüfen.", [1, 2, 3]],
  ["haupt", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie, $L_1$ und $L_2$ prüfen.", [0, 1, 2]],
  ["haupt", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie, $L_1$ und $L_3$ prüfen.", [0, 1, 3]],
  ["haupt", "U", "Du willst die Maschenregel für den Umlauf durch $L_2$ und $L_3$ prüfen.", [2, 3]],
  ["zweigreihe", "I", "Du willst prüfen, ob sich der Strom an der Batterie vollständig auf die beiden Zweige aufteilt.", [0, 1, 3]],
  ["zweigreihe", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie, $L_1$ und $L_2$ prüfen.", [0, 1, 2]],
  ["zweigreihe", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie und $L_3$ prüfen.", [0, 3]],
  ["zweigreihe", "U", "Du willst die Maschenregel für den Umlauf durch $L_1$, $L_2$ und $L_3$ prüfen.", [1, 2, 3]],
  ["reihe2", "U", "Du willst die Maschenregel für diesen Stromkreis prüfen.", [0, 1, 2]],
  ["reihe3", "U", "Du willst die Maschenregel für diesen Stromkreis prüfen.", [0, 1, 2, 3]],
  ["gemischt", "I", "Du willst die Knotenregel an der Verzweigung hinter $L_1$ prüfen.", [1, 2, 3]],
  ["gemischt", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie, $L_1$ und $L_2$ prüfen.", [0, 1, 2]],
  ["gemischt", "U", "Du willst die Maschenregel für den Umlauf durch die Batterie, $L_1$, $L_3$ und $L_4$ prüfen.", [0, 1, 3, 4]],
  ["gemischt", "U", "Du willst die Maschenregel für den Umlauf durch $L_2$, $L_3$ und $L_4$ prüfen.", [2, 3, 4]],
];
function messstellen(rng: Rng): Gen {
  const [welcher, art, auftrag, richtig] = pick(rng, MESSFRAGEN);
  const p = MESSPLAENE[welcher];
  const nr = (name: string) => (name === "B" ? 0 : Number(name.slice(2)));
  const marken: Marke[] = ["B", ...p.namen].flatMap((name): Marke[] => [
    ...((p.stroeme as readonly string[]).includes(name) ? [[name, `I_${nr(name)}`, ""] as Marke] : []),
    [name, `U_${nr(name)}`, ""],
  ]);
  const groessen = marken.map(([, symbol]) => symbol).sort();
  const ok = richtig.map((i) => `${art}_${i}`);
  const answer = groessen.flatMap((g, i) => (ok.includes(g) ? [i] : []));
  const grund = (g: string) => (g[0] !== art
    ? (art === "I" ? `Die Knotenregel handelt von Stromstärken. Ist $${g}$ eine?` : `Die Maschenregel handelt von Spannungen. Ist $${g}$ eine?`)
    : art === "I" ? `Fließt der Strom $${g}$ in diesen Knoten hinein oder aus ihm heraus?` : `Liegt das Bauteil zu $${g}$ auf diesem Umlauf? Verfolge den Weg mit dem Finger.`);
  const summe = (l: string[]) => l.join(" + ");
  const erkl = art === "I" ? `Am Knoten fließt genauso viel hinein wie heraus:\n$${ok[0]} = ${summe(ok.slice(1))}$`
    : ok.length === 2 ? `${ok[0] === "U_0" ? "Lampe und Batterie" : "Beide Lampen"} liegen zwischen denselben Punkten:\n$${ok[0]} = ${ok[1]}$`
      : ok[0] === "U_0" ? `Die Spannung der Batterie verteilt sich auf den Umlauf:\n$U_0 = ${summe(ok.slice(1))}$`
        : `Der eine Zweig hat dieselbe Spannung wie der andere:\n$${welcher === "zweigreihe" ? `${ok[2]} = ${summe(ok.slice(0, 2))}` : `${ok[0]} = ${summe(ok.slice(1))}`}$`;
  return {
    intro: [{ t: "text", parts: [`${p.wo} Die Messstellen sind beschriftet. ${auftrag}`] }, planStill(p.aufbau(marken))],
    steps: [schritt("Welche Größen musst du dafür messen?", [{ t: "choice", multiple: true, options: groessen.map((g) => `$${g}$`), answer, mistakes: groessen.flatMap((g, option) => (ok.includes(g) ? [] : [{ option, message: grund(g) }])) }],
      art === "I" ? "Welche Leitungen treffen sich am Knoten? Welcher Strom fließt in jeder davon?" : "Gehe den Umlauf einmal ab. An welchen Bauteilen kommst du vorbei?", erkl)],
    context: `schalt-skizze 3 ${welcher} ${auftrag}`,
  };
}

/** schalt-lampen-ausfall: Stufe 1 Aussage prüfen, Stufe 2 im Plan antippen, welche Lampen noch leuchten, Stufe 3 begründen mit Knoten- und Maschenregel */
const AUSFALL_PRUEFEN: Frage[] = [
  { frage: "Jemand sagt: „Wenn in einer Reihenschaltung eine Lampe durchbrennt, leuchten die anderen weiter.“ Stimmt das?", richtig: "Nein, alle gehen aus.", falsch: [FALSCH("Ja, sie leuchten weiter.", "In Reihe gibt es nur einen Weg für den Strom. Was passiert, wenn er unterbrochen ist?"), FALSCH("Nur die nächste Lampe geht aus.", "In Reihe gibt es nur einen Weg für den Strom. Fließt dann noch irgendwo Strom?")], hint: "Wie viele Wege gibt es in einer Reihenschaltung für den Strom?", erklaerung: "In Reihe gibt es nur einen Weg. Ist er an einer Stelle unterbrochen, fließt nirgends mehr Strom." },
  { frage: "Jemand sagt: „Wenn in einer Parallelschaltung eine Lampe durchbrennt, gehen alle aus.“ Stimmt das?", richtig: "Nein, die anderen leuchten weiter.", falsch: [FALSCH("Ja, alle gehen aus.", "Jede Lampe hat einen eigenen Zweig. Ist der Weg durch die anderen Zweige unterbrochen?"), FALSCH("Ja, denn dann löst die Sicherung aus.", "Eine durchgebrannte Lampe lässt keinen Strom mehr durch. Wird der Strom dadurch größer?")], hint: "Hat jede Lampe einen eigenen Zweig?", erklaerung: "In der Parallelschaltung hat jede Lampe ihren eigenen Zweig. Die anderen Zweige bleiben geschlossen." },
  { frage: "Bei einer alten Lichterkette geht kein Lämpchen mehr, weil eines kaputt ist. Wie sind die Lämpchen geschaltet?", richtig: "In Reihe.", falsch: [FALSCH("Parallel.", "Dann würden die anderen Lämpchen weiterleuchten. Was passt zur Beobachtung?"), FALSCH("Das kann man nicht sagen.", "Alle gehen aus, wenn eines kaputt ist. Welche Schaltung passt dazu?")], hint: "Bei welcher Schaltung geht alles aus, wenn ein Bauteil fehlt?", erklaerung: "Alle gehen aus, also gibt es nur einen Weg: Die Lämpchen sind in Reihe geschaltet." },
  { frage: "Im Wohnzimmer ist eine Lampe kaputt, die anderen Lampen leuchten. Was folgt daraus?", richtig: "Die Lampen sind parallel geschaltet.", falsch: [FALSCH("Die Lampen sind in Reihe geschaltet.", "In Reihe würden alle ausgehen. Was passt zur Beobachtung?"), FALSCH("Die kaputte Lampe ist noch heil.", "Sie leuchtet nicht, sie ist kaputt. Welche Schaltung erklärt, dass die anderen leuchten?")], hint: "Bei welcher Schaltung leuchten die anderen Lampen weiter?", erklaerung: "Die anderen Lampen leuchten weiter, also hat jede einen eigenen Zweig: Sie sind parallel geschaltet." },
  { frage: "Jemand sagt: „Brennt in einer Parallelschaltung eine Lampe durch, leuchten die anderen heller.“ Stimmt das?", richtig: "Nein, sie leuchten gleich hell.", falsch: [FALSCH("Ja, sie bekommen mehr Strom.", "An den anderen Zweigen liegt dieselbe Spannung wie vorher. Ändert sich ihr Strom?"), FALSCH("Nein, sie leuchten dunkler.", "An den anderen Zweigen liegt dieselbe Spannung wie vorher. Ändert sich ihre Helligkeit?")], hint: "Ändert sich die Spannung an den anderen Zweigen?", erklaerung: "An jedem Zweig liegt weiter die volle Quellenspannung. Die anderen Lampen leuchten gleich hell." },
  { frage: "In einer Reihenschaltung wird eine Lampe aus der Fassung geschraubt. Was zeigt ein Strommesser im Kreis?", richtig: "0 A.", falsch: [FALSCH("Den halben Strom.", "Der Kreis ist an der Fassung unterbrochen. Kann dann noch ein Teil fließen?"), FALSCH("Den gleichen Strom wie vorher.", "Der Kreis ist an der Fassung unterbrochen. Fließt dann noch Strom?")], hint: "Ist der Kreis noch geschlossen, wenn eine Lampe fehlt?", erklaerung: "Der einzige Weg ist unterbrochen. Es fließt kein Strom mehr: 0 A." },
  { frage: "Jemand sagt: „Brennt in einer Reihenschaltung eine Lampe durch, leuchten die anderen dunkler, aber sie leuchten.“ Stimmt das?", richtig: "Nein, sie sind dunkel.", falsch: [FALSCH("Ja, sie leuchten dunkler.", "Der einzige Weg ist unterbrochen. Kann dann ein kleiner Strom fließen?"), FALSCH("Ja, nur die erste bleibt hell.", "Es gibt nur einen Weg. Wo auf diesem Weg ist er unterbrochen?")], hint: "Wie viele Wege gibt es in einer Reihenschaltung?", erklaerung: "Der einzige Weg ist unterbrochen. Kein Strom fließt, alle Lampen sind dunkel." },
  { frage: "Zwei Lampen hängen parallel. Eine wird aus der Fassung geschraubt. Was zeigt der Strommesser im Zweig der anderen Lampe?", richtig: "Denselben Wert wie vorher.", falsch: [FALSCH("Ungefähr den doppelten Wert von vorher.", "An dieser Lampe liegt weiter dieselbe Spannung. Ändert sich ihr Strom?"), FALSCH("0 A.", "Ist der Zweig der anderen Lampe noch geschlossen?")], hint: "Ändert sich etwas am Zweig der anderen Lampe?", erklaerung: "Der Zweig bleibt geschlossen und liegt an derselben Spannung: Der Strom dort bleibt gleich." },
  { frage: "Jemand sagt: „In einer Parallelschaltung fließt nach dem Ausfall einer Lampe in der Zuleitung weniger Strom.“ Stimmt das?", richtig: "Ja, ein Zweigstrom fehlt.", falsch: [FALSCH("Nein, er bleibt gleich.", "Die Zuleitung führt die Summe. Was fehlt jetzt?"), FALSCH("Nein, er wird größer.", "Können durch weniger Zweige mehr Elektronen fließen?")], hint: "Die Zuleitung führt alle Zweigströme zusammen.", erklaerung: "Der Zweig mit der kaputten Lampe führt keinen Strom mehr, die Summe sinkt." },
  { frage: "Jemand sagt: „Löse ich in einer Reihenschaltung eine Klemme, leuchtet die Lampe vor der Lücke noch.“ Stimmt das?", richtig: "Nein, auch sie ist dunkel.", falsch: [FALSCH("Ja, der Strom kommt noch bis dorthin.", "Fließt Strom, wenn er nicht zur Quelle zurückkann?"), FALSCH("Ja, sie leuchtet sogar heller.", "Kann ohne geschlossenen Kreis Energie ankommen?")], hint: "Ein Strom braucht einen geschlossenen Weg.", erklaerung: "Ohne geschlossenen Kreis fließt nirgends Strom, auch nicht vor der Unterbrechung." },
  { frage: "Zwei Lampen sind in Reihe. Welche Lampe geht aus, wenn die zweite durchbrennt?", richtig: "Beide.", falsch: [FALSCH("Nur die zweite.", "Kann durch die erste noch Strom fließen?"), FALSCH("Nur die erste.", "Die zweite ist kaputt. Leuchtet sie noch?")], hint: "Verfolge den einzigen Weg.", erklaerung: "Die kaputte Lampe unterbricht den einzigen Weg, also sind beide dunkel." },
  { frage: "An einer Steckdosenleiste brennt das Lämpchen der Schreibtischlampe durch. Was macht der Drucker daneben?", richtig: "Er arbeitet weiter.", falsch: [FALSCH("Er schaltet sich aus.", "Liegt der Drucker im selben Zweig wie die Lampe?"), FALSCH("Er bekommt die doppelte Spannung.", "Die Spannung der Steckdose bleibt gleich.")], hint: "Die Geräte an der Leiste sind parallel geschaltet.", erklaerung: "Jedes Gerät hat seinen eigenen Zweig. Der Drucker merkt davon nichts." },
  { frage: "Jemand sagt: „Fehlt in einer Parallelschaltung eine Lampe, bekommt die Quelle eine höhere Spannung.“ Stimmt das?", richtig: "Nein, die Spannung bleibt gleich.", falsch: [FALSCH("Ja, sie steigt.", "Ändert eine Batterie ihre Spannung, weil eine Lampe fehlt?"), FALSCH("Ja, sie sinkt auf null.", "Liegt an der Batterie dann noch Spannung?")], hint: "Wovon hängt die Spannung einer Batterie ab?", erklaerung: "Die Spannung der Quelle hängt nicht davon ab, wie viele Zweige angeschlossen sind." },
  { frage: "In einer Reihenschaltung aus drei Lampen ist die erste überbrückt. Was passiert mit den anderen?", richtig: "Sie leuchten heller.", falsch: [FALSCH("Sie gehen aus.", "Ist der Weg durch die Brücke unterbrochen?"), FALSCH("Sie bleiben gleich hell.", "Auf wie viele Lampen verteilt sich die Spannung jetzt?")], hint: "Ein Draht überbrückt: Der Strom fließt an der Lampe vorbei.", erklaerung: "Die Spannung verteilt sich nur noch auf zwei Lampen, beide leuchten heller." },
  { frage: "Was passiert, wenn in einer Parallelschaltung eine Lampe mit einem Draht überbrückt wird?", richtig: "Es entsteht ein Kurzschluss.", falsch: [FALSCH("Die anderen leuchten heller.", "Wohin fließt der Strom, wenn es einen Weg ohne Lampe gibt?"), FALSCH("Nur diese Lampe wird heller.", "Fließt der Strom durch die Lampe oder durch den Draht?")], hint: "Der Draht verbindet beide Pole fast ohne Hindernis.", erklaerung: "Der Draht liegt parallel zur Quelle. Der Strom wird sehr groß: Kurzschluss." },
  { frage: "Jemand sagt: „Die Lampe, die am nächsten an der Batterie sitzt, leuchtet bei einem Ausfall in Reihe als letzte aus.“ Stimmt das?", richtig: "Nein, alle gehen gleichzeitig aus.", falsch: [FALSCH("Ja, sie hat den kürzesten Weg.", "Kommt es im geschlossenen Kreis auf den Abstand an?"), FALSCH("Ja, sie bleibt sogar an.", "Ist der Weg durch sie noch geschlossen?")], hint: "Der Kreis ist als Ganzes offen oder geschlossen.", erklaerung: "Wo die Unterbrechung liegt, ist egal: Ohne geschlossenen Kreis fließt nirgends Strom." },
  { frage: "Zwei Lampen sind parallel, vor beiden sitzt ein Schalter in der Hauptleitung. Was passiert beim Öffnen?", richtig: "Beide gehen aus.", falsch: [FALSCH("Nur eine geht aus.", "Welche Lampe kommt ohne den Schalter noch zur Batterie?"), FALSCH("Beide leuchten weiter.", "Ist dann noch ein Weg zur Batterie geschlossen?")], hint: "Wo sitzt der Schalter: vor oder hinter der Verzweigung?", erklaerung: "Der Schalter unterbricht die Hauptleitung. Kein Zweig bekommt mehr Strom." },
  { frage: "Zwei Lampen sind parallel, ein Schalter sitzt nur im Zweig der ersten. Was passiert beim Öffnen?", richtig: "Nur die erste geht aus.", falsch: [FALSCH("Beide gehen aus.", "Ist der Zweig der zweiten unterbrochen?"), FALSCH("Die zweite wird dunkler.", "Ändert sich die Spannung an ihrem Zweig?")], hint: "Wo genau sitzt der Schalter?", erklaerung: "Der Schalter unterbricht nur den Zweig der ersten Lampe." },
  { frage: "Eine Lampe in einer Reihenschaltung wird gegen eine heile neue getauscht. Was passiert beim Einsetzen?", richtig: "Alle Lampen leuchten wieder.", falsch: [FALSCH("Nur die neue leuchtet.", "Kann durch nur eine Lampe Strom fließen, wenn der Kreis jetzt geschlossen ist?"), FALSCH("Die alten bleiben dunkel.", "Ist der Weg wieder durchgehend?")], hint: "Was fehlte, als die Lampe fehlte?", erklaerung: "Mit der neuen Lampe ist der Weg wieder geschlossen, alle leuchten." },
  { frage: "Warum kann man in einer Wohnung eine Lampe ausschalten, ohne dass alles dunkel wird?", richtig: "Die Lampen liegen in eigenen Zweigen.", falsch: [FALSCH("Die Lampen liegen in Reihe.", "Was würde in Reihe mit den anderen passieren?"), FALSCH("Jede Lampe hat eine Batterie.", "Woher kommt die Energie im Haus?")], hint: "Vergleiche mit Reihe und parallel.", erklaerung: "Parallel geschaltete Zweige lassen sich einzeln unterbrechen." },
];
const AUSFALL_BEGRUENDEN: Frage[] = [
  { frage: "Zwei Lampen sind parallel. Eine fällt aus. Warum wird der Strom in der Zuleitung kleiner?", richtig: "Ein Zweigstrom fällt weg, die Summe sinkt.", falsch: [FALSCH("Die Spannung der Quelle sinkt.", "Die Quelle bleibt dieselbe. Was sagt die Knotenregel über den Strom in der Zuleitung?"), FALSCH("Die andere Lampe braucht jetzt weniger Strom.", "An der anderen Lampe liegt dieselbe Spannung wie vorher. Was sagt die Knotenregel?")], hint: "Der Strom in der Zuleitung ist die Summe der Zweigströme. Was fehlt jetzt?", erklaerung: "Nach der Knotenregel ist der Strom in der Zuleitung die Summe der Zweigströme. Fällt ein Zweig weg, wird sie kleiner." },
  { frage: "Zwei Lampen sind parallel. Eine fällt aus. Warum leuchtet die andere gleich hell?", richtig: "An ihr liegt weiter die volle Spannung.", falsch: [FALSCH("Sie bekommt den Strom der kaputten Lampe dazu.", "Der Strom einer Lampe hängt von der Spannung an ihr ab. Ändert sich diese Spannung?"), FALSCH("Die Quelle gibt dann weniger Energie ab.", "Die Energie je Elektron in diesem Zweig bleibt gleich. Was gilt für die Spannung?")], hint: "Was sagt die Maschenregel über die Spannung an einem Zweig der Parallelschaltung?", erklaerung: "Jeder Zweig liegt direkt an der Quelle. Die Spannung an der Lampe bleibt gleich, also auch ihre Helligkeit." },
  { frage: "Drei Lampen sind in Reihe. Die mittlere brennt durch. Wo misst man die volle Quellenspannung?", richtig: "An der durchgebrannten Lampe.", falsch: [FALSCH("An den beiden heilen Lampen.", "Es fließt kein Strom. Geben die Elektronen in den heilen Lampen dann Energie ab?"), FALSCH("Nirgends, alles ist 0 V.", "Die Quelle hat weiter Spannung. Wo liegt sie an, wenn der Kreis unterbrochen ist?")], hint: "Wo ist der Kreis unterbrochen? Dort liegt die Spannung der Quelle an.", erklaerung: "Ohne Strom geben die heilen Lampen keine Energie ab (0 V). Die ganze Quellenspannung liegt an der Unterbrechung." },
  { frage: "Zwei gleiche Lampen sind in Reihe an 12 V. Eine wird mit einem Draht überbrückt. Warum leuchtet die andere heller?", richtig: "Sie bekommt jetzt die vollen 12 V.", falsch: [FALSCH("Sie bekommt jetzt weniger Spannung.", "Am Draht geben die Elektronen fast keine Energie ab. Wo geben sie sie jetzt ab?"), FALSCH("Die Quelle hat jetzt 24 V.", "Die Quelle bleibt bei 12 V. Wie verteilt sich ihre Spannung jetzt?")], hint: "Wie verteilt sich die Quellenspannung, wenn eine Lampe überbrückt ist?", erklaerung: "Am Draht fällt fast keine Spannung ab. Die ganze Quellenspannung liegt nun an der einen Lampe, sie leuchtet heller." },
  { frage: "L_1 liegt in der Hauptleitung, dahinter L_2 parallel zu L_3. L_2 fällt aus. Warum leuchtet L_3 weiter?", richtig: "Über L_1 und L_3 bleibt ein Weg.", falsch: [FALSCH("L_3 hat ihre eigene kleine Quelle.", "Es gibt nur eine Quelle. Gibt es noch einen geschlossenen Weg?"), FALSCH("L_3 liegt in Reihe zu L_2.", "L_2 und L_3 liegen parallel. Gibt es noch einen geschlossenen Weg?")], hint: "Gibt es noch einen geschlossenen Weg von der Quelle durch L_1 zurück zur Quelle?", erklaerung: "Der Weg durch L_1 und L_3 bleibt geschlossen. Nur der Zweig mit L_2 ist unterbrochen." },
  { frage: "L_1 liegt in der Hauptleitung, dahinter L_2 parallel zu L_3. L_1 fällt aus. Warum gehen alle Lampen aus?", richtig: "L_1 unterbricht den einzigen Zugang.", falsch: [FALSCH("L_2 und L_3 hängen an L_1 als Quelle.", "L_1 ist eine Lampe, keine Quelle. Warum fließt kein Strom mehr?"), FALSCH("Nur L_1 geht aus.", "Durch L_1 müssen alle Elektronen. Was folgt, wenn sie unterbrochen ist?")], hint: "Durch welche Lampe müssen alle Elektronen fließen?", erklaerung: "Alle Elektronen müssen durch L_1. Ist sie unterbrochen, fließt in keinem Zweig mehr Strom." },
  { frage: "Eine Lichterkette mit 10 gleichen Lämpchen in Reihe hängt an 230 V. Eines fällt aus. Warum sind alle dunkel?", richtig: "Es gibt keinen geschlossenen Weg mehr.", falsch: [FALSCH("Jedes Lämpchen bekommt nun zu wenig Spannung.", "Es fließt überhaupt kein Strom. Was ist mit dem Weg?"), FALSCH("Das kaputte Lämpchen schluckt allen Strom.", "Durch ein kaputtes Lämpchen fließt kein Strom. Was folgt für den Weg?")], hint: "Welchen Weg nimmt der Strom in einer Kette?", erklaerung: "In Reihe gibt es nur einen Weg. Ein kaputtes Lämpchen unterbricht ihn für alle." },
  { frage: "Drei Lampen hängen parallel. Eine fällt aus. Was sagt die Knotenregel über den Strom in der Zuleitung?", richtig: "Er ist um den Strom des Zweigs kleiner.", falsch: [FALSCH("Er bleibt gleich groß.", "Ein Zweigstrom fehlt jetzt. Was ist mit der Summe?"), FALSCH("Er verteilt sich nur auf die anderen.", "Die anderen Zweige bekommen nicht mehr Strom. Was fehlt in der Summe?")], hint: "Woraus setzt sich der Strom in der Zuleitung zusammen?", erklaerung: "Die Zuleitung führt die Summe der Zweigströme. Fällt ein Zweig weg, fehlt sein Strom in der Summe." },
  { frage: "Vier gleiche Lampen sind in Reihe. Warum leuchten drei heller, wenn man die vierte überbrückt?", richtig: "Die Spannung verteilt sich auf weniger Lampen.", falsch: [FALSCH("Die überbrückte Lampe schickt Energie zurück.", "Fließt Energie rückwärts aus einer Lampe?"), FALSCH("Es entstehen neue Elektronen.", "Elektronen entstehen nicht. Was ändert sich für die Spannung?")], hint: "Wie teilt sich die Quellenspannung auf?", erklaerung: "Jede der drei Lampen bekommt nun ein Drittel statt ein Viertel der Spannung." },
  { frage: "Zwei Lampen in Reihe an 6 V: Eine brennt durch. Warum zeigt ein Spannungsmesser an der heilen Lampe 0 V?", richtig: "Durch sie fließt kein Strom.", falsch: [FALSCH("Die Batterie ist leer.", "Die Batterie hat weiter 6 V. Was fließt durch die Lampe?"), FALSCH("Sie speichert die Spannung.", "Eine Lampe speichert nichts.")], hint: "Gibt die Lampe noch Energie ab?", erklaerung: "Ohne Strom gibt die Lampe keine Energie ab, also liegt an ihr keine Spannung." },
  { frage: "Drei Lampen sind parallel, eine fällt aus. Warum ändert sich an den beiden anderen nichts?", richtig: "Beide liegen weiter an derselben Spannung.", falsch: [FALSCH("Die Batterie verteilt den Strom neu.", "Hängt der Strom eines Zweigs von den anderen ab?"), FALSCH("Die kaputte Lampe leitet noch.", "Eine durchgebrannte Lampe ist eine Unterbrechung.")], hint: "Womit ist jeder Zweig verbunden?", erklaerung: "Jeder Zweig hängt direkt an der Quelle, seine Spannung und sein Strom bleiben gleich." },
  { frage: "Eine Lampe in Reihe mit einem Motor brennt durch. Warum bleibt der Motor stehen?", richtig: "Der Kreis ist nicht mehr geschlossen.", falsch: [FALSCH("Der Motor bekommt zu viel Spannung.", "Fließt ohne geschlossenen Weg Energie an den Motor?"), FALSCH("Der Motor schluckt alle Elektronen.", "Elektronen verschwinden nicht.")], hint: "Gibt es noch einen Weg zur Batterie?", erklaerung: "Die kaputte Lampe unterbricht den einzigen Weg, auch den Motor erreicht kein Strom." },
  { frage: "L_1 liegt in der Hauptleitung, L_2 und L_3 parallel dahinter. L_2 brennt durch. Warum fließt durch L_1 weniger Strom?", richtig: "Ein Zweigstrom fehlt in der Summe.", falsch: [FALSCH("L_1 wird selbst kaputt.", "Ist an L_1 etwas verändert worden?"), FALSCH("L_3 nimmt nichts mehr auf.", "L_3 leuchtet noch. Was fehlt in der Summe?")], hint: "Durch L_1 fließt die Summe der Zweigströme.", erklaerung: "Der Zweig mit L_2 führt keinen Strom mehr, so sinkt der Strom durch L_1." },
  { frage: "Zwei Lampen liegen parallel, eine wird herausgeschraubt. Warum wird die Batterie langsamer leer?", richtig: "Es fließt weniger Strom aus ihr.", falsch: [FALSCH("Ihre Spannung sinkt.", "Hängt die Spannung der Batterie von der Zahl der Zweige ab?"), FALSCH("Die andere Lampe gibt Energie zurück.", "Gibt eine Lampe Energie zurück?")], hint: "Die Zuleitung führt die Summe der Zweigströme.", erklaerung: "Mit einem Zweig weniger fließt weniger Strom, die Batterie gibt je Sekunde weniger Energie ab." },
  { frage: "In einer Lichterkette mit Ersatzdraht brennt ein Lämpchen durch, die anderen leuchten weiter. Warum?", richtig: "Der Draht schließt den Weg wieder.", falsch: [FALSCH("Die anderen liegen parallel zur Batterie.", "In einer Kette liegen die Lämpchen hintereinander. Was übernimmt den Weg?"), FALSCH("Das kaputte Lämpchen leuchtet noch schwach.", "Leuchtet eine durchgebrannte Lampe?")], hint: "Ein Draht kann um das kaputte Lämpchen herumführen.", erklaerung: "Der Ersatzdraht überbrückt die Lücke, der Kreis bleibt geschlossen." },
  { frage: "L_1 und L_2 liegen in einem Zweig, L_3 parallel daneben. L_1 fällt aus. Warum ist auch L_2 dunkel?", richtig: "Sie liegt im selben unterbrochenen Zweig.", falsch: [FALSCH("L_3 nimmt ihr den Strom weg.", "Hängt L_2 von L_3 ab oder von L_1?"), FALSCH("L_2 ist ebenfalls kaputt.", "Wurde an L_2 etwas verändert?")], hint: "Welche Lampen liegen im selben Weg?", erklaerung: "L_1 und L_2 liegen hintereinander. Die Lücke in L_1 unterbricht auch den Weg durch L_2." },
  { frage: "L_1 und L_2 liegen in einem Zweig, L_3 parallel daneben. L_3 fällt aus. Warum leuchten L_1 und L_2 gleich hell wie vorher?", richtig: "Ihr Zweig liegt weiter an der Quelle.", falsch: [FALSCH("Sie bekommen den Strom von L_3 dazu.", "Ändert sich die Spannung an ihrem Zweig?"), FALSCH("Sie liegen in Reihe zu L_3.", "Liegen die Zweige hintereinander oder nebeneinander?")], hint: "Womit ist der Zweig verbunden?", erklaerung: "Ihr Zweig hat dieselbe Spannung wie vorher, also auch denselben Strom." },
  { frage: "Warum löst eine Sicherung nicht aus, wenn in einer Parallelschaltung eine Lampe durchbrennt?", richtig: "Der Gesamtstrom wird dabei kleiner.", falsch: [FALSCH("Der Gesamtstrom wird dabei größer.", "Fällt ein Zweig weg, was passiert mit der Summe?"), FALSCH("Die Sicherung merkt nur Spannung.", "Was steht auf einer Sicherung?")], hint: "Eine Sicherung reagiert auf zu großen Strom.", erklaerung: "Ein Zweig fällt weg, der Strom in der Zuleitung sinkt, also gibt es keinen Grund auszulösen." },
  { frage: "Zwei Lampen sind in Reihe. Eine wird gegen eine mit größerem Widerstand getauscht. Warum wird die andere dunkler?", richtig: "Der Strom im Kreis wird kleiner.", falsch: [FALSCH("Die neue Lampe schluckt Elektronen.", "Elektronen verschwinden nicht. Was ändert sich für alle?"), FALSCH("Die Quelle wird schwächer.", "Ändert sich die Quelle durch den Tausch?")], hint: "Durch beide Lampen fließt derselbe Strom.", erklaerung: "Der größere Widerstand bremst den Strom im ganzen Kreis, auch durch die andere Lampe." },
  { frage: "Im Zweig einer Parallelschaltung reißt die Zuleitung. Warum wird die Lampe dort dunkel?", richtig: "Ihr Weg ist nicht mehr geschlossen.", falsch: [FALSCH("Die anderen Zweige nehmen ihr die Spannung.", "Teilen sich parallele Zweige die Spannung?"), FALSCH("Sie ist jetzt kurzgeschlossen.", "Gibt es einen neuen Weg ohne Lampe?")], hint: "Was braucht eine Lampe zum Leuchten?", erklaerung: "Ohne geschlossenen Weg fließt kein Strom durch die Lampe." },
];

function schaltLampenAusfall(level: Level, rng: Rng): Gen {
  if (level === 2) {
    const art = pick(rng, ["reihe2", "reihe3", "par2", "par3", "haupt", "zweigreihe", "hauptreihe", "doppelreihe"] as const);
    const alle = art === "reihe2" || art === "par2" ? ["L_1", "L_2"] : art === "hauptreihe" || art === "doppelreihe" ? ["L_1", "L_2", "L_3", "L_4"] : ["L_1", "L_2", "L_3"];
    const aus = pick(rng, alle);
    const t = (n: string): STeil => ({ art: "lampe", name: n, ...(n === aus ? { weg: true } : {}) });
    const aufbau = art === "reihe2" || art === "reihe3" ? netzBau(alle.map(t))
      : art === "par2" || art === "par3" ? netzBau([], alle.map((n) => [t(n)]))
        : art === "haupt" ? netzBau([t("L_1")], [[t("L_2")], [t("L_3")]])
          : art === "hauptreihe" ? netzBau([t("L_1")], [[t("L_2")], [t("L_3"), t("L_4")]])
            : art === "doppelreihe" ? netzBau([], [[t("L_1"), t("L_2")], [t("L_3"), t("L_4")]])
              : netzBau([], [[t("L_1"), t("L_2")], [t("L_3")]]);
    const paarAus = aus === "L_1" || aus === "L_2" ? ["L_3", "L_4"] : ["L_1", "L_2"];
    const weiter = art === "reihe2" || art === "reihe3" ? [] : (art === "haupt" || art === "hauptreihe") && aus === "L_1" ? []
      : art === "hauptreihe" ? (aus === "L_2" ? ["L_1", "L_3", "L_4"] : ["L_1", "L_2"]) : art === "doppelreihe" ? paarAus : art === "zweigreihe" ? (aus === "L_3" ? ["L_1", "L_2"] : ["L_3"]) : alle.filter((n) => n !== aus);
    const m = (n: string) => `$${n}$`;
    const erkl = weiter.length === 0 ? `Alle Wege führen durch ${m(aus)}. Ist sie kaputt, fließt nirgends mehr Strom.`
      : art === "hauptreihe" || art === "doppelreihe" ? `Der Zweig mit ${m(aus)} ist unterbrochen. Es bleibt der Weg durch ${weiter.map(m).join(" und ")}.`
      : art === "par2" ? `${m(weiter[0]!)} hat ihren eigenen Weg zur Batterie. Die andere Lampe leuchtet weiter.`
        : art === "zweigreihe" ? (aus === "L_3" ? "Der Weg durch $L_1$ und $L_2$ ist geschlossen: Beide leuchten weiter." : "Der Zweig mit $L_1$ und $L_2$ ist unterbrochen. Der Weg durch $L_3$ bleibt geschlossen.")
          : art === "haupt" ? `Über $L_1$ führt noch der Weg durch ${m(weiter.find((n) => n !== "L_1")!)}: Beide leuchten.`
            : `Es bleibt je ein eigener Weg durch ${weiter.map(m).join(" und durch ")}.`;
    return {
      intro: [{ t: "text", parts: [`Die Lampe ${m(aus)} ist kaputt. Im Plan ist sie herausgedreht.`] }],
      steps: [schritt("Tippe alle Lampen an, die noch leuchten.", [lesen(aufbau)], `Suche alle Wege von der Batterie zurück zur Batterie, die nicht durch ${m(aus)} führen.`, erkl)],
      context: `schalt-lampen-ausfall 2 ${art} ${aus}`,
    };
  }
  return frage(level === 1 ? AUSFALL_PRUEFEN : AUSFALL_BEGRUENDEN, rng);
}

// ---------------------------------------------------------------------------
// 5.4 Schaltungen im Haushalt

/** haushalt-parallel: Stufe 1 Aussage wählen, Stufe 2 Schaltung im Plan erkennen, Stufe 3 Folgen einer Reihenschaltung */
const HAUS_AUSSAGE: Frage[] = [
  { frage: "Warum sind die Geräte im Haus parallel geschaltet?", richtig: "Jedes bekommt die volle Spannung.", falsch: [FALSCH("Damit sie sich die Spannung teilen.", "Jedes Gerät ist für 230 V gebaut. Wie viel Spannung braucht es also?"), FALSCH("Damit weniger Strom fließt.", "Parallel addieren sich die Ströme. Was ist der Vorteil für jedes Gerät?")], hint: "Für welche Spannung ist jedes Gerät im Haus gebaut?", erklaerung: "Parallel liegt jedes Gerät direkt an der Netzspannung und bekommt die vollen 230 V." },
  { frage: "Warum kann man im Haus jede Lampe einzeln einschalten?", richtig: "Jede hat einen eigenen Zweig mit Schalter.", falsch: [FALSCH("Alle Lampen hängen hintereinander in einer Reihe.", "In Reihe würde ein Schalter alle Lampen schalten. Wie sind sie also angeschlossen?"), FALSCH("Jede hat eine eigene Batterie.", "Alle hängen am selben Netz. Wie sind sie also angeschlossen?")], hint: "Was müsste in Reihe passieren, wenn man einen Schalter öffnet?", erklaerung: "Jede Lampe liegt in einem eigenen Zweig. Der Schalter in diesem Zweig schaltet nur sie." },
  { frage: "Ein Toaster und ein Wasserkocher laufen an derselben Steckdosenleiste. Was gilt?", richtig: "Beide liegen parallel an 230 V.", falsch: [FALSCH("Beide teilen sich die 230 V.", "Dann würde keines richtig funktionieren. Wie sind sie an der Leiste angeschlossen?"), FALSCH("Beide liegen in Reihe.", "Dann ginge der Toaster aus, wenn man den Wasserkocher ausschaltet. Wie sind sie angeschlossen?")], hint: "Wie sind die Steckplätze einer Steckdosenleiste miteinander verbunden?", erklaerung: "Die Steckplätze sind parallel verbunden. Jedes Gerät liegt an den vollen 230 V." },
  { frage: "Im Flur geht eine Lampe kaputt. Was passiert mit dem Kühlschrank in der Küche?", richtig: "Er läuft weiter.", falsch: [FALSCH("Er geht aus.", "Kühlschrank und Lampe liegen in verschiedenen Zweigen. Wird der Zweig des Kühlschranks unterbrochen?"), FALSCH("Er läuft schneller.", "An seinem Zweig liegt weiter die Netzspannung. Ändert sich etwas für ihn?")], hint: "Liegen Lampe und Kühlschrank im selben Zweig?", erklaerung: "Jedes Gerät hat einen eigenen Zweig. Der Kühlschrank bekommt weiter die volle Spannung." },
  { frage: "Was geschieht mit dem Strom in der Zuleitung zum Haus, wenn man ein weiteres Gerät einschaltet?", richtig: "Er wird größer.", falsch: [FALSCH("Er wird kleiner.", "Ein weiterer Zweig kommt dazu. Was sagt die Knotenregel über die Summe?"), FALSCH("Er bleibt gleich.", "Ein weiterer Zweig kommt dazu. Was sagt die Knotenregel über die Summe?")], hint: "Der Strom in der Zuleitung ist die Summe der Zweigströme. Was kommt dazu?", erklaerung: "Nach der Knotenregel addieren sich die Ströme aller Zweige. Mit jedem Gerät wird der Strom in der Zuleitung größer." },
  { frage: "Welche Spannung liegt an einer Lampe im Haus, wenn gleichzeitig der Fernseher läuft?", richtig: "Die vollen 230 V.", falsch: [FALSCH("Die Hälfte, also 115 V.", "Lampe und Fernseher liegen parallel. Teilen sie sich die Spannung?"), FALSCH("Weniger, je mehr Geräte laufen.", "Jedes Gerät liegt direkt an der Netzspannung. Ändert sich daran etwas?")], hint: "Wie sind Lampe und Fernseher geschaltet? Was gilt dann für die Spannung?", erklaerung: "Alle Geräte liegen parallel an der Netzspannung. An der Lampe liegen die vollen 230 V." },
  { frage: "Der Staubsauger an einer Steckdose wird ausgeschaltet. Was passiert mit dem Radio an der Nachbarsteckdose?", richtig: "Es spielt weiter.", falsch: [FALSCH("Es geht aus.", "Beide haben ihren eigenen Zweig. Ist der Zweig des Radios unterbrochen?"), FALSCH("Es wird lauter.", "An seinem Zweig liegt dieselbe Spannung wie vorher. Ändert sich etwas?")], hint: "Liegen die beiden Geräte im selben Zweig?", erklaerung: "Jede Steckdose ist ein eigener Zweig. Das Radio bekommt weiter die volle Spannung." },
  { frage: "Warum liegen die Steckdosen im Haus parallel und nicht in Reihe?", richtig: "Jedes Gerät läuft unabhängig von den anderen.", falsch: [FALSCH("Dann braucht man nur ein Kabel.", "Parallel braucht eher mehr Leitungen. Was ist der Nutzen für die Geräte?"), FALSCH("Dann fließt durch alle Geräte immer derselbe Strom.", "Das wäre die Reihenschaltung. Was ist der Nutzen paralleler Zweige?")], hint: "Was möchtest du mit jedem Gerät einzeln tun können?", erklaerung: "Jeder Zweig bekommt die volle Spannung und lässt sich für sich schalten." },
  { frage: "Ein Kind steckt im Zimmer den Fön ein. Welche Spannung liegt am Fön?", richtig: "Die vollen 230 V.", falsch: [FALSCH("Die Spannung, die die Lampe übrig lässt.", "Teilen sich Geräte an Steckdosen die Spannung?"), FALSCH("Die Hälfte von 230 V.", "Ist der Fön mit der Lampe in Reihe?")], hint: "Wie sind Steckdosen geschaltet?", erklaerung: "Jede Steckdose liegt parallel zum Netz, also bekommt der Fön 230 V." },
  { frage: "Was passiert mit den Geräten in der Küche, wenn man im Bad das Licht ausschaltet?", richtig: "Sie laufen weiter wie vorher.", falsch: [FALSCH("Sie werden schwächer.", "Liegen Bad und Küche im selben Weg?"), FALSCH("Sie gehen mit aus.", "Ist der Zweig der Küche unterbrochen?")], hint: "Jedes Gerät hat seinen eigenen Zweig.", erklaerung: "Der Schalter im Bad unterbricht nur den Zweig des Lichts." },
  { frage: "Welche Folge hätte es, wenn alle Geräte im Haus in Reihe lägen?", richtig: "Jedes bekäme nur einen Teil der 230 V.", falsch: [FALSCH("Jedes bekäme die vollen 230 V.", "Laufen die Elektronen nacheinander durch alle?"), FALSCH("Jedes bekäme das Doppelte.", "Kann mehr ankommen, als das Netz liefert?")], hint: "In Reihe teilt sich die Spannung auf.", erklaerung: "In Reihe verteilt sich die Netzspannung auf alle Geräte, keines bekäme genug." },
  { frage: "Warum kann man an einer Steckdosenleiste ein Gerät ziehen und die anderen laufen weiter?", richtig: "Die Steckplätze sind parallel geschaltet.", falsch: [FALSCH("Die Steckplätze sind in Reihe geschaltet.", "Was wäre dann mit den anderen?"), FALSCH("Jeder Steckplatz hat eine eigene Batterie.", "Woher bekommt die Leiste ihre Energie?")], hint: "Vergleiche mit Zweigen in einem Stromkreis.", erklaerung: "Jeder Steckplatz ist ein eigener Zweig am Netz." },
  { frage: "Was ändert sich am Strom in einer Lampe, wenn nebenan die Waschmaschine startet?", richtig: "Er bleibt gleich.", falsch: [FALSCH("Er wird viel kleiner.", "Ändert sich die Spannung an der Lampe?"), FALSCH("Er wird sehr groß.", "Fließt der Strom der Waschmaschine durch die Lampe?")], hint: "Die Lampe hat ihren eigenen Zweig.", erklaerung: "An der Lampe liegen weiter 230 V, also fließt derselbe Strom. Nur in der Zuleitung steigt er." },
  { frage: "Welcher Vorteil hat die Parallelschaltung im Haus?", richtig: "Jedes Gerät lässt sich einzeln schalten.", falsch: [FALSCH("Der Strom in der Zuleitung bleibt immer gleich.", "Was geschieht mit der Summe beim Einschalten?"), FALSCH("Man braucht keine Sicherungen.", "Kann der Strom in der Zuleitung zu groß werden?")], hint: "Denke an das Ein- und Ausschalten.", erklaerung: "Jeder Zweig kann für sich unterbrochen werden, ohne die anderen zu stören." },
  { frage: "Die Heizung läuft, du schaltest zusätzlich die Mikrowelle ein. Was geschieht?", richtig: "Beide Ströme addieren sich in der Zuleitung.", falsch: [FALSCH("Die Mikrowelle nimmt der Heizung den Strom weg.", "Liegen die Geräte in Reihe?"), FALSCH("Der Strom in der Zuleitung bleibt gleich.", "Ein Zweig kommt dazu. Was sagt die Knotenregel?")], hint: "Beide Geräte liegen parallel.", erklaerung: "Die Zuleitung führt die Summe aller Zweigströme." },
  { frage: "Warum wird ein Gerät nicht schwächer, wenn man an einer anderen Steckdose ein weiteres einsteckt?", richtig: "Seine Spannung bleibt 230 V.", falsch: [FALSCH("Das neue Gerät bekommt nur den Rest.", "Teilen sich die Geräte die Spannung?"), FALSCH("Es fließt mehr Strom durch das alte Gerät.", "Ändert sich für das alte Gerät etwas?")], hint: "Wie sind die Steckdosen geschaltet?", erklaerung: "Jede Steckdose liefert die volle Netzspannung, unabhängig von den anderen." },
  { frage: "In einem Zimmer geht eine von zwei Deckenlampen nicht mehr. Die andere leuchtet. Was folgt?", richtig: "Die Lampen sind parallel geschaltet.", falsch: [FALSCH("Die Lampen sind in Reihe geschaltet.", "Was würde in Reihe mit der zweiten passieren?"), FALSCH("Die leuchtende Lampe hat eine eigene Batterie.", "Woher kommt die Energie?")], hint: "Vergleiche Reihe und Parallelschaltung.", erklaerung: "In Reihe wäre auch die zweite dunkel. Also hat jede ihren Zweig." },
  { frage: "Welche Schaltung nutzt man für die Sicherung eines Stromkreises?", richtig: "Sie liegt in Reihe in der Zuleitung.", falsch: [FALSCH("Sie liegt parallel zu den Geräten.", "Was könnte sie dann noch unterbrechen?"), FALSCH("Sie liegt nur im Zweig eines Geräts.", "Soll sie den Strom aller Geräte überwachen?")], hint: "Sie muss den ganzen Strom abschalten können.", erklaerung: "In der Zuleitung fließt der gesamte Strom. Nur dort kann die Sicherung alles unterbrechen." },
  { frage: "Alle Geräte im Haus sind ausgeschaltet. Was liegt an der Steckdose an?", richtig: "Weiter 230 V.", falsch: [FALSCH("0 V.", "Braucht die Steckdose ein Gerät, um Spannung zu haben?"), FALSCH("115 V.", "Verändert sich die Spannung durch Ausschalten?")], hint: "Spannung gibt es auch ohne Strom.", erklaerung: "Die Spannung des Netzes liegt an, auch wenn kein Strom fließt." },
  { frage: "Ein Haus hat 20 Steckdosen. Wie viele Wege gibt es für den Strom, wenn überall ein Gerät läuft?", richtig: "Jedes Gerät hat seinen eigenen Weg.", falsch: [FALSCH("Nur einen gemeinsamen Weg.", "Dann liefen alle Elektronen durch alle Geräte."), FALSCH("Gar keinen, die Sicherung sperrt.", "Laufen die Geräte?")], hint: "Parallele Zweige zählen einzeln.", erklaerung: "Jede Steckdose ist ein Zweig, also hat jedes Gerät einen eigenen Weg." },
];
/** zwei Schalter in der Hauptleitung, dahinter beide Geräte in eigenen Zweigen */
const beideVorne = (s1: STeil, s2: STeil, g1: STeil, g2: STeil) => netzBau([s1, s2], [[g1], [g2]]);
const FOLGEN: { r: string; f: [string, string][]; hint: string }[] = [
  { r: "Schaltet man eines aus, gehen alle aus.", f: [["Nur das ausgeschaltete Gerät geht aus.", "Wie viele Wege gibt es? Was passiert, wenn der einzige unterbrochen ist?"], ["Die anderen bekommen die volle Spannung.", "Ohne Strom gibt kein Gerät Energie ab. Fließt noch Strom?"]], hint: "Wie viele Wege gibt es, und wo ist der unterbrochen?" },
  { r: "Ein kaputtes Gerät legt auch alle anderen still.", f: [["Die anderen Geräte merken davon überhaupt nichts.", "Wie viele Wege gibt es durch die Geräte?"], ["Die anderen bekommen mehr Strom.", "Durch ein unterbrochenes Gerät fließt kein Strom. Was folgt für den Weg?"]], hint: "Ein kaputtes Gerät ist wie eine Lücke. Wo ist die Lücke?" },
  { r: "Man kann kein Gerät allein betreiben.", f: [["Man kann jedes Gerät einzeln schalten.", "Was muss in einem einzigen Weg alles geschlossen sein?"], ["Es braucht weniger Schalter, aber jedes läuft allein.", "Fließt Strom, wenn nur ein Schalter in der Kette geschlossen ist?"]], hint: "Was muss alles geschlossen sein, damit Strom fließt?" },
];
/** erstes Gerät, Ortsangabe dazu, zweites Gerät; je Paar gleichartig, damit sich die Spannung auch wirklich ungefähr so teilen kann */
const HAUS_PAARE: [erstes: string, an: string, zweites: string][] = [["Eine Stehlampe", "an der Stehlampe", "eine Deckenlampe"], ["Eine Leselampe", "an der Leselampe", "eine Küchenlampe"], ["Eine Flurlampe", "an der Flurlampe", "eine Kellerlampe"], ["Ein Heizlüfter", "am Heizlüfter", "ein Heizstrahler"], ["Eine Heizplatte", "an der Heizplatte", "ein Tauchsieder"]];

function haushaltParallel(level: Level, rng: Rng): Gen {
  if (level === 2) {
    const paare: { g1: STeil; g2: STeil; text: string }[] = [
      { g1: lampe("L"), g2: M(), text: "Eine Lampe $L$ und ein Ventilator mit Motor $M$" },
      { g1: lampe("L_1"), g2: lampe("L_2"), text: "Zwei Lampen $L_1$ und $L_2$" },
      { g1: R("H"), g2: lampe("L"), text: "Eine Heizung $H$ und eine Lampe $L$" },
      { g1: M(), g2: R("H"), text: "Ein Mixer mit Motor $M$ und ein Wasserkocher mit Heizdraht $H$" },
      { g1: lampe("L"), g2: R("H"), text: "Eine Leselampe $L$ und ein Heizlüfter $H$" },
      { g1: M("M_1"), g2: M("M_2"), text: "Zwei Ventilatoren mit den Motoren $M_1$ und $M_2$" },
      { g1: lampe("L_1"), g2: M(), text: "Eine Deckenlampe $L_1$ und eine Dunstabzugshaube mit Motor $M$" },
    ];
    const p0 = pick(rng, paare);
    const s1 = S("S_1"), s2 = S("S_2");
    const falsche = sample(rng, [
      { karte: planStill(netzBau([s1, s2, p0.g1, p0.g2])), ok: false, grund: "Der Strom läuft hier durch beide Geräte nacheinander. Bekommt dann jedes die volle Spannung?" },
      { karte: planStill(beideVorne(s1, s2, p0.g1, p0.g2)), ok: false, grund: "Öffne gedanklich einen Schalter. Welche Geräte sind dann noch an?" },
      { karte: planStill(netzBau([s1], [[p0.g1], [s2, p0.g2]])), ok: false, grund: "Öffne gedanklich $S_1$. Läuft dann noch eines der Geräte?" },
    ], 2);
    return {
      intro: [{ t: "text", parts: [`${p0.text} werden im Haus angeschlossen. Jedes Gerät soll sich einzeln schalten lassen und die volle Spannung bekommen.`] }],
      steps: [schritt("Welcher Schaltplan passt dazu?", [kartenWahl(rng, [{ karte: planStill(netzBau([], [[s1, p0.g1], [s2, p0.g2]])), ok: true }, ...falsche], "Plan")],
        "Öffne in jedem Plan in Gedanken einen Schalter. Was passiert mit dem anderen Gerät?", "Richtig ist der Plan mit zwei Zweigen: In jedem liegt ein Gerät mit seinem eigenen Schalter.")],
      context: `haushalt-parallel 2 ${p0.text.slice(0, 20)} ${falsche.map((f) => f.grund.slice(5, 15)).join("|")}`,
    };
  }
  if (level === 3) {
    const folge = pick(rng, FOLGEN);
    const gleiche = rng() < 0.5;
    let intro: string, feld: Content, erkl: string, kontext: string;
    let bild: Content[] = [];
    if (gleiche) {
      const n = pick(rng, [2, 5, 10]);
      const U = 230 / n;
      intro = `${n === 2 ? "Zwei gleiche Lampen" : `${n} gleiche Lämpchen`} sind versehentlich so angeschlossen, dass der Strom nacheinander durch alle fließt. Die Steckdose hat $230$ V.`;
      // Plan nur, wenn er zur Zahl der Lampen passt
      if (n === 2) bild = [planStill(netzBau([lampe("L_1"), lampe("L_2")]))];
      feld = feldV("$U =$", U, [230, "Die Elektronen laufen nacheinander durch alle Lampen. Bleibt dann für eine alles übrig?", "volle Spannung"], [230 * n, "Mehr als die Steckdose liefert, kann nicht anliegen.", "vervielfacht"]);
      erkl = `Die Lampen sind gleich und teilen sich die Spannung:\n$U = 230\\,\\mathsf{V} : ${n} = ${mV(U)}$`;
      kontext = `gleich ${n}`;
    } else {
      const [a, anA, b] = pick(rng, HAUS_PAARE);
      const U1 = pick(rng, [60, 80, 90, 110, 140, 150]);
      intro = `${a} und ${b} hängen aus Versehen so, dass der Strom nacheinander durch beide fließt. Die Steckdose hat $230$ V, ${anA} misst man $${U1}$ V.`;
      feld = feldV("$U_2 =$", 230 - U1, [230 + U1, "Kann am zweiten Gerät mehr liegen als an der Steckdose?", "addiert"], [230, "Ein Teil der Energie je Elektron wird schon im ersten Gerät abgegeben.", "volle Spannung"], [U1, "Das ist die Spannung am ersten Gerät.", "erstes Gerät"]);
      erkl = `Maschenregel:\n$U_2 = 230\\,\\mathsf{V} - ${mV(U1)} = ${mV(230 - U1)}$`;
      kontext = `verschieden ${a} ${U1}`;
    }
    return {
      intro: [{ t: "text", parts: [intro] }, ...bild],
      steps: [
        schritt(gleiche ? "Wie groß ist die Spannung an jeder der gleichen Lampen?" : "Welche Spannung liegt am zweiten Gerät?", [feld], "Wie viel Spannung liefert die Steckdose insgesamt, und wie verteilt sie sich auf den einzigen Weg?", erkl),
        schritt("Was gilt für diese Schaltung außerdem?", [wahl(rng, folge.r, folge.f.map(([t, g]) => FALSCH(t, g)))], folge.hint, folge.r),
      ],
      context: `haushalt-parallel 3 ${kontext} ${folge.r.slice(0, 12)}`,
    };
  }
  return frage(HAUS_AUSSAGE, rng);
}

/** haushalt-sicherung: Stufe 1 Wirkung der Sicherung, Stufe 2 Gesamtstrom aus Teilströmen, Stufe 3 Überlastung beurteilen */
const SICHERUNG_WIRKUNG: Frage[] = [
  { frage: "Was macht eine Sicherung im Stromkreis?", richtig: "Sie unterbricht bei zu großem Strom.", falsch: [FALSCH("Sie macht den Strom größer.", "Eine Sicherung soll schützen. Was tut sie, wenn der Strom zu groß wird?"), FALSCH("Sie speichert die überschüssige Energie für später.", "Eine Sicherung ist kein Speicher. Was tut sie, wenn der Strom zu groß wird?")], hint: "Wovor schützt eine Sicherung die Leitungen?", erklaerung: "Wird der Strom zu groß, unterbricht die Sicherung den Stromkreis, bevor die Leitungen zu heiß werden." },
  { frage: "Warum braucht man im Haus Sicherungen?", richtig: "Zu großer Strom macht Leitungen heiß.", falsch: [FALSCH("Damit die Geräte heller leuchten.", "Eine Sicherung ändert nichts an der Helligkeit. Was kann bei zu großem Strom passieren?"), FALSCH("Damit weniger Energie übertragen wird.", "Im Normalbetrieb merkt man die Sicherung gar nicht. Was kann bei zu großem Strom passieren?")], hint: "Was passiert mit einer Leitung, durch die ein zu großer Strom fließt?", erklaerung: "Ein zu großer Strom erwärmt die Leitungen stark. Die Sicherung schaltet vorher ab und verhindert einen Brand." },
  { frage: "Was ist nach dem Auslösen einer Sicherung mit dem Stromkreis?", richtig: "Er ist unterbrochen.", falsch: [FALSCH("Er führt doppelten Strom.", "Die Sicherung soll schützen. Was tut sie mit dem Stromkreis?"), FALSCH("Er läuft normal weiter.", "Dann hätte die Sicherung nichts bewirkt. Was tut sie mit dem Stromkreis?")], hint: "Was ist die Aufgabe einer Sicherung, wenn sie auslöst?", erklaerung: "Die Sicherung trennt den Stromkreis. Alle Geräte darin sind ohne Strom." },
  { frage: "Warum darf man eine Sicherung nie mit einem Draht überbrücken?", richtig: "Dann fehlt der Schutz vor Überlastung.", falsch: [FALSCH("Der Draht leitet schlechter.", "Ein Draht leitet gut. Was passiert dann bei zu großem Strom?"), FALSCH("Dann fließt gar kein Strom mehr.", "Ein Draht leitet. Was fehlt dann bei zu großem Strom?")], hint: "Was passiert bei zu großem Strom, wenn keine Sicherung mehr da ist?", erklaerung: "Ohne Sicherung schaltet bei Überlastung niemand ab. Die Leitungen können überhitzen und brennen." },
  { frage: "Warum gibt es im Verteilerkasten mehrere Sicherungen?", richtig: "Jede schützt einen eigenen Stromkreis.", falsch: [FALSCH("Damit der Strom im Haus insgesamt größer wird.", "Sicherungen begrenzen den Strom. Was ist der Vorteil von mehreren?"), FALSCH("Damit alle zugleich auslösen.", "Gerade das soll nicht passieren. Was ist der Vorteil von mehreren?")], hint: "Was ist besser: Bei Überlastung fällt das ganze Haus aus oder nur ein Raum?", erklaerung: "Jede Sicherung schützt einen Stromkreis, etwa die Küche. Bei Überlastung fällt nur dieser aus." },
  { frage: "Eine Sicherung löst aus. Was sollte man tun, bevor man sie wieder einschaltet?", richtig: "Die Ursache suchen und beheben.", falsch: [FALSCH("Sofort wieder einschalten.", "Die Ursache ist dann noch da. Was würde passieren?"), FALSCH("Eine stärkere Sicherung einbauen.", "Dann wären die Leitungen nicht mehr geschützt. Was ist richtig?")], hint: "Was passiert, wenn die Ursache der Überlastung noch besteht?", erklaerung: "Erst die Ursache beheben, etwa ein Gerät ausstecken. Sonst löst die Sicherung gleich wieder aus." },
  { frage: "Beim Einschalten eines dritten Geräts fällt die Sicherung. Woran liegt das?", richtig: "Der Strom in der Zuleitung wird zu groß.", falsch: [FALSCH("Das dritte Gerät stiehlt den anderen die Spannung.", "Die Geräte liegen parallel. Was geschieht mit dem Strom in der Zuleitung?"), FALSCH("Die Spannung der Steckdose steigt an.", "Die Netzspannung bleibt gleich. Was addiert sich?")], hint: "Was passiert mit dem Gesamtstrom, wenn ein Gerät dazukommt?", erklaerung: "Die Ströme addieren sich. Ist die Summe größer als der Wert der Sicherung, schaltet sie ab." },
  { frage: "In einem Stromkreis ist die 16-A-Sicherung eingebaut. Was begrenzt sie?", richtig: "Den Strom in der Zuleitung.", falsch: [FALSCH("Die Spannung an den Geräten.", "Die Spannung ist 230 V und bleibt so. Was wird bei 16 A abgeschaltet?"), FALSCH("Die Anzahl der Geräte.", "Viele kleine Geräte ziehen wenig Strom. Worauf reagiert die Sicherung?")], hint: "Welche Einheit steht auf der Sicherung?", erklaerung: "Auf der Sicherung steht eine Stromstärke. Sie schaltet ab, wenn der Strom in der Zuleitung größer wird." },
  { frage: "Die Sicherung für die Küche ist für 16 A gebaut. Bei welchem Strom schaltet sie ab?", richtig: "Bei mehr als 16 A.", falsch: [FALSCH("Bei jedem Strom.", "Dann könnte man kein Gerät nutzen."), FALSCH("Nur bei weniger als 16 A.", "Ein kleiner Strom ist ungefährlich.")], hint: "Die Zahl gibt die Grenze an.", erklaerung: "Ein Strom über dem Wert der Sicherung ist zu groß, dann unterbricht sie." },
  { frage: "Welche Gefahr soll eine Sicherung vor allem verhindern?", richtig: "Dass Leitungen überhitzen.", falsch: [FALSCH("Dass Geräte zu hell leuchten.", "Leuchtet ein Gerät durch die Sicherung heller?"), FALSCH("Dass die Spannung zu klein wird.", "Schaltet die Sicherung die Spannung nach oben?")], hint: "Was bewirkt ein großer Strom in einer Leitung?", erklaerung: "Bei großem Strom werden die Leitungen heiß. Die Sicherung schaltet vorher ab." },
  { frage: "Wann ist ein Stromkreis im Haus überlastet?", richtig: "Wenn die Ströme zusammen zu groß werden.", falsch: [FALSCH("Wenn ein einziges Gerät kaputt ist.", "Ein kaputtes Gerät zieht meist keinen Strom."), FALSCH("Wenn viele Steckdosen frei bleiben.", "Freie Steckdosen führen keinen Strom.")], hint: "Die Zuleitung führt die Summe aller Ströme.", erklaerung: "Ist die Summe größer als der Wert der Sicherung, ist der Stromkreis überlastet." },
  { frage: "Zwei Geräte laufen an einem Stromkreis, die Sicherung hält. Ein drittes kommt dazu und sie löst aus. Was hilft?", richtig: "Ein Gerät an einen anderen Stromkreis stecken.", falsch: [FALSCH("Die Sicherung festkleben.", "Schützt die Sicherung dann noch?"), FALSCH("Alle Geräte an dieselbe Leiste stecken.", "Ändert eine Leiste den Stromkreis?")], hint: "Der Strom in diesem Kreis muss kleiner werden.", erklaerung: "An einem anderen Stromkreis zählt sein Strom nicht mehr zu dieser Zuleitung." },
  { frage: "Warum schützt eine Sicherung mit zu großem Wert schlecht?", richtig: "Sie lässt zu große Ströme durch.", falsch: [FALSCH("Sie löst zu früh aus.", "Ein größerer Wert heißt: Sie wartet länger."), FALSCH("Sie macht die Spannung größer.", "Ändert die Sicherung die Spannung?")], hint: "Der Wert gibt an, ab wann sie abschaltet.", erklaerung: "Bis zum Sicherungswert bleibt sie geschlossen. Die Leitung kann dann schon zu heiß werden." },
  { frage: "Eine Steckdosenleiste ist mit vielen Heizgeräten belegt. Wo wird es zuerst gefährlich?", richtig: "An der Zuleitung zur Leiste.", falsch: [FALSCH("An jedem Gerät gleich.", "Durch welches Kabel fließt die Summe aller Ströme?"), FALSCH("An den freien Steckplätzen.", "Fließt durch freie Plätze Strom?")], hint: "Wo fließt der meiste Strom?", erklaerung: "Die Zuleitung trägt die Ströme aller Geräte zusammen und wird zuerst heiß." },
  { frage: "Was macht eine Sicherung, wenn nur ein kleiner Strom fließt?", richtig: "Sie bleibt geschlossen und leitet.", falsch: [FALSCH("Sie sperrt den Strom.", "Dann könnte man das Gerät nicht nutzen."), FALSCH("Sie verstärkt den Strom.", "Kann eine Sicherung Strom erzeugen?")], hint: "Sie reagiert erst oberhalb ihres Werts.", erklaerung: "Solange der Strom klein genug ist, merkt man die Sicherung nicht." },
  { frage: "Beim Kurzschluss löst die Sicherung sehr schnell aus. Warum?", richtig: "Der Strom wird dann sehr groß.", falsch: [FALSCH("Der Strom wird dann null.", "Würde dann etwas abschalten müssen?"), FALSCH("Die Spannung wird dann sehr groß.", "Die Netzspannung bleibt. Was ändert sich bei einem Weg ohne Gerät?")], hint: "Ein Draht behindert den Strom kaum.", erklaerung: "Ohne Gerät im Weg fließt ein sehr großer Strom. Die Sicherung schaltet ab." },
  { frage: "Eine 16-A-Sicherung löst bei 17 A aus. Was passiert mit den Geräten in diesem Stromkreis?", richtig: "Alle sind ohne Strom.", falsch: [FALSCH("Nur das stärkste geht aus.", "Liegt die Sicherung nur vor einem Gerät?"), FALSCH("Sie laufen mit 16 A weiter.", "Begrenzt die Sicherung oder unterbricht sie?")], hint: "Die Sicherung sitzt in der gemeinsamen Zuleitung.", erklaerung: "Sie unterbricht die Zuleitung. Alle Zweige sind damit ohne Strom." },
  { frage: "Was sollte man nach einer ausgelösten Sicherung tun, wenn die Ursache ein kaputtes Gerät ist?", richtig: "Das Gerät ausstecken und dann einschalten.", falsch: [FALSCH("Das Gerät lassen und sofort einschalten.", "Ist die Ursache dann weg?"), FALSCH("Eine Sicherung mit größerem Wert einsetzen.", "Wäre die Leitung dann noch geschützt?")], hint: "Erst die Ursache beseitigen.", erklaerung: "Erst wenn das kaputte Gerät weg ist, hält die Sicherung wieder." },
  { frage: "Warum hat ein Herd einen eigenen Stromkreis?", richtig: "Er braucht sehr viel Strom.", falsch: [FALSCH("Er braucht weniger Spannung als andere.", "Ein Herd braucht eher mehr."), FALSCH("Er darf nie ausgehen.", "Auch er hat eine Sicherung.")], hint: "Was würde passieren, wenn er mit anderen Geräten teilte?", erklaerung: "Sein großer Strom würde zusammen mit anderen Geräten die Sicherung leicht auslösen." },
  { frage: "Ein Stromkreis führt 12 A bei einer 16-A-Sicherung. Was passiert?", richtig: "Sie bleibt eingeschaltet.", falsch: [FALSCH("Sie löst aus.", "Ist 12 A größer als 16 A?"), FALSCH("Sie verringert den Strom auf 8 A.", "Begrenzt eine Sicherung den Strom auf einen Wert?")], hint: "Vergleiche den Strom mit dem Wert.", erklaerung: "12 A sind weniger als 16 A, also gibt es keinen Grund abzuschalten." },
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

/** Alle Dreiergruppen, die eine 16-A-Sicherung noch mit etwas Luft trägt */
const LEISTEN = GERAETE_I.flatMap((a, i) => GERAETE_I.slice(i + 1).flatMap((b, j) => GERAETE_I.slice(i + j + 2).map((c) => [a, b, c]))).filter((g) => {
  const s = g.reduce((x, y) => x + y.I, 0);
  return s <= 15 && s >= 3;
});

function haushaltSicherung(level: Level, rng: Rng): Gen {
  if (level === 1) return frage(SICHERUNG_WIRKUNG, rng);
  if (level === 2) {
    const g = pick(rng, LEISTEN);
    const summe = Math.round(g.reduce((s, x) => s + x.I, 0) * 10) / 10;
    const rest = Math.round((16 - summe) * 10) / 10;
    return {
      intro: [{ t: "text", parts: [`An einer Steckdosenleiste mit $16$-A-Sicherung laufen ${g.map((x) => `${x.name} (${deutsch(x.I)} A)`).join(", ")}.`] }],
      steps: [
        schritt("Wie groß ist der Strom in der Zuleitung?", [feldA("$I =$", summe, [Math.max(...g.map((x) => x.I)), "Durch die Zuleitung fließt nicht nur der Strom des stärksten Geräts.", "nur ein Strom"], [Math.round((summe - Math.min(...g.map((x) => x.I))) * 10) / 10, "Hast du alle drei Geräte mitgezählt?", "Gerät vergessen"])], "Die Geräte liegen parallel. Was sagt die Knotenregel über die Zuleitung?", `$I = ${g.map((x) => mA(x.I)).join(" + ")} = ${mA(summe)}$`),
        schritt("Wie viel Strom darf ein weiteres Gerät höchstens noch ziehen, damit die Sicherung hält?", [feldA("$I_4 =$", rest, [16 + summe, "Der Strom aller Geräte zusammen darf höchstens so groß wie der Wert der Sicherung sein.", "addiert"], [summe, "Das ziehen die drei Geräte schon. Wie viel bleibt bis zum Wert der Sicherung?", "Summe abgeschrieben"], [16, "Ein Teil der erlaubten Stromstärke ist schon vergeben.", "Sicherungswert"])], "Wie viel Platz bleibt zwischen dem Strom jetzt und dem Wert der Sicherung?", `$I_4 = 16\\,\\mathsf{A} - ${mA(summe)} = ${mA(rest)}$`),
      ],
      context: `haushalt-sicherung 2 ${g.map((x) => x.name).join(",")}`,
    };
  }
  // Stufe 3: Überlastung beurteilen; nie Summe nahe dem Sicherungswert (dort wäre „größer oder kleiner“ keine klare Frage)
  const wuerfle = () => (rng() < 0.4 ? pick(rng, UEBERLAST) : { geraete: sample(rng, GERAETE_I, pick(rng, [2, 3])), sicherung: pick(rng, [10, 16]) });
  const klar = (f: (typeof UEBERLAST)[number]) => Math.abs(f.geraete.reduce((s, g) => s + g.I, 0) - f.sicherung) >= 0.5;
  let fall = wuerfle();
  for (let i = 0; i < 40 && !klar(fall); i++) fall = wuerfle();
  if (!klar(fall)) fall = UEBERLAST[0]!;
  const summe = Math.round(fall.geraete.reduce((s, g) => s + g.I, 0) * 10) / 10;
  const loest = summe > fall.sicherung;
  const staerkstes = Math.max(...fall.geraete.map((g) => g.I));
  return {
    intro: [{ t: "text", parts: [`An einer Steckdosenleiste mit ${fall.sicherung}-A-Sicherung laufen gleichzeitig: ${fall.geraete.map((g) => `${g.name} (${deutsch(g.I)} A)`).join(", ")}.`] }],
    steps: [
      schritt("Wie groß ist der Strom in der Zuleitung?", [feldA("$I =$", summe, [staerkstes, "Durch die Zuleitung fließt nicht nur der Strom des stärksten Geräts.", "nur ein Strom"], [Math.round((staerkstes - Math.min(...fall.geraete.map((g) => g.I))) * 10) / 10, "Am Knoten fließen die Ströme zusammen. Wird etwas abgezogen?", "Differenz"])], "Die Geräte liegen parallel. Was sagt die Knotenregel über den Strom in der Zuleitung?", `$I = ${fall.geraete.map((g) => mA(g.I)).join(" + ")} = ${mA(summe)}$`),
      schritt("Löst die Sicherung aus?", [wahl(rng, loest ? "Ja, die Sicherung löst aus." : "Nein, die Sicherung hält.", [
        FALSCH(loest ? "Nein, die Sicherung hält." : "Ja, die Sicherung löst aus.", `Vergleiche genau: Ist ${deutsch(summe)} A größer oder kleiner als ${fall.sicherung} A?`),
        FALSCH("Das hängt nur vom stärksten Gerät ab.", "Durch die Zuleitung fließt der Strom aller Geräte zusammen. Worauf reagiert die Sicherung also?"),
      ])], "Vergleiche den Strom in der Zuleitung mit dem Wert der Sicherung.", loest ? `${deutsch(summe)} A sind mehr als ${fall.sicherung} A: Die Sicherung löst aus. An diesem Stromkreis laufen zu viele Geräte auf einmal.` : `${deutsch(summe)} A sind weniger als ${fall.sicherung} A: Die Sicherung hält.`),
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