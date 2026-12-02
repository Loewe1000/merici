// Physik 5, Kapitel 1.4 „Orientierung mit Magneten“ (Katalog JG05-06): magnet-orientieren (Kompassrose und Karte als Bild: Himmelsrichtungen benennen,
// Wegbeschreibung umsetzen, gestörten Kompass erkennen; Szene t: "magnetszene") und magnet-kompass-geschichte (Kompass in Seefahrt und Entdeckungen).
import type { BlockDef, Content, Level, MagnetszeneSzene, Rng } from "../types";
import { kartenRichtung, nachRichtung, richtungName } from "../physik/magnetszene";
import { aufgabe, block, koerbe, ordnenGemischt, pick, sample, shuffled, step, wahl, type Gen, type KorbKarte } from "./phy5-kit";

/** altCaption = frühere Bildunterschrift: nur der Wortlaut wurde verbessert, der Fingerabdruck bleibt */
const szene = (s: MagnetszeneSzene, caption?: string, altCaption?: string): Content => ({ t: "magnetszene", szene: s, ...(caption ? { caption } : {}), ...(altCaption ? { keyAs: [{ t: "magnetszene", szene: s, caption: altCaption }] } : {}) });

// ---------------------------------------------------------------------------
// magnet-orientieren

const ORTE = ["Schule", "See", "Kirche", "Wald", "Burg", "Zoo", "Hafen", "Turm", "Markt", "Bahnhof", "Park", "Eisdiele"];
const SPALTEN = 6, ZEILEN = 4;
const imGitter = (x: number, y: number) => x >= 0 && x < SPALTEN && y >= 0 && y < ZEILEN;
/** Richtung 0 = Norden, 1 = Nordosten … → Schritt (x nach Osten, y nach Süden) */
const SCHRITT: [number, number][] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

/** je falscher Option ein anderer Satz, damit zwei Fehlversuche nicht dieselbe Rückmeldung bekommen */
const wechsel = (i: number, saetze: string[]) => saetze[i % saetze.length]!;

function richtungsOptionen(rng: Rng, richtig: number, nurHaupt: boolean): { optionen: string[]; antwort: number; gegen: number } {
  const pool = nurHaupt ? [0, 2, 4, 6] : [1, 3, 5, 7];
  const alle = shuffled(rng, pool.includes(richtig) ? pool : [richtig, ...pool.slice(0, 3)]);
  return { optionen: alle.map(richtungName), antwort: alle.indexOf(richtig), gegen: (richtig + 4) % 8 };
}

function orientierenStufe1(rng: Rng): Gen {
  // Schritt 1: Pfeil auf der Rose
  const haupt = rng() < 0.65;
  const k = haupt ? 2 * Math.floor(rng() * 4) : 1 + 2 * Math.floor(rng() * 4);
  const o = richtungsOptionen(rng, k, haupt);
  const rose = step("Der Pfeil zeigt in eine Himmelsrichtung. Nach welcher Himmelsrichtung zeigt er?", [
    szene({ art: "rose", pfeil: k * 45, namen: !haupt, achter: !haupt }, "Oben liegt Norden (N)."),
    { t: "choice", options: o.optionen.map((n) => `nach ${n}`), answer: [o.antwort], mistakes: o.optionen.flatMap((n, option) => (option === o.antwort ? [] : [{ option, message: n === richtungName(o.gegen) ? "Liegt die Spitze des Pfeils dort, oder das andere Ende?" : wechsel(option, ["Wo liegt auf der Rose Norden? Wohin zeigt der Pfeil von dort aus gesehen?", "Vergleiche den Pfeil mit dem N oben. Zeigt er nach rechts oder links, nach oben oder unten?", "Wo liegt die Spitze des Pfeils, wenn Norden oben ist?"]) }])) },
  ], "Oben liegt Norden. Rechts liegt Osten, unten Süden und links Westen.", `Der Pfeil zeigt ${nachRichtung(k)}.`);

  // Schritt 2: Ort auf der Karte
  let sx = 0, sy = 0, tx = 0, ty = 0, d = 1, kk = 0;
  for (let i = 0; i < 200; i++) {
    kk = Math.floor(rng() * 8);
    d = 1 + Math.floor(rng() * 3);
    sx = Math.floor(rng() * SPALTEN); sy = Math.floor(rng() * ZEILEN);
    tx = sx + SCHRITT[kk]![0] * d; ty = sy + SCHRITT[kk]![1] * d;
    if (imGitter(tx, ty)) break;
  }
  const namen = shuffled(rng, ORTE);
  const ziel = namen[0]!;
  const orte = [{ name: ziel, x: tx, y: ty }];
  for (const n of namen.slice(1, 4)) {
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(rng() * SPALTEN), y = Math.floor(rng() * ZEILEN);
      if ((x === sx && y === sy) || orte.some((p) => p.x === x && p.y === y)) continue;
      orte.push({ name: n, x, y });
      break;
    }
  }
  const r = kartenRichtung(sx, sy, tx, ty) ?? kk;
  const o2 = richtungsOptionen(rng, r, r % 2 === 0);
  const karte = step(`In welcher Himmelsrichtung liegt „${ziel}“, von dir aus gesehen?`, [
    szene({ art: "karte", orte: shuffled(rng, orte), standort: { x: sx, y: sy }, rose: true }, "„Du“ stehst auf dem Punkt mit der Beschriftung „Du“.", "„Du“ stehst auf dem blauen Punkt."),
    { t: "choice", options: o2.optionen.map((n) => `im ${n}`), answer: [o2.antwort], mistakes: o2.optionen.flatMap((n, option) => (option === o2.antwort ? [] : [{ option, message: n === richtungName(o2.gegen) ? `Von wo aus schaust du: von „Du“ oder von „${ziel}“?` : wechsel(option, [`Geh im Kopf von „Du“ zu „${ziel}“. Wohin gehst du, wenn Norden oben liegt?`, `Liegt „${ziel}“ von „Du“ aus links oder rechts, oberhalb oder unterhalb?`, `Gehst du von „Du“ zu „${ziel}“ eher nach oben, unten, links oder rechts?`]) }])) },
  ], "Geh mit dem Finger von „Du“ zum Ziel. Wohin gehst du, wenn Norden oben ist?", `„${ziel}“ liegt im ${richtungName(r)}.`);
  return aufgabe("Die Kompassrose zeigt dir die Himmelsrichtungen.", [rose, karte], `orientieren 1 ${k} ${ziel} ${sx}${sy}${tx}${ty}`);
}

interface Strecke { dir: number; len: number }
const HAUPT = [0, 2, 4, 6];
const feld = (n: number) => (n === 1 ? "1 Feld" : `${n} Felder`);
const wegText = (a: Strecke, b: Strecke) => `${feld(a.len)} ${nachRichtung(a.dir)}, dann ${feld(b.len)} ${nachRichtung(b.dir)}`;
const endpunkt = (sx: number, sy: number, a: Strecke, b: Strecke): [number, number] => [sx + SCHRITT[a.dir]![0] * a.len + SCHRITT[b.dir]![0] * b.len, sy + SCHRITT[a.dir]![1] * a.len + SCHRITT[b.dir]![1] * b.len];

/** zufälliger Weg aus zwei Strecken im Gitter (zweite Strecke senkrecht zur ersten) */
function zufallsWeg(rng: Rng): { sx: number; sy: number; a: Strecke; b: Strecke } {
  for (let i = 0; i < 300; i++) {
    const a: Strecke = { dir: pick(rng, HAUPT), len: 1 + Math.floor(rng() * 3) };
    const b: Strecke = { dir: (a.dir + (rng() < 0.5 ? 2 : 6)) % 8, len: 1 + Math.floor(rng() * 3) };
    const sx = Math.floor(rng() * SPALTEN), sy = Math.floor(rng() * ZEILEN);
    const [ex, ey] = endpunkt(sx, sy, a, b);
    const [cx, cy] = [sx + SCHRITT[a.dir]![0] * a.len, sy + SCHRITT[a.dir]![1] * a.len];
    if (imGitter(ex, ey) && imGitter(cx, cy)) return { sx, sy, a, b };
  }
  return { sx: 1, sy: 2, a: { dir: 2, len: 2 }, b: { dir: 0, len: 1 } };
}

/** falsche Wege zu einem Weg: eine Strecke in Gegenrichtung, Längen vertauscht, eine Strecke länger */
function falscheWege(a: Strecke, b: Strecke): { a: Strecke; b: Strecke; fehler: string; ziel: string }[] {
  const out: { a: Strecke; b: Strecke; fehler: string; ziel: string }[] = [
    { a: { ...a, dir: (a.dir + 4) % 8 }, b, fehler: "Wohin zeigt der Pfeil im ersten Stück des Weges?", ziel: "Hier wärst du das erste Stück in die Gegenrichtung gegangen." },
    { a, b: { ...b, dir: (b.dir + 4) % 8 }, fehler: "Wohin zeigt der Pfeil im zweiten Stück des Weges?", ziel: "Hier wärst du das zweite Stück in die Gegenrichtung gegangen." },
    { a: { ...a, dir: (a.dir + 4) % 8 }, b: { ...b, dir: (b.dir + 4) % 8 }, fehler: "Wohin zeigt der Pfeil im ersten, wohin im zweiten Stück des Weges?", ziel: "Hier wärst du beide Stücke in die Gegenrichtung gegangen." },
  ];
  if (a.len !== b.len) out.push({ a: { ...a, len: b.len }, b: { ...b, len: a.len }, fehler: "Passen die Längen der beiden Stücke zur Reihenfolge im Bild?", ziel: "Hier hättest du die Längen der beiden Stücke vertauscht." });
  out.push({ a: { ...a, len: a.len + 1 }, b, fehler: "Zähle die Kästchen im ersten Stück des Weges noch einmal.", ziel: "Hier wärst du das erste Stück ein Feld zu weit gegangen." }, { a, b: { ...b, len: b.len + 1 }, fehler: "Zähle die Kästchen im zweiten Stück des Weges noch einmal.", ziel: "Hier wärst du das zweite Stück ein Feld zu weit gegangen." });
  return out;
}

function orientierenStufe2(rng: Rng): Gen {
  // Schritt 1: Wegbeschreibung → Zielpunkt
  let w = zufallsWeg(rng);
  let mitFalsch: ReturnType<typeof falscheWege> = [];
  for (let i = 0; i < 40; i++) {
    w = zufallsWeg(rng);
    const ende = endpunkt(w.sx, w.sy, w.a, w.b).join(",");
    const gesehen = new Set([ende, `${w.sx},${w.sy}`]);
    mitFalsch = [];
    for (const f of shuffled(rng, falscheWege(w.a, w.b))) {
      const [x, y] = endpunkt(w.sx, w.sy, f.a, f.b);
      const key = `${x},${y}`;
      if (!imGitter(x, y) || gesehen.has(key)) continue;
      gesehen.add(key);
      mitFalsch.push(f);
      if (mitFalsch.length === 3) break;
    }
    if (mitFalsch.length === 3) break;
  }
  const alle = shuffled(rng, [{ a: w.a, b: w.b, fehler: "", ziel: "", richtig: true }, ...mitFalsch.map((f) => ({ ...f, richtig: false }))]);
  const marken = alle.map((e, i) => { const [x, y] = endpunkt(w.sx, w.sy, e.a, e.b); return { x, y, text: String.fromCharCode(65 + i) }; });
  const richtigIdx = alle.findIndex((e) => e.richtig);
  const ziel = step(`Geh ${wegText(w.a, w.b)}. Wo kommst du an?`, [
    szene({ art: "karte", orte: [], standort: { x: w.sx, y: w.sy }, marken, rose: true }, "Ein Feld ist ein Kästchen der Karte. Du startest beim Punkt „Du“.", "Ein Feld ist ein Kästchen der Karte. Du startest beim blauen Punkt."),
    { t: "choice", options: marken.map((m) => `Ziel ${m.text}`), answer: [richtigIdx], mistakes: alle.flatMap((e, option) => (e.richtig ? [] : [{ option, message: `${e.ziel} Geh Kästchen für Kästchen.` }])) },
  ], "Geh mit dem Finger vom Punkt „Du“ aus Kästchen für Kästchen. Norden ist oben.", `Du kommst bei Ziel ${marken[richtigIdx]!.text} an.`);

  // Schritt 2: eingezeichneten Weg beschreiben
  const v = zufallsWeg(rng);
  const ecke = { x: v.sx + SCHRITT[v.a.dir]![0] * v.a.len, y: v.sy + SCHRITT[v.a.dir]![1] * v.a.len };
  const [vx, vy] = endpunkt(v.sx, v.sy, v.a, v.b);
  const falsch = sample(rng, falscheWege(v.a, v.b).filter((f) => wegText(f.a, f.b) !== wegText(v.a, v.b)), 2);
  const texte = shuffled(rng, [{ t: wegText(v.a, v.b), ok: true, fehler: "" }, ...falsch.map((f) => ({ t: wegText(f.a, f.b), ok: false, fehler: f.fehler }))]);
  const beschr = step("Welche Wegbeschreibung passt zum eingezeichneten Weg?", [
    szene({ art: "karte", orte: [], standort: { x: v.sx, y: v.sy }, weg: [{ x: v.sx, y: v.sy }, ecke, { x: vx, y: vy }], rose: true }, "Der Pfeil zeigt den Weg vom Punkt „Du“ aus.", "Der Pfeil zeigt den Weg vom blauen Punkt aus."),
    { t: "choice", options: texte.map((x) => x.t), answer: [texte.findIndex((x) => x.ok)], mistakes: texte.flatMap((x, option) => (x.ok ? [] : [{ option, message: `${x.fehler} Folge dem Pfeil noch einmal.` }])) },
  ], "Folge dem Pfeil. In welche Richtung geht das erste Stück, in welche das zweite? Zähle die Kästchen.", `Der Weg geht ${wegText(v.a, v.b)}.`);
  return aufgabe("Mit Karte und Kompass findest du den Weg.", [ziel, beschr], `orientieren 2 ${wegText(w.a, w.b)} ${w.sx}${w.sy} ${wegText(v.a, v.b)} ${v.sx}${v.sy}`);
}

interface Ding { name: string; grund: string }
const STOERT: Ding[] = [
  { name: "Stahlträger", grund: "Stahl enthält Eisen. Die Nadel ist ein Magnet und wird vom Eisen angezogen." },
  { name: "Auto", grund: "Ein Auto besteht großenteils aus Eisen und Stahl. Die Nadel wird davon angezogen." },
  { name: "Lautsprecher", grund: "In einem Lautsprecher steckt ein Magnet. Er lenkt die Kompassnadel ab." },
  { name: "Eisenzaun", grund: "Ein Eisenzaun enthält Eisen. Die Nadel wird davon angezogen." },
  { name: "Stabmagnet", grund: "Ein Magnet in der Nähe zieht die Nadel an und lenkt sie ab." },
  { name: "Fahrrad aus Stahl", grund: "Stahl enthält Eisen. Die Nadel wird davon angezogen." },
  { name: "Schlüsselbund", grund: "Die Schlüssel sind aus Eisen oder Stahl. Die Nadel wird davon angezogen." },
];
const RUHIG = ["Holzbank", "Plastikeimer", "Glasflasche", "Rucksack aus Stoff", "Baum", "Papiertüte", "Sandkasten", "Alufolie"];

const kompassKarte = (titel: string, nadel: number, d: Ding & { stoert: boolean }): Content => szene({ art: "kompass", nadel, titel, gegenstand: { name: d.name, stoert: d.stoert } });

function orientierenStufe3(rng: Rng): Gen {
  const stoerer = pick(rng, STOERT);
  const ruhige = sample(rng, RUHIG, 2);
  const eintraege = shuffled(rng, [
    { d: { ...stoerer, stoert: true }, nadel: pick(rng, [40, 55, 70, 85]) },
    ...ruhige.map((name) => ({ d: { name, grund: "", stoert: false }, nadel: 0 })),
  ]);
  const idx = eintraege.findIndex((e) => e.d.stoert);
  const buchstabe = (i: number) => String.fromCharCode(65 + i);
  const finde = step("Alle drei Kompasse liegen am selben Ort. Bei einem ist die Nadel gestört. Welcher Kompass ist es?", [{
    t: "choice", options: eintraege.map((_, i) => `Kompass ${buchstabe(i)}`), answer: [idx],
    cards: eintraege.map((e, i) => kompassKarte(buchstabe(i), e.nadel, e.d)),
    mistakes: eintraege.flatMap((_, option) => (option === idx ? [] : [{ option, message: wechsel(option, ["Bei diesem Kompass zeigt die Nadel nach Norden. Gesucht ist der Kompass, bei dem sie abweicht.", "Auch hier zeigt die Nadel so, wie sie soll. Welche Nadel weicht ab?", "Die Nadel dieses Kompasses wird nicht abgelenkt. Schau noch einmal auf die anderen beiden."]) }])),
  }], "Am selben Ort müssen alle Nadeln nach Norden zeigen. Welche tut es nicht?", `Die Nadel von Kompass ${buchstabe(idx)} zeigt nicht nach Norden.`);
  const warum = step(`Warum zeigt die Nadel bei Kompass ${buchstabe(idx)} nicht nach Norden?`, [wahl(rng, "Neben dem Kompass liegt etwas mit Eisen oder einem Magneten.", [
    { text: "An diesem Ort hat die Erde einen zweiten Nordpol.", grund: "Die anderen beiden Kompasse liegen am selben Ort. Zeigen deren Nadeln nach Norden?" },
    { text: "Die Nadel ist kaputt und zeigt zufällig irgendwohin.", grund: "Was liegt bei diesem Kompass neben der Nadel, und bei den anderen nicht?" },
    { text: "Neben dem Kompass liegt etwas Warmes, das die Nadel dreht.", grund: `Von Wärme steht nichts auf den Karten. Was liegt bei Kompass ${buchstabe(idx)} neben dem Kompass?` },
  ])], "Die Nadel ist ein kleiner Magnet. Was zieht Magnete an?", stoerer.grund);
  const massnahme = pick(rng, [
    { f: "Was tust du, damit der Kompass richtig nach Norden zeigt?", r: "Mit dem Kompass weit weg von Eisen gehen.", w: [{ text: "Den Kompass noch näher an den Gegenstand halten.", grund: "Wird die Nadel näher am Gegenstand mehr oder weniger abgelenkt? Was folgt daraus für deinen Weg?" }, { text: "Den Kompass einige Male kräftig schütteln.", grund: "Was lenkt die Nadel ab? Ändert sich das, wenn du den Kompass schüttelst?" }] },
    { f: "Du willst die Himmelsrichtung genau bestimmen. Wo ist der beste Platz für den Kompass?", r: "Auf einer freien Wiese, weit weg von Autos.", w: [{ text: "Direkt neben einem geparkten Auto.", grund: "Woraus besteht ein Auto großenteils? Was macht das mit der Nadel?" }, { text: "Auf einem Tisch aus Stahl in der Halle.", grund: "Was steckt im Stahl? Was macht das mit der Nadel?" }] },
  ]);
  const tun = step(massnahme.f, [wahl(rng, massnahme.r, massnahme.w)], "Die Nadel soll nur vom Erdmagnetfeld gelenkt werden.", massnahme.r);
  return aufgabe("Ein Kompass zeigt nur dann richtig nach Norden, wenn nichts Magnetisches in der Nähe ist.", [finde, warum, tun], `orientieren 3 ${stoerer.name} ${ruhige.join(",")} ${idx} ${massnahme.f}`);
}

// ---------------------------------------------------------------------------
// magnet-kompass-geschichte

const GEWESEN = 0, NICHT_GEWESEN = 1;
const KOMPASS_ZWECK: KorbKarte[] = [
  { text: "Den Kurs auch bei Nebel halten.", korb: GEWESEN }, { text: "Die Himmelsrichtung bei bedecktem Himmel bestimmen.", korb: GEWESEN },
  { text: "Nachts die Richtung finden.", korb: GEWESEN }, { text: "Weit von der Küste entfernt die Richtung halten.", korb: GEWESEN },
  { text: "Eine Route nach der Karte einhalten.", korb: GEWESEN },
  { text: "Die Tiefe des Meeres messen.", korb: NICHT_GEWESEN }, { text: "Das Wetter vorhersagen.", korb: NICHT_GEWESEN },
  { text: "Die Windstärke bestimmen.", korb: NICHT_GEWESEN }, { text: "Die genaue Uhrzeit anzeigen.", korb: NICHT_GEWESEN },
  { text: "Die Entfernung zum Hafen messen.", korb: NICHT_GEWESEN },
];
const ZWECK_FEHLER: Record<string, string> = {
  "Den Kurs auch bei Nebel halten.": "Zeigt ein Kompass auch bei Nebel die Richtung?",
  "Die Himmelsrichtung bei bedecktem Himmel bestimmen.": "Braucht der Kompass die Sonne oder die Sterne, um die Richtung zu zeigen?",
  "Nachts die Richtung finden.": "Muss es hell sein, damit sich die Nadel nach Norden dreht?",
  "Weit von der Küste entfernt die Richtung halten.": "Braucht der Kompass Land in der Nähe, damit er die Richtung zeigt?",
  "Eine Route nach der Karte einhalten.": "Auf der Karte steht eine Himmelsrichtung für die Fahrt. Womit prüfst du sie auf dem Schiff?",
  "Die Tiefe des Meeres messen.": "Zeigt eine Magnetnadel, wie tief das Wasser ist?",
  "Das Wetter vorhersagen.": "Kann eine Magnetnadel etwas über das Wetter von morgen sagen?",
  "Die Windstärke bestimmen.": "Dreht sich die Nadel stärker, wenn der Wind stärker weht?",
  "Die genaue Uhrzeit anzeigen.": "Zeigt die Nadel eines Kompasses eine Zeit an oder eine Richtung?",
  "Die Entfernung zum Hafen messen.": "Zeigt die Nadel, wie weit der Hafen entfernt ist, oder nur, in welcher Richtung Norden liegt?",
};

const FOLGEN_JA = [
  "Schiffe konnten sich auch weit von der Küste entfernen.", "Entdeckungsfahrten über die Ozeane wurden leichter.", "Der Handel zwischen weit entfernten Ländern nahm zu.",
  "Seeleute konnten ihren Kurs auch bei Nebel halten.", "Neue Seekarten mit Kompassrose entstanden.",
];
const FOLGEN_NEIN = [
  "Seeleute brauchten keine Karten mehr.", "Auf See gab es keine Stürme mehr.", "Man erkannte durch den Kompass, dass die Erde rund ist.",
  "Die Schiffe fuhren dadurch viel schneller.", "Der Kompass zeigte den Seeleuten, wo Land liegt.",
];
const FOLGEN_GRUND: Record<string, string> = {
  "Seeleute brauchten keine Karten mehr.": "Der Kompass zeigt nur die Richtung. Für den Weg brauchten die Seeleute weiter Karten.",
  "Auf See gab es keine Stürme mehr.": "Der Kompass beeinflusst das Wetter nicht.",
  "Man erkannte durch den Kompass, dass die Erde rund ist.": "Dass die Erde rund ist, hat man anders herausgefunden. Der Kompass zeigt nur die Richtung.",
  "Die Schiffe fuhren dadurch viel schneller.": "Die Geschwindigkeit hängt vom Schiff und vom Wind ab, nicht vom Kompass.",
  "Der Kompass zeigte den Seeleuten, wo Land liegt.": "Der Kompass zeigt nur die Himmelsrichtung. Wo Land liegt, sagen Karten und der Blick auf die Küste.",
};

const ZEITLEISTE = [
  { text: "Um 1100: Seeleute in China benutzen den Kompass auf ihren Schiffen.", jahr: "um 1100" },
  { text: "Um 1200: Der Kompass wird in Europa bekannt.", jahr: "um 1200" },
  { text: "Um 1300: Nadel und Windrose kommen zusammen in eine Dose, den Schiffskompass.", jahr: "um 1300" },
  { text: "1492: Kolumbus segelt mit dem Kompass nach Westen und erreicht Amerika.", jahr: "1492" },
  { text: "Um 1908: Der Kreiselkompass, ein Kompass ohne Magnet, wird für Schiffe gebaut.", jahr: "um 1908" },
  { text: "Um 1995: Satelliten helfen Schiffen, ihre Position zu finden (GPS).", jahr: "um 1995" },
];

interface Frage { frage: string; richtig: string; falsch: { text: string; grund: string }[]; hint: string }
/** Schritt 2 hat je Stufe einen eigenen Pool: keine Frage kommt in zwei Stufen vor */
const FRAGEN_1: Frage[] = [
  { frage: "Heute helfen Satelliten bei der Navigation. Warum haben viele Schiffe trotzdem noch einen Kompass?", hint: "Was passiert mit Geräten, die Strom brauchen, wenn der Strom ausfällt?", richtig: "Er funktioniert auch ohne Strom.",
    falsch: [{ text: "Er zeigt genauer als jedes Navigationsgerät.", grund: "Zeigt der Kompass die Richtung auf den Grad genau oder nur ungefähr?" }, { text: "Er zeigt die Position des Schiffes auf der Karte.", grund: "Zeigt die Nadel einen Ort an oder nur eine Richtung?" }] },
  { frage: "Warum war ein Kompass für die Fahrt von Kolumbus über den Atlantik wichtig?", hint: "Was sieht man auf dem offenen Meer, wenn kein Land in der Nähe ist?", richtig: "Auf dem offenen Meer gab es kein Land zur Orientierung.",
    falsch: [{ text: "Der Kompass zeigte ihm, wie weit Amerika entfernt war.", grund: "Zeigt die Nadel eine Entfernung an oder eine Richtung?" }, { text: "Der Kompass trieb sein Schiff an.", grund: "Womit wird ein Segelschiff bewegt?" }] },
  { frage: "Woran orientierten sich Seeleute, bevor es den Kompass gab?", hint: "Was sieht man tagsüber und nachts am Himmel und in Küstennähe?", richtig: "An Sonne, Sternen und der Küste.",
    falsch: [{ text: "Am Wind allein, denn er weht immer aus Norden.", grund: "Weht der Wind immer aus derselben Richtung?" }, { text: "An Satelliten im Weltraum.", grund: "Gab es vor vielen hundert Jahren schon Satelliten?" }] },
  { frage: "Warum zeichneten Seeleute eine Kompassrose in ihre Seekarten?", hint: "Was zeigt eine Kompassrose, und was zeigt die Nadel?", richtig: "Mit ihr lässt sich der Kurs als Himmelsrichtung ablesen.",
    falsch: [{ text: "Mit ihr lässt sich die Länge des Weges ablesen.", grund: "Zeigt eine Kompassrose Richtungen oder Entfernungen?" }, { text: "Nach ihr richtet sich die Nadel des Kompasses.", grund: "Richtet sich die Nadel nach einer Zeichnung oder nach dem Magnetfeld der Erde?" }] },
  { frage: "Ein Schiff soll nach Westen fahren. Wie hilft der Kompass dem Steuermann?", hint: "Wohin zeigt die Nadel immer, und wo liegt Westen von dort aus gesehen?", richtig: "Die Nadel zeigt nach Norden, daraus findet er Westen.",
    falsch: [{ text: "Die Nadel zeigt nach Westen, er muss ihr nur folgen.", grund: "Wohin zeigt die Nadel eines Kompasses immer, wenn nichts stört?" }, { text: "Er dreht die Nadel so, dass sie nach Westen zeigt.", grund: "Lässt sich die Nadel einfach drehen, oder richtet sie sich selbst aus?" }] },
];
const FRAGEN_2: Frage[] = [
  { frage: "Warum richtet sich die Kompassnadel überhaupt nach Norden?", hint: "Denk an die Erde und an Magnete.", richtig: "Die Erde wirkt selbst wie ein großer Magnet.",
    falsch: [{ text: "Die Nadel wird vom Polarstern angezogen.", grund: "Zeigt die Nadel auch bei bedecktem Himmel nach Norden, wenn man keinen Stern sieht?" }, { text: "Im Norden liegt besonders viel Eisen im Boden.", grund: "Auf dem Meer gibt es keinen Boden. Zeigt die Nadel dort trotzdem nach Norden?" }] },
  { frage: "Was konnte der Kompass, was die Orientierung an den Sternen nicht konnte?", hint: "Wann sieht man die Sterne?", richtig: "Er zeigte auch tagsüber die Richtung.",
    falsch: [{ text: "Er zeigte, wie weit das Ziel entfernt war.", grund: "Zeigt die Nadel eine Entfernung an oder eine Richtung?" }, { text: "Er zeigte den Weg zum nächsten Hafen.", grund: "Zeigt die Nadel auf einen bestimmten Ort oder nur in eine Himmelsrichtung?" }] },
  { frage: "Warum konnten Seeleute mit dem Kompass weiter von der Küste wegfahren?", hint: "Woran konnten sie sich vorher auf See orientieren?", richtig: "Sie konnten ihre Richtung auch ohne Land in Sicht halten.",
    falsch: [{ text: "Der Kompass machte ihre Schiffe stärker.", grund: "Treibt ein Kompass ein Schiff an? Wofür brauchten Seeleute vorher die Küste?" }, { text: "Der Kompass zeigte, wo das nächste Land liegt.", grund: "Zeigt die Nadel auf Land oder nur nach Norden?" }] },
  { frage: "Ein Kapitän legt den Kompass auf die Seekarte und vergleicht. Was prüft er damit?", hint: "Was zeigt die Nadel an, und was steht als Kurs auf der Karte?", richtig: "Ob das Schiff in die geplante Richtung fährt.",
    falsch: [{ text: "Ob das Wetter gut bleibt.", grund: "Zeigt die Nadel etwas über das Wetter?" }, { text: "Wie schnell das Schiff fährt.", grund: "Zeigt ein Kompass eine Geschwindigkeit oder eine Richtung?" }] },
  { frage: "Warum nehmen Bergsteiger auch heute noch einen Kompass mit?", hint: "Was braucht ein Kompass, damit er funktioniert, und was braucht ein Handy?", richtig: "Er zeigt auch bei Nebel und ohne Handynetz die Richtung.",
    falsch: [{ text: "Er zeigt immer zum höchsten Berg in der Nähe.", grund: "Zeigt die Nadel zu einem Berg oder in eine Himmelsrichtung?" }, { text: "Er zeigt an, wie hoch der Berg ist.", grund: "Zeigt die Nadel eine Höhe an oder eine Richtung?" }] },
];
const FRAGEN_3: Frage[] = [
  { frage: "Ein Matrose stellt seinen Kompass neben eine eiserne Kanone. Was ist zu erwarten?", hint: "Was zieht eine Magnetnadel an?", richtig: "Das Eisen lenkt die Nadel vom Norden ab.",
    falsch: [{ text: "Die Nadel zeigt jetzt besonders genau nach Norden.", grund: "Was zieht eine Magnetnadel an, außer dem Erdmagnetfeld?" }, { text: "Die Nadel dreht sich ununterbrochen im Kreis.", grund: "Wenn das Eisen der Kanone ruht: Wohin kann es die Nadel ziehen?" }] },
  { frage: "Ein Seemann sagt: „Der Kompass zeigt mir immer, wo mein Ziel liegt.“ Was stimmt daran nicht?", hint: "Was zeigt die Nadel eines Kompasses an?", richtig: "Er zeigt nur eine Richtung, keinen Ort.",
    falsch: [{ text: "Er funktioniert nur am Tag.", grund: "Muss es hell sein, damit sich die Nadel nach Norden dreht?" }, { text: "Er zeigt immer zum nächsten Land, nicht zum Ziel.", grund: "Zeigt die Nadel zu einem Land oder in eine Himmelsrichtung?" }] },
  { frage: "Ein Seemann sagt: „Mit dem Kompass finde ich mein Ziel auch ohne Karte.“ Was fehlt ihm?", hint: "Was zeigt die Nadel an, und was zeigt sie nicht an?", richtig: "Er kennt nur die Richtung, aber nicht, wo er gerade ist.",
    falsch: [{ text: "Er braucht für den Kompass noch Strom.", grund: "Braucht eine Magnetnadel Strom, um sich nach Norden zu drehen?" }, { text: "Der Kompass funktioniert nur im Hafen.", grund: "Zeigt die Nadel nur im Hafen nach Norden?" }] },
  { frage: "Auf alten Schiffen steckte der Kompass in einem Gehäuse aus Holz und Messing. Warum?", hint: "Was passiert mit einer Magnetnadel in der Nähe von Eisen?", richtig: "Holz und Messing lenken die Nadel nicht ab.",
    falsch: [{ text: "Holz und Messing machen die Nadel magnetisch.", grund: "Wird eine Nadel magnetisch, weil sie in Holz liegt?" }, { text: "Gehäuse aus Eisen waren zu teuer.", grund: "Was passiert mit der Nadel, wenn Eisen in ihrer Nähe liegt?" }] },
];

function kompassGeschichte(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, FRAGEN_1);
    return aufgabe("Seeleute vor vielen hundert Jahren hatten einen Kompass an Bord.", [
      step("Wobei half der Kompass den Seeleuten? Sortiere.", [koerbe(rng, ["dabei half der Kompass", "dabei half er nicht"], KOMPASS_ZWECK, 6, ZWECK_FEHLER)],
        "Der Kompass zeigt die Himmelsrichtung. Wofür braucht man sie?", "Der Kompass zeigt auch bei Nebel und in der Nacht die Richtung. Andere Dinge misst er nicht."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
    ], `geschichte 1 ${f.frage}`);
  }
  if (level === 2) {
    const ja = sample(rng, FOLGEN_JA, pick(rng, [2, 3])), nein = sample(rng, FOLGEN_NEIN, pick(rng, [2, 3]));
    const optionen = shuffled(rng, [...ja, ...nein]);
    const f = pick(rng, FRAGEN_2);
    return aufgabe(null, [
      step("Welche Folgen hatte der Kompass für Seefahrt und Handel?", [{
        t: "choice", multiple: true, options: optionen, answer: optionen.flatMap((o, i) => (ja.includes(o) ? [i] : [])),
        mistakes: optionen.flatMap((o, option) => (FOLGEN_GRUND[o] ? [{ option, message: FOLGEN_GRUND[o]! }] : [])),
      }], "Der Kompass zeigt die Richtung. Was wurde dadurch möglich?", "Mit dem Kompass konnten Schiffe auch weit weg von der Küste fahren. Das machte Entdeckungsfahrten und weiten Handel möglich."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
    ], `geschichte 2 ${optionen.join("|")} ${f.frage}`);
  }
  const behalten = new Set(sample(rng, ZEITLEISTE.map((_, i) => i), 5));
  const ereignisse = ZEITLEISTE.filter((_, i) => behalten.has(i));
  const o = ordnenGemischt(rng, ereignisse.map((e) => e.text), "früher oben, später unten");
  const f = pick(rng, FRAGEN_3);
  return aufgabe("Der Kompass hat eine lange Geschichte.", [
    step("Bringe die Ereignisse in die richtige Reihenfolge: das früheste zuerst.", [o],
      "Achte auf die Jahreszahlen am Satzanfang. Welche Zahl ist die kleinste?", ereignisse.map((e) => e.text).join(" ")),
    step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
  ], `geschichte 3 ${ereignisse.map((e) => e.jahr).join(",")} ${f.frage}`);
}

// ---------------------------------------------------------------------------

export const phy5MagnetKompassBlocks: BlockDef[] = [
  block("magnet-orientieren", (level, rng) => (level === 1 ? orientierenStufe1(rng) : level === 2 ? orientierenStufe2(rng) : orientierenStufe3(rng))),
  block("magnet-kompass-geschichte", kompassGeschichte),
];

