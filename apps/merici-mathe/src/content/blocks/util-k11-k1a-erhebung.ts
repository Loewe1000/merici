// Klasse 11 · 1.1 Erhebung von Daten: Begriffe, Erhebungen beurteilen, Häufigkeitstabellen, Säulendiagramme.
import type { BlockDef, Content, Inline, Rng, Step } from "../types";
import {
  DATA, FREQ, G, P, S, W, block, clean, counts, fixedOne, fmt, pick, pickMany, pickOne, randInt, retry, sample, shuffle, sum, tbl, urliste,
  type Draft, type Opt,
} from "./util-k11-k1a";

// ===========================================================================
// stat-begriffe
// ===========================================================================

interface Sc {
  key: string;
  /** Sätze mit Gesamtheit N; L1: alle werden befragt */
  all: (N: string) => string;
  /** Stichprobe n aus N */
  some: (N: string, n: string) => string;
  gg: (N: string) => string;
  mt: string;
  merkmal: string;
  auspr: string;
  sp: (n: string) => string;
  pl: string;
  Ns: number[];
}

const SCEN: Sc[] = [
  { key: "sport", all: (N) => `An einer Schule lernen ${N} Kinder. Die Schülerzeitung fragt jedes Kind nach seiner Lieblingssportart, zum Beispiel „Fußball“.`, some: (N, n) => `An einer Schule lernen ${N} Kinder. Die Schülerzeitung fragt ${n} zufällig ausgewählte Kinder nach ihrer Lieblingssportart, zum Beispiel „Fußball“.`, gg: (N) => `alle ${N} Kinder der Schule`, mt: "ein Kind", merkmal: "Lieblingssportart", auspr: "Fußball", sp: (n) => `die ${n} befragten Kinder`, pl: "Kinder", Ns: [360, 480, 600, 840, 960] },
  { key: "geschwister", all: (N) => `Für die Schulstatistik werden alle ${N} Kinder einer Schule gefragt, wie viele Geschwister sie haben. Eine Antwort ist zum Beispiel „2“.`, some: (N, n) => `Eine Schule hat ${N} Kinder. Für die Schulstatistik wird bei ${n} zufällig ausgewählten Kindern erfasst, wie viele Geschwister sie haben. Eine Antwort ist zum Beispiel „2“.`, gg: (N) => `alle ${N} Kinder der Schule`, mt: "ein Kind", merkmal: "Anzahl der Geschwister", auspr: "2", sp: (n) => `die ${n} ausgewählten Kinder`, pl: "Kinder", Ns: [300, 420, 540, 720, 900] },
  { key: "bus", all: (N) => `Eine Buslinie befördert an einem Tag ${N} Fahrgäste. Bei allen wird die Wartezeit an der Haltestelle erfasst, zum Beispiel „7 Minuten“.`, some: (N, n) => `Eine Buslinie befördert an einem Tag ${N} Fahrgäste. Bei ${n} zufällig ausgewählten Fahrgästen wird die Wartezeit an der Haltestelle erfasst, zum Beispiel „7 Minuten“.`, gg: (N) => `alle ${N} Fahrgäste der Buslinie`, mt: "ein Fahrgast", merkmal: "Wartezeit in Minuten", auspr: "7 Minuten", sp: (n) => `die ${n} ausgewählten Fahrgäste`, pl: "Fahrgäste", Ns: [1200, 1500, 1800, 2400, 3000] },
  { key: "verein", all: (N) => `Ein Sportverein hat ${N} Mitglieder. Die Vereinsleitung erfasst von allen das Alter, zum Beispiel „34 Jahre“.`, some: (N, n) => `Ein Sportverein hat ${N} Mitglieder. Die Vereinsleitung erfasst bei ${n} zufällig ausgewählten Mitgliedern das Alter, zum Beispiel „34 Jahre“.`, gg: (N) => `alle ${N} Mitglieder des Vereins`, mt: "ein Mitglied", merkmal: "Alter in Jahren", auspr: "34 Jahre", sp: (n) => `die ${n} ausgewählten Mitglieder`, pl: "Mitglieder", Ns: [240, 320, 480, 640, 800] },
  { key: "schrauben", all: (N) => `In einer Fabrik werden an einem Tag ${N} Schrauben hergestellt. Von jeder wird die Länge gemessen, zum Beispiel „41 mm“.`, some: (N, n) => `In einer Fabrik werden an einem Tag ${N} Schrauben hergestellt. Bei ${n} zufällig entnommenen Schrauben wird die Länge gemessen, zum Beispiel „41 mm“.`, gg: (N) => `alle ${N} Schrauben des Tages`, mt: "eine Schraube", merkmal: "Länge in mm", auspr: "41 mm", sp: (n) => `die ${n} entnommenen Schrauben`, pl: "Schrauben", Ns: [2000, 3000, 4500, 6000, 8000] },
  { key: "haushalte", all: (N) => `Eine Stadt erfasst in allen ${N} Haushalten, wie viele Personen dort leben. Ein Wert ist zum Beispiel „3“.`, some: (N, n) => `In einer Stadt gibt es ${N} Haushalte. Bei ${n} zufällig ausgewählten Haushalten wird erfasst, wie viele Personen dort leben. Ein Wert ist zum Beispiel „3“.`, gg: (N) => `alle ${N} Haushalte der Stadt`, mt: "ein Haushalt", merkmal: "Anzahl der Personen im Haushalt", auspr: "3", sp: (n) => `die ${n} ausgewählten Haushalte`, pl: "Haushalte", Ns: [5000, 8000, 12000, 15000, 20000] },
  { key: "kino", all: (N) => `Ein Kino hatte im Monat ${N} Besucherinnen und Besucher. Alle werden nach ihrem Lieblingsgenre gefragt, zum Beispiel „Komödie“.`, some: (N, n) => `Ein Kino hatte im Monat ${N} Besucherinnen und Besucher. ${n} zufällig ausgewählte Personen werden nach ihrem Lieblingsgenre gefragt, zum Beispiel „Komödie“.`, gg: (N) => `alle ${N} Besucherinnen und Besucher`, mt: "eine Besucherin oder ein Besucher", merkmal: "Lieblingsgenre", auspr: "Komödie", sp: (n) => `die ${n} befragten Personen`, pl: "Besucher", Ns: [2400, 3200, 4000, 5000, 6400] },
  { key: "jahrgang", all: (N) => `Im Jahrgang 11 sind ${N} Jugendliche. Alle geben an, wie lange sie täglich am Handy sind, zum Beispiel „2 Stunden“.`, some: (N, n) => `Im Jahrgang 11 sind ${N} Jugendliche. ${n} zufällig ausgewählte Jugendliche geben an, wie lange sie täglich am Handy sind, zum Beispiel „2 Stunden“.`, gg: (N) => `alle ${N} Jugendlichen des Jahrgangs`, mt: "ein Jugendlicher oder eine Jugendliche", merkmal: "tägliche Handyzeit", auspr: "2 Stunden", sp: (n) => `die ${n} befragten Jugendlichen`, pl: "Jugendliche", Ns: [120, 140, 160, 180, 200] },
  { key: "aepfel", all: (N) => `Eine Lieferung enthält ${N} Äpfel. Von allen wird das Gewicht bestimmt, zum Beispiel „180 g“.`, some: (N, n) => `Eine Lieferung enthält ${N} Äpfel. Bei ${n} zufällig ausgewählten Äpfeln wird das Gewicht bestimmt, zum Beispiel „180 g“.`, gg: (N) => `alle ${N} Äpfel der Lieferung`, mt: "ein Apfel", merkmal: "Gewicht in g", auspr: "180 g", sp: (n) => `die ${n} ausgewählten Äpfel`, pl: "Äpfel", Ns: [1000, 1500, 2000, 2500, 4000] },
  { key: "buecherei", all: (N) => `Eine Stadtbücherei hat ${N} angemeldete Leserinnen und Leser. Von allen wird erfasst, wie viele Bücher sie im Jahr ausleihen, zum Beispiel „12“.`, some: (N, n) => `Eine Stadtbücherei hat ${N} angemeldete Leserinnen und Leser. Bei ${n} zufällig ausgewählten Personen wird erfasst, wie viele Bücher sie im Jahr ausleihen, zum Beispiel „12“.`, gg: (N) => `alle ${N} angemeldeten Leserinnen und Leser`, mt: "eine Leserin oder ein Leser", merkmal: "ausgeliehene Bücher pro Jahr", auspr: "12", sp: (n) => `die ${n} ausgewählten Personen`, pl: "Leser", Ns: [900, 1200, 1500, 1800, 2400] },
];

const TERM_RULE: Record<string, string> = {
  Grundgesamtheit: "Die Grundgesamtheit ist die Menge aller Merkmalsträger, über die man etwas wissen will.",
  Merkmalsträger: "Ein Merkmalsträger ist ein einzelnes Objekt oder eine einzelne Person, an der etwas erfasst wird.",
  Merkmal: "Das Merkmal ist die Eigenschaft, nach der gefragt oder gemessen wird.",
  Merkmalsausprägung: "Eine Merkmalsausprägung ist ein einzelner möglicher Wert des Merkmals.",
  Stichprobe: "Die Stichprobe ist die Teilmenge der Grundgesamtheit, die tatsächlich untersucht wird.",
};

const gNum = (n: number) => fmt(n);

/** Zuordnen: links Begriffe, rechts Beschreibungen (mit Ablenker) */
function matchStep(rng: Rng, terms: string[], texts: Record<string, string>, extra: string[], instruction: string, hint: string, explanation: string, worked: ReturnType<typeof W>[]): Step {
  const rightAll = shuffle(rng, [...terms.map((t) => texts[t]), ...extra]);
  const left = shuffle(rng, terms);
  const answer = left.map((t) => rightAll.indexOf(texts[t]));
  const mistakes: { left: number; right: number; message: string; why?: string }[] = [];
  left.forEach((tl, i) => {
    rightAll.forEach((r, j) => {
      if (j === answer[i]) return;
      const other = terms.find((t) => texts[t] === r);
      mistakes.push({ left: i, right: j, message: `Das passt nicht zu „${tl}“.`, why: TERM_RULE[tl], ...(other ? {} : {}) });
    });
  });
  return S(instruction, [{ t: "match", left, right: rightAll, answer, mistakes }], hint, explanation, worked);
}

const begriffe = block("stat-begriffe", (level, rng) => {
  if (level === 3) return begriffeZweistufig(rng);
  const sc = pick(rng, SCEN);
  const N = Math.round(pick(rng, sc.Ns) * pick(rng, [1, 1.25, 1.5]));
  if (level === 1) {
    const texts: Record<string, string> = { Grundgesamtheit: sc.gg(gNum(N)), Merkmalsträger: sc.mt, Merkmal: sc.merkmal, Merkmalsausprägung: sc.auspr };
    const decoy = `die Anzahl der ${sc.pl}`;
    return {
      context: `begriffe-${sc.key}`,
      intro: [P(sc.all(gNum(N)))],
      steps: [{ ...matchStep(rng, ["Grundgesamtheit", "Merkmalsträger", "Merkmal", "Merkmalsausprägung"], texts, [decoy],
        "Ordne die Begriffe zu.", `Im Text geht es um ${gNum(N)} ${sc.pl}. Ist „${sc.auspr}“ das Merkmal oder eine Ausprägung?`,
        `${sc.gg(gNum(N))} sind die Grundgesamtheit; ${sc.mt} ist ein Merkmalsträger; „${sc.merkmal}“ ist das Merkmal; „${sc.auspr}“ ist eine Ausprägung.`,
        [W("Wer wird untersucht?", `Alle Objekte zusammen bilden die Grundgesamtheit, ein einzelnes davon ist ein Merkmalsträger.`, `Grundgesamtheit: ${sc.gg(gNum(N))}`, `Merkmalsträger: ${sc.mt}`),
          W("Was wird erfasst?", `Das Merkmal ist die Eigenschaft, die Ausprägung der konkrete Wert.`, `Merkmal: ${sc.merkmal}`, `Ausprägung: ${sc.auspr}`)]),
        hintRetry: `Zähle zuerst die ${gNum(N)} ${sc.pl}: Sie bilden die Grundgesamtheit. Frage dann, ob „${sc.auspr}“ die Eigenschaft oder schon ein Wert ist.` }],
    };
  }
  // Stufe 2: Stichprobe
  const n = retry(() => { const v = pick(rng, [20, 25, 30, 40, 50, 60, 80, 100, 120]); return v * 4 <= N ? v : null; });
  const texts: Record<string, string> = { Merkmal: sc.merkmal, Merkmalsausprägung: sc.auspr, Stichprobe: sc.sp(gNum(n)) };
  const step1 = { ...matchStep(rng, ["Merkmal", "Merkmalsausprägung", "Stichprobe"], texts, [sc.gg(gNum(N))],
    "Ordne die Begriffe zu.", `Nur ${gNum(n)} der ${gNum(N)} Fälle werden erfasst. Was wird an jedem dieser Fälle gemessen oder gefragt?`,
    `Merkmal: „${sc.merkmal}“; Ausprägung: „${sc.auspr}“; Stichprobe: ${sc.sp(gNum(n))}.`,
    [W("Merkmal und Ausprägung", "Das Merkmal ist die Eigenschaft, die Ausprägung ein einzelner Wert davon.", `Merkmal: ${sc.merkmal}`, `Ausprägung: ${sc.auspr}`),
      W("Stichprobe", `Die Stichprobe sind nur die Fälle, die wirklich erfasst werden, nicht die ganze Grundgesamtheit.`, `Stichprobe: ${sc.sp(gNum(n))}`)]),
    hintRetry: `Nur die ${gNum(n)} ausgewählten ${sc.pl} werden erfasst, sie sind die Stichprobe. Frage bei „${sc.merkmal}“ nach der Eigenschaft.` };
  const step2 = S("Gib den Stichprobenumfang n an.", [P("n = ", G(n, { wrong: [{ v: N, msg: `${gNum(N)} ist die Grundgesamtheit.`, why: "n zählt nur die Fälle, die wirklich erfasst werden.", tag: "Grundgesamtheit", rule: "Stichprobenumfang n = Anzahl der Fälle in der Stichprobe." }] }))],
    `Zähle nur die ${sc.pl}, die tatsächlich ausgewählt wurden, nicht alle ${gNum(N)}.`, `n = ${gNum(n)}: Nur diese ${sc.pl} gehören zur Stichprobe.`,
    [W("Stichprobe finden", "Zähle nur die tatsächlich erfassten Fälle.", `Stichprobe: ${sc.sp(gNum(n))}`), W("Umfang", "Der Stichprobenumfang n ist deren Anzahl.", `n = ${gNum(n)}`)]);
  return { context: `begriffe-${sc.key}`, intro: [P(sc.some(gNum(N), gNum(n)))], steps: [step1, step2] };
});

interface Two { org: (K: number, c: number) => string; grp: string; grp1: string; jeder: string; einer: string; gen: string; scale: number; die1: string; el: string; elA: string; all: (K: number, c: number) => string; feats: string[] }
const TWO: Two[] = [
  { org: (K, c) => `Eine Schule hat ${K} Klassen mit jeweils etwa ${c} Kindern.`, grp: "Klassen", grp1: "Klasse", jeder: "jeder ausgewählten Klasse", einer: "einer Klasse", gen: "einer Klasse", scale: 1, die1: "die Klasse", el: "Kinder", elA: "Kinder", all: () => "alle Kinder der Schule", feats: ["wöchentliche Sportzeit in Stunden", "Schulweg in Minuten", "Anzahl der Geschwister"] },
  { org: (K, c) => `Ein Verein hat ${K} Mannschaften mit jeweils etwa ${c} Mitgliedern.`, grp: "Mannschaften", grp1: "Mannschaft", jeder: "jeder ausgewählten Mannschaft", einer: "einer Mannschaft", gen: "einer Mannschaft", scale: 1, die1: "die Mannschaft", el: "Mitglieder", elA: "Mitglieder", all: () => "alle Mitglieder des Vereins", feats: ["Alter in Jahren", "Dauer der Mitgliedschaft in Jahren"] },
  { org: (K, c) => `Ein Betrieb hat ${K} Abteilungen mit jeweils etwa ${c} Beschäftigten.`, grp: "Abteilungen", grp1: "Abteilung", jeder: "jeder ausgewählten Abteilung", einer: "einer Abteilung", gen: "einer Abteilung", scale: 1, die1: "die Abteilung", el: "Beschäftigte", elA: "Beschäftigten", all: () => "alle Beschäftigten des Betriebs", feats: ["Anfahrtsweg in km", "Anzahl der Urlaubstage"] },
  { org: (K, c) => `Eine Stadt hat ${K} Stadtteile mit jeweils etwa ${c} Haushalten.`, grp: "Stadtteile", grp1: "Stadtteil", jeder: "jedem ausgewählten Stadtteil", einer: "einem Stadtteil", gen: "eines Stadtteils", scale: 100, die1: "der Stadtteil", el: "Haushalte", elA: "Haushalte", all: () => "alle Haushalte der Stadt", feats: ["Stromverbrauch pro Jahr in kWh", "Anzahl der Personen im Haushalt"] },
];

function begriffeZweistufig(rng: Rng): Draft {
  const t = pick(rng, TWO);
  const K = pick(rng, [6, 8, 10, 12]);
  const c = pick(rng, [20, 25, 30, 40]) * t.scale;
  const k = pick(rng, [2, 3]);
  const m = pick(rng, [8, 10, 12, 15]);
  const feat = pick(rng, t.feats);
  const n = k * m;
  const intro = [P(`${t.org(K, c)} Es werden ${k} ${t.grp} zufällig ausgewählt. Aus ${t.jeder} werden ${m} ${t.el} befragt. Erfasst wird: ${feat}.`)];
  const gg = t.all(K, c);
  const s1 = { ...S("Wähle die Grundgesamtheit.", [pickOne(rng, gg, [
    { text: `${k} ausgewählte ${t.grp}`, msg: "Das sind nur die ausgewählten Gruppen.", why: "Die Grundgesamtheit ist alles, worüber man eine Aussage treffen will – nicht nur der Teil, der erfasst wird.", tag: "Auswahlstufe" },
    { text: `die befragten ${t.elA}`, msg: "Das ist die Stichprobe.", why: "Die befragten Personen sind die Stichprobe, nicht die Grundgesamtheit.", tag: "Stichprobe" },
    { text: `die ${t.elA} ${t.gen}`, msg: "Das ist nur ein kleiner Teil.", why: "Die Aussage soll für alle gelten, nicht nur für eine Gruppe.", tag: "zu klein" },
  ])],
    `Es gibt ${K} ${t.grp}; je etwa ${c} ${t.el}. Für welche Grundgesamtheit soll die Aussage gelten?`, `Die Grundgesamtheit ist: ${gg}.`,
    [W("Fragestellung", `Gesucht ist eine Aussage über ${gg}.`), W("Stichprobe abgrenzen", `Die ${n} befragten ${t.elA} sind nur die Stichprobe – ausgewählt in zwei Stufen.`)]),
    hintRetry: `Zusammen sind es etwa ${K} · ${c} = ${K * c} ${t.el}. Für diese ganze Gruppe soll die Aussage gelten.` };
  const s2 = { ...S("Gib den Stichprobenumfang n an.", [P("n = ", G(n, { wrong: [
    { v: K * c, msg: "Das ist etwa die Grundgesamtheit.", why: "n zählt nur die tatsächlich befragten Personen.", tag: "Grundgesamtheit" },
    { v: m, msg: `Das sind nur die Befragten aus ${t.einer}.`, why: `Es werden ${k} ${t.grp} befragt, nicht nur eine.`, tag: "eine Gruppe" },
    { v: k * c, msg: `Das sind alle ${t.elA} der ausgewählten ${t.grp}, aber nicht alle werden befragt.`, why: `Aus ${t.jeder} werden nur ${m} ${t.el} befragt.`, tag: "Zwischenstufe" },
  ] }))],
    `Aus jeder von ${k} ${t.grp} werden ${m} ${t.el} befragt. Welche Rechnung verbindet die beiden Zahlen?`, `n = ${k} · ${m} = ${n}.`,
    [W("Je Gruppe", `Aus ${t.jeder} werden ${m} befragt.`), W("Insgesamt", `${k} Gruppen, also ${k} · ${m} = ${n}.`, `n = ${n}`)]),
    hintRetry: `Aus jeder der ${k} ${t.grp} werden ${m} ${t.el} befragt. Alle ${k} ${t.grp} zusammen ergeben mehr als ${m}.` };
  const s3 = S("Wähle das Merkmal.", [pickOne(rng, feat, [
    { text: `${t.die1} als Auswahlgruppe`, msg: `${t.die1.charAt(0).toUpperCase() + t.die1.slice(1)} dient nur der Auswahl.`, why: "Das Merkmal ist die erfasste Eigenschaft, nicht die Gruppe, aus der ausgewählt wird.", tag: "Auswahlgruppe" },
    { text: "die Zahl der Befragten", msg: "Das ist der Stichprobenumfang.", why: "Der Stichprobenumfang beschreibt die Erhebung, nicht die erfasste Eigenschaft.", tag: "Umfang" },
    { text: `${k} ausgewählte ${t.grp}`, msg: "Das ist eine Angabe zur Auswahl.", why: "Das Merkmal wird an jedem Merkmalsträger erfasst.", tag: "Auswahlstufe" },
  ])],
    `Aus jeder von ${k} ${t.grp} werden ${m} ${t.el} befragt. Was wird an jedem einzelnen Fall erhoben?`, `Das Merkmal ist: ${feat}.`,
    [W("Merkmal erkennen", "Das Merkmal ist die Eigenschaft, die bei jedem Befragten erfasst wird."), W("Abgrenzen", `Die Auswahl der ${t.grp} und die Zahl der Befragten gehören zur Erhebung, nicht zum Merkmal.`)]);
  return { context: `zweistufig-${t.grp}`, intro, steps: [s1, s2, s3] };
}

// ===========================================================================
// stat-erhebung-beurteilen
// ===========================================================================

interface Er { key: string; good: boolean; text: (n: number, N: number) => string; reason: string; auswahl: string; ziel: string; wrong: Opt[] }

const r = (text: string, msg: string, why: string, tag?: string): Opt => ({ text, msg, why, ...(tag ? { tag } : {}) });
const BAD1: Er[] = [
  { key: "musikraum", good: false, text: (n) => `Um die Lieblingsmusik der Schule zu erfahren, fragt eine Schülerin ${n} Kinder, die vor dem Musikraum warten.`, reason: "Vor allem Musikfans werden befragt.", auswahl: "vor dem Musikraum", ziel: "Kinder der Schule",
    wrong: [r("Es sind zu wenige Kinder.", "Die Zahl ist hier nicht das Hauptproblem.", "Entscheidend ist, wer befragt wird, nicht nur wie viele."), r("Das Merkmal ist nicht messbar.", "Musikgeschmack lässt sich erfragen.", "Auch Geschmack lässt sich mit einer Frage erfassen."), r("Die Kinder werden zu spät befragt.", "Der Zeitpunkt ist nicht das Problem.", "Hier geht es um die Auswahl der Befragten.")] },
  { key: "fussball", good: false, text: (n) => `Wie beliebt ist Fußball an der Schule? Ein Reporter fragt ${n} Kinder auf dem Fußballplatz.`, reason: "Dort sind fast nur Fußballfans.", auswahl: "auf dem Fußballplatz", ziel: "Kinder der Schule",
    wrong: [r("Der Reporter fragt zu viele Kinder.", "Mehr Befragte sind nicht das Problem.", "Die Anzahl ist nicht die Schwäche."), r("Die Frage lässt sich nicht beantworten.", "Die Frage ist beantwortbar.", "Das Problem liegt bei der Auswahl."), r("Es fehlen die Lehrkräfte.", "Die Lehrkräfte gehören nicht zur Zielgruppe.", "Gefragt sind die Kinder der Schule.")] },
  { key: "mensa", good: false, text: (n) => `Wie zufrieden sind die Kinder mit der Mensa? Befragt werden ${n} Kinder, die gerade in der Mensa essen.`, reason: "Wer nie in der Mensa isst, fehlt.", auswahl: "in der Mensa", ziel: "Kinder der Schule",
    wrong: [r("Die Kinder sind beim Essen abgelenkt.", "Das ist kein statistisches Problem.", "Es geht um die Zusammensetzung der Stichprobe."), r("Zu viele Kinder essen in der Mensa.", "Das ist unerheblich.", "Wichtig ist, wer nicht befragt wird."), r("Das Essen ist nicht messbar.", "Zufriedenheit lässt sich erfragen.", "Das Merkmal ist erhebbar.")] },
  { key: "buecherei", good: false, text: (n) => `Wie viele Bücher lesen die Menschen einer Stadt? Befragt werden ${n} Personen in der Stadtbücherei.`, reason: "In der Bücherei sind viele Lesende.", auswahl: "in der Stadtbücherei", ziel: "Menschen der Stadt",
    wrong: [r("Die Bücherei ist zu klein.", "Die Größe der Bücherei ist nicht entscheidend.", "Entscheidend ist, wer dort befragt wird."), r("Bücher lassen sich nicht zählen.", "Bücher lassen sich zählen.", "Das Merkmal ist erhebbar."), r("Es wird zur falschen Uhrzeit befragt.", "Hier ist die Auswahl das Problem.", "Die Uhrzeit wird nicht genannt.")] },
  { key: "tankstelle", good: false, text: (n) => `Wie viele Haushalte besitzen ein Auto? Befragt werden ${n} Personen an einer Tankstelle.`, reason: "Dort sind nur Autofahrende.", auswahl: "an einer Tankstelle", ziel: "Haushalte der Stadt",
    wrong: [r("Es sind zu viele Personen.", "Die Zahl ist nicht das Problem.", "Die Auswahl ist verzerrt."), r("Tankstellen haben zu wenig Kundschaft.", "Das spielt keine Rolle.", "Es geht um die Zusammensetzung."), r("Ein Auto ist kein Merkmal.", "Autobesitz ist ein Merkmal.", "Das Merkmal ist erhebbar.")] },
  { key: "busparkplatz", good: false, text: (n) => `Wie kommen die Kinder zur Schule? Befragt werden ${n} Kinder, die morgens am Busparkplatz aussteigen.`, reason: "Nur Busfahrer werden befragt.", auswahl: "am Busparkplatz", ziel: "Kinder der Schule",
    wrong: [r("Morgens sind die Kinder müde.", "Das hat mit der Auswahl nichts zu tun.", "Es geht um die Zusammensetzung."), r("Die Frage ist zu schwer.", "Die Frage ist einfach.", "Das Problem ist die Auswahl."), r("Zu viele Kinder sind befragt worden.", "Die Zahl ist nicht das Problem.", "Die Auswahl ist verzerrt.")] },
  { key: "gaming", good: false, text: (n) => `Wie viel Zeit verbringen Jugendliche am Handy? Eine Online-Umfrage auf einer Spieleplattform erhält ${n} Antworten.`, reason: "Es antworten nur Vielnutzer.", auswahl: "auf einer Spieleplattform", ziel: "Jugendlichen",
    wrong: [r("Online-Umfragen sind immer ungenau.", "Online-Umfragen können gut sein, wenn zufällig ausgewählt wird.", "Hier melden sich die Teilnehmenden selbst."), r("Die Antworten kommen zu schnell.", "Das ist unerheblich.", "Die Teilnehmenden sind nicht zufällig."), r("Handyzeit ist kein Merkmal.", "Die Zeit lässt sich erfassen.", "Das Merkmal ist erhebbar.")] },
  { key: "klasse5", good: false, text: (n) => `Wie lange schlafen die Kinder der Schule? Es werden die ${n} Kinder der fünften Klassen befragt.`, reason: "Ältere Kinder fehlen in der Auswahl.", auswahl: "in den fünften Klassen", ziel: "Kinder der Schule",
    wrong: [r("Die Kinder sind zu jung für die Frage.", "Die Frage können sie beantworten.", "Die Altersgruppen fehlen."), r("Schlafdauer ist nicht messbar.", "Sie lässt sich erfragen.", "Das Merkmal ist erhebbar."), r("Fünfte Klassen sind zu groß.", "Die Größe ist nicht entscheidend.", "Andere Altersgruppen fehlen.")] },
  { key: "schwimmbad", good: false, text: (n) => `Wie oft gehen die Menschen einer Stadt schwimmen? Befragt werden ${n} Personen am Eingang des Schwimmbads.`, reason: "Dort sind vor allem Schwimmfreunde.", auswahl: "am Eingang des Schwimmbads", ziel: "Menschen der Stadt",
    wrong: [r("Schwimmbäder haben zu wenige Besucher.", "Das ist nicht das Problem.", "Entscheidend ist, wer dort befragt wird."), r("Die Frage nach der Häufigkeit lässt sich nicht beantworten.", "Sie lässt sich beantworten.", "Das Merkmal ist erhebbar."), r("Es werden zu viele Personen befragt.", "Die Zahl ist nicht das Problem.", "Die Auswahl ist verzerrt.")] },
  { key: "rundweg", good: false, text: (n) => `Wie viele Menschen treiben regelmäßig Sport? Befragt werden ${n} Personen auf dem Rundweg im Stadtpark.`, reason: "Dort sind fast nur Sportliche.", auswahl: "auf dem Rundweg im Stadtpark", ziel: "Menschen",
    wrong: [r("Im Park ist es zu laut für eine Umfrage.", "Das ist kein statistisches Problem.", "Es geht um die Zusammensetzung."), r("Sport lässt sich nicht erfassen.", "Er lässt sich erfragen.", "Das Merkmal ist erhebbar."), r("Es werden zu wenige Personen befragt.", "Die Zahl ist nicht das Problem.", "Die Auswahl ist verzerrt.")] },
  { key: "kiosk", good: false, text: (n) => `Wie viele Menschen lesen täglich eine Zeitung? Befragt werden ${n} Personen an einem Zeitungskiosk.`, reason: "Dort stehen vor allem Zeitungskäufer.", auswahl: "an einem Zeitungskiosk", ziel: "Menschen",
    wrong: [r("Kioske haben zu wenig Kundschaft.", "Das spielt keine Rolle.", "Es geht um die Zusammensetzung."), r("Zeitunglesen ist kein Merkmal.", "Es ist ein Merkmal.", "Das Merkmal ist erhebbar."), r("Die Personen werden zu spät befragt.", "Der Zeitpunkt ist nicht das Problem.", "Die Auswahl ist verzerrt.")] },
];
const GOOD1: Er[] = [
  { key: "los", good: true, text: (n, N) => `Aus der Schülerliste mit ${fmt(N)} Namen werden ${n} Kinder per Los ausgewählt und nach ihrer Lieblingsmusik gefragt.`, reason: "Jedes Kind hat die gleiche Chance.", auswahl: "per Los aus der Schülerliste", ziel: "Kinder der Schule",
    wrong: [r("Es sind zu wenige Kinder.", "Der Umfang ist hier ausreichend.", "Bei einer zufälligen Auswahl reicht ein solcher Anteil für eine gute Aussage."), r("Die Auswahl hängt davon ab, wer Lust hat.", "Die Kinder werden ausgelost.", "Nicht Lust, sondern das Los entscheidet."), r("Es werden nur Kinder einer Klasse befragt.", "Die Liste enthält alle Kinder.", "Die Auswahl erfasst die ganze Schule.")] },
  { key: "zufall", good: true, text: (n, N) => `Die Schule nummeriert alle ${fmt(N)} Kinder. Ein Zufallsgenerator wählt ${n} Nummern, diese Kinder werden zu ihrem Schulweg befragt.`, reason: "Der Zufall wählt die Kinder aus.", auswahl: "per Zufallsgenerator aus allen Nummern", ziel: "Kinder der Schule",
    wrong: [r("Zufallsgeneratoren sind ungenau.", "Sie sind für eine faire Auswahl gut geeignet.", "Gerade der Zufall sichert die Auswahl."), r("Es werden nur Kinder befragt, die zur Schule laufen.", "Es entscheidet die Nummer, nicht der Schulweg.", "Die Auswahl ist unabhängig vom Merkmal."), r("Es sind zu viele Kinder.", "Die Anzahl ist kein Problem.", "Mehr Befragte schaden nicht.")] },
  { key: "jede-klasse", good: true, text: (n) => `In jeder Klasse der Schule werden per Los ${n} Kinder ausgewählt und nach ihrem Lieblingsfach gefragt.`, reason: "In jeder Klasse entscheidet das Los.", auswahl: "per Los in jeder Klasse", ziel: "Kinder der Schule",
    wrong: [r("Einige Klassen werden übergangen.", "Jede Klasse ist vertreten.", "Die Auswahl erfasst alle Klassen."), r("Das Los ist unfair.", "Das Los behandelt alle gleich.", "Gerade das Los sichert eine faire Auswahl."), r("Das Lieblingsfach kann man nicht erfragen.", "Das ist gut erfragbar.", "Das Merkmal ist erhebbar.")] },
  { key: "register", good: true, text: (n, N) => `Aus dem Melderegister einer Stadt mit ${fmt(N)} Einträgen werden ${n} Personen per Zufallszahl gewählt und zu ihrem Freizeitverhalten befragt.`, reason: "Das Register enthält alle Einwohner.", auswahl: "per Zufallszahl aus dem Melderegister", ziel: "Einwohner der Stadt",
    wrong: [r("Es sind zu wenige Personen.", "Der Umfang ist hier ausreichend.", "Bei zufälliger Auswahl reicht ein solcher Umfang."), r("Nur Menschen mit Interesse werden gefragt.", "Es entscheidet der Zufall.", "Das Interesse spielt für die Auswahl keine Rolle."), r("Das Register ist unvollständig.", "Es enthält alle Einwohner.", "Es ist eine gute Quelle.")] },
];

function beurteilenL1(rng: Rng): Draft {
  const e = pick(rng, rng() < 0.4 ? GOOD1 : BAD1); // etwa 40 % gute Erhebungen
  const N = pick(rng, [600, 720, 840, 960, 1200]);
  const n = pick(rng, [30, 40, 50, 60, 80]);
  const reason = e.reason;
  const s1 = { ...S("Ist die Erhebung aussagekräftig?", [fixedOne(["ja", "nein"], e.good ? 0 : 1, {
    ja: { msg: "Überlege, wer befragt wird.", why: "Eine Erhebung ist nur dann aussagekräftig, wenn die Auswahl zur ganzen Gruppe passt.", tag: "zu schnell", next: "Frage dich: Wer kommt in der Stichprobe nicht vor?" },
    nein: { msg: "Prüfe, ob die Auswahl wirklich verzerrt ist.", why: "Hier wird zufällig ausgewählt – jedes Kind hat dieselbe Chance.", tag: "zu streng", next: "Wer entscheidet, wer befragt wird?" },
  })], `Prüfe die Auswahl von ${n} Befragten ${e.auswahl}: Steht sie für alle ${e.ziel}?`, e.good ? "Ja: Die Auswahl erfolgt zufällig." : "Nein: Die Auswahl ist verzerrt.",
    [W("Auswahl prüfen", "Bei einer aussagekräftigen Erhebung hat jedes Mitglied der Grundgesamtheit die gleiche Chance."), W("Urteil", e.good ? "Hier entscheidet das Los – die Erhebung ist aussagekräftig." : "Hier bestimmt der Ort bzw. die Selbstauswahl, wer befragt wird – nicht aussagekräftig.")]),
    hintRetry: e.good ? `Beim Befragen ${e.auswahl} entscheidet der Zufall, jedes Mitglied hat die gleiche Chance.` : `Beim Befragen ${e.auswahl} kommen vor allem bestimmte Personen vor. Prüfe, wer dabei fehlt.` };
  const s2 = { ...S("Wähle die passende Begründung.", [pickOne(rng, reason, e.wrong)], `Bei ${n} Befragten: Wer konnte überhaupt in die Auswahl kommen?`, reason,
    [W("Begründung", reason), W("Merke", "Entscheidend ist, wie die Stichprobe entsteht: zufällig oder selbst gewählt.")]),
    hintRetry: `Vergleiche die Befragten ${e.auswahl} mit allen ${e.ziel}. Wer kommt in der Auswahl nicht vor?` };
  return { context: `erhebung-${e.key}`, intro: [P(e.text(n, N))], steps: [s1, s2] };
}

// Stufe 2
interface Fl { key: string; flaw: "klein" | "zeit" | "frage"; text: (n: number, N: number) => string; improve: string; wrongImp: Opt[]; goal?: string }
const FLAWS = [
  "Die Auswahl der Befragten ist nicht zufällig.", "Es werden viel zu wenige Personen befragt.", "Der Zeitpunkt der Befragung ist ungünstig.", "Die Frage ist so formuliert, dass sie lenkt.",
];
const FL: Fl[] = [
  { key: "klein1", flaw: "klein", text: (n, N) => `Aus ${fmt(N)} Kindern werden ${n} per Los befragt, wie viel Taschengeld sie bekommen.`, improve: "Mehr Kinder per Los befragen.", wrongImp: [r("Nur die Kinder der eigenen Klasse befragen.", "Dann fehlen wieder viele Kinder.", "Das macht die Auswahl nicht besser.", "Auswahl"), r("Die Frage kürzer stellen.", "An der Frage liegt es nicht.", "Das Problem ist der geringe Umfang."), r("Die Befragung an einem anderen Tag wiederholen.", "Der Zeitpunkt ist hier nicht das Problem.", "Es sind zu wenige Befragte.")] },
  { key: "klein2", flaw: "klein", text: (n, N) => `Eine Stadt mit ${fmt(N)} Haushalten befragt ${n} zufällig ausgewählte Haushalte zum Stromverbrauch.`, improve: "Mehr Haushalte zufällig auswählen.", wrongImp: [r("Nur Haushalte in der Innenstadt befragen.", "Dann fehlen andere Stadtteile.", "Das verzerrt die Auswahl."), r("Nur Haushalte mit hohem Verbrauch befragen.", "Dann ist die Auswahl nicht mehr zufällig.", "Das verzerrt das Ergebnis."), r("Die Haushalte früher am Tag befragen.", "Der Zeitpunkt ist nicht das Problem.", "Es sind zu wenige Befragte.")] },
  { key: "klein3", flaw: "klein", text: (n, N) => `Aus ${fmt(N)} Fahrgästen einer Buslinie werden ${n} zufällig nach ihrer Zufriedenheit gefragt.`, improve: "Mehr Fahrgäste zufällig befragen.", wrongImp: [r("Nur Stammkunden befragen.", "Stammkunden sind nicht typisch für alle.", "Das verzerrt die Auswahl."), r("Die Fahrgäste nur montags befragen.", "Das schafft ein Zeitproblem.", "Die Stichprobe bleibt klein und wird zusätzlich verzerrt."), r("Die Fahrgäste dürfen selbst entscheiden, ob sie antworten.", "Dann melden sich vor allem Begeisterte oder Verärgerte.", "Das verzerrt die Auswahl.")] },
  { key: "zeit1", flaw: "zeit", text: () => "Die Schule fragt am letzten Ferientag, wie gern die Kinder zur Schule gehen.", improve: "An einem normalen Schultag befragen.", wrongImp: [r("Nur die Klassensprecher befragen.", "Das wäre keine zufällige Auswahl.", "Das Problem ist der Zeitpunkt."), r("Nur Kinder der fünften Klassen befragen.", "Das ändert den Zeitpunkt nicht.", "Der Zeitpunkt bleibt ungünstig."), r("Die Frage länger formulieren.", "Das löst das Zeitproblem nicht.", "Der Zeitpunkt beeinflusst die Antworten.")] },
  { key: "zeit2", flaw: "zeit", text: () => "Eine Umfrage zur Zufriedenheit mit dem Mensaessen findet nur am Tag statt, an dem es Pizza gibt.", improve: "An verschiedenen Tagen befragen.", wrongImp: [r("Nur die Kinder befragen, die Pizza essen.", "Das verzerrt noch stärker.", "Der Zeitpunkt wäre weiter ungünstig."), r("Weniger Kinder befragen.", "Das verbessert nichts.", "Die Schwäche ist der Zeitpunkt."), r("Nur Lehrkräfte befragen.", "Die Zielgruppe wären die Kinder.", "Das Problem ist der Zeitpunkt.")] },
  { key: "zeit3", flaw: "zeit", text: () => "An einem verregneten Januartag wird gefragt, wie gern die Menschen draußen Sport treiben.", improve: "Zu verschiedenen Jahreszeiten befragen.", wrongImp: [r("Nur Sportvereinsmitglieder befragen.", "Das verzerrt die Auswahl.", "Der Zeitpunkt bleibt ungünstig."), r("Noch mehr Menschen am selben Tag befragen.", "Mehr Personen ändern den Zeitpunkt nicht.", "Der Zeitpunkt bleibt ein Problem."), r("Die Frage ändern.", "Das Problem liegt beim Zeitpunkt.", "Die Stimmung bei Regen verzerrt.")] },
  { key: "zeit4", flaw: "zeit", text: () => "Die Stadt fragt Montag um 8 Uhr an der Haltestelle, wie zufrieden die Menschen mit dem Nahverkehr sind.", improve: "Zu verschiedenen Zeiten befragen.", wrongImp: [r("Nur Schülerinnen und Schüler befragen.", "Das verzerrt die Auswahl.", "Der Zeitpunkt bleibt ein Problem."), r("Nur Berufstätige befragen.", "Das verzerrt die Auswahl.", "Der Zeitpunkt bleibt ein Problem."), r("Ein längeres Formular benutzen.", "Das ändert den Zeitpunkt nicht.", "Die Stoßzeit verzerrt die Stimmung.")] },
  { key: "frage1", flaw: "frage", text: () => "Eine Umfrage lautet: „Stimmst du nicht auch zu, dass die Mensa viel besser sein sollte?“", improve: "Neutral nach der Zufriedenheit fragen.", wrongImp: [r("Mehr Kinder mit derselben Frage befragen.", "Die Frage bleibt verzerrt.", "Die Formulierung beeinflusst die Antwort."), r("Die Frage nur am Vormittag stellen.", "Der Zeitpunkt ist hier nicht das Problem.", "Die Formulierung ist das Problem."), r("Die Frage als Ja-Nein-Frage stellen.", "Das ändert an der Beeinflussung nichts.", "Die Frage ist suggestiv.")] },
  { key: "frage2", flaw: "frage", text: () => "Eine Umfrage fragt: „Bist du auch der Meinung, dass Hausaufgaben abgeschafft werden müssen?“", improve: "Neutral nach der Menge fragen.", wrongImp: [r("Nur die Kinder befragen, die viele Hausaufgaben haben.", "Das verzerrt zusätzlich.", "Die Formulierung bleibt problematisch."), r("Die Umfrage am Wochenende machen.", "Das ändert an der Formulierung nichts.", "Die Frage bleibt suggestiv."), r("Nur Lehrkräfte befragen.", "Dann wird eine andere Gruppe befragt.", "Die Frage bleibt suggestiv.")] },
  { key: "klein4", flaw: "klein", text: (n, N) => `Aus ${fmt(N)} Jugendlichen werden ${n} per Los nach ihrer Lieblingsserie gefragt.`, improve: "Mehr Jugendliche per Los befragen.", wrongImp: [r("Nur Jugendliche befragen, die viel streamen.", "Das verzerrt die Auswahl.", "Das Problem ist der geringe Umfang."), r("Die Frage ausführlicher stellen.", "An der Frage liegt es nicht.", "Es sind zu wenige Befragte."), r("Die Befragung nachts durchführen.", "Der Zeitpunkt ist nicht das Problem.", "Es sind zu wenige Befragte.")] },
  { key: "zeit5", flaw: "zeit", text: () => "Die Umfrage zur Fahrradnutzung wird nur an einem heißen Sommertag durchgeführt.", improve: "Zu verschiedenen Jahreszeiten befragen.", wrongImp: [r("Nur Menschen mit Fahrrad befragen.", "Das verzerrt die Auswahl.", "Der Zeitpunkt bleibt ungünstig."), r("Noch mehr Personen am selben Tag befragen.", "Mehr Personen ändern den Zeitpunkt nicht.", "Der Zeitpunkt bleibt ein Problem."), r("Den Fragebogen kürzen.", "Das löst das Zeitproblem nicht.", "Das Wetter beeinflusst die Antworten.")] },
  { key: "frage3", flaw: "frage", text: () => "Eine Umfrage lautet: „Finden Sie nicht auch, dass der Schulhof dringend größer werden muss?“", improve: "Neutral nach der Größe fragen.", wrongImp: [r("Mehr Personen mit derselben Frage befragen.", "Die Frage bleibt verzerrt.", "Die Formulierung beeinflusst die Antwort."), r("Nur Eltern befragen.", "Dann wird eine andere Gruppe befragt.", "Die Frage bleibt suggestiv."), r("Die Umfrage am Wochenende durchführen.", "Das ändert an der Formulierung nichts.", "Die Frage bleibt suggestiv.")] },
];
const FL_PROBLEM_NOTE: Record<string, string> = {
  [FLAWS[0]]: "Hier wird zufällig bzw. neutral ausgewählt.",
  [FLAWS[1]]: "Der Umfang ist hier nicht das Problem.",
  [FLAWS[2]]: "Der Zeitpunkt ist hier nicht das Problem.",
  [FLAWS[3]]: "Die Frage ist hier nicht das Problem.",
};

// Stufe 2: passende Erhebungsfrage
interface Qs { key: string; goal: string; thema: string; good: string; bad: { text: string; msg: string; why: string }[]; quant: boolean }
const QS: Qs[] = [
  { key: "schlaf", goal: "Die Schule möchte wissen, wie viele Stunden ihre Kinder durchschnittlich schlafen.", thema: "der Schlafdauer", good: "Wie viele Stunden schläfst du in einer Nacht?", quant: true, bad: [{ text: "Schläfst du genug?", msg: "Das ist eine Ja-Nein-Frage ohne Zahl.", why: "Für einen Durchschnitt braucht man Zahlenwerte." }, { text: "Schläfst du lieber lang oder kurz?", msg: "Das liefert keine Stundenzahl.", why: "Gefragt ist die Dauer, nicht die Vorliebe." }, { text: "Bist du morgens oft müde?", msg: "Das fragt nach etwas anderem.", why: "Müdigkeit ist nicht die Schlafdauer." }] },
  { key: "taschengeld", goal: "Eine Klasse möchte das durchschnittliche Taschengeld pro Monat bestimmen.", thema: "dem Taschengeld", good: "Wie viel Taschengeld bekommst du im Monat (in Euro)?", quant: true, bad: [{ text: "Bekommst du genug Taschengeld?", msg: "Das liefert keinen Geldbetrag.", why: "Für einen Durchschnitt braucht man Zahlen." }, { text: "Bekommst du mehr als deine Freunde?", msg: "Das ist ein Vergleich, kein Betrag.", why: "Ein Durchschnitt braucht Beträge." }, { text: "Wofür gibst du dein Taschengeld aus?", msg: "Das fragt nach der Verwendung.", why: "Gefragt ist der Betrag." }] },
  { key: "handy", goal: "Der Jahrgang will die mittlere tägliche Handyzeit bestimmen.", thema: "der Handyzeit", good: "Wie viele Minuten bist du an einem normalen Tag am Handy?", quant: true, bad: [{ text: "Bist du viel am Handy?", msg: "Das lässt sich nicht als Zahl auswerten.", why: "„Viel“ ist für jede Person etwas anderes." }, { text: "Hast du ein Handy?", msg: "Das fragt nicht nach der Zeit.", why: "Gefragt ist die Dauer." }, { text: "Welches Handy hast du?", msg: "Das fragt nach dem Gerät.", why: "Gefragt ist die Dauer." }] },
  { key: "sport", goal: "Der Verein möchte wissen, wie viele Stunden seine Mitglieder pro Woche trainieren.", thema: "der Trainingszeit", good: "Wie viele Stunden trainierst du pro Woche?", quant: true, bad: [{ text: "Trainierst du gern?", msg: "Das liefert keine Stundenzahl.", why: "Für einen Durchschnitt braucht man Zahlen." }, { text: "Trainierst du mehr als früher?", msg: "Das ist ein Vergleich, kein Wert.", why: "Gefragt ist die Dauer." }, { text: "Welche Sportart trainierst du?", msg: "Das fragt nach der Sportart.", why: "Gefragt ist die Dauer." }] },
];

function beurteilenL2(rng: Rng): Draft {
  if (rng() < 0.3) {
    const q = pick(rng, QS);
    const s1 = { ...S("Wähle die Frage, die zum Ziel passt.", [pickOne(rng, q.good, q.bad.map((b) => ({ text: b.text, msg: b.msg, why: b.why, tag: "passt nicht" })))],
      `Welche der 4 Fragen nach ${q.thema} liefert eine Zahl als Antwort?`, `Passend ist: ${q.good}`, [W("Ziel klären", q.goal), W("Antwortart", "Für einen Mittelwert braucht man eine Zahl als Antwort – eine Ja-Nein-Antwort reicht nicht.")]),
      hintRetry: `Streiche zuerst alle Fragen, die man mit „ja“ oder „nein“ beantwortet. Bei welcher der übrigen kann jede Person eine Zahl nennen, die du für den Durchschnitt brauchst?` };
    const s2 = S("Um welche Art Merkmal handelt es sich?", [pickOne(rng, "quantitativ (Zahlenwerte)", [{ text: "qualitativ (Kategorien)", msg: "Die Antwort ist eine Zahl.", why: "Qualitative Merkmale haben Kategorien wie Farben oder Sportarten.", tag: "verwechselt" }], 2)],
      `Schau dir die gewählte Frage an: Erwartet sie eine Zahl oder eine Kategorie als Antwort?`, "Die Antwort ist eine Zahl mit Einheit – ein quantitatives Merkmal.",
      [W("Antwort prüfen", "Die Antwort besteht aus Zahlen mit Einheit."), W("Einordnen", "Zahlenwerte bilden ein quantitatives Merkmal, Kategorien ein qualitatives.")]);
    return { context: `frage-${q.key}`, intro: [P(q.goal)], steps: [s1, s2] };
  }
  const f = pick(rng, FL);
  const N = pick(rng, [600, 900, 1200, 2400, 3000, 5000]);
  const n = f.flaw === "klein" ? pick(rng, [5, 8, 10, 12]) : 50;
  const correctFlaw = FLAWS[f.flaw === "klein" ? 1 : f.flaw === "zeit" ? 2 : 3];
  const s1 = { ...S("Was ist die Schwäche der Erhebung?", [pickOne(rng, correctFlaw, FLAWS.filter((x) => x !== correctFlaw).map((x) => r(x, FL_PROBLEM_NOTE[x], "Prüfe der Reihe nach: Auswahl, Umfang, Zeitpunkt, Formulierung.", "nicht die Schwäche")), 4)],
    f.flaw === "klein" ? `Prüfe die Erhebung mit ${n} Befragten von ${N}: Auswahl, Umfang, Zeitpunkt, Formulierung.` : `Gehe die Erhebung durch: Auswahl, Umfang, Zeitpunkt, Formulierung. Was ist die Schwäche?`, correctFlaw, [W("Erhebung prüfen", "Gehe die vier Punkte durch: Auswahl, Umfang, Zeitpunkt, Formulierung."), W("Schwäche", correctFlaw)]),
    hintRetry: f.flaw === "klein" ? `Vergleiche ${n} Befragte mit ${fmt(N)} insgesamt. Können so wenige für alle sprechen?` : f.flaw === "zeit" ? `Achte darauf, wann befragt wird. Würden die Antworten an einem anderen Tag genauso ausfallen?` : `Lies die Frage Wort für Wort. Schiebt sie dich schon zu einer bestimmten Antwort?` };
  const s2 = { ...S("Wie lässt sich die Erhebung verbessern?", [pickOne(rng, f.improve, f.wrongImp, 4)], f.flaw === "klein" ? `Bleib bei der Schwäche mit ${n} von ${N}. Welche Änderung behebt genau sie?` : `Welche Änderung behebt genau die gefundene Schwäche?`, f.improve, [W("Schwäche beheben", correctFlaw), W("Verbesserung", f.improve)]),
    hintRetry: `Die Schwäche ist: ${correctFlaw} Welche Änderung behebt genau diesen Punkt?` };
  return { context: `erhebung2-${f.key}`, intro: [P(f.text(n, N))], steps: [s1, s2] };
}

// Stufe 3
interface Pair { key: string; goal: string; good: (n: number) => string; bad: (n: number) => string; reasonGood: string; wrong: Opt[] }
const PAIRS: Pair[] = [
  { key: "musik", goal: "Die Schule möchte die Lieblingsmusik aller Kinder herausfinden.", good: (n) => `${fmt(n)} Kinder werden aus der Schülerliste ausgelost`, bad: (n) => `${fmt(n)} Kinder klicken freiwillig auf einen Online-Link`, reasonGood: "Beim Los hat jedes Kind dieselbe Chance.",
    wrong: [r("Mehr Teilnehmende sind immer besser.", "Mehr Teilnehmende sind nicht automatisch besser, wenn sie sich selbst auswählen.", "Bei Selbstauswahl sind vor allem Interessierte dabei.", "Umfang statt Auswahl"), r("Online-Umfragen sind immer falsch.", "Online ist nicht das Problem; entscheidend ist die Selbstauswahl.", "Freiwillige sind nicht zufällig.", "zu pauschal"), r("Kleine Stichproben sind genauer.", "Das stimmt so nicht.", "Es kommt auf die Art der Auswahl an.", "Fehlschluss")] },
  { key: "sport", goal: "Ein Verein möchte die Zufriedenheit aller Mitglieder erfahren.", good: (n) => `${fmt(n)} Mitglieder werden per Zufallszahl aus der Mitgliederliste gewählt`, bad: (n) => `${fmt(n)} Mitglieder füllen einen Zettel am Vereinsheim aus`, reasonGood: "Die Auswahl erfasst alle Mitglieder.",
    wrong: [r("Wer am Vereinsheim ist, kennt den Verein besser.", "Das macht die Auswahl nicht besser.", "Die Anwesenden sind nicht typisch für alle.", "falsche Begründung"), r("Mehr Zettel bedeuten ein besseres Ergebnis.", "Mehr Zettel helfen nicht, wenn nur Anwesende antworten.", "Die Auswahl bleibt verzerrt.", "Umfang statt Auswahl"), r("Das Ergebnis ist bei beiden gleich.", "Die Auswahl unterscheidet sich.", "Die Methoden sind nicht gleichwertig.", "zu pauschal")] },
  { key: "handy", goal: "Die Schule möchte wissen, wie lange die Kinder täglich am Handy sind.", good: (n) => `${fmt(n)} Kinder werden aus allen Klassen zufällig gezogen`, bad: (n) => `${fmt(n)} Kinder aus den beiden Klassen der Informatik-AG werden befragt`, reasonGood: "Die Kinder stammen aus allen Klassen.",
    wrong: [r("Die Informatik-AG kennt sich mit Handys aus.", "Das macht die Auswahl nicht besser.", "Die AG-Kinder sind nicht typisch.", "falsche Begründung"), r("Je größer die Gruppe, desto besser.", "Die Größe allein reicht nicht.", "Die Auswahl muss stimmen.", "Umfang statt Auswahl"), r("Beide Gruppen sind gleich gut.", "Nur eine Gruppe bildet die Schule ab.", "Die andere ist verzerrt.", "zu pauschal")] },
  { key: "mensa", goal: "Die Mensa möchte die Zufriedenheit aller Essensgäste erfassen.", good: (n) => `Jeder zehnte Gast an der Kasse wird gefragt (insgesamt ${fmt(n)} Gäste)`, bad: (n) => `${fmt(n)} Gäste, die sich über das Essen beschwert haben, werden befragt`, reasonGood: "Die Regel ignoriert die Meinung.",
    wrong: [r("Wer sich beschwert hat, kennt das Essen genau.", "Das erfasst nur die Unzufriedenen.", "Die Auswahl hängt von der Meinung ab.", "falsche Begründung"), r("Beschwerden sind ein guter Maßstab für alle.", "Sie sind nicht typisch für alle.", "Die Auswahl ist verzerrt.", "falsche Begründung"), r("Die Zahl der Befragten entscheidet allein.", "Die Auswahl entscheidet.", "Nicht die Zahl allein.", "Umfang statt Auswahl")] },
  { key: "fahrrad", goal: "Die Stadt möchte wissen, wie viele Einwohnerinnen und Einwohner regelmäßig Rad fahren.", good: (n) => `${fmt(n)} Personen werden per Zufall aus dem Melderegister gewählt`, bad: (n) => `${fmt(n)} Personen werden an einem Radweg befragt`, reasonGood: "Das Register enthält alle Einwohner.",
    wrong: [r("Am Radweg sind die Menschen ehrlicher.", "Das macht die Auswahl nicht besser.", "Am Radweg sind vor allem Radfahrende.", "falsche Begründung"), r("Je mehr Personen, desto besser.", "Die Auswahl bleibt verzerrt.", "Mehr Personen am Radweg helfen nicht.", "Umfang statt Auswahl"), r("Das Register ist zu ungenau.", "Es ist eine gute Quelle.", "Es enthält alle.", "falsche Begründung")] },
  { key: "eis", goal: "Ein Eisladen möchte wissen, welche Sorte die Einwohner am liebsten mögen.", good: (n) => `${fmt(n)} zufällig ausgewählte Einwohner werden angerufen`, bad: (n) => `${fmt(n)} Kundinnen und Kunden im Laden werden befragt`, reasonGood: "Auch Menschen ohne Ladenbesuch kommen vor.",
    wrong: [r("Kunden im Laden kennen das Eis besser.", "Das macht die Auswahl nicht besser.", "Es fehlen alle, die nicht im Laden sind.", "falsche Begründung"), r("Mehr Kunden im Laden reichen aus.", "Mehr Kunden lösen das Problem nicht.", "Die Auswahl bleibt verzerrt.", "Umfang statt Auswahl"), r("Telefonumfragen sind immer besser.", "Es kommt auf die Auswahl an.", "Nicht das Telefon zählt.", "zu pauschal")] },
  { key: "serie", goal: "Ein Streamingdienst möchte wissen, welche Serie seine Kundschaft am liebsten sieht.", good: (n) => `${fmt(n)} Kundinnen und Kunden werden per Zufall aus der Kundenliste gewählt`, bad: (n) => `${fmt(n)} Personen klicken auf eine Umfrage auf der Startseite`, reasonGood: "Zufällig gewählte Kunden stehen für alle.",
    wrong: [r("Wer auf der Startseite klickt, kennt die Serien besser.", "Das macht die Auswahl nicht besser.", "Wer klickt, hat meist eine starke Meinung.", "falsche Begründung"), r("Mehr Klicks ergeben ein genaueres Ergebnis.", "Mehr Klicks helfen bei Selbstauswahl nicht.", "Die Auswahl bleibt verzerrt.", "Umfang statt Auswahl"), r("Beide Erhebungen sind gleich gut.", "Die Auswahl unterscheidet sich.", "Die Methoden sind nicht gleichwertig.", "zu pauschal")] },
  { key: "buecher", goal: "Eine Stadt möchte wissen, wie viele Bücher ihre Einwohner im Jahr lesen.", good: (n) => `${fmt(n)} Einwohner werden per Zufall aus dem Melderegister gewählt`, bad: (n) => `${fmt(n)} Besucher der Stadtbibliothek werden befragt`, reasonGood: "Auch Wenigleser stehen im Register.",
    wrong: [r("In der Bibliothek kennen die Leute ihre Lesezahlen besser.", "Das macht die Auswahl nicht besser.", "Dort sind vor allem Vielleser.", "falsche Begründung"), r("Mehr Befragte in der Bibliothek reichen aus.", "Mehr Befragte lösen das Problem nicht.", "Die Auswahl bleibt verzerrt.", "Umfang statt Auswahl"), r("Melderegister sind immer ungenau.", "Sie enthalten alle Einwohner.", "Sie sind eine gute Quelle.", "zu pauschal")] },
  { key: "lehrkraefte", goal: "Die Landesschulbehörde möchte die Zufriedenheit aller Lehrkräfte des Landes mit der Unterrichtsversorgung erfahren.", good: (n) => `${fmt(n)} Lehrkräfte werden per Los aus der Landesliste gezogen`, bad: (n) => `${fmt(n)} Lehrkräfte tragen sich freiwillig in eine Online-Liste ein`, reasonGood: "Beim Los hat jede Lehrkraft dieselbe Chance.",
    wrong: [r("Wer sich einträgt, kennt die Versorgung besser.", "Das macht die Auswahl nicht besser.", "Es melden sich vor allem Unzufriedene.", "falsche Begründung"), r("Mehr Einträge bedeuten ein besseres Ergebnis.", "Mehr Einträge helfen bei Selbstauswahl nicht.", "Die Auswahl bleibt verzerrt.", "Umfang statt Auswahl"), r("Eine Liste ist immer genauer als ein Los.", "Es kommt auf die Auswahl an.", "Nicht die Liste zählt.", "zu pauschal")] },
];

const PLAN = [
  ["Die Fragestellung klären", "Das Ziel der Untersuchung festlegen", "Klären, was herausgefunden werden soll"],
  ["Merkmal und Grundgesamtheit festlegen", "Festlegen, wer untersucht wird und was erfasst wird", "Grundgesamtheit und Merkmal bestimmen"],
  ["Die Stichprobe zufällig auswählen", "Die Befragten durch Zufall auswählen", "Die Stichprobe durch Los oder Zufallszahlen ziehen"],
  ["Die Daten erheben", "Die Befragung durchführen", "Die Messwerte erfassen"],
  ["Die Ergebnisse auswerten und darstellen", "Die Daten in Tabellen und Diagrammen auswerten", "Die Ergebnisse auswerten und deuten"],
];

function beurteilenL3(rng: Rng): Draft {
  if (rng() < 0.3) {
    const variants = PLAN.map((v) => pick(rng, v));
    const order = shuffle(rng, variants.map((_, i) => i));
    const answer = variants.map((_, i) => order.indexOf(i));
    const mistakes = [
      { order: swapOrder(order, 2, 3), message: "Zuerst wählst du die Stichprobe aus, dann erhebst du die Daten.", why: "Ohne Stichprobe weiß man nicht, wer befragt wird." },
      { order: swapOrder(order, 0, 1), message: "Zuerst muss das Ziel klar sein, dann legst du Merkmal und Grundgesamtheit fest.", why: "Das Ziel bestimmt, was untersucht wird." },
    ];
    const step = { ...S("Bringe die Schritte einer Erhebung in die richtige Reihenfolge.", [{ t: "sort", items: order.map((i) => variants[i]), answer, direction: "der erste Schritt zuerst", mistakes }],
      "Was muss bekannt sein, bevor man jemanden befragen kann?", variants.join(" → "),
      [W("Planen", "Zuerst klären, was herausgefunden werden soll, dann Merkmal und Grundgesamtheit festlegen."), W("Durchführen", "Danach die Stichprobe ziehen, die Daten erheben und zuletzt auswerten.")]),
      hintRetry: `Beginne mit dem Schritt, der das Ziel der Untersuchung festlegt. Frage dann, wer untersucht wird.` };
    const right = variants[2];
    const step2 = { ...S("Welcher Schritt schützt vor einer verzerrten Stichprobe?", [pickOne(rng, right, [
      { text: variants[3], msg: "Das Erheben selbst verändert die Auswahl nicht.", why: "Verzerrt wird die Stichprobe schon bei der Auswahl.", tag: "Erheben" },
      { text: variants[4], msg: "Die Auswertung kommt erst am Ende.", why: "Eine verzerrte Stichprobe lässt sich durch die Auswertung nicht reparieren.", tag: "Auswerten" },
      { text: variants[0], msg: "Die Fragestellung klärt das Ziel, nicht die Auswahl.", why: "Die Auswahl der Befragten entscheidet über die Verzerrung.", tag: "Fragestellung" },
    ])], "Wann entscheidet sich, wer befragt wird?", right, [W("Auswahl", "Wer befragt wird, entscheidet sich bei der Stichprobenauswahl."), W("Zufall", "Zufällige Auswahl gibt jedem die gleiche Chance.")]),
      hintRetry: `Die Auswahl der Befragten entscheidet über die Verzerrung. Prüfe, welcher Schritt genau diese Auswahl betrifft.` };
    return { context: "plan-sortieren", steps: [step, step2] };
  }
  const p = pick(rng, PAIRS);
  const nGood = pick(rng, [150, 200, 300, 400, 500]);
  const nBad = Math.round(nGood * pick(rng, [0.4, 0.5, 0.6, 0.75, 0.75, 1, 1.5, 2, 2.5, 3]));
  const goodIsA = rng() < 0.5;
  const textA = goodIsA ? p.good(nGood) : p.bad(nBad);
  const textB = goodIsA ? p.bad(nBad) : p.good(nGood);
  const s1 = { ...S("Welche Erhebung ist aussagekräftiger?", [fixedOne(["Erhebung A", "Erhebung B"], goodIsA ? 0 : 1, {
    [goodIsA ? "Erhebung B" : "Erhebung A"]: { msg: "Nicht die Zahl der Teilnehmenden, sondern die Art der Auswahl entscheidet.", why: "Nicht die Zahl, sondern die Art der Auswahl entscheidet.", tag: "größere Zahl", next: "Wer hat in jeder Erhebung eine Chance, ausgewählt zu werden?" } })],
    `Bei ${nGood} und ${nBad} Befragten: Wer hat in A und wer in B eine Chance, ausgewählt zu werden?`, goodIsA ? "Erhebung A" : "Erhebung B",
    [W("Beide Erhebungen vergleichen", `A: ${textA}. B: ${textB}.`), W("Entscheidung", "Eine zufällige Auswahl ist aussagekräftiger als eine, bei der nur bestimmte Personen vorkommen oder sich selbst melden – unabhängig davon, wie viele Personen befragt werden.")]),
    hintRetry: `Vergleiche bei A und B, wer überhaupt ausgewählt werden kann. Die Zahl ${nGood} gegen ${nBad} entscheidet nicht allein.` };
  const s2 = { ...S("Wähle die passende Begründung.", [pickOne(rng, p.reasonGood, p.wrong)], `Achte auf die Auswahl von ${nGood} und ${nBad} Personen: Wer kam in die Stichprobe, wer nicht?`, p.reasonGood, [W("Auswahl prüfen", p.reasonGood), W("Merke", "Eine größere Stichprobe verbessert eine verzerrte Auswahl nicht.")]),
    hintRetry: `Frage bei beiden: Wer kann in die Stichprobe kommen, und wer nie? Ort oder Selbstauswahl lässt viele weg.` };
  return { context: `vergleich-${p.key}`, intro: [P(p.goal), P(`Erhebung A: ${textA}.`), P(`Erhebung B: ${textB}.`)], steps: [s1, s2] };
}

/** Reihenfolge, in der die Kärtchen i und j der Lösung getauscht sind (Kärtchen-Indizes in Zielreihenfolge) */
function swapOrder(order: number[], i: number, j: number): number[] {
  // order[k] = Index des Kärtchens an Position k der gemischten Liste; Lösung: Kärtchen 0,1,2,3,4 in dieser Reihenfolge
  const target = [0, 1, 2, 3, 4];
  [target[i], target[j]] = [target[j], target[i]];
  return target.map((card) => order.indexOf(card));
}

const beurteilen = block("stat-erhebung-beurteilen", (level, rng) => (level === 1 ? beurteilenL1(rng) : level === 2 ? beurteilenL2(rng) : beurteilenL3(rng)));

// ===========================================================================
// stat-haeufigkeitstabelle
// ===========================================================================

const pct = (x: number) => clean(x * 100);

function tab3(heads: string[], rows: Inline[][][]): Content {
  return tbl(heads.map((h) => [h]), rows);
}

const haeufigkeit = block("stat-haeufigkeitstabelle", (level, rng) => {
  const f = pick(rng, FREQ);
  const n = level === 1 ? 20 : level === 2 ? pick(rng, [20, 25, 40, 50]) : pick(rng, [25, 40, 50]);
  const k = f.labels.length;
  const c = counts(rng, n, f.weights, (x) => (level !== 2 || n !== 40 || x.every((v) => v % 2 === 0)) && Math.max(...x) <= (k >= 5 ? n * 0.6 : n));
  const unit = f.unit;
  if (level === 1) {
    const list = urliste(rng, f.labels, c);
    const rows = f.labels.map((lab, i) => [[lab], [G(c[i], { wrong: [
      { v: c[i] + 1, msg: "Eins zu viel gezählt.", why: "Beim Auszählen ist ein Wert doppelt gezählt worden.", tag: "zu viel gezählt", rule: "Hake jeden Wert der Urliste genau einmal ab.", short: "Zähle noch einmal und hake jeden Wert ab." },
      { v: c[i] - 1, msg: "Eins zu wenig gezählt.", why: "Beim Auszählen ist ein Wert übersehen worden.", tag: "zu wenig gezählt", rule: "Hake jeden Wert der Urliste genau einmal ab.", short: "Zähle noch einmal und hake jeden Wert ab." },
      ...(f.values ? [{ v: f.values[i], msg: "Das ist die Ausprägung, nicht ihre Häufigkeit.", why: "Gezählt wird, wie oft die Ausprägung vorkommt.", tag: "Wert statt Anzahl" }] : []),
    ] })]]);
    const s1 = { ...S("Zähle aus und trage die absoluten Häufigkeiten ein.", [P(`Urliste (${f.intro}):`), P({ bold: list.join(", ") }), tab3([f.head, "absolute Häufigkeit"], rows)],
      `Zähle, wie oft ${f.labels[0]} und ${f.labels[k - 1]} in der Liste stehen. Hake dabei jeden Wert genau einmal ab.`, f.labels.map((l, i) => `${l}: ${c[i]}`).join(" · "),
      [W("Auszählen", "Zähle für jede Ausprägung, wie oft sie in der Urliste vorkommt."), W("Ergebnis", "Die absoluten Häufigkeiten stehen in der Tabelle.", f.labels.map((l, i) => `${l}: ${c[i]}`).join(" · "))]),
      hintRetry: `Nimm zuerst ${f.labels[0]}: Gehe die ${n} Werte der Urliste durch und setze bei jedem Treffer einen Haken.` };
    const s2 = { ...S("Kontrolle: Wie viele Werte sind es insgesamt?", [P("Summe der absoluten Häufigkeiten: ", G(n, { wrong: [{ v: k, msg: `Das ist die Anzahl der Zeilen.`, why: "Die Summe zählt alle Werte der Urliste, nicht die Ausprägungen.", tag: "Zeilen gezählt" }] }))],
      `Was muss die Summe der Häufigkeiten ergeben, wenn alle Einträge erfasst sind?`, `Summe = ${c.join(" + ")} = ${n} = n.`,
      [W("Addieren", "Addiere alle absoluten Häufigkeiten.", c.join(" + ") + ` = ${n}`), W("Kontrolle", "Die Summe ist der Umfang n der Urliste. Stimmt sie nicht, hast du dich verzählt.")]),
      hintRetry: `Addiere die Häufigkeiten der Tabelle, zum Beispiel ${fmt(c[0])} und ${fmt(c[1])}.` };
    return { context: `haeufig-${f.key}`, steps: [s1, s2] };
  }
  if (level === 2) {
    const head2 = [f.head, "absolute Häufigkeit"];
    const s1 = { ...S("Bestimme die Anzahl n aller Werte.", [P(f.intro + " – absolute Häufigkeiten:"), tab3(head2, f.labels.map((l, i) => [[l], [fmt(c[i])]])), P("n = ", G(n, { wrong: [{ v: k, msg: "Das ist die Anzahl der Zeilen.", why: "n ist die Summe aller absoluten Häufigkeiten.", tag: "Zeilen gezählt" }, { v: Math.max(...c), msg: "Das ist nur die größte Häufigkeit.", why: "n ist die Summe aller Häufigkeiten.", tag: "größter Wert" }] }))],
      `Addiere die Häufigkeiten in der Tabelle, zum Beispiel ${fmt(c[0])} und ${fmt(c[1])}.`, `n = ${c.join(" + ")} = ${n}.`, [W("Addieren", "n ist die Summe aller absoluten Häufigkeiten.", c.join(" + ") + ` = ${n}`), W("Ergebnis", `Es wurden ${n} ${unit} erfasst.`)]),
      hintRetry: `Die Tabelle hat ${k} Zeilen. Addiere ihre Häufigkeiten von oben nach unten.` };
    const rows = f.labels.map((l, i) => [[l], [fmt(c[i])], [G(pct(c[i] / n), { unit: "%", decimal: true, wrong: [
      { v: c[i], msg: "Das ist die absolute Häufigkeit.", why: "Die relative Häufigkeit teilt die Anzahl durch n und gibt sie in Prozent an.", tag: "absolut statt relativ", rule: "relative Häufigkeit = absolute Häufigkeit : n", short: `Teile ${c[i]} durch ${n}.` },
      { v: clean(c[i] / n), msg: "Das ist der Anteil als Dezimalzahl.", why: "Verlangt ist Prozent: Mit 100 multiplizieren.", tag: "Dezimalzahl", short: "Gib den Anteil in Prozent an." },
    ] })]]);
    const s2 = { ...S("Berechne die relativen Häufigkeiten in Prozent.", [P(`n = ${n}`), tab3([f.head, "absolute Häufigkeit", "relative Häufigkeit"], rows)],
      `Bei n = ${n}: Welche Zahl gehört unter den Bruch, wenn du aus ${fmt(c[0])} einen Anteil machst?`, f.labels.map((l, i) => `${l}: ${c[i]} : ${n} = ${fmt(pct(c[i] / n))} %`).join(" · "),
      [W("Formel", "Relative Häufigkeit = absolute Häufigkeit : n.", `n = ${n}`), W("Umrechnen", "Der Anteil wird in Prozent angegeben (mit 100 multiplizieren).", `${c[0]} : ${n} = ${fmt(pct(c[0] / n))} %`), W("Kontrolle", "Alle Prozentwerte ergeben zusammen 100 %.")]),
      hintRetry: `Nimm die Zeile ${f.labels[0]}: Teile ihre absolute Häufigkeit durch n = ${n}.` };
    const s3 = S("Warum ergeben die relativen Häufigkeiten zusammen 1?", [P(`n = ${n}`), pickOne(rng, "Weil jede Beobachtung genau einmal gezählt wird: Die Anteile zusammen sind das Ganze.", [
      { text: "Weil jede Ausprägung gleich oft vorkommt.", msg: "Die Ausprägungen kommen unterschiedlich oft vor.", why: "Für die Summe 1 ist die Verteilung egal.", tag: "gleich oft" },
      { text: "Weil jede relative Häufigkeit höchstens 1 ist.", msg: "Das allein erklärt die Summe nicht.", why: "Einzelne Anteile sind kleiner als 1; zusammen ergeben sie trotzdem 1.", tag: "keine Begründung" },
    ], 3)],
      `Die Anteile beschreiben alle ${n} Einzelwerte zusammen. Was ergibt sich, wenn du sie addierst?`,
      "Jeder der n Werte steckt in genau einem Anteil; die Anteile zusammen sind das Ganze.",
      [W("Anteile", "Jeder Wert gehört zu genau einer Ausprägung.", `${c.join(" + ")} = ${n} Werte`), W("Summe", `Summe der Anteile = (${c.join(" + ")}) : ${n} = 1.`)]);
    return { context: `haeufig-${f.key}`, steps: [s1, s2, s3] };
  }
  // Stufe 3: gemischt, Dezimalzahlen
  const rowsN = f.labels.length;
  const relGiven = retry(() => {
    const m = f.labels.map(() => rng() < 0.5);
    return m.some((x) => x) && m.some((x) => !x) ? m : null;
  });
  const rows3 = f.labels.map((l, i) => {
    const absG = G(c[i], { wrong: [{ v: clean(c[i] / n), msg: "Das ist der Anteil.", why: "Gesucht ist die absolute Häufigkeit: Anteil mal n.", tag: "relativ statt absolut" }, { v: c[i] + 1, msg: "Rechne noch einmal genau.", why: "Anteil mal n = " + n + ".", tag: "falsch gerechnet" }, { v: c[i] - 1, msg: "Rechne noch einmal genau.", why: "Anteil mal n = " + n + ".", tag: "falsch gerechnet" }] });
    const relG = G(clean(c[i] / n), { decimal: true, wrong: [{ v: c[i], msg: "Das ist die absolute Häufigkeit.", why: "Die relative Häufigkeit teilt durch n.", tag: "absolut statt relativ" }, { v: pct(c[i] / n), msg: "Das ist der Anteil in Prozent.", why: "Verlangt ist die Dezimalzahl: Prozent durch 100.", tag: "Prozent statt Dezimalzahl" }] });
    return [[l], relGiven[i] ? [absG] : [fmt(c[i])], relGiven[i] ? [fmt(clean(c[i] / n))] : [relG]];
  });
  // Die Lücken stehen je Zeile in einer Spalte: relGiven = relative Häufigkeit angegeben, absolute gesucht
  const s1 = { ...S("Ergänze die fehlenden Werte.", [P(`${f.intro}: ${n} ${unit}. Die relative Häufigkeit ist als Dezimalzahl angegeben.`), tab3([f.head, "absolute Häufigkeit", "relative Häufigkeit"], rows3)],
    `In jeder Zeile ist einer der beiden Werte gegeben; n = ${n}. Wie kommst du vom einen zum anderen?`, f.labels.map((l, i) => `${l}: ${c[i]} ↔ ${fmt(clean(c[i] / n))}`).join(" · "),
    [W("Zusammenhang", "relative Häufigkeit = absolute Häufigkeit : n, also absolute = relative · n.", `n = ${n}`), W("Ergänzen", "Rechne je Zeile in die gesuchte Richtung.", `${c[0]} : ${n} = ${fmt(clean(c[0] / n))}`)]),
    hintRetry: relGiven[0]
      ? `In der Zeile ${f.labels[0]} ist die relative Häufigkeit ${fmt(clean(c[0] / n))} gegeben. Multipliziere sie mit n = ${n}.`
      : `In der Zeile ${f.labels[0]} ist die absolute Häufigkeit ${fmt(c[0])} gegeben. Teile sie durch n = ${n}.` };
  const s2 = { ...S("Kontrolle: Welche Summe müssen die relativen Häufigkeiten haben?", [P("Summe der relativen Häufigkeiten: ", G(1, { decimal: false, wrong: [{ v: 100, msg: "Das ist die Summe in Prozent.", why: "Hier sind die relativen Häufigkeiten Dezimalzahlen.", tag: "Prozent" }, { v: n, msg: "Das ist die Summe der absoluten Häufigkeiten.", why: "Die relativen Häufigkeiten ergeben zusammen 1.", tag: "absolut" }] }))],
    `Addiere gedanklich alle Anteile der Tabelle. Welche Dezimalzahl steht für das Ganze?`, "Die relativen Häufigkeiten ergeben zusammen 1.", [W("Gesetz", "Alle Anteile zusammen ergeben das Ganze."), W("Ergebnis", "Als Dezimalzahl ist das Ganze 1.")]),
    hintRetry: `Zähle die Anteile der Tabelle zusammen. In der Zeile ${f.labels[0]} steht ${fmt(clean(c[0] / n))}, dazu kommen die übrigen.` };
  void rowsN;
  return { context: `haeufig-${f.key}`, steps: [s1, s2] };
});

// ===========================================================================
// stat-saeulen-lesen
// ===========================================================================

const SAEULEN = [
  { key: "verkehr", title: "Verkehrsmittel auf dem Schulweg", labels: ["Bus", "Fahrrad", "zu Fuß", "Auto"], who: "Kinder", quest: (l: string) => `Wie viele Kinder nutzen das Verkehrsmittel „${l}“?` },
  { key: "sport", title: "Lieblingssportart", labels: ["Fußball", "Schwimmen", "Tennis", "Handball"], who: "Kinder", quest: (l: string) => `Wie viele Kinder mögen am liebsten ${l}?` },
  { key: "eis", title: "Lieblingseissorte", labels: ["Schoko", "Vanille", "Erdbeere", "Zitrone"], who: "Personen", quest: (l: string) => `Wie viele Personen wählen ${l}?` },
  { key: "fruehstueck", title: "Frühstück vor der Schule", labels: ["Müsli", "Brot", "Obst", "nichts"], who: "Jugendliche", quest: (l: string) => `Wie viele Jugendliche frühstücken „${l}“?` },
  { key: "tiere", title: "Haustiere in der Klasse", labels: ["Hund", "Katze", "Vogel", "Fisch"], who: "Kinder", quest: (l: string) => `Wie viele Kinder haben ${l === "Hund" ? "einen Hund" : l === "Katze" ? "eine Katze" : l === "Vogel" ? "einen Vogel" : "einen Fisch"}?` },
  { key: "freizeit", title: "Freizeitbeschäftigung", labels: ["Lesen", "Musik", "Sport", "Spielen"], who: "Jugendliche", quest: (l: string) => `Wie viele Jugendliche wählen „${l}“?` },
];

const niceMax = (v: number, step: number) => Math.ceil((v + 0.001) / step) * step;

function barChart(title: string, labels: string[], values: number[], step: number): Content {
  return { t: "bars", orientation: "vertical", title, labels, values, axisStep: step, max: niceMax(Math.max(...values), step) };
}

const saeulen = block("stat-saeulen-lesen", (level, rng) => {
  const sc = pick(rng, SAEULEN);
  const k = sc.labels.length;
  if (level === 1) {
    const step = pick(rng, [2, 5]);
    const vals = retry(() => {
      const v = Array.from({ length: k }, () => randInt(rng, 1, step === 5 ? 6 : 10) * step);
      return new Set(v).size === k ? v : null;
    });
    const n = sum(vals);
    const i = randInt(rng, 0, k - 1);
    const chart = barChart(sc.title, sc.labels, vals, step);
    const s1 = S(sc.quest(sc.labels[i]), [chart, P(`${sc.labels[i]}: `, G(vals[i], { unit: sc.who, tolerance: 0, wrong: [
      { v: vals[i] + step, msg: "Lies die Höhe noch einmal genau an der Achse ab.", why: `Ein Teilstrich steht für ${step}; die Säule endet auf einem anderen Strich.`, tag: "Skala falsch" },
      { v: vals[i] - step, msg: "Lies die Höhe noch einmal genau an der Achse ab.", why: `Ein Teilstrich steht für ${step}; die Säule endet auf einem anderen Strich.`, tag: "Skala falsch" },
    ] }))], `Gehe von der Oberkante der Säule nach links. Ein Teilstrich zählt ${step}.`, `${sc.labels[i]}: ${vals[i]}`, [W("Ablesen", "Gehe von der Oberkante der Säule nach links zur Achse."), W("Skala", `Ein Teilstrich entspricht ${step}.`, `${sc.labels[i]}: ${vals[i]}`)]);
    const s2 = { ...S("Wie viele wurden insgesamt befragt?", [chart, P("n = ", G(n, { wrong: [{ v: Math.max(...vals), msg: "Das ist nur die höchste Säule.", why: "n ist die Summe aller Säulen.", tag: "höchste Säule" }, { v: vals[i], msg: "Das ist nur eine Säule.", why: "n ist die Summe aller Säulen.", tag: "eine Säule" }] }))],
      `Lies die Säulen von ${sc.labels[0]} bis ${sc.labels[k - 1]} ab und addiere ihre Werte.`, `n = ${vals.join(" + ")} = ${n}.`, [W("Alle Säulen ablesen", "Lies jede Säule ab.", vals.join(", ")), W("Addieren", "n ist die Summe.", vals.join(" + ") + ` = ${n}`)]),
      hintRetry: `Beginne bei ${sc.labels[0]}: Lies die Höhe an der Achse ab und notiere sie. Dann kommt ${sc.labels[1]} dazu.` };
    return { context: `saeulen-${sc.key}`, steps: [s1, s2] };
  }
  if (level === 2) {
    const n = pick(rng, [20, 40, 50]);
    const c = counts(rng, n, [5, 5, 4, 3].slice(0, k), (x) => x.every((v) => v % 2 === 0) && Math.max(...x) <= (n === 50 ? 24 : 18));
    const chart = barChart(sc.title, sc.labels, c, 2);
    const s1 = { ...S("Wie viele wurden insgesamt befragt?", [chart, P("n = ", G(n, { wrong: [{ v: Math.max(...c), msg: "Das ist nur die höchste Säule.", why: "n ist die Summe aller Säulen.", tag: "höchste Säule" }] }))],
      `Lies die Säulen von ${sc.labels[0]} bis ${sc.labels[k - 1]} ab und addiere ihre Werte.`, `n = ${c.join(" + ")} = ${n}.`, [W("Ablesen", "Lies jede Säule ab.", c.join(", ")), W("Addieren", "n ist die Summe.", c.join(" + ") + ` = ${n}`)]),
      hintRetry: `Beginne bei ${sc.labels[0]}: Lies die Höhe an der Achse ab und notiere sie. Dann kommt ${sc.labels[1]} dazu.` };
    const rows = sc.labels.map((l, i) => [[l], [G(pct(c[i] / n), { unit: "%", decimal: true, wrong: [
      { v: c[i], msg: "Das ist die Anzahl.", why: "Gesucht ist der Anteil an n in Prozent.", tag: "Anzahl statt Anteil", rule: "Anteil = Anzahl : n", short: `Teile ${c[i]} durch ${n}.` },
      { v: clean(c[i] / n), msg: "Das ist der Anteil als Dezimalzahl.", why: "Verlangt ist Prozent.", tag: "Dezimalzahl" },
    ] })]]);
    const s2 = { ...S("Ergänze die relativen Häufigkeiten in Prozent.", [chart, P(`n = ${n}`), tab3(["Kategorie", "relative Häufigkeit"], rows)],
      `Teile die Höhe einer Säule durch n = ${n} und rechne in Prozent um.`, sc.labels.map((l, i) => `${l}: ${c[i]} : ${n} = ${fmt(pct(c[i] / n))} %`).join(" · "),
      [W("Anzahl ablesen", "Lies die Höhe jeder Säule ab.", c.join(", ")), W("Anteil bilden", `Teile durch n = ${n} und rechne in Prozent um.`, `${c[0]} : ${n} = ${fmt(pct(c[0] / n))} %`)]),
      hintRetry: `Nimm die Säule ${sc.labels[0]}: Teile ihre Höhe durch n = ${n}.` };
    return { context: `saeulen-${sc.key}`, steps: [s1, s2] };
  }
  // Stufe 3: abgeschnittene Achse
  const cut = pick(rng, [30, 40, 50, 60]);
  const ratio = pick(rng, [1.1, 1.2, 1.25, 1.5]);
  const b = retry(() => { const v = cut + pick(rng, [10, 20, 30, 40]); return Number.isInteger(v * ratio) && Math.abs((v * ratio - cut) / (v - cut) - 2) > 1e-9 ? v : null; });
  const a = clean(b * ratio);
  const third = retry(() => { const v = randInt(rng, cut + 10, Math.max(a, b) + 20); return v !== a && v !== b ? v : null; });
  const [names, what] = pick(rng, [
    [["Anbieter A", "Anbieter B", "Anbieter C"], "Umsatz in 1000 €"],
    [["Filiale A", "Filiale B", "Filiale C"], "Umsatz in 1000 €"],
    [["Filiale A", "Filiale B", "Filiale C"], "Besucherzahl"],
    [["Jahr 1", "Jahr 2", "Jahr 3"], "Besucherzahl"],
    [["Jahr 1", "Jahr 2", "Jahr 3"], "Verkaufte Stück"],
    [["Klasse 9a", "Klasse 9b", "Klasse 9c"], "Verkaufte Stück"],
  ] as [string[], string][]);
  const vals = [a, b, third];
  const yMax = Math.ceil((Math.max(...vals) + 5) / 10) * 10;
  const coord: Content = {
    t: "coord", xMax: 10, yMax, xMin: 0, yMin: cut, xStep: 1, yStep: 10, xLabelEvery: 100, yLabelEvery: 10, yLabel: what, xLabel: " ",
    polygons: vals.map((v, i) => ({ points: [[1 + 3 * i, cut], [1 + 3 * i, v], [3 + 3 * i, v], [3 + 3 * i, cut]] as [number, number][], label: names[i] })),
  };
  const visual = clean((a - cut) / (b - cut));
  const visRatio = Math.round(visual * 10) / 10;
  const s1 = { ...S(`Wie viel mal so groß wie ${names[1]} ist ${names[0]} wirklich?`, [coord, P(`${names[0]} ist `, G(ratio, { decimal: true, wrong: [
    { v: visRatio, msg: "So wirkt es im Bild – aber die Achse beginnt nicht bei 0.", why: "Die Säulen sind unten abgeschnitten; nur die Werte selbst zählen.", tag: "Bildeindruck", next: "Lies die Werte an der Achse ab und teile sie." },
    { v: clean(a - b), msg: "Das ist der Unterschied, nicht das Verhältnis.", why: "Das Verhältnis ergibt sich durch Teilen.", tag: "Differenz" },
  ] }), ` mal so groß wie ${names[1]}.`)],
    `Lies die Werte von ${names[0]} und ${names[1]} an der Achse ab. Wo beginnt die y-Achse?`, `${fmt(a)} : ${fmt(b)} = ${fmt(ratio)}`,
    [W("Werte ablesen", `Die Säulen reichen bis ${fmt(a)} und ${fmt(b)}.`, `${names[0]}: ${fmt(a)}`, `${names[1]}: ${fmt(b)}`), W("Verhältnis", "Die y-Achse beginnt erst bei " + cut + ", deshalb wirken die Unterschiede größer. Teile die tatsächlichen Werte.", `${fmt(a)} : ${fmt(b)} = ${fmt(ratio)}`)]),
    hintRetry: `Lies zuerst ${names[0]} ab: Der Wert ist ${fmt(a)}. Wo liegt ${names[1]}?` };
  const pr = Math.round(pct(ratio - 1)), pv = Math.round(pct(visual - 1));
  const A = names[0], B = names[1];
  const items = [
    { text: "Die y-Achse beginnt nicht bei 0.", ok: true },
    { text: `Im Bild ist ${A} mehr als doppelt so hoch wie ${B}.`, ok: visual > 2 },
    { text: `${A} ist wirklich mehr als doppelt so groß wie ${B}.`, ok: false },
    { text: `${A} ist um etwa ${pr} % größer als ${B}.`, ok: true },
    { text: `${A} ist um etwa ${pv} % größer als ${B}.`, ok: Math.abs(pv - pr) < 1 },
    { text: "Der Unterschied ist kleiner, als das Bild vermuten lässt.", ok: true },
  ];
  const chosen = retry(() => {
    const c = sample(rng, items, 4);
    return c.some((x) => x.ok) && c.some((x) => !x.ok) && !(c.includes(items[3]) && c.includes(items[4])) ? c : null;
  });
  const s2 = { ...S("Welche Aussagen stimmen?", [pickMany(rng, chosen)], `Vergleiche ${names[0]} und ${names[1]}: Wirkt der Unterschied im Bild größer als in den Zahlen?`, "Die Achse beginnt bei " + cut + ": Der Unterschied wirkt im Bild größer als er ist.",
    [W("Achse prüfen", `Die y-Achse beginnt bei ${cut}, nicht bei 0.`), W("Aussagen prüfen", `Wirklich ist ${names[0]} das ${fmt(ratio)}-Fache von ${names[1]}; im Bild wirkt es wie das ${fmt(visRatio)}-Fache.`)]),
    hintRetry: `Die Achse beginnt bei ${cut}. Vergleiche damit die Höhen ${fmt(a)} und ${fmt(b)}.` };
  return { context: `saeulen-abgeschnitten-${what.slice(0, 6)}-${cut}`, steps: [s1, s2] };
});

export const erhebungBlocks: BlockDef[] = [begriffe, beurteilen, haeufigkeit, saeulen];
void DATA;
