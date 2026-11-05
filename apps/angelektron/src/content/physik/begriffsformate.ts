// Sprach- und Denk-Formate der Physik, schlank aus vorhandenen Lückenarten gebaut (choice, sort, match, select):
//   versuch-planen   sort, choice (mehrere), select, match         modell-deuten   choice (Modell, Begründung)
//   fachsprache      choice (Fehlwort, Fachwort)                   begriff-karten  match (Begriff, Definition, Formelzeichen, Einheit)
//   herleitung       sort, match                                   pole-magnet     select         mondphase  match
//   entscheidungsmatrix  number, choice
// Die Bildvarianten (Versuchsaufbau als Foto, Modellbilder, Mondbilder) kommen, sobald es Grafiken gibt; die Texte stehen schon.
import type { Level, Rng } from "../types";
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

export function versuchPlanen(spec: VersuchSpec, rng: Rng): Aufgabe {
  if (spec.gleich.length < 2) throw new Error("versuch-planen: mindestens zwei Größen, die gleich bleiben");
  const optionen = shuffled(rng, [...spec.gleich, spec.veraendern, spec.messen]);
  const richtig = spec.gleich.map((g) => optionen.indexOf(g));
  const steps = [
    step(
      "Bringe die Schritte des Versuchs in die richtige Reihenfolge.",
      [ordnen(rng, spec.phasen, "von der Frage bis zur Auswertung")],
      "Zuerst überlegst du, was du wissen willst. Gemessen wird erst, wenn der Aufbau steht, und ausgewertet erst danach.",
      spec.phasen.map((p, i) => `${i + 1}. ${p}`).join("\n"),
    ),
    step(
      `${spec.frage} Du veränderst ${spec.veraendern} und misst ${spec.messen}. Was musst du dabei gleich lassen? Tippe alles an, was gleich bleiben muss.`,
      [{ t: "choice", options: optionen, answer: richtig, multiple: true, mistakes: [
        { option: optionen.indexOf(spec.veraendern), message: `${spec.veraendern} veränderst du absichtlich. Sonst könntest du nicht sehen, was sie bewirkt.` },
        { option: optionen.indexOf(spec.messen), message: `${spec.messen} misst du. Sie darf sich ändern, das ist ja dein Ergebnis.` },
      ] }],
      "Nur eine Größe darf sich ändern, sonst weißt du nicht, wovon das Ergebnis kommt.",
      `Gleich bleiben: ${spec.gleich.join(", ")}.`,
    ),
    step(
      `Welche Größe ist die veränderte, welche die gemessene?`,
      [{ t: "text", parts: ["Ich verändere ", selectGap(rng, spec.veraendern, [spec.messen]), " und ich messe ", selectGap(rng, spec.messen, [spec.veraendern]), "."] }],
      "Die veränderte Größe ist die Ursache. Die gemessene ist die Wirkung.",
      `Verändert: ${spec.veraendern}. Gemessen: ${spec.messen}.`,
    ),
    step(
      "Welches Messgerät passt zu welcher Größe?",
      [zuordnen(rng, spec.geraete.map((g) => ({ links: g.groesse, rechts: g.geraet })), spec.extraGeraete ?? [])],
      "Denke an die Einheit der Größe: Womit misst man sie?",
      spec.geraete.map((g) => `${g.groesse}: ${g.geraet}`).join(", "),
    ),
  ];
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

export interface FachspracheSpec {
  /** Satz als Wörter (Satzzeichen hängen am Wort); fehler = Index des Wortes, das nicht stimmt */
  satz: string[]; fehler: number;
  /** richtiges Fachwort und falsche Ersatzwörter mit Grund */
  ersatz: { richtig: string; falsch: { text: string; grund: string }[] };
  /** warum das Alltagswort in der Physik nicht passt */
  begruendung: string;
}

export const fachspracheSatz = (spec: FachspracheSpec, wort?: string) => spec.satz.map((w, i) => (i === spec.fehler && wort !== undefined ? wort : w)).join(" ");

export function fachsprache(spec: FachspracheSpec, rng: Rng): Aufgabe {
  const optionen = spec.satz.map((w) => w.replace(/[.,!?]$/, ""));
  return { intro: [], steps: [
    step(`In diesem Satz stimmt ein Wort für die Physik nicht: „${spec.satz.join(" ")}“ Tippe das Wort an.`,
      [{ t: "choice", options: optionen, answer: [spec.fehler] }],
      "Im Alltag sagt man vieles, was in der Physik etwas anderes bedeutet. Welches Wort ist das?",
      `Das Wort „${optionen[spec.fehler]}“ passt nicht. ${spec.begruendung}`),
    step("Welches Wort setzt du ein?",
      [wahl(rng, spec.ersatz.richtig, spec.ersatz.falsch)],
      spec.begruendung,
      `Richtig: „${fachspracheSatz(spec, spec.ersatz.richtig + (/[.,!?]$/.test(spec.satz[spec.fehler]) ? spec.satz[spec.fehler].slice(-1) : ""))}“`),
  ] };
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
