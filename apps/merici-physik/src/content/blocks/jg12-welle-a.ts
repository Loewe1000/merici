// Generatoren Jahrgang 12, Wellen, Paket A: Entstehung (5.1), harmonische Wellen (5.2), Überlagerung (5.3). Block-ids wie im Katalog.
// Phasenlage: Ein Zeiger dreht sich gegen den Uhrzeigersinn, weiter von der Quelle entfernte Stellen hinken hinterher.
import type { BlockDef, Content, CurveGap, Inline, PfeilAnzeige, PfeilFehler, PfeilZiel, Rng, Step, ZeigerGap } from "../types";
import { TOL_ZEIGER, vektorMath, vergleichePfeil } from "../physik/pfeile";
import { zeigerVektor } from "../physik/zeigercheck";
import { intro, ordnen, selectGap, step, tabelle, wahl, zahlGap, zahlText, zg, type Falsch } from "../physik/formatkit";
import { between, block, formelSchritt, frageSchritt, inSI, mehrfach, pick, pickN, rechnen, rund, shuffled, umrechnen, type Gen, type Rel } from "./jg12-kit";

const de = (n: number) => zahlText(n);
const mod = (n: number, m: number) => ((n % m) + m) % m;
const zahlSchritt = (instruction: string, parts: Inline[], hint: string, erklaerung: string): Step => step(instruction, [{ t: "text", parts }], hint, erklaerung);
type Fehl = [wert: number, message: string];
/** typische Fehlwerte: nie in der Nähe der Lösung und nicht doppelt */
const fehlwerte = (answer: number, rel: number, liste: Fehl[]) => {
  const spiel = Math.max(Math.abs(answer) * rel * 3, 1e-9);
  return liste.map(([v, message]) => ({ value: rund(v, 6), message }))
    .filter((f, i, alle) => Number.isFinite(f.value) && f.value !== 0 && Math.abs(f.value - answer) > spiel && alle.findIndex((g) => Math.abs(g.value - f.value) <= spiel) === i);
};
/** wie fehlwerte, für Zahlenfelder: auf zwei Nachkommastellen (eintippbar), mit Komma-Taste, wenn nötig */
const zahlFehler = (answer: number, rel: number, liste: Fehl[]) => {
  const mistakes = fehlwerte(answer, rel, liste.map(([v, m]): Fehl => [Math.round(v * 100) / 100, m]));
  return mistakes.length ? { mistakes, ...(mistakes.some((f) => !Number.isInteger(f.value)) || !Number.isInteger(answer) ? { decimal: true } : {}) } : {};
};
const groesseKnoten = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02, fehler: Fehl[] = []): Content => {
  const liste = fehlwerte(answer, relTolerance, fehler);
  return { t: "groesse", draw: { gap: "groesse", answer: rund(answer, 6), unit, unitMode: "any", relTolerance, label, units, ...(liste.length ? { fehler: liste } : {}) } };
};
const groesseSchritt = (instruction: string, answer: number, unit: string, label: string, units: string[], hint: string, erklaerung: string, relTolerance = 0.02, fehler: Fehl[] = []): Step =>
  step(instruction, [groesseKnoten(answer, unit, label, units, relTolerance, fehler)], hint, erklaerung);

/** Sinusgraph A · sin(2π (x − d) / P) in der Schreibweise der Koordinatensysteme */
const sinusFn = (a: number, periode: number, d = 0) => `${a}*sin(2*pi*(x-${rund(d, 6)})/${periode})`;
const sinusKurve = (a: number, periode: number, d: number, label: string): CurveGap =>
  ({ gap: "curve", kind: "sin", label, answer: { a, b: (2 * Math.PI) / periode, d: rund(mod(d, periode), 8), e: 0 }, tolerance: 0.4 });

/** Eigene Rückmeldung für verdrehte Zeiger (Richtungen in 15°-Schritten neben der Lösung; um 90° und 180° greifen die eigenen Meldungen der Prüfung). */
const drehFehler = (ziele: PfeilZiel[]): PfeilFehler[] => ziele.flatMap((z, i) => {
  const laenge = Math.hypot(z.dx, z.dy);
  const soll = (Math.atan2(z.dy, z.dx) * 180) / Math.PI;
  const stufen = [15, 30, 45, 60, 120, 135, 150];
  return stufen.flatMap((w) => [w, -w]).map((w) => {
    const [dx, dy] = zeigerVektor(laenge, soll + w);
    return { pfeil: i, dx, dy, tag: "drehen", message: `Die Phase von ${vektorMath(z.name)} stimmt noch nicht. Drehe den Zeiger ein Stück ${w > 0 ? "im" : "gegen den"} Uhrzeigersinn.` };
  });
});
/** Zeigerszene mit Lücke */
const zeigerKnoten = (radius: number, ziele: PfeilZiel[], pfeile: PfeilAnzeige[] = []): Content => {
  const draw: ZeigerGap = { gap: "zeiger", ziele, fehler: drehFehler(ziele) };
  return { t: "zeiger", szene: { radius, ...(pfeile.length ? { pfeile } : {}) }, draw };
};
const zeigerBild = (radius: number, pfeile: PfeilAnzeige[]): Content => ({ t: "zeiger", szene: { radius, pfeile } });
/** Zeiger vom Mittelpunkt, der auf dem Kreis gedreht wird */
const dreher = (name: string, laenge: number, phase: number): PfeilZiel => {
  const [dx, dy] = zeigerVektor(laenge, phase);
  return { name, von: [0, 0], dx, dy, fest: true, kreis: true };
};
const pfeil = (name: string, von: [number, number], laenge: number, phase: number, farbe: 1 | 2 | 3 = 1): PfeilAnzeige => {
  const [dx, dy] = zeigerVektor(laenge, phase);
  return { name, von, dx, dy, farbe };
};
const PHASE_SATZ = "Phase 0° zeigt nach rechts, gezählt wird gegen den Uhrzeigersinn.";

// ===========================================================================
// 5.1 Entstehung von Wellen

// ---- welle-arten
const QUER = "Transversalwelle";
const LAENGS = "Longitudinalwelle";
const BEISPIELE = [
  { t: "Welle auf einem Seil, das auf und ab bewegt wird", quer: true, g: "Das Seil bewegt sich auf und ab, die Welle läuft am Seil entlang. Wie stehen die Richtungen zueinander?" },
  { t: "La-Ola-Welle im Stadion", quer: true, g: "Die Menschen stehen auf und setzen sich, die Welle läuft um das Stadion. Wie stehen die Richtungen zueinander?" },
  { t: "Lichtwelle", quer: true, g: "Licht lässt sich mit Filtern polarisieren. Welche Wellenart erlaubt das?" },
  { t: "Radiowelle", quer: true, g: "Radiowellen gehören wie Licht zu den elektromagnetischen Wellen. Wie schwingen die Felder?" },
  { t: "gezupfte Saite einer Gitarre", quer: true, g: "Die Saite bewegt sich seitlich, die Störung läuft längs der Saite. Wie stehen die Richtungen zueinander?" },
  { t: "Schraubenfeder, seitlich angestoßen", quer: true, g: "Die Windungen werden zur Seite bewegt. Läuft die Welle in dieselbe Richtung?" },
  { t: "Schallwelle in der Luft", quer: false, g: "Luftteilchen bilden Verdichtungen und Verdünnungen. In welcher Richtung bewegen sie sich?" },
  { t: "Ultraschall im Wasser", quer: false, g: "Ultraschall ist Schall. Wie bewegen sich die Wasserteilchen beim Schall?" },
  { t: "Schraubenfeder, in Längsrichtung angestoßen", quer: false, g: "Die Windungen rücken enger zusammen und wieder auseinander. In welcher Richtung bewegen sie sich?" },
  { t: "Stoß durch eine Reihe stehender Güterwagen", quer: false, g: "Jeder Wagen stößt den nächsten an. In welche Richtung bewegt er sich dabei?" },
  { t: "Druckwelle in einem Gasrohr", quer: false, g: "Das Gas wird abwechselnd zusammengedrückt und entspannt. Entlang welcher Richtung?" },
];

const arten1: Gen = (rng) => {
  const quer = pickN(rng, BEISPIELE.filter((b) => b.quer), between(rng, 1, 3));
  const laengs = pickN(rng, BEISPIELE.filter((b) => !b.quer), 4 - quer.length);
  const wahlen = shuffled(rng, [...quer, ...laengs]);
  const zeilen: Inline[][][] = wahlen.map((b) => [[b.t], [selectGap(rng, b.quer ? QUER : LAENGS, [{ text: b.quer ? LAENGS : QUER, grund: b.g }])]]);
  const zweite = rng() < 0.5
    ? frageSchritt(rng, {
      f: "Eine Welle läuft durch einen Träger. Was wird dabei von der Quelle weg transportiert?", r: "Die Störung und mit ihr Energie.",
      w: [
        { text: "Die Teilchen des Trägers, wenn auch sehr langsam.", grund: "Ein Korken auf dem Wasser bleibt ungefähr an seiner Stelle. Was wandert dann wirklich?" },
        { text: "Der ganze Träger als zusammenhängendes Stück.", grund: "Ein Seil bleibt in deiner Hand. Was kommt trotzdem am anderen Ende an?" },
        { text: "Gar nichts, die Bewegung sieht nur so aus.", grund: "Am anderen Ende beginnt ein Teilchen zu schwingen. Was braucht es dafür?" },
      ],
      h: "Denke an das Teilchen am fernen Ende: Was kommt dort an, obwohl kein Teilchen von der Quelle hinwandert?", e: "Die Teilchen schwingen nur um ihre Ruhelage. Weitergegeben wird die Störung und mit ihr Energie.",
    })
    : frageSchritt(rng, {
      f: "Eine Welle ist vorbeigelaufen. Wo ist ein Teilchen des Trägers danach?",
      r: "Ungefähr dort, wo es vorher war.",
      w: [
        { text: "Am fernen Ende, bis dorthin ist es mitgelaufen.", grund: "Bleibt das Seil ganz und am selben Platz? Was ist mitgelaufen?" },
        { text: "Ein Stück weiter in Laufrichtung.", grund: "Stell dir eine La-Ola im Stadion vor: Sitzt jemand danach woanders?" },
        { text: "Ein Stück näher an der Quelle.", grund: "Gibt es etwas, das die Teilchen dauerhaft zurückzieht oder verschiebt?" },
      ],
      h: "Denke an die Menschen bei einer La-Ola im Stadion.", e: "Das Teilchen schwingt um seine Ruhelage und bleibt an seinem Platz. Weiter läuft nur die Störung.",
    });
  return {
    intro: intro("Ordne jedem Beispiel die Wellenart zu."),
    steps: [
      step("Wie schwingt das Medium (oder das Feld) zur Ausbreitungsrichtung?", [tabelle(["Beispiel", "Wellenart"], zeilen)],
        "Was schwingt hier, und in welche Richtung im Vergleich zur Laufrichtung?",
        wahlen.map((b) => `${b.t}: ${b.quer ? QUER : LAENGS}`).join("\n")),
      zweite,
    ],
  };
};

/** Punktreihe einer Längswelle: Ruhelage x0 = 0 … 20 im Abstand 0,5, verschoben um s · sin(2π x0 / λ + phase) */
const laengsBild = (lambda: number, phase: number, marken: { x: number; name: string }[]): Content => {
  const s = lambda * 0.1;
  const dots: [number, number][] = Array.from({ length: 41 }, (_, i) => {
    const x0 = i * 0.5;
    return [rund(x0 + s * Math.sin((2 * Math.PI * x0) / lambda + phase), 6), 3.2];
  });
  return { t: "coord", xMin: -1, xMax: 21, yMin: 0, yMax: 4, xStep: 1, xLabelEvery: 2, xLabel: "x in cm", grid: false, yAxis: false, yNumbers: false, dots, points: marken.map((m) => ({ at: [m.x, 2] as [number, number], label: m.name, place: "s" as const })) };
};

/** Vier Marken in der Längswelle (Verdichtung, Verdünnung, zwei Stellen mit Ruhedichte): Perioden gewürfelt und mit Mindestabstand,
 *  damit aus der Lage der Marken allein nichts folgt. xv0 = erste Verdichtung. Die Ruhedichte liegt bei xv ± λ/4, also gleich weit von
 *  Verdichtung und Verdünnung; je eine Marke von jeder Seite, damit die beiden Paare im Bild gleich aussehen. */
const laengsStellen = (rng: Rng, lambda: number, xv0: number): { x: number; was: "v" | "d" | "n" }[] => {
  const an = (versatz: number) => [-1, 0, 1, 2, 3].map((k) => rund(xv0 + (k + versatz) * lambda, 6)).filter((x) => x >= 1 && x <= 19);
  const v = an(0), d = an(0.5), n1 = an(0.25), n2 = an(-0.25);
  for (;;) {
    const wahl4 = [{ x: pick(rng, v), was: "v" as const }, { x: pick(rng, d), was: "d" as const }, { x: pick(rng, n1), was: "n" as const }, { x: pick(rng, n2), was: "n" as const }]
      .sort((p, q) => p.x - q.x);
    if (wahl4.every((m, i) => i === 0 || m.x - wahl4[i - 1]!.x >= 1.1)) return wahl4;
  }
};

const arten2: Gen = (rng) => {
  const a = pick(rng, [2, 3, 4]);
  const lambda = pick(rng, [8, 12]);
  const rechts = rng() < 0.5;
  // Teilchen P an einer Stelle mit klarer Steigung oder am Umkehrpunkt
  const art = pick(rng, ["steigt", "steigt", "faellt", "faellt", "umkehr"]);
  const phasen = art === "steigt" ? [0, 7 / 8, 1 / 8] : art === "faellt" ? [1 / 2, 3 / 8, 5 / 8] : [1 / 4, 3 / 4];
  const teil = pick(rng, phasen);
  const xp = rund(lambda * (1 + teil), 6);
  const yp = Math.round(a * Math.sin(2 * Math.PI * teil) * 1000) / 1000;
  const steigung = Math.cos(2 * Math.PI * teil);
  const bewegung = art === "umkehr" ? "gar nicht, P ist gerade im Umkehrpunkt"
    : (steigung > 0) === rechts ? "nach unten" : "nach oben";
  const alle = ["nach oben", "nach unten", "nach rechts", "gar nicht, P ist gerade im Umkehrpunkt"];
  const grund = (w: string) => w === "nach rechts"
    ? "Teilchen wandern nicht mit der Welle. In welcher Richtung schwingt ein Seilstück?"
    : w === "gar nicht, P ist gerade im Umkehrpunkt"
      ? "Ruhig steht ein Teilchen nur in einem Berg oder Tal. Wo liegt P im Bild?"
      : art === "umkehr" ? "P sitzt in einem Berg oder Tal. Wie schnell ist ein Teilchen im Umkehrpunkt?"
        : "Verschiebe die Kurve in Gedanken ein kleines Stück in Laufrichtung. Wo liegt die Kurve dann an der Stelle von P?";
  const bild: Content = {
    t: "coord", xMin: 0, xMax: 2 * lambda, yMin: -5, yMax: 5, xStep: lambda / 8, xLabelEvery: lambda / 2, xLabel: "x in cm", yLabel: "s in cm",
    graphs: [{ fn: sinusFn(a, lambda), color: "g1" }],
    points: [{ at: [xp, yp], label: "P", place: art === "umkehr" && yp < 0 ? "s" : "n" }],
    lines: [{ points: rechts ? [[lambda * 0.6, 4.4], [lambda * 1.2, 4.4]] : [[lambda * 1.2, 4.4], [lambda * 0.6, 4.4]], arrow: true, color: "g2" }],
  };
  // zweiter Schritt: Längswelle
  const lam2 = 8;
  const phase = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7]) * (Math.PI / 4);
  const stellen = laengsStellen(rng, lam2, mod((Math.PI - phase) / (2 * Math.PI), 1) * lam2);
  const namen = ["A", "B", "C", "D"];
  const marken = stellen.map((s, i) => ({ x: s.x, name: namen[i]! }));
  const gesucht = rng() < 0.5 ? "v" : "d";
  const iRichtig = stellen.findIndex((s) => s.was === gesucht);
  const wort = gesucht === "v" ? "Verdichtung" : "Verdünnung";
  const falschGrund = (was: string) => was === "n"
    ? "Dort sind die Abstände der Punkte ungefähr wie in Ruhe. Wo rücken die Punkte am weitesten zusammen oder auseinander?"
    : gesucht === "v" ? "Dort liegen die Punkte weit auseinander. Wie sieht eine Verdichtung aus?" : "Dort drängen sich die Punkte zusammen. Wie sieht eine Verdünnung aus?";
  return {
    intro: intro("Zwei Bilder zeigen Teilchen in einer Welle."),
    steps: [
      step(`Das Bild zeigt eine Seilwelle, die nach ${rechts ? "rechts" : "links"} läuft. Wohin bewegt sich das Teilchen P im nächsten Moment?`,
        [bild, wahl(rng, bewegung, alle.filter((w) => w !== bewegung).map((w) => ({ text: w, grund: grund(w) })))],
        "Wie sieht die Kurve einen kurzen Augenblick später an der Stelle von P aus?",
        art === "umkehr" ? "P liegt in einem Berg oder Tal. Dort kehrt das Teilchen um und ist für einen Augenblick in Ruhe."
          : `Die Kurve wandert nach ${rechts ? "rechts" : "links"}. Kurz darauf liegt an der Stelle von P die Höhe, die jetzt ${rechts ? "links" : "rechts"} daneben liegt. P bewegt sich ${bewegung}.`),
      step(`Die Punkte sind Teilchen in einer Längswelle. An welcher Stelle liegt eine ${wort}?`,
        [laengsBild(lam2, phase, marken), wahl(rng, namen[iRichtig]!, stellen.flatMap((s, i) => (i === iRichtig ? [] : [{ text: namen[i]!, grund: falschGrund(s.was) }])))],
        "Vergleiche die Abstände benachbarter Punkte rechts und links der Marke.", `Bei ${namen[iRichtig]!} ${gesucht === "v" ? "drängen sich die Teilchen zusammen" : "liegen die Teilchen weit auseinander"}: Das ist eine ${wort}.`),
    ],
  };
};

const POLAR = [
  { t: "Licht", ja: true }, { t: "Mikrowellen", ja: true }, { t: "Radiowellen", ja: true }, { t: "Seilwelle", ja: true },
  { t: "Schall in Luft", ja: false }, { t: "Ultraschall in Wasser", ja: false }, { t: "Längswelle auf einer Feder", ja: false }, { t: "Druckwelle im Gasrohr", ja: false },
];

const arten3: Gen = (rng) => {
  const n = between(rng, 1, 3);
  const richtig = pickN(rng, POLAR.filter((p) => p.ja), n);
  const falsch = pickN(rng, POLAR.filter((p) => !p.ja), 4 - n);
  const quer = rng() < 0.5;
  const i0 = pick(rng, [24, 40, 60, 80, 120]);
  const werte = quer ? [i0, i0 / 2, 0] : [i0, i0, i0];
  const antwort = quer ? "Die Welle ist transversal." : "Die Welle ist longitudinal.";
  const andere: Falsch[] = [
    { text: quer ? "Die Welle ist longitudinal." : "Die Welle ist transversal.", grund: quer ? "Eine Längswelle schwingt nur in Laufrichtung. Würde dann das Drehen des zweiten Filters etwas ändern?" : "Bei einer Querwelle legt der erste Filter eine Schwingungsrichtung fest. Was müsste dann beim Drehen geschehen?" },
    { text: "Die Messung entscheidet das nicht.", grund: "Vergleiche die Werte bei 0°, 45° und 90°. Ändert sich die Anzeige beim Drehen?" },
    { text: "Die Welle hat keine Schwingungsrichtung.", grund: "Jede mechanische und elektromagnetische Welle hat eine Schwingungsrichtung. Wie steht sie zur Laufrichtung?" },
  ];
  return {
    intro: intro("Polarisation hilft, die beiden Wellenarten zu unterscheiden."),
    steps: [
      mehrfach(rng, "Welche dieser Wellen lassen sich polarisieren?",
        richtig.map((p) => p.t), falsch.map((p) => ({ text: p.t, grund: `„${p.t}“ schwingt in Laufrichtung. Gibt es da eine Querrichtung zum Auswählen?` })),
        "Ein Filter kann nur eine Schwingungsrichtung quer zur Laufrichtung auswählen.", "Polarisieren lassen sich nur Transversalwellen. Longitudinalwellen schwingen in Laufrichtung."),
      step("Zwischen Sender und Empfänger stehen zwei Filter hintereinander. Du drehst nur den zweiten Filter. Was folgt aus der Tabelle?",
        [tabelle(["Winkel zum ersten Filter", "Anzeige in µA"], [0, 45, 90].map((w, k) => [[`${w}°`], [de(werte[k]!)]])), wahl(rng, antwort, andere)],
        "Ändert sich die Anzeige beim Drehen? Was bedeutet das für die Schwingungsrichtung hinter dem ersten Filter?",
        quer ? "Die Anzeige hängt vom Winkel ab. Die Welle schwingt also quer zur Laufrichtung: Sie ist transversal." : "Die Anzeige bleibt gleich. Eine Querwelle würde beim Drehen schwächer. Die Welle ist longitudinal."),
      frageSchritt(rng, {
        f: "Warum lässt sich nur eine Transversalwelle polarisieren?",
        r: "Sie kann quer in verschiedenen Richtungen schwingen.",
        w: [
          { text: "Sie ist die schnellere der beiden Wellenarten.", grund: "Die Geschwindigkeit sagt nichts über die Richtung der Schwingung. Was wählt ein Filter aus?" },
          { text: "Ihre Teilchen wandern mit der Welle mit.", grund: "Bei keiner Welle wandern die Teilchen mit. Was wählt ein Filter aus?" },
          { text: "Sie hat eine viel kleinere Wellenlänge als Längswellen.", grund: "Auch lange Querwellen, etwa auf einem Seil, lassen sich polarisieren. Was ist anders?" },
        ],
        h: "Ein Filter lässt nur eine Richtung durch. Wie viele Richtungen gibt es quer zur Laufrichtung?",
        e: "Quer zur Laufrichtung gibt es viele Richtungen, aus denen ein Filter eine auswählen kann. Längs gibt es nur eine.",
      }),
    ],
  };
};

// ---- welle-entstehung
/** Kette aus Oszillatoren: Nummer 1 beginnt bei t = 0 nach oben, jeder folgende τ später. n Oszillatoren je Periode. */
const kettenBild = (m: number, n: number): Content => {
  const punkte = Array.from({ length: 12 }, (_, i) => {
    const y = i < m ? Math.round(3000 * Math.sin((2 * Math.PI * (m - i)) / n)) / 1000 : 0;
    return { at: [i + 1, y] as [number, number], label: String(i + 1), place: y < 0 ? "s" as const : "n" as const };
  });
  return { t: "coord", xMin: 0, xMax: 14, yMin: -5, yMax: 5, xLabel: "Nr.", yLabel: "s in cm", points: punkte, lines: [{ points: punkte.map((p) => p.at), color: "aux" }] };
};

const entstehung1: Gen = (rng) => {
  const tau = pick(rng, [20, 25, 30, 40, 50]);
  const k = between(rng, 3, 9);
  const n = pick(rng, [8, 12]);
  const m = between(rng, 5, 10);
  const j = between(rng, 2, m);
  const theta = mod((360 * (m - (j - 1))) / n, 360);
  const bewegung = theta === 90 || theta === 270 ? "gar nicht, er ruht kurz" : theta < 90 || theta > 270 ? "nach oben" : "nach unten";
  const optionen = ["nach oben", "nach unten", "nach rechts", "gar nicht, er ruht kurz"];
  return {
    intro: intro(`Gleiche Oszillatoren sind in einer Reihe gekoppelt. Oszillator 1 beginnt bei $t = 0$ nach oben zu schwingen, jeder folgende beginnt ${zg(tau, "ms")} nach seinem linken Nachbarn.`),
    steps: [
      groesseSchritt(`Nach welcher Zeit beginnt Oszillator ${k} zu schwingen?`, (k - 1) * tau, "ms", "$t =$", ["ms", "s", "Hz"],
        "Wie viele Nachbarschaften liegen zwischen Oszillator 1 und diesem Oszillator?", `Zwischen Oszillator 1 und ${k} liegen ${k - 1} Abstände.\n$t = ${k - 1}\\cdot ${tau}\\,\\mathsf{ms} = ${(k - 1) * tau}\\,\\mathsf{ms}$`, 0.02,
        [[k * tau, "Oszillator 1 startet sofort. Wie oft wird die Verzögerung wirklich weitergegeben?"], [tau, "Das ist die Verzögerung bis zum nächsten Nachbarn. Wie viele Nachbarn liegen dazwischen?"]]),
      step("Das Bild zeigt die Kette zu einem späteren Zeitpunkt. Welches ist der letzte Oszillator, der schon ausgelenkt ist?",
        [kettenBild(m, n), { t: "text", parts: ["Oszillator ", zahlGap(m, { mistakes: [{ value: m + 1, message: "Liegt dieser Oszillator schon neben der Ruhelage? Schau genau auf seine Höhe." }] })] }],
        "Die Störung läuft von links nach rechts. Ab welchem Oszillator ist rechts alles in Ruhe?", `Rechts von Oszillator ${m} liegen alle noch auf der Ruhelinie. Oszillator ${m} ist als letzter ausgelenkt.`),
      step(`Schau im selben Bild auf Oszillator ${j}. In welche Richtung bewegt er sich gerade?`,
        [kettenBild(m, n), wahl(rng, bewegung, optionen.filter((o) => o !== bewegung).map((o) => ({
          text: o,
          grund: o === "nach rechts" ? "Die Oszillatoren schwingen nur auf und ab. Was läuft nach rechts?"
            : o.startsWith("gar") ? "In Ruhe ist ein Oszillator nur an einem Umkehrpunkt. Liegt dieser ganz oben oder ganz unten?"
              : "Der linke Nachbar ist diesem Oszillator zeitlich voraus. Wo steht er gerade, höher oder tiefer?",
        })))],
        "Die Welle läuft nach rechts. Jeder Oszillator macht als nächstes, was sein linker Nachbar gerade zeigt.",
        theta === 90 || theta === 270 ? `Oszillator ${j} ist ganz oben oder unten. Er kehrt dort um und ruht für einen Augenblick.` : `Oszillator ${j} macht gleich, was sein linker Nachbar jetzt zeigt. Er bewegt sich ${bewegung}.`),
    ],
  };
};

const entstehung2: Gen = (rng) => {
  const n = pick(rng, [4, 6, 8, 12]);
  const tau = pick(rng, [20, 25, 50, 100]);
  const T = n * tau;
  const dphi = 360 / n;
  const k = pick(rng, [3, 4, 5].filter((i) => (i - 1) % n !== 0));
  const phi0 = pick(rng, [0, 30, 60, 90, 180]);
  const phik = mod(phi0 - (k - 1) * dphi, 360);
  return {
    intro: intro(`In einer Kette gekoppelter Oszillatoren hat jeder Oszillator die Periodendauer $T = ${T}\\,\\mathsf{ms}$. Jeder beginnt ${zg(tau, "ms")} nach seinem linken Nachbarn.`),
    steps: [
      zahlSchritt("Um wie viel Grad hinkt jeder Oszillator seinem linken Nachbarn hinterher?",
        ["Phasenverschiebung: ", zahlGap(dphi, { unit: "°", mistakes: [{ value: Math.round(tau / T * 100), message: "Ein ganzer Umlauf sind 360°, nicht 100. Welcher Bruchteil einer Periode ist die Verzögerung?" }] })],
        "Eine ganze Periode entspricht einem Umlauf von 360°. Welcher Bruchteil davon ist die Verzögerung?", `$\\Delta\\varphi = \\frac{${tau}\\,\\mathsf{ms}}{${T}\\,\\mathsf{ms}}\\cdot 360^\\circ = ${de(dphi)}^\\circ$`),
      step(`Oszillator 1 hat gerade die Phase ${phi0}°. Stelle den Zeiger $Z_{${k}}$ von Oszillator ${k} ein. ${PHASE_SATZ}`,
        [zeigerKnoten(3, [dreher(`Z_${k}`, 3, phik)], [pfeil("Z_1", [0, 0], 3, phi0, 3)])],
        "Ein später startender Oszillator liegt im Drehsinn zurück. Wie viele Schritte trennen ihn von Oszillator 1?",
        `Oszillator ${k} liegt ${k - 1} Schritte zurück, zusammen ${de((k - 1) * dphi)}°. Vom Zeiger 1 aus im Uhrzeigersinn ergibt sich ${phik}°.`),
    ],
  };
};

const entstehung3: Gen = (rng) => {
  const T = pick(rng, [0.8, 1.2, 1.6, 2, 2.4]);
  const k = between(rng, 1, 5);
  const tau = rund((T * k) / 8, 8);
  const dx = pick(rng, [0.3, 0.4, 0.6, 0.8, 1, 1.2]);
  const c = dx / tau, lambda = c * T;
  const a = 3;
  const graph: Content = {
    t: "coord", xMin: 0, xMax: rund(2 * T, 6), yMin: -4, yMax: 4, xStep: rund(T / 8, 6), xLabelEvery: rund(T / 4, 6), xLabel: "t in s", yLabel: "s in cm",
    graphs: [
      { fn: sinusFn(a, T), label: "P", color: "g1" },
      { fn: sinusFn(a, T, tau), label: "Q", color: "g2", domain: [tau, rund(2 * T, 6)] },
    ],
    lines: [{ points: [[0, 0], [tau, 0]], color: "g2" }],
  };
  return {
    intro: intro(`Zwei Teilchen P und Q eines Seils liegen ${zg(dx, "m")} auseinander. Die Welle erreicht zuerst P.`),
    steps: [
      step("Um welche Zeit beginnt Q später zu schwingen als P? Lies im Diagramm ab.", [graph, groesseKnoten(tau, "s", "$\\Delta t =$", ["s", "ms", "Hz"], 0.03, [[T, "Das ist eine ganze Periode. Wann beginnt die zweite Kurve?"]])],
        "Wo verlässt die zweite Kurve die Nulllinie?", `Die Kurve von Q beginnt bei $t = ${de(tau).replace(",", "{,}")}\\,\\mathsf{s}$.`),
      groesseSchritt("Mit welcher Geschwindigkeit breitet sich die Störung aus?", c, "m/s", "$c =$", ["m/s", "m", "s", "Hz"],
        "Die Störung legt den Abstand der beiden Teilchen in der abgelesenen Zeit zurück.", `$c = \\frac{\\Delta x}{\\Delta t} = \\frac{${zahlText(dx).replace(",", "{,}")}\\,\\mathsf{m}}{${zahlText(tau).replace(",", "{,}")}\\,\\mathsf{s}}$\n${zg(c, "m/s", "c")}`, 0.02,
        [[dx * tau, "Eine Geschwindigkeit ist eine Strecke je Zeit. Teilst du oder nimmst du mal?"], [tau / dx, "Was steht bei einer Geschwindigkeit oben: die Strecke oder die Zeit?"]]),
      zahlSchritt("Um wie viel Grad hinkt Q der Schwingung von P hinterher?", ["Phasenverschiebung: ", zahlGap(45 * k, { unit: "°", ...zahlFehler(45 * k, 0.02, [[360 - 45 * k, "Das ist der Rest bis zu einer vollen Periode. Um welchen Teil ist Q später?"], [k / 8 * 100, "Ein ganzer Umlauf sind 360°, nicht 100. Welcher Teil einer Periode ist vergangen?"]]) })],
        "Wie groß ist die Periodendauer im Diagramm, und welcher Bruchteil davon ist die Verzögerung?", `Die Periode ist ${zg(T, "s")}.\n$\\Delta\\varphi = \\frac{\\Delta t}{T}\\cdot 360^\\circ = ${45 * k}^\\circ$`),
      groesseSchritt("Wie lang ist die Wellenlänge?", lambda, "m", "$\\lambda =$", ["m", "cm", "s"],
        "In der Zeit einer Periode läuft die Störung genau eine Wellenlänge weit.", `$\\lambda = c\\cdot T$\n${zg(lambda, "m", "λ")}`, 0.02,
        [[dx, "Das ist der Abstand der beiden Teilchen. Wie weit läuft die Störung in einer ganzen Periode?"], [c / T, "Wie weit kommt etwas mit fester Geschwindigkeit in der Zeit $T$: mal oder geteilt?"]]),
    ],
  };
};

// ===========================================================================
// 5.2 Harmonische Wellen

const momentBild = (a: number, lambda: number, d: number): Content => ({
  t: "coord", xMin: 0, xMax: 2 * lambda, yMin: -6, yMax: 6, xStep: 1, xLabelEvery: lambda === 4 ? 1 : 2, yLabelEvery: 2, xLabel: "x in cm", yLabel: "s in cm", graphs: [{ fn: sinusFn(a, lambda, d), color: "g1" }],
});
const zeitBild = (a: number, T: number, d: number): Content => ({
  t: "coord", xMin: 0, xMax: 2 * T, yMin: -6, yMax: 6, xStep: T / 4, xLabelEvery: T / 2, yLabelEvery: 2, xLabel: "t in ms", yLabel: "s in cm", graphs: [{ fn: sinusFn(a, T, d), color: "g1" }],
});

const groessen1: Gen = (rng) => {
  const lambda = pick(rng, [4, 8, 12]);
  const a = between(rng, 2, 5);
  const d = (between(rng, 0, 3) * lambda) / 4;
  return {
    intro: intro("Das Bild zeigt eine Welle zu einem festen Zeitpunkt."),
    steps: [
      step("Lies die Amplitude ab.", [momentBild(a, lambda, d), { t: "text", parts: ["Amplitude ", "$\\hat{s} =$ ", zahlGap(a, { unit: "cm", mistakes: [{ value: 2 * a, message: "Das ist der Abstand von ganz unten nach ganz oben. Wo beginnt die Auslenkung?" }] })] }],
        "Die Auslenkung wird von der Ruhelage aus gemessen.", `Die größte Auslenkung aus der Ruhelage ist ${zg(a, "cm")}.`),
      step("Lies die Wellenlänge ab.", [momentBild(a, lambda, d), { t: "text", parts: ["$\\lambda =$ ", zahlGap(lambda, { unit: "cm", mistakes: [{ value: lambda / 2, message: "Von einem Berg zum nächsten Tal ist erst ein Teil. Wann wiederholt sich die Form?" }] })] }],
        "Nach welcher Strecke wiederholt sich die Form der Kurve genau?", `Die Form wiederholt sich nach ${zg(lambda, "cm")}, zum Beispiel von Berg zu Berg.`),
    ],
  };
};

const groessen2: Gen = (rng) => {
  const T = pick(rng, [4, 8, 16, 20, 40, 80, 100, 200]);
  const a = between(rng, 2, 5);
  const d = (between(rng, 0, 3) * T) / 4;
  const f = 1000 / T;
  return {
    intro: intro("Das Diagramm zeigt die Auslenkung eines Teilchens an einer festen Stelle über der Zeit."),
    steps: [
      step("Lies die Periodendauer ab.", [zeitBild(a, T, d), groesseKnoten(T, "ms", "$T =$", ["ms", "s", "Hz"], 0.02, [[T / 2, "Nach dieser Zeit ist die Kurve erst gespiegelt. Wann wiederholt sie sich genau?"]])],
        "Nach welcher Zeit wiederholt sich die Bewegung genau?", `Die Schwingung wiederholt sich nach ${zg(T, "ms")}.`),
      groesseSchritt("Welche Frequenz hat die Welle?", f, "Hz", "$f =$", ["Hz", "s", "ms"],
        "Die Frequenz zählt die Schwingungen je Sekunde. Rechne die Periodendauer zuerst in Sekunden um.",
        `$T = ${de(T / 1000).replace(",", "{,}")}\\,\\mathsf{s}$ und $f = \\frac{1}{T}$.\n${zg(f, "Hz", "f")}`, 0.02,
        [[1 / T, "Hast du die Zeit in Sekunden eingesetzt?"], [T / 1000, "Die Frequenz zählt Schwingungen je Sekunde. Wie hängt sie mit $T$ zusammen?"]]),
    ],
  };
};

const groessen3: Gen = (rng) => {
  const lambda = pick(rng, [4, 8, 12]);
  const T = pick(rng, [8, 20, 40]);
  const a = between(rng, 2, 5);
  const d = (between(rng, 0, 3) * lambda) / 4;
  const c = lambda / 100 / (T / 1000);
  if (rng() < 0.5) {
    const teil = pick(rng, [1, 3]); // T/4 oder 3T/4: bei T/2 wäre die Laufrichtung gleichgültig
    const dt = (teil * T) / 4;
    const dNeu = d + (teil * lambda) / 4;
    const bild: Content = {
      t: "coord", xMin: 0, xMax: 2 * lambda, yMin: -6, yMax: 6, xStep: 1, xLabelEvery: lambda === 4 ? 1 : 2, yLabelEvery: 2, xLabel: "x in cm", yLabel: "s in cm",
      graphs: [{ fn: sinusFn(a, lambda, d), color: "aux", dashed: true }],
      draw: [sinusKurve(a, lambda, dNeu, "s")],
    };
    const vorlage: Content = { ...bild, draw: undefined } as Content;
    return {
      intro: intro(`Eine Welle läuft nach rechts. Die gestrichelte Kurve zeigt sie bei $t = 0$, ihre Periodendauer ist ${zg(T, "ms")}.`),
      steps: [
        step("Mit welcher Geschwindigkeit läuft die Welle?",
          [vorlage, groesseKnoten(c, "m/s", "$c =$", ["m/s", "m", "ms", "Hz"], 0.02,
            [[lambda / T, "Prüfe die Einheiten: Hast du Zentimeter und Millisekunden umgerechnet?"], [c / 2, "Hast du eine ganze Wellenlänge abgelesen, von Berg zu Berg?"]])],
          "Lies die Wellenlänge ab. In einer Periode läuft die Welle eine Wellenlänge.", `$\\lambda = ${lambda}\\,\\mathsf{cm}$ und $c = \\frac{\\lambda}{T}$.\n${zg(c, "m/s", "c")}`),
        step(`Zeichne die Welle zum Zeitpunkt $t = ${de(dt).replace(",", "{,}")}\\,\\mathsf{ms}$.`, [bild],
          "Welcher Bruchteil einer Periode ist vergangen? Um welchen Bruchteil einer Wellenlänge rückt die Kurve dann weiter?",
          `Es ${teil === 1 ? "ist ein Viertel" : "sind drei Viertel"} einer Periode vergangen. Die Kurve rückt um ${zg((teil * lambda) / 4, "cm")} nach rechts.`),
      ],
    };
  }
  const t0 = mod(T * (0.5 - d / lambda), T);
  const bild: Content = {
    t: "coord", xMin: 0, xMax: 2 * T, yMin: -6, yMax: 6, xStep: T / 8, xLabelEvery: T / 2, yLabelEvery: 2, xLabel: "t in ms", yLabel: "s in cm",
    draw: [sinusKurve(a, T, t0, "s")],
  };
  return {
    intro: intro(`Eine Welle läuft mit ${zg(c, "m/s")} nach rechts. Das erste Bild zeigt sie bei $t = 0$.`),
    steps: [
      step("Welche Periodendauer hat jedes Teilchen?", [momentBild(a, lambda, d), groesseKnoten(T, "ms", "$T =$", ["ms", "s", "Hz"], 0.02,
        [[T / 2, "Hast du eine ganze Wellenlänge abgelesen, von Berg zu Berg?"], [T * 100, "Die Wellenlänge ist in Zentimetern abgelesen, die Geschwindigkeit in Metern je Sekunde. Passt das zusammen?"]])],
        "Lies die Wellenlänge ab. Wie lange braucht die Welle für diese Strecke?", `$\\lambda = ${lambda}\\,\\mathsf{cm}$ und $T = \\frac{\\lambda}{c}$.\n${zg(T, "ms", "T")}`),
      step("Zeichne für die Stelle $x = 0$ die Auslenkung über der Zeit.", [momentBild(a, lambda, d), bild],
        "Die Welle läuft nach rechts: Welche Auslenkung kommt von links bei der Stelle 0 als nächstes an?",
        `Bei $t = 0$ ist die Auslenkung dort ${zg(Math.round(a * Math.sin((-2 * Math.PI * d) / lambda) * 100) / 100 || 0, "cm")}. Kurz darauf kommt an, was jetzt links davon liegt. Die Periode ist ${zg(T, "ms")}.`),
    ],
  };
};

// ---- welle-gleichung
const C_LF: Rel = {
  gl: "c = λ · f", links: "c", rechts: "λ*f", sym: ["c", "λ", "f"], loes: { λ: "c/f", f: "c/λ" },
  falsch: [
    { gleichung: "c = λ : f", grund: "In einer Sekunde laufen so viele Wellenlängen vorbei, wie die Frequenz angibt. Teilst du dann oder nimmst du mal?" },
    { gleichung: "f = c · λ", grund: "Je länger die Welle bei gleicher Geschwindigkeit, desto seltener kommt sie an. Passt malnehmen dazu?" },
    { gleichung: "λ = c · f", grund: "Bei höherer Frequenz wird die Wellenlänge kürzer. Passt malnehmen dazu?" },
  ],
};

/** hängt typische Fehlwerte an das Ergebnisfeld (letzter Schritt eines Rechenschemas) */
const mitFehlern = <T extends { steps: Step[] }>(a: T, liste: Fehl[]): T => {
  const feld = a.steps[a.steps.length - 1]!.content[0]!;
  if (feld.t === "groesse" && feld.draw) {
    const mistakes = fehlwerte(feld.draw.answer, feld.draw.relTolerance ?? 0.02, liste);
    if (mistakes.length) feld.draw.fehler = mistakes;
  }
  return a;
};
const TIPP_GLEICHUNG: Record<string, string> = {
  c: "In einer Sekunde laufen $f$ Wellenlängen an einer Stelle vorbei. Wie weit ist die Welle dann gekommen?",
  λ: "In einer Sekunde kommt die Welle die Strecke $c$ weit, und darin liegen $f$ Wellenlängen. Wie lang ist dann eine?",
  f: "Wie viele Wellenlängen passen in die Strecke, die die Welle in einer Sekunde läuft?",
};

const gleichung1: Gen = (rng) => {
  const szene = pick(rng, ["luft", "luft", "seil", "seil", "wasser"]);
  let c: number, lambda: number, f: number, satz: string;
  if (szene === "luft") { c = 340; f = pick(rng, [170, 340, 680, 850, 1700]); lambda = c / f; satz = "Ein Ton läuft als Schallwelle durch die Luft."; }
  else if (szene === "wasser") { c = 1480; f = pick(rng, [370, 740, 1480, 2960]); lambda = c / f; satz = "Ein Lautsprecher unter Wasser sendet einen Ton aus."; }
  else { lambda = pick(rng, [0.4, 0.5, 0.8, 1.2, 1.5, 2]); f = pick(rng, [2, 3, 4, 5]); c = rund(lambda * f, 6); satz = "Du bewegst ein langes Seil gleichmäßig auf und ab."; }
  const ziel = pick(rng, ["c", "λ", "f"]);
  const vals: Record<string, [number, string]> = { c: [c, "m/s"], λ: [rund(lambda, 6), "m"], f: [f, "Hz"] };
  const gegeben = [
    ziel !== "c" ? `die Geschwindigkeit $c = ${de(c).replace(",", "{,}")}\\,\\mathsf{m/s}$` : "",
    ziel !== "λ" ? `die Wellenlänge $\\lambda = ${zahlText(lambda).replace(",", "{,}")}\\,\\mathsf{m}$` : "",
    ziel !== "f" ? `die Frequenz $f = ${de(f).replace(",", "{,}")}\\,\\mathsf{Hz}$` : "",
  ].filter(Boolean).join(" und ");
  const einheit = ziel === "c" ? "m/s" : ziel === "λ" ? "m" : "Hz";
  const frage = ziel === "c" ? "Wie schnell läuft die Welle?" : ziel === "λ" ? "Wie lang ist eine Wellenlänge?" : "Welche Frequenz hat die Welle?";
  const fehler: Fehl[] = ziel === "c"
    ? [[lambda / f, "Eine Geschwindigkeit ist Strecke je Zeit. Wird die Strecke in einer Sekunde kleiner, wenn mehr Wellen vorbeilaufen?"], [f / lambda, "Prüfe die Einheit: Kommt aus deiner Rechnung eine Strecke je Zeit heraus?"]]
    : ziel === "λ"
      ? [[f / c, "Das ist der Kehrwert. Was steht oben im Bruch, wenn eine Länge herauskommen soll?"], [c * f, "Bei höherer Frequenz wird die Welle kürzer. Passt malnehmen dazu?"]]
      : [[lambda / c, "Das ist der Kehrwert. Was steht oben im Bruch, wenn die Einheit Hertz herauskommen soll?"], [c * lambda, "Prüfe die Einheit: Ergibt deine Rechnung eine Anzahl je Sekunde?"]];
  // gesucht c: Formel wählen statt umstellen, damit die Stufe immer zwei Schritte hat
  return mitFehlern(rechnen(rng, {
    stufe: 1, aufgabe: `${satz} Gegeben sind ${gegeben}. ${frage}`, rel: C_LF, ziel, vals, einheit, units: ["m/s", "m", "Hz", "s"],
    ...(ziel === "c" ? { vor: [formelSchritt(rng, C_LF)], formelNennen: false } : {}),
    tipp: TIPP_GLEICHUNG[ziel]!,
    erklaerung: `In jeder Sekunde laufen $f$ Wellenlängen vorbei.\n${zg(ziel === "c" ? c : ziel === "λ" ? lambda : f, einheit, ziel)}`,
  }), fehler);
};

const VORSATZ: Record<number, string> = { 3: "Kilo", 6: "Mega", 9: "Giga" };
const faktorWahl = (rng: Rng, text: string, wert: number, hoch: number, einheit: string): Step => {
  const falsch = (h: number) => (h < 0 ? "Eine negative Hochzahl macht die Einheit kleiner. Macht dieser Vorsatz sie größer oder kleiner?"
    : h === 0 ? "Zehn hoch null ist eins. Ändert der Vorsatz wirklich nichts?"
      : `Zehn hoch ${h} gehört zum Vorsatz ${VORSATZ[h]}. Welcher Vorsatz steht hier?`);
  return step(
    `Wandle ${text} in die Grundeinheit um.`,
    [wahl(rng, `$${de(wert).replace(",", "{,}")}\\cdot 10^{${hoch}}\\,\\mathsf{${einheit}}$`, [-hoch, hoch + 3, hoch - 3].map((h) => ({
      text: `$${de(wert).replace(",", "{,}")}\\cdot 10^{${h}}\\,\\mathsf{${einheit}}$`, grund: falsch(h),
    })))],
    "Welcher Vorsatz steht vor der Einheit, und wie oft steckt der Faktor Tausend darin?", `${text} sind $${de(wert).replace(",", "{,}")}\\cdot 10^{${hoch}}\\,\\mathsf{${einheit}}$.`);
};

const gleichung2: Gen = (rng) => {
  const fall = pick(rng, ["luft", "luft", "gewebe", "gewebe", "licht", "licht", "radio", "radio"]);
  let aufgabe: string, vals: Record<string, [number, string]>, einheit: string, units: string[], vor: Step, lambda: number;
  if (fall === "luft") {
    const kHz = pick(rng, [25, 40, 50, 68, 85]);
    lambda = (340 / (kHz * 1000)) * 1000; einheit = "mm"; units = ["mm", "cm", "m", "Hz"];
    aufgabe = `Ein Abstandssensor sendet Ultraschall mit $f = ${kHz}\\,\\mathsf{kHz}$ in Luft. Die Schallgeschwindigkeit ist $340\\,\\mathsf{m/s}$. Wie lang ist die Wellenlänge?`;
    vals = { c: [340, "m/s"], f: [kHz, "kHz"] }; vor = faktorWahl(rng, `$f = ${kHz}\\,\\mathsf{kHz}$`, kHz, 3, "Hz");
  } else if (fall === "gewebe") {
    const MHz = pick(rng, [2.2, 2.5, 3.5, 5, 7.5, 10]);
    lambda = (1540 / (MHz * 1e6)) * 1000; einheit = "mm"; units = ["mm", "µm", "nm", "Hz"];
    aufgabe = `Ein Ultraschallgerät arbeitet in Körpergewebe mit $f = ${de(MHz).replace(",", "{,}")}\\,\\mathsf{MHz}$. Dort ist der Schall $1540\\,\\mathsf{m/s}$ schnell. Wie lang ist die Wellenlänge?`;
    vals = { c: [1540, "m/s"], f: [MHz, "MHz"] }; vor = faktorWahl(rng, `$f = ${de(MHz).replace(",", "{,}")}\\,\\mathsf{MHz}$`, MHz, 6, "Hz");
  } else if (fall === "licht") {
    const f14 = pick(rng, [4, 4.5, 5, 6, 7.5]);
    lambda = (3e8 / (f14 * 1e14)) * 1e9; einheit = "nm"; units = ["nm", "µm", "mm", "Hz"];
    aufgabe = `Sichtbares Licht hat die Frequenz $f = ${de(f14).replace(",", "{,}")}\\cdot 10^{14}\\,\\mathsf{Hz}$ und läuft mit $3{,}00\\cdot 10^{8}\\,\\mathsf{m/s}$. Wie lang ist die Wellenlänge?`;
    vals = { c: [3e8, "m/s"], f: [f14 * 1e14, "Hz"] };
    vor = step("Ein Nanometer ist eine sehr kleine Länge. Wie viele Meter sind $1\\,\\mathsf{nm}$?",
      [wahl(rng, "$10^{-9}\\,\\mathsf{m}$", [{ text: "$10^{-6}\\,\\mathsf{m}$", grund: "Das ist ein Mikrometer. Was kommt nach Mikro?" }, { text: "$10^{-12}\\,\\mathsf{m}$", grund: "Das ist ein Pikometer. Nano liegt wo?" }, { text: "$10^{9}\\,\\mathsf{m}$", grund: "Nano macht eine Einheit kleiner, nicht größer. Welches Vorzeichen gehört in die Hochzahl?" }])],
      "Die Vorsätze Milli, Mikro, Nano gehen in Schritten von Tausend.", "$1\\,\\mathsf{nm} = 10^{-9}\\,\\mathsf{m}$");
  } else {
    const MHz = pick(rng, [100, 150, 200, 300, 600, 900]);
    lambda = 3e8 / (MHz * 1e6); einheit = "m"; units = ["m", "cm", "mm", "Hz"];
    aufgabe = `Ein Sender strahlt Radiowellen mit $f = ${MHz}\\,\\mathsf{MHz}$ aus. Sie laufen mit $3{,}00\\cdot 10^{8}\\,\\mathsf{m/s}$. Wie lang ist die Wellenlänge?`;
    vals = { c: [3e8, "m/s"], f: [MHz, "MHz"] }; vor = faktorWahl(rng, `$f = ${MHz}\\,\\mathsf{MHz}$`, MHz, 6, "Hz");
  }
  const [cWert] = vals.c!, [fWert, fEinheit] = vals.f!;
  const fHz = inSI(fWert, fEinheit);
  const inZiel = (m: number) => umrechnen(m, "m", einheit);
  return mitFehlern(rechnen(rng, {
    stufe: 2, aufgabe, rel: C_LF, ziel: "λ", vals, einheit, units, vor: [vor], formelNennen: true,
    tipp: "Setz die Frequenz in Hertz ein, dann ergibt sich die Länge zuerst in Metern.",
    erklaerung: `$\\lambda = \\frac{c}{f}$\n${zg(rund(lambda, 4), einheit, "λ")}`,
  }), [
    [inZiel(cWert / fWert), "Hast du die Frequenz in Hertz eingesetzt? Schau auf den Vorsatz vor der Einheit."],
    [inZiel(fHz / cWert), "Das ist der Kehrwert. Was steht oben im Bruch, wenn eine Länge herauskommen soll?"],
    [inZiel(cWert * fHz), "Bei höherer Frequenz wird die Welle kürzer. Passt malnehmen dazu?"],
    [cWert / fHz, "Deine Zahl passt zur Einheit Meter. Rechne sie in die gewählte Einheit um oder gib Meter an."],
  ]);
};

type Bruchteil = [zaehler: number, nenner: number];
const BRUCHTEILE: Bruchteil[] = [[1, 8], [1, 6], [1, 4], [1, 3], [3, 8], [1, 2], [2, 3], [3, 4], [5, 4], [3, 2]];

const gleichung3: Gen = (rng) => {
  const lambda = pick(rng, [0.4, 0.6, 0.8, 1.2, 2, 2.4]);
  const f = pick(rng, [2, 2.5, 4, 5, 10, 20]);
  const c = lambda * f;
  const k = pick(rng, [2, 4, 0.5]);
  // nur Bruchteile mit glatter Strecke; die dritte Zeit steht in Sekunden und wird über T = 1/f umgerechnet
  const glatt = (x: number) => Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-6;
  const [z3, z1, z2] = (() => {
    const passend = BRUCHTEILE.filter(([n, d]) => glatt((lambda * n) / d));
    const sekunde = pick(rng, passend.filter(([n, d]) => glatt((n / d / f) * 10))); // Zeit mit höchstens vier Nachkommastellen
    return [sekunde, ...pickN(rng, passend.filter((b) => b !== sekunde), 2)] as [Bruchteil, Bruchteil, Bruchteil];
  })();
  const zeit = rund(z3[0] / z3[1] / f, 6);
  const teile = [z1, z2, z3].map(([n, d], i) => ({
    text: i < 2 ? `$\\frac{${n === 1 ? "" : n}T}{${d}}$` : `${zg(zeit, "s")}`, bruch: `${n}}{${d}`,
    winkel: (360 * n) / d, weg: rund((lambda * n) / d, 6),
  }));
  const sek = teile[2]!;
  /** ein Fehlwert darf nicht zugleich die richtige Antwort eines anderen Feldes sein */
  const frei = (wert: number) => teile.every((t) => [t.winkel, t.weg].every((x) => Math.abs(x - wert) > 0.05 * Math.max(Math.abs(x), 1e-9)));
  return {
    intro: intro(`Eine Welle auf einem langen Seil hat $\\lambda = ${zahlText(lambda).replace(",", "{,}")}\\,\\mathsf{m}$ und die Frequenz $f = ${zahlText(f).replace(",", "{,}")}\\,\\mathsf{Hz}$. An jeder Stelle dreht sich ein Zeiger.`),
    steps: [
      step("Wie weit dreht sich ein Zeiger in diesen Zeiten, und wie weit läuft dabei die Welle?",
        [tabelle(["Zeit", "Drehwinkel", "Strecke der Welle"], teile.map((t, i) => [[t.text],
          [zahlGap(t.winkel, { unit: "°", ...(i === 2 ? zahlFehler(t.winkel, 0.02, ([[360 * zeit, "Die Zeit in Sekunden ist noch kein Bruchteil einer Periode. Wie lang ist eine Periode?"]] as Fehl[]).filter(([w]) => frei(w))) : {}) })],
          [zahlGap(t.weg, { unit: "m", ...(i === 2 ? zahlFehler(t.weg, 0.02, ([[lambda * zeit, "In einer Sekunde läuft die Welle nicht nur eine Wellenlänge. Wie viele Perioden stecken in dieser Zeit?"]] as Fehl[]).filter(([w]) => frei(w))) : {}) })]]))],
        "In einer Periodendauer macht der Zeiger eine volle Umdrehung, und die Welle läuft eine Wellenlänge. Welcher Bruchteil einer Periode ist jede Zeit?",
        `In der Zeit $T$ dreht sich der Zeiger einmal und die Welle läuft $\\lambda$ weit. Die Periodendauer ist $T = \\frac{1}{f}$, das sind ${zg(rund(1 / f, 6), "s")}.\n`
        + `${zg(zeit, "s")} sind $\\frac{${sek.bruch}}$ von $T$. Winkel und Strecke haben denselben Bruchteil:\n`
        + teile.map((t) => `${t.text}: ${de(t.winkel)}° und ${zg(t.weg, "m")}`).join("\n")),
      fehlerZeile(rng),
      step(`Nun wird die Frequenz ${k === 2 ? "verdoppelt" : k === 4 ? "vervierfacht" : "halbiert"}, das Seil bleibt dasselbe. Wie groß sind dann Geschwindigkeit und Wellenlänge?`,
        [groesseKnoten(c, "m/s", "$c_{\\mathrm{neu}} =$", ["m/s", "m", "Hz", "s"], 0.02,
          [[c * k, "Wovon hängt die Geschwindigkeit ab? Hat sich am Seil etwas geändert?"], [c / k, "Wovon hängt die Geschwindigkeit ab? Hat sich am Seil etwas geändert?"]]),
        groesseKnoten(lambda / k, "m", "$\\lambda_{\\mathrm{neu}} =$", ["m", "cm", "Hz", "s"], 0.02,
          [[lambda * k, "Kommen die Wellenberge öfter, liegen sie dann weiter auseinander oder näher beisammen?"], [lambda, "Kann die Wellenlänge gleich bleiben, wenn die Frequenz sich ändert und die Geschwindigkeit nicht?"]])],
        "Überlege zuerst, wovon die Geschwindigkeit abhängt. Was folgt dann aus $c = \\lambda\\cdot f$?",
        `Die Geschwindigkeit hängt vom Seil ab und bleibt ${zg(c, "m/s")}.\n$\\lambda_{\\mathrm{neu}} = \\frac{c}{f_{\\mathrm{neu}}}$\n${zg(rund(lambda / k, 6), "m")}`),
    ],
  };
};

/** Herleitung von c = λ · f mit genau einer falschen Zeile (Stelle und Fehler wechseln) */
const ZEILEN: { richtig: string; falsch: string[]; pruefe: string }[] = [
  { richtig: "In der Zeit $T$ dreht sich der Zeiger einmal ganz herum.", falsch: ["In der Zeit $T$ macht der Zeiger eine halbe Umdrehung.", "In einer Sekunde dreht sich der Zeiger immer genau einmal."], pruefe: "Was bedeutet Periodendauer für den Zeiger? Prüfe auch die anderen Zeilen." },
  { richtig: "In der Zeit $T$ läuft die Welle um $\\lambda$ weiter.", falsch: ["In der Zeit $T$ läuft die Welle um $\\frac{\\lambda}{2}$ weiter.", "In einer Sekunde läuft die Welle immer um $\\lambda$ weiter."], pruefe: "Vergleiche die Strecke mit der Wiederholung der Wellenform. Prüfe auch die anderen Zeilen." },
  { richtig: "Also ist $c = \\frac{\\lambda}{T}$.", falsch: ["Also ist $c = \\lambda\\cdot T$.", "Also ist $c = \\frac{T}{\\lambda}$."], pruefe: "Geschwindigkeit ist Strecke je Zeit. Passt diese Zeile dazu? Prüfe auch die anderen Zeilen." },
  { richtig: "Mit $f = \\frac{1}{T}$ folgt $c = \\lambda\\cdot f$.", falsch: ["Mit $f = \\frac{1}{T}$ folgt $c = \\frac{\\lambda}{f}$.", "Mit $f = T$ folgt $c = \\lambda\\cdot f$."], pruefe: "Was zählt die Frequenz, und wie setzt man sie ein? Prüfe auch die anderen Zeilen." },
];
const fehlerZeile = (rng: Rng): Step => {
  const i = between(rng, 0, 3);
  const fehler = pick(rng, ZEILEN[i]!.falsch);
  const zeilen: Inline[][][] = ZEILEN.map((z, k) => [[String(k + 1)], [k === i ? fehler : z.richtig]]);
  return step("Jemand begründet $c = \\lambda\\cdot f$ mit dem Zeiger. Welche Zeile ist falsch?",
    [tabelle(["Zeile", "Aussage"], zeilen), wahl(rng, `Zeile ${i + 1}`, ZEILEN.flatMap((z, k) => (k === i ? [] : [{ text: `Zeile ${k + 1}`, grund: z.pruefe }])))],
    "Prüfe jede Zeile für sich: Was passiert in der Zeit $T$, und was ist eine Geschwindigkeit?",
    `Falsch ist Zeile ${i + 1}. Richtig heißt sie:\n${ZEILEN[i]!.richtig}`);
};

// ---- welle-zeigerkette
const kette1: Gen = (rng) => {
  const lambda = pick(rng, [8, 16, 24, 40]);
  const achtel = pick(rng, [1, 2, 3, 4, 5, 6]);
  const x = (achtel * lambda) / 8;
  const phi0 = pick(rng, [0, 90, 180, 270]);
  const lag = 45 * achtel;
  const phi = mod(phi0 - lag, 360);
  return {
    intro: intro(`Eine Welle mit $\\lambda = ${lambda}\\,\\mathsf{cm}$ läuft nach rechts. An der Quelle hat der Zeiger gerade die Phase ${phi0}°.`),
    steps: [
      zahlSchritt(`Um wie viel Grad liegt die Stelle $x = ${x}\\,\\mathsf{cm}$ hinter der Quelle zurück?`, ["Phasenverschiebung: ", zahlGap(lag, { unit: "°", ...zahlFehler(lag, 0.02, [[360 - lag, "Das ist der Rest bis zu einer vollen Umdrehung. Welcher Teil der Wellenlänge liegt zwischen Quelle und Stelle?"], [(achtel / 8) * 100, "Ein ganzer Umlauf sind 360°, nicht 100. Welcher Teil einer Wellenlänge ist der Weg?"]]) })],
        "Eine ganze Wellenlänge entspricht einer vollen Umdrehung. Welcher Bruchteil ist der Weg?", `$\\Delta\\varphi = \\frac{${x}}{${lambda}}\\cdot 360^\\circ = ${lag}^\\circ$`),
      step(`Stelle den Zeiger $Z_P$ für die Stelle $x = ${x}\\,\\mathsf{cm}$ ein. ${PHASE_SATZ}`,
        [zeigerKnoten(3, [dreher("Z_P", 3, phi)], [pfeil("Z_0", [0, 0], 3, phi0, 3)])],
        "Die entferntere Stelle macht alles später. In welche Richtung liegt dann ihr Zeiger hinter dem der Quelle?",
        `Vom Zeiger der Quelle aus ${lag}° im Uhrzeigersinn: Die Phase ist ${phi}°.`),
    ],
  };
};

const kette2: Gen = (rng) => {
  const lambda = pick(rng, [12, 24]);
  const schritt = lambda / 12;
  const [a, b] = pickN(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((p, q) => p - q) as [number, number];
  const x1 = a * schritt, x2 = b * schritt;
  const phi0 = pick(rng, [0, 90, 180]);
  const p1 = mod(phi0 - 30 * a, 360), p2 = mod(phi0 - 30 * b, 360);
  const diff = mod((b - a) * 30, 360);
  const kleinste = diff > 180 ? 360 - diff : diff;
  return {
    intro: intro(`Eine Welle mit $\\lambda = ${lambda}\\,\\mathsf{cm}$ läuft nach rechts. An der Quelle hat der Zeiger die Phase ${phi0}°.`),
    steps: [
      step(`Stelle die Zeiger $Z_1$ für $x_1 = ${x1}\\,\\mathsf{cm}$ und $Z_2$ für $x_2 = ${x2}\\,\\mathsf{cm}$ ein. ${PHASE_SATZ}`,
        [zeigerKnoten(3, [dreher("Z_1", 3, p1), dreher("Z_2", 3, p2)], [pfeil("Z_0", [0, 0], 3, phi0, 3)])],
        "Wie viel Grad Verzögerung gehören zu jedem Zentimeter Weg?", `Je ${schritt} cm Weg liegt die Stelle 30° zurück.\n$Z_1$: ${p1}°, $Z_2$: ${p2}°`),
      zahlSchritt("Wie groß ist der kleinste Winkel zwischen den beiden Zeigern?", ["Phasenunterschied: ", zahlGap(kleinste, { unit: "°", ...zahlFehler(kleinste, 0.02, [[360 - kleinste, "Das ist der längere Weg auf dem Kreis. Wie groß ist der kürzere?"]]) })],
        "Zähle vom einen Zeiger zum anderen den kürzeren Weg auf dem Kreis.", `Die Zeiger liegen ${de(diff)}° auseinander, der kürzere Weg auf dem Kreis ist ${kleinste}°.`),
    ],
  };
};

const kette3: Gen = (rng) => {
  const lambda = pick(rng, [0.4, 0.8, 1.2]);
  const achtel = pick(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12, 14, 16, 18, 20]);
  const s1 = pick(rng, [2, 2.5, 3, 3.5, 4]);
  const ds = rund((achtel * lambda) / 8, 6);
  const s2 = rund(s1 + ds, 6);
  const gesamt = achtel * 45;
  const dphi = gesamt % 360;
  const phi2 = mod(-gesamt, 360);
  const art = dphi === 0 ? "v" : dphi === 180 ? "a" : "t";
  const namen = { v: "volle Verstärkung", a: "volle Auslöschung", t: "etwas dazwischen" };
  const gruende = {
    v: "Voll verstärken sich Wellen, wenn die Zeiger in dieselbe Richtung zeigen. Wohin zeigen deine Zeiger?",
    a: "Auslöschung gelingt, wenn die Zeiger genau entgegengesetzt liegen. Wie liegen deine Zeiger?",
    t: "Dazwischen heißt: weder gleich gerichtet noch entgegengesetzt. Wie liegen deine Zeiger?",
  };
  return {
    intro: intro(`Zwei Lautsprecher schwingen im Gleichtakt mit $\\lambda = ${zahlText(lambda).replace(",", "{,}")}\\,\\mathsf{m}$. Zum Punkt P sind es $s_1 = ${zahlText(s1).replace(",", "{,}")}\\,\\mathsf{m}$ und $s_2 = ${zahlText(s2).replace(",", "{,}")}\\,\\mathsf{m}$.`),
    steps: [
      groesseSchritt("Wie groß ist der Gangunterschied?", ds, "m", "$\\Delta s =$", ["m", "cm", "s"],
        "Welcher Weg ist länger, und um wie viel?", `$\\Delta s = s_2 - s_1$\n${zg(ds, "m")}`, 0.01,
        [[s1 + s2, "Gesucht ist der Unterschied der beiden Wege. Was musst du mit ihnen rechnen?"], [s2, "Das ist nur ein Weg. Um wie viel ist er länger als der andere?"]]),
      zahlSchritt("Wie groß ist die Phasenverschiebung zwischen 0° und unter 360°?", ["$\\Delta\\varphi =$ ", zahlGap(dphi, { unit: "°", ...(gesamt >= 360 ? { mistakes: [{ value: gesamt, message: "Ganze Umdrehungen ändern die Stellung des Zeigers nicht. Wie viel bleibt nach Abzug davon?" }] } : {}) })],
        "Eine Wellenlänge entspricht 360°. Ganze Umdrehungen kannst du abziehen.", gesamt >= 360 ? `$\\frac{\\Delta s}{\\lambda}\\cdot 360^\\circ = ${gesamt}^\\circ$, nach Abzug ganzer Umläufe ${dphi}°.` : `$\\frac{\\Delta s}{\\lambda}\\cdot 360^\\circ = ${dphi}^\\circ$`),
      step(`Die Welle vom ersten Lautsprecher hat bei P die Phase 0°. Stelle den Zeiger $Z_2$ der anderen Welle ein. ${PHASE_SATZ}`,
        [zeigerKnoten(3, [dreher("Z_2", 3, phi2)], [pfeil("Z_1", [0, 0], 3, 0, 3)])],
        "Die Welle mit dem längeren Weg kommt später an. Liegt ihr Zeiger voraus oder zurück?", `$Z_2$ liegt ${dphi}° hinter $Z_1$, das ist die Phase ${phi2}°.`),
      step("Was passiert am Punkt P?", [wahl(rng, namen[art], (["v", "a", "t"] as const).filter((k) => k !== art).map((k) => ({ text: namen[k], grund: gruende[k] })))],
        "Vergleiche die Richtungen der beiden Zeiger.", `Bei ${dphi}° Phasenunterschied entsteht ${art === "v" ? "volle Verstärkung" : art === "a" ? "volle Auslöschung" : "eine Stärke zwischen Auslöschung und voller Verstärkung"}.`),
    ],
  };
};

// ===========================================================================
// 5.3 Überlagerung von Wellen

const superposition1: Gen = (rng) => {
  const lambda = pick(rng, [4, 8, 12]);
  const d = (between(rng, 0, 3) * lambda) / 4;
  const gegen = rng() < 0.5;
  const [a1, a2] = pick(rng, [[3, 2], [4, 2], [4, 1], [2, 3], [3, 1], [1, 3], [2, 4], [1, 2], [3, 2], [2, 1]] as const);
  const summe = gegen ? a1 - a2 : a1 + a2;
  const a = Math.abs(summe);
  const dS = summe < 0 ? d + lambda / 2 : d;
  const zweite = gegen ? a1 + a2 : Math.abs(a1 - a2);
  const hoch = Math.max(4, a1 + a2 + 1);
  const bild: Content = {
    t: "coord", xMin: 0, xMax: 2 * lambda, yMin: -hoch, yMax: hoch, xStep: 1, xLabelEvery: lambda === 4 ? 1 : 2, yLabelEvery: 2, xLabel: "x in cm", yLabel: "s in cm",
    graphs: [{ fn: sinusFn(a1, lambda, d), label: "s₁", color: "g1" }, { fn: sinusFn(a2, lambda, gegen ? d + lambda / 2 : d), label: "s₂", color: "g2", dashed: true }],
    draw: [sinusKurve(a, lambda, dS, "s")],
  };
  return {
    intro: intro("Zwei Wellen mit gleicher Wellenlänge treffen sich. Das Bild zeigt zum selben Zeitpunkt die erste Welle $s_1$ durchgezogen und die zweite $s_2$ gestrichelt."),
    steps: [
      step("Zeichne die Welle, die durch Überlagerung entsteht.", [bild],
        "Wie groß ist die Summe an einer Stelle, an der die erste Welle einen Berg hat? Achte auf das Vorzeichen der zweiten.",
        `${gegen ? "Die Wellen sind gegenphasig: Die Amplituden werden subtrahiert." : "Die Wellen sind gleichphasig: Die Amplituden addieren sich."} Die Summe hat die Amplitude ${zg(a, "cm")}.`),
      zahlSchritt(`Die gestrichelte Welle wird um eine halbe Wellenlänge verschoben. Wie groß ist dann die Amplitude der Summe?`, ["Amplitude: ", zahlGap(zweite, { unit: "cm", mistakes: [{ value: a, message: "Das ist die Amplitude der gezeichneten Lage. Was ändert die Verschiebung um eine halbe Wellenlänge an der gestrichelten Welle?" }] })],
        "Nach der Verschiebung um eine halbe Wellenlänge wird aus jedem Berg der gestrichelten Welle ein Tal.", `Aus gleicher Phase wird Gegenphase und umgekehrt. Die Amplitude ist dann ${zg(zweite, "cm")}.`),
    ],
  };
};

const ZEITVERZUG: [number, string][] = [[60, "\\frac{T}{6}"], [90, "\\frac{T}{4}"], [120, "\\frac{T}{3}"], [180, "\\frac{T}{2}"], [240, "\\frac{2T}{3}"], [270, "\\frac{3T}{4}"]];
/** Welche Längen kann ein angenommener Zeiger auf dem Raster haben? Alle müssen zum selben Vergleich mit a und b führen. */
const vergleichEindeutig = (res: [number, number], a: number, b: number, art: number) => {
  const ziel: PfeilZiel = { name: "Z_res", von: [0, 0], dx: res[0], dy: res[1], fest: true };
  const r = Math.ceil(a + b);
  for (let x = -r; x <= r; x += 0.5) for (let y = -r; y <= r; y += 0.5) {
    if (!vergleichePfeil([0, 0, x, y], ziel, TOL_ZEIGER).ok) continue;
    const l = Math.hypot(x, y);
    if ((l > Math.max(a, b) + 1e-3 ? 0 : l < Math.min(a, b) - 1e-3 ? 1 : 2) !== art) return false;
  }
  return true;
};

const superposition2: Gen = (rng) => {
  // zuerst die gesuchte Antwort würfeln (größer, kleiner, dazwischen), damit jede etwa gleich oft stimmt
  const gesucht = between(rng, 0, 2);
  for (;;) {
    const [delta, dt] = pick(rng, ZEITVERZUG);
    const [a, b] = pick(rng, [[2, 3], [3, 2], [3, 3], [4, 2], [2, 4], [4, 3], [3, 4], [2, 2], [4, 4], [3, 5], [5, 3], [4, 6], [6, 4]] as const);
    const phi = pick(rng, [0, 90, 180, 270]);
    const phi2 = mod(phi - delta, 360);
    const v1 = zeigerVektor(a, phi), v2 = zeigerVektor(b, phi2);
    const res: [number, number] = [rund(v1[0] + v2[0], 6), rund(v1[1] + v2[1], 6)];
    const amp = Math.hypot(res[0], res[1]);
    if (amp < 1.5) continue;
    const radius = Math.ceil(a + b);
    const art = amp > Math.max(a, b) + 1e-3 ? 0 : amp < Math.min(a, b) - 1e-3 ? 1 : 2;
    if (art !== gesucht || !vergleichEindeutig(res, a, b, art)) continue;
    const vergleich = ["Sie ist größer als jede der beiden.", "Sie ist kleiner als jede der beiden.", "Sie ist so groß wie eine der beiden oder liegt dazwischen."];
    const gruende = [
      "Lies die Länge deines Zeigers ab. Ist er länger als beide einzelnen?",
      "Lies die Länge deines Zeigers ab. Ist er kürzer als beide einzelnen?",
      "Lies die Länge deines Zeigers ab und vergleiche sie mit beiden einzelnen.",
    ];
    return {
      intro: intro(`Zwei Wellen treffen sich, ein Kästchen steht für ${zg(1, "cm")}. $Z_1$ gehört zur ersten. Die zweite hat die Amplitude ${zg(b, "cm")} und hinkt um $\\Delta t = ${dt}$ hinterher.`),
      steps: [
        step(`Stelle den Zeiger $Z_2$ der zweiten Welle mit richtiger Länge und Phase ein. ${PHASE_SATZ}`,
          [zeigerKnoten(radius, [{ name: "Z_2", von: [0, 0], dx: v2[0], dy: v2[1], fest: true }], [pfeil("Z_1", [0, 0], a, phi, 1)])],
          "Welchem Bruchteil einer Umdrehung entspricht der Zeitverzug? In welche Richtung liegt ein späterer Zeiger?",
          `Der Verzug entspricht ${delta}° Rückstand. Von $Z_1$ aus im Uhrzeigersinn ergibt sich die Phase ${phi2}°, die Länge ist ${b} Kästchen.`),
        step("Zeichne den Zeiger $Z_{res}$ der Summe vom Mittelpunkt aus.",
          [zeigerKnoten(radius, [{ name: "Z_res", von: [0, 0], dx: res[0], dy: res[1], fest: true }], [pfeil("Z_1", [0, 0], a, phi, 1), pfeil("Z_2", [0, 0], b, phi2, 3)])],
          "Wo käme die Spitze an, wenn du $Z_2$ parallel an das Ende von $Z_1$ verschiebst?",
          "Verschiebe $Z_2$ an die Spitze von $Z_1$. $Z_{res}$ reicht vom Mittelpunkt bis zum Ende dieser Kette."),
        step("Wie groß ist die Amplitude der Summe verglichen mit den beiden einzelnen Amplituden?",
          [wahl(rng, vergleich[art]!, vergleich.flatMap((t, i) => (i === art ? [] : [{ text: t, grund: gruende[i]! }])))],
          "Vergleiche die Länge von $Z_{res}$ mit den Längen der beiden Zeiger.",
          `$Z_{res}$ ist ${zahlText(amp, 2)} Kästchen lang, die einzelnen Zeiger ${a} und ${b}.`),
      ],
    };
  }
};

/** Amplituden a, b, die bei der Phasenverschiebung δ eine glatte Summenamplitude R geben */
const GLATT: [a: number, b: number, delta: number, r: number][] = [
  [3, 4, 90, 5], [6, 8, 90, 10], [5, 12, 90, 13], [8, 15, 90, 17], [3, 5, 60, 7], [7, 8, 60, 13], [5, 16, 60, 19],
  [5, 8, 120, 7], [3, 8, 120, 7], [7, 15, 120, 13], [8, 15, 120, 13], [2, 2, 120, 2], [3, 3, 120, 3], [4, 4, 120, 4], [5, 5, 120, 5],
];
const superposition3: Gen = (rng) => {
  const [a, b, ziel, r] = pick(rng, GLATT);
  const delta = pick(rng, [45, 60, 90, 120, 135, 150].filter((w) => w !== ziel));
  const amp = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos((delta * Math.PI) / 180));
  const antwort = Number(amp.toFixed(1));
  const [zaehler, nenner] = ({ 45: [1, 8], 60: [1, 6], 90: [1, 4], 120: [1, 3], 135: [3, 8], 150: [5, 12] } as Record<number, [number, number]>)[delta]!;
  const zeit = `$\\Delta t = \\frac{${zaehler === 1 ? "" : zaehler}T}{${nenner}}$`;
  const T = pick(rng, [12, 24, 36, 48, 60, 120]);
  const dt = (T * ziel) / 360;
  return {
    intro: intro(`Zwei Wellen mit den Amplituden ${zg(a, "cm")} und ${zg(b, "cm")} und gleicher Frequenz treffen sich. Die zweite hinkt um ${zeit} hinterher.`),
    steps: [
      zahlSchritt("Wie groß ist die Amplitude der Summe? Runde auf eine Nachkommastelle.", ["Amplitude: ", zahlGap(antwort, {
        unit: "cm", tolerance: 0.06,
        mistakes: [{ value: a + b, message: "So wäre es bei gleicher Phase. Zeigen beide Zeiger in dieselbe Richtung?" }, { value: Math.abs(a - b), message: "So wäre es bei Gegenphase. Liegen die Zeiger genau entgegengesetzt?" }]
          .filter((m) => Math.abs(m.value - antwort) > 0.2),
      })],
        "Bestimme zuerst die Phasenverschiebung. Zeichne die Zeiger aneinander und berechne die Länge der Verbindung.",
        `Die Phasenverschiebung ist ${delta}°.\n$s_{res} = \\sqrt{${a}^2 + ${b}^2 + 2\\cdot ${a}\\cdot ${b}\\cdot\\cos(${delta}^\\circ)}$\n${zg(antwort, "cm")}`),
      groesseSchritt(`Nun wird die Verzögerung geändert, die Periodendauer ist $T = ${T}\\,\\mathsf{ms}$. Um welche kleinste Zeit muss die zweite Welle hinterherhinken, damit die Summe die Amplitude ${zg(r, "cm")} hat?`,
        dt, "ms", "$\\Delta t =$", ["ms", "s", "Hz"],
        "Suche zuerst die Phasenverschiebung, bei der die Zeiger zusammen diese Länge ergeben. Rechne den Winkel dann in eine Zeit um.",
        `$${r}^2 = ${a}^2 + ${b}^2 + 2\\cdot ${a}\\cdot ${b}\\cdot\\cos(\\Delta\\varphi)$ ergibt $\\Delta\\varphi = ${ziel}^\\circ$.\n$\\Delta t = \\frac{${ziel}^\\circ}{360^\\circ}\\cdot ${T}\\,\\mathsf{ms} = ${dt}\\,\\mathsf{ms}$`, 0.02,
        [[(T * (180 - ziel)) / 360, "Welcher Winkel im Zeigerbild ist die Phasenverschiebung: der zwischen den Zeigern vom selben Anfang oder der Innenwinkel im Dreieck?"],
          [T - dt, "Mit dieser Zeit stimmt die Länge auch. Gefragt ist aber die kleinste Zeit."], [T / 2, "Nach einer halben Periode sind die Wellen gegenphasig. Wie lang ist die Summe dann?"]]),
    ],
  };
};

// ---- welle-gangunterschied
const SORTEN = ["Maximum", "Minimum", "keins von beiden"];
const sorte = (f: number) => (Number.isInteger(f) ? 0 : Number.isInteger(f * 2) ? 1 : 2);
const SORTE_GRUND = [
  "Beim Maximum passen ganze Wellenlängen in den Gangunterschied. Wie viele sind es hier?",
  "Beim Minimum bleibt eine halbe Wellenlänge übrig. Ist das hier so?",
  "Nur wenn der Gangunterschied weder ganze noch halbe Wellenlängen ergibt, ist es keins von beiden. Teile durch die Wellenlänge.",
];

const gang1: Gen = (rng) => {
  const lambda = pick(rng, [2, 4, 6, 8, 10]);
  const faktoren = shuffled(rng, [pick(rng, [0, 1, 2, 3]), pick(rng, [0.5, 1.5, 2.5]), pick(rng, [0.25, 1.25, 1.75, 2.25]), pick(rng, [4, 5, 3.5, 4.5])]);
  const zeilen: Inline[][][] = faktoren.map((f) => {
    const s = sorte(f);
    return [[`${de(rund(f * lambda, 6))} cm`], [selectGap(rng, SORTEN[s]!, SORTEN.flatMap((t, i) => (i === s ? [] : [{ text: t, grund: SORTE_GRUND[i]! }])))]];
  });
  return {
    intro: intro(`Zwei Lautsprecher schwingen im Gleichtakt und senden Wellen mit $\\lambda = ${lambda}\\,\\mathsf{cm}$ aus. An vier Punkten kennst du den Gangunterschied.`),
    steps: [step("Entsteht an dem Punkt ein Maximum, ein Minimum oder keins von beiden?", [tabelle(["Gangunterschied", "Ergebnis"], zeilen)],
      "Wie viele Wellenlängen passen in jeden Gangunterschied?",
      faktoren.map((f) => `${de(rund(f * lambda, 6))} cm sind ${de(f)} mal die Wellenlänge: ${SORTEN[sorte(f)]!}`).join("\n"))],
  };
};

const DREIECKE: [number, number, number][] = [[4, 3, 5], [8, 6, 10], [12, 5, 13], [15, 8, 17], [3, 4, 5], [6, 8, 10], [5, 12, 13], [24, 7, 25], [2, 1.5, 2.5], [6, 2.5, 6.5], [9, 12, 15], [8, 15, 17]];
const GANG_WAHL = ["ein Maximum", "ein Minimum", "keins von beiden"];
const gang2: Gen = (rng) => {
  for (;;) {
    const [a, b, c] = pick(rng, DREIECKE);
    const ds = rund(c - a, 6);
    // Gangunterschied in Vierteln der Wellenlänge: gerade = Maximum oder Minimum, ungerade = keins von beiden
    const viertel = rng() < 0.3 ? pick(rng, [1, 3, 5, 7]) : pick(rng, [2, 4, 6, 8, 10]);
    const lambda = rund((4 * ds) / viertel, 6);
    if (lambda > 4 || Math.abs(lambda * 1000 - Math.round(lambda * 1000)) > 1e-6) continue;
    const art = viertel % 4 === 0 ? 0 : viertel % 4 === 2 ? 1 : 2;
    const bild: Content = {
      t: "coord", xMin: -1, xMax: a + 2, yMin: -1, yMax: b + 2, xStep: 1, yStep: 0.5, grid: false, yAxis: false, yNumbers: false, xTicks: [], xLabel: " ",
      lines: [{ points: [[0, 0], [a, 0]], color: "g1" }, { points: [[0, b], [a, 0]], color: "g2" }, { points: [[0, 0], [0, b]], color: "aux", dashed: true }],
      points: [{ at: [0, 0], label: "S₁", place: "s" }, { at: [0, b], label: "S₂", place: "n" }, { at: [a, 0], label: "P", place: "s" }],
    };
    const gruende = [
      "Teile den Gangunterschied durch die Wellenlänge. Kommt eine ganze Zahl heraus?",
      "Teile den Gangunterschied durch die Wellenlänge. Bleibt genau eine halbe übrig?",
      "Teile den Gangunterschied durch die Wellenlänge. Ist das Ergebnis weder ganz noch genau halb?",
    ];
    return {
      intro: intro(`Zwei Lautsprecher $S_1$ und $S_2$ stehen ${zg(b, "m")} voneinander. Der Punkt P liegt ${zg(a, "m")} senkrecht vor $S_1$. Beide Lautsprecher schwingen im Gleichtakt mit $\\lambda = ${zahlText(lambda).replace(",", "{,}")}\\,\\mathsf{m}$.`),
      steps: [
        step("Wie weit ist es von $S_2$ zum Punkt P?", [bild, groesseKnoten(c, "m", "$s_2 =$", ["m", "cm", "s"], 0.005,
          [[a + b, "Der Weg läuft schräg und nicht über die Ecke. Wie rechnest du die schräge Seite aus?"], [a * a + b * b, "Das ist erst das Quadrat der Strecke. Was fehlt noch?"]])],
          "Die Lautsprecher und P bilden ein rechtwinkliges Dreieck. Welche Seite liegt dem rechten Winkel gegenüber?", `$s_2 = \\sqrt{${de(a).replace(",", "{,}")}^2 + ${de(b).replace(",", "{,}")}^2}\\,\\mathsf{m}$\n${zg(c, "m")}`),
        groesseSchritt("Wie groß ist der Gangunterschied bei P?", ds, "m", "$\\Delta s =$", ["m", "cm", "s"],
          "Vergleiche die beiden Wege zum Punkt P.", `$\\Delta s = s_2 - s_1$\n${zg(ds, "m")}`, 0.01,
          [[c + a, "Gesucht ist der Unterschied der beiden Wege, nicht ihre Summe."], [c - b, "Welche zwei Strecken führen von den Lautsprechern zu P?"]]),
        step("Was misst ein Mikrofon bei P?", [wahl(rng, GANG_WAHL[art]!, GANG_WAHL.flatMap((t, i) => (i === art ? [] : [{ text: t, grund: gruende[i]! }])))],
          "Wie viele Wellenlängen passen in den Gangunterschied?", `$\\frac{\\Delta s}{\\lambda} = ${zahlText(viertel / 4).replace(",", "{,}")}$: ${GANG_WAHL[art]!}.`),
      ],
    };
  }
};

const gang3: Gen = (rng) => {
  const [f, lambda] = pick(rng, [[170, 2], [340, 1], [680, 0.5], [850, 0.4], [1700, 0.2], [425, 0.8], [136, 2.5], [1360, 0.25]] as const);
  const halbe = between(rng, 1, 6);
  const K = between(rng, Math.ceil(halbe / 2), 5);
  const d = rund((K + pick(rng, [0.25, 0.4, 0.6, 0.75])) * lambda, 6);
  const ds = rund((halbe * lambda) / 2, 6);
  const s1 = Math.max(pick(rng, [3, 4, 5, 6]), Math.ceil((d - ds) / 2) + 1);
  const s2 = rund(s1 + ds, 6);
  const name = (n: number) => (n % 2 === 0 ? `Maximum ${n / 2}. Ordnung` : `Minimum mit $k = ${(n - 1) / 2}$`);
  // Maximum und Minimum mit derselben Zahl stehen immer zur Wahl; wo die richtige Stufe im Fenster liegt, wechselt
  const partner = halbe % 2 === 0 ? halbe + 1 : halbe - 1;
  const unten = Math.min(halbe, partner);
  const start = pick(rng, [unten - 2, unten - 1, unten].filter((x) => x >= 0));
  const andere = [start, start + 1, start + 2, start + 3].filter((n) => n !== halbe).map((n) => ({
    text: name(n),
    grund: n % 2 !== halbe % 2
      ? "Schau auf deine Zahl der Wellenlängen: Ist sie ganz oder halb? Was bedeutet das?"
      : halbe % 2 === 0
        ? "Die Art passt, die Ordnung noch nicht. Bei Maxima gilt Δs = k · λ. Welches k gehört zu deiner Zahl?"
        : "Die Art passt, das k noch nicht. Bei Minima gilt Δs = (k + 1/2) · λ. Welches k gehört zu deiner Zahl?",
  }));
  return {
    intro: intro(`Zwei Lautsprecher im Abstand ${zg(d, "m")} schwingen im Gleichtakt mit $f = ${f}\\,\\mathsf{Hz}$, die Schallgeschwindigkeit ist $340\\,\\mathsf{m/s}$. Zum Punkt P sind es ${zg(s1, "m")} und ${zg(s2, "m")}.`),
    steps: [
      groesseSchritt("Wie lang ist die Wellenlänge?", lambda, "m", "$\\lambda =$", ["m", "cm", "Hz"],
        "Wie weit läuft der Schall, während eine Schwingung abläuft?", `$\\lambda = \\frac{c}{f}$\n${zg(lambda, "m")}`, 0.01,
        [[f / 340, "Die Wellenlänge ist die Strecke je Schwingung. Was teilst du durch was?"], [340 * f, "Bei höherer Frequenz wird die Welle kürzer. Passt malnehmen dazu?"]]),
      zahlSchritt("Wie viele Wellenlängen passen in den Gangunterschied bei P?", ["$\\frac{\\Delta s}{\\lambda} =$ ", zahlGap(halbe / 2, { tolerance: 0.01, ...zahlFehler(halbe / 2, 0.05, [[ds, "Das ist der Gangunterschied in Metern. Wie oft passt die Wellenlänge hinein?"], [2 / halbe, "Was steht oben im Bruch: der Gangunterschied oder die Wellenlänge?"]]) })],
        "Bestimme zuerst den Unterschied der beiden Wege.", `$\\Delta s = ${zahlText(ds).replace(",", "{,}")}\\,\\mathsf{m}$ und $\\frac{\\Delta s}{\\lambda} = ${zahlText(halbe / 2).replace(",", "{,}")}$`),
      step("Was liegt bei P?", [wahl(rng, name(halbe), andere)],
        "Maxima haben ganze Vielfache der Wellenlänge, Minima liegen dazwischen mit $(k+\\tfrac{1}{2})\\cdot\\lambda$.", `$\\Delta s = ${zahlText(halbe / 2).replace(",", "{,}")}\\cdot\\lambda$: ${name(halbe)}.`),
      zahlSchritt("Welche höchste Ordnung kann ein Maximum in der Umgebung der Lautsprecher überhaupt haben?", ["$k_{max} =$ ", zahlGap(K, { mistakes: [{ value: K + 1, message: "Der Gangunterschied kann nie größer als der Abstand der Lautsprecher werden. Passt diese Ordnung noch hinein?" }] })],
        "Wie groß kann der Gangunterschied höchstens sein? Vergleiche mit dem Abstand der Lautsprecher.", `Der Gangunterschied ist höchstens so groß wie der Abstand: $\\Delta s \\le ${zahlText(d).replace(",", "{,}")}\\,\\mathsf{m}$. Die höchste Ordnung ist die größte ganze Zahl $k$ mit $k\\cdot\\lambda \\le ${zahlText(d).replace(",", "{,}")}\\,\\mathsf{m}$, also ${K}.`),
    ],
  };
};

// ---- welle-intensitaet
const faktorText = (v: number) => (v >= 1 ? `das ${Math.round(v)}-Fache` : `das $\\frac{1}{${Math.round(1 / v)}}$-Fache`);

const intensitaet1: Gen = (rng) => {
  const k = pick(rng, [2, 3, 4, 5, 1 / 2, 1 / 3, 1 / 4, 1 / 5]);
  const rueck = rng() < 0.4;
  const richtig = rueck ? k : k * k;
  const kandidaten: [number, string][] = rueck
    ? [[k * k, "So stark ändert sich die Intensität. Ändert sich die Amplitude genauso stark?"],
      [1 / k, "Das ist der Kehrwert. Wird die Amplitude größer oder kleiner, wenn sich die Intensität so ändert?"],
      [(k * k) ** 2, "Du hast noch einmal quadriert. In welche Richtung rechnest du hier: zur Intensität hin oder von ihr weg?"],
      [1, "Kann die Amplitude gleich bleiben, wenn sich die Intensität ändert?"]]
    : [[k, "So stark ändert sich die Amplitude. Wächst die Intensität im selben Maß wie die Amplitude?"],
      [1 / k, "Das ist der Kehrwert. Wird die Welle bei dieser Änderung stärker oder schwächer?"],
      [1 / (k * k), "Die Richtung ist vertauscht. Wird die Amplitude größer oder kleiner, und was folgt daraus für die Intensität?"],
      [1, "Kann die Intensität gleich bleiben, wenn sich die Amplitude ändert?"]];
  const falsche = kandidaten.filter(([v], i) => Math.abs(v - richtig) > 1e-9 && kandidaten.findIndex(([w]) => Math.abs(w - v) < 1e-9) === i).map(([v, grund]) => ({ text: faktorText(v), grund }));
  const frage = rueck
    ? `Die Intensität einer Welle wird auf ${faktorText(k * k)} geändert. Auf welches Vielfache ändert sich die Amplitude?`
    : `Die Amplitude einer Welle wird auf ${faktorText(k)} geändert. Auf welches Vielfache ändert sich die Intensität?`;
  const laengen = pickN(rng, [1, 2, 3, 4, 5], 3);
  const sortiert = [...laengen].sort((a, b) => a - b);
  const namen = (l: number) => `$Z_${laengen.indexOf(l) + 1}$`;
  return {
    intro: intro("Du veränderst eine Welle und vergleichst danach drei Zeiger."),
    steps: [
      step(frage, [wahl(rng, faktorText(richtig), falsche)], "Wie hängen Amplitude und Intensität zusammen?",
        rueck ? `Die Amplitude geht quadratisch ein, hier braucht es die Wurzel: ${faktorText(k)}.` : `Die Intensität ist proportional zum Quadrat: ${faktorText(k * k)}.`),
      step("Ordne die drei Zeiger nach ihrer Intensität.", [
        zeigerBild(5, laengen.map((l, i) => pfeil(`Z_${i + 1}`, [0, 0], l, 30 + 120 * i, ((i % 3) + 1) as 1 | 2 | 3))),
        ordnen(rng, sortiert.map((l) => `Zeiger ${namen(l)}`), "von der kleinsten zur größten Intensität"),
      ], "Vergleiche die Längen der Zeiger. Die Richtung spielt für die Intensität keine Rolle.", `Ein längerer Zeiger bedeutet eine größere Intensität. Von klein nach groß:\n${sortiert.map(namen).join(", ")}`),
    ],
  };
};

const PAARE: [number, number][] = [[2, 1], [2, 3], [2, 4], [2, 5], [4, 1], [4, 2], [4, 3], [4, 5], [4, 6], [5, 3], [5, 4], [2, 6], [5, 2], [1, 3]];
const intensitaet2: Gen = (rng) => {
  const [a0, a] = pick(rng, PAARE);
  const v = rund((a / a0) ** 2, 6);
  const radius = Math.max(a0, a, 5);
  const x = pick(rng, [4, 9, 16, 0.25].filter((w) => Math.abs(w - v) > 1e-9));
  const a2 = rund(a0 * Math.sqrt(x), 6);
  return {
    intro: intro("Zwei Zeiger gehören zu zwei Wellen. Ein Kästchen ist eine Längeneinheit."),
    steps: [
      step("Wievielmal so groß ist die Intensität der Welle mit $Z$ verglichen mit der mit $Z_0$?",
        [zeigerBild(radius, [pfeil("Z_0", [0, 0], a0, 0, 1), pfeil("Z", [0, 0], a, 90, 3)]), { t: "text", parts: ["$\\frac{I}{I_0} =$ ", zahlGap(v, {
          relTolerance: 0.02, decimal: true,
          mistakes: [{ value: rund(a / a0, 6), message: "Das ist das Verhältnis der Längen. Wie geht die Länge in die Intensität ein?" }],
        })] }],
        "Lies beide Längen ab und bilde das Verhältnis. Die Intensität hängt vom Quadrat ab.", `$\\frac{I}{I_0} = \\left(\\frac{${a}}{${a0}}\\right)^2 = ${zahlText(v).replace(",", "{,}")}$`),
      zahlSchritt(`Eine dritte Welle hat die Intensität $I = ${zahlText(x).replace(",", "{,}")}\\cdot I_0$. Wie lang ist ihr Zeiger?`, ["Länge: ", zahlGap(a2, {
        relTolerance: 0.02, decimal: true,
        mistakes: [{ value: rund(a0 * x, 6), message: "Die Länge wächst nicht so stark wie die Intensität. Welche Rechnung macht das Quadrat rückgängig?" }],
      })],
        "Welche Zahl gibt quadriert den Faktor der Intensität?", `Die Länge ändert sich mit der Wurzel: $\\sqrt{${zahlText(x).replace(",", "{,}")}}\\cdot ${a0} = ${zahlText(a2).replace(",", "{,}")}$`),
    ],
  };
};

const FAELLE: [number, number][] = [[2, 0], [3, 0], [4, 0], [2, 60], [2, 90], [2, 120], [2, 180], [3, 60], [3, 90], [3, 120], [4, 60], [4, 90]];
const ZAHLWORT = ["", "", "Zwei", "Drei", "Vier"];
const intensitaet3: Gen = (rng) => {
  const [n, delta] = pick(rng, FAELLE);
  const l = pick(rng, [2, 3]);
  let p: [number, number] = [0, 0];
  const kette: PfeilAnzeige[] = [];
  for (let i = 0; i < n; i++) {
    const z = pfeil(`Z_${i + 1}`, p, l, i * delta, ((i % 3) + 1) as 1 | 2 | 3);
    kette.push(z);
    p = [rund(p[0] + z.dx, 6), rund(p[1] + z.dy, 6)];
  }
  const res: [number, number] = [p[0], p[1]];
  const laenge = Math.hypot(res[0], res[1]);
  const verh = rund((res[0] ** 2 + res[1] ** 2) / (l * l), 4);
  const radius = Math.min(12, Math.ceil(n * l * (delta === 0 ? 1 : 0.8)) + 1);
  const erste: Step = verh > 1e-6
    ? step("Zeichne den resultierenden Zeiger $Z_{res}$ der Kette.",
      [zeigerKnoten(radius, [{ name: "Z_res", von: [0, 0], dx: rund(res[0], 6), dy: rund(res[1], 6), fest: true }], kette)],
      "Wo endet die Kette? Verbinde den Mittelpunkt mit diesem Ende.", "$Z_{res}$ geht vom Mittelpunkt zum Ende der Kette.")
    : step("Die Zeiger sind aneinandergehängt. Wie viele Kästchen lang ist der resultierende Zeiger?",
      [zeigerBild(radius, kette), { t: "text", parts: ["Länge: ", zahlGap(0, { mistakes: [{ value: n * l, message: "So lang wäre er, wenn alle Zeiger in dieselbe Richtung zeigten. Wo endet die Kette hier?" }] })] }],
      "Wo beginnt die Kette, und wo endet sie?", "Die Kette endet wieder am Anfang. Der resultierende Zeiger hat die Länge 0.");
  // Deutung: Wo bleibt die Energie?
  const gleich = Math.abs(verh - n) < 1e-6;
  const [richtig, falsche]: [string, Falsch[]] = gleich
    ? ["Hier kommt so viel an wie von allen Wellen zusammen, anderswo kann es mehr oder weniger sein.", [
      { text: "An jeder Stelle, an der sich die Wellen treffen, ist die Intensität so groß.", grund: "Ändert sich der Phasenunterschied, wenn du den Ort wechselst?" },
      { text: "Ein Teil der Energie ist bei der Überlagerung verschwunden.", grund: "Vergleiche dein Verhältnis mit der Anzahl der Wellen. Fehlt hier etwas?" },
      { text: "Durch die Überlagerung ist zusätzliche Energie entstanden.", grund: "Vergleiche dein Verhältnis mit der Anzahl der Wellen. Ist hier mehr als vorher?" },
    ]]
    : verh > n
      ? ["Anderswo kommt dafür weniger an, insgesamt bleibt die Energie gleich.", [
        { text: "Durch die Überlagerung entsteht zusätzliche Energie.", grund: "Die Quellen geben nicht mehr ab als vorher. Woher soll die Energie kommen?" },
        { text: "An jeder Stelle, an der sich die Wellen treffen, kommt so viel an.", grund: "Ändert sich der Phasenunterschied, wenn du den Ort wechselst?" },
        { text: "Jede einzelne Welle wird durch die anderen dauerhaft stärker.", grund: "Was passiert mit einer Welle, nachdem sie eine andere durchquert hat?" },
      ]]
      : ["Anderswo kommt dafür mehr an, insgesamt bleibt die Energie gleich.", [
        { text: "Ein Teil der Energie wird bei der Überlagerung vernichtet.", grund: "Kann Energie verschwinden? Wo könnte sie ankommen?" },
        { text: "An jeder Stelle, an der sich die Wellen treffen, kommt so wenig an.", grund: "Ändert sich der Phasenunterschied, wenn du den Ort wechselst?" },
        { text: "Die Wellen schwächen sich dauerhaft und laufen kraftlos weiter.", grund: "Was passiert mit einer Welle, nachdem sie eine andere durchquert hat?" },
      ]];
  const fehler = zahlFehler(verh, 0.1, [[n, "So wäre es, wenn sich die Intensitäten einfach addierten. Was addiert sich hier zuerst?"], [laenge / l, "Das ist das Verhältnis der Längen. Wie geht die Länge in die Intensität ein?"]]
    .filter(([v]) => Math.abs(v as number - verh) > 0.25) as Fehl[]);
  return {
    intro: intro(`${ZAHLWORT[n]} gleich starke Wellen treffen aufeinander, jeder Zeiger ist ${l} Kästchen lang. ${delta === 0 ? "Alle sind in Phase." : `Jede Welle ist um ${delta}° gegenüber der vorigen verschoben.`}`),
    steps: [
      erste,
      step(`${verh > 1e-6 ? `Der Summenzeiger ist genau ${zahlText(laenge, 2)} Kästchen lang. ` : ""}Wievielmal so groß ist die Intensität der Summe wie die einer einzelnen Welle?`,
        [zeigerBild(radius, kette), { t: "text", parts: ["$\\frac{I_{res}}{I_1} =$ ", zahlGap(rund(verh, 3), { tolerance: 0.25, ...fehler })] }],
        "Vergleiche die Längen: Wie lang ist die Summe gegenüber einem einzelnen Zeiger?", `Die Länge der Summe ist ${zahlText(laenge, 3)} Kästchen.\n$\\frac{I_{res}}{I_1} = ${zahlText(verh, 3).replace(",", "{,}")}$`),
      step("Vergleiche dein Ergebnis mit der Anzahl der Wellen. Was folgt für die Energie?", [wahl(rng, richtig, falsche)],
        "Die Quellen geben immer gleich viel Energie ab. Ist der Phasenunterschied überall derselbe?",
        gleich ? "An diesem Ort ist die Intensität gerade die Summe der einzelnen. An Orten mit anderem Phasenunterschied ist sie größer oder kleiner." : "Die Energie wird nur anders verteilt. Insgesamt bleibt sie erhalten."),
    ],
  };
};

export const welleABlocks: BlockDef[] = [
  block("welle-arten", arten1, arten2, arten3),
  block("welle-entstehung", entstehung1, entstehung2, entstehung3, { 2: "wtr", 3: "wtr" }),
  block("welle-groessen", groessen1, groessen2, groessen3, { 2: "wtr", 3: "wtr" }),
  block("welle-gleichung", gleichung1, gleichung2, gleichung3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("welle-zeigerkette", kette1, kette2, kette3, { 3: "wtr" }),
  block("welle-superposition", superposition1, superposition2, superposition3, { 3: "wtr" }),
  block("welle-gangunterschied", gang1, gang2, gang3, { 2: "wtr", 3: "wtr" }),
  block("welle-intensitaet", intensitaet1, intensitaet2, intensitaet3, { 2: "wtr", 3: "wtr" }),
];
