// la6-1-2 Präsens: a- und e-Konjugation und esse
import { auswahl, drei, wort, zuordnen } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Zufall } from "@app/src/content/sprache/zufall";
import { eintrag, falsch, fehleingaben, option } from "./la6-1-basis";
import { A_VERBEN, ENDUNG, E_VERBEN, ESSE, KONJ_NAME, PERSON_NAME, VERBEN, type Verb } from "./la6-1-verben";

const ORT = "la6-1-2";
const PERSONEN = [0, 1, 2, 3, 4, 5];
const ALLE = [...VERBEN, ESSE];
const zahlWechsel = (p: number) => (p + 3) % 6;

export const TAGS_2: Readonly<Record<string, string>> = {
  "person-verwechselt": "Personalendung verwechselt",
  "numerus-verwechselt": "Singular und Plural beim Verb",
  "verb-verwechselt": "Verb verwechselt",
  "bindevokal": "Vokal vor der Endung",
  "infinitiv-form": "Infinitiv und Personalform",
};

const endungsHinweis = (form: string) => `Sieh dir das Ende von „${form}“ an: Welche Person gehört zu dieser Endung?`;

// ------------------------------------------------------------ Zuordnen

const zuordnenVerb = eintrag(
  "la6-1-formen-zuordnen", "Z", ORT, "Formen zuordnen", "Ordne lateinische Verbformen ihrer deutschen Bedeutung zu.",
  { 1: "Verschiedene Personen eines Verbs", 2: "Mehrere Verben gemischt", 3: "Ähnliche Formen und esse" },
  (rng, stufe, kopf) => {
    let formen: { v: Verb; p: number }[];
    if (stufe === 1) {
      const v = rng.pick(VERBEN);
      formen = rng.auswahl(PERSONEN, 4).map((p) => ({ v, p }));
    } else if (stufe === 2) {
      const verben = rng.auswahl(VERBEN, 3);
      const personen = rng.auswahl(PERSONEN, 5);
      formen = personen.map((p, i) => ({ v: verben[i % 3], p }));
    } else {
      // zwei Verben in gleichen Personen und zwei Formen von esse; mehr als fünf Paare passen nicht auf das iPad
      const verben = rng.auswahl(VERBEN, 2);
      const [p1, p2] = rng.auswahl(PERSONEN, 2);
      formen = [{ v: verben[0], p: p1 }, { v: verben[0], p: p2 }, { v: verben[1], p: p1 }, { v: ESSE, p: p1 }, { v: ESSE, p: p2 }];
    }
    const paare = formen.map(({ v, p }) => ({ links: v.formen[p], rechts: v.de[p] }));
    const falsche = formen.flatMap((a) => formen.flatMap((b) => {
      if (a === b) return [];
      const gleichesVerb = a.v === b.v;
      return [{
        links: a.v.formen[a.p], rechts: b.v.de[b.p],
        fehlercode: gleichesVerb ? "person-verwechselt" : "verb-verwechselt",
        hinweis: gleichesVerb ? endungsHinweis(a.v.formen[a.p]) : `Schau bei „${a.v.formen[a.p]}“ zuerst auf den Wortstamm: Welches Verb ist das?`,
      }];
    }));
    const tipps = drei(
      "Teile jede Form in Stamm und Endung.",
      "Der Stamm sagt dir das Verb, die Endung sagt dir, wer handelt.",
      "Die Endungen der Reihe nach: -o oder -m (ich), -s (du), -t (er, sie oder es), -mus (wir), -tis (ihr), -nt (sie).",
    );
    const erklaerung = `Die Endung zeigt die Person: -o oder -m ich, -s du, -t er, sie oder es, -mus wir, -tis ihr, -nt sie. Der Stamm zeigt das Verb.`;
    return zuordnen(rng, kopf("Ordne jeder lateinischen Form die deutsche Bedeutung zu.", tipps, erklaerung), paare, { sprache: "la", falsch: falsche });
  },
);

// ------------------------------------------------------------ Form bestimmen

const bestimmen = eintrag(
  "la6-1-verbform-bestimmen", "S", ORT, "Verbformen bestimmen", "Bestimme Person und Zahl einer Verbform oder erkenne den Infinitiv.",
  { 1: "a-Konjugation", 2: "a- und e-Konjugation", 3: "Alle Verben mit esse, ohne Muster" },
  (rng, stufe, kopf) => {
    const v = stufe === 1 ? rng.pick(A_VERBEN) : stufe === 2 ? rng.pick(E_VERBEN.concat(A_VERBEN)) : rng.next() < 0.35 ? ESSE : rng.pick(VERBEN);
    const inf = rng.next() < 0.12;
    const p = rng.int(0, 5);
    const form = inf ? v.inf : v.formen[p];
    const richtig = inf ? "Infinitiv" : PERSON_NAME[p];
    // immer zwei Personen in beiden Zahlen und der Infinitiv: so verrät die Auswahl nichts
    const q = rng.pick([0, 1, 2].filter((i) => i !== p % 3));
    const personen = inf ? [p, zahlWechsel(p), q, zahlWechsel(q)] : [zahlWechsel(p), q, q + 3];
    const ablenker = personen.map((i) => inf
      ? option(PERSON_NAME[i], "infinitiv-form", "Personalformen enden auf -o, -m, -s, -t, -mus, -tis oder -nt. Passt das hier?")
      : option(PERSON_NAME[i], i === zahlWechsel(p) ? "numerus-verwechselt" : "person-verwechselt",
        i === zahlWechsel(p) ? "Die Person passt, aber prüfe die Zahl: Handelt einer oder handeln mehrere?" : endungsHinweis(form)));
    if (!inf) ablenker.push(option("Infinitiv", "infinitiv-form", "Der Infinitiv ist die Grundform. Schau, ob am Ende eine Personalendung steht."));
    const tipps = drei(
      "Sieh dir zuerst das Ende der Form an.",
      "Überlege: Endet die Form wie eine Grundform oder hat sie eine Personalendung?",
      `Die Personalendungen sind -o oder -m, -s, -t, -mus, -tis, -nt. Ordne „${form}“ ein.`,
    );
    const erklaerung = inf
      ? v.konj === "esse" ? `„${form}“ ist der Infinitiv (${v.deInf}). Das Verb ist unregelmäßig.`
        : `„${form}“ ist der Infinitiv (${v.deInf}), Grundform der ${KONJ_NAME[v.konj]}.`
      : `„${form}“ endet auf ${ENDUNG[p]}. Das ist die ${PERSON_NAME[p]} (${v.de[p]}).`;
    return auswahl(rng, kopf("Bestimme die Verbform.", tipps, erklaerung), richtig, ablenker, { reiz: { art: "text", text: form, sprache: "la" } });
  },
);

// ------------------------------------------------------------ Form bilden

/** Typische Falschbildungen zu einer Form von v in Person p */
function verbFehler(v: Verb, p: number) {
  const ziel = v.formen[p];
  const stamm = v.inf.slice(0, -3);
  const enden = ["o", "s", "t", "mus", "tis", "nt"];
  const andere = v.formen.map((f, q) => falsch(f, q === zahlWechsel(p) ? "numerus-verwechselt" : "person-verwechselt",
    q === zahlWechsel(p) ? "Die Person passt, aber nicht die Zahl. Ist einer gemeint oder sind es mehrere?" : "Das ist eine andere Person. Welche Endung gehört zur verlangten Person?"));
  const vokal = v.konj === "a"
    ? [falsch(stamm + "e" + enden[p], "bindevokal", "Schau auf den Infinitiv: Welcher Vokal gehört zu diesem Verb?"), ...(p === 0 ? [falsch(stamm + "ao", "bindevokal", "Bei der 1. Person Singular verschwindet der Stammvokal dieser Verben.")] : [])]
    : v.konj === "e"
      ? [falsch(stamm + (p === 0 ? "o" : "a" + enden[p]), "bindevokal", p === 0 ? "Bei diesen Verben bleibt vor dem -o noch ein Vokal stehen." : "Schau auf den Infinitiv: Welcher Vokal gehört zu diesem Verb?")]
      : [falsch("es" + enden[p], "bindevokal", "esse ist unregelmäßig. Die Formen lernst du als eigene Reihe.")];
  const sonst = [falsch(v.inf + enden[p], "infinitiv-form", "Die Infinitiv-Endung muss zuerst weg. Dann kommt die Personalendung."), falsch(v.inf, "infinitiv-form", "Das ist der Infinitiv. Gesucht ist eine Form mit Personalendung.")];
  return fehleingaben([ziel], [...andere, ...vokal, ...sonst]);
}

const bilden = eintrag(
  "la6-1-verbform-bilden", "W", ORT, "Verbformen bilden", "Bilde die passende Verbform im Präsens.",
  { 1: "a-Konjugation, Person angegeben", 2: "a-, e-Konjugation und esse", 3: "Vom Deutschen oder mit Zahlwechsel" },
  (rng, stufe, kopf) => {
    const v = stufe === 1 ? rng.pick(A_VERBEN) : stufe === 2 ? (rng.next() < 0.2 ? ESSE : rng.pick(VERBEN)) : rng.pick(ALLE);
    const p = rng.int(0, 5);
    const ziel = v.formen[p];
    let auftrag: string;
    let reiz: string;
    let grund = "";
    if (stufe === 3 && rng.next() < 0.5) {
      const von = zahlWechsel(p);
      reiz = v.formen[von];
      auftrag = `Setze „${v.formen[von]}“ in den ${p < 3 ? "Singular" : "Plural"}. Die Person bleibt gleich.`;
      grund = `„${v.formen[von]}“ ist die ${PERSON_NAME[von]}. `;
    } else if (stufe === 3) {
      reiz = `${v.de[p]}\n(${v.inf} = ${v.deInf})`;
      auftrag = "Übersetze ins Lateinische. Es genügt ein Wort.";
    } else {
      reiz = v.inf;
      auftrag = `Bilde die ${PERSON_NAME[p]} von „${v.inf}“ (${v.deInf}).`;
    }
    const tipps = drei(
      v.konj === "esse" ? "esse ist unregelmäßig. Erinnere dich an seine Formenreihe." : `Bestimme zuerst den Stamm. Das Verb gehört zur ${KONJ_NAME[v.konj]}.`,
      stufe === 3 ? "Überlege zuerst, welche Person und Zahl gesucht sind." : `Gesucht ist die ${PERSON_NAME[p]}.`,
      v.konj === "esse" ? "Die Reihe beginnt mit „sum“ (ich bin). Geh sie Person für Person durch."
        : "Die Personalendungen sind -o, -s, -t, -mus, -tis, -nt. Häng die passende an den Stamm.",
    );
    const erklaerung = `${grund}Die ${PERSON_NAME[p]} heißt „${ziel}“ (${v.de[p]}).${v.konj === "esse" ? " esse ist unregelmäßig." : ` Endung: ${ENDUNG[p]}.`}`;
    return wort(kopf(auftrag, tipps, erklaerung), "la", [ziel], {
      reiz: { art: "text", text: reiz, sprache: stufe === 3 && reiz.includes("\n") ? "de" : "la" },
      falsch: verbFehler(v, p),
      hinweis: "Prüfe Stamm und Endung einzeln.",
    });
  },
);

// ------------------------------------------------------------ Übersetzen

function wahlDeutsch(rng: Zufall, a: Verb, b: Verb, p: number, q: number) {
  return rng.next() < 0.5 ? [a.de[p], a.de[q], b.de[p], b.de[q]] : [a.de[p], b.de[p], a.de[q], b.de[q]];
}

const uebersetzen = eintrag(
  "la6-1-verbform-uebersetzen", "S", ORT, "Verbformen übersetzen", "Wähle die richtige Übersetzung einer Verbform.",
  { 1: "Latein nach Deutsch, ein Verb", 2: "Latein nach Deutsch, ähnliche Personen", 3: "Deutsch nach Latein" },
  (rng, stufe, kopf) => {
    const p = rng.int(0, 5);
    const q = rng.next() < 0.6 ? zahlWechsel(p) : rng.pick(PERSONEN.filter((i) => i !== p));
    const v = stufe === 3 ? rng.pick(ALLE) : rng.next() < 0.1 ? ESSE : rng.pick(VERBEN);
    const w = rng.pick((stufe === 3 ? ALLE : VERBEN).filter((x) => x !== v && x.deInf !== v.deInf));
    if (stufe === 3) {
      const ablenker = [
        option(v.formen[q], "person-verwechselt", "Das Verb passt, aber wer handelt? Vergleiche die Endung mit dem deutschen Satz."),
        option(w.formen[p], "verb-verwechselt", "Die Person passt, aber das ist ein anderes Verb. Schau auf den Stamm."),
        option(w.formen[q], "verb-verwechselt", "Prüfe nacheinander das Verb und die Person."),
      ];
      const tipps = drei(
        "Überlege zuerst, welches lateinische Verb zum deutschen passt.",
        "Bestimme dann, wer handelt: ich, du, er/sie/es, wir, ihr oder sie (mehrere).",
        "Die Endungen sind -o oder -m, -s, -t, -mus, -tis, -nt.",
      );
      const erklaerung = `„${v.formen[p]}“ ist die ${PERSON_NAME[p]} von „${v.inf}“ (${v.deInf}).`;
      return auswahl(rng, kopf("Welche lateinische Form passt?", tipps, erklaerung), v.formen[p], ablenker, { reiz: { art: "text", text: v.de[p], sprache: "de" } });
    }
    const form = v.formen[p];
    let ablenker;
    if (stufe === 1) {
      const andere = rng.auswahl(PERSONEN.filter((i) => i !== p && i !== q), 2);
      ablenker = [q, ...andere].map((i) => option(v.de[i], i === zahlWechsel(p) ? "numerus-verwechselt" : "person-verwechselt", endungsHinweis(form)));
    } else {
      const [, ...rest] = wahlDeutsch(rng, v, w, p, q);
      ablenker = rest.map((t) => option(t, t === v.de[q] ? "person-verwechselt" : "verb-verwechselt",
        t === v.de[q] ? endungsHinweis(form) : "Schau auf den Stamm: Welches Verb steckt in der Form?"));
    }
    const tipps = drei(
      "Trenne die Form in Stamm und Endung.",
      "Der Stamm sagt, was getan wird, die Endung sagt, wer es tut.",
      `Ordne die Endung von „${form}“ ein: -o oder -m, -s, -t, -mus, -tis, -nt.`,
    );
    const erklaerung = `„${form}“ ist die ${PERSON_NAME[p]} von „${v.inf}“: ${v.de[p]}.`;
    return auswahl(rng, kopf("Was bedeutet die Form?", tipps, erklaerung), v.de[p], ablenker, { reiz: { art: "text", text: form, sprache: "la" } });
  },
);

export const EINTRAEGE_2: readonly Katalogeintrag[] = [zuordnenVerb, bestimmen, bilden, uebersetzen];
