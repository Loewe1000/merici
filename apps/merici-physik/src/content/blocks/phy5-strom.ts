// Physik 5, Kapitel 2 „Stromkreise“ (docs/physik/plan/KATALOG-JG05-06.md, Abschnitte 2.1 bis 2.7). Rein qualitativ.
// Formate: Sortierkörbe, Zuordnen, Schaltplan (bauen, lesen, stellen), Erst vermuten, dann beobachten, Klassenchat.
import type { BlockDef, Content, ElektromagnetRegler, ElektromagnetSzene, Level, Rng, SchaltAufbau, SchaltFest, Step } from "../types";
import { klammern } from "../physik/elektromagnet";
import { nameMath } from "../physik/schaltplan";
import {
  BUCHSTABEN, bauenC, ergaenzenGap, leuchten, lam, lesenC, liste, mot, parallel, parallelBauen, reihe, reiheBauen, sch, stellenC, undOderBauen, undOderBild, zeichenKarte, zeige, zweigeBauen,
  type Bt,
} from "./phy5-strom-kit";
import { sb } from "./phy5-strom-bild";
import { phy5StromRest } from "./phy5-strom-rest";
import {
  aufgabe, block, einName, elektromagnetAblesen, elektromagnetBild, elektromagnetGap, koerbe, magnet, magnetBild, magnetGap, ordnenGemischt, pick, sample, shuffled, step, text, vorhersageSchritte, wahl, werHatRecht, zuordnen,
  type Falsch, type Gen, type KorbKarte, type RechtFall,
} from "./phy5-kit";

const n = nameMath;

/**
 * Schaltplan nur als Zeichnung: Lampen und Motoren ohne gelben Schein. Der Schein verriete, ob der Kreis geschlossen ist (Symbole Stufe 3)
 * und ob die Lampen in Reihe liegen (blasser) oder parallel (hell). animate: false = „keine Schein-Animation“ (schaltplan.tsx); das Feld ist
 * für den Fingerabdruck unsichtbar (INVISIBLE in registry.ts), die Statistik bleibt also erhalten.
 */
const zeigeOhneSchein = (aufbau: SchaltAufbau): Content => ({ ...zeige(aufbau), animate: false }) as unknown as Content;

// ---------------------------------------------------------------------------
// 2.1 stromkreis-bestandteile

const QUELLE = 0, VERBRAUCHER = 1, SCHALTER = 2, LEITUNG = 3;
const BT_KOERBE = ["Quelle", "Verbraucher", "Schalter", "Leitung"];
const BT_KARTEN: KorbKarte[] = [
  { text: "Batterie", korb: QUELLE }, { text: "Flachbatterie", korb: QUELLE }, { text: "Akku", korb: QUELLE }, { text: "Netzgerät", korb: QUELLE }, { text: "Fahrraddynamo", korb: QUELLE }, { text: "Solarzelle", korb: QUELLE },
  { text: "Glühlampe", korb: VERBRAUCHER }, { text: "Elektromotor", korb: VERBRAUCHER }, { text: "Klingel", korb: VERBRAUCHER }, { text: "Summer", korb: VERBRAUCHER }, { text: "Heizdraht im Toaster", korb: VERBRAUCHER }, { text: "Ventilator", korb: VERBRAUCHER },
  { text: "Kippschalter", korb: SCHALTER }, { text: "Taster", korb: SCHALTER }, { text: "Klingelknopf", korb: SCHALTER }, { text: "Druckknopf", korb: SCHALTER },
  { text: "Kabel", korb: LEITUNG }, { text: "Experimentierkabel", korb: LEITUNG }, { text: "Kupferdraht", korb: LEITUNG }, { text: "Netzkabel", korb: LEITUNG },
];
/** Rückmeldung je Karte: Erklärsatz zum Bauteil, am Ende eine Frage statt des Korbnamens (nennt nie die richtige Kategorie) */
const BT_FEHLER: Record<string, string> = {
  Solarzelle: "Die Solarzelle wandelt Licht in elektrische Energie um. Gibt sie diese Energie ab oder nimmt sie welche auf?",
  Akku: "Ein Akku wird zwar geladen. Treibt er eine Lampe an, gibt er aber Energie ab. Welche Aufgabe hat er dann?",
  Fahrraddynamo: "Der Fahrraddynamo wird gedreht und gibt dabei elektrische Energie ab. Welche Aufgabe hat ein Bauteil, das Energie abgibt?",
  Batterie: "Eine Batterie speichert Energie und gibt sie an den Stromkreis ab. Welche Aufgabe passt dazu?",
  Flachbatterie: "Eine Flachbatterie speichert Energie und gibt sie an den Stromkreis ab. Welche Aufgabe passt dazu?",
  Netzgerät: "Das Netzgerät gibt elektrische Energie an den Stromkreis ab. Welche Aufgabe passt dazu?",
  Glühlampe: "Die Glühlampe nimmt elektrische Energie auf und gibt Licht und Wärme ab. Welche Aufgabe passt dazu?",
  Elektromotor: "Der Elektromotor nimmt elektrische Energie auf und setzt etwas in Bewegung. Welche Aufgabe passt dazu?",
  Klingel: "Die Klingel nimmt elektrische Energie auf und macht Schall. Welche Aufgabe passt dazu?",
  Summer: "Der Summer nimmt elektrische Energie auf und macht einen Ton. Welche Aufgabe passt dazu?",
  "Heizdraht im Toaster": "Der Heizdraht nimmt elektrische Energie auf und wird heiß. Welche Aufgabe passt dazu?",
  Ventilator: "Der Ventilator nimmt elektrische Energie auf und bewegt die Luft. Welche Aufgabe passt dazu?",
  Kippschalter: "Ein Kippschalter liefert keine Energie und nutzt auch keine. Was kann man mit ihm am Stromkreis tun?",
  Taster: "Ein Taster liefert keine Energie und nutzt auch keine. Was bewirkt das Drücken im Stromkreis?",
  Klingelknopf: "Ein Klingelknopf liefert keine Energie und nutzt auch keine. Was bewirkt das Drücken im Stromkreis?",
  Druckknopf: "Ein Druckknopf liefert keine Energie und nutzt auch keine. Was bewirkt das Drücken im Stromkreis?",
  Kabel: "Ein Kabel liefert keine Energie und nutzt auch keine. Was tut es für die Bauteile?",
  Experimentierkabel: "Ein Experimentierkabel liefert keine Energie und nutzt auch keine. Was tut es für die Bauteile?",
  Kupferdraht: "Ein Kupferdraht liefert keine Energie und nutzt auch keine. Was tut er für die Bauteile?",
  Netzkabel: "Ein Netzkabel liefert keine Energie und nutzt auch keine. Was tut es für die Bauteile?",
};
const BT_AUFGABEN = [
  { links: "Batterie", rechts: "liefert die Energie für den Stromkreis" },
  { links: "Lampe", rechts: "wandelt elektrische Energie in Licht und Wärme um" },
  { links: "Schalter", rechts: "öffnet und schließt den Stromkreis" },
  { links: "Kabel", rechts: "verbindet die Bauteile miteinander" },
  { links: "Elektromotor", rechts: "wandelt elektrische Energie in Bewegung um" },
  { links: "Klingel", rechts: "wandelt elektrische Energie in Schall um" },
];
const BT_FRAGEN: { frage: string; richtig: string; falsch: Falsch[]; hint: string }[] = [
  { frage: "Was braucht jeder einfache Stromkreis mindestens?", richtig: "Quelle, Verbraucher und Leitungen", falsch: [{ text: "Quelle, Schalter und Leitungen", grund: "Was soll die Energie hier antreiben?" }, { text: "Schalter, Leitungen und Verbraucher", grund: "Was liefert hier Energie?" }, { text: "Quelle, Verbraucher und Schalter", grund: "Wie kommt die Energie zum Verbraucher?" }], hint: "Was liefert die Energie, was nutzt sie, und wie kommt sie dorthin?" },
  { frage: "Was ist in einer Taschenlampe die Quelle?", richtig: "die Batterie", falsch: [{ text: "die Glühlampe", grund: "Die Glühlampe nutzt die Energie, sie liefert keine." }, { text: "der Schalter", grund: "Der Schalter öffnet und schließt den Stromkreis, er liefert keine Energie." }, { text: "das Gehäuse", grund: "Das Gehäuse hält die Teile zusammen, Energie liefert es nicht." }], hint: "Welches Teil liefert die Energie?" },
  { frage: "Was ist in einer Taschenlampe der Verbraucher?", richtig: "die Glühlampe", falsch: [{ text: "die Batterie", grund: "Die Batterie liefert die Energie, sie nutzt sie nicht." }, { text: "der Schalter", grund: "Der Schalter schaltet ein und aus, er wandelt keine Energie um." }, { text: "das Gehäuse", grund: "Das Gehäuse hält die Teile zusammen, es wandelt keine Energie um." }], hint: "Welches Teil wandelt die Energie in Licht um?" },
  { frage: "Was ist beim Fahrradlicht die Quelle?", richtig: "der Dynamo", falsch: [{ text: "das Rücklicht", grund: "Das Rücklicht nutzt die elektrische Energie, es liefert sie nicht." }, { text: "das Vorderrad", grund: "Das Rad wird gedreht. Wo entsteht die elektrische Energie?" }, { text: "der Lenker", grund: "Der Lenker gehört nicht zum Stromkreis." }], hint: "Welches Teil liefert die elektrische Energie?" },
  { frage: "Was ist bei einer Türklingel der Verbraucher?", richtig: "die Klingel selbst", falsch: [{ text: "der Klingelknopf", grund: "Der Knopf schaltet nur ein, den Ton macht er nicht." }, { text: "die Leitung", grund: "Die Leitung verbindet nur, einen Ton macht sie nicht." }, { text: "die Haustür", grund: "Die Haustür gehört nicht zum Stromkreis." }], hint: "Welches Teil macht den Ton?" },
  { frage: "Welches Bauteil muss nicht in jedem Stromkreis vorkommen?", richtig: "der Schalter", falsch: [{ text: "die Quelle", grund: "Ohne Quelle gibt es keine Energie für den Stromkreis." }, { text: "der Verbraucher", grund: "Ohne Verbraucher wird die Energie nicht genutzt." }, { text: "die Leitung", grund: "Ohne Leitung sind die Bauteile nicht verbunden." }], hint: "Was würde passieren, wenn du eines dieser Bauteile weglässt?" },
  { frage: "Du schiebst bei einer Taschenlampe den Knopf nach vorn. Das Licht geht an. Was hast du getan?", richtig: "Du hast den Stromkreis geschlossen.", falsch: [{ text: "Du hast Strom in die Lampe gefüllt.", grund: "Strom ist kein Stoff, den man einfüllt. Was ändert sich im Stromkreis?" }, { text: "Du hast die Batterie neu aufgeladen.", grund: "Ein Knopf lädt nichts auf. Was geschieht mit der Lücke im Stromkreis?" }, { text: "Du hast die Leitung länger gemacht.", grund: "Die Leitung bleibt gleich. Was geschieht mit der Lücke im Stromkreis?" }], hint: "Was geschieht mit der Lücke im Stromkreis, wenn du den Knopf schiebst?" },
];
const BT_FEHLT: { text: string; fehlt: number }[] = [
  { text: "{n} baut einen Stromkreis aus einer Lampe, einem Schalter und zwei Kabeln. Die Lampe bleibt dunkel.", fehlt: QUELLE },
  { text: "{n} hat eine Klingel, einen Taster als Schalter und Kabel verbunden. Die Klingel bleibt stumm, wenn man den Taster drückt.", fehlt: QUELLE },
  { text: "Ein Spielzeugauto hat einen Motor, einen Schalter und Kabel. Es fährt nicht.", fehlt: QUELLE },
  { text: "Im Versuch sind ein Elektromotor, ein Schalter und Kabel verbunden. Der Motor dreht sich nicht.", fehlt: QUELLE },
  { text: "{n} legt Batterie, Schalter und Kabel bereit. Damit soll etwas leuchten.", fehlt: VERBRAUCHER },
  { text: "Eine Flachbatterie, ein Schalter und Kabel liegen bereit. Damit soll etwas klingeln.", fehlt: VERBRAUCHER },
  { text: "{n} hat Batterie, zwei Kabel und einen Taster als Schalter. Damit soll sich etwas bewegen.", fehlt: VERBRAUCHER },
  { text: "Auf dem Tisch liegen Batterie, Schalter und Kabel. Damit soll etwas Schall machen.", fehlt: VERBRAUCHER },
  { text: "Auf dem Tisch liegen eine Batterie, eine Lampe und ein Schalter. Die Lampe bleibt dunkel.", fehlt: LEITUNG },
  { text: "{n} legt Batterie, Motor und Schalter auf den Tisch. Der Motor steht still.", fehlt: LEITUNG },
  { text: "Batterie, Klingel und ein Taster als Schalter liegen bereit. Die Klingel bleibt stumm.", fehlt: LEITUNG },
  { text: "{n} hat Batterie, Lampe und Schalter in eine Reihe gelegt. Die Lampe bleibt dunkel.", fehlt: LEITUNG },
];
const BT_AUFGABE_OPT = ["Es liefert die Energie.", "Es nutzt die Energie.", "Es schaltet ein und aus.", "Es verbindet die Bauteile."];
const BT_AUFGABE_GRUND = [
  "Die Energie liefert schon ein Bauteil im Kreis. Was fehlt noch?",
  "Die Energie nutzt schon ein Bauteil im Kreis. Was fehlt noch?",
  "Das Ein- und Ausschalten übernimmt schon ein Bauteil im Kreis. Was fehlt noch?",
  "Die Kabel sind schon da. Was fehlt noch?",
];
const BT_FEHLT_NAMEN = ["eine Quelle (zum Beispiel eine Batterie)", "ein Verbraucher (zum Beispiel eine Lampe)", "ein Schalter", "Leitungen (Kabel)"];

function bestandteile(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const fehler = Object.fromEntries(BT_KARTEN.map((k) => [k.text, BT_FEHLER[k.text] ?? `„${k.text}“ liegt in der falschen Kategorie. Wozu dient dieses Bauteil im Stromkreis?`]));
    return aufgabe(null, [step("Sortiere die Bauteile nach ihrer Aufgabe im Stromkreis.", [sb({ art: "bauteile", geraet: pick(rng, ["lampe", "motor", "klingel"] as const) }), koerbe(rng, BT_KOERBE, BT_KARTEN, 7, fehler)],
      "Was liefert Energie, was nutzt sie, was schaltet, was verbindet?", "Eine Quelle gibt elektrische Energie ab. Ein Verbraucher nimmt sie auf. Der Schalter öffnet und schließt den Stromkreis. Die Leitungen verbinden alles.")], "bestandteile 1");
  }
  if (level === 2) {
    const ps = sample(rng, BT_AUFGABEN, 4);
    const f = pick(rng, BT_FRAGEN);
    return aufgabe(null, [
      step("Ordne jedem Bauteil seine Aufgabe zu.", [zuordnen(rng, ps)], "Überlege, was das Bauteil im Stromkreis tut.", ps.map((p) => `${p.links}: ${p.rechts}`).join(". ") + "."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig.replace(/\.$/, "") + "."),
    ], `bestandteile 2 ${ps.map((p) => p.links).join(",")} ${f.frage}`);
  }
  const fall = pick(rng, BT_FEHLT);
  const name = einName(rng);
  const andere = [0, 1, 2, 3].filter((k) => k !== fall.fehlt);
  return aufgabe("Mit diesem Stromkreis stimmt etwas nicht.", [
    step("Welches Bauteil fehlt?", [text(fall.text.replace("{n}", name)), sb({ art: "bauteile", geraet: /Klingel/.test(fall.text) ? "klingel" : /Motor|Ventilator|Spielzeugauto/.test(fall.text) ? "motor" : "lampe", fehlt: fall.fehlt as 0 | 1 | 2 | 3 }), wahl(rng, BT_FEHLT_NAMEN[fall.fehlt]!, andere.map((k) => ({ text: BT_FEHLT_NAMEN[k]!, grund: "Das ist in diesem Stromkreis schon vorhanden." })))],
      "Vergleiche mit den vier Bestandteilen: Quelle, Verbraucher, Schalter, Leitungen. Was wird nicht genannt?", `${fall.fehlt === LEITUNG ? "Es fehlen" : "Es fehlt"} ${BT_FEHLT_NAMEN[fall.fehlt]}.`),
    step("Welche Aufgabe hat das fehlende Bauteil?", [wahl(rng, BT_AUFGABE_OPT[fall.fehlt]!, andere.map((k) => ({ text: BT_AUFGABE_OPT[k]!, grund: BT_AUFGABE_GRUND[k]! })))],
      "Welche Aufgabe übernimmt noch kein Bauteil im Stromkreis?", BT_AUFGABE_OPT[fall.fehlt]!),
  ], `bestandteile 3 ${fall.text.slice(0, 40)} ${name}`);
}

// ---------------------------------------------------------------------------
// 2.1 stromkreis-geschlossen

const INTROS_KREIS = [
  "{n} hat einen Stromkreis aufgebaut.", "{n} zeigt dir einen Versuchsaufbau.", "Im Physikraum steht dieser Stromkreis.", "{n} und eine Mitschülerin untersuchen diesen Stromkreis.",
  "Das ist der Schaltplan von {n}.", "{n} hat diesen Stromkreis in der Lerngruppe gezeichnet.",
];

function zufallsReihe(rng: Rng, lampen: number, schalter: number, offenMax: number): Bt[] {
  const sw = Array.from({ length: schalter }, (_, i) => sch(schalter === 1 ? "S" : `S_${i + 1}`, true));
  const la = Array.from({ length: lampen }, (_, i) => lam(lampen === 1 ? "L" : `L_${i + 1}`));
  const alle = shuffled(rng, [...sw, ...la]);
  const offen = shuffled(rng, sw.map((_, i) => i)).slice(0, offenMax);
  offen.forEach((i) => { sw[i]!.zu = false; });
  return alle;
}

const URSACHEN = ["Der Schalter ist offen.", "Die Lampe ist herausgedreht.", "Eine Leitung fehlt."];
const URSACHE_FOLGE = [
  { richtig: "Den Schalter schließen.", falsch: ["Die Lampe herausdrehen.", "Das Kabel durchschneiden."] },
  { richtig: "Die Lampe wieder eindrehen.", falsch: ["Den Schalter öffnen.", "Die Batterie herausnehmen."] },
  { richtig: "Die fehlende Leitung anschließen.", falsch: ["Den Schalter öffnen.", "Die Lampe herausdrehen."] },
];

function geschlossen(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  const intro = pick(rng, INTROS_KREIS).replace("{n}", name);
  if (level === 1) {
    const lampen = pick(rng, [1, 1, 2]);
    const schalter = pick(rng, [1, 1, 2]);
    const teile = zufallsReihe(rng, lampen, schalter, pick(rng, [0, 1]));
    const a = reihe(teile);
    const an = leuchten(a);
    const zuTxt = teile.filter((t) => t.art === "schalter").map((t) => `${n(t.name!)} ${t.zu ? "geschlossen" : "offen"}`);
    void zuTxt;
    return aufgabe(intro, [step("Schau dir den Schaltplan an. Welche Lampen leuchten? Tippe sie an.", [lesenC(a)],
      "Verfolge den Weg des Stroms von der Batterie durch jedes Bauteil und zurück. Ist der Weg überall frei?", an.length ? "Der Stromkreis ist geschlossen, also fließt Strom und die Lampen leuchten." : "Der Stromkreis ist unterbrochen, also fließt kein Strom und keine Lampe leuchtet.")],
    `geschlossen 1 ${teile.map((t) => `${t.name}${t.zu ? "z" : ""}`).join("")} ${name}`);
  }
  if (level === 2) {
    const ursache = pick(rng, [0, 1]);
    const lampen = pick(rng, [1, 2]);
    const la = Array.from({ length: lampen }, (_, i) => lam(lampen === 1 ? "L" : `L_${i + 1}`));
    const extra = ursache === 0 || rng() < 0.4 ? [sch("S", ursache !== 0)] : [];
    const teile = shuffled(rng, [...la, ...extra]);
    if (ursache === 1) pick(rng, teile.filter((t) => t.art === "lampe")).weg = true;
    const sw = teile.find((t) => t.art === "schalter");
    if (ursache === 0 && sw) sw.zu = false;
    const a = reihe(teile, ursache === 2 ? pick(rng, Array.from({ length: teile.length + 1 }, (_, i) => i)) : -1);
    return aufgabe(`${intro} Keine Lampe leuchtet.`, [
      step("Was hat den Stromkreis unterbrochen?", [zeige(a), wahl(rng, URSACHEN[ursache]!, URSACHEN.filter((_, i) => i !== ursache))],
        "Verfolge im Bild den Weg des Stroms. An welchem Bauteil kommt er nicht weiter?", `${URSACHEN[ursache]!} Dadurch ist der Stromkreis nicht geschlossen.`),
      ursache === 2
        ? step("Was musst du tun, damit die Lampen leuchten?", [wahl(rng, URSACHE_FOLGE[ursache]!.richtig, URSACHE_FOLGE[ursache]!.falsch)], "Der Stromkreis muss wieder geschlossen werden.", URSACHE_FOLGE[ursache]!.richtig)
        : step(lampen === 1 ? "Repariere den Stromkreis, sodass die Lampe leuchtet." : "Repariere den Stromkreis, sodass die Lampen leuchten.",
          [stellenC(a, la.map((l) => l.name!), ursache === 0 ? "schalter" : "lampen")], "Welches Bauteil hat den Stromkreis unterbrochen? Was musst du damit tun?", URSACHE_FOLGE[ursache]!.richtig),
    ], `geschlossen 2 ${ursache} ${teile.map((t) => `${t.name}${t.weg ? "w" : ""}`).join("")} ${name}`);
  }
  // Stufe 3: Erst vermuten, dann beobachten
  const k = pick(rng, [2, 3]);
  const sw = Array.from({ length: k }, (_, i) => sch(`S_${i + 1}`, true));
  const andereOffen = rng() < 0.5 ? pick(rng, sw.slice(1)) : null;
  sw[0]!.zu = false;
  if (andereOffen) andereOffen.zu = false;
  const la = pick(rng, [[lam("L")], [lam("L_1"), lam("L_2")]]);
  const teile = shuffled(rng, [...sw, ...la]);
  const vorher = reihe(teile);
  const nachher = reihe(teile.map((t) => (t.name === "S_1" ? { ...t, zu: true } : t)));
  const leuchtet = !andereOffen;
  const offene = sw.filter((s) => !s.zu).map((s) => n(s.name!));
  const mehr = la.length > 1 ? "Die Lampen leuchten" : "Die Lampe leuchtet";
  return aufgabe(intro, vorhersageSchritte({
    frage: `Im Stromkreis liegen ${k} Schalter in Reihe. Offen ${offene.length > 1 ? "sind" : "ist"} ${liste(offene)}. Du schließt ${n("S_1")}. Leuchten die Lampen danach?`,
    situation: [zeige(vorher)],
    vermutungen: ["Ja, sie leuchten.", "Nein, sie bleiben dunkel."],
    richtig: leuchtet ? 0 : 1,
    beobachtung: leuchtet ? `${mehr}.` : la.length > 1 ? "Die Lampen bleiben dunkel." : "Die Lampe bleibt dunkel.",
    beobachtungBild: [zeige(nachher)],
    warum: "Warum ist das so?",
    erklaerung: wahl(rng, leuchtet ? "Jetzt ist der Stromkreis überall geschlossen." : "Ein Schalter ist noch offen, der Stromkreis bleibt unterbrochen.", leuchtet
      ? [{ text: "Ein Schalter genügt, um den Stromkreis zu schließen.", grund: "Bei Schaltern in Reihe muss jeder Schalter geschlossen sein." }, { text: "Der Strom fließt am Schalter vorbei, er muss nicht geschlossen sein.", grund: "Der Strom kann nur durch einen geschlossenen Schalter fließen." }]
      : [{ text: "Ein geschlossener Schalter genügt, damit der Strom fließt.", grund: "Bei Schaltern in Reihe muss jeder Schalter geschlossen sein, sonst ist der Kreis offen." }, { text: "Die Lampe ist defekt und kann nicht leuchten.", grund: "Hier liegt es nicht an der Lampe: Ein offener Schalter unterbricht den Stromkreis." }]),
    hint: "Der Strom muss auf seinem Weg durch jeden Schalter hindurch.",
    explanation: leuchtet ? "Alle Schalter sind geschlossen, der Weg des Stroms ist frei." : "Ein offener Schalter in der Reihe unterbricht den ganzen Stromkreis.",
  }), `geschlossen 3 ${k} ${andereOffen?.name ?? "-"} ${la.length} ${teile.map((t) => t.name).join("")}`);
}

// ---------------------------------------------------------------------------
// 2.1 stromkreis-aufbauen

const LICHT_KONTEXT = [
  "eine Taschenlampe", "ein Fahrradlicht", "ein Nachtlicht", "eine Zeltlampe", "eine Laterne für Sankt Martin", "ein Puppenhaus mit Licht",
  "eine Lampe für ein Modellhaus", "einen Leuchtturm im Schuhkarton", "eine Stirnlampe", "ein Spielzeugauto mit Licht",
];
const MOTOR_KONTEXT = ["ein Modellauto", "einen kleinen Ventilator", "ein Spielzeugboot", "einen Modellhubschrauber", "einen Rührstab für Kakao"];

function aufbauen(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  const motor = rng() < 0.3;
  const ger = motor ? mot("M") : lam("L");
  const kontext = motor ? pick(rng, MOTOR_KONTEXT) : pick(rng, LICHT_KONTEXT);
  const geraet = motor ? "den Motor" : "die Lampe", wirkt = motor ? "läuft" : "leuchtet";
  if (level === 1) {
    return aufgabe(`${name} baut ${kontext}.`, [step(`Baue einen Stromkreis: Die Batterie ${n("B")} soll ${geraet} ${n(ger.name!)} versorgen, sodass ${geraet === "den Motor" ? "er" : "sie"} ${wirkt}. Setze die Bauteile aus der Leiste ins Raster und verbinde sie.`,
      [bauenC(reiheBauen([ger]))], "Der Strom fließt im Kreis: von der Batterie zum Gerät und zurück zur Batterie.", "Der Stromkreis ist geschlossen. So fließt Strom durch das Gerät.")], `aufbauen 1 ${kontext}`);
  }
  if (level === 2) {
    const teile = rng() < 0.5 ? [sch("S"), ger] : [ger, sch("S")];
    return aufgabe(`${name} baut ${kontext}. Das Gerät soll sich ein- und ausschalten lassen.`, [step(`Baue den Stromkreis mit Batterie ${n("B")}, Schalter ${n("S")} und ${motor ? "Motor" : "Lampe"} ${n(ger.name!)}. Mit dem Schalter schaltest du ${geraet} an und aus.`,
      [bauenC(reiheBauen(teile))], "Der Schalter gehört in den Stromkreis, genau wie das Gerät.", "Bei geschlossenem Schalter ist der Stromkreis geschlossen. Öffnest du ihn, ist der Kreis unterbrochen.")], `aufbauen 2 ${kontext} ${teile[0]!.name}`);
  }
  const art = pick(rng, ["reihe", "parallel", "einzel", "zweig", "reihe2", "motor"] as const);
  const kontext3 = art === "motor" ? pick(rng, ["ein Modell mit Lampe und Motor", "ein Modellauto mit Licht", "einen Ventilator mit Lampe", "ein Karussell mit Licht"])
    : pick(rng, ["einen Versuch mit zwei Lampen", "ein Modell mit zwei Lampen", "eine Prüfstrecke mit zwei Lampen", "ein Lichtermodell mit zwei Lampen"]);
  const [B, S, L1, L2, S1, S2] = [n("B"), n("S"), n("L_1"), n("L_2"), n("S_1"), n("S_2")];
  if (art === "reihe" || art === "parallel") {
    const gap = art === "reihe" ? reiheBauen([sch("S"), lam("L_1"), lam("L_2")]) : parallelBauen(["L_1", "L_2"], true);
    const beschr = art === "reihe" ? "Die beiden Lampen liegen hintereinander in einem Stromkreis." : "Jede Lampe hat ihren eigenen Weg zur Batterie.";
    return aufgabe(`${name} baut ${kontext3}.`, [
      step(`Baue den Stromkreis mit Batterie ${B}, Schalter ${S} und den Lampen ${L1} und ${L2}. ${beschr} Der Schalter schaltet beide Lampen zusammen.`, [bauenC(gap)],
        art === "reihe" ? "Es gibt nur einen Weg für den Strom, er führt nacheinander durch alle Teile." : "Der Weg teilt sich: Jede Lampe hängt mit beiden Seiten an der Batterie.", art === "reihe" ? "Alle Teile liegen nacheinander in einem Kreis." : "Jede Lampe hängt mit beiden Seiten an der Batterie."),
      step("Du drehst eine der beiden Lampen aus der Fassung. Was passiert mit der anderen Lampe?", [wahl(rng, art === "reihe" ? "Sie geht auch aus." : "Sie leuchtet weiter.", art === "reihe" ? ["Sie leuchtet weiter.", "Sie leuchtet heller als vorher."] : ["Sie geht auch aus.", "Sie leuchtet nur noch ganz schwach."])],
        "Wohin kann der Strom fließen, wenn eine Lampe fehlt?", art === "reihe" ? "Der einzige Stromkreis ist unterbrochen." : "Die zweite Lampe hat ihren eigenen Stromkreis."),
    ], `aufbauen 3 ${art} ${kontext3}`);
  }
  if (art === "einzel") {
    const offen = pick(rng, [1, 2] as const);
    const [Lo, Lz, So, Sz] = offen === 1 ? [L1, L2, S1, S2] : [L2, L1, S2, S1];
    return aufgabe(`${name} baut ${kontext3}.`, [
      step(`Baue den Stromkreis mit Batterie ${B}, den Lampen ${L1} und ${L2} und den Schaltern ${S1} und ${S2}. Jede Lampe hat ihren eigenen Weg zur Batterie. ${S1} schaltet ${L1}, ${S2} schaltet ${L2}.`,
        [bauenC(zweigeBauen([[lam("L_1"), sch("S_1")], [lam("L_2"), sch("S_2")]]))],
        "Jede Lampe hat ihren eigenen Weg. Wo muss ihr Schalter liegen, damit er nur diese Lampe schaltet?", "Jede Lampe hängt mit beiden Seiten an der Batterie. Ihr Schalter liegt im selben Weg wie die Lampe."),
      step(`Du öffnest den Schalter ${So} und lässt ${Sz} geschlossen. Was passiert?`, [wahl(rng, `${Lo} geht aus, ${Lz} leuchtet weiter.`, ["Beide Lampen gehen aus.", `${Lz} geht aus, ${Lo} leuchtet weiter.`])],
        `Welche Lampe liegt im Weg von ${So}? Ist der Weg der anderen Lampe noch geschlossen?`, `${So} unterbricht nur den Weg von ${Lo}. ${Lz} bildet mit der Batterie weiter einen geschlossenen Stromkreis.`),
    ], `aufbauen 3 ${art} ${offen} ${kontext3}`);
  }
  if (art === "zweig") {
    const mitS = pick(rng, [1, 2] as const);
    const [Lm, Lo] = mitS === 1 ? [L1, L2] : [L2, L1];
    const zweige = mitS === 1 ? [[lam("L_1"), sch("S")], [lam("L_2")]] : [[lam("L_1")], [lam("L_2"), sch("S")]];
    return aufgabe(`${name} baut ${kontext3}.`, [
      step(`Baue den Stromkreis mit Batterie ${B}, den Lampen ${L1} und ${L2} und dem Schalter ${S}. Jede Lampe hat ihren eigenen Weg zur Batterie. Der Schalter ${S} liegt nur im Weg von ${Lm}.`,
        [bauenC(zweigeBauen(zweige))],
        `Jede Lampe hat ihren eigenen Weg. In welchem Weg liegt der Schalter?`, `Der Schalter liegt im Weg von ${Lm}. ${Lo} hängt ohne Schalter an der Batterie.`),
      step(`Du öffnest den Schalter ${S}. Was passiert?`, [wahl(rng, `${Lo} leuchtet weiter, ${Lm} geht aus.`, ["Beide Lampen gehen aus.", `${Lm} leuchtet weiter, ${Lo} geht aus.`])],
        `In welchem Weg liegt der Schalter? Ist der andere Weg noch geschlossen?`, `${S} unterbricht nur den Weg von ${Lm}. ${Lo} hat mit der Batterie weiter einen geschlossenen Stromkreis.`),
    ], `aufbauen 3 ${art} ${mitS} ${kontext3}`);
  }
  if (art === "reihe2") {
    const offen = pick(rng, [1, 2] as const);
    const [So, Sz] = offen === 1 ? [S1, S2] : [S2, S1];
    return aufgabe(`${name} baut ${kontext3}.`, [
      step(`Baue den Stromkreis mit Batterie ${B}, den Schaltern ${S1} und ${S2} und den Lampen ${L1} und ${L2}. Alle Teile liegen hintereinander in einem Stromkreis.`,
        [bauenC(reiheBauen([sch("S_1"), lam("L_1"), sch("S_2"), lam("L_2")]))],
        "Es gibt nur einen Weg für den Strom, er führt nacheinander durch alle Teile.", "Alle Teile liegen nacheinander in einem Kreis."),
      step(`Du öffnest den Schalter ${So} und lässt ${Sz} geschlossen. Was passiert?`, [wahl(rng, "Beide Lampen gehen aus.", [`Nur ${L1} geht aus, ${L2} leuchtet weiter.`, `Nur ${L2} geht aus, ${L1} leuchtet weiter.`])],
        "Wie viele Wege hat der Strom? Was geschieht mit diesem Weg, wenn ein Schalter offen ist?", `Es gibt nur einen Weg. Ein offener Schalter unterbricht ihn für beide Lampen.`),
    ], `aufbauen 3 ${art} ${offen} ${kontext3}`);
  }
  const M = n("M"), L = n("L");
  const gap = parallelBauen([lam("L"), mot("M")], true);
  return aufgabe(`${name} baut ${kontext3}.`, [
    step(`Baue den Stromkreis mit Batterie ${B}, Schalter ${S}, Lampe ${L} und Motor ${M}. Lampe und Motor haben jeweils ihren eigenen Weg zur Batterie. Der Schalter schaltet beide.`,
      [bauenC({ ...gap, szenarien: gap.szenarien!.filter((sz) => !sz.weg?.includes("M")) })],
      "Der Weg teilt sich: Lampe und Motor hängen mit beiden Seiten an der Batterie.", "Lampe und Motor liegen nebeneinander. Der Schalter sitzt im gemeinsamen Teil vor der Verzweigung."),
    step(`Du drehst die Lampe ${L} aus der Fassung. Was passiert mit dem Motor ${M}?`, [wahl(rng, "Er läuft weiter.", ["Er bleibt auch stehen.", "Er läuft nur noch ganz langsam."])],
      "Wohin kann der Strom fließen, wenn die Lampe fehlt?", "Der Motor hat seinen eigenen Stromkreis."),
  ], `aufbauen 3 ${art} ${kontext3}`);
}

// ---------------------------------------------------------------------------
// 2.1 stromkreis-sprache

const ALLTAG = 0, FACH = 1;
const SPRACHE: KorbKarte[] = [
  { text: "Der Strom ist alle.", korb: ALLTAG }, { text: "Die Lampe schluckt Strom.", korb: ALLTAG }, { text: "Der Akku hat keinen Saft mehr.", korb: ALLTAG }, { text: "Das Handy zieht Strom aus der Steckdose.", korb: ALLTAG },
  { text: "Der Fön frisst Strom.", korb: ALLTAG }, { text: "Mach mal den Strom aus.", korb: ALLTAG }, { text: "Das Licht braucht Strom.", korb: ALLTAG },
  { text: "Durch die Lampe fließt ein elektrischer Strom.", korb: FACH }, { text: "Die Lampe wandelt elektrische Energie in Licht und Wärme um.", korb: FACH }, { text: "Der Stromkreis ist geschlossen.", korb: FACH },
  { text: "Der Schalter öffnet den Stromkreis.", korb: FACH }, { text: "Die Batterie liefert Energie für den Stromkreis.", korb: FACH }, { text: "Der Motor wandelt elektrische Energie in Bewegung um.", korb: FACH },
  { text: "Der Stromkreis ist unterbrochen.", korb: FACH }, { text: "Im Akku ist keine Energie mehr gespeichert.", korb: FACH },
];
const SPRACHE_FEHLER: Record<string, string> = {
  "Der Strom ist alle.": "Wird Strom wirklich aufgebraucht? Was geht stattdessen zu Ende?",
  "Die Lampe schluckt Strom.": "Bleibt der Strom im Kreis erhalten? Was macht die Lampe mit der Energie?",
  "Der Akku hat keinen Saft mehr.": "Was ist mit „Saft“ eigentlich gemeint? Sag es mit einem Fachwort.",
  "Das Handy zieht Strom aus der Steckdose.": "Was nimmt das Handy beim Laden wirklich auf?",
  "Der Fön frisst Strom.": "Kann ein Gerät Strom fressen? Was passiert mit der elektrischen Energie?",
  "Mach mal den Strom aus.": "Was machst du am Schalter mit dem Stromkreis?",
  "Das Licht braucht Strom.": "Passt der Satz so in ein Physikheft? Wie müsste er genauer heißen?",
};
const SPRACHE_FEHLER_ALLE: Record<string, string> = Object.fromEntries(SPRACHE.map((k) => [k.text, `„${k.text}“ ${SPRACHE_FEHLER[k.text] ?? "Würdest du das im Physikunterricht genauso sagen? Was fließt, was wird umgewandelt?"}`]));
const UMFORMEN: { alltag: string; richtig: string; falsch: Falsch[] }[] = [
  { alltag: "Die Lampe schluckt Strom.", richtig: "Die Lampe wandelt elektrische Energie in Licht und Wärme um.", falsch: [{ text: "Die Lampe schluckt den Strom, danach ist keiner mehr da.", grund: "Der Strom fließt im Kreis und bleibt erhalten. Nur die Energie wird umgewandelt." }, { text: "Die Lampe erzeugt aus dem Strom neuen Strom und Licht.", grund: "Eine Lampe erzeugt keinen Strom. Sie wandelt Energie in Licht und Wärme um." }] },
  { alltag: "Der Strom ist alle.", richtig: "Die Batterie hat keine Energie mehr, die sie abgeben kann.", falsch: [{ text: "Der Strom in der Batterie ist aufgebraucht und weg.", grund: "Strom wird nicht aufgebraucht. Was zu Ende geht, ist die gespeicherte Energie." }, { text: "Der Strom ist aus der Batterie in die Luft entwichen.", grund: "Strom entweicht nicht. Die Batterie kann nur keine Energie mehr abgeben." }] },
  { alltag: "Das Handy zieht Strom.", richtig: "Das Handy nimmt beim Laden Energie auf und speichert sie im Akku.", falsch: [{ text: "Das Handy saugt beim Laden Strom auf und behält ihn im Akku.", grund: "Der Strom bleibt nicht im Handy, er fließt im Kreis. Der Akku speichert Energie." }, { text: "Das Handy zieht den Strom aus der Luft in den Akku.", grund: "Der Strom fließt im Stromkreis durch das Ladekabel, nicht durch die Luft." }] },
  { alltag: "Das Licht braucht Strom.", richtig: "Die Lampe leuchtet, wenn ein elektrischer Strom durch sie fließt.", falsch: [{ text: "Die Lampe leuchtet, weil der Strom in ihr aufgebraucht wird.", grund: "Der Strom wird nicht aufgebraucht, er fließt durch die Lampe weiter im Kreis." }, { text: "Das Licht kommt fertig aus der Steckdose in die Lampe.", grund: "Das Licht entsteht in der Lampe, wenn Energie umgewandelt wird." }] },
  { alltag: "Mach mal den Strom aus.", richtig: "Du öffnest den Stromkreis, dann fließt kein Strom mehr.", falsch: [{ text: "Du leerst den Strom aus dem Kabel, dann ist er weg.", grund: "Im Kabel ist kein Strom gespeichert. Der Schalter unterbricht den Kreis." }, { text: "Du nimmst der Batterie ihre Energie weg, dann ist sie leer.", grund: "Die Batterie behält ihre Energie. Der Schalter öffnet nur den Kreis." }] },
  { alltag: "Der Akku hat keinen Saft mehr.", richtig: "Im Akku ist keine Energie mehr gespeichert.", falsch: [{ text: "Im Akku ist kein Strom mehr gespeichert, er ist aufgebraucht.", grund: "Strom wird nicht gespeichert, er fließt. Gespeichert ist Energie." }, { text: "Im Akku fließt kein Strom mehr, deshalb ist er kaputt.", grund: "Leer heißt nicht kaputt: Nur die gespeicherte Energie ist aufgebraucht." }] },
  { alltag: "Die Heizung frisst Strom.", richtig: "Die Heizung wandelt elektrische Energie in Wärme um.", falsch: [{ text: "Die Heizung macht aus dem Strom Wärme, der Strom ist dann weg.", grund: "Der Strom ist nicht weg, er fließt im Kreis weiter. Umgewandelt wird Energie." }, { text: "Die Heizung erzeugt Strom und wird davon warm.", grund: "Eine Heizung erzeugt keinen Strom. Sie bekommt elektrische Energie und gibt Wärme ab." }] },
  { alltag: "Die Batterie gibt Strom ab, bis nichts mehr drin ist.", richtig: "Die Batterie gibt Energie ab, bis ihr gespeicherter Vorrat aufgebraucht ist.", falsch: [{ text: "Die Batterie gibt Strom ab, bis aller Strom in ihr aufgebraucht ist.", grund: "Strom ist nicht in der Batterie gespeichert. Aufgebraucht wird die gespeicherte Energie." }, { text: "Die Batterie gibt Energie ab, bis sie ausgelaufen und leer ist.", grund: "Eine Batterie läuft nur bei einem Defekt aus. Normal ist ihr Energievorrat aufgebraucht." }] },
  { alltag: "Der Fernseher braucht viel Strom.", richtig: "Der Fernseher wandelt viel elektrische Energie in Licht und Schall um.", falsch: [{ text: "Der Fernseher schluckt viel Strom und zeigt damit Bilder.", grund: "Strom wird nicht aufgebraucht. Der Fernseher wandelt Energie um." }, { text: "Der Fernseher erzeugt Strom aus Licht und Schall.", grund: "Es ist umgekehrt: Er wandelt elektrische Energie in Licht und Schall um." }] },
  { alltag: "Der Lautsprecher braucht Strom zum Spielen.", richtig: "Der Lautsprecher wandelt elektrische Energie in Schall um.", falsch: [{ text: "Der Lautsprecher schluckt den Strom und gibt dafür Schall ab.", grund: "Der Strom fließt im Kreis weiter. Die Energie wird in Schall umgewandelt." }, { text: "Der Lautsprecher erzeugt Strom aus dem Schall.", grund: "Es ist umgekehrt: Aus elektrischer Energie wird Schall." }] },
];
const SPRACHE_WORT: { satz: string; richtig: string; falsch: string[]; erklaerung: string }[] = [
  { satz: "Die Lampe schluckt den Strom und leuchtet.", richtig: "schluckt", falsch: ["leuchtet", "Lampe"], erklaerung: "Strom wird nicht geschluckt. Die Lampe wandelt Energie um." },
  { satz: "Der Fön frisst Strom und wird heiß.", richtig: "frisst", falsch: ["heiß", "Fön"], erklaerung: "Ein Gerät frisst keinen Strom. Es wandelt elektrische Energie um." },
  { satz: "Das Handy zieht Strom aus der Steckdose.", richtig: "zieht", falsch: ["Handy", "Steckdose"], erklaerung: "Das Handy nimmt beim Laden Energie auf. Der Strom fließt im Kreis." },
  { satz: "Der Akku hat keinen Saft mehr.", richtig: "Saft", falsch: ["Akku", "keinen"], erklaerung: "Gemeint ist: Im Akku ist keine Energie mehr gespeichert." },
  { satz: "Der Strom ist alle, die Lampe geht aus.", richtig: "alle", falsch: ["Lampe", "aus"], erklaerung: "Strom wird nicht aufgebraucht. Die gespeicherte Energie ist zu Ende." },
  { satz: "Der Motor schluckt Energie und dreht sich.", richtig: "schluckt", falsch: ["Motor", "dreht"], erklaerung: "Energie wird nicht geschluckt, sondern umgewandelt." },
];
const SPRACHE_RECHT: RechtFall[] = [
  { thema: "Leere Batterie", richtig: "Eine leere Batterie hat keine Energie mehr zum Abgeben.", falsch: "In der leeren Batterie ist der Strom aufgebraucht.", grund: "Gespeichert ist Energie, und die ist abgegeben.", falscheGruende: [{ text: "Strom wird in der Batterie nach und nach aufgebraucht, bis keiner mehr da ist.", grund: "Strom wird nicht aufgebraucht. Er fließt im Kreis, nur die gespeicherte Energie nimmt ab." }, { text: "Die Batterie speichert Strom wie ein Tank, und der Tank ist jetzt leer.", grund: "Strom wird nicht gespeichert, er fließt nur im geschlossenen Kreis. Gespeichert ist Energie." }], irrtum: "Der Strom wird nicht aufgebraucht. Die gespeicherte Energie der Batterie ist abgegeben." },
  { thema: "Die Lampe im Stromkreis", richtig: "Die Lampe wandelt Energie um, der Strom fließt weiter im Kreis.", falsch: "Die Lampe schluckt den Strom, danach kommt weniger Strom zurück.", grund: "Der Stromkreis ist geschlossen, deshalb bleibt der Strom erhalten.", falscheGruende: [{ text: "Die Lampe nimmt den Strom auf und behält ihn in ihrem Draht.", grund: "Der Strom fließt durch die Lampe weiter und kommt zur Batterie zurück." }, { text: "Die Lampe verwandelt den Strom in Licht, dann ist er weg.", grund: "Umgewandelt wird Energie, nicht Strom." }], irrtum: "Der Strom bleibt erhalten, er fließt im Kreis. Die Lampe wandelt Energie um." },
  { thema: "Steckdose", richtig: "Der Strom fließt im Kreis, auch durch das Gerät und zurück zur Steckdose.", falsch: "Der Strom fließt aus der Steckdose ins Gerät und ist dann weg.", grund: "Ein Stromkreis ist geschlossen, der Strom fließt im Kreis.", falscheGruende: [{ text: "Das Gerät schluckt den Strom und gibt ihn nicht zurück.", grund: "Im geschlossenen Stromkreis geht kein Strom verloren." }, { text: "Aus der Steckdose läuft Strom, bis nichts mehr da ist.", grund: "Strom ist kein Vorrat, der ausläuft. Er fließt im Kreis." }], irrtum: "Der Strom fließt im Kreis, er bleibt nicht im Gerät hängen." },
  { thema: "Energie sparen", richtig: "Wir sparen Energie, wenn Geräte weniger elektrische Energie umwandeln.", falsch: "Wir sparen Strom, weil Strom im Gerät aufgebraucht wird.", grund: "Geräte wandeln Energie um, und davon kann man weniger brauchen.", falscheGruende: [{ text: "Strom kostet Geld, deshalb ist er irgendwann einfach aufgebraucht.", grund: "Strom ist nicht weg, er fließt im Kreis. Geld zahlt man für die umgewandelte Energie." }, { text: "Energie gibt es unendlich viel, deshalb ist Sparen gar nicht nötig.", grund: "Energievorräte sind begrenzt, deshalb ist Sparen sinnvoll." }], irrtum: "Genau genommen wird Energie umgewandelt, nicht Strom aufgebraucht." },
];

function sprache(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Ist der Satz alltagssprachlich oder fachsprachlich? Sortiere die Sätze.", [koerbe(rng, ["alltagssprachlich", "fachsprachlich"], [...sample(rng, SPRACHE.filter((k) => k.korb === ALLTAG), 3), ...sample(rng, SPRACHE.filter((k) => k.korb === FACH), 3)], 6, SPRACHE_FEHLER_ALLE)],
      "In der Physik sagt man: Strom fließt und wird nicht aufgebraucht. Energie wird umgewandelt.", "Fachsprachlich sind Sätze über den Stromkreis und die Umwandlung von Energie. Alltagssprachlich sind Sätze, in denen Strom aufgebraucht wird oder „Saft“ hat.")], "sprache 1");
  }
  if (level === 2) {
    const [a, b] = sample(rng, UMFORMEN, 2) as [typeof UMFORMEN[number], typeof UMFORMEN[number]];
    const frage = (u: typeof a) => step(`Wie sagt man das in der Physik? „${u.alltag}“`, [wahl(rng, u.richtig, u.falsch)], "Strom wird nicht aufgebraucht. Überlege, was mit der Energie geschieht.", u.richtig);
    return aufgabe(null, [frage(a), frage(b)], `sprache 2 ${a.alltag} ${b.alltag}`);
  }
  const fall = pick(rng, SPRACHE_RECHT);
  const w = pick(rng, SPRACHE_WORT);
  return aufgabe(null, [
    step(`Ein Wort in diesem Satz ist alltagssprachlich und passt nicht in die Physik: „${w.satz}“ Welches?`, [wahl(rng, w.richtig, w.falsch.map((f) => ({ text: f, grund: `„${f}“ ist in Ordnung. Welches Wort sagt etwas über Strom oder Energie, das in der Physik so nicht stimmt?` })))], "Welches Wort sagt etwas, das in der Physik so nicht passiert?", w.erklaerung),
    ...werHatRecht(rng, fall),
  ], `sprache 3 ${fall.thema} ${w.satz}`);
}

// ---------------------------------------------------------------------------
// 2.2 stromkreis-symbole

interface Zeichen { name: string; art: SchaltFest["art"]; zu?: boolean; bedeutung: string; merkmal: string }
const ZEICHEN: Zeichen[] = [
  { name: "Batterie", art: "quelle", bedeutung: "Es liefert die Energie für den Stromkreis.", merkmal: "zwei Striche, einen langen und einen kurzen" },
  { name: "Lampe", art: "lampe", bedeutung: "Es wandelt elektrische Energie in Licht und Wärme um.", merkmal: "einen Kreis mit einem Kreuz" },
  { name: "offener Schalter", art: "schalter", zu: false, bedeutung: "Es unterbricht den Stromkreis.", merkmal: "eine Lücke in der Leitung" },
  { name: "geschlossener Schalter", art: "schalter", zu: true, bedeutung: "Es schließt den Stromkreis.", merkmal: "eine Leitung ohne Lücke" },
  { name: "Elektromotor", art: "motor", bedeutung: "Es wandelt elektrische Energie in Bewegung um.", merkmal: "einen Kreis mit einem M" },
];
const karte = (z: Zeichen) => zeichenKarte(z.art, z.zu);
const ZEICHEN_FRAGEN: { frage: string; richtig: string; falsch: Falsch[]; hint: string }[] = [
  { frage: "Warum zeichnet man Schaltpläne mit Symbolen?", richtig: "So kann jeder auf der Welt den Plan lesen, ohne die Bauteile genau abzumalen.", falsch: ["Weil man dann keine Bauteile braucht.", "Weil Symbole den Strom schneller machen."], hint: "Denk an Verkehrsschilder: Sie sind für alle gleich." },
  { frage: "Wie werden die Bauteile im Schaltplan verbunden?", richtig: "mit geraden Linien, die für die Leitungen stehen", falsch: ["mit Wellenlinien", "mit Pfeilen aus Papier"], hint: "Leitungen werden einfach gezeichnet." },
  { frage: "Was zeigt ein Schaltplan?", richtig: "wie die Bauteile eines Stromkreises verbunden sind", falsch: ["wie hell die Lampe leuchtet", "wie schwer die Bauteile sind"], hint: "Der Plan zeigt die Verbindung, nicht das Aussehen." },
];

function symbole(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const ziel = sample(rng, ZEICHEN, pick(rng, [3, 4]));
    const karten = shuffled(rng, ziel.map((z, i) => ({ z, i })));
    const rightNames = karten.map((_, i) => BUCHSTABEN[i]!);
    const answer = ziel.map((_, k) => karten.findIndex((c) => c.i === k));
    const mistakes = ziel.flatMap((x, k) => karten.flatMap((c, r) => (r === answer[k] ? [] : [{ left: k, right: r, message: `Zeichen ${rightNames[r]} zeigt ${c.z.merkmal}. Passt das zu „${x.name}“?` }])));
    const match: Content = { t: "match", left: ziel.map((z) => z.name), right: rightNames, answer, rightCards: karten.map((c) => karte(c.z)), mistakes };
    const z = pick(rng, ZEICHEN);
    const f = pick(rng, ZEICHEN_FRAGEN);
    return aufgabe(null, [
      step("Ordne jedem Bauteil sein Schaltzeichen zu.", [match], "Schau, wie die Zeichen aussehen: Bei Schaltern ist eine Lücke zu sehen oder nicht.", ziel.map((x, k) => `${x.name}: Zeichen ${rightNames[answer[k]!]}`).join(", ") + "."),
      ...(rng() < 0.5 ? [step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig)]
        : [step("Wofür steht dieses Schaltzeichen?", [karte(z), wahl(rng, z.name, ZEICHEN.filter((x) => x !== z).map((x) => ({ text: x.name, grund: `„${x.name}“ erkennst du an ${x.merkmal}. Schau noch einmal auf das Zeichen.` })))], "Vergleiche mit den Zeichen aus der Aufgabe oben.", `Das ist das Zeichen für „${z.name}“.`)]),
    ], `symbole 1 ${ziel.map((x) => x.name).join(",")} ${z.name}`);
  }
  if (level === 2) {
    const ziel = pick(rng, ZEICHEN);
    const alle = shuffled(rng, [ziel, ...sample(rng, ZEICHEN.filter((z) => z !== ziel), 3)]);
    const instr = `Welches Zeichen gehört zum Bauteil „${ziel.name}“?`;
    const richtigIdx = alle.indexOf(ziel);
    const choice: Content = { t: "choice", options: alle.map((_, i) => BUCHSTABEN[i]!), answer: [richtigIdx], cards: alle.map((z) => karte(z)), mistakes: alle.flatMap((z, i) => (i === richtigIdx ? [] : [{ option: i, message: `Zeichen ${BUCHSTABEN[i]} ist das Zeichen für „${z.name}“. Schau noch einmal: Welches Zeichen passt zu „${ziel.name}“?` }])) };
    return aufgabe(null, [
      step(instr, [choice], ziel.art === "schalter" ? "Schau auf die Form des Zeichens. Bei Schaltern entscheidet die Lücke." : ziel.art === "quelle" ? "Schau auf die Form des Zeichens. Welches Zeichen hat zwei Striche unterschiedlicher Länge?" : "Schau auf die Form des Zeichens. Welches Zeichen hat einen Kreis mit Zeichen darin?", `Das Zeichen von „${ziel.name}“ ist ${BUCHSTABEN[richtigIdx]}.`),
      step(`Was tut das Bauteil „${ziel.name}“ im Stromkreis?`, [wahl(rng, ziel.bedeutung, sample(rng, ZEICHEN.filter((z) => z !== ziel), 3).map((z) => ({ text: z.bedeutung, grund: `Das ist die Aufgabe von „${z.name}“, nicht von „${ziel.name}“.` })))],
      ziel.art === "quelle" ? "Woher bekommt der Stromkreis seine Energie?" : ziel.art === "lampe" ? "Was entsteht in der Lampe aus elektrischer Energie?" : ziel.art === "motor" ? "Was geschieht im Motor mit der elektrischen Energie?" : "Ist an dieser Stelle der Weg des Stroms frei oder unterbrochen?", ziel.bedeutung),
    ], `symbole 2 ${ziel.name} ${alle.map((z) => z.name).join(",")}`);
  }
  // Stufe 3: Bauteil aus unbekanntem Zeichen schließen (drei Bauteile, oder vier mit zwei Schaltern)
  const zweiSchalter = rng() < 0.5;
  const basis = zweiSchalter ? [ZEICHEN[1]!, ZEICHEN[4]!, ZEICHEN[pick(rng, [2, 3])]!, ZEICHEN[pick(rng, [2, 3])]!] : [ZEICHEN[1]!, ZEICHEN[4]!, rng() < 0.4 ? ZEICHEN[2]! : ZEICHEN[3]!];
  const reihenfolge = shuffled(rng, basis);
  const XYZ = zweiSchalter ? ["W", "X", "Y", "Z"] : ["X", "Y", "Z"];
  const teile: Bt[] = reihenfolge.map((z, i) => ({ art: z.art as Bt["art"], name: XYZ[i]!, ...(z.art === "schalter" ? { zu: !!z.zu } : {}) }));
  const a = reihe(teile);
  const right = ["Lampe", "Elektromotor", "Schalter"];
  const answer = reihenfolge.map((z) => (z.art === "lampe" ? 0 : z.art === "motor" ? 1 : 2));
  const schalter = reihenfolge.filter((z) => z.art === "schalter");
  const alleZu = schalter.every((z) => !!z.zu);
  const nSchalter = schalter.length;
  return aufgabe(`Hier ist ein Schaltplan mit ${zweiSchalter ? "vier" : "drei"} Bauteilen. Die Zeichen sind mit ${zweiSchalter ? "W, X, Y und Z" : "X, Y und Z"} beschriftet.`, [
    step(`Welches Bauteil ist ${zweiSchalter ? "W, X, Y und Z" : "X, Y und Z"}? Ordne zu.`, [zeigeOhneSchein(a), { t: "match", left: XYZ, right, answer }],
      "Zwei Zeichen haben einen Kreis. Was steht jeweils im Kreis? Und welche Zeichen haben keinen Kreis?", reihenfolge.map((_, i) => `${XYZ[i]} ist ${right[answer[i]!]!}`).join(", ") + ".",
      { hintRetry: "Das Zeichen mit einem Buchstaben im Kreis gehört zu einem Gerät, das sich bewegt. Das Zeichen mit einem Kreuz im Kreis gehört zu einem Gerät, das leuchtet." }),
    step("Leuchtet die Lampe in diesem Stromkreis?", [wahl(rng, alleZu ? "Ja, der Stromkreis ist geschlossen." : nSchalter > 1 ? "Nein, mindestens ein Schalter ist offen." : "Nein, der Schalter ist offen.",
      alleZu ? [{ text: "Nein, der Motor nimmt der Lampe den Strom weg.", grund: "In einem Stromkreis ohne Verzweigung fließt der Strom durch alle Bauteile, nichts wird weggenommen." }, "Nein, die Lampe leuchtet nur, wenn ein Schalter offen ist."]
        : [{ text: "Ja, der Strom fließt am Schalter vorbei.", grund: "Der Strom kann eine Lücke im Stromkreis nicht überspringen." }, "Ja, aber nur ganz schwach."])],
      `Ist der Weg des Stroms überall frei? Schau auf ${nSchalter > 1 ? "die Zeichen der Schalter" : "das Zeichen des Schalters"}.`, alleZu ? `${nSchalter > 1 ? "Alle Schalter sind" : "Der Schalter ist"} geschlossen, der Strom fließt durch alle Bauteile.` : `${nSchalter > 1 ? "Ein offener Schalter ist" : "Der offene Schalter ist"} eine Lücke im Stromkreis, es fließt kein Strom.`),
  ], `symbole 3 ${reihenfolge.map((z) => z.name).join(",")}`);
}

// ---------------------------------------------------------------------------
// 2.2 stromkreis-schaltplan-lesen

interface Bauplan { text: string; teile: Bt[] | null; zweige?: Bt[][] }
const PLAENE: Bauplan[] = [
  { text: "eine Batterie und eine Lampe", teile: [lam()] },
  { text: "eine Batterie, einen Schalter und eine Lampe", teile: [sch("S"), lam()] },
  { text: "eine Batterie, eine Lampe und einen Motor", teile: [lam(), mot("M")] },
  { text: "eine Batterie, einen Schalter und zwei Lampen hintereinander", teile: [sch("S"), lam(), lam()] },
  { text: "eine Batterie und zwei Lampen, von denen jede für sich an die Batterie angeschlossen ist", teile: null, zweige: [[lam()], [lam()]] },
];
const planBild = (p: Bauplan): SchaltAufbau => (p.teile ? reihe(p.teile.map((t) => ({ ...t, name: undefined, zu: t.art === "schalter" ? true : undefined }))) : parallel(p.zweige!));

function schaltplanLesen(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const lampe = lam("L");
    const hatS = rng() < 0.6;
    const s = sch("S", rng() < 0.5);
    const teile = hatS ? (rng() < 0.5 ? [s, lampe] : [lampe, s]) : [lampe];
    const a = reihe(teile);
    const an = leuchten(a).length > 0;
    return aufgabe(`${name} liest diesen Schaltplan.`, [
      step("Leuchtet die Lampe? Tippe sie an, wenn sie leuchtet.", [lesenC(a)], "Ist der Stromkreis geschlossen? Dann fließt Strom durch die Lampe.", an ? "Der Stromkreis ist geschlossen, die Lampe leuchtet." : "Der Schalter ist offen, der Stromkreis ist unterbrochen."),
      step("Woran erkennst du das im Schaltplan?", [wahl(rng, an ? "Der Stromkreis ist geschlossen: Der Strom kann im Kreis fließen." : "Der Stromkreis ist offen: Der Strom kann nicht im Kreis fließen.", an ? ["Die Batterie ist nicht angeschlossen.", "Die Lampe ist nicht mit der Batterie verbunden."] : ["Die Batterie fehlt im Plan.", "Der Schalter ist geschlossen."])], "Auf den geschlossenen Kreis kommt es an.", an ? "Der Strom fließt im geschlossenen Kreis." : "Im offenen Kreis fließt kein Strom."),
    ], `lesen 1 ${hatS ? s.zu : "-"} ${hatS ? teile[0]!.art : ""} ${name}`);
  }
  if (level === 2) {
    const ziel = pick(rng, PLAENE);
    const andere = sample(rng, PLAENE.filter((p) => p !== ziel), 2);
    const alle = shuffled(rng, [ziel, ...andere]);
    const richtig = alle.indexOf(ziel);
    return aufgabe(`${name} beschreibt einen Stromkreis: ${ziel.text[0]!.toUpperCase()}${ziel.text.slice(1)}.`, [
      step("Welcher Schaltplan passt zur Beschreibung?", [{ t: "choice", options: alle.map((_, i) => BUCHSTABEN[i]!), answer: [richtig], cards: alle.map((p) => zeige(planBild(p))), mistakes: alle.flatMap((p, i) => (i === richtig ? [] : [{ option: i, message: `Der Schaltplan ${BUCHSTABEN[i]} zeigt ${p.text}. Vergleiche mit der Beschreibung: Stimmt jedes Bauteil?` }])) }],
        "Zähle die Bauteile und achte auf die Anordnung der Lampen.", `Der Schaltplan ${BUCHSTABEN[richtig]} zeigt ${ziel.text}.`),
    ], `lesen 2 ${ziel.text} ${andere.map((p) => p.text.length).join("")} ${name}`);
  }
  // Stufe 3: zwei Zweige mit je Schalter und Lampe
  const s1 = rng() < 0.5, s2 = rng() < 0.5;
  const hauptS = rng() < 0.3;
  const zweige = [[sch("S_1", s1), lam("L_1")], [sch("S_2", s2), lam("L_2")]];
  const a = hauptS ? parallel([[lam("L_1")], [lam("L_2")]], sch("S", s1)) : parallel(zweige);
  const an = leuchten(a);
  const bez = hauptS ? [`${n("S")} ist ${s1 ? "geschlossen" : "offen"}`] : [`${n("S_1")} ist ${s1 ? "geschlossen" : "offen"}`, `${n("S_2")} ist ${s2 ? "geschlossen" : "offen"}`];
  const richtig = hauptS
    ? (s1 ? "Beide Lampen leuchten, weil der Schalter im Hauptstromkreis geschlossen ist." : "Keine Lampe leuchtet, weil der Schalter im Hauptstromkreis offen ist.")
    : an.length === 2 ? "Beide Lampen leuchten, weil beide Zweige geschlossen sind."
      : an.length === 0 ? "Keine Lampe leuchtet, weil in beiden Zweigen ein Schalter offen ist."
        : `Nur die Lampe ${n(an[0]!)} leuchtet, weil nur ihr Zweig geschlossen ist.`;
  const falsche: Falsch[] = hauptS
    ? [s1 ? "Nur eine Lampe leuchtet, die andere ist kaputt." : "Beide Lampen leuchten, weil sie parallel liegen.", "Die Lampen leuchten abwechselnd."]
    : an.length === 2 ? ["Nur eine Lampe leuchtet, weil ein Schalter genügt.", "Keine Lampe leuchtet, weil zwei Zweige sich stören."]
      : an.length === 0 ? ["Eine Lampe leuchtet, weil die Zweige unabhängig sind.", "Beide Lampen leuchten, weil sie parallel liegen."]
        : [`Beide Lampen leuchten, weil sie parallel liegen.`, `Nur die Lampe ${n(an[0] === "L_1" ? "L_2" : "L_1")} leuchtet.`, "Keine Lampe leuchtet, weil ein Schalter offen ist."];
  void falsche;
  return aufgabe(`${name} liest einen Schaltplan mit zwei Lampen und ${hauptS ? "einem Schalter im Hauptstromkreis" : "zwei Schaltern in eigenen Zweigen"}.`, [
    step(`${liste(bez)}. Welche Lampen leuchten? Tippe sie an.`, [lesenC(a)], "Prüfe für jede Lampe, ob ihr Zweig und der Hauptstromkreis geschlossen sind.", richtig),
    step(`Alle Schalter sind geschlossen, aber ${n("L_1")} wird herausgedreht. Leuchtet ${n("L_2")} weiter?`, [wahl(rng, `Ja, ${n("L_2")} hat einen eigenen Weg zur Batterie.`, [{ text: `Nein, ohne ${n("L_1")} ist der Stromkreis unterbrochen.`, grund: "Das gälte bei einer Reihenschaltung. Hier hat jede Lampe einen eigenen Weg." }, { text: `Nein, ${n("L_2")} geht auch aus, weil beide Zweige an einer Batterie hängen.`, grund: "Beide Zweige sind einzeln mit der Batterie verbunden und stören sich nicht." }])],
      "Hat die zweite Lampe noch einen geschlossenen Weg zur Batterie?", `Ja, ${n("L_2")} liegt in einem eigenen Zweig und leuchtet weiter.`),
  ], `lesen 3 ${hauptS ? "h" : "z"} ${s1}${s2} ${name}`);
}

// ---------------------------------------------------------------------------
// 2.3 stromkreis-leiter

const LEITER = 0, ISOLATOR = 1;
const STOFFE_L1: KorbKarte[] = [
  { text: "Kupferdraht", korb: LEITER }, { text: "Eisennagel", korb: LEITER }, { text: "Alufolie", korb: LEITER }, { text: "Silberlöffel", korb: LEITER }, { text: "Messingschlüssel", korb: LEITER },
  { text: "Büroklammer", korb: LEITER }, { text: "Goldring", korb: LEITER }, { text: "Stahlschraube", korb: LEITER },
  { text: "Plastiklineal", korb: ISOLATOR }, { text: "Holzstab", korb: ISOLATOR }, { text: "Gummiband", korb: ISOLATOR }, { text: "Glasmurmel", korb: ISOLATOR },
  { text: "Radiergummi", korb: ISOLATOR }, { text: "Wollfaden", korb: ISOLATOR }, { text: "Korken", korb: ISOLATOR }, { text: "Porzellanteller", korb: ISOLATOR },
];
const STOFFE_L2: KorbKarte[] = [
  { text: "Bleistiftmine (Graphit)", korb: LEITER }, { text: "Leitungswasser", korb: LEITER }, { text: "Salzwasser", korb: LEITER }, { text: "Zitronensaft", korb: LEITER }, { text: "der menschliche Körper", korb: LEITER }, { text: "Mineralwasser", korb: LEITER },
  { text: "destilliertes Wasser", korb: ISOLATOR }, { text: "trockenes Papier", korb: ISOLATOR }, { text: "Zucker", korb: ISOLATOR }, { text: "Speiseöl", korb: ISOLATOR }, { text: "trockene Pappe", korb: ISOLATOR }, { text: "Plastikflasche", korb: ISOLATOR },
];
const LEITER_FEHLER: Record<string, string> = {
  "Bleistiftmine (Graphit)": "Woraus besteht die Mine eines Bleistifts? Wie kannst du mit Batterie, Lampe und Kabeln prüfen, was sie mit dem Strom macht?",
  Leitungswasser: "Leitungswasser ist nicht ganz rein. Was könnte darin gelöst sein, und was bewirkt das für den Strom?",
  Salzwasser: "Was ist im Salzwasser gelöst, und was bewirkt das für den Strom?",
  Zitronensaft: "Was ist im Zitronensaft gelöst, und was bewirkt das für den Strom?",
  "der menschliche Körper": "Woraus besteht der Körper zu einem großen Teil, und was ist darin gelöst?",
  Mineralwasser: "Was steckt im Mineralwasser, das im reinen Wasser fehlt, und was bewirkt das für den Strom?",
  "destilliertes Wasser": "Destilliertes Wasser ist besonders rein. Was ist darin gelöst, und was bewirkt das für den Strom?",
  "trockenes Papier": "Was im trockenen Papier könnte den Strom von einer Seite zur anderen tragen?",
  Zucker: "Wie kannst du mit Batterie, Lampe und Kabeln prüfen, ob Zucker den Strom durchlässt? Was würde die Lampe tun?",
  Speiseöl: "Was steckt im Öl, das den Strom von einer Seite zur anderen tragen könnte?",
  Aluminiumfolie: "Woraus besteht Alufolie? Würde die Lampe leuchten, wenn du sie in den Stromkreis setzt?",
};
const KOERBE_LEITER = ["leitet den Strom", "leitet den Strom nicht"];
const LEITER_FRAGEN: { frage: string; richtig: string; falsch: Falsch[]; hint: string }[] = [
  { frage: "Warum hat ein Kupferkabel einen Mantel aus Kunststoff?", richtig: "Er isoliert, so kannst du das Kabel gefahrlos anfassen.", falsch: [{ text: "Er macht den Strom im Draht stärker.", grund: "Kunststoff leitet nicht, er kann den Strom nicht stärker machen." }, { text: "Er leitet den Strom zusätzlich zum Draht.", grund: "Kunststoff ist ein Isolator und leitet nicht." }, { text: "Er schützt den Kupferdraht vor Magneten.", grund: "Mit Magneten hat der Mantel nichts zu tun. Er hält den Strom vom Körper fern." }], hint: "Was leitet, was isoliert?" },
  { frage: "Warum besteht der Draht im Kabel aus Kupfer?", richtig: "Kupfer leitet den Strom sehr gut.", falsch: [{ text: "Kupfer isoliert besonders gut.", grund: "Dann könnte kein Strom durch den Draht fließen." }, { text: "Kupfer ist ein Magnet.", grund: "Kupfer ist nicht magnetisch, und das hat mit dem Leiten nichts zu tun." }, { text: "Kupfer ist leichter als jeder andere Stoff.", grund: "Das Gewicht sagt nichts darüber, ob ein Stoff den Strom leitet." }], hint: "Was soll ein Draht mit dem Strom tun?" },
  { frage: "Warum hat ein Schraubendreher für Elektriker einen Griff aus Kunststoff?", richtig: "Der Griff isoliert und schützt die Hand.", falsch: [{ text: "Kunststoff leitet den Strom besser als Metall.", grund: "Kunststoff ist ein Isolator, Metall leitet besser." }, { text: "Der Griff macht den Schraubendreher magnetisch.", grund: "Mit Magnetismus hat der Griff nichts zu tun." }, { text: "Der Griff leitet die Wärme in die Hand.", grund: "Hier geht es um den Strom, nicht um Wärme." }], hint: "Wovor soll die Hand geschützt werden, und welcher Stoff leitet nicht?" },
  { frage: "Warum hängen Stromleitungen am Mast an Porzellan oder Glas?", richtig: "Sie leiten nicht, so fließt kein Strom in den Mast.", falsch: [{ text: "Sie leiten den Strom besonders gut in den Mast.", grund: "Porzellan und Glas sind Isolatoren." }, { text: "Sie machen die schwere Leitung leichter.", grund: "Das Gewicht ist nicht der Grund. Der Strom soll nicht in den Mast fließen." }, { text: "So kann der Mast den Strom speichern.", grund: "Ein Mast speichert keinen Strom." }], hint: "Wohin soll der Strom nicht fließen, und welcher Stoff verhindert das?" },
  { frage: "Warum sind die Stifte eines Steckers aus Metall?", richtig: "Metall leitet den Strom zur Steckdose.", falsch: [{ text: "Metall isoliert und schützt den Stecker.", grund: "Metall leitet den Strom, es isoliert nicht." }, { text: "Metall schützt vor Stromschlägen.", grund: "Metall leitet, davor schützt nur ein Isolator." }, { text: "Metall macht das Gerät leichter.", grund: "Das Gewicht spielt keine Rolle. Die Stifte sollen den Strom leiten." }], hint: "Was sollen die Stifte zwischen Steckdose und Gerät tun?" },
  { frage: "Warum tragen Elektriker beim Arbeiten Gummihandschuhe?", richtig: "Gummi isoliert und schützt den Körper.", falsch: [{ text: "Gummi leitet den Strom besser als Metall.", grund: "Gummi ist ein Isolator, Metall leitet besser." }, { text: "Gummi leitet den Strom in den Boden ab.", grund: "Gummi leitet nicht, deshalb kommt der Strom nicht zum Körper." }, { text: "Gummi macht den Strom stärker.", grund: "Gummi leitet nicht und kann den Strom nicht stärker machen." }], hint: "Wovor schützt Gummi, und was leitet den Strom?" },
];

function leiter(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Du prüfst Gegenstände in einem Stromkreis mit Lampe. Leitet der Gegenstand den Strom? Sortiere sie in die passende Kategorie.", [koerbe(rng, KOERBE_LEITER, STOFFE_L1, 6, Object.fromEntries(STOFFE_L1.map((k) => [k.text, k.text === "Alufolie" ? LEITER_FEHLER.Aluminiumfolie! : `„${k.text}“: Woraus besteht der Gegenstand? Würde die Lampe leuchten, wenn du ihn in den Stromkreis setzt?`])))],
      "Woraus besteht der Gegenstand? Was würde die Lampe im Prüfaufbau tun?", "Metalle sind Leiter. Kunststoff, Holz, Glas, Gummi und Porzellan sind Isolatoren.", { keyInstruction: "Du prüfst Gegenstände in einem Stromkreis mit Lampe. Leitet der Gegenstand den Strom? Sortiere sie in die Körbe." })], "leiter 1");
  }
  const vorrat = level === 2 ? [...STOFFE_L2, ...sample(rng, STOFFE_L1, 4)] : STOFFE_L2;
  const sort = step("Welche Stoffe leiten den Strom? Sortiere in die passende Kategorie.", [koerbe(rng, KOERBE_LEITER, vorrat, level === 2 ? 7 : 8, LEITER_FEHLER)],
    "Denk an Flüssigkeiten: Was ist darin gelöst? Und überlege, ob es außer Metallen noch andere Stoffe gibt, die den Strom leiten.", "Leiter sind Metalle, Graphit und Flüssigkeiten mit gelösten Salzen oder Säuren. Reines Wasser, Öl, Zucker und trockenes Papier leiten nicht.", { keyInstruction: "Welche Stoffe leiten den Strom? Sortiere in die Körbe." });
  if (level === 2) return aufgabe(null, [sort], "leiter 2");
  const [f, g] = sample(rng, LEITER_FRAGEN, 2) as [typeof LEITER_FRAGEN[number], typeof LEITER_FRAGEN[number]];
  return aufgabe(null, [
    step("Du willst herausfinden, ob ein Gegenstand den Strom leitet. Wie gehst du vor?", [wahl(rng, "Du baust ihn in einen Stromkreis mit Lampe ein. Leuchtet sie, leitet er.", [{ text: "Du hältst ihn an einen Magneten. Bleibt er hängen, leitet er.", grund: "Magnetisch und leitend sind verschiedene Eigenschaften: Kupfer leitet, ist aber nicht magnetisch." }, { text: "Du wiegst ihn. Je schwerer er ist, desto besser leitet er.", grund: "Das Gewicht sagt nichts über die Leitfähigkeit: Alufolie ist leicht und leitet." }, { text: "Du fühlst, ob er kalt ist. Was kalt ist, leitet.", grund: "Kalt oder warm sagt nichts darüber, ob ein Stoff den Strom leitet." }])],
      "Woran siehst du in einem Stromkreis, dass Strom fließt?", "Der Gegenstand kommt in den Stromkreis. Leuchtet die Lampe, fließt Strom durch ihn."),
    step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
    step(g.frage, [wahl(rng, g.richtig, g.falsch)], g.hint, g.richtig),
  ], `leiter 3 ${f.frage} ${g.frage}`);
}

// ---------------------------------------------------------------------------
// 2.3 stromkreis-leiter-alltag

const ALLTAG_TEILE: KorbKarte[] = [
  { text: "Kupferader im Kabel", korb: LEITER }, { text: "Steckerstifte", korb: LEITER }, { text: "Metallklinge des Schraubendrehers", korb: LEITER }, { text: "Metallkontakt in der Steckdose", korb: LEITER },
  { text: "Spitze des Lötkolbens", korb: LEITER }, { text: "Klemmen des Netzgeräts", korb: LEITER }, { text: "Draht in der Glühlampe", korb: LEITER },
  { text: "Kunststoffmantel des Kabels", korb: ISOLATOR }, { text: "Gehäuse des Steckers", korb: ISOLATOR }, { text: "Griff des Schraubendrehers", korb: ISOLATOR }, { text: "Gummihandschuh", korb: ISOLATOR },
  { text: "Glas der Glühlampe", korb: ISOLATOR }, { text: "Griff der Zange", korb: ISOLATOR }, { text: "Abdeckung der Steckdose", korb: ISOLATOR }, { text: "Porzellan am Strommast", korb: ISOLATOR },
];
const ALLTAG_GRUND = [
  { links: "Kupferdraht im Kabel", rechts: "leitet den Strom zum Gerät" },
  { links: "Kunststoffmantel des Kabels", rechts: "umhüllt den Draht, damit man ihn nicht berührt" },
  { links: "Steckerstifte aus Metall", rechts: "stellen die leitende Verbindung zur Steckdose her" },
  { links: "Griff der Zange aus Kunststoff", rechts: "schützt die Hand beim Greifen vor Strom" },
  { links: "Gummistiefel des Elektrikers", rechts: "isolieren gegen den Boden" },
  { links: "Porzellan am Strommast", rechts: "hält den Strom von der Stütze fern" },
  { links: "Metallspitze des Prüfstifts", rechts: "berührt die Stelle, damit Strom fließen kann" },
  { links: "Draht in der Glühlampe", rechts: "wird vom Strom heiß und leuchtet" },
];
const GEFAHR_ALLTAG: { text: string; gefahr: boolean }[] = [
  { text: "Du fasst ein Kabel an, dessen Kunststoffmantel gerissen ist und das in der Steckdose steckt.", gefahr: true },
  { text: "Du steckst eine Haarnadel in die Steckdose.", gefahr: true },
  { text: "Du stehst mit nassen Füßen im Bad und hältst ein eingestecktes Radio in der Hand.", gefahr: true },
  { text: "Du berührst mit einem Metalllöffel die Kontakte in einem Toaster, der noch eingesteckt ist.", gefahr: true },
  { text: "Du reparierst ein Kabel, das noch in der Steckdose steckt, mit bloßen Händen.", gefahr: true },
  { text: "Ein Kind schiebt eine Büroklammer in eine ungesicherte Steckdose.", gefahr: true },
  { text: "Du hältst die Plastikhülle des Steckers fest und ziehst ihn aus der Steckdose.", gefahr: false },
  { text: "Du baust mit einer Flachbatterie und Kabeln mit Kunststoffmantel einen Stromkreis.", gefahr: false },
  { text: "Du benutzt einen Schraubendreher mit Kunststoffgriff für eine Batterieklappe.", gefahr: false },
  { text: "Du schaltest die Lampe am Lichtschalter ein.", gefahr: false },
  { text: "Du trägst Gummihandschuhe, während der Elektriker an einem ausgesteckten Gerät arbeitet.", gefahr: false },
  { text: "Du spielst mit einer Taschenlampe, die von zwei Batterien betrieben wird.", gefahr: false },
];
const GEFAHR_WARUM: { frage: string; richtig: string; falsch: Falsch[] }[] = [
  { frage: "Warum ist ein freiliegender Draht in einem eingesteckten Kabel gefährlich?", richtig: "Du kannst den Strom aus der Steckdose durch deinen Körper leiten.", falsch: [{ text: "Der Draht kann dich anziehen wie ein Magnet.", grund: "Ein Draht zieht dich nicht an. Was passiert, wenn du ihn berührst?" }, { text: "Aus dem Draht tropft Strom heraus, wenn du nicht aufpasst.", grund: "Strom tropft nicht aus einem Draht. Wann fließt er durch deinen Körper?" }] },
  { frage: "Warum leitet dein Körper den Strom, obwohl er kein Metall ist?", richtig: "Er enthält Wasser mit gelösten Salzen.", falsch: [{ text: "Er enthält sehr viel Eisen.", grund: "So viel Eisen ist nicht in deinem Körper. Was ist im Wasser deines Körpers gelöst?" }, { text: "Er ist elektrisch geladen wie eine Batterie.", grund: "Dein Körper ist keine Batterie. Woraus besteht er zum großen Teil?" }] },
  { frage: "Warum sollte man den Stecker nie an der Leitung herausziehen?", richtig: "Die Leitung kann beschädigt werden und der Draht freiliegen.", falsch: [{ text: "Der Strom könnte dann zurück ins Kabel fließen.", grund: "Strom fließt nur im geschlossenen Kreis. Was kann mit der Leitung passieren, wenn du an ihr ziehst?" }, { text: "Die Steckdose geht dadurch sofort kaputt.", grund: "Die Steckdose ist fest eingebaut. Was wird beim Ziehen am Kabel belastet?" }] },
  { frage: "Warum sind Steckdosen für kleine Kinder mit Kappen gesichert?", richtig: "Kinder könnten Gegenstände hineinstecken und einen Stromschlag bekommen.", falsch: [{ text: "Damit der Strom nicht aus der Steckdose ausläuft.", grund: "Strom läuft nicht aus wie Wasser. Was könnten kleine Kinder mit der Steckdose machen?" }, { text: "Damit kein Staub in die Steckdose kommt.", grund: "Staub ist nicht das Problem. Was könnten kleine Kinder in die Löcher stecken?" }] },
];

function leiterAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const fehler = Object.fromEntries(ALLTAG_TEILE.map((c) => [c.text, `„${c.text}“: Soll der Strom hier fließen oder soll er hier nicht fließen?`]));
    return aufgabe(null, [step("Ist das Teil ein Leiter oder ein Isolator? Sortiere.", [koerbe(rng, ["Leiter", "Isolator"], ALLTAG_TEILE, 6, fehler)],
      "Wo fließt der Strom, wo soll er nicht fließen?", "Leiter sind die Teile aus Metall, in denen der Strom fließen soll. Isolatoren schützen vor dem Strom.")], "alltag 1");
  }
  if (level === 2) {
    const ps = sample(rng, ALLTAG_GRUND, 4);
    return aufgabe(null, [step("Wozu dient das Teil? Ordne zu.", [zuordnen(rng, ps)], "Was soll der Strom tun, und was soll ihn aufhalten?", ps.map((p) => `${p.links}: ${p.rechts}`).join(". ") + ".")], `alltag 2 ${ps.map((p) => p.links).join(",")}`);
  }
  const gef = sample(rng, GEFAHR_ALLTAG.filter((x) => x.gefahr), pick(rng, [2, 3]));
  const sicher = sample(rng, GEFAHR_ALLTAG.filter((x) => !x.gefahr), pick(rng, [2, 3]));
  const alle = shuffled(rng, [...gef, ...sicher]);
  const w = pick(rng, GEFAHR_WARUM);
  return aufgabe(null, [
    step("Bei welchen Situationen besteht Gefahr durch Strom?", [{ t: "choice", multiple: true, options: alle.map((x) => x.text), answer: alle.flatMap((x, i) => (x.gefahr ? [i] : [])) }],
      "Gefährlich wird es, wenn der Strom aus der Steckdose durch deinen Körper fließen könnte.", "Gefährlich ist es, wenn Leiter berührbar sind, während das Gerät eingesteckt ist."),
    step(w.frage, [wahl(rng, w.richtig, w.falsch)], "Der Körper leitet den Strom.", w.richtig),
  ], `alltag 3 ${gef.map((x) => x.text.length).join("")} ${sicher.map((x) => x.text.length).join("")} ${w.frage}`);
}

// ---------------------------------------------------------------------------
// 2.4 stromkreis-reihe-parallel

const LAMPEN_NAMEN = ["L_1", "L_2", "L_3"];
function planKarte(art: "reihe" | "parallel", k: number): Content {
  const la = LAMPEN_NAMEN.slice(0, k).map((x) => lam(x));
  return zeigeOhneSchein(art === "reihe" ? reihe(la) : parallel(la.map((l) => [l])));
}
const STATEMENTS: { satz: string; art: "reihe" | "parallel"; grund: string }[] = [
  { satz: "Wenn eine Lampe herausgedreht wird, bleiben die anderen an.", art: "parallel", grund: "Denk dir im Plan eine Lampe weg. Kann der Strom dann noch einmal um die ganze Batterie herumfließen?" },
  { satz: "Wenn eine Lampe herausgedreht wird, gehen alle anderen aus.", art: "reihe", grund: "Denk dir im Plan eine Lampe weg. Bleibt für jede andere Lampe noch ein geschlossener Weg zur Batterie?" },
  { satz: "Jede Lampe hat ihren eigenen Stromkreis.", art: "parallel", grund: "Zähle im Plan, wie viele geschlossene Wege es vom Pluspol zum Minuspol gibt. Sind es so viele wie Lampen?" },
  { satz: "Es gibt nur einen Weg für den Strom.", art: "reihe", grund: "Fahre im Plan mit dem Finger vom Pluspol los. Kannst du an einer Stelle zwischen zwei Wegen wählen?" },
  { satz: "Der Strom fließt nacheinander durch alle Lampen.", art: "reihe", grund: "Folge dem Strom im Plan mit dem Finger. Muss er wirklich durch jede Lampe, oder kann er eine auslassen?" },
  { satz: "Die Lampen leuchten unabhängig voneinander.", art: "parallel", grund: "Fällt im Plan eine Lampe aus, was ändert sich für die anderen? Probiere es im Kopf aus." },
  { satz: "Jede Lampe ist mit beiden Polen der Batterie verbunden.", art: "parallel", grund: "Verfolge im Plan die Leitungen von einer Lampe aus. Liegt zwischen einer Lampe und der Batterie noch eine andere Lampe?" },
];

function reiheParallel(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const k = pick(rng, [2, 3]);
    const art = pick(rng, ["reihe", "parallel"] as const);
    const wort = art === "reihe" ? "Reihenschaltung" : "Parallelschaltung";
    const erste = rng() < 0.5 ? "reihe" : "parallel";
    const karten = [planKarte(erste, k), planKarte(erste === "reihe" ? "parallel" : "reihe", k)];
    const richtig = erste === art ? 0 : 1;
    return aufgabe(`${name} hat zwei Schaltpläne mit je ${k} Lampen gezeichnet.`, [
      step(`Welcher Schaltplan zeigt eine ${wort}?`, [{ t: "choice", options: ["Plan A", "Plan B"], answer: [richtig], cards: karten, mistakes: [{ option: 1 - richtig, message: art === "reihe"
          ? "Fahre in diesem Plan mit dem Finger vom Pluspol los. Kannst du an einer Stelle zwischen mehreren Wegen wählen?"
          : "Fahre in diesem Plan mit dem Finger vom Pluspol los. Hat jede Lampe einen eigenen Weg, den du nehmen kannst?" }] }],
        "Liegen die Lampen hintereinander, oder hat jede Lampe ihren eigenen Weg?", art === "reihe" ? "Alle Lampen liegen hintereinander im selben Stromkreis." : "Jede Lampe liegt in einem eigenen Zweig."),
      step(`Woran erkennst du die ${wort}?`, [wahl(rng, art === "reihe" ? "Der Strom hat nur einen Weg durch alle Lampen." : "Der Strom teilt sich, jede Lampe hat ihren Zweig.", art === "reihe"
          ? [{ text: "Der Strom teilt sich und fließt auf mehreren Wegen.", grund: "Teilt sich im Plan die Leitung irgendwo in mehrere Wege?" }, { text: "Jede Lampe hat einen eigenen Zweig zur Batterie.", grund: "Gibt es im Plan Zweige, in denen eine Lampe allein sitzt?" }]
          : [{ text: "Der Strom hat nur einen Weg durch alle Lampen.", grund: "Schau im Plan auf die Stellen, an denen die Leitung sich teilt. Wie viele Wege führen dort weiter?" }, { text: "Die Lampen liegen hintereinander in einem Kreis.", grund: "Liegen im Plan alle Lampen auf einer Linie, oder sitzt jede an einer eigenen Leitung?" }])], "Schau auf die Zweige im Bild.", art === "reihe" ? "Nur ein Weg für den Strom." : "Mehrere Wege für den Strom."),
    ], `rp 1 ${k} ${art} ${erste} ${name}`);
  }
  if (level === 2) {
    const typ = pick(rng, ["A", "B"] as const);
    const namen = shuffled(rng, LAMPEN_NAMEN);
    const [a, b, c] = namen as [string, string, string];
    const aufbau = typ === "A" ? parallel([[lam(b)], [lam(c)]], lam(a)) : parallel([[lam(a)], [lam(b), lam(c)]]);
    const gruppe = typ === "A" ? "parallel" : "in Reihe";
    const andere: Falsch[] = typ === "A"
      ? [{ text: "in Reihe", grund: `Bei einer Reihenschaltung gäbe es für ${n(b)} und ${n(c)} nur einen Weg. Wie viele Wege siehst du im Bild?` }, { text: "weder in Reihe noch parallel", grund: `Schau auf ${n(b)} und ${n(c)} allein: Müssen beide auf demselben Weg liegen, oder hat jede einen eigenen Weg zur Batterie?` }]
      : [{ text: "parallel", grund: `Bei einer Parallelschaltung hätte jede der beiden Lampen einen eigenen Weg zur Batterie. Wie viele Wege siehst du im Bild?` }, { text: "weder in Reihe noch parallel", grund: `Schau auf ${n(b)} und ${n(c)} allein: Müssen beide auf demselben Weg liegen, oder hat jede einen eigenen Weg zur Batterie?` }];
    return aufgabe(`${name} hat diesen Stromkreis mit drei Lampen aufgebaut.`, [
      step(`Wie liegen die Lampen ${n(b)} und ${n(c)} zueinander?`, [zeigeOhneSchein(aufbau), wahl(rng, gruppe, andere)],
        "Liegen sie hintereinander im selben Weg, oder hat jede einen eigenen Weg?", typ === "A" ? "Jede der beiden Lampen hat ihren eigenen Zweig." : "Der Strom muss nacheinander durch beide Lampen."),
      step(`Wie liegt die Lampe ${n(a)} zur Gruppe aus ${n(b)} und ${n(c)}?`, [wahl(rng, typ === "A" ? "in Reihe" : "parallel", typ === "A"
          ? [{ text: "parallel", grund: `Parallel hieße: ${n(a)} und die Gruppe haben je einen eigenen Weg zur Batterie. Gibt es im Bild einen Weg, der an ${n(a)} vorbeiführt?` }, { text: "weder in Reihe noch parallel", grund: `Prüfe im Bild: Fließt der Strom durch ${n(a)} und die Gruppe nacheinander, oder hat jedes seinen eigenen Weg?` }]
          : [{ text: "in Reihe", grund: `In Reihe hieße: Der Strom fließt nacheinander durch ${n(a)} und die Gruppe. Muss er im Bild wirklich durch beide?` }, { text: "weder in Reihe noch parallel", grund: `Prüfe im Bild: Fließt der Strom durch ${n(a)} und die Gruppe nacheinander, oder hat jedes seinen eigenen Weg?` }])],
        `Fließt der ganze Strom durch ${n(a)}, oder hat ${n(a)} einen eigenen Weg neben der Gruppe?`, typ === "A" ? `Der ganze Strom fließt erst durch ${n(a)} und dann durch die Gruppe.` : `${n(a)} hat einen eigenen Zweig neben der Gruppe.`),
    ], `rp 2 ${typ} ${a}${b}${c} ${name}`);
  }
  const s = pick(rng, STATEMENTS);
  const k = pick(rng, [2, 3]);
  const wort = s.art === "reihe" ? "Reihenschaltung" : "Parallelschaltung";
  const gegen = s.art === "reihe" ? "Parallelschaltung" : "Reihenschaltung";
  const falscheSaetze = sample(rng, STATEMENTS.filter((x) => x.art !== s.art), 2);
  return aufgabe(`${name} hat einen Stromkreis mit ${k} Lampen aufgebaut.`, [
    step("Wie sind die Lampen geschaltet?", [planKarte(s.art, k), wahl(rng, wort, [{ text: gegen, grund: gegen === "Reihenschaltung" ? "Bei einer Reihenschaltung fließt der Strom nacheinander durch alle Lampen. Ist das im Bild so?" : "Bei einer Parallelschaltung hat jede Lampe einen eigenen Weg zur Batterie. Ist das im Bild so?" }, { text: "keine von beiden", grund: "Folge dem Strom im Plan mit dem Finger. Gibt es eine Lampe, die anders angeschlossen ist als die übrigen?" }])], "Liegen die Lampen hintereinander, oder hat jede Lampe ihren eigenen Weg zur Batterie?", `${wort}: ${s.art === "reihe" ? "Die Lampen liegen hintereinander." : "Jede Lampe hat ihren eigenen Zweig."}`),
    step("Welche Aussage gilt für diesen Stromkreis?", [wahl(rng, s.satz, falscheSaetze.map((x) => ({ text: x.satz, grund: x.grund })))], "Überlege, wie der Strom fließt und was bei einer herausgedrehten Lampe passiert.", `${wort}: ${s.satz}`),
  ], `rp 3 ${s.satz} ${k} ${name}`);
}

// ---------------------------------------------------------------------------
// 2.4 stromkreis-ausfall

function ausfall(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const art = pick(rng, ["reihe", "parallel"] as const);
    const k = pick(rng, [2, 3]);
    const mitS = rng() < 0.5;
    const namen = LAMPEN_NAMEN.slice(0, k);
    const weg = pick(rng, namen);
    const mk = (w: string | null) => namen.map((x) => lam(x, x === w));
    const s = sch("S", true);
    const zuvor = art === "reihe" ? reihe([...(mitS ? [s] : []), ...mk(null)]) : parallel(mk(null).map((l) => [l]), mitS ? s : undefined);
    const danach = art === "reihe" ? reihe([...(mitS ? [s] : []), ...mk(weg)]) : parallel(mk(weg).map((l) => [l]), mitS ? s : undefined);
    const andere = namen.filter((x) => x !== weg);
    const bleiben = art === "parallel";
    return aufgabe(`${name} hat ${k} Lampen in ${art === "reihe" ? "Reihe" : "Parallelschaltung"} an eine Batterie angeschlossen. Alle leuchten.`, vorhersageSchritte({
      frage: `Du drehst die Lampe ${n(weg)} heraus. Was passiert mit ${andere.length > 1 ? "den anderen Lampen" : `der Lampe ${n(andere[0]!)}`}?`,
      situation: [zeige(zuvor)],
      vermutungen: [andere.length > 1 ? "Sie leuchten weiter." : "Sie leuchtet weiter.", andere.length > 1 ? "Sie gehen auch aus." : "Sie geht auch aus."],
      richtig: bleiben ? 0 : 1,
      beobachtung: bleiben ? (andere.length > 1 ? "Die anderen Lampen leuchten weiter." : "Die andere Lampe leuchtet weiter.") : (andere.length > 1 ? "Die anderen Lampen gehen auch aus." : "Die andere Lampe geht auch aus."),
      beobachtungBild: [zeige(danach)],
      warum: "Warum ist das so?",
      erklaerung: wahl(rng, bleiben ? "Jede Lampe hat ihren eigenen Stromkreis." : "Der einzige Stromkreis ist unterbrochen.", bleiben
        ? [{ text: "Der Stromkreis ist unterbrochen, aber die Lampen leuchten nach.", grund: "Gibt es für die übrigen Lampen noch einen geschlossenen Stromkreis?" }, { text: "Die herausgedrehte Lampe schickt ihren Strom an die anderen Lampen.", grund: "Was kann eine Lampe noch weitergeben, die gar nicht mehr im Stromkreis sitzt?" }]
        : [{ text: "Jede Lampe hat ihren eigenen Stromkreis.", grund: "Wie viele Wege hat der Strom in einer Reihenschaltung?" }, { text: "Der Strom fließt auch durch die Lücke der herausgedrehten Lampe.", grund: "Kann Strom durch eine Lücke fließen? Wie viele Stromkreise gibt es hier?" }]),
      hint: bleiben ? "Hat jede Lampe einen eigenen Weg zur Batterie?" : "Wie viele Wege hat der Strom?",
      explanation: bleiben ? "Bei der Parallelschaltung bleibt der Stromkreis der übrigen Lampen geschlossen." : "Bei der Reihenschaltung unterbricht eine fehlende Lampe den einzigen Stromkreis.",
    }), `ausfall 1 ${art} ${k} ${mitS} ${weg} ${name}`);
  }
  if (level === 2) {
    const ort = pick(rng, ["haupt", "zweig"] as const);
    const k = pick(rng, [2, 3]);
    const namen = LAMPEN_NAMEN.slice(0, k);
    const offen = rng() < 0.7;
    const sZweig = pick(rng, namen);
    const a = ort === "haupt"
      ? parallel(namen.map((x) => [lam(x)]), sch("S", !offen))
      : parallel(namen.map((x) => (x === sZweig ? [sch("S", !offen), lam(x)] : [lam(x)])));
    const an = leuchten(a);
    const aussage = ort === "haupt" ? (offen ? "Keine Lampe leuchtet, weil der Schalter im Hauptstromkreis liegt." : "Alle Lampen leuchten.")
      : offen ? `${liste(an.map((x) => n(x)))} ${an.length > 1 ? "leuchten" : "leuchtet"}, nur ${n(sZweig)} ist aus, weil der Schalter in ihrem Zweig offen ist.` : "Alle Lampen leuchten.";
    return aufgabe(`${name} hat ${k} Lampen parallel geschaltet. Der Schalter ${n("S")} liegt ${ort === "haupt" ? "im Hauptstromkreis" : `im Zweig der Lampe ${n(sZweig)}`} und ist ${offen ? "offen" : "geschlossen"}.`, [
      step("Welche Lampen leuchten? Tippe sie an.", [lesenC(a)], "Liegt der Schalter im gemeinsamen Teil oder in einem Zweig? Gibt es noch einen geschlossenen Weg zu den Lampen?", aussage),
      ort === "haupt"
        ? step(`Ein neuer Schalter soll nur die Lampe ${n(sZweig)} ein- und ausschalten, die anderen sollen leuchten. Wo muss er liegen?`, [zeige(parallel(namen.map((x) => [lam(x)]))), wahl(rng, `im Zweig der Lampe ${n(sZweig)}`, [{ text: "im Hauptstromkreis", grund: "Was geschieht mit den anderen Lampen, wenn der Schalter vor der Verzweigung offen ist?" }, { text: `im Zweig der Lampe ${n(namen.find((x) => x !== sZweig)!)}`, grund: `Welche Lampe schaltet er dann? Soll es ${n(sZweig)} sein?` }])],
          "Durch welche Teile fließt der Strom zur Lampe, die du schalten willst, und durch welche zu den anderen?", "Ein Schalter in einem Zweig wirkt nur auf diesen Zweig.")
        : step("Ein neuer Schalter soll alle Lampen zusammen ein- und ausschalten. Wo muss er liegen?", [zeige(parallel(namen.map((x) => [lam(x)]))), wahl(rng, "im Hauptstromkreis", namen.slice(0, 2).map((x) => ({ text: `im Zweig der Lampe ${n(x)}`, grund: "Schaltet er dann auch die anderen Zweige? Wie viele Wege hat der Strom dann noch?" })))],
          "Durch welchen Teil des Stromkreises fließt der Strom aller Lampen?", "Ein Schalter im Hauptstromkreis wirkt auf alle Zweige."),
    ], `ausfall 2 ${ort} ${k} ${offen} ${sZweig} ${name}`);
  }
  // Stufe 3: gemischte Schaltung, Lampe herausgedreht
  const typ = pick(rng, ["A", "B"] as const);
  const namen = shuffled(rng, LAMPEN_NAMEN);
  const [a, b, c] = namen as [string, string, string];
  const weg = pick(rng, namen);
  const wl = (x: string) => lam(x, x === weg);
  const aufbau = typ === "A" ? parallel([[wl(b)], [wl(c)]], wl(a)) : parallel([[wl(a)], [wl(b), wl(c)]]);
  const an = leuchten(aufbau);
  let grund: string;
  if (typ === "A") grund = weg === a ? `${n(a)} liegt im Hauptstromkreis. Fehlt sie, ist der ganze Stromkreis unterbrochen.` : `${n(weg)} liegt nur in einem Zweig. Der andere Zweig bleibt geschlossen, und der Hauptstromkreis auch.`;
  else grund = weg === a ? `${n(a)} liegt allein in ihrem Zweig. Der Zweig mit ${n(b)} und ${n(c)} bleibt geschlossen.` : `${n(b)} und ${n(c)} liegen in Reihe im selben Zweig. Fehlt eine, ist dieser Zweig unterbrochen, nur ${n(a)} leuchtet weiter.`;
  const lit = an.length ? liste(an.map((x) => n(x))) : "keine Lampe";
  const FRAGE_HAUPT = "Liegt die fehlende Lampe vor der Verzweigung oder in einem Zweig?";
  const erkl = typ === "A"
    ? (weg === a
      ? wahl(rng, "Die fehlende Lampe liegt im Hauptstromkreis, den aller Strom braucht.", [{ text: "Die fehlende Lampe liegt in einem Zweig, der andere Zweig bleibt geschlossen.", grund: FRAGE_HAUPT }, { text: "Alle Lampen liegen parallel, deshalb ändert sich nichts.", grund: `Liegen wirklich alle Lampen parallel? Wo sitzt ${n(a)}?` }])
      : wahl(rng, "Die fehlende Lampe liegt nur in einem Zweig, der Hauptstromkreis bleibt geschlossen.", [{ text: "Die fehlende Lampe liegt im Hauptstromkreis, den aller Strom braucht.", grund: FRAGE_HAUPT }, { text: `${n(a)} liegt in Reihe mit der fehlenden Lampe und geht auch aus.`, grund: `Kann der Strom zu ${n(a)} noch durch den anderen Zweig fließen?` }]))
    : (weg === a
      ? wahl(rng, "Die fehlende Lampe liegt allein in ihrem Zweig, der andere Zweig bleibt geschlossen.", [{ text: "Die fehlende Lampe liegt in Reihe mit den anderen, alle gehen aus.", grund: "Teilt sie sich einen Zweig mit den anderen Lampen?" }, { text: "Jede Lampe hat ihren eigenen Zweig, deshalb leuchten alle weiter.", grund: `Haben ${liste([n(b), n(c)])} jede einen eigenen Zweig? Und leuchtet eine herausgedrehte Lampe noch?` }])
      : wahl(rng, "Die fehlende Lampe liegt mit einer zweiten in Reihe, dieser Zweig ist unterbrochen.", [{ text: "Die fehlende Lampe unterbricht den Hauptstromkreis, alle gehen aus.", grund: FRAGE_HAUPT }, { text: "Die fehlende Lampe liegt allein in ihrem Zweig, der Rest bleibt geschlossen.", grund: "Liegt sie allein in ihrem Zweig oder mit einer zweiten Lampe in Reihe?" }]));
  return aufgabe(`${name} hat drei Lampen gemischt geschaltet. Die Lampe ${n(weg)} wird herausgedreht.`, [
    step(`Welche Lampen leuchten jetzt? Tippe sie an. Tippe auf „Keine Lampe leuchtet“, wenn alle aus sind.`, [lesenC(aufbau)], "Liegt die herausgedrehte Lampe im Hauptstromkreis oder in einem Zweig? Gibt es noch einen geschlossenen Weg für den Strom?", `Es leuchten: ${lit}.`),
    step("Wie lässt sich das erklären?", [erkl], "Gibt es noch einen geschlossenen Weg für den Strom?", grund),
  ], `ausfall 3 ${typ} ${a}${b}${c} ${weg} ${name}`);
}

// ---------------------------------------------------------------------------
// 2.4 stromkreis-reihe-parallel-aufbauen

const BAU_KONTEXT = ["einen Versuch für den Physikunterricht", "ein Modell für den Werkunterricht", "einen Schaukasten", "ein Modellhaus", "eine Spielzeugkiste mit Licht und Motor", "ein Modell für die Projektwoche"];

/** Geräte zum Schalten: zwei Lampen, Lampe und Motor, zwei Motoren, drei Geräte */
const BAU_2: Bt[][] = [[lam("L_1"), lam("L_2")], [lam("L"), mot("M")], [mot("M_1"), mot("M_2")]];
const BAU_3: Bt[][] = [[lam("L_1"), lam("L_2"), lam("L_3")], [lam("L_1"), lam("L_2"), mot("M")]];

/** „die Lampen L₁ und L₂ sowie der Motor M“ (Nominativ) bzw. „den Lampen … sowie dem Motor M“ (Dativ) */
function geraeteText(g: Bt[], kasus: "nom" | "dat" | "akk"): string {
  const gruppe = (art: "lampe" | "motor") => {
    const namen = g.filter((t) => t.art === art).map((t) => n(t.name!));
    if (!namen.length) return "";
    const [ein, mehr] = art === "lampe"
      ? (kasus === "dat" ? ["der Lampe", "den Lampen"] : ["die Lampe", "die Lampen"])
      : (kasus === "nom" ? ["der Motor", "die Motoren"] : kasus === "akk" ? ["den Motor", "die Motoren"] : ["dem Motor", "den Motoren"]);
    return `${namen.length === 1 ? ein : mehr} ${liste(namen)}`;
  };
  return [gruppe("lampe"), gruppe("motor")].filter(Boolean).join(" sowie ");
}
const geraeteKey = (g: Bt[]) => g.map((t) => t.name).join("");

/** Alltagsaufgaben für Stufe 3, immer mit drei Geräten: Was passiert, wenn ein Gerät ausfällt? Daran hängt die Schaltungsart. */
interface BauAlltag { art: "reihe" | "parallel"; text: string; geraete: Bt[] }
const LLL = [lam("L_1"), lam("L_2"), lam("L_3")], LLM = [lam("L_1"), lam("L_2"), mot("M")], LMM = [lam("L"), mot("M_1"), mot("M_2")];
const BAU_ALLTAG: BauAlltag[] = [
  { art: "reihe", text: "eine alte Lichterkette mit drei Lampen, bei der alle ausgehen, wenn eine fehlt", geraete: LLL },
  { art: "reihe", text: "eine Prüfschaltung mit drei Lampen, bei der alle ausgehen, sobald eine fehlt", geraete: LLL },
  { art: "reihe", text: "ein Prüfmodell mit zwei Kontrolllampen und einem Motor, das stehen bleibt, sobald eine Lampe fehlt", geraete: LLM },
  { art: "reihe", text: "ein Karussellmodell mit zwei Lampen und einem Motor, das sich nicht mehr dreht, wenn man eine Lampe herausdreht", geraete: LLM },
  { art: "reihe", text: "eine Modellseilbahn mit zwei Lampen und einem Motor, die stehen bleibt, sobald eine Lampe fehlt", geraete: LLM },
  { art: "reihe", text: "ein Förderband mit zwei Motoren und einer Kontrolllampe, bei dem alles stillsteht, wenn ein Gerät fehlt", geraete: LMM },
  { art: "reihe", text: "eine Mühle im Modell mit zwei Motoren und einer Lampe, bei der alles stillsteht, sobald ein Motor fehlt", geraete: LMM },
  { art: "parallel", text: "eine Leuchtenleiste mit drei Lampen, bei der die anderen brennen, wenn eine ausfällt", geraete: LLL },
  { art: "parallel", text: "eine Zimmerbeleuchtung mit drei Lampen, bei der die anderen weiterleuchten, wenn eine kaputt ist", geraete: LLL },
  { art: "parallel", text: "ein Modellhaus mit zwei Lampen und einem Motor für den Ventilator, der weiterläuft, wenn eine Lampe kaputt ist", geraete: LLM },
  { art: "parallel", text: "ein Schiffsmodell mit zwei Scheinwerfern und einem Motor für die Schraube, die sich weiterdreht, wenn ein Scheinwerfer ausfällt", geraete: LLM },
  { art: "parallel", text: "ein Modellbahnhof mit zwei Lampen und einem Motor für die Drehscheibe, bei dem alles andere weiterläuft, wenn eine Lampe ausfällt", geraete: LLM },
  { art: "parallel", text: "ein Ventilator mit zwei Motoren und einer Kontrolllampe, bei dem der zweite Motor weiterläuft, wenn einer ausfällt", geraete: LMM },
  { art: "parallel", text: "eine Werkbank im Modell mit zwei Motoren und einer Lampe, bei der die anderen Geräte weitergehen, wenn ein Gerät ausfällt", geraete: LMM },
];

/** Das einzelne Gerät (Motor bei LLM, Lampe bei LMM) an eine zufällige Stelle setzen; die gleichen Geräte bleiben in ihrer Reihenfolge */
function mischeEinzeln(rng: Rng, g: Bt[]): Bt[] {
  const arten = g.map((t) => t.art);
  const einzeln = g.find((t) => arten.filter((a) => a === t.art).length === 1);
  if (!einzeln || g.length < 3) return g;
  const rest = g.filter((t) => t !== einzeln);
  const i = Math.floor(rng() * (rest.length + 1));
  return [...rest.slice(0, i), einzeln, ...rest.slice(i)];
}

const bauGap = (art: "reihe" | "parallel", g: Bt[], mitS: boolean) => (art === "reihe" ? reiheBauen([...(mitS ? [sch("S")] : []), ...g]) : parallelBauen(g, mitS));
const artWort = (art: "reihe" | "parallel") => (art === "reihe" ? "Reihenschaltung" : "Parallelschaltung");

function reiheParallelAufbauen(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  // Reihe oder Parallel hängt nie an der Stufe: jede Stufe bringt beide Arten
  const art = pick(rng, ["reihe", "parallel"] as const);
  if (level === 1) {
    // Stufe 1: Schaltung ergänzen. Batterie, eventuell Schalter und ein Gerät sind schon verbunden; das zweite Gerät baut das Kind ein.
    // Die Schaltungsart wird genannt und erklärt.
    const paar = pick(rng, BAU_2);
    // bei Lampe und Motor ist mal die Lampe, mal der Motor schon eingebaut; gleiche Geräte bleiben in der Reihenfolge 1, 2
    const tausch = rng() < 0.5 && paar[0]!.art !== paar[1]!.art;
    const g = tausch ? [paar[1]!, paar[0]!] : paar;
    const mitS = rng() < 0.5;
    const kontext = pick(rng, BAU_KONTEXT);
    const neu = geraeteText([g[1]!], "akk");
    const auftrag = art === "reihe"
      ? `Ergänze die Schaltung zu einer Reihenschaltung und baue ${neu} ein. Beide Geräte sollen hintereinander in einem einzigen Kreis liegen.`
      : `Ergänze die Schaltung zu einer Parallelschaltung und baue ${neu} ein. Jedes Gerät soll seinen eigenen Weg zur Batterie haben.`;
    return aufgabe(`${name} baut ${kontext}.`, [step(`${auftrag}${mitS ? ` Der Schalter ${n("S")} schaltet beide zusammen.` : ""}`, [bauenC(ergaenzenGap(bauGap(art, g, mitS)))],
      art === "reihe" ? "Wo muss das neue Gerät hin, damit der Strom durch beide Geräte nacheinander fließt?" : "Wo teilt sich der Strom auf? Mit welchen zwei Stellen der Schaltung musst du das neue Gerät verbinden?",
      art === "reihe" ? "Alle Teile liegen in einem Kreis. Fällt ein Gerät aus, ist der Kreis unterbrochen." : "Jedes Gerät hat seinen eigenen Zweig. Fällt eines aus, arbeitet das andere weiter.")], `rpb 1 ${art} ${geraeteKey(g)} ${mitS} ${kontext}`);
  }
  if (level === 2) {
    // Stufe 2: zwei oder drei Geräte und ein gemeinsamer Schalter, nur der Name der Schaltungsart steht da
    const g = pick(rng, [...BAU_2, ...BAU_3]);
    const kontext = pick(rng, BAU_KONTEXT);
    return aufgabe(`${name} baut ${kontext}.`, [step(`Baue eine ${artWort(art)} mit der Batterie ${n("B")}, dem Schalter ${n("S")} und ${geraeteText(g, "dat")}. Der Schalter schaltet alle Geräte zusammen.`, [bauenC(bauGap(art, g, true))],
      art === "reihe" ? "Wie viele Wege hat der Strom in einer Reihenschaltung? Wo liegt dann der Schalter?" : "Hat in einer Parallelschaltung jedes Gerät seinen eigenen Weg? Wo muss der Schalter liegen, damit er alle schaltet?",
      art === "reihe" ? "Alle Teile liegen hintereinander in einem Kreis. Der Schalter unterbricht ihn für alle Geräte." : "Jedes Gerät hat seinen eigenen Zweig. Der Schalter im gemeinsamen Teil schaltet alle Geräte zusammen.")], `rpb 2 ${art} ${geraeteKey(g)} ${kontext}`);
  }
  // Stufe 3: aus einer Alltagsbeschreibung die Schaltungsart erkennen und mit drei Geräten bauen
  const fall = pick(rng, BAU_ALLTAG.filter((f) => f.art === art));
  const g = mischeEinzeln(rng, fall.geraete);
  return aufgabe(`${name} soll diese Schaltung nachbauen: ${fall.text}.`, [
    step("Welche Schaltungsart passt dazu?", [wahl(rng, artWort(art), [
      { text: art === "reihe" ? "Parallelschaltung" : "Reihenschaltung", grund: art === "reihe" ? "Hat jedes Gerät einen eigenen Weg? Was passiert dann, wenn eines ausfällt?" : "Hat der Strom nur einen Weg? Was passiert dann, wenn ein Gerät ausfällt?" },
      { text: "gemischte Schaltung", grund: "Was passiert laut Text mit den anderen Geräten, wenn eines ausfällt? Gilt das für alle Geräte gleich?" },
    ])], "Was passiert mit den anderen Geräten, wenn eines ausfällt? Wie viele Wege hat der Strom dann?", art === "reihe" ? "Nur ein Weg: Reihenschaltung." : "Mehrere Wege: Parallelschaltung."),
    step(`Baue jetzt die ${artWort(art)} mit der Batterie ${n("B")}, dem Schalter ${n("S")} und ${geraeteText(g, "dat")}.`, [bauenC(bauGap(art, g, true))],
      art === "reihe" ? "Liegen alle Teile hintereinander in einem Kreis?" : "Hat jedes Gerät seinen eigenen Zweig? Liegt der Schalter im gemeinsamen Teil?", art === "reihe" ? "Alle Teile liegen in einem Kreis." : "Die Geräte liegen nebeneinander, der Schalter schaltet alle."),
  ], `rpb 3 ${art} ${geraeteKey(g)} ${fall.text}`);
}

// ---------------------------------------------------------------------------
// 2.5 stromkreis-und-oder

const UND_ANWENDUNGEN = [
  "Eine Heckenschere läuft nur, wenn man beide Griffschalter gleichzeitig drückt.", "Ein Garagentor schließt nur, wenn zwei Dinge zugleich stimmen: Die Lichtschranke ist frei, der Knopf ist gedrückt.",
  "Eine Presse startet nur, wenn beide Hände an zwei Tastern liegen.", "Die Waschmaschine startet nur, wenn zwei Dinge zugleich stimmen: Die Tür ist zu, der Startknopf ist gedrückt.",
  "Ein Spielzeugroboter bewegt sich nur, wenn beide Hände je einen Schalter drücken.", "Der Tresor öffnet nur, wenn zwei Schlüsselschalter gedreht sind.",
  "Ein Rasenmäher läuft nur, wenn zwei Dinge zugleich stimmen: Der Bügel wird gehalten, der Startknopf ist gedrückt.", "Eine Kaffeemaschine heizt nur, wenn zwei Dinge zugleich stimmen: Der Wassertank sitzt, der Schalter ist an.",
];
const ODER_ANWENDUNGEN = [
  "Das Licht im Schulflur geht an, sobald einer der beiden Bewegungsmelder etwas bemerkt.", "Die Autoinnenbeleuchtung leuchtet, sobald eine der beiden vorderen Türen geöffnet wird.",
  "Eine Alarmanlage schlägt schon Alarm, wenn nur das Fenster geöffnet wird, genauso wenn nur die Tür geöffnet wird.", "Die Klingel läutet, sobald einer der beiden Klingelknöpfe gedrückt wird, der vordere am Haus, der hintere am Garten.",
  "Der Fahrstuhl kommt, sobald einer der beiden Rufknöpfe in den Stockwerken gedrückt wird.", "Die Notbremse des Zuges wird ausgelöst, sobald in einem der beiden Wagen der Notbremsknopf gezogen wird.",
  "Ein Nachtlicht geht an, sobald einer seiner beiden Auslöser anspricht: Bewegungsmelder, Schalter.", "Der Warnton im Auto ertönt, sobald einer der beiden vorderen Insassen nicht angeschnallt ist.",
];
const UND_REGELN: { frage: string; richtig: string; falsch: Falsch[] }[] = [
  { frage: "Wann leuchtet die Lampe bei einer UND-Schaltung?", richtig: "wenn beide Schalter geschlossen sind", falsch: [{ text: "wenn ein Schalter geschlossen ist", grund: "Reicht ein geschlossener Schalter, wenn der andere den Stromkreis noch unterbricht?" }, { text: "wenn kein Schalter geschlossen ist", grund: "Kann ein Stromkreis ohne geschlossenen Schalter geschlossen sein?" }] },
  { frage: "Wann leuchtet die Lampe bei einer ODER-Schaltung?", richtig: "wenn mindestens ein Schalter geschlossen ist", falsch: [{ text: "nur, wenn beide Schalter offen sind", grund: "Kann Strom fließen, wenn beide Wege unterbrochen sind?" }, { text: "nur, wenn beide Schalter geschlossen sind", grund: "Genügt bei parallelen Schaltern nicht schon ein geschlossener Weg?" }] },
  { frage: "Wie liegen die Schalter bei einer UND-Schaltung?", richtig: "in Reihe", falsch: [{ text: "parallel", grund: "Wie viele Wege hat der Strom bei parallelen Schaltern? Muss dann jeder Schalter geschlossen sein?" }, { text: "in zwei getrennten Stromkreisen", grund: "Eine Lampe hängt hier an einem einzigen Stromkreis. Wie liegen die Schalter darin?" }] },
  { frage: "Wie liegen die Schalter bei einer ODER-Schaltung?", richtig: "parallel", falsch: [{ text: "in Reihe", grund: "Muss bei Schaltern in Reihe nicht jeder geschlossen sein?" }, { text: "in zwei getrennten Stromkreisen", grund: "Beide Schalter schalten dieselbe Lampe. Hängen sie darum an einem gemeinsamen Stromkreis?" }] },
];
const UND_ZEILEN: [boolean, boolean][] = [[false, false], [false, true], [true, false], [true, true]];

function undOder(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  const art = pick(rng, ["und", "oder"] as const);
  const anwendung = pick(rng, art === "und" ? UND_ANWENDUNGEN : ODER_ANWENDUNGEN);
  const wort = art === "und" ? "UND-Schaltung" : "ODER-Schaltung";
  const [s1, s2, l] = pick(rng, [["S_1", "S_2", "L"], ["S_1", "S_2", "L_1"], ["T_1", "T_2", "L"]]) as [string, string, string];
  if (level === 1) {
    const erste = rng() < 0.5 ? "und" : "oder";
    const andere = erste === "und" ? "oder" : "und";
    const frageArt = art;
    const richtig = erste === frageArt ? 0 : 1;
    const f = UND_REGELN[art === "und" ? 0 : 1]!;
    return aufgabe(anwendung, [
      step(`Welcher Schaltplan zeigt eine ${frageArt === "und" ? "UND-Schaltung" : "ODER-Schaltung"}?`, [{ t: "choice", options: ["Plan A", "Plan B"], answer: [richtig], cards: [zeige(undOderBild(erste, s1, s2, l)), zeige(undOderBild(andere, s1, s2, l))],
        mistakes: [{ option: 1 - richtig, message: frageArt === "und" ? "Wie viele Wege führen in diesem Plan zur Lampe? Muss hier jeder Schalter geschlossen sein, damit sie leuchtet?" : "Wie viele Wege führen in diesem Plan zur Lampe? Muss hier wirklich jeder Schalter geschlossen sein?" }] }],
        frageArt === "und" ? "Müssen beide Bedingungen zugleich erfüllt sein? Wie müssen dann die Schalter liegen, damit jeder den Stromkreis unterbrechen kann?" : "Genügt eine der beiden Bedingungen? Wie viele Wege zur Lampe braucht man dann?", frageArt === "und" ? "Schalter in Reihe: UND-Schaltung." : "Schalter parallel: ODER-Schaltung."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], "Denk an die zwei Pläne aus dem ersten Schritt. Was muss geschlossen sein, damit der Strom fließt?", `${f.richtig[0]!.toUpperCase()}${f.richtig.slice(1)}.`),
    ], `uo 1 ${anwendung.length} ${erste} ${frageArt} ${s1}${l} ${f.frage}`);
  }
  if (level === 2) {
    const aufbau = undOderBild(art, s1, s2, l);
    const rows = shuffled(rng, UND_ZEILEN);
    const gaps = rows.map(([a, b]) => {
      const leuchtet = art === "und" ? a && b : a || b;
      const opts = shuffled(rng, ["leuchtet", "bleibt dunkel"]);
      const frage = `Denk an den Fall mit ${a ? "geschlossenem" : "offenem"} ${n(s1)} und ${b ? "geschlossenem" : "offenem"} ${n(s2)}. ${art === "und"
        ? (leuchtet ? "Ist dann der ganze Weg für den Strom geschlossen?" : "Ist dann nicht ein Schalter im Weg offen?")
        : (leuchtet ? "Gibt es dann einen Weg mit geschlossenem Schalter?" : "Sind dann nicht beide Wege unterbrochen?")}`;
      return { gap: "select" as const, options: opts, answer: opts.indexOf(leuchtet ? "leuchtet" : "bleibt dunkel"), mistakes: [{ option: opts.indexOf(leuchtet ? "bleibt dunkel" : "leuchtet"), message: frage }] };
    });
    const tabelle: Content = {
      t: "table", head: [[`Schalter ${n(s1)}`], [`Schalter ${n(s2)}`], [`Lampe ${n(l)}`]],
      rows: rows.map(([a, b], i) => [[a ? "geschlossen" : "offen"], [b ? "geschlossen" : "offen"], [gaps[i]!]]),
    };
    return aufgabe(`${name} untersucht: ${anwendung}`, [
      step("Ergänze die Tabelle: Wann leuchtet die Lampe?", [zeige(aufbau), tabelle], art === "und" ? "Bei Schaltern in Reihe muss jeder Schalter geschlossen sein." : "Bei parallelen Schaltern genügt ein geschlossener Weg.", art === "und" ? "Nur wenn beide Schalter geschlossen sind, ist der Stromkreis geschlossen." : "Sobald mindestens ein Schalter geschlossen ist, ist ein Stromkreis geschlossen."),
    ], `uo 2 ${art} ${anwendung.length} ${rows.map((r) => (r[0] ? 1 : 0) + "" + (r[1] ? 1 : 0)).join("")} ${s1}${l}`);
  }
  const gap = undOderBauen(art, s1, s2, l);
  return aufgabe(`${name} soll das bauen: ${anwendung}`, [
    step("Welche Schaltung passt zu dieser Anwendung?", [wahl(rng, wort, [{ text: art === "und" ? "ODER-Schaltung" : "UND-Schaltung", grund: art === "und" ? "Genügt hier eine der Bedingungen, oder müssen beide zugleich erfüllt sein?" : "Müssen hier beide Bedingungen zugleich erfüllt sein, oder genügt eine?" }, { text: "Wechselschaltung", grund: "Eine Wechselschaltung schaltet dieselbe Lampe von zwei Orten. Hier geht es um zwei Bedingungen für die Lampe." }])], art === "und" ? "Müssen beide Bedingungen zugleich erfüllt sein?" : "Genügt eine der beiden Bedingungen?", `${wort}: ${art === "und" ? "beide Schalter müssen geschlossen sein" : "ein geschlossener Schalter genügt"}.`),
    step(`Baue die Schaltung mit der Batterie ${n("B")}, den Schaltern ${n(s1)} und ${n(s2)} und der Lampe ${n(l)}.`, [bauenC(gap)],
      art === "und" ? "Beide Schalter liegen hintereinander im selben Weg." : "Jeder Schalter hat seinen eigenen Weg zur Lampe.", art === "und" ? "Schalter in Reihe: Jeder offene Schalter unterbricht den Stromkreis." : "Schalter parallel: Ein geschlossener Schalter schließt den Stromkreis."),
  ], `uo 3 ${art} ${anwendung.length} ${s1}${l}`);
}

// ---------------------------------------------------------------------------
// 2.6 stromkreis-wirkungen

const WAERME = 0, LICHT = 1, MAGNET = 2;
const WIRKUNG_KOERBE = ["Wärmewirkung", "Lichtwirkung", "Magnetwirkung"];
const WIRKUNG_1: KorbKarte[] = [
  { text: "Toaster", korb: WAERME }, { text: "Bügeleisen", korb: WAERME }, { text: "Wasserkocher", korb: WAERME }, { text: "Heizdecke", korb: WAERME }, { text: "Herdplatte", korb: WAERME },
  { text: "Glühlampe", korb: LICHT }, { text: "Taschenlampe", korb: LICHT }, { text: "Straßenlaterne", korb: LICHT }, { text: "Fahrradlampe", korb: LICHT }, { text: "Leuchtstoffröhre", korb: LICHT },
  { text: "Schrottplatzkran", korb: MAGNET }, { text: "Türöffner", korb: MAGNET }, { text: "elektrische Klingel", korb: MAGNET }, { text: "Elektromotor", korb: MAGNET }, { text: "Lautsprecher", korb: MAGNET },
];
const WIRKUNG_2: KorbKarte[] = [
  { text: "Heizstrahler", korb: WAERME }, { text: "Tauchsieder", korb: WAERME }, { text: "Haartrockner (Heizung)", korb: WAERME }, { text: "Toaster", korb: WAERME }, { text: "Bügeleisen", korb: WAERME },
  { text: "Glühlampe", korb: LICHT }, { text: "Leuchtdiode in der Taschenlampe", korb: LICHT }, { text: "Scheinwerfer am Auto", korb: LICHT }, { text: "Lampe im Backofen", korb: LICHT },
  { text: "Klingel", korb: MAGNET }, { text: "Elektromotor im Ventilator", korb: MAGNET }, { text: "Kran im Stahlwerk", korb: MAGNET }, { text: "Lautsprecher", korb: MAGNET }, { text: "Türsummer", korb: MAGNET },
];
const WIRKUNG_FEHLER: Record<string, string> = {
  Glühlampe: "Eine Glühlampe wird auch warm. Wofür wird sie aber gebaut?", Toaster: "Im Toaster glühen Drähte auch. Was soll damit geschehen?", Elektromotor: "Der Elektromotor dreht sich. Was im Inneren sorgt dafür, dass er sich bewegt?",
  "elektrische Klingel": "Was bewegt in der Klingel den Klöppel? Denk an die Spule im Inneren.", Klingel: "Was bewegt in der Klingel den Klöppel? Denk an die Spule im Inneren.", Lautsprecher: "Was bewegt im Lautsprecher die Membran? Was steckt dahinter?",
  "Elektromotor im Ventilator": "Der Motor dreht sich. Was im Inneren sorgt dafür, dass er sich bewegt?", Türsummer: "Was bewegt im Türsummer das Metallplättchen? Was steckt dahinter?",
  Bügeleisen: "Was soll die Sohle des Bügeleisens mit dem Stoff machen? Was geschieht dafür im Inneren?", Wasserkocher: "Was soll im Wasserkocher mit dem Wasser geschehen? Was tut dafür der Strom?",
  Heizdecke: "Was spürst du, wenn die Heizdecke eingeschaltet ist? Was tut der Strom in den Drähten?", Herdplatte: "Was soll mit dem Topf auf der Herdplatte geschehen? Was tut dafür der Strom?",
  Taschenlampe: "Was soll die Taschenlampe für dich tun? Was geschieht dafür im Inneren?", Straßenlaterne: "Wozu hängt die Straßenlaterne dort? Was geschieht dafür im Inneren?", Fahrradlampe: "Wozu brauchst du die Fahrradlampe im Dunkeln? Was geschieht dafür im Inneren?", Leuchtstoffröhre: "Wozu hängt eine Leuchtstoffröhre im Klassenzimmer? Was geschieht dafür im Inneren?",
  Schrottplatzkran: "Wie hebt der Kran das Eisen? Was zieht es an?", Türöffner: "Was zieht im Türöffner den Riegel zurück, wenn du den Knopf drückst?",
  Heizstrahler: "Was spürst du, wenn du vor dem Heizstrahler sitzt? Was tut der Strom darin?", Tauchsieder: "Was soll der Tauchsieder mit dem Wasser machen? Was tut dafür der Strom?", "Haartrockner (Heizung)": "Wodurch wird im Haartrockner die Luft warm? Was tut der Strom in der Heizung?",
  "Leuchtdiode in der Taschenlampe": "Wozu brauchst du die Leuchtdiode in der Taschenlampe? Was soll sie tun?", "Scheinwerfer am Auto": "Wozu braucht ein Auto Scheinwerfer? Was geschieht dafür im Inneren?", "Lampe im Backofen": "Wozu gibt es das Licht im Backofen? Was soll die Lampe tun?",
  "Kran im Stahlwerk": "Wie hebt der Kran das Eisen? Was zieht es an?",
};
/** Frage zu einer falschen Wirkung im Versuch (ohne die Antwort zu nennen) */
const wirkungFrage = (t: string) => (t.startsWith("nur") ? "Zeigt der Versuch wirklich nur eine Wirkung?" : t.includes("Magnet") ? "Wird im Versuch Eisen angezogen oder eine Kompassnadel bewegt?" : t.includes("Wärme") ? "Wird im Versuch etwas warm oder heiß?" : "Leuchtet im Versuch etwas?");
const WIRKUNG_VERSUCHE: { bild?: Content; versuch: string; frage: string; richtig: string; falsch: string[]; schluss: string; falschSchluss: string[] }[] = [
  { bild: sb({ art: "wirkung", versuch: "draht" }), versuch: "Ein dünner und ein dicker Draht aus demselben Metall liegen im selben Stromkreis. Nach dem Einschalten glüht der dünne Draht, der dicke bleibt kalt.", frage: "Welche Wirkungen des Stroms zeigt der Versuch?", richtig: "Wärmewirkung und Lichtwirkung", falsch: ["nur die Wärmewirkung", "Magnetwirkung und Lichtwirkung"], schluss: "Im dünnen Draht erwärmt der Strom stärker als im dicken, darum glüht er.", falschSchluss: ["Dicke Drähte leiten den Strom nicht, darum bleibt der dicke Draht kalt.", "Im dünnen Draht entsteht Magnetkraft, darum glüht er im Stromkreis."] },
  { versuch: "Ein Stück Stahlwolle wird an eine Batterie gehalten. Sie glimmt und verbrennt an einer Stelle.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Wärmewirkung", falsch: ["die Magnetwirkung", "die Lichtwirkung allein"], schluss: "Der Strom erwärmt die dünnen Fäden so stark, dass sie glühen.", falschSchluss: ["Die Stahlwolle wird magnetisch und zieht sich selbst zusammen.", "Die Stahlwolle erzeugt selbst Strom und glimmt deshalb."] },
  { bild: elektromagnetBild({ windungen: 200, batterien: 2, kern: true, an: true }, ["schalter"], "Probiere es selbst aus: Schalte den Elektromagneten an und aus."), versuch: "Eine Spule mit Eisenkern hängt an einer Batterie. Sie hebt Büroklammern an. Wird der Schalter geöffnet, fallen die Büroklammern ab.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Magnetwirkung", falsch: ["die Wärmewirkung", "die Lichtwirkung"], schluss: "Der Strom macht die Spule zum Magneten, solange er fließt.", falschSchluss: ["Eisen hält Büroklammern immer fest, auch ohne Strom.", "Die Büroklammern werden warm und fallen deshalb ab."] },
  { bild: sb({ art: "wirkung", versuch: "kompass" }), versuch: "Eine Kompassnadel liegt neben einem Draht. Sobald Strom durch den Draht fließt, dreht sich die Nadel.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Magnetwirkung", falsch: ["die Wärmewirkung", "die Lichtwirkung"], schluss: "Ein stromdurchflossener Draht lenkt die Nadel ab.", falschSchluss: ["Der Draht wird warm und schiebt die Nadel zur Seite.", "Die Nadel dreht sich, weil der Draht Licht abgibt."] },
  { versuch: "Ein Heizdraht liegt im Wasser, ein Thermometer zeigt nach dem Einschalten steigende Temperatur.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Wärmewirkung", falsch: ["die Magnetwirkung", "die Lichtwirkung"], schluss: "Der Strom erwärmt den Draht und das Wasser.", falschSchluss: ["Das Wasser erwärmt zuerst den Draht, dann fließt Strom.", "Das Wasser leitet den Strom nicht und wird deshalb warm."] },
  { versuch: "Eine Lampe mit Glühdraht leuchtet. Hältst du die Hand neben den Glaskolben, spürst du Wärme.", frage: "Welche Wirkungen des Stroms zeigt der Versuch?", richtig: "Lichtwirkung und Wärmewirkung", falsch: ["nur die Magnetwirkung", "nur die Lichtwirkung"], schluss: "Der Strom erwärmt den Draht so stark, dass er glüht und leuchtet.", falschSchluss: ["Die Lampe leuchtet nur und gibt dabei keine Wärme ab.", "Die Wärme am Glaskolben kommt nur von deiner Hand."] },
  { versuch: "Ein Elektromagnet am Kran hebt einen Eisenträger. Der Kranführer schaltet den Strom aus, der Träger fällt.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Magnetwirkung", falsch: ["die Wärmewirkung", "die Lichtwirkung"], schluss: "Die Magnetwirkung gibt es nur, solange Strom fließt.", falschSchluss: ["Der Träger wird warm und fällt deshalb herunter.", "Der Magnet ist zu schwach für den schweren Träger."] },
  { versuch: "Ein Kupferdraht ist um einen Nagel gewickelt und an eine Batterie angeschlossen. Nach kurzer Zeit wird der Draht warm, und der Nagel zieht Stecknadeln an.", frage: "Welche Wirkungen des Stroms siehst du?", richtig: "Wärmewirkung und Magnetwirkung", falsch: ["nur die Lichtwirkung", "nur die Wärmewirkung"], schluss: "Der Strom erwärmt den Draht und macht den Nagel zum Magneten.", falschSchluss: ["Der Nagel erzeugt selbst Strom und wird davon warm.", "Der Draht leuchtet und zieht deshalb die Stecknadeln an."] },
  { versuch: "Ein Draht ist zwischen zwei Stativen gespannt und an eine Batterie angeschlossen. Nach dem Einschalten hängt der Draht durch.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Wärmewirkung", falsch: ["die Magnetwirkung", "die Lichtwirkung"], schluss: "Der Draht wird warm und dehnt sich deshalb aus.", falschSchluss: ["Der Draht wird von der Batterie angezogen und hängt durch.", "Der Draht leuchtet und wird dadurch länger, darum hängt er."] },
  { versuch: "Ein Nagel ist mit Draht umwickelt und an eine Batterie angeschlossen. Neben dem Nagel bleiben Eisenfeilspäne haften, nach dem Ausschalten fallen sie ab.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Magnetwirkung", falsch: ["die Wärmewirkung", "die Lichtwirkung"], schluss: "Der Strom macht den Nagel zum Magneten, solange er fließt.", falschSchluss: ["Eisenfeilspäne bleiben an jedem Nagel haften, auch ohne Strom.", "Die Feilspäne haften, weil der Draht heiß wird."] },
  { versuch: "Ein Lötkolben ist eingesteckt. Nach einer Minute schmilzt Lötzinn an seiner Spitze.", frage: "Welche Wirkung des Stroms nutzt der Lötkolben?", richtig: "die Wärmewirkung", falsch: ["die Magnetwirkung", "die Lichtwirkung"], schluss: "Der Strom erwärmt die Spitze so stark, dass das Zinn schmilzt.", falschSchluss: ["Die Spitze zieht das Zinn magnetisch an und schmilzt es so.", "Das Zinn schmilzt durch das Licht, das die Spitze abgibt."] },
  { bild: sb({ art: "wirkung", versuch: "kompass", spule: true }), versuch: "Eine Kompassnadel liegt in der Nähe einer Spule. Nur solange der Schalter geschlossen ist, dreht sich die Nadel aus der Nord-Süd-Richtung.", frage: "Welche Wirkung des Stroms zeigt der Versuch?", richtig: "die Magnetwirkung", falsch: ["die Wärmewirkung", "die Lichtwirkung"], schluss: "Die Spule wirkt nur dann auf die Nadel, wenn Strom fließt.", falschSchluss: ["Die Nadel dreht sich immer in der Nähe von Spulen.", "Die Spule erwärmt die Nadel und dreht sie dadurch weg."] },
  { versuch: "Ein Heizlüfter wird eingeschaltet. Nach kurzer Zeit strömt warme Luft heraus.", frage: "Welche Wirkung des Stroms nutzt der Heizlüfter hauptsächlich?", richtig: "die Wärmewirkung", falsch: ["die Magnetwirkung", "die Lichtwirkung"], schluss: "Der Strom erwärmt die Heizdrähte, der Lüfter bläst die Wärme heraus.", falschSchluss: ["Der Strom macht die Luft magnetisch und treibt sie nach außen.", "Die Heizdrähte leuchten, deshalb wird die Luft warm."] },
];

const SCHLUSS_FRAGE: Record<string, string> = {
  "Dicke Drähte leiten den Strom nicht, darum bleibt der dicke Draht kalt.": "Liegen beide Drähte im selben Stromkreis? Fließt dann durch beide Strom?", "Im dünnen Draht entsteht Magnetkraft, darum glüht er im Stromkreis.": "Wird im Versuch Eisen angezogen oder eine Nadel bewegt?",
  "Die Stahlwolle wird magnetisch und zieht sich selbst zusammen.": "Wird die Stahlwolle im Versuch von etwas angezogen, oder passiert etwas anderes mit ihr?", "Die Stahlwolle erzeugt selbst Strom und glimmt deshalb.": "Woher kommt der Strom im Versuch? Was ist die Quelle?",
  "Eisen hält Büroklammern immer fest, auch ohne Strom.": "Fallen die Büroklammern auch dann ab, wenn nichts mit dem Stromkreis geschieht?", "Die Büroklammern werden warm und fallen deshalb ab.": "Wird im Versuch etwas warm? Was passiert genau, wenn der Schalter geöffnet wird?",
  "Der Draht wird warm und schiebt die Nadel zur Seite.": "Kann ein warmer Draht eine Nadel bewegen? Was passiert mit der Nadel, sobald der Strom aus ist?", "Die Nadel dreht sich, weil der Draht Licht abgibt.": "Leuchtet im Versuch irgendetwas?",
  "Das Wasser erwärmt zuerst den Draht, dann fließt Strom.": "Was ist im Versuch zuerst da: der Strom im Draht oder die Wärme im Wasser?", "Das Wasser leitet den Strom nicht und wird deshalb warm.": "Was zeigt das Thermometer? Was heißt das für den Draht?",
  "Die Lampe leuchtet nur und gibt dabei keine Wärme ab.": "Was spürst du, wenn du die Hand neben den Glaskolben hältst?", "Die Wärme am Glaskolben kommt nur von deiner Hand.": "Woher kommt die Wärme, wenn du die Hand neben den Glaskolben hältst?",
  "Der Träger fällt auch bei eingeschaltetem Strom.": "Wann fällt der Träger im Versuch?", "Der Träger wird warm und fällt deshalb herunter.": "Wird im Versuch etwas warm? Was ändert sich beim Ausschalten?", "Der Magnet ist zu schwach für den schweren Träger.": "Hebt der Magnet den Träger im Versuch zuerst? Wann fällt er?",
  "Der Nagel erzeugt selbst Strom und wird davon warm.": "Woher kommt der Strom im Versuch? Was ist die Quelle?", "Der Draht leuchtet und zieht deshalb die Stecknadeln an.": "Leuchtet im Versuch der Draht?",
  "Der Draht wird von der Batterie angezogen und hängt durch.": "Was geschieht mit einem Draht, durch den Strom fließt und der warm wird?", "Der Draht leuchtet und wird dadurch länger, darum hängt er.": "Leuchtet im Versuch der Draht?",
  "Eisenfeilspäne bleiben an jedem Nagel haften, auch ohne Strom.": "Fallen die Späne auch dann ab, wenn der Nagel gleich bleibt? Was ändert sich beim Ausschalten?", "Die Feilspäne haften, weil der Draht heiß wird.": "Wird der Draht heiß? Was hält die Späne am Nagel, solange der Schalter geschlossen ist?",
  "Die Spitze zieht das Zinn magnetisch an und schmilzt es so.": "Wird das Zinn angezogen oder schmilzt es?", "Das Zinn schmilzt durch das Licht, das die Spitze abgibt.": "Leuchtet im Versuch die Spitze, oder wird sie heiß?",
  "Die Nadel dreht sich immer in der Nähe von Spulen.": "Wann dreht sich die Nadel im Versuch, und wann nicht?", "Die Spule erwärmt die Nadel und dreht sie dadurch weg.": "Wird im Versuch etwas warm? Was bewegt die Nadel stattdessen?",
  "Der Strom macht die Luft magnetisch und treibt sie nach außen.": "Wird Luft von Magneten angezogen? Was spürst du an der Luft?", "Die Heizdrähte leuchten, deshalb wird die Luft warm.": "Wodurch werden die Heizdrähte warm: durch Licht oder durch den Strom?",
};

function wirkungen(level: Level, rng: Rng): Gen {
  if (level < 3) {
    const vorrat = level === 1 ? WIRKUNG_1 : WIRKUNG_2;
    const m = koerbe(rng, WIRKUNG_KOERBE, vorrat, level === 1 ? 6 : 7, WIRKUNG_FEHLER);
    const weg = WIRKUNG_KOERBE.map((k, i) => `${k}: ${liste((m.left as string[]).filter((_, j) => m.answer[j] === i))}.`).join(" ");
    return aufgabe(null, [step("Welche Wirkung des Stroms nutzt das Gerät hauptsächlich? Sortiere.", [m],
      "Was macht das Gerät? Es erwärmt, leuchtet oder bewegt etwas mit Magnetkraft.", weg)], `wirkungen ${level}`);
  }
  const v = pick(rng, WIRKUNG_VERSUCHE);
  return aufgabe(`${einName(rng)} und ${einName(rng)} beobachten einen Versuch. ${v.versuch}`, [
    step(v.frage, [...(v.bild ? [v.bild] : []), wahl(rng, v.richtig, v.falsch.map((t) => ({ text: t, grund: wirkungFrage(t) })))], "Was beobachtest du: Wärme, Licht oder eine Kraft auf Eisen oder Kompass?", `Im Versuch: ${v.versuch} Das zeigt: ${v.richtig}.`),
    step("Was kannst du aus dem Versuch schließen?", [wahl(rng, v.schluss, v.falschSchluss.map((t) => ({ text: t, grund: SCHLUSS_FRAGE[t] ?? "Passt dieser Satz zu dem, was im Versuch passiert?" })))], "Bleib bei dem, was du beobachtet hast.", v.schluss),
  ], `wirkungen 3 ${v.versuch.slice(0, 40)}`);
}

// ---------------------------------------------------------------------------
// 2.6 stromkreis-gefahr

const SICHER_ = 0, GEFAEHRLICH = 1;
const GEFAHR_KARTEN: KorbKarte[] = [
  { text: "Ein Kind steckt einen Schlüssel in die Steckdose.", korb: GEFAEHRLICH }, { text: "Du fasst mit nassen Händen einen eingesteckten Föhn an.", korb: GEFAEHRLICH }, { text: "Ein Kabel hat einen Riss im Mantel, der Draht liegt frei.", korb: GEFAEHRLICH },
  { text: "Du angelst mit einem Metallstab ein Spielzeug aus dem Toaster, der noch eingesteckt ist.", korb: GEFAEHRLICH }, { text: "Du ziehst am Kabel statt am Stecker, bis das Kabel reißt.", korb: GEFAEHRLICH }, { text: "Du hängst ein Radio in die Badewanne.", korb: GEFAEHRLICH },
  { text: "Du steckst viele Geräte in eine einzige Mehrfachsteckdose, die schon heiß wird.", korb: GEFAEHRLICH }, { text: "Du schaltest die Lampe mit dem Lichtschalter ein.", korb: SICHER_ }, { text: "Du baust einen Stromkreis mit einer Flachbatterie.", korb: SICHER_ },
  { text: "Du ziehst den Stecker mit trockener Hand am Steckergehäuse heraus.", korb: SICHER_ }, { text: "Du spielst mit einer Taschenlampe.", korb: SICHER_ }, { text: "Du hörst Radio mit Batterien im Garten.", korb: SICHER_ },
  { text: "Ein Elektriker schaltet die Sicherung aus, bevor er die Lampe wechselt.", korb: SICHER_ }, { text: "Du benutzt ein Ladegerät mit unbeschädigtem Kabel.", korb: SICHER_ },
];
const GEFAHR_FEHLER: Record<string, string> = {
  "Ein Kind steckt einen Schlüssel in die Steckdose.": "Was kann passieren, wenn Metall in die Steckdose kommt?",
  "Du fasst mit nassen Händen einen eingesteckten Föhn an.": "Leitet Wasser den Strom? Was heißt das für deinen Körper?",
  "Ein Kabel hat einen Riss im Mantel, der Draht liegt frei.": "Was kann passieren, wenn du den freiliegenden Draht berührst?",
  "Du angelst mit einem Metallstab ein Spielzeug aus dem Toaster, der noch eingesteckt ist.": "Ist der Toaster noch am Strom? Wohin kann der Strom über den Metallstab fließen?",
  "Du ziehst am Kabel statt am Stecker, bis das Kabel reißt.": "Was passiert mit dem Kabel und seinem Draht, wenn man daran zieht, bis es reißt?",
  "Du hängst ein Radio in die Badewanne.": "Was kann passieren, wenn ein Gerät an der Steckdose im Wasser landet?",
  "Du steckst viele Geräte in eine einzige Mehrfachsteckdose, die schon heiß wird.": "Warum wird eine Steckdose heiß? Was kann dann passieren?",
  "Du schaltest die Lampe mit dem Lichtschalter ein.": "Berührst du dabei etwas, das offen unter Strom steht?",
  "Du baust einen Stromkreis mit einer Flachbatterie.": "Wie groß ist die Spannung einer Flachbatterie im Vergleich zur Steckdose?",
  "Du ziehst den Stecker mit trockener Hand am Steckergehäuse heraus.": "Sind deine Hände trocken? Fasst du das Gehäuse oder das Kabel an?",
  "Du spielst mit einer Taschenlampe.": "Läuft die Taschenlampe an der Steckdose oder mit Batterien?",
  "Du hörst Radio mit Batterien im Garten.": "Läuft das Radio an der Steckdose oder mit Batterien?",
  "Ein Elektriker schaltet die Sicherung aus, bevor er die Lampe wechselt.": "Ist der Strom noch an, wenn er arbeitet?",
  "Du benutzt ein Ladegerät mit unbeschädigtem Kabel.": "Ist das Kabel heil, und ist etwas nass?",
};
const GEFAHR_SZENEN: { szene: string; fehler: string[]; ok: string[] }[] = [
  { szene: "Im Badezimmer", fehler: ["Der Föhn liegt eingesteckt am Rand der vollen Badewanne.", "Ein nasses Handtuch liegt über einer Steckdose.", "Die Steckdose neben der Dusche hat keine Abdeckung."], ok: ["Die Lampe wird mit dem Zugschalter an der Decke eingeschaltet.", "Das Radio läuft mit Batterien neben der Wanne.", "Die elektrische Zahnbürste liegt trocken in der Halterung."] },
  { szene: "Im Kinderzimmer", fehler: ["Ein Kabel hat einen Riss und der Draht ist zu sehen.", "Die ungesicherte Steckdose liegt in Reichweite des Kleinkinds.", "Drei Verlängerungskabel hängen hintereinander und eine Steckdosenleiste wird heiß."], ok: ["Die Schreibtischlampe hängt an einem intakten Kabel.", "Das Spielzeugauto fährt mit Batterien.", "Der Stecker wird am Gehäuse aus der Dose gezogen."] },
  { szene: "In der Küche", fehler: ["Der Toaster ist eingesteckt, und jemand holt ein Brot mit der Gabel heraus.", "Der Wasserkocher steht neben einer Pfütze auf dem Kabel.", "Die Kaffeemaschine hat ein angeschmortes Kabel."], ok: ["Der Herd wird mit trockenen Händen eingeschaltet.", "Das Gerät wird vor dem Reinigen ausgesteckt.", "Das Radio läuft mit Batterien auf dem Regal."] },
  { szene: "Im Garten", fehler: ["Das Verlängerungskabel liegt im Gras und wird vom Rasenmäher überfahren.", "Eine Lichterkette hängt in einer Pfütze am Gartenteich.", "Der Stecker liegt im Regen, ohne geschützt zu sein."], ok: ["Die Solarlampe leuchtet am Beet.", "Der Akkurasenmäher wird nur bei trockenem Wetter benutzt.", "Das Kabel liegt hoch und trocken und ist unbeschädigt."] },
];
const GEFAHR_SZ_FRAGE: Record<string, string> = {
  "Der Föhn liegt eingesteckt am Rand der vollen Badewanne.": "Was passiert, wenn der eingesteckte Föhn ins Wasser rutscht?", "Ein nasses Handtuch liegt über einer Steckdose.": "Leitet etwas Nasses den Strom? Wohin kann er dann gelangen?", "Die Steckdose neben der Dusche hat keine Abdeckung.": "Was kann passieren, wenn Spritzwasser in die offene Steckdose kommt?",
  "Die Lampe wird mit dem Zugschalter an der Decke eingeschaltet.": "Berührst du dabei etwas, das offen unter Strom steht?", "Das Radio läuft mit Batterien neben der Wanne.": "Hängt das Radio an der Steckdose oder läuft es mit Batterien?", "Die elektrische Zahnbürste liegt trocken in der Halterung.": "Ist hier etwas beschädigt, nass oder offen?",
  "Ein Kabel hat einen Riss und der Draht ist zu sehen.": "Was kann passieren, wenn ein Kind den freiliegenden Draht berührt?", "Die ungesicherte Steckdose liegt in Reichweite des Kleinkinds.": "Was kann passieren, wenn ein Kleinkind etwas in die offene Steckdose steckt?", "Drei Verlängerungskabel hängen hintereinander und eine Steckdosenleiste wird heiß.": "Warum wird eine Steckdosenleiste heiß? Was kann dann passieren?",
  "Die Schreibtischlampe hängt an einem intakten Kabel.": "Ist das Kabel heil? Ist etwas nass oder überlastet?", "Das Spielzeugauto fährt mit Batterien.": "Wie groß ist die Spannung einer Batterie im Vergleich zur Steckdose?", "Der Stecker wird am Gehäuse aus der Dose gezogen.": "Fasst du das Kabel an oder das Gehäuse? Ist etwas beschädigt?",
  "Der Toaster ist eingesteckt, und jemand holt ein Brot mit der Gabel heraus.": "Ist der Toaster noch am Strom? Wohin kann der Strom über die Gabel fließen?", "Der Wasserkocher steht neben einer Pfütze auf dem Kabel.": "Was kann passieren, wenn Wasser an das Kabel und den Stecker kommt?", "Die Kaffeemaschine hat ein angeschmortes Kabel.": "Was kann passieren, wenn der Draht unter dem angeschmorten Mantel frei liegt?",
  "Der Herd wird mit trockenen Händen eingeschaltet.": "Sind die Hände nass? Berührst du etwas, das offen unter Strom steht?", "Das Gerät wird vor dem Reinigen ausgesteckt.": "Ist beim Reinigen noch Strom im Gerät?", "Das Radio läuft mit Batterien auf dem Regal.": "Hängt das Radio an der Steckdose oder läuft es mit Batterien?",
  "Das Verlängerungskabel liegt im Gras und wird vom Rasenmäher überfahren.": "Was passiert mit dem Kabel, wenn der Rasenmäher darüberfährt?", "Eine Lichterkette hängt in einer Pfütze am Gartenteich.": "Was kann passieren, wenn eine eingesteckte Lichterkette im Wasser hängt?", "Der Stecker liegt im Regen, ohne geschützt zu sein.": "Was kann passieren, wenn Regen an den Stecker kommt?",
  "Die Solarlampe leuchtet am Beet.": "Hängt die Lampe an der Steckdose oder läuft sie mit Sonnenenergie?", "Der Akkurasenmäher wird nur bei trockenem Wetter benutzt.": "Hängt der Mäher an der Steckdose oder läuft er mit Akku? Ist etwas nass?", "Das Kabel liegt hoch und trocken und ist unbeschädigt.": "Ist das Kabel heil? Ist etwas nass oder überlastet?",
};
const REGEL_FRAGE: Record<string, string> = {
  "Den Föhn noch einmal kurz anschalten, um zu sehen, ob er geht.": "Was kann passieren, wenn Strom durch ein angeschmortes Kabel fließt?", "Das Kabel mit den Fingern befühlen, wo es verbrannt riecht.": "Kann der Draht unter dem angeschmorten Mantel frei liegen? Was passiert, wenn du ihn berührst?", "Das Kabel mit Klebeband umwickeln und weiterföhnen.": "Ist ein Kabel mit Klebeband wieder heil? Was kann beim Weiterföhnen geschehen?",
  "Ihn sofort mit beiden Händen packen und von der Steckdose wegziehen.": "Kann der Strom auch durch dich fließen, wenn du ihn anfasst? Ist der Strom schon aus?", "Ihn mit trockenen Händen kräftig von der Steckdose wegziehen.": "Schützen trockene Hände, wenn er noch unter Strom steht?", "Warten, bis er die Nadel von allein wieder loslässt.": "Was kann in der Zeit passieren, in der Strom durch seinen Körper fließt?",
  "Noch ein weiteres Gerät anschließen, damit sich die Last verteilt.": "Was passiert mit dem heißen Kabel, wenn noch mehr Strom hindurchfließt?", "Das Kabel in ein Handtuch wickeln, damit nichts passiert.": "Wohin soll die Wärme des Kabels dann?", "Das Kabel eng aufrollen, damit es sich besser abkühlt.": "Kühlt ein Kabel besser ab, wenn die Windungen die Wärme einschließen?",
  "Die Lampe bei eingeschaltetem Strom vorsichtig herausdrehen.": "Ist der Strom aus, wenn du in die Fassung greifst?", "Mit feuchten Händen arbeiten, damit die Lampe nicht rutscht.": "Leitet Wasser den Strom? Was heißt das für deinen Körper?", "Mit einem Metalllöffel in der Fassung nachhelfen, wenn sie klemmt.": "Leitet Metall den Strom? Wohin könnte er fließen?",
  "Den Draht mit einem trockenen Stock vorsichtig wegschieben.": "Kann Strom auch durch einen Stock fließen, vor allem, wenn er feucht ist?", "Vorsichtig über den Draht steigen und schnell weitergehen.": "Kann der Boden um den Draht herum Strom leiten?", "Den Draht mit den Händen aufheben und zur Seite legen.": "Was passiert, wenn du einen Draht anfasst, der unter Spannung steht?",
  "Mit Klebeband umwickeln und danach ganz normal weiterbenutzen.": "Ist das Kabel mit Klebeband wieder sicher? Was kann beim Benutzen geschehen?", "Das Kabel eingesteckt flicken, damit es schneller geht.": "Ist an dem Kabel noch Strom, während du daran arbeitest?", "Den Riss nicht beachten, solange das Gerät noch funktioniert.": "Was kann passieren, wenn der Draht frei liegt und jemand ihn berührt?",
  "Den Drachen mit einer langen Metallstange vorsichtig herunterholen.": "Leitet Metall den Strom? Wohin könnte er fließen?", "Auf den Mast klettern und den Drachen vorsichtig befreien.": "Was ist an einem Strommast gefährlich?", "An der Leine kräftig ziehen, bis sich der Drachen löst.": "Kann Strom auch durch eine Leine fließen, vor allem, wenn sie feucht ist?",
  "Es darf klettern, wenn es sich gut festhält und aufpasst.": "Schützt ein guter Halt vor dem Strom an den Leitungen?", "Es darf klettern, solange es draußen trocken ist und nicht regnet.": "Ist die Leitung bei trockenem Wetter ungefährlich?", "Man lässt es oben, bis es von allein wieder herunterkommt.": "Wie lange ist das Kind dort oben in Gefahr?",
  "Den Föhn mit nassen Händen anfassen, das geht schon.": "Leitet Wasser den Strom? Was heißt das für deinen Körper?", "Erst föhnen und die Hände erst danach abtrocknen.": "Wann sind die Hände nass: beim Föhnen oder erst danach?", "Den Föhn auf den Badewannenrand legen und weiterföhnen.": "Was passiert, wenn der Föhn ins Wasser rutscht?",
  "Sie weiter benutzen, solange sie noch funktioniert und nicht brennt.": "Was kann passieren, wenn eine Steckdose schon verschmort riecht?", "Mit den Fingern auf die Steckdose drücken, ob sie locker sitzt.": "Kann an der Steckdose Strom anliegen? Was passiert, wenn du sie berührst?", "Ein feuchtes Tuch darüberlegen, damit sie schneller abkühlt.": "Leitet etwas Feuchtes den Strom?",
  "Das Spielzeug an die Steckdose stecken, während du wechselst.": "Was passiert, wenn das Spielzeug an der Steckdose hängt und du in den Batteriefächern hantierst?", "Die Batterien mit Alufolie überbrücken, damit nichts ausgeht.": "Was passiert, wenn du Plus und Minus einer Batterie mit Metall verbindest?", "Die Kontakte im Fach mit einem Draht verbinden, bevor du wechselst.": "Was passiert, wenn du die beiden Pole einer Batterie mit einem Draht verbindest?",
};
const GEFAHR_REGELN: { situation: string; richtig: string; falsch: string[]; hint: string }[] = [
  { situation: "Ein Kabel am Föhn ist angeschmort und riecht verbrannt.", richtig: "Den Stecker ziehen und einen Erwachsenen informieren.", falsch: ["Den Föhn noch einmal kurz anschalten, um zu sehen, ob er geht.", "Das Kabel mit den Fingern befühlen, wo es verbrannt riecht.", "Das Kabel mit Klebeband umwickeln und weiterföhnen."], hint: "Was musst du zuerst tun, damit nichts mehr passieren kann, ohne dich selbst zu gefährden?" },
  { situation: "Dein kleiner Bruder steckt eine Nadel in die Steckdose.", richtig: "Ihn nicht anfassen, den Strom abschalten lassen und Hilfe holen.", falsch: ["Ihn sofort mit beiden Händen packen und von der Steckdose wegziehen.", "Ihn mit trockenen Händen kräftig von der Steckdose wegziehen.", "Warten, bis er die Nadel von allein wieder loslässt."], hint: "Was geschieht mit dir, wenn er noch unter Strom steht und du ihn anfasst?" },
  { situation: "Ein Verlängerungskabel mit zu vielen Geräten wird heiß.", richtig: "Einige Geräte abstecken und das Kabel abkühlen lassen.", falsch: ["Noch ein weiteres Gerät anschließen, damit sich die Last verteilt.", "Das Kabel in ein Handtuch wickeln, damit nichts passiert.", "Das Kabel eng aufrollen, damit es sich besser abkühlt."], hint: "Was bewirkt es, wenn viele Geräte zugleich Strom durch dasselbe Kabel ziehen?" },
  { situation: "Du willst eine Lampe auswechseln.", richtig: "Zuerst die Sicherung ausschalten, dann erst die Lampe wechseln.", falsch: ["Die Lampe bei eingeschaltetem Strom vorsichtig herausdrehen.", "Mit feuchten Händen arbeiten, damit die Lampe nicht rutscht.", "Mit einem Metalllöffel in der Fassung nachhelfen, wenn sie klemmt."], hint: "Was muss mit dem Strom geschehen sein, bevor du in die Fassung greifst?" },
  { situation: "Beim Gewitter steht eine Freileitung am Feldweg unter Spannung, ein Draht liegt am Boden.", richtig: "Abstand halten und die Feuerwehr oder Polizei rufen.", falsch: ["Den Draht mit einem trockenen Stock vorsichtig wegschieben.", "Vorsichtig über den Draht steigen und schnell weitergehen.", "Den Draht mit den Händen aufheben und zur Seite legen."], hint: "Wohin kann der Strom fließen, wenn du in die Nähe des Drahtes kommst?" },
  { situation: "Du willst ein Kabel flicken, das einen Riss hat.", richtig: "Das Kabel ausstecken und einen Erwachsenen ersetzen lassen.", falsch: ["Mit Klebeband umwickeln und danach ganz normal weiterbenutzen.", "Das Kabel eingesteckt flicken, damit es schneller geht.", "Den Riss nicht beachten, solange das Gerät noch funktioniert."], hint: "Was kann ein Riss im Mantel mit dem Draht im Inneren machen?" },
  { situation: "Dein Drachen hat sich in einer Hochspannungsleitung verfangen.", richtig: "Abstand halten, Erwachsene holen, den Drachen hängen lassen.", falsch: ["Den Drachen mit einer langen Metallstange vorsichtig herunterholen.", "Auf den Mast klettern und den Drachen vorsichtig befreien.", "An der Leine kräftig ziehen, bis sich der Drachen löst."], hint: "Kann Strom auch durch Leine und Stange zu dir fließen?" },
  { situation: "Ein Kind klettert auf einen Strommast.", richtig: "Es muss sofort herunter, denn auf Strommasten klettert man nie.", falsch: ["Es darf klettern, wenn es sich gut festhält und aufpasst.", "Es darf klettern, solange es draußen trocken ist und nicht regnet.", "Man lässt es oben, bis es von allein wieder herunterkommt."], hint: "Was ist an Leitungen und Anlagen für das Kind gefährlich?" },
  { situation: "Du hast nasse Haare und möchtest den Föhn einschalten.", richtig: "Erst die Hände abtrocknen und nicht am Wasser föhnen.", falsch: ["Den Föhn mit nassen Händen anfassen, das geht schon.", "Erst föhnen und die Hände erst danach abtrocknen.", "Den Föhn auf den Badewannenrand legen und weiterföhnen."], hint: "Was leitet den Strom: trockene oder nasse Hände?" },
  { situation: "Die Steckdose ist warm und riecht verschmort.", richtig: "Die Sicherung ausschalten lassen und Erwachsene informieren.", falsch: ["Sie weiter benutzen, solange sie noch funktioniert und nicht brennt.", "Mit den Fingern auf die Steckdose drücken, ob sie locker sitzt.", "Ein feuchtes Tuch darüberlegen, damit sie schneller abkühlt."], hint: "Was muss zuerst mit dem Strom geschehen, ohne dass du etwas berührst?" },
  { situation: "Du möchtest die Batterien in deinem Spielzeug wechseln.", richtig: "Zuerst das Spielzeug ausschalten, dann die Batterien tauschen.", falsch: ["Das Spielzeug an die Steckdose stecken, während du wechselst.", "Die Batterien mit Alufolie überbrücken, damit nichts ausgeht.", "Die Kontakte im Fach mit einem Draht verbinden, bevor du wechselst."], hint: "Woher bekommt das Spielzeug seinen Strom, und was tust du vor dem Wechseln?" },
];

function gefahr(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Ist die Situation sicher oder gefährlich? Sortiere.", [koerbe(rng, ["sicher", "gefährlich"], GEFAHR_KARTEN, 6, GEFAHR_FEHLER)],
      "Gefährlich ist, wenn Strom aus der Steckdose durch deinen Körper fließen könnte.", "Gefährlich sind beschädigte Kabel, nasse Hände, Metallgegenstände in der Steckdose und überlastete Mehrfachstecker.")], "gefahr 1");
  }
  if (level === 2) {
    const sz = pick(rng, GEFAHR_SZENEN);
    const f = sample(rng, sz.fehler, pick(rng, [2, 3]));
    const o = sample(rng, sz.ok, pick(rng, [2, 3]));
    const alle = shuffled(rng, [...f.map((t) => ({ t, f: true })), ...o.map((t) => ({ t, f: false }))]);
    return aufgabe(`${sz.szene} ist einiges zu sehen.`, [step("Was ist hier gefährlich? Wähle alle gefährlichen Situationen.", [{ t: "choice", multiple: true, options: alle.map((x) => x.t), answer: alle.flatMap((x, i) => (x.f ? [i] : [])),
      mistakes: alle.map((x, option) => ({ option, message: GEFAHR_SZ_FRAGE[x.t] ?? (x.f ? "Was kann hier passieren, wenn Strom aus der Steckdose durch deinen Körper fließt?" : "Ist hier etwas beschädigt, nass oder überlastet? Oder arbeitet das Gerät mit Batterie, Akku oder Sonne?") })) }],
      "Achte auf Wasser, beschädigte Kabel und Metallgegenstände an Stromquellen.", "Gefährlich sind beschädigte Kabel, Wasser in der Nähe von Strom und überlastete Steckdosen.")], `gefahr 2 ${sz.szene} ${f.map((x) => x.length).join("")} ${o.map((x) => x.length).join("")}`);
  }
  const r = pick(rng, GEFAHR_REGELN);
  return aufgabe(r.situation, [
    step("Welche Regel gilt in dieser Situation?", [wahl(rng, r.richtig, r.falsch.map((t) => ({ text: t, grund: REGEL_FRAGE[t] ?? "Was kann passieren, wenn du so vorgehst? Bleibst du dabei sicher?" })))], r.hint, r.richtig),
    pick(rng, [
      step("Und was gilt immer bei Strom aus der Steckdose?", [wahl(rng, "Steckdosenstrom ist lebensgefährlich, Batteriestrom im Spielzeug nicht.", [
        { text: "Strom aus der Steckdose ist ungefährlich, solange das Kabel kurz ist.", grund: "Spielt die Länge des Kabels eine Rolle für den Strom, der durch deinen Körper fließt?" },
        { text: "Nur Geräte mit Batterien sind gefährlich, die Steckdose ist harmlos.", grund: "Wie stark ist die Spannung einer Batterie, wie stark die einer Steckdose?" },
      ])], "Was weißt du über die Spannung der Steckdose und die einer Batterie?", "Aus der Steckdose kommen 230 V. Das ist lebensgefährlich. Batterien mit 1,5 V oder 4,5 V sind für dich ungefährlich."),
      step("Jemand hat an einem Gerät einen Stromschlag bekommen. Was tust du?", [wahl(rng, "Den Strom abschalten lassen und den Notruf 112 rufen.", [
        { text: "Die Person sofort mit bloßen Händen vom Gerät wegziehen.", grund: "Kann der Strom auch durch dich fließen, wenn du sie anfasst? Ist der Strom schon aus?" },
        { text: "Abwarten, ob es der Person von allein wieder besser geht.", grund: "Was kann in der Zeit des Abwartens mit dem Körper der Person passieren?" },
      ])], "Bei einem Stromschlag zählt jede Minute. Aber wie bleibst du selbst sicher?", "Erst wird der Strom ausgeschaltet, dann rufst du den Notruf 112. Berühre die Person erst, wenn der Strom aus ist."),
    ]),
  ], `gefahr 3 ${r.situation}`);
}

// ---------------------------------------------------------------------------
// 2.7 Elektromagnet: stromkreis-em-aufbau, stromkreis-em-wirkung, stromkreis-em-staerke (mit der Elektromagnet-Szene: Spule, Eisenkern,
// Batterien, Schalter, Büroklammern; die Zahl der Büroklammern rechnet physik/elektromagnet.ts)

const emSz = (windungen: number, batterien: number, kern: boolean, an = true): ElektromagnetSzene => ({ windungen, batterien, kern, an });
const bk = (k: number) => (k === 1 ? "Büroklammer" : "Büroklammern");

// ---------------------------------------------------------------------------
// 2.7 stromkreis-em-aufbau

const EM_TEILE: { teil: string; aufgaben: string[] }[] = [
  { teil: "Spule", aufgaben: ["Draht, der viele Male aufgewickelt ist", "aufgewickelter Draht, durch den der Strom fließt"] },
  { teil: "Eisenkern", aufgaben: ["Stab in der Spule, der die Magnetwirkung verstärkt", "Stab, der in der Spule steckt und mitmagnetisiert wird"] },
  { teil: "Batterie", aufgaben: ["liefert den Strom für die Spule", "ist die Stromquelle des Elektromagneten"] },
  { teil: "Schalter", aufgaben: ["schließt oder öffnet den Stromkreis", "schaltet den Elektromagneten ein und aus"] },
];
const EM_STOER = ["die Unterlage, auf der die Büroklammern liegen", "das Gehäuse, das alles zusammenhält"];

function emAufbau(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const teile = sample(rng, EM_TEILE, pick(rng, [3, 4]));
    const paare = teile.map((t) => ({ links: t.teil, rechts: pick(rng, t.aufgaben) }));
    const sz = emSz(pick(rng, [100, 200, 300]), pick(rng, [1, 2, 3]), true);
    return aufgabe("Du siehst einen Elektromagneten.", [
      step("Ordne jedem Teil seine Aufgabe zu.", [elektromagnetBild(sz, [], "Spule, Eisenkern, Batterie und Schalter. Unten liegen Büroklammern."), zuordnen(rng, paare, [pick(rng, EM_STOER)])],
        "Welches Teil liefert den Strom? Welches öffnet und schließt den Stromkreis?", paare.map((p) => `${p.links}: ${p.rechts}`).join(". ") + "."),
      step("Was braucht ein Elektromagnet mindestens, damit er wirkt?", [wahl(rng, "eine Spule und eine Batterie in einem geschlossenen Stromkreis", [
        { text: "einen Dauermagneten und eine Spule, durch die kein Strom fließt", grund: "Was braucht die Spule, damit sie selbst zum Magneten wird?" },
        { text: "nur einen Eisenkern, denn Eisen zieht von allein Büroklammern an", grund: "Zieht ein einzelner Eisenstab Büroklammern an? Was fehlt, damit er selbst magnetisch wird?" },
        { text: "eine Batterie mit Schalter und Kabeln, aber ohne Spule", grund: "Was macht den Draht zum Magneten? Reicht es, wenn er nur gerade liegt?" },
      ])],
        "Was ist unbedingt nötig, damit die Spule magnetisch wird, und was verstärkt sie nur?", "Eine Spule im geschlossenen Stromkreis wirkt wie ein Magnet. Der Eisenkern macht sie stärker."),
    ], `em-aufbau 1 ${teile.map((t) => t.teil.length).join("")} ${paare.map((p) => p.rechts.length).join(",")}`);
  }
  if (level === 2) {
    const w = pick(rng, [200, 250, 300, 350, 400]), b = pick(rng, [1, 2, 3]);
    const zaehleMit = rng() < 0.5;
    const mitErst = rng() < 0.5;
    const [a, c] = mitErst ? [emSz(w, b, true), emSz(w, b, false)] : [emSz(w, b, false), emSz(w, b, true)];
    const w2 = w <= 300 ? w + 100 : w - 100, b2 = b === 3 ? 2 : b + 1; // anderer Aufbau im dritten Schritt: die Zahl aus Schritt 1 reicht nicht zum Abschreiben
    const mit = mitErst ? "Aufbau A" : "Aufbau B", ohne = mitErst ? "Aufbau B" : "Aufbau A";
    return aufgabe("Zwei Elektromagnete haben gleich viele Windungen und gleich viele Batterien. Nur der Eisenkern ist verschieden.", [
      step("Welcher Elektromagnet hält mehr Büroklammern?", [elektromagnetBild(a, [], "Aufbau A"), elektromagnetBild(c, [], "Aufbau B"), wahl(rng, `${mit}, der Elektromagnet mit Eisenkern`, [{ text: `${ohne}, der Elektromagnet ohne Eisenkern`, grund: "Schau nach, welcher Aufbau einen Eisenkern in der Spule hat. Was ändert der Eisenkern an der Magnetwirkung?" }, { text: "Beide halten gleich viele Büroklammern.", grund: "Zähle die Büroklammern an beiden Aufbauten. Sind es wirklich gleich viele?" }])],
        "Zähle die hängenden Büroklammern. Schau auch, bei welchem Aufbau der Eisenkern in der Spule steckt.", `${mit} hält mehr Büroklammern. Er hat einen Eisenkern.`),
      step("Warum unterscheiden sich die beiden Elektromagnete?", [wahl(rng, "Der Eisenkern wird in der Spule mit magnetisiert und verstärkt sie.", [
        { text: "Der Eisenkern macht die Batterie stärker, sodass mehr Strom fließt.", grund: "Kann ein Stab in der Spule etwas an der Batterie ändern?" },
        { text: "Der Eisenkern ist selbst ein Dauermagnet, der ohne Strom Büroklammern hält.", grund: "Hält der Eisenkern auch dann Büroklammern, wenn kein Strom durch die Spule fließt?" },
        { text: "Der Eisenkern lässt zusätzlichen Strom in der Spule entstehen.", grund: "Woher kommt der Strom in der Spule? Kann ein Eisenstab Strom liefern?" },
      ])],
        "Was geschieht mit Eisen, das in einer Spule steckt, durch die Strom fließt?", "Der Strom macht die Spule zum Magneten. Das Eisen in der Spule wird mit magnetisiert, das verstärkt die Wirkung."),
      step(`Zähle: Wie viele Büroklammern hängen am Elektromagneten ${zaehleMit ? "mit" : "ohne"} Eisenkern?`, [elektromagnetAblesen(emSz(w2, b2, zaehleMit))],
        "Zähle nur die Büroklammern, die am Elektromagneten hängen, nicht die auf dem Tisch.", `Am Elektromagneten ${zaehleMit ? "mit" : "ohne"} Eisenkern ${klammern(w2, b2, zaehleMit, true) === 1 ? "hängt" : "hängen"} ${klammern(w2, b2, zaehleMit, true)} ${bk(klammern(w2, b2, zaehleMit, true))}.`),
    ], `em-aufbau 2 ${w} ${b} ${mitErst} ${zaehleMit}`);
  }
  const start = pick(rng, [
    { an: false, kern: true, fehler: "Der Schalter war offen, darum floss kein Strom.", falsch: [{ text: "Es waren zu wenige Batterien am Stromkreis angeschlossen.", grund: "Fließt bei offenem Schalter Strom, egal wie viele Batterien es sind?" }, { text: "Die Spule war falsch herum angeschlossen, darum hing nichts.", grund: "Fließt bei offenem Schalter Strom? Und wirkt sich die Richtung auf die Stärke aus?" }] },
    { an: true, kern: false, fehler: "Der Eisenkern fehlte, darum war die Spule zu schwach.", falsch: [{ text: "Der Schalter war offen, darum floss kein Strom.", grund: "Ist der Schalter in diesem Aufbau offen oder geschlossen? Was zeigt dir das?" }, { text: "Die Batterie war falsch herum angeschlossen, darum hing nichts.", grund: "Hält ein Elektromagnet bei umgekehrter Stromrichtung keine Büroklammern? Was ändert sich dabei nur?" }] },
    { an: false, kern: false, fehler: "Der Schalter war offen, darum floss kein Strom.", falsch: [{ text: "Der Eisenkern fehlte, ohne Eisenkern fließt kein Strom.", grund: "Braucht der Strom einen Eisenkern, um durch den Draht zu fließen? Wozu ist der Eisenkern da?" }, { text: "Es waren zu viele Windungen auf der Spule, darum hing nichts.", grund: "Machen mehr Windungen den Elektromagneten stärker oder schwächer?" }] },
  ]);
  // Ohne Eisenkern darf bei geschlossenem Schalter wirklich keine Büroklammer hängen (Windungen mal Batterien unter 400)
  const [w, b] = start.an && !start.kern ? pick(rng, [[100, 1], [200, 1], [300, 1], [100, 2], [100, 3], [200, 1]] as const) : [pick(rng, [200, 300, 400]), pick(rng, [1, 2, 3])];
  const n = pick(rng, [3, 4, 5]);
  const schritte = [
    ["Den Draht in vielen Windungen um den Eisenkern wickeln.", "Den Draht um einen Eisenkern wickeln, bis die Spule fertig ist."],
    ["Die Enden des Drahts mit Batterie und Schalter verbinden.", "Spule, Batterie und Schalter zu einem Stromkreis verbinden."],
    ["Den Schalter schließen.", "Den Schalter zumachen, damit Strom fließt."],
    ["Der Elektromagnet zieht Büroklammern an.", "Büroklammern bleiben am Elektromagneten hängen."],
  ].map((v) => pick(rng, v));
  return aufgabe("Du baust einen Elektromagneten und willst Büroklammern damit anheben.", [
    step("Bringe die Schritte in die richtige Reihenfolge.", [{ ...ordnenGemischt(rng, schritte, "vom Aufbauen bis zum Anziehen"), placeHints: schritte.map((_, i) => `Der Schritt an Platz ${i + 1} passt noch nicht. Was muss davor geschehen sein?`) }], "Erst wird die Spule gebaut, dann der Stromkreis geschlossen.", schritte.join(" ")),
    step(`Dieser Elektromagnet hält keine Büroklammer. Stelle ihn so ein, dass mindestens ${n} ${bk(n)} hängen.`, [elektromagnetGap({ szene: emSz(w, b, start.kern, start.an), ziel: "mindestens", n, regler: ["windungen", "batterien", "kern", "schalter"] })],
      "Fließt überhaupt Strom? Und steckt ein Eisenkern in der Spule?", `Du musst ${[...(start.an ? [] : ["den Schalter schließen"]), ...(start.kern ? [] : ["einen Eisenkern einsetzen"])].join(" und ")}. Wenn das noch nicht reicht, nimmst du mehr Windungen oder Batterien.`),
    step("Warum hielt der Elektromagnet am Anfang keine Büroklammer?", [wahl(rng, start.fehler, start.falsch)], "Was war am Anfang an diesem Aufbau noch nicht so, wie er sein muss?", start.fehler),
  ], `em-aufbau 3 ${start.an} ${start.kern} ${w} ${b} ${n} ${schritte.map((s) => s.length).join(",")}`);
}

// ---------------------------------------------------------------------------
// 2.7 stromkreis-em-wirkung

const EM_AUSSAGEN: KorbKarte[] = [
  { text: "Ein Elektromagnet wirkt nur, solange Strom fließt.", korb: 0 },
  { text: "Einen Elektromagneten kann man ein- und ausschalten.", korb: 0 },
  { text: "Ohne Strom ist die Spule kein Magnet.", korb: 0 },
  { text: "Eine Spule mit Eisenkern und Strom zieht Eisen an.", korb: 0 },
  { text: "Ein Elektromagnet hat einen Nordpol und einen Südpol.", korb: 0 },
  { text: "Mit mehr Strom wird ein Elektromagnet stärker.", korb: 0 },
  { text: "Ein Elektromagnet bleibt magnetisch, wenn man den Schalter öffnet.", korb: 1 },
  { text: "Ein Elektromagnet zieht auch Holz und Kunststoff an.", korb: 1 },
  { text: "Ein Elektromagnet hat nur einen Pol.", korb: 1 },
  { text: "Ein Elektromagnet braucht keine Stromquelle.", korb: 1 },
  { text: "Ein Elektromagnet ist immer gleich stark.", korb: 1 },
  { text: "Die Büroklammern bleiben hängen, wenn man den Strom ausschaltet.", korb: 1 },
];
const EM_AUSSAGEN_FEHLER: Record<string, string> = {
  "Ein Elektromagnet wirkt nur, solange Strom fließt.": "Was passiert mit der Magnetwirkung, wenn du den Schalter öffnest?",
  "Einen Elektromagneten kann man ein- und ausschalten.": "Womit schaltest du den Elektromagneten? Was ändert sich dabei im Stromkreis?",
  "Ohne Strom ist die Spule kein Magnet.": "Was passiert mit einer Spule, durch die kein Strom fließt?",
  "Eine Spule mit Eisenkern und Strom zieht Eisen an.": "Wie ist ein Elektromagnet aufgebaut? Fehlt in dieser Aussage etwas?",
  "Ein Elektromagnet hat einen Nordpol und einen Südpol.": "Wie viele Pole hat ein Stabmagnet? Und ein Elektromagnet?",
  "Mit mehr Strom wird ein Elektromagnet stärker.": "Was ändert sich im Versuch, wenn du eine Batterie dazunimmst?",
  "Ein Elektromagnet bleibt magnetisch, wenn man den Schalter öffnet.": "Fließt bei offenem Schalter noch Strom? Was heißt das für den Magneten?",
  "Ein Elektromagnet zieht auch Holz und Kunststoff an.": "Welche Stoffe zieht ein Magnet an? Gehören Holz und Kunststoff dazu?",
  "Ein Elektromagnet hat nur einen Pol.": "Kann ein Magnet nur einen Pol haben?",
  "Ein Elektromagnet braucht keine Stromquelle.": "Woher kommt der Strom für die Spule?",
  "Ein Elektromagnet ist immer gleich stark.": "Kannst du die Stärke ändern? Womit?",
  "Die Büroklammern bleiben hängen, wenn man den Strom ausschaltet.": "Was geschieht im Versuch mit den Büroklammern, wenn du den Schalter öffnest?",
};
const EM_POLE: { tat: string; tausch: boolean; erkl: string }[] = [
  { tat: "Du drehst die Batterie um.", tausch: true, erkl: "Fließt der Strom in die andere Richtung, tauschen Nordpol und Südpol die Plätze." },
  { tat: "Du vertauschst die beiden Anschlüsse an der Spule.", tausch: true, erkl: "Fließt der Strom in die andere Richtung, tauschen Nordpol und Südpol die Plätze." },
  { tat: "Du schließt eine zweite Batterie genauso herum dazu.", tausch: false, erkl: "Die Stromrichtung ist gleich geblieben, darum bleiben die Pole an ihrem Platz. Der Elektromagnet wird nur stärker." },
  { tat: "Du wickelst weitere Windungen auf die Spule, genauso herum wie die anderen.", tausch: false, erkl: "Die Stromrichtung ist gleich geblieben, darum bleiben die Pole an ihrem Platz. Der Elektromagnet wird nur stärker." },
  { tat: "Du öffnest den Schalter und schließt ihn wieder. Sonst änderst du nichts.", tausch: false, erkl: "Die Stromrichtung ist gleich geblieben, darum liegen die Pole wieder an derselben Stelle." },
  { tat: "Du drehst die Batterie herum und schließt den Schalter wieder.", tausch: true, erkl: "Fließt der Strom in die andere Richtung, tauschen Nordpol und Südpol die Plätze." },
  { tat: "Du vertauschst Plus und Minus an der Batterie.", tausch: true, erkl: "Fließt der Strom in die andere Richtung, tauschen Nordpol und Südpol die Plätze." },
  { tat: "Du setzt den Eisenkern in die Spule.", tausch: false, erkl: "Die Stromrichtung ist gleich geblieben, darum bleiben die Pole an ihrem Platz. Der Elektromagnet wird nur stärker." },
  { tat: "Du schließt eine dritte Batterie genauso herum an.", tausch: false, erkl: "Die Stromrichtung ist gleich geblieben, darum bleiben die Pole an ihrem Platz. Der Elektromagnet wird nur stärker." },
  { tat: "Du wickelst die Spule neu auf, genauso herum wie vorher, und lässt die Batterie, wie sie ist.", tausch: false, erkl: "Die Stromrichtung ist gleich geblieben, darum bleiben die Pole an ihrem Platz." },
  { tat: "Du polst die Batterie am Elektromagneten um.", tausch: true, erkl: "Fließt der Strom in die andere Richtung, tauschen Nordpol und Südpol die Plätze." },
];
const EM_VERGLEICH: KorbKarte[] = [
  { text: "kann ausgeschaltet werden", korb: 0 }, { text: "braucht Strom", korb: 0 }, { text: "Stärke lässt sich einstellen", korb: 0 }, { text: "Pole lassen sich durch Umpolen tauschen", korb: 0 },
  { text: "wirkt ohne Strom", korb: 1 }, { text: "bleibt immer gleich stark", korb: 1 }, { text: "braucht kein Kabel", korb: 1 },
  { text: "hat einen Nordpol und einen Südpol", korb: 2 }, { text: "zieht Eisen an", korb: 2 }, { text: "zieht ungleichnamige Pole an", korb: 2 }, { text: "stößt gleichnamige Pole ab", korb: 2 }, { text: "zieht kein Holz an", korb: 2 },
];
// Nur wenige Karten bekommen eine Frage, damit bei mehreren falschen Karten nicht eine ganze Liste erscheint (Lösung durch Ausschluss)
const EM_VERGLEICH_FEHLER: Record<string, string> = {
  "kann ausgeschaltet werden": "Was müsstest du tun, um die Wirkung abzuschalten? Geht das bei beiden Magneten?",
  "braucht Strom": "Hängt am Kühlschrankmagneten ein Kabel? Wo kommt der Strom beim Elektromagneten her?",
  "wirkt ohne Strom": "Was passiert mit der Wirkung, wenn kein Strom fließt? Gilt das für beide Magnete?",
};
const EM_ALLTAG: { situation: string; richtig: string; falsch: Falsch[]; hint: string; erkl: string }[] = [
  { situation: "Ein Kran auf dem Schrottplatz soll Eisenteile aufheben und an anderer Stelle wieder fallen lassen.", richtig: "ein Elektromagnet, weil man ihn ausschalten kann", falsch: [{ text: "ein Dauermagnet, weil er immer stark bleibt", grund: "Soll der Magnet die Last auch wieder loslassen? Kannst du einen Dauermagneten ausschalten?" }, { text: "beide, weil man jeden Magneten ausschalten kann", grund: "Kannst du einen Magneten am Kühlschrank einfach ausschalten?" }], hint: "Der Magnet muss die Last auch wieder loslassen.", erkl: "Den Elektromagneten schaltest du aus, dann fällt die Last herunter." },
  { situation: "Ein Magnet soll Zettel an der Pinnwand halten, ohne dass Strom nötig ist.", richtig: "ein Dauermagnet, weil er ohne Strom wirkt", falsch: [{ text: "ein Elektromagnet, weil er immer wirkt", grund: "Wirkt ein Elektromagnet auch dann, wenn der Schalter offen ist?" }, { text: "ein Elektromagnet, auch wenn keine Batterie dran ist", grund: "Fließt ohne Batterie Strom durch die Spule? Was heißt das für die Magnetwirkung?" }], hint: "Welcher Magnet braucht keine Stromquelle?", erkl: "Ein Dauermagnet wirkt von allein, auch ohne Strom." },
  { situation: "Ein Türöffner soll die Tür nur freigeben, wenn jemand den Knopf drückt.", richtig: "ein Elektromagnet, weil er sich per Knopf schalten lässt", falsch: [{ text: "ein Dauermagnet, weil er keine Batterie braucht", grund: "Soll der Magnet immer wirken, oder nur dann, wenn jemand den Knopf drückt?" }, { text: "ein Elektromagnet, weil er immer gleich stark bleibt", grund: "Bleibt ein Elektromagnet auch bei offenem Schalter stark? Kann man seine Stärke ändern?" }], hint: "Der Magnet soll nur auf Knopfdruck wirken oder nicht wirken.", erkl: "Beim Knopfdruck ändert sich der Strom, und der Elektromagnet hält oder lässt los." },
  { situation: "Ein Magnet soll Tag und Nacht den Kühlschrank-Zettel halten.", richtig: "ein Dauermagnet, weil er immer und ohne Strom wirkt", falsch: [{ text: "ein Elektromagnet, weil er nie Strom braucht", grund: "Braucht ein Elektromagnet Strom, damit er wirkt?" }, { text: "ein Elektromagnet, weil er sich nie abschalten lässt", grund: "Lässt sich ein Elektromagnet abschalten? Was geschieht beim Öffnen des Schalters?" }], hint: "Soll bei diesem Magneten etwas angeschlossen sein?", erkl: "Ein Dauermagnet wirkt immer, ohne Stromquelle." },
];

function emWirkung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const w = pick(rng, [200, 300, 400]), b = pick(rng, [2, 3]);
    const karten = koerbe(rng, ["richtig", "falsch"], EM_AUSSAGEN, pick(rng, [4, 5]), EM_AUSSAGEN_FEHLER);
    return aufgabe("Ein Elektromagnet hält Büroklammern fest.", [
      step("Bringe den Elektromagneten dazu, alle Büroklammern loszulassen. Du darfst sie nicht anfassen.", [elektromagnetGap({ szene: emSz(w, b, true, true), ziel: "aus" })],
        "Was kannst du am Stromkreis ändern?", "Du öffnest den Schalter. Dann fließt kein Strom mehr, und die Magnetwirkung ist weg."),
      step("Sind die Aussagen richtig oder falsch? Sortiere sie.", [karten],
        "Denk an den Versuch: Was passiert mit den Büroklammern, wenn du den Schalter öffnest?", "Ein Elektromagnet wirkt nur, solange Strom fließt."),
    ], `em-wirkung 1 ${w} ${b} ${karten.left.map((l) => (l as string).length).join(",")}`);
  }
  if (level === 2) {
    const e = pick(rng, EM_POLE);
    const vorher = rng() < 0.5; // Nordpol vorher links
    const jetzt = e.tausch ? !vorher : vorher;
    const gesucht = [0, 1];
    const pole = (nl: boolean) => (nl ? "links der Nordpol, rechts der Südpol" : "links der Südpol, rechts der Nordpol");
    return aufgabe(`Ein Elektromagnet verhält sich wie ein Stabmagnet. Vorher gilt: ${pole(vorher)}.`, [
      step(`${e.tat} ${gesucht.length === 2 ? "Beschrifte die Pole des Elektromagneten jetzt" : "Beschrifte den fehlenden Pol des Elektromagneten jetzt"} mit N (Nordpol) oder S (Südpol).`, [magnetBild([magnet(vorher)], { caption: "Vorher" }), magnetGap({ modus: "pole", magnete: [magnet(jetzt)], gesucht })],
        "Was hat sich durch dein Handeln am Strom in der Spule geändert? Was heißt das für die Pole?", `Jetzt gilt: ${pole(jetzt)}. ${e.tausch ? "Die Pole haben die Plätze getauscht." : "Die Pole liegen wie vorher."}`),
      step("Wovon hängt es ab, ob Nordpol und Südpol die Plätze tauschen?", [wahl(rng, "Von der Richtung des Stroms in der Spule.", [
        { text: "Von der Stärke des Stroms in der Spule.", grund: "Tauschen die Pole, wenn du eine Batterie dazunimmst und der Strom in dieselbe Richtung fließt?" },
        { text: "Von der Zahl der Windungen der Spule.", grund: "Tauschen die Pole, wenn du mehr Windungen aufwickelst und der Strom in dieselbe Richtung fließt?" },
      ])], "Was ändert sich am Strom, wenn du die Batterie umdrehst, und was, wenn du eine zweite dazunimmst?", e.erkl),
    ], `em-wirkung 2 ${e.tat.length} ${vorher} ${gesucht.join("")}`);
  }
  const karten = koerbe(rng, ["nur Elektromagnet", "nur Dauermagnet", "beide"], EM_VERGLEICH, pick(rng, [6, 7]), EM_VERGLEICH_FEHLER);
  const al = pick(rng, EM_ALLTAG);
  return aufgabe("Ein Elektromagnet und ein Dauermagnet sind ähnlich, aber nicht gleich.", [
    step("Was gilt nur für den Elektromagneten, was nur für den Dauermagneten und was für beide? Sortiere.", [elektromagnetBild(emSz(300, 2, true), ["schalter"], "Probiere den Schalter am Elektromagneten aus."), karten],
      "Frag dich: Gilt es auch, wenn kein Strom fließt?", "Der Elektromagnet wirkt nur mit Strom und lässt sich schalten. Beide Magnete haben zwei Pole und ziehen Eisen an."),
    step(`${al.situation} Welchen Magneten nimmst du?`, [wahl(rng, al.richtig, al.falsch)], al.hint, al.erkl),
  ], `em-wirkung 3 ${karten.left.map((l) => (l as string).length).join(",")} ${al.situation.length}`);
}

// ---------------------------------------------------------------------------
// 2.7 stromkreis-em-staerke

const EM_JEDESTO: { satz: [string, string]; richtig: string; falsch: string[]; frage: string }[] = [
  { satz: ["Je mehr Windungen die Spule hat, desto ", " ist der Elektromagnet."], richtig: "stärker", falsch: ["schwächer", "genauso stark"], frage: "Zähle die Büroklammern bei 50 und bei 300 Windungen. Was fällt dir auf?" },
  { satz: ["Je weniger Windungen die Spule hat, desto ", " ist der Elektromagnet."], richtig: "schwächer", falsch: ["stärker", "genauso stark"], frage: "Zähle die Büroklammern bei 300 und bei 50 Windungen. Was fällt dir auf?" },
  { satz: ["Je mehr Batterien angeschlossen sind, desto ", " ist der Elektromagnet."], richtig: "stärker", falsch: ["schwächer", "genauso stark"], frage: "Probiere 1 und 3 Batterien aus und zähle die Büroklammern. Was fällt dir auf?" },
  { satz: ["Je weniger Batterien angeschlossen sind, desto ", " ist der Elektromagnet."], richtig: "schwächer", falsch: ["stärker", "genauso stark"], frage: "Probiere 3 und 1 Batterien aus und zähle die Büroklammern. Was fällt dir auf?" },
  { satz: ["Mit Eisenkern ist der Elektromagnet ", " als ohne Eisenkern."], richtig: "stärker", falsch: ["schwächer", "gleich stark"], frage: "Probiere die Spule mit und ohne Eisenkern aus und zähle die Büroklammern." },
  { satz: ["Ohne Eisenkern ist der Elektromagnet ", " als mit Eisenkern."], richtig: "schwächer", falsch: ["stärker", "gleich stark"], frage: "Probiere die Spule ohne und mit Eisenkern aus und zähle die Büroklammern." },
  { satz: ["Schaltest du den Strom aus, ist der Elektromagnet ", "."], richtig: "unmagnetisch", falsch: ["stärker", "ein Dauermagnet"], frage: "Was geschieht mit den Büroklammern, wenn du den Schalter öffnest?" },
  { satz: ["Bei 300 statt 50 Windungen hängen ", " Büroklammern am Elektromagneten."], richtig: "mehr", falsch: ["weniger", "gleich viele"], frage: "Zähle die Büroklammern bei 50 und bei 300 Windungen. Was fällt dir auf?" },
];
interface Faktor { name: "Windungen" | "Batterien"; kopf: string; je: string; vermutung: string[]; erklaerung: string; falsch: Falsch[]; fair: string; unfair: Falsch[] }
const FAKTOREN: Faktor[] = [
  { name: "Windungen", kopf: "Windungen der Spule", je: "Je mehr Windungen, desto stärker ist der Elektromagnet.", vermutung: ["Die Spule bekommt mehr Windungen.", "Du wickelst mehr Draht um die Spule.", "Du tauschst die Spule gegen eine mit mehr Windungen.", "Du wickelst noch einmal so viele Windungen auf die Spule."], erklaerung: "Jede Windung wirkt magnetisch, alle Wirkungen verstärken sich.", falsch: [{ text: "Mehr Windungen machen die Batterie stärker, sodass sie mehr leistet.", grund: "Hat sich bei mehr Windungen etwas an der Batterie geändert?" }, { text: "Mit mehr Windungen fließt der Strom schneller durch die Spule.", grund: "Fließt der Strom durch eine längere Spule schneller? Was wirkt bei jeder zusätzlichen Windung mit?" }], fair: "Nur die Windungen ändern, Batterie, Eisenkern und Büroklammern bleiben gleich.", unfair: [{ text: "Zugleich Windungen, Batterie und Eisenkern ändern, damit der Unterschied größer wird.", grund: "Woher weißt du dann, welche Änderung gewirkt hat?" }, { text: "Bei jeder Messung andere Büroklammern nehmen, damit es abwechslungsreich ist.", grund: "Sind die Büroklammern dann bei jeder Messung vergleichbar? Was könnte sich dadurch ändern?" }] },
  { name: "Batterien", kopf: "angeschlossene Batterien", je: "Je mehr Batterien, desto stärker ist der Elektromagnet.", vermutung: ["Du schaltest mehr Batterien hintereinander.", "Du schließt eine Batterie mehr an die Spule an.", "Du nimmst zwei Batterien statt einer.", "Du hängst der Spule noch eine Batterie an."], erklaerung: "Mit mehr Batterien fließt ein größerer Strom durch die Spule.", falsch: [{ text: "Mehr Batterien machen die Spule selbst zu einem Dauermagneten.", grund: "Bleibt die Spule magnetisch, wenn du die Batterien abklemmst?" }, { text: "Mehr Batterien erwärmen den Eisenkern, der dann magnetisch wird.", grund: "Wird ein Eisenkern allein durch Wärme magnetisch? Was fließt durch die Spule, wenn eine Batterie dazukommt?" }], fair: "Nur die Batterien ändern, Windungen, Eisenkern und Büroklammern bleiben gleich.", unfair: [{ text: "Zugleich Batterien und Windungen ändern, damit der Unterschied größer wird.", grund: "Woher weißt du dann, welche Änderung gewirkt hat?" }, { text: "Mal einen Eisenkern und mal keinen verwenden, damit es abwechslungsreich ist.", grund: "Was ändert sich dann noch außer der Zahl der Batterien? Woher weißt du, was gewirkt hat?" }] },
];

/** Szene, Messreihe (Zahl der Büroklammern, wie sie die Szene zeigt) und Beschreibung dessen, was gleich bleibt */
function emMessreihe(f: Faktor, fest: number, werte: number[]) {
  const szene = (wert: number) => (f.name === "Windungen" ? emSz(wert, fest, true) : emSz(fest, wert, true));
  const werteK = werte.map((w) => (f.name === "Windungen" ? klammern(w, fest, true, true) : klammern(fest, w, true, true)));
  const gleich = f.name === "Windungen" ? `${fest} ${fest === 1 ? "Batterie" : "Batterien"} und ein Eisenkern` : `${fest} Windungen und ein Eisenkern`;
  const tab: Content = { t: "table", head: [[f.kopf], ["angezogene Büroklammern"]], rows: werte.map((w, i) => [[String(w)], [String(werteK[i])]]) };
  return { werte, szene, werteK, gleich, tab, regler: [f.name === "Windungen" ? "windungen" : "batterien"] as ElektromagnetRegler[] };
}

function emStaerke(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [a, b] = sample(rng, EM_JEDESTO, 2) as [typeof EM_JEDESTO[number], typeof EM_JEDESTO[number]];
    const satz = (e: typeof a, vorn: Content[], hint: string): Step => {
      const opts = shuffled(rng, [e.richtig, ...e.falsch]);
      return step("Ergänze den Satz.", [...vorn, { t: "text", parts: [e.satz[0]!, { gap: "select", options: opts, answer: opts.indexOf(e.richtig), mistakes: e.falsch.map((f) => ({ option: opts.indexOf(f), message: e.frage, next: e.satz[0]!.includes("Schalter") ? "Öffne und schließe den Schalter und sieh dir die Büroklammern dabei an." : "Stelle zwei verschiedene Werte nacheinander ein und vergleiche, wie viele Büroklammern jeweils hängen." })) }, e.satz[1]!] }], hint, e.satz[0]! + e.richtig + e.satz[1]!);
    };
    const sz = emSz(pick(rng, [100, 150, 200]), 1, true);
    return aufgabe("Ein Elektromagnet besteht aus einer Spule mit Eisenkern und einer Stromquelle.",
      [satz(a, [elektromagnetBild(sz, ["windungen", "batterien", "kern", "schalter"], "Probiere aus: Ändere die Regler und zähle die Büroklammern.")], "Verstelle im Versuch den passenden Regler. Was ändert sich bei den Büroklammern?"), satz(b, [elektromagnetBild(sz, ["windungen", "batterien", "kern", "schalter"], "Probiere aus: Ändere die Regler und zähle die Büroklammern.")], "Vergleiche zwei Einstellungen im Versuch. Was ändert sich bei den Büroklammern?")], `em 1 ${a.richtig}${a.satz[0]!.length} ${b.richtig}${b.satz[0]!.length} ${sz.windungen}`);
  }
  const f = pick(rng, FAKTOREN);
  // Messreihe, in der die Zahl der Büroklammern von Zeile zu Zeile wächst
  let fest = 0, m = emMessreihe(f, 1, [100]);
  for (let versuch = 0; versuch < 60; versuch++) {
    fest = f.name === "Windungen" ? pick(rng, [1, 2, 3]) : pick(rng, [100, 150, 200, 250, 300, 350, 400]);
    const start = pick(rng, [50, 100]), d = pick(rng, [50, 100]);
    m = emMessreihe(f, fest, f.name === "Windungen" ? [0, 1, 2, 3].map((i) => start + i * d) : [1, 2, 3]);
    if (m.werteK.every((k, i) => i === 0 || k > m.werteK[i - 1]!)) break;
  }
  if (level === 2) {
    const vi = pick(rng, [0, 1, 2, 3]);
    const vm = rng() < 0.5 ? ["Er wird stärker.", "Er wird schwächer.", "Er bleibt gleich stark."] : ["Er bleibt gleich stark.", "Er wird schwächer.", "Er wird stärker."];
    return aufgabe("Ein Elektromagnet wird getestet. Du zählst, wie viele Büroklammern er festhält.", vorhersageSchritte({
      frage: `${f.vermutung[vi]} Wie ändert sich die Stärke des Elektromagneten?`,
      vermutungen: vm,
      richtig: vm.indexOf("Er wird stärker."),
      beobachtung: `Mit steigender Zahl der ${f.name} hängen mehr Büroklammern am Elektromagneten.`,
      beobachtungBild: [text(`Messreihe: ${f.kopf} und angezogene Büroklammern (${m.gleich}).`), m.tab, elektromagnetBild(m.szene(m.werte[0]!), m.regler, "Probiere es selbst aus.")],
      warum: "Warum ist das so?",
      erklaerung: wahl(rng, f.erklaerung, f.falsch),
      hint: "Schau in die Tabelle: Wie ändert sich die zweite Spalte, wenn die erste größer wird?",
      explanation: f.erklaerung,
    }), `em 2 ${f.name} ${fest} ${vi} ${m.werte.join(",")} ${vm.join("").length}`);
  }
  // Eine Messung der Reihe ist zu klein ausgefallen: Sie passt nicht zum Je-desto der anderen
  const bad = 1 + Math.floor(rng() * (m.werte.length - 1));
  const kBad = Math.max(0, m.werteK[bad - 1]! - 1);
  const zeile = (i: number) => `${m.werte[i]} ${f.name === "Windungen" ? "Windungen" : m.werte[i] === 1 ? "Batterie" : "Batterien"}: ${i === bad ? kBad : m.werteK[i]} ${bk(i === bad ? kBad : m.werteK[i]!)}`;
  const tabBad: Content = { t: "table", head: [[f.kopf], ["angezogene Büroklammern"]], rows: m.werte.map((w, i) => [[String(w)], [String(i === bad ? kBad : m.werteK[i])]]) };
  const badStep = step("In der Messreihe ist eine Messung falsch ausgefallen. Welche?", [tabBad, wahl(rng, zeile(bad), m.werte.map((_, i) => i).filter((i) => i !== bad).map((i) => ({ text: zeile(i), grund: "Wie ändert sich in dieser Zeile die Zahl der Büroklammern im Vergleich zur Zeile davor? Passt das zu den anderen?" })))],
    "Vergleiche jede Zeile mit der Zeile davor. Was müsste passieren, wenn die erste Spalte größer wird?", `${zeile(bad)}: Das sind nicht mehr Büroklammern als in der Zeile davor, obwohl die Zahl größer geworden ist.`);
  const mw = pick(rng, [[100, 2], [100, 3], [150, 3], [150, 4], [200, 4], [200, 5], [200, 6]] as const);
  return aufgabe(`Du möchtest wissen, wie sich ${f.name === "Windungen" ? "die Zahl der Windungen" : "die Zahl der Batterien"} auf den Elektromagneten auswirkt.`, [
    step("Wie musst du den Versuch planen, damit er fair ist?", [wahl(rng, f.fair, f.unfair)], "Ein fairer Versuch ändert nur eine Sache.", f.fair),
    badStep,
    step(`Du hast nur eine Spule mit höchstens ${mw[0]} Windungen. Stelle den Elektromagneten so ein, dass mindestens ${mw[1]} Büroklammern hängen.`, [elektromagnetGap({ szene: emSz(50, 1, false), ziel: "mindestens", n: mw[1], maxWindungen: mw[0], regler: ["windungen", "batterien", "kern"] })],
      "Was macht den Elektromagneten stark, ohne dass du mehr Windungen brauchst?", "Ein Eisenkern und mehr Batterien machen den Elektromagneten stärker. So klappt es auch mit wenigen Windungen."),
  ], `em 3 ${f.name} ${fest} ${mw.join("-")}`);
}

// ---------------------------------------------------------------------------

export const phy5StromBlocks: BlockDef[] = [
  block("stromkreis-bestandteile", bestandteile),
  block("stromkreis-geschlossen", geschlossen),
  block("stromkreis-aufbauen", aufbauen),
  block("stromkreis-sprache", sprache),
  block("stromkreis-symbole", symbole),
  block("stromkreis-schaltplan-lesen", schaltplanLesen),
  block("stromkreis-leiter", leiter),
  block("stromkreis-leiter-alltag", leiterAlltag),
  block("stromkreis-reihe-parallel", reiheParallel),
  block("stromkreis-ausfall", ausfall),
  block("stromkreis-reihe-parallel-aufbauen", reiheParallelAufbauen),
  block("stromkreis-und-oder", undOder),
  block("stromkreis-wirkungen", wirkungen),
  block("stromkreis-gefahr", gefahr),
  block("stromkreis-em-aufbau", emAufbau),
  block("stromkreis-em-wirkung", emWirkung),
  block("stromkreis-em-staerke", emStaerke),
  ...phy5StromRest,
];
