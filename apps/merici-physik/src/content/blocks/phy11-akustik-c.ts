// Physik Jahrgang 11, Kapitel 4 „Akustik“, Abschnitt 4.4 „Arten von Schall“ (Katalog: catalog-physik11-akustik.ts).
// Schwingungsbilder und Spektren entstehen als Koordinatensystem (Graphen, Linien). Zählung der Obertöne: f_n = (n + 1) · f_0,
// der erste Oberton hat also die doppelte Grundfrequenz. Intervalle und Tonleitern sind rein gestimmt.
import type { BlockDef, Content, Level, NumberGap, Rng, SelectGap, Step } from "../types";
import { step, tabelle, wahl, zahlGap, zahlText, zg, zuordnen } from "../physik/formatkit";
import { between, block, pick, sample, shuffled, type Gen } from "./phy11-util";

const T = (...parts: (string | NumberGap | SelectGap)[]): Content => ({ t: "text", parts });
const hz = (f: number) => zg(f, "Hz", undefined, 5);
/** Zahl für den Formelsatz */
const tex = (x: number) => zahlText(sauber(x), 6).replace(",", "{,}");
const sauber = (v: number) => Number(v.toFixed(2));

/** Auswahl im Text mit fester Reihenfolge der Optionen; gruende je falscher Option */
function liste(options: readonly string[], richtig: string, gruende: Record<string, string> = {}): SelectGap {
  const mistakes = options.flatMap((o, i) => (o !== richtig && gruende[o] ? [{ option: i, message: gruende[o]! }] : []));
  return { gap: "select", options: [...options], answer: options.indexOf(richtig), ...(mistakes.length ? { mistakes } : {}) };
}

/** Zeile des Lösungswegs: nur Text oder Beschriftung mit Rechnung darunter */
type Zeile = string | [string, string];
/** Schritt, dessen Lösungsweg jede Zeile einzeln zeigt (Zeilenumbrüche allein gehen in der Anzeige verloren) */
function schritt(instruction: string, content: Content[], hint: string, zeilen: Zeile[], extra: Partial<Step> = {}): Step {
  const lang = zeilen.length > 1 || Array.isArray(zeilen[0]);
  return step(instruction, content, hint, zeilen.map((z) => (Array.isArray(z) ? z.join("\n") : z)).join("\n"), {
    ...(lang ? { worked: zeilen.map((z) => (Array.isArray(z) ? { text: z[0], calc: [z[1]] } : { text: z })) } : {}),
    ...extra,
  });
}

/** Frequenzfeld; fehler = typische falsche Werte */
function freqFeld(answer: number, label: string, fehler: [number, string][] = [], abs?: number): Content {
  const liste = fehler.filter(([v]) => Math.abs(v - answer) > (abs ?? answer * 0.02)).map(([value, message]) => ({ value: sauber(value), message }));
  return {
    t: "groesse",
    draw: {
      gap: "groesse", answer: sauber(answer), unit: "Hz", unitMode: "any", label, units: ["Hz", "kHz"],
      ...(abs ? { absTolerance: abs } : { relTolerance: 0.005 }),
      ...(liste.length ? { fehler: liste } : {}),
    },
  };
}

/** Rückmeldung für jeden übrigen falschen Wert (über oder unter dem richtigen). Die Grenzen liegen um einen
 *  winzigen Betrag außerhalb der Toleranz, sonst gälten die Werte selbst als richtig. */
const sonst = (answer: number, toleranz: number, message: string) => {
  const rand = toleranz + 1e-6;
  return [{ value: answer + rand, above: true, message }, { value: answer - rand, below: true, message }];
};

/** Zahlenfeld in Hz für Tabellen; rest = Rückmeldung für alle übrigen falschen Werte */
function zellHz(answer: number, fehler: [number, string][] = [], toleranz?: number, rest?: string): NumberGap {
  const a = sauber(answer);
  return zahlGap(a, {
    decimal: true, unit: "Hz", ...(toleranz ? { tolerance: toleranz } : {}),
    fehler: fehler.filter(([v]) => Math.abs(v - a) > (toleranz ?? 0.01)).map(([v, frage]) => ({ wert: sauber(v), frage })),
    ...(rest ? { mistakes: sonst(a, toleranz ?? 0, rest) } : {}),
  });
}

// ---------------------------------------------------------------------------
// Bilder

type Art = "Sinuston" | "Klang" | "Geräusch" | "Knall";
const ARTEN: readonly Art[] = ["Sinuston", "Klang", "Geräusch", "Knall"];

/** Koordinatensystem für ein Schwingungsbild: 10 ms breit, ±4 Kästchen */
const bildRahmen = { t: "coord" as const, xMax: 10, yMin: -4, yMax: 4, xStep: 1, yStep: 2, xLabel: "Zeit in ms", yLabel: "Auslenkung", yNumbers: false };

/** periodisches Signal: amps[i] gehört zum (i + 1)-fachen der Grundfrequenz */
function periodisch(amps: readonly number[], T0: number): Content {
  const fn = amps.map((a, i) => (a ? `${a}*sin(2*pi*${i + 1}*x/${T0})` : "")).filter(Boolean).join("+");
  return { ...bildRahmen, graphs: [{ fn, color: "accent" }] };
}

/** unregelmäßiges Signal (Rauschen) oder kurzer, abklingender Stoß (Knall) */
function unregelmaessig(rng: Rng, knall: boolean): Content {
  const punkte: [number, number][] = [];
  const start = knall ? between(rng, 1, 3) : 0;
  for (let i = 0; i <= 80; i++) {
    const x = i / 8;
    const huelle = knall ? (x < start ? 0 : 3.8 * Math.exp(-(x - start) / 0.7)) : 3;
    const vz = knall ? (i % 2 ? -1 : 1) * (0.5 + rng() / 2) : 2 * rng() - 1;
    punkte.push([x, sauber(huelle * vz)]);
  }
  return { ...bildRahmen, lines: [{ points: punkte, color: "accent" }] };
}

const KLAENGE: readonly number[][] = [[2, 1.3], [2, 0, 1.1], [1.8, 1, 0.8], [1.6, 1.3, 0.6], [2.2, 0.6, 0.9]];

function schallbild(rng: Rng, art: Art): Content {
  if (art === "Sinuston") return periodisch([pick(rng, [2, 2.5, 3])], pick(rng, [2.5, 4, 5]));
  if (art === "Klang") return periodisch(pick(rng, KLAENGE), pick(rng, [4, 5]));
  return unregelmaessig(rng, art === "Knall");
}

/** Spektrum als Linien: paare [Frequenz in Hz, Amplitude] */
function spektrumBild(paare: readonly [number, number][], xMax: number, xStep: number, yMax = 10, yStep = 2): Extract<Content, { t: "coord" }> {
  return {
    t: "coord", xMax, yMax, xStep, yStep, yLabelEvery: 2, ...(xStep === 50 && xMax / xStep <= 25 ? { xLabelEvery: 100 } : {}),
    xLabel: "Frequenz in Hz", yLabel: "Amplitude",
    lines: paare.map(([f, a]) => ({ points: [[f, 0], [f, a]] as [number, number][], color: "accent" as const, dots: true })),
  };
}
const teilreihe = (f0: number, amps: readonly number[]): [number, number][] =>
  amps.flatMap((a, i) => (a ? [[(i + 1) * f0, a] as [number, number]] : []));
const schrittweite = (f0: number) => (f0 % 100 === 0 ? 100 : 50);
/** Amplituden für k Teiltöne; staerkster: Index des höchsten */
function amplituden(rng: Rng, k: number, staerkster: number): number[] {
  const werte = sample(rng, [2, 3, 4, 5, 6, 7], k - 1);
  werte.splice(staerkster, 0, pick(rng, [8, 9]));
  return werte;
}

// ---------------------------------------------------------------------------
// akus-ton-klang-geraeusch

const ART_GRUND: Record<Art, string> = {
  Sinuston: "Ein Sinuston sieht wie eine gleichmäßige Welle mit nur einem Berg und einem Tal je Periode aus. Ist das hier so?",
  Klang: "Ein Klang wiederholt sich regelmäßig, hat aber eine zusammengesetzte Form. Passt das zu diesem Bild?",
  "Geräusch": "Ein Geräusch ist ganz unregelmäßig und hält an. Schau, ob sich etwas wiederholt und ob das Signal gleich stark bleibt.",
  Knall: "Ein Knall setzt plötzlich ein und klingt sofort ab. Siehst du das hier?",
};
/** Gründe je Zeile: vorn steht, um welches Bild oder Spektrum es geht */
const mitZeile = (zeile: string, gruende: Record<string, string>) => Object.fromEntries(Object.entries(gruende).map(([k, v]) => [k, `${zeile}: ${v}`]));
const artListe = (richtig: Art, zeile: string, gruende: Record<Art, string> = ART_GRUND) => liste(ARTEN, richtig, mitZeile(zeile, gruende));
/** Gründe für Quellen ohne Bild: nach dem Höreindruck */
const QUELLEN_GRUND: Record<Art, string> = {
  Sinuston: "Ein Sinuston ist ein ganz reiner Ton mit nur einer Frequenz. Klingt diese Quelle so?",
  Klang: "Ein Klang hat eine Tonhöhe zum Nachsingen und klingt voller als ein Prüfton. Passt das zu dieser Quelle?",
  "Geräusch": "Ein Geräusch hält an und hat keine Tonhöhe zum Nachsingen. Gilt das für diese Quelle?",
  Knall: "Ein Knall ist sofort vorbei. Gilt das für diese Quelle?",
};

const QUELLEN: Record<Art, readonly string[]> = {
  Sinuston: ["eine Stimmgabel", "ein Sinusgenerator", "ein Hörtest-Prüfton"],
  Klang: ["eine Geigensaite", "eine Klarinette", "eine Gesangsstimme", "eine Gitarrensaite", "eine Trompete"],
  "Geräusch": ["ein Wasserfall", "raschelndes Papier", "eine Rassel", "ein Staubsauger", "Regen auf dem Dach"],
  Knall: ["ein platzender Ballon", "ein Händeklatschen", "ein Peitschenhieb"],
};

function tonKlang(level: Level, rng: Rng): Gen {
  if (level === 1) {
    // auch zwei gleiche Arten möglich, damit sich nichts durch Ausschließen erraten lässt
    const [a1, a2, a3] = sample(rng, ARTEN, 3) as [Art, Art, Art];
    const arten = rng() < 0.6 ? shuffled(rng, [a1, a1, a2]) : [a1, a2, a3];
    const bilder = arten.map((a) => schallbild(rng, a));
    const content: Content[] = bilder.flatMap((b, i) => [T(`Bild ${i + 1}`), b]);
    content.push(tabelle(["Schwingungsbild", "Schallart"], arten.map((a, i) => [[`Bild ${i + 1}`], [artListe(a, `Bild ${i + 1}`)]]), true));
    return {
      intro: [T("Ein Mikrofon hat drei Schallereignisse aufgezeichnet.")],
      steps: [schritt("Ordne jedem Schwingungsbild die Schallart zu.", content,
        "Prüfe bei jedem Bild zuerst: Wiederholt sich etwas regelmäßig? Wenn ja, wie einfach ist die Form?",
        arten.map((a, i) => `Bild ${i + 1}: ${a}. ${{ Sinuston: "Die Form ist eine reine Sinuskurve.", Klang: "Die Form ist zusammengesetzt und wiederholt sich regelmäßig.", "Geräusch": "Nichts wiederholt sich regelmäßig.", Knall: "Das Signal setzt plötzlich ein und klingt rasch ab." }[a]}`))],
      context: `Schwingungsbilder ${arten.join(" ")}`,
    };
  }
  if (level === 2) {
    const arten = shuffled(rng, [...sample(rng, ARTEN, 3), pick(rng, ["Klang", "Geräusch", "Sinuston"] as const)]);
    const benutzt = new Set<string>();
    const quellen = arten.map((a) => { const q = pick(rng, QUELLEN[a].filter((x) => !benutzt.has(x))); benutzt.add(q); return q; });
    const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const zielArt = pick(rng, ["Sinuston", "Klang", "Geräusch"] as const);
    const richtig = pick(rng, QUELLEN[zielArt]);
    const andere = (["Sinuston", "Klang", "Geräusch", "Knall"] as const).filter((a) => a !== zielArt);
    const falsche = sample(rng, andere, 2).map((a) => ({
      text: gross(pick(rng, QUELLEN[a])),
      grund: `Diese Quelle erzeugt ${a === "Geräusch" ? "ein Geräusch" : `einen ${a}`}. Passt ${a === "Geräusch" ? "ein unregelmäßiges Signal" : a === "Knall" ? "ein kurzer Stoß" : a === "Klang" ? "eine zusammengesetzte Form" : "eine reine Sinuskurve"} zum Bild?`,
    }));
    return {
      intro: [T("Verschiedene Quellen erzeugen verschiedene Arten von Schall.")],
      steps: [
        schritt("Gib zu jeder Quelle die Schallart an.",
          [tabelle(["Quelle", "Schallart"], quellen.map((q, i) => [[gross(q)], [artListe(arten[i]!, gross(q), QUELLEN_GRUND)]]), true)],
          "Stell dir den Schall vor: Hält er an oder ist er sofort vorbei? Kann man eine Tonhöhe nachsingen?",
          quellen.map((q, i) => `${gross(q)}: ${arten[i]}`)),
        schritt("Welche Quelle passt zu diesem Schwingungsbild?",
          [schallbild(rng, zielArt), wahl(rng, gross(richtig), falsche)],
          "Bestimme zuerst die Schallart im Bild. Welche Quelle erzeugt genau diese Art?",
          [`Das Bild zeigt ${zielArt === "Geräusch" ? "ein Geräusch" : `einen ${zielArt}`}. Dazu passt: ${gross(richtig)}.`]),
      ],
      context: `Quellen ${quellen.join("; ")}`,
    };
  }
  // Stufe 3: Kriterien, Spektren mit Grenzfällen (schwacher Grundton, fehlende Teiltöne, wenige Linien beim Geräusch)
  type Dauer = "Sinuston" | "Klang" | "Geräusch";
  const DAUER = ["Sinuston", "Klang", "Geräusch"] as const;
  const ziel = pick(rng, DAUER);
  const JA_NEIN = ["ja", "nein"] as const;
  const f0 = pick(rng, [200, 300]);
  const spektrumVon = (art: Dauer): Content => {
    if (art === "Sinuston") return spektrumBild([[pick(rng, [2, 3, 4]) * f0, pick(rng, [7, 8, 9])]], 2000, 100);
    if (art === "Klang") {
      const k = between(rng, 5, 6);
      const amps = amplituden(rng, k, between(rng, 1, 2));
      amps[0] = pick(rng, [1, 2]); // schwacher Grundton
      amps[between(rng, 3, k - 2)] = 0; // ein Teilton fehlt
      return spektrumBild(teilreihe(f0, amps), 2000, 100);
    }
    const paare: [number, number][] = [];
    for (let f = 130 + between(rng, 0, 60); f < 1960; f += pick(rng, [90, 110, 170, 230])) paare.push([f, between(rng, 2, 9)]);
    return spektrumBild(paare, 2000, 100);
  };
  const erste = sample(rng, DAUER, 3);
  const folge: Dauer[] = rng() < 0.5 ? shuffled(rng, [erste[0]!, erste[0]!, erste[1]!]) : [...erste];
  const artName = (a: Dauer) => (a === "Geräusch" ? "ein Geräusch" : `einen ${a}`);
  return {
    intro: [T("Ein Schall lässt sich mit zwei Bildern untersuchen: mit dem Schwingungsbild und mit dem Frequenzspektrum.")],
    steps: [
      schritt("Prüfe das Schwingungsbild nach den Kriterien.",
        [schallbild(rng, ziel), tabelle(["Frage", "Antwort"], [
          [["Wiederholt sich das Bild regelmäßig?"], [liste(JA_NEIN, ziel === "Geräusch" ? "nein" : "ja", {
            ja: "Suche eine Stelle, die später genau so wiederkommt. Findest du eine?",
            nein: "Vergleiche zwei Berge und die Abstände dazwischen. Kommt die Form wieder?",
          })]],
          [["Ist die Kurve eine reine Sinuskurve?"], [liste(JA_NEIN, ziel === "Sinuston" ? "ja" : "nein", {
            ja: "Eine Sinuskurve hat je Periode genau einen gleich geformten Berg und ein Tal. Ist das hier so?",
            nein: "Vergleiche alle Berge und Täler. Sehen sie verschieden aus?",
          })]],
          [["Schallart"], [liste(DAUER, ziel, ART_GRUND)]],
        ], true)],
        "Schau erst auf die Wiederholung und dann auf die Form einer Periode.",
        [`Das Bild zeigt ${artName(ziel)}: ${ziel === "Sinuston" ? "regelmäßig und reine Sinuskurve." : ziel === "Klang" ? "regelmäßig, aber zusammengesetzte Form." : "keine Wiederholung."}`]),
      schritt("Ordne jedem Frequenzspektrum die Schallart zu.",
        [...folge.flatMap((a, i) => [T(`Spektrum ${i + 1}`), spektrumVon(a)]),
          tabelle(["Spektrum", "Schallart"], folge.map((a, i) => [[`Spektrum ${i + 1}`], [liste(DAUER, a, mitZeile(`Spektrum ${i + 1}`, {
            Sinuston: "Ein Sinuston hat nur eine einzige Linie. Zähle die Linien.",
            Klang: "Bei einem Klang liegen alle Linien bei Vielfachen derselben Grundfrequenz. Prüfe die Abstände.",
            "Geräusch": "Bei einem Geräusch sind die Abstände der Linien unregelmäßig. Prüfe das.",
          }))]]), true)],
        "Zähle die Linien. Passen ihre Frequenzen zu Vielfachen einer Grundfrequenz? Einzelne Vielfache dürfen fehlen.",
        folge.map((a, i) => `Spektrum ${i + 1}: ${a}, ${a === "Sinuston" ? "eine Linie." : a === "Klang" ? "alle Linien bei Vielfachen derselben Grundfrequenz." : "Linien in unregelmäßigen Abständen."}`)),
    ],
    context: `Kriterien ${ziel} ${f0} ${folge.join(" ")}`,
  };
}

// ---------------------------------------------------------------------------
// akus-spektrum

function spektrumLesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f0 = pick(rng, [100, 150, 200, 250, 300, 400]);
    const k = between(rng, 3, f0 === 250 ? 4 : 5);
    const stark = pick(rng, [0, 1, 1, 2]);
    const amps = amplituden(rng, k, stark);
    const xs = schrittweite(f0);
    return {
      intro: [T("Ein Mikrofon hat den Ton eines Instruments aufgenommen. Das Bild zeigt sein Frequenzspektrum."),
        spektrumBild(teilreihe(f0, amps), (k + 1) * f0, xs)],
      steps: [
        schritt("Lies die Frequenz des Grundtons ab.", [T("$f_0 =$ ", zellHz(f0, [
          [(stark + 1) * f0, "Das ist die höchste Linie. Ist der Grundton der lauteste Teilton oder der tiefste?"],
          [k * f0, "Das ist die Linie ganz rechts. Wo im Spektrum steht der Grundton?"],
        ], xs / 4, "Zähle die Kästchen zwischen zwei Zahlen. Wie viel Hertz ist ein Kästchen?"))],
          "Der Grundton ist nicht unbedingt der lauteste Teilton. Welche Linie hat die tiefste Frequenz?",
          [`Der Grundton ist die Linie mit der tiefsten Frequenz: ${hz(f0)}.`]),
        schritt("Wie viele Obertöne zeigt das Spektrum?", [T("Anzahl der Obertöne: ", zahlGap(k - 1, {
          fehler: [{ wert: k, frage: "Hast du den Grundton mitgezählt? Gehört er zu den Obertönen?" }],
          mistakes: sonst(k - 1, 0, "Zähle nur die senkrechten Linien. Welche davon ist der Grundton?"),
        }))],
          "Zähle alle Linien. Welche davon ist der Grundton?",
          [`Es gibt ${k} Linien. Eine davon ist der Grundton, die übrigen ${k - 1} sind Obertöne.`]),
      ],
      context: `Grundton ${f0} ${amps.join("-")}`,
    };
  }
  if (level === 2) {
    const f0 = pick(rng, [100, 150, 200, 250, 300]);
    const amps = amplituden(rng, between(rng, 4, f0 === 250 ? 4 : 5), pick(rng, [0, 1]));
    const xs = schrittweite(f0);
    const g0 = pick(rng, [100, 200, 300, 400].filter((g) => g !== f0));
    const ziel = [pick(rng, [8, 9]), pick(rng, [5, 6]), pick(rng, [2, 3, 4])];
    const namen = ["Grundton", "1. OT", "2. OT"];
    const stelle = ["den Grundton", "den 1. Oberton", "den 2. Oberton"];
    const leer: Content = {
      t: "coord", xMax: 4 * g0, yMax: 10, xStep: 100, yStep: 1, yLabelEvery: 2, xLabel: "Frequenz in Hz", yLabel: "Amplitude",
      place: ziel.map((a, i) => ({
        gap: "gridpoint" as const, label: namen[i]!, answer: [(i + 1) * g0, a] as [number, number],
        mistakes: [{ at: [Math.max(i, 0) * g0, a] as [number, number], message: `Die Frequenz für ${stelle[i]} passt noch nicht. Das Wievielfache der Grundfrequenz ist es?` }].filter((m) => m.at[0] > 0),
      })),
    };
    return {
      intro: [T("Das Bild zeigt das Frequenzspektrum eines Instruments."), spektrumBild(teilreihe(f0, amps), (amps.length + 1) * f0, xs)],
      steps: [
        schritt("Lies die Frequenzen der ersten drei Obertöne ab.",
          [tabelle(["Teilton", "Frequenz"], [1, 2, 3].map((n) => [[`${n}. Oberton`], [zellHz((n + 1) * f0, [
            [n * f0, `${n}. Oberton: Zählst du den Grundton als ersten Oberton mit?`],
          ], xs / 4, `${n}. Oberton: Zähle die Kästchen zwischen zwei Zahlen. Wie viel Hertz ist ein Kästchen?`)]]), true)],
          "Die tiefste Linie ist der Grundton. Welche Linie kommt als nächste?",
          [1, 2, 3].map((n) => `${n}. Oberton: ${hz((n + 1) * f0)}`)),
        schritt(`Ein anderer Ton hat den Grundton ${hz(g0)}. Setze die Spitzen seiner drei Linien.`,
          [tabelle(["Teilton", "Amplitude"], ["Grundton", "1. Oberton (1. OT)", "2. Oberton (2. OT)"].map((t, i) => [[t], [String(ziel[i])]]), true), leer],
          "Bestimme zuerst zu jedem Oberton seine Frequenz. Die Amplitude gibt die Höhe an.",
          namen.map((n, i) => `${n}: ${hz((i + 1) * g0)}, Amplitude ${ziel[i]}`)),
      ],
      context: `Obertöne ${f0} ${amps.join("-")} ${g0} ${ziel.join("-")}`,
    };
  }
  const gleich = rng() < 0.6;
  const f1 = pick(rng, [200, 300, 400]);
  const f2 = gleich ? f1 : pick(rng, [200, 300, 400].filter((f) => f !== f1));
  // auch gleich viele Linien oder ein gleich hoher 1. Oberton, damit „beide gleich“ richtig sein kann (nie beides zugleich)
  const probe = rng();
  const gleicheZahl = probe < 0.25, gleicheHoehe = !gleicheZahl && probe < 0.5;
  const [k1, kAnders] = shuffled(rng, [2, 3, 4, 5]).slice(0, 2) as [number, number];
  const k2 = gleicheZahl ? k1 : kAnders;
  const amp = (k: number, erster: number) => [8, erster, ...sample(rng, [1, 2, 3], 3)].slice(0, k);
  const [e1, eAnders] = shuffled(rng, [3, 4, 5, 6, 7]).slice(0, 2) as [number, number];
  const e2 = gleicheHoehe ? e1 : eAnders;
  const a1 = amp(k1, e1), a2 = amp(k2, e2);
  const xMax = Math.max((k1 + 1) * f1, (k2 + 1) * f2);
  const NAMEN = ["Instrument 1", "Instrument 2", "beide gleich"] as const;
  const hoeher = gleich ? "beide gleich" : f1 > f2 ? "Instrument 1" : "Instrument 2";
  const viele = k1 === k2 ? "beide gleich" : k1 > k2 ? "Instrument 1" : "Instrument 2";
  const stark = e1 === e2 ? "beide gleich" : e1 > e2 ? "Instrument 1" : "Instrument 2";
  // Schritt 2: das Instrument mit mehr Linien, bei gleicher Zahl eines von beiden
  const gefragt = k1 === k2 ? pick(rng, [1, 2] as const) : k1 > k2 ? 1 : 2;
  const [kf, ff] = gefragt === 1 ? [k1, f1] : [k2, f2];
  const hoechsteF = kf * ff;
  const gruende = (text: string) => Object.fromEntries(NAMEN.map((n) => [n, text]));
  return {
    intro: [T("Zwei Instrumente spielen je einen Ton. Die Bilder zeigen die Frequenzspektren."),
      T("Instrument 1"), spektrumBild(teilreihe(f1, a1), xMax, 100), T("Instrument 2"), spektrumBild(teilreihe(f2, a2), xMax, 100)],
    steps: [
      schritt("Vergleiche die beiden Spektren.",
        [tabelle(["Frage", "Antwort"], [
          [["Welcher Ton ist höher?"], [liste(NAMEN, hoeher, gruende("Die Tonhöhe hängt an der Frequenz des Grundtons. Vergleiche die tiefsten Linien."))]],
          [["Wer hat mehr Obertöne?"], [liste(NAMEN, viele, gruende("Zähle in jedem Spektrum die Linien rechts vom Grundton."))]],
          [["Wer hat den stärkeren 1. Oberton?"], [liste(NAMEN, stark, gruende("Vergleiche in beiden Spektren die Höhe der zweiten Linie."))]],
        ], true)],
        "Lies für jede Frage nur das Nötige ab: tiefste Linie, Anzahl der Linien, Höhe der zweiten Linie.",
        [`Grundtöne: ${hz(f1)} und ${hz(f2)}.`, `Anzahl der Obertöne: ${k1 - 1} und ${k2 - 1}.`, `Amplitude des 1. Obertons: ${e1} und ${e2}.`]),
      schritt(`Lies die Frequenz des höchsten Obertons von Instrument ${gefragt} ab.`, [T("$f =$ ", zellHz(hoechsteF, [
        [ff, "Das ist der Grundton. Welche Linie liegt ganz rechts?"],
      ], 25, `Schau nur auf das Spektrum von Instrument ${gefragt}. Bei welcher Frequenz steht die Linie ganz rechts?`))],
        "Schau im richtigen Spektrum auf die Linie mit der größten Frequenz.",
        [`Die Linie ganz rechts liegt bei ${hz(hoechsteF)}.`]),
    ],
    context: `Vergleich ${f1} ${a1.join("-")} ${f2} ${a2.join("-")}`,
  };
}

// ---------------------------------------------------------------------------
// akus-obertoene

const TOENE: readonly [string, number][] = [
  ["Eine Gitarrensaite", 110], ["Eine Cellosaite", 130], ["Eine Gitarrensaite", 147], ["Eine Gitarrensaite", 196], ["Eine Geigensaite", 196],
  ["Eine Geigensaite", 294], ["Eine Geigensaite", 440], ["Eine Trompete", 233], ["Eine Trompete", 349], ["Eine Flöte", 262],
  ["Eine Flöte", 523], ["Ein Saxofon", 175], ["Eine Gitarrensaite", 247], ["Ein Horn", 165],
];

function obertoene(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [wer, f0] = pick(rng, TOENE);
    const kandidaten = shuffled(rng, [
      ...sample(rng, [2, 4, 5, 6], 2).map((v) => ({ f: v * f0, ok: true })),
      ...sample(rng, [f0 + 100, Math.round(2.5 * f0), Math.round(3.5 * f0), Math.round(f0 / 2)], 2).map((f) => ({ f, ok: false })),
    ]);
    return {
      intro: [T(`${wer} erzeugt einen Ton mit der Grundfrequenz ${hz(f0)}.`)],
      steps: [schritt("Berechne die Frequenz des 2. Obertons.", [freqFeld(3 * f0, "$f_2 =$", [
        [2 * f0, "Das ist der 1. Oberton. Welches Vielfache gehört zum 2. Oberton?"],
        [f0, "Das ist der Grundton. Die Obertöne liegen höher."],
        [4 * f0, "Das ist schon der 3. Oberton. Zähle die Vielfachen noch einmal ab dem Grundton."],
      ])],
        "Die Obertöne sind Vielfache der Grundfrequenz. Der 1. Oberton hat die doppelte Frequenz; wie geht die Reihe weiter?",
        ["Für jeden Oberton gilt $f_n = (n + 1) \\cdot f_0$. Beim 2. Oberton ist $n = 2$.", ["Also das Dreifache der Grundfrequenz:", `$f_2 = 3 \\cdot ${f0}\\,\\mathsf{Hz} = ${3 * f0}\\,\\mathsf{Hz}$`]]),
        schritt("Welche dieser Frequenzen können in seinem Spektrum vorkommen? Wähle alle aus.",
          [{ t: "choice", options: kandidaten.map((c) => hz(c.f)), answer: kandidaten.flatMap((c, i) => (c.ok ? [i] : [])), multiple: true,
            mistakes: kandidaten.flatMap((c, i) => (c.ok ? [] : [{ option: i, message: `Teile ${hz(c.f)} durch die Grundfrequenz. Kommt eine ganze Zahl heraus?` }])) }],
          "Ein Teilton liegt immer bei einem ganzzahligen Vielfachen der Grundfrequenz.",
          kandidaten.map((c): Zeile => [c.ok ? `${hz(c.f)} kommt vor:` : `${hz(c.f)} kommt nicht vor:`, `$${tex(c.f)} : ${f0} ${c.ok ? "=" : "\\approx"} ${tex(c.f / f0)}$`])),
      ],
      context: `2. Oberton ${wer} ${f0}`,
    };
  }
  if (level === 2) {
    const [wer, f0] = pick(rng, TOENE);
    const n = between(rng, 3, 7);
    const [, g0] = pick(rng, TOENE.filter(([, g]) => g !== f0 && g <= 262));
    const m = between(rng, 2, 4);
    return {
      intro: [T(`${wer} erzeugt einen Ton mit der Grundfrequenz ${hz(f0)}.`)],
      steps: [
        schritt(`In seinem Spektrum liegt eine Linie bei ${hz((n + 1) * f0)}. Der wievielte Oberton ist das?`,
          [T("$n =$ ", zahlGap(n, { fehler: [
            { wert: n + 1, frage: "Das ist das Vielfache der Grundfrequenz. Welche Nummer hat der Oberton mit dem doppelten Wert?" },
            { wert: n + 2, frage: "Prüfe die Richtung: Ist die Nummer größer oder kleiner als das Vielfache?" },
          ] }))],
          "Berechne zuerst, das Wievielfache der Grundfrequenz die Linie ist. Vergleiche dann mit der Nummer beim 1. Oberton.",
          [[`Die Linie liegt beim ${n + 1}fachen der Grundfrequenz.`, `$n = ${n + 1} - 1 = ${n}$`]]),
        schritt(`Bei einem anderen Instrument hat der ${m}. Oberton die Frequenz ${hz((m + 1) * g0)}. Berechne die Grundfrequenz.`,
          [freqFeld(g0, "$f_0 =$", [
            [((m + 1) * g0) / m, `Du hast durch die Nummer des Obertons geteilt. Das Wievielfache der Grundfrequenz ist der ${m}. Oberton?`],
            [(m + 1) * g0 * (m + 1), "Der Grundton ist tiefer als jeder Oberton. Welche Rechenart passt?"],
          ])],
          "Der Oberton ist ein Vielfaches des Grundtons. Welches Vielfache gehört zu dieser Nummer?",
          [[`Der ${m}. Oberton hat das ${m + 1}fache der Grundfrequenz.`, `$f_0 = ${(m + 1) * g0}\\,\\mathsf{Hz} : ${m + 1} = ${g0}\\,\\mathsf{Hz}$`]]),
      ],
      context: `Nummer ${f0} ${n} ${g0} ${m}`,
    };
  }
  const f0 = pick(rng, [110, 130, 147, 165, 196, 220, 247]);
  const luecke = pick(rng, [2, 3, 4, 5]);
  const vielfache = Array.from({ length: 8 }, (_, i) => i + 1).filter((v) => v % luecke !== 0);
  const gemessen = vielfache.map((v, i) => (i === 0 ? f0 : v * f0 + pick(rng, [-2, -1, 1, 2])));
  const zeilen = sample(rng, vielfache.map((_, i) => i).slice(1), 3).sort((a, b) => a - b);
  const fehlen = Array.from({ length: 8 }, (_, i) => i + 1).filter((v) => v % luecke === 0);
  const obertonNamen = [1, 2, 3, 4, 5, 6, 7].map((n) => `${n}. Oberton`);
  const erster = vielfache.includes(2) ? 1 : 2;
  // Buchstaben statt Nummern, damit die Zeile nicht mit dem Vielfachen verwechselt wird
  const linie = (i: number) => (i === 0 ? "Grundton" : `Linie ${String.fromCharCode(64 + i)}`);
  const falschWahl = obertonNamen.flatMap((_, i) => (fehlen.includes(i + 2) ? [] : [{ option: i, message: `Den ${i + 1}. Oberton findest du in der Messung. Welche Vielfachen kommen dort nicht vor?` }]));
  return {
    intro: [T("Der Ton einer Tonquelle wurde gemessen. Die Liste zeigt alle vorhandenen Teiltöne bis zum 8fachen der Grundfrequenz."),
      tabelle(["Teilton", "Frequenz"], gemessen.map((f, i) => [[linie(i)], [hz(f)]]), true)],
    steps: [
      schritt("Gib zu jeder Linie das Vielfache von $f_0$ und die Nummer des Obertons an. Runde auf ganze Zahlen.",
        [tabelle(["Linie", "Vielfaches von $f_0$", "Nummer $n$ des Obertons"], zeilen.map((i) => {
          const v = vielfache[i]!;
          return [[linie(i)],
            [zahlGap(v, { fehler: [{ wert: i + 1, frage: `${linie(i)}: Das ist die Stelle in der Liste. Teile die Frequenz durch die Grundfrequenz.` }]
              // vor der ersten Lücke ist die Stelle gleich dem Vielfachen
              .filter((f) => f.wert !== v),
              mistakes: sonst(v, 0, `${linie(i)}: Teile ihre Frequenz durch die Frequenz des Grundtons und runde.`) })],
            [zahlGap(v - 1, { fehler: [{ wert: v, frage: `${linie(i)}: Das ist das Vielfache. Welche Nummer hat der Oberton mit der doppelten Frequenz?` }],
              mistakes: sonst(v - 1, 0, `${linie(i)}: Vergleiche mit dem 1. Oberton. Er hat die doppelte Frequenz.`) })]];
        }), true)],
        "Teile jede Frequenz durch die Frequenz des Grundtons. Beim 1. Oberton ist das Vielfache 2.",
        [...zeilen.map((i): Zeile => [`${linie(i)}, also $n = ${vielfache[i]! - 1}$:`, `$${gemessen[i]} : ${f0} \\approx ${vielfache[i]}$`]),
          "Das bestätigt für jeden Oberton $f_n = (n + 1) \\cdot f_0$."]),
      schritt("Welche Obertöne fehlen bis zum 7. Oberton? Wähle alle aus.",
        [{ t: "choice", options: obertonNamen, answer: fehlen.map((v) => v - 2), multiple: true, mistakes: falschWahl }],
        "Schreib dir alle vorhandenen Vielfachen auf. Welche Zahlen bis 8 fehlen in dieser Reihe?",
        [`Vorhanden sind die Vielfachen ${vielfache.join(", ")}.`, `Es fehlen die Vielfachen ${fehlen.join(", ")}, also: ${fehlen.map((v) => `${v - 1}. Oberton`).join(", ")}.`]),
      schritt("Welche Frequenz hätte der tiefste fehlende Teilton?", [freqFeld(fehlen[0]! * f0, "$f =$", [
        [(fehlen[0]! - 1) * f0, "Du hast mit der Nummer des Obertons gerechnet. Welches Vielfache gehört dazu?"],
        [erster * f0, "Diese Frequenz steht schon in der Messung. Welche Linie fehlt zuerst?"],
      ])],
        "Nimm das kleinste fehlende Vielfache der Grundfrequenz.",
        [`$f = ${fehlen[0]} \\cdot ${f0}\\,\\mathsf{Hz} = ${fehlen[0]! * f0}\\,\\mathsf{Hz}$`]),
    ],
    context: `Messreihe ${f0} ${luecke} ${gemessen.join(" ")}`,
  };
}

// ---------------------------------------------------------------------------
// akus-klangfarbe

const BEGRIFFE = [
  { links: "Grundton", rechts: "der tiefste Teilton eines Klangs" },
  { links: "Oberton", rechts: "ein Teilton über dem Grundton" },
  { links: "Klangfarbe", rechts: "entsteht durch die Anteile der Teiltöne" },
  { links: "Tonhöhe", rechts: "hängt von der Grundfrequenz ab" },
  { links: "Lautstärke", rechts: "hängt von der Amplitude ab" },
  { links: "Sinuston", rechts: "besteht aus nur einer Frequenz" },
  { links: "Frequenzspektrum", rechts: "zeigt, welche Frequenzen wie stark vorkommen" },
  { links: "Periodendauer", rechts: "die Zeit für eine vollständige Schwingung" },
];
const BEGRIFF_GRUND: Record<string, string> = {
  Grundton: "Denk an das Wort „Grund“: Welcher Teilton liegt ganz unten im Spektrum?",
  Oberton: "Wo im Spektrum liegt ein Oberton, verglichen mit dem Grundton?",
  Klangfarbe: "Woran erkennst du zwei Instrumente bei gleicher Note? Vergleiche ihre Spektren.",
  "Tonhöhe": "Was ändert sich, wenn ein Ton höher wird: die Frequenz oder die Amplitude?",
  "Lautstärke": "Was ändert sich im Schwingungsbild, wenn ein Ton lauter wird?",
  Sinuston: "Wie viele Linien zeigt das Spektrum eines Sinustons?",
  Frequenzspektrum: "Welche zwei Größen stehen an den Achsen eines Spektrums?",
  Periodendauer: "Im Wort steckt „Dauer“: Welche Erklärung nennt eine Zeit?",
};

function klangfarbe(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = sample(rng, BEGRIFFE, 4);
    return {
      intro: [T("Zwei Instrumente spielen dieselbe Note und klingen trotzdem verschieden.")],
      steps: [schritt("Ordne jedem Begriff die passende Erklärung zu.",
        [zuordnen(rng, paare.map((p) => ({ ...p, grund: BEGRIFF_GRUND[p.links]! })))],
        "Beginne mit den Begriffen, bei denen du sicher bist. Denk an Schwingungsbild und Spektrum.",
        paare.map((p) => `${p.links}: ${p.rechts}`))],
      context: `Begriffe ${paare.map((p) => p.links).join(" ")}`,
    };
  }
  if (level === 2) {
    // Fälle: nur die Klangfarbe, nur die Tonhöhe oder beides verschieden
    const fall = pick(rng, ["klangfarbe", "tonhoehe", "beides"] as const);
    const f1 = pick(rng, [200, 300, 400]);
    const f2 = fall === "klangfarbe" ? f1 : pick(rng, [200, 300, 400].filter((f) => f !== f1));
    const k = between(rng, 3, 5);
    const m = between(rng, 3, 5);
    const starkZwei = [8, ...sample(rng, [5, 6, 7], 1), ...sample(rng, [1, 2, 3, 4], 3)].slice(0, k);
    const schwachZwei = [8, ...sample(rng, [1, 2], 1), ...sample(rng, [3, 4, 5, 6, 7], 3)].slice(0, m);
    // manchmal verschiedene Klangfarbe bei gleich starkem 1. Oberton: dann unterscheiden sich nur die höheren Teiltöne
    const gleicherOberton = fall !== "tonhoehe" && rng() < 0.2;
    const zweite = pick(rng, [3, 4, 5]);
    const paar = gleicherOberton
      ? [[8, zweite, ...sample(rng, [6, 7, 8], 3)].slice(0, k), [8, zweite, ...sample(rng, [1, 2, 3], 3)].slice(0, m)]
      : [starkZwei, schwachZwei];
    const [a1, andere] = shuffled(rng, paar) as [number[], number[]];
    const a2 = fall === "tonhoehe" ? a1 : andere;
    const xMax = Math.max((a1.length + 1) * f1, (a2.length + 1) * f2);
    const URTEIL = ["gleich", "verschieden"] as const;
    const hoehe = f1 === f2 ? "gleich" : "verschieden";
    const farbe = fall === "tonhoehe" ? "gleich" : "verschieden";
    const NAMEN = ["Instrument 1", "Instrument 2", "bei beiden gleich"] as const;
    const stark = a1[1] === a2[1] ? NAMEN[2] : a1[1]! > a2[1]! ? NAMEN[0] : NAMEN[1];
    return {
      intro: [T("Zwei Instrumente spielen nacheinander je einen Ton. Die Bilder zeigen die Frequenzspektren."),
        T("Instrument 1"), spektrumBild(teilreihe(f1, a1), xMax, 100), T("Instrument 2"), spektrumBild(teilreihe(f2, a2), xMax, 100)],
      steps: [
        schritt("Lies die Grundfrequenzen ab.",
          [tabelle(["Instrument", "Grundfrequenz"], [f1, f2].map((f, i) => [[`Instrument ${i + 1}`], [zellHz(f, [
            [2 * f, `Instrument ${i + 1}: Das ist die zweite Linie. Welche hat die tiefste Frequenz?`],
          ], 25, `Instrument ${i + 1}: Lies die Frequenz der Linie ganz links ab.`)]]), true)],
          "Die Grundfrequenz gehört zur tiefsten Linie.",
          [`Instrument 1: ${hz(f1)}`, `Instrument 2: ${hz(f2)}`]),
        schritt("Was ist beim Hören gleich, was verschieden?",
          [tabelle(["Merkmal", "Die beiden Töne sind hier"], [
            [["Tonhöhe"], [liste(URTEIL, hoehe, {
              gleich: "Tonhöhe: Vergleiche die beiden Grundfrequenzen, die du gerade abgelesen hast.",
              verschieden: "Tonhöhe: Du hast die Grundfrequenzen gerade abgelesen. Sind sie verschieden?",
            })]],
            [["Klangfarbe"], [liste(URTEIL, farbe, {
              gleich: "Klangfarbe: Vergleiche, wie hoch jede Linie im Verhältnis zum Grundton ist. Stimmt das überein?",
              verschieden: "Klangfarbe: Vergleiche die 1., 2., 3. Linie beider Bilder nur nach ihrer Höhe.",
            })]],
          ], true)],
          "Die Tonhöhe hängt am Grundton. Die Klangfarbe hängt daran, wie stark die einzelnen Teiltöne sind, nicht an ihrer Frequenz.",
          [`Tonhöhe: ${hoehe}, denn die Grundfrequenzen sind ${hoehe}.`,
            `Klangfarbe: ${farbe}, denn die Anteile der Teiltöne (Höhen der Linien) sind ${farbe}.`]),
        schritt("Bei welchem Instrument ist der 1. Oberton stärker?",
          [wahl(rng, stark, NAMEN.filter((n) => n !== stark).map((text) => ({ text, grund: "Der 1. Oberton ist in jedem Bild die zweite Linie von links. Vergleiche ihre Höhen." })))],
          "Suche in jedem Bild die zweite Linie von links.",
          [`Amplitude des 1. Obertons: ${a1[1]} bei Instrument 1 und ${a2[1]} bei Instrument 2.`]),
      ],
      context: `Zwei Toene ${fall} ${f1} ${a1.join("-")} ${f2} ${a2.join("-")}`,
    };
  }
  const muster: number[][] = [[3], [2, 1.5], [2, 0, 1.5], [2, 0, 0, 1], [2, 0, 0, 0, 1]];
  const f0 = pick(rng, [200, 250]);
  const T0 = 1000 / f0;
  const drei = sample(rng, muster, 3);
  const spektrenFolge = shuffled(rng, [0, 1, 2]);
  const namen = [1, 2, 3].map((i) => `Spektrum ${i}`);
  const spektrumNr = (bild: number) => spektrenFolge.indexOf(bild);
  const spektrum = (amps: number[]) => spektrumBild(teilreihe(f0, amps), 6 * f0, schrittweite(f0), 4, 1);
  return {
    intro: [T("Drei Instrumente spielen je einen Ton. Zu jedem Ton gibt es ein Schwingungsbild und ein Spektrum."),
      ...drei.flatMap((a, i) => [T(`Bild ${i + 1}`), periodisch(a, T0)]),
      ...spektrenFolge.flatMap((bild, i) => [T(`Spektrum ${i + 1}`), spektrum(drei[bild]!)])],
    steps: [
      schritt("Ordne jedem Schwingungsbild das passende Spektrum zu.",
        [tabelle(["Schwingungsbild", "Spektrum"], drei.map((_, i) => [[`Bild ${i + 1}`], [liste(namen, namen[spektrumNr(i)]!,
          Object.fromEntries(namen.map((n) => [n, `Bild ${i + 1}: Zähle, wie oft es je Periode hin und her geht. Welche Vielfachen müssen dann im Spektrum stehen?`])))]]), true)],
        "Ein reiner Sinus hat nur eine Linie. Zusätzliche schnelle Wellen im Bild gehören zu Linien bei höheren Frequenzen.",
        drei.map((a, i) => `Bild ${i + 1}: ${namen[spektrumNr(i)]} (Linien beim ${a.flatMap((x, j) => (x ? [`${j + 1}fachen`] : [])).join(" und ")} der Grundfrequenz)`)),
      schritt("Was haben alle drei Töne gemeinsam?",
        [wahl(rng, "die Grundfrequenz", [
          { text: "die Klangfarbe", grund: "Die Schwingungsbilder haben verschiedene Formen. Was folgt daraus für den Klang?" },
          { text: "die höchste Frequenz", grund: "Vergleiche in den Spektren die Linien ganz rechts." },
          { text: "die Form der Schwingung", grund: "Vergleiche die drei Schwingungsbilder. Sehen sie gleich aus?" },
        ])],
        "Schau in den drei Spektren nach, was an derselben Stelle steht.",
        [`Alle drei Spektren beginnen bei ${hz(f0)}. Die Töne sind gleich hoch, klingen aber verschieden.`]),
    ],
    context: `Zuordnen ${f0} ${drei.map((a) => a.join("-")).join(" ")} ${spektrenFolge.join("")}`,
  };
}

// ---------------------------------------------------------------------------
// akus-intervalle

const REIN = "Alle Intervalle sind rein gestimmt.";
const INTERVALLE = [["große Terz", 5, 4], ["Quarte", 4, 3], ["Quinte", 3, 2], ["Oktave", 2, 1]] as const;
const INTERVALL_NAMEN = INTERVALLE.map((i) => i[0]);
const intervallListe = (richtig: string, zeile: string) => liste(INTERVALL_NAMEN, richtig, Object.fromEntries(INTERVALL_NAMEN.map((n) =>
  [n, `${zeile}: Teile die höhere durch die tiefere Frequenz und kürze den Bruch. Zu welchem Intervall gehört er?`])));
/** Tipp nach dem ersten Fehlversuch: die vier Verhältnisse zur Auswahl */
const VERHAELTNISSE = "Die Verhältnisse der vier Intervalle sind 2 : 1, 3 : 2, 4 : 3 und 5 : 4. Welches gehört zu welchem Intervall?";

function intervalle(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, [110, 131, 147, 165, 196, 220, 262, 294, 330]);
    // sonst hätten beide Schritte dieselbe Lösung
    const g = pick(rng, [392, 440, 494, 524, 588, 660, 784, 880].filter((x) => x !== 4 * f && x !== 2 * f));
    return {
      intro: [T(`${REIN} Ein Ton hat die Frequenz ${hz(f)}.`)],
      steps: [
        schritt("Berechne die Frequenz des Tons eine Oktave darüber.", [freqFeld(2 * f, "$f =$", [
          [f + 2, "Eine Oktave ist ein Verhältnis, keine feste Zugabe. Welche Rechenart passt?"],
          [f / 2, "Das wäre eine Oktave tiefer. Muss die Frequenz größer oder kleiner werden?"],
        ])],
          "Bei einer Oktave stehen die Frequenzen in einem festen Verhältnis. Welches kennst du?",
          [["Eine Oktave bedeutet das Verhältnis 2 : 1.", `$f = 2 \\cdot ${f}\\,\\mathsf{Hz} = ${2 * f}\\,\\mathsf{Hz}$`]],
          { hintRetry: VERHAELTNISSE }),
        schritt(`Berechne die Frequenz des Tons eine Oktave unter ${hz(g)}.`, [freqFeld(g / 2, "$f =$", [
          [g * 2, "Das wäre eine Oktave höher. Muss die Frequenz größer oder kleiner werden?"],
          [g - 2, "Eine Oktave ist ein Verhältnis, kein fester Abzug."],
        ])],
          "Nach unten kehrt sich das Verhältnis um. Welche Rechenart brauchst du?",
          [["Eine Oktave tiefer ist die halbe Frequenz.", `$f = ${g}\\,\\mathsf{Hz} : 2 = ${g / 2}\\,\\mathsf{Hz}$`]]),
      ],
      context: `Oktave ${f} ${g}`,
    };
  }
  if (level === 2) {
    const f = pick(rng, [132, 180, 198, 240, 264, 300, 330, 360, 396]);
    const paare = sample(rng, INTERVALLE, 2).map(([name, z, n]) => {
      const u = pick(rng, [120, 132, 144, 168, 180, 192, 216, 240, 264].filter((x) => x !== f));
      return { name, z, n, u, o: (u * z) / n };
    });
    return {
      intro: [T(`${REIN} Der Grundton hat die Frequenz ${hz(f)}.`)],
      steps: [
        schritt("Berechne die Frequenzen der Töne über dem Grundton.",
          [tabelle(["Intervall", "Frequenz"], [
            [["Quarte"], [zellHz((f * 4) / 3, [[(f * 3) / 2, "Quarte: Das ist das Verhältnis der Quinte. Welches gehört zur Quarte?"], [(f * 3) / 4, "Quarte: Der Ton liegt über dem Grundton. Ist dein Wert größer?"]], 0.5, "Quarte: Multipliziere den Grundton mit dem Bruch dieses Intervalls.")]],
            [["Quinte"], [zellHz((f * 3) / 2, [[(f * 4) / 3, "Quinte: Das ist das Verhältnis der Quarte. Welches gehört zur Quinte?"], [(f * 2) / 3, "Quinte: Der Ton liegt über dem Grundton. Ist dein Wert größer?"]], 0.5, "Quinte: Multipliziere den Grundton mit dem Bruch dieses Intervalls.")]],
          ], true)],
          "Zu jedem reinen Intervall gehört ein Bruch aus kleinen Zahlen. Multipliziere den Grundton damit.",
          [["Quarte 4 : 3", `$${f}\\,\\mathsf{Hz} \\cdot \\frac{4}{3} = ${tex((f * 4) / 3)}\\,\\mathsf{Hz}$`], ["Quinte 3 : 2", `$${f}\\,\\mathsf{Hz} \\cdot \\frac{3}{2} = ${tex((f * 3) / 2)}\\,\\mathsf{Hz}$`]],
          { hintRetry: VERHAELTNISSE }),
        schritt("Welches Intervall bilden die beiden Töne jeweils?",
          [tabelle(["Paar", "tiefer Ton", "hoher Ton", "Intervall"], paare.map((p, i) => [[String(i + 1)], [hz(p.u)], [hz(p.o)], [intervallListe(p.name, `Paar ${i + 1}`)]]))],
          "Bilde den Bruch aus hoher und tiefer Frequenz und kürze ihn.",
          paare.map((p, i): Zeile => [`Paar ${i + 1} ist eine ${p.name}:`, `$\\frac{${p.o}}{${p.u}} = \\frac{${p.z}}{${p.n}}$`]),
          { hintRetry: VERHAELTNISSE }),
      ],
      context: `Quinte Quarte ${f} ${paare.map((p) => `${p.name} ${p.u}`).join(" ")}`,
    };
  }
  // Stufe 3: rückwärts zum Grundton, dann den Dur-Dreiklang unter drei Tonfolgen finden
  const BASIS = [120, 132, 144, 156, 168, 180, 192, 204, 216, 228, 240, 252, 264] as const;
  const g = pick(rng, BASIS);
  const q = (g * 3) / 2;
  const [b0, b1, b2] = sample(rng, BASIS.filter((x) => x !== g), 3) as [number, number, number];
  const folge = (b: number, v: readonly [number, number]) => [b, b * v[0], b * v[1]].map((x) => hz(sauber(x))).join("; ");
  const DUR = [5 / 4, 3 / 2] as const;
  const falsch = sample(rng, [[4 / 3, 3 / 2], [5 / 4, 5 / 3], [5 / 4, 4 / 3]] as const, 2);
  return {
    intro: [T(`${REIN} Ein Dur-Dreiklang besteht aus Grundton, großer Terz und Quinte.`)],
    steps: [
      schritt(`Die Quinte eines Dur-Dreiklangs hat ${hz(q)}. Berechne die beiden anderen Töne.`,
        [tabelle(["Ton", "Frequenz"], [
          [["Grundton"], [zellHz(g, [[(q * 3) / 2, "Grundton: Er ist tiefer als die Quinte. Ist dein Wert kleiner?"]], 0.5, "Grundton: Die Quinte entsteht aus ihm durch Malnehmen mit einem Bruch. Rechne rückwärts.")]],
          [["große Terz"], [zellHz((g * 5) / 4, [
            [(q * 5) / 4, "Große Terz: Sie gehört zum Grundton, nicht zur Quinte."],
            [(g * 4) / 3, "Große Terz: Das ist das Verhältnis der Quarte. Welches gehört zur großen Terz?"],
          ], 0.5, "Große Terz: Multipliziere den Grundton mit ihrem Bruch.")]],
        ], true)],
        "Berechne zuerst den Grundton: Die Quinte ist aus ihm entstanden. Danach rechnest du vom Grundton zur großen Terz.",
        [["Quinte 3 : 2, rückwärts zum Grundton:", `$${tex(q)}\\,\\mathsf{Hz} : \\frac{3}{2} = ${g}\\,\\mathsf{Hz}$`],
          ["Große Terz 5 : 4:", `$${g}\\,\\mathsf{Hz} \\cdot \\frac{5}{4} = ${tex((g * 5) / 4)}\\,\\mathsf{Hz}$`]],
        { hintRetry: VERHAELTNISSE }),
      schritt("Welche Tonfolge ist ein Dur-Dreiklang?",
        [wahl(rng, folge(b0, DUR), falsch.map((v, i) => ({
          text: folge(i ? b2 : b1, v),
          grund: "Teile den zweiten und den dritten Ton durch den ersten. Kommen beide Brüche des Dur-Dreiklangs heraus?",
        })))],
        "Teile in jeder Folge den zweiten und den dritten Ton durch den ersten.",
        [["Beim Dur-Dreiklang ist der zweite Ton durch den ersten 5 : 4:", `$\\frac{${tex((b0 * 5) / 4)}}{${b0}} = \\frac{5}{4}$`],
          ["Der dritte Ton durch den ersten ist 3 : 2:", `$\\frac{${tex((b0 * 3) / 2)}}{${b0}} = \\frac{3}{2}$`]],
        { hintRetry: VERHAELTNISSE }),
    ],
    context: `Dreiklang ${g} ${b0} ${b1} ${b2} ${falsch.map((v) => v.join("/")).join(" ")}`,
  };
}

// ---------------------------------------------------------------------------
// akus-tonleiter

const KAMMERTOENE = [415, 430, 432, 436, 438, 440, 442, 444, 446] as const;
const WERK: Record<number, string> = {
  415: "Ein Ensemble für alte Musik", 430: "Ein Ensemble für Musik der Klassik", 432: "Eine Band", 436: "Ein Chor",
  438: "Ein Blasorchester", 440: "Ein Schulorchester", 442: "Ein Sinfonieorchester", 444: "Ein Orgelbauer", 446: "Eine Kapelle",
};
/** Tonname aufrecht gesetzt (sonst würde er wie ein Formelzeichen kursiv): „a′“, „cis″“ */
const ton = (name: string) => `$\\text{${name}}$`;
const stimmtAuf = (k: number) => `${WERK[k]} stimmt den Kammerton ${ton("a′")} auf ${hz(k)}.`;

const LEITER: readonly [number, number][] = [[1, 1], [9, 8], [5, 4], [4, 3], [3, 2], [5, 3], [15, 8], [2, 1]];
/** Dur-Tonleitern, in denen a′ vorkommt, aber nicht als erster Ton; a = Stelle von a′ in der Leiter */
const TONARTEN = [
  { name: "C-Dur", a: 5, toene: ["c′", "d′", "e′", "f′", "g′", "a′", "h′", "c″"] },
  { name: "D-Dur", a: 4, toene: ["d′", "e′", "fis′", "g′", "a′", "h′", "cis″", "d″"] },
  { name: "E-Dur", a: 3, toene: ["e′", "fis′", "gis′", "a′", "h′", "cis″", "dis″", "e″"] },
  { name: "F-Dur", a: 2, toene: ["f′", "g′", "a′", "b′", "c″", "d″", "e″", "f″"] },
] as const;

/** je Tonart die Kammertöne, bei denen der erste Ton ganzzahlig ist (sonst führt gerundetes Weiterrechnen zu Abweichungen) */
const PAARE = TONARTEN.map((art) => {
  const [az, an] = LEITER[art.a]!;
  return { art, kammer: KAMMERTOENE.filter((k) => (k * an) % az === 0) };
});

function tonleiter(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = pick(rng, KAMMERTOENE);
    // falsch = falscher Wert der Zeile; er darf in keiner anderen Zeile stehen, sonst verrät die Dopplung den Fehler
    const ZEILEN = [
      { name: "A", lage: "zwei Oktaven darunter", f: 0.25, falsch: k % 3 === 0 ? k / 3 : k / 8 },
      { name: "a", lage: "eine Oktave darunter", f: 0.5, falsch: k - 100 },
      { name: "a′", lage: "Kammerton", f: 1, falsch: k },
      { name: "a″", lage: "eine Oktave darüber", f: 2, falsch: 3 * k },
      { name: "a‴", lage: "zwei Oktaven darüber", f: 4, falsch: 3 * k },
    ];
    const ziel = pick(rng, ZEILEN.filter((z) => z.f !== 1));
    const wert = (z: (typeof ZEILEN)[number]) => (z === ziel ? z.falsch : k * z.f);
    const rechnung = (z: (typeof ZEILEN)[number]) => `$${k}\\,\\mathsf{Hz} ${z.f > 1 ? `\\cdot ${z.f}` : `: ${1 / z.f}`} = ${tex(k * z.f)}\\,\\mathsf{Hz}$`;
    return {
      intro: [T(stimmtAuf(k)),
        tabelle(["Ton", `Lage zu ${ton("a′")}`, "Frequenz"], ZEILEN.map((z) => [[ton(z.name)], [z.lage], [hz(wert(z))]]), true)],
      steps: [
        schritt("In der Tabelle ist genau eine Frequenz falsch. Welche Zeile ist es?",
          [wahl(rng, ton(ziel.name), ZEILEN.filter((z) => z !== ziel && z.f !== 1).map((z) => ({
            text: ton(z.name), grund: `Rechne die Zeile ${ton(z.name)} vom Kammerton aus nach. Wie viele Oktaven liegen dazwischen?`,
          })))],
          "Jede Oktave ändert die Frequenz um denselben Faktor. Rechne jede Zeile vom Kammerton aus nach.",
          [[`Falsch ist die Zeile ${ton(ziel.name)}. Richtig ist:`, rechnung(ziel)]],
          { hintRetry: "Eine Oktave nach oben bedeutet: die doppelte Frequenz. Was bedeuten dann zwei Oktaven?" }),
        schritt(`Berechne die richtige Frequenz des Tons ${ton(ziel.name)}.`,
          [T("$f =$ ", zellHz(k * ziel.f, [
            [k / ziel.f, "Muss dieser Ton höher oder tiefer sein als der Kammerton?"],
            [wert(ziel), "Das ist der falsche Wert aus der Tabelle. Rechne selbst vom Kammerton aus."],
          ], 0.3, "Wie viele Oktaven liegen zum Kammerton? Rechne für jede Oktave einzeln."))],
          "Gehe Oktave für Oktave vom Kammerton aus.",
          [rechnung(ziel)]),
      ],
      context: `Oktaven ${k} ${ziel.name}`,
    };
  }
  if (level === 2) {
    const k = pick(rng, KAMMERTOENE);
    const start = pick(rng, [
      { von: "a′", f: 1, oben: "e″", andere: "e′", g: 0.5 }, { von: "a", f: 0.5, oben: "e′", andere: "e″", g: 2 }, { von: "a″", f: 2, oben: "e‴", andere: "e″", g: 0.5 },
    ]);
    const f = k * start.f;
    const q = f * 1.5;
    const z = q * start.g;
    const URTEILE = ["Er ist zu tief.", "Er passt (auf ganze Hertz).", "Er ist zu hoch."] as const;
    const lage = pick(rng, [-1, 0, 1]);
    const gemessen = Math.round(z) + lage * between(rng, 6, 12);
    const urteil = URTEILE[lage + 1]!;
    const gruende = Object.fromEntries(URTEILE.map((u) => [u, `Berechne zuerst, welche Frequenz ${ton(start.andere)} bei reiner Stimmung haben muss. Vergleiche dann mit ${hz(gemessen)}.`]));
    return {
      intro: [T(`${stimmtAuf(k)} Alle Intervalle sind rein gestimmt.`)],
      steps: [
        ...(start.f === 1 ? [] : [schritt(`Der Ton ${ton(start.von)} liegt eine Oktave ${start.f > 1 ? "über" : "unter"} ${ton("a′")}. Berechne seine Frequenz.`,
          [freqFeld(f, "$f =$", [[k / start.f, "Liegt dieser Ton höher oder tiefer als der Kammerton?"]], 0.3)],
          "Eine Oktave ist ein festes Verhältnis. Achte auf die Richtung.",
          [[`Eine Oktave ${start.f > 1 ? "über" : "unter"} ${ton("a′")}:`, `$f = ${k}\\,\\mathsf{Hz} ${start.f > 1 ? "\\cdot 2" : ": 2"} = ${tex(f)}\\,\\mathsf{Hz}$`]])]),
        schritt(`Berechne die Frequenz des Tons ${ton(start.oben)}. Er liegt eine Quinte über ${ton(start.von)}.`, [freqFeld(q, "$f =$", [
          [(f * 4) / 3, "Das ist das Verhältnis der Quarte. Welches gehört zur Quinte?"],
          [(f * 2) / 3, "Der Ton liegt darüber. Ist dein Wert größer als der Ausgangston?"],
          [f * 2, "Das ist die Oktave. Welches Verhältnis hat die Quinte?"],
        ], 0.3)],
          "Zur Quinte gehört ein Bruch aus kleinen Zahlen. Multipliziere den Ausgangston damit.",
          [["Quinte 3 : 2:", `$f = ${tex(f)}\\,\\mathsf{Hz} \\cdot \\frac{3}{2} = ${tex(q)}\\,\\mathsf{Hz}$`]]),
        schritt(`Ein Stimmgerät zeigt für den Ton ${ton(start.andere)} ${hz(gemessen)} an. ${ton(start.andere)} liegt eine Oktave ${start.g > 1 ? "über" : "unter"} ${ton(start.oben)}. Stimmt der Ton?`,
          [{ t: "choice", options: [...URTEILE], answer: [lage + 1], mistakes: URTEILE.flatMap((u, i) => (u === urteil ? [] : [{ option: i, message: gruende[u]! }])) }],
          "Berechne den Sollwert über die Oktave und vergleiche.",
          [["Sollwert:", `$f = ${tex(q)}\\,\\mathsf{Hz} ${start.g > 1 ? "\\cdot 2" : ": 2"} = ${tex(z)}\\,\\mathsf{Hz}$`],
            `Gemessen sind ${hz(gemessen)}. ${urteil}`]),
      ],
      context: `Quinte ${k} ${start.von} ${lage}`,
    };
  }
  const { art, kammer } = pick(rng, PAARE);
  const k = pick(rng, kammer);
  const [az, an] = LEITER[art.a]!;
  const grund = (k * an) / az;
  const frequenz = (i: number) => (grund * LEITER[i]![0]) / LEITER[i]![1];
  // erster Ton und seine Oktave werden immer gesucht; vorgegeben sind außer a′ nur ganzzahlige Werte
  const rest = [1, 2, 3, 4, 5, 6].filter((i) => i !== art.a);
  const offen = new Set([0, 7, ...sample(rng, rest, 3), ...rest.filter((i) => !Number.isInteger(sauber(frequenz(i))))]);
  offen.delete(art.a);
  return {
    intro: [T(`${stimmtAuf(k)} Darauf wird eine Tonleiter in ${art.name} rein gestimmt. Runde, wenn nötig, auf ganze Hertz.`)],
    steps: [schritt("Vervollständige die Frequenzen der Tonleiter. Das Verhältnis gilt immer zum ersten Ton.",
      [tabelle(["Ton", "Verhältnis zum ersten Ton", "Frequenz"], art.toene.map((name, i) => [[ton(name)], [`${LEITER[i]![0]} : ${LEITER[i]![1]}`], [
        offen.has(i)
          ? zellHz(Math.round(sauber(frequenz(i))), i === 0
            ? [[(k * az) / an, `${ton(name)}: Du hast in die falsche Richtung gerechnet. Ist der erste Ton höher oder tiefer als der Kammerton?`]]
            : [[(k * LEITER[i]![0]) / LEITER[i]![1], `${ton(name)}: Das Verhältnis gilt zum ersten Ton, nicht zum Kammerton.`]], 0.5,
          i === 0 ? `${ton(name)} ist der erste Ton. Rechne vom Kammerton rückwärts mit seinem Bruch.` : `${ton(name)}: Multipliziere den ersten Ton mit dem Bruch dieser Zeile.`)
          : i === art.a ? hz(k) : hz(sauber(frequenz(i))),
      ]]), true)],
      "Bestimme zuerst den ersten Ton: Du kennst den Kammerton und sein Verhältnis zum ersten Ton. Rechne rückwärts.",
      [
        [`Erster Ton ${ton(art.toene[0])}:`, `$${k}\\,\\mathsf{Hz} : \\frac{${az}}{${an}} = ${tex(grund)}\\,\\mathsf{Hz}$`],
        ...[...offen].filter((i) => i > 0).sort((a, b) => a - b).map((i): Zeile => [`${ton(art.toene[i]!)}:`, `$${tex(grund)}\\,\\mathsf{Hz} \\cdot \\frac{${LEITER[i]![0]}}{${LEITER[i]![1]}} ${sauber(frequenz(i)) === frequenz(i) ? "=" : "\\approx"} ${tex(frequenz(i))}\\,\\mathsf{Hz}${Number.isInteger(sauber(frequenz(i))) ? "" : ` \\approx ${Math.round(sauber(frequenz(i)))}\\,\\mathsf{Hz}`}$`]),
      ])],
    context: `Tonleiter ${art.name} ${k} ${[...offen].sort().join("")}`,
  };
}

// ---------------------------------------------------------------------------

export const phy11AkustikCBlocks: BlockDef[] = [
  block("akus-ton-klang-geraeusch", tonKlang),
  block("akus-spektrum", spektrumLesen),
  block("akus-obertoene", obertoene, { 2: "wtr", 3: "wtr" }),
  block("akus-klangfarbe", klangfarbe),
  block("akus-intervalle", intervalle, { 2: "wtr", 3: "wtr" }),
  block("akus-tonleiter", tonleiter, { 2: "wtr", 3: "wtr" }),
];

