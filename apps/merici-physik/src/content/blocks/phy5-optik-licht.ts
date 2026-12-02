// Physik 5, Kapitel 3 Optik, offene Blöcke zu Licht und Sehen (3.1) und Mondphasen erklären (3.3):
// optik-lichtbuendel, optik-sprache, optik-sicht-verkehr, optik-mond-erklaerung. Rein qualitativ.
import type { BlockDef, Level, Punkt2, Rng, Step, StrahlFehler, StrahlSzene, StrahlZiel } from "../types";
import { faecher, richtung } from "../physik/strahlen";
import { aufgabe, block, koerbe, mondBahn, mondBeides, mondGap, ordnen, vorhersageSchritte, werHatRecht, zuordnen, type Gen, type KorbKarte, type RechtFall } from "./phy5-kit";
import { frageSchritt, fragen, luecken, pick, rp, sample, satzAus, shuffled, step, strahlGap, wahl, zahl, type Frage, type Teil } from "./phy5-optik-kit";

// ---------------------------------------------------------------------------
// optik-lichtbuendel: Lichtwege und Lichtbündel zeichnen

/** Gegenstand mit Artikel (Nominativ), Pronomen und den Wendungen „zum“ und „vom“ */
const GEGENSTAENDE: { n: string; akk: string; pron: string; zum: string; vom: string }[] = [
  { n: "Buch", akk: "das Buch", pron: "es", zum: "zum Buch", vom: "vom Buch" },
  { n: "Baum", akk: "den Baum", pron: "ihn", zum: "zum Baum", vom: "vom Baum" },
  { n: "Tasse", akk: "die Tasse", pron: "sie", zum: "zur Tasse", vom: "von der Tasse" },
  { n: "Ball", akk: "den Ball", pron: "ihn", zum: "zum Ball", vom: "vom Ball" },
  { n: "Tafel", akk: "die Tafel", pron: "sie", zum: "zur Tafel", vom: "von der Tafel" },
  { n: "Blume", akk: "die Blume", pron: "sie", zum: "zur Blume", vom: "von der Blume" },
];
const WEG_FRAGEN: Frage[] = [
  { frage: "Wohin zeigt der Pfeil, wenn du einen Lichtweg zeichnest?", richtig: "dorthin, wohin das Licht läuft", falsch: [{ text: "dorthin, woher das Licht kommt", grund: "Der Pfeil zeigt nicht zur Quelle zurück. Er zeigt den Weg, den das Licht nimmt." }, { text: "dorthin, wohin das Auge schaut", grund: "Das Auge sendet nichts aus. Der Pfeil zeigt den Weg des Lichts, nicht den Blick." }], hint: "Der Pfeil zeigt, wohin das Licht unterwegs ist." },
  { frage: "Wie nennt man die gerade Linie, die den Weg des Lichts zeigt?", richtig: "Lichtstrahl", falsch: [{ text: "Lichtkabel", grund: "Ein Kabel führt Strom. Die Linie für den Weg des Lichts hat einen anderen Namen." }, { text: "Schattenlinie", grund: "Der Schatten ist dort, wo kein Licht ankommt. Gesucht ist der Name für den Weg des Lichts." }], hint: "Viele davon nebeneinander bilden ein Lichtbündel." },
  { frage: "Was muss geschehen, damit du einen Gegenstand siehst, der nicht selbst leuchtet?", richtig: "Licht fällt auf ihn und von ihm in dein Auge.", falsch: [{ text: "Dein Auge schickt Licht aus, das ihn trifft.", grund: "Das Auge sendet kein Licht aus. Es empfängt nur Licht." }, { text: "Es muss um ihn herum dunkel sein, damit er auffällt.", grund: "Im Dunkeln fällt kein Licht auf ihn. Dann siehst du ihn nicht." }], hint: "Sender und Empfänger: Das Auge ist der Empfänger." },
];
const BUENDEL_FRAGEN: Frage[] = [
  { frage: "Wie groß ist der Lichtfleck auf dem Schirm im Vergleich zur Öffnung?", richtig: "Er ist größer als die Öffnung.", falsch: [{ text: "Er ist genauso groß wie die Öffnung.", grund: "Das Licht läuft von der kleinen Lampe aus auseinander. Hinter der Öffnung wird das Bündel breiter." }, { text: "Er ist kleiner als die Öffnung.", grund: "Das Bündel wird nicht schmaler, es läuft auseinander." }], hint: "Zeichne die beiden Randstrahlen bis zum Schirm." },
  { frage: "Was ist ein Lichtbündel?", richtig: "viele Lichtstrahlen nebeneinander", falsch: [{ text: "ein einzelner Lichtstrahl", grund: "Ein einzelner Strahl ist nur eine Linie. Ein Bündel besteht aus vielen Strahlen." }, { text: "ein Schatten mit scharfem Rand", grund: "Ein Schatten ist dunkel. Ein Lichtbündel ist der helle Bereich, durch den das Licht läuft." }], hint: "Denke an einen Bund Stifte." },
  { frage: "Mit welchen Strahlen zeichnest du ein Lichtbündel?", richtig: "mit den beiden Randstrahlen", falsch: [{ text: "nur mit dem Strahl in der Mitte", grund: "Ein Strahl in der Mitte zeigt nicht, wie breit das Bündel ist." }, { text: "mit einem Strahl, der um die Ecke geht", grund: "Licht läuft immer geradeaus. Ein Strahl um die Ecke gibt es nicht." }], hint: "Die Ränder zeigen, wie breit das Bündel ist." },
];

/** Szene mit Lampe L, Wand (zwei Blendenstücke) mit Öffnung und Schirm; liefert Randstrahlen */
function buendelSzene(rng: Rng, gross: boolean) {
  for (let i = 0; i < 400; i++) {
    const yL = zahl(rng, 3.5, 6.5, 0.5), mitte = yL + zahl(rng, -1, 1, 0.5), hg = gross ? zahl(rng, 0.75, 1.25, 0.25) : zahl(rng, 0.5, 0.75, 0.25);
    const yO = mitte + hg, yU = mitte - hg;
    const T = (y: number) => yL + ((y - yL) * (14 - 1.5)) / (6 - 1.5);
    if (T(yO) > 9.3 || T(yU) < 0.7) continue;
    return { yL, yO, yU, TO: rp([14, T(yO)]), TU: rp([14, T(yU)]), T };
  }
  throw new Error("optik-lichtbuendel: keine Szene");
}

function lichtbuendel(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const yL = zahl(rng, 2, 8, 0.5), yA = zahl(rng, 2, 8, 0.5);
    const mitG = rng() < 0.5;
    const ding = pick(rng, GEGENSTAENDE);
    const L: Punkt2 = [2, yL], A: Punkt2 = [14, yA], G: Punkt2 = [8, zahl(rng, 2, 8, 0.5)];
    const umgekehrt = (von: Punkt2, nach: Punkt2): number[] => [richtung(von[0] - nach[0], von[1] - nach[1])];
    const feh = (i: number, von: Punkt2, nach: Punkt2, wer: string): StrahlFehler => ({ ziel: i, winkel: faecher(umgekehrt(von, nach)[0]!, 9), message: `Dein Pfeil zeigt in die falsche Richtung. Das Licht läuft ${wer}, nicht umgekehrt.`, tag: "Richtung" });
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      punkte: mitG ? [{ x: L[0], y: L[1], name: "Lampe", art: "lampe" }, { x: G[0], y: G[1], name: ding.n, art: "punkt" }, { x: A[0], y: A[1], name: "Auge", art: "punkt" }]
        : [{ x: L[0], y: L[1], name: "Lampe", art: "lampe" }, { x: A[0], y: A[1], name: "Auge", art: "punkt" }],
      anker: mitG ? [L, G, A] : [L, A],
    };
    const ziele: StrahlZiel[] = mitG ? [{ name: `Lampe → ${ding.n}`, pfad: [L, G] }, { name: `${ding.n} → Auge`, pfad: [G, A] }] : [{ name: "Lampe → Auge", pfad: [L, A] }];
    const fehler = mitG ? [feh(0, L, G, "von der Lampe zum Gegenstand"), feh(1, G, A, "vom Gegenstand zum Auge")] : [feh(0, L, A, "von der Lampe zum Auge")];
    const zeichne = step(mitG ? `Die Lampe beleuchtet ${ding.akk}, und du siehst ${ding.pron}. Zeichne den Weg des Lichts: erst von der Lampe zum Gegenstand, dann vom Gegenstand zum Auge.` : "Du siehst die Lampe, weil ihr Licht in dein Auge fällt. Zeichne den Weg des Lichts von der Lampe zum Auge.",
      [strahlGap(szene, { gap: "strahlengang", ziele, fehler, regel: "Läuft dein Strahl in gerader Linie von der Lichtquelle zum Auge?", loesung: { strahlen: ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const })) } })],
      "Wo startet das Licht, und wo kommt es an?", mitG ? "Die Lampe sendet das Licht zum Gegenstand. Der Gegenstand wirft es zurück, und ein Teil davon gelangt in dein Auge." : "Das Licht läuft auf diesem Weg von der Lampe in dein Auge.");
    return aufgabe(null, [zeichne, frageSchritt(rng, pick(rng, mitG ? WEG_FRAGEN.slice(0, 2) : WEG_FRAGEN))], `buendel 1 ${yL} ${yA} ${mitG} ${mitG ? G[1] : ""} ${ding.n}`);
  }
  if (level === 2) {
    const o = buendelSzene(rng, false);
    const L: Punkt2 = [1.5, o.yL], Oo: Punkt2 = [6, o.yO], Ou: Punkt2 = [6, o.yU];
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      linien: [{ von: [6, 0.3], bis: [6, o.yU], art: "blende" }, { von: [6, o.yO], bis: [6, 9.7], art: "blende" }, { von: [14, 0.4], bis: [14, 9.6], art: "schirm", name: "Schirm" }],
      punkte: [{ x: L[0], y: L[1], name: "L", art: "lampe" }],
      anker: [L, Oo, Ou],
    };
    const ziele: StrahlZiel[] = [{ name: "Lampe → oberer Rand → Schirm", pfad: [L, Oo, o.TO], treffer: o.TO }, { name: "Lampe → unterer Rand → Schirm", pfad: [L, Ou, o.TU], treffer: o.TU }];
    const waag: StrahlFehler = { winkel: [350, 360], message: "Dein Strahl läuft waagerecht weiter. Wo startet das Licht, und an welchem Rand der Öffnung muss der Strahl vorbeilaufen?", tag: "waagerecht" };
    const zeichne = step("Eine kleine Lampe leuchtet durch die Öffnung in der Wand. Zeichne die beiden Randstrahlen des Lichtbündels: Tippe jeweils die Lampe, den Rand der Öffnung und ein Stück dahinter an.",
      [strahlGap(szene, { gap: "strahlengang", ziele, fehler: [{ ...waag, winkel: faecher(0, 3) }], tolPunkt: 0.7, regel: "Geht dein Strahl in gerader Linie von der Lampe genau am Rand der Öffnung vorbei?", loesung: { strahlen: ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const })) } })],
      "Ziehe in Gedanken ein Lineal von der Lampe zum Rand der Öffnung und verlängere es bis zum Schirm.", "Beide Randstrahlen laufen geradlinig von der Lampe über den Rand der Öffnung. Dahinter ist das Bündel breiter als die Öffnung.");
    return aufgabe("Eine kleine Lampe, eine Wand mit Öffnung und ein Schirm.", [zeichne, ...fragen(rng, BUENDEL_FRAGEN, 1)], `buendel 2 ${o.yL} ${o.yO} ${o.yU}`);
  }
  if (rng() < 0.5) {
    // Wand mit Spalt: Welches Kind wird vom Licht getroffen?
    const o = buendelSzene(rng, true);
    const L: Punkt2 = [1.5, o.yL], Oo: Punkt2 = [6, o.yO], Ou: Punkt2 = [6, o.yU];
    const hoch = (y: number) => o.yL + ((y - o.yL) * (13.4 - 1.5)) / (6 - 1.5);
    const oben = hoch(o.yO), unten = hoch(o.yU);
    const innen = (oben + unten) / 2 + zahl(rng, -0.5, 0.5, 0.25);
    const ausOben = Math.min(9.3, oben + zahl(rng, 1, 2, 0.5)), ausUnten = Math.max(0.7, unten - zahl(rng, 1, 2, 0.5));
    if (ausOben - oben < 0.8 || unten - ausUnten < 0.8) return lichtbuendel(level, rng);
    const lage = shuffled(rng, [{ y: innen, ok: true }, { y: ausOben, ok: false }, { y: ausUnten, ok: false }]);
    const namen = ["A", "B", "C"];
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      linien: [{ von: [6, 0.3], bis: [6, o.yU], art: "blende" }, { von: [6, o.yO], bis: [6, 9.7], art: "blende" }, { von: [14, 0.4], bis: [14, 9.6], art: "schirm", name: "Hinterwand" }],
      punkte: [{ x: L[0], y: L[1], name: "L", art: "lampe" }, ...lage.map((k, i) => ({ x: 13.4, y: rp([0, k.y])[1], name: namen[i]!, art: "punkt" as const }))],
      anker: [L, Oo, Ou],
    };
    const ziele: StrahlZiel[] = [{ name: "Lampe → oberer Spaltrand → Hinterwand", pfad: [L, Oo, o.TO], treffer: o.TO }, { name: "Lampe → unterer Spaltrand → Hinterwand", pfad: [L, Ou, o.TU], treffer: o.TU }];
    const zeichne = step("Das Licht der Lampe fällt durch den Spalt in der Wand. Zeichne die beiden Randstrahlen des Lichtbündels bis zur Hinterwand.",
      [strahlGap(szene, { gap: "strahlengang", ziele, tolPunkt: 0.7, regel: "Geht dein Strahl in gerader Linie von der Lampe genau am Rand des Spalts vorbei?", loesung: { strahlen: ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const })) } })],
      "Ziehe in Gedanken ein Lineal von der Lampe zum Rand des Spalts und verlängere es.", "Die Randstrahlen zeigen, wo das Licht ankommt: zwischen ihnen ist es hell, außerhalb dunkel.");
    const rest = lage.map((k, i) => ({ ...k, name: namen[i]! }));
    const ok = rest.findIndex((k) => k.ok);
    const kind = step("Drei Kinder stehen vor der Hinterwand. Wen trifft das Licht der Lampe?", [{ t: "choice", options: rest.map((k) => `Kind ${k.name}`), answer: [ok], mistakes: rest.flatMap((k, i) => (k.ok ? [] : [{ option: i, message: "Zu diesem Kind kommt kein Licht. Es steht außerhalb des Lichtbündels, die Wand hält das Licht auf." }])) }],
      "Liegt das Kind zwischen den beiden Randstrahlen?", `Kind ${rest[ok]!.name} steht zwischen den Randstrahlen. Nur dort kommt das Licht an.`);
    return aufgabe("Eine Lampe leuchtet durch einen Spalt in einer Wand.", [zeichne, kind], `buendel 3a ${o.yL} ${o.yO} ${o.yU} ${rest.map((k) => k.y).join()}`);
  }
  // Mauer: Sieht das Auge die Lampe?
  for (let i = 0; i < 400; i++) {
    const yL = zahl(rng, 2, 5, 0.5), yW = yL + zahl(rng, 1, 2.5, 0.5);
    const kante = (x: number) => yL + ((yW - yL) * (x - 2)) / 5;
    const sieht = rng() < 0.5;
    const yA = rp([0, kante(11) + (sieht ? 1 : -1) * zahl(rng, 1, 1.5, 0.5)])[1];
    if (yA < 0.8 || yA > 9.2 || kante(14) > 9.5) continue;
    const L: Punkt2 = [2, yL], C: Punkt2 = [7, yW], E: Punkt2 = rp([14, kante(14)]);
    const szene: StrahlSzene = {
      breite: 16, hoehe: 10, snap: 0.5,
      linien: [{ von: [7, 0.3], bis: C, art: "koerper" }],
      // Beschriftungen von Hand: „Mauer“ unten rechts der Mauer und „Lampe“ unter dem Punkt (dort läuft kein Strahl), „Auge“ auf der Seite des Punkts, die vom Randstrahl abgewandt ist
      texte: [{ x: 7.4, y: 1.1, text: "Mauer", ausrichtung: "start" }, { x: L[0], y: L[1] - 1, text: "Lampe", ausrichtung: "middle" }, { x: 11, y: sieht && yA <= 8.5 ? yA + 0.5 : yA - 0.9, text: "Auge", ausrichtung: "middle" }],
      punkte: [{ x: L[0], y: L[1], art: "lampe" }, { x: 11, y: yA, art: "punkt" }],
      anker: [L, C],
    };
    const ziele: StrahlZiel[] = [{ name: "Lampe → Mauerkante → dahinter", pfad: [L, C, E], treffer: E }];
    const zeichne = step("Eine Mauer steht zwischen der Lampe und dem Auge. Zeichne den Lichtstrahl, der gerade noch über den oberen Rand der Mauer läuft: Tippe die Lampe, die Mauerkante und ein Stück dahinter an.",
      [strahlGap(szene, { gap: "strahlengang", ziele, tolPunkt: 0.7, regel: "Geht dein Strahl in gerader Linie von der Lampe genau an der Mauerkante vorbei?", loesung: { strahlen: [{ pfad: [L, C, E], farbe: 2 }] } })],
      "Das Licht läuft geradeaus. Es biegt nicht um die Mauer herum.", "Der Strahl streift die Mauerkante und läuft geradlinig weiter. Alles unter diesem Strahl liegt im Schatten der Mauer.");
    const A_JA = "Das Auge sieht die Lampe: Es liegt über dem Randstrahl.", A_SCHATTEN = "Das Auge sieht die Lampe nicht: Es liegt im Schatten der Mauer.";
    const frage = step("Kann das Auge die Lampe sehen? Wähle den Satz, der stimmt.", [wahl(rng, sieht ? A_JA : A_SCHATTEN, sieht
      ? [{ text: "Das Auge sieht die Lampe nicht: Die Mauer hält das Licht auf.", grund: "Führe den Randstrahl bis zur Höhe des Auges weiter. Auf welcher Seite des Strahls liegt das Auge?" }, { text: A_SCHATTEN, grund: "Der Randstrahl läuft über die Mauerkante hinweg weiter. Wo liegt das Auge im Vergleich zu ihm?" }]
      : [{ text: "Das Auge sieht die Lampe: Das Licht biegt um die Mauer.", grund: "Licht läuft immer geradeaus. Es biegt nicht um die Mauer herum." }, { text: A_JA, grund: "Führe den Randstrahl bis zur Höhe des Auges weiter. Auf welcher Seite des Strahls liegt das Auge?" }])],
      "Liegt das Auge über oder unter dem Randstrahl?", sieht ? "Das Auge liegt über dem Randstrahl. Das Licht erreicht es." : "Das Auge liegt unter dem Randstrahl. Dort kommt kein Licht hin.");
    return aufgabe("Eine Lampe, eine Mauer und ein Auge.", [zeichne, frage], `buendel 3b ${yL} ${yW} ${yA}`);
  }
  throw new Error("optik-lichtbuendel: keine Mauer-Szene");
}

// ---------------------------------------------------------------------------
// optik-sprache: Alltagssprache und Fachsprache beim Sehen

/**
 * fach: Bausteine eines Satzes ohne Großschreibung am Anfang und ohne Schlusspunkt (die Sätze entstehen aus fachSatz). Subjekt und Verb stehen im ersten Baustein,
 * damit der Satzanfang feststeht; gleich: frei vertauschbare Satzglieder (beide Reihenfolgen sind richtig).
 * g: Sinngruppe; Sätze derselben Gruppe stehen nie zusammen in einer Zuordnung oder als Ablenker (sonst passen zwei Sätze zu einer Aussage).
 */
const SPRACHE: { alltag: string; fach: string[]; g: "quelle" | "auge" | "zurueck" | "weg"; gleich?: number[][] }[] = [
  { alltag: "Ich sehe das Buch.", fach: ["das Licht gelangt", "vom Gegenstand", "in mein Auge"], gleich: [[1, 2]], g: "auge" },
  { alltag: "Die Lampe macht Licht.", fach: ["die Lichtquelle sendet", "Licht", "in alle Richtungen", "aus"], gleich: [[1, 2]], g: "quelle" },
  { alltag: "Hinter dem Ball ist Schatten.", fach: ["der Körper lässt", "kein Licht", "hindurch"], g: "weg" },
  { alltag: "Das Licht ist weg.", fach: ["die Lichtquelle sendet", "kein Licht", "mehr aus"], g: "quelle" },
  { alltag: "Das Licht prallt ab.", fach: ["der Spiegel wirft", "das Licht", "zurück"], g: "zurueck" },
  { alltag: "Der Strohhalm im Getränk sieht geknickt aus.", fach: ["das Licht wird", "beim Übergang von Luft in Wasser", "gebrochen"], gleich: [[1, 2]], g: "weg" },
  { alltag: "Mein Blick tastet die Dinge ab.", fach: ["das Auge empfängt", "Licht", "und sendet keines aus"], g: "auge" },
  { alltag: "Die Kerze strahlt.", fach: ["die Flamme ist", "eine Lichtquelle", "und sendet Licht aus"], g: "quelle" },
  { alltag: "Der Mond leuchtet.", fach: ["der Himmelskörper wirft", "das Licht der Sonne", "zurück"], g: "zurueck" },
  { alltag: "Das Licht geht durch das Fenster.", fach: ["das Glas lässt", "das Licht", "durch"], g: "weg" },
  { alltag: "Die Lampe blendet mich.", fach: ["sehr viel Licht fällt", "auf einmal", "in mein Auge"], gleich: [[1, 2]], g: "auge" },
];
type Satzpaar = (typeof SPRACHE)[number];
/** n Sätze aus verschiedenen Sinngruppen (ohne die Sätze und Gruppen in `ohne`) */
function ausGruppen(rng: Rng, n: number, ohne: Satzpaar[] = [], ohneGruppe = true): Satzpaar[] {
  const gesperrt = new Set(ohneGruppe ? ohne.map((x) => x.g) : []), gewaehlt: Satzpaar[] = [];
  for (const x of shuffled(rng, SPRACHE)) {
    if (gewaehlt.length >= n) break;
    if (ohne.includes(x)) continue;
    if (!gesperrt.has(x.g)) { gewaehlt.push(x); gesperrt.add(x.g); }
  }
  return gewaehlt;
}
const fachSatz = (p: { fach: string[] }) => { const t = p.fach.join(" "); return `${t[0]!.toUpperCase()}${t.slice(1)}.`; };

/** Zuordnung mit Hinweis auf die Zeile, die nicht passt (statt nur „stimmt noch nicht“) */
function zuordnenHinweis(rng: Rng, paare: { links: string; rechts: string }[], extraRechts: string[] = []) {
  const z = zuordnen(rng, paare, extraRechts);
  const mistakes = z.left.flatMap((l, left) => z.right.flatMap((_, right) => (right === z.answer[left] ? [] : [{ left, right, message: `Zu „${l}“ passt dieser Satz nicht. Überlege, was dabei mit dem Licht passiert.` }])));
  return { ...z, mistakes };
}
/** Bausteine in Reihenfolge, Hinweis auf den ersten falschen Platz */
function ordnenSatz(rng: Rng, bausteine: string[], gleich?: number[][]) {
  // „schon richtig“ zählt auch, wenn nur vertauschbare Satzglieder (gleich) anders liegen: dann ist die Anfangsreihenfolge bereits eine Lösung
  const schonRichtig = (items: string[]) => items.every((x, k) => { const q = bausteine.indexOf(x); return q === k || !!gleich?.some((g) => g.includes(q) && g.includes(k)); });
  let o = ordnen(rng, bausteine, "von Satzanfang bis Satzende", gleich);
  for (let i = 0; i < 60 && schonRichtig(o.items); i++) o = ordnen(rng, bausteine, "von Satzanfang bis Satzende", gleich);
  if (schonRichtig(o.items)) {
    // zur Sicherheit: Satzanfang an das Ende schieben (der Anfang steht nie in einer Gruppe), nie die Lösung
    const items = [...o.items.slice(1), o.items[0]!];
    o = { ...o, items, answer: bausteine.map((b) => items.indexOf(b)), ...(gleich ? { groups: gleich.map((g) => g.map((z) => items.indexOf(bausteine[z]!))).filter((g) => g.length >= 2) } : {}) };
  }
  const placeHints = bausteine.map((_, i) => (i === 0 ? "Womit fängt der Satz an? Wer oder was tut etwas?" : i === bausteine.length - 1 ? "Wie endet der Satz? Was fehlt, damit er vollständig ist?" : `Prüfe Platz ${i + 1}: Was kommt nach dem Anfang des Satzes?`));
  return { ...o, placeHints };
}

function sprache(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const paare = ausGruppen(rng, 4).map((p) => ({ links: p.alltag, rechts: fachSatz(p) }));
    return aufgabe(null, [step("Wie sagt man es im Alltag, und wie sagt man es in der Physik? Ordne jedem Alltagssatz den Satz aus der Physik zu.", [zuordnenHinweis(rng, paare)],
      "In der Physik sagen wir genau, was das Licht tut und wohin es läuft.", paare.map((x) => `${x.links} ${x.rechts}`).join("\n"))], "sprache 1");
  }
  if (level === 2) {
    const paare = ausGruppen(rng, 2);
    const ss = paare.map((p) => {
      // Ablenker weder aus der Sinngruppe von p noch aus der des anderen Schritts (sonst ist ein Ablenker die Antwort des anderen Schritts)
      const falsche = ausGruppen(rng, 2, paare).map((q) => ({ text: fachSatz(q), grund: `Dieser Satz beschreibt etwas anderes: „${q.alltag}“` }));
      return step(`Du sagst: „${p.alltag}“ Wie sagt man das in der Physik?`, [wahl(rng, fachSatz(p), falsche)], "Wähle den Satz, der genau beschreibt, was mit dem Licht passiert.", `In der Physik sagst du genau, was das Licht tut: ${fachSatz(p)}`);
    });
    return aufgabe(null, ss, `sprache 2 ${paare.map((p) => p.alltag).join()}`);
  }
  const p = pick(rng, SPRACHE);
  const bau = step(`Du sagst: „${p.alltag}“ Bilde den Satz, den man in der Physik sagt. Bringe die Bausteine in die richtige Reihenfolge.`, [ordnenSatz(rng, p.fach, p.gleich)],
    "Frage dich: Wer oder was tut etwas, und was genau tut es?", fachSatz(p));
  // zweiter Schritt mit anderen Sätzen als Schritt 1: drei neue Paare und ein Satz, der zu keinem passt (alle aus verschiedenen Sinngruppen)
  const [q, r2, r3, ablenker] = ausGruppen(rng, 4, [p], false) as [Satzpaar, Satzpaar, Satzpaar, Satzpaar];
  const drei = [q, r2, r3];
  const z = step("Welcher Satz aus der Alltagssprache passt zu welchem Satz aus der Physik? Einer der Sätze aus der Physik bleibt übrig.", [zuordnenHinweis(rng, drei.map((x) => ({ links: x.alltag, rechts: fachSatz(x) })), [fachSatz(ablenker)])],
    "Überlege, was mit dem Licht passiert.", drei.map((x) => `${x.alltag} ${fachSatz(x)}`).join("\n"));
  return aufgabe(null, [bau, z], `sprache 3 ${p.alltag} ${q.alltag}`);
}

// ---------------------------------------------------------------------------
// optik-sicht-verkehr: Sehen und Gesehenwerden

const SELBST = 0, ZURUECK = 1;
const VERKEHR_KARTEN: KorbKarte[] = [
  { text: "Rücklicht am Fahrrad", korb: SELBST }, { text: "Scheinwerfer am Auto", korb: SELBST }, { text: "Bremslicht", korb: SELBST }, { text: "Ampel", korb: SELBST }, { text: "Straßenlaterne", korb: SELBST }, { text: "Blinker", korb: SELBST },
  { text: "Rückstrahler am Fahrrad", korb: ZURUECK }, { text: "Reflexstreifen an der Jacke", korb: ZURUECK }, { text: "Verkehrsschild", korb: ZURUECK }, { text: "Katzenauge am Straßenrand", korb: ZURUECK }, { text: "Reflektor in den Speichen", korb: ZURUECK }, { text: "Warnweste", korb: ZURUECK },
];
const VERKEHR_FEHLER: Record<string, string> = {
  "Rückstrahler am Fahrrad": "Ein Rückstrahler leuchtet nicht selbst. Er wirft das Licht von Autoscheinwerfern zurück.",
  "Verkehrsschild": "Ein Verkehrsschild leuchtet nicht selbst. Du siehst es, weil Licht darauf fällt und zurückgeworfen wird.",
  "Rücklicht am Fahrrad": "Ein Rücklicht hat eine Lampe und leuchtet selbst.",
  "Katzenauge am Straßenrand": "Ein Katzenauge hat keine Lampe. Es wirft das Licht von Scheinwerfern zurück.",
};
/** Karten des Sortierschritts, die schon in der Zuordnung davor vorkommen (dort nicht noch einmal) */
const KARTE_ZU_MASSNAHME: Record<string, string> = { "Rücklicht": "Rücklicht am Fahrrad", "Rückstrahler": "Rückstrahler am Fahrrad", "Reflexstreifen an der Jacke": "Reflexstreifen an der Jacke", "Speichenreflektoren": "Reflektor in den Speichen" };
const MASSNAHMEN: { links: string; rechts: string; grund: string }[] = [
  { links: "Rücklicht", rechts: "Leuchtet selbst und zeigt nach hinten.", grund: "Hat ein Rücklicht eine eigene Lampe? Und wohin leuchtet sie?" },
  { links: "Rückstrahler", rechts: "Hat keine Lampe und wirft das Licht von Autos zurück, die von hinten kommen.", grund: "Hat ein Rückstrahler eine Lampe? Woher kommt das Licht, das du an ihm siehst?" },
  { links: "Reflexstreifen an der Jacke", rechts: "Wirft Licht zurück und macht mich zu Fuß sichtbar.", grund: "Haben Reflexstreifen eine Lampe? Was passiert mit dem Licht, das auf sie fällt?" },
  { links: "Vorderlicht am Rad", rechts: "Leuchtet selbst und beleuchtet den Weg, damit ich Hindernisse sehe.", grund: "Leuchtet ein Vorderlicht selbst? Wohin leuchtet es, und wozu?" },
  { links: "Speichenreflektoren", rechts: "Wirft Licht zurück und macht das Rad von der Seite sichtbar.", grund: "Haben Speichenreflektoren eine Lampe? Von wem kommt das Licht, das sie zurückwerfen?" },
  { links: "helle Kleidung", rechts: "Fällt schon in der Dämmerung auf, weil der Stoff viel Licht zurückwirft.", grund: "Hat helle Kleidung eine Lampe? Was macht der helle Stoff mit dem Licht?" },
];
type Aussage = { text: string; grund: string };
const SITUATIONEN: { situation: string; richtig: string[]; falsch: Aussage[] }[] = [
  { situation: "Es dämmert. Mia fährt mit dem Fahrrad ohne Licht. Sie trägt eine dunkle Jacke.", richtig: ["Autofahrer können Mia schlecht sehen.", "Mia sieht den Weg schlechter und wird schlechter gesehen.", "Rücklicht und Vorderlicht müssten an sein."], falsch: [{ text: "Mia ist sicher, denn sie sieht ja alle anderen.", grund: "Sehen und gesehen werden sind zwei verschiedene Dinge. Kommt von Mia Licht in die Augen der anderen?" }, { text: "Dunkle Kleidung wirft besonders viel Licht zurück.", grund: "Dunkle Kleidung wirft kaum Licht zurück. Deshalb wird man in ihr schlecht gesehen." }, { text: "Ohne Licht fährt Mia genauso sicher wie mit Licht.", grund: "Ohne Licht sieht Mia den Weg schlechter, und andere sehen Mia später." }] },
  { situation: "Ben geht im Herbst im Nebel zur Schule. Er trägt eine helle Jacke mit Reflexstreifen.", richtig: ["Die Streifen werfen das Licht von Autoscheinwerfern zurück.", "Ben fällt Autofahrern früher auf.", "Helle Kleidung hilft, gesehen zu werden."], falsch: [{ text: "Die Streifen leuchten von allein.", grund: "Reflexstreifen haben keine Lampe. Sie werfen nur Licht zurück, das auf sie fällt." }, { text: "Reflexstreifen helfen nur bei Tageslicht.", grund: "Reflexstreifen wirken gerade im Dunkeln, wenn Scheinwerferlicht auf sie fällt." }, { text: "Im Nebel sieht man alles besonders gut.", grund: "Im Nebel ist die Sicht schlechter. Deshalb ist es wichtig, aufzufallen." }] },
  { situation: "Lea fährt abends auf einer Landstraße ohne Straßenlaternen. Ihr Rad hat Rückstrahler und Rücklicht.", richtig: ["Der Rückstrahler wirft das Licht eines Autos zurück.", "Das Rücklicht leuchtet selbst.", "Autofahrer erkennen Lea von hinten."], falsch: [{ text: "Der Rückstrahler erzeugt sein Licht selbst.", grund: "Ein Rückstrahler hat keine Lampe. Er wirft nur fremdes Licht zurück." }, { text: "Lea braucht kein Licht, weil Autos Scheinwerfer haben.", grund: "Scheinwerfer leuchten nach vorn. Lea muss von hinten gesehen werden, dafür braucht sie eigenes Licht." }, { text: "Der Rückstrahler funktioniert nur, wenn die Sonne scheint.", grund: "Ein Rückstrahler wirft jedes Licht zurück, auch das von Scheinwerfern im Dunkeln." }] },
  { situation: "Tim steht abends an der Straße. Ein Auto kommt mit eingeschalteten Scheinwerfern. Tim trägt eine Warnweste.", richtig: ["Die Weste wirft Scheinwerferlicht zurück.", "Der Fahrer sieht Tim früher als ohne Weste.", "Tim ist ein beleuchteter Körper."], falsch: [{ text: "Die Weste ist eine Lichtquelle.", grund: "Eine Warnweste hat keine Lampe. Sie wirft nur Licht zurück, das auf sie fällt." }, { text: "Tim leuchtet selbst, weil die Weste so grell ist.", grund: "Auch eine grelle Weste leuchtet nicht selbst. Ohne Scheinwerferlicht bliebe sie dunkel." }, { text: "Die Weste hilft nur, wenn Tim eine Taschenlampe hat.", grund: "Die Weste wirft das Licht der Autoscheinwerfer zurück. Eine Taschenlampe braucht sie dafür nicht." }] },
  { situation: "Jonas fährt abends mit dem Roller auf dem Radweg. Er hat Vorderlicht und Rückstrahler, aber kein Rücklicht.", richtig: ["Der Rückstrahler wirft das Licht von Autoscheinwerfern zurück.", "Ein Rücklicht würde ihn von hinten noch besser sichtbar machen.", "Das Vorderlicht strahlt nach vorn, nicht nach hinten."], falsch: [{ text: "Der Rückstrahler leuchtet selbst, ein Rücklicht ist überflüssig.", grund: "Ein Rückstrahler leuchtet nicht selbst. Er braucht fremdes Licht, ein Rücklicht leuchtet immer." }, { text: "Von hinten sieht man das Vorderlicht genauso gut.", grund: "Das Vorderlicht strahlt nach vorn. Von hinten kommt von ihm kaum Licht an." }, { text: "Ohne Rücklicht ist Jonas für Autos unsichtbar, auch mit Rückstrahler.", grund: "Der Rückstrahler wirft das Licht der Scheinwerfer zurück. Jonas wird also gesehen, nur weniger gut." }] },
  { situation: "Emma wartet in der Dämmerung an der Bushaltestelle. Sie trägt einen dunkelblauen Mantel und hat keine Reflexstreifen.", richtig: ["Autofahrer sehen Emma spät, weil dunkle Kleidung wenig Licht zurückwirft.", "Ein Reflexband würde Emma besser sichtbar machen.", "Emma ist ein beleuchteter Körper, keine Lichtquelle."], falsch: [{ text: "Dunkle Kleidung leuchtet im Dämmerlicht selbst.", grund: "Kleidung hat keine Lampe. Sie wirft nur Licht zurück, und dunkle Kleidung wenig." }, { text: "Emma sieht gut, also sieht man auch sie gut.", grund: "Dass Emma sieht, sagt nichts darüber, ob andere sie sehen. Dafür muss Licht von ihr zu ihnen kommen." }, { text: "Reflexstreifen nützen nur, wenn die Sonne scheint.", grund: "Reflexstreifen wirken im Dunkeln, wenn Scheinwerferlicht auf sie fällt." }] },
  { situation: "Finn fährt im Winter um fünf Uhr mit dem Rad nach Hause. Es ist dunkel, die Straße hat Laternen. Sein Licht ist an.", richtig: ["Das Licht am Rad leuchtet selbst.", "Die Laternen helfen, sie ersetzen aber das Licht am Rad nicht.", "Mit Licht wird Finn auch in den Dunkelstellen zwischen den Laternen gesehen."], falsch: [{ text: "Wegen der Laternen braucht Finn kein eigenes Licht.", grund: "Zwischen den Laternen ist es dunkel. Dort wird Finn nur mit eigenem Licht gesehen." }, { text: "Sein Licht ist ein beleuchteter Körper.", grund: "Ein Licht am Rad hat eine Lampe und leuchtet selbst. Es ist eine Lichtquelle." }, { text: "Die Laternen leuchten nur, wenn Finn Licht am Rad hat.", grund: "Laternen leuchten für sich, unabhängig vom Licht am Rad." }] },
];
const VERKEHR_VORSCHLAG: { situation: string; richtig: string; falsch: { text: string; grund: string }[] }[] = [
  { situation: "Du fährst im Dunkeln mit dem Rad auf der Landstraße. Autofahrer sollen dich früh sehen.", richtig: "Licht vorn und hinten einschalten und Reflexstreifen tragen.", falsch: [{ text: "Eine schwarze Jacke tragen, damit man nicht blendet.", grund: "Dunkle Kleidung wirft kaum Licht zurück. Autofahrer sehen dich spät." }, { text: "Nur das Vorderlicht anschalten, das sieht man auch von hinten.", grund: "Das Vorderlicht strahlt nach vorn. Von hinten siehst du nur Rücklicht oder Rückstrahler." }, { text: "Das Licht nur anmachen, wenn ein Auto näher kommt.", grund: "Du musst immer gesehen werden, nicht erst, wenn das Auto da ist." }] },
  { situation: "Du gehst im Herbst morgens im Nebel zur Schule. Der Weg hat keine Laternen.", richtig: "Eine Warnweste oder Reflexstreifen tragen und am Rand gehen.", falsch: [{ text: "Schnell in der Mitte der Straße gehen, dann bist du bald da.", grund: "In der Mitte der Straße bist du in Gefahr, auch wenn du schnell gehst." }, { text: "Eine graue Jacke anziehen, die passt zum Nebel.", grund: "Du willst auffallen. Graue Kleidung ist im Nebel schwer zu sehen." }, { text: "Kopfhörer mit lauter Musik tragen, damit du dich sicher fühlst.", grund: "Mit lauter Musik hörst du Autos nicht. Auffallen und aufmerksam sein sind wichtig." }] },
  { situation: "Das Licht an deinem Fahrrad ist kaputt. Es wird schon dunkel.", richtig: "Das Rad schieben, bis das Licht repariert ist.", falsch: [{ text: "Trotzdem fahren, denn du kennst den Weg genau.", grund: "Ohne Licht siehst du schlecht und wirst auch nicht gesehen. Das ist gefährlich." }, { text: "Mit der Taschenlampe im Rucksack weiterfahren.", grund: "Im Rucksack leuchtet die Lampe niemandem. Man müsste sie sichtbar am Rad haben." }, { text: "Nur auf dem Gehweg und ganz schnell fahren.", grund: "Auch auf dem Gehweg ist ein Rad ohne Licht gefährlich. Du bist für andere unsichtbar." }] },
  { situation: "Du gehst abends mit dem Hund an einer unbeleuchteten Straße spazieren.", richtig: "Reflexband tragen und dem Hund ein Leuchthalsband umlegen.", falsch: [{ text: "Dunkle Kleidung tragen, damit der Hund dich findet.", grund: "Autofahrer sehen dunkle Kleidung spät. Du willst gesehen werden." }, { text: "Die Straßenmitte benutzen, dort sieht man dich besser.", grund: "Auf der Straße ist es gefährlich, auch wenn du dich dort sichtbar fühlst." }, { text: "Den Hund frei laufen lassen, dann fällt er den Autos auf.", grund: "Ein frei laufender Hund ist selbst in Gefahr. Mit Leuchthalsband und Leine seht ihr beide besser aus." }] },
  { situation: "Du radelst mittags bei Sonnenschein durch einen langen, dunklen Tunnel.", richtig: "Vorderlicht und Rücklicht einschalten, auch am hellen Tag.", falsch: [{ text: "Das Licht aus lassen, weil draußen die Sonne scheint.", grund: "Im Tunnel kommt kaum Sonnenlicht an. Ohne eigenes Licht wirst du schlecht gesehen." }, { text: "Auf den Rückstrahler vertrauen, der leuchtet von allein.", grund: "Ein Rückstrahler leuchtet nie von allein. Er wirft nur Licht zurück, das auf ihn fällt." }, { text: "Eine Sonnenbrille aufsetzen, dann sieht man dich besser.", grund: "Mit einer Sonnenbrille siehst du anders, aber für andere wirst du nicht sichtbarer." }] },
  { situation: "Mia fährt abends mit dem Rad durch den Park. Der Weg ist dunkel, die Wiese daneben auch.", richtig: "Beide Lichter am Rad einschalten, damit andere sie früh sehen.", falsch: [{ text: "Langsam fahren und laut klingeln, mehr braucht sie nicht.", grund: "Klingeln hilft nicht, wenn andere dich nicht sehen. Du brauchst Licht." }, { text: "Nur eine Warnweste anziehen und kein Licht am Rad einschalten.", grund: "Die Weste wirft nur Licht zurück. Ohne Lichtquelle in der Nähe sieht man sie kaum." }, { text: "Die Handylampe in die Hosentasche stecken und so fahren.", grund: "In der Tasche leuchtet sie niemandem. Das Licht muss am Rad sichtbar sein." }] },
  { situation: "Du bist als Fußgänger abends in einer Straße mit parkenden Autos unterwegs und willst die Straße überqueren.", richtig: "An einer beleuchteten Stelle überqueren und hell gekleidet sein.", falsch: [{ text: "Zwischen den parkenden Autos hindurchlaufen, wo dich keiner sieht.", grund: "Wenn dich keiner sieht, kann dich auch kein Fahrer bemerken. Du willst gesehen werden." }, { text: "Einfach rennen, dann bist du schnell auf der anderen Seite.", grund: "Rennen macht nicht sichtbarer. Mit hellem Licht und Reflexstoff wirst du besser gesehen." }, { text: "Nur auf die Ohren verlassen, denn Autos hört man ja.", grund: "Hören reicht nicht. Du musst die Autos auch sehen und selbst gesehen werden." }] },
  { situation: "Du gehst im Winter abends im Dunkeln zum Rodeln.", richtig: "Helle Kleidung tragen und eine Stirnlampe aufsetzen.", falsch: [{ text: "Schwarze Kleidung tragen, weil Schnee hell ist.", grund: "Im Dunkeln sieht man dunkle Kleidung schlecht, auch im Schnee." }, { text: "Ohne Lampe fahren und sich auf die Augen verlassen.", grund: "Ohne Licht sieht auch das beste Auge im Dunkeln nichts." }, { text: "Eine Lampe im Rucksack mitnehmen, aber nicht anschalten.", grund: "Im Rucksack leuchtet sie niemandem. Du musst sie sichtbar tragen." }] },
];

function sichtVerkehr(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = sample(rng, MASSNAHMEN, 3);
    const z = step("Welche Maßnahme dient welchem Zweck?", [zuordnen(rng, p)], "Überlege: Leuchtet das Teil selbst, oder wirft es nur Licht zurück?", p.map((x) => `${x.links}: ${x.rechts}`).join("\n"));
    const k = step("Sortiere: Was leuchtet selbst, was wirft nur Licht zurück?", [koerbe(rng, ["leuchtet selbst", "wirft Licht zurück"], VERKEHR_KARTEN.filter((c) => !p.some((x) => KARTE_ZU_MASSNAHME[x.links] === c.text)), 6, VERKEHR_FEHLER)],
      "Nur was eine Lampe hat, leuchtet selbst.", "Lampen leuchten selbst. Rückstrahler, Reflexstreifen und Schilder werfen das Licht von Scheinwerfern zurück.");
    return aufgabe(null, [z, k], `verkehr 1 ${p.map((x) => x.links).join()}`);
  }
  if (level === 2) {
    const s = pick(rng, SITUATIONEN);
    const r = sample(rng, s.richtig, 2), f = sample(rng, s.falsch, 2);
    const alle: (string | Aussage)[] = shuffled(rng, [...r, ...f]);
    const multi = step("Welche Aussagen stimmen?", [{ t: "choice", multiple: true, options: alle.map((a) => (typeof a === "string" ? a : a.text)), answer: alle.flatMap((a, i) => (typeof a === "string" ? [i] : [])), mistakes: alle.flatMap((a, i) => (typeof a === "string" ? [] : [{ option: i, message: a.grund }])) }],
      "Denke an Sender und Empfänger: Wer leuchtet, und wer wirft Licht zurück?", `Richtig: ${r.join(" ")} Gesehen wird, wer selbst leuchtet oder wer Licht zurückwirft, das auf ihn fällt.`);
    return aufgabe(s.situation, [multi], `verkehr 2 ${s.situation} ${alle.map((a) => (typeof a === "string" ? a : a.text)).join()}`);
  }
  const v = pick(rng, VERKEHR_VORSCHLAG);
  const frage = step("Welche Maßnahme ist am besten?", [wahl(rng, v.richtig, sample(rng, v.falsch, 2))], "Du willst gesehen werden und selbst gut sehen.", v.richtig);
  return aufgabe(v.situation, [frage], `verkehr 3 ${v.situation} ${frage.content.map((c) => (c.t === "choice" ? c.options.join() : "")).join()}`);
}

// ---------------------------------------------------------------------------
// optik-mond-erklaerung: Warum gibt es Mondphasen?

const WARUM: { frage: string; richtig: string; falsch: ({ text: string; grund: string } | string)[]; hint: string }[] = [
  { frage: "Warum sehen wir den Mond mal rund, mal als Sichel?", richtig: "Wir sehen mal mehr, mal weniger von der hellen Mondseite.", falsch: [{ text: "Der Schatten der Erde bedeckt den Mond verschieden stark.", grund: "Der Erdschatten trifft den Mond nur bei einer Mondfinsternis. Die Phasen haben eine andere Ursache." }, { text: "Der Mond wird im Lauf des Monats kleiner und wieder größer.", grund: "Der Mond selbst bleibt gleich groß und rund. Nur was wir von ihm sehen, ändert sich." }], hint: "Die Sonne beleuchtet immer eine Hälfte des Mondes." },
  { frage: "Wie viel vom Mond wird von der Sonne beleuchtet?", richtig: "Immer die Hälfte, die der Sonne zugewandt ist.", falsch: [{ text: "Bei Neumond gar nichts, bei Vollmond alles.", grund: "Der Mond wird immer zur Hälfte beleuchtet, auch bei Neumond. Wir sehen dann nur die andere Seite." }, { text: "Mal mehr, mal weniger, je nach Tag.", grund: "Die Sonne leuchtet immer gleich. Der Mond ist wie die Erde: Auf einer Seite ist Tag, auf der anderen Nacht." }], hint: "Der Mond ist wie die Erde: Eine Hälfte ist Tag, die andere Nacht." },
  { frage: "Was ändert sich, wenn der Mond um die Erde wandert?", richtig: "Unser Blick auf die beleuchtete Seite ändert sich.", falsch: [{ text: "Die Sonne beleuchtet ihn mal mehr, mal weniger.", grund: "Die Beleuchtung durch die Sonne bleibt gleich. Überlege, was sich sonst ändert." }, { text: "Der Mond verändert seine Form und seine Größe.", grund: "Der Mond ist immer dieselbe Kugel. Seine Form und seine Größe ändern sich nicht." }], hint: "Du schaust von der Erde aus mal von der einen, mal von der anderen Seite auf ihn." },
  { frage: "Warum sehen wir bei Vollmond die ganze helle Seite?", richtig: "Die Erde steht zwischen Sonne und Mond, seine helle Seite zeigt zu uns.", falsch: [{ text: "Bei Vollmond ist der Mond näher an der Sonne als sonst, deshalb ist er ganz hell.", grund: "Näher an der Sonne steht der Mond bei Neumond. Wo steht die Erde bei Vollmond?" }, { text: "Bei Vollmond leuchtet der Mond selbst, deshalb sehen wir ihn ganz.", grund: "Der Mond leuchtet nie selbst. Er wirft das Licht der Sonne zurück." }], hint: "Wo steht die Erde bei Vollmond?" },
  { frage: "Warum sehen wir bei Neumond fast nichts vom Mond?", richtig: "Die beleuchtete Seite zeigt von der Erde weg.", falsch: [{ text: "Der Mond steht dann im Schatten der Erde.", grund: "Der Mond steht bei Neumond zwischen Sonne und Erde, nicht im Erdschatten." }, { text: "Der Mond ist dann zu weit von der Sonne entfernt.", grund: "Bei Neumond steht der Mond nicht weit von der Sonne weg. Überlege, welche Seite von ihm zur Erde zeigt." }], hint: "Wo steht der Mond bei Neumond?" },
];
/** Schritt 3 von Stufe 2: Anwendung auf die andere Stellung (nicht die Fragen von Stufe 1) */
const MOND_NACH_VOLL: (typeof WARUM)[number] = { frage: "Wie sieht der Mond von der Erde aus, wenn er zwischen Sonne und Erde steht?", richtig: "Wir sehen fast nur seine dunkle Seite.", falsch: [{ text: "Wir sehen ihn als ganz runden Vollmond.", grund: "Der Vollmond steht auf der anderen Seite der Erde. Zwischen Sonne und Erde zeigt die helle Seite von uns weg." }, { text: "Wir sehen ihn als halbe helle Scheibe.", grund: "Einen Halbmond sehen wir, wenn wir von der Seite auf ihn schauen, nicht von dort aus." }], hint: "Welche Seite des Mondes beleuchtet die Sonne, und wohin zeigt sie?" };
const MOND_NACH_NEU: (typeof WARUM)[number] = { frage: "Wie sieht der Mond aus, wenn die Erde zwischen Sonne und Mond steht?", richtig: "Wir sehen seine ganze helle Seite.", falsch: [{ text: "Wir sehen ihn gar nicht, die Erde verdeckt ihn.", grund: "Meist liegt der Mond nicht im Erdschatten. Von der Erde aus sehen wir dann seine helle Seite." }, { text: "Wir sehen nur eine schmale Sichel.", grund: "Eine Sichel sehen wir, wenn der Mond fast zwischen Sonne und Erde steht, nicht hinter der Erde." }], hint: "Welche Seite des Mondes beleuchtet die Sonne, und wohin zeigt sie?" };
const MOND_SAETZE: Teil[][] = [
  ["Der Mond ", { richtig: "leuchtet nicht selbst", falsch: [{ text: "erzeugt sein Licht selbst", grund: "Was wirft der Mond zurück, und woher kommt dieses Licht?" }, { text: "ist ein kleiner Stern", grund: "Ein Stern wie die Sonne leuchtet selbst. Welche Aufgabe hat der Mond, wenn man den nächsten Satz liest?" }] }, ". Wir sehen ihn, weil er das Licht der Sonne zurückwirft."],
  ["Die Sonne beleuchtet immer die Hälfte des Mondes, die ihr ", { richtig: "zugewandt", falsch: [{ text: "abgewandt", grund: "Welche Seite des Mondes trifft das Sonnenlicht: die zur Sonne hin oder die von ihr weg?" }, { text: "entfernt", grund: "Welche Hälfte des Mondes sieht die Sonne? Die, die zu ihr zeigt, oder die andere?" }] }, " ist."],
  ["Bei Vollmond steht ", { richtig: "die Erde", falsch: ["der Mond", "die Sonne"] }, " in der Mitte, zwischen den beiden anderen."],
  ["Bei Neumond zeigt die helle Seite des Mondes ", { richtig: "von der Erde weg", falsch: ["zur Erde hin", "zur Seite"] }, "."],
  ["Von der hellen Seite des Mondes sehen wir von der Erde aus ", { richtig: "mal mehr, mal weniger", falsch: [{ text: "immer gleich viel", grund: "Denke an die Mondphasen: Sieht der Mond immer gleich aus?" }, { text: "immer die ganze Hälfte", grund: "Die ganze helle Hälfte sehen wir nur bei Vollmond. Wie ist es bei einer Sichel?" }] }, "."],
  ["Der Mond braucht für einen Umlauf um die Erde etwa einen ", { richtig: "Monat", falsch: [{ text: "Tag", grund: "Wie lange dauert es von einem Vollmond bis zum nächsten: einen Tag oder viel länger?" }, { text: "Jahr", grund: "Wie oft im Jahr ist Vollmond: nur einmal oder öfter?" }] }, "."],
];
const MOND_ERDSCHATTEN: RechtFall[] = [
  { thema: "Halbmond", richtig: "Beim Halbmond schauen wir von der Seite auf die beleuchtete Hälfte.", falsch: "Beim Halbmond liegt eine Hälfte des Mondes im Schatten der Erde.", grund: "Die dunkle Hälfte wird nicht von der Erde verdeckt. Sie ist nur die Seite, die von der Sonne abgewandt ist.", falscheGruende: ["Beim Halbmond ist der Mond nur halb so groß.", "Beim Halbmond leuchtet nur die Hälfte des Mondes selbst."], irrtum: "Die dunkle Hälfte liegt nicht im Erdschatten. Sie ist die Seite, die von der Sonne weg zeigt." },
  { thema: "Sichel", richtig: "Bei der Sichel sehen wir nur einen schmalen Streifen der beleuchteten Seite.", falsch: "Bei der Sichel schiebt sich die Erde vor den Mond.", grund: "Die Erde steht nicht im Weg. Der Mond steht fast zwischen uns und der Sonne, deshalb sehen wir nur wenig von seiner hellen Seite.", falscheGruende: ["Bei der Sichel ist der Mond zerbrochen.", "Die Sonne beleuchtet bei der Sichel nur einen Streifen."], irrtum: "Die Erde schiebt sich nur bei einer Mondfinsternis vor den Mond, nicht bei der Sichel." },
];

function mondErklaerung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const pos0 = pick(rng, [1, 2, 3, 5, 6, 7]);
    const w = sample(rng, WARUM, 2);
    // das Bild zeigt zur ersten Frage die passende Stellung (Vollmond-Frage: Vollmond, Neumond-Frage: Neumond)
    const pos = w[0] === WARUM[3] ? 4 : w[0] === WARUM[4] ? 0 : pos0;
    const ss = w.map((f, i) => step(f.frage, [...(i === 0 ? [mondBeides(pos)] : []), wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig));
    return aufgabe("Die Sonne beleuchtet den Mond. Das Bild zeigt auch, wie er von der Erde aus aussieht.", ss, `erklaerung 1 ${pos} ${w.map((f) => f.frage).join()}`);
  }
  if (level === 2) {
    const sonne = rng() < 0.5 ? "links" : "rechts";
    const pos0 = pick(rng, [1, 2, 3, 5, 6, 7]);
    // Schritt 3 fragt nach der Stellung, die der Versuch nicht ist: Die Sätze zu Voll- und Neumond (und damit deren Antwort) stehen nie in Schritt 1
    const saetze = sample(rng, MOND_SAETZE.filter((x) => x !== MOND_SAETZE[2] && x !== MOND_SAETZE[3]), 2);
    const pos = pos0;
    const zielPhase = rng() < 0.5 ? 4 : 0;
    const lueck = step("Ergänze die Sätze. Wähle jeweils die richtige Möglichkeit.", saetze.map((s) => luecken(rng, s)), "Schau auf das Bild: Wo stehen Sonne, Erde und Mond zueinander, und welche Seite des Mondes ist hell?", saetze.map(satzAus).join("\n"));
    const versuch = zielPhase === 4
      ? step("Probiere es aus: Zieh den Mond dorthin, wo die Erde seine ganze helle Seite sieht.", [mondGap({ ziel: "phase", phase: 4, start: pick(rng, [1, 2, 6, 7]), sonne })],
        "Wo muss der Mond stehen, damit die Erde seine ganze helle Seite sieht?", "Beim Vollmond zeigt die ganze beleuchtete Seite zur Erde. Beim Wandern des Mondes ist trotzdem immer die Hälfte hell.")
      : step("Probiere es aus: Zieh den Mond dorthin, wo die Erde nur seine dunkle Seite sieht.", [mondGap({ ziel: "phase", phase: 0, start: pick(rng, [2, 3, 5, 6]), sonne })],
        "Wo steht der Mond, wenn die Sonne seine helle Seite von uns weg beleuchtet?", "Beim Neumond ist die Hälfte hell, die der Sonne zugewandt ist. Sie zeigt von der Erde weg. Darum sehen wir fast nichts vom Mond.");
    // Schritt 3 knüpft an den Versuch an (Vollmond oder Neumond) und wiederholt nicht die Frage von Stufe 1
    const f = zielPhase === 4 ? MOND_NACH_VOLL : MOND_NACH_NEU;
    return aufgabe(null, [step("Schau dir das Bild an und ergänze die Sätze.", [mondBahn(pos, sonne), ...lueck.content], lueck.hint!, lueck.explanation!), versuch, step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig)], `erklaerung 2 ${pos} ${sonne} ${saetze.map(satzAus).join()} ${f.frage}`);
  }
  const fall = pick(rng, MOND_ERDSCHATTEN);
  const pos = pick(rng, [2, 6]);
  const sonne = rng() < 0.5 ? "links" : "rechts";
  const verm = shuffled(rng, ["Immer genau die Hälfte.", "Mal mehr, mal weniger.", "Bei Neumond gar nichts."]);
  const v = vorhersageSchritte({
    frage: "Du ziehst den Mond einmal um die Erde. Wie viel vom Mond wird dabei von der Sonne beleuchtet?",
    vermutungen: verm, richtig: verm.indexOf("Immer genau die Hälfte."), situation: [{ t: "mond", ansicht: "bahn", sonne }],
    versuch: step("Probiere es aus: Zieh den Mond dorthin, wo wir Neumond sehen. Schau auf die helle Seite des Mondes.", [mondGap({ ziel: "phase", phase: 0, start: pick(rng, [2, 3, 5, 6]), sonne })],
      "Wo steht der Mond, wenn die Sonne seine helle Seite von uns weg beleuchtet?", "Auch beim Neumond ist die Hälfte hell, die der Sonne zugewandt ist. Sie zeigt nur von der Erde weg."),
    beobachtung: "Der Mond ist auf der Bahn immer zur Hälfte hell, und zwar auf der Seite, die zur Sonne zeigt.", warum: "Warum ändert sich dann, was wir sehen?",
    erklaerung: wahl(rng, "Wir sehen ihn von der Erde aus von einer anderen Seite.", [{ text: "Die Sonne beleuchtet den Mond jeden Tag anders.", grund: "Die Sonne beleuchtet ihn immer gleich: immer eine Hälfte." }, { text: "Der Schatten der Erde deckt ihn mal mehr, mal weniger zu.", grund: "Den Erdschatten gibt es nur bei einer Mondfinsternis." }]),
    hint: "Wo stehen Erde und Mond zur Sonne?", explanation: "Die beleuchtete Hälfte bleibt gleich. Nur unser Blickwinkel von der Erde aus ändert sich.",
  }, 0);
  const [recht] = werHatRecht(rng, fall) as [Step];
  const rechtMitGrund: Step = { ...recht, explanation: `${recht.explanation} ${fall.grund}` };
  return aufgabe(null, [...v, rechtMitGrund], `erklaerung 3 ${pos} ${sonne} ${fall.thema}`);
}

// ---------------------------------------------------------------------------

export const phy5OptikLichtBlocks: BlockDef[] = [
  block("optik-lichtbuendel", lichtbuendel),
  block("optik-sprache", sprache),
  block("optik-sicht-verkehr", sichtVerkehr),
  block("optik-mond-erklaerung", mondErklaerung),
];
