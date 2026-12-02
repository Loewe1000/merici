// Sprach- und Denk-Formate der Physik, schlank aus vorhandenen Lückenarten gebaut (choice, sort, match, select):
//   versuch-planen   sort, choice (mehrere), select, match         modell-deuten   choice (Modell, Begründung)
//   fachsprache      choice (Fehlwort, Fachwort)                   begriff-karten  match (Begriff, Definition, Formelzeichen, Einheit)
//   herleitung       sort, match                                   pole-magnet     select         mondphase  match
//   entscheidungsmatrix  number, choice
// Die Bildvarianten (Versuchsaufbau als Foto, Modellbilder, Mondbilder) kommen, sobald es Grafiken gibt; die Texte stehen schon.
import type { Level, Rng } from "../types";
import { keyLike } from "@schule/luecken/src/content/helpers";
import { type Aufgabe, intro, ordnen, selectGap, step, symbolMath, tabelle, uMath, wahl, zahlGap, zuordnen } from "./formatkit";
import { shuffled } from "../blocks/util-common";

// ---------------------------------------------------------------------------
// versuch-planen

export interface VersuchSpec {
  /** Forschungsfrage ("Hängt die Fallzeit von der Masse ab?") */
  frage: string;
  /** die fünf Phasen als Sätze in der richtigen Reihenfolge: Frage, Vermutung, Aufbau, Durchführung, Auswertung */
  phasen: [string, string, string, string, string];
  /** Variablen: verändert, gemessen, gleich zu halten; falsch = Größen, die nicht gleich bleiben müssen */
  veraendern: string; messen: string; gleich: string[];
  /** Größe → Messgerät; extra = weitere Geräte, die nicht passen */
  geraete: { groesse: string; geraet: string }[]; extraGeraete?: string[];
}

/** Geräte, die dasselbe messen, unter einem Namen: Maßband und Metermaß sind ein Längenmessgerät */
const GERAET_GLEICH: Record<string, string> = {
  "maßband": "Maßband", "metermaß": "Maßband", "meter maß": "Maßband", "bandmaß": "Maßband", "zollstock": "Maßband", "gliedermaßstab": "Maßband",
};
const geraetName = (geraet: string) => GERAET_GLEICH[geraet.trim().toLowerCase()] ?? geraet.trim();
/** Satzanfang groß: „die Anfangshöhe“ wird zu „Die Anfangshöhe“ */
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function versuchPlanen(spec: VersuchSpec, rng: Rng): Aufgabe {
  if (spec.gleich.length < 2) throw new Error("versuch-planen: mindestens zwei Größen, die gleich bleiben");
  const optionen = shuffled(rng, [...spec.gleich, spec.veraendern, spec.messen]);
  const richtig = spec.gleich.map((g) => optionen.indexOf(g));
  // gleiche Geräte zusammenfassen (Befund E6: Maßband und Metermaß sind kein zweites Messgerät)
  const nachGeraet = new Map<string, string[]>();
  for (const g of spec.geraete) {
    const name = geraetName(g.geraet);
    nachGeraet.set(name, [...(nachGeraet.get(name) ?? []), g.groesse]);
  }
  const geraete = [...nachGeraet].map(([geraet, groessen]) => ({
    groesse: groessen.length === 1 ? groessen[0]! : `${groessen.slice(0, -1).join(", ")} und ${groessen[groessen.length - 1]}`,
    geraet,
  }));
  const extra = [...new Set((spec.extraGeraete ?? []).map(geraetName))].filter((g) => !nachGeraet.has(g));
  const unveraendert = geraete.length === spec.geraete.length && extra.length === (spec.extraGeraete?.length ?? 0)
    && geraete.every((g, i) => g.groesse === spec.geraete[i]!.groesse && g.geraet === spec.geraete[i]!.geraet);
  const steps = [
    step(
      "Bringe die Schritte des Versuchs in die richtige Reihenfolge.",
      [ordnen(rng, spec.phasen, "von der Frage bis zur Auswertung")],
      "Zuerst überlegst du, was du wissen willst. Gemessen wird erst, wenn der Aufbau steht, und ausgewertet erst danach.",
      spec.phasen.map((p, i) => `${i + 1}. ${p}`).join("\n"),
    ),
    step(
      `${gross(spec.frage)} Du veränderst ${spec.veraendern} und misst ${spec.messen}. Was musst du dabei gleich lassen? Tippe alles an, was gleich bleiben muss.`,
      [{ t: "choice", options: optionen, answer: richtig, multiple: true, mistakes: [
        { option: optionen.indexOf(spec.veraendern), message: `${gross(spec.veraendern)} veränderst du absichtlich. Sonst könntest du nicht sehen, was sie bewirkt.` },
        { option: optionen.indexOf(spec.messen), message: `${gross(spec.messen)} misst du. Sie darf sich ändern, das ist ja dein Ergebnis.` },
        ...spec.gleich.map((g) => ({ option: optionen.indexOf(g), message: `${gross(g)} bleibt gleich. Ändert sich auch diese Größe, weißt du nicht, wovon das Ergebnis kommt.` })),
      ] }],
      "Nur eine Größe darf sich ändern, sonst weißt du nicht, wovon das Ergebnis kommt.",
      `Gleich bleiben: ${spec.gleich.join(", ")}.`,
      // Großschreibung am Satzanfang ist Darstellung: der Fingerabdruck bleibt die frühere Fassung
      { keyInstruction: `${spec.frage} Du veränderst ${spec.veraendern} und misst ${spec.messen}. Was musst du dabei gleich lassen? Tippe alles an, was gleich bleiben muss.` },
    ),
    step(
      `Welche Größe ist die veränderte, welche die gemessene?`,
      [{ t: "text", parts: ["Ich verändere ", selectGap(rng, spec.veraendern, [spec.messen]), " und ich messe ", selectGap(rng, spec.messen, [spec.veraendern]), "."] }],
      "Die veränderte Größe ist die Ursache. Die gemessene ist die Wirkung.",
      `Verändert: ${spec.veraendern}. Gemessen: ${spec.messen}.`,
    ),
  ];
  // erst nach den Schritten davor, damit der Zufall für die übrigen Schritte gleich bleibt
  const neu = zuordnen(rng, geraete.map((g) => ({ links: g.groesse, rechts: g.geraet })), extra);
  // Zusammengefasste Geräte sind eine Inhaltskorrektur: der Fingerabdruck bleibt die frühere Zuordnung
  const zuordnung = unveraendert ? neu : keyLike(neu, zuordnen(rng, spec.geraete.map((g) => ({ links: g.groesse, rechts: g.geraet })), spec.extraGeraete));
  steps.push(step(
    "Welches Messgerät passt zu welcher Größe?",
    [zuordnung],
    "Denke an die Einheit der Größe: Womit misst man sie?",
    geraete.map((g) => `${g.groesse}: ${g.geraet}`).join(", "),
  ));
  return { intro: [], steps };
}

// ---------------------------------------------------------------------------
// modell-deuten

export interface ModellSpec {
  phaenomen: string;
  /** Modelle als kurze Beschreibung (später mit Bild); richtig = Index */
  modelle: string[]; richtig: number;
  /** Begründung: richtige und falsche Sätze */
  begruendung: { richtig: string; falsch: { text: string; grund: string }[] };
  hint: string;
}

export function modellDeuten(spec: ModellSpec, rng: Rng): Aufgabe {
  const wrong = spec.modelle.filter((_, i) => i !== spec.richtig);
  return { intro: intro(spec.phaenomen), steps: [
    step("Welches Modell passt zu dem, was du beobachtest?",
      [wahl(rng, spec.modelle[spec.richtig], wrong)],
      spec.hint, `Passend ist: ${spec.modelle[spec.richtig]}`),
    step("Wie erklärt das Modell die Beobachtung?",
      [wahl(rng, spec.begruendung.richtig, spec.begruendung.falsch.map((f) => ({ text: f.text, grund: f.grund })))],
      "Die Erklärung benutzt nur das, was im Modell vorkommt.", spec.begruendung.richtig),
  ] };
}

// ---------------------------------------------------------------------------
// fachsprache

export interface Ersatz {
  richtig: string;
  falsch: { text: string; grund: string }[];
}

export interface FachspracheSpec {
  /** Satz als Wörter (Satzzeichen hängen am Wort); fehler = Index des Wortes, das nicht stimmt; mehrere Indizes = mehrere falsche Wörter */
  satz: string[]; fehler: number | number[];
  /** richtiges Fachwort und falsche Ersatzwörter mit Grund für das erste Fehlerwort */
  ersatz: Ersatz;
  /** bei mehreren Fehlerwörtern: je weiteres Fehlerwort ein Ersatz, in der Reihenfolge von fehler */
  ersatzWeitere?: Ersatz[];
  /** warum das Alltagswort in der Physik nicht passt */
  begruendung: string;
}

const fehlerListe = (spec: FachspracheSpec) => (Array.isArray(spec.fehler) ? spec.fehler : [spec.fehler]);
const ersatzListe = (spec: FachspracheSpec) => [spec.ersatz, ...(spec.ersatzWeitere ?? [])];
/** Satzzeichen des ersetzten Wortes an das neue Wort hängen */
const mitSatzzeichen = (wort: string, original: string) => wort + (original.match(/[.,!?]$/)?.[0] ?? "");

export const fachspracheSatz = (spec: FachspracheSpec, wort?: string | string[]) => {
  const fehler = fehlerListe(spec);
  const woerter = Array.isArray(wort) ? wort : wort === undefined ? [] : [wort];
  return spec.satz.map((w, i) => {
    const k = fehler.indexOf(i);
    return k >= 0 && woerter[k] !== undefined ? woerter[k]! : w;
  }).join(" ");
};

export function fachsprache(spec: FachspracheSpec, rng: Rng): Aufgabe {
  const fehler = fehlerListe(spec);
  if (fehler.length === 0) throw new Error("fachsprache: mindestens ein Fehlerwort nötig");
  const ersatz = ersatzListe(spec);
  if (ersatz.length !== fehler.length) throw new Error(`fachsprache: ${fehler.length} Fehlerwörter, aber ${ersatz.length} Ersatzangaben`);
  const optionen = spec.satz.map((w) => w.replace(/[.,!?]$/, ""));
  const mehrzahl = fehler.length > 1;
  // Nennt die Begründung schon das gesuchte Fachwort, verriete sie Schritt 2: dann nur im Lösungsweg von Schritt 2
  const verraet = ersatz.some((e) => spec.begruendung.toLowerCase().includes(e.richtig.toLowerCase()));
  const begruendung1 = verraet ? "" : ` ${spec.begruendung}`;
  const tipp2 = verraet ? (mehrzahl ? "Welche Fachwörter beschreiben genau, was hier physikalisch geschieht?" : "Welches Fachwort beschreibt genau, was hier physikalisch geschieht?") : spec.begruendung;
  const steps = [
    step(
      mehrzahl
        ? `In diesem Satz stimmen mehrere Wörter für die Physik nicht: „${spec.satz.join(" ")}“ Tippe alle an.`
        : `In diesem Satz stimmt ein Wort für die Physik nicht: „${spec.satz.join(" ")}“ Tippe das Wort an.`,
      [{ t: "choice", options: optionen, answer: fehler, ...(mehrzahl ? { multiple: true, mistakes: fehler.map((i) => ({ option: i, message: `„${optionen[i]}“ passt hier ebenfalls nicht zur Physik, du hast es aber nicht angetippt.` })) } : {}) }],
      mehrzahl
        ? "Im Alltag sagt man vieles, was in der Physik etwas anderes bedeutet. Welche Wörter sind das?"
        : "Im Alltag sagt man vieles, was in der Physik etwas anderes bedeutet. Welches Wort ist das?",
      mehrzahl
        ? `Diese Wörter passen nicht: ${fehler.map((i) => `„${optionen[i]}“`).join(", ")}.${begruendung1}`
        : `Das Wort „${optionen[fehler[0]!]}“ passt nicht.${begruendung1}`,
    ),
    step(
      mehrzahl ? "Welche Wörter setzt du ein?" : "Welches Wort setzt du ein?",
      mehrzahl
        ? fehler.flatMap((i, k) => [{ t: "text" as const, parts: [`${k + 1}. „${optionen[i]}“: `] }, wahl(rng, ersatz[k]!.richtig, ersatz[k]!.falsch)])
        : [wahl(rng, ersatz[0]!.richtig, ersatz[0]!.falsch)],
      tipp2,
      `${verraet ? `${spec.begruendung}\n` : ""}Richtig: „${fachspracheSatz(spec, fehler.map((i, k) => mitSatzzeichen(ersatz[k]!.richtig, spec.satz[i]!)))}“`,
    ),
  ];
  return { intro: [], steps };
}

// ---------------------------------------------------------------------------
// begriff-karten

export interface BegriffKarte { begriff: string; definition: string; symbol: string; einheit: string }

export function begriffKarten(karten: BegriffKarte[], stufe: Level, rng: Rng): Aufgabe {
  if (karten.length < 4) throw new Error("begriff-karten: mindestens vier Karten");
  const steps = [step("Ordne jedem Begriff seine Bedeutung zu.",
    [zuordnen(rng, karten.map((k) => ({ links: k.begriff, rechts: k.definition })))],
    "Lies zuerst die Bedeutungen. Bei welchem Begriff fällt dir die passende am schnellsten ein?",
    karten.map((k) => `${k.begriff}: ${k.definition}`).join("\n"))];
  if (stufe >= 2) steps.push(step("Welches Formelzeichen gehört zu welchem Begriff?",
    [zuordnen(rng, karten.map((k) => ({ links: k.begriff, rechts: symbolMath(k.symbol) })))],
    "Das Formelzeichen ist meist der Anfangsbuchstabe des Wortes, oft des englischen oder lateinischen.",
    karten.map((k) => `${k.begriff}: ${symbolMath(k.symbol)}`).join(", ")));
  if (stufe >= 3) steps.push(step("Welche Einheit gehört zu welchem Begriff?",
    [zuordnen(rng, karten.map((k) => ({ links: k.begriff, rechts: uMath(k.einheit) })))],
    "Denke an Beispiele: Wie wird die Größe im Alltag angegeben?",
    karten.map((k) => `${k.begriff}: ${uMath(k.einheit)}`).join(", ")));
  return { intro: [], steps };
}

// ---------------------------------------------------------------------------
// herleitung

export interface HerleitungSpec {
  aufgabe: string;
  /** Zeilen der Herleitung in der richtigen Reihenfolge: Formel (mit $…$) und die Begründung des Schritts */
  zeilen: { tex: string; grund: string }[];
}

export function herleitung(spec: HerleitungSpec, rng: Rng): Aufgabe {
  if (spec.zeilen.length < 3) throw new Error("herleitung: mindestens drei Zeilen");
  return { intro: intro(spec.aufgabe), steps: [
    step("Bringe die Zeilen der Herleitung in die richtige Reihenfolge.",
      [ordnen(rng, spec.zeilen.map((z) => z.tex), "von der ersten Zeile bis zum Ergebnis")],
      "Jede Zeile folgt aus der davor. Beginne mit dem, was gegeben ist, und höre bei dem auf, was gesucht ist.",
      spec.zeilen.map((z) => z.tex).join("\n")),
    step("Welche Begründung gehört zu welcher Zeile?",
      [zuordnen(rng, spec.zeilen.map((z) => ({ links: z.tex, rechts: z.grund })))],
      "Frage bei jeder Zeile: Was wurde hier mit der Zeile davor gemacht?",
      spec.zeilen.map((z) => `${z.tex}: ${z.grund}`).join("\n")),
  ] };
}

// ---------------------------------------------------------------------------
// pole-magnet (Klasse 5) und mondphase (Klasse 5)

export function poleMagnet(): Aufgabe {
  const paar = (a: string, b: string, anziehen: boolean) => ({ a, b, anziehen });
  const paare = [paar("Nordpol", "Südpol", true), paar("Nordpol", "Nordpol", false), paar("Südpol", "Südpol", false), paar("Südpol", "Nordpol", true)];
  const opt = ["ziehen sich an", "stoßen sich ab"];
  return { intro: [], steps: [step(
    "Zwei Magnete liegen sich gegenüber. Was passiert?",
    paare.map((p) => ({ t: "text" as const, parts: [`${p.a} und ${p.b}: `, { gap: "select" as const, options: opt, answer: p.anziehen ? 0 : 1 }] })),
    "Gleiche Pole stoßen sich ab, verschiedene ziehen sich an.",
    "Nordpol und Südpol ziehen sich an. Zwei gleiche Pole stoßen sich ab.",
  )] };
}

export function mondphase(rng: Rng): Aufgabe {
  const paare = [
    { links: "Neumond", rechts: "Der Mond steht zwischen Sonne und Erde." },
    { links: "Vollmond", rechts: "Die Erde steht zwischen Sonne und Mond." },
    { links: "zunehmender Halbmond", rechts: "Der Mond steht im rechten Winkel zur Sonne, die rechte Seite leuchtet." },
    { links: "abnehmender Halbmond", rechts: "Der Mond steht im rechten Winkel zur Sonne, die linke Seite leuchtet." },
  ];
  return { intro: [], steps: [
    step("Welche Stellung von Sonne, Erde und Mond gehört zu welcher Mondphase?", [zuordnen(rng, paare)],
      "Die Sonne beleuchtet immer eine Hälfte des Mondes. Was wir sehen, hängt davon ab, von wo wir auf den Mond schauen.",
      paare.map((p) => `${p.links}: ${p.rechts}`).join("\n")),
    step("Bringe die Mondphasen in die Reihenfolge, in der sie nach Neumond aufeinander folgen.",
      [ordnen(rng, ["Neumond", "zunehmender Halbmond", "Vollmond", "abnehmender Halbmond"], "von Neumond bis zum nächsten Neumond")],
      "Der Mond wird erst größer, dann wieder kleiner.", "Neumond, zunehmender Halbmond, Vollmond, abnehmender Halbmond."),
  ] };
}

// ---------------------------------------------------------------------------
// entscheidungsmatrix

export interface MatrixSpec {
  aufgabe: string;
  /** Kriterien mit Gewicht (1 bis 3), Optionen mit Noten 1 bis 5 je Kriterium (5 = am besten) */
  kriterien: { name: string; gewicht: number }[];
  optionen: { name: string; noten: number[] }[];
}

/** Nutzwert je Option: Summe Gewicht mal Note */
export const matrixWerte = (spec: MatrixSpec) => spec.optionen.map((o) => o.noten.reduce((s, n, i) => s + n * spec.kriterien[i].gewicht, 0));

export function entscheidungsmatrix(spec: MatrixSpec, rng: Rng): Aufgabe {
  const werte = matrixWerte(spec);
  const best = werte.indexOf(Math.max(...werte));
  if (werte.filter((w) => w === werte[best]).length > 1) throw new Error("entscheidungsmatrix: zwei Optionen gleich gut");
  const tab = tabelle(["Option", ...spec.kriterien.map((k) => `${k.name} (Gewicht ${k.gewicht})`), "Nutzwert"],
    spec.optionen.map((o, r) => [[o.name], ...o.noten.map((n) => [String(n)]), [zahlGap(werte[r])]]), true);
  return { intro: intro(spec.aufgabe), steps: [
    step("Berechne den Nutzwert jeder Option: Multipliziere jede Note mit dem Gewicht des Kriteriums und addiere.", [tab],
      "Nutzwert = Note mal Gewicht, für jedes Kriterium, dann alles zusammenzählen.",
      spec.optionen.map((o, r) => `${o.name}: ${o.noten.map((n, i) => `${n} · ${spec.kriterien[i].gewicht}`).join(" + ")} = ${werte[r]}`).join("\n")),
    step("Welche Option erhält die höchste Bewertung?",
      [wahl(rng, spec.optionen[best].name, spec.optionen.filter((_, i) => i !== best).map((o) => o.name))],
      "Vergleiche die Nutzwerte.", `${spec.optionen[best].name} hat mit ${werte[best]} den größten Nutzwert.`),
  ] };
}
