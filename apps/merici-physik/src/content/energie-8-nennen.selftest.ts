// Selbsttest „Nenne ein Gerät“ (blocks/energie-8-nennen.ts, physik/freitext.ts), von selftest.ts aufgerufen:
//  Stufen:      1 = ein Feld, 2 = zwei Felder (das zweite mit verschieden), 3 = Speicher oder andere Aufnahme; Katalog-Eintrag in Abschnitt 1.2 nach „Welcher Energiewandler passt?“
//  Listen:      Positiv- und Negativliste stimmen mit der Gerätetabelle überein, jede Frage hat mindestens zwei richtige Geräte
//  Rückfall:    vier verschiedene Karten, genau eine richtig (Eingabe der Karte ergibt Urteil „auswahl“), bei zwei Feldern verschiedene richtige Geräte
//  Prüfung:     Urteil „richtig/falsch/offen“ wird nur gelesen; offen ist kein Fehler; zweimal dasselbe Gerät ist falsch (auch Föhn = Haartrockner)
//  Auflösung:   Vorfilter und Liste auf dem Gerät (Hinweis ohne Versuch, Abweisliste, Unplausibel zweimal), Server-Antwort mit Fake
import { checkGap, checkStep, collectGaps, solutionInput, stepStatus, type AnyGap } from "./check";
import { blockDefs, books } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { GERAETE, findeGeraet, geraetVonKennung, pruefeFrage } from "./physik/geraete-wissen";
import { auswahlEingabe, auswahlKarten, listenUrteil, lokaleBeurteilung, schreibhilfe, TEXT_OFFEN } from "./physik/freitext";
import { FRAGEN_STUFE_1_2, FRAGEN_STUFE_3 } from "./blocks/energie-8-nennen";
import { FORBIDDEN } from "./blocks/energie-45-util";
import type { FreitextGap, GapInput, Task } from "./types";

type Fail = (where: string, message: string) => void;
type FreitextInput = Extract<GapInput, { kind: "freitext" }>;

const nodesOf = (task: Task): FreitextGap[] => task.steps.flatMap((s) => s.content.flatMap((c) => (c.t === "freitext" ? [c.draw] : [])));
const strings = (node: unknown, out: string[] = []): string[] => {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => strings(item, out));
  else if (node && typeof node === "object") Object.values(node).forEach((item) => strings(item, out));
  return out;
};

export function runGeraetNennenSelftest(fail: Fail, seeds = 40) {
  const w = "Nenne ein Gerät";
  const def = blockDefs.find((d) => d.id === "geraet-nennen");
  if (!def) { fail(w, "Übung fehlt"); return; }
  if (def.levels.length !== 3) fail(w, "nicht alle drei Stufen");
  // Katalog: Abschnitt 1.2, direkt nach „Welcher Energiewandler passt?“
  const section = books.flatMap((b) => b.chapters.flatMap((c) => c.sections)).find((s) => s.blocks.some((b) => b.id === "geraet-nennen"));
  if (!section) fail(w, "Übung steht in keinem Abschnitt des Katalogs");
  else {
    const ids = section.blocks.map((b) => b.id);
    if (section.number !== "1.2" || ids[ids.indexOf("welcher-wandler") + 1] !== "geraet-nennen") fail(w, `Katalog: nicht in Abschnitt 1.2 nach „Welcher Energiewandler passt?“ (${section.number})`);
  }

  // Taschenlampe = Gerät mit Batterie: „bekommt elektrische Energie, Ziel Strahlungsenergie“ ist richtig (die Lampe darin bekommt sie von der Batterie)
  if (!pruefeFrage({ art: "umwandlung", eingang: "elektrisch", ziel: "strahlung" }, "taschenlampe").richtig) fail(w, "Taschenlampe gilt bei „elektrische Energie → Strahlungsenergie“ nicht als richtig");
  if (pruefeFrage({ art: "speicher", energie: "chemisch" }, "taschenlampe").richtig) fail(w, "Taschenlampe gilt als Speicher");

  // Fragen: jede hat Geräte, die passen, und Geräte, die nicht passen
  for (const frage of [...FRAGEN_STUFE_1_2, ...FRAGEN_STUFE_3]) {
    const richtig = GERAETE.filter((g) => pruefeFrage(frage, g.id).richtig);
    // Stufe 2 verlangt zwei verschiedene Geräte; bei Stufe 3 genügt eins
    if (richtig.length < (FRAGEN_STUFE_1_2.includes(frage) ? 2 : 1)) fail(w, `Frage ${JSON.stringify(frage)}: weniger als zwei richtige Geräte (${richtig.length})`);
    if (GERAETE.length - richtig.length < 3) fail(w, `Frage ${JSON.stringify(frage)}: weniger als drei falsche Geräte`);
  }

  const seen = new Set<string>();
  for (const level of [1, 2, 3] as const) {
    for (let n = 1; n <= seeds; n++) {
      const where = `${w} Stufe ${level} Seed ${n}`;
      let task: Task;
      try { task = generateTask(def, level, createRng(level * 1000 + n)); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
      seen.add(task.key);
      const nodes = nodesOf(task);
      if (nodes.length !== (level === 2 ? 2 : 1)) { fail(where, `${nodes.length} Freitext-Felder statt ${level === 2 ? 2 : 1}`); continue; }
      if (level === 2 && nodes[1].verschieden !== 0) fail(where, "zweites Feld ohne verschieden: 0");
      if (level !== 2 && nodes.some((x) => x.verschieden !== undefined)) fail(where, "verschieden außerhalb von Stufe 2");
      if (level === 3) {
        // Stufe 3: Speicher oder andere Aufnahme als elektrische Energie
        const f = nodes[0].frage;
        if (f.art === "umwandlung" && f.eingang === "elektrisch" && f.ziel !== "hoehe") fail(where, "Stufe 3 wie Stufe 1 (elektrische Energie hinein)");
      } else if (nodes[0].frage.art !== "umwandlung" || nodes[0].frage.eingang !== "elektrisch") fail(where, "Stufe 1/2 ohne elektrische Energie als Eingang");
      for (const text of strings([task.intro, task.steps])) {
        const hit = FORBIDDEN.exec(text);
        if (hit) fail(where, `verbotenes Wort „${hit[0]}“`);
        if (/—|\s[–-]\s/.test(text)) fail(where, `Gedankenstrich in „${text.slice(0, 60)}“`);
      }
      // Listen und Rückfall
      const wahre = nodes.map((node) => {
        const richtigTabelle = GERAETE.filter((g) => pruefeFrage(node.frage, g.id).richtig).map((g) => g.id);
        if (JSON.stringify(richtigTabelle) !== JSON.stringify(node.liste.richtig)) fail(where, "Positivliste weicht von der Tabelle ab");
        if (node.liste.richtig.length + node.liste.falsch.length !== GERAETE.length) fail(where, "Listen zusammen nicht so lang wie die Tabelle");
        if (node.liste.richtig.some((k) => node.liste.falsch.includes(k))) fail(where, "Gerät in beiden Listen");
        const karten = auswahlKarten(node);
        if (karten.length !== 4 || new Set(karten.map((k) => k.kennung)).size !== 4) fail(where, "Rückfall: keine vier verschiedenen Karten");
        const passend = node.auswahl.filter((k) => node.liste.richtig.includes(k));
        if (passend.length !== 1) fail(where, `Rückfall: ${passend.length} passende Karten statt genau einer`);
        for (const k of node.auswahl) {
          const input = auswahlEingabe(node, k);
          if (input.ruling?.src !== "auswahl") fail(where, "Rückfall: Urteil ohne Quelle auswahl");
          const status = checkGap(node, input).status;
          if (status !== (node.liste.richtig.includes(k) ? "ok" : "error")) fail(where, `Rückfall: Karte ${k} falsch bewertet (${status})`);
        }
        return passend[0];
      });
      if (level === 2 && wahre[0] === wahre[1]) fail(where, "Rückfall: beide Felder haben dieselbe richtige Karte");
      // Musterlösung, auch mit zwei Feldern
      const step = task.steps[0];
      const gaps = collectGaps(step) as AnyGap[];
      if (stepStatus(checkStep(step, gaps.map(solutionInput))) !== "ok") fail(where, "Musterlösung nicht richtig");
      // über die Auswahl: je Feld die passende Karte
      const viaAuswahl = nodes.map((node, i) => auswahlEingabe(node, wahre[i]));
      if (stepStatus(checkStep(step, viaAuswahl)) !== "ok") fail(where, "Rückfall: passende Karten nicht richtig");
      // leeres Feld ist leer, nicht falsch
      if (stepStatus(checkStep(step, nodes.map(() => ({ kind: "freitext", text: "  " } as FreitextInput)))) !== "incomplete") fail(where, "leeres Feld nicht „leer“");
    }
  }
  if (seen.size < 100) fail(w, `nur ${seen.size} verschiedene Aufgaben in ${seeds * 3} Starts`);

  // ------------------------------------------------------- Prüfung mit festem Urteil
  const eins = generateTask(def, 1, createRng(1001));
  const node = nodesOf(eins)[0];
  const nenner = (text: string, ruling?: FreitextInput["ruling"]): FreitextInput => ({ kind: "freitext", text, ...(ruling ? { ruling } : {}) });
  const v = (input: FreitextInput) => checkGap(node, input);
  if (v(nenner("Föhn", { v: "richtig", src: "ki" })).status !== "ok") fail(w, "Urteil richtig wird nicht gelesen");
  if (v(nenner("Föhn", { v: "falsch", src: "ki", text: "Das passt nicht, weil es nur summt." })).status !== "error") fail(w, "Urteil falsch wird nicht gelesen");
  const fehler = v(nenner("x", { v: "falsch", src: "lehrkraft", text: "Das passt nicht, weil es nur summt." }));
  if (fehler.status !== "error" || (fehler as { message?: string }).message !== "Das passt nicht, weil es nur summt.") fail(w, "falsch: Rückmeldung des Urteils fehlt");
  const offen = v(nenner("Heizdeckchen", { v: "offen", src: "ki" }));
  if (offen.status !== "open" || (offen as { message?: string }).message !== TEXT_OFFEN) fail(w, "offen ist kein „open“ mit dem Satz für das Kind");
  if (stepStatus(checkStep(eins.steps[0], [nenner("Heizdeckchen", { v: "offen", src: "ki" })])) !== "open") fail(w, "offen: Schritt ist weder Fehler noch richtig");
  if (v(nenner("")).status !== "empty" || v(nenner("   ")).status !== "empty") fail(w, "leerer Text nicht „empty“");
  // ein gespeichertes Urteil gilt, auch wenn die feste Liste etwas anderes sagen würde
  if (v(nenner("Glühlampe", { v: "richtig", src: "lehrkraft" })).status !== "ok") fail(w, "Urteil der Lehrkraft hat keinen Vorrang vor der Liste");

  // ------------------------------------------------------- zweimal dasselbe Gerät
  const zwei = generateTask(def, 2, createRng(2001));
  const [a, b] = nodesOf(zwei);
  const richtigA = geraetVonKennung(a.liste.richtig[0])!;
  const dasselbe = (x: string, y: string) => checkStep(zwei.steps[0], [auswahlOderListe(a, x), auswahlOderListe(b, y)]);
  function auswahlOderListe(n: FreitextGap, text: string): FreitextInput { const r = listenUrteil(n, text); return nenner(text, r ?? { v: "offen", src: "ki" }); }
  if (stepStatus(dasselbe(richtigA.name, richtigA.name)) !== "error") fail(w, "zweimal dasselbe Gerät ist nicht falsch");
  const synonym = richtigA.varianten.find((s) => findeGeraet(s)?.kennung === richtigA.id);
  if (synonym && stepStatus(dasselbe(richtigA.name, synonym)) !== "error") fail(w, `„${richtigA.name}“ und „${synonym}“ gelten nicht als dasselbe Gerät`);
  const andere = geraetVonKennung(a.liste.richtig[1])!;
  if (stepStatus(dasselbe(richtigA.name, andere.name)) !== "ok") fail(w, "zwei verschiedene richtige Geräte nicht richtig");
  const verd = dasselbe(richtigA.name, richtigA.name)[1];
  if (verd.status !== "error" || !/dasselbe Gerät/.test((verd as { message?: string }).message ?? "")) fail(w, "Hinweis „dasselbe Gerät“ fehlt");

  // ------------------------------------------------------- Prüfung auf dem Gerät (Vorfilter, Liste)
  const lokal = (text: string, warned?: string) => lokaleBeurteilung(node, { text, warned });
  const l1 = lokal("foehn");
  if (l1.art !== "urteil" || l1.ruling.src !== "liste" || l1.ruling.kennung !== "foehn") fail(w, "Liste erkennt „foehn“ nicht");
  const l2 = lokal("Haartrockner");
  if (l2.art !== "urteil" || l2.ruling.kennung !== "foehn") fail(w, "Synonym „Haartrockner“ nicht erkannt");
  const l3 = lokal("Waserkocher");
  if (l3.art !== "urteil" || l3.ruling.kennung !== "wasserkocher") fail(w, "Tippfehler Abstand 1 nicht erkannt");
  const l4 = lokal("Hund");
  if (l4.art !== "urteil" || l4.ruling.v !== "falsch" || l4.ruling.text !== "Das ist kein Gerät.") fail(w, "Abweisliste („Hund“) greift nicht");
  // Lebensmittel sind Speicher für chemische Energie: bei der Gerätefrage falsch mit Begründung, bei der Speicherfrage richtig
  const l4b = lokal("Pizza");
  if (l4b.art !== "urteil" || l4b.ruling.v !== "falsch" || !/chemische Energie gespeichert/.test(l4b.ruling.text ?? "")) fail(w, "„Pizza“ gilt nicht als Speicher");
  const chemSpeicher = { frage: { art: "speicher", energie: "chemisch" }, liste: { richtig: [], falsch: [] } } as unknown as Pick<FreitextGap, "frage" | "liste">;
  const l4c = lokaleBeurteilung(chemSpeicher, { text: "Schokoriegel" });
  if (l4c.art !== "urteil" || l4c.ruling.v !== "richtig") fail(w, "„Schokoriegel“ ist kein Speicher für chemische Energie");
  const l4d = lokaleBeurteilung(chemSpeicher, { text: "Hund" });
  if (l4d.art !== "urteil" || l4d.ruling.text === "Das ist kein Gerät.") fail(w, "Speicherfrage sagt „kein Gerät“");
  const l5 = lokal("Ich glaube der Föhn ist es");
  if (l5.art !== "hinweis" || l5.text !== "Schreib nur den Namen, keinen Satz.") fail(w, "Satz wird nicht abgewiesen");
  const l6 = lokal("asdfgh");
  if (l6.art !== "hinweis" || l6.text !== "Das kenne ich nicht. Nenne ein Gerät." || l6.warned !== "asdfgh") fail(w, "Unplausibel: erster Hinweis fehlt");
  const l7 = lokal("asdfgh", "asdfgh");
  if (l7.art !== "server" || !l7.unplausibelVorher) fail(w, "Unplausibel zum zweiten Mal geht nicht weiter");
  const l8 = lokal("Heizdeckchen");
  if (l8.art !== "server" || l8.unplausibelVorher) fail(w, "unbekanntes Wort geht nicht zum Server");
  const l9 = lokal("Heizdecke");
  if (l9.art !== "urteil" || l9.ruling.kennung !== "heizdecke") fail(w, "Heizdecke fehlt in der Liste");
  if (lokal("").art !== "hinweis") fail(w, "leerer Text ohne Hinweis");

  // ------------------------------------------------------- Schreibhilfe
  if (schreibhilfe("fo").length !== 0) fail(w, "Schreibhilfe vor dem dritten Buchstaben");
  const hilfe = schreibhilfe("hei");
  if (hilfe.length === 0 || hilfe.length > 3) fail(w, `Schreibhilfe „hei“: ${hilfe.length} Vorschläge`);
  if (schreibhilfe("Föhn").length !== 0) fail(w, "Schreibhilfe bei vollständigem Namen");
  for (const text of ["bat", "kue", "sol", "gas", "ste"]) if (schreibhilfe(text).length > 3) fail(w, `Schreibhilfe „${text}“ mehr als drei Vorschläge`);
  // die Vorschläge hängen nur vom getippten Text ab (nie von der Frage) und beginnen alphabetisch mit den Namen, die so anfangen
  if (hilfe.some((name) => !name.toLowerCase().includes("hei"))) fail(w, `Schreibhilfe „hei“ schlägt Unpassendes vor: ${hilfe.join(", ")}`);
  for (const g of GERAETE) if (listenUrteil(node, g.name)?.kennung !== g.id) fail(w, `Gerät „${g.name}“ wird von der Liste nicht unter seiner Kennung gefunden`);
}
