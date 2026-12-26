// Fertige Bretter zum Kartenlegen mit allem, was dazugehört: Brett (auch für schmale Bildschirme), Regeln mit Meldungen, laufende Werte und
// Regelzeile. So benutzt man sie: knobelAufgabe({ frage, ...tuetenBrett({ … }), loesung: legung(brett, …), tipps, weg }).
import { karten, kartenBrett, zahlenmauer } from "./anordnung";
import { kartenWert, plaetzeVon } from "./brett";
import { aussage, dieb } from "./genau";
import type { Anzeige, Folge, Karte, KartenBrett, Messung, RegelAngabe, StandVon, Teil, Zelle } from "./typen";

/** alles, was ein fertiges Brett zur Aufgabe beiträgt */
export interface Kartenrahmen { brett: KartenBrett; regeln: RegelAngabe[]; anzeige?: Anzeige[]; regelzeile?: string }

/**
 * Stand aus dem, was auf den Plätzen liegt (Text oder Zahl der Karte, null = leer), in der Reihenfolge der Plätze. Gleiche Karten werden der
 * Reihe nach genommen, Karten mit Schloss bleiben auf ihrem Platz.
 */
export function legung(brett: KartenBrett, werte: readonly (string | number | null)[]): StandVon<KartenBrett> {
  const plaetze = plaetzeVon(brett), benutzt = new Set(plaetze.flatMap((p) => p.fest ?? []));
  if (werte.length !== plaetze.length) throw new Error(`Knobelbrett: ${werte.length} Karten für ${plaetze.length} Plätze`);
  const passt = (karte: Karte, wert: string | number) => karte.text === String(wert) || (kartenWert(karte) !== null && kartenWert(karte) === (typeof wert === "number" ? wert : kartenWert({ text: wert })));
  return {
    art: "karten",
    plaetze: werte.map((wert, i) => {
      if (plaetze[i].fest !== undefined) return plaetze[i].fest!;
      if (wert === null) return null;
      if (brett.schalter) return i;
      const k = brett.karten.findIndex((karte, j) => (brett.mehrfach || !benutzt.has(j)) && passt(karte, wert));
      if (k < 0) throw new Error(`Knobelbrett: keine Karte „${wert}“ mehr im Vorrat`);
      benutzt.add(k);
      return k;
    }),
  };
}

/** Karte mit diesem Wert für einen Platz mit Schloss */
const nummerVon = (vorrat: readonly Karte[], wert: number | string): number => { const i = vorrat.findIndex((k) => k.text === String(wert).replace(".", ",") || kartenWert(k) === wert); if (i < 0) throw new Error(`Knobelbrett: keine Karte „${wert}“`); return i; };

/**
 * Zahl aus Ziffernplätzen: "_" = Platz, "," = Komma, sonst steht die ganze Zahl fest ("4,9"). fest = Karte mit Schloss (Stelle und Nummer der
 * Karte). Liefert Teile, Breite, Zahl der Plätze und die Folge für Messungen.
 */
export function zahlPlaetze(form: string, { x = 0, y = 0, ab = 0, name = "Zahl", fest }: { x?: number; y?: number; ab?: number; name?: string; fest?: { stelle: number; karte: number } } = {}): { teile: Teil[]; folge: Folge; breite: number; plaetze: number } {
  if (!form.includes("_")) return { teile: [{ k: "text", x, y, b: 0.5 * form.length + 0.5, text: form, form: "karte" }], folge: [form], breite: 0.5 * form.length + 0.5, plaetze: 0 };
  const teile: Teil[] = [], folge: Folge = [];
  let links = x, platz = 0;
  for (const z of form) {
    if (z === "_") {
      teile.push({ k: "platz", x: links, y, nimmt: "zahl", name: `${name}, Stelle ${platz + 1}`, ...(fest?.stelle === platz ? { fest: fest.karte } : {}) });
      folge.push(ab + platz++);
      links += 1.02;
    } else { teile.push({ k: "text", x: links - 0.04, y, b: 0.3, text: z }); folge.push(z); links += 0.24; }
  }
  return { teile, folge, breite: links - 0.02 - x, plaetze: platz };
}

// ---------------------------------------------------------------------------
// Ziffernkarten: mehrere Zahlen möglichst dicht beieinander

export function ziffernBrett({ ziffern, zahlen, stellen, kleinster, fest }: {
  ziffern: number[]; /** wie viele Zahlen */ zahlen: number; stellen: number; /** kleinster möglicher Abstand */ kleinster: number; /** diese Ziffer liegt mit Schloss vorn in der oberen Zahl */ fest?: number | null;
}): Kartenrahmen {
  const vorrat = karten(...ziffern), teile: Teil[] = [], folgen: Folge[] = [];
  for (let i = 0; i < zahlen; i++) {
    const z = zahlPlaetze("_".repeat(stellen), { y: i * 1.14, ab: i * stellen, name: `${i + 1}. Zahl`, ...(i === 0 && typeof fest === "number" ? { fest: { stelle: 0, karte: nummerVon(vorrat, fest) } } : {}) });
    teile.push(...z.teile);
    folgen.push(z.folge);
  }
  const wert = { m: "spanne", zahlen: folgen };
  return {
    brett: kartenBrett(teile, vorrat, { fehlt: "Es fehlt noch etwas. Fülle erst alle Plätze." }),
    regeln: [
      ...(ziffern.includes(0) ? [{ r: "nichtNullVorn", zahlen: folgen }] : []),
      { r: "bestes", wert, ziel: kleinster, richtung: "klein", satz: `${zahlen === 2 ? "Dein Unterschied" : "Der Abstand"} ist {ist}. Es geht noch kleiner.` },
    ],
    anzeige: [
      ...(zahlen > 2 ? [{ name: "Größte", wert: { ...wert, was: "groesste" } }, { name: "Kleinste", wert: { ...wert, was: "kleinste" } }] : []),
      { name: zahlen === 2 ? "Unterschied" : "Abstand", wert, bisher: "klein" as const },
    ],
  };
}

// ---------------------------------------------------------------------------
// Die verrückte Kasse: Tüten, jede wird für sich gerundet

export function tuetenBrett({ preise, tueten, auf = 10, ziel, plaetze = 4 }: { preise: number[]; tueten: number; /** auf Zehner oder Hunderter */ auf?: 10 | 100; ziel: number; /** Plätze je Tüte (gerade Zahl) */ plaetze?: number }): Kartenrahmen {
  const gruppen = Array.from({ length: tueten }, (_, t) => Array.from({ length: plaetze }, (_, i) => t * plaetze + i));
  const breit: Teil[] = [], schmal: Teil[] = [];
  gruppen.forEach((gruppe, t) => {
    const name = `Tüte ${t + 1}`, summe = { m: "gelegt", plaetze: gruppe }, kasse = { m: "gerundet", gruppen: [gruppe], auf }, x = t * 2.62, y = t * 1.76;
    breit.push({ k: "bild", x, y: 0, b: 2.36, h: 0.62 + (plaetze / 2) * 1.02 + 0.1, bild: { art: "tuete", name } });
    gruppe.forEach((_, i) => breit.push({ k: "platz", x: x + 0.15 + (i % 2) * 1.03, y: 0.6 + Math.floor(i / 2) * 1.02, nimmt: "zahl", name: `${name}, Platz ${i + 1}` }));
    const unten = 0.62 + (plaetze / 2) * 1.02 + 0.14;
    breit.push({ k: "wert", x, y: unten, b: 2.36, h: 0.5, wert: summe, einheit: "€", klein: true, name: `${name}, Preis` });
    breit.push({ k: "wert", x: x + 0.08, y: unten + 0.5, b: 2.2, h: 0.66, wert: kasse, vor: "Kasse", einheit: "€", form: "anzeige", name: `${name}, an der Kasse` });
    schmal.push({ k: "bild", x: 0, y, b: plaetze * 1.02 + 0.26, h: 1.68, bild: { art: "tuete", name } });
    gruppe.forEach((_, i) => schmal.push({ k: "platz", x: 0.13 + i * 1.02, y: y + 0.6, nimmt: "zahl", name: `${name}, Platz ${i + 1}` }));
    schmal.push({ k: "wert", x: plaetze * 1.02 + 0.4, y: y + 0.32, b: 2.2, h: 0.54, wert: summe, einheit: "€", klein: true, name: `${name}, Preis` });
    schmal.push({ k: "wert", x: plaetze * 1.02 + 0.4, y: y + 0.88, b: 2.2, h: 0.62, wert: kasse, vor: "Kasse", einheit: "€", form: "anzeige", name: `${name}, an der Kasse` });
  });
  const wert = { m: "gerundet", gruppen, auf };
  return {
    brett: kartenBrett(breit, preise.map((p) => ({ text: `${p} €`, wert: p, form: "preis" as const })), { fertig: "karten", fehlt: "Es liegt noch etwas neben den Tüten. Alles muss mit.", schmal: anordnung(schmal) }),
    regeln: [{ r: "soll", wert, ziel, satz: ziel === 0 ? "Du bezahlst {ist} €. Es geht auch umsonst." : "Du bezahlst {ist} €. Es geht auch für {soll} €." }],
    anzeige: [{ name: "Zusammen", wert: { m: "gelegt" }, einheit: "€" }, { name: "Du bezahlst", wert, ziel, einheit: "€" }],
    regelzeile: auf === 100 ? `Alle Sachen müssen mit. In jede Tüte passen höchstens ${["", "eine", "zwei", "drei", "vier", "fünf", "sechs"][plaetze]}. Ab 50 wird aufgerundet.` : "Alle Sachen müssen mit. Bei 5 wird aufgerundet.",
  };
}

/** Teile mit ihrer Größe: Anordnung für schmale Bildschirme (Feld schmal) */
export function anordnung(teile: Teil[], mehr: { karteB?: number; karteH?: number } = {}): NonNullable<KartenBrett["schmal"]> {
  const { breite, hoehe } = kartenBrett(teile, []);
  return { breite, hoehe, teile, ...mehr };
}

// ---------------------------------------------------------------------------
// Zahlenmauern

/** Zwei Mauern mit gleicher Spitze. Lösung: legung(brett, [...links, ...rechts]) */
export function zweiMauernBrett({ zahlen, steine = 3 }: { zahlen: number[]; steine?: number }): Kartenrahmen {
  const leer = Array.from({ length: steine }, () => null);
  const links = zahlenmauer(leer), rechts = zahlenmauer(leer, { x: steine * 1.6 + 0.8, ab: steine }), unten = zahlenmauer(leer, { y: steine * 0.9 + 0.35, ab: steine });
  return {
    brett: kartenBrett([...links.teile, ...rechts.teile], karten(...zahlen), { schmal: anordnung([...links.teile, ...unten.teile]) }),
    regeln: [{ r: "gleich", werte: [links.spitze, rechts.spitze], satz: "Die Spitzen sind {1} und {2}. Sie sollen gleich sein." }],
  };
}

/** Eine Mauer mit Zielspitze. verschieden = in der ganzen Mauer keine Zahl zweimal (gleiche Zahlen tragen dann dasselbe Zeichen) */
export function mauerBrett({ zahlen, steine, ziel, verschieden, fest }: { zahlen: number[]; steine: number; ziel: number; verschieden?: boolean; /** [Platz, Zahl] mit Schloss */ fest?: [number, number] | null }): Kartenrahmen {
  const vorrat = karten(...zahlen);
  const mauer = zahlenmauer(Array.from({ length: steine }, () => null), { ...(verschieden ? { gruppe: "mauer" } : {}), ...(fest ? { fest: { platz: fest[0], karte: nummerVon(vorrat, fest[1]) } } : {}) });
  return {
    brett: kartenBrett(mauer.teile, vorrat),
    regeln: [verschieden ? { r: "mauerVerschieden", unten: mauer.unten, ziel } : { r: "treffe", wert: mauer.spitze, ziel, name: "Die Spitze" }],
    anzeige: [{ name: "Spitze", wert: mauer.spitze, ziel }],
  };
}

// ---------------------------------------------------------------------------
// Rechenzeichen gesucht

/** Ziffern stehen fest, dazwischen liegen Lücken. zeichen = Vorrat (["+", "+", "−"]); beliebig = jedes davon so oft man will, sonst müssen alle liegen */
export function zeichenBrett({ ziffern, zeichen, ziel, beliebig }: { ziffern: string; zeichen: string[]; ziel: number; beliebig?: boolean }): Kartenrahmen & { teile: Folge } {
  const z = [...ziffern], folge: Folge = z.flatMap((ziffer, i): Folge => (i < z.length - 1 ? [ziffer, i] : [ziffer]));
  const baue = (jeReihe: number): Teil[] => {
    const orte = z.map((_, i): Zelle => [(i % jeReihe) * 1.64, Math.floor(i / jeReihe) * 1.2]), reihen = Math.ceil(z.length / jeReihe);
    const breite = Math.max(...orte.map((o) => o[0])) + (reihen > 1 ? 1.64 : 0.66);
    return [
      { k: "bild", x: 0, y: 0, b: breite, h: reihen * 1.2 - 0.2, bild: { art: "zahlband", ziffern: orte, ab: 0 } },
      ...z.map((ziffer, i): Teil => ({ k: "text", x: orte[i][0], y: orte[i][1], b: 0.66, text: ziffer })),
      ...z.slice(0, -1).map((_, i): Teil => ({ k: "platz", x: orte[i][0] + 0.69, y: orte[i][1], b: 0.92, nimmt: "zeichen", name: `zwischen ${z[i]} und ${z[i + 1]}` })),
      { k: "wert", x: 0, y: reihen * 1.2 + 0.1, b: breite, h: 0.8, wert: { m: "rechenzeile", teile: folge }, form: "summe", name: "Zu lesen ist" },
    ];
  };
  const wert = { m: "ergebnis", teile: folge }, vorrat = zeichen.map((text) => ({ text }));
  return {
    teile: folge,
    brett: kartenBrett(baue(z.length), vorrat, {
      ...(beliebig ? { mehrfach: true as const, fertig: "frei" as const, fehlt: "Leg zuerst ein Zeichen." } : { fertig: "karten" as const, fehlt: "Du hast noch Zeichen übrig. Alle müssen liegen." }),
      ...(z.length > 5 ? { schmal: anordnung(baue(z.length > 7 ? 5 : Math.ceil(z.length / 2))) } : {}),
    }),
    regeln: [{ r: "treffe", wert, ziel, zuviel: "Bei dir kommt {ist} heraus. Das sind {d} zu viel.", zuwenig: "Bei dir kommt {ist} heraus. Das sind {d} zu wenig.", unterNull: "Bei dir geht es am Ende unter 0." }],
  };
}
/** Musterlösung aus der Schreibweise „123+4-5“ */
export function zeichenLegung(brett: KartenBrett, rechnung: string): StandVon<KartenBrett> {
  const teile = rechnung.replaceAll("-", "−").match(/\d|[^\d\s]/g) ?? [], werte: (string | null)[] = [];
  teile.forEach((t, i) => { if (/\d/.test(t) && i > 0) werte.push(/\d/.test(teile[i - 1]) ? null : teile[i - 1]); });
  return legung(brett, werte);
}

// ---------------------------------------------------------------------------
// Acht Ecken: Würfelnetz

/** ziel: "gleich" = alle Ecken gleich, { hoechstens } = keine Ecke darüber, { ab } = acht Summen ohne Lücke ab dieser Zahl */
export function eckenBrett({ netz, zahlen, fest, ziel }: { netz: Zelle[]; zahlen: number[]; /** Kästchen und Zahl mit Schloss */ fest?: { platz: number; zahl: number }; ziel: "gleich" | { hoechstens: number } | { ab: number } }): Kartenrahmen {
  const x0 = Math.min(...netz.map((z) => z[0])), y0 = Math.min(...netz.map((z) => z[1]));
  let felder = netz.map(([x, y]): Zelle => [x - x0, y - y0]);
  // hohe Netze legen (Vierteldrehung): so passt der Würfel daneben
  if (Math.max(...felder.map((f) => f[1])) > Math.max(...felder.map((f) => f[0]))) { const hoch = Math.max(...felder.map((f) => f[1])); felder = felder.map(([x, y]): Zelle => [hoch - y, x]); }
  const breite = Math.max(...felder.map((f) => f[0])) + 1, hoehe = Math.max(...felder.map((f) => f[1])) + 1;
  const vorrat = karten(...zahlen), seiten = felder.map((_, i) => i), daten = { netz: felder, seiten }, festKarte = fest ? nummerVon(vorrat, fest.zahl) : -1;
  const plaetze = (dy: number): Teil[] => felder.map(([x, y], i) => ({ k: "platz", x, y: y + dy, name: `Fläche ${i + 1}`, ...(fest?.platz === i ? { fest: festKarte } : {}) }));
  const oben = Math.max(hoehe, 3);
  const eng = Math.max(breite + 2.3, 7.6);
  return {
    brett: kartenBrett([
      ...plaetze((oben - hoehe) / 2),
      { k: "bild", x: breite + 0.4, y: 0.1, b: 4.4, h: oben - 0.2, bild: { art: "faltwuerfel", ...daten } },
      { k: "bild", x: 0, y: oben + 0.2, b: breite + 4.8, h: 1.5, bild: { art: "ecken", ...daten } },
    ], vorrat, {
      fehlt: "Es fehlen noch Karten.",
      schmal: anordnung([
        ...plaetze((3.6 - hoehe) / 2),
        { k: "bild", x: eng - 2.1, y: 0, b: 2.1, h: 3.6, bild: { art: "faltwuerfel", ...daten } },
        { k: "bild", x: 0, y: 3.65, b: eng, h: 1.5, bild: { art: "ecken", ...daten } },
      ]),
    }),
    regeln: [ziel === "gleich" ? { r: "eckenGleich", ...daten } : "hoechstens" in ziel ? { r: "eckenHoechstens", ...daten, ziel: ziel.hoechstens } : { r: "eckenReihe", ...daten, ab: ziel.ab }],
    regelzeile: "An jeder Ecke des Würfels treffen sich drei Flächen. Ihre drei Zahlen zusammen sind die Eckensumme.",
  };
}

// ---------------------------------------------------------------------------
// Die Abreißzahl

export function abreissBrett({ ziffern, plaetze }: { ziffern: number[]; plaetze: number }): Kartenrahmen {
  const nummern = Array.from({ length: plaetze }, (_, i) => i), breite = plaetze * 1.06;
  const oben: Teil[] = nummern.flatMap((i): Teil[] => [{ k: "platz", x: i * 1.06, y: 0, name: `${i + 1}` }, { k: "text", x: i * 1.06, y: 1.0, h: 0.4, text: `${i + 1}.`, klein: true, leise: true }]);
  return {
    brett: kartenBrett([...oben, { k: "bild", x: 0, y: 1.5, b: breite + 2.9, h: (plaetze - 1) * 0.66, bild: { art: "streifen", plaetze: nummern } }], karten(...ziffern), {
      schmal: anordnung([...oben, { k: "bild", x: 0, y: 1.5, b: Math.max(breite, plaetze * 0.62 + 3), h: (plaetze - 1) * 0.6, bild: { art: "streifen", plaetze: nummern, schritt: 0.62 } }]),
    }),
    regeln: [{ r: "anfangTeilbar", plaetze: nummern }],
    regelzeile: "Bei 5 2 8 ist 52 durch 2 teilbar und 528 durch 3.",
  };
}

// ---------------------------------------------------------------------------
// Wer bin ich? Aussagen über die Zahlen 1 bis 100

const B = 2.5, H = 0.94;
const feld = (x: number, y: number, seite: number, plaetze: number[], ziel?: number): Teil[] => [
  { k: "bild", x, y, b: seite, h: seite, bild: { art: "hunderterfeld", plaetze, ...(ziel === undefined ? {} : { ziel }) } },
];
const uebrig = (x: number, y: number, b: number, plaetze: number[]): Teil => ({ k: "wert", x, y, b, h: 0.55, wert: { m: "uebrigText", plaetze }, klein: true, name: "Übrig" });

/** Zwei (oder mehr) Karten legen, bis genau eine Zahl übrig bleibt. Karten als Wortlaut: „durch 9 teilbar“, „größer als 50“ … */
export function siebBrett({ aussagen, plaetze = 2 }: { aussagen: string[]; plaetze?: number }): Kartenrahmen {
  const nummern = Array.from({ length: plaetze }, (_, i) => i);
  const platz = (i: number, x: number, y: number): Teil => ({ k: "platz", x, y, b: B, h: H, name: `${i + 1}` });
  return {
    brett: kartenBrett([...nummern.map((i) => platz(i, 0, 1.2 + i * 1.3)), ...feld(B + 0.5, 0, 5, nummern), uebrig(B + 0.5, 5.02, 5, nummern)], aussagen.map(aussage), {
      karteB: B, karteH: H, fehlt: "Es sind noch Plätze frei.",
      schmal: anordnung([...nummern.map((i) => platz(i, (3 * (B + 0.12) - plaetze * (B + 0.2)) / 2 + i * (B + 0.2) + 0.1, 0)), ...feld(1.43, 1.05, 5, nummern), uebrig(1.43, 6.07, 5, nummern)], { karteB: B, karteH: H }),
    }),
    regeln: [{ r: "eineZahl", plaetze: nummern }],
  };
}

/** Alle Karten liegen schon. Antippen nimmt eine weg, noch einmal legt sie zurück. Am Ende sollen anzahl Karten liegen und nur die Zahl ziel übrig sein. */
export function wegnehmBrett({ aussagen, ziel, anzahl = 3 }: { aussagen: string[]; ziel: number; anzahl?: number }): Kartenrahmen {
  const nummern = aussagen.map((_, i) => i), n = aussagen.length;
  const platz = (i: number, x: number, y: number): Teil => ({ k: "platz", x, y, b: B, h: H, name: `${i + 1}` });
  const seite = n * 1.03 - 0.6;
  return {
    brett: kartenBrett([...nummern.map((i) => platz(i, 0, i * 1.03)), ...feld(B + 0.5, 0, seite, nummern, ziel), uebrig(B + 0.5, seite + 0.02, seite, nummern)], aussagen.map(aussage), {
      karteB: B, karteH: H, schalter: true, fertig: "frei", start: nummern,
      schmal: anordnung([...nummern.map((i) => platz(i, (i % 3) * (B + 0.12) + (i >= Math.floor(n / 3) * 3 ? ((3 - (n % 3 || 3)) * (B + 0.12)) / 2 : 0), Math.floor(i / 3) * 1.03)), ...feld(1.43, Math.ceil(n / 3) * 1.03 + 0.1, 5, nummern, ziel), uebrig(1.43, Math.ceil(n / 3) * 1.03 + 5.12, 5, nummern)], { karteB: B, karteH: H }),
    }),
    regeln: [{ r: "nurDieseZahl", plaetze: nummern, anzahl, ziel }],
    anzeige: [{ name: "Karten liegen", wert: { m: "karten" }, ziel: anzahl }],
  };
}

/** Alle Karten in eine Reihenfolge legen; unter jeder steht, wie viele Zahlen sie noch wegnimmt */
export function reihenfolgeBrett({ aussagen }: { aussagen: string[] }): Kartenrahmen {
  const nummern = aussagen.map((_, i) => i), n = aussagen.length;
  const stelle = (i: number, x: number, y: number, daneben: boolean): Teil[] => [
    { k: "platz", x, y, b: B, h: H, name: `${i + 1}` },
    { k: "wert", x: daneben ? x + B + 0.12 : x, y: daneben ? y : y + H, b: daneben ? 2.3 : B, h: daneben ? H : 0.42, wert: { m: "nimmtWeg", plaetze: nummern, stelle: i }, klein: true, ...(daneben ? { links: true as const } : {}), name: `Karte ${i + 1}` },
  ];
  return {
    brett: kartenBrett([
      ...nummern.flatMap((i): Teil[] => [{ k: "text", x: 0, y: i * 1.03, b: 0.4, h: H, text: `${i + 1}.`, klein: true, leise: true }, ...stelle(i, 0.45, i * 1.03, true)]),
      ...feld(B + 3, 0, n * 1.03 - 0.6, nummern), uebrig(B + 3, n * 1.03 - 0.58, n * 1.03 - 0.6, nummern),
    ], aussagen.map(aussage), {
      karteB: B, karteH: H, fehlt: "Es sind noch Plätze frei.",
      schmal: anordnung([
        ...nummern.flatMap((i) => stelle(i, (i % 3) * (B + 0.12), Math.floor(i / 3) * 1.42, false)),
        ...feld(1.68, Math.ceil(n / 3) * 1.42 + 0.05, 4.5, nummern), uebrig(1.43, Math.ceil(n / 3) * 1.42 + 4.55, 5, nummern),
      ], { karteB: B, karteH: H }),
    }),
    regeln: [{ r: "jedeNimmtWeg", plaetze: nummern }],
  };
}

// ---------------------------------------------------------------------------
// Der Frosch

/** steine = drei Zahlen: "_,_" oder "_,__" mit Plätzen, "4,9" fest. Lösung: legung(brett, ziffern der Plätze der Reihe nach) */
export function froschBrett({ ziffern, steine, bis = 10 }: { ziffern: number[]; steine: [string, string, string]; bis?: number }): Kartenrahmen {
  const teile: Teil[] = [], zahlen: Folge[] = [];
  const breiten = steine.map((s) => zahlPlaetze(s).breite), ganz = Math.max(7.4, breiten.reduce((a, b) => a + b, 0) + 0.8), abstand = (ganz - breiten.reduce((a, b) => a + b, 0)) / 3;
  let x = abstand / 2, ab = 0;
  steine.forEach((form, i) => {
    const name = ["linker Stein", "mittlerer Stein", "rechter Stein"][i];
    teile.push({ k: "flaeche", x: x - 0.12, y: 0, b: breiten[i] + 0.24, h: 1.24, stil: "platte" });
    const z = zahlPlaetze(form, { x, y: 0.12, ab, name });
    teile.push(...z.teile);
    zahlen.push(z.folge);
    ab += z.plaetze;
    x += breiten[i] + abstand;
  });
  teile.push({ k: "bild", x: 0, y: 1.42, b: ganz, h: 2.7, bild: { art: "froschteich", zahlen, bis } });
  return {
    brett: kartenBrett(teile, karten(...ziffern), { fehlt: "Es sind noch Plätze frei." }),
    regeln: [{ r: "gleicheSpruenge", zahlen }],
    regelzeile: "Der Frosch springt vom linken über den mittleren zum rechten Stein.",
  };
}
/** Musterlösung aus drei Zahlen: froschLegung(brett, steine, ["3,1", "4,9", "6,7"]) */
export const froschLegung = (brett: KartenBrett, steine: readonly string[], zahlen: readonly string[]): StandVon<KartenBrett> => legung(brett, zahlen.flatMap((z, i) => (steine[i].includes("_") ? [...z.replace(",", "")] : [])));

// ---------------------------------------------------------------------------
// Überall gleich viel: Kreuz, Ring und volles Quadrat

/**
 * Drei mal drei Felder. kreuz = Ecken zugemauert, ring = Mitte zugemauert, voll = alle. Plätze zählen zeilenweise. beste = größte mögliche Summe:
 * Gleich, aber kleiner heißt dann „Es geht noch mehr“. Beim vollen Quadrat erscheinen die Diagonalen nach dem Lösen.
 */
export function gleichBrett({ zahlen, form, beste }: { zahlen: string[]; form: "kreuz" | "ring" | "voll"; beste?: number }): Kartenrahmen & { diagonalen: Messung[] } {
  const zu = (x: number, y: number) => (form === "kreuz" ? x !== 1 && y !== 1 : form === "ring" ? x === 1 && y === 1 : false);
  const teile: Teil[] = [], nr = new Map<string, number>(), s = 1.06, x0 = 1.24, y0 = form === "voll" ? 0 : 0.8;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
    if (zu(x, y)) { teile.push({ k: "flaeche", x: x0 + x * s, y: y0 + y * s, b: 1, h: 1, stil: "mauerwerk" }); continue; }
    teile.push({ k: "platz", x: x0 + x * s, y: y0 + y * s, nimmt: "zahl", name: `Zeile ${y + 1}, Spalte ${x + 1}` });
    nr.set(`${x},${y}`, nr.size);
  }
  const reihe = (felder: Zelle[]) => felder.map(([x, y]) => nr.get(`${x},${y}`)!);
  const zeile = (y: number) => reihe([[0, y], [1, y], [2, y]]), spalte = (x: number) => reihe([[x, 0], [x, 1], [x, 2]]);
  const wert = (plaetze: number[], x: number, y: number, name: string, erst?: "geloest"): Teil => ({ k: "wert", x, y, b: 1, h: 0.72, wert: { m: "summe", plaetze }, form: "summe", gruppe: "summen", name, ...(erst ? { erst } : {}) });
  const rechts = x0 + 3 * s + 0.04, unten = y0 + 3 * s + 0.04, mitteX = x0 + s, mitteY = y0 + s + 0.14;
  const reihen: { name: string; plaetze: number[]; art?: string }[] = [], diagonalen: Messung[] = [];
  if (form === "kreuz") {
    reihen.push({ name: "Waagerecht", plaetze: zeile(1) }, { name: "Senkrecht", plaetze: spalte(1) });
    teile.push(wert(zeile(1), rechts, mitteY, "Summe waagerecht"), wert(spalte(1), mitteX, unten, "Summe senkrecht"));
  } else if (form === "ring") {
    reihen.push({ name: "oben", plaetze: zeile(0) }, { name: "rechts", plaetze: spalte(2) }, { name: "unten", plaetze: zeile(2) }, { name: "links", plaetze: spalte(0) });
    teile.push(wert(zeile(0), mitteX, y0 - 0.78, "Summe oben"), wert(spalte(2), rechts, mitteY, "Summe rechts"), wert(zeile(2), mitteX, unten, "Summe unten"), wert(spalte(0), x0 - 1.1, mitteY, "Summe links"));
  } else {
    const schraeg = [reihe([[0, 0], [1, 1], [2, 2]]), reihe([[2, 0], [1, 1], [0, 2]])];
    for (let i = 0; i < 3; i++) {
      reihen.push({ name: `Zeile ${i + 1}`, plaetze: zeile(i), art: "Zeilen" });
      teile.push(wert(zeile(i), rechts, y0 + i * s + 0.14, `Summe Zeile ${i + 1}`), wert(spalte(i), x0 + i * s, unten, `Summe Spalte ${i + 1}`));
    }
    for (let i = 0; i < 3; i++) reihen.push({ name: `Spalte ${i + 1}`, plaetze: spalte(i), art: "Spalten" });
    teile.push(wert(schraeg[0], rechts, unten, "Summe schräg nach rechts unten", "geloest"), wert(schraeg[1], x0 - 1.1, unten, "Summe schräg nach links unten", "geloest"));
    diagonalen.push(...schraeg.map((plaetze) => ({ m: "summe", plaetze })));
  }
  return {
    diagonalen,
    brett: kartenBrett(teile, zahlen.map((text) => ({ text })), { fehlt: "Es sind noch Plätze frei.", breite: rechts + 1.24 }),
    regeln: [
      { r: "reihenGleich", reihen, was: form === "ring" ? "Seiten" : "Reihen" },
      ...(beste === undefined ? [] : [{ r: "bestes", wert: { m: "summe", plaetze: reihen[0].plaetze }, ziel: beste, richtung: "gross", satz: "Beide Reihen ergeben {ist}. Es geht noch mehr." }]),
    ],
  };
}

// ---------------------------------------------------------------------------
// Die Pflaumendiebe

/**
 * Korb mit Pflaumen, dann ein Platz je Dieb. diebe wie in der Liste: [["b", 2], ["s", 9]] (b = Bruchteil, s = Stück). rest = so viele sollen
 * übrig bleiben; ohne rest gilt beste = größter möglicher Rest, weniger heißt „Es geht noch mehr“.
 */
export function diebeBrett({ start, diebe, plaetze = diebe.length, rest, beste }: { start: number; diebe: [("b" | "s"), number][]; plaetze?: number; rest?: number; beste?: number }): Kartenrahmen {
  const nummern = Array.from({ length: plaetze }, (_, i) => i), S = 1.95;
  const korb = (nach: number, x: number, y: number, h: number): Teil => ({ k: "bild", x, y, b: S - 0.12, h, bild: { art: "korb", start, plaetze: nummern, nach } });
  const legeAus = (jeReihe: number, karteH: number, korbH: number): Teil[] => {
    const teile: Teil[] = [], ort = (n: number): [number, number] => [(n % jeReihe) * S, Math.floor(n / jeReihe) * (karteH + korbH + 0.24)];
    const [, letzte] = ort(plaetze);
    teile.push({ k: "text", x: 0, y: 0, b: S - 0.12, h: karteH, text: "Am Abend", klein: true, leise: true }, korb(0, 0, karteH + 0.06, korbH));
    for (const i of nummern) {
      const [x, y] = ort(i + 1);
      teile.push({ k: "platz", x, y, b: S - 0.12, h: karteH, name: `${i + 1}. Dieb` }, korb(i + 1, x, y + karteH + 0.06, korbH));
    }
    teile.push({ k: "wert", x: 0, y: letzte + karteH + korbH + 0.14, b: Math.min(jeReihe, plaetze + 1) * S - 0.12, h: 0.5, wert: { m: "korbGrund", start, plaetze: nummern }, klein: true, name: "Hinweis" });
    return teile;
  };
  const wert = { m: "korb", start, plaetze: nummern };
  return {
    brett: kartenBrett(legeAus(plaetze + 1, 1.7, 1.86), diebe.map(([art, n]) => dieb(art, n)), {
      karteB: S - 0.12, karteH: 1.7, fehlt: "Es sind noch Plätze frei.", schmal: anordnung(legeAus(3, 1.3, 1.5), { karteB: S - 0.12, karteH: 1.3 }),
    }),
    regeln: [
      { r: "korbKette", start, plaetze: nummern, ...(rest === undefined ? {} : { rest }) },
      ...(beste === undefined ? [] : [{ r: "bestes", wert, ziel: beste, richtung: "gross", satz: "Es bleiben {ist} Pflaumen. Es geht noch mehr." }]),
    ],
    anzeige: [rest === undefined ? { name: "Rest am Morgen", wert, bisher: "gross" } : { name: "Rest am Morgen", wert, ziel: rest }],
    regelzeile: "Jeder nimmt von dem, was gerade noch im Korb liegt. Keine Pflaume wird zerschnitten.",
  };
}
/** Musterlösung aus der Liste: diebeLegung(brett, [["s", 9], ["b", 3]]) */
export const diebeLegung = (brett: KartenBrett, reihe: readonly [("b" | "s"), number][]): StandVon<KartenBrett> => legung(brett, reihe.map(([art, n]) => dieb(art, n).text));

