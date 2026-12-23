// la6-1-3 Subjekt, Prädikat, Objekt
import { auswahl, drei, koerbe } from "@app/src/content/sprache/bau";
import type { AufgabeC } from "@app/src/content/sprache/aufgaben";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Zufall } from "@app/src/content/sprache/zufall";
import { alsSchritt, deutsch, eintrag, gross, NEUTRA, option, type Zahl } from "./la6-1-basis";
import { dePerson, latein, objekt, PERSONEN, praedikat, satz, subjekt, uebersetzung, istPerson, type Satz } from "./la6-1-saetze";

const ORT = "la6-1-3";
const andere = (z: Zahl): Zahl => (z === "sg" ? "pl" : "sg");
const ADVERBIEN = [["hodie", "heute"], ["saepe", "oft"], ["nunc", "jetzt"]] as const;
const PRONOMEN = ["ich", "du", "er, sie oder es", "wir", "ihr", "sie (mehrere)"];
const PERSON_WORT = ["ich", "du", "er, sie oder es", "wir", "ihr", "sie"];
const vorsilbe = (s: string) => s.replace(/^(der|die|das|den) /, "");

export const TAGS_3: Readonly<Record<string, string>> = {
  "subjekt-objekt": "Subjekt und Objekt vertauscht",
  "praedikat-nomen": "Prädikat mit Substantiv verwechselt",
  "nomen-praedikat": "Substantiv als Prädikat gewählt",
  "objekt-zahl": "Zahl des Objekts",
  "subjekt-zahl": "Zahl des Subjekts",
  "zahl-beides": "Zahl von Subjekt und Objekt",
  "subjekt-versteckt": "Subjekt in der Endung",
  "umstand-satzglied": "Umstandswort als Satzglied",
};

type Glied = "Subjekt" | "Prädikat" | "Objekt";
const GLIEDER: readonly Glied[] = ["Subjekt", "Prädikat", "Objekt"];
const FRAGE: Record<Glied, string> = {
  Subjekt: "Frage „Wer oder was tut etwas?“ und prüfe den Fall des Wortes.",
  Prädikat: "Das Prädikat sagt, was getan wird. Steht am Ende eine Personalendung?",
  Objekt: "Frage „Wen oder was?“ und prüfe den Fall des Wortes.",
};

/** gewähltes oder markiertes Verb für Subjekt oder Objekt gehalten: Verben haben keinen Fall */
const HINWEIS_VERB = "Schau auf das Ende des Wortes: Ist das eine Kasusendung oder eine Personalendung?";

/** Vokabelhilfe unter dem Satz */
const hilfe = (adv: string, advDe: string): string => (adv ? `\n${adv} = ${advDe}` : "");

/** Deutsch zu einem Satz ohne Subjekt; `adverb` steht nach dem Prädikat */
function deOhne(s: Satz, person: number, oz: Zahl = s.oz, adverb = ""): string {
  return `${gross(dePerson(s.h, person))}${adverb ? ` ${adverb}` : ""} ${deutsch(s.o, "akk", oz)}.`;
}

/** Satz ohne ausgedrücktes Subjekt: Person 0 bis 5 */
function ohneSubjekt(rng: Zufall, adv = "", advDe = "") {
  const s = satz(rng);
  const person = rng.int(0, 5);
  const verb = s.h.verb.formen[person];
  const obj = objekt(s);
  const de = deOhne(s, person, s.oz, advDe);
  return { s, person, verb, obj, latein: `${[gross(obj), adv, verb].filter(Boolean).join(" ")}.`, de };
}

// ------------------------------------------------------------ Satzglied bestimmen

const bestimmen = eintrag(
  "la6-1-satzglied-bestimmen", "S", ORT, "Satzglieder erkennen", "Bestimme, ob das markierte Wort Subjekt, Prädikat oder Objekt ist.",
  { 1: "Subjekt, Objekt, Prädikat in dieser Reihenfolge", 2: "Plural und umgestellte Wörter", 3: "Sätze ohne Subjekt und mit Neutra" },
  (rng, stufe, kopf) => {
    let teile: { wort: string; glied: Glied }[];
    if (stufe === 3 && rng.next() < 0.5) {
      const o = ohneSubjekt(rng);
      teile = [{ wort: o.obj, glied: "Objekt" }, { wort: o.verb, glied: "Prädikat" }];
    } else {
      const s = satz(rng, stufe === 1 ? { sz: "sg", oz: "sg" } : { neutrum: stufe === 3 });
      const sub = { wort: subjekt(s), glied: "Subjekt" as const };
      const obj = { wort: objekt(s), glied: "Objekt" as const };
      const pr = { wort: praedikat(s), glied: "Prädikat" as const };
      const um = stufe > 1 && rng.next() < 0.5;
      teile = um ? [obj, sub, pr] : [sub, obj, pr];
    }
    const i = rng.int(0, teile.length - 1);
    const ziel = teile[i];
    const gezeigt = teile.map((t, j) => (j === 0 ? gross(t.wort) : t.wort));
    const text = gezeigt.map((w, j) => (j === i ? `**${w}**` : w)).join(" ") + ".";
    const neutrum = NEUTRA.some((x) => [x.nom, x.nomPl].includes(ziel.wort));
    const ablenker = GLIEDER.filter((g) => g !== ziel.glied).map((g) => {
      const code = g === "Prädikat" ? "nomen-praedikat" : ziel.glied === "Prädikat" ? "praedikat-nomen" : "subjekt-objekt";
      const hinweis = code === "praedikat-nomen" ? HINWEIS_VERB
        : neutrum && g !== "Prädikat" ? "Beim Neutrum hilft die Endung nicht. Prüfe am Prädikat und am anderen Substantiv, wer handelt." : FRAGE[g];
      return option(g, code, hinweis);
    });
    const tipps = drei(
      "Suche zuerst das Verb im Satz.",
      neutrum ? "Ein Neutrum sieht im Nominativ und Akkusativ gleich aus." : "Die Endung eines Substantivs zeigt, ob es handelt oder ob etwas mit ihm getan wird.",
      neutrum ? `Entscheide bei „${ziel.wort}“ nach dem Prädikat und dem anderen Substantiv: Wer oder was handelt?`
        : `Prüfe die Endung von „${ziel.wort}“ und überlege, welche Frage zu dem Wort passt.`,
    );
    const erklaerung = ziel.glied === "Prädikat" ? `„${ziel.wort}“ ist ein Verb mit Personalendung, also das Prädikat.`
      : ziel.glied === "Subjekt" ? `„${ziel.wort}“ steht im Nominativ. Es handelt, also ist es das Subjekt.`
        : `„${ziel.wort}“ steht im Akkusativ. Die Handlung trifft es, also ist es das Objekt.${neutrum ? " Beim Neutrum sieht der Akkusativ wie der Nominativ aus." : ""}`;
    return auswahl(rng, kopf("Welches Satzglied ist das markierte Wort?", tipps, erklaerung), ziel.glied, ablenker, { reiz: { art: "text", text, sprache: "la" } });
  },
);

// ------------------------------------------------------------ Satzteile sortieren

const sortieren = eintrag(
  "la6-1-satzteile-sortieren", "Z", ORT, "Satzglieder sortieren", "Sortiere die Wörter mehrerer Sätze nach Subjekt, Prädikat und Objekt.",
  { 1: "Zwei einfache Sätze", 2: "Zwei Sätze mit Plural und Umstellung", 3: "Drei Sätze, einer ohne Subjekt" },
  (rng, stufe, kopf) => {
    const saetze: string[] = [];
    const karten: { text: string; korb: Glied }[] = [];
    const passt = (woerter: string[]) => woerter.every((w) => !karten.some((k) => k.text === w)) && new Set(woerter).size === woerter.length;
    const nimm = (um: boolean, wahl: Parameters<typeof satz>[1]) => {
      for (let v = 0; v < 30; v++) {
        const s = satz(rng, wahl);
        const w = [subjekt(s), objekt(s), praedikat(s)];
        if (!passt(w)) continue;
        karten.push({ text: w[0], korb: "Subjekt" }, { text: w[1], korb: "Objekt" }, { text: w[2], korb: "Prädikat" });
        saetze.push(latein(s, um));
        return;
      }
    };
    if (stufe === 1) { nimm(false, { sz: "sg", oz: "sg" }); nimm(false, { sz: "sg", oz: "sg" }); } else { nimm(false, { neutrum: false }); nimm(true, { neutrum: false }); }
    if (stufe === 3) {
      for (let v = 0; v < 30; v++) {
        const o = ohneSubjekt(rng);
        if (!passt([o.obj, o.verb])) continue;
        karten.push({ text: o.obj, korb: "Objekt" }, { text: o.verb, korb: "Prädikat" });
        saetze.push(o.latein);
        break;
      }
    }
    const falsche = karten.flatMap((k) => GLIEDER.filter((g) => g !== k.korb).map((g) => ({
      text: k.text, korb: g,
      fehlercode: g === "Prädikat" ? "nomen-praedikat" : k.korb === "Prädikat" ? "praedikat-nomen" : "subjekt-objekt",
      hinweis: g === "Prädikat" ? `Hat „${k.text}“ eine Personalendung wie ein Verb?`
        : k.korb === "Prädikat" ? `„${k.text}“ nennt keine Person oder Sache. Schau dir die Endung an.`
          : g === "Subjekt" ? `Kann „${k.text}“ im Nominativ stehen? Prüfe die Endung.` : `Kann „${k.text}“ im Akkusativ stehen? Prüfe die Endung.`,
    })));
    const tipps = drei(
      "Suche in jedem Satz zuerst das Verb.",
      "Prüfe bei den Substantiven die Endung: Nominativ oder Akkusativ?",
      "Verben enden auf -o, -s, -t, -mus, -tis oder -nt, Akkusative auf -am, -um, -as oder -os. Vorsicht: -as kann auch ein Verb sein.",
    );
    const erklaerung = "Das Prädikat ist das Verb. Das Subjekt steht im Nominativ, das Objekt im Akkusativ, egal an welcher Stelle im Satz.";
    const k = kopf("Lies die Sätze und sortiere jedes Wort in den passenden Korb.", tipps, erklaerung);
    return koerbe(rng, k, [...GLIEDER],
      karten.map((c) => ({ text: c.text, korb: c.korb })), { sprache: "la", reiz: { art: "text", text: saetze.join("\n"), sprache: "la" }, falsch: falsche });
  },
);

// ------------------------------------------------------------ Übersetzung wählen

const HINWEIS_TAUSCH = "Prüfe die Endungen: Welches Wort steht im Nominativ und welches im Akkusativ?";
const HINWEIS_OBJEKT = "Sieh dir die Endung des Objekts an: Ist es eines oder sind es mehrere?";
const HINWEIS_SUBJEKT = "Die Endung des Prädikats zeigt, ob einer oder mehrere handeln.";
const HINWEIS_BEIDES = "Prüfe die Zahl bei beiden: Prädikatsendung und Endung des Objekts.";

/** falsche Übersetzungen: Rollen getauscht oder Zahl verändert */
function falscheUebersetzungen(rng: Zufall, s: Satz, adverb = "") {
  const moeglich = [
    option(uebersetzung({ ...s, oz: andere(s.oz) }, adverb), "objekt-zahl", HINWEIS_OBJEKT),
    option(uebersetzung({ ...s, sz: andere(s.sz) }, adverb), "subjekt-zahl", HINWEIS_SUBJEKT),
    option(uebersetzung({ ...s, sz: andere(s.sz), oz: andere(s.oz) }, adverb), "zahl-beides", HINWEIS_BEIDES),
  ];
  if (!istPerson(s.o) || !PERSONEN.includes(s.s)) return moeglich;
  const tausch = option(uebersetzung({ ...s, s: s.o, sz: s.oz, o: s.s, oz: s.sz }, adverb), "subjekt-objekt", HINWEIS_TAUSCH);
  return [tausch, ...rng.auswahl(moeglich, 2)];
}

const uebersetzen = eintrag(
  "la6-1-satz-uebersetzen", "S", ORT, "Sätze übersetzen", "Wähle die richtige Übersetzung eines lateinischen Satzes.",
  { 1: "Subjekt, Objekt, Prädikat", 2: "Objekt steht vorn", 3: "Ohne Subjekt oder mit Umstandswort" },
  (rng, stufe, kopf) => {
    if (stufe === 3 && rng.next() < 0.5) {
      const o = ohneSubjekt(rng);
      const p2 = (o.person + 3) % 6;
      const andereP = rng.pick([0, 1, 2, 3, 4, 5].filter((i) => i !== o.person && i !== p2));
      const de = (person: number, oz: Zahl) => deOhne(o.s, person, oz);
      const ablenker = [
        option(de(p2, o.s.oz), "subjekt-versteckt", "Wer handelt, steht in der Endung des Verbs. Schau sie dir genau an."),
        option(de(andereP, o.s.oz), "subjekt-versteckt", "Wer handelt, steht in der Endung des Verbs. Schau sie dir genau an."),
        option(de(o.person, andere(o.s.oz)), "objekt-zahl", HINWEIS_OBJEKT),
      ];
      const tipps = drei(
        "Im Satz steht kein eigenes Wort für den Handelnden.",
        "Die Personalendung des Verbs sagt dir, wer handelt.",
        `Die Endungen sind -o, -s, -t, -mus, -tis, -nt. Schau auf „${o.verb}“.`,
      );
      const erklaerung = `„${o.verb}“ hat die Endung für „${PERSON_WORT[o.person]}“. Das Subjekt steckt im Verb, „${o.obj}“ ist das Objekt.`;
      return auswahl(rng, kopf("Welche Übersetzung passt?", tipps, erklaerung), o.de, ablenker, { reiz: { art: "text", text: o.latein, sprache: "la" } });
    }
    const s = satz(rng, { person: stufe === 2 });
    const um = stufe > 1;
    const [adv, advDe] = stufe === 3 ? rng.pick(ADVERBIEN) : ["", ""];
    const lat = latein(s, um && rng.next() < 0.8, adv);
    const tipps = drei(
      "Suche zuerst das Prädikat und dann, wer handelt.",
      "Die Wortstellung entscheidet nicht. Schau auf die Endungen.",
      "Nominativ: -a, -us oder -ae, -i. Akkusativ: -am, -um oder -as, -os.",
    );
    const erklaerung = `Subjekt ist „${subjekt(s)}“ (Nominativ), Objekt ist „${objekt(s)}“ (Akkusativ), Prädikat ist „${praedikat(s)}“.`;
    return auswahl(rng, kopf("Welche Übersetzung passt?", tipps, erklaerung), uebersetzung(s, advDe), falscheUebersetzungen(rng, s, advDe), { reiz: { art: "text", text: lat + hilfe(adv, advDe), sprache: "la" } });
  },
);

// ------------------------------------------------------------ Kette

const analyse = eintrag(
  "la6-1-satz-analysieren", "C", ORT, "Sätze Schritt für Schritt", "Bestimme erst Prädikat, Subjekt und Objekt und übersetze dann den Satz.",
  { 1: "Einfacher Satz", 2: "Umgestellte Wörter und Plural", 3: "Mit Umstandswort, auch ohne Subjekt" },
  (rng, stufe, kopf) => {
    const versteckt = stufe === 3 && rng.next() < 0.5;
    const basis = versteckt ? undefined : satz(rng, stufe === 1 ? { sz: "sg", oz: "sg" } : {});
    const [adv, advDe] = stufe === 3 ? rng.pick(ADVERBIEN) : ["", ""];
    const o = versteckt ? ohneSubjekt(rng, adv, advDe) : undefined;
    const lat = o ? o.latein : latein(basis!, stufe > 1 && rng.next() < 0.7, adv);
    const verb = o ? o.verb : praedikat(basis!);
    const obj = o ? o.obj : objekt(basis!);
    const sub = o ? "" : subjekt(basis!);
    const woerter = [...(o ? [] : [sub]), obj, verb, ...(adv ? [adv] : [])];
    const wahl = (richtig: string, glied: Glied) => woerter.filter((w) => w !== richtig).map((w) => {
      const code = w === adv && adv ? "umstand-satzglied" : glied === "Prädikat" ? "nomen-praedikat" : w === verb ? "praedikat-nomen" : "subjekt-objekt";
      const hinweis = code === "umstand-satzglied" ? "Dieses Wort sagt nur, wann oder wie oft etwas passiert. Schau dir die anderen Wörter an."
        : code === "praedikat-nomen" ? HINWEIS_VERB : FRAGE[glied];
      return option(w, code, hinweis);
    });
    const schrittKopf = (titel: string, auftrag: string, tipps: readonly [string, string, string], erklaerung: string) =>
      ({ ...kopf(auftrag, tipps, erklaerung), titel });

    const s1 = auswahl(rng, schrittKopf("Prädikat", "Welches Wort ist das Prädikat?", drei(
      "Das Prädikat sagt, was getan wird.", "Es ist ein Verb mit Personalendung.", "Suche nach -o, -s, -t, -mus, -tis oder -nt am Verbstamm."),
      `„${verb}“ ist das Verb und damit das Prädikat.`), verb, wahl(verb, "Prädikat"));

    let s2;
    if (o) {
      const andereP = rng.auswahl([0, 1, 2, 3, 4, 5].filter((i) => i !== o.person), 2);
      s2 = auswahl(rng, schrittKopf("Subjekt", "Wer handelt? Kein Wort im Satz nennt es.", drei(
        "Die Antwort steckt im Prädikat.", "Schau auf die Personalendung.", "Jede der Endungen -o, -s, -t, -mus, -tis, -nt steht für eine andere Person. Geh sie der Reihe nach durch."),
        `Die Endung von „${verb}“ bedeutet „${PERSON_WORT[o.person]}“.`), PRONOMEN[o.person],
      andereP.map((i) => option(PRONOMEN[i], "subjekt-versteckt", "Lies die Endung des Verbs noch einmal genau.")));
    } else {
      s2 = auswahl(rng, schrittKopf("Subjekt", "Welches Wort ist das Subjekt?", drei(
        "Frage: Wer oder was tut etwas?", "Das Subjekt steht im Nominativ.", "Schau, welches Wort im Nominativ steht und zur Zahl des Verbs passt."),
        `„${sub}“ steht im Nominativ und passt zum Verb.`), sub, wahl(sub, "Subjekt"));
    }

    let s3;
    if (o) {
      // ohne Subjekt bliebe als Objektwahl nichts zu überlegen: hier Fall und Zahl des Objekts
      const formName = (k: string, z: Zahl) => `${k} ${z === "sg" ? "Singular" : "Plural"}`;
      s3 = auswahl(rng, schrittKopf("Objekt", `In welchem Kasus und in welcher Zahl steht das Objekt „${obj}“?`, drei(
        "Das Wort ist das Objekt. Überlege, welcher Kasus dazu gehört.", "Die Endung zeigt auch, ob einer oder mehrere gemeint sind.", `Vergleiche „${obj}“ mit der Reihe seiner Deklination.`),
        `„${obj}“ ist ${formName("Akkusativ", o.s.oz)}. Das Objekt steht im Akkusativ.`), formName("Akkusativ", o.s.oz), [
        option(formName("Akkusativ", andere(o.s.oz)), "objekt-zahl", HINWEIS_OBJEKT),
        option(formName("Nominativ", o.s.oz), "subjekt-objekt", "Im Nominativ steht, wer handelt. Dieses Wort ist aber das Objekt."),
        option(formName("Nominativ", andere(o.s.oz)), "subjekt-objekt", "Überlege zuerst, welchen Kasus ein Objekt hat, und dann die Zahl."),
      ]);
    } else {
      s3 = auswahl(rng, schrittKopf("Objekt", "Welches Wort ist das Objekt?", drei(
        "Frage: Wen oder was trifft die Handlung?", "Das Objekt steht im Akkusativ.", "Akkusativendungen sind -am, -um, -as und -os."),
        `„${obj}“ steht im Akkusativ.`), obj, wahl(obj, "Objekt"));
    }

    const richtigDe = o ? o.de : uebersetzung(basis!, advDe);
    const ablenker = o
      ? [
        option(deOhne(o.s, (o.person + 3) % 6, o.s.oz, advDe), "subjekt-versteckt", "Vergleiche, wer handelt, mit deiner Lösung zum Subjekt."),
        option(deOhne(o.s, o.person, andere(o.s.oz), advDe), "objekt-zahl", HINWEIS_OBJEKT),
      ]
      : falscheUebersetzungen(rng, basis!, advDe).slice(0, 3);
    const s4 = auswahl(rng, schrittKopf("Übersetzung", "Welche Übersetzung passt?", drei(
      "Setze deine drei Lösungen zusammen.", "Beginne im Deutschen mit dem Handelnden.", "Prüfe die Zahl bei Subjekt und Objekt."),
      "Im Deutschen steht zuerst, wer handelt, dann das Verb, dann das Objekt. Die Endungen zeigen die Zahl."), richtigDe, ablenker);

    // der Satz steht im Auftrag: nur diese erste Zeile bleibt bei Schritt 2 bis 4 sichtbar
    const k = kopf(`Satz: „${lat}“${adv ? ` (${adv} = ${advDe})` : ""} Bestimme die Satzglieder und übersetze.`, drei("Beginne beim Verb.", "Schau bei jedem Wort auf die Endung.", "Frage nacheinander nach Prädikat, Subjekt und Objekt."),
      `Prädikat „${verb}“, ${o ? "Subjekt in der Endung" : `Subjekt „${sub}“`}, Objekt „${obj}“. Übersetzt: ${richtigDe}`);
    return { ...k, format: "C", inhalt: `${lat} ${vorsilbe(richtigDe)}`, schritte: [s1, s2, s3, s4].map(alsSchritt) } satisfies AufgabeC;
  },
);

export const EINTRAEGE_3: readonly Katalogeintrag[] = [bestimmen, sortieren, uebersetzen, analyse];
