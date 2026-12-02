// Physik 7, Abschnitt 1.6: joule-groessenordnung (Größenordnungen zuordnen und sortieren) und joule-schaetzen (Energiemengen schätzen).
// Die Werte stehen in phy7-joule-kit.ts (ENERGIEWERTE, gerundete Richtgrößen). Kein kWh.
import type { BlockDef, Content, GroesseGap, Rng } from "../types";
import { step } from "../physik/formatkit";
import { schaetzen } from "../physik/rechenformate";
import { choiceOf, type Opt } from "./util-energie";
import { aufgabe, block, koerbe, pick, sample, shuffled, type Gen, type KorbKarte } from "./phy5-kit";
import { energieBild, mitKarten } from "./phy7-joule-bild";
import { einheitTex } from "../physik/formelLatex";
import { BEREICH_NAMEN, bereichVon, bestEinheit, energieleiter, ENERGIEWERTE, etwa, jMath, jText, zahlMath, zahlText, type Energiewert } from "./phy7-joule-kit";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Denkanstoß ohne Zahl: drei bekannte Vergleichsmengen (J, kJ, MJ), nie die gefragte Sache selbst */
function ankerFrage(e: Energiewert): string {
  const je = [["apfel-heben", "beim Hochheben eines Apfels"], ["mehl-heben", "beim Hochheben eines Päckchens Mehl"]], mitte = [["handy", "in einem Handy-Akku"], ["mignon", "in einer Batterie"]], gross = [["schoko", "in einer Tafel Schokolade"], ["tagesbedarf", "im Tagesbedarf eines Kindes"]];
  const w = (l: string[][]) => (l.find(([id]) => id !== e.id) ?? l[0]!)[1];
  return `Ist es eher so wenig wie ${w(je)} (J), so viel wie ${w(mitte)} (kJ) oder so viel wie ${w(gross)} (MJ)?`;
}

/** Eintrag je Bereich für die Leiter, nie einer der gefragten */
function leiterOhne(rng: Rng, gefragt: Energiewert[], abstand = 1): ReturnType<typeof energieleiter> {
  const bekannt = ["apfel-heben", "mignon", "handy", "schoko", "tagesbedarf", "mehl-heben", "streichholz", "benzin", "stufe"];
  const fern = (e: Energiewert) => gefragt.every((g) => Math.max(e.wert, g.wert) / Math.min(e.wert, g.wert) >= abstand);
  const frei = ENERGIEWERTE.filter((e) => bekannt.includes(e.id) && !gefragt.includes(e) && fern(e));
  const je = [0, 1, 2].map((b) => { const l = frei.filter((e) => bereichVon(e.wert) === b); return l.length ? pick(rng, l) : null; });
  return energieleiter(je);
}

// ---------------------------------------------------------------------------
// joule-groessenordnung

/** Stufe 1: zwei Vorgänge, welcher hat mehr Energie (mindestens Faktor 30 Unterschied) */
function paarGroesser(rng: Rng): Gen {
  for (let i = 0; i < 60; i++) {
    const [a, b] = sample(rng, ENERGIEWERTE, 2) as [Energiewert, Energiewert];
    if (Math.max(a.wert, b.wert) / Math.min(a.wert, b.wert) < 30) continue;
    const mehr = rng() < 0.7;
    const gross = a.wert > b.wert ? a : b, klein = a.wert > b.wert ? b : a;
    const ziel = mehr ? gross : klein, anderes = mehr ? klein : gross;
    const opts: Opt[] = [
      { label: cap(ziel.name), ok: true },
      { label: cap(anderes.name), ok: false, wrong: { tag: mehr ? "kleinere Menge gewählt" : "größere Menge gewählt", code: "joule.groesser-vertauscht", message: `${anderes.was} ${ankerFrage(anderes)}` } },
    ];
    const karten = mitKarten(choiceOf(rng, opts), { [cap(ziel.name)]: energieBild(ziel.id), [cap(anderes.name)]: energieBild(anderes.id) });
    const s = step(mehr ? "Bei welcher Sache ist die Energiemenge größer?" : "Bei welcher Sache ist die Energiemenge kleiner?", [karten],
      "Denke an Dinge, die du kennst: Wie viel Energie braucht ein Handy, wie viel steckt in einer Tafel Schokolade, wie viel brauchst du fürs Treppensteigen?",
      `${etwa(ziel)} ${etwa(anderes)}`);
    return aufgabe(null, [s], `groessenordnung 1 ${a.id}-${b.id}`);
  }
  throw new Error("joule-groessenordnung: kein Paar gefunden");
}

/** Stufe 2: Bereiche J, kJ, MJ zuordnen (Sortierkörbe), die Leiter steht im Tipp */
function bereicheZuordnen(rng: Rng): Gen {
  // Werte genau an der Grenze (1000 J = 1 kJ) bleiben draußen: Sie ließen sich auch dem Bereich Joule zuordnen
  const sicher = ENERGIEWERTE.filter((e) => e.wert !== 1000);
  const vorrat: KorbKarte[] = sicher.map((e) => ({ text: cap(e.name), korb: bereichVon(e.wert) }));
  const fehler: Record<string, string> = {};
  for (const e of sicher) fehler[cap(e.name)] = `${e.was} ${ankerFrage(e)}`;
  const node = koerbe(rng, [...BEREICH_NAMEN], vorrat, 6, fehler);
  const gefragt = node.left.map((t) => sicher.find((e) => cap(e.name) === t)!).filter(Boolean);
  const s = step("Sortiere: In welchem Bereich liegt die Energiemenge?", [node],
    "Vergleiche mit Dingen, die du kennst: Ist die Sache eher klein, mittel oder sehr groß? Beim zweiten Tipp siehst du eine Treppe mit Beispielen.",
    gefragt.map((e) => `${cap(e.name)}: etwa ${jText(e.wert)}`).join(". ") + ".",
    { hintShow: [leiterOhne(rng, gefragt)] });
  return aufgabe(null, [s], "groessenordnung 2");
}

/** Stufe 3: fünf Mengen sortieren, benachbarte unterscheiden sich mindestens um den Faktor 3 */
function mengenSortieren(rng: Rng): Gen {
  for (let i = 0; i < 100; i++) {
    const auswahl = sample(rng, ENERGIEWERTE, 5).sort((a, b) => a.wert - b.wert);
    if (auswahl.some((e, k) => k > 0 && e.wert / auswahl[k - 1]!.wert < 3)) continue;
    const aufsteigend = rng() < 0.55;
    const reihe = aufsteigend ? auswahl : [...auswahl].reverse();
    const items = shuffled(rng, reihe.map((e) => cap(e.name)));
    const answer = reihe.map((e) => items.indexOf(cap(e.name)));
    const umgekehrt = [...answer].reverse();
    const bilder = Object.fromEntries(auswahl.map((e) => [cap(e.name), energieBild(e.id)]));
    const node: Content = {
      t: "sort", items, answer, direction: aufsteigend ? "von wenig zu viel Energie" : "von viel zu wenig Energie",
      mistakes: [{ order: umgekehrt, message: aufsteigend ? "Das ist genau die umgekehrte Reihenfolge: So steht das Größte vorn." : "Das ist genau die umgekehrte Reihenfolge: So steht das Kleinste vorn.", tag: "Reihenfolge umgekehrt", code: "joule.sortieren-umgekehrt" }],
    };
    const s = step(aufsteigend ? "Sortiere nach der Energiemenge: vorn die kleinste, hinten die größte." : "Sortiere nach der Energiemenge: vorn die größte, hinten die kleinste.", [mitKarten(node as Extract<Content, { t: "sort" }>, bilder)],
      "Die Mengen unterscheiden sich um Zehnerpotenzen. Suche zuerst die kleinste und die größte Sache und lege die anderen dazwischen.",
      reihe.map((e) => `${cap(e.name)}: etwa ${jText(e.wert)}`).join(". ") + ".");
    return aufgabe(null, [s], "groessenordnung 3");
  }
  throw new Error("joule-groessenordnung: keine Auswahl gefunden");
}

export const jouleGroessenordnung: BlockDef = block("joule-groessenordnung", (level, rng) => (level === 1 ? paarGroesser(rng) : level === 2 ? bereicheZuordnen(rng) : mengenSortieren(rng)));

// ---------------------------------------------------------------------------
// joule-schaetzen

/** Stufe 1: drei Energiemengen, die sich um den Faktor 100 unterscheiden */
function schaetzenAuswahl(rng: Rng): Gen {
  const e = pick(rng, ENERGIEWERTE);
  const faktoren = [0.0001, 0.01, 100, 10000].filter((f) => e.wert * f >= 0.1 && e.wert * f <= 1e9);
  const falsch = sample(rng, faktoren, 2);
  const opts: Opt[] = [
    { label: jMath(e.wert), ok: true },
    ...falsch.map((f): Opt => ({ label: jMath(e.wert * f), ok: false, wrong: { tag: f > 1 ? "viel zu groß geschätzt" : "viel zu klein geschätzt", code: f > 1 ? "joule.schaetzen-zu-gross" : "joule.schaetzen-zu-klein", message: `${f > 1 ? "Das ist viel zu viel" : "Das ist viel zu wenig"}: ${jMath(e.wert * f)} wären ${f > 1 ? `${zahlText(f)}-mal so viel wie die richtige Menge.` : `nur ein ${f === 0.01 ? "Hundertstel" : "Zehntausendstel"} der richtigen Menge.`} ${e.was}` } })),
  ];
  const s = step(`Schätze die Energiemenge: ${e.name}. Welche Angabe passt am besten?`, [{ ...energieBild(e.id), keyAs: [] }, choiceOf(rng, opts)],
    "Vergleiche mit Dingen, die du kennst. Beim zweiten Tipp siehst du eine Treppe mit Beispielen.",
    `${etwa(e)} ${e.was}`, { hintShow: [leiterOhne(rng, [e], 5)] });
  return aufgabe(null, [s], `schaetzen 1 ${e.id}`);
}

/** Stufe 2: Zahlfeld, Faktor 10 Toleranz, zwei Vergleichswerte als Hilfe */
function schaetzenZahl(rng: Rng): Gen {
  const e = pick(rng, ENERGIEWERTE);
  const b = bestEinheit(e.wert);
  const alleBezug = ENERGIEWERTE.filter((x) => x.id !== e.id && ["apfel-heben", "mignon", "handy", "schoko", "tagesbedarf", "mehl-heben", "benzin"].includes(x.id));
  // Vergleichswerte nah an der gesuchten Menge (aber mindestens Faktor 2 entfernt), damit sie beim Schätzen helfen
  const abstand = (x: Energiewert) => Math.abs(Math.log10(x.wert / e.wert));
  const fernBezug = alleBezug.filter((x) => abstand(x) >= Math.log10(2)).sort((x, y) => abstand(x) - abstand(y)).slice(0, 3);
  const bezugKandidaten = fernBezug.length >= 2 ? fernBezug : alleBezug;
  const bezug = sample(rng, bezugKandidaten, 2).map((x) => { const bx = bestEinheit(x.wert); return { name: cap(x.name), wert: bx.zahl, einheit: bx.einheit }; });
  const a = schaetzen({ stufe: 2, frage: `Schätze die Energiemenge: ${e.name}.`, wert: b.zahl, einheit: b.einheit, faktor: 10, bezug, vergleich: `${etwa(e)} ${e.was}` }, rng);
  const steps = a.steps.map((st, i) => (i === 0 ? { ...st, content: [{ ...energieBild(e.id), keyAs: [] }, ...st.content] } : st));
  return { intro: a.intro, steps, context: `schaetzen 2 ${e.id}` };
}

interface Familie {
  id: string;
  /** Satz mit der bekannten Menge; %W = Wert */
  basis: (w: string) => string;
  wert: number;
  ziele: { frage: string; f: number; satz: string }[];
}
const mal = (frage: string, f: number, satz: string) => ({ frage, f, satz });
const FAMILIEN: Familie[] = [
  { id: "apfel", basis: (w) => `Einen Apfel (100 g) 1 m hochzuheben braucht etwa ${w}.`, wert: 1, ziele: [
    mal("Wie viel Energie braucht es, denselben Apfel 3 m hochzuheben?", 3, "3 m ist dreimal so hoch"),
    mal("Wie viel Energie brauchst du für 5 solche Äpfel, die du 1 m hochhebst?", 5, "5 Äpfel sind fünfmal so viel"),
    mal("Wie viel Energie braucht es, einen Apfel nur 50 cm hochzuheben?", 0.5, "50 cm ist die halbe Höhe"),
    mal("Wie viel Energie braucht ein Korb mit 10 solchen Äpfeln, 1 m hochgehoben?", 10, "10 Äpfel sind zehnmal so viel"),
    mal("Wie viel Energie braucht es, denselben Apfel 2 m hochzuheben?", 2, "2 m ist doppelt so hoch"),
    mal("Wie viel Energie brauchst du für 4 solche Äpfel, die du 1 m hochhebst?", 4, "4 Äpfel sind viermal so viel"),
  ] },
  { id: "handy", basis: (w) => `In einem Handy-Akku sind etwa ${w} gespeichert.`, wert: 40000, ziele: [
    mal("Wie viel Energie ist in zwei gleichen Handy-Akkus gespeichert?", 2, "Zwei Akkus sind doppelt so viel"),
    mal("Wie viel Energie steckt in einem Handy-Akku, der nur noch zu einem Viertel geladen ist?", 0.25, "Ein Viertel ist der vierte Teil"),
    mal("Wie viel Energie ist in fünf gleichen Handy-Akkus gespeichert?", 5, "Fünf Akkus sind fünfmal so viel"),
    mal("Wie viel Energie steckt in einem Handy-Akku, der zur Hälfte geladen ist?", 0.5, "Die Hälfte ist der halbe Wert"),
    mal("Wie viel Energie ist in drei gleichen Handy-Akkus gespeichert?", 3, "Drei Akkus sind dreimal so viel"),
  ] },
  { id: "schoko", basis: (w) => `In einer Tafel Schokolade (100 g) stecken etwa ${w}.`, wert: 2200000, ziele: [
    mal("Wie viel Energie steckt in einer halben Tafel?", 0.5, "Eine halbe Tafel ist die Hälfte"),
    mal("Wie viel Energie steckt in drei Tafeln?", 3, "Drei Tafeln sind dreimal so viel"),
    mal("Wie viel Energie steckt in einem Zehntel der Tafel (ein Stück)?", 0.1, "Ein Zehntel ist der zehnte Teil"),
    mal("Wie viel Energie steckt in einer Tafel mit nur 50 g?", 0.5, "50 g ist die Hälfte von 100 g"),
    mal("Wie viel Energie steckt in einer Packung mit 5 solchen Tafeln?", 5, "Fünf Tafeln sind fünfmal so viel"),
  ] },
  { id: "tag", basis: (w) => `Ein Kind braucht an einem Tag etwa ${w} aus der Nahrung.`, wert: 9000000, ziele: [
    mal("Wie viel Energie braucht das Kind an zwei Tagen?", 2, "Zwei Tage sind doppelt so lang"),
    mal("Wie viel Energie braucht das Kind in einem halben Tag?", 0.5, "Ein halber Tag ist die Hälfte"),
    mal("Wie viel Energie braucht das Kind in einer Woche (7 Tage)?", 7, "Eine Woche hat sieben Tage"),
    mal("Wie viel Energie braucht das Kind an drei Tagen?", 3, "Drei Tage sind dreimal so lang"),
  ] },
  { id: "benzin", basis: (w) => `Ein Liter Benzin liefert beim Verbrennen etwa ${w}.`, wert: 32000000, ziele: [
    mal("Wie viel Energie liefern 5 Liter Benzin?", 5, "Fünf Liter sind fünfmal so viel"),
    mal("Wie viel Energie liefert ein halber Liter?", 0.5, "Ein halber Liter ist die Hälfte"),
    mal("Wie viel Energie liefern 10 Liter?", 10, "Zehn Liter sind zehnmal so viel"),
    mal("Wie viel Energie liefern 2 Liter?", 2, "Zwei Liter sind doppelt so viel"),
  ] },
  { id: "mignon", basis: (w) => `In einer Batterie (Typ Mignon) sind etwa ${w} gespeichert.`, wert: 10000, ziele: [
    mal("Wie viel Energie ist in vier gleichen Batterien gespeichert?", 4, "Vier Batterien sind viermal so viel"),
    mal("Wie viel Energie steckt in einer Batterie, die noch halb voll ist?", 0.5, "Halb voll ist die Hälfte"),
    mal("Wie viel Energie ist in zehn gleichen Batterien gespeichert?", 10, "Zehn Batterien sind zehnmal so viel"),
    mal("Wie viel Energie ist in zwei gleichen Batterien gespeichert?", 2, "Zwei Batterien sind doppelt so viel"),
  ] },
  { id: "stufe", basis: (w) => `Eine Treppenstufe hinaufzusteigen bringt deinem Körper etwa ${w} Höhenenergie.`, wert: 100, ziele: [
    mal("Wie viel Höhenenergie bekommt dein Körper beim Steigen von 10 gleich hohen Stufen?", 10, "Zehn Stufen sind zehnmal so viel"),
    mal("Wie viel Höhenenergie bekommt dein Körper beim Steigen von 30 gleich hohen Stufen?", 30, "30 Stufen sind 30-mal so viel"),
    mal("Wie viel Höhenenergie bekommt dein Körper beim Steigen von 5 gleich hohen Stufen?", 5, "Fünf Stufen sind fünfmal so viel"),
    mal("Wie viel Höhenenergie bekommt dein Körper beim Steigen von 20 gleich hohen Stufen?", 20, "20 Stufen sind 20-mal so viel"),
  ] },
  { id: "zucker", basis: (w) => `Ein Stück Würfelzucker enthält etwa ${w} chemische Energie.`, wert: 70000, ziele: [
    mal("Wie viel chemische Energie enthalten zwei Stücke?", 2, "Zwei Stücke sind doppelt so viel"),
    mal("Wie viel chemische Energie enthalten zehn Stücke?", 10, "Zehn Stücke sind zehnmal so viel"),
    mal("Wie viel chemische Energie enthält ein halbes Stück?", 0.5, "Ein halbes Stück ist die Hälfte"),
    mal("Wie viel chemische Energie enthalten drei Stücke?", 3, "Drei Stücke sind dreimal so viel"),
  ] },
  { id: "tee", basis: (w) => `Eine Tasse Tee (200 ml) zu erwärmen braucht etwa ${w}.`, wert: 70000, ziele: [
    mal("Wie viel Energie braucht man, um zwei gleiche Tassen zu erwärmen?", 2, "Zwei Tassen sind doppelt so viel"),
    mal("Wie viel Energie braucht man, um eine Kanne mit 1 Liter (5 Tassen) zu erwärmen?", 5, "Ein Liter sind fünf Tassen"),
    mal("Wie viel Energie braucht man, um eine halbe Tasse zu erwärmen?", 0.5, "Eine halbe Tasse ist die Hälfte"),
  ] },
  { id: "laptop", basis: (w) => `In einem Laptop-Akku sind etwa ${w} gespeichert.`, wert: 200000, ziele: [
    mal("Wie viel Energie ist in zwei gleichen Laptop-Akkus gespeichert?", 2, "Zwei Akkus sind doppelt so viel"),
    mal("Wie viel Energie steckt in einem Laptop-Akku, der zur Hälfte geladen ist?", 0.5, "Halb geladen ist die Hälfte"),
    mal("Wie viel Energie ist in fünf gleichen Laptop-Akkus gespeichert?", 5, "Fünf Akkus sind fünfmal so viel"),
    mal("Wie viel Energie ist in zehn gleichen Laptop-Akkus gespeichert?", 10, "Zehn Akkus sind zehnmal so viel"),
  ] },
  { id: "broetchen", basis: (w) => `In einem Brötchen (60 g) steckt etwa ${w} chemische Energie.`, wert: 660000, ziele: [
    mal("Wie viel chemische Energie steckt in zwei Brötchen?", 2, "Zwei Brötchen sind doppelt so viel"),
    mal("Wie viel chemische Energie steckt in einem halben Brötchen?", 0.5, "Ein halbes Brötchen ist die Hälfte"),
    mal("Wie viel chemische Energie steckt in drei Brötchen?", 3, "Drei Brötchen sind dreimal so viel"),
    mal("Wie viel chemische Energie steckt in zehn Brötchen?", 10, "Zehn Brötchen sind zehnmal so viel"),
  ] },
  { id: "pizza", basis: (w) => `In einer ganzen Pizza (350 g) stecken etwa ${w} chemische Energie.`, wert: 3500000, ziele: [
    mal("Wie viel chemische Energie steckt in zwei ganzen Pizzen?", 2, "Zwei Pizzen sind doppelt so viel"),
    mal("Wie viel chemische Energie steckt in einer halben Pizza?", 0.5, "Eine halbe Pizza ist die Hälfte"),
    mal("Wie viel chemische Energie steckt in einem Viertel der Pizza?", 0.25, "Ein Viertel ist der vierte Teil"),
    mal("Wie viel chemische Energie steckt in vier ganzen Pizzen?", 4, "Vier Pizzen sind viermal so viel"),
  ] },
  { id: "mehl", basis: (w) => `Ein Päckchen Mehl (1 kg) 1 m hochzuheben braucht etwa ${w}.`, wert: 10, ziele: [
    mal("Wie viel Energie braucht es, dasselbe Päckchen 2 m hochzuheben?", 2, "2 m ist doppelt so hoch"),
    mal("Wie viel Energie braucht es, 3 solche Päckchen 1 m hochzuheben?", 3, "Drei Päckchen sind dreimal so viel"),
    mal("Wie viel Energie braucht es, 5 solche Päckchen 1 m hochzuheben?", 5, "Fünf Päckchen sind fünfmal so viel"),
    mal("Wie viel Energie braucht es, ein halbes Päckchen (500 g) 1 m hochzuheben?", 0.5, "500 g sind die Hälfte von 1 kg"),
  ] },
  { id: "holz", basis: (w) => `Ein Kilogramm Holz liefert beim Verbrennen etwa ${w}.`, wert: 15000000, ziele: [
    mal("Wie viel Energie liefern 2 kg Holz?", 2, "Zwei Kilogramm sind doppelt so viel"),
    mal("Wie viel Energie liefert ein halbes Kilogramm Holz?", 0.5, "Ein halbes Kilogramm ist die Hälfte"),
    mal("Wie viel Energie liefern 10 kg Holz?", 10, "Zehn Kilogramm sind zehnmal so viel"),
  ] },
  { id: "ebike", basis: (w) => `In einem E-Bike-Akku sind etwa ${w} gespeichert.`, wert: 2000000, ziele: [
    mal("Wie viel Energie ist in zwei gleichen E-Bike-Akkus gespeichert?", 2, "Zwei Akkus sind doppelt so viel"),
    mal("Wie viel Energie ist in einem E-Bike-Akku gespeichert, der zur Hälfte geladen ist?", 0.5, "Halb geladen ist die Hälfte"),
    mal("Wie viel Energie ist in einem E-Bike-Akku gespeichert, der zu einem Viertel geladen ist?", 0.25, "Ein Viertel ist der vierte Teil"),
  ] },
];

/** Stufe 3: aus einer bekannten Menge die gesuchte berechnen („doppelt so viel wie …“) */
function schaetzenVergleich(rng: Rng): Gen {
  const fam = pick(rng, FAMILIEN);
  const ziel = pick(rng, fam.ziele);
  const antwort = Number((fam.wert * ziel.f).toPrecision(10));
  const b = bestEinheit(antwort);
  const je = antwort / b.zahl; // Joule je Einheit der Lösung
  const basis = bestEinheit(fam.wert);
  const inEinheit = (x: number) => Number((x / je).toPrecision(10));
  // Fehlerwerte in der Einheit der Lösung
  const bekannt = inEinheit(fam.wert);
  const gap: GroesseGap = {
    gap: "groesse", answer: b.zahl, unit: b.einheit, unitMode: "any", label: "Energie ≈", units: ["J", "kJ", "MJ"],
    fehler: [
      { value: bekannt, message: "Das ist die bekannte Menge aus dem ersten Satz. Gesucht ist die Menge für die neue Situation.", tag: "Vergleichswert abgeschrieben" },
      { value: Number((bekannt / ziel.f).toPrecision(10)), message: ziel.f > 1 ? "Du hast durch den Faktor geteilt. Die Menge wird aber größer, also musst du mit dem Faktor malnehmen." : "Du hast durch den Faktor geteilt, dadurch wird die Menge größer. Sie soll aber kleiner werden: Multipliziere mit dem Faktor.", tag: "geteilt statt multipliziert" },
      { value: Number((bekannt + ziel.f).toPrecision(10)), message: "Du hast den Faktor addiert. Die Menge ändert sich mit dem Faktor, nicht um den Faktor.", tag: "addiert statt multipliziert" },
    ].filter((f, i, alle) => f.value !== b.zahl && f.value > 0 && alle.findIndex((g) => g.value === f.value) === i),
  };
  const bildId: Record<string, string> = { apfel: "apfel-heben", handy: "handy", schoko: "schoko", tag: "tagesbedarf", benzin: "benzin", mignon: "mignon", stufe: "stufe", zucker: "zucker", tee: "tee", ebike: "ebike", laptop: "laptop", broetchen: "broetchen", pizza: "pizza", mehl: "mehl-heben", holz: "holz" };
  const jeBasis = basis.einheit === "MJ" ? 1e6 : basis.einheit === "kJ" ? 1e3 : 1;
  const rechnung = `$${zahlMath(basis.zahl)}\\,${einheitTex(basis.einheit)}\\cdot ${zahlMath(ziel.f)}=${zahlMath(Number((antwort / jeBasis).toPrecision(10)))}\\,${einheitTex(basis.einheit)}$`;
  const s = step(`${ziel.frage}`, [{ ...energieBild(bildId[fam.id]!), keyAs: [] }, { t: "groesse", draw: gap }],
    "Vergleiche die neue Situation mit der bekannten: Wie viel mal so viel (oder welcher Bruchteil) ist es? Multipliziere die bekannte Menge mit diesem Faktor.",
    `${ziel.satz}:\n${rechnung}${basis.einheit !== b.einheit ? `\nDas sind ${jMath(antwort)}.` : ""}`);
  return aufgabe(fam.basis(jMath(fam.wert)), [s], `schaetzen 3 ${fam.id}`);
}

export const jouleSchaetzen: BlockDef = block("joule-schaetzen", (level, rng) => (level === 1 ? schaetzenAuswahl(rng) : level === 2 ? schaetzenZahl(rng) : schaetzenVergleich(rng)));
