// Generatoren Jahrgang 12, Quantenobjekte, Paket A: Elektronenbeugungsröhre, de-Broglie-Wellenlänge, Interferenz von Quantenobjekten mit Masse,
// Einzelnachweise, Wahrscheinlichkeitsdeutung und Zeiger. Nur vorhandene Formate (Zuordnung, Ordnen, Sachskizze, Auswahl mit Bildkarten, Tabelle,
// Größe mit Einheit, Messreihe, Zeiger).
import type { BlockDef, Content, Rng, SketchItem, Step } from "../types";
import { intro, selectGap, step, tabelle, zahlGap, zuordnen } from "../physik/formatkit";
import { zeigerVektor } from "../physik/zeigercheck";
import { block, formelSchritt, frageSchritt, mehrfach, pick, pickN, rechnen, rund, sg, shuffled, type Gen, type Rel } from "./jg12-kit";

const H = 6.626e-34;
const E = 1.602e-19;
const ME = 9.109e-31;
const MN = 1.675e-27;
/** Abstand Folie bis Schirm der Elektronenbeugungsröhre in m */
const L_ROEHRE = 0.135;

const de = (n: number, stellen = 4) => String(rund(n, stellen)).replace(".", ",");
const tx = (n: number, stellen = 4) => de(n, stellen).replace(",", "{,}");
/** Startreihenfolge einer Sortierung neu mischen, solange sie schon der Lösung gleicht */
function nieGeloest<T>(rng: Rng, items: readonly T[], loesung: (gemischt: T[]) => boolean): T[] {
  let gemischt = shuffled(rng, items);
  while (loesung(gemischt)) gemischt = shuffled(rng, items);
  return gemischt;
}
const lambdaU = (U: number) => H / Math.sqrt(2 * ME * E * U);
const WTR = { 1: "wtr", 2: "wtr", 3: "wtr" } as const;

const zeile = (...parts: (string | ReturnType<typeof zahlGap> | ReturnType<typeof selectGap>)[]): Content => ({ t: "text", parts });
type Fehlwert = { value: number; message: string };
/** nur Fehlerwerte, die deutlich neben der Lösung und neben früheren Fehlerwerten liegen */
function nurFalsche(answer: number, abstand: number, fehler: Fehlwert[]): Fehlwert[] {
  const behalten: Fehlwert[] = [];
  for (const f of fehler) {
    const value = rund(f.value, 4);
    if (!Number.isFinite(value) || value === 0 || Math.abs(value - answer) <= abstand) continue;
    if (behalten.some((b) => Math.abs(value - b.value) <= 0.05 * Math.abs(b.value))) continue;
    behalten.push({ value, message: f.message });
  }
  return behalten;
}
const groesse = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02, fehler: Fehlwert[] = []): Content => {
  const a = rund(answer, 4);
  const falsche = nurFalsche(a, 2 * relTolerance * Math.abs(a), fehler);
  return { t: "groesse", draw: { gap: "groesse", answer: a, unit, unitMode: "any", relTolerance, label, units, ...(falsche.length ? { fehler: falsche } : {}) } };
};
/** Zahlenlücke mit gefilterten Fehlerwerten; `abstand` = größte erlaubte Abweichung von der Lösung */
const zahl = (answer: number, fehler: Fehlwert[], extra: { relTolerance?: number; tolerance?: number } = {}) => {
  const abstand = extra.tolerance ?? (extra.relTolerance ?? 0) * Math.abs(answer);
  const falsche = nurFalsche(answer, 2 * abstand, fehler).map((f) => ({ wert: f.value, frage: f.message }));
  const komma = !Number.isInteger(answer) || falsche.some((f) => !Number.isInteger(f.wert));
  return zahlGap(answer, { ...(komma ? { decimal: true } : {}), ...extra, ...(falsche.length ? { fehler: falsche } : {}) });
};
const fw = (value: number, message: string): Fehlwert => ({ value, message });
/** ohne Werte nahe der Lösung einer Nachbarlücke */
const abseits = (nachbar: number, fehler: Fehlwert[]) => fehler.filter((f) => Math.abs(rund(f.value, 4) - nachbar) > 0.05 * Math.abs(nachbar));
/** ohne den Wert, der in der Nachbarlücke richtig ist */
const ohne = (nachbar: number, fehler: Fehlwert[]) => fehler.filter((f) => f.value !== nachbar);
/** Vorsatz oder Zehnerpotenz um den Faktor 1000 verrutscht */
const vorsatz = (a: number): Fehlwert[] => [
  fw(a * 1000, "Dein Wert ist tausendmal zu groß. Prüfe jeden Vorsatz beim Umrechnen: In welcher Einheit hast du die Größen eingesetzt?"),
  fw(a / 1000, "Dein Wert ist tausendmal zu klein. Prüfe den Vorsatz deiner Einheit: Welche Zehnerpotenz steckt darin?"),
];

// ===========================================================================
// Elektronenbeugungsröhre beschreiben

const TEILE = [
  { name: "Glühkathode", tut: "Sie setzt Elektronen frei.", grund: "Dort wird geheizt. Was passiert mit Elektronen in einem heißen Draht?" },
  { name: "Lochanode", tut: "Sie beschleunigt die Elektronen und bündelt den Strahl, der weiterfliegt.", grund: "Sie ist positiv geladen. Was macht das mit negativen Teilchen?" },
  { name: "Graphitfolie", tut: "An ihren Netzebenen werden die Elektronen gebeugt.", grund: "Sie besteht aus vielen winzigen Kristallen. Was wirkt hier wie ein Gitter?" },
  { name: "Leuchtschirm", tut: "Er macht die Auftrefforte der Elektronen sichtbar.", grund: "Dort leuchtet es, wo etwas ankommt. Wozu dient das?" },
];

/** Schema der Röhre; nummer[i] = Zahl, die am Teil TEILE[i] steht */
function roehre(nummer: number[]): Content {
  const x = [1.6, 4, 6.2, 10.2];
  const items: SketchItem[] = [
    { k: "rect", at: [0.6, 0.6], w: 6.6, h: 2.8 },
    { k: "poly", points: [[7.2, 2.6], [11, 4], [11, 0], [7.2, 1.4]], open: true },
    { k: "curve", through: [[1.6, 1.4], [1.3, 1.7], [1.9, 2], [1.3, 2.3], [1.6, 2.6]], thick: true },
    { k: "line", from: [4, 0.9], to: [4, 1.8], thick: true },
    { k: "line", from: [4, 2.2], to: [4, 3.1], thick: true },
    { k: "line", from: [6.2, 1.3], to: [6.2, 2.7], thick: true, color: "accent" },
    { k: "curve", through: [[10.6, 3.9], [11, 2], [10.6, 0.1]], thick: true },
    { k: "line", from: [2, 2], to: [6.2, 2], dashed: true, arrow: true },
    { k: "line", from: [6.2, 2], to: [10.9, 3], dashed: true },
    { k: "line", from: [6.2, 2], to: [10.9, 1], dashed: true },
  ];
  x.forEach((px, i) => {
    items.push({ k: "line", from: [px, 4.3], to: [i === 3 ? 10.8 : px, i === 2 ? 2.8 : i === 1 ? 3.2 : i === 0 ? 2.8 : 3.4], color: "muted" });
    items.push({ k: "text", at: [px, 4.7], text: String(nummer[i]), bold: true });
  });
  return { t: "sketch", width: 12, height: 5.2, items, alt: "Schema einer Elektronenbeugungsröhre mit vier nummerierten Bauteilen." };
}

const aufbau1: Gen = (rng) => {
  const nummer = shuffled(rng, [1, 2, 3, 4]);
  const inReihe = [1, 2, 3, 4].map((n) => TEILE[nummer.indexOf(n)]!);
  const extra = pick(rng, ["Doppelspalt", "Ablenkplatten", "Zählrohr", "Polarisationsfilter"]);
  const gefragt = pickN(rng, TEILE, 3);
  return {
    context: `Nummern ${nummer.join("")}`,
    intro: [...intro("Das Schema zeigt eine Elektronenbeugungsröhre."), roehre(nummer)],
    steps: [
      step("Ordne jeder Nummer das Bauteil zu.",
        [zuordnen(rng, inReihe.map((t, i) => ({ links: `Teil ${i + 1}`, rechts: t.name, grund: "Folge dem Weg der Elektronen von links nach rechts: Wo entstehen sie, und wo kommen sie an?" })), [extra])],
        "Verfolge den gestrichelten Weg der Elektronen. Was müssen sie nacheinander durchlaufen?",
        inReihe.map((t, i) => `Teil ${i + 1}: ${t.name}`).join("\n")),
      step("Ordne jedem Bauteil seine Aufgabe zu.",
        [zuordnen(rng, gefragt.map((t) => ({ links: t.name, rechts: t.tut, grund: t.grund })))],
        "Überlege bei jedem Bauteil, was sich an den Elektronen dort ändert.",
        gefragt.map((t) => `${t.name}: ${t.tut}`).join("\n")),
    ],
  };
};

const SPANNUNGEN: [number, number][] = [[3, 6], [6, 3], [2, 5], [8, 4], [4, 9], [10, 5], [2.5, 7.5], [7, 2], [5, 8], [9, 6]];
/** zweiter Versuch: Spannung vervierfacht oder geviertelt (in kV) */
const VIERFACH: [number, number][] = [[2, 8], [8, 2], [1.5, 6], [6, 1.5], [2.5, 10], [10, 2.5], [3, 12], [12, 3]];

const aufbau2: Gen = (rng) => {
  const [a, b] = pick(rng, SPANNUNGEN);
  const hoch = b > a;
  const [c, d] = pick(rng, VIERFACH);
  const k = d / c;
  const wirkung = 1 / Math.sqrt(k);
  const faktor = (v: number) => (v >= 1 ? `auf das ${de(v)}-Fache` : v === 0.5 ? "auf die Hälfte" : "auf ein Viertel");
  const optionen = [wirkung, Math.sqrt(k), k, 1 / k].map(faktor);
  const paar = (mehr: string, weniger: string, richtigMehr: boolean, grund: string) =>
    selectGap(rng, richtigMehr ? mehr : weniger, [{ text: richtigMehr ? weniger : mehr, grund }]);
  return {
    context: `von ${a} kV auf ${b} kV, ${c} auf ${d}`,
    intro: intro(`In einer Elektronenbeugungsröhre stellst du die Beschleunigungsspannung von ${sg(a, "kV", "U_A")} auf ${sg(b, "kV", "U_A")} um. Auf dem Schirm siehst du Ringe.`),
    steps: [
      step("Ergänze die Wirkungskette.",
        [
          zeile("Die Elektronen werden ", paar("schneller", "langsamer", hoch, "Die Spannung gibt den Elektronen ihre Energie. Wird sie größer oder kleiner?"), "."),
          zeile("Ihre de-Broglie-Wellenlänge wird ", paar("größer", "kleiner", !hoch, "In $\\lambda = \\frac{h}{m \\cdot v}$ steht die Geschwindigkeit im Nenner."), "."),
          zeile("Der Radius der Ringe wird ", paar("größer", "kleiner", !hoch, "Kürzere Wellen werden weniger stark gebeugt. Was folgt für deine Wellenlänge?"), "."),
        ],
        "Gehe die Kette der Reihe nach durch: Spannung, Geschwindigkeit, Wellenlänge, Beugungswinkel.",
        `Bei ${hoch ? "größerer" : "kleinerer"} Spannung sind die Elektronen ${hoch ? "schneller" : "langsamer"}, die Wellenlänge ist ${hoch ? "kleiner" : "größer"} und die Ringe sind ${hoch ? "enger" : "weiter"}.`),
      step(`Bei einem anderen Versuch wird die Spannung von ${sg(c, "kV", "U_A")} auf ${sg(d, "kV", "U_A")} umgestellt. Wie ändert sich der Radius eines Rings bei kleinen Winkeln?`,
        [zeile("Der Radius ändert sich ", selectGap(rng, faktor(wirkung), optionen.filter((o) => o !== faktor(wirkung)).map((o) => ({ text: o, grund: "Der Radius ist proportional zur Wellenlänge, und in der Wellenlänge steht die Wurzel aus der Spannung." }))), ".")],
        "Wie hängt $\\lambda$ von der Beschleunigungsspannung ab? Denke an die Wurzel.",
        `$\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ und $r \\sim \\lambda$. Daraus folgt $r \\sim \\frac{1}{\\sqrt{U_{A}}}$, der Radius ändert sich ${faktor(wirkung)}.`),
    ],
  };
};

const ANALOG = [
  { links: "Elektronenstrahl", rechts: "Laserstrahl" },
  { links: "Netzebenen im Graphit", rechts: "Spalte des Gitters" },
  { links: "Netzebenenabstand $d$", rechts: "Gitterkonstante $g$" },
  { links: "$\\frac{h}{m \\cdot v}$ der Elektronen", rechts: "Wellenlänge des Lichts" },
  { links: "helle Ringe auf dem Leuchtschirm", rechts: "helle Maxima auf dem Schirm" },
  { links: "Beschleunigungsspannung erhöhen", rechts: "Licht kürzerer Wellenlänge wählen" },
];

const RINGFRAGEN = [
  { h: "Überlege, wie die Kristalle in der Folie ausgerichtet sind und was ein einzelner Kristall auf dem Schirm erzeugen würde.", f: "Warum entstehen beim Graphit Ringe und nicht einzelne Punkte?", r: "Die vielen kleinen Kristalle liegen in allen Richtungen gedreht.", w: [{ text: "Die Elektronen kreisen nach der Folie auf runden Bahnen.", grund: "Hinter der Folie wirkt kein Feld, die Elektronen fliegen geradeaus." }, { text: "Das Loch in der Anode ist rund und wird als vergrößertes Bild abgebildet.", grund: "Dann gäbe es nur einen Fleck. Die Ringe entstehen erst durch die Folie." }, { text: "Die Folie ist rund und wirft einen runden Schatten.", grund: "Ein Schatten hätte keine zwei getrennten Ringe, deren Größe von der Spannung abhängt." }] },
  { h: "Aus Punkten sollen Kreise werden. Welche Bewegung des Gitters bringt die Punkte auf Kreisbahnen?", f: "Wie kannst du mit einem Kreuzgitter und Laserlicht Ringe erzeugen?", r: "Du drehst das Gitter schnell um die Strahlachse.", w: [{ text: "Du verschiebst das Gitter sehr schnell hin und her längs des Strahls.", grund: "Dabei ändert sich die Richtung der Gitterstriche nicht. Was muss alle Richtungen annehmen?" }, { text: "Du stellst das Gitter schräg in den Strahl.", grund: "Schräg gestellt bleibt es bei festen Punkten in wenigen Richtungen." }, { text: "Du hältst eine runde Blende vor das Gitter.", grund: "Eine Blende ändert die Richtungen der Beugung an den Strichen nicht." }] },
  { h: "Jeder Kristall in der Folie liegt anders gedreht. Was muss im Lichtversuch dieselbe Vielfalt erzeugen?", f: "Was entspricht im Lichtversuch den vielen gedrehten Kristallen im Graphit?", r: "ein Kreuzgitter, das nacheinander alle Drehlagen annimmt", w: [{ text: "ein feststehendes Kreuzgitter mit einer viel größeren Gitterkonstante", grund: "Ein größerer Abstand macht das Muster enger, aber nicht rund." }, { text: "ein Laser, dessen Farbe sich ständig ändert", grund: "Eine andere Farbe verschiebt die Punkte nach außen oder innen, dreht sie aber nicht." }, { text: "ein Schirm, der sehr weit vom Gitter entfernt steht", grund: "Der Schirmabstand vergrößert das Muster nur." }] },
  { h: "Jeder Ring gehört zu einem Winkel. Wovon hängt der Winkel ab, wenn die Wellenlänge fest ist?", f: "Weshalb zeigt die Röhre mehr als einen Ring?", r: "Im Graphit gibt es mehrere Netzebenenabstände.", w: [{ text: "Unter den Elektronen gibt es welche mit zwei verschiedenen Ladungen.", grund: "Alle Elektronen tragen dieselbe Ladung." }, { text: "Die Folie wird zweimal nacheinander durchlaufen.", grund: "Jedes Elektron durchläuft die dünne Folie nur einmal." }, { text: "Der Schirm spiegelt den inneren Ring nach außen.", grund: "Ein Leuchtschirm leuchtet dort, wo Elektronen auftreffen, er spiegelt nicht." }] },
  { h: "Ringe sind Bereiche mit vielen und wenigen Nachweisen. Bei welcher Art von Erscheinung kennst du so etwas?", f: "Was zeigt der Ringversuch über die Elektronen?", r: "Sie zeigen Interferenz, wie man sie von Wellen kennt.", w: [{ text: "Sie sind kleine Lichtblitze ohne jede Masse.", grund: "Elektronen haben Masse und Ladung." }, { text: "Sie prallen wie kleine Kugeln an den einzelnen Atomen der Folie ab.", grund: "Kugeln ergäben eine breite Verteilung ohne scharfe Ringe." }, { text: "Sie verschmelzen in der Folie zu Lichtwellen.", grund: "Hinter der Folie kommen weiter Elektronen mit Ladung an, ein Magnet lenkt sie ab." }] },
  { h: "Was wirkt auf bewegte Ladungen, auf Licht aber nicht?", f: "Woran erkennst du, dass auf dem Schirm Ladungen ankommen und kein Licht?", r: "Ein Magnet neben der Röhre verschiebt die Ringe.", w: [{ text: "Die Ringe sind auf dem Schirm grün.", grund: "Die Farbe stammt vom Leuchtstoff und sagt nichts über die Ladung." }, { text: "Die Ringe sind am Rand etwas unscharf.", grund: "Unschärfe gibt es auch bei Licht." }, { text: "Die Ringe liegen mittig um einen besonders hellen Fleck.", grund: "Ein helles Maximum in der Mitte zeigt auch ein Lichtversuch." }] },
  { h: "Ein Gitter lenkt nur merklich ab, wenn seine Abstände nicht viel größer als die Wellenlänge sind.", f: "Warum wirkt die Graphitfolie als Beugungsgitter für Elektronen, ein Strichgitter aus der Sammlung aber nicht?", r: "Die Atomabstände passen zur winzigen Wellenlänge der Elektronen.", w: [{ text: "Die Folie ist elektrisch leitend und zieht die schnellen Elektronen zu sich an.", grund: "Anziehung erzeugt keine Ringe. Vergleiche Wellenlänge und Gitterabstand." }, { text: "Das Strichgitter lässt grundsätzlich nur Licht durch.", grund: "Entscheidend ist der Abstand der Öffnungen im Vergleich zur Wellenlänge." }, { text: "Die Folie ist schwarz und verschluckt den geraden Strahl.", grund: "Der gerade Strahl erzeugt gerade den hellen Fleck in der Mitte." }] },
  { h: "Stell dir vor, alle Netzebenen liegen gleich ausgerichtet. Was passiert dann mit den vielen Richtungen?", f: "Was passiert mit dem Muster, wenn die Folie durch einen einzigen großen Kristall ersetzt wird?", r: "Aus den Ringen werden einzelne helle Punkte.", w: [{ text: "Die Ringe werden breiter und verschmelzen.", grund: "Ein einzelner Kristall hat nur eine Drehlage. Welche Richtungen kommen dann noch vor?" }, { text: "Die Ringe bleiben unverändert erhalten.", grund: "Die Ringe entstehen gerade aus den vielen Drehlagen." }, { text: "Auf dem Schirm ist dann außer dem Schatten der Folie nichts zu sehen.", grund: "Auch ein einzelner Kristall beugt die Elektronen." }] },
];

const aufbau3: Gen = (rng) => {
  const paare = pickN(rng, ANALOG, 4);
  const q = pick(rng, RINGFRAGEN);
  return {
    context: paare.map((p) => p.rechts).join(" "),
    intro: intro("Du vergleichst die Elektronenbeugungsröhre mit der Beugung von Laserlicht an einem Transmissionsgitter."),
    steps: [
      step("Ordne jedem Teil der Elektronenröhre das Gegenstück im Lichtversuch zu.",
        [zuordnen(rng, paare.map((p) => ({ ...p, grund: "Frage dich, welche Rolle dieses Teil im Versuch spielt: Sender, Gitter, Wellenlänge oder Bild?" })))],
        "Beide Versuche haben eine Quelle, etwas mit regelmäßigen Abständen und ein Bild auf einem Schirm.",
        paare.map((p) => `${p.links} entspricht: ${p.rechts}`).join("\n")),
      frageSchritt(rng, { f: q.f, r: q.r, w: q.w, h: q.h, e: `Richtig ist: ${q.r}` }),
    ],
  };
};

// ===========================================================================
// de-Broglie-Wellenlänge

const BROGLIE: Rel = {
  gl: "λ = h : (m · v)", links: "λ", rechts: "h/(m*v)", sym: ["λ", "h", "m", "v"], loes: { v: "h/(m*λ)", m: "h/(λ*v)" },
  falsch: [{ gleichung: "λ = h · m · v", grund: "Je schneller das Teilchen ist, desto kürzer ist die Wellenlänge. Wo steht dann $v$?" }, { gleichung: "λ = m · v : h", grund: "Zähler und Nenner sind vertauscht. Prüfe: Wird $\\lambda$ bei großem Impuls groß oder klein?" }, { gleichung: "λ = h · v : m", grund: "Masse und Geschwindigkeit wirken in gleicher Richtung auf die Wellenlänge." }],
};

interface Teilchen { name: string; artikel: string; m: number; v: number[]; einheit: string }
const TEILCHEN: Teilchen[] = [
  { name: "Elektron", artikel: "Ein", m: ME, v: [2e6, 3e6, 4e6, 6e6, 1.2e7], einheit: "nm" },
  { name: "Neutron", artikel: "Ein", m: MN, v: [800, 1200, 1600, 2200, 3000], einheit: "nm" },
  { name: "Heliumatom", artikel: "Ein", m: 6.646e-27, v: [600, 900, 1100, 1300, 1800], einheit: "pm" },
  { name: "Fulleren-Molekül C60", artikel: "Ein", m: 1.196e-24, v: [100, 120, 140, 180, 220], einheit: "pm" },
  { name: "Proton", artikel: "Ein", m: 1.673e-27, v: [2e4, 5e4, 1e5, 2e5, 3e5], einheit: "pm" },
];

const broglie1: Gen = (rng) => {
  const t = pick(rng, TEILCHEN);
  const v = pick(rng, t.v);
  const faktor = t.einheit === "nm" ? 1e-9 : 1e-12;
  const lam = H / (t.m * v) / faktor;
  const formel: Step = {
    ...formelSchritt(rng, BROGLIE),
    hint: "Ein Teilchen mit großem Impuls hat eine kurze Wellenlänge. Bei welcher Formel wird $\\lambda$ kleiner, wenn $m$ oder $v$ wächst?",
    explanation: "Die Wellenlänge ist antiproportional zum Impuls $m \\cdot v$. Also steht $m \\cdot v$ im Nenner und $h$ im Zähler:\n$\\lambda = \\frac{h}{m \\cdot v}$",
  };
  const roh = rechnen(rng, {
    stufe: 1, formelNennen: false, vor: [formel], rel: BROGLIE, ziel: "λ",
    aufgabe: `${t.artikel} ${t.name} mit der Masse ${sg(t.m, "kg", "m", 4)} bewegt sich mit ${sg(v, "m/s", "v")}. Berechne die de-Broglie-Wellenlänge. Es ist ${sg(H, "J·s", "h", 4)}.`,
    vals: { h: [H, "J·s"], m: [t.m, "kg"], v: [v, "m/s"] },
    einheit: t.einheit, units: ["nm", "pm", "m"],
    tipp: "Im Nenner steht das Produkt aus Masse und Geschwindigkeit. Klammere es beim Eintippen.",
    erklaerung: `Einsetzen:\n$\\lambda = \\frac{h}{m \\cdot v} = ${tx(lam, 3)}\\,\\mathsf{${t.einheit}}$\nDas Produkt $m \\cdot v$ heißt Impuls $p$, also ist auch $\\lambda = \\frac{h}{p}$.`,
    context: `${t.name} ${v}`,
  });
  const ergebnis = roh.steps[roh.steps.length - 1]!.content[0] as Extract<Content, { t: "groesse" }>;
  ergebnis.draw.fehler = nurFalsche(ergebnis.draw.answer, 0.04 * ergebnis.draw.answer, [
    fw(H / v / faktor, "Im Nenner steht der Impuls $m \\cdot v$. Hast du die Masse eingesetzt?"),
    fw(H / t.m / faktor, "Im Nenner steht der Impuls $m \\cdot v$. Hast du die Geschwindigkeit eingesetzt?"),
    fw((t.m * v) / H * faktor, "Zähler und Nenner sind vertauscht. Was steht oben?"),
    ...vorsatz(lam),
  ]);
  return roh;
};

const U_ELEKTRON = [54, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 750, 1000, 1500, 2000, 2500, 3500, 4000, 5000, 6000, 8000];

const broglie2: Gen = (rng) => {
  const U = pick(rng, U_ELEKTRON);
  const v = Math.sqrt((2 * E * U) / ME);
  const lam = lambdaU(U) / 1e-12;
  const UText = U >= 1000 ? sg(U / 1000, "kV", "U_A") : sg(U, "V", "U_A");
  return {
    context: `U ${U}`,
    intro: intro(`Elektronen werden aus der Ruhe mit ${UText} beschleunigt. Es ist ${sg(ME, "kg", "m", 4)}, ${sg(E, "C", "e", 4)} und ${sg(H, "J·s", "h", 4)}.`),
    steps: [
      step("Berechne die Geschwindigkeit der Elektronen.",
        [groesse(v / 1000, "km/s", "$v =$", ["km/s", "m/s", "m"], 0.02, [
          fw(Math.sqrt((E * U) / ME) / 1000, "Die Bewegungsenergie ist $\\frac{1}{2} \\cdot m \\cdot v^{2}$. Hast du den Faktor beachtet?"),
          fw(v, "Deine Zahl passt zu einer anderen Einheit. In welcher Einheit erhältst du $v$, wenn du Grundeinheiten einsetzt?"),
          fw((v * v) / 1000, "Die Energiegleichung enthält $v^{2}$. Hast du am Ende die Wurzel gezogen?"),
          fw((v * Math.sqrt(1000)) / 1000, "Prüfe die Spannung: In welcher Einheit hast du sie eingesetzt?"),
        ])],
        "Die elektrische Energie $e \\cdot U_{A}$ wird vollständig zu Bewegungsenergie.",
        `Aus $e \\cdot U_{A} = \\frac{1}{2} \\cdot m \\cdot v^{2}$ folgt:\n$v = \\sqrt{\\frac{2 \\cdot e \\cdot U_{A}}{m}} = ${sg(v / 1000, "km/s").slice(1, -1)}$`),
      step("Berechne daraus die de-Broglie-Wellenlänge.",
        [groesse(lam, "pm", "$\\lambda =$", ["pm", "nm", "m"], 0.02, [
          fw(lam * Math.SQRT2, "Deine Wellenlänge passt nicht zu deiner Geschwindigkeit. Hast du den Wert aus Schritt 1 mit dem Faktor 2 verwendet?"),
          fw((H / v) / 1e-12, "Im Nenner steht der Impuls $m \\cdot v$. Hast du die Masse eingesetzt?"),
          ...vorsatz(lam),
        ])],
        "Die Wellenlänge folgt aus Plancks Konstante, Masse und Geschwindigkeit.",
        `Einsetzen:\n$\\lambda = \\frac{h}{m \\cdot v} = ${tx(lam, 3)}\\,\\mathsf{pm}$`),
    ],
  };
};

const ZIELTEILCHEN = [
  { name: "Neutron", dativ: "das Neutron", m: MN },
  { name: "Heliumatom", dativ: "das Heliumatom", m: 6.646e-27 },
  { name: "Fulleren-Molekül C60", dativ: "das Fulleren-Molekül", m: 1.196e-24 },
  { name: "Neonatom", dativ: "das Neonatom", m: 3.351e-26 },
];

const broglie3: Gen = (rng) => {
  const ziel = pick(rng, ZIELTEILCHEN);
  const ve = pick(rng, ziel.m > 1e-25 ? [2e7, 3e7, 5e7] : [1e6, 2e6, 3e6, 5e6]);
  const lam = H / (ME * ve);
  const vz = H / (ziel.m * lam);
  // Vergleich bei verschiedenen Geschwindigkeiten: das Produkt m · v entscheidet (deutlich verschiedene Produkte)
  const wuerfeln = () => [
    { name: "Elektron", m: ME, v: pick(rng, [1e5, 1e6, 2e7, 5e7]) },
    { name: "Neutron", m: MN, v: pick(rng, [200, 1000, 3000, 20000]) },
    { name: "Heliumatom", m: 6.646e-27, v: pick(rng, [100, 500, 2000]) },
  ];
  const nachProdukt = (os: ReturnType<typeof wuerfeln>) => [...os].sort((a, b) => a.m * a.v - b.m * b.v);
  let objekte = wuerfeln();
  for (let i = 0; i < 40; i++) {
    const s = nachProdukt(objekte);
    if (s[1]!.m * s[1]!.v > 1.4 * s[0]!.m * s[0]!.v && s[2]!.m * s[2]!.v > 1.4 * s[1]!.m * s[1]!.v) break;
    objekte = wuerfeln();
  }
  const sortiert = nachProdukt(objekte);
  const gemischt = nieGeloest(rng, sortiert.map((o) => o.name), (g) => g.every((name, i) => name === sortiert[i]!.name));
  return {
    context: `${ziel.name} ${ve}`,
    intro: [
      ...intro("Drei Quantenobjekte fliegen mit den Geschwindigkeiten aus der Tabelle."),
      tabelle(["Objekt", "Masse", "Geschwindigkeit"], objekte.map((o) => [[o.name], [sg(o.m, "kg", undefined, 4)], [sg(o.v, "m/s")]]), true),
    ],
    steps: [
      step("Ordne die Objekte nach ihrer de-Broglie-Wellenlänge.",
        [{ t: "sort", items: gemischt, answer: sortiert.map((o) => gemischt.indexOf(o.name)), direction: "von der größten zur kleinsten Wellenlänge", placeHints: [
          "Schon der erste Platz passt nicht. Berechne für jedes Objekt $m \\cdot v$: Welches Produkt ist am kleinsten?",
          "Ab dem zweiten Platz stimmt es nicht. Vergleiche $m \\cdot v$ der beiden übrigen Objekte, die Geschwindigkeit allein genügt nicht.",
          "Prüfe das Ende der Reihe: Zu einem großen Impuls gehört welche Wellenlänge?",
        ] }],
        "Vergleiche für jedes Objekt das Produkt aus Masse und Geschwindigkeit.",
        sortiert.map((o) => `${o.name}: $m \\cdot v = ${sg(o.m * o.v, "kg·m/s", undefined, 2).slice(1, -1)}$`).join("\n") + "\nJe kleiner $m \\cdot v$, desto größer die Wellenlänge."),
      step(`Ein Elektron fliegt mit ${sg(ve, "m/s", "v")}. Wie schnell muss ${ziel.dativ} sein, damit es dieselbe Wellenlänge hat? Die Masse ist ${sg(ziel.m, "kg", "m", 4)}, die Elektronenmasse ${sg(ME, "kg", "m_e", 4)}.`,
        [groesse(vz, "m/s", "$v =$", ["m/s", "km/s", "m"], 0.02, [{ value: (ve * ziel.m) / ME, message: "Das schwerere Objekt muss langsamer sein, nicht schneller." }])],
        "Gleiche Wellenlänge heißt gleiches Produkt aus Masse und Geschwindigkeit.",
        `Aus $\\lambda = \\frac{h}{m \\cdot v}$ folgt $m \\cdot v = m_{e} \\cdot v_{e}$, also:\n$v = \\frac{m_{e} \\cdot v_{e}}{m} = ${sg(vz, "m/s").slice(1, -1)}$`),
    ],
  };
};

// ===========================================================================
// Antiproportionalität λ gegen v

const STRAHLEN = [
  { name: "Neutronen", m: MN, k: 395.6 },
  { name: "Heliumatome", m: 6.646e-27, k: 99.7 },
  { name: "Wasserstoffmoleküle", m: 3.348e-27, k: 197.9 },
  { name: "Neonatome", m: 3.351e-26, k: 19.77 },
];
const V_REIHEN = [[0.8, 1, 1.25, 1.6, 2], [1, 1.25, 1.6, 2, 2.5], [0.5, 0.8, 1, 1.6, 2.5], [1, 1.6, 2, 2.5, 4]];

function punkteBild(vs: number[], lams: number[]): Content {
  const max = Math.max(...lams);
  const yStep = max > 250 ? 100 : max > 100 ? 50 : max > 50 ? 20 : max > 20 ? 10 : 5;
  return {
    t: "coord", xMin: 0, xMax: Math.ceil(Math.max(...vs)) + 0.5, xStep: 0.5, xLabelEvery: 1, yMin: 0, yMax: (Math.floor(max / yStep) + 1) * yStep, yStep,
    xLabel: "$v$ in km·s⁻¹", yLabel: "$λ$ in pm",
    points: vs.map((v, i) => ({ at: [v, rund(lams[i]!, 3)] as [number, number], label: "" })),
  } as Content;
}

const lambdaV1: Gen = (rng) => {
  const t = pick(rng, STRAHLEN);
  const vs = pick(rng, V_REIHEN);
  const lams = vs.map((v) => rund((t.k / v) * (1 + (rng() - 0.5) * 0.02), 3));
  const i = pick(rng, [0, 1, 2]);
  const vNeu = vs[i]! * pick(rng, [2, 4, 0.5]);
  const lamNeu = (vs[i]! * lams[i]!) / vNeu;
  return {
    context: `${t.name} ${vs.join(" ")}`,
    intro: [...intro(`Für ${t.name} wurde die de-Broglie-Wellenlänge bei verschiedenen Geschwindigkeiten gemessen.`), punkteBild(vs, lams)],
    steps: [
      frageSchritt(rng, {
        f: "Welches Modell passt zu den Messpunkten?",
        r: "$\\lambda$ ist antiproportional zu $v$.",
        w: [
          { text: "$\\lambda$ ist proportional zu $v$.", grund: "Dann würden die Punkte auf einer steigenden Ursprungsgeraden liegen." },
          { text: "$\\lambda$ fällt mit wachsendem $v$ linear ab.", grund: "Lege ein Lineal an: Liegen die Punkte wirklich auf einer Geraden?" },
          { text: "$\\lambda$ ist unabhängig von $v$.", grund: "Dann lägen alle Punkte auf gleicher Höhe." },
        ],
        h: "Vergleiche zwei Punkte, bei denen sich die Geschwindigkeit verdoppelt. Was geschieht mit der Wellenlänge?",
        e: "Bei doppelter Geschwindigkeit ist die Wellenlänge halb so groß. Das passt zur Antiproportionalität $\\lambda \\sim \\frac{1}{v}$.",
      }),
      step(`Bei ${sg(vs[i]!, "km/s", "v")} ist $\\lambda = ${tx(lams[i]!, 3)}\\,\\mathsf{pm}$. Sage nach deinem Modell die Wellenlänge bei ${sg(vNeu, "km/s", "v")} voraus.`,
        [groesse(lamNeu, "pm", "$\\lambda =$", ["pm", "nm", "m"], 0.02, [{ value: (lams[i]! * vNeu) / vs[i]!, message: "Schneller heißt hier kürzere Wellenlänge. Hast du den Faktor richtig herum angewendet?" }])],
        "Um welchen Faktor ändert sich die Geschwindigkeit? Die Wellenlänge ändert sich mit dem Kehrwert.",
        `Die Geschwindigkeit ändert sich um den Faktor $${tx(vNeu / vs[i]!)}$, die Wellenlänge um den Kehrwert: $\\lambda = ${tx(lamNeu, 3)}\\,\\mathsf{pm}$.`),
    ],
  };
};

const lambdaV2: Gen = (rng) => {
  const konstant = rng() < 0.7;
  const t = pick(rng, STRAHLEN);
  const vs = pick(rng, V_REIHEN);
  // falsche Vermutung in einem Teil der Fälle: die Reihe gehört zu λ ~ 1/v²
  const lams = vs.map((v) => rund((konstant ? t.k / v : (t.k * vs[2]!) / (v * v)) * (1 + (rng() - 0.5) * 0.02), 3));
  const produkte = vs.map((v, i) => rund(v * lams[i]!, 3));
  // nicht bei v = 1: dort wäre das Produkt die abgeschriebene Wellenlänge
  const rechnen3 = vs.map((v, i) => (v === 1 ? -1 : i)).filter((i) => i >= 0).filter((_, k) => k % 2 === 0).slice(0, 3);
  const mittel = rechnen3.reduce((s, i) => s + produkte[i]!, 0) / rechnen3.length;
  const antworten = shuffled(rng, [
    { text: "Ja, das Produkt $\\lambda \\cdot v$ streut nur wenig um einen festen Wert.", ok: konstant, grund: "Vergleiche das größte und das kleinste Produkt. Ist der Unterschied nur Streuung oder ein Trend?" },
    { text: "Nein, das Produkt $\\lambda \\cdot v$ ändert sich deutlich in eine Richtung.", ok: !konstant, grund: "Vergleiche das größte und das kleinste Produkt. Ist der Unterschied nur Streuung oder ein Trend?" },
    { text: "Ja, denn $\\lambda$ wird kleiner, wenn $v$ wächst.", ok: false, grund: "Auch andere Zusammenhänge fallen. Welche Größe muss bei Antiproportionalität gleich bleiben?" },
    { text: "Nein, denn die Werte von $\\lambda$ sind nicht alle gleich.", ok: false, grund: "Bei Antiproportionalität muss $\\lambda$ selbst nicht gleich bleiben. Was dann?" },
  ]);
  return {
    context: `${t.name} ${vs.join(" ")} ${konstant}`,
    intro: intro(`Eine Gruppe hat für ${t.name} aus ihren Messungen zu mehreren Geschwindigkeiten die Wellenlänge ausgewertet. Du prüfst, ob ihre Reihe zu $\\lambda \\sim \\frac{1}{v}$ passt.`),
    steps: [
      step("Berechne die fehlenden Produkte $\\lambda \\cdot v$.",
        [tabelle(["$v$ in $\\mathsf{\\frac{km}{s}}$", "$\\lambda$ in $\\mathsf{pm}$", "$\\lambda \\cdot v$ in $\\mathsf{pm \\cdot \\frac{km}{s}}$"],
          vs.map((v, i) => [[de(v)], [de(lams[i]!, 3)], [rechnen3.includes(i) ? zahlGap(produkte[i]!, { decimal: true, relTolerance: 0.01 }) : de(produkte[i]!, 3)]]))],
        "Multipliziere in jeder Zeile die Werte der ersten beiden Spalten.",
        rechnen3.map((i) => `$${tx(lams[i]!, 3)} \\cdot ${tx(vs[i]!)} \\approx ${tx(produkte[i]!, 3)}$`).join("\n")),
      step("Ist $\\lambda$ in dieser Reihe antiproportional zu $v$?",
        [{ t: "choice", options: antworten.map((a) => a.text), answer: [antworten.findIndex((a) => a.ok)], mistakes: antworten.flatMap((a, option) => (a.ok ? [] : [{ option, message: a.grund }])) }],
        "Bei Antiproportionalität ist das Produkt der beiden Größen konstant.",
        konstant ? `Das Produkt bleibt bei etwa $${tx(mittel, 3)}\\,\\mathsf{pm \\cdot \\frac{km}{s}}$. Also ist $\\lambda$ antiproportional zu $v$.` : "Das Produkt nimmt mit wachsender Geschwindigkeit deutlich ab, die Reihe passt nicht zu $\\lambda \\sim \\frac{1}{v}$. Die Werte fallen wie $\\frac{1}{v^{2}}$: Bei der Auswertung wurde offenbar zweimal durch $v$ geteilt. Die Beziehung von de Broglie ist damit nicht widerlegt, die Reihe ist falsch ausgewertet."),
    ],
  };
};

/** je Strahl: gerundete Steigung der gezeigten Geraden und Gitterabstand der λ-Achse */
const DREIECK: Record<string, [number, number]> = { Neutronen: [400, 100], Heliumatome: [100, 25], Wasserstoffmoleküle: [200, 50], Neonatome: [20, 5] };

const lambdaV3: Gen = (rng) => {
  const t = pick(rng, STRAHLEN);
  const vs = pick(rng, [[0.5, 0.8, 1, 1.25, 2, 4], [0.5, 1, 1.25, 2, 2.5, 5], [0.8, 1, 1.25, 2, 4, 5], [0.5, 0.8, 1.25, 2, 2.5, 4]]);
  const xs = vs.map((v) => rund(1 / v, 4));
  const lams = vs.map((v) => rund((t.k / v) * (1 + (rng() - 0.5) * 0.03), 3));
  const punkte = xs.map((x, i) => [x, lams[i]!] as [number, number]);
  // Ausgleichsgerade durch den Ursprung
  const k = punkte.reduce((s, [x, y]) => s + x * y, 0) / punkte.reduce((s, [x]) => s + x * x, 0);
  // Gerade im Steigungsdreieck: runde Steigung, damit beide Ecken auf Gitterlinien liegen
  const [kRund, yStepDreieck] = DREIECK[t.name]!;
  const h = kRund * 1e-9 * t.m;
  const xMax = 2.25;
  const yStep = yStepDreieck;
  const yMax = Math.ceil((Math.max(k, kRund) * xMax) / yStep) * yStep;
  const achsen = (extra: Record<string, unknown>): Content => ({
    t: "coord", xMin: 0, xMax, xStep: 0.25, xLabelEvery: 0.5, yMin: 0, yMax, yStep, yLabelEvery: 2,
    xLabel: "Kehrwert von $v$ in s·km⁻¹", yLabel: "$λ$ in pm", ...extra,
  }) as Content;
  const rechnen3 = [0, 2, 4];
  const spanne = Math.max(...lams) - Math.min(...lams);
  const dx = 1, dy = kRund;
  return {
    context: `${t.name} ${vs.join(" ")}`,
    intro: intro(`Für ${t.name} mit der Masse ${sg(t.m, "kg", "m", 4)} wurden Geschwindigkeit und de-Broglie-Wellenlänge gemessen. Bestimme daraus das plancksche Wirkungsquantum $h$.`),
    steps: [
      step("Ergänze die fehlenden Werte der Spalte $\\frac{1}{v}$.",
        [tabelle(["$v$ in $\\mathsf{\\frac{km}{s}}$", "$\\lambda$ in $\\mathsf{pm}$", "$\\frac{1}{v}$ in $\\mathsf{\\frac{s}{km}}$"],
          vs.map((v, i) => [[de(v)], [de(lams[i]!, 3)], [rechnen3.includes(i) ? zahlGap(xs[i]!, { decimal: true, relTolerance: 0.01 }) : de(xs[i]!, 3)]]))],
        "Teile 1 durch die Geschwindigkeit in der ersten Spalte.",
        rechnen3.map((i) => `$\\frac{1}{${tx(vs[i]!)}} = ${tx(xs[i]!, 3)}$`).join("\n")),
      step("Zeichne die Ausgleichsgerade durch den Ursprung.",
        [achsen({
          dots: punkte,
          draw: [{ gap: "curve", kind: "line", answer: { m: rund(k, 8), b: 0 }, snap: 1, snapY: yStep / 2, throughOrigin: true, band: { at: [xs[xs.length - 1]!, xs[0]!], tol: 1e-6 }, fitTo: { points: punkte, maxWorse: rund(0.04 * spanne, 4) } }],
        })],
        "Die Gerade muss nicht durch jeden Punkt gehen. Etwa gleich viele Punkte liegen darüber und darunter.",
        `Die Punkte liegen nahe an einer Ursprungsgeraden. Also ist $\\lambda \\sim \\frac{1}{v}$.`),
      step("Die Ausgleichsgerade ist eingezeichnet. Lies am Steigungsdreieck ab und gib die Steigung $k = \\frac{\\Delta \\lambda}{\\Delta \\left(\\frac{1}{v}\\right)}$ mit Einheit an.",
        [achsen({ dots: punkte, graphs: [{ fn: `${kRund}*x`, domain: [0, xMax] }], slopes: [{ at: [0.5, kRund * 0.5], dx, dy, dxLabel: "1 s·km⁻¹", dyLabel: "Δ$λ$" }] }),
          groesse(kRund, "pm·km/s", "$k =$", ["pm·km/s", "pm", "km/s"], 0.03, [
            fw(1.5 * kRund, "$\\Delta \\lambda$ ist nur der Zuwachs zwischen den beiden Ecken. Wo beginnt das Dreieck?"),
            fw(0.5 * kRund, "Hast du die untere Ecke abgelesen? Gefragt ist der Höhenunterschied zwischen beiden Ecken."),
            fw(1 / kRund, "Die Steigung ist der Höhenunterschied durch den waagerechten Unterschied. Was steht im Zähler?"),
          ])],
        "Lies an beiden Ecken des Dreiecks die Höhe ab. Wie viel geht die Gerade nach oben, wenn sie um eine Einheit nach rechts geht?",
        `Von $${tx(kRund * 0.5)}\\,\\mathsf{pm}$ bis $${tx(kRund * 1.5)}\\,\\mathsf{pm}$ auf $1\\,\\mathsf{\\frac{s}{km}}$, also:\n$k = ${tx(kRund)}\\,\\mathsf{pm \\cdot \\frac{km}{s}}$`),
      step("Berechne aus der Steigung das plancksche Wirkungsquantum.",
        [groesse(h, "J·s", "$h =$", ["J·s", "J", "kg"], 0.08, [
          fw(kRund * t.m, "In der Steigung stecken Pikometer und Kilometer. Rechne beide in Meter um."),
          ...vorsatz(h),
          fw(kRund * 1e-9 / t.m, "Aus der de-Broglie-Gleichung folgt $h = m \\cdot \\lambda \\cdot v$. Musst du durch die Masse teilen oder malnehmen?"),
        ])],
        "Aus der de-Broglie-Gleichung folgt $h = m \\cdot \\lambda \\cdot v$. Welche Größe ist hier das Produkt aus $\\lambda$ und $v$?",
        `$h = m \\cdot k$ mit $k = ${tx(kRund)} \\cdot 10^{-12}\\,\\mathsf{m} \\cdot 10^{3}\\,\\mathsf{\\frac{m}{s}}$:\n$h \\approx ${tx(h / 1e-34, 3)} \\cdot 10^{-34}\\,\\mathsf{J \\cdot s}$`),
    ],
  };
};

// ===========================================================================
// Optische Analogieversuche

type Muster = "reiheW" | "reiheS" | "raster" | "ringe" | "schraeg" | "weitW" | "weitS";
/** Schirmbild: helle Punkte oder Ringe um die Mitte */
function musterBild(m: Muster): Content {
  const c = 3;
  const items: SketchItem[] = [{ k: "rect", at: [0.2, 0.2], w: 5.6, h: 5.6 }];
  const punkt = (x: number, y: number) => items.push({ k: "circle", center: [c + x, c + y], r: 0.1, fill: "accent", color: "accent" });
  if (m === "ringe") {
    punkt(0, 0);
    for (const r of [1.1, 1.9]) items.push({ k: "circle", center: [c, c], r, color: "accent" });
  } else {
    for (let i = -2; i <= 2; i++) {
      if (m === "reiheW") punkt(i, 0);
      if (m === "reiheS") punkt(0, i);
      if (m === "schraeg") punkt(i * 0.8, i * 0.8);
      if (m === "weitW" && Math.abs(i) <= 1) punkt(i * 2, 0);
      if (m === "weitS" && Math.abs(i) <= 1) punkt(0, i * 2);
      if (m === "raster") for (let j = -2; j <= 2; j++) punkt(i, j);
    }
  }
  return { t: "sketch", width: 7, height: 6, items, alt: "Schirmbild" };
}

const AUFBAUTEN: { text: string; m: Muster }[] = [
  { text: "senkrechte Striche", m: "reiheW" },
  { text: "waagerechte Striche", m: "reiheS" },
  { text: "Kreuzgitter", m: "raster" },
  { text: "schräge Striche", m: "schraeg" },
  { text: "senkrechte Striche, viel enger", m: "weitW" },
  { text: "waagerechte Striche, viel enger", m: "weitS" },
];
const RINGQUELLEN = ["Laser durch ein schnell gedrehtes Kreuzgitter", "Elektronen durch eine Graphitfolie"];

const analogie1: Gen = (rng) => {
  const wahlA = pickN(rng, AUFBAUTEN, 3);
  const reihenfolge = shuffled(rng, wahlA.map((a) => a.m));
  const namen = ["Bild A", "Bild B", "Bild C"];
  const q = pick(rng, RINGQUELLEN);
  const bilder = shuffled(rng, ["ringe", "raster", "reiheW"] as Muster[]);
  return {
    context: `${wahlA.map((a) => a.m).join(" ")} ${q}`,
    intro: intro("Laserlicht fällt nacheinander durch drei ruhende Gitter auf einen Schirm."),
    steps: [
      step("Ordne jedem Aufbau sein Schirmbild zu.",
        [{ t: "match", left: wahlA.map((a) => a.text), right: namen, answer: wahlA.map((a) => reihenfolge.indexOf(a.m)), rightCards: reihenfolge.map((m) => musterBild(m)) }],
        "Ein Gitter lenkt das Licht quer zu seinen Strichen ab.",
        "Die Maxima liegen senkrecht zur Richtung der Striche, und engere Striche setzen sie weiter auseinander. Ein Kreuzgitter lenkt in zwei Richtungen ab und liefert ein Punktraster."),
      step(`Welches Bild passt zum Versuch „${q}“?`,
        [{ t: "choice", options: namen, cards: bilder.map((m) => musterBild(m)), cardNames: false, answer: [bilder.indexOf("ringe")], mistakes: [{ option: bilder.indexOf("raster"), message: "Ein Raster entsteht, wenn die Gitterstriche nur zwei feste Richtungen haben. Welche Richtungen kommen hier vor?" }, { option: bilder.indexOf("reiheW"), message: "Eine Punktreihe entsteht bei Strichen in nur einer Richtung." }] }],
        "Überlege, in wie vielen Richtungen die Abstände hier liegen.",
        "Sind alle Drehlagen vorhanden, werden aus Punkten Ringe."),
    ],
  };
};

const analogie2: Gen = (rng) => {
  const g = pick(rng, [4, 5]);
  const L = pick(rng, [1.5, 2, 2.5]);
  const lamNm = pick(rng, [450, 488, 532, 594, 633]);
  const r = rund(((lamNm * 1e-9) / (g * 1e-6)) * L * 100, 3);
  const lam = rund(((r / 100) * g * 1e-6) / L / 1e-9, 3);
  const rE = pick(rng, [1.1, 1.3, 1.6, 1.8, 2.2]);
  const lam1 = pick(rng, [20, 24, 30]);
  const lam2 = pick(rng, [12, 15, 18, 36, 40].filter((x) => x !== lam1));
  const r2 = (rE * lam2) / lam1;
  return {
    context: `g ${g} L ${L} λ ${lamNm}`,
    intro: intro(`Du drehst ein Kreuzgitter mit ${sg(g, "µm", "g")} schnell im Laserstrahl. Auf dem Schirm im Abstand ${sg(L, "m", "L")} erscheint der erste Ring mit dem Radius ${sg(r, "cm", "r")}.`),
    steps: [
      step("Berechne die Wellenlänge des Lasers. Die Winkel sind klein.",
        [groesse(lam, "nm", "$\\lambda =$", ["nm", "µm", "m"], 0.02, [
          fw(lam * 100, "Rechne den Radius zuerst in Meter um."),
          fw((g * 1e-6 * L) / (r / 100) / 1e-9, "Prüfe, was im Zähler steht: Wird der Radius größer, wenn die Wellenlänge wächst?"),
          ...vorsatz(lam),
        ])],
        "Bei kleinen Winkeln gilt $\\sin(\\alpha) \\approx \\tan(\\alpha) = \\frac{r}{L}$. Was sagt die Gittergleichung dazu?",
        `$g \\cdot \\sin(\\alpha) = \\lambda$ mit $\\sin(\\alpha) \\approx \\frac{r}{L}$:\n$\\lambda = \\frac{g \\cdot r}{L} = ${tx(lam, 3)}\\,\\mathsf{nm}$`),
      step(`In der Elektronenröhre hat der innere Ring bei $\\lambda = ${lam1}\\,\\mathsf{pm}$ den Radius ${sg(rE, "cm", "r")}. Wie groß ist er bei $\\lambda = ${lam2}\\,\\mathsf{pm}$?`,
        [groesse(r2, "cm", "$r =$", ["cm", "mm", "m"], 0.02, [
          fw((rE * lam1) / lam2, "Längere Wellen werden stärker gebeugt. Wird der Ring also größer oder kleiner?"),
          fw(rE, "Die Wellenlänge ist jetzt eine andere. Bleibt der Winkel dann gleich?"),
          fw(rE + (lam2 - lam1) / 10, "Der Radius ist proportional zur Wellenlänge. Rechne mit einem Faktor, nicht mit einem Unterschied."),
        ])],
        "Wie im Lichtversuch ist der Ringradius bei kleinen Winkeln proportional zur Wellenlänge.",
        `$r \\sim \\lambda$, also:\n$r = ${tx(rE)}\\,\\mathsf{cm} \\cdot \\frac{${lam2}}{${lam1}} = ${tx(r2, 3)}\\,\\mathsf{cm}$`),
    ],
  };
};

/** Kombinationen, die einen Netzebenenabstand wie in einer wirklichen Folie ergeben (120 bis 250 pm) */
const FOLIENVERSUCHE: [number, number, number][] = [450, 532, 633].flatMap((lamL) => [4, 5, 8, 10].flatMap((g) => [2, 3, 4, 5, 6, 8].map((U) => [lamL, g, U] as [number, number, number])))
  .filter(([lamL, g, U]) => { const d = (g * 1000 * lambdaU(U * 1000)) / 1e-12 / lamL; return d >= 120 && d <= 250; });

const analogie3: Gen = (rng) => {
  const [lamL, g, U] = pick(rng, FOLIENVERSUCHE);
  const lamE = rund(lambdaU(U * 1000) / 1e-12, 3);
  const dErg = (g * 1000 * lamE) / lamL;
  return {
    context: `λ ${lamL} g ${g} U ${U}`,
    intro: intro(`Ein gedrehtes Kreuzgitter mit ${sg(g, "µm", "g")} liefert mit Laserlicht (${sg(lamL, "nm", "λ_L")}) einen Ring. Elektronen mit $\\lambda_{e} = ${tx(lamE, 3)}\\,\\mathsf{pm}$ erzeugen an einer unbekannten Folie einen Ring unter demselben Winkel.`),
    steps: [
      frageSchritt(rng, {
        f: "Wie hängen die Größen beider Versuche bei gleichem Winkel zusammen?",
        r: "$\\frac{d}{g} = \\frac{\\lambda_{e}}{\\lambda_{L}}$",
        w: [
          { text: "$\\frac{d}{g} = \\frac{\\lambda_{L}}{\\lambda_{e}}$", grund: "Kürzere Wellen brauchen für denselben Winkel kleinere Abstände." },
          { text: "$d \\cdot \\lambda_{e} = g \\cdot \\lambda_{L}$", grund: "Für beide Versuche gilt Abstand mal Sinus gleich Wellenlänge. Löse jeweils nach dem Sinus auf." },
          { text: "$\\frac{d}{g} = \\frac{\\lambda_{e} \\cdot \\lambda_{e}}{\\lambda_{L} \\cdot \\lambda_{L}}$", grund: "Die Wellenlängen gehen beide nur einmal ein, nicht im Quadrat." },
        ],
        h: "Schreibe für beide Versuche den Sinus des Winkels auf.",
        e: "Aus $\\sin(\\alpha) = \\frac{\\lambda_{L}}{g}$ und $\\sin(\\alpha) = \\frac{\\lambda_{e}}{d}$ folgt $\\frac{d}{g} = \\frac{\\lambda_{e}}{\\lambda_{L}}$.",
      }),
      step("Berechne den Netzebenenabstand $d$ der Folie.",
        [groesse(dErg, "pm", "$d =$", ["pm", "nm", "m"], 0.02, [
          fw((g * 1e6 * lamL) / lamE, "Der Atomabstand muss viel kleiner sein als die Gitterkonstante des Lichtgitters."),
          ...vorsatz(dErg),
        ])],
        "Bringe beide Wellenlängen in dieselbe Einheit.",
        `$d = g \\cdot \\frac{\\lambda_{e}}{\\lambda_{L}} = ${tx(dErg, 3)}\\,\\mathsf{pm}$`),
    ],
  };
};

// ===========================================================================
// Mathematische Beschreibung der Elektronenbeugung (eA)

const HERL_U = [2500, 3000, 3500, 4000, 4500, 5000, 6000, 7000, 8000, 9000];
const lambdaSchritt = (U: number, lam: number): Step => step("Berechne zuerst die de-Broglie-Wellenlänge der Elektronen.",
  [groesse(lam, "pm", "$\\lambda =$", ["pm", "nm", "m"], 0.02, [
    fw(lam * Math.SQRT2, "Prüfe den Ausdruck unter der Wurzel: Welcher Zahlenfaktor gehört zur Bewegungsenergie?"),
    fw(lam / Math.SQRT2, "Prüfe den Ausdruck unter der Wurzel: Steht die 2 dort nur einmal?"),
    fw(lam * Math.sqrt(1000), "In welcher Einheit hast du die Spannung eingesetzt?"),
    ...vorsatz(lam),
  ])],
  "Die Elektronen haben die Bewegungsenergie $e \\cdot U_{A}$. Daraus folgt ihr Impuls.",
  `$\\lambda = \\frac{h}{\\sqrt{2 \\cdot m \\cdot e \\cdot U_{A}}}$ mit ${sg(U / 1000, "kV", "U_A")}:\n$\\lambda = ${tx(lam, 3)}\\,\\mathsf{pm}$`);

const KONSTANTEN = `Es ist ${sg(ME, "kg", "m", 4)}, ${sg(E, "C", "e", 4)} und ${sg(H, "J·s", "h", 4)}.`;

const herl1: Gen = (rng) => {
  const U = pick(rng, HERL_U);
  const d = pick(rng, [213, 123]);
  const lam = lambdaU(U) / 1e-12;
  const r = (L_ROEHRE * 100 * lam) / d;
  return {
    context: `U ${U} d ${d}`,
    intro: intro(`In der Elektronenbeugungsröhre mit ${sg(13.5, "cm", "L")} ist die Spannung ${sg(U / 1000, "kV", "U_A")}. Ein Ring gehört zum Netzebenenabstand ${sg(d, "pm", "d")}. ${KONSTANTEN}`),
    steps: [
      lambdaSchritt(U, lam),
      step("Berechne den Radius $r$ des Rings erster Ordnung. Die Winkel sind klein, es gilt $\\sin(\\alpha) = \\frac{\\lambda}{d}$ und $\\tan(\\alpha) = \\frac{r}{L}$.",
        [groesse(r, "cm", "$r =$", ["cm", "mm", "m"], 0.03, [
          fw(2 * r, "Gefragt ist der Radius, nicht der Durchmesser."),
          fw((L_ROEHRE * 100 * d) / lam, "Wird der Ring größer oder kleiner, wenn der Netzebenenabstand wächst?"),
          fw(10 * r, "Dein Wert ist zehnmal zu groß. In welcher Einheit hast du die Länge $L$ eingesetzt?"),
          fw(r / 10, "Dein Wert ist zehnmal zu klein. In welcher Einheit hast du die Länge $L$ eingesetzt?"),
        ])],
        "Für kleine Winkel sind Sinus und Tangens fast gleich. Setze die beiden Ausdrücke gleich.",
        `Aus $\\frac{r}{L} = \\frac{\\lambda}{d}$ folgt:\n$r = \\frac{L \\cdot \\lambda}{d} = ${tx(r, 3)}\\,\\mathsf{cm}$`),
    ],
  };
};

/** Leuchtschirm mit einem Ring und einem Lineal in cm, das im Mittelpunkt beginnt */
function ringSchirm(r: number): Content {
  const e = 2.4; // Kästchen je cm
  const c = rund(Math.max(r * e, 1.4) + 0.4, 4); // Mittelpunkt
  const x = (cm: number) => rund(c + cm * e, 4);
  // Ring geschlossen; nur wo er eine Zahl unter dem Lineal kreuzen würde, bleibt eine schmale Lücke
  const R = r * e;
  const zahlOrt = [0, 1, 2, 3].map((n) => [n * e, -0.95] as const).find(([px, py]) => Math.abs(Math.hypot(px, py) - R) < 0.45);
  const luecke = zahlOrt ? 0.35 / R : 0;
  const mitte = zahlOrt ? Math.atan2(zahlOrt[1], zahlOrt[0]) : 0;
  const bogen = Array.from({ length: 73 }, (_, i) => {
    const w = mitte + luecke + (i / 72) * (2 * Math.PI - 2 * luecke);
    return [rund(c + R * Math.cos(w), 4), rund(c + R * Math.sin(w), 4)] as [number, number];
  });
  const items: SketchItem[] = [
    { k: "poly", open: true, color: "accent", points: bogen },
    { k: "circle", center: [c, c], r: 0.14, fill: "accent", color: "accent" },
    { k: "line", from: [c, c], to: [x(3.5), c] },
  ];
  for (let i = 0; i <= 35; i++) {
    const lang = i % 10 === 0 ? 0.5 : i % 5 === 0 ? 0.35 : 0.2;
    items.push({ k: "line", from: [x(i / 10), c], to: [x(i / 10), rund(c - lang, 4)] });
    if (i % 10 === 0) items.push({ k: "text", at: [x(i / 10), rund(c - 0.95, 4)], text: String(i / 10) });
  }
  items.push({ k: "text", at: [rund(x(3.5) + 0.7, 4), rund(c - 0.95, 4)], text: "cm" });
  return { t: "sketch", width: rund(Math.max(x(3.5) + 1.5, 2 * c), 4), height: rund(2 * c, 4), items, alt: "Leuchtschirm mit einem Ring um die Mitte und einem Lineal in Zentimetern" };
}

const herl2: Gen = (rng) => {
  const U = pick(rng, HERL_U);
  const d = pick(rng, [213, 123, 205, 178, 246]);
  const lam = lambdaU(U) / 1e-12;
  const r = Number(((L_ROEHRE * 100 * lam) / d).toFixed(1));
  const dErg = (L_ROEHRE * 100 * lam) / r;
  return {
    context: `U ${U} d ${d}`,
    intro: [...intro(`Bei ${sg(U / 1000, "kV", "U_A")} zeigt eine Elektronenbeugungsröhre mit ${sg(13.5, "cm", "L")} den abgebildeten Ring. ${KONSTANTEN}`), ringSchirm(r)],
    steps: [
      step("Lies den Radius des Rings am Lineal ab.",
        [zeile("$r =$ ", zahl(r, [fw(2 * r, "Gemessen wird vom Mittelpunkt bis zum Ring, nicht über den ganzen Ring."), fw(10 * r, "Die großen Zahlen am Lineal sind Zentimeter, nicht Millimeter.")], { tolerance: 0.02 }), " cm")],
        "Das Lineal beginnt im Mittelpunkt. Jeder kleine Strich steht für ein Zehntel.",
        `Der Ring schneidet das Lineal bei $${tx(r)}\\,\\mathsf{cm}$.`),
      lambdaSchritt(U, lam),
      step("Berechne den Netzebenenabstand, der zu diesem Ring gehört.",
        [groesse(dErg, "pm", "$d =$", ["pm", "nm", "m"], 0.05, [
          fw(dErg / 2, "Hast du den Radius oder den Durchmesser eingesetzt?"),
          fw(2 * dErg, "Prüfe den Radius: Er reicht vom Mittelpunkt bis zum Ring."),
          ...vorsatz(dErg),
        ])],
        "Für kleine Winkel gilt $\\frac{r}{L} = \\frac{\\lambda}{d}$. Länge und Radius kürzen sich, wenn beide dieselbe Einheit haben.",
        `$d = \\frac{L \\cdot \\lambda}{r} = ${tx(dErg, 3)}\\,\\mathsf{pm}$`),
    ],
  };
};

const FOLIEN: [number, number][] = [[213, 123], [232, 201], [246, 142], [205, 178], [256, 181]];

const herl3: Gen = (rng) => {
  const U = pick(rng, HERL_U);
  const [dGross, dKlein] = pick(rng, FOLIEN);
  const lam = lambdaU(U) / 1e-12;
  const rInnen = Number(((L_ROEHRE * 100 * lam) / dGross).toFixed(2));
  const rAussen = Number(((L_ROEHRE * 100 * lam) / dKlein).toFixed(2));
  // welcher Name innen liegt, wechselt
  const innenIstA = rng() < 0.5;
  const ringe = [
    { name: "A", r: innenIstA ? rInnen : rAussen },
    { name: "B", r: innenIstA ? rAussen : rInnen },
  ];
  const d = ringe.map((q) => (L_ROEHRE * 100 * lam) / q.r);
  const gross = rng() < 0.5;
  const antwort = ringe.findIndex((q) => (gross ? q.r === rInnen : q.r === rAussen));
  const faktor = pick(rng, [4, 0.25]);
  const neu = ringe[0]!.r / Math.sqrt(faktor);
  return {
    context: `U ${U} d ${dGross}/${dKlein} ${innenIstA} ${gross}`,
    intro: intro(`Eine Folie erzeugt bei ${sg(U / 1000, "kV", "U_A")} zwei Ringe: Ring A mit dem Radius ${sg(ringe[0]!.r, "cm", "r_A")} und Ring B mit dem Radius ${sg(ringe[1]!.r, "cm", "r_B")}. Der Schirm ist ${sg(13.5, "cm", "L")} entfernt. ${KONSTANTEN}`),
    steps: [
      frageSchritt(rng, {
        f: `Die Folie hat zwei Netzebenenabstände. Welcher Ring gehört zum ${gross ? "größeren" : "kleineren"}?`,
        r: `Ring ${ringe[antwort]!.name}`,
        w: [
          { text: `Ring ${ringe[1 - antwort]!.name}`, grund: "Ein weites Gitter lenkt nur wenig ab. Welcher Ring hat den kleineren Winkel?" },
          { text: "beide Ringe gehören zu demselben Abstand", grund: "Zu jedem Abstand gehört ein eigener Winkel und damit ein eigener Ring." },
          { text: "das lässt sich erst mit einer zweiten Spannung sagen", grund: "Beide Ringe entstehen mit derselben Wellenlänge. Was unterscheidet sie dann?" },
        ],
        h: "Vergleiche mit dem Gitter: Was passiert mit den Maxima, wenn der Spaltabstand größer wird?",
        e: "$\\sin(\\alpha) = \\frac{\\lambda}{d}$: Zum größeren $d$ gehört der kleinere Winkel, also der Ring mit dem kleineren Radius.",
      }),
      step("Berechne zu jedem Ring den Netzebenenabstand.",
        [tabelle(["Ring", "$d$ in $\\mathsf{pm}$"], ringe.map((q, i) => [[q.name], [zahl(rund(d[i]!, 3), abseits(rund(d[1 - i]!, 3), [
          fw(rund(d[i]!, 3) / 2, "Hast du den Radius oder den Durchmesser eingesetzt?"),
          fw(rund(d[i]!, 3) * Math.SQRT2, "Prüfe die Wellenlänge: Welcher Zahlenfaktor steht unter der Wurzel?"),
        ]), { relTolerance: 0.03 })]]), true)],
        "Bestimme zuerst die de-Broglie-Wellenlänge aus der Spannung. Für jeden Ring gilt dann $\\frac{r}{L} = \\frac{\\lambda}{d}$.",
        `$\\lambda = ${tx(lam, 3)}\\,\\mathsf{pm}$\n$d_{A} = \\frac{L \\cdot \\lambda}{r_{A}} = ${tx(d[0]!, 3)}\\,\\mathsf{pm}$\n$d_{B} = \\frac{L \\cdot \\lambda}{r_{B}} = ${tx(d[1]!, 3)}\\,\\mathsf{pm}$`),
      step(`Nun ist die Spannung ${faktor > 1 ? "4-mal so groß" : "nur noch ein Viertel so groß"}. Wie groß ist der Radius von Ring A jetzt? Die Winkel sind klein.`,
        [groesse(neu, "cm", "$r_{A} =$", ["cm", "mm", "m"], 0.03, [
          fw(ringe[0]!.r * Math.sqrt(faktor), "Wird die Wellenlänge bei höherer Spannung größer oder kleiner?"),
          fw(ringe[0]!.r / faktor, "In der Wellenlänge steht die Wurzel aus der Spannung."),
          fw(ringe[0]!.r * faktor, "Der Radius ist nicht proportional zur Spannung. Was ändert die Spannung zuerst?"),
          fw(ringe[0]!.r, "Die Spannung ändert die Wellenlänge. Kann der Ring dann gleich bleiben?"),
        ])],
        "Überlege zuerst, um welchen Faktor sich die Wellenlänge ändert. Der Radius ändert sich genauso.",
        `$\\lambda \\sim \\frac{1}{\\sqrt{U_{A}}}$, die Wellenlänge wird also ${faktor > 1 ? "halb" : "doppelt"} so groß:\n$r_{A} = ${tx(neu, 3)}\\,\\mathsf{cm}$`),
    ],
  };
};

// ===========================================================================
// Doppelspalt mit massebehafteten Quantenobjekten

interface Strahl { plural: string; dativ: string; m: number; g: number; gText: [number, string]; a: number; v: number[]; aufbau: string[]; einheit: "nm" | "pm" }
const DOPPEL: Strahl[] = [
  { plural: "kalte Neutronen", dativ: "kalten Neutronen", m: MN, g: 126e-6, gText: [126, "µm"], a: 5, v: [150, 165, 180, 200, 220, 235, 250], einheit: "nm", aufbau: ["Quelle für kalte Neutronen", "Auswahl einer Geschwindigkeit", "Doppelspalt", "verschiebbares Zählrohr"] },
  { plural: "Fulleren-Moleküle C60", dativ: "Fulleren-Molekülen C60", m: 1.196e-24, g: 100e-9, gText: [100, "nm"], a: 1.25, v: [110, 120, 130, 150, 165, 180, 210], einheit: "pm", aufbau: ["Ofen, der Moleküle verdampft", "Auswahl einer Geschwindigkeit", "Gitter mit feinen Schlitzen", "Nachweisgerät hinter dem Gitter"] },
  { plural: "Heliumatome", dativ: "Heliumatomen", m: 6.646e-27, g: 8e-6, gText: [8, "µm"], a: 1.9, v: [900, 1000, 1100, 1300, 1500, 1650, 1800], einheit: "pm", aufbau: ["Düse, aus der das Gas strömt", "Blende, die einen feinen Strahl formt", "Doppelspalt", "verschiebbarer Atomdetektor"] },
];
const BEOBACHTUNG = {
  f: "Was zeigt der Detektor, wenn man ihn quer zum Strahl verschiebt?",
  r: "abwechselnd viele und wenige Nachweise, also Streifen",
  w: [
    { text: "genau zwei scharfe Häufungen hinter den beiden Öffnungen", grund: "Das erwartet man von kleinen Kugeln. Der Versuch zeigt mehr Häufungen." },
    { text: "überall gleich viele Nachweise über den ganzen Bereich", grund: "Dann gäbe es keine Stellen mit Verstärkung und Auslöschung." },
    { text: "eine einzige Häufung genau in der Mitte", grund: "Außer der Mitte gibt es weitere Stellen mit vielen Nachweisen." },
  ],
};

const doppel1: Gen = (rng) => {
  const s = pick(rng, DOPPEL);
  const v = pick(rng, s.v);
  const gemischt = nieGeloest(rng, s.aufbau.map((_, i) => i), (g) => g.every((v, i) => v === i));
  const extra = pick(rng, [
    { f: "Warum baut man den Versuch in eine luftleere Kammer?", r: "Stöße mit Gasteilchen würden die Interferenz stören.", h: "Was passiert mit einem Teilchen, das unterwegs auf ein Luftmolekül trifft?", w: [{ text: "Luft würde die Teilchen nur wenig ablenken, sodass die Spalte breiter wirken.", grund: "Ein Stoß ändert nicht die Spaltbreite. Was erfährt die Umgebung dabei über das Teilchen?" }, { text: "In Luft hätten die Teilchen keine de-Broglie-Wellenlänge.", grund: "Jedem bewegten Teilchen lässt sich eine Wellenlänge zuordnen, auch in Luft." }, { text: "Luft würde das Licht schlucken, mit dem man die Streifen beobachtet.", grund: "Hier weist ein Detektor Teilchen nach, kein Lichtschirm." }] },
    { f: "Warum wählt man nur Teilchen mit fast gleicher Geschwindigkeit aus?", r: "Dann haben alle fast dieselbe Wellenlänge.", h: "Von welcher Größe hängt der Streifenabstand ab, und was hat die Geschwindigkeit damit zu tun?", w: [{ text: "Dann starten alle gleichzeitig und überlagern sich am Spalt.", grund: "Das Muster entsteht auch, wenn die Teilchen einzeln nacheinander fliegen." }, { text: "Dann treffen alle am selben Ort auf den Detektor.", grund: "Am Ende sind viele verschiedene Orte getroffen, sonst gäbe es keine Streifen." }, { text: "Dann können sich die Teilchen gegenseitig auslöschen.", grund: "Teilchen löschen sich nicht paarweise aus. Denke an die Lage der Streifen." }] },
    { f: "Was folgt aus den Streifen für diese Teilchen mit Ruhemasse?", r: "Auch ihnen lässt sich eine Wellenlänge zuordnen.", h: "Welche Eigenschaft braucht man beim Licht, um Streifen zu erklären?", w: [{ text: "Jedes Teilchen teilt sich und geht zur Hälfte durch jeden Spalt.", grund: "Am Detektor kommt immer ein ganzes Teilchen an." }, { text: "Die Teilchen wandeln sich im Spalt in Licht um.", grund: "Nachgewiesen werden immer wieder Teilchen mit ihrer Masse." }, { text: "Die Teilchen stoßen sich untereinander zu Streifen.", grund: "Das Muster entsteht auch, wenn nur ein Teilchen nach dem anderen fliegt." }] },
  ]);
  return {
    context: `${s.plural} ${v}`,
    intro: intro(`Du planst einen Doppelspaltversuch für ${s.plural} mit ${sg(v, "m/s", "v")}.`),
    steps: [
      step("Ordne die Teile des Aufbaus in Flugrichtung an.",
        [{ t: "sort", items: gemischt.map((i) => s.aufbau[i]!), answer: s.aufbau.map((_, k) => gemischt.indexOf(k)), direction: "von der Quelle zum Nachweis", placeHints: [
          "Womit muss der Weg der Teilchen beginnen?",
          "Was muss mit den Teilchen passieren, bevor sie auf die Öffnungen treffen?",
          "Was liegt kurz vor dem Ende: die Öffnungen oder die Vorbereitung des Strahls?",
          "Was steht ganz am Ende des Weges?",
        ] }],
        "Zuerst müssen die Teilchen entstehen. Wann wird ihre Geschwindigkeit oder Richtung festgelegt?",
        s.aufbau.join("\n")),
      frageSchritt(rng, { f: BEOBACHTUNG.f, r: BEOBACHTUNG.r, w: BEOBACHTUNG.w, h: "Denke an das, was bei Licht hinter einem Doppelspalt zu sehen ist.", e: "Wie bei Licht wechseln sich Maxima und Minima ab, hier als viele und wenige Nachweise." }),
      frageSchritt(rng, { f: extra.f, r: extra.r, w: extra.w, h: extra.h, e: `Richtig ist: ${extra.r}` }),
    ],
  };
};

const doppel2: Gen = (rng) => {
  const s = pick(rng, DOPPEL);
  const v = pick(rng, s.v);
  const lamM = H / (s.m * v);
  const lam = lamM / (s.einheit === "nm" ? 1e-9 : 1e-12);
  const dx = (lamM * s.a) / s.g / 1e-6;
  return {
    context: `${s.plural} ${v}`,
    intro: intro(`Ein Strahl aus ${s.dativ} mit ${sg(s.m, "kg", "m", 4)} und ${sg(v, "m/s", "v")} trifft auf zwei Öffnungen im Abstand ${sg(s.gText[0], s.gText[1], "g")}. Der Detektor steht ${sg(s.a, "m", "a")} dahinter. Es ist ${sg(H, "J·s", "h", 4)}.`),
    steps: [
      step("Berechne die de-Broglie-Wellenlänge.",
        [groesse(lam, s.einheit, "$\\lambda =$", ["nm", "pm", "m"], 0.02, [
          fw((H / v) / (s.einheit === "nm" ? 1e-9 : 1e-12), "Im Nenner steht der Impuls $m \\cdot v$. Hast du die Masse eingesetzt?"),
          ...vorsatz(lam),
        ])],
        "Du brauchst Masse, Geschwindigkeit und das plancksche Wirkungsquantum.",
        `$\\lambda = \\frac{h}{m \\cdot v} = ${tx(lam, 3)}\\,\\mathsf{${s.einheit}}$`),
      step("Sage den Abstand benachbarter Maxima voraus.",
        [groesse(dx, "µm", "$\\Delta x =$", ["µm", "nm", "mm", "m"], 0.02, [
          fw((s.g * s.a) / lamM / 1e-6, "Ein größerer Spaltabstand macht die Streifen enger. Wo steht $g$ dann?"),
          fw((lamM * s.g) / s.a / 1e-6, "Ein weiter entfernter Detektor zieht die Streifen auseinander. Wo steht $a$ dann?"),
          ...vorsatz(dx),
        ])],
        "Wie beim Doppelspalt mit Licht gilt für kleine Winkel $\\Delta x = \\frac{\\lambda \\cdot a}{g}$.",
        `$\\Delta x = \\frac{\\lambda \\cdot a}{g} = ${tx(dx, 3)}\\,\\mathsf{\\mu m}$`),
    ],
  };
};

const SITUATIONEN: { text: string; streifen: boolean; grund: string }[] = [
  { text: "Beide Öffnungen sind offen, sonst steht nichts im Weg der Moleküle.", streifen: true, grund: "Könnte man nach dem Versuch irgendwo nachsehen, welchen Weg ein Molekül nahm?" },
  { text: "Ein Wegdetektor an einer Öffnung spricht bei jedem Molekül an, das dort durchgeht.", streifen: false, grund: "Was weißt du über ein Molekül, bei dem er nicht angesprochen hat?" },
  { text: "Ein Wegdetektor an einer Öffnung schreibt seine Signale auf eine Festplatte, die niemand ausliest.", streifen: false, grund: "Zählt, ob jemand hinsieht, oder ob es die Daten gibt?" },
  { text: "Ein Wegdetektor an einer Öffnung ist eingebaut, aber ausgeschaltet.", streifen: true, grund: "Hinterlässt ein ausgeschaltetes Gerät eine Spur vom Weg?" },
  { text: "Die Moleküle sind so heiß, dass sie unterwegs Licht sehr kurzer Wellenlänge aussenden.", streifen: false, grund: "Woher kommt das Licht, und wie genau lässt sich sein Ursprung bei kurzer Wellenlänge bestimmen?" },
  { text: "In der Kammer ist Restgas, und die Moleküle stoßen bei den Öffnungen mit Gasteilchen zusammen.", streifen: false, grund: "Bleibt nach einem Stoß in der Umgebung etwas zurück, das vom Ort erzählt?" },
  { text: "Die Moleküle fliegen einzeln im Abstand von einer Sekunde.", streifen: true, grund: "Ändert die Pause zwischen zwei Molekülen etwas an dem, was man über den Weg wissen kann?" },
  { text: "An jeder Öffnung sitzt ein eingeschalteter Wegdetektor.", streifen: false, grund: "Was lässt sich nach dem Versuch über jedes einzelne Molekül sagen?" },
  { text: "Die Moleküle werden vorher gekühlt und senden unterwegs nichts aus.", streifen: true, grund: "Gibt es hier etwas, aus dem sich der Weg erschließen ließe?" },
  { text: "Der Nachweisschirm speichert jeden Auftreffort, an den Öffnungen ist nichts angebracht.", streifen: true, grund: "Sagt der Auftreffort, durch welche Öffnung ein Molekül kam?" },
];

const doppel3: Gen = (rng) => {
  const anzahlMit = pick(rng, [1, 2, 3]);
  const mit = pickN(rng, SITUATIONEN.filter((s) => s.streifen), anzahlMit);
  const ohne = pickN(rng, SITUATIONEN.filter((s) => !s.streifen), 4 - anzahlMit);
  const vier = shuffled(rng, [...mit, ...ohne]);
  const opt = ["Streifen", "keine Streifen"];
  return {
    context: vier.map((s) => s.text.slice(0, 12)).join(" "),
    intro: intro("Ein Doppelspaltversuch mit Molekülen läuft in vier Varianten."),
    steps: [
      step("Entscheide für jede Variante, ob sich Interferenzstreifen ausbilden.",
        [tabelle(["Variante", "Ergebnis"], vier.map((s) => {
          const richtig = s.streifen ? 0 : 1;
          return [[s.text], [{ gap: "select" as const, options: opt, answer: richtig, mistakes: [{ option: 1 - richtig, message: s.grund }] }]];
        }))],
        "Was könnte man nach dem Versuch noch über ein einzelnes Molekül herausfinden?",
        vier.map((s) => `${s.text} ${s.streifen ? "Streifen" : "Keine Streifen"}.`).join("\n")),
      frageSchritt(rng, {
        f: "Welche Regel fasst deine Ergebnisse zusammen?",
        r: "Streifen gibt es nur ohne Information über den Weg.",
        w: [
          { text: "Streifen gibt es nur, wenn niemand hinsieht.", grund: "Auch ungelesene Daten über den Weg zerstören das Muster." },
          { text: "Streifen gibt es nur bei sehr vielen Teilchen zugleich.", grund: "Auch einzeln fliegende Teilchen bauen das Muster auf." },
          { text: "Streifen gibt es nur bei ausgebautem Messgerät.", grund: "Ein ausgeschaltetes Gerät stört das Muster nicht." },
        ],
        h: "Was haben die Varianten ohne Streifen gemeinsam?",
        e: "Sobald der Weg grundsätzlich bestimmbar ist, verschwindet die Interferenz. Weginformation und Interferenzmuster schließen sich aus.",
      }),
    ],
  };
};

// ===========================================================================
// Einzelnachweise

/** Nachweisorte nach der Verteilung cos² mal Hüllkurve, mit rng gezogen */
function trefferBild(rng: Rng, n: number, abstand: number): Content {
  const items: SketchItem[] = [{ k: "rect", at: [0, 0], w: 10, h: 4 }];
  const punkte: [number, number][] = [];
  let k = 0;
  while (k < n) {
    const x = rng() * 9.8 + 0.1;
    const p = Math.cos((Math.PI * (x - 5)) / abstand) ** 2 * Math.exp(-(((x - 5) / 3.5) ** 2));
    if (rng() > p) continue;
    punkte.push([rund(x, 3), rund(0.15 + rng() * 3.7, 3)]);
    k++;
  }
  items.push({ k: "dots", points: punkte, r: 0.015, color: "accent" });
  return { t: "sketch", width: 10, height: 4, items, alt: "Schirm mit einzelnen Nachweispunkten" };
}

const OBJEKTE = ["Elektronen", "Photonen", "Neutronen", "Fulleren-Moleküle", "Heliumatome", "Neonatome", "Natriumatome", "Protonen"];
const PUNKTFRAGEN = [
  { f: "Was zeigt jeder einzelne Punkt?", r: "den Ort, an dem ein Quantenobjekt nachgewiesen wurde", w: [{ text: "das Stück eines Objekts, das sich auf dem Schirm verteilt hat", grund: "Jedes Objekt wird als Ganzes an einem Ort nachgewiesen." }, { text: "die Stelle, an der zwei nacheinander fliegende Objekte zusammengestoßen sind", grund: "Die Punkte entstehen auch, wenn immer nur ein Objekt unterwegs ist." }, { text: "die Mitte der Welle, die gerade auf den Schirm trifft", grund: "Nachgewiesen wird nie eine ausgedehnte Welle, sondern ein einzelnes Ereignis." }] },
  { f: "Kannst du vorhersagen, wo der nächste Punkt erscheint?", r: "Nein, nur die Wahrscheinlichkeit für jeden Ort.", w: [{ text: "Ja, immer genau neben dem letzten Punkt.", grund: "Die Orte hängen nicht voneinander ab." }, { text: "Ja, wenn man Startort und Geschwindigkeit genau kennt.", grund: "Bei gleichen Startbedingungen landen die Objekte trotzdem an verschiedenen Orten." }, { text: "Nein, jeder Ort ist gleich wahrscheinlich.", grund: "Manche Stellen werden viel häufiger getroffen als andere." }] },
  { f: "Wie entsteht das Streifenmuster aus den Punkten?", r: "Viele zufällige Einzelnachweise häufen sich in den Streifen.", w: [{ text: "Die Objekte wirken unterwegs aufeinander ein und sammeln sich in Streifen.", grund: "Das Muster entsteht auch bei Objekten, die einzeln fliegen." }, { text: "Jedes Objekt erzeugt selbst alle Streifen zugleich.", grund: "Jedes Objekt erzeugt genau einen Punkt." }, { text: "Die Objekte fliegen abwechselnd in jeden Streifen.", grund: "Es gibt keine Reihenfolge, die Orte sind zufällig." }] },
];

const einzel1: Gen = (rng) => {
  const obj = pick(rng, OBJEKTE);
  const zahlen = pick(rng, [[10, 60, 500], [15, 90, 600], [20, 100, 500], [8, 50, 400]]);
  const abstand = pick(rng, [2, 2.4, 3]);
  const gemischt = nieGeloest(rng, [0, 1, 2], (g) => g.every((v, i) => v === i));
  const namen = ["Bild A", "Bild B", "Bild C"];
  const q = pick(rng, PUNKTFRAGEN);
  const karten = gemischt.map((i) => trefferBild(rng, zahlen[i]!, abstand));
  return {
    context: `${obj} ${zahlen.join(" ")}`,
    intro: intro(`Hinter einem Doppelspalt weist ein Schirm einzelne ${obj} nach. Die drei Bilder zeigen denselben Versuch zu verschiedenen Zeitpunkten.`),
    steps: [
      step("Ordne die Bilder zeitlich.",
        [{ t: "sort", items: namen, cards: karten, answer: [0, 1, 2].map((k) => gemischt.indexOf(k)), direction: "vom Beginn der Messung zum Ende", placeHints: [
          "Welches Bild kann ganz am Anfang der Messung entstanden sein? Zähle grob die Punkte.",
          "Vergleiche die beiden übrigen Bilder: Verschwinden Punkte im Lauf der Zeit?",
          "Am Ende der Messung sind die meisten Nachweise gesammelt.",
        ] }],
        "Jeder Nachweis bleibt als Punkt erhalten. Was ändert sich mit der Zeit?",
        "Zuerst sind wenige, scheinbar zufällige Punkte zu sehen. Mit vielen Nachweisen wird das Streifenmuster sichtbar."),
      frageSchritt(rng, { f: q.f, r: q.r, w: q.w, h: "Betrachte das Bild mit den wenigsten Punkten.", e: `Richtig ist: ${q.r}` }),
    ],
  };
};

const einzel2: Gen = (rng) => {
  const obj = pick(rng, OBJEKTE);
  const rHoch = pick(rng, [2000, 5000, 10000]);
  const faktor = pick(rng, [100, 200, 500]);
  const rTief = rHoch / faktor;
  const t = pick(rng, [2, 3, 4, 5]);
  const tTief = t * faktor;
  return {
    context: `${obj} ${rHoch} ${faktor} ${t}`,
    intro: intro(`Hinter einem Doppelspalt werden ${obj} einzeln nachgewiesen. Lauf 1 zählt ${sg(rHoch, "1/s", "R_1", 5)} Nachweise je Sekunde, Lauf 2 nur ${sg(rTief, "1/s", "R_2")}.`),
    steps: [
      step(`Lauf 1 dauert ${sg(t, "s", "t_1")}. Wie viele Nachweise sammelt er, und wie lange muss Lauf 2 für gleich viele laufen?`,
        [zeile("Nachweise in Lauf 1: ", zahl(rHoch * t, ohne(tTief, [fw(rHoch / t, "Die Rate sagt, wie viele Nachweise in einer Sekunde ankommen. Wie viele sind es in mehreren?"), fw(rHoch, "So viele sind es in einer Sekunde. Wie lange läuft Lauf 1?")]))),
          zeile("Dauer von Lauf 2 in Sekunden: ", zahl(tTief, ohne(rHoch * t, [fw(t / faktor, "Lauf 2 zählt seltener. Muss er länger oder kürzer dauern?"), fw(t, "In derselben Zeit sammelt Lauf 2 weniger Nachweise. Was folgt?")])))],
        "Die Zahl der Nachweise ist Rate mal Zeit.",
        `$N = ${rHoch} \\cdot ${t} = ${rHoch * t}$ und $t_{2} = \\frac{N}{R_{2}} = ${tTief}\\,\\mathsf{s}$.`),
      step("Vergleiche, was du nach gleich vielen Nachweisen siehst. Ergänze die Sätze.",
        [
          zeile("Nach den ersten 20 Nachweisen ist in beiden Läufen ", selectGap(rng, "eine lockere Punktwolke", [{ text: "schon ein scharfes Muster", grund: "Kann man aus 20 Punkten schon ein deutliches Muster ablesen?" }, { text: "ein gleichmäßig heller Schirm", grund: "Jeder Nachweis ist ein einzelner Punkt." }]), " zu sehen."),
          zeile("Am Ende zeigen beide Läufe ", selectGap(rng, "dasselbe Streifenmuster", [{ text: "verschiedene Streifenabstände", grund: "Der Abstand hängt von Wellenlänge und Spalt ab, nicht von der Rate." }, { text: "nur in Lauf 1 Streifen", grund: "Auch einzeln fliegende Objekte bauen das Muster auf." }]), "."),
        ],
        "Überlege, ob die Rate etwas an der Wahrscheinlichkeit für jeden Ort ändert.",
        "Die Intensität ändert nur, wie schnell die Nachweise kommen. Die Verteilung bleibt gleich."),
    ],
  };
};

type Verteilung = "streifen" | "eng" | "weit" | "breit" | "zwei" | "gleich" | "schmal" | "schwach";
function kurve(v: Verteilung): Content {
  const huelle = "exp(-((x-5)/2.6)^2)";
  const fn: Record<Verteilung, string> = {
    streifen: `0.2+3*cos(pi*(x-5)/1.8)^2*${huelle}`,
    eng: `0.2+3*cos(pi*(x-5)/0.9)^2*${huelle}`,
    weit: `0.2+3*cos(pi*(x-5)/3.6)^2*${huelle}`,
    breit: `0.2+3*${huelle}`,
    zwei: "0.2+3*exp(-((x-3)/0.7)^2)+3*exp(-((x-7)/0.7)^2)",
    gleich: "1.8",
    schmal: "0.2+3*cos(pi*(x-5)/1.8)^2*exp(-((x-5)/1.3)^2)",
    schwach: `0.2+1.4*cos(pi*(x-5)/1.8)^2*${huelle}`,
  };
  return { t: "sketch", width: 10.4, height: 5.2, items: [
    { k: "line", from: [0.2, 0.9], to: [10.2, 0.9], color: "muted", arrow: true },
    { k: "line", from: [0.2, 0.9], to: [0.2, 4.9], color: "muted", arrow: true },
    { k: "text", at: [1.6, 4.85], text: "Nachweise" },
    { k: "text", at: [7.8, 0.3], text: "Ort auf dem Schirm" },
    { k: "curve", fn: `0.7+${fn[v]}`, domain: [0.2, 10], color: "accent" },
  ], alt: "Verteilung der Nachweise über dem Ort auf dem Schirm" };
}

const VORHERSAGEN: { aenderung: string; r: Verteilung; w: Verteilung[]; e: string; kette: { r: string; w: { text: string; grund: string }[] } }[] = [
  { aenderung: "Beide Spalte sind offen, der Weg bleibt unbekannt.", r: "streifen", w: ["zwei", "breit", "gleich"], e: "Ohne Weginformation entsteht Interferenz: viele Streifen unter einer breiten Hülle.", kette: {
    r: "Zu jedem Ort tragen beide Wege bei. Je nach Gangunterschied verstärken oder schwächen sich ihre Zeiger.",
    w: [
      { text: "Die Objekte stoßen hinter den Spalten zusammen. Dadurch sammeln sie sich nach und nach an bestimmten Stellen.", grund: "Das Muster entsteht auch, wenn immer nur ein Objekt unterwegs ist." },
      { text: "Jeder Spalt erzeugt für sich feine Streifen. Die beiden Streifenmuster addieren sich auf dem Schirm.", grund: "Überlege, was ein einzelner offener Spalt auf dem Schirm erzeugt." },
      { text: "Jedes Objekt nimmt nur einen der Wege. Die Häufigkeiten beider Spalte addieren sich zu Streifen.", grund: "Kann die Summe zweier Häufigkeiten irgendwo kleiner sein als jede einzelne?" },
    ] } },
  { aenderung: "Ein Spalt wird zugeklebt.", r: "breit", w: ["schwach", "zwei", "gleich"], e: "Mit nur einem Spalt gibt es keine Doppelspaltstreifen, sondern eine breite Verteilung.", kette: {
    r: "Zu jedem Ort führt nur noch ein Weg. Es fehlt der zweite Zeiger, der verstärken oder auslöschen könnte.",
    w: [
      { text: "Es kommen nur halb so viele Objekte an. Deshalb werden alle Streifen niedriger, bleiben aber sonst erhalten.", grund: "Entstehen die Streifen durch die Zahl der Objekte oder durch die Zahl der Wege?" },
      { text: "Die Objekte am offenen Spalt werden stärker abgelenkt. Deshalb bilden sich zwei Häufungen.", grund: "Womit sollte der zugeklebte Spalt die Ablenkung am anderen verstärken?" },
      { text: "Die Wellenlänge der Objekte wird größer. Deshalb laufen die Streifen ineinander.", grund: "Die Wellenlänge hängt vom Impuls ab. Ändert das Zukleben den Impuls?" },
    ] } },
  { aenderung: "Ein Detektor meldet bei jedem Objekt, durch welchen Spalt es ging.", r: "breit", w: ["schwach", "zwei", "gleich"], e: "Mit Weginformation addieren sich die beiden breiten Verteilungen. Die Spalte liegen so dicht, dass sich beide fast decken.", kette: {
    r: "Die Wege sind unterscheidbar. Deshalb addieren sich die Häufigkeiten beider Spalte ohne Interferenz.",
    w: [
      { text: "Der Detektor hält die Hälfte der Objekte auf. Für deutliche Streifen kommen dann zu wenige an.", grund: "Auch wenige und einzeln fliegende Objekte bauen mit der Zeit ein Muster auf." },
      { text: "Der Detektor verrät den Weg. Deshalb fliegen alle Objekte wie kleine Kugeln in zwei getrennte Häufungen.", grund: "Die Spalte liegen sehr dicht beieinander. Wie weit können zwei Häufungen dann getrennt sein?" },
      { text: "Der Detektor macht die Wellenlänge sehr groß. Deshalb verteilen sich die Objekte überall gleich.", grund: "Wovon hängt die de-Broglie-Wellenlänge ab?" },
    ] } },
  { aenderung: "Die Geschwindigkeit der Objekte wird verdoppelt.", r: "eng", w: ["schmal", "weit", "zwei"], e: "Doppelte Geschwindigkeit halbiert die Wellenlänge und damit den Streifenabstand.", kette: {
    r: "Der Impuls wird größer, die Wellenlänge kleiner. Die Maxima rücken näher zusammen.",
    w: [
      { text: "Der Impuls wird größer, die Wellenlänge auch. Die Maxima rücken weiter auseinander.", grund: "Wo steht der Impuls in der Gleichung von de Broglie?" },
      { text: "Die Flugzeit wird kürzer, die Wellenlänge bleibt. Nur die äußeren Maxima verschwinden.", grund: "Hängt die Wellenlänge wirklich nicht von der Geschwindigkeit ab?" },
      { text: "Der Impuls wird größer, die Wellenlänge kleiner. Die Maxima rücken weiter auseinander.", grund: "Braucht eine kürzere Welle für denselben Gangunterschied in Wellenlängen einen größeren oder kleineren Winkel?" },
    ] } },
  { aenderung: "Die Geschwindigkeit der Objekte wird halbiert.", r: "weit", w: ["schmal", "eng", "gleich"], e: "Halbe Geschwindigkeit verdoppelt die Wellenlänge und damit den Streifenabstand.", kette: {
    r: "Der Impuls wird kleiner, die Wellenlänge größer. Die Maxima rücken weiter auseinander.",
    w: [
      { text: "Der Impuls wird kleiner, die Wellenlänge auch. Die Maxima rücken näher zusammen.", grund: "Wo steht der Impuls in der Gleichung von de Broglie?" },
      { text: "Die Flugzeit wird länger, die Wellenlänge bleibt gleich. Nur die äußeren Maxima verschwinden.", grund: "Hängt die Wellenlänge wirklich nicht von der Geschwindigkeit ab?" },
      { text: "Der Impuls wird kleiner, die Wellenlänge größer. Die Maxima rücken näher zusammen.", grund: "Braucht eine längere Welle für denselben Gangunterschied in Wellenlängen einen größeren oder kleineren Winkel?" },
    ] } },
  { aenderung: "Der Abstand der Spalte wird verdoppelt.", r: "eng", w: ["schmal", "weit", "zwei"], e: "Der Streifenabstand ist antiproportional zum Spaltabstand.", kette: {
    r: "Der Gangunterschied wächst mit dem Winkel schneller. Die Maxima rücken näher zusammen.",
    w: [
      { text: "Der Gangunterschied wächst mit dem Winkel langsamer. Die Maxima rücken weiter auseinander.", grund: "Vergleiche die beiden Weglängen: Unterscheiden sie sich bei weiter entfernten Spalten mehr oder weniger?" },
      { text: "Die Wellenlänge wird am breiteren Doppelspalt kleiner. Die Maxima rücken näher zusammen.", grund: "Die Wellenlänge hängt vom Impuls ab. Ändert der Doppelspalt den Impuls?" },
      { text: "Die Maxima liegen hinter den Spalten. Sie rücken mit den Spalten weiter auseinander.", grund: "So wäre es bei Schatten. Wovon hängt die Lage eines Maximums ab?" },
    ] } },
  { aenderung: "Der Abstand der Spalte wird halbiert.", r: "weit", w: ["schmal", "eng", "gleich"], e: "Der Streifenabstand ist antiproportional zum Spaltabstand.", kette: {
    r: "Der Gangunterschied wächst mit dem Winkel langsamer. Die Maxima rücken weiter auseinander.",
    w: [
      { text: "Der Gangunterschied wächst mit dem Winkel schneller. Die Maxima rücken näher zusammen.", grund: "Vergleiche die beiden Weglängen: Unterscheiden sie sich bei näher liegenden Spalten mehr oder weniger?" },
      { text: "Die Wellenlänge wird am schmaleren Doppelspalt größer. Die Maxima rücken weiter auseinander.", grund: "Die Wellenlänge hängt vom Impuls ab. Ändert der Doppelspalt den Impuls?" },
      { text: "Die Maxima liegen hinter den Spalten. Sie rücken mit den Spalten näher zusammen.", grund: "So wäre es bei Schatten. Wovon hängt die Lage eines Maximums ab?" },
    ] } },
  { aenderung: "Die Rate wird auf ein Zehntel gesenkt, die Messung dauert zehnmal so lange.", r: "streifen", w: ["breit", "weit", "gleich"], e: "Die Rate ändert nichts an der Verteilung, nur an der Messdauer.", kette: {
    r: "Jedes Objekt wird mit derselben Wahrscheinlichkeit je Ort nachgewiesen. Nur das Sammeln dauert länger.",
    w: [
      { text: "Die Objekte begegnen sich seltener. Deshalb werden aus den schmalen Streifen allmählich breite Häufungen.", grund: "Braucht das Muster Begegnungen zwischen den Objekten?" },
      { text: "Jedes Objekt hat mehr Zeit, sich auszubreiten. Deshalb werden die Streifenabstände größer.", grund: "Ändert die Rate etwas daran, wie lange ein einzelnes Objekt unterwegs ist?" },
      { text: "Weniger Objekte je Sekunde bringen weniger Impuls mit. Deshalb wird die Wellenlänge größer.", grund: "Die Wellenlänge gehört zum Impuls eines einzelnen Objekts. Ändert der sich?" },
    ] } },
];

const einzel3: Gen = (rng) => {
  const obj = pick(rng, ["Elektronen", "Neutronen", "Heliumatomen", "Fulleren-Molekülen"]);
  const v = pick(rng, VORHERSAGEN);
  const karten = shuffled(rng, [v.r, ...v.w]);
  const namen = ["A", "B", "C", "D"].slice(0, karten.length).map((n) => `Verlauf ${n}`);
  const basis = v.r === "streifen" && v.aenderung.startsWith("Beide") ? [] : [...intro("So sieht die Verteilung bei zwei offenen Spalten ohne Wegmessung aus:"), kurve("streifen")];
  const grund = (w: Verteilung): string => w === "zwei" ? "Zwei getrennte Häufungen erwartet man von Kugeln, die wie Schatten durch die Spalte fliegen." : w === "gleich" ? "Nicht jeder Ort ist gleich wahrscheinlich." : w === "breit" ? "Gibt es hier noch zwei Wege, die man nicht unterscheiden kann?" : w === "schwach" ? "Hier bleiben die Streifen erhalten und sind nur niedriger. Gibt es noch zwei Wege, die man nicht unterscheiden kann?" : w === "schmal" ? "Hier sind die Streifenabstände so groß wie vorher. Ändern sich Wellenlänge oder Spaltabstand?" : "Überlege, ob die Streifen enger oder weiter werden müssen.";
  return {
    context: `${obj} ${v.aenderung}`,
    intro: [...intro(`Ein Doppelspaltversuch mit ${obj} wird mit sehr vielen Nachweisen ausgewertet.`), ...basis],
    steps: [
      step(`${v.aenderung} Welche Verteilung der Nachweise erwartest du?`,
        [{ t: "choice", options: namen, cards: karten.map((k) => kurve(k)), answer: [karten.indexOf(v.r)], mistakes: karten.flatMap((k, option) => (k === v.r ? [] : [{ option, message: grund(k) }])) }],
        "Prüfe nacheinander: Bleibt der Weg unbekannt? Ändern sich Wellenlänge oder Spaltabstand?",
        v.e),
      frageSchritt(rng, {
        f: "Welche Begründung passt zu deiner Vorhersage?",
        r: v.kette.r,
        w: v.kette.w,
        h: "Prüfe jeden Schritt der Kette einzeln: Was ändert sich zuerst, und was folgt daraus?",
        e: v.e,
      }),
    ],
  };
};

// ===========================================================================
// Wahrscheinlichkeitsdeutung

const WAHR = [
  "Für ein einzelnes Objekt lässt sich nur die Wahrscheinlichkeit für jeden Ort angeben.",
  "Die Nachweiswahrscheinlichkeit ist dort groß, wo der resultierende Zeiger lang ist.",
  "Bei sehr vielen Objekten gleicht die Häufigkeitsverteilung der berechneten Wahrscheinlichkeit.",
  "In einem Minimum wird ein Objekt so gut wie nie nachgewiesen.",
  "Zwei Versuche mit gleichem Aufbau liefern bei wenigen Objekten verschiedene Punktbilder.",
  "Auch ein einzeln fliegendes Objekt wird nach derselben Wahrscheinlichkeit nachgewiesen.",
  "Verdoppelt sich die Zeigerlänge, vervierfacht sich die Nachweiswahrscheinlichkeit.",
];
const FALSCH = [
  { text: "Jedes Objekt verteilt sich wie eine Welle über den ganzen Schirm.", grund: "Jeder Nachweis ist ein einzelner Punkt an genau einem Ort." },
  { text: "Mit genauen Startwerten ließe sich der Trefferort berechnen.", grund: "Die Quantenphysik liefert nur Wahrscheinlichkeiten, auch bei gleicher Präparation." },
  { text: "Die Wahrscheinlichkeit ist proportional zur Zeigerlänge selbst.", grund: "Entscheidend ist das Quadrat der Länge." },
  { text: "Nach einigen Treffern im Maximum sinkt dort die Wahrscheinlichkeit.", grund: "Die Objekte wissen nichts voneinander, die Wahrscheinlichkeit bleibt gleich." },
  { text: "Bei 100 Objekten landen genau die berechneten Anteile an jedem Ort.", grund: "Die berechnete Zahl ist ein Erwartungswert, der Zufall streut um sie." },
  { text: "Das Muster entsteht, weil sich die Objekte gegenseitig ablenken.", grund: "Auch einzeln nacheinander bauen sie das Muster auf." },
  { text: "Die Objekte kommen abwechselnd in den verschiedenen Streifen an.", grund: "Die Reihenfolge ist zufällig." },
  { text: "In einem Minimum heben sich zwei ankommende Objekte gegenseitig auf.", grund: "Überlagert werden die Zeiger eines Objekts, nicht zwei Objekte." },
];

const stoch1: Gen = (rng) => {
  const obj = pick(rng, ["Elektronen", "Photonen", "Neutronen", "Fulleren-Molekülen"]);
  const richtig = pickN(rng, WAHR, 2);
  const falsch = pickN(rng, FALSCH, 3);
  return {
    context: `${obj} ${richtig.join("").slice(0, 20)}`,
    intro: intro(`Ein Doppelspaltversuch mit einzelnen ${obj} liefert ein Streifenmuster.`),
    steps: [
      mehrfach(rng, "Welche Aussagen sind richtig?", richtig, falsch,
        "Trenne zwischen dem einzelnen Nachweis und der Verteilung sehr vieler Nachweise.",
        richtig.join("\n")),
    ],
  };
};

const ZEIGER_PAARE: [number, number][] = [[4, 2], [2, 4], [3, 1], [1, 3], [4, 1], [3, 2], [2, 3], [5, 2], [2, 5], [4, 3], [5, 1], [1, 4]];

const stoch2: Gen = (rng) => {
  const [a, b] = pick(rng, ZEIGER_PAARE);
  // beide Zeiger in einem Bild: links P, rechts Q, nach oben oder unten, damit sie sich nie kreuzen
  const wa = pick(rng, [90, 180, 270]);
  const wb = pick(rng, [90, 0, 270]);
  const pfeil = (name: string, x: number, l: number, winkel: number, farbe: 1 | 2) => {
    const [dx, dy] = zeigerVektor(l, winkel);
    return { name, von: [x, 0] as [number, number], dx: rund(dx, 4), dy: rund(dy, 4), farbe };
  };
  const q = rund((b * b) / (a * a), 4);
  return {
    context: `${a} ${b}`,
    intro: [...intro("Für die Orte P und Q auf dem Schirm sind die resultierenden Zeiger gezeichnet."),
      { t: "zeiger", szene: { radius: 9, pfeile: [pfeil("Z_P", -3, a, wa, 1), pfeil("Z_Q", 3, b, wb, 2)] } } as Content],
    steps: [
      step("Lies die Längen der beiden Zeiger ab.",
        [zeile("Länge bei P in Kästchen: ", zahlGap(a)), zeile("Länge bei Q in Kästchen: ", zahlGap(b))],
        "Zähle die Kästchen vom Anfang des Pfeils bis zur Spitze.",
        `Bei P ist der Zeiger ${a} Kästchen lang, bei Q ${b} Kästchen.`),
      step("Wie groß ist die Nachweiswahrscheinlichkeit bei Q im Vergleich zu P?",
        [zeile("$\\frac{p_{Q}}{p_{P}} =$ ", zahl(q, [fw(rund(b / a, 4), "Die Länge allein genügt nicht. Wie hängt die Wahrscheinlichkeit von ihr ab?"), fw(rund((a * a) / (b * b), 4), "Du hast P und Q vertauscht.")], { relTolerance: 0.02 }))],
        "Die Wahrscheinlichkeit ist proportional zum Quadrat der Zeigerlänge. Die Richtung spielt keine Rolle.",
        `$\\frac{p_{Q}}{p_{P}} = \\frac{${b}^{2}}{${a}^{2}} = ${tx(q)}$`),
    ],
  };
};

const stoch3: Gen = (rng) => {
  const [a, b] = pick(rng, [[4, 2], [2, 4], [3, 1], [1, 3], [3, 2], [2, 3], [4, 1], [5, 3], [3, 5], [4, 3]]);
  const N = pick(rng, [20000, 50000, 100000]);
  const nP = a * a * pick(rng, [50, 100, 200]);
  const nQ = (nP * b * b) / (a * a);
  const klein = N / 10;
  const erw = rund(nQ / 10, 4);
  return {
    context: `${a} ${b} ${N} ${nP}`,
    intro: intro(`Von ${N} Objekten werden in einem schmalen Streifen bei P etwa ${nP} nachgewiesen. Der resultierende Zeiger ist dort ${a} ${a === 1 ? "Längeneinheit" : "Längeneinheiten"} lang, bei Q ${b} ${b === 1 ? "Längeneinheit" : "Längeneinheiten"}.`),
    steps: [
      step("Wie viele Nachweise erwartest du in einem gleich breiten Streifen bei Q?",
        [zeile("$N_{Q} \\approx$ ", zahl(nQ, [fw((nP * b) / a, "Die Zahl der Nachweise folgt der Wahrscheinlichkeit. Wie hängt diese von der Zeigerlänge ab?"), fw((nP * a * a) / (b * b), "Du hast P und Q vertauscht.")], { relTolerance: 0.02 }))],
        "Vergleiche die Wahrscheinlichkeiten von P und Q.",
        `$N_{Q} = N_{P} \\cdot \\frac{${b}^{2}}{${a}^{2}} = ${tx(nQ, 6)}$`),
      step(`Nun werden nur ${klein} Objekte durchgeschickt. Wie viele erwartest du im Mittel bei Q?`,
        [zeile("im Mittel etwa ", zahl(erw, [fw(nQ, "Jetzt sind es viel weniger Objekte. Welcher Teil der früheren Zahl ist das?"), fw(klein * (b * b) / (a * a), "Nicht alle Objekte landen bei P oder Q. Vergleiche mit dem Ergebnis aus dem ersten Schritt.")], { relTolerance: 0.02 }))],
        "Die Wahrscheinlichkeit bleibt gleich. Welcher Teil der früheren Objektzahl ist das?",
        `Ein Zehntel der Objekte liefert im Mittel ein Zehntel der Nachweise: $${tx(erw, 6)}$.`),
      frageSchritt(rng, rng() < 0.5 ? {
        f: `Du führst den Lauf mit ${klein} Objekten wirklich durch. Was ist bei Q zu erwarten?`,
        r: "eine Zahl nahe dem Mittelwert, die von Lauf zu Lauf schwankt",
        w: [
          { text: "in jedem Lauf genau der berechnete Mittelwert", grund: "Die Nachweisorte sind zufällig. Was folgt daraus für die Anzahl?" },
          { text: "eine Zahl, die den Mittelwert umso genauer trifft, je weniger Objekte man nimmt", grund: "Denke an wenige und viele Würfe mit einer Münze: Wann liegt der Anteil näher bei der Hälfte?" },
          { text: "keine Nachweise, weil es zu wenige Objekte sind", grund: "Schon ein einzelnes Objekt kann bei Q ankommen." },
        ],
        h: "Denke an mehrfaches Würfeln: Trifft man immer genau den Erwartungswert?",
        e: "Berechnet wird ein Erwartungswert. Die tatsächliche Zahl streut zufällig um ihn.",
      } : {
        f: `Du vergleichst viele Läufe mit ${klein} Objekten und viele Läufe mit ${N} Objekten. Wie verhält sich die Zahl bei Q, gemessen als Anteil an allen Objekten?`,
        r: `Mit ${N} Objekten schwankt der Anteil weniger.`,
        w: [
          { text: `Mit ${klein} Objekten schwankt der Anteil weniger.`, grund: "Denke an wenige und viele Würfe mit einer Münze: Wann liegt der Anteil näher bei der Hälfte?" },
          { text: "Der Anteil schwankt in beiden Fällen gleich stark.", grund: "Gleicht sich der Zufall bei wenigen Versuchen genauso aus wie bei vielen?" },
          { text: "Der Anteil schwankt in beiden Fällen gar nicht.", grund: "Die Nachweisorte sind zufällig. Was folgt daraus?" },
        ],
        h: "Denke an wenige und viele Münzwürfe.",
        e: "Die relative Schwankung nimmt mit wachsender Zahl der Objekte ab, die Verteilung nähert sich der Wahrscheinlichkeit.",
      }),
    ],
  };
};

// ===========================================================================
// Zeiger je Weg (eA)

const L_Z = 3;
const PHASEN: [number, number][] = [[0, 90], [30, 90], [0, 60], [60, 150], [90, 210], [0, 120], [45, 135], [30, 150], [300, 60], [120, 210], [0, 270], [150, 240], [90, 150], [180, 270], [210, 300], [60, 120], [45, 165], [330, 60], [240, 330], [15, 105], [105, 225], [270, 30]];

function kettenDraw(l1: number, p1: number, l2: number, p2: number) {
  const [ax, ay] = zeigerVektor(l1, p1);
  const [bx, by] = zeigerVektor(l2, p2);
  return {
    gap: "zeiger" as const,
    ziele: [
      { name: "Z_2", von: [rund(ax, 4), rund(ay, 4)] as [number, number], dx: rund(bx, 4), dy: rund(by, 4), fest: true },
      { name: "Z_res", von: [0, 0] as [number, number], dx: rund(ax + bx, 4), dy: rund(ay + by, 4), fest: true },
    ],
    tolWinkel: 8, tolLaenge: 0.1,
  };
}
const z1Bild = (l1: number, p1: number) => {
  const [ax, ay] = zeigerVektor(l1, p1);
  return { radius: 7, pfeile: [{ name: "Z_1", von: [0, 0] as [number, number], dx: rund(ax, 4), dy: rund(ay, 4), farbe: 1 as const }], snapWinkel: 15, skala: 30 };
};
const kettenSchritt = (l1: number, p1: number, l2: number, p2: number): Step => step(
  `Zeichne $Z_2$ (Länge ${l2} Kästchen, Phase $${p2}^{\\circ}$) an die Spitze von $Z_1$ und dann den resultierenden Zeiger.`,
  [{ t: "zeiger", szene: z1Bild(l1, p1), draw: kettenDraw(l1, p1, l2, p2) }],
  "Die Phase zählt gegen den Uhrzeigersinn von der waagerechten Achse. Der resultierende Zeiger beginnt am Anfang der Kette.",
  `$Z_2$ beginnt an der Spitze von $Z_1$ und zeigt unter $${p2}^{\\circ}$. $Z_{res}$ reicht vom Mittelpunkt bis zur Spitze von $Z_2$.`);

const zeiger1: Gen = (rng) => {
  const [p1, p2] = pick(rng, PHASEN);
  return {
    context: `${p1} ${p2}`,
    intro: intro(`Zum Ort P führen zwei Wege. Zum ersten Weg gehört der Zeiger $Z_1$ mit ${L_Z} Kästchen Länge und der Phase $${p1}^{\\circ}$.`),
    steps: [kettenSchritt(L_Z, p1, L_Z, p2)],
  };
};

const zeiger2: Gen = (rng) => {
  const [l1, l2, diff] = pick(rng, [[4, 3, 90], [3, 4, 90], [3, 3, 60], [3, 3, 120], [4, 2, 60], [2, 4, 120], [4, 4, 90], [4, 2, 180], [5, 2, 180], [3, 2, 90], [4, 3, 120]] as [number, number, number][]);
  const p1 = pick(rng, [0, 30, 60, 90]);
  const p2 = p1 + diff;
  const [ax, ay] = zeigerVektor(l1, p1);
  const [bx, by] = zeigerVektor(l2, p2);
  const q = rund((ax + bx) ** 2 + (ay + by) ** 2, 4);
  const max = (l1 + l2) ** 2;
  return {
    context: `${l1} ${l2} ${diff} ${p1}`,
    intro: intro(`Am Ort P überlagern sich zwei Wege. Der Zeiger $Z_1$ ist ${l1} Kästchen lang und hat die Phase $${p1}^{\\circ}$.`),
    steps: [
      kettenSchritt(l1, p1, l2, p2),
      step("Gib das Quadrat der Länge des resultierenden Zeigers an.",
        [zeile("$|Z_{res}|^{2} =$ ", zahl(q, [
          fw(l1 * l1 + l2 * l2, "Zuerst addierst du die Zeiger, erst danach quadrierst du. Hast du die Reihenfolge beachtet?"),
          fw(rund(Math.sqrt(q), 4), "Das ist die Länge selbst. Gefragt ist ihr Quadrat."),
        ], { relTolerance: 0.05 }))],
        "Miss die Länge in deiner Zeichnung oder rechne mit dem Dreieck aus den Zeigern. Dann quadrieren.",
        `$|Z_{res}|^{2} \\approx ${tx(q, 3)}$`),
      step("Welchen Anteil der größtmöglichen Nachweiswahrscheinlichkeit hat P? Die Zeigerlängen bleiben dabei gleich.",
        [zeile("$\\frac{p}{p_{max}} =$ ", zahl(rund(q / max, 3), [fw(rund(Math.sqrt(q / max), 3), "Die Wahrscheinlichkeit folgt dem Quadrat der Länge, nicht der Länge selbst.")], { tolerance: 0.03 }))],
        "Am größten ist die Wahrscheinlichkeit, wenn beide Zeiger in dieselbe Richtung zeigen.",
        `Beim Maximum ist der Zeiger $${l1 + l2}$ Kästchen lang. Also ist $\\frac{p}{p_{max}} = \\frac{${tx(q, 3)}}{${max}} \\approx ${tx(q / max, 3)}$.`),
    ],
  };
};

const BRUECHE: [number, number][] = [[1, 6], [1, 3], [2, 3], [5, 6], [1, 12], [5, 12], [7, 12], [11, 12], [4, 3], [5, 3]];

const zeiger3: Gen = (rng) => {
  const [z, n] = pick(rng, BRUECHE);
  const dphi = Math.round((360 * z) / n);
  const p1 = pick(rng, [0, 30, 60, 90].filter((w) => (w + dphi) % 360 !== 0));
  const stellung = dphi % 360;
  const p2 = (p1 + dphi) % 360;
  const anteil = rund(Math.cos((Math.PI * z) / n) ** 2, 4);
  const ds = `\\frac{${z === 1 ? "" : z}\\lambda}{${n}}`;
  return {
    context: `${z}/${n} ${p1}`,
    intro: intro(`Zwei gleich lange Zeiger gehören zu den beiden Wegen zum Ort P. Der zweite Weg ist um $\\Delta s = ${ds}$ länger. $Z_1$ hat die Phase $${p1}^{\\circ}$. Der längere Weg dreht den Zeiger um den Phasenunterschied gegen den Uhrzeigersinn weiter.`),
    steps: [
      step("Bestimme den Phasenunterschied $\\Delta\\varphi$, auch wenn er größer als $360^{\\circ}$ ist.",
        [zeile("$\\Delta\\varphi =$ ", zahl(dphi, [fw(dphi / 2, "Zu einer ganzen Wellenlänge gehört ein voller Kreis."), fw(stellung, "Gefragt ist der ganze Phasenunterschied, auch die vollen Umläufe zählen mit.")]), "°")],
        "Welcher Winkel gehört zu einem Gangunterschied von einer ganzen Wellenlänge?",
        `$\\Delta\\varphi = \\frac{\\Delta s}{\\lambda} \\cdot 360^{\\circ} = ${dphi}^{\\circ}$`),
      step("Unter welchem Winkel zwischen $0^{\\circ}$ und $360^{\\circ}$ steht der Zeiger $Z_2$?",
        [zeile("Stellung von $Z_2$: ", zahl(p2, [
          ...(dphi > 360 ? [fw(dphi, "Ein voller Umlauf bringt den Zeiger in dieselbe Stellung zurück. Liegt dein Winkel zwischen 0° und 360°?")] : []),
          fw(stellung, "Das ist die Drehung gegenüber $Z_1$. Wo steht $Z_1$ selbst?"),
          fw(p1 + dphi, "Ein voller Umlauf bringt den Zeiger in dieselbe Stellung zurück."),
        ]), "°")],
        "Drehe von der Stellung von $Z_1$ aus um den Phasenunterschied weiter. Gezählt wird von der waagerechten Achse.",
        `$Z_2$ steht bei $${p2}^{\\circ}$.`),
      kettenSchritt(L_Z, p1, L_Z, p2),
      step("Welchen Anteil der größtmöglichen Wahrscheinlichkeit hat P?",
        [zeile("$\\frac{p}{p_{max}} =$ ", zahl(rund(anteil, 3), [fw(rund(Math.sqrt(anteil), 3), "Die Wahrscheinlichkeit folgt dem Quadrat der Länge."), fw(rund(1 - anteil, 3), "Prüfe deine Zeichnung: Zeigen die beiden Zeiger eher in dieselbe oder in entgegengesetzte Richtung?")], { tolerance: 0.02 }))],
        "Vergleiche die Länge deines resultierenden Zeigers mit der Länge bei gleicher Richtung. Dann quadrieren.",
        `$\\frac{p}{p_{max}} = \\left(\\frac{|Z_{res}|}{${2 * L_Z}}\\right)^{2} \\approx ${tx(anteil, 3)}$`),
    ],
  };
};

export const quantABlocks: BlockDef[] = [
  block("quobj-beugung-aufbau", aufbau1, aufbau2, aufbau3),
  block("quobj-debroglie", broglie1, broglie2, broglie3, WTR),
  block("quobj-lambda-v", lambdaV1, lambdaV2, lambdaV3, WTR),
  block("quobj-beugung-analogie", analogie1, analogie2, analogie3, WTR),
  block("quobj-beugung-herleitung", herl1, herl2, herl3, WTR),
  block("quobj-doppelspalt-masse", doppel1, doppel2, doppel3, { 2: "wtr" }),
  block("quobj-einzelereignis", einzel1, einzel2, einzel3),
  block("quobj-stochastisch", stoch1, stoch2, stoch3, { 2: "wtr", 3: "wtr" }),
  block("quobj-zeiger", zeiger1, zeiger2, zeiger3, { 2: "wtr", 3: "wtr" }),
];
