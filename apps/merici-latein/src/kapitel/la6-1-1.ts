// la6-1-1 a- und o-Deklination: Nominativ und Akkusativ
import { auswahl, drei, koerbe, wort } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Zufall } from "@app/src/content/sprache/zufall";
import {
  deutsch, eintrag, falsch, fehleingaben, form, KASUS_NAME, KLASSE_NAME, musterReihe, musterZusatz, n, NEUTRA, NOMEN_AO, option,
  ZAHL_NAME, type Kasus, type Nomen, type Zahl,
} from "./la6-1-basis";
import { latein, PERSONEN, satz, uebersetzung, type Satz } from "./la6-1-saetze";

const ORT = "la6-1-1";
const KASUS: readonly Kasus[] = ["nom", "akk"];
const ZAHL: readonly Zahl[] = ["sg", "pl"];
const name = (k: Kasus, z: Zahl) => `${KASUS_NAME[k]} ${ZAHL_NAME[z]}`;
const anderer = (k: Kasus): Kasus => (k === "nom" ? "akk" : "nom");
const andere = (z: Zahl): Zahl => (z === "sg" ? "pl" : "sg");

export const TAGS_1: Readonly<Record<string, string>> = {
  "kasus-verwechselt": "Nominativ und Akkusativ verwechselt",
  "zahl-verwechselt": "Singular und Plural verwechselt",
  "kasus-und-zahl": "Kasus und Zahl verwechselt",
  "form-unveraendert": "Form nicht verändert",
  "falsche-deklination": "Endung der anderen Deklination",
  "neutrum-regel": "Neutrum-Regel nicht beachtet",
  "puer-stamm": "Stamm von puer",
};

// ------------------------------------------------------------ Kasus und Zahl bestimmen

/** Sätze mit Neutrum als Subjekt: „erfreuen“ */
const ERFREUEND = ["donum", "theatrum", "monumentum", "ovum", "poculum", "atrium", "aedificium", "oppidum", "templum"].map(n);
const SEHBAR = ["templum", "theatrum", "monumentum", "donum", "oppidum", "atrium", "aedificium", "tectum", "poculum", "scutum", "ovum", "forum"].map(n);

interface Fund { text: string; wort: string; x: Nomen; k: Kasus; z: Zahl; hilfe: string }

/** Satz, in dem das gesuchte Wort fett ist */
function inSatz(rng: Zufall): Fund {
  const s = satz(rng);
  const k = rng.pick(KASUS);
  const x = k === "nom" ? s.s : s.o;
  const z = k === "nom" ? s.sz : s.oz;
  const w = form(x, k, z);
  const text = latein(s, rng.next() < 0.5);
  return { text: text.replace(new RegExp(`\\b${w}\\b`, "i"), (m) => `**${m}**`), wort: w, x, k, z, hilfe: "" };
}

/** Zwei Satzteile und das Prädikat; groß beginnt das erste Wort, auch wenn es fett ist */
const satzAus = (teile: readonly string[], verb: string): string =>
  `${teile.join(" ").replace(/[a-z]/, (b) => b.toUpperCase())} ${verb}.`;

function mitNeutrum(rng: Zufall): Fund {
  const k = rng.pick(KASUS);
  const z = rng.pick(ZAHL);
  const person = rng.pick(PERSONEN);
  const pz = rng.pick(ZAHL);
  if (k === "nom") {
    const x = rng.pick(ERFREUEND);
    const w = form(x, "nom", z);
    const teile = [`**${w}**`, form(person, "akk", pz)];
    if (rng.next() < 0.5) teile.reverse();
    return { text: satzAus(teile, z === "sg" ? "delectat" : "delectant"), wort: w, x, k, z, hilfe: "\ndelectare = erfreuen" };
  }
  const x = rng.pick(SEHBAR);
  const w = form(x, "akk", z);
  const teile = [form(person, "nom", pz), `**${w}**`];
  if (rng.next() < 0.5) teile.reverse();
  return { text: satzAus(teile, pz === "sg" ? "spectat" : "spectant"), wort: w, x, k, z, hilfe: "\nspectare = betrachten" };
}

const kasusBestimmen = eintrag(
  "la6-1-kasus-bestimmen", "S", ORT, "Kasus und Zahl bestimmen", "Bestimme, in welchem Kasus und in welcher Zahl ein Substantiv steht.",
  { 1: "Einzelne Formen der a- und o-Deklination", 2: "Das markierte Wort im Satz", 3: "Neutra im Satz" },
  (rng, stufe, kopf) => {
    let fund: Fund;
    if (stufe === 1) {
      const x = rng.pick(NOMEN_AO);
      const k = rng.pick(KASUS);
      const z = rng.pick(ZAHL);
      fund = { text: form(x, k, z), wort: form(x, k, z), x, k, z, hilfe: "" };
    } else fund = stufe === 2 ? inSatz(rng) : mitNeutrum(rng);
    const { x, k, z, wort: w } = fund;
    const neutrum = x.klasse === "n";
    const auftrag = stufe === 1 ? `In welchem Kasus und in welcher Zahl steht „${w}“?` : "In welchem Kasus und in welcher Zahl steht das markierte Wort?";
    const tipps = drei(
      stufe === 1 ? "Schau zuerst auf das Ende des Wortes." : "Die Endung des Prädikats gilt nur für den, der handelt. Beim markierten Wort zählt seine eigene Endung.",
      neutrum ? "Das Wort ist ein Neutrum: Nominativ und Akkusativ sehen gleich aus. Entscheide nach der Aufgabe im Satz."
        : `„${w}“ gehört zur ${KLASSE_NAME[x.klasse]}. Geh deren Endungen für Nominativ und Akkusativ durch.`,
      neutrum ? `Frage im Satz: Handelt „${w}“ selbst, oder wird damit etwas getan?`
        : `Reihe (Nominativ, Akkusativ, dann beide im Plural): ${musterReihe(x.klasse, x.nom)}. Welche Stelle passt?${musterZusatz(x.klasse)}`,
    );
    const grund = neutrum
      ? k === "nom" ? "Hier handelt das Wort selbst, es ist Subjekt." : "Hier wird mit dem Wort etwas getan, es ist Objekt."
      : k === "nom" ? "Im Nominativ steht, wer handelt." : "Im Akkusativ steht, wen oder was die Handlung trifft.";
    const erklaerung = `„${w}“ ist ${name(k, z)}${w === x.nom ? "" : ` von „${x.nom}“`} (${x.de[0]}). ${grund}${neutrum ? " Beim Neutrum sind Nominativ und Akkusativ gleich, im Plural enden beide auf -a." : ""}`;
    const fragen: Record<Kasus, string> = { nom: "Prüfe, ob das Wort wirklich die Antwort auf „wer oder was tut etwas?“ ist.", akk: "Prüfe, ob das Wort wirklich die Antwort auf „wen oder was?“ ist." };
    const ablenker = KASUS.flatMap((ak) => ZAHL.flatMap((az) => {
      if (ak === k && az === z) return [];
      if (ak !== k && az === z) {
        return [option(name(ak, az), "kasus-verwechselt", stufe === 1 && !neutrum ? `Die Zahl passt. Vergleiche aber die Endung von „${w}“ mit beiden Fällen noch einmal.` : `Die Zahl passt. ${fragen[ak]}`)];
      }
      if (ak === k) return [option(name(ak, az), "zahl-verwechselt", stufe === 1 ? "Der Kasus passt. Ist mit dieser Endung einer gemeint oder sind es mehrere?" : "Der Kasus passt. Schau auf die Endung: Ist einer gemeint oder sind es mehrere?")];
      return [option(name(ak, az), "kasus-und-zahl", `Hier passen weder Kasus noch Zahl. Sag die Endungen der ${KLASSE_NAME[x.klasse]} der Reihe nach auf.`)];
    }));
    return auswahl(rng, kopf(auftrag, tipps, erklaerung), name(k, z), ablenker, {
      ...(stufe === 1 ? { reiz: { art: "text", text: w, sprache: "la" } } : { reiz: { art: "text", text: fund.text + fund.hilfe, sprache: "la" } }),
    });
  },
);

// ------------------------------------------------------------ Formen sortieren

const sortieren = eintrag(
  "la6-1-formen-sortieren", "Z", ORT, "Formen sortieren", "Sortiere Substantivformen nach Kasus und Zahl in Körbe.",
  { 1: "Nominativ und Akkusativ im Singular", 2: "Vier Körbe mit Singular und Plural" },
  (rng, stufe, kopf) => {
    const nomen = rng.auswahl(NOMEN_AO, stufe === 1 ? 6 : 8);
    const zellen: readonly [Kasus, Zahl][] = stufe === 1 ? [["nom", "sg"], ["akk", "sg"]] : [["nom", "sg"], ["akk", "sg"], ["nom", "pl"], ["akk", "pl"]];
    const korbName = (k: Kasus, z: Zahl) => (stufe === 1 ? KASUS_NAME[k] : name(k, z));
    const karten = nomen.map((x, i) => {
      const [k, z] = zellen[i % zellen.length];
      return { text: form(x, k, z), korb: korbName(k, z), x, k, z };
    });
    const falsche = karten.flatMap((c) => zellen.flatMap(([k, z]) => {
      if (k === c.k && z === c.z) return [];
      const code = k !== c.k && z !== c.z ? "kasus-und-zahl" : k !== c.k ? "kasus-verwechselt" : "zahl-verwechselt";
      const hinweis = code === "kasus-verwechselt" ? `Sieh dir die Endung von „${c.text}“ an: Steht so, wer handelt, oder wen es trifft?`
        : code === "zahl-verwechselt" ? `Sieh dir „${c.text}“ noch einmal an: Ist damit einer gemeint oder sind es mehrere?`
          : `Vergleiche „${c.text}“ mit den Endungen seiner Deklination. Kasus und Zahl passen noch nicht.`;
      return [{ text: c.text, korb: korbName(k, z), fehlercode: code, hinweis }];
    }));
    const muster = (kandidaten: readonly string[]) => {
      const x = kandidaten.map(n).find((m) => !nomen.includes(m))!;
      return (stufe === 1 ? [x.nom, x.akk] : [x.nom, x.akk, x.nomPl, x.akkPl]).join(", ");
    };
    const musterA = muster(["porta", "villa", "statua", "tabula", "lucerna", "mensa", "sella", "fenestra", "pila"]);
    const musterO = muster(["murus", "hortus", "ludus", "cibus", "lectus", "gladius", "equus", "lupus", "asinus"]);
    const tipps = drei(
      "Schau bei jedem Wort auf das Ende.",
      stufe === 1 ? "Der Nominativ ist die Grundform, die du beim Vokabellernen lernst. Der Akkusativ hat eine eigene Endung."
        : "Bilde in Gedanken die vier Formen eines Wortes: Wer oder was? Wen oder was? Einer oder mehrere?",
      `Vergleiche mit diesem Muster: ${musterA} und ${musterO}.`,
    );
    const erklaerung = `Die Endung zeigt Kasus und Zahl. a-Deklination: -a, -am, -ae, -as. o-Deklination: -us (bei puer ohne Endung), -um, -i, -os.`;
    return koerbe(rng, kopf("Sortiere jede Form in den passenden Korb.", tipps, erklaerung), zellen.map(([k, z]) => korbName(k, z)).filter((v, i, a) => a.indexOf(v) === i),
      karten.map(({ text, korb }) => ({ text, korb })), { sprache: "la", falsch: falsche });
  },
);

// ------------------------------------------------------------ Formen bilden

const SG_NEUTRUM = "Gefragt ist ein Neutrum im Singular. Vergleiche Nominativ und Akkusativ.";

const formBilden = eintrag(
  "la6-1-form-bilden", "W", ORT, "Formen bilden", "Bilde die verlangte Form eines Substantivs.",
  { 1: "Akkusativ Singular", 2: "Nominativ und Akkusativ im Plural", 3: "Neutra und von der Form zurück" },
  (rng, stufe, kopf) => {
    let x: Nomen;
    let von: [Kasus, Zahl] = ["nom", "sg"];
    let nach: [Kasus, Zahl] = ["akk", "sg"];
    if (stufe === 1) x = rng.pick(NOMEN_AO);
    else if (stufe === 2) {
      x = rng.pick(NOMEN_AO);
      nach = [rng.pick(KASUS), "pl"];
    } else if (rng.next() < 0.5) {
      x = rng.pick(NEUTRA);
      nach = rng.pick([["akk", "sg"], ["nom", "pl"], ["akk", "pl"]] as [Kasus, Zahl][]);
    } else {
      x = rng.pick(NOMEN_AO);
      [von, nach] = rng.pick([[["akk", "pl"], ["nom", "sg"]], [["nom", "pl"], ["akk", "sg"]], [["akk", "pl"], ["akk", "sg"]], [["akk", "sg"], ["nom", "pl"]]] as [[Kasus, Zahl], [Kasus, Zahl]][]);
    }
    const start = form(x, ...von);
    const ziel = form(x, ...nach);
    const neutrum = x.klasse === "n";
    const [k, z] = nach;
    const fehler = [
      falsch(start, "form-unveraendert", `Das ist noch die Ausgangsform. Welche Endung braucht der ${name(k, z)}?`),
      ...(neutrum
        ? z === "sg"
          ? [
            ...["os", "i", "us"].map((e) => falsch(x.nom.slice(0, -2) + e, "neutrum-regel", SG_NEUTRUM)),
            ...["as", "am"].map((e) => falsch(x.nom.slice(0, -2) + e, "falsche-deklination", SG_NEUTRUM)),
            falsch(x.nomPl, "zahl-verwechselt", "Achte auf die Zahl: Gefragt ist nur einer."),
          ]
          : [
            falsch(x.nom.slice(0, -2) + "os", "neutrum-regel", "So endet der Plural der Maskulina. Ein Neutrum hat im Plural eine eigene Endung."),
            falsch(x.nom.slice(0, -2) + "i", "neutrum-regel", "So endet der Plural der Maskulina. Ein Neutrum hat im Plural eine eigene Endung."),
            falsch(x.nom.slice(0, -2) + "um", "zahl-verwechselt", "Achte auf die Zahl: Gefragt sind mehrere."),
            falsch(x.nom.slice(0, -2) + "as", "falsche-deklination", "Das ist eine Endung der a-Deklination. Welche Endung hat ein Neutrum im Plural?"),
          ]
        : [
          falsch(form(x, anderer(k), z), "kasus-verwechselt", `Das ist der falsche Fall. Gefragt ist der ${KASUS_NAME[k]}.`),
          falsch(form(x, k, andere(z)), "zahl-verwechselt", `Der Fall passt vielleicht, aber die Zahl nicht. Gefragt ist der ${ZAHL_NAME[z]}.`),
          ...(x.klasse === "a"
            ? [
              falsch(x.nom.slice(0, -1) + "um", "falsche-deklination", "Das ist eine Endung der o-Deklination. Zu welcher Deklination gehört das Wort?"),
              falsch(x.nom.slice(0, -1) + "os", "falsche-deklination", "Das ist eine Endung der o-Deklination. Zu welcher Deklination gehört das Wort?"),
              falsch(x.nom.slice(0, -1) + "i", "falsche-deklination", "Das ist eine Endung der o-Deklination. Zu welcher Deklination gehört das Wort?"),
              falsch(x.nom + "m", z === "sg" ? "kasus-verwechselt" : "zahl-verwechselt", "Das -m steht nur an einer Stelle. Prüfe Fall und Zahl noch einmal."),
            ]
            : x.klasse === "er"
              ? [
                falsch("puerus", "puer-stamm", "puer bekommt im Nominativ Singular kein -us. Prüfe, ob du ein -us angehängt hast."),
                falsch("puerem", "falsche-deklination", "puer gehört zur o-Deklination. Welche Endungen hat sie?"),
                falsch("puri", "puer-stamm", "Der Stamm von puer behält das e. Schreibe zuerst den ganzen Stamm."),
                falsch("puros", "puer-stamm", "Der Stamm von puer behält das e. Schreibe zuerst den ganzen Stamm."),
                falsch("purum", "puer-stamm", "Der Stamm von puer behält das e. Schreibe zuerst den ganzen Stamm."),
              ]
              : [
                falsch(x.nom.slice(0, -2) + "am", "falsche-deklination", "Das ist eine Endung der a-Deklination. Zu welcher Deklination gehört das Wort?"),
                falsch(x.nom.slice(0, -2) + "as", "falsche-deklination", "Das ist eine Endung der a-Deklination. Zu welcher Deklination gehört das Wort?"),
                falsch(x.nom.slice(0, -2) + "ae", "falsche-deklination", "Das ist eine Endung der a-Deklination. Zu welcher Deklination gehört das Wort?"),
                falsch(x.nom + "um", "falsche-deklination", "Die Endung -us fällt weg, bevor die neue Endung kommt."),
              ]),
        ]),
    ];
    const muster = musterReihe(x.klasse, x.nom);
    const tipps = drei(
      `Überlege zuerst, zu welcher Deklination „${start}“ gehört.`,
      neutrum ? "Beim Neutrum sind Nominativ und Akkusativ immer gleich." : `Gesucht ist der ${name(k, z)}. Trenne die alte Endung ab und hänge die passende an.`,
      `Schau dir das Muster an (Nominativ, Akkusativ, dann beide im Plural): ${muster}.${musterZusatz(x.klasse)}`,
    );
    // Ist der Nominativ Singular gesucht, darf die Grundform nicht im Auftrag stehen
    const aus = von[0] === "nom" && von[1] === "sg" ? ""
      : nach[0] === "nom" && nach[1] === "sg" ? ` (${name(...von)}, „${deutsch(x, ...von)}“)` : ` (${name(...von)} von „${x.nom}“)`;
    const erklaerung = `Der ${name(k, z)} von „${x.nom}“ heißt „${ziel}“. ${neutrum ? "Beim Neutrum sind Nominativ und Akkusativ gleich, der Plural endet auf -a." : `Muster der ${KLASSE_NAME[x.klasse]}: ${muster}.`}`;
    return wort(kopf(`Setze „${start}“${aus} in den ${name(k, z)}.`, tipps, erklaerung), "la", [ziel], {
      reiz: { art: "text", text: start, sprache: "la" },
      falsch: fehleingaben([ziel], fehler),
      hinweis: "Prüfe die Endung. Sie muss zu Kasus und Zahl passen.",
    });
  },
);

// ------------------------------------------------------------ Satz ergänzen

const satzErgaenzen = eintrag(
  "la6-1-satz-ergaenzen", "W", ORT, "Sätze ergänzen", "Setze ein Substantiv in der passenden Form in einen Satz ein.",
  { 1: "Das Objekt im Singular ergänzen", 2: "Subjekt oder Objekt, auch im Plural", 3: "Neutra und umgestellte Wortstellung" },
  (rng, stufe, kopf) => {
    let s: Satz;
    let luecke: Kasus;
    let objektZuerst = false;
    if (stufe === 1) {
      s = satz(rng, { sz: "sg", oz: "sg" });
      luecke = "akk";
    } else if (stufe === 2) {
      luecke = rng.pick(KASUS);
      s = satz(rng, luecke === "nom" ? { sz: "pl" } : { oz: "pl" });
    } else {
      luecke = rng.pick(["akk", "akk", "nom"] as Kasus[]);
      s = satz(rng, { neutrum: true });
      for (let i = 0; i < 6 && s.o.klasse !== "n" && luecke === "akk" && rng.next() < 0.7; i++) s = satz(rng, { neutrum: true });
      objektZuerst = rng.next() < 0.6;
    }
    const x = luecke === "nom" ? s.s : s.o;
    const z = luecke === "nom" ? s.sz : s.oz;
    const ziel = form(x, luecke, z);
    const ganz = latein(s, objektZuerst);
    const text = `${ganz.replace(new RegExp(`\\b${ziel}\\b`, "i"), "___")}\n${uebersetzung(s)}`;
    const neutrum = x.klasse === "n";
    const fehler = [
      falsch(x.nom, z === "sg" && luecke === "akk" ? "kasus-verwechselt" : "form-unveraendert", "Das ist die Grundform. Welche Aufgabe hat das Wort in diesem Satz und wie viele sind gemeint?"),
      falsch(form(x, anderer(luecke), z), "kasus-verwechselt", "Die Zahl passt, der Fall nicht. Frage nach dem Wort: Handelt es, oder wird mit ihm etwas getan?"),
      falsch(form(x, luecke, andere(z)), "zahl-verwechselt", "Lies den deutschen Satz genau: Ist einer gemeint oder sind es mehrere?"),
      falsch(form(x, anderer(luecke), andere(z)), "kasus-und-zahl", "Prüfe nacheinander: Welcher Fall wird gebraucht, und einer oder mehrere?"),
    ];
    const tipps = drei(
      "Lies den deutschen Satz und finde heraus, welches Wort fehlt.",
      `Das fehlende Wort bedeutet hier „${deutsch(x, luecke, z)}“. Frage: Handelt es, oder wird mit ihm etwas getan?`,
      neutrum ? "Es ist ein Neutrum: Im Singular endet es auf -um, im Plural auf -a, in beiden Fällen."
        : `Muster: ${musterReihe(x.klasse, x.nom)} (Nominativ, Akkusativ, dann beide im Plural).${musterZusatz(x.klasse)}`,
    );
    const erklaerung = `„${ziel}“ ist ${name(luecke, z)} von „${x.nom}“. ${luecke === "nom" ? "Das Subjekt steht im Nominativ." : "Das Objekt steht im Akkusativ."}`;
    return wort(kopf(`Setze „${x.nom}“ in der richtigen Form ein.`, tipps, erklaerung), "la", [ziel], {
      reiz: { art: "text", text, sprache: "la" },
      falsch: fehleingaben([ziel], fehler),
      hinweis: "Prüfe die Endung: Welche Aufgabe hat das Wort im Satz?",
    });
  },
);

export const EINTRAEGE_1: readonly Katalogeintrag[] = [kasusBestimmen, sortieren, formBilden, satzErgaenzen];
