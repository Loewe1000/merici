// Physik 5, Kapitel 3 Optik, offene Blöcke zu Spiegeln (3.4) und Brechung (3.5):
// optik-spiegelbild-konstruktion, optik-spiegel-alltag, optik-brechung-diagramm, optik-brechung-alltag. Rein qualitativ.
import type { BlockDef, Content, Level, Punkt2, Rng, StrahlFehler, StrahlGap, StrahlSzene, StrahlZiel } from "../types";
import { bisRand, faecher, richtung } from "../physik/strahlen";
import { aufgabe, block, zuordnen, type Gen } from "./phy5-kit";
import { de, flipP, fragen, frageSchritt, luecken, pick, rp, sample, satzAus, shuffled, step, strahlBild, strahlGap, wahl, zahl, type Frage, type Teil } from "./phy5-optik-kit";

type Linie = NonNullable<StrahlSzene["linien"]>[number];

// ---------------------------------------------------------------------------
// Hilfen für Reflexion am ebenen Spiegel

/** typische Fehler beim Zeichnen eines reflektierten Strahls mit einfallender Richtung d */
function fehlerReflexion(ziel: number, d: Punkt2): StrahlFehler[] {
  const w = (v: Punkt2) => richtung(v[0], v[1]);
  return [
    { ziel, winkel: faecher(w(d), 8), message: "Dein Strahl geht geradeaus durch den Spiegel. Am Spiegel wird das Licht zurückgeworfen, es läuft nicht hindurch.", tag: "geradeaus" },
    { ziel, winkel: faecher(w([-d[0], -d[1]]), 8), message: "Dein Strahl läuft denselben Weg zurück. Das geschieht nur bei senkrechtem Auftreffen.", tag: "zurück" },
  ];
}

const spiegelV = (a: number, b: number, name: string | null = "Spiegel"): Linie => ({ von: [8, a], bis: [8, b], art: "spiegel", ...(name ? { name } : {}) });

/** Aussagen zum Bild im Spiegel (für Folgefragen); fragt nie ab, was der Schritt davor gerade gezeichnet hat */
const BILD_FRAGEN: Frage[] = [
  { frage: "Kann man das Spiegelbild auf einem Schirm hinter dem Spiegel auffangen?", richtig: "Nein, das Licht kommt dort nicht an.", falsch: [{ text: "Ja, man sieht es dort genauso gut.", grund: "Kommt hinter dem Spiegel Licht an? Wohin wirft der Spiegel das Licht?" }, { text: "Ja, aber nur in einem ganz dunklen Raum.", grund: "Auch im Dunkeln läuft das Licht nicht hinter den Spiegel." }], hint: "Läuft das Licht wirklich hinter den Spiegel?" },
  { frage: "Du rückst die Lampe näher an den Spiegel. Was geschieht mit ihrem Spiegelbild?", richtig: "Es rückt auch näher an den Spiegel.", falsch: [{ text: "Es bleibt an seinem Platz hinter dem Spiegel.", grund: "Wie weit hinter dem Spiegel liegt das Bild, wenn die Lampe 2 Kästchen davor steht, und wie weit, wenn sie nur 1 Kästchen davor steht?" }, { text: "Es rückt weiter vom Spiegel weg.", grund: "Vergleiche den Abstand der Lampe vom Spiegel mit dem Abstand des Bildes. Was passiert mit dem Bild, wenn die Lampe näher kommt?" }], hint: "Wie weit ist die Lampe vom Spiegel entfernt, und wie weit liegt ihr Bild hinter dem Spiegel, wenn sie 3 Kästchen davor steht?" },
  { frage: "Woher scheint das Licht zu kommen, das der Spiegel in dein Auge wirft?", richtig: "von einem Punkt hinter dem Spiegel", falsch: [{ text: "vom Spiegel selbst, denn er leuchtet hell", grund: "Der Spiegel leuchtet nicht selbst. Er wirft nur Licht zurück." }, { text: "von einem Punkt vor dem Spiegel", grund: "Das Auge denkt, das Licht käme geradlinig von hinten aus dem Spiegel. Dort scheint das Bild zu liegen." }], hint: "Das Auge denkt, das Licht käme geradlinig. Wohin verlängert es den Strahl?" },
];
/** Stufe 1 fragt nach dem Schirm und nach dem Ort des Lichts, Stufe 2 nach dem Abstand und der Größe des Bildes (keine Frage in beiden Stufen) */
const BILD_FRAGEN_1 = [BILD_FRAGEN[0]!, BILD_FRAGEN[2]!];
const BILD_FRAGEN_2: Frage[] = [
  BILD_FRAGEN[1]!,
  { frage: "Du stehst 2 m vor einem ebenen Spiegel. Wie weit bist du von deinem Spiegelbild entfernt?", richtig: "4 m", falsch: [{ text: "2 m", grund: "Das ist nur der Abstand zum Spiegel. Wie weit liegt das Bild hinter dem Spiegel, und wie weit ist es dann von dir?" }, { text: "1 m", grund: "Das Bild liegt nicht vor dem Spiegel, sondern dahinter. Wie weit hinter dem Spiegel?" }], hint: "Wie weit bist du vom Spiegel entfernt, und wie weit liegt das Bild hinter ihm?" },
  { frage: "Wie groß ist dein Spiegelbild im ebenen Spiegel?", richtig: "genauso groß wie du", falsch: [{ text: "kleiner, weil es weiter weg ist", grund: "Denke an dein Spiegelbild im Flur: Wirkt es winzig, wenn du weit vom Spiegel wegtrittst?" }, { text: "größer, weil es hinter dem Spiegel liegt", grund: "Denke an dein Spiegelbild im Flur: Wirkt es riesig, so wie durch eine Lupe?" }], hint: "Denke an dein Spiegelbild im Flur. Wie groß wirkt es im Vergleich zu dir?" },
];

// ---------------------------------------------------------------------------
// optik-spiegelbild-konstruktion

interface SichtObjekt { name: string; x: number; y: number }

/** Sichtbarkeit von P im senkrechten Spiegel bei x = 8 (Spanne a bis b) für ein Auge E: y des Auftreffpunkts, oder null */
function aufMitte(E: Punkt2, P: Punkt2): number {
  const Pb: Punkt2 = [16 - P[0], P[1]];
  const t = (8 - Pb[0]) / (E[0] - Pb[0]);
  return Pb[1] + t * (E[1] - Pb[1]);
}

function spiegelbildKonstruktion(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const waag = rng() < 0.4;
    const d = waag ? zahl(rng, 1.5, 3.5, 0.5) : zahl(rng, 2, 5, 0.5);
    const q = waag ? zahl(rng, 4, 12, 0.5) : zahl(rng, 2, 8, 0.5);
    const S: Punkt2 = waag ? [q, 5 + d] : [8 - d, q], Sb: Punkt2 = waag ? [q, 5 - d] : [8 + d, q];
    const lot: Punkt2 = waag ? [q, 5] : [8, q];
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      linien: [waag ? { von: [1.5, 5], bis: [14.5, 5], art: "spiegel", name: "Spiegel" } : spiegelV(0.8, 9.2), { von: S, bis: lot, art: "hilfe" }],
      punkte: [{ x: S[0], y: S[1], name: "S", art: "lampe" }],
      anker: [Sb],
    };
    const draw: StrahlGap = { gap: "strahlengang", ziele: [], punkte: [{ name: "S′", x: Sb[0], y: Sb[1] }], tolPunkt: 0.7, punktHinweis: "Zähle die Kästchen von S bis zum Spiegel. Wie viele sind es auf der anderen Seite des Spiegels? Und auf welcher Linie liegt S′?", loesung: { strahlen: [{ pfad: [lot, Sb], gestrichelt: true, farbe: "grau", ohnePfeil: true }] } };
    const setze = step("Die Lampe S steht vor dem Spiegel. Tippe dorthin, wo ihr Spiegelbild S′ liegt.", [strahlGap(szene, draw)], "Gehe auf der gestrichelten Linie durch den Spiegel und noch einmal genauso weit weiter.", "Das Spiegelbild liegt auf der Linie senkrecht zum Spiegel und genauso weit hinter dem Spiegel, wie die Lampe davor steht.");
    return aufgabe("Ein Gegenstand steht vor einem ebenen Spiegel.", [setze, frageSchritt(rng, pick(rng, BILD_FRAGEN_1))], `konstr 1 ${waag} ${d} ${q}`);
  }
  if (level === 2) {
    const d = pick(rng, [3, 4, 5]), yS = zahl(rng, 4, 6, 0.5);
    const k1 = pick(rng, [1, 1.5, 2]), k2 = pick(rng, [-2, -1.5, -1]);
    const S: Punkt2 = [8 - d, yS], M1: Punkt2 = [8, yS + k1], M2: Punkt2 = [8, yS + k2], Sb: Punkt2 = [8 + d, yS];
    const E1 = bisRand(M1, [-d, k1], 16, 10, 1), E2 = bisRand(M2, [-d, k2], 16, 10, 1);
    const ziele: StrahlZiel[] = [{ name: "Strahl ab M₁", pfad: [M1, E1] }, { name: "Strahl ab M₂", pfad: [M2, E2] }];
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      linien: [spiegelV(0.8, 9.2, null)],
      texte: [{ x: 7.4, y: 0.4, text: "Spiegel", ausrichtung: "end" }],
      strahlen: [{ pfad: [S, M1] }, { pfad: [S, M2] }],
      punkte: [{ x: S[0], y: S[1], name: "S", art: "lampe" }, { x: M1[0], y: M1[1], name: "M₁", art: "punkt" }, { x: M2[0], y: M2[1], name: "M₂", art: "punkt" }],
      anker: [M1, M2],
    };
    const draw: StrahlGap = {
      gap: "strahlengang", ziele, punkte: [{ name: "S′", x: Sb[0], y: Sb[1] }], tolPunkt: 0.75, tolWinkel: 7,
      fehler: [...fehlerReflexion(0, [d, k1]), ...fehlerReflexion(1, [d, k2])],
      regel: "Wohin würde ein Ball springen, der an dieser Stelle auf den Spiegel trifft?",
      punktHinweis: "Verlängere beide reflektierten Strahlen rückwärts hinter den Spiegel. Wo treffen sie sich?",
      loesung: { strahlen: [{ pfad: [M1, E1], farbe: 2 }, { pfad: [M2, E2], farbe: 2 }, { pfad: [M1, Sb], gestrichelt: true, farbe: "grau", ohnePfeil: true }, { pfad: [M2, Sb], gestrichelt: true, farbe: "grau", ohnePfeil: true }] },
    };
    const z = step("Von der Lampe S laufen zwei Strahlen zum Spiegel. Zeichne beide reflektierten Strahlen. Tippe danach den Bildpunkt S′ hinter dem Spiegel an.",
      [strahlGap(szene, draw)], "Der Strahl springt vom Spiegel zurück, wie ein Ball. Verlängere beide Strahlen rückwärts durch den Spiegel.", "Die beiden reflektierten Strahlen laufen auseinander. Ihre Verlängerungen hinter dem Spiegel treffen sich im Bildpunkt S′.");
    return aufgabe(null, [z, ...fragen(rng, BILD_FRAGEN_2, 1)], `konstr 2 ${d} ${yS} ${k1} ${k2}`);
  }
  // Stufe 3: Sichtbereich
  for (let i = 0; i < 2000; i++) {
    const a = pick(rng, [3, 3.5, 4]), b = a + pick(rng, [2.5, 3, 3.5]);
    const E: Punkt2 = [pick(rng, [2, 2.5, 3]), zahl(rng, 4, 6, 0.5)];
    const kand: SichtObjekt[] = ["A", "B", "C", "D"].map((name) => ({ name, x: zahl(rng, 3, 6.5, 0.5), y: zahl(rng, 1, 9, 0.5) }));
    if (new Set(kand.map((k) => `${k.x}|${k.y}`)).size < 4) continue;
    if (kand.some((k, j) => kand.some((q, m) => m > j && Math.hypot(k.x - q.x, k.y - q.y) < 1.8))) continue; // Beschriftungen der Punkte verdecken sich sonst
    const yM = kand.map((k) => aufMitte(E, [k.x, k.y]));
    const sicht = yM.map((y) => (y >= a + 0.4 && y <= b - 0.4 ? 1 : y < a - 0.6 || y > b + 0.6 ? 0 : -1));
    if (sicht.includes(-1)) continue;
    const n = sicht.filter((s) => s === 1).length;
    if (n < 1 || n > 3) continue;
    if (kand.some((k) => Math.hypot(k.x - E[0], k.y - E[1]) < 1.2)) continue;
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      linien: [spiegelV(a, b, null)],
      texte: [{ x: 8.4, y: (a + b) / 2, text: "Spiegel", ausrichtung: "start" }],
      punkte: [{ x: E[0], y: E[1], name: "Auge", art: "punkt" }, ...kand.map((k) => ({ x: k.x, y: k.y, name: k.name, art: "punkt" as const }))],
    };
    const optionen = kand.map((k) => k.name);
    const ant = kand.flatMap((_, j) => (sicht[j] === 1 ? [j] : []));
    const multi = step("Das Auge schaut in den Spiegel. Welche Gegenstände kann es im Spiegel sehen?", [strahlBild(szene), { t: "choice", multiple: true, options: optionen, answer: ant, mistakes: kand.flatMap((_, j) => (sicht[j] === 0 ? [{ option: j, message: "Mindestens einer der angetippten Gegenstände ist im Spiegel nicht zu sehen. Suche zu jedem den Bildpunkt hinter dem Spiegel: Geht die Linie vom Auge zu ihm durch den Spiegel?" }] : [])) }],
      "Suche zu jedem Gegenstand den Bildpunkt hinter dem Spiegel. Geht die Linie vom Auge zum Bildpunkt durch den Spiegel?", `Sichtbar sind: ${ant.map((j) => kand[j]!.name).join(", ")}. Für diese geht die Linie vom Auge zum Bildpunkt durch den Spiegel.`);
    const j = pick(rng, ant);
    const P: Punkt2 = [kand[j]!.x, kand[j]!.y], M: Punkt2 = rp([8, yM[j]!]);
    const draw: StrahlGap = {
      gap: "strahlengang", ziele: [{ name: `${kand[j]!.name} → Spiegel → Auge`, pfad: [P, M, E], treffer: E }], tolPunkt: 0.8,
      regel: "Wohin muss das Licht vom Gegenstand am Spiegel zurückgeworfen werden, damit es ins Auge trifft?",
      loesung: { strahlen: [{ pfad: [P, M, E], farbe: 2 }] },
    };
    const zeichne = step(`Das Auge sieht Gegenstand ${kand[j]!.name} im Spiegel. Zeichne den Weg des Lichts von ${kand[j]!.name} über den Spiegel zum Auge: Tippe ${kand[j]!.name}, den Punkt auf dem Spiegel und das Auge an.`,
      [strahlGap(szene, draw)], "Der Auftreffpunkt liegt dort, wo die Linie vom Auge zum Bildpunkt den Spiegel kreuzt.", "Das Licht läuft von dem Gegenstand zum Spiegel und wird so zurückgeworfen, dass es ins Auge fällt.");
    return aufgabe("Ein Auge schaut in einen kleinen Spiegel.", [multi, zeichne], `konstr 3 ${a} ${b} ${E.join()} ${kand.map((k) => `${k.x}|${k.y}`).join()}`);
  }
  throw new Error("optik-spiegelbild-konstruktion: keine Sichtszene");
}

// ---------------------------------------------------------------------------
// optik-spiegel-alltag

const ALLTAG_PAARE: { links: string; rechts: string; grund: string }[] = [
  { links: "Rückstrahler am Fahrrad", rechts: "Macht das Rad im Scheinwerferlicht gut sichtbar.", grund: "Hat ein Rückstrahler eine Lampe? Woher kommt das Licht, das du an ihm siehst?" },
  { links: "Rückspiegel am Auto", rechts: "Zeigt, was hinter dem Auto geschieht.", grund: "Wohin schaut der Fahrer im Rückspiegel? Was will er dort sehen?" },
  { links: "Periskop", rechts: "Lässt dich über ein Hindernis hinwegsehen.", grund: "Was tun die beiden Spiegel im Periskop mit dem Licht? Wo ist dann das Hindernis?" },
  { links: "Spiegel im Badezimmer", rechts: "Zeigt ein seitenverkehrtes Bild von dir.", grund: "Wer schaut in einen Badezimmerspiegel, und was sieht er dort?" },
  { links: "Verkehrsspiegel an der Kreuzung", rechts: "Hilft dir an unübersichtlichen Stellen im Straßenverkehr.", grund: "Wo steht ein Verkehrsspiegel, und was sieht man in ihm um die Ecke?" },
  { links: "Katzenauge am Straßenrand", rechts: "Zeigt dem Fahrer nachts, wo die Straße verläuft.", grund: "Wann leuchtet ein Katzenauge auf, und wer schaut es an?" },
];
/** Frage zum Schritt davor: je Gegenstand eine, deren Antwort nicht im Lösungsweg der Zuordnung steht */
const ALLTAG_FRAGE: Record<string, Frage> = {
  "Rückstrahler am Fahrrad": { frage: "Warum leuchtet der Rückstrahler im Scheinwerferlicht hell auf?", richtig: "Er wirft das Licht der Scheinwerfer zurück.", falsch: [{ text: "Er hat eine kleine Lampe im Inneren des Gehäuses.", grund: "Ein Rückstrahler hat keine Lampe. Er wirft nur fremdes Licht zurück." }, { text: "Er wird am Tag von der Sonne aufgeladen.", grund: "Ein Rückstrahler speichert kein Licht. Er wirft nur zurück, was auf ihn fällt." }], hint: "Ein Rückstrahler hat zwei Spiegel in einem Winkel." },
  "Katzenauge am Straßenrand": { frage: "Warum leuchtet ein Katzenauge im Scheinwerferlicht hell auf?", richtig: "Es wirft das Licht der Scheinwerfer zurück.", falsch: [{ text: "Es hat eine kleine Lampe im Inneren.", grund: "Ein Katzenauge hat keine Lampe. Es wirft nur fremdes Licht zurück." }, { text: "Es leuchtet vom Tageslicht noch lange nach.", grund: "Ein Katzenauge speichert kein Licht. Es wirft nur zurück, was auf es fällt." }], hint: "Ein Katzenauge funktioniert wie ein Rückstrahler." },
  "Rückspiegel am Auto": { frage: "Was macht der Rückspiegel mit dem Licht des Autos hinter dir?", richtig: "Er wirft es in dein Auge.", falsch: [{ text: "Er verstärkt es auf das Doppelte.", grund: "Ein Spiegel verstärkt nichts. Er wirft das Licht nur zurück." }, { text: "Er lässt es hindurch.", grund: "Ein Spiegel lässt das Licht nicht hindurch, sonst sähest du nichts darin." }], hint: "Was geschieht mit Licht, das auf einen Spiegel fällt?" },
  "Periskop": { frage: "Wie lenkt das Periskop das Licht um?", richtig: "Zwei Spiegel lenken es zweimal um.", falsch: [{ text: "Ein Spiegel dreht es einmal um 180°.", grund: "Wie oft muss das Licht umgelenkt werden, damit es über das Hindernis hinweg in dein Auge kommt?" }, { text: "Das Licht biegt sich im Rohr.", grund: "Licht läuft immer geradeaus. Nur die Spiegel ändern seine Richtung." }], hint: "Wie oft trifft das Licht im Periskop auf einen Spiegel?" },
  "Spiegel im Badezimmer": { frage: "Warum siehst du im Badezimmerspiegel nichts von dir, wenn der Raum ganz dunkel ist?", richtig: "Es kommt kein Licht von dir, das der Spiegel zurückwerfen könnte.", falsch: [{ text: "Ein Spiegel zeigt nur etwas, wenn er selbst leuchtet.", grund: "Leuchtet ein Spiegel bei Licht selbst? Was wirft er zurück?" }, { text: "Im Dunkeln läuft das Licht nicht mehr geradeaus.", grund: "Licht läuft immer geradeaus, auch im Dunkeln. Woher käme das Licht, das der Spiegel zurückwirft?" }], hint: "Ein Spiegel wirft nur zurück, was auf ihn fällt." },
  "Verkehrsspiegel an der Kreuzung": { frage: "Wie hilft dir ein Verkehrsspiegel an einer Kurve?", richtig: "Er wirft das Licht anderer Autos in dein Auge.", falsch: [{ text: "Er sorgt dafür, dass die Autos langsamer fahren.", grund: "Ein Spiegel hat keinen Einfluss auf die Geschwindigkeit der Autos." }, { text: "Er leuchtet die ganze Kurve von selbst hell aus.", grund: "Ein Spiegel leuchtet nicht selbst. Er wirft nur Licht zurück, das auf ihn fällt." }], hint: "Ein Spiegel lenkt das Licht um." },
};

/** zwei Strahlen an zwei Spiegeln: Periskop (parallele Spiegel) oder Winkelspiegel (Rückstrahler) */
function zweiSpiegel(rng: Rng, art: "periskop" | "rueck") {
  const breite = 16, hoehe = 10;
  let ziele: StrahlZiel[], linien: Linie[], strahl: Punkt2[], punkte: StrahlSzene["punkte"], regelText: string, fehler: StrahlFehler[], loesungStrahlen: NonNullable<StrahlGap["loesung"]>["strahlen"], schluss: string, ctx: string;
  if (art === "periskop") {
    const flip = rng() < 0.4;
    const x = pick(rng, [3, 4, 5]), y1 = pick(rng, [2, 3]), y2 = pick(rng, [7, 8]), ex = pick(rng, [11, 12, 13]);
    const M1: Punkt2 = [x, y1], M2: Punkt2 = [x, y2], E: Punkt2 = [ex, y2], S: Punkt2 = [0.8, y1];
    const f = (p: Punkt2) => (flip ? flipP(p, breite) : p);
    // Spiegel 1 zeigt mit der spiegelnden Seite nach oben links (Rückseite unten rechts), Spiegel 2 nach unten rechts
    const l1: Linie = { von: f([x - 0.7, y1 - 0.7]), bis: f([x + 0.7, y1 + 0.7]), art: "spiegel" }, l2: Linie = { von: f([x + 0.7, y2 + 0.7]), bis: f([x - 0.7, y2 - 0.7]), art: "spiegel" };
    linien = [flip ? { ...l1, von: l1.bis, bis: l1.von } : l1, flip ? { ...l2, von: l2.bis, bis: l2.von } : l2];
    strahl = [f(S), f(M1)];
    punkte = [{ x: f(S)[0], y: S[1], name: "Gegenstand", art: "lampe" }, { x: f(E)[0], y: E[1], name: "Auge", art: "punkt" }];
    ziele = [{ name: "Spiegel 1 → Spiegel 2", pfad: [f(M1), f(M2)] }, { name: "Spiegel 2 → Auge", pfad: [f(M2), f(E)] }];
    fehler = [...fehlerReflexion(0, flip ? [-1, 0] : [1, 0]), ...fehlerReflexion(1, [0, 1])];
    loesungStrahlen = ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const }));
    regelText = "Wohin zeigt der Spiegel? Wohin springt der Strahl dann zurück, wie ein Ball an einer Wand?";
    schluss = "Das Licht wird zweimal umgelenkt und läuft dann in derselben Richtung weiter wie am Anfang, nur an einer anderen Stelle.";
    ctx = `periskop ${flip} ${x} ${y1} ${y2} ${ex}`;
  } else {
    let M1x = 8, sx = 2, sy = 6, y2 = 4;
    for (let i = 0; i < 200; i++) {
      M1x = pick(rng, [7, 8, 9]); sx = pick(rng, [1, 2, 3]); sy = pick(rng, [5, 6, 7]);
      const dx = M1x - sx, dy = sy - 2;
      y2 = 2 + (dy * (12 - M1x)) / dx;
      if (y2 >= 3 && y2 <= 7.5) break;
    }
    const dx = M1x - sx, dy = sy - 2;
    const M1: Punkt2 = [M1x, 2], M2: Punkt2 = rp([12, y2]), S: Punkt2 = [sx, sy];
    const E = bisRand(M2, [-dx, dy], breite, hoehe, 1);
    linien = [{ von: [5.5, 2], bis: [12, 2], art: "spiegel" }, { von: [12, 1.5], bis: [12, 8.5], art: "spiegel" }];
    strahl = [S, M1];
    punkte = [{ x: S[0], y: S[1], name: "Scheinwerfer", art: "lampe" }];
    ziele = [{ name: "Spiegel 1 → Spiegel 2", pfad: [M1, M2] }, { name: "ab Spiegel 2", pfad: [M2, E] }];
    fehler = [...fehlerReflexion(0, [dx, -dy]), ...fehlerReflexion(1, [dx, dy])];
    loesungStrahlen = ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const }));
    regelText = "Wohin zeigt der Spiegel? Wohin springt der Strahl dann zurück, wie ein Ball an einer Wand?";
    schluss = "Der Strahl läuft nach zwei Spiegeln zurück zum Scheinwerfer, parallel zum einfallenden Strahl. Deshalb leuchtet ein Rückstrahler so hell auf.";
    ctx = `rueck ${M1x} ${sx} ${sy}`;
  }
  const szene: StrahlSzene = { breite, hoehe, snap: 0.5, linien, strahlen: [{ pfad: strahl }], punkte, anker: ziele.flatMap((z) => z.pfad.slice(0, 2)) };
  const draw: StrahlGap = { gap: "strahlengang", ziele, fehler, tolWinkel: 7, regel: regelText, loesung: { strahlen: loesungStrahlen } };
  return { szene, draw, schluss, ctx };
}

/** Folgefragen zu Stufe 2: nichts, was der Lösungsweg des Zeichnens schon sagt */
const PERISKOP_2: Frage[] = [
  { frage: "Wie sieht das Bild im Periskop aus?", richtig: "Es steht aufrecht.", falsch: [{ text: "Es steht auf dem Kopf.", grund: "Auf dem Kopf steht das Bild bei der Lochkamera. Im Periskop lenken Spiegel das Licht nur um." }, { text: "Es ist viel größer.", grund: "Spiegel vergrößern nicht. Sie lenken das Licht nur um." }], hint: "Was ändern die beiden Spiegel am Bild, und was nur am Weg des Lichts?" },
  { frage: "Was passiert, wenn du einen der beiden Spiegel aus dem Periskop herausnimmst?", richtig: "Das Licht kommt nicht mehr zu deinem Auge.", falsch: [{ text: "Das Bild wird nur etwas dunkler und kleiner.", grund: "Ohne den zweiten Spiegel läuft das Licht nicht mehr zum Auge. Es wird nicht nur dunkler, es kommt gar nichts an." }, { text: "Das Licht biegt trotzdem um die Ecke.", grund: "Licht läuft immer geradeaus. Nur Spiegel können es umlenken." }], hint: "Wohin würde das Licht ohne den zweiten Spiegel laufen?" },
];
const RUECK_2: Frage[] = [
  { frage: "Was würde ein einzelner ebener Spiegel mit dem Licht des Scheinwerfers machen?", richtig: "Er würde es meist zur Seite werfen.", falsch: [{ text: "Er würde es genau zum Fahrer zurückwerfen.", grund: "Nur bei genau senkrechtem Auftreffen käme das Licht zurück. Meist läuft es schräg weg." }, { text: "Er würde es aufsaugen und speichern.", grund: "Ein Spiegel verschluckt kein Licht, er wirft es zurück, nur in eine andere Richtung." }], hint: "Denke an einen Ball, der schräg gegen eine Wand rollt." },
];
const TOTER_WINKEL: Frage[] = [
  { frage: "Was ist der tote Winkel?", richtig: "Ein Bereich, den der Fahrer weder direkt noch im Spiegel sieht.", falsch: [{ text: "Ein Winkel, an dem ein Spiegel kein Licht zurückwirft.", grund: "Es geht um den Bereich, den der Fahrer nicht sehen kann." }, { text: "Ein Bereich hinter dem Fahrzeug, in dem es nachts ganz dunkel ist.", grund: "Mit Dunkelheit hat der tote Winkel nichts zu tun. Es geht darum, was der Fahrer sehen kann." }], hint: "Der Fahrer sieht dort niemanden." },
  { frage: "Du willst als Radfahrer an einer Ampel neben einem Lkw halten. Was ist am klügsten?", richtig: "Hinter oder deutlich vor dem Lkw warten, damit der Fahrer dich sieht.", falsch: [{ text: "Direkt neben der Fahrerkabine halten, dort sieht man dich gut.", grund: "Neben und vor der Kabine liegt oft der tote Winkel. Dort sieht dich der Fahrer nicht." }, { text: "Dicht neben dem Anhänger stehen, dann kann nichts passieren.", grund: "Auch neben dem Lkw bist du schlecht zu sehen und in Gefahr." }], hint: "Nur wer im Spiegel zu sehen ist, wird auch gesehen." },
  { frage: "Der Lkw-Fahrer sieht dich im Spiegel nicht. Was gilt dann auch umgekehrt?", richtig: "Du siehst den Fahrer im Spiegel auch nicht.", falsch: [{ text: "Du siehst den Fahrer, er dich aber nicht.", grund: "Der Weg des Lichts ist umkehrbar: Wenn du ihn im Spiegel sehen könntest, könnte er dich auch sehen." }, { text: "Er sieht dich trotzdem, nur etwas schlechter.", grund: "Wenn du im Spiegel nicht zu sehen bist, sieht er dich gar nicht. Der Weg des Lichts lässt sich umkehren." }], hint: "Der Weg des Lichts lässt sich umkehren." },
];

/** Szene: Lkw von oben, Fahrer sieht über den Spiegel an der Beifahrerseite nach hinten */
function toterWinkel(rng: Rng) {
  const E: Punkt2 = [9, 5.4], Mc: Punkt2 = [11, 3.6];
  const norm = (v: Punkt2): Punkt2 => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; };
  const ein = norm([Mc[0] - E[0], Mc[1] - E[1]]), aus = norm([-1, -0.45]);
  const n = norm([aus[0] - ein[0], aus[1] - ein[1]]); // Spiegelnormale
  const t: Punkt2 = [-n[1], n[0]];
  const A: Punkt2 = [Mc[0] - t[0] * 0.8, Mc[1] - t[1] * 0.8], B: Punkt2 = [Mc[0] + t[0] * 0.8, Mc[1] + t[1] * 0.8];
  const sichtbar = (P: Punkt2): boolean | null => {
    const v: Punkt2 = [P[0] - Mc[0], P[1] - Mc[1]];
    const dist = v[0] * n[0] + v[1] * n[1];
    if (dist <= 0.3) return false; // hinter der Spiegelfläche
    const Pb: Punkt2 = [P[0] - 2 * dist * n[0], P[1] - 2 * dist * n[1]];
    const d: Punkt2 = [Pb[0] - E[0], Pb[1] - E[1]], e: Punkt2 = [B[0] - A[0], B[1] - A[1]];
    const kreuz = (a: Punkt2, b: Punkt2) => a[0] * b[1] - a[1] * b[0];
    const nenner = kreuz(d, e);
    if (Math.abs(nenner) < 1e-9) return false;
    const AE: Punkt2 = [A[0] - E[0], A[1] - E[1]];
    const u = kreuz(AE, e) / nenner, s = kreuz(AE, d) / nenner; // u auf E→P′, s auf A→B
    if (u <= 0 || u >= 1) return false;
    if (s >= 0.12 && s <= 0.88) return true;
    return s < -0.15 || s > 1.15 ? false : null;
  };
  for (let i = 0; i < 3000; i++) {
    const objs = ["A", "B", "C"].map((name) => ({ name, x: zahl(rng, 1.5, 13, 0.5), y: zahl(rng, 1, 3, 0.5) }));
    if (new Set(objs.map((o) => `${o.x}`)).size < 3 || objs.some((o, j) => objs.some((p, k) => k > j && Math.abs(p.x - o.x) < 1.5))) continue;
    if (objs.some((o) => o.x > Mc[0] - 4 && o.x < Mc[0] + 1)) continue; // das Wort „Spiegel“ steht links unter dem Spiegel; kein Radfahrer und keine Beschriftung darf dort liegen
    const sicht = objs.map((o) => sichtbar([o.x, o.y]));
    if (sicht.includes(null)) continue;
    const n1 = sicht.filter(Boolean).length;
    if (n1 < 1 || n1 > 2) continue;
    return { E, A, B, objs, sicht: sicht as boolean[] };
  }
  throw new Error("optik-spiegel-alltag: keine Lkw-Szene");
}

function spiegelAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = sample(rng, ALLTAG_PAARE, 3);
    const z = step("Welcher Spiegel passt zu welcher Beschreibung?", [zuordnen(rng, p)], "Überlege, was der Spiegel dem Menschen zeigen soll.", p.map((x) => `${x.links}: ${x.rechts}`).join("\n"));
    return aufgabe(null, [z, frageSchritt(rng, ALLTAG_FRAGE[pick(rng, p).links]!)], `alltag 1 ${p.map((x) => x.links).join()}`);
  }
  if (level === 2) {
    const art = pick(rng, ["periskop", "rueck"] as const);
    const o = zweiSpiegel(rng, art);
    const zeichne = step(art === "periskop" ? "In einem Periskop lenken zwei Spiegel das Licht zum Auge. Zeichne den Weg des Lichts: erst zwischen den beiden Spiegeln, dann zum Auge. Tippe jeweils den Anfang und ein Stück Weg an." : "Ein Rückstrahler hat zwei Spiegel in einem Winkel. Zeichne den Weg des Lichts: erst zwischen den beiden Spiegeln, dann nach dem zweiten Spiegel. Tippe jeweils den Anfang und ein Stück Weg an.",
      [strahlGap(o.szene, o.draw)], "Am Spiegel springt das Licht zurück, der Einfallswinkel ist gleich dem Reflexionswinkel.", o.schluss);
    return aufgabe(null, [zeichne, ...fragen(rng, art === "periskop" ? PERISKOP_2 : RUECK_2, 1)], `alltag 2 ${o.ctx}`);
  }
  const o = toterWinkel(rng);
  const szene: StrahlSzene = {
    breite: 16, hoehe: 10, snap: 0.5,
    linien: [
      { von: [1.5, 4.2], bis: [10.5, 4.2], art: "koerper" }, { von: [10.5, 4.2], bis: [10.5, 6.6], art: "koerper" }, { von: [10.5, 6.6], bis: [1.5, 6.6], art: "koerper" }, { von: [1.5, 6.6], bis: [1.5, 4.2], art: "koerper" },
      { von: rp(o.A), bis: rp(o.B), art: "spiegel", name: "Spiegel" },
    ],
    punkte: [{ x: o.E[0], y: o.E[1], name: "Fahrer", art: "punkt" }, ...o.objs.map((p) => ({ x: p.x, y: p.y, name: p.name, art: "punkt" as const }))],
    texte: [{ x: 5.5, y: 5.7, text: "Lkw", ausrichtung: "middle" }, { x: 5.5, y: 4.8, text: "fährt nach rechts →", ausrichtung: "middle" }],
  };
  const ant = o.objs.flatMap((_, j) => (o.sicht[j] ? [j] : []));
  const multi = step("Der Lkw-Fahrer schaut in den Spiegel an der Beifahrerseite. Welche Radfahrer sieht er?", [strahlBild(szene), { t: "choice", multiple: true, options: o.objs.map((p) => `Radfahrer ${p.name}`), answer: ant, mistakes: o.objs.flatMap((_, j) => (o.sicht[j] ? [] : [{ option: j, message: "Prüfe jeden Radfahrer, den du angetippt hast: Läuft sein Licht nach dem Spiegel wirklich zum Fahrer?" }])) }],
    "Welches Licht wirft der Spiegel zum Fahrer? Wo müsste ein Radfahrer stehen, damit sein Licht dort ankommt?", `Im Spiegel sichtbar: ${ant.map((j) => o.objs[j]!.name).join(", ")}. Die anderen zeigt der Spiegel dem Fahrer nicht.`);
  return aufgabe("Ein Lkw fährt geradeaus. Radfahrer fahren neben ihm.", [multi, ...fragen(rng, TOTER_WINKEL, 1)], `alltag 3 ${o.objs.map((p) => `${p.x}|${p.y}`).join()}`);
}

// ---------------------------------------------------------------------------
// optik-brechung-diagramm

const STOFF: Record<string, number> = { Wasser: 1.33, Glas: 1.5, Diamant: 2.42 };
const ALPHAS = [10, 20, 30, 40, 50, 60, 70];
const beta = (stoff: string, a: number) => Math.round((Math.asin(Math.sin((a * Math.PI) / 180) / STOFF[stoff]!) * 180) / Math.PI);

function diagramm(stoffe: string[], vonNull = false): Content {
  return {
    t: "coord", xMin: 0, xMax: 80, yMin: 0, yMax: 50, xStep: 10, yStep: 10, xLabelEvery: 10, yLabelEvery: 10, xLabel: "Einfallswinkel in °", yLabel: "Brechungswinkel in °",
    lines: stoffe.map((s, i) => ({ points: [...(vonNull ? [0] : []), ...ALPHAS].map((a) => [a, beta(s, a)] as [number, number]), dots: true, label: s, ...(stoffe.length > 1 ? { color: i === 0 ? "accent" : "coral", dashed: i === 1 } : {}) })),
  } as Content;
}

const DIAGRAMM_SAETZE: Teil[][] = [
  ["Wenn der Einfallswinkel größer wird, ", { richtig: "wird auch der Brechungswinkel größer", falsch: [{ text: "wird der Brechungswinkel kleiner", grund: "Schau auf die Linie im Diagramm: Geht sie nach rechts nach oben oder nach unten?" }, { text: "bleibt der Brechungswinkel gleich", grund: "Wäre der Brechungswinkel immer gleich, wäre die Linie waagerecht. Wie verläuft sie?" }] }, "."],
  ["Der Strahl wird beim Übergang von Luft in den Stoff ", { richtig: "zum Lot hin", falsch: [{ text: "vom Lot weg", grund: "Vergleiche an der Linie Einfallswinkel und Brechungswinkel. Welcher ist kleiner, und wohin zeigt der Strahl dann?" }, { text: "gar nicht", grund: "Wäre der Strahl nicht gebrochen, wären beide Winkel gleich. Sind sie das im Diagramm?" }] }, " gebrochen (das Lot ist die Senkrechte auf der Grenzfläche)."],
  ["Der Brechungswinkel ist immer ", { richtig: "kleiner", falsch: [{ text: "größer", grund: "Lies bei einem Einfallswinkel den Brechungswinkel ab. Ist er größer oder kleiner?" }, { text: "genauso groß", grund: "Vergleiche zwei Zahlen aus dem Diagramm. Sind sie gleich?" }] }, " als der Einfallswinkel."],
  ["Bei einem Einfallswinkel von 0° ist der Brechungswinkel ", { richtig: "0°", falsch: [{ text: "45°", grund: "Das Licht fällt senkrecht auf die Grenzfläche. In welche Richtung läuft es dann weiter?" }, { text: "90°", grund: "90° hieße: waagerecht entlang der Grenzfläche. Läuft senkrecht einfallendes Licht so weiter?" }] }, "."],
];

function brechungDiagramm(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const stoff = pick(rng, ["Wasser", "Glas"]);
    const a = pick(rng, [20, 30, 40, 50, 60]);
    const b = beta(stoff, a);
    const falsch = [b + 6, b - 6 > 0 ? b - 6 : b + 12];
    const f = step(`Licht geht von Luft in ${stoff}. Wie groß ist der Brechungswinkel bei einem Einfallswinkel von ${a}°? Lies im Diagramm ab.`, [diagramm([stoff]), wahl(rng, `${b}°`, falsch.map((x, k) => ({ text: `${x}°`, grund: k === 0 ? `Dieser Wert gehört zu einer anderen Stelle der Linie. Liegt dein Finger bei ${a}° wirklich auf der Linie?` : `Dieser Wert passt nicht zu ${a}°. Gehe von ${a}° senkrecht bis zur Linie und dann waagerecht zur anderen Achse.` })))],
      "Gehe von der Zahl auf der waagerechten Achse nach oben bis zur Linie, dann nach links.", `Bei ${a}° Einfallswinkel beträgt der Brechungswinkel in ${stoff} etwa ${b}°.`);
    const a2 = pick(rng, ALPHAS.filter((x) => x !== a));
    const g = step(`Wie groß ist der Brechungswinkel bei ${a2}°?`, [diagramm([stoff]), wahl(rng, `${beta(stoff, a2)}°`, [{ text: `${beta(stoff, a2) + 6}°`, grund: `Dieser Wert liegt nicht auf der Linie. Welcher Punkt der Linie gehört zu ${a2}° auf der waagerechten Achse?` }, { text: `${a2}°`, grund: "Diese Zahl steht auf der waagerechten Achse. Gesucht ist der Wert auf der senkrechten Achse." }])],
      "Lies bei der senkrechten Achse ab.", `Etwa ${beta(stoff, a2)}°.`);
    return aufgabe("Messwerte: Licht fällt aus der Luft schräg auf einen durchsichtigen Stoff.", [f, g], `bdiag 1 ${stoff} ${a} ${a2}`);
  }
  if (level === 2) {
    const stoff = pick(rng, ["Wasser", "Glas"]);
    const saetze = sample(rng, DIAGRAMM_SAETZE, 2);
    const z = step("Ergänze die Sätze mit Hilfe des Diagramms.", [diagramm([stoff], true), ...saetze.map((s) => luecken(rng, s))], "Schau, wie die Linie im Diagramm verläuft.", saetze.map(satzAus).join("\n"));
    return aufgabe(`Licht geht von Luft in ${stoff}.`, [z], `bdiag 2 ${stoff} ${saetze.map(satzAus).join()}`);
  }
  const paar = pick(rng, [["Wasser", "Glas"], ["Glas", "Diamant"], ["Wasser", "Diamant"]]);
  const [s1, s2] = shuffled(rng, paar) as [string, string];
  const staerker = STOFF[s1]! > STOFF[s2]! ? s1 : s2, schwaecher = staerker === s1 ? s2 : s1;
  const a = pick(rng, [40, 50, 60, 70]);
  const frage1 = step("Welcher Stoff lenkt das Licht stärker zum Lot hin?", [diagramm([s1, s2]), wahl(rng, staerker, [{ text: schwaecher, grund: `Vergleiche bei gleichem Einfallswinkel die beiden Linien: Welche liegt tiefer? Was sagt ein kleinerer Brechungswinkel über den Weg des Lichts?` }, { text: "beide gleich stark", grund: "Die Linien im Diagramm liegen verschieden hoch. Der Brechungswinkel ist bei beiden Stoffen verschieden." }])],
    "Vergleiche bei gleichem Einfallswinkel, welche Linie tiefer liegt. Was sagt ein kleinerer Brechungswinkel über den Weg des Lichts?", `${staerker}: Der Brechungswinkel ist dort kleiner.`);
  // zweiter Schritt: rückwärts ablesen (aus dem Brechungswinkel den Einfallswinkel finden), nicht noch einmal vergleichen
  const aa = a === 70 ? 60 : a, wo = pick(rng, [s1, s2]), bb = beta(wo, aa);
  const frage2 = step(`In ${wo} kommt das Licht mit einem Brechungswinkel von ${bb}° an. Unter welchem Einfallswinkel ist es eingefallen? Lies im Diagramm ab.`, [diagramm([s1, s2]), wahl(rng, `${aa}°`, [{ text: `${bb}°`, grund: "Das ist der Brechungswinkel selbst. Gesucht ist der Einfallswinkel auf der waagerechten Achse." }, { text: `${aa + 10}°`, grund: `Bei ${aa + 10}° liegt die Linie von ${wo} höher als ${bb}°. Suche die Stelle, an der sie genau auf ${bb}° liegt.` }])],
    `Suche ${bb}° auf der senkrechten Achse, gehe waagerecht zur Linie von ${wo} und dann nach unten.`, `Bei ${aa}° Einfallswinkel beträgt der Brechungswinkel in ${wo} ${bb}°.`);
  return aufgabe("Messwerte für zwei Stoffe: Licht fällt aus der Luft schräg in den Stoff.", [frage1, frage2], `bdiag 3 ${s1} ${s2} ${a}`);
}

// ---------------------------------------------------------------------------
// optik-brechung-alltag

const BRECH_ALLTAG: { links: string; rechts: string; grund: string }[] = [
  { links: "Ein Strohhalm im Wasserglas sieht geknickt aus.", rechts: "Das Licht vom Teil unter Wasser knickt an der Wasseroberfläche ab, deshalb sehen wir dieses Teil an einer anderen Stelle.", grund: "Was siehst du im Glas, und von welchem Teil kommt das Licht, das geknickt wirkt?" },
  { links: "Ein Schwimmbecken wirkt flacher, als es ist.", rechts: "Das Licht vom Boden wird an der Wasseroberfläche vom Lot weg gebrochen, deshalb scheint der Boden höher zu liegen.", grund: "Was siehst du, wenn du von oben in das Becken schaust: den Boden oder die Wasseroberfläche?" },
  { links: "Ein Regenbogen entsteht.", rechts: "Wassertropfen in der Luft brechen das Sonnenlicht und zerlegen es in Farben.", grund: "Wo entstehen die Farben: in einem Becken oder in vielen kleinen Tropfen?" },
  { links: "Eine Münze im Becher wird sichtbar, wenn man Wasser einfüllt.", rechts: "Das Licht knickt an der Wasseroberfläche ab und läuft so über den Rand ins Auge.", grund: "Was ändert sich, wenn Wasser eingefüllt wird? Wohin läuft das Licht dann?" },
  { links: "Ein Angler trifft den Fisch nicht, wenn er genau darauf zielt.", rechts: "Unter Wasser liegt etwas tiefer, als das Auge meint, weil das Licht an der Wasseroberfläche gebrochen wird.", grund: "Wo schwimmt der Fisch wirklich, und wohin zielt der Angler?" },
  { links: "Durch eine dicke Glasscheibe gesehen, scheint ein Gegenstand etwas zur Seite versetzt.", rechts: "Das Licht knickt beim Eintritt ins Glas und beim Austritt wieder ab, deshalb ist der Lichtweg seitlich versetzt.", grund: "Wo geht das Licht in einen anderen Stoff über? Wie oft passiert das bei einer Scheibe?" },
  { links: "Der Grund eines Baches sieht bei Wellen zittrig aus.", rechts: "Die Wellen ändern ständig die Lage der Wasseroberfläche, deshalb knickt das Licht jedes Mal anders ab.", grund: "Was bewegt sich bei Wellen: der Boden oder die Wasseroberfläche? Was bedeutet das für den Knick?" },
  { links: "Ein Lichtstrahl, der genau senkrecht auf Wasser trifft, knickt nicht ab.", rechts: "Bei senkrechtem Einfall läuft das Licht geradeaus weiter, es wird nicht abgelenkt.", grund: "Aus welcher Richtung kommt der Strahl? Was geschieht beim senkrechten Einfall mit dem Lichtweg?" },
];
const AUSSAGEN: { text: string; ok: boolean; grund?: string }[] = [
  { text: "Trifft Licht schräg von Luft auf Wasser, wird es gebrochen.", ok: true }, { text: "Ein Fisch im Wasser ist tiefer, als er scheint.", ok: true }, { text: "Beim Übergang von Wasser in Luft wird das Licht vom Lot weg gebrochen.", ok: true },
  { text: "Ein Stein am Grund eines Beckens scheint höher zu liegen, als er ist.", ok: true }, { text: "Ein Regenbogen entsteht auch durch Brechung des Lichts.", ok: true }, { text: "Beim Tauchen siehst du Dinge außerhalb des Wassers an einem etwas anderen Ort, als sie sind.", ok: true },
  { text: "Ein Strohhalm im Wasser ist wirklich geknickt.", ok: false, grund: "Der Strohhalm ist gerade. Nur der Lichtweg knickt an der Wasseroberfläche ab, deshalb sieht er geknickt aus." },
  { text: "Wasser spiegelt das Licht, deshalb sieht der Strohhalm geknickt aus.", ok: false, grund: "Beim geknickten Strohhalm geht das Licht durch die Wasseroberfläche hindurch und wird gebrochen. Gespiegeltes Licht läuft nicht ins Wasser." },
  { text: "Ein Fisch ist genau dort, wo wir ihn sehen.", ok: false, grund: "Das Licht knickt an der Wasseroberfläche ab. Das Auge sieht den Fisch deshalb an einem scheinbaren Ort." },
  { text: "Glas bricht das Licht nicht, nur Wasser tut das.", ok: false, grund: "Auch Glas bricht das Licht, sogar stärker als Wasser." },
  { text: "Licht wird beim Übergang von Luft in Wasser vom Lot weg gebrochen.", ok: false, grund: "Von Luft in Wasser läuft das Licht steiler weiter. Es wird also zum Lot hin gebrochen." },
  { text: "Beim Übergang von Luft in Wasser läuft Licht immer geradeaus weiter.", ok: false, grund: "Nur bei senkrechtem Einfall läuft es geradeaus weiter. Bei schrägem Einfall knickt der Lichtweg ab." },
];

/** Bild: Fisch im Wasser, Auge über Wasser; der Lichtweg mit Knick und die gestrichelte Verlängerung zum scheinbaren Ort */
function fischSzene(rng: Rng) {
  const nW = 1.33, ySp = 5;
  for (let i = 0; i < 300; i++) {
    const F: Punkt2 = [zahl(rng, 3, 6, 0.5), zahl(rng, 1.5, 3.5, 0.5)], E: Punkt2 = [zahl(rng, 10.5, 13, 0.5), zahl(rng, 7.5, 9, 0.5)];
    let lo = F[0], hi = E[0];
    const zeit = (x: number) => Math.hypot(x - F[0], ySp - F[1]) * nW + Math.hypot(E[0] - x, E[1] - ySp);
    for (let k = 0; k < 60; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (zeit(m1) < zeit(m2)) hi = m2; else lo = m1; }
    const P: Punkt2 = [rp([(lo + hi) / 2, 0])[0], ySp];
    const yS = ySp + ((ySp - E[1]) * (F[0] - P[0])) / (P[0] - E[0]);
    if (!(yS > F[1] + 0.4 && yS < ySp - 0.4)) continue;
    const scheinbar: Punkt2 = [F[0], rp([0, yS])[1]];
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      medien: [{ x0: 0, y0: ySp, x1: 16, y1: 10, name: "Luft" }, { x0: 0, y0: 0, x1: 16, y1: ySp, name: "Wasser", farbe: 1 }],
      linien: [{ von: [0, ySp], bis: [16, ySp], art: "grenze" }, { von: [P[0], 1], bis: [P[0], 9], art: "lot" }],
      strahlen: [{ pfad: [F, P, E] }],
      punkte: [{ x: F[0], y: F[1], name: "Fisch", art: "mitte" }, { x: E[0], y: E[1], name: "Auge", art: "punkt" }],
    };
    // nur für die Frage nach der gestrichelten Linie: Verlängerung des letzten Stücks (ohne den scheinbaren Ort zu benennen)
    const mitLinie: StrahlSzene = { ...szene, strahlen: [{ pfad: [F, P, E] }, { pfad: [P, scheinbar], gestrichelt: true, farbe: "grau", ohnePfeil: true }] };
    return { szene, mitLinie, F, E };
  }
  throw new Error("optik-brechung-alltag: keine Fischszene");
}

const FISCH_FRAGEN: Frage[] = [
  { frage: "Wo scheint der Fisch für das Auge zu sein?", richtig: "höher, als er wirklich ist", falsch: [{ text: "tiefer, als er wirklich ist", grund: "Verlängere das letzte Stück des Lichtwegs rückwärts ins Wasser. Landest du tiefer oder höher als beim Fisch?" }, { text: "genau da, wo er wirklich ist", grund: "Das Auge sieht in Richtung des letzten Stücks vom Lichtweg. Das zeigt nicht auf den Fisch." }], hint: "Verlängere in Gedanken die Linie vom Auge zum Knick weiter ins Wasser. Wo endet sie im Vergleich zum Fisch?" },
  { frage: "Wie wird das Licht an der Wasseroberfläche gebrochen?", richtig: "vom Lot weg", falsch: [{ text: "zum Lot hin", grund: "Vergleiche im Bild den Winkel zum Lot im Wasser und in der Luft. Wo ist er größer?" }, { text: "gar nicht", grund: "Im Bild knickt der Lichtweg an der Wasseroberfläche ab. Das Licht wird also gebrochen." }], hint: "Vergleiche im Bild den Winkel zum Lot im Wasser und in der Luft." },
  { frage: "Du willst einen Fisch mit dem Speer treffen. Wohin musst du zielen?", richtig: "etwas tiefer als dorthin, wo du den Fisch siehst", falsch: [{ text: "genau auf die Stelle, an der du ihn gerade siehst", grund: "Du siehst den Fisch an einem scheinbaren Ort. Dort ist er nicht wirklich." }, { text: "etwas höher als dorthin, wo du ihn siehst", grund: "Der Fisch scheint höher zu sein, als er ist. Der Speer muss also in die andere Richtung abweichen." }], hint: "Das Auge sieht den Fisch am scheinbaren Ort. Wo schwimmt er wirklich?" },
  { frage: "Was zeigt die kurze gestrichelte Linie, die vom Knick ins Wasser führt?", richtig: "den Ort, an dem das Auge den Fisch zu sehen glaubt", falsch: [{ text: "den wirklichen Weg des Lichts vom Fisch zum Auge", grund: "Der wirkliche Weg des Lichts ist der Strahl mit Knick. Die gestrichelte Linie zeigt, was das Auge denkt." }, { text: "den Schatten, den der Fisch im Wasser wirft", grund: "Mit einem Schatten hat die Linie nichts zu tun. Sie verlängert das letzte Stück des Lichtwegs." }], hint: "Das Auge denkt, das Licht käme geradlinig." },
];

function brechungAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = sample(rng, BRECH_ALLTAG, 3);
    const z = step("Welche Beobachtung gehört zu welcher Erklärung?", [...(p.some((x) => x.links.startsWith("Ein Strohhalm")) ? [{ t: "optikbild" as const, motiv: "brechung" as const, variante: "strohhalm" as const, caption: "Der Strohhalm liegt gerade im Glas. Wir sehen ihn trotzdem geknickt." }] : []), zuordnen(rng, p)], "Überlege, wo das Licht in einen anderen Stoff übergeht.", p.map((x) => `${x.links} ${x.rechts}`).join("\n"));
    return aufgabe(null, [z], `balltag 1 ${p.map((x) => x.links).join()}`);
  }
  if (level === 2) {
    const o = fischSzene(rng);
    const fs = sample(rng, FISCH_FRAGEN, 2);
    return aufgabe("Ein Fisch schwimmt im Wasser. Ein Kind schaut von oben auf ihn.", fs.map((f, i) => frageSchritt(rng, f, [f === FISCH_FRAGEN[3] ? strahlBild(o.mitLinie, "Weg des Lichts vom Fisch zum Auge") : i === 0 ? strahlBild(o.szene, "Weg des Lichts vom Fisch zum Auge") : strahlBild(o.szene)])), `balltag 2 ${o.F.join()} ${o.E.join()} ${fs.map((f) => f.frage).join()}`);
  }
  const r = sample(rng, AUSSAGEN.filter((x) => x.ok), 2), f = sample(rng, AUSSAGEN.filter((x) => !x.ok), 2);
  const alle = shuffled(rng, [...r, ...f]);
  const multi = step("Welche Aussagen stimmen?", [{ t: "choice", multiple: true, options: alle.map((a) => a.text), answer: alle.flatMap((a, i) => (a.ok ? [i] : [])), mistakes: alle.flatMap((a, i) => (a.ok ? [] : [{ option: i, message: a.grund! }])) }],
    "Denke an Wasser, Luft und den Knick im Lichtweg.", `Richtig: ${r.map((x) => x.text).join(" ")}`);
  return aufgabe(null, [multi], `balltag 3 ${alle.map((a) => a.text).join()}`);
}

// ---------------------------------------------------------------------------

export const phy5OptikSpiegelBlocks: BlockDef[] = [
  block("optik-spiegelbild-konstruktion", spiegelbildKonstruktion),
  block("optik-spiegel-alltag", spiegelAlltag),
  block("optik-brechung-diagramm", brechungDiagramm),
  block("optik-brechung-alltag", brechungAlltag),
];
void de;
