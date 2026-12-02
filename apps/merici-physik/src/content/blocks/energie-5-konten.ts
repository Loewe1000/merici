// Kapitel „Energie“ (Physik, Klasse 7), Abschnitt 5 „Energiekonten und Energieerhaltung“: Konten zeichnen und lesen, Energie bleibt
// erhalten, Wissenskasten ergänzen. Alle Säulen kommen aus der Simulation selbst (energiesAt), nicht aus Handrechnung.
// Grundlage: docs/physik/MATERIAL-ENERGIE-7.md 3.8 (Aufgaben 2–8, Stolpersteine), Konzept docs/physik/AUFGABEN-ENERGIE-7.md.
// Festlegungen (Kritikrunde 1): Skala überall 8 Kästchen (nur die Murmelbahn mit Batterie 15); gezeichnet und gelesen werden nur ganze
// oder halbe Kästchen (Werte „wie in echt“ sind auf Halbe gerundet, die Summe bleibt exakt); „in der Umgebung“ als fester Begriff;
// in Aufgabenstellungen „wie in echt“ statt „Reibung“; die Achterbahn hat im Bewegungslabor keine Stellen-Buchstaben und wird
// deshalb mit Beschreibungen („oben im Looping“) angesprochen.
// Kritikrunde 2: gerundete Werte: der Satz „Die Werte sind auf halbe Kästchen gerundet“ einmal je Aufgabe (nie „etwa“ vor der Lücke; die Lücken nehmen genau die halben Werte an); Wärmeorte je Szene (Flummi = Ball, Boden, Luft …); Zahlen nicht an den Säulen,
// wenn sie die Antwort sind (numbers: false); Wissenskasten satzweise mit eigenem Tipp.
import { keyless } from "@schule/luecken/src/content/helpers";
import { isFlowBox } from "../flow";
import { energiesAtHalbe, sceneInfo, sceneKonten, type SceneId, type SimOptions } from "../physik/sims";
import { KONTEN, halbeMitSumme, kontenSumme, type KontenWerte } from "../physik/konten";
import type { BewegungContent, BlockDef, Content, Inline, KontenMistake, KontenRegel, KontenStelle, KontoId, Level, NumberGap, Rng, SelectGap, WorkedLine } from "../types";
import { choice, cap, komma, line, pick, pickNeu, randInt, sample, scene as baseScene, selectOf, shuffled, step, text } from "./energie-45-util";
import { burn } from "./energie-zufall";

// ---------------------------------------------------------------------------
// Bausteine

type Options = SimOptions & { pass?: number };
const at = (sceneId: SceneId, mark: string, options: Options = {}): KontenWerte => {
  const werte = energiesAtHalbe(sceneId, mark, options);
  if (!werte) throw new Error(`${sceneId} ${mark} ${JSON.stringify(options)}: Stelle wird nicht erreicht`);
  return werte;
};
const heights = (werte: KontenWerte, accounts: KontoId[]) => accounts.map((id) => werte[id] ?? 0);
const markText = (sceneId: SceneId, mark: string) => sceneInfo(sceneId).marks.find((m) => m.name === mark)?.text ?? "";
const valuesText = (werte: KontenWerte, accounts: KontoId[]) => accounts.map((id) => `${id} ${komma(werte[id] ?? 0)}`).join(" · ");
const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

/** „fällt (halbe Höhe)“ → „fällt, halbe Höhe“ (keine Klammer in der Klammer) */
const plain = (value: string) => value.replace(/\s*\((.*)\)/, ", $1");
/** „zum zweiten Mal“, „zweites Mal“ */
const ORDINAL = ["ersten", "zweiten", "dritten"];
const MAL = ["erstes", "zweites", "drittes"];
/** Die drei Säulenbilder derselben Stelle zu verschiedenen Zeitpunkten heißen „Bild 1/2/3“ (so steht es auch auf der Plakette); eine Stelle heißt immer „Stelle A“ bzw. „Stelle 3“ */
const BILD = ["Bild 1", "Bild 2", "Bild 3"];

/** Die Achterbahn hat im Bewegungslabor keine Stellen-Buchstaben (MATERIAL 5.1): dort nur Beschreibungen */
const hasMarks = (id: SceneId) => id !== "achterbahn";
const ACH_E_NEU = "am Umkehrpunkt rechts";
const ACH_E_ALT = "ganz oben am Ende";
const ACH_AT: Record<string, string> = { A: "am Start", B: "unten vor dem Looping", C: "oben im Looping", D: "unten nach dem Looping", E: ACH_E_NEU };
/** frühere Beschreibung der Stelle E (nur für den Fingerabdruck) */
/**
 * Säulen mit der Beschriftung der Achterbahn-Stelle E: die neue Beschreibung zählt im Fingerabdruck wie die frühere
 * (nur der Wortlaut der Beschriftung hat sich geändert).
 */
function eKey<T extends { steps: { content: Content[] }[] }>(task: T): T {
  for (const step of task.steps) {
    step.content = step.content.map((node) => {
      if (node.t !== "konten" || !JSON.stringify(node).includes(ACH_E_NEU)) return node;
      const alt = JSON.parse(JSON.stringify(node.keyAs ? node.keyAs[0] : node).split(ACH_E_NEU).join(ACH_E_ALT)) as Content;
      return { ...node, keyAs: [alt] } as Content;
    });
  }
  return task;
}
/** „an Stelle C“ bzw. (Achterbahn) „oben im Looping“ */
const atSpot = (id: SceneId, mark: string) => (hasMarks(id) ? `an Stelle ${mark}` : ACH_AT[mark] ?? plain(markText(id, mark)));
/** Beschriftung einer Auswahl-Option: „Stelle C: ganz unten“ bzw. „Oben im Looping“ */
const spotOption = (id: SceneId, mark: string) => (hasMarks(id) ? `Stelle ${mark}: ${plain(markText(id, mark))}` : cap(markText(id, mark)));
/** Satzteil im Lösungsweg: „Stelle C (ganz unten)“ bzw. „oben im Looping“ */
const spotWorked = (id: SceneId, mark: string) => (hasMarks(id) ? `Stelle ${mark} (${plain(markText(id, mark))})` : ACH_AT[mark] ?? markText(id, mark));

/** Ein Satz zur Szene (steht einmal am Anfang der Aufgabe; Bedienhinweise zur Simulation gehören nicht in den Text) */
const SZENE_SATZ: Record<SceneId, string> = {
  skatepark: "Eine Skaterin fährt in der Halfpipe hin und her.",
  pendel: "Eine Stahlkugel schwingt an einem langen Faden.",
  flummi: "Ein Flummi fällt aus dem Regal auf den Boden und springt wieder hoch.",
  trampolin: "Ein Kind springt auf dem Trampolin.",
  federpendel: "Ein Gewicht hängt an einer Feder und schwingt auf und ab.",
  achterbahn: "Ein Wagen rollt durch einen Looping.",
  kugelbahn: "Die Murmel fällt durch das Loch, rollt hinunter, springt ab und landet wieder in der Schale.",
  bogen: "Ein Pfeil wird nach oben geschossen und fällt wieder herunter.",
  aufziehauto: "Ein Aufziehauto fährt los, bis die Feder leer ist, und rollt dann aus.",
  fahrrad: "Ein Fahrrad rollt einen Hügel hinunter. Unten wird gebremst, bis es steht.",
};
/** frühere Sätze (nur für den Fingerabdruck der Aufgaben: die neuen Wörter sind nur eine Darstellungsänderung) */
const SZENE_SATZ_ALT: Partial<Record<SceneId, string>> = {
  bogen: "Ein Pfeil wird senkrecht nach oben geschossen und fällt wieder herunter.",
  fahrrad: "Ein Fahrrad rollt einen Hügel hinunter. Der Dynamo lässt das Licht leuchten, unten wird gebremst.",
};
/** dasselbe „wie in echt“: ein Satz, in dem die Szene vorkommt */
const SZENE_ECHT: Record<SceneId, string> = {
  skatepark: "Die Skaterin fährt wie in echt in der Halfpipe hin und her.",
  pendel: "Die Stahlkugel schwingt wie in echt an einem langen Faden.",
  flummi: "Der Flummi springt wie in echt immer weniger hoch.",
  trampolin: "Das Kind springt wie in echt immer weniger hoch.",
  federpendel: "Das Gewicht schwingt wie in echt an der Feder auf und ab.",
  achterbahn: "Der Wagen rollt wie in echt durch den Looping.",
  kugelbahn: "Die Murmel rollt wie in echt über die Bahn.",
  bogen: "Der Pfeil fliegt wie in echt nach oben und fällt wieder herunter.",
  aufziehauto: "Das Aufziehauto fährt wie in echt, bis es steht.",
  fahrrad: "Das Fahrrad rollt wie in echt den Hügel hinunter und bremst.",
};

/** Hinweis zu den gerundeten Werten (einmal je Aufgabe, ohne „etwa“ in den Lücken) */
const RUND = "Die Werte sind auf halbe Kästchen gerundet.";
/** Hinweis im Lösungsweg an der Simulation: dort laufen die genauen Werte mit */
const GENAU = "Die Simulation zeigt die Werte ebenfalls auf halbe Kästchen gerundet.";

/** Was wird in welcher Szene wärmer (Wärmeorte je Szene) */
const WAERME: Record<SceneId, { all: string; only: string; rest: string }> = {
  skatepark: { all: "Bahn, Rollen und Luft", only: "nur in der Bahn", rest: "Auch die Rollen und die Luft werden ein wenig wärmer." },
  pendel: { all: "Faden, Aufhängung und Luft", only: "nur im Faden", rest: "Auch die Aufhängung und die Luft werden ein wenig wärmer." },
  flummi: { all: "Ball, Boden und Luft", only: "nur im Ball", rest: "Auch der Boden und die Luft werden ein wenig wärmer." },
  trampolin: { all: "Sprungtuch, Federn und Luft", only: "nur im Sprungtuch", rest: "Auch die Federn und die Luft werden ein wenig wärmer." },
  federpendel: { all: "Feder und Luft", only: "nur in der Feder", rest: "Auch die Luft wird ein wenig wärmer." },
  achterbahn: { all: "Schienen, Räder und Luft", only: "nur in den Schienen", rest: "Auch die Räder und die Luft werden ein wenig wärmer." },
  kugelbahn: { all: "Bahn, Murmel und Luft", only: "nur in der Bahn", rest: "Auch die Murmel und die Luft werden ein wenig wärmer." },
  bogen: { all: "Pfeil, Boden und Luft", only: "nur im Pfeil", rest: "Auch der Boden und die Luft werden ein wenig wärmer." },
  aufziehauto: { all: "Räder, Getriebe, Boden und Luft", only: "nur in den Rädern", rest: "Auch das Getriebe, der Boden und die Luft werden ein wenig wärmer." },
  fahrrad: { all: "Bremsen, Reifen, Straße und Luft", only: "nur in den Bremsen", rest: "Auch Reifen, Straße und Luft werden ein wenig wärmer." },
};
/** „Ball, Boden und Luft werden ein wenig wärmer“ (Plural/Singular passend) */
const wirdWarm = (id: SceneId) => `${WAERME[id].all} werden ein wenig wärmer`;

/**
 * Säulen mit nicht gezeigtem Konto: Die Σ-Säule zeigt trotzdem die ganze Summe (`sumWert`), der nicht gezeigte Rest bleibt in ihr leer.
 * Der Fingerabdruck bleibt der der früheren Darstellung (ohne sumWert).
 */
const mitSumme = (node: Extract<Content, { t: "konten" }>, sumWerte: (number | undefined)[]): Content => ({
  ...node,
  stellen: node.stellen.map((stelle, i) => (sumWerte[i] === undefined ? stelle : { ...stelle, sumWert: sumWerte[i] })),
  keyAs: [node],
}) as Content;

/** Szene ohne Stellen-Plaketten bei der Achterbahn */
const scene = (node: Omit<BewegungContent, "t">): Content => baseScene(node);

/** Stelle mit festen Säulen; ohne Beschriftung (leer) keine Plakette */
const stelleFix = (label: string, werte: KontenWerte, caption?: string): KontenStelle => ({ ...(label ? { label } : {}), ...(caption ? { caption } : {}), values: werte });
/** zu denselben Säulen nur die erste (speziellste) Meldung: eine spätere wäre nie erreichbar */
const uniqueMistakes = (list: KontenMistake[] | undefined): KontenMistake[] | undefined =>
  list?.filter((m, i) => list.findIndex((other) => same(other.values, m.values)) === i);
const stelleDraw = (label: string, werte: KontenWerte, accounts: KontoId[], extra: { snap?: number; tolerance?: number; mistakes?: KontenMistake[]; rule?: KontenRegel } = {}, caption?: string): KontenStelle => ({
  label, ...(caption ? { caption } : {}), draw: { gap: "konten", accounts, answer: heights(werte, accounts), ...extra, ...(extra.mistakes ? { mistakes: uniqueMistakes(extra.mistakes) } : {}) },
});

/**
 * Auf halbe Kästchen gerundet (Kinder können keine Zehntel-Kästchen lesen oder zeichnen); das Konto `rest` (T, bei der Murmelbahn B)
 * ist der Rest zur Summe `total`, sodass die Summe exakt stimmt.
 */
const halbe = (werte: KontenWerte, total: number, rest: KontoId = "T"): KontenWerte => halbeMitSumme(werte, total, rest);

/**
 * Die ersten Zufallszahlen aufeinanderfolgender Startwerte (Seeds 1001, 1002 …) hängen zu eng zusammen; ein paar Würfe vorweg
 * lassen die Aufgaben der ersten Seeds nicht gleich aussehen.
 */


/** Körper in der Szene (für Sätze) */
const WHO: Record<SceneId, { subject: string; det: string; tool: string }> = {
  skatepark: { subject: "Skaterin", det: "die", tool: "" },
  pendel: { subject: "Kugel", det: "die", tool: "" },
  flummi: { subject: "Flummi", det: "der", tool: "Der Flummi ist zusammengedrückt" },
  trampolin: { subject: "Kind", det: "das", tool: "Das Sprungtuch ist gedehnt" },
  federpendel: { subject: "Gewicht", det: "das", tool: "Die Feder ist gedehnt" },
  achterbahn: { subject: "Wagen", det: "der", tool: "" },
  kugelbahn: { subject: "Murmel", det: "die", tool: "" },
  bogen: { subject: "Pfeil", det: "der", tool: "Der Bogen ist gespannt" },
  aufziehauto: { subject: "Auto", det: "das", tool: "Die Feder ist aufgezogen" },
  fahrrad: { subject: "Fahrrad", det: "das", tool: "" },
};
const wer = (id: SceneId) => `${WHO[id].det} ${WHO[id].subject}`;
const Wer = (id: SceneId) => cap(wer(id));
/** „sie“, „er“, „es“ passend zum Körper der Szene */
const pron = (id: SceneId) => (WHO[id].det === "die" ? "sie" : WHO[id].det === "das" ? "es" : "er");
/** Dativ: „dem Kind“, „der Skaterin“ */
const wem = (id: SceneId) => `${WHO[id].det === "die" ? "der" : "dem"} ${WHO[id].subject}`;
/** Skala der Säulen in Klasse 7: überall 8 Kästchen (Summe 8), nur die Murmelbahn mit Batterie hat 15 */
const scale = (sceneId: SceneId): 8 | 15 => (sceneId === "kugelbahn" ? 15 : 8);

/** Zeitpunkt in der Szene für die Lösungswege: Stelle (mit Durchlauf) oder „am Ende“ */
interface Moment { mark: string; pass?: number; end?: boolean }

/** Höhenenergie, Spann-, thermische Energie und der Rest als Bewegungsenergie – Lösungsweg-Zeilen zu einer Stelle (mit dem fertigen Bild) */
/** `moeglich`: Konto T ist nicht ableitbar, die Zeilen zeigen eine mögliche Lösung (tVorher = T im Bild davor) */
function stelleWorked(sceneId: SceneId, at: Moment, werte: KontenWerte, accounts: KontoId[], total: number, rounded = false, moeglich?: { tVorher: number }): WorkedLine[] {
  const h = werte.H ?? 0, b = werte.B ?? 0, s = werte.S ?? 0, t = werte.T ?? 0;
  const mal = at.pass ? `, zum ${ORDINAL[at.pass - 1]} Mal` : "";
  const where = at.end ? `Am Ende steht ${wer(sceneId)} still.` : `${cap(spotWorked(sceneId, at.mark))}${mal}.`;
  const lines: WorkedLine[] = [];
  lines.push(line("Höhenenergie", h > 0
    ? `${where} Die Höhe ist ${komma(h)} Kästchen. Jedes Kästchen Höhe zählt als ein Kästchen Höhenenergie, also H = ${komma(h)}.`
    : `${where} Die Höhe ist 0, also H = 0.`));
  if (accounts.includes("S")) {
    lines.push(line("Spannenergie", s > 0
      ? `${WHO[sceneId].tool}: Dort steckt Spannenergie, S = ${komma(s)}.`
      : `Hier ist nichts verformt: S = 0.`));
  }
  if (accounts.includes("T")) {
    lines.push(line("Thermische Energie", moeglich
      ? `Wie viel genau schon zu thermischer Energie geworden ist (in der Physik: durch Reibung), kann man hier nicht ausrechnen. Sicher ist: Es ist mehr als im Bild davor (${komma(moeglich.tVorher)} Kästchen). ${cap(wirdWarm(sceneId))}. Eine mögliche Lösung: T = ${komma(t)}.`
      : at.end
      ? `Bis zum Stillstand ist die ganze Bewegungsenergie zu thermischer Energie geworden (in der Physik: durch Reibung). ${cap(WAERME[sceneId].all)} sind wärmer: T = ${komma(t)}.`
      : t > 0
        ? `Bis hierher wurde ein Teil der Bewegungsenergie zu thermischer Energie (in der Physik: durch Reibung). ${cap(wirdWarm(sceneId))}: T = ${komma(t)}.`
        : `Noch ist nichts wärmer geworden: T = 0.`));
  }
  const others = accounts.filter((id) => id !== "B");
  const calc = `${komma(total)} − ${others.map((id) => komma(werte[id] ?? 0)).join(" − ")} = ${komma(b)}`;
  const names = others.map((id) => KONTEN[id].name);
  const listed = names.length > 1 ? `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}` : names[0];
  const label = hasMarks(sceneId) ? at.mark : "";
  const caption = at.end ? "alles steht still" : at.pass ? `${MAL[at.pass - 1]} Mal` : plain(markText(sceneId, at.mark));
  const fertig: Content = { t: "konten", scale: scale(sceneId), sum: true, accounts, stellen: [stelleFix(at.end ? "Ende" : label, werte, caption)] };
  lines.push(line("Bewegungsenergie: der Rest", `Die Summe aller Konten bleibt ${komma(total)} Kästchen. Was nicht in ${listed} steckt, steckt in der Bewegung${moeglich ? " (bei dieser möglichen Lösung)" : ""}: B = ${komma(b)}.${rounded && !at.end ? ` ${RUND}` : ""}`, [fertig], [calc]));
  return lines;
}

/** Szene mit mitlaufenden Konten zum Anschauen (Lösungsweg) */
const watch = (sceneId: SceneId, mark: string, options: Options = {}): Content =>
  scene({
    scene: sceneId, focus: mark, showKonten: true,
    ...(options.friction ? { friction: true } : {}),
    ...(options.startHeight !== undefined ? { startHeight: options.startHeight } : {}),
    ...(options.battery === false ? { battery: false } : sceneId === "kugelbahn" ? { inside: true } : {}),
  });

// ===========================================================================
// 14. konten-zeichnen

/** Beschreibung einer Stelle unter den Säulen: „halb hoch“ bzw. (Achterbahn) „oben im Looping“ */
const placeText = (id: SceneId, mark: string) => (hasMarks(id) ? plain(markText(id, mark)) : ACH_AT[mark] ?? plain(markText(id, mark)));
/** Plakette einer Stelle (Achterbahn: keine) */
const markLabel = (id: SceneId, mark: string) => (hasMarks(id) ? mark : "");

/** falsche Säulensätze: die Werte einer anderen Stelle (Stelle verwechselt) */
function otherStelleMistakes(sceneId: SceneId, mark: string, marks: string[], accounts: KontoId[], answer: number[], opts: Options = {}): KontenMistake[] {
  const out: KontenMistake[] = [];
  for (const other of marks) {
    if (other === mark) continue;
    let values: number[];
    try { values = heights(at(sceneId, other, opts), accounts); } catch { continue; }
    if (same(values, answer) || out.some((m) => same(m.values, values))) continue;
    const where = hasMarks(sceneId) ? `zu Stelle ${other} (${plain(markText(sceneId, other))})` : `zu „${placeText(sceneId, other)}“`;
    out.push({ values, message: `Diese Säulen gehören ${where}. Wo ist ${wer(sceneId)} jetzt?`, tag: "andere Stelle", code: "konten.andere-stelle" });
  }
  return out;
}

/**
 * Typische Fehler beim Zeichnen mit gezielter Meldung: alle Säulen leer, ein Konto vergessen (mit Namen), die Summe stimmt nicht
 * (um ein Rastmaß daneben, die Meldung nennt die Summe des Kindes), bei T: Konto T vergessen / Energie nicht auf B und T verteilt.
 * Schon vorhandene (speziellere) Fehler gehen vor.
 */
function typicalMistakes(accounts: KontoId[], answer: number[], existing: KontenMistake[], total: number, step: number, size: number, tText = "Ein Teil der Bewegungsenergie ist zu thermischer Energie geworden."): KontenMistake[] {
  const out: KontenMistake[] = [];
  const known = (values: number[]) => same(values, answer) || existing.some((m) => same(m.values, values)) || out.some((m) => same(m.values, values));
  const add = (values: number[], message: string, tag: string, code: string) => { if (!known(values)) out.push({ values, message, tag, code }); };
  add(accounts.map(() => 0), `Alle Säulen sind leer. Die Energie steckt irgendwo: Zusammen müssen die Säulen ${komma(total)} Kästchen ergeben.`, "alles leer", "konten.leer");
  accounts.forEach((id, i) => {
    if (answer[i] <= 0) return;
    const without = answer.map((v, j) => (j === i ? 0 : v));
    if (id === "T") {
      add(without, `T nicht vergessen: ${tText} Alle Säulen zusammen müssen ${komma(total)} Kästchen ergeben.`, "Konto T vergessen", "konten.t-fehlt");
    } else {
      add(without, `Bei ${KONTEN[id].name.replace(/^(\p{L}+)e Energie$/u, "$1er Energie")} (${id}) fehlt noch die Säule. Alle Säulen zusammen müssen ${komma(total)} Kästchen ergeben.`, "Säule fehlt", "konten.fehlt");
    }
  });
  const iT = accounts.indexOf("T"), iB = accounts.indexOf("B");
  if (iT >= 0 && iB >= 0 && answer[iT] > 0) {
    add(answer.map((v, j) => (j === iB ? v + answer[iT] : j === iT ? 0 : v)), "In B steckt noch die Energie, die schon zu thermischer Energie geworden ist. Verteile sie auf B und T.", "T nicht abgespalten", "konten.t-nicht-abgespalten");
  }
  accounts.forEach((_, i) => {
    for (const d of [-step, step]) {
      const v = Math.round((answer[i] + d) * 10) / 10;
      if (v < 0 || v > size) continue;
      const values = answer.map((x, j) => (j === i ? v : x));
      const sum = Math.round(values.reduce((a, b) => a + b, 0) * 10) / 10;
      add(values, `Alle Säulen zusammen ergeben bei dir ${komma(sum)} Kästchen. Es müssen ${komma(total)} sein. Zähle noch einmal nach.`, "Summe stimmt nicht", "konten.summe-abweichung");
    }
  });
  return out;
}

/** Stufe 1 und 2: Szene, Stellen, Bezugsstellen (feste Säulen zum Vergleich) */
interface ZeichnenCase { scene: SceneId; marks: string[]; ref: [string, string] }
const LETTERS = ["A", "B", "C", "D", "E"];
const SCENES_1: ZeichnenCase[] = [
  { scene: "skatepark", marks: LETTERS, ref: ["A", "C"] },
  { scene: "pendel", marks: LETTERS, ref: ["A", "C"] },
  { scene: "achterbahn", marks: LETTERS, ref: ["A", "C"] },
  // Stufe 1 hat nur Szenen ohne Verformung (Katalog: Skatepark, Pendel, Achterbahn); Flummi und Trampolin beginnen mit Stufe 2.
  // Die beiden letzten Plätze gehören wie früher zu je einer Szene und zählen jetzt für Skatepark und Pendel (Fingerabdrücke der ersten drei Plätze bleiben).
  { scene: "skatepark", marks: LETTERS, ref: ["A", "C"] },
  { scene: "pendel", marks: LETTERS, ref: ["A", "C"] },
];
const SCENES_2: ZeichnenCase[] = [
  { scene: "flummi", marks: ["2", "3", "4", "5"], ref: ["1", "3"] },
  { scene: "trampolin", marks: ["2", "3", "4", "5"], ref: ["1", "3"] },
  { scene: "federpendel", marks: ["2", "3", "4"], ref: ["1", "3"] },
];
/**
 * Stufe 3: Szene, Stelle, Durchläufe wie in echt ("end" = alles zur Ruhe gekommen). Beim Federpendel nur zwei Durchläufe: Mit
 * Halben gerundet wären der 2. und 3. Durchlauf nicht mehr zu unterscheiden.
 */
const FRICTION_CASES: { scene: SceneId; mark: string; accounts: KontoId[]; moments: (number | "end")[] }[] = [
  { scene: "skatepark", mark: "C", accounts: ["H", "B", "T"], moments: [1, 2, 3, "end"] },
  { scene: "pendel", mark: "C", accounts: ["H", "B", "T"], moments: [1, 2, 3, "end"] },
  { scene: "flummi", mark: "3", accounts: ["H", "B", "S", "T"], moments: [2, 3, "end"] },
  { scene: "trampolin", mark: "3", accounts: ["H", "B", "S", "T"], moments: [2, 3, "end"] },
  // tiefster Punkt: hier steckt die Energie in der Spannenergie des Sprungtuchs
  { scene: "trampolin", mark: "4", accounts: ["H", "B", "S", "T"], moments: [1, 2, 3, "end"] },
  { scene: "federpendel", mark: "2", accounts: ["H", "B", "S", "T"], moments: [1, 2, "end"] },
];

/** Säulen des Zeitpunkts, auf halbe Kästchen gerundet (Summe 8) */
function momentValues(c: (typeof FRICTION_CASES)[number], moment: number | "end"): KontenWerte {
  return moment === "end" ? at(c.scene, "end", { friction: true }) : halbe(at(c.scene, c.mark, { friction: true, pass: moment }), 8);
}
const momentLabel = (moment: number | "end") => (moment === "end" ? "am Ende" : `zum ${ORDINAL[moment - 1]} Mal`);
const momentCaption = (moment: number | "end") => (moment === "end" ? "alles steht still" : `${MAL[moment - 1]} Mal`);

function kontenZeichnen(level: Level, rng: Rng) {
  burn(rng, "zeichnen");
  if (level === 1 || level === 2) {
    const c = level === 1 ? pick(rng, SCENES_1) : pickNeu(rng, SCENES_2, NEU_2, 0.25);
    const accounts: KontoId[] = level === 1 ? ["H", "B"] : ["H", "B", "S"];
    const size = scale(c.scene);
    const total = 8;
    const chosen = sample(rng, c.marks, 2);
    const steps = chosen.map((mark, index) => {
      const werte = at(c.scene, mark);
      const answer = heights(werte, accounts);
      // Bezugsstelle: eine andere Stelle, deren Säulen nicht schon die gesuchten sind (sonst wäre die Lösung im Bild)
      const refMark = pick(rng, [c.ref[0], c.ref[1], ...c.marks].filter((m) => m !== mark && !same(heights(at(c.scene, m), accounts), answer)));
      const mistakes = otherStelleMistakes(c.scene, mark, sceneInfo(c.scene).marks.map((m) => m.name), accounts, answer);
      if (c.scene === "federpendel" && (mark === "2" || mark === "4")) {
        mistakes.unshift(
          { values: [4, 4, 0], message: "Schau auf die Feder in der Mitte: Ist sie schon gedehnt? Überlege, welches Konto dann dazugehört.", tag: "Spannenergie vergessen", why: "Wird die Feder gedehnt, steckt Energie in der Feder: Spannenergie. Sie gehört in ein eigenes Konto S.", code: "konten.feder-s" },
          { values: [4, 2, 0], message: "Schau auf die Feder in der Mitte: Ist sie schon gedehnt? Überlege, welches Konto dann dazugehört.", tag: "Spannenergie vergessen", why: "Wird die Feder gedehnt, steckt Energie in der Feder: Spannenergie. Sie gehört in ein eigenes Konto S.", code: "konten.feder-s" },
        );
      }
      if (accounts.length === 3 && (c.scene === "flummi" || c.scene === "trampolin") && mark === "4") {
        mistakes.unshift({ values: [0, 8, 0], message: `Am tiefsten Punkt steht ${wer(c.scene)} für einen Moment still. Dann ist die Bewegungsenergie 0.`, tag: "Bewegung statt Spannung", why: "Ganz unten kehrt die Bewegung um. Für einen Augenblick ist die Geschwindigkeit 0, die Energie steckt dann in der Verformung.", code: "konten.umkehrpunkt" });
      }
      if (c.scene === "federpendel" && mark === "3") {
        mistakes.unshift({ values: [0, 8, 0], message: "Ganz unten kehrt das Gewicht um und steht kurz still. Dann ist die Bewegungsenergie 0.", tag: "Bewegung statt Spannung", code: "konten.umkehrpunkt" });
      }
      if (accounts.length === 3 && (c.scene === "flummi" || c.scene === "trampolin") && mark === "3") {
        mistakes.unshift({ values: [0, 0, 8], message: `${Wer(c.scene)} berührt gerade erst ${c.scene === "flummi" ? "den Boden" : "das Sprungtuch"}. Noch ist nichts verformt.`, tag: "schon verformt", code: "konten.noch-nicht-verformt" });
      }
      mistakes.push(...typicalMistakes(accounts, answer, mistakes, total, 1, size));
      const place = placeText(c.scene, mark);
      const names = level === 1 ? "Höhenenergie (H) und Bewegungsenergie (B)" : "Höhenenergie (H), Bewegungsenergie (B) und Spannenergie (S)";
      // Die Stellen heißen A bis E, zwei Säulen auch (B Bewegungsenergie, C chemische Energie): im Auftrag steht darum das Schild der Stelle
      const stelle = hasMarks(c.scene) ? `an der Stelle mit dem Schild ${mark}` : atSpot(c.scene, mark);
      const auftrag = `Zeichne die Säulen für ${names} ${stelle}.`;
      const instruction = index === 0 ? `${SZENE_SATZ[c.scene]} ${auftrag}` : auftrag;
      const spotKey = c.scene === "achterbahn" && mark === "E" ? ACH_E_ALT : atSpot(c.scene, mark);
      return step(
        instruction,
        [
          scene({ scene: c.scene, focus: mark, stops: true }),
          // Die Beschreibung der gesuchten Stelle („halb hoch“) steht nicht unter der Säule: Sie verriete die Lösung. Der Fingerabdruck bleibt der mit Beschreibung.
          // Achterbahn (ohne Schilder): Die Beschreibung steht schon im Auftrag, unter der Säule zeigt sie, welche Stelle gemeint ist.
          (() => {
            const ref = stelleFix(markLabel(c.scene, refMark), at(c.scene, refMark), placeText(c.scene, refMark));
            const node: Content = { t: "konten", scale: size, sum: true, accounts, stellen: [ref, stelleDraw(markLabel(c.scene, mark), werte, accounts, { mistakes }, hasMarks(c.scene) ? undefined : place)] };
            const alt: Content = { t: "konten", scale: size, sum: true, accounts, stellen: [ref, stelleDraw(markLabel(c.scene, mark), werte, accounts, { mistakes }, place)] };
            return { ...node, keyAs: [alt] } as Content;
          })(),
        ],
        level === 1 ? `Wie hoch ist ${wer(c.scene)} an dieser Stelle? Wie schnell ist ${pron(c.scene)} dort?` : `Wie hoch ist ${wer(c.scene)}? Ist etwas verformt? Was bleibt für die Bewegung übrig?`,
        [...stelleWorked(c.scene, { mark }, werte, accounts, total), line("Zum Anschauen", "Spiele die Szene ab. Die Säulen laufen mit: Wenn ein Konto kleiner wird, wird ein anderes größer.", [watch(c.scene, mark)])],
        `${hasMarks(c.scene) ? `Stelle ${mark}` : cap(place)}: ${valuesText(werte, accounts)} (Summe ${total}).`,
        { keyInstruction: `Zeichne die Säulen für ${names} ${spotKey}.` },
      );
    });
    return { context: `konten: ${c.scene} ${chosen.join("")}`, steps };
  }
  // Stufe 3: wie in echt, Konto T, Werte auf halbe Kästchen gerundet
  const c = pickNeu(rng, FRICTION_CASES, NEU_3, 0.3);
  if ("neu" in c) return kontenZeichnenNeu(c, rng);
  // alle Paare von Zeitpunkten (in zeitlicher Reihenfolge); bei vier Zeitpunkten auch Dreierfolgen
  const sequences: (number | "end")[][] = [];
  c.moments.forEach((a, i) => c.moments.slice(i + 1).forEach((b, j) => {
    sequences.push([a, b]);
    if (c.moments.length === 4) c.moments.slice(i + j + 2).forEach((d) => sequences.push([a, b, d]));
  }));
  const moments = pick(rng, sequences);
  const size = scale(c.scene);
  const total = 8;
  const startMark = sceneInfo(c.scene).marks[0].name;
  let previous: { label: string; werte: KontenWerte; caption: string } = { label: startMark, werte: at(c.scene, startMark, { friction: true }), caption: plain(markText(c.scene, startMark)) };
  const steps = moments.map((moment, index) => {
    const werte = momentValues(c, moment);
    const label = moment === "end" ? "Ende" : c.mark;
    const mistakes: KontenMistake[] = [];
    if (c.scene === "federpendel" && moment !== "end") {
      mistakes.push({ values: heights({ ...werte, S: 0 }, c.accounts), message: "Schau auf die Feder in der Mitte: Ist sie schon gedehnt? Überlege, welches Konto dann dazugehört.", tag: "Spannenergie vergessen", code: "konten.feder-s" });
    }
    const before = heights(previous.werte, c.accounts);
    if (!same(before, heights(werte, c.accounts))) {
      mistakes.push({
        values: before,
        message: moment === "end"
          ? `Das sind die Säulen vom Zeitpunkt davor (${previous.caption}). Am Ende ist alles zur Ruhe gekommen: Die Bewegung ist weg.`
          : `Das sind die Säulen vom Zeitpunkt davor (${previous.caption}). Seitdem ist wieder ein Teil der Bewegungsenergie zu thermischer Energie geworden.`,
        tag: "Säulen vom Zeitpunkt davor", code: "konten.vorheriges-bild",
      });
    }
    mistakes.push(...typicalMistakes(c.accounts, heights(werte, c.accounts), mistakes, total, 0.5, size));
    // Wie viel thermische Energie schon da ist, ist nicht ableitbar (nur: mehr als vorher). Geprüft wird darum nur: Höhe und Verformung stimmen, die Summe stimmt, T nimmt zu (am Ende ist alles ableitbar).
    const tVorher = previous.werte.T ?? 0;
    const rule: KontenRegel | undefined = moment === "end" ? undefined
      : { exakt: c.accounts.filter((id) => id !== "B" && id !== "T"), summe: total, mehr: { konto: "T", als: tVorher } };
    const where = moment === "end"
      ? `Zeichne die Säulen, wenn alles zur Ruhe gekommen ist.`
      : `Zeichne die Säulen, wenn ${wer(c.scene)} ${momentLabel(moment)} an Stelle ${c.mark} ist. Runde auf halbe Kästchen. Wie viel thermische Energie schon da ist, kannst du nicht genau ausrechnen. Es gibt mehrere richtige Lösungen.`;
    const stepNode = step(
      index === 0 ? `${SZENE_ECHT[c.scene]} ${where} Zur Erinnerung: ${c.accounts.map((id) => `${id} = ${KONTEN[id].name}`).join(", ")}.` : where,
      [
        scene({ scene: c.scene, friction: true, heatmap: true, focus: c.mark }),
        { t: "konten", scale: size, accounts: c.accounts, stellen: [stelleFix(previous.label, previous.werte, previous.caption), stelleDraw(label, werte, c.accounts, { snap: 0.5, mistakes, ...(rule ? { rule } : {}) }, momentCaption(moment))] },
      ],
      moment === "end" ? "Wohin ist die Bewegungsenergie gewandert? Ist die Bewegung noch da?" : "Höhe und Verformung kannst du ablesen. Ein Teil der Bewegungsenergie ist schon zu thermischer Energie geworden, wie viel genau kannst du nur schätzen: mehr als im Bild davor. Die Summe aller Säulen bleibt 8 Kästchen.",
      [
        ...stelleWorked(c.scene, moment === "end" ? { mark: c.mark, end: true } : { mark: c.mark, pass: moment }, werte, c.accounts, total, true, moment === "end" ? undefined : { tVorher }),
        line(
          "Zum Anschauen",
          moment === "end"
            ? "Spiele die Szene ab und warte, bis alles still steht: Am Ende steckt die ganze Energie in T."
            : `Spiele die Szene ab und zähle mit. Beim ${ORDINAL[moment - 1]} Mal an Stelle ${c.mark} zeigen die Säulen in der Simulation: ${valuesText(werte, c.accounts)}. Bei T kann deine Lösung davon abweichen, wenn T größer ist als im Bild davor und alle Säulen zusammen ${komma(total)} Kästchen ergeben. ${GENAU}`,
          [watch(c.scene, c.mark, { friction: true })],
        ),
      ],
      `${moment === "end" ? "Ende" : `Stelle ${c.mark}, ${momentCaption(moment)}`}: ${moment === "end" ? "" : "eine mögliche Lösung: "}${valuesText(werte, c.accounts)} (Summe ${total}).`,
      // Fingerabdruck wie vorher: nur der Wortlaut der Aufgabenstellung wurde verbessert
      { keyInstruction: (() => { const old = moment === "end" ? "Am Ende ist alles zur Ruhe gekommen. Zeichne die Säulen." : `Zeichne die Säulen, wenn ${wer(c.scene)} ${momentLabel(moment)} an Stelle ${c.mark} ist. Runde auf halbe Kästchen.`; return index === 0 ? `${old} Tippe in jeder Säule auf das oberste Kästchen.` : old; })() },
    );
    previous = { label, werte, caption: momentCaption(moment) };
    return stepNode;
  });
  return { context: `konten: ${c.scene} ${c.mark} wie in echt ${moments.join("-")}`, steps };
}
/**
 * Szenen mit einmaligem Ablauf (kein Hin und Her, kein „wie in echt“-Schalter): Sie kommen nur in einem Teil der Aufgaben vor (pickNeu),
 * die Aufgaben der übrigen Szenen bleiben unverändert. Bogenschuss: Stufe 2 (H, B, S, ganze Kästchen); Aufziehauto (S, B, T)
 * und Fahrrad (H, B, T): Stufe 3 mit T von Anfang an.
 */
const NEU_2: ZeichnenCase[] = [{ scene: "bogen", marks: ["B", "C", "D", "E"], ref: ["A", "E"] }];
interface NeuFall { neu: true; scene: SceneId; marks: string[]; ref: string }
const NEU_3: NeuFall[] = [
  { neu: true, scene: "aufziehauto", marks: ["B", "C", "D", "E"], ref: "A" },
  { neu: true, scene: "fahrrad", marks: ["B", "C", "D", "E"], ref: "A" },
];
/** eine Zeile je Konto im Lösungsweg (Aufziehauto, Wasserkraftwerk, Fahrrad) */
function kontoLinie(sceneId: SceneId, id: KontoId, v: number): WorkedLine {
  const name = KONTEN[id].name;
  const text: Record<KontoId, string> = {
    H: v > 0 ? `${cap(wer(sceneId))} ist ${komma(v)} Kästchen hoch. Jedes Kästchen Höhe zählt als ein Kästchen Höhenenergie: H = ${komma(v)}.` : "Die Höhe ist 0: H = 0.",
    B: v > 0 ? `Es bewegt sich noch etwas: B = ${komma(v)}. Je schneller, desto mehr Bewegungsenergie.` : "Hier bewegt sich nichts mehr: B = 0.",
    S: v > 0 ? `${WHO[sceneId].tool}: Dort steckt Spannenergie, S = ${komma(v)}.` : sceneId === "aufziehauto" ? "Die Feder ist leer: S = 0." : "Hier ist nichts gespannt: S = 0.",
    C: "",
    T: v >= 8 ? `Am Ende steckt alle Energie als thermische Energie in der Umgebung (${plain(WAERME[sceneId].all)} sind wärmer): T = ${komma(v)}.` : v > 0 ? `Bis hierher ist schon thermische Energie in die Umgebung geströmt (${plain(WAERME[sceneId].all)} sind wärmer): T = ${komma(v)}.` : "Noch ist nichts wärmer geworden: T = 0.",
  };
  return line(name, text[id]);
}
function kontenZeichnenNeu(c: NeuFall, rng: Rng) {
  const accounts = sceneKonten(c.scene);
  const info = sceneInfo(c.scene);
  const size = scale(c.scene), total = 8;
  const chosen = sample(rng, c.marks, 2).sort((a, b) => c.marks.indexOf(a) - c.marks.indexOf(b));
  let previous = { label: c.ref, werte: at(c.scene, c.ref), caption: plain(markText(c.scene, c.ref)) };
  const tText = "Auf dem Weg strömt thermische Energie in die Umgebung.";
  const steps = chosen.map((mark, index) => {
    const werte = at(c.scene, mark);
    const answer = heights(werte, accounts);
    const mistakes = otherStelleMistakes(c.scene, mark, info.marks.map((m) => m.name), accounts, answer);
    mistakes.push(...typicalMistakes(accounts, answer, mistakes, total, 0.5, size, tText));
    // Fährt das Fahrzeug noch, ist nicht ablesbar, wie viel schon thermische Energie ist: Geprüft werden dann nur die ablesbaren Konten (Feder, Höhe), die Summe und dass T zunimmt.
    const tVorher = previous.werte.T ?? 0;
    const frei = (werte.B ?? 0) > 0 && (werte.T ?? 0) > tVorher;
    const rule: KontenRegel | undefined = frei ? { exakt: accounts.filter((id) => id !== "B" && id !== "T"), summe: total, mehr: { konto: "T", als: tVorher }, nichtLeer: ["B"] } : undefined;
    // Erfüllen die Säulen einer anderen Stelle die Regel (z. B. kurz vor dem Bremsen), sind sie hier auch richtig: keine Fehlermeldung dafür
    if (rule) {
      const erfuellt = (v: number[]) => accounts.every((id, i) => (id === "B" || id === "T" ? true : v[i] === answer[i]))
        && Math.abs(v.reduce((s, x) => s + x, 0) - total) < 1e-9
        && (v[accounts.indexOf("T")] ?? 0) > tVorher && (v[accounts.indexOf("B")] ?? 0) > 0;
      for (let i = mistakes.length - 1; i >= 0; i--) if (mistakes[i]!.code === "konten.andere-stelle" && erfuellt(mistakes[i]!.values)) mistakes.splice(i, 1);
    }
    const auftrag = `Zeichne die Säulen an der Stelle mit dem Schild ${mark}. Runde auf halbe Kästchen.${frei ? " Wie viel thermische Energie schon da ist, kannst du nicht genau ausrechnen. Es gibt mehrere richtige Lösungen." : ""}`;
    const erinnerung = ` Zur Erinnerung: ${accounts.map((id) => `${id} = ${KONTEN[id].name}`).join(", ")}.`;
    const fertig: Content = { t: "konten", scale: size, sum: true, accounts, stellen: [stelleFix(mark, werte, plain(markText(c.scene, mark)))] };
    const stepNode = step(
      index === 0 ? `${SZENE_SATZ[c.scene]} ${auftrag}${erinnerung}` : auftrag,
      [
        scene({ scene: c.scene, heatmap: true, focus: mark, stops: true }),
        // Der Untertitel der gesuchten Stelle („Feder halb leer“) verriete die Lösung: Er steht erst im Lösungsweg. Der Fingerabdruck bleibt der mit Untertitel.
        (() => {
          const ref = stelleFix(previous.label, previous.werte, previous.caption);
          const node: Content = { t: "konten", scale: size, accounts, stellen: [ref, stelleDraw(mark, werte, accounts, { snap: 0.5, mistakes, ...(rule ? { rule } : {}) })] };
          const alt: Content = { t: "konten", scale: size, accounts, stellen: [ref, stelleDraw(mark, werte, accounts, { snap: 0.5, mistakes, ...(rule ? { rule } : {}) }, plain(markText(c.scene, mark)))] };
          return { ...node, keyAs: [alt] } as Content;
        })(),
      ],
      c.scene === "aufziehauto"
        ? "Die Summe aller Säulen bleibt 8 Kästchen. Wo steckt die Energie gerade: in der Feder, in der Bewegung oder schon in der Umgebung?"
        : "Die Summe aller Säulen bleibt 8 Kästchen. Wie hoch ist das Fahrrad, wie schnell ist es, und was ist schon thermische Energie in der Umgebung?",
      [
        ...accounts.map((id) => kontoLinie(c.scene, id, werte[id] ?? 0)),
        line("Summe prüfen", `Alle Säulen zusammen ergeben ${komma(total)} Kästchen. ${RUND}`, [fertig], [`${accounts.map((id) => komma(werte[id] ?? 0)).join(" + ")} = ${komma(total)}`]),
        line("Zum Anschauen", `Spiele die Szene ab und halte an Stelle ${mark} an. Die Säulen laufen mit: ${frei ? `Bei B und T kann deine Lösung davon abweichen, wenn T größer ist als im Bild davor und alle Säulen zusammen ${komma(total)} Kästchen ergeben. ` : ""}${GENAU}`, [watch(c.scene, mark)]),
      ],
      `Stelle ${mark}: ${valuesText(werte, accounts)} (Summe ${komma(total)}).`,
      index === 0 && SZENE_SATZ_ALT[c.scene] ? { keyInstruction: `${SZENE_SATZ_ALT[c.scene]} ${auftrag}${erinnerung}` } : {},
    );
    previous = { label: mark, werte, caption: plain(markText(c.scene, mark)) };
    return stepNode;
  });
  return { context: `konten: ${c.scene} ${chosen.join("")} einmaliger Ablauf`, steps };
}
export const kontenZeichnenBlock: BlockDef = { id: "konten-zeichnen", levels: [1, 2, 3], generate: (level, rng) => eKey(kontenZeichnen(level, rng)) };

// ===========================================================================
// 15. konten-lesen

/** Achterbahn nur bis Starthöhe 8: Die Skala der Säulen ist überall 8 */
const LESEN_1: { scene: SceneId; startHeight?: number }[] = [
  { scene: "skatepark" }, { scene: "pendel" }, { scene: "achterbahn", startHeight: 5 }, { scene: "achterbahn", startHeight: 5.5 }, { scene: "achterbahn", startHeight: 6 }, { scene: "achterbahn", startHeight: 6.5 },
  { scene: "achterbahn", startHeight: 7 }, { scene: "achterbahn", startHeight: 7.5 }, { scene: "achterbahn", startHeight: 8 },
];
const LESEN_2: SceneId[] = ["flummi", "trampolin", "federpendel"];

/** alle Stellen, deren Säulen (ohne wie in echt) gleich sind */
function matchingMarks(sceneId: SceneId, accounts: KontoId[], answer: number[], opts: Options = {}): string[] {
  return sceneInfo(sceneId).marks.map((m) => m.name).filter((mark) => same(heights(at(sceneId, mark, opts), accounts), answer));
}

/** Option einer Stellenwahl: nur „Stelle C“ (die Beschreibung steht im Lösungsweg); bei der Achterbahn (Buchstaben A bis E im Bild) „Stelle A: Start“, damit man Karte und Punkt im Bild zuordnen kann */
const optionName = (id: SceneId, mark: string) => (hasMarks(id) ? `Stelle ${mark}` : `Stelle ${mark}: ${spotOption(id, mark)}`);

function stellenChoice(rng: Rng, sceneId: SceneId, accounts: KontoId[], answer: number[], opts: Options = {}): Extract<Content, { t: "choice" }> {
  const marks = sceneInfo(sceneId).marks;
  const right = matchingMarks(sceneId, accounts, answer, opts);
  const node = choice(rng, marks.map((m) => {
    const ok = right.includes(m.name);
    const w = at(sceneId, m.name, opts);
    const name = optionName(sceneId, m.name);
    return {
      text: name,
      ok,
      message: `${hasMarks(sceneId) ? `An Stelle ${m.name} (${plain(m.text)})` : `${cap(atSpot(sceneId, m.name))}`} hat ${wer(sceneId)} ${valuesText(w, accounts)}. Vergleiche mit den Säulen.`,
      missing: "Prüfe auch die anderen Stellen. Passen dort dieselben Säulen?",
      detail: { tag: "falsche Stelle", code: "konten-lesen.stelle" },
    };
  }), true);
  // Achterbahn Stelle E heißt jetzt „Umkehrpunkt rechts“; der Fingerabdruck bleibt der der früheren Beschriftung.
  // Szenen mit Stellen-Buchstaben: Die Optionen nennen nur noch die Stelle („Stelle C“), die Beschreibung („ganz unten“) verriete die Lösung; Fingerabdruck wie vorher.
  const früher = new Map(marks.map((m) => [optionName(sceneId, m.name), sceneId === "achterbahn" && m.name === "E" ? cap(ACH_E_ALT) : spotOption(sceneId, m.name)]));
  return { ...node, keyAs: [{ ...node, options: node.options.map((o) => früher.get(o) ?? o) }] } as Extract<Content, { t: "choice" }>;
}

function kontenLesen(level: Level, rng: Rng) {
  burn(rng, "lesen");
  if (level === 1 || level === 2) {
    const chosenScene = level === 1 ? pick(rng, LESEN_1) : { scene: pick(rng, LESEN_2) } as { scene: SceneId; startHeight?: number };
    const sceneId = chosenScene.scene;
    const opts: Options = chosenScene.startHeight !== undefined ? { startHeight: chosenScene.startHeight } : {};
    const accounts: KontoId[] = level === 1 ? ["H", "B"] : ["H", "B", "S"];
    const size = scale(sceneId);
    const marks = sceneInfo(sceneId).marks.map((m) => m.name);
    const mark = pick(rng, marks);
    const werte = at(sceneId, mark, opts);
    const answer = heights(werte, accounts);
    const right = matchingMarks(sceneId, accounts, answer, opts);
    /**
     * Säulen der gesuchten Stelle; zum Ablesen ohne Zahlen (die Zahlen sind ja die Antwort). Keine Plakette: das „?“ über den
     * Säulen war ohne Erklärung nicht zu verstehen (die Stelle wird ja gerade gesucht).
     */
    const view = (numbers: boolean): Content => {
      // frühere Darstellung (mit „?“): bestimmt weiter den Fingerabdruck
      const old: Content = { t: "konten", scale: size, sum: true, accounts, stellen: [stelleFix(hasMarks(sceneId) ? "?" : "", werte)] };
      const node: Content = { t: "konten", scale: size, sum: true, accounts, stellen: [stelleFix("", werte)] };
      // ohne Zahlen: reine Darstellung, der Fingerabdruck bleibt der der Säulen mit Zahlen
      return numbers ? { ...node, keyAs: [old] } as Content : { ...node, numbers: false, keyAs: [old] } as Content;
    };
    const sceneNode = scene({ scene: sceneId, stops: true, status: false, ...(opts.startHeight !== undefined ? { startHeight: opts.startHeight } : {}) });
    const readGaps: Inline[] = [];
    accounts.forEach((id, i) => {
      // vertauschte Säulen: der Wert einer anderen Säule mit Namen
      // gleicher Wert bei mehreren anderen Säulen: eine Meldung, die alle nennt (sonst wäre die zweite nie erreichbar)
      const swapped: NumberGap["mistakes"] = [...new Set(accounts.flatMap((other, j) => (other !== id && Math.abs(answer[j] - answer[i]) > 1e-9 ? [answer[j]] : [])))].map((value) => {
        const others = accounts.filter((other, j) => other !== id && Math.abs(answer[j] - value) < 1e-9);
        const named = others.map((other) => `${other} (${KONTEN[other].name})`).join(" und ");
        return { value, message: `Das ist die Höhe der Säule ${named}. Lies die Säule ${id} ab.`, tag: "andere Säule", code: "konten-lesen.andere-saeule" };
      });
      const gap: NumberGap = { gap: "number", answer: answer[i], unit: "Kästchen", ...(Number.isInteger(answer[i]) ? {} : { decimal: true }), ...(swapped && swapped.length ? { mistakes: swapped } : {}) };
      readGaps.push(`${i ? ", " : ""}${KONTEN[id].name} (${id}): `, gap);
    });
    const lines = (extra: WorkedLine[] = []): WorkedLine[] => [
      line("Säulen lesen", `Zähle die Kästchen jeder Säule: ${valuesText(werte, accounts)}.`),
      ...extra,
      line("Stelle suchen", `Zu welcher Stelle passen diese Säulen? ${right.map((m, i) => (hasMarks(sceneId) ? `${i ? "zu" : "Zu"} ${spotWorked(sceneId, m)}` : `${i ? "zum" : "Zum"} Punkt ${spotWorked(sceneId, m)}`)).join(" und ")}.`, [watch(sceneId, right[0], opts)]),
    ];
    const letters = accounts.map((id) => `${id} für ${KONTEN[id].name}`).join(", ");
    const steps = [
      step(
        "Lies die Säulen ab und trage die Kästchen ein.",
        [view(false), text(...readGaps, ".")],
        `Zähle die Kästchen jeder Säule von unten. ${cap(letters)}.`,
        [line("Kästchen zählen", `Die Säule H hat ${komma(answer[0])} Kästchen, die Säule B hat ${komma(answer[1])} Kästchen${accounts.length > 2 ? `, die Säule S hat ${komma(answer[2])} Kästchen` : ""}.`)],
        valuesText(werte, accounts) + ".",
        { keyInstruction: "Lies die Säulen ab." },
      ),
      step(
        "Zu welchen Stellen passen die Säulen? Wähle alle passenden aus.",
        [sceneNode, view(true), stellenChoice(rng, sceneId, accounts, answer, opts)],
        `Wie hoch ist ${wer(sceneId)} bei den Säulen? Wie schnell ist ${pron(sceneId)}?${accounts.includes("S") ? " Gibt es eine Verformung?" : ""}`,
        lines(),
        `Passende Stellen: ${right.map((m) => (hasMarks(sceneId) ? m : markText(sceneId, m))).join(", ")}.`,
        { keyInstruction: "Die Säulen gehören zu einer Stelle. Wähle alle Stellen, zu denen sie passen." },
      ),
    ];
    if (level === 2) {
      // Welche Säule fehlt? Die Summe ist bekannt.
      const candidates = marks.filter((m) => {
        const w = at(sceneId, m);
        return accounts.filter((id) => (w[id] ?? 0) > 0).length >= 2;
      });
      // nicht dieselbe Stelle wie im Schritt davor (gleiche Szene, gleiche Stelle wäre eine Wiederholung)
      const m2roh = pick(rng, candidates);
      const andere = candidates.filter((m) => m !== mark);
      const m2 = m2roh === mark && andere.length ? andere[candidates.indexOf(m2roh) % andere.length] : m2roh;
      const w2 = at(sceneId, m2);
      const hidden = pick(rng, accounts.filter((id) => (w2[id] ?? 0) > 0));
      const shown = accounts.filter((id) => id !== hidden);
      const knownSum = shown.reduce((s, id) => s + (w2[id] ?? 0), 0);
      const gapNum: NumberGap = {
        gap: "number", answer: w2[hidden] ?? 0, unit: "Kästchen",
        mistakes: [
          { value: 8, message: "Die Summe aller Säulen ist 8 Kästchen. Ein Teil davon steckt schon in den anderen Säulen.", tag: "Summe statt Rest", code: "konten-lesen.summe-statt-rest" },
          ...(Math.abs(knownSum - (w2[hidden] ?? 0)) > 1e-9 ? [{ value: knownSum, message: "Das ist die Summe der Säulen, die du siehst. Gesucht ist, was bis 8 noch fehlt.", tag: "gezeigte Säulen", code: "konten-lesen.summe-gezeigt" }] : []),
          // jede andere ganze Zahl: kurz sagen, wo es hakt (statt „Deine 5 stimmt noch nicht.“)
          ...Array.from({ length: 9 }, (_, value) => value).filter((value) => value !== (w2[hidden] ?? 0) && value !== 8 && Math.abs(value - knownSum) > 1e-9)
            .map((value) => ({ value, message: `Bei ${hidden} stimmt noch etwas nicht. Zähle die Kästchen der Säulen, die du siehst, noch einmal.`, tag: "falsche Zahl", code: "konten-lesen.zahl" })),
        ],
      };
      const nameGap = selectOf(rng, accounts.map((id) => KONTEN[id].name).concat([KONTEN.T.name]), KONTEN[hidden].name, {
        [KONTEN.T.name]: { message: "Thermische Energie kommt erst dazu, wenn es wie in echt läuft. Hier fehlt eine andere Säule.", tag: "Konto T", code: "konten-lesen.t" },
      });
      steps.push(step(
        "Eine Säule fehlt. Die Summe aller Säulen ist 8 Kästchen. Ergänze den Satz.",
        [scene({ scene: sceneId, focus: m2 }), (() => { const node: Content = { t: "konten", scale: size, accounts: shown, stellen: [stelleFix(hasMarks(sceneId) ? m2 : "", w2, placeText(sceneId, m2))] }; return { ...node, numbers: false, keyAs: [node] } as Content; })(),
          text("Es fehlt die Säule für ", nameGap, ". Sie ist ", gapNum, " hoch.")],
        "Zähle die Kästchen der Säulen, die du siehst. Rechne: Summe minus diese Kästchen.",
        [
          line("Summe bilden", `Die gezeigten Säulen ergeben ${komma(knownSum)} Kästchen. Die Summe soll 8 sein.`, undefined, [`${shown.map((id) => komma(w2[id] ?? 0)).join(" + ")} = ${komma(knownSum)}`]),
          line("Rest", `Der Rest fehlt: ${KONTEN[hidden].name} (${hidden}).`, [{ t: "konten", scale: size, sum: true, accounts, stellen: [stelleFix(hasMarks(sceneId) ? m2 : "", w2, plain(markText(sceneId, m2)))] }], [`8 − ${komma(knownSum)} = ${komma(w2[hidden] ?? 0)}`]),
          line("Anschauen", "Spiele die Szene ab und vergleiche die Säulen an dieser Stelle.", [watch(sceneId, m2)]),
        ],
        `Es fehlt ${KONTEN[hidden].name}: ${komma(w2[hidden] ?? 0)} Kästchen.`,
        { keyInstruction: "Eine Säule fehlt. Die Summe aller Säulen ist 8 Kästchen." },
      ));
    }
    return { context: `konten-lesen: ${sceneId}${opts.startHeight !== undefined ? ` ${opts.startHeight}` : ""} ${mark}${level === 2 ? ` ${steps.length}` : ""}`, steps };
  }
  // Stufe 3: Anfang, 1./2./3. Mal, Ende zuordnen (Konto T wächst); Werte auf halbe Kästchen gerundet
  const c = pick(rng, FRICTION_CASES);
  const startMark = sceneInfo(c.scene).marks[0].name;
  const passes = c.moments.filter((m): m is number => m !== "end");
  // Stellen mit Ziffern (1 bis 6) trügen gegen „Bild 1, 2, 3“: die Kärtchen nennen die Stelle ohne Nummer. `label` ist der frühere Wortlaut (Fingerabdruck).
  const ziffer = /^\d+$/.test(c.mark);
  const all: { label: string; anzeige: string; werte: KontenWerte }[] = [
    { label: "am Start, bevor es losgeht", anzeige: "am Start, bevor es losgeht", werte: at(c.scene, startMark, { friction: true }) },
    ...passes.map((p) => ({ label: `zum ${ORDINAL[p - 1]} Mal an Stelle ${c.mark}`, anzeige: `zum ${ORDINAL[p - 1]} Mal an ${ziffer ? "der markierten Stelle" : `Stelle ${c.mark}`}`, werte: momentValues(c, p) })),
    { label: "am Ende, wenn alles still steht", anzeige: "am Ende, wenn alles still steht", werte: momentValues(c, "end") },
  ];
  const options = all.filter((o, i) => all.findIndex((p) => same(heights(p.werte, c.accounts), heights(o.werte, c.accounts))) === i);
  const three = sample(rng, options, 3);
  const right = shuffled(rng, three);
  // Plakette nur mit der Zahl („1“ statt „Bild 1“); der Fingerabdruck bleibt der der früheren Beschriftung
  const zahl = (i: number) => String(i + 1);
  const kontenAlt: Content = { t: "konten", scale: scale(c.scene), accounts: c.accounts, stellen: three.map((o, i) => stelleFix(BILD[i], o.werte)) };
  const kontenNode: Content = { t: "konten", scale: scale(c.scene), accounts: c.accounts, stellen: three.map((o, i) => stelleFix(zahl(i), o.werte)), keyAs: [kontenAlt] } as Content;
  const tOf = (o: { werte: KontenWerte }) => o.werte.T ?? 0;
  const matchAlt: Content = {
    t: "match", left: [...BILD], right: right.map((o) => o.label),
    answer: three.map((o) => right.indexOf(o)),
    mistakes: three.flatMap((o, i) => right.filter((r) => r !== o).map((r) => ({
      left: i, right: right.indexOf(r),
      message: tOf(o) > tOf(r)
        ? (tOf(r) === 0 ? `${BILD[i]} zeigt schon thermische Energie, am Start ist noch keine.` : `In ${BILD[i]} ist die Säule T höher, als sie zu diesem Zeitpunkt schon sein kann.`)
        : `In ${BILD[i]} ist die Säule T kleiner, als sie zu diesem Zeitpunkt schon ist.`,
      tag: "Reihenfolge der Zeit", code: "konten-lesen.zeit",
    }))),
  };
  // Zeilen heißen wie die Plaketten („1“, „2“, „3“); der Fingerabdruck bleibt der der früheren Beschriftung
  const matchNode: Content = { ...matchAlt, left: three.map((_, i) => zahl(i)), right: right.map((o) => o.anzeige), keyAs: [matchAlt] } as Content;
  // Frage 2: Wie viel thermische Energie ist in einem der Bilder? (lieber eines, in dem T schon da ist; Zahlen nicht eingeblendet)
  const withT = [0, 1, 2].filter((i) => tOf(three[i]) > 0);
  const tTag = pick(rng, withT.length ? withT : [0, 1, 2]);
  const tValue = tOf(three[tTag]);
  const otherAnswers = c.accounts.filter((id) => id !== "T").flatMap((id) => {
    const v = three[tTag].werte[id] ?? 0;
    return Math.abs(v - tValue) > 1e-9 && v > 0 ? [{ value: v, message: `Das ist die Säule ${id} (${KONTEN[id].name}). Gesucht ist die Säule T.`, tag: "andere Säule", code: "konten-lesen.andere-saeule" }] : [];
  });
  const tGap: NumberGap = {
    gap: "number", answer: tValue, decimal: true, unit: "Kästchen",
    mistakes: [...otherAnswers, { value: 8, message: "Das ist die Summe aller Säulen. Gesucht ist nur die Säule T.", tag: "Summe statt T", code: "konten-lesen.summe-statt-t" }].filter((m) => Math.abs(m.value - tValue) > 1e-9),
  };
  const tNode: Content = { t: "konten", scale: scale(c.scene), accounts: c.accounts, numbers: false, stellen: [stelleFix(zahl(tTag), three[tTag].werte)], keyAs: [{ t: "konten", scale: scale(c.scene), accounts: c.accounts, numbers: false, stellen: [stelleFix(BILD[tTag], three[tTag].werte)] }] } as Content;
  const equalGap = selectOf(rng, ["gleich groß", "immer kleiner", "immer größer"], "gleich groß", {
    "immer kleiner": { message: "Zähle bei jedem Bild alle Säulen zusammen, auch die Säule T. Vergleiche die Summen.", tag: "Summe kleiner", code: "konten-lesen.summe-kleiner" },
    "immer größer": { message: "Energie kann nicht erzeugt werden. Woher käme mehr Energie?", tag: "Summe größer", code: "konten-lesen.summe-groesser" },
  });
  return {
    context: `konten-lesen: ${c.scene} ${c.mark} wie in echt ${three.map((o) => o.label.slice(0, 8)).join("|")}`,
    steps: [
      step(
        `${SZENE_ECHT[c.scene]} Ordne jedem Bild den passenden Zeitpunkt zu (auf halbe Kästchen gerundet).`,
        // Schritt 2 fragt die Zahl der Säule T: Im ersten Schritt stehen darum keine Zahlen an den Säulen (Kästchen zählen und vergleichen genügt zum Zuordnen)
        [scene({ scene: c.scene, friction: true, heatmap: true, focus: c.mark }), { ...kontenNode, numbers: false } as Content, matchNode],
        "Wie viel thermische Energie ist schon da? Sie wird von Mal zu Mal mehr.",
        [
          line("Thermische Energie lesen", `Am Start gibt es noch keine thermische Energie. Bei jedem Durchgang wird die Säule T größer, am Ende steckt alles in ihr. ${GENAU}`, [watch(c.scene, c.mark, { friction: true })]),
          line("Zuordnen", three.map((o, i) => `${BILD[i]}: ${o.anzeige}`).join("; ") + "."),
        ],
        three.map((o, i) => `${BILD[i]}: ${o.anzeige}`).join(" · "),
        { keyInstruction: `Die drei Bilder gehören zu ${wem(c.scene)} (wie in echt). ${RUND} Tippe ein Bild an und dann den Zeitpunkt, der dazu passt. Du kannst die Zeitpunkte auch ziehen.` },
      ),
      step(
        `Wie viel thermische Energie (T) steckt in ${BILD[tTag]}? Trage die Kästchen der Säule T ein.`,
        [tNode, text(`Thermische Energie in ${BILD[tTag]}: `, tGap)],
        "Zähle die Kästchen der Säule T von unten. Ein halbes Kästchen zählt als 0,5.",
        [line("Säule T lesen", `In ${BILD[tTag]} (${three[tTag].anzeige}) hat die Säule T ${komma(tValue)} Kästchen.`, [kontenNode])],
        `T = ${komma(tValue)} Kästchen.`,
        { keyInstruction: `Wie viel thermische Energie (T) steckt in ${BILD[tTag]}? Zähle die Kästchen der Säule T und trage die Zahl ein.` },
      ),
      step(
        "Zähle bei jedem Bild alle Säulen zusammen und ergänze den Satz.",
        [kontenNode, text("Die Summe aller Säulen ist bei allen drei Bildern ", equalGap, ".")],
        "Zähle bei Bild 1 alle Säulen zusammen. Mache dasselbe bei Bild 2 und 3.",
        [
          line("Summen vergleichen", `Bei jedem Bild ergibt sich dieselbe Summe: ${three.map((o, i) => `${BILD[i]}: ${komma(kontenSumme(o.werte))}`).join("; ")}. Die Energie wandert nur zwischen den Konten.`, [watch(c.scene, c.mark, { friction: true })]),
        ],
        "Die Summe bleibt gleich: Energie wird nur umgewandelt.",
        { keyInstruction: "Ergänze den Satz. Wähle das passende Wort aus der Liste. Zähle dazu bei jedem Bild alle Säulen zusammen." },
      ),
    ],
  };
}
export const kontenLesenBlock: BlockDef = { id: "konten-lesen", levels: [1, 2, 3], generate: (level, rng) => eKey(kontenLesen(level, rng)) };

// ===========================================================================
// 16. energieerhaltung

const ERHALT_1: { scene: SceneId; pairs: [string, string][] }[] = [
  { scene: "skatepark", pairs: [["A", "C"], ["A", "B"], ["B", "C"], ["C", "E"], ["B", "E"], ["C", "D"]] },
  { scene: "pendel", pairs: [["A", "C"], ["A", "B"], ["B", "C"], ["C", "E"], ["B", "E"], ["C", "D"]] },
  { scene: "flummi", pairs: [["1", "3"], ["1", "2"], ["3", "4"], ["4", "6"], ["2", "3"], ["5", "6"]] },
  { scene: "trampolin", pairs: [["1", "3"], ["1", "2"], ["3", "4"], ["4", "6"], ["2", "3"], ["5", "6"]] },
];

/** Begründung als Lückensatz: eine Auswahl mit gezielten Rückmeldungen je falscher Option */
const gapOf = (rng: Rng, right: string, wrong: Record<string, string>, code: string): SelectGap =>
  selectOf(rng, [right, ...Object.keys(wrong)], right, Object.fromEntries(Object.entries(wrong).map(([option, message]) => [option, { message, tag: "falsches Wort", code: `${code}.${right.toLowerCase().replace(/[^a-zäöüß]+/g, "-")}` }])));

/** Einleitung mit neuem Wortlaut; der Fingerabdruck bleibt der des früheren Textes */
const introAlt = (now: string, old: string): Content => ({ ...text(now), keyAs: [text(old)] } as Content);

function energieerhaltung(level: Level, rng: Rng) {
  burn(rng, "erhaltung");
  if (level === 1) {
    const c = pick(rng, ERHALT_1);
    // Leicht: nur Umwandlung zwischen den Konten, noch keine Reibung (thermische Energie kommt erst in Stufe 2). Der Wurf bleibt, damit die übrigen Aufgaben dieselben sind.
    rng();
    const pair: [string, string] = pick(rng, c.pairs);
    const opts: Options = {};
    const accounts: KontoId[] = (c.scene === "flummi" || c.scene === "trampolin") ? ["H", "B", "S"] : ["H", "B"];
    const w1 = halbe(at(c.scene, pair[0], opts), 8), w2 = halbe(at(c.scene, pair[1], opts), 8);
    const size = scale(c.scene);
    /** Σ-Säule nur, wo sie nicht die Antwort verrät (Schritt 1 fragt ja nach der Summe) */
    const kontenNode = (sum: boolean): Content => ({ t: "konten", scale: size, ...(sum ? { sum: true } : {}), accounts, stellen: [stelleFix(pair[0], w1, plain(markText(c.scene, pair[0]))), stelleFix(pair[1], w2, plain(markText(c.scene, pair[1])))] });
    const total = kontenSumme(w1);
    // welches Konto wird am meisten kleiner, welches am meisten größer (keine Gleichstände in den Paaren)
    const diffs = accounts.map((id) => ({ id, d: Math.round(((w2[id] ?? 0) - (w1[id] ?? 0)) * 10) / 10 }));
    const smallId = diffs.reduce((m, d) => (d.d < m.d ? d : m)).id;
    const bigId = diffs.reduce((m, d) => (d.d > m.d ? d : m)).id;
    const accountOptions = accounts.map((id) => KONTEN[id].name);
    /** Hinweise für die anderen Konten: gleich geblieben, andere Richtung oder nur weniger stark verändert */
    const accountHints = (target: KontoId, want: "kleiner" | "größer") => {
      const out: Record<string, { message: string } & { tag: string; code: string }> = {};
      for (const d of diffs) {
        if (d.id === target) continue;
        const name = KONTEN[d.id].name;
        if (d.d === 0) out[name] = { message: `Die ${name} bleibt gleich: Ihre Säule ist an beiden Stellen gleich hoch.`, tag: "Konto bleibt gleich", code: "erhaltung.gleich" };
        else if ((d.d > 0) !== (want === "größer")) out[name] = { message: want === "kleiner" ? "Prüfe noch einmal, welches Konto abnimmt." : "Prüfe noch einmal, welches Konto zunimmt.", tag: "vertauscht", code: "erhaltung.vertauscht" };
        else out[name] = { message: `Die ${name} wird auch ${want}, aber weniger stark. Gesucht ist die Säule mit der größten Änderung.`, tag: "kleine Änderung", code: "erhaltung.kleine-aenderung" };
      }
      return out;
    };
    const smallGap = selectOf(rng, accountOptions, KONTEN[smallId].name, accountHints(smallId, "kleiner"));
    const bigGap = selectOf(rng, accountOptions, KONTEN[bigId].name, accountHints(bigId, "größer"));
    const sumGap: NumberGap = {
      gap: "number", answer: total, unit: "Kästchen",
      mistakes: [],
    };
    // Vergleichswort samt „als/wie“ in der Auswahl: „Die Summe … ist an Stelle B genauso groß wie an Stelle A.“
    const gleich = selectOf(rng, ["genauso groß wie", "kleiner als", "größer als"], "genauso groß wie", {
      "kleiner als": { message: "Zähle an beiden Stellen alle Säulen zusammen und vergleiche die Summen.", tag: "Summe kleiner", code: "erhaltung.summe-kleiner" },
      "größer als": { message: "Energie kann nicht erzeugt werden. Woher käme mehr Energie?", tag: "Summe größer", code: "erhaltung.summe-groesser" },
    });
    return {
      context: `erhaltung: ${c.scene} ${pair.join("-")}`,
      intro: [text(`${Wer(c.scene)} wandert von Stelle ${pair[0]} zu Stelle ${pair[1]}.`)],
      steps: [
        step(
          `Wie groß ist die Summe aller Säulen an Stelle ${pair[1]}? Zähle alle Säulen zusammen und trage die Zahl ein.`,
          [scene({ scene: c.scene, showKonten: true, focus: pair[0] }), kontenNode(false), text(`Summe an Stelle ${pair[1]}: `, sumGap)],
          "Zähle die Kästchen aller Säulen an dieser Stelle zusammen.",
          [
            line("Säulen addieren", `Stelle ${pair[1]}: ${valuesText(w2, accounts)}.`, undefined, [`${accounts.map((id) => komma(w2[id] ?? 0)).join(" + ")} = ${komma(total)}`]),
            line("Zum Anschauen", `Spiele die Szene ab und halte an Stelle ${pair[1]} an. Dort zeigen die Säulen: ${valuesText(w2, accounts)}.`, [watch(c.scene, pair[1], opts)]),
          ],
          `${accounts.map((id) => komma(w2[id] ?? 0)).join(" + ")} = ${komma(total)} Kästchen.`,
          { keyInstruction: `Wie groß ist die Summe aller Säulen an Stelle ${pair[1]}?` },
        ),
        step(
          `Was ändert sich von Stelle ${pair[0]} zu Stelle ${pair[1]}? Ergänze den Satz. Wähle die Wörter aus der Liste.`,
          [kontenNode(true), { ...text("Das Konto, das am stärksten abnimmt: ", smallGap, "."), keyAs: [text("Das Konto, das am meisten kleiner wird: ", smallGap, ". Das Konto, das am meisten größer wird: ", bigGap, ".")] } as Content, keyless(text("Das Konto, das am stärksten zunimmt: ", bigGap, "."))],
          "Vergleiche die Säulen der beiden Stellen. Welche Säule hat sich am stärksten verändert?",
          [
            line("Nimmt ab", `${cap(KONTEN[smallId].name)}: von ${komma(w1[smallId] ?? 0)} auf ${komma(w2[smallId] ?? 0)} Kästchen.`),
            line("Nimmt zu", `${cap(KONTEN[bigId].name)}: von ${komma(w1[bigId] ?? 0)} auf ${komma(w2[bigId] ?? 0)} Kästchen.`, [watch(c.scene, pair[1], opts)]),
          ],
          `${cap(KONTEN[smallId].name)} nimmt am stärksten ab, ${KONTEN[bigId].name} am stärksten zu.`,
          { keyInstruction: `Was ändert sich von Stelle ${pair[0]} zu Stelle ${pair[1]}? Ergänze.` },
        ),
        step(
          "Ergänze den Satz.",
          // keyAs: die frühere Fassung („… bleibt dabei gleich.“) bleibt der Fingerabdruck
          [{ ...text(`Die Summe aller Konten ist an Stelle ${pair[1]} `, gleich, ` an Stelle ${pair[0]}.`), keyAs: [text("Die Summe aller Konten bleibt dabei ", { ...gleich, options: gleich.options.map((o) => (o === "genauso groß wie" ? "gleich" : o.replace(/ als$/, ""))) }, ".")] } as Content],
          "Vergleiche die beiden Summen.",
          [line("Umwandeln", "Energie wird nur von einem Konto in ein anderes umgewandelt. Die Summe bleibt gleich.", [watch(c.scene, pair[1], opts)])],
          "Die Summe bleibt gleich.",
        ),
      ],
    };
  }
  if (level === 2) {
    const variant = pick(rng, ["batterie", "ohne-batterie", "flummi", "flummi", "flummi", "sprinter"] as const);
    if (variant === "batterie") {
      const wa = at("kugelbahn", "A"), wd = halbe(at("kugelbahn", "D"), 15, "B");
      const acc: KontoId[] = ["H", "B", "C"];
      const kontenMit = (sum: boolean): Content => ({ t: "konten", scale: 15, ...(sum ? { sum: true } : {}), accounts: acc, stellen: [stelleFix("A", wa, "oben im Loch"), stelleFix("D", wd, "höchster Punkt im Flug")] });
      const kontenNode = kontenMit(true);
      const askMark = pick(rng, ["A", "D"]);
      const wAsk = askMark === "A" ? wa : wd;
      const sumD = kontenSumme(wAsk);
      const sumGap: NumberGap = { gap: "number", answer: sumD, unit: "Kästchen", mistakes: [{ value: kontenSumme({ H: wAsk.H, B: wAsk.B }), message: "Die Batterie hat auch eine Säule: chemische Energie (C). Rechne sie mit.", tag: "Konto C vergessen", code: "erhaltung.c-vergessen" }] };
      const reason = choice(rng, [
        { text: "Aus der Batterie: Die chemische Energie wird in elektrische Energie umgewandelt und dann in Bewegungsenergie.", ok: true },
        { text: "Aus der Batterie: Die elektrische Energie wird in chemische Energie umgewandelt.", message: "Die Richtung stimmt nicht: Die Säule C wird kleiner, also gibt die Batterie chemische Energie ab.", detail: { tag: "falsche Richtung", code: "erhaltung.richtung" } },
        { text: "Die Energie wurde erzeugt, weil die Murmel schneller wurde.", message: "Energie kann weder erzeugt noch vernichtet werden. Schau auf die Säule C.", detail: { tag: "erzeugt", why: "Die Säule C wird kleiner, während H und B zusammen größer werden. Die Summe bleibt gleich.", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "erhaltung.erzeugt" } },
        { text: "Die Energie kommt aus der Luft.", message: "Die Säulen zeigen: In der Säule C steckt am Anfang viel Energie.", detail: { tag: "aus der Luft" } },
        { text: "Die Murmel hat von Anfang an zu viel Energie.", message: "Die Summe aller Säulen ist bei A und bei D gleich. Vergleiche sie.", detail: { tag: "zu viel Energie" } },
      ]);
      return {
        context: `erhaltung: Murmelbahn ${askMark}`,
        intro: [text(`Bei der Murmelbahn fliegt die Murmel bei D höher als der Start bei A. Im Sockel steckt eine Batterie. ${RUND}`)],
        steps: [
          step(
            `Wie groß ist die Summe aller Säulen an Stelle ${askMark}? Zähle alle Säulen zusammen und trage die Zahl ein.`,
            [scene({ scene: "kugelbahn", focus: askMark, inside: true }), kontenMit(false), text(`Summe an Stelle ${askMark}: `, sumGap)],
            "Auch die Batterie hat eine Säule. Zähle alle Säulen zusammen.",
            [
              line("Alle Konten addieren", `Stelle ${askMark}: ${valuesText(wAsk, acc)}.`, undefined, [`${komma(wAsk.H ?? 0)} + ${komma(wAsk.B ?? 0)} + ${komma(wAsk.C ?? 0)} = ${komma(sumD)}`]),
              line("Vergleichen", `An Stelle A und an Stelle D ist die Summe gleich: ${komma(kontenSumme(wa))} Kästchen.`, [kontenNode]),
            ],
            `${komma(wAsk.H ?? 0)} + ${komma(wAsk.B ?? 0)} + ${komma(wAsk.C ?? 0)} = ${komma(sumD)} Kästchen.`,
          ),
          step(
            "Woher kommt die zusätzliche Energie, mit der die Murmel bei D höher ist als bei A? Wähle die richtige Erklärung.",
            [scene({ scene: "kugelbahn", focus: "A", showKonten: true, inside: true }), reason],
            "Welche Säule wird kleiner, wenn die Murmel höher kommt?",
            [
              line("Konten vergleichen", `Die Säule C (chemische Energie der Batterie) ist bei D um ${komma((wa.C ?? 0) - (wd.C ?? 0))} Kästchen kleiner als bei A. H und B sind zusammen größer geworden.`, [kontenNode]),
              line("Umwandeln", "Der Elektromagnet gibt der Murmel einen Schubs. Dafür wird chemische Energie der Batterie in elektrische Energie umgewandelt und diese in Bewegungsenergie. Es kommt keine neue Energie dazu.", [watch("kugelbahn", "A")]),
            ],
            "Die Energie stammt aus der Batterie: chemische Energie wird in elektrische Energie und dann in Bewegungsenergie umgewandelt.",
          ),
        ],
      };
    }
    if (variant === "ohne-batterie") {
      // Wie in echt (Reibung als T); gezeichnet und gelesen nur halbe Kästchen, die Summe bleibt 6
      const wa = at("kugelbahn", "A", { battery: false, friction: true }), wd = halbe(at("kugelbahn", "D", { battery: false, friction: true }), 6, "T");
      const acc: KontoId[] = ["H", "B", "T"];
      const form = pick(rng, ["vergleich", "thermisch"] as const);
      const kontenNode: Content = { t: "konten", scale: 15, sum: true, accounts: acc, stellen: [stelleFix("A", wa, "oben im Loch"), stelleFix("D", wd, "höchster Punkt im Flug")] };
      const sel = selectOf(rng, ["nicht so hoch wie", "höher als", "genauso hoch wie"], "nicht so hoch wie", {
        "höher als": { message: "Ohne Batterie gibt es keine zusätzliche Energie. Die Summe von A bleibt gleich.", tag: "höher", code: "erhaltung.hoeher" },
        "genauso hoch wie": { message: `Bei D ist H nur ${komma(wd.H ?? 0)}, bei A ist H = ${komma(wa.H ?? 0)}. Vergleiche die Säulen H.`, tag: "gleich hoch", code: "erhaltung.gleich-hoch" },
      });
      const tGap: NumberGap = {
        gap: "number", answer: wd.T ?? 0, decimal: true, unit: "Kästchen",
        mistakes: [
          { value: kontenSumme(wa), message: "Das ist die Summe aller Säulen. Gesucht ist, was bis dahin noch fehlt.", tag: "Summe statt Rest", code: "erhaltung.rest-summe" },
          { value: wd.H ?? 0, message: "Das ist die Höhenenergie H. Gesucht ist die Säule T.", tag: "andere Säule", code: "erhaltung.rest-hoehe" },
        ].filter((m) => Math.abs(m.value - (wd.T ?? 0)) > 1e-9),
      };
      const kontenOhneT: Content = { t: "konten", scale: 15, accounts: ["H", "B"], stellen: [stelleFix("A", wa, "oben im Loch"), stelleFix("D", { H: wd.H, B: wd.B }, "höchster Punkt im Flug")] };
      const reason = choice(rng, [
        { text: "Ohne Batterie kommt keine neue Energie dazu. Die Murmel hat nie mehr Energie als am Start.", ok: true },
        { text: "Die Murmel erzeugt unterwegs neue Energie.", message: "Energie kann nicht erzeugt werden.", detail: { tag: "erzeugt", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "erhaltung.erzeugt" } },
        { text: "Die Murmel kommt immer höher, je öfter sie rollt.", message: "Das wäre ein Perpetuum mobile. Das gibt es nicht.", detail: { tag: "Perpetuum mobile" } },
        { text: "Der Elektromagnet schiebt die Murmel auch ohne Batterie an.", message: "Der Magnet braucht die Batterie. Sie liefert ihm die Energie.", detail: { tag: "Magnet ohne Batterie", code: "erhaltung.magnet" } },
      ]);
      const first = form === "vergleich"
        ? step(
          "Ergänze den Satz. Wähle die passenden Wörter aus der Liste.",
          [scene({ scene: "kugelbahn", battery: false, friction: true, focus: "A", stops: true }), kontenNode, text("Ohne Batterie kommt die Murmel bei D ", sel, " bei A.")],
          "Vergleiche H bei A mit H bei D.",
          [
            line("Höhe vergleichen", `Bei A ist H = ${komma(wa.H ?? 0)}. Bei D ist H nur ${komma(wd.H ?? 0)}: Ein kleiner Teil ist thermische Energie geworden (T = ${komma(wd.T ?? 0)}).`, [kontenNode]),
            line("Summe", `Die Summe ist an beiden Stellen ${komma(kontenSumme(wa))} Kästchen.`, [watch("kugelbahn", "A", { battery: false, friction: true })]),
          ],
          "Ohne Batterie kommt die Murmel nicht so hoch wie bei A.",
        )
        : step(
          `Wie viel thermische Energie (T) hat die Murmel bei D? Die Summe aller Säulen ist ${komma(kontenSumme(wa))} Kästchen. Trage die Zahl ein.`,
          [scene({ scene: "kugelbahn", battery: false, friction: true, focus: "D", stops: true }), kontenOhneT, text("Thermische Energie bei D (T): ", tGap)],
          "Die Summe bleibt gleich. Wie viel steckt schon in H und B?",
          [
            line("Gezeigte Säulen", `Bei D steckt in H ${komma(wd.H ?? 0)} und in B ${komma(wd.B ?? 0)}.`, undefined, [`${komma(wd.H ?? 0)} + ${komma(wd.B ?? 0)} = ${komma((wd.H ?? 0) + (wd.B ?? 0))}`]),
            line("Der Rest ist T", "Was bis zur Summe fehlt, ist thermische Energie in der Umgebung.", [kontenNode], [`${komma(kontenSumme(wa))} − ${komma((wd.H ?? 0) + (wd.B ?? 0))} = ${komma(wd.T ?? 0)}`]),
          ],
          `${komma(kontenSumme(wa))} − ${komma((wd.H ?? 0) + (wd.B ?? 0))} = ${komma(wd.T ?? 0)} Kästchen.`,
        );
      return {
        context: `erhaltung: Murmelbahn ohne Batterie ${form}`,
        intro: [introAlt(`Ein Kind nimmt die Batterie aus dem Sockel der Murmelbahn, die Murmel startet wieder bei A. Wie in echt wird dabei ein wenig Bewegungsenergie zu thermischer Energie. ${RUND}`, `Ein Kind nimmt die Batterie aus dem Sockel der Murmelbahn. Die Murmel startet wieder bei A. Wie in echt wird dabei ein wenig Bewegungsenergie zu thermischer Energie. ${RUND}`)],
        steps: [
          first,
          step(
            "Wähle die richtige Erklärung.",
            [reason],
            "Woher könnte zusätzliche Energie kommen?",
            [line("Energieerhaltung", "Ohne Batterie wird nichts nachgeliefert. Energie kann weder erzeugt noch vernichtet werden, also kann die Murmel nicht höher kommen.", [watch("kugelbahn", "A", { battery: false, friction: true })])],
            "Ohne Batterie kommt keine neue Energie dazu. Die Murmel hat nie mehr Energie als am Start.",
          ),
        ],
      };
    }
    if (variant === "sprinter") {
      // Aufgabe 5 des Arbeitsblatts: Warum muss der Wagen höher starten als der höchste Punkt des Loopings?
      const h = pick(rng, [6, 7, 8]);
      const wa = at("achterbahn", "A", { startHeight: h }), wc = at("achterbahn", "C", { startHeight: h });
      const bGap: NumberGap = {
        gap: "number", answer: wc.B ?? 0, unit: "Kästchen",
        mistakes: [
          { value: h, message: "Das ist die Summe aller Säulen. Oben im Looping steckt schon ein Teil in der Höhe.", tag: "Summe statt Rest", code: "erhaltung.start" },
          { value: 0, message: "Oben im Looping bewegt sich der Wagen noch. Er hat nicht nur Höhenenergie.", tag: "Bewegung vergessen", code: "erhaltung.bewegung-oben" },
        ],
      };
      const reason = choice(rng, [
        { text: "Oben im Looping hat der Wagen schon Höhenenergie. Es muss noch Bewegungsenergie übrig sein, sonst bleibt er nicht auf der Bahn.", ok: true },
        { text: "Je höher der Start, desto schwerer wird der Wagen.", message: "Die Höhe ändert nicht, wie schwer der Wagen ist. Es geht um die Energie.", detail: { tag: "schwerer", code: "erhaltung.schwerer" } },
        { text: "Der Wagen bekommt oben im Looping neue Energie von der Bahn.", message: "Die Bahn gibt keine Energie dazu. Energie kann nicht erzeugt werden.", detail: { tag: "erzeugt", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "erhaltung.erzeugt" } },
        { text: "Der Wagen darf oben im Looping keine Bewegungsenergie mehr haben.", message: "Ohne Bewegungsenergie bleibt der Wagen oben stehen und fällt heraus.", detail: { tag: "keine Bewegung oben", code: "erhaltung.bewegung-oben" } },
      ]);
      return {
        context: `erhaltung: Achterbahn Begründung ${h}`,
        intro: [text(`Der Wagen der Achterbahn startet ${h} Kästchen hoch. Der höchste Punkt des Loopings liegt 4 Kästchen hoch.`)],
        steps: [
          step(
            "Wie viele Kästchen Bewegungsenergie hat der Wagen oben im Looping? Trage die Zahl ein.",
            [scene({ scene: "achterbahn", startHeight: h, focus: "C" }), mitSumme({ t: "konten", scale: 8, sum: true, accounts: ["H", "B"], stellen: [stelleFix("", { H: wa.H }, "am Start"), stelleFix("", { H: wc.H }, "oben im Looping")] }, [h, h]), text("Bewegungsenergie oben im Looping: ", bGap)],
            `Die Summe bleibt ${h} Kästchen. Wie viel steckt oben schon in der Höhe?`,
            [
              line("Summe am Start", `Am Start ist die ganze Energie Höhenenergie: ${h} Kästchen.`, [{ t: "konten", scale: 8, sum: true, accounts: ["H", "B"], stellen: [stelleFix("", wa, "am Start"), stelleFix("", wc, "oben im Looping")] }]),
              line("Oben im Looping", "Oben ist H = 4. Der Rest der Summe ist Bewegungsenergie.", undefined, [`${h} − 4 = ${komma(wc.B ?? 0)}`]),
            ],
            `${h} − 4 = ${komma(wc.B ?? 0)} Kästchen.`,
          ),
          step(
            "Warum muss der Wagen höher starten als der höchste Punkt des Loopings? Wähle die richtige Erklärung.",
            [scene({ scene: "achterbahn", startHeight: h, startAdjust: true, focus: "C" }), reason],
            "Was braucht der Wagen oben im Looping außer der Höhe?",
            [
              line("Oben im Looping", "Oben hat der Wagen schon Höhenenergie. Die ganze Energie kommt vom Start, denn es kommt keine neue dazu."),
              line("Etwas muss übrig sein", "Damit der Wagen oben nicht herausfällt, muss er sich noch bewegen. Also muss der Start höher sein als der höchste Punkt: Dann bleibt Energie für die Bewegung.", [watch("achterbahn", "C", { startHeight: h })]),
            ],
            "Oben muss noch Bewegungsenergie übrig sein. Darum muss der Start höher sein als der höchste Punkt.",
          ),
        ],
      };
    }
    // wie in echt: Bewegungsenergie (am tiefsten Punkt: Spannenergie) wird zu thermischer Energie
    const cases: { scene: SceneId; mark: string; from: "B" | "S" }[] = [
      { scene: "flummi", mark: "3", from: "B" }, { scene: "trampolin", mark: "3", from: "B" },
      { scene: "skatepark", mark: "C", from: "B" }, { scene: "pendel", mark: "C", from: "B" },
      { scene: "flummi", mark: "4", from: "S" }, { scene: "trampolin", mark: "4", from: "S" },
    ];
    const cs = pick(rng, cases);
    const sceneId = cs.scene, lowest = cs.mark, from = cs.from;
    const fromName = KONTEN[from].name;
    const w1 = halbe(at(sceneId, lowest, { friction: true, pass: 1 }), 8), w2 = halbe(at(sceneId, lowest, { friction: true, pass: 2 }), 8), w3 = halbe(at(sceneId, lowest, { friction: true, pass: 3 }), 8);
    const acc: KontoId[] = [from, "T"];
    const stellenAll = [stelleFix(BILD[0], w1, "erstes Mal"), stelleFix(BILD[1], w2, "zweites Mal"), stelleFix(BILD[2], w3, "drittes Mal")];
    const kontenNode = (sum: boolean): Content => ({ t: "konten", scale: 8, ...(sum ? { sum: true } : {}), accounts: acc, stellen: stellenAll });
    const whereGap = selectOf(rng, ["zu thermischer Energie in der Umgebung", "zu Höhenenergie", "ins Nichts"], "zu thermischer Energie in der Umgebung", {
      "zu Höhenenergie": { message: "Hoch geht es dabei nicht. Schau auf die Säule T: Dort wächst die thermische Energie.", tag: "Höhenenergie", code: "erhaltung.hoehe" },
      "ins Nichts": { message: "Energie verschwindet nicht. Schau auf die Säule T.", tag: "ins Nichts", why: "Energie kann weder erzeugt noch vernichtet werden.", code: "erhaltung.nichts" },
    });
    // Zeitpunkt, zu dem nach der Summe gefragt wird (1, 2 oder 3)
    const askIndex = pick(rng, [0, 1, 2]);
    const askW = [w1, w2, w3][askIndex];
    const askName = BILD[askIndex];
    const nGap: NumberGap = { gap: "number", answer: kontenSumme(askW), unit: "Kästchen", mistakes: [{ value: askW[from] ?? 0, message: `Das ist nur die Säule ${from}. Zähle die Säule T dazu.`, tag: "Konto T vergessen", code: "erhaltung.t-vergessen" }].filter((m) => Math.abs(m.value - kontenSumme(askW)) > 1e-9) };
    const mal = ["erstes", "zweites", "drittes"][askIndex];
    const jedes = sceneId === "flummi" || sceneId === "trampolin" ? "Aufprall" : "Durchgang";
    return {
      context: `erhaltung: ${sceneId} wie in echt${from === "S" ? " Spannenergie" : ""} ${lowest} ${askIndex}`,
      intro: [from === "S"
        ? introAlt(`${Wer(sceneId)} springt immer weniger hoch. Am tiefsten Punkt (Stelle 4) steckt die Energie als Spannenergie im ${sceneId === "flummi" ? "Flummi" : "Sprungtuch"}, und wie in echt wird davon jedes Mal ein wenig zu thermischer Energie. ${RUND}`,
          `${Wer(sceneId)} springt immer weniger hoch. Am tiefsten Punkt (Stelle 4) steckt die Energie als Spannenergie im ${sceneId === "flummi" ? "Flummi" : "Sprungtuch"}. Wie in echt wird dabei jedes Mal ein wenig davon zu thermischer Energie. ${RUND}`)
        : text(sceneId === "flummi" || sceneId === "trampolin"
          ? `${Wer(sceneId)} springt immer weniger hoch. Wie in echt wird bei jedem Aufprall ein wenig Bewegungsenergie zu thermischer Energie. ${RUND}`
          : `${Wer(sceneId)} kommt immer wieder ganz unten an Stelle C vorbei. Wie in echt wird dabei jedes Mal ein wenig Bewegungsenergie zu thermischer Energie. ${RUND}`)],
      steps: [
        step(
          "Ergänze den Satz. Wähle das passende Wort aus der Liste.",
          [scene({ scene: sceneId, friction: true, heatmap: true, showKonten: true, focus: lowest }), kontenNode(true), text(`Bei jedem ${jedes} wandert ein Teil der ${fromName} `, whereGap, ".")],
          `Welche Säule wird kleiner (${from}), welche größer (T)?`,
          [
            line("Säulen vergleichen", `${from} wird von ${komma(w1[from] ?? 0)} über ${komma(w2[from] ?? 0)} auf ${komma(w3[from] ?? 0)} kleiner, T wächst von ${komma(w1.T ?? 0)} über ${komma(w2.T ?? 0)} auf ${komma(w3.T ?? 0)}.`, [kontenNode(true)]),
            line("Wohin?", `Die Energie ist nicht verschwunden: Sie steckt als thermische Energie in der Umgebung (${WAERME[sceneId].all.replace(" und ", ", ")}).`, [watch(sceneId, lowest, { friction: true })]),
          ],
          `Die ${fromName} wird zu thermischer Energie in der Umgebung.`,
        ),
        step(
          `Wie groß ist die Summe der Säulen in ${askName} (${mal} Mal)? Zähle ${from} und T zusammen und trage die Zahl ein.`,
          [kontenNode(false), text(`Summe in ${askName}: `, nGap)],
          `Zähle ${from} und T in ${askName} zusammen.`,
          [line("Addieren", `${komma(askW[from] ?? 0)} + ${komma(askW.T ?? 0)} = ${komma(kontenSumme(askW))}.`, undefined, [`${komma(askW[from] ?? 0)} + ${komma(askW.T ?? 0)} = ${komma(kontenSumme(askW))}`]), line("Vergleichen", "Auch in den anderen beiden Bildern ist die Summe gleich.", [watch(sceneId, lowest, { friction: true })])],
          `${komma(askW[from] ?? 0)} + ${komma(askW.T ?? 0)} = ${komma(kontenSumme(askW))} Kästchen.`,
        ),
      ],
    };
  }
  // Stufe 3
  const variant = pick(rng, ["looping", "looping-nein", "reibung", "perpetuum", "runden"] as const);
  if (variant === "looping") {
    const h = pick(rng, [5, 5.5, 6, 6.5, 7, 7.5, 8]);
    const wa = at("achterbahn", "A", { startHeight: h }), wc = at("achterbahn", "C", { startHeight: h });
    const acc: KontoId[] = ["H", "B"];
    const kontenNode: Content = { t: "konten", scale: 8, sum: true, accounts: acc, stellen: [stelleFix("", wa, "am Start"), stelleFix("", wc, "oben im Looping")] };
    const bGap: NumberGap = {
      gap: "number", answer: wc.B ?? 0, decimal: true, unit: "Kästchen",
      mistakes: [{ value: h, message: "Das ist die Höhe des Starts. Oben im Looping ist der Wagen nur 4 Kästchen hoch.", tag: "Start statt Rest", code: "erhaltung.start" }],
    };
    // Begründung als Lückensatz: oben Höhenenergie, davon unabhängig muss Bewegungsenergie übrig sein, also höher starten
    const g1 = gapOf(rng, "Höhenenergie", { Spannenergie: "Spannenergie steckt in verformten Dingen. Der Wagen ist hoch, nicht verformt.", "chemische Energie": "Der Wagen hat keine Batterie. Er ist oben im Looping hoch." }, "erhaltung.begruendung");
    const g2 = gapOf(rng, "Bewegungsenergie", { Höhenenergie: "Die Höhe hat der Wagen oben schon. Es muss noch etwas für die Bewegung übrig sein.", Spannenergie: "Der Wagen muss sich noch bewegen. Dafür braucht er Bewegungsenergie." }, "erhaltung.begruendung");
    const g3 = selectOf(rng, ["höher", "genauso hoch", "niedriger"], "höher", {
      "genauso hoch": { message: "Wäre der Start genauso hoch, bliebe oben keine Bewegungsenergie übrig. Dann fällt der Wagen heraus.", tag: "gleich hoch reicht", why: "Oben im Looping muss der Wagen noch Bewegungsenergie haben, sonst bleibt er nicht auf der Bahn.", code: "erhaltung.start-gleich" },
      "niedriger": { message: "Mit weniger Höhe hat der Wagen oben gar keine Energie mehr für die Bewegung.", tag: "niedriger", code: "erhaltung.start-niedriger" },
    });
    return {
      context: `erhaltung: Achterbahn ${h}`,
      intro: [text(`Der Wagen der Achterbahn startet in ${komma(h)} Kästchen Höhe. Der höchste Punkt des Loopings liegt 4 Kästchen hoch.`)],
      steps: [
        step(
          "Wie viele Kästchen Bewegungsenergie hat der Wagen oben im Looping? Trage die Zahl ein.",
          [scene({ scene: "achterbahn", startHeight: h, focus: "C" }), mitSumme({ t: "konten", scale: 8, sum: true, accounts: acc, stellen: [stelleFix("", wa, "am Start"), stelleFix("", { H: wc.H }, "oben im Looping")] }, [undefined, h]), text("Bewegungsenergie oben im Looping: ", bGap)],
          `Die Summe bleibt ${komma(h)} Kästchen. Wie viel steckt oben schon in der Höhe?`,
          [
            line("Summe am Start", `Am Start ist die ganze Energie Höhenenergie: ${komma(h)} Kästchen.`, [kontenNode]),
            line("Oben im Looping", `Oben ist H = 4. Der Rest der Summe ist Bewegungsenergie.`, undefined, [`${komma(h)} − 4 = ${komma(wc.B ?? 0)}`]),
            line("Anschauen", "Spiele die Szene ab und halte oben im Looping an.", [watch("achterbahn", "C", { startHeight: h })]),
          ],
          `${komma(h)} − 4 = ${komma(wc.B ?? 0)} Kästchen.`,
        ),
        step(
          "Begründe: Warum muss der Wagen höher starten als der höchste Punkt des Loopings? Ergänze den Satz. Wähle die Wörter aus der Liste.",
          [text("Oben im Looping hat der Wagen schon ", g1, ". Damit er nicht herausfällt, muss dort noch ", g2, " übrig sein. Darum muss der Start ", g3, " sein als der höchste Punkt.")],
          "Muss oben im Looping noch Bewegungsenergie übrig sein?",
          [
            line("Oben noch Bewegung", "Oben im Looping muss der Wagen noch Bewegungsenergie haben, sonst fällt er heraus."),
            line("Also höher starten", "Die ganze Energie am Start ist Höhenenergie. Sie muss größer sein als die Höhenenergie oben im Looping, damit etwas für die Bewegung übrig bleibt.", [watch("achterbahn", "C", { startHeight: h })]),
          ],
          "Oben ist schon Höhenenergie da. Es muss noch Bewegungsenergie übrig sein. Darum muss der Start höher sein.",
        ),
      ],
    };
  }
  if (variant === "looping-nein") {
    const h = pick(rng, [3.5, 4]);
    const wa = at("achterbahn", "A", { startHeight: h });
    const reasons = choice(rng, [
      { text: "Nein, denn seine Energie reicht oben nicht für die Höhe und die Bewegung zugleich.", ok: true },
      { text: "Ja, denn er startet genauso hoch wie der höchste Punkt des Loopings.", message: "Wenn er genauso hoch startet, bleibt oben keine Energie für die Bewegung übrig.", detail: { tag: "gleich hoch reicht", why: "Oben im Looping muss der Wagen noch Bewegungsenergie haben, sonst bleibt er nicht auf der Bahn. Das geht nur, wenn er höher gestartet ist.", code: "erhaltung.start-gleich" } },
      { text: "Ja, denn Schwung bekommt er ganz von allein beim Herunterrollen.", message: "Schwung ist Bewegungsenergie. Sie stammt aus der Höhenenergie und kann nicht mehr sein.", detail: { tag: "Schwung von allein", code: "erhaltung.erzeugt" } },
      { text: "Ja, denn die Bahn gibt ihm unterwegs zusätzliche Energie dazu.", message: "Die Bahn gibt keine Energie dazu. Energie kann nicht erzeugt werden.", detail: { tag: "erzeugt", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "erhaltung.erzeugt" } },
    ]);
    // Fingerabdruck wie vorher: nur der Wortlaut der Antworten wurde angeglichen
    const reasonsAlt: Record<string, string> = {
      "Nein, denn seine Energie reicht oben nicht für die Höhe und die Bewegung zugleich.": `Nein: Oben bräuchte er 4 Kästchen Höhenenergie und zusätzlich Bewegungsenergie, aber er hat insgesamt nur ${komma(h)} Kästchen.`,
      "Ja, denn Schwung bekommt er ganz von allein beim Herunterrollen.": "Ja, denn Schwung bekommt er von allein beim Herunterrollen.",
      "Ja, denn die Bahn gibt ihm unterwegs zusätzliche Energie dazu.": "Ja, denn die Bahn gibt ihm zusätzliche Energie.",
    };
    const reasonsNode: Content = { ...reasons, keyAs: [{ ...reasons, options: reasons.options.map((o) => reasonsAlt[o] ?? o) }] } as Content;
    const minGap: NumberGap = {
      gap: "number", answer: 5, unit: "Kästchen",
      mistakes: [
        { value: 4, message: "Bei 4 Kästchen ist oben die ganze Energie schon Höhenenergie. Es bleibt nichts für die Bewegung.", tag: "gleich hoch reicht", code: "erhaltung.start-gleich" },
        { value: 8, message: "So hoch muss der Start nicht sein. Gesucht ist die kleinste ganze Starthöhe, bei der oben noch etwas übrig ist.", tag: "zu hoch", code: "erhaltung.start" },
      ],
    };
    return {
      context: `erhaltung: Achterbahn zu niedrig ${h}`,
      intro: [text(`Der Wagen startet nur ${komma(h)} Kästchen hoch. Der Looping ist 4 Kästchen hoch.`)],
      steps: [
        step(
          "Schafft der Wagen den Looping? Wähle die richtige Antwort.",
          [scene({ scene: "achterbahn", startHeight: h, startAdjust: true, focus: "A" }), { t: "konten", scale: 8, sum: true, accounts: ["H", "B"], stellen: [stelleFix("", wa, "am Start")] }, reasonsNode],
          "Wie viel Energie braucht der Wagen oben im Looping?",
          [
            line("Energie am Start", `Die Summe ist ${komma(h)} Kästchen. Sie bleibt immer gleich.`),
            line("Energie oben", "Oben ist die Höhenenergie schon 4 Kästchen. Zusätzlich muss etwas für die Bewegung übrig sein.", undefined, [h < 4 ? `${komma(h)} − 4 = −${komma(4 - h)}` : `${komma(h)} − 4 = 0`]),
          ],
          `Mit ${komma(h)} Kästchen Energie bleibt oben keine Bewegungsenergie übrig: Er schafft den Looping nicht.`,
        ),
        step(
          "Ab welcher Starthöhe schafft der Wagen den Looping? Trage die kleinste ganze Zahl ein.",
          [scene({ scene: "achterbahn", startHeight: h, startAdjust: true, focus: "C" }), text("Der Wagen schafft den Looping ab einer Starthöhe von ", minGap, ".")],
          "Oben sind 4 Kästchen schon Höhenenergie. Was braucht der Wagen dort außer der Höhe? Wie viel mindestens?",
          [
            line("Oben im Looping", "Oben ist H = 4. Es muss noch Bewegungsenergie übrig sein, mindestens 1 Kästchen."),
            line("Starthöhe", "Die Summe ist die Starthöhe. Sie muss mindestens 4 + 1 = 5 Kästchen sein.", [scene({ scene: "achterbahn", startHeight: 5, startAdjust: true, focus: "C" })], ["4 + 1 = 5"]),
          ],
          "Ab 5 Kästchen Starthöhe schafft der Wagen den Looping.",
        ),
      ],
    };
  }
  if (variant === "reibung") {
    const cases: { scene: SceneId; mark: string; pass: number; accounts: KontoId[] }[] = [
      { scene: "skatepark", mark: "C", pass: 1, accounts: ["H", "B", "T"] },
      { scene: "skatepark", mark: "C", pass: 2, accounts: ["H", "B", "T"] },
      { scene: "skatepark", mark: "C", pass: 3, accounts: ["H", "B", "T"] },
      { scene: "pendel", mark: "C", pass: 2, accounts: ["H", "B", "T"] },
      { scene: "pendel", mark: "C", pass: 3, accounts: ["H", "B", "T"] },
      { scene: "flummi", mark: "3", pass: 2, accounts: ["H", "B", "S", "T"] },
      { scene: "flummi", mark: "3", pass: 3, accounts: ["H", "B", "S", "T"] },
      { scene: "trampolin", mark: "3", pass: 3, accounts: ["H", "B", "S", "T"] },
      { scene: "trampolin", mark: "4", pass: 2, accounts: ["H", "B", "S", "T"] },
      { scene: "trampolin", mark: "4", pass: 3, accounts: ["H", "B", "S", "T"] },
      { scene: "federpendel", mark: "2", pass: 2, accounts: ["H", "B", "S", "T"] },
    ];
    const c = pick(rng, cases);
    const w = halbe(at(c.scene, c.mark, { friction: true, pass: c.pass }), 8);
    const shown = c.accounts.filter((id) => id !== "T");
    const known = shown.reduce((s, id) => s + (w[id] ?? 0), 0);
    const answerT = w.T ?? 0;
    // Fehlerfälle passend zur tatsächlichen Eingabe: Summe, nur eine Säule abgezogen, Summe der gezeigten Säulen
    const wrongValues: { value: number; message: string; tag: string; code: string }[] = [
      { value: 8, message: "Du hast 8 genommen. Das ist die Summe aller Säulen. Ziehe davon die gezeigten Säulen ab.", tag: "Summe statt Rest", code: "erhaltung.rest-summe" },
      ...(w.H ? [{ value: Math.round((8 - w.H) * 10) / 10, message: "Du hast nur die Höhenenergie abgezogen. Ziehe auch die anderen gezeigten Säulen ab.", tag: "nur Höhe abgezogen", code: "erhaltung.rest-hoehe" }] : []),
      ...(w.B ? [{ value: Math.round((8 - w.B) * 10) / 10, message: "Du hast nur die Bewegungsenergie abgezogen. Ziehe auch die anderen gezeigten Säulen ab.", tag: "nur Bewegung abgezogen", code: "erhaltung.rest-bewegung" }] : []),
      { value: Math.round(known * 10) / 10, message: "Das ist die Summe der gezeigten Säulen. Gesucht ist, was bis 8 noch fehlt.", tag: "gezeigte Säulen", code: "erhaltung.rest-gezeigt" },
    ];
    const seen = new Set<number>();
    const tMistakes = wrongValues.filter((m) => {
      if (Math.abs(m.value - answerT) < 1e-9 || seen.has(m.value)) return false;
      seen.add(m.value);
      return true;
    });
    const tGap: NumberGap = { gap: "number", answer: answerT, decimal: true, unit: "Kästchen", mistakes: tMistakes };
    const kontenNode: Content = { t: "konten", scale: scale(c.scene), accounts: shown, stellen: [stelleFix(c.mark, w, plain(markText(c.scene, c.mark)))] };
    const wo = `in der Umgebung (${WAERME[c.scene].all.replace(" und ", ", ")})`;
    const whereGap = selectOf(rng, [wo, WAERME[c.scene].only, "in der Höhe"], wo, {
      [WAERME[c.scene].only]: { message: WAERME[c.scene].rest, tag: "nur ein Ort", code: "erhaltung.nur-ein-ort" },
      "in der Höhe": { message: `Höhe gehört zur Höhenenergie. Warm werden ${WAERME[c.scene].all}.`, tag: "Höhe", code: "erhaltung.hoehe" },
    });
    return {
      context: `erhaltung: ${c.scene} ${c.mark} wie in echt ${c.pass}`,
      intro: [text(`${Wer(c.scene)} bewegt sich wie in echt. Zum ${ORDINAL[c.pass - 1]} Mal an Stelle ${c.mark} fehlt die Säule für die thermische Energie (T). Die Summe aller Säulen ist 8 Kästchen. ${RUND}`)],
      steps: [
        step(
          "Wie viele Kästchen thermische Energie sind es? Trage die Zahl ein.",
          [scene({ scene: c.scene, friction: true, heatmap: true, focus: c.mark }), kontenNode, text("Thermische Energie (T): ", tGap)],
          "Die Summe bleibt 8 Kästchen. Wie viel steckt schon in den gezeigten Säulen?",
          [
            line("Gezeigte Säulen", `Die Säulen ergeben zusammen ${komma(known)} Kästchen.`, undefined, [`${shown.map((id) => komma(w[id] ?? 0)).join(" + ")} = ${komma(known)}`]),
            line("Der Rest ist thermische Energie", "Die Summe aller Konten bleibt 8 Kästchen. Was nicht in den anderen Säulen steckt, ist thermische Energie.", [{ t: "konten", scale: scale(c.scene), sum: true, accounts: c.accounts, stellen: [stelleFix(c.mark, w, plain(markText(c.scene, c.mark)))] }], [`8 − ${komma(known)} = ${komma(answerT)}`]),
            line("Anschauen", `Spiele die Szene ab: T wächst bei jedem Durchgang. ${GENAU}`, [watch(c.scene, c.mark, { friction: true })]),
          ],
          `8 − ${komma(known)} = ${komma(answerT)} Kästchen.`,
        ),
        step(
          "Ergänze den Satz. Wähle die Wörter aus der Liste.",
          [text("Die thermische Energie steckt ", whereGap, ". Sie ist nicht verschwunden: Die Summe aller Konten bleibt ", selectOf(rng, ["gleich", "kleiner", "größer"], "gleich", { kleiner: { message: "Rechne die thermische Energie mit und vergleiche noch einmal.", tag: "Summe kleiner", code: "erhaltung.summe-kleiner" }, größer: { message: "Energie kann nicht erzeugt werden.", tag: "Summe größer", code: "erhaltung.summe-groesser" } }), ".")],
          "Wohin ist die Bewegungsenergie gewandert?",
          [line("Energieerhaltung", "Die Energie ist nicht verschwunden. Rechnet man das thermische Konto mit, bleibt die Summe aller Konten gleich.", [watch(c.scene, c.mark, { friction: true })])],
          "Die Energie steckt in der Umgebung, die Summe bleibt gleich.",
        ),
      ],
    };
  }
  if (variant === "perpetuum") {
    const sceneId: SceneId = pick(rng, ["kugelbahn", "skatepark", "pendel"] as SceneId[]);
        const reasons = choice(rng, [
      { text: "Es kommt keine neue Energie dazu. Energie kann nicht erzeugt werden.", ok: true, missing: "Du hast einen Grund übersehen. Überlege: Kommt unterwegs Energie dazu?", detail: { tag: "Grund übersehen", code: "erhaltung.grund-fehlt" } },
      { text: "Ein Teil der Bewegungsenergie wird immer zu thermischer Energie.", ok: true, missing: "Du hast einen Grund übersehen. Überlege: Was passiert mit der Bewegungsenergie?", detail: { tag: "Grund übersehen", code: "erhaltung.grund-fehlt" } },
      { text: "Weil jede Maschine irgendwann kaputtgeht.", message: "Auch die beste Maschine ohne Defekt kommt zum Stehen. Der Grund liegt in der Energie.", detail: { tag: "kaputt" } },
      { text: "Weil die Energie vernichtet wird.", message: "Energie kann nicht vernichtet werden. Sie steckt als thermische Energie in der Umgebung.", detail: { tag: "vernichtet", rule: "Energie kann weder erzeugt noch vernichtet werden.", code: "erhaltung.vernichtet" } },
      { text: "Weil die Maschine zu leicht ist.", message: "Das Gewicht ändert nichts am Grund: Es kommt keine neue Energie dazu.", detail: { tag: "zu leicht" } },
    ], true);
    const sceneNode = sceneId === "kugelbahn" ? scene({ scene: "kugelbahn", battery: false, friction: true }) : scene({ scene: sceneId, friction: true, heatmap: true });
    const sceneWatch = sceneId === "kugelbahn" ? scene({ scene: "kugelbahn", battery: false, friction: true, showKonten: true }) : scene({ scene: sceneId, friction: true, showKonten: true });
    // Begründung als Lückensatz (zweite Aufgabe: die Murmelbahn mit Batterie aus dem Versuch)
    const g1 = gapOf(rng, "nachgeliefert", { entzogen: "Wird Energie entzogen, bleibt die Murmel erst recht stehen.", vernichtet: "Energie kann nicht vernichtet werden. Gebraucht wird Energie, die dazukommt." }, "erhaltung.begruendung");
    const g2 = gapOf(rng, "Batterie", { Luft: "Die Luft wird wärmer, sie liefert keine Energie.", Murmel: "Die Murmel hat nur die Energie vom Start. Sie liefert nichts nach." }, "erhaltung.begruendung");
    const g3 = gapOf(rng, "thermischer Energie", { "elektrischer Energie": "Bahn, Murmel und Luft werden wärmer: Das ist thermische Energie.", "chemischer Energie": "Die Batterie speichert chemische Energie. Bahn und Luft werden dagegen wärmer." }, "erhaltung.begruendung");
    return {
      context: `erhaltung: Perpetuum mobile ${sceneId}`,
      intro: [text("Ein Perpetuum mobile ist eine Maschine, die, einmal angestoßen, für immer weiterläuft, ohne dass man ihr Energie zuführt.")],
      steps: [
      step(
        "Warum kann ein Perpetuum mobile nicht gelingen? Wähle alle richtigen Gründe aus.",
        [sceneNode, reasons],
        "Denk an die Energiekonten: Was passiert mit der Summe aus Höhen- und Bewegungsenergie?",
        [
          line("Nichts kommt dazu", "Energie kann weder erzeugt noch vernichtet werden. Eine Maschine ohne Energiezufuhr hat nur die Energie vom Anfang."),
          line("Etwas wird warm", `Wie in echt wird immer ein Teil der Bewegungsenergie zu thermischer Energie (in der Physik: durch Reibung): ${cap(wirdWarm(sceneId))}.`, [sceneWatch]),
          line("Bis zum Stillstand", "Darum wird die Summe aus Höhen- und Bewegungsenergie kleiner, bis die Maschine stehen bleibt."),
        ],
        "Es kommt keine Energie dazu, und ein Teil wird immer zu thermischer Energie in der Umgebung: Die Maschine bleibt stehen.",
        { keyInstruction: "Warum kann ein Perpetuum mobile nicht gelingen? Tippe die zwei richtigen Gründe an." },
      ),
      step(
        "Jetzt geht es um die Murmelbahn aus dem Versuch, mit der Batterie im Sockel. Wie kommt die Murmel auch nach mehreren Runden wieder hoch? Ergänze den Satz. Wähle die Wörter aus der Liste.",
        [scene({ scene: "kugelbahn", focus: "A", inside: true, friction: true }), text("Damit die Murmel auch nach mehreren Runden wieder hoch kommt, muss Energie ", g1, " werden. Im Versuch kommt sie, solange sie reicht, aus der ", g2, " im Sockel. Ein Teil der Bewegungsenergie wird trotzdem zu ", g3, " in der Umgebung.")],
        "Woher kommt die Energie, die bei der Murmelbahn im Versuch zusätzlich dazukommt?",
        [line("Batterie", "Die Murmelbahn aus dem Versuch läuft, solange die Batterie Energie liefert. Ist sie leer, bleibt die Murmel liegen.", [watch("kugelbahn", "A", { friction: true })])],
        "Es muss Energie nachgeliefert werden, so wie die Batterie es tut, solange sie Energie hat.",
      )],
    };
  }
  // runden: Murmelbahn, Batterie = 3 Runden
  const wa = at("kugelbahn", "A"), wd = halbe(at("kugelbahn", "D"), 15, "B");
  const perRound = Math.round(((wa.C ?? 0) - (wd.C ?? 0)) * 10) / 10;
  const rounds = Math.round((wa.C ?? 0) / perRound);
  const acc: KontoId[] = ["H", "B", "C"];
  const kontenNode: Content = { t: "konten", scale: 15, sum: true, accounts: acc, stellen: [stelleFix("A", wa, "oben im Loch, Murmel ruht"), stelleFix("D", wd, "höchster Punkt im Flug")] };
  const perGap: NumberGap = { gap: "number", answer: perRound, unit: "Kästchen", mistakes: [{ value: wa.C ?? 0, message: "Das ist die ganze Batterie. Gefragt ist, wie viel in einer Runde herauskommt.", tag: "ganze Batterie", code: "erhaltung.batterie" }] };
  const roundsGap: NumberGap = { gap: "number", answer: rounds, mistakes: [{ value: 1, message: "Eine Runde braucht nur einen Teil der Batterie. Wie oft passt dieser Teil in die ganze Batterie?", tag: "eine Runde", code: "erhaltung.runden" }] };
  return {
    context: "erhaltung: Murmelbahn Batterie",
    intro: [text("Bei der Murmelbahn gibt die Batterie bei jeder Runde der Murmel einen Schubs.")],
    steps: [
      step(
        "Wie viele Kästchen chemische Energie gibt die Batterie in einer Runde ab (von A bis D)? Trage die Zahl ein.",
        [scene({ scene: "kugelbahn", focus: "A", inside: true }), kontenNode, text("In einer Runde: ", perGap)],
        "Vergleiche die Säule C an Stelle A und an Stelle D.",
        [line("Säule C vergleichen", `Bei A hat C ${komma(wa.C ?? 0)} Kästchen, bei D nur noch ${komma(wd.C ?? 0)}.`, [kontenNode], [`${komma(wa.C ?? 0)} − ${komma(wd.C ?? 0)} = ${komma(perRound)}`]), line("Anschauen", "Spiele die Szene ab und sieh zu, wie die Säule C kleiner wird.", [watch("kugelbahn", "A")])],
        `${komma(wa.C ?? 0)} − ${komma(wd.C ?? 0)} = ${komma(perRound)} Kästchen.`,
      ),
      step(
        `Die Batterie hat am Anfang ${komma(wa.C ?? 0)} Kästchen chemische Energie. Wie viele Runden schafft die Murmel? Trage die Zahl ein.`,
        [kontenNode, text("Anzahl der Runden: ", roundsGap)],
        "Wie oft passt die Menge einer Runde in die ganze Batterie?",
        [line("Teilen", `Die ganze Batterie hat ${komma(wa.C ?? 0)} Kästchen, eine Runde braucht ${komma(perRound)}.`, [kontenNode], [`${komma(wa.C ?? 0)} : ${komma(perRound)} = ${rounds}`]), line("Danach", "Dann ist die Batterie leer. Ohne neue Energie bleibt die Murmel liegen.", [watch("kugelbahn", "A")])],
        `${komma(wa.C ?? 0)} : ${komma(perRound)} = ${rounds} Runden.`,
      ),
    ],
  };
}
export const energieerhaltungBlock: BlockDef = { id: "energieerhaltung", levels: [1, 2, 3], generate: energieerhaltung };

// ===========================================================================
// 17. wissenskasten – Lückentext, je Lücke 3 sinnvolle Wörter zur Auswahl
//
// Stufe 1: ein Kasten, 3 Lücken. Stufe 2: derselbe Kasten, 5–6 Lücken. Stufe 3: dieselben Begriffe angewendet auf ein anderes
// Beispiel (neu formulierter Text statt des auswendig gelernten Kastens). Immer nur ein Kasten je Aufgabe und je Lücke 3 Wörter,
// die zum Kasten gehören. Jede falsche Wahl ist wirklich falsch (keine zweite richtige Antwort) und hat einen Hinweis. Satzweise
// ein Schritt, jeder Satz mit eigenem Tipp. Wärmeorte und Namen richten sich nach der gezeigten Szene.

/** Lücke: das richtige Wort und falsche Wörter (mit Hinweis) */
interface Luecke { w: string; wrong: Record<string, string> }
type Token = string | Luecke;
const g = (word: string, wrong: Record<string, string>): Luecke => ({ w: word, wrong });
const isGap = (t: Token): t is Luecke => typeof t !== "string";

/** Texte, die in Sätzen der Kästen verbessert wurden (ohne Gedankenstrich): im Fingerabdruck zählt der frühere Wortlaut */
const ALTER_TEXT = new Map<string, string>([[" ab, meist als ", " ab – meist als "], [" zeichnen. Die Höhe zählen wir in ", " zeichnen. Die Höhe der Säule zählen wir in "], [", das andere Konto wird ", ", das Konto der Bewegungsenergie wird "]]);
/** Paare von Lücken, die einander verraten (kleiner/größer im selben Satz): entweder beide Lücke oder keine */
const PAAR = new Set(["kleiner", "größer"]);

/** Stelle je Szene, an der beim Reibungs-Kasten schon thermische Energie in der Säule T steckt (nicht am Start) */
const T_STELLE: Partial<Record<SceneId, string>> = { skatepark: "D", pendel: "D", flummi: "5", trampolin: "5", federpendel: "4", kugelbahn: "D" };
const ECHT_STELLE = (node: Content): Content => {
  if (node.t !== "bewegung" || !node.friction || !node.showKonten || node.focus !== undefined) return node;
  const focus = T_STELLE[node.scene];
  return focus ? ({ ...node, focus, keyAs: [] } as Content) : node;
};

/** Ein Satz des Kastens mit seinem Tipp (konkret, verrät das Wort nicht) */
interface Satz { tip: string; tokens: Token[] }
const sz = (tip: string, ...tokens: Token[]): Satz => ({ tip, tokens });

/** Hinweise, die in mehreren Kästen gebraucht werden */
const NICHT_GEZAEHLT = "Energie kann man in Kästchen zählen. Diese Lücke fragt aber nach dem, was Energie nicht kann.";
const NICHT_GESPEICHERT = "Energie kann gespeichert werden, zum Beispiel in einer Batterie. Diese Lücke fragt aber nach dem, was Energie nicht kann.";
const SUMME_GLEICH = { kleiner: "Zähle alle Konten vorher und alle Konten nachher zusammen. Vergleiche die Summen.", größer: "Energie kann nicht erzeugt werden. Woher käme mehr Energie?" };
const WARM = { kälter: "Stell dir vor, du reibst die Hände aneinander. Was spürst du?", schwerer: "Das Gewicht ändert sich dabei nicht. Denk an die Hände, die du aneinander reibst." };
const ENDE_UMGEBUNG = { Höhe: "Die Höhe gehört zur Höhenenergie. Die Energie steckt in dem, was warm geworden ist.", Batterie: "Eine Batterie ist hier nicht im Spiel. Die Energie steckt in dem, was warm geworden ist." };
const GESTRICHELT = { durchgezogene: "Normale Pfeile sind durchgezogen. Die Energie an die Umgebung hat einen anderen Pfeil.", doppelte: "Einen doppelten Pfeil gibt es in unseren Diagrammen nicht." };
const NACH_UNTEN = { oben: "Über dem Kästchen steht der Name des Geräts. Wohin geht der Pfeil zur Umgebung, wenn er den Hauptpfeil nicht kreuzen soll?", rechts: "Nach rechts geht der Hauptpfeil weiter. Der Pfeil zur Umgebung knickt ab." };
const ZUR_UMGEBUNG = { Batterie: "Eine Batterie ist ein Speicher. Wohin geht der Teil der Energie, den man nicht nutzen kann?", Quelle: "Die Quelle liefert die Energie am Anfang. Wohin geht der Teil, den man nicht nutzen kann?" };

interface Beispiel { id: string; sentences: Satz[]; visual: () => Content }

interface Kasten {
  id: string;
  title: string;
  /** Szenen, aus denen das Bild (und die Wörter dazu) kommen */
  scenes?: SceneId[];
  /** der Kasten wie im Unterricht */
  sentences: (scene: SceneId) => Satz[];
  visual: (scene: SceneId, rng: Rng) => Content;
  /** Stufe 3: dieselben Begriffe in einem Beispiel */
  examples: Beispiel[];
  /** Zusatzzeile im Lösungsweg (z. B. Fachwort) */
  note?: string;
}

const NACH_UNTEN_SATZ: Record<string, { verb: string; wer: string }> = {
  skatepark: { verb: "Fährt die Skaterin nach unten", wer: "Die Skaterin" },
  pendel: { verb: "Schwingt die Kugel nach unten", wer: "Die Kugel" },
};

const KAESTEN: Kasten[] = [
  {
    id: "energiekonten",
    title: "Energiekonten",
    scenes: ["skatepark", "pendel"],
    sentences: (sceneId) => [
      sz("Welches Konto hängt von der Höhe ab, welches vom Tempo?",
        "Ein Körper hat umso mehr ", g("Höhenenergie", { Bewegungsenergie: "Prüfe, welches Konto zur Höhe gehört.", Spannenergie: "Spannenergie steckt in einer verformten Feder, nicht in der Höhe." }),
        ", je ", g("höher", { tiefer: "Je tiefer ein Körper ist, desto weniger Höhenenergie hat er.", langsamer: "Höhenenergie hängt von der Höhe ab, nicht von der Geschwindigkeit." }),
        " er liegt, und umso mehr ", g("Bewegungsenergie", { Höhenenergie: "Prüfe, welches Konto zum Tempo gehört.", Spannenergie: "Spannenergie steckt in einer verformten Feder, nicht in einer Bewegung." }),
        ", je ", g("schneller", { langsamer: "Je langsamer, desto weniger Bewegungsenergie.", höher: "Bewegungsenergie hängt von der Geschwindigkeit ab, nicht von der Höhe." }), " er sich bewegt."),
      sz("Schau dir die Konten im Bild an: Wie sehen sie aus? Was zählst du, wenn du eine Säule abliest?",
        "Für jede Energieart gibt es ein eigenes Konto, das wir als ", g("Säule", { Linie: "Wie zeichnen wir ein Konto, damit man seine Höhe in Kästchen abzählen kann? Eine Linie eignet sich dafür nicht.", Kurve: "Wie zeichnen wir ein Konto, damit man seine Höhe in Kästchen abzählen kann? Eine Kurve eignet sich dafür nicht." }),
        " zeichnen. Die Höhe zählen wir in ", g("Kästchen", { Joule: "Was zählst du, wenn du eine Säule abliest? Eine solche Einheit kommt in diesem Kapitel nicht vor.", Meter: "Meter misst eine Länge. Was zählst du, wenn du die Höhe einer Säule abliest?" }), "."),
      sz("Was passiert mit der Höhe und mit dem Tempo, wenn es nach unten geht?",
        `${NACH_UNTEN_SATZ[sceneId]?.verb ?? "Fällt ein Körper nach unten"}, wird Höhenenergie in `, g("Bewegungsenergie", { Spannenergie: "Spannenergie steckt in etwas Verformtem. Hier wird nichts verformt.", "thermische Energie": "Beim Hinunterfahren wird der Körper vor allem schneller. Welche Energieart hängt vom Tempo ab?" }),
        " umgewandelt: Das Konto der Höhenenergie wird ", g("kleiner", { größer: "Es geht nach unten. Was passiert mit der Höhe und damit mit der Höhenenergie?", gleich: "Die Höhe ändert sich, also ändert sich auch dieses Konto." }),
        // „das andere Konto“ statt „das Konto der Bewegungsenergie“: Der Name stünde sonst gleich hinter der ersten Lücke und verriete sie
        ", das andere Konto wird ", g("größer", { kleiner: "Der Körper wird schneller. Was passiert mit dem Konto der Bewegungsenergie?", gleich: "Der Körper wird schneller, also ändert sich dieses Konto." }), "."),
    ],
    visual: (sceneId) => scene({ scene: sceneId, showKonten: true, focus: "A" }),
    examples: [
      {
        id: "Flummi",
        visual: () => scene({ scene: "flummi", showKonten: true, focus: "1" }),
        sentences: [
          sz("Wo liegt der Flummi, und bewegt er sich schon?",
            "Der Flummi liegt oben im Regal. Er hat viel ", g("Höhenenergie", { Bewegungsenergie: "Oben ruht der Flummi noch. Seine Bewegungsenergie ist dort 0.", Spannenergie: "Der Flummi ist oben noch nicht zusammengedrückt." }),
            " und noch keine ", g("Bewegungsenergie", { Höhenenergie: "Die Höhe hat der Flummi oben schon. Gesucht ist die Energie, die er dort nicht hat.", Spannenergie: "Spannenergie hat er erst, wenn er zusammengedrückt wird." }), "."),
          sz("Was passiert mit dem Tempo, wenn der Flummi fällt? Und mit der Höhe?",
            "Beim Fallen wird er ", g("schneller", { langsamer: "Beim Fallen nimmt die Geschwindigkeit zu.", höher: "Beim Fallen wird er nicht höher, sondern tiefer." }),
            ". Das Konto der Höhenenergie wird ", g("kleiner", { größer: "Der Flummi fällt. Was passiert mit seiner Höhe?", gleich: "Die Höhe ändert sich, also ändert sich auch dieses Konto." }),
            ", das Konto der Bewegungsenergie wird ", g("größer", { kleiner: "Der Flummi wird schneller. Was passiert mit diesem Konto?", gleich: "Der Flummi wird schneller, also ändert sich dieses Konto." }), "."),
          sz("Was passiert mit dem Flummi, wenn er unten auf den Boden trifft?",
            "Unten wird er zusammengedrückt. Dann steckt Energie in der Verformung: Das ist ", g("Spannenergie", { Höhenenergie: "Unten ist die Höhe 0. Die Energie steckt in der Verformung.", "chemische Energie": "Chemische Energie steckt zum Beispiel in einer Batterie, nicht in einem zusammengedrückten Ball." }), "."),
          sz("Was macht man mit allen Konten zusammen? Ändert sich das Ergebnis?",
            "Die Summe aller Konten bleibt dabei ", g("gleich", SUMME_GLEICH), "."),
        ],
      },
      {
        id: "Trampolin",
        visual: () => scene({ scene: "trampolin", showKonten: true, focus: "1" }),
        sentences: [
          sz("Wie hoch ist das Kind ganz oben, und wie schnell?",
            "Das Kind springt auf dem Trampolin. Ganz oben hat es viel ", g("Höhenenergie", { Bewegungsenergie: "Ganz oben bleibt das Kind kurz stehen. Seine Bewegungsenergie ist dort 0.", Spannenergie: "Das Sprungtuch ist oben noch nicht gedehnt." }),
            " und noch keine ", g("Bewegungsenergie", { Höhenenergie: "Die Höhe hat das Kind oben schon. Gesucht ist die Energie, die es dort nicht hat.", Spannenergie: "Spannenergie hat das Sprungtuch erst, wenn es gedehnt wird." }), "."),
          sz("Was passiert mit dem Tempo, wenn das Kind fällt?",
            "Beim Fallen wird das Kind ", g("schneller", { langsamer: "Beim Fallen nimmt die Geschwindigkeit zu.", höher: "Beim Fallen wird das Kind nicht höher, sondern tiefer." }),
            ": Die Höhenenergie wird ", g("kleiner", { größer: "Das Kind fällt. Was passiert mit seiner Höhe?", gleich: "Die Höhe ändert sich, also ändert sich auch die Höhenenergie." }),
            ", die Bewegungsenergie wird ", g("größer", { kleiner: "Das Kind wird schneller. Was passiert mit der Bewegungsenergie?", gleich: "Das Kind wird schneller, also ändert sich die Bewegungsenergie." }), "."),
          sz("Was passiert mit dem Sprungtuch, wenn das Kind ganz unten ist?",
            "Ganz unten ist das Sprungtuch gedehnt. Dann steckt Energie in der Verformung: Das ist ", g("Spannenergie", { Höhenenergie: "Ganz unten ist die Höhe 0. Die Energie steckt im gedehnten Sprungtuch.", "chemische Energie": "Chemische Energie steckt zum Beispiel in einer Batterie, nicht in einem gedehnten Sprungtuch." }), "."),
          sz("Was macht man mit allen Konten zusammen? Ändert sich das Ergebnis?",
            "Die Summe aller Konten bleibt dabei ", g("gleich", SUMME_GLEICH), "."),
        ],
      },
    ],
  },
  {
    id: "energieerhaltung",
    title: "Energieerhaltung",
    note: "„Wie in echt“ heißt in der Physik: Reibung.",
    scenes: ["skatepark", "pendel", "flummi", "trampolin"],
    sentences: (sceneId) => [
      sz("Was wird warm, wenn es wie in echt läuft?",
        "Durch ", g("Reibung", { Schwerkraft: "Die Schwerkraft zieht nach unten. Sie macht nichts warm.", Beschleunigung: "Beim Beschleunigen wird Höhenenergie zu Bewegungsenergie. Nichts wird warm." }),
        " wird wie in echt aus Bewegungsenergie ", g("thermische Energie", { Spannenergie: "Spannenergie steckt in etwas Verformtem. Hier wird es warm.", Höhenenergie: "Höhenenergie hängt von der Höhe ab. Hier wird es warm." }),
        "."),
      sz("Wo steckt die Energie, wenn etwas warm wird?",
        `${cap(WAERME[sceneId].all)} werden ein wenig `, g("wärmer", WARM), ". Die Energie ist dabei nicht verschwunden, sie steckt jetzt in der ", g("Umgebung", ENDE_UMGEBUNG), ` (${WAERME[sceneId].all.replace(" und ", ", ")}).`),
      sz("Was macht man mit allen Konten, auch mit dem für die thermische Energie?",
        "Rechnet man das Konto der thermischen Energie mit, bleibt die ", g("Summe", { Differenz: "Man zählt alle Konten zusammen. Wie heißt das Ergebnis, wenn man zusammenzählt?", Hälfte: "Man teilt hier nichts. Wie heißt das Ergebnis, wenn man alle Konten zusammenzählt?" }), " aller Konten immer gleich."),
      sz("Was kann Energie nicht? Und was kann sie von einer Art zur anderen?",
        "Energie kann weder ", g("erzeugt", { gespeichert: NICHT_GESPEICHERT, gezählt: NICHT_GEZAEHLT }), " noch ", g("vernichtet", { gespeichert: NICHT_GESPEICHERT, gezählt: NICHT_GEZAEHLT }),
        " werden. Sie kann nur von einer Energieart in eine andere ", g("umgewandelt", { gespeichert: "Beim Speichern bleibt die Energieart. Hier ändert sie sich.", erzeugt: "Erzeugt wird Energie nie. Wie nennt man es, wenn aus einer Energieart eine andere wird?" }), " werden."),
    ],
    visual: (sceneId) => scene({ scene: sceneId, friction: true, heatmap: true, showKonten: true }),
    examples: [
      {
        id: "Murmelbahn ohne Batterie",
        visual: () => scene({ scene: "kugelbahn", battery: false, friction: true, showKonten: true }),
        sentences: [
          sz("Was passiert mit der Murmel nach der ersten Fahrt, wenn keine Batterie Energie nachliefert?",
            "Eine Murmelbahn ohne Batterie: Nach der ersten Fahrt ", g("bleibt die Murmel liegen", { "kommt die Murmel wieder oben an": "Ohne Batterie kommt keine neue Energie dazu. Die Murmel schafft den Weg nach oben nicht noch einmal.", "fliegt die Murmel noch höher": "Ohne Batterie kommt keine neue Energie dazu. Höher als beim ersten Mal kommt die Murmel nie." }), "."),
          sz("Was wird bei der Bewegung warm?",
            "Der Grund: Bewegungsenergie wird zu ", g("thermischer Energie", { Höhenenergie: "Höhenenergie hängt von der Höhe ab. Hier wird die Bahn warm.", Spannenergie: "Spannenergie steckt in etwas Verformtem. Hier wird die Bahn warm." }),
            `. ${cap(WAERME.kugelbahn.all)} werden ein wenig `, g("wärmer", WARM), "."),
          sz("Wo steckt die Energie am Ende?",
            "Die Energie steckt jetzt in der ", g("Umgebung", ENDE_UMGEBUNG), ". Die ", g("Summe", { Differenz: "Man zählt alle Konten zusammen. Wie heißt das Ergebnis, wenn man zusammenzählt?", Hälfte: "Man teilt hier nichts. Wie heißt das Ergebnis, wenn man alle Konten zusammenzählt?" }), " aller Konten bleibt dabei gleich."),
          sz("Was braucht die Murmel, damit sie noch einmal oben ankommt? Woher kann das kommen?",
            "Damit die Murmel noch einmal oben ankommt, muss ", g("neue Energie", { "ein rauerer Boden": "Auf einem raueren Boden wird noch mehr Bewegungsenergie zu thermischer Energie.", "eine kältere Bahn": "Eine kältere Bahn bringt keine Energie. Es braucht eine Energiequelle." }),
            " dazukommen. Die Batterie liefert sie nach: Der Elektromagnet gibt der Murmel einen Schubs."),
        ],
      },
      {
        id: "Federpendel",
        visual: () => scene({ scene: "federpendel", friction: true, heatmap: true, showKonten: true }),
        sentences: [
          sz("Wie weit schwingt das Gewicht nach einer Weile?",
            "Ein Gewicht schwingt an einer Feder auf und ab. Es schwingt wie in echt ", g("immer weniger", { "immer mehr": "Kommt beim Schwingen Energie dazu? Denk an die Energieerhaltung.", "immer gleich": "Was passiert wie in echt bei jedem Schwung mit einem Teil der Bewegungsenergie?" }), " weit."),
          sz("Was wird bei jedem Schwung ein wenig warm?",
            "Ein Teil der Bewegungsenergie wird zu ", g("thermischer Energie", { Höhenenergie: "Höhenenergie hängt von der Höhe ab. Hier wird die Feder warm.", "chemischer Energie": "Chemische Energie steckt zum Beispiel in einer Batterie. Hier wird die Feder warm." }),
            `. ${cap(WAERME.federpendel.all)} werden ein wenig `, g("wärmer", WARM), "."),
          sz("Was ist mit der Bewegung, wenn alles zur Ruhe gekommen ist?",
            "Am Ende steht das Gewicht still. Seine ganze Energie steckt dann in der ", g("Umgebung", ENDE_UMGEBUNG), "."),
          sz("Was macht man mit allen Konten zusammen? Ändert sich das Ergebnis?",
            "Die Summe aller Konten bleibt dabei ", g("gleich", SUMME_GLEICH), "."),
        ],
      },
    ],
  },
  {
    id: "umgebung",
    title: "Energie an die Umgebung",
    sentences: () => [
      sz("Was wird warm, wenn ein Gerät läuft? Was kann man manchmal hören?",
        "Fast jeder Energiewandler gibt einen Teil der Energie an die ", g("Umgebung", ZUR_UMGEBUNG),
        " ab, meist als ", g("thermische Energie", { Höhenenergie: "Welche Energieart steckt in einem Gerät, das warm wird? Mit der Höhe hat das nichts zu tun.", Spannenergie: "Welche Energieart steckt in einem Gerät, das warm wird? Spannenergie steckt in etwas Verformtem." }),
        " (er wird warm), manchmal als ", g("Schall", { Höhenenergie: "Mit der Höhe hat das Hören nichts zu tun. Wie nennt man das, was man hört?", Spannenergie: "Spannenergie steckt in etwas Verformtem. Wie nennt man das, was man hört?" }), "."),
      sz("Was ist mit dieser Energie? Ist sie noch da? Kann man sie noch nutzen?",
        "Diese Energie ist ", g("nicht verschwunden", { verschwunden: "Energie kann nicht verschwinden. Sie steckt in der Umgebung.", "größer geworden": "Es wird keine Energie erzeugt. Sie wird nur abgegeben." }), ", kann aber nicht mehr genutzt werden."),
      sz("Wie sieht der Pfeil für die Energie an die Umgebung aus? In welche Richtung zeigt er?",
        "Im Diagramm zeichnen wir sie als ", g("gestrichelten", { durchgezogenen: GESTRICHELT.durchgezogene, doppelten: GESTRICHELT.doppelte }), " Pfeil, der nach ", g("unten", NACH_UNTEN), " abknickt."),
    ],
    visual: (_scene, rng) => {
      const g1 = pick(rng, [
        { n: "Glühlampe", to: "strahlung" as const, env: ["thermisch" as const] },
        { n: "Ventilator", to: "bewegung" as const, env: ["thermisch" as const, "schall" as const] },
        { n: "Lautsprecher", to: "schall" as const, env: ["thermisch" as const] },
      ]);
      return { t: "flow", animate: "always", chain: ["elektrisch", { name: g1.n, env: g1.env }, g1.to] };
    },
    examples: [
      {
        id: "Ventilator",
        visual: () => ({ t: "flow", animate: "always", chain: ["elektrisch", { name: "Ventilator", env: ["thermisch", "schall"] }, "bewegung"] }),
        sentences: [
          sz("Was merkt man am laufenden Motor?",
            "Ein Ventilator wandelt elektrische Energie in Bewegungsenergie um. Nebenbei wird der Motor ", g("warm", { kälter: "Was spürst du, wenn du die Hand an einen laufenden Motor legst?", schwer: "Das Gewicht ändert sich nicht. Was spürst du, wenn du die Hand an den Motor legst?" }), " und man hört ihn."),
          sz("Welche zwei Energiearten gehen nebenbei weg? Wohin?",
            "Die Energie, die dabei als ", g("thermische Energie", { Höhenenergie: "Der Motor wird warm. Welche Energieart ist das? Mit der Höhe hat sie nichts zu tun.", Spannenergie: "Der Motor wird warm. Welche Energieart ist das? Spannenergie steckt in etwas Verformtem." }),
            " und als ", g("Schall", { Höhenenergie: "Man hört den Motor. Wie nennt man das, was man hört? Mit der Höhe hat es nichts zu tun.", Spannenergie: "Man hört den Motor. Wie nennt man das, was man hört? Spannenergie steckt in etwas Verformtem." }),
            " abgegeben wird, geht an die ", g("Umgebung", ZUR_UMGEBUNG), "."),
          sz("Wie sieht der Pfeil an die Umgebung aus?",
            "Im Diagramm ist das der ", g("gestrichelte", { durchgezogene: GESTRICHELT.durchgezogene, doppelte: GESTRICHELT.doppelte }), " Pfeil. Die Energie ist dabei ", g("nicht verschwunden", { verschwunden: "Energie kann nicht verschwinden. Sie steckt in der Umgebung.", "größer geworden": "Es wird keine Energie erzeugt. Sie wird nur abgegeben." }), "."),
        ],
      },
      {
        id: "Lautsprecher",
        visual: () => ({ t: "flow", animate: "always", chain: ["elektrisch", { name: "Lautsprecher", env: ["thermisch"] }, "schall"] }),
        sentences: [
          sz("Was merkt man, wenn man die Hand an einen lauten Lautsprecher legt?",
            "Ein Lautsprecher wandelt elektrische Energie in Schallenergie um. Nebenbei wird er ein wenig ", g("warm", { kälter: "Was spürst du, wenn du die Hand an einen laufenden Lautsprecher legst?", schwer: "Das Gewicht ändert sich nicht. Was spürst du, wenn du die Hand an den Lautsprecher legst?" }), "."),
          sz("Welche Energieart will man beim Lautsprecher haben? Welche geht nebenbei weg?",
            "Die ", g("Schallenergie", { Höhenenergie: "Welche Energieart hört man als Musik? Mit der Höhe hat sie nichts zu tun.", Spannenergie: "Welche Energieart hört man als Musik? Spannenergie steckt in etwas Verformtem." }),
            " will man hören. Die ", g("thermische Energie", { Höhenenergie: "Der Lautsprecher wird warm. Welche Energieart ist das? Mit der Höhe hat sie nichts zu tun.", Spannenergie: "Der Lautsprecher wird warm. Welche Energieart ist das? Spannenergie steckt in etwas Verformtem." }),
            " geht an die ", g("Umgebung", ZUR_UMGEBUNG), "."),
          sz("Wie sieht der Pfeil an die Umgebung aus? Wohin zeigt er?",
            "Im Diagramm ist das der ", g("gestrichelte", { durchgezogene: GESTRICHELT.durchgezogene, doppelte: GESTRICHELT.doppelte }), " Pfeil, der nach ", g("unten", NACH_UNTEN), " abknickt."),
          sz("Ist die thermische Energie weg? Kann man sie noch nutzen?",
            "Die thermische Energie ist ", g("nicht verschwunden", { verschwunden: "Energie kann nicht verschwinden. Sie steckt in der Umgebung.", "größer geworden": "Es wird keine Energie erzeugt. Sie wird nur abgegeben." }), ", kann aber nicht mehr genutzt werden."),
        ],
      },
    ],
  },
];

const gapsOf = (sentences: Satz[]) => sentences.flatMap((s) => s.tokens.filter(isGap));

function wissenskasten(level: Level, rng: Rng) {
  burn(rng, "kasten");
  const k = pick(rng, KAESTEN);
  const sceneId = k.scenes ? pick(rng, k.scenes) : "skatepark";
  const example = level === 3 ? pick(rng, k.examples) : undefined;
  const sentences = example ? example.sentences : k.sentences(sceneId);
  const all = gapsOf(sentences);
  const nGaps = level === 1 ? 3 : level === 2 ? randInt(rng, 5, Math.min(6, all.length)) : Math.min(6, all.length);
  const gapIdx = new Set(sample(rng, all.map((_, i) => i), Math.min(nGaps, all.length)));
  // höchstens 3 Lücken je Schritt (ein Satz): weitere Lücken desselben Satzes werden zu Text
  let offset = 0;
  for (const sentence of sentences) {
    const mine = sentence.tokens.filter(isGap).map((_, j) => offset + j).filter((i) => gapIdx.has(i));
    for (const extra of mine.slice(3)) gapIdx.delete(extra);
    offset += sentence.tokens.filter(isGap).length;
  }
  // „wird kleiner … wird größer“: steht eines der beiden als Text da, verrät es das andere. Darum beide Lücke oder keine.
  offset = 0;
  for (const sentence of sentences) {
    const gaps = sentence.tokens.filter(isGap);
    const paar = gaps.map((t, j) => (PAAR.has(t.w) ? offset + j : -1)).filter((i) => i >= 0);
    const gewaehlt = paar.filter((i) => gapIdx.has(i));
    if (paar.length === 2 && gewaehlt.length === 1) {
      const imSatz = gaps.map((_, j) => offset + j).filter((i) => gapIdx.has(i)).length;
      if (imSatz < 3) paar.forEach((i) => gapIdx.add(i));
      else gapIdx.delete(gewaehlt[0]);
    }
    offset += gaps.length;
  }
  const visual0 = example ? example.visual() : k.visual(sceneId, rng);
  // Wo die thermische Energie schon da ist (T > 0), nicht an der Startstelle: Säulen und Text passen zusammen (Bewegungsszenen zählen nicht zum Fingerabdruck)
  const visual = ECHT_STELLE(visual0);
  // Stufe 3: Im Schritt stehen die Konten nicht im Bild (mit ihnen ließe sich der Lückentext zu leicht ablesen); der Lösungsweg zeigt sie. Der Fingerabdruck bleibt der mit Konten (keyAs).
  const stepScene: Content = example && visual.t === "bewegung" && visual.showKonten ? ({ ...visual, showKonten: false, keyAs: [visual] } as Content) : visual;
  // Kasten „Energie an die Umgebung“: Die Lücken fragen genau die Wörter, die im Flussbild an den gestrichelten Pfeilen stehen. Im Schritt zeigt das Bild
  // darum die Geräte ohne gestrichelte Pfeile; der Lösungsweg zeigt das vollständige Bild. Der Fingerabdruck bleibt der des vollständigen Bildes (keyAs).
  const stepVisual: Content = k.id === "umgebung" && visual.t === "flow"
    ? ({ ...visual, chain: visual.chain.map((link) => (isFlowBox(link) ? (({ env: _env, ...rest }) => rest)(link) : link)), keyAs: [visual] } as Content)
    : stepScene;
  // Satz für Satz: Sätze ohne gewählte Lücke werden dem nächsten Satz mit Lücke vorangestellt
  type Teil = { inline: Inline[]; keyInline: Inline[]; plain: string; done: string; tip: string };
  const parts: Teil[] = [];
  let pending: Inline[] = [];
  let pendingKey: Inline[] = [];
  let pendingPlain = "";
  let seen = -1;
  for (const sentence of sentences) {
    const inline: Inline[] = [];
    // wie der Satz vor der Textkorrektur (ohne Gedankenstrich) im Fingerabdruck stand
    const keyInline: Inline[] = [];
    let plainText = "", done = "", hasGap = false;
    for (const token of sentence.tokens) {
      if (typeof token === "string") { inline.push(token); keyInline.push(ALTER_TEXT.get(token) ?? token); plainText += token; done += token; continue; }
      seen++;
      if (!gapIdx.has(seen)) { inline.push(token.w); keyInline.push(token.w); plainText += token.w; done += token.w; continue; }
      hasGap = true;
      // je Lücke das richtige Wort und zwei falsche, die zum Kasten gehören
      const wrongs = sample(rng, Object.keys(token.wrong), 2);
      const keyOptions = shuffled(rng, [token.w, ...wrongs]);
      // angezeigt alphabetisch (keine Reihenfolge, die etwas verrät); der Fingerabdruck bleibt bei der früheren Reihenfolge
      const options = [...keyOptions].sort((a, b) => a.localeCompare(b, "de"));
      // Stichwort (und damit die Fehlerart) = die Verwechslung selbst: „Derselbe Fehler“ erscheint nur bei gleicher Verwechslung
      const gapOf = (list: string[]): Inline => ({ gap: "select", options: list, answer: list.indexOf(token.w),
        mistakes: list.flatMap((option, i) => (option !== token.w ? [{ option: i, message: token.wrong[option], tag: `${option} statt ${token.w}` }] : [])) });
      inline.push(gapOf(options)); keyInline.push(gapOf(keyOptions));
      plainText += token.w; done += `**${token.w}**`;
    }
    if (!hasGap) { pending = [...pending, ...inline, " "]; pendingKey = [...pendingKey, ...keyInline, " "]; pendingPlain += plainText + " "; continue; }
    parts.push({ inline: [...pending, ...inline], keyInline: [...pendingKey, ...keyInline], plain: pendingPlain + plainText, done: pendingPlain + done, tip: sentence.tip });
    pending = []; pendingKey = []; pendingPlain = "";
  }
  if (pending.length && parts.length) {
    const last = parts[parts.length - 1];
    last.inline = [...last.inline, " ", ...pending];
    last.keyInline = [...last.keyInline, " ", ...pendingKey];
    last.plain += " " + pendingPlain.trim(); last.done += " " + pendingPlain.trim();
  }
  const steps = parts.map((part, i) => {
    const instruction = i === 0
      ? (example ? "Ergänze die Erklärung zum Beispiel, Teil für Teil. Wähle für jede Lücke ein Wort aus der Liste." : `Ergänze den Wissenskasten „${k.title}“, Teil für Teil. Wähle für jede Lücke ein Wort aus der Liste.`)
      : "Ergänze den nächsten Teil. Wähle für jede Lücke ein Wort aus der Liste.";
    return step(
      instruction,
      [stepVisual, part.keyInline.some((item, k) => item !== part.inline[k]) ? { ...text(...part.inline), keyAs: [text(...part.keyInline)] } as Content : text(...part.inline)],
      part.tip,
      [
        line("Satz lesen", "Lies den ganzen Satz zu Ende, bevor du ein Wort wählst. Manche Wörter in der Liste passen nicht in den Satz."),
        ...(k.note && !example && i === 0 ? [line("Fachwort", k.note)] : []),
        line(example ? "Der fertige Satz" : "Der fertige Satz im Kasten", part.done, [visual]),
      ],
      part.plain.replace(/\*\*/g, ""),
    );
  });
  return { context: `wissenskasten: ${k.id}${example ? ` ${example.id}` : ""}${k.scenes && !example ? ` ${sceneId}` : ""}`, steps };
}
export const wissenskastenBlock: BlockDef = { id: "wissenskasten", levels: [1, 2, 3], generate: wissenskasten };


export const energie5Blocks: BlockDef[] = [kontenZeichnenBlock, kontenLesenBlock, energieerhaltungBlock, wissenskastenBlock];
