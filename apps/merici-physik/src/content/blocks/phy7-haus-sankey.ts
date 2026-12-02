// Physik 7, Abschnitt 1.8, Übungen haus-sankey-lesen „Energieflussbild des Hauses lesen“ (Format sankey) und haus-verteilung-schaetzen
// „Verteilung des Energiebedarfs einschätzen“ (Streifendiagramm einstellen, Reihenfolge, Vergleich).
import type { BlockDef, Content, Level, Rng, Step } from "../types";
import {
  BAND_HAUS, FAMILIEN, aufgabe, block, hausAnteileVielfalt, karten, pick, sample, sankeyHaus, sankeyHausBild, sankeyHausGap, shuffled, step, text, wahlC, wertMit,
  type FalschC, type Gen, type HausAnteile, type HausOpt,
} from "./phy7-haus-kit";

const LEGENDE = "Je breiter ein Band ist, desto mehr Energie fließt hindurch. Gestrichelte Bänder gehen an die Umgebung. Heizung, Warmwasser und Strom für Geräte sind die Energie, die im Haus genutzt wird.";
const TAGE = [200, 300, 400];

const wert = (a: HausAnteile, i: number): number => [a.heizung, a.warm, a.strom, a.verlust][i]!;

// ---------------------------------------------------------------------------
// haus-sankey-lesen, Stufe 1: ein Band antippen

function lesen1(rng: Rng): Gen {
  const a = hausAnteileVielfalt(rng);
  const familie = pick(rng, FAMILIEN);
  const ziel = pick(rng, ["breitestes", "schmalstes", "umgebung"] as const);
  const werte = [a.heizung, a.warm, a.strom, a.verlust];
  const breit = werte.indexOf(Math.max(...werte)), schmal = werte.indexOf(Math.min(...werte));
  const anweisung = ziel === "breitestes" ? "Tippe das breiteste Band an." : ziel === "schmalstes" ? "Tippe das schmalste Band an." : "Tippe das Band an, das an die Umgebung geht.";
  const erklaerung = ziel === "breitestes" ? `Das breiteste Band ist „${BAND_HAUS[breit]}“. Hier fließt am meisten Energie.`
    : ziel === "schmalstes" ? `Das schmalste Band ist „${BAND_HAUS[schmal]}“. Hier fließt am wenigsten Energie.`
      : "Gestrichelt ist das Band, das an die Umgebung geht: Mit dem Abgas geht thermische Energie ungenutzt durch den Schornstein nach außen.";
  return aufgabe(
    `Das Energieflussbild zeigt, wohin die Energie im Haus der Familie ${familie} an einem Wintertag fließt. ${LEGENDE}`,
    [step(anweisung, [sankeyHausGap(a, { modus: "waehlen", ziel }, { titel: `Haus der Familie ${familie}` })],
      ziel === "umgebung" ? "Gestrichelte Bänder führen zur Umgebung. Lies die Beschriftung an den Bändern." : "Vergleiche die Breiten der Bänder, nicht ihre Reihenfolge im Bild.", erklaerung)],
    `sankey-lesen 1 ${ziel} ${werte.join("-")}`,
  );
}

// ---------------------------------------------------------------------------
// Stufe 2: Zahl am Band ergänzen, dann aus dem Bild lesen und vergleichen

interface ZahlAntwort { answer: number; unit: string; mistakes: { value: number; message: string; code: string; tag: string }[] }
interface Frage { frage: string; richtig: string; falsche: FalschC[]; erklaerung: string; tipp: string; zahl?: ZahlAntwort }

function leseFrage(a: HausAnteile, o: HausOpt, rng: Rng): Frage {
  const einheit = o.einheit ?? "MJ";
  const f = einheit === "MJ" ? (o.tag ?? 300) / 100 : 1;
  const mal = (n: number) => wertMit(Math.round(n * f * 10) / 10, einheit);
  const ges = 100;
  const nutz = ges - a.verlust;
  // Verhältnis zweier Bänder, wenn eines ein Vielfaches des anderen ist
  const paare: [number, number][] = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j && wert(a, i) % wert(a, j) === 0 && wert(a, i) / wert(a, j) >= 2 && wert(a, i) / wert(a, j) <= 5) paare.push([i, j]);
  const arten = ["umgebung", "nutzen", ...(paare.length ? ["verhaeltnis"] : [])];
  const art = pick(rng, arten);
  if (art === "verhaeltnis") {
    const [i, j] = pick(rng, paare);
    const r = wert(a, i) / wert(a, j);
    const falsche = [2, 3, 4, 5].filter((k) => k !== r).slice(0, 3).map((k): FalschC => ({
      text: `${k}-mal so breit`, grund: "Teile den Wert des breiteren Bandes durch den Wert des schmaleren Bandes. Wie oft passt das schmale Band hinein?", code: "haus.verhaeltnis", tag: "falsches Verhältnis",
    }));
    return { frage: `Wie breit ist das Band „${BAND_HAUS[i]}“ im Vergleich zum Band „${BAND_HAUS[j]}“?`, richtig: `${r}-mal so breit`, falsche, erklaerung: `${mal(wert(a, i))} geteilt durch ${mal(wert(a, j))} ergibt ${r}. Das Band „${BAND_HAUS[i]}“ ist ${r}-mal so breit.`, tipp: "Lies die beiden Zahlen an den Bändern ab. Wie oft passt der kleinere Wert in den größeren?" };
  }
  if (art === "umgebung") {
    const r = mal(a.verlust);
    const zahl = (n: number) => Math.round(n * f * 10) / 10;
    const mistakes = [
      { value: zahl(ges), message: "Das ist die Energie am Eingang, also alles, was ins Haus fließt. An die Umgebung geht nur das gestrichelte Band.", code: "haus.eingang-statt-band", tag: "Eingang gelesen" },
      { value: zahl(nutz), message: "Das ist die Energie, die im Haus genutzt wird (Heizung, Warmwasser und Strom zusammen). Gesucht ist das Band an die Umgebung.", code: "haus.nutzen-statt-umgebung", tag: "Nutzen gelesen" },
      { value: zahl(a.heizung), message: "Das ist das Band für die Heizung. Ist es gestrichelt?", code: "haus.band-verwechselt", tag: "anderes Band gelesen" },
    ].filter((m) => m.value !== zahl(a.verlust));
    return { frage: "Wie viel Energie geht mit dem Abgas durch den Schornstein an die Umgebung? Schreibe die Zahl auf.", richtig: r, falsche: [], erklaerung: `Das gestrichelte Band „${BAND_HAUS[3]}“ trägt ${r}.`, tipp: "Suche das gestrichelte Band. Es zeigt, was an die Umgebung geht. Die Zahl steht am Band.", zahl: { answer: zahl(a.verlust), unit: einheit, mistakes } };
  }
  const r = mal(nutz);
  const falsche: FalschC[] = [
    { text: mal(a.verlust), grund: "Das ist die Energie, die nach außen geht, nicht die genutzte Energie.", code: "haus.umgebung-statt-nutzen", tag: "Umgebung gelesen" },
    { text: mal(ges), grund: "Das ist die Energie am Eingang. Ein Teil davon geht an die Umgebung und wird nicht genutzt.", code: "haus.eingang-statt-band", tag: "Eingang gelesen" },
    { text: mal(a.heizung), grund: "Das ist nur das Band für die Heizung. Warmwasser und Strom für Geräte werden auch genutzt.", code: "haus.nur-ein-band", tag: "nur ein Band" },
  ].filter((x) => x.text !== r);
  return { frage: "Wie viel Energie wird im Haus genutzt, also für Heizung, Warmwasser und Strom für Geräte zusammen?", richtig: r, falsche, erklaerung: `${mal(a.heizung)} + ${mal(a.warm)} + ${mal(a.strom)} ergibt ${r}. Das ist der Eingang ohne das gestrichelte Band.`, tipp: "Genutzt werden drei Bänder. Eines davon ist gestrichelt und gehört nicht dazu. Zähle die anderen zusammen." };
}

function lesen2(rng: Rng): Gen {
  const a = hausAnteileVielfalt(rng);
  const einheit = pick(rng, ["MJ", "%"] as const);
  const o: HausOpt = { einheit, tag: pick(rng, TAGE), titel: einheit === "MJ" ? "Energie für das Haus an einem Wintertag" : "Energie für das Haus (100 % am Eingang)" };
  const v = Math.floor(rng() * 4);
  const f = einheit === "MJ" ? o.tag! / 100 : 1;
  const gesucht = Math.round(wert(a, v) * f * 10) / 10;
  const gesamt = einheit === "MJ" ? o.tag! : 100;
  const frage = leseFrage(a, o, rng);
  const s1: Step = step("Schreibe die fehlende Zahl an das Band ohne Wert.",
    [text(`Alle Bänder zusammen ergeben genau so viel Energie wie am Eingang: ${wertMit(gesamt, einheit)}.`), sankeyHausGap(a, { modus: "zahl" }, { ...o, verdeckt: v })],
    "Zähle die Zahlen der anderen Bänder zusammen. Wie viel fehlt bis zum Eingang?",
    `Die anderen Bänder ergeben ${wertMit(gesamt - gesucht, einheit)}. Bis ${wertMit(gesamt, einheit)} fehlen ${wertMit(gesucht, einheit)}.`);
  const eingabe: Content = frage.zahl
    ? { t: "text", parts: ["Energie an die Umgebung: ", { gap: "number", answer: frage.zahl.answer, unit: frage.zahl.unit, mistakes: frage.zahl.mistakes }] }
    : wahlC(rng, frage.richtig, sample(rng, frage.falsche, 3));
  const s2: Step = step(frage.frage, [sankeyHaus(a, o), eingabe],
    frage.tipp, frage.erklaerung);
  return aufgabe(`Ein Haus bekommt Energie. Das Energieflussbild zeigt, wohin sie fließt. ${LEGENDE}`, [s1, s2], `sankey-lesen 2 ${einheit} ${o.tag} ${v} ${[a.heizung, a.warm, a.strom, a.verlust].join("-")} ${frage.frage}`);
}

// ---------------------------------------------------------------------------
// Stufe 3: Maßnahme (Dämmung) und ihre Wirkung im Bild vorhersagen

const MASSNAHMEN = [
  { satz: "Das Dach wird gedämmt", teil: "das Dach" },
  { satz: "Die Außenwände werden gedämmt", teil: "die Außenwände" },
  { satz: "Alte Fenster werden durch neue mit Dreifachverglasung ersetzt", teil: "die Fenster" },
  { satz: "Die Kellerdecke wird gedämmt", teil: "die Kellerdecke" },
  { satz: "Die Haustür wird erneuert und abgedichtet", teil: "die Haustür" },
];

function lesen3(rng: Rng): Gen {
  const a = hausAnteileVielfalt(rng, 15);
  // Die Heizung wird um d schmaler; sie bleibt das breiteste Band nicht unbedingt, aber mindestens 10 % breit
  const d = pick(rng, [10, 15].filter((x) => a.heizung - x >= 15 && a.verlust - x >= 5));
  const m = pick(rng, MASSNAHMEN);
  const tag = pick(rng, TAGE);
  const f = tag / 100;
  const richtigBild = sankeyHausBild(a, { daemmung: d, werte: false, einheit: "%" });
  const nachher = (veraendern: (b: ReturnType<typeof sankeyHausBild>) => void) => {
    const bild = sankeyHausBild(a, { daemmung: d, werte: false, einheit: "%" });
    veraendern(bild);
    return { t: "sankey" as const, bild, kompakt: true };
  };
  const richtig: Content = { t: "sankey", bild: richtigBild, kompakt: true };
  const alleFalsch: { bild: Content; grund: string; code: string; tag: string }[] = [
    {
      bild: nachher((b) => { b.baender[0]!.wert = a.heizung; b.baender[3]!.wert = a.verlust - d; }),
      grund: "Hier ist das gestrichelte Band schmaler geworden. Die Dämmung ändert aber nichts am Schornstein: Was ändert sich daran, wie viel die Heizung nachliefern muss?",
      code: "haus.nutzen-statt-umgebung-kleiner", tag: "Abgas statt Heizung",
    },
    {
      bild: { t: "sankey", bild: sankeyHausBild(a, { werte: false, einheit: "%" }), kompakt: true },
      grund: "Dieses Bild ist so wie vorher. Wenn weniger thermische Energie durch die Hülle nach außen geht: Muss die Heizung dann noch genauso viel nachliefern?",
      code: "haus.nichts-aendert-sich", tag: "keine Änderung",
    },
    {
      bild: nachher((b) => { b.baender[0]!.wert = a.heizung; b.baender[1]!.wert = a.warm - 5; }),
      grund: "Hier ist das Band für das Warmwasser schmaler geworden. Hat die Dämmung etwas mit dem Duschen und Abwaschen zu tun?",
      code: "haus.eingang-gleich", tag: "falsches Band",
    },
    {
      bild: nachher((b) => { b.baender[0]!.wert = a.heizung + d; }),
      grund: "Hier ist das Band für die Heizung breiter geworden. Die Dämmung bremst die thermische Energie auf dem Weg nach außen: Muss die Heizung dann mehr oder weniger nachliefern?",
      code: "haus.band-breiter", tag: "Band breiter",
    },
  ];
  const falsche = sample(rng, alleFalsch, 2);
  const s1 = step("Welches Bild zeigt das Haus nach der Maßnahme? Die Bilder haben den gleichen Maßstab.",
    [text(`${m.satz}. Im Haus soll es danach genauso warm sein wie vorher. Warmwasser und Strom für Geräte bleiben gleich. Vorher sah das Bild so aus:`), sankeyHaus(a, { werte: false, einheit: "%", titel: "Vorher" }), karten(rng, richtig, falsche)],
    `Durch ${m.teil} geht danach weniger thermische Energie nach außen. Wie viel muss die Heizung dann noch nachliefern, damit es gleich warm bleibt?`,
    `Durch ${m.teil} geht weniger thermische Energie nach außen. Damit es gleich warm bleibt, muss die Heizung weniger nachliefern: Das Band „Heizung“ wird schmaler, und der Eingang wird kleiner. Warmwasser und Strom bleiben gleich; vereinfacht bleibt auch das Abgas gleich.`);
  const neu = tag - d * f;
  const s2 = step(`Das Haus braucht vorher ${wertMit(tag, "MJ")} pro Tag. Das Band „Heizung“ wird um ${wertMit(d * f, "MJ")} schmaler. Wie viel Energie braucht das Haus nach der Maßnahme pro Tag?`,
    [{ t: "text", parts: ["Nach der Maßnahme: ", { gap: "number", answer: neu, unit: "MJ", mistakes: [
      { value: tag, message: "Das ist der Wert von vorher. Wenn die Heizung weniger nachliefern muss: Muss dann noch genauso viel hineinfließen?", code: "haus.eingang-gleich", tag: "alter Eingang" },
      { value: d * f, message: "Das ist die Energie, die jetzt gespart wird. Gefragt ist, wie viel das Haus jetzt noch bekommen muss.", code: "haus.gespart-statt-neu", tag: "Ersparnis genannt" },
      { value: tag + d * f, message: "Das Band „Heizung“ ist schmaler geworden. Braucht das Haus dann mehr oder weniger?", code: "haus.plus-statt-minus", tag: "addiert statt abgezogen" },
    ] }, " pro Tag"] }],
    "Um wie viel wird das Band „Heizung“ schmaler? Um so viel wird auch der Eingang kleiner.",
    `${wertMit(tag, "MJ")} − ${wertMit(d * f, "MJ")} = ${wertMit(neu, "MJ")}. So viel muss das Haus jetzt noch bekommen, damit es gleich warm bleibt.`);
  return aufgabe(null, [s1, s2], `sankey-lesen 3 ${m.satz} ${d} ${tag} ${[a.heizung, a.warm, a.strom, a.verlust].join("-")}`);
}

export const hausSankeyLesen: BlockDef = block("haus-sankey-lesen", (level: Level, rng) => (level === 1 ? lesen1(rng) : level === 2 ? lesen2(rng) : lesen3(rng)));

// ---------------------------------------------------------------------------
// haus-verteilung-schaetzen

const POSTEN = ["Heizung", "Warmwasser", "Strom für Geräte und Licht", "Verkehr"];
type Verteilung = [number, number, number, number];
interface Haushalt { w: Verteilung; texte: string[]; kurz: string }

const HAUSHALTE: Haushalt[] = [
  { w: [45, 10, 15, 30], kurz: "alter Hof mit zwei Autos", texte: [
    "Eine Familie lebt in einem alten, schlecht gedämmten Haus auf dem Land. Beide Eltern fahren jeden Tag mit dem Auto zur Arbeit, die Kinder werden oft gefahren. Warmwasser und Geräte nutzt die Familie ganz normal.",
    "Ein altes Haus auf dem Dorf, kaum gedämmt, mit zwei Autos vor der Tür. Die Familie fährt viel, duscht normal und hat die üblichen Geräte." ] },
  { w: [50, 20, 25, 5], kurz: "Altbauwohnung ohne Auto", texte: [
    "Ein Paar wohnt in einer Altbauwohnung in der Stadt und kommt ohne Auto aus: Sie fahren Rad und Bus. Beide arbeiten zu Hause, deshalb laufen Computer und Geräte den ganzen Tag.",
    "Zwei Erwachsene, Altbauwohnung mitten in der Stadt, kein Auto. Sie arbeiten im Homeoffice und duschen morgens und abends." ] },
  { w: [25, 15, 20, 40], kurz: "neues Haus, weite Wege", texte: [
    "Eine Familie wohnt in einem neuen, sehr gut gedämmten Haus am Stadtrand. Beide fahren täglich weit mit dem Auto zur Arbeit.",
    "Ein modernes Haus mit sehr guter Dämmung, aber der Weg zur Arbeit ist weit: Zwei Autos fahren jeden Tag viele Kilometer." ] },
  { w: [30, 10, 15, 45], kurz: "Einfamilienhaus, Pendler", texte: [
    "Ein Einfamilienhaus, zum Teil gedämmt. Die Mutter pendelt 40 Kilometer zur Arbeit, der Vater 30 Kilometer. Warmwasser und Geräte werden ganz normal genutzt.",
    "Familie im Einfamilienhaus mit teilweise gedämmten Wänden. Zwei Erwachsene pendeln täglich weite Strecken, sonst ist alles normal." ] },
  { w: [60, 15, 20, 5], kurz: "Wohnung mit Fernwärme, zu Fuß", texte: [
    "Eine Wohnung in einem unsanierten Hochhaus, geheizt mit Fernwärme. Die Familie hat kein Auto und geht zu Fuß oder fährt mit dem Bus.",
    "Ein Mehrfamilienhaus aus den 60er Jahren ohne Dämmung. Die Bewohner brauchen kein Auto, Schule und Arbeit sind zu Fuß erreichbar." ] },
  { w: [40, 15, 20, 25], kurz: "Singlewohnung mit Auto", texte: [
    "Eine Person wohnt in einer Wohnung mit mittlerer Dämmung und fährt ein Auto, aber nur zur Arbeit in der Nachbarstadt.",
    "Eine Wohnung, nicht ganz neu und nicht ganz alt. Die Bewohnerin hat ein Auto, braucht es aber nur für den Arbeitsweg." ] },
  { w: [40, 25, 15, 20], kurz: "große Familie, viel Wasser", texte: [
    "Eine große Familie mit vier Kindern in einer älteren Wohnung. Alle duschen täglich, und die Waschmaschine läuft fast jeden Tag. Ein Auto gibt es für kurze Wege.",
    "Sechs Personen in einer Wohnung, alle duschen lang und oft, es wird viel gewaschen. Es gibt nur wenige Geräte und ein kleines Auto." ] },
  { w: [55, 15, 20, 10], kurz: "Rentnerpaar im alten Haus", texte: [
    "Ein Rentnerpaar lebt in einem alten Haus mit dünnen Wänden. Es fährt nur selten und nur kurze Wege zum Einkaufen.",
    "Ein altes Haus ohne Dämmung, zwei Menschen im Ruhestand, die kaum noch Auto fahren." ] },
  { w: [50, 15, 30, 5], kurz: "WG im Altbau ohne Auto", texte: [
    "Vier Studierende teilen sich eine Altbauwohnung mit alten, undichten Fenstern. Alle haben Laptop, Spielkonsole und Handy, und alle sind nur mit Bahn und Fahrrad unterwegs.",
    "Eine Wohngemeinschaft in einem unsanierten Altbau, in dem die Rechner und Konsolen fast immer laufen. Ein Auto besitzt niemand." ] },
  { w: [25, 10, 15, 50], kurz: "Neubau, Handwerker mit Transporter", texte: [
    "Eine Familie wohnt in einem gut gedämmten Neubau. Der Vater fährt als Handwerker den ganzen Tag mit einem Transporter zu Kunden.",
    "Ein neues Haus mit sehr guter Dämmung. Ein Elternteil ist den ganzen Tag mit dem Auto unterwegs, die Dusche und die Geräte werden normal genutzt." ] },
  { w: [50, 25, 20, 5], kurz: "Altbau, drei Kinder, kein Auto", texte: [
    "Eine Familie mit drei Kindern wohnt in einer Altbauwohnung. Alle duschen lange und oft, die Wohnung ist schlecht gedämmt. Sie haben kein Auto und fahren mit dem Bus.",
    "Fünf Personen in einer Altbauwohnung mit dünnen Wänden. Es wird viel geduscht und gewaschen, ein Auto gibt es nicht." ] },
];

const streifen = (w: readonly number[]): Content => ({ t: "strip", labels: [...POSTEN], values: [...w], showValues: true });

/** Teilmengen der vier Posten (alle oder drei), bei denen aufeinanderfolgende Anteile mindestens 10 Prozentpunkte auseinanderliegen: Die Reihenfolge lässt sich aus der Beschreibung ableiten */
function ordnungsPosten(w: Verteilung): number[][] {
  const alle = [[0, 1, 2, 3], [1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]];
  return alle.filter((idx) => {
    const v = idx.map((i) => w[i]!).sort((x, y) => y - x);
    return v.every((x, k) => k === 0 || v[k - 1]! - x >= 10);
  });
}

/** Karten gemischt, nie schon in der Zielreihenfolge */
function nichtGeordnet(rng: Rng, ziel: string[]): string[] {
  for (let i = 0; i < 30; i++) { const m = shuffled(rng, ziel); if (m.some((x, k) => x !== ziel[k])) return m; }
  return [...ziel].reverse();
}

function verteilung1(rng: Rng): Gen {
  const h = pick(rng, HAUSHALTE);
  const idx = pick(rng, ordnungsPosten(h.w));
  const weg = [0, 1, 2, 3].find((i) => !idx.includes(i)) ?? -1;
  const absteigend = rng() < 0.6;
  const ordnung = [...idx].sort((x, y) => (absteigend ? h.w[y]! - h.w[x]! : h.w[x]! - h.w[y]!));
  const inReihenfolge = ordnung.map((i) => POSTEN[i]!);
  const items = nichtGeordnet(rng, inReihenfolge);
  const antwort = inReihenfolge.map((t) => items.indexOf(t));
  const umgekehrt = [...antwort].reverse();
  const heizungZuerst = [antwort[inReihenfolge.indexOf("Heizung")] ?? -1, ...antwort.filter((_, k) => inReihenfolge[k] !== "Heizung")];
  const mistakes: Extract<Content, { t: "sort" }>["mistakes"] = [
    { order: umgekehrt, message: absteigend ? "Du hast mit dem kleinsten Anteil begonnen. Es soll der größte Anteil zuerst stehen." : "Du hast mit dem größten Anteil begonnen. Es soll der kleinste Anteil zuerst stehen.", code: "haus.reihenfolge-umgekehrt", tag: "umgekehrt sortiert" },
    ...(absteigend && inReihenfolge[0] !== "Heizung" && idx.includes(0) ? [{ order: heizungZuerst, message: "Die Heizung ist nicht in jedem Haushalt der größte Posten. Lies noch einmal, was über das Haus und die Wege gesagt wird.", code: "haus.heizung-immer-zuerst", tag: "Heizung immer zuerst" }] : []),
  ];
  const richtung = absteigend ? "größter Anteil zuerst" : "kleinster Anteil zuerst";
  const sort: Content = { t: "sort", items, answer: antwort, direction: richtung, mistakes };
  const ohne = weg >= 0 ? ` Der Posten „${POSTEN[weg]}“ ist hier nicht dabei.` : "";
  return aufgabe(`${pick(rng, h.texte)}${ohne}`, [step(`Ordne die Posten nach ihrem Anteil am Energiebedarf des Haushalts. Der ${absteigend ? "größte" : "kleinste"} Anteil kommt zuerst.`, [sort],
    "Überlege für jeden Posten: Wie viel Energie braucht er in diesem Haushalt? Ein altes Haus braucht viel zum Heizen, weite Wege viel für das Auto, viele Duschen viel für Warmwasser.",
    `Der Reihe nach: ${inReihenfolge.join(", ")}.`)], `verteilung 1 ${h.kurz} ${weg} ${richtung}`);
}

/** Verteilung leicht verändern: 5 Prozentpunkte von einem Posten zum anderen */
function verschiebe(rng: Rng, w: Verteilung): Verteilung {
  const r: Verteilung = [...w];
  if (rng() < 0.3) return r;
  const von = Math.floor(rng() * 4);
  const nach = (von + 1 + Math.floor(rng() * 3)) % 4;
  if (r[von]! > 5) { r[von]! -= 5; r[nach]! += 5; }
  return r;
}

function verteilung2(rng: Rng): Gen {
  const h = pick(rng, HAUSHALTE);
  const verschoben = verschiebe(rng, h.w);
  // der Startzustand (vier gleiche Teile) darf nie schon innerhalb der Toleranz liegen
  const w = verschoben.every((v) => Math.abs(v - 25) <= 10) ? h.w : verschoben;
  const strip: Content = { t: "strip", title: "Anteile am Energiebedarf in Prozent", labels: [...POSTEN], scale: true, draw: { gap: "strip", answer: [...w], snap: 5, tolerance: 10, live: true } };
  return aufgabe(pick(rng, h.texte), [step("Schätze, wie sich der Energiebedarf dieses Haushalts verteilt. Ziehe die Grenzen im Streifen. Alle Anteile zusammen sind 100 %.", [strip],
    "Fang beim größten Posten an. Der Streifen darf ungefähr stimmen: Du darfst bei jedem Posten bis zu 10 Prozentpunkte danebenliegen.",
    `Ein Beispiel für so einen Haushalt: ${POSTEN.map((p, i) => `${p} ${w[i]} %`).join(", ")}. Gerade bei Heizung und Verkehr hängt viel vom Haus und von den Wegen ab.`)], `verteilung 2 ${h.kurz} ${w.join("-")}`);
}

function verteilung3(rng: Rng): Gen {
  const [a, b] = sample(rng, HAUSHALTE, 2) as [Haushalt, Haushalt];
  const rang = (w: Verteilung) => [0, 1, 2, 3].sort((x, y) => w[y]! - w[x]!).join("");
  // Ablenker unterscheiden sich von B deutlich (mindestens 10 Prozentpunkte) bei Heizung oder Verkehr: Diese Posten verrät die Beschreibung (Haus, Wege)
  const anders = HAUSHALTE.filter((h) => h !== a && h !== b && rang(h.w) !== rang(b.w) && (Math.abs(h.w[0] - b.w[0]) >= 10 || Math.abs(h.w[3] - b.w[3]) >= 10));
  // zwei Ablenker mit verschiedener Rangfolge, damit nur ein Streifen zur Beschreibung passt
  const ersterAblenker = pick(rng, anders);
  const zweiterAblenker = pick(rng, anders.filter((h) => rang(h.w) !== rang(ersterAblenker.w)).length ? anders.filter((h) => rang(h.w) !== rang(ersterAblenker.w)) : anders.filter((h) => h !== ersterAblenker));
  const andere = [ersterAblenker, zweiterAblenker];
  const bildB = streifen(b.w);
  const s1 = step("Welcher Streifen passt zu Haushalt B?", [
    karten(rng, bildB, andere.map((h) => ({ bild: streifen(h.w), grund: "Dieser Streifen passt zu einem anderen Haushalt. Vergleiche, was die Beschreibung über Haus und Wege sagt, mit den Anteilen von Heizung und Verkehr.", code: "haus.haushalt-verwechselt", tag: "anderer Haushalt" }))),
  ], "Lies bei Haushalt B die Hinweise zu Haus, Warmwasser, Geräten und Wegen. Welcher Posten muss danach groß sein, welcher klein?", `Zu Haushalt B passt der Streifen mit ${POSTEN.map((p, i) => `${p} ${b.w[i]} %`).join(", ")}.`);
  const kat = shuffled(rng, [0, 1, 2, 3].filter((i) => a.w[i] !== b.w[i]));
  const k0 = kat[0]!;
  const wahrPerson = a.w[k0]! > b.w[k0]! ? "A" : "B";
  const satz = (k: number, person: string) => `Bei Haushalt ${person} ist der Anteil für ${POSTEN[k]} größer als bei Haushalt ${person === "A" ? "B" : "A"}.`;
  const falsche: FalschC[] = kat.slice(1, 3).map((k) => {
    const falschePerson = a.w[k]! > b.w[k]! ? "B" : "A";
    return { text: satz(k, falschePerson), grund: `Schau auf die Streifen: Bei ${POSTEN[k]} hat Haushalt ${falschePerson === "A" ? "B" : "A"} den größeren Anteil.`, code: "haus.anteil-verglichen", tag: "Anteile vertauscht" };
  });
  const s2 = step("Welche Aussage über die beiden Haushalte stimmt?", [wahlC(rng, satz(k0, wahrPerson), falsche)],
    "Vergleiche die Streifen Posten für Posten. Achte auf die Anteile in Prozent, nicht auf die Streifenlänge.",
    `Haushalt A hat bei ${POSTEN[k0]} ${a.w[k0]} %, Haushalt B ${b.w[k0]} %. Ein größerer Anteil heißt nicht automatisch, dass es mehr Energie in MJ ist: Die Haushalte können insgesamt verschieden viel brauchen.`);
  return {
    intro: [text("Zwei Haushalte im Vergleich. Haushalt A ist als Streifen schon eingezeichnet."), text(`Haushalt A: ${a.texte[0]}`), streifen(a.w), text(`Haushalt B: ${b.texte[0]}`)],
    steps: [s1, s2], context: `verteilung 3 ${a.kurz} ${b.kurz} ${k0}`,
  };
}

export const hausVerteilungSchaetzen: BlockDef = block("haus-verteilung-schaetzen", (level: Level, rng) => (level === 1 ? verteilung1(rng) : level === 2 ? verteilung2(rng) : verteilung3(rng)));
