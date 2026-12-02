// Physik 5, Kapitel 3 „Phänomenorientierte Optik“ (docs/physik/plan/KATALOG-JG05-06.md, Abschnitte 3.1 bis 3.9). Rein qualitativ.
// Formate: Sortierkörbe, Auswahl mit Gründen, Reihenfolge, Zuordnen, Klassenchat, Schatten-Szene (markieren, Lampe ziehen), Strahlengang
// (Spiegel, Brechung, Platte, Lochkamera, Linse) und „Erst vermuten, dann beobachten“.
import type { BlockDef, Content, Level, OptikbildContent, Rng, SchattenSzene, Step, StrahlSzene } from "../types";
import type { Punkt2 } from "../types";
import { kernUndHalb, lampeFuerHoehe, schattenVon } from "../physik/schatten";
import { MOND_PHASEN } from "../physik/mond";
import { bisRand, brechungAufgabe, brechungswinkel, faecher, linsenAufgabe, lochkameraAufgabe, richtung, spiegelAufgabe, type StrahlAufgabe } from "../physik/strahlen";
import { selectGap, tabelle, zahlGap } from "../physik/formatkit";
import { phy5OptikLichtBlocks } from "./phy5-optik-licht";
import { phy5OptikSpiegelBlocks } from "./phy5-optik-spiegel";
import { phy5OptikLochBlocks } from "./phy5-optik-loch";
import { phy5OptikLinseBlocks } from "./phy5-optik-linse";
import {
  aufgabe, block, koerbe, mondBahn, mondBeides, mondGap, mondPhase, optikbankBild, optikbankGap, ordnen as ordnenRoh, pick, sample, schattenBild, schattenGap, shuffled, step, vorhersageSchritte, wahl, werHatRecht, zuordnen,
  type Falsch, type Gen, type KorbKarte, type RechtFall,
} from "./phy5-kit";

// ---------------------------------------------------------------------------
// Hilfen

interface Frage { frage: string; richtig: string; falsch: Falsch[]; hint: string; erkl?: string }
const frageSchritt = (rng: Rng, f: Frage, vorher: Content[] = []): Step => step(f.frage, [...vorher, wahl(rng, f.richtig, f.falsch)], f.hint, f.erkl ?? f.richtig);
const fragen = (rng: Rng, pool: readonly Frage[], n: number): Step[] => sample(rng, pool, n).map((f) => frageSchritt(rng, f));

const zahlenFolge = (rng: Rng, von: number, bis: number, schritt: number) => von + schritt * Math.floor(rng() * (Math.round((bis - von) / schritt) + 1));
const de = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
const rp = (p: Punkt2): Punkt2 => [Number(p[0].toPrecision(4)), Number(p[1].toPrecision(4))];

/** Reihenfolge-Aufgabe, deren Kärtchen nie schon richtig liegen */
function ordnen(rng: Rng, inReihenfolge: string[], direction: string) {
  for (let i = 0; i < 30; i++) {
    const o = ordnenRoh(rng, inReihenfolge, direction);
    if (o.answer.some((a, k) => a !== k)) return o;
  }
  const o = ordnenRoh(rng, inReihenfolge, direction);
  return { ...o, items: [...inReihenfolge].reverse(), answer: inReihenfolge.map((_, k) => inReihenfolge.length - 1 - k) };
}

const optikbild = (c: Omit<OptikbildContent, "t">): Content => ({ t: "optikbild", ...c });
const strahlBild = (a: StrahlAufgabe, caption?: string): Content => ({ t: "strahlengang", szene: a.szene, ...(caption ? { caption } : {}) });
const strahlGap = (a: StrahlAufgabe): Content => ({ t: "strahlengang", szene: a.szene, draw: a.draw });
/** Zeichnung mit neuem Wortlaut der Hinweise: der Fingerabdruck bleibt wie mit der früheren Fassung (alt) */
const strahlGapKey = (a: StrahlAufgabe, alt: StrahlAufgabe["draw"]): Content => ({ ...strahlGap(a), keyAs: [{ t: "strahlengang", szene: a.szene, draw: alt }] });

// ---------------------------------------------------------------------------
// 3.1 optik-lichtquellen

const SELBST = 0, BELEUCHTET = 1;
const LICHT_1: KorbKarte[] = [
  { text: "Sonne", korb: SELBST }, { text: "brennende Kerze", korb: SELBST }, { text: "eingeschaltete Taschenlampe", korb: SELBST }, { text: "Blitz", korb: SELBST },
  { text: "Lagerfeuer", korb: SELBST }, { text: "eingeschalteter Fernseher", korb: SELBST }, { text: "Stern am Nachthimmel", korb: SELBST },
  { text: "Buch", korb: BELEUCHTET }, { text: "Tisch", korb: BELEUCHTET }, { text: "Wand", korb: BELEUCHTET }, { text: "Schultasche", korb: BELEUCHTET },
  { text: "Baum", korb: BELEUCHTET }, { text: "Tasse", korb: BELEUCHTET }, { text: "Mond", korb: BELEUCHTET },
];
const LICHT_2: KorbKarte[] = [
  { text: "Glühwürmchen", korb: SELBST }, { text: "Knicklicht beim Laternenumzug", korb: SELBST }, { text: "eingeschaltete Neonröhre", korb: SELBST }, { text: "Polarlicht", korb: SELBST },
  { text: "Sonne", korb: SELBST }, { text: "glühender Draht im Toaster", korb: SELBST }, { text: "Handydisplay im Betrieb", korb: SELBST },
  { text: "Mond", korb: BELEUCHTET }, { text: "Spiegel", korb: BELEUCHTET }, { text: "Rückstrahler am Fahrrad", korb: BELEUCHTET }, { text: "Planet Venus", korb: BELEUCHTET },
  { text: "ausgeschaltete Lampe", korb: BELEUCHTET }, { text: "Verkehrsschild", korb: BELEUCHTET }, { text: "Glitzerstein", korb: BELEUCHTET }, { text: "Wasserspiegel im See", korb: BELEUCHTET },
];
const LICHT_3: KorbKarte[] = [
  { text: "Glühbirne, eingeschaltet", korb: SELBST }, { text: "Bildschirm im Betrieb", korb: SELBST }, { text: "Feuerwerksrakete beim Platzen", korb: SELBST }, { text: "Lichterkette, eingeschaltet", korb: SELBST },
  { text: "Sonne", korb: SELBST }, { text: "Stern", korb: SELBST },
  { text: "Planet Mars", korb: BELEUCHTET }, { text: "Glühbirne, ausgeschaltet", korb: BELEUCHTET }, { text: "Handydisplay, ausgeschaltet", korb: BELEUCHTET }, { text: "Wolke bei Sonnenschein", korb: BELEUCHTET },
  { text: "Reflektor am Schulranzen", korb: BELEUCHTET }, { text: "Fensterscheibe", korb: BELEUCHTET }, { text: "Mond", korb: BELEUCHTET }, { text: "Spiegel", korb: BELEUCHTET },
];
/** Rückmeldung zur ersten falschen Zuordnung einer Karte: ein Denkanstoß als Frage, nie die Antwort als Aussage */
const LICHT_FEHLER: Record<string, string> = {
  "Mond": "Woher kommt das Licht, das du vom Mond siehst? Würdest du ihn auch sehen, wenn die Sonne nicht scheinen würde?",
  "Spiegel": "Würdest du einen Spiegel in einem völlig dunklen Raum sehen? Woher kommt das Licht, das du siehst?",
  "Rückstrahler am Fahrrad": "Leuchtet ein Rückstrahler auch, wenn kein Auto in der Nähe ist? Woher kommt das Licht, das du siehst?",
  "Planet Venus": "Woher kommt das Licht, das du von der Venus siehst? Würdest du sie auch sehen, wenn die Sonne nicht scheinen würde?",
  "Planet Mars": "Woher kommt das Licht, das du vom Mars siehst? Erzeugt ein Planet sein Licht selbst?",
  "ausgeschaltete Lampe": "Sendet eine Lampe Licht aus, wenn sie ausgeschaltet ist? Wann siehst du sie trotzdem?",
  "Glühbirne, ausgeschaltet": "Sendet eine Glühbirne Licht aus, wenn sie ausgeschaltet ist? Wann siehst du sie trotzdem?",
  "Handydisplay, ausgeschaltet": "Sendet ein ausgeschaltetes Display Licht aus? Wann siehst du es trotzdem?",
  "Wolke bei Sonnenschein": "Würdest du die Wolke auch sehen, wenn die Sonne nicht scheinen würde?",
  "Reflektor am Schulranzen": "Leuchtet ein Reflektor auch, wenn kein Auto in der Nähe ist? Woher kommt das Licht, das du siehst?",
  "Fensterscheibe": "Würdest du die Scheibe auch in einem ganz dunklen Raum sehen? Woher kommt das Licht, das du siehst?",
  "Verkehrsschild": "Würdest du ein Verkehrsschild nachts ohne Scheinwerfer sehen? Woher kommt das Licht, das du siehst?",
  "Wasserspiegel im See": "Würdest du den See nachts ohne Mond und Sterne sehen? Woher kommt das Licht, das du siehst?",
  "Glitzerstein": "Würdest du einen Glitzerstein in einem ganz dunklen Raum sehen?",
  "Glühwürmchen": "Siehst du Glühwürmchen auch in einer ganz dunklen Nacht? Woher kommt dann das Licht?",
  "eingeschaltete Neonröhre": "Siehst du eine eingeschaltete Neonröhre auch in einem ganz dunklen Raum? Woher kommt dann das Licht?",
  "Knicklicht beim Laternenumzug": "Braucht ein Knicklicht fremdes Licht, damit du es siehst?",
  "Polarlicht": "Braucht das Polarlicht Sonnenlicht, damit du es siehst?",
  "Feuerwerksrakete beim Platzen": "Braucht die platzende Rakete fremdes Licht, damit du sie siehst?",
  "Bildschirm im Betrieb": "Siehst du einen eingeschalteten Bildschirm auch im ganz dunklen Raum?",
  "Lichterkette, eingeschaltet": "Siehst du eine eingeschaltete Lichterkette auch im ganz dunklen Raum?",
  "Stern": "Siehst du einen Stern auch dann, wenn die Sonne nicht auf ihn scheint? Woher kommt sein Licht?",
  "Sonne": "Braucht die Sonne fremdes Licht, damit du sie siehst?",
  "brennende Kerze": "Siehst du eine brennende Kerze auch in einem ganz dunklen Raum? Woher kommt dann das Licht?",
  "eingeschaltete Taschenlampe": "Siehst du eine eingeschaltete Taschenlampe auch in einem ganz dunklen Raum?",
  "Blitz": "Siehst du einen Blitz auch in einer ganz dunklen Nacht? Woher kommt das Licht?",
  "Lagerfeuer": "Siehst du ein Lagerfeuer auch in einer ganz dunklen Nacht? Woher kommt das Licht?",
  "eingeschalteter Fernseher": "Siehst du einen eingeschalteten Fernseher auch in einem ganz dunklen Raum?",
  "Stern am Nachthimmel": "Siehst du einen Stern auch dann, wenn die Sonne nicht auf ihn scheint? Woher kommt sein Licht?",
  "glühender Draht im Toaster": "Siehst du den glühenden Draht auch in einem ganz dunklen Raum? Woher kommt dann das Licht?",
  "Handydisplay im Betrieb": "Siehst du ein eingeschaltetes Display auch im ganz dunklen Raum?",
  "Glühbirne, eingeschaltet": "Siehst du eine eingeschaltete Glühbirne auch im ganz dunklen Raum?",
  "Buch": "Würdest du ein Buch in einem völlig dunklen Raum sehen? Woher kommt das Licht, das du siehst?",
  "Tisch": "Würdest du einen Tisch in einem völlig dunklen Raum sehen? Woher kommt das Licht, das du siehst?",
  "Wand": "Würdest du eine Wand in einem völlig dunklen Raum sehen? Woher kommt das Licht, das du siehst?",
  "Schultasche": "Würdest du eine Schultasche in einem völlig dunklen Raum sehen? Woher kommt das Licht, das du siehst?",
  "Baum": "Würdest du einen Baum in einer Nacht ohne Mond und Lampen sehen? Woher kommt das Licht, das du siehst?",
  "Tasse": "Würdest du eine Tasse in einem völlig dunklen Raum sehen? Woher kommt das Licht, das du siehst?",
};
/** Lösungsweg aus den Karten der gezogenen Aufgabe (nie ein fester Text, der zu anderen Karten gehört) */
const korbWeg = (m: Extract<Content, { t: "match" }>, vorspann: [string, string]): string => {
  const liste = (k: number) => m.left.filter((_, i) => m.answer[i] === k).join("; ");
  return `${vorspann[0]} ${liste(0)}.\n${vorspann[1]} ${liste(1)}.`;
};
const LICHT_VORSPANN: [string, string] = ["Diese Dinge erzeugen Licht selbst:", "Diese Dinge werfen Licht nur zurück:"];

/** Stufe 3 von optik-lichtquellen: Welche Lichtquelle sorgt dafür, dass Licht in dein Auge kommt? (Optionen gleich lang) */
const LICHT_QUELLEN: Frage[] = [
  { frage: "Du siehst nachts den Mond. Welche Lichtquelle sorgt dafür, dass Licht in dein Auge kommt?", richtig: "die Sonne, die den Mond beleuchtet", falsch: [{ text: "der Mond, der selbst Licht erzeugt", grund: "Der Mond erzeugt kein Licht. Er wird von der Sonne angestrahlt." }, { text: "die Erde, die ihr Licht zum Mond schickt", grund: "Die Erde erzeugt kein eigenes Licht. Sie wirft nur Sonnenlicht zurück." }], hint: "Würdest du den Mond sehen, wenn die Sonne ausginge?", erkl: "Die Sonne ist die Lichtquelle. Der Mond wirft ihr Licht zurück, und das gelangt in dein Auge." },
  { frage: "Im Bad brennt die Deckenlampe. Du siehst dich im Spiegel. Welche Lichtquelle sorgt für das Bild?", richtig: "die Deckenlampe, die dein Gesicht beleuchtet", falsch: [{ text: "der Spiegel, der das Licht selbst erzeugt", grund: "Ein Spiegel erzeugt kein Licht. Er wirft nur Licht zurück." }, { text: "dein Auge, das Licht zu deinem Gesicht schickt", grund: "Das Auge sendet kein Licht aus. Es empfängt nur Licht." }], hint: "Was passiert im Bad, wenn du das Licht ausschaltest?", erkl: "Die Deckenlampe ist die Lichtquelle. Ihr Licht wird zurückgeworfen und gelangt in dein Auge." },
  { frage: "Nachts blinkt der Rückstrahler an deinem Fahrrad im Scheinwerfer eines Autos. Was ist die Lichtquelle?", richtig: "der Scheinwerfer, dessen Licht zurückkommt", falsch: [{ text: "der Rückstrahler, der selbst Licht erzeugt", grund: "Ein Rückstrahler hat keine Lampe. Er wirft Licht nur zurück." }, { text: "das Fahrrad, das Licht gespeichert hat", grund: "Ein Fahrrad speichert kein Licht, auch nicht tagsüber." }], hint: "Was passiert mit dem Rückstrahler, wenn kein Auto in der Nähe ist?" },
  { frage: "Du siehst am Fenster eine Tasse auf dem Tisch. Welche Lichtquelle sorgt dafür, dass du sie siehst?", richtig: "die Sonne, die auf die Tasse scheint", falsch: [{ text: "die Tasse, die ein wenig selbst leuchtet", grund: "Eine Tasse leuchtet nie selbst, auch nicht ein wenig." }, { text: "das Fenster, das selbst Licht erzeugt", grund: "Glas erzeugt kein Licht. Es lässt das Licht der Sonne nur durch." }], hint: "Was siehst du auf dem Tisch, wenn es im Zimmer ganz dunkel ist?", erkl: "Die Sonne ist die Lichtquelle. Ihr Licht fällt auf die Tasse, und die Tasse wirft es in dein Auge." },
  { frage: "Abends siehst du die Venus als hellen Punkt am Himmel. Welche Lichtquelle sorgt dafür?", richtig: "die Sonne, die den Planeten beleuchtet", falsch: [{ text: "die Venus, die wie ein Stern leuchtet", grund: "Die Venus ist ein Planet. Planeten erzeugen kein Licht." }, { text: "der Mond, der die Venus mit Licht versorgt", grund: "Der Mond erzeugt kein Licht. Er wird selbst nur von der Sonne angestrahlt." }], hint: "Erzeugt ein Planet sein Licht selbst, oder ist er beleuchtet?", erkl: "Die Sonne ist die Lichtquelle. Die Venus wirft ihr Licht zurück, und das gelangt in dein Auge." },
  { frage: "Du siehst im Dunkeln eine Verkehrstafel am Straßenrand. Welche Lichtquelle sorgt dafür?", richtig: "der Scheinwerfer, der die Tafel anstrahlt", falsch: [{ text: "die Tafel, die im Dunkeln selbst leuchtet", grund: "Eine Tafel leuchtet nicht von allein. Sie wirft nur Licht zurück." }, { text: "dein Auge, das Licht zur Tafel schickt", grund: "Das Auge sendet kein Licht aus. Es empfängt nur Licht." }], hint: "Was siehst du von der Tafel, wenn kein Scheinwerfer auf sie leuchtet?", erkl: "Der Scheinwerfer ist die Lichtquelle. Die Tafel wirft sein Licht zurück, und das gelangt in dein Auge." },
];
function lichtquellen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const m = koerbe(rng, ["leuchtet selbst", "wird beleuchtet"], LICHT_1, 6, LICHT_FEHLER);
    return aufgabe(null, [step("Sortiere: Was leuchtet selbst, was wird nur beleuchtet?", [m],
      "Frage dich: Erzeugt der Gegenstand sein Licht selbst oder wirft er nur Licht zurück?", korbWeg(m, LICHT_VORSPANN))], "lichtquellen 1");
  }
  if (level === 2) {
    const m = koerbe(rng, ["leuchtet selbst", "wird beleuchtet"], LICHT_2, 7, LICHT_FEHLER);
    return aufgabe("Manche Dinge sind nicht auf den ersten Blick klar.", [step("Sortiere auch die schwierigen Fälle.", [m],
      "Nur was sein Licht selbst erzeugt, ist eine Lichtquelle. Was glänzt oder spiegelt, wirft Licht nur zurück.", korbWeg(m, LICHT_VORSPANN))], "lichtquellen 2");
  }
  const m = koerbe(rng, ["leuchtet selbst", "wird beleuchtet"], LICHT_3, 7, LICHT_FEHLER);
  const q = pick(rng, LICHT_QUELLEN);
  return aufgabe(null, [
    step("Sortiere die Fälle. Was erzeugt sein Licht selbst, was wirft nur fremdes Licht zurück?", [m],
      "Würdest du den Gegenstand auch in einem ganz dunklen Raum sehen?", korbWeg(m, LICHT_VORSPANN)),
    frageSchritt(rng, q),
  ], `lichtquellen 3 ${q.frage}`);
}

// ---------------------------------------------------------------------------
// 3.1 optik-sehen

const LICHTWEGE: { ding: string; satz: string; weg: string[] }[] = [
  { ding: "Buch", satz: "Du siehst im Dunkeln mit der Taschenlampe ein Buch.", weg: ["Die Taschenlampe sendet Licht aus.", "Das Licht trifft auf das Buch.", "Das Buch wirft das Licht zurück.", "Das Licht gelangt in dein Auge."] },
  { ding: "Baum", satz: "Du siehst bei Sonnenschein einen Baum.", weg: ["Die Sonne sendet Licht aus.", "Das Licht trifft auf den Baum.", "Der Baum wirft das Licht zurück.", "Das Licht gelangt in dein Auge."] },
  { ding: "Tafel", satz: "Du siehst im Klassenraum die Tafel.", weg: ["Die Deckenlampe sendet Licht aus.", "Das Licht trifft auf die Tafel.", "Die Tafel wirft das Licht zurück.", "Das Licht gelangt in dein Auge."] },
  { ding: "Mond", satz: "Du siehst nachts den Mond.", weg: ["Die Sonne sendet Licht aus.", "Das Licht trifft auf den Mond.", "Der Mond wirft das Licht zurück.", "Das Licht gelangt in dein Auge."] },
  { ding: "Fahrradreflektor", satz: "Eine Autofahrerin sieht nachts den Rückstrahler an deinem Fahrrad.", weg: ["Der Autoscheinwerfer sendet Licht aus.", "Das Licht trifft auf den Rückstrahler am Fahrrad.", "Der Rückstrahler wirft das Licht zurück.", "Das Licht gelangt in das Auge der Autofahrerin."] },
  { ding: "Kuscheltier", satz: "Du siehst abends im Bett dein Kuscheltier.", weg: ["Die Nachttischlampe sendet Licht aus.", "Das Licht trifft auf das Kuscheltier.", "Das Kuscheltier wirft das Licht zurück.", "Das Licht gelangt in dein Auge."] },
  { ding: "Kerze", satz: "Du siehst eine brennende Kerze.", weg: ["Die Kerze sendet Licht aus.", "Das Licht läuft geradlinig durch den Raum.", "Das Licht gelangt in dein Auge."] },
  { ding: "Straßenschild", satz: "Du siehst nachts aus dem Auto ein Straßenschild.", weg: ["Der Scheinwerfer des Autos sendet Licht aus.", "Das Licht trifft auf das Straßenschild.", "Das Schild wirft das Licht zurück.", "Das Licht gelangt in dein Auge."] },
];
/** Stufe 3: Das Licht wird zweimal zurückgeworfen (erst von einer hellen Fläche, dann vom Gegenstand); nicht die Lichtwege aus Stufe 2. Vier Kärtchen wie in Stufe 2, damit alle Plätze auf dem iPad sichtbar bleiben */
const LICHTWEGE_3: { ding: string; satz: string; weg: string[] }[] = [
  { ding: "Buch an der Zimmerdecke", satz: "Du leuchtest mit der Taschenlampe an die weiße Zimmerdecke und liest im Dämmerlicht ein Buch.", weg: ["Die Taschenlampe sendet Licht aus.", "Das Licht trifft auf die Zimmerdecke und wird zurückgeworfen.", "Das Licht trifft auf das Buch und wird zurückgeworfen.", "Das Licht gelangt in dein Auge."] },
  { ding: "Buch im Mondlicht", satz: "Nachts liegt ein Buch im Mondlicht auf der Fensterbank. Du siehst es.", weg: ["Die Sonne sendet Licht aus.", "Das Licht trifft auf den Mond und wird zurückgeworfen.", "Das Licht trifft auf das Buch und wird zurückgeworfen.", "Das Licht gelangt in dein Auge."] },
  { ding: "Heft im Schatten", satz: "Du sitzt im Schatten und liest ein Heft. Das Licht kommt von einer hellen Hauswand.", weg: ["Die Sonne sendet Licht aus.", "Das Licht trifft auf die Hauswand und wird zurückgeworfen.", "Das Licht trifft auf das Heft und wird zurückgeworfen.", "Das Licht gelangt in dein Auge."] },
  { ding: "Gesicht im Streulicht", satz: "Im dunklen Zimmer leuchtest du die weiße Wand an. Das Gesicht deines Bruders im Bett wird nur vom Licht der Wand beleuchtet.", weg: ["Die Taschenlampe sendet Licht aus.", "Das Licht trifft auf die weiße Wand und wird zurückgeworfen.", "Das Licht trifft auf das Gesicht und wird zurückgeworfen.", "Das Licht gelangt in dein Auge."] },
];
const SEHEN_1: Frage[] = [
  { frage: "Wie kommt es, dass du ein Buch siehst?", richtig: "Licht fällt auf das Buch und kommt ins Auge.", falsch: [{ text: "Dein Auge tastet das Buch mit unsichtbaren Strahlen ab.", grund: "Schickt das Auge etwas los, oder nimmt es etwas auf?" }, { text: "Das Buch leuchtet selbst ein bisschen vor sich hin.", grund: "Siehst du ein Buch auch in einem ganz dunklen Raum?" }], hint: "Denke an den Weg des Lichts zum Auge.", erkl: "Licht fällt auf das Buch, wird zurückgeworfen und gelangt in dein Auge." },
  { frage: "Was gelangt beim Sehen ins Auge?", richtig: "Licht", falsch: [{ text: "Dunkelheit", grund: "Ist Dunkelheit etwas, das man aufnehmen kann, oder fehlt dort nur etwas?" }, { text: "Sehstrahlen", grund: "Schickt das Auge etwas los, oder nimmt es etwas von den Dingen auf?" }, { text: "Schatten", grund: "Ist ein Schatten ein Ding, das irgendwohin laufen kann, oder eine Stelle?" }], hint: "Was erreicht dein Auge, wenn du etwas ansiehst?", erkl: "Beim Sehen gelangt Licht in das Auge. Es kommt von einer Lichtquelle oder von einem beleuchteten Gegenstand." },
  { frage: "Du siehst den Mond am Nachthimmel. Warum?", richtig: "Er wirft Sonnenlicht zu uns zurück.", falsch: [{ text: "Er leuchtet selbst wie die Sonne.", grund: "Würdest du den Mond sehen, wenn die Sonne ihn nicht anscheinen würde?" }, { text: "Er leuchtet im Dunkeln nach, weil er tagsüber Licht gespeichert hat.", grund: "Kann ein Stein Licht aufsparen und nachts wieder abgeben? Wie ist es bei einer Mondfinsternis, wenn kein Licht auf ihn fällt?" }], hint: "Leuchtet der Mond selbst? Woher kommt das Licht, das du siehst?", erkl: "Der Mond erzeugt kein Licht. Er wirft das Licht der Sonne zu uns zurück, und das gelangt in dein Auge." },
  { frage: "Du siehst eine Taschenlampe, die leuchtet. Wie gelangt das Licht in dein Auge?", richtig: "Direkt von der Lampe in dein Auge.", falsch: [{ text: "Erst zur Wand, dann ins Auge.", grund: "Siehst du hier die Lampe selbst oder eine Wand, die von ihr beleuchtet wird?" }, { text: "Das Licht kommt gar nicht ins Auge.", grund: "Du siehst die Lampe ja. Was muss dafür in deinem Auge ankommen?" }], hint: "Leuchtet die Taschenlampe selbst, oder wird sie beleuchtet?", erkl: "Die Taschenlampe ist eine Lichtquelle. Ihr Licht läuft geradlinig direkt in dein Auge." },
  { frage: "Was brauchst du, um einen Gegenstand zu sehen?", richtig: "Licht, das von ihm in dein Auge gelangt", falsch: [{ text: "nur gute Augen und etwas Geduld", grund: "Was siehst du in einem ganz dunklen Raum, auch mit gesunden Augen?" }, { text: "einen Sehstrahl aus dem Auge zum Gegenstand", grund: "Sendet das Auge etwas aus, oder nimmt es etwas auf?" }], hint: "Ohne Licht sieht auch das beste Auge nichts." },
  { frage: "Ein Gegenstand liegt im Schatten. Warum erkennst du ihn trotzdem?", richtig: "Auch im Schatten fällt noch etwas Licht auf ihn.", falsch: [{ text: "Er leuchtet im Schatten von allein.", grund: "Leuchtet ein Gegenstand im Dunkeln von allein? Was passiert, wenn du das Licht ausmachst?" }, { text: "Im Schatten ist es ganz dunkel, aber das Auge sieht trotzdem alles.", grund: "Kann das Auge etwas sehen, wenn gar kein Licht ankommt? Was folgt daraus für den Schatten?" }], hint: "Wäre es im Schatten ganz dunkel, was könntest du dann sehen?", erkl: "Auch im Schatten fällt noch etwas Licht auf den Gegenstand, das er zurückwirft." },
];
/** Stufe 2: Wer ist die Lichtquelle? Eigene Fragen, nicht die Fragen aus Stufe 1 */
const SEHEN_2: Frage[] = [
  { frage: "Nachts leuchten die Augen einer Katze im Scheinwerferlicht. Was ist die Lichtquelle?", richtig: "der Scheinwerfer, dessen Licht zurückkommt", falsch: [{ text: "die Katzenaugen, sie leuchten von selbst", grund: "Katzenaugen erzeugen kein Licht. Ohne Scheinwerfer leuchten sie nicht." }, { text: "das Auge des Fahrers, es strahlt zur Katze", grund: "Augen senden kein Licht aus. Sie empfangen nur Licht." }], hint: "Würden die Katzenaugen auch ohne Scheinwerfer leuchten?", erkl: "Der Scheinwerfer ist die Lichtquelle, die Katzenaugen werfen sein Licht zurück." },
  { frage: "Ein Rückstrahler am Fahrrad glänzt im Licht eines Autos. Wer sendet das Licht aus, das du siehst?", richtig: "Das Auto sendet es, der Rückstrahler wirft es zurück.", falsch: [{ text: "Der Rückstrahler sendet es selbst aus, das Auto nicht.", grund: "Ein Rückstrahler hat keine Lampe. Ohne Auto bleibt er dunkel." }, { text: "Dein Auge sendet es zum Rückstrahler, der es zurückgibt.", grund: "Das Auge sendet kein Licht aus. Es empfängt nur Licht." }], hint: "Was passiert mit dem Rückstrahler, wenn kein Auto in der Nähe ist?", erkl: "Das Auto sendet das Licht aus, der Rückstrahler wirft es zurück." },
  { frage: "Du liest abends ein Buch im Licht deiner Lampe. Welche Lichtquelle sorgt dafür, dass du das Buch siehst?", richtig: "die Lampe, deren Licht das Buch zurückwirft", falsch: [{ text: "das Buch, es leuchtet ein wenig von selbst", grund: "Ein Buch erzeugt kein Licht. Ohne Lampe bliebe es dunkel." }, { text: "dein Auge, es schickt Licht zum Buch hin", grund: "Das Auge sendet kein Licht aus. Es empfängt nur Licht." }], hint: "Was passiert mit dem Buch, wenn du die Lampe ausschaltest?", erkl: "Die Lampe ist die Lichtquelle, das Buch wirft ihr Licht in dein Auge zurück." },
  { frage: "Am Tag siehst du eine Wolke. Was ist die Lichtquelle für das Licht, das du siehst?", richtig: "die Sonne, die die Wolke beleuchtet", falsch: [{ text: "die Wolke, sie leuchtet am Tag von selbst", grund: "Eine Wolke erzeugt kein Licht. Nachts ohne Mond sieht man sie kaum." }, { text: "der Himmel, er schickt Licht zur Wolke hin", grund: "Der Himmel erzeugt kein Licht. Das Licht kommt von der Sonne." }], hint: "Würdest du die Wolke auch ohne Sonne sehen?", erkl: "Die Sonne ist die Lichtquelle, die Wolke wirft ihr Licht zurück." },
  { frage: "Du siehst in einer Höhle mit Taschenlampe die Wand. Wie gelangt das Licht in dein Auge?", richtig: "Lampe, Wand, Auge: Die Wand wirft es zurück.", falsch: [{ text: "Wand, Lampe, dein Auge: Die Wand leuchtet.", grund: "Eine Wand erzeugt kein Licht. Die Lampe ist die Lichtquelle." }, { text: "Auge, Wand: Dein Auge beleuchtet die Wand.", grund: "Das Auge beleuchtet nichts. Es empfängt nur Licht." }], hint: "Woher kommt in der dunklen Höhle das Licht?", erkl: "Das Licht läuft von der Lampe zur Wand. Die Wand wirft es zurück, und es gelangt in dein Auge." },
  { frage: "Ein Glühwürmchen und ein Käfer sitzen im Gras. Nur das Glühwürmchen siehst du im Dunkeln. Warum?", richtig: "Das Glühwürmchen erzeugt selbst Licht.", falsch: [{ text: "Der Käfer ist im Dunkeln zu klein zum Sehen.", grund: "Die Größe ist nicht der Grund. Ohne Licht siehst du nichts, auch Großes nicht." }, { text: "Das Glühwürmchen wirft mehr Licht zurück.", grund: "Es wirft nicht zurück, es erzeugt sein Licht selbst." }], hint: "Welches der beiden Tiere ist eine Lichtquelle?", erkl: "Das Glühwürmchen erzeugt Licht, das in dein Auge gelangt. Der Käfer erzeugt keins." },
];
const SEHEN_FAELLE: RechtFall[] = [
  { thema: "Wie sehen wir?", richtig: "Wir sehen, weil Licht von den Dingen in unser Auge fällt.", falsch: "Wir sehen, weil unsere Augen Sehstrahlen zu den Dingen schicken.", grund: "Das Auge nimmt nur auf, es schickt kein Licht los.", falscheGruende: [{ text: "Sehstrahlen sind zu schwach, als dass man sie messen könnte.", grund: "Es gibt keine schwachen Sehstrahlen, es gibt gar keine. Das Auge schickt nichts los." }, { text: "Augen leuchten im Dunkeln ein wenig, so finden sie alles.", grund: "Augen erzeugen kein Licht. Im Dunkeln sieht man nichts." }], irrtum: "Das Auge sendet kein Licht aus. Es empfängt nur Licht. Einen Sehstrahl gibt es nicht." },
  { thema: "Sehen im Dunkeln", richtig: "In einem ganz dunklen Raum sieht man gar nichts, weil kein Licht ins Auge kommt.", falsch: "Wenn ich die Augen genug anstrenge, sehe ich auch im ganz dunklen Raum.", grund: "Wo kein Licht ist, kann auch nichts ins Auge kommen.", falscheGruende: [{ text: "Das Auge braucht im Dunkeln länger, aber dann sieht es doch.", grund: "Ohne Licht sieht das Auge nie etwas, auch nicht nach langem Warten." }, { text: "Dunkelheit ist ein Stoff, der die Augen von innen blockiert.", grund: "Dunkelheit ist kein Stoff. Sie bedeutet nur: Es kommt kein Licht an." }], irrtum: "Anstrengen hilft nicht. Ohne Licht kann das Auge nichts empfangen." },
  { thema: "Der Mond", richtig: "Wir sehen den Mond, weil er das Licht der Sonne zu uns zurückwirft.", falsch: "Wir sehen den Mond, weil er selbst Licht erzeugt.", grund: "Der Mond hat keine eigene Lichtquelle, die Sonne beleuchtet ihn.", falscheGruende: [{ text: "Der Mond sendet nachts Licht aus, das er tagsüber gesammelt hat.", grund: "Der Mond speichert kein Licht. Er wirft in jedem Moment Sonnenlicht zurück." }, { text: "Der Mond spiegelt hauptsächlich das Licht der Sterne zu uns.", grund: "Das Licht der Sterne wäre viel zu schwach. Das helle Licht kommt von der Sonne." }], irrtum: "Der Mond erzeugt kein eigenes Licht. Er wirft nur das Sonnenlicht zurück." },
  { thema: "Gegenstände im Zimmer", richtig: "Das Sofa sehen wir, weil es Licht der Lampe in unser Auge wirft.", falsch: "Das Sofa sehen wir, weil es selbst leuchtet, nur schwächer als die Lampe.", grund: "Ohne Lampe bleibt das Sofa dunkel, es erzeugt kein Licht.", falscheGruende: [{ text: "Das Sofa leuchtet im Dunkeln noch eine ganze Weile nach.", grund: "Ein Sofa speichert kein Licht. Ohne Lampe bleibt es dunkel." }, { text: "Das Auge sendet Licht zum Sofa und sieht es dadurch.", grund: "Das Auge sendet kein Licht aus. Es empfängt nur Licht." }], irrtum: "Das Sofa leuchtet nicht. Es ist nur beleuchtet." },
  { thema: "Katzenaugen", richtig: "Auch Katzen brauchen etwas Licht zum Sehen. Sie nutzen es nur besser als wir.", falsch: "Katzen können im völlig dunklen Raum sehen, weil ihre Augen leuchten.", grund: "Ohne Licht im Raum sieht auch eine Katze nichts.", falscheGruende: [{ text: "Katzenaugen sind Lichtquellen, die den Raum erhellen.", grund: "Katzenaugen erzeugen kein Licht. Sie werfen nur Licht zurück, das auf sie fällt." }, { text: "Katzen senden Sehstrahlen aus und tasten damit ab.", grund: "Auch Katzen senden keine Sehstrahlen aus. Ihr Auge empfängt nur Licht." }], irrtum: "Katzenaugen leuchten nicht selbst. Sie werfen nur Licht zurück, das auf sie fällt." },
];

function sehen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const [a, b] = sample(rng, SEHEN_1, 2) as [Frage, Frage];
    return aufgabe(null, [frageSchritt(rng, a), frageSchritt(rng, b)], `sehen 1 ${a.frage}`);
  }
  const lw = pick(rng, level === 3 ? LICHTWEGE_3 : LICHTWEGE);
  const weg = step(`${lw.satz} Bringe den Weg des Lichts in die richtige Reihenfolge.`, [ordnen(rng, lw.weg, "vom Anfang des Lichtwegs bis zum Auge")],
    level === 3 ? "Auf welche Dinge trifft das Licht, bevor es in dein Auge gelangt? Welches kommt zuerst?" : "Wo beginnt der Weg des Lichts, und wo endet er? Welcher Schritt liegt dazwischen?", lw.weg.map((w, i) => `${i + 1}. ${w}`).join("\n"));
  if (level === 2) return aufgabe(null, [weg, ...fragen(rng, SEHEN_2, 1)], `sehen 2 ${lw.ding}`);
  const fall = pick(rng, SEHEN_FAELLE);
  return aufgabe(null, [weg, ...werHatRecht(rng, fall)], `sehen 3 ${lw.ding} ${fall.thema}`);
}

// ---------------------------------------------------------------------------
// 3.2 Schatten: Szenen

/** Szene mit einer Lampe: Schatten liegt ganz auf dem Schirm (0,5 bis 8,5) */
function einzelSzene(rng: Rng): SchattenSzene {
  for (let i = 0; i < 800; i++) {
    const lx = zahlenFolge(rng, 1, 3, 0.5), ly = zahlenFolge(rng, 2, 7, 0.5), kx = zahlenFolge(rng, 5, 8, 0.5);
    const h = zahlenFolge(rng, 1.5, 3.5, 0.5), y0 = zahlenFolge(rng, 1.5, 6, 0.5);
    const sz: SchattenSzene = { breite: 16, hoehe: 9, lampen: [{ x: lx, y: ly, name: "Lampe" }], koerper: { x: kx, y0, y1: y0 + h, name: "Gegenstand" }, schirm: 14 };
    const [u, o] = schattenVon(sz);
    if (u >= 0.5 && o <= 8.5 && y0 + h <= 8) return sz;
  }
  throw new Error("optik: keine Schatten-Szene gefunden");
}

type LampenArt = "getrennt" | "kernhalb";
/** Szene mit zwei Lampen: getrennte Schatten oder Kern- und Halbschatten */
function zweiSzene(rng: Rng, art: LampenArt): SchattenSzene {
  for (let i = 0; i < 4000; i++) {
    const lx1 = zahlenFolge(rng, 1, 2.5, 0.5), lx2 = lx1 + zahlenFolge(rng, 0.5, 1.5, 0.5);
    const y1 = zahlenFolge(rng, 2, 6.5, 0.5), y2 = y1 + zahlenFolge(rng, 1.5, 4.5, 0.5);
    const kx = zahlenFolge(rng, 5.5, 8.5, 0.5), h = zahlenFolge(rng, 1, 3, 0.5), y0 = zahlenFolge(rng, 1.5, 6, 0.5);
    if (y2 > 8 || y0 + h > 8) continue;
    const sz: SchattenSzene = { breite: 16, hoehe: 9, lampen: [{ x: lx1, y: y1, name: "A" }, { x: lx2, y: y2, name: "B" }], koerper: { x: kx, y0, y1: y0 + h, name: "Gegenstand" }, schirm: 14 };
    const s = [schattenVon(sz, 0), schattenVon(sz, 1)] as [number, number][];
    if (s.some(([u, o]) => u < 0.4 || o > 8.6)) continue;
    const kh = kernUndHalb(sz);
    if (art === "getrennt") {
      if (kh.kern === null && (s[0]![1] < s[1]![0] - 0.6 || s[1]![1] < s[0]![0] - 0.6)) return sz;
    } else if (kh.kern && kh.kern[1] - kh.kern[0] >= 0.8 && kh.halb.length >= 1 && kh.halb.every((x) => x[1] - x[0] >= 0.5)) return sz;
  }
  throw new Error("optik: keine Szene mit zwei Lampen gefunden");
}

// ---------------------------------------------------------------------------
// 3.2 optik-schatten-entstehung

const ZETTEL = ["Zettel", "Aufkleber", "Papierstreifen", "Klebestreifen"];

function schattenEntstehung(level: Level, rng: Rng): Gen {
  const szene = einzelSzene(rng);
  const [u, o] = schattenVon(szene);
  const markieren = step("Setze zwei Marken auf den Schirm: dort, wo der Schatten oben endet und wo er unten endet.", [schattenGap({ modus: "markieren", szene })],
    "Lege in Gedanken ein Lineal von der Lampe über das Ende des Gegenstands und verlängere es bis zum Schirm.", `Ein Lineal von der Lampe über das untere Ende des Gegenstands trifft den Schirm bei etwa ${de(u)}, über das obere Ende bei etwa ${de(o)} Kästchen Höhe. Dazwischen liegt der Schatten.`);
  if (level === 1) return aufgabe("Eine kleine Lampe beleuchtet einen Gegenstand. Dahinter steht ein Schirm.", [markieren], `schatten ${szene.lampen[0]!.x} ${szene.lampen[0]!.y} ${szene.koerper.x}`);
  if (level === 2) {
    const randstrahl = step("Welchen Weg nehmen die Lichtstrahlen, die den Rand des Schattens bilden?", [schattenBild(szene, false), wahl(rng, "von der Lampe über beide Enden des Gegenstands zum Schirm", [
      { text: "von der Lampe zur Mitte des Gegenstands und von dort waagerecht zum Schirm", grund: "Licht läuft geradlinig, es knickt nicht ab." },
      { text: "von der Lampe waagerecht am Gegenstand vorbei zum Schirm", grund: "Dann wäre der Schatten genauso hoch wie der Gegenstand. Frage dich, was die Strahlen an den Enden des Gegenstands tun." },
    ])], "Lege in Gedanken ein Lineal von der Lampe über das obere Ende des Gegenstands. Wo trifft es den Schirm?", "Die Randstrahlen laufen geradlinig von der Lampe über die Enden des Gegenstands zum Schirm. Zwischen ihnen liegt der Schatten.");
    const groesse = step("Vergleiche den Schatten mit dem Gegenstand. Wie groß ist er?", [schattenBild(szene, true), wahl(rng, "Der Schatten ist größer als der Gegenstand.", [
      { text: "Der Schatten ist genauso groß wie der Gegenstand.", grund: "Lies an der Skala ab: Wie hoch ist der Gegenstand, wie hoch der Schatten? Sind beide Zahlen gleich?" },
      { text: "Der Schatten ist kleiner als der Gegenstand.", grund: "Laufen die Randstrahlen hinter dem Gegenstand zusammen, parallel oder auseinander? Lies auch die Höhen an der Skala ab." },
    ])], "Lies an der Skala ab: Wie hoch ist der Gegenstand, wie hoch ist der Schatten?", "Der Schatten ist größer als der Gegenstand. Das Licht läuft geradlinig von der Lampe weg und die Randstrahlen laufen auseinander.");
    const warum = step("Warum ist das so?", [wahl(rng, "Das Licht läuft geradlinig, die Randstrahlen gehen auseinander.", [
      { text: "Der Gegenstand wirft Schatten, die immer größer werden, je weiter sie reisen.", grund: "Ein Schatten ist die Stelle, an die kein Licht gelangt. Er reist nicht." },
      { text: "Die Lampe macht den Gegenstand größer.", grund: "Verändert sich der Gegenstand selbst, wenn du die Lampe einschaltest?" },
    ])], "Denke an die Randstrahlen von der Lampe.", "Die Randstrahlen gehen von der Lampe geradlinig an den Enden des Gegenstands vorbei und laufen auseinander.");
    return aufgabe("Eine kleine Lampe beleuchtet einen Gegenstand. Dahinter steht ein Schirm.", [randstrahl, rng() < 0.5 ? groesse : warum], `schatten 2 ${szene.lampen[0]!.x} ${szene.lampen[0]!.y} ${szene.koerper.x}`);
  }
  // Stufe 3: zwei Zettel auf dem Schirm, wie viel liegt jeweils im Schatten? (eigene Aufgabe, nicht die Marken aus Stufe 1)
  const kandidaten: [number, number][] = [];
  for (let a = 0; a <= 8; a++) for (let b = a + 1; b <= 8.5; b += 1) kandidaten.push([a, b]);
  const klasse = ([a, b]: [number, number]) => (a >= u - 0.01 && b <= o + 0.01 && a > u + 0.2 && b < o - 0.2 ? "ganz" : b < u - 0.2 || a > o + 0.2 ? "nichts" : (a < u - 0.2 && b > u + 0.2) || (b > o + 0.2 && a < o - 0.2) ? "teil" : "unklar");
  const zettelStep = (art: "ganz" | "nichts" | "teil", ding: string) => {
    let passend = kandidaten.filter((k) => klasse(k) === art);
    if (passend.length === 0) passend = kandidaten.filter((k) => klasse(k) === "teil");
    const [za, zb] = pick(rng, passend);
    const ist = klasse([za, zb]);
    const antwort = ist === "ganz" ? "Er liegt ganz im Schatten." : ist === "nichts" ? "Er liegt gar nicht im Schatten." : "Nur ein Teil liegt im Schatten.";
    const st = step(`Auf dem Schirm klebt ein ${ding} von der Höhe ${za} bis zur Höhe ${zb} (in Kästchen, an der Skala am Schirm). Wie viel davon liegt im Schatten?`, [schattenBild(szene, true), wahl(rng, antwort, [
      { text: "Er liegt ganz im Schatten.", grund: "Liegen Anfang und Ende des Streifens beide zwischen den Rändern des Schattens?" },
      { text: "Er liegt gar nicht im Schatten.", grund: "Liegt wirklich kein Stück des Streifens zwischen den Rändern des Schattens?" },
      { text: "Nur ein Teil liegt im Schatten.", grund: "Liegt ein Ende des Streifens innerhalb des Schattens und das andere außerhalb?" },
    ].filter((x) => x.text !== antwort))], "Vergleiche die Höhen des Streifens mit den Rändern des Schattens am Schirm.", `${antwort} Der Streifen reicht von ${za} bis ${zb}, der Schatten von etwa ${de(u)} bis ${de(o)}.`);
    return { st, za, zb };
  };
  const [art1, art2] = sample(rng, ["ganz", "nichts", "teil"] as const, 2) as ["ganz" | "nichts" | "teil", "ganz" | "nichts" | "teil"];
  const [ding1, ding2] = sample(rng, ZETTEL, 2) as [string, string];
  const z1 = zettelStep(art1, ding1), z2 = zettelStep(art2, ding2);
  return aufgabe("Eine kleine Lampe beleuchtet einen Gegenstand. Dahinter steht ein Schirm.", [z1.st, z2.st], `schatten 3 ${szene.lampen[0]!.x} ${szene.koerper.x} ${z1.za} ${z1.zb} ${z2.za} ${z2.zb}`);
}

// ---------------------------------------------------------------------------
// 3.2 optik-schatten-groesse

/** Versuch: Lampe ziehen, bis der Schatten eine bestimmte Höhe hat; naeher = Lampe rückt an den Gegenstand */
function lampenVersuch(rng: Rng, naeher: boolean) {
  for (let i = 0; i < 1000; i++) {
    const kx = zahlenFolge(rng, 6.5, 8.5, 0.5), ly = zahlenFolge(rng, 3.5, 5.5, 0.5), h = zahlenFolge(rng, 1.5, 2.5, 0.5);
    const y0 = ly - h / 2 + zahlenFolge(rng, -0.5, 0.5, 0.5);
    const fern = zahlenFolge(rng, 1, 2, 0.5), nah = zahlenFolge(rng, kx - 4, kx - 3, 0.5);
    const von = naeher ? fern : nah, nach = naeher ? nah : fern;
    const mk = (x: number): SchattenSzene => ({ breite: 16, hoehe: 9, lampen: [{ x, y: ly, name: "Lampe" }], koerper: { x: kx, y0, y1: y0 + h, name: "Gegenstand" }, schirm: 14 });
    const ziel = Math.round(((h * (14 - nach)) / (kx - nach)) * 2) / 2; // halbe Kästchen: für Kinder gut lesbar
    const bereich: [number, number] = [1, kx - 3];
    const szene = mk(von);
    const lx = lampeFuerHoehe(szene, ziel);
    if (!(lx >= bereich[0] && lx <= bereich[1])) continue;
    const ok = [bereich[0], bereich[1], von, lx].every((x) => { const [a, b] = schattenVon(szene, 0, x); return a >= 0.2 && b <= 8.8; });
    if (!ok || Math.abs(lx - von) < 1.5) continue;
    return { szene, bereich, ziel };
  }
  throw new Error("optik: kein Lampenversuch gefunden");
}

const GROESSE_AUFBAU = [
  { veraendern: "den Abstand der Lampe zum Gegenstand", messen: "die Höhe des Schattens", gleich: ["den Abstand des Gegenstands zum Schirm", "die Helligkeit der Lampe", "die Größe des Gegenstands", "die Höhe der Lampe"] },
  { veraendern: "den Abstand des Gegenstands zum Schirm", messen: "die Höhe des Schattens", gleich: ["den Abstand der Lampe zum Gegenstand", "die Helligkeit der Lampe", "die Größe des Gegenstands", "die Höhe der Lampe"] },
  { veraendern: "die Höhe des Gegenstands", messen: "die Höhe des Schattens", gleich: ["den Abstand der Lampe zum Gegenstand", "den Abstand des Gegenstands zum Schirm", "die Helligkeit der Lampe", "die Höhe der Lampe"] },
];
/** Nominativ für den Lösungsweg („Gleich bleiben: der Abstand …“) */
const nominativ = (s: string) => s.replace(/^den /, "der ");
const VERAENDERN_ZWEI = ["den Abstand der Lampe zum Gegenstand", "den Abstand des Gegenstands zum Schirm", "die Höhe des Gegenstands"];

function schattenGroesse(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const naeher = rng() < 0.5;
    const { szene, bereich, ziel } = lampenVersuch(rng, naeher);
    const steps = vorhersageSchritte({
      frage: naeher ? "Die Lampe wird näher an den Gegenstand geschoben. Was passiert mit dem Schatten?" : "Die Lampe wird weiter vom Gegenstand weggeschoben. Was passiert mit dem Schatten?",
      situation: [schattenBild(szene, true, "so steht die Lampe am Anfang")],
      vermutungen: ["Der Schatten wird größer.", "Der Schatten bleibt gleich groß.", "Der Schatten wird kleiner."],
      richtig: naeher ? 0 : 2,
      versuch: step(`Probiere es aus: Stelle die Lampe so, dass der Schatten ${de(ziel)} Kästchen hoch ist.`,
        [schattenGap({ modus: "lampe", szene, bereich, zielHoehe: ziel })],
        "Schau auf die Anzeige: Passt die Zahl schon zur Aufgabe? Probiere beide Richtungen aus.", "Du hast die Lampe an die richtige Stelle gezogen."),
      beobachtung: naeher ? "Je näher die Lampe am Gegenstand steht, desto größer ist der Schatten." : "Je weiter die Lampe vom Gegenstand weg steht, desto kleiner ist der Schatten.",
      warum: "Warum ist das so?",
      erklaerung: naeher ? wahl(rng, "Von einer nahen Lampe laufen die Randstrahlen stärker auseinander.", [
        { text: "Eine nahe Lampe ist heller, und helleres Licht macht den Schatten größer.", grund: "Die Helligkeit ändert nichts an der Größe des Schattens. Es kommt auf den Verlauf der Randstrahlen an." },
        { text: "Der Gegenstand wächst ein Stück, wenn die Lampe näher kommt.", grund: "Der Gegenstand bleibt gleich groß." },
        { text: "Der Schatten ist immer genauso groß wie der Gegenstand selbst.", grund: "Dann würde sich der Schatten nicht verändern, du hast aber etwas anderes gesehen." },
      ]) : wahl(rng, "Von einer fernen Lampe laufen die Randstrahlen weniger stark auseinander.", [
        { text: "Eine ferne Lampe ist dunkler, und dunkleres Licht macht den Schatten kleiner.", grund: "Die Helligkeit ändert nichts an der Größe des Schattens. Es kommt auf den Verlauf der Randstrahlen an." },
        { text: "Der Gegenstand schrumpft ein Stück, wenn die Lampe weiter weg ist.", grund: "Der Gegenstand bleibt gleich groß." },
        { text: "Der Schatten ist immer genauso groß wie der Gegenstand selbst.", grund: "Dann würde sich der Schatten nicht verändern, du hast aber etwas anderes gesehen." },
      ]),
      hint: "Was passiert mit dem Licht am Rand des Gegenstands, wenn die Lampe ihren Platz wechselt?",
      explanation: "Je näher die Lampe am Gegenstand steht, desto weiter laufen die Randstrahlen auseinander und desto größer ist der Schatten. Je weiter weg die Lampe steht, desto kleiner wird er.",
    });
    return aufgabe("Eine Lampe beleuchtet einen Gegenstand vor einem Schirm.", steps, `groesse 1 ${naeher} ${szene.koerper.x} ${szene.lampen[0]!.x}`);
  }
  if (level === 2) {
    const skala = pick(rng, [0.5, 1, 1.5]);
    const h = pick(rng, [2, 4, 6, 8]);
    const abst = [10, 20, 30, 40].map((a) => a * skala);
    const dSchirm = 60 * skala;
    const werte = abst.map((a) => (h * (a + dSchirm)) / a);
    const ctx = pick(rng, ["Eine Taschenlampe beleuchtet eine Pappfigur.", "Im Schattentheater beleuchtet eine Lampe eine Figur.", "Eine kleine Lampe leuchtet auf ein Holzklötzchen.", "Eine Lampe beleuchtet einen Spielzeugbaum.", "Ein Punktstrahler beleuchtet eine Spielfigur."]);
    const tab = tabelle(["Abstand der Lampe zum Gegenstand (cm)", "Höhe des Schattens (cm)"], abst.map((a, i) => [[de(a)], [de(werte[i]!)]]));
    const idx = Math.floor(rng() * 3);
    const mitte = (abst[idx]! + abst[idx + 1]!) / 2;
    const lesen = step(`Du misst auch bei ${de(mitte)} cm Abstand. Welche Höhe des Schattens erwartest du?`, [tab, wahl(rng, `zwischen den Werten ${de(werte[idx + 1]!)} cm und ${de(werte[idx]!)} cm`, [
      { text: `${de(mitte)} cm`, grund: `${de(mitte)} cm ist der Abstand der Lampe, gesucht ist die Höhe des Schattens.` },
      { text: `mehr als ${de(werte[idx]!)} cm, höher als beide Werte`, grund: `Vergleiche mit der Tabelle: Bei ${de(abst[idx]!)} cm ist der Schatten ${de(werte[idx]!)} cm hoch, bei ${de(abst[idx + 1]!)} cm ${de(werte[idx + 1]!)} cm.` },
      { text: `weniger als ${de(werte[idx + 1]!)} cm, niedriger als beide Werte`, grund: `Vergleiche mit der Tabelle: Bei ${de(abst[idx]!)} cm ist der Schatten ${de(werte[idx]!)} cm hoch, bei ${de(abst[idx + 1]!)} cm ${de(werte[idx + 1]!)} cm.` },
    ])], "Suche in der Tabelle die beiden Zeilen, zwischen denen dein Abstand liegt.", `${de(mitte)} cm liegt zwischen ${de(abst[idx]!)} cm und ${de(abst[idx + 1]!)} cm. Die Schattenhöhe liegt also zwischen ${de(werte[idx + 1]!)} cm und ${de(werte[idx]!)} cm.`);
    const je = step("Welche Aussage passt zur Messreihe?", [tab, wahl(rng, "Je größer der Abstand der Lampe zum Gegenstand, desto kleiner der Schatten.", [
      { text: "Je größer der Abstand der Lampe zum Gegenstand, desto größer der Schatten.", grund: "Vergleiche die erste und die letzte Zeile der Tabelle: Wo steht die größere Schattenhöhe?" },
      { text: "Der Abstand der Lampe hat keinen Einfluss auf den Schatten.", grund: "Die Zahlen in der Tabelle ändern sich mit dem Abstand." },
      { text: "Je kleiner der Abstand der Lampe zum Gegenstand, desto kleiner der Schatten.", grund: "Vergleiche die erste und die letzte Zeile der Tabelle: Wo steht die größere Schattenhöhe?" },
    ])], "Vergleiche die Zahlen von oben nach unten.", "Je weiter die Lampe vom Gegenstand entfernt ist, desto kleiner ist der Schatten.");
    return aufgabe(ctx + " Gemessen wird die Höhe des Schattens am Schirm.", rng() < 0.5 ? [je, lesen] : [lesen, je], `groesse 2 ${h} ${skala} ${idx}`);
  }
  const aufbau = pick(rng, GROESSE_AUFBAU);
  const gleich = sample(rng, aufbau.gleich, 3);
  const alle = shuffled(rng, [...gleich, aufbau.veraendern, aufbau.messen]);
  const ctx = pick(rng, ["Ein Schattentheater wird aufgebaut.", "Lena und Ben wollen die Größe von Schatten untersuchen.", "In der Physik-AG wird ein Schattenversuch geplant.", "Eine Klasse plant einen Versuch mit einer Lampe und einem Schirm.", "Du willst herausfinden, was die Größe eines Schattens bestimmt."]);
  return aufgabe(ctx, [
    step(`Du veränderst ${aufbau.veraendern} und misst ${aufbau.messen}. Was musst du gleich lassen? Tippe alles an, was gleich bleiben muss.`, [{
      t: "choice", options: alle, answer: gleich.map((g) => alle.indexOf(g)), multiple: true, mistakes: [
        { option: alle.indexOf(aufbau.veraendern), message: `Das veränderst du absichtlich. Sonst könntest du nicht sehen, was es bewirkt.` },
        { option: alle.indexOf(aufbau.messen), message: "Das misst du. Es darf sich ändern, das ist ja dein Ergebnis." },
      ],
    }], "Was veränderst du im Versuch absichtlich, und was soll sich nicht verändern?", `Gleich bleiben: ${gleich.map(nominativ).join(", ")}.`),
    (() => {
      const [x, y] = sample(rng, VERAENDERN_ZWEI, 2) as [string, string];
      const wer = pick(rng, [["Lena", "sie"], ["Mia", "sie"], ["Ben", "er"], ["Tim", "er"]]) as [string, string];
      return step(`${wer[0]} ändert gleichzeitig ${x} und ${y}. Der Schatten wird dadurch höher. Was kann ${wer[1]} daraus schließen?`, [wahl(rng, "Es ist unklar, welche der beiden Änderungen gewirkt hat.", [
        { text: "Beide Änderungen machen den Schatten immer höher.", grund: "Das weißt du nicht. Eine der Änderungen könnte den Schatten auch niedriger machen." },
        { text: "Nur die Änderung, die zuerst gemacht wurde, hat gewirkt.", grund: "Das weißt du nicht. Beide Änderungen wurden gleichzeitig gemacht." },
      ])], "Du willst wissen, was den Schatten verändert. Wie viele Größen darfst du dafür auf einmal ändern?", "Pro Versuch darf nur eine Größe geändert werden. Sonst weiß man nicht, welche den Schatten verändert hat.");
    })(),
  ], `groesse 3 ${aufbau.veraendern} ${gleich.join()}`);
}

// ---------------------------------------------------------------------------
// 3.2 optik-kernschatten

const KERN_FRAGEN: Frage[] = [
  { frage: "Schau auf den Schirm. Wie heißt der dunkelste Bereich des Schattens?", richtig: "Kernschatten", falsch: [{ text: "Halbschatten", grund: "Der Halbschatten ist der hellere Rand. Suche die dunkelste Stelle." }, { text: "Lichtkegel", grund: "Ein Lichtkegel ist der Bereich, den eine Lampe beleuchtet, also keine dunkle Stelle." }], hint: "Welcher Bereich auf dem Schirm ist am dunkelsten?" },
  { frage: "Schau auf den Schirm. Wie heißt der hellere Bereich am Rand des Schattens?", richtig: "Halbschatten", falsch: [{ text: "Kernschatten", grund: "Der Kernschatten ist der dunkelste Bereich in der Mitte." }, { text: "Schirmrand", grund: "Der Schirmrand ist nur das Ende des Schirms, kein Bereich des Schattens." }], hint: "Welcher Bereich des Schattens ist heller als die Mitte?" },
  { frage: "Warum ist der Halbschatten heller als der Kernschatten?", richtig: "Im Halbschatten leuchtet noch eine der beiden Lampen hin.", falsch: [{ text: "Im Halbschatten leuchten beide Lampen hin.", grund: "Dann wäre dort gar kein Schatten." }, { text: "Der Gegenstand wirft dort weniger Schatten, weil er dünner wird.", grund: "Der Gegenstand ist überall gleich dick." }], hint: "Was ist an einer Stelle im Halbschatten anders als im Kernschatten, wenn du an die beiden Lampen denkst?" },
  { frage: "Wie viele Lampen leuchten in den Kernschatten?", richtig: "keine", falsch: [{ text: "eine", grund: "Leuchtet eine Lampe hin, ist es nur halb dunkel. Der Kernschatten ist der dunkelste Bereich." }, { text: "beide", grund: "Leuchten beide Lampen hin, ist dort gar kein Schatten." }], hint: "Wie viel Licht kommt in den dunkelsten Bereich des Schattens?" },
  { frage: "Wie viele Lampen leuchten in den Halbschatten?", richtig: "genau eine", falsch: [{ text: "keine", grund: "Leuchtet keine Lampe hin, ist es ganz dunkel. Der Halbschatten ist nicht ganz dunkel." }, { text: "beide", grund: "Leuchten beide Lampen hin, ist dort gar kein Schatten." }], hint: "Wie dunkel ist der Halbschatten im Vergleich zum Kernschatten?" },
];

/** Tiere für Stufe 3: Nennform, bestimmter Artikel und Fürwort kommen aus einem Datensatz */
const KERN_TIERE = [
  { ein: "Ein Marienkäfer", der: "der Marienkäfer", er: "er" },
  { ein: "Eine Ameise", der: "die Ameise", er: "sie" },
  { ein: "Ein Käfer", der: "der Käfer", er: "er" },
  { ein: "Eine kleine Spinne", der: "die Spinne", er: "sie" },
];

function kernschatten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const szene = zweiSzene(rng, "kernhalb");
    // Fachwörter nie vorab verraten: erst die Namensfragen, dann „Wie viele …“, zuletzt „Warum …“
    const rang = (f: Frage) => (f.frage.startsWith("Wie viele") ? 1 : f.frage.startsWith("Warum") ? 2 : 0);
    const fs = sample(rng, KERN_FRAGEN, 2).sort((a, b) => rang(a) - rang(b)).map((f) => frageSchritt(rng, f, [schattenBild(szene, true)]));
    return aufgabe("Zwei Lampen A und B beleuchten einen Gegenstand. Auf dem Schirm sind Schatten zu sehen.", fs, `kern 1 ${szene.lampen[0]!.y} ${szene.lampen[1]!.y} ${szene.koerper.x}`);
  }
  if (level === 2) {
    const art: LampenArt = rng() < 0.5 ? "getrennt" : "kernhalb";
    const szene = zweiSzene(rng, art);
    const s = [schattenVon(szene, 0), schattenVon(szene, 1)];
    const obereLampe = (s[0]![0] + s[0]![1]) / 2 > (s[1]![0] + s[1]![1]) / 2 ? "A" : "B";
    const bild = schattenBild(szene, true);
    /** Rand des Halbschattens, der nur von einer Lampe beschattet wird: Dort leuchtet die andere Lampe hin */
    const randLampe = ((): { rand: "unteren" | "oberen"; hell: "A" | "B" } | null => {
      if (art !== "kernhalb") return null;
      if (Math.abs(s[0]![0] - s[1]![0]) >= 0.5) return { rand: "unteren", hell: s[0]![0] < s[1]![0] ? "B" : "A" };
      if (Math.abs(s[0]![1] - s[1]![1]) >= 0.5) return { rand: "oberen", hell: s[0]![1] > s[1]![1] ? "B" : "A" };
      return null;
    })();
    const steps: Step[] = art === "getrennt"
      ? [
        step("Wie viele getrennte Schatten siehst du auf dem Schirm?", [bild, wahl(rng, "zwei", [{ text: "einen", grund: "Liegt zwischen den dunklen Bereichen ein heller Streifen? Dann gehören sie nicht zu einem Schatten." }, { text: "drei", grund: "Jede Lampe wirft einen Schatten. Wie viele Lampen gibt es?" }])], "Wie viele dunkle Bereiche zählst du? Ist es dazwischen hell?", "Es gibt zwei getrennte Schatten, jede Lampe wirft ihren eigenen."),
        step("Welche Lampe gehört zum oberen Schatten?", [bild, wahl(rng, `Lampe ${obereLampe}`, [{ text: `Lampe ${obereLampe === "A" ? "B" : "A"}`, grund: "Verfolge den Randstrahl von der Lampe über den Rand des Gegenstands bis zum Schirm. Licht läuft geradlinig." }])], "Folge dem Licht von der Lampe an dem Gegenstand vorbei bis zum Schirm.", `Der obere Schatten gehört zu Lampe ${obereLampe}, weil das Licht geradlinig am Gegenstand vorbeiläuft.`),
      ]
      : [
        step("Wie viele getrennte Schatten siehst du auf dem Schirm?", [bild, wahl(rng, "einen, mit dunkler Mitte und hellem Rand", [{ text: "zwei getrennte Schatten, jeder gleich dunkel", grund: "Liegt zwischen den dunklen Bereichen ein heller Streifen, oder gehen sie ineinander über?" }, { text: "gar keinen, es ist überall gleich hell", grund: "Ist auf dem Schirm nicht ein Bereich dunkler als der Rest?" }])], "Wie sehen die Mitte und der Rand des dunklen Bereichs aus?", "Die Schatten beider Lampen überlappen sich: Es gibt einen Kernschatten mit Halbschatten."),
        rng() < 0.5 || !randLampe
          ? (Math.round(szene.koerper.y0 * 2) % 2 === 0
            ? step("Von wie vielen Lampen wird der Halbschatten noch beleuchtet?", [bild, wahl(rng, "von genau einer Lampe", [{ text: "von beiden Lampen", grund: "Dann wäre es dort ganz hell." }, { text: "von keiner Lampe", grund: "Dann wäre es dort ganz dunkel. Das ist der Kernschatten." }])], "Der Halbschatten ist nur halb dunkel.", "In den Halbschatten leuchtet noch eine Lampe.")
            : step("Von wie vielen Lampen wird der Kernschatten noch beleuchtet?", [bild, wahl(rng, "von keiner Lampe", [{ text: "von genau einer Lampe", grund: "Dann wäre es dort nur halb dunkel. Das ist der Halbschatten." }, { text: "von beiden Lampen", grund: "Dann wäre es dort ganz hell." }])], "Der Kernschatten ist der dunkelste Bereich. Wie viel Licht kommt dort an?", "In den Kernschatten leuchtet keine der beiden Lampen."))
          : step(`Welche Lampe beleuchtet den ${randLampe.rand} Rand des Halbschattens noch?`, [bild, wahl(rng, `Lampe ${randLampe.hell}`, [{ text: `Lampe ${randLampe.hell === "A" ? "B" : "A"}`, grund: "Verfolge die Randstrahlen dieser Lampe über den Gegenstand. Erreichen sie diese Stelle des Schirms?" }, { text: "keine der beiden Lampen", grund: "Dann wäre es dort ganz dunkel. Das ist der Kernschatten, kein Halbschatten." }])], "Eine der beiden Lampen wirft ihren Schatten dorthin, die andere nicht. Welche leuchtet dann hin?", `Den ${randLampe.rand} Rand des Halbschattens beleuchtet Lampe ${randLampe.hell}, denn der Schatten der anderen Lampe liegt dort.`),
      ];
    return aufgabe("Zwei Lampen A und B beleuchten einen Gegenstand.", steps, `kern 2 ${art} ${szene.lampen[0]!.y} ${szene.lampen[1]!.y} ${szene.koerper.x}`);
  }
  const szene = zweiSzene(rng, "kernhalb");
  const kh = kernUndHalb(szene);
  const klasse = (y: number) => (kh.kern && y > kh.kern[0] + 0.3 && y < kh.kern[1] - 0.3 ? "kern" : kh.halb.some((h) => y > h[0] + 0.3 && y < h[1] - 0.3) ? "halb" : (kh.kern && Math.abs(y - kh.kern[0]) < 0.3) || (kh.kern && Math.abs(y - kh.kern[1]) < 0.3) || kh.halb.some((h) => Math.abs(y - h[0]) < 0.3 || Math.abs(y - h[1]) < 0.3) ? "unklar" : "hell");
  const gewuenscht = pick(rng, ["kern", "halb", "hell"] as const);
  const hoehen = [1, 2, 3, 4, 5, 6, 7, 8].filter((y) => klasse(y) === gewuenscht);
  const alle = [1, 2, 3, 4, 5, 6, 7, 8].filter((y) => klasse(y) !== "unklar");
  const y = pick(rng, hoehen.length ? hoehen : alle);
  const ist = klasse(y) as "kern" | "halb" | "hell";
  const namen = { kern: "im Kernschatten", halb: "im Halbschatten", hell: "im Hellen" } as const;
  const tier = pick(rng, KERN_TIERE);
  const anzahl = { kern: "keine Lampe", halb: "genau eine Lampe", hell: "beide Lampen" } as const;
  const frage = step(`${tier.ein} sitzt auf dem Schirm in der Höhe ${y} (Skala am Schirm). Wie viele Lampen leuchten dorthin?`, [schattenBild(szene, true), wahl(rng, anzahl[ist], (["kern", "halb", "hell"] as const).filter((k) => k !== ist).map((k) => ({ text: anzahl[k], grund: { kern: "Liegt die Stelle im Schatten von A und im Schatten von B?", halb: "Liegt die Stelle nur im Schatten von A oder nur im Schatten von B?", hell: "Liegt die Stelle in keinem der beiden Schatten?" }[k] })))],
    "Gehe von der Höhe am Schirm waagerecht zum Bild. In wie vielen der beiden Schatten liegt die Stelle?", `Auf der Höhe ${y} ${ist === "hell" ? "leuchten" : "leuchtet"} ${anzahl[ist]} hin. ${tier.er === "er" ? "Er" : "Sie"} sitzt also ${namen[ist]}.`);
  const lampeAus = step("Du schaltest eine der beiden Lampen aus. Wie sieht der Schatten dann aus?", [wahl(rng, "Es bleibt ein Schatten ohne helleren Rand.", [
    { text: "Es gibt weiterhin Kernschatten und Halbschatten.", grund: "Halbschatten gibt es nur bei zwei Lampen: In ihn leuchtet die eine Lampe hin, die andere nicht." },
    { text: "Der Schatten verschwindet ganz.", grund: "Die eingeschaltete Lampe wirft weiterhin einen Schatten des Gegenstands." },
  ])], "Wie viele Lampen brauchst du für einen Halbschatten?", "Mit einer Lampe gibt es nur einen Schatten, der überall gleich dunkel ist. Kernschatten und Halbschatten gibt es nur bei zwei Lampen.");
  return aufgabe("Zwei Lampen A und B beleuchten einen Gegenstand.", [frage, lampeAus], `kern 3 ${y} ${szene.lampen[0]!.y} ${szene.lampen[1]!.y} ${szene.koerper.x}`);
}

// ---------------------------------------------------------------------------
// 3.2 optik-schatten-alltag

const ALLTAG_1: Frage[] = [
  { frage: "Am Morgen steht die Sonne im Osten. Auf welcher Seite eines Baumes fällt der Schatten?", richtig: "im Westen", falsch: [{ text: "im Osten", grund: "Im Osten steht die Sonne. Liegt der Schatten auf der Seite der Sonne oder auf der gegenüberliegenden?" }, { text: "im Süden", grund: "Wo steht die Sonne vom Baum aus gesehen, und wo liegt dann sein Schatten? Liegt er seitlich oder genau gegenüber?" }], hint: "Auf welcher Seite des Baumes steht die Sonne, und wo liegt dann der Schatten?" },
  { frage: "Am Abend steht die Sonne im Westen. Wohin zeigt der Schatten eines Pfahls?", richtig: "nach Osten", falsch: [{ text: "nach Westen", grund: "Im Westen steht die Sonne. Zeigt der Schatten zu ihr hin oder von ihr weg?" }, { text: "nach oben", grund: "Ein Schatten fällt auf den Boden, er zeigt nicht nach oben." }], hint: "Der Schatten zeigt von der Sonne aus gesehen in eine Richtung. In welche?", erkl: "Die Sonne steht im Westen, deshalb zeigt der Schatten nach Osten." },
  { frage: "Wann sind die Schatten besonders lang?", richtig: "morgens und abends, wenn die Sonne tief steht", falsch: [{ text: "mittags, wenn die Sonne am höchsten am Himmel steht", grund: "Wie lang ist der Schatten eines Menschen, wenn die Sonne fast senkrecht über ihm steht?" }, { text: "in der Nacht, wenn es ganz dunkel ist", grund: "In der Nacht scheint keine Sonne, also gibt es keine langen Sonnenschatten." }], hint: "Denke an einen Menschen, der am Abend einen langen Schatten hat.", erkl: "Am Morgen und am Abend steht die Sonne tief, dann sind die Schatten lang." },
  { frage: "Wann sind die Schatten besonders kurz?", richtig: "mittags, wenn die Sonne hoch steht", falsch: [{ text: "am Abend, wenn die Sonne untergeht", grund: "Wie steht die Sonne am Abend kurz vor dem Untergang, und wie lang ist dann dein Schatten?" }, { text: "am frühen Morgen, wenn die Sonne aufgeht", grund: "Wie steht die Sonne kurz nach dem Aufgang, hoch oder tief? Wie lang ist dann dein Schatten?" }], hint: "Wie hoch steht die Sonne um 12 Uhr, und wie hoch am frühen Abend?" },
  { frage: "Dein Schatten ist länger als du selbst. Wie steht die Sonne?", richtig: "tief am Himmel", falsch: [{ text: "hoch am Himmel", grund: "Steht die Sonne hoch, sind die Schatten kurz." }, { text: "genau über dir", grund: "Dann wäre dein Schatten fast nur ein Fleck unter deinen Füßen." }], hint: "Denke an den Abend: Wie steht die Sonne, wenn dein Schatten sehr lang ist?" },
  { frage: "Dein Schatten ist sehr kurz. Wie steht die Sonne?", richtig: "hoch am Himmel", falsch: [{ text: "tief am Horizont", grund: "Steht die Sonne tief, sind die Schatten lang." }, { text: "gar nicht am Himmel", grund: "Ohne Sonne am Himmel gäbe es keinen Sonnenschatten." }], hint: "Denke an den Mittag: Wie steht die Sonne, wenn dein Schatten kurz ist?" },
  { frage: "Was zeigt eine Sonnenuhr?", richtig: "Die Uhrzeit, denn der Schatten wandert.", falsch: [{ text: "Das Wetter, denn Wolken werfen Schatten.", grund: "Eine Sonnenuhr zeigt nicht, wie viele Wolken am Himmel sind. Was ändert sich im Lauf des Tages?" }, { text: "Immer nur die Richtung nach Norden.", grund: "Zeigt der Schatten den ganzen Tag in dieselbe Richtung?" }], hint: "Was passiert im Lauf des Tages mit dem Schatten?", erkl: "Die Uhrzeit, denn der Schatten wandert im Lauf des Tages." },
  { frage: "Warum wandert der Schatten einer Sonnenuhr im Lauf des Tages?", richtig: "Die Sonne steht abends an anderer Stelle als morgens.", falsch: [{ text: "Die Uhr dreht sich im Lauf des Tages ganz langsam.", grund: "Eine Sonnenuhr steht fest. Sie dreht sich nicht." }, { text: "Der Wind schiebt den Schatten im Lauf des Tages weiter.", grund: "Wind kann einen Schatten nicht schieben. Ein Schatten ist nur eine Stelle ohne Licht." }], hint: "Wohin zeigt ein Schatten, wenn die Sonne an einer anderen Stelle steht?", erkl: "Die Sonne steht zu verschiedenen Tageszeiten an verschiedenen Stellen am Himmel. Der Schatten zeigt immer von ihr weg." },
];
const ALLTAG_2: Frage[] = [
  { frage: "Beim Schattentheater soll der Schatten einer Figur größer werden. Was tust du?", richtig: "Die Figur näher an die Lampe halten.", falsch: [{ text: "Die Figur näher an den Schirm halten.", grund: "Dann wird der Schatten kleiner und schärfer." }, { text: "Die Lampe ausschalten und abwarten.", grund: "Ohne Licht gibt es gar keinen Schatten." }], hint: "Denke an den Schattenversuch: Wo stand die Lampe, als der Schatten groß war?" },
  { frage: "Beim Schattentheater soll der Schatten scharf und klein sein. Was tust du?", richtig: "Die Figur dicht an den Schirm halten.", falsch: [{ text: "Die Figur ganz dicht an die Lampe halten.", grund: "Dann wird der Schatten groß und unscharf." }, { text: "Die Figur in die Mitte des Raumes stellen.", grund: "Dann wäre der Schatten größer, als er sein soll." }], hint: "Wo ist der Schatten am kleinsten?" },
  { frage: "Dein Schatten fällt auf die Straße. Er wird beim Gehen auf eine Straßenlaterne zu immer kürzer. Warum?", richtig: "Du kommst der Lampe näher, am Ende stehst du unter ihr.", falsch: [{ text: "Die Lampe wird mit der Zeit dunkler und schwächer.", grund: "Die Helligkeit der Lampe ändert die Länge des Schattens nicht." }, { text: "Du entfernst dich von der Lampe und stehst immer weiter weg.", grund: "Entfernst du dich von der Lampe, wird der Schatten länger, nicht kürzer." }], hint: "Steht die Lampe hoch über dir, ist der Schatten kurz." },
  { frage: "Du gehst von einer Straßenlaterne weg. Was passiert mit deinem Schatten, der vor dir auf dem Boden liegt?", richtig: "Er wird länger.", falsch: [{ text: "Er wird kürzer.", grund: "Gehst du bei dieser Aufgabe auf die Laterne zu oder von ihr weg?" }, { text: "Er bleibt immer gleich lang.", grund: "Beim Gehen ändert sich dein Abstand zur Laterne. Kann der Schatten dabei gleich lang bleiben?" }], hint: "Denke an die Gegenrichtung: Was passiert, wenn du auf die Laterne zugehst?" },
  { frage: "Ein Pfahl steht auf dem Schulhof. Du zeichnest seinen Schatten um 10 Uhr und um 14 Uhr nach. Was fällt dir auf?", richtig: "Die Schatten zeigen in verschiedene Richtungen.", falsch: [{ text: "Beide Schatten zeigen in dieselbe Richtung.", grund: "Der Schatten zeigt immer von der Sonne weg. Hat sich die Sonne zwischen 10 und 14 Uhr bewegt?" }, { text: "Der Pfahl wirft um 14 Uhr keinen Schatten mehr.", grund: "Solange die Sonne scheint, wirft der Pfahl einen Schatten." }], hint: "Steht die Sonne am Vormittag und am Nachmittag an derselben Stelle?" },
  { frage: "Im Sommer ist dein Schatten mittags kürzer als im Winter. Warum?", richtig: "Im Sommer steht die Sonne mittags höher am Himmel.", falsch: [{ text: "Im Sommer ist es wärmer, deshalb schrumpft der Schatten.", grund: "Die Wärme verändert den Schatten nicht. Es kommt auf den Stand der Sonne an." }, { text: "Im Winter ist der Himmel mittags dunkler.", grund: "Die Helligkeit des Himmels ändert die Länge des Schattens nicht." }], hint: "Wie hoch steht die Sonne mittags im Sommer, wie hoch im Winter?" },
  { frage: "Ein großes und ein kleines Kind stehen nebeneinander in der Sonne. Warum hat das große Kind den längeren Schatten?", richtig: "Beide haben dieselbe Sonne, der größere wirft den längeren Schatten.", falsch: [{ text: "Das große Kind steht der Sonne ein Stück näher als das kleine Kind.", grund: "Die Sonne ist so weit weg, dass beide Kinder gleich weit von ihr entfernt sind." }, { text: "Große Kinder werfen mehr Licht zurück als kleine Kinder.", grund: "Wie viel Licht zurückgeworfen wird, ändert die Länge des Schattens nicht." }], hint: "Was ist für beide Kinder gleich, was ist verschieden?", erkl: "Die Sonne steht für beide gleich, also gehört zum größeren Kind ein längerer Schatten." },
  { frage: "Der Schatten der Schule fällt am Nachmittag auf den Pausenhof. Wo ist die Sonne?", richtig: "auf der anderen Seite der Schule", falsch: [{ text: "auf der gleichen Seite wie der Hof", grund: "Der Schatten liegt immer auf der Seite, die der Sonne abgewandt ist. Liegt der Hof auf der Sonnenseite oder auf der Schattenseite?" }, { text: "genau über dem Hof, hoch am Himmel", grund: "Wirft ein Gebäude einen Schatten weit auf den Hof, wenn die Sonne genau über dem Hof steht?" }], hint: "Ein Schatten liegt immer hinter dem Körper, von der Lampe aus gesehen.", erkl: "Der Schatten liegt auf der Seite, die der Sonne abgewandt ist. Die Sonne steht also auf der anderen Seite der Schule." },
];
const RICHTUNGEN = [
  { schatten: "nach Norden", sonne: "im Süden", gegen: ["im Norden", "im Osten", "im Westen"] },
  { schatten: "nach Westen", sonne: "im Osten", gegen: ["im Westen", "im Norden", "im Süden"] },
  { schatten: "nach Osten", sonne: "im Westen", gegen: ["im Osten", "im Norden", "im Süden"] },
];
const STANDORT_DINGE = ["Ein Fahnenmast", "Ein Baum", "Ein Pfosten", "Ein Kirchturm", "Eine Laterne", "Ein Zaunpfahl"];

function schattenAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) return aufgabe(null, fragen(rng, ALLTAG_1, 2), "alltag 1");
  if (level === 2) {
    const [a, b] = sample(rng, ALLTAG_2, 2) as [Frage, Frage];
    return aufgabe(null, [frageSchritt(rng, a), frageSchritt(rng, b)], `alltag 2 ${a.frage}`);
  }
  const r = pick(rng, RICHTUNGEN), ding = pick(rng, STANDORT_DINGE);
  // Bei Schatten nach Süden steht nie die Sonne im Norden: Dann ist die Lichtquelle eine Straßenlaterne
  const laterne = rng() < 0.25;
  const frage1 = laterne
    ? step("Abends fällt der Schatten eines Pfostens genau nach Süden. Eine Straßenlaterne beleuchtet ihn. Auf welcher Seite des Pfostens steht die Laterne?", [wahl(rng, "im Norden", [{ text: "im Süden", grund: "Dort liegt der Schatten. Kann die Laterne auf derselben Seite des Pfostens stehen wie sein Schatten?" }, { text: "im Osten", grund: "Steht die Laterne seitlich, liegt der Schatten schräg und nicht genau nach Süden." }, { text: "im Westen", grund: "Steht die Laterne seitlich, liegt der Schatten schräg und nicht genau nach Süden." }])], "Auf welcher Seite des Pfostens liegt der Schatten, und wo muss dann die Lampe stehen?", "Die Laterne steht im Norden des Pfostens, weil der Schatten nach Süden zeigt. Der Schatten liegt immer auf der Seite, die der Lampe abgewandt ist.")
    : step(`${ding} wirft einen Schatten ${r.schatten}. Wo steht die Lichtquelle (die Sonne)?`, [wahl(rng, r.sonne, r.gegen.map((g) => ({ text: g, grund: g === r.schatten.replace("nach ", "im ") ? "Dort liegt der Schatten. Kann die Lichtquelle auf derselben Seite des Gegenstands stehen wie sein Schatten?" : "Steht die Lichtquelle seitlich, liegt der Schatten schräg und nicht genau in dieser Richtung." })))], "Der Schatten zeigt von der Lichtquelle weg. Auf welcher Seite muss dann die Lichtquelle stehen?", `Der Schatten zeigt ${r.schatten}, also steht die Sonne auf der anderen Seite: ${r.sonne}. Der Schatten liegt immer auf der Seite, die der Sonne abgewandt ist.`);
  const zwei: Frage[] = [
    { frage: `${ding} wirft zwei Schatten in verschiedene Richtungen. Was folgt daraus?`, richtig: "Es gibt zwei Lichtquellen.", falsch: [{ text: "Die Sonne steht genau über dem Gegenstand.", grund: "Dann wäre der Schatten sehr kurz, es gäbe aber nur einen." }, { text: "Der Gegenstand besteht aus zwei Teilen.", grund: "Ein Gegenstand aus einem Stück kann auch zwei Schatten werfen. Woher muss dann das Licht kommen?" }], hint: "Wie viele Schatten wirft ein Gegenstand, wenn nur eine Lampe leuchtet?" },
    { frage: `Der Schatten von ${ding.replace(/^Ein /, "einem ").replace(/^Eine /, "einer ")} wird im Lauf des Vormittags kürzer. Was heißt das?`, richtig: "Die Sonne steigt höher.", falsch: [{ text: "Die Sonne sinkt tiefer.", grund: "Wie sind die Schatten, wenn die Sonne tief steht: lang oder kurz?" }, { text: "Der Gegenstand schrumpft.", grund: "Ein fester Gegenstand wird im Lauf des Vormittags nicht kleiner. Was ändert sich stattdessen?" }], hint: "Denke an den Mittag: Wie steht die Sonne, wenn dein Schatten kurz ist?" },
    { frage: "Der Schatten eines Pfahls zeigt auf dem Schulhof genau zum Schulgebäude. Wo steht die Sonne?", richtig: "auf der vom Gebäude abgewandten Seite", falsch: [{ text: "zwischen dem Pfahl und dem Gebäude", grund: "Der Schatten zeigt von der Sonne weg. Liegt das Gebäude dann auf der Sonnenseite oder auf der Schattenseite des Pfahls?" }, { text: "auf der anderen Seite des Gebäudes", grund: "Der Schatten zeigt zum Gebäude hin. Steht die Sonne dann auf der Seite des Gebäudes oder auf der Gegenseite?" }], hint: "Ein Schatten zeigt von der Lichtquelle weg.", erkl: "Der Schatten zeigt von der Sonne weg. Die Sonne steht also auf der vom Gebäude abgewandten Seite des Pfahls." },
  ];
  return aufgabe(null, [frage1, frageSchritt(rng, pick(rng, zwei))], `alltag 3 ${laterne} ${r.schatten} ${ding}`);
}

// ---------------------------------------------------------------------------
// 3.3 Mondphasen (Mond-Lagebild: Draufsicht mit Sonne, Erde und Mond auf der Bahn, dazu die Ansicht von der Erde)

const PHASEN = MOND_PHASEN;
/** Stellungen: 0 Neumond, 1 zunehmende Sichel, 2 zunehmender Halbmond, 3 zunehmender Dreiviertelmond, 4 Vollmond, 5 bis 7 abnehmend */
const HAUPT = [0, 2, 4, 6];
const MOND_HINWEIS = "Das gilt für uns in Deutschland. Auf der Südhalbkugel sieht man die Seiten vertauscht.";
const BAHN_REGEL = "Der Mond wandert gegen den Uhrzeigersinn um die Erde: Neumond, zunehmend, Vollmond, abnehmend.";
const AKKUSATIV = ["Neumond", "eine zunehmende Sichel", "einen zunehmenden Halbmond", "einen zunehmenden Dreiviertelmond", "Vollmond", "einen abnehmenden Dreiviertelmond", "einen abnehmenden Halbmond", "eine abnehmende Sichel"];
const ERKLAERUNG = [
  "Bei Neumond steht der Mond zwischen Sonne und Erde. Seine helle Seite zeigt von der Erde weg.",
  "Bei der zunehmenden Sichel sehen wir nur einen schmalen Streifen der hellen Seite, und zwar rechts.",
  "Beim Halbmond schauen wir von der Seite auf den Mond: Wir sehen die Hälfte der hellen Seite. Beim zunehmenden Mond ist es die rechte.",
  "Beim zunehmenden Dreiviertelmond sehen wir schon mehr als die Hälfte der hellen Seite. Nur links bleibt ein dunkler Streifen.",
  "Bei Vollmond steht die Erde zwischen Sonne und Mond. Wir sehen die ganze helle Seite.",
  "Beim abnehmenden Dreiviertelmond sehen wir mehr als die Hälfte der hellen Seite. Nur rechts bleibt ein dunkler Streifen.",
  "Beim Halbmond schauen wir von der Seite auf den Mond: Wir sehen die Hälfte der hellen Seite. Beim abnehmenden Mond ist es die linke.",
  "Bei der abnehmenden Sichel sehen wir nur einen schmalen Streifen der hellen Seite, und zwar links.",
];

const MOND_FRAGEN: Frage[] = [
  { frage: "Wo steht der Mond bei Neumond?", richtig: "zwischen Sonne und Erde", falsch: [{ text: "hinter der Erde, von der Sonne aus gesehen", grund: "Dort steht der Mond bei Vollmond." }, { text: "im Schatten der Sonne", grund: "Die Sonne erzeugt Licht, sie hat keinen Schatten. Wo muss der Mond stehen, damit seine helle Seite von uns wegzeigt?" }], hint: "Wohin zeigt die beleuchtete Seite des Mondes, wenn er zwischen Sonne und Erde steht?" },
  { frage: "Wo steht der Mond bei Vollmond?", richtig: "Die Erde steht zwischen Sonne und Mond.", falsch: [{ text: "Der Mond steht zwischen Sonne und Erde.", grund: "Dann sehen wir die unbeleuchtete Seite: Das ist Neumond." }, { text: "Der Mond steht ganz nah an der Sonne.", grund: "Der Mond bleibt immer in der Nähe der Erde. Er steht nie ganz nah an der Sonne." }], hint: "Wo muss die Erde stehen, damit sie die ganze beleuchtete Seite des Mondes sieht?" },
  { frage: "Welche Hälfte des Mondes wird von der Sonne immer beleuchtet?", richtig: "die Hälfte, die der Sonne zugewandt ist", falsch: [{ text: "nur die rechte Hälfte", grund: "Rechts und links ändern sich mit dem Standort. Welche Seite zeigt immer zur Sonne?" }, { text: "die Hälfte, in der der Erdschatten liegt", grund: "Der Erdschatten trifft den Mond nur bei einer Mondfinsternis." }], hint: "Wie ist das bei der Erde: Welche Seite ist von der Sonne beschienen?" },
  { frage: "Wie lange dauert es von einem Vollmond bis zum nächsten ungefähr?", richtig: "etwa einen Monat", falsch: [{ text: "etwa einen ganzen Tag", grund: "Jeden Tag sieht der Mond anders aus. Kann ein Tag reichen, bis er wieder gleich aussieht?" }, { text: "etwa ein ganzes Jahr", grund: "Im Jahr gibt es mehr als einen Vollmond. Wie oft etwa?" }], hint: "Welche Zeitspanne hat ihren Namen vom Mond?" },
  { frage: "Was sehen wir beim Halbmond?", richtig: "Wir sehen die Hälfte der beleuchteten Seite des Mondes.", falsch: [{ text: "Der Mond ist dann nur noch halb so groß wie sonst.", grund: "Der Mond schrumpft nie. Was ändert sich stattdessen?" }, { text: "Der Mond liegt dann zur Hälfte im Schatten der Erde.", grund: "Der Erdschatten trifft den Mond nur bei einer Mondfinsternis, nicht bei jedem Halbmond." }], hint: "Von wo aus schauen wir beim Halbmond auf den Mond?" },
  { frage: "Von der Erde aus gesehen steht der Mond seitlich: Die Linie von der Erde zum Mond steht senkrecht auf der Linie von der Erde zur Sonne. Welche Phase sehen wir?", richtig: "Halbmond", falsch: [{ text: "Vollmond", grund: "Bei Vollmond steht der Mond hinter der Erde, von der Sonne aus gesehen. Wo steht er hier?" }, { text: "Neumond", grund: "Bei Neumond steht der Mond zwischen Sonne und Erde. Wo steht er hier?" }], hint: "Von wo aus schauen wir dann auf die beleuchtete Hälfte des Mondes?" },
];

/** Bildwahl: Welches Bild zeigt den Mond von der Erde aus? Optionen A bis D mit Phasenbildern; Rückmeldung bei Voll-/Neumond und links/rechts vertauscht */
function phasenWahl(rng: Rng, richtig: number, n = 4): Extract<Content, { t: "choice" }> {
  const gegenueber = (richtig + 4) % 8, spiegel = (8 - richtig) % 8;
  const pflicht = richtig === 0 || richtig === 4 ? [gegenueber] : [spiegel];
  const rest = shuffled(rng, [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i !== richtig && !pflicht.includes(i)));
  const alle = shuffled(rng, [richtig, ...pflicht, ...rest.slice(0, n - 1 - pflicht.length)]);
  const mistakes: { option: number; message: string; tag?: string; code?: string }[] = [];
  if (richtig === 0 || richtig === 4) {
    mistakes.push({ option: alle.indexOf(gegenueber), message: richtig === 0 ? "Dieses Bild zeigt Vollmond. Dort sieht die Erde die ganze helle Seite des Mondes." : "Dieses Bild zeigt Neumond. Dort zeigt die helle Seite des Mondes von der Erde weg.", tag: "Voll- und Neumond vertauscht", code: "mond.voll-neu" });
  } else {
    mistakes.push({ option: alle.indexOf(spiegel), message: zunehmend(richtig) ? "Auf diesem Bild leuchtet die linke Seite. Passt das zu der Stelle, an der der Mond auf der Bahn steht?" : "Auf diesem Bild leuchtet die rechte Seite. Passt das zu der Stelle, an der der Mond auf der Bahn steht?", tag: "zunehmend und abnehmend vertauscht", code: "mond.zu-ab" });
  }
  // übrige falsche Bilder: eine Frage zum Vergleich mit der Stelle auf der Bahn
  alle.forEach((phase, option) => {
    if (phase !== richtig && !mistakes.some((m) => m.option === option)) {
      mistakes.push({ option, message: "Sieht die Erde an dieser Stelle der Bahn mehr oder weniger von der hellen Seite des Mondes als auf diesem Bild?" });
    }
  });
  return { t: "choice", options: alle.map((_, i) => String.fromCharCode(65 + i)), answer: [alle.indexOf(richtig)], cards: alle.map((i) => mondPhase(i)), mistakes };
}

const zunehmend = (pos: number) => pos > 0 && pos < 4;
const zielText = (pos: number) => `Stelle den Mond so, dass wir von der Erde aus ${AKKUSATIV[pos]} sehen.`;

function mondPhasen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const phasen = sample(rng, HAUPT, 3);
    const nachStellung = rng() < 0.5;
    const namen = phasen.map((i) => PHASEN[i]!);
    const karten = shuffled(rng, phasen);
    const match: Content = {
      t: "match", left: namen, right: karten.map((_, i) => String.fromCharCode(65 + i)), answer: phasen.map((p) => karten.indexOf(p)),
      rightCards: karten.map((p) => (nachStellung ? mondBahn(p) : mondPhase(p))),
      // Rückmeldung nennt die Zeile (die Phase) und stellt eine Frage, ohne die Lösung zu sagen
      mistakes: phasen.flatMap((p, left) => karten.map((_, right) => right).filter((right) => right !== karten.indexOf(p)).map((right) => ({
        left, right, message: `„${PHASEN[p]}“ passt noch nicht zu diesem Bild. Wie viel von der hellen Seite des Mondes sieht die Erde dabei: ganz, halb oder gar nichts?`,
      }))),
    };
    const z = step(nachStellung ? "Welche Stellung von Sonne, Erde und Mond gehört zu welcher Mondphase? Die Sonne steht links." : "Welches Bild zeigt welche Mondphase? Es zeigt den Mond, wie du ihn von der Erde aus siehst.", [match],
      nachStellung ? "Wohin zeigt die helle Seite des Mondes? Sieht die Erde sie ganz, halb oder gar nicht?" : "Die Sonne beleuchtet immer eine Hälfte des Mondes. Wie viel davon sieht die Erde?",
      `${phasen.map((p) => `${PHASEN[p]}: ${ERKLAERUNG[p]}`).join("\n")}${phasen.some((p) => p === 2 || p === 6) ? `\n${MOND_HINWEIS}` : ""}`);
    return aufgabe(null, [z, ...fragen(rng, MOND_FRAGEN, 1)], `phasen 1 ${phasen.join()} ${nachStellung}`);
  }
  if (level === 2) {
    if (rng() < 0.5) {
      // Stellung gegeben, Phase als Bild wählen; dann den Mond selbst stellen (Ansicht von der Erde folgt)
      const pos = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7]);
      const benennen = step("Der Mond steht an dieser Stelle seiner Bahn. Welches Bild zeigt, wie er von der Erde aus aussieht? Die helle Seite des Mondes zeigt immer zur Sonne.", [mondBahn(pos), phasenWahl(rng, pos)],
        "Schau, wie viel von der hellen Seite zur Erde zeigt.", `${ERKLAERUNG[pos]}${pos === 0 || pos === 4 ? "" : ` ${MOND_HINWEIS}`}`);
      const ziel = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i !== pos && i !== (pos + 4) % 8));
      return aufgabe(null, [benennen, stellen(ziel, true, rng)], `phasen 2a ${pos} ${ziel}`);
    }
    // Reihenfolge der Phasen und zunehmend oder abnehmend am Bild
    const start = Math.floor(rng() * 8);
    const n = pick(rng, [4, 5]);
    const folge = Array.from({ length: n }, (_, k) => PHASEN[(start + k) % 8]!);
    const o = step(`Bringe die Mondphasen in die Reihenfolge, in der sie auf „${folge[0]}“ folgen. Beginne mit „${folge[0]}“.`, [ordnen(rng, folge, "in der Reihenfolge, in der die Phasen aufeinander folgen")],
      `Welche Phase kommt nach „${folge[0]}“ als Nächstes? Wohin wandert der Mond auf seiner Bahn weiter?`, `${folge.join(", ")}. ${BAHN_REGEL}`);
    const f = pick(rng, [1, 2, 3, 5, 6, 7]);
    const wird = zunehmend(f) ? "Der helle Teil wird in den nächsten Tagen größer." : "Der helle Teil wird in den nächsten Tagen kleiner.";
    const frage = step("Du siehst am Himmel diesen Mond. Wie geht es in den nächsten Tagen weiter?", [mondPhase(f), wahl(rng, wird, [{ text: zunehmend(f) ? "Der helle Teil wird in den nächsten Tagen kleiner." : "Der helle Teil wird in den nächsten Tagen größer.", grund: "Welche Seite des Mondes ist hell, die rechte oder die linke? Was sagt das über die Reihenfolge der Phasen?" }, { text: "Der helle Teil bleibt in den nächsten Tagen gleich groß.", grund: "Der Mond wandert jeden Tag ein Stück auf seiner Bahn. Bleibt dann die Phase gleich?" }])],
      "Wird aus dieser Form in den nächsten Tagen eine Vollmond-Form oder eine Neumond-Form? Welche Phase kommt als Nächstes?", `Du siehst ${AKKUSATIV[f]}: ${wird} ${MOND_HINWEIS}`);
    return aufgabe(null, [o, frage], `phasen 2b ${start} ${n} ${f}`);
  }
  const ziel = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7]);
  const sonne = rng() < 0.7 ? "links" : "rechts";
  const faelle: RechtFall[] = [
    { thema: "Mondphasen", richtig: "Die Phasen entstehen, weil wir mal mehr, mal weniger von der beleuchteten Mondhälfte sehen.", falsch: "Bei Halbmond liegt der Mond zur Hälfte im Schatten der Erde.", grund: "Die Sonne beleuchtet immer eine Mondhälfte. Wir sehen davon mal mehr, mal weniger.", falscheGruende: [{ text: "Die Erde wirft jeden Monat einen wandernden Schatten auf den Mond, der die Phasen macht.", grund: "Der Erdschatten trifft den Mond nur selten, bei einer Finsternis. Die Phasen gibt es jeden Monat." }, { text: "Der Mond wird jeden Monat wirklich kleiner und danach wieder größer, wie ein Ballon.", grund: "Der Mond ist immer gleich groß. Nur der helle Teil, den wir sehen, ändert sich." }], irrtum: "Der Erdschatten trifft den Mond nur bei einer Mondfinsternis, nicht bei jeder Phase." },
    { thema: "Neumond", richtig: "Bei Neumond ist die beleuchtete Seite des Mondes von der Erde abgewandt.", falsch: "Bei Neumond ist der Mond verschwunden.", grund: "Der Mond ist noch da. Wir sehen nur seine unbeleuchtete Seite.", falscheGruende: [{ text: "Bei Neumond fliegt der Mond für ein paar Tage hinter die Sonne.", grund: "Der Mond bleibt immer in der Nähe der Erde. Er fliegt nie hinter die Sonne." }, { text: "Der Mond schaltet sich bei Neumond selbst vorübergehend aus.", grund: "Der Mond schaltet nichts ein oder aus. Er erzeugt nie Licht." }], irrtum: "Der Mond ist bei Neumond immer noch da. Seine beleuchtete Seite zeigt nur von uns weg." },
    { thema: "Mondlicht", richtig: "Der Mond leuchtet nicht selbst, wir sehen ihn nur, weil er Sonnenlicht zurückwirft.", falsch: "Der Mond erzeugt sein Licht selbst, nur weniger als die Sonne.", grund: "Der Mond wird von der Sonne angestrahlt, er leuchtet nicht selbst.", falscheGruende: [{ text: "Der Mond leuchtet selbst, so wie die Sterne am Nachthimmel.", grund: "Ein Stern erzeugt Licht, der Mond nicht. Er wird von der Sonne beleuchtet." }, { text: "Der Mond saugt tagsüber Licht auf und gibt es nachts wieder ab.", grund: "Der Mond speichert kein Licht. Er wirft es sofort zurück." }], irrtum: "Der Mond erzeugt kein Licht. Er wirft nur Sonnenlicht zurück." },
    { thema: "Jahreszeiten", richtig: "Die Mondphasen wiederholen sich jeden Monat, im Sommer wie im Winter.", falsch: "Im Winter sehen wir andere Mondphasen als im Sommer.", grund: "Die Phase hängt nur davon ab, wo der Mond auf seiner Bahn steht.", falscheGruende: [{ text: "Im Winter steht der Mond viel weiter von der Erde entfernt.", grund: "Der Abstand ändert die Phase nicht. Sie hängt nur von der Stelle auf der Bahn ab." }, { text: "Die Jahreszeiten drehen den Mond auf seiner Bahn in die andere Richtung.", grund: "Der Mond wandert immer in dieselbe Richtung um die Erde, im Sommer wie im Winter." }], irrtum: "Alle Phasen kommen in jedem Monat vor. Die Jahreszeit ändert daran nichts." },
    { thema: "Sonne und Neumond", richtig: "Auch bei Neumond scheint die Sonne auf die eine Hälfte des Mondes.", falsch: "Bei Neumond wird der Mond gar nicht von der Sonne beleuchtet.", grund: "Die Sonne beleuchtet immer die Seite, die ihr zugewandt ist.", falscheGruende: [{ text: "Bei Neumond ist die Sonne für den Mond für einige Tage ausgeschaltet.", grund: "Die Sonne scheint immer. Sie wird nie ausgeschaltet." }, { text: "Der Mond dreht sich bei Neumond ganz von der Sonne weg.", grund: "Der Mond wendet sich nicht von der Sonne ab. Er steht nur an einer anderen Stelle der Bahn." }], irrtum: "Der Mond wird immer von der Sonne beleuchtet. Bei Neumond zeigt die beleuchtete Seite nur von uns weg." },
    { thema: "Die Mondgestalt", richtig: "Bei Sichel und Halbmond ist der ganze Mond noch da, wir sehen nur einen Teil.", falsch: "Bei Halbmond fehlt dem Mond wirklich die andere Hälfte.", grund: "Der Mond ist immer eine ganze Kugel, sie ist nur zur Hälfte hell.", falscheGruende: [{ text: "Die Wolken verdecken nachts abwechselnd die Hälfte.", grund: "Wolken ziehen mal so, mal so. Die Phasen wiederholen sich aber jeden Monat gleich." }, { text: "Der Mond bricht in der Mitte und wächst wieder zu.", grund: "Der Mond bleibt immer eine ganze Kugel. Er bricht nicht." }], irrtum: "Der Mond ist immer ganz da. Wir sehen nur den Teil, der beleuchtet ist und zu uns zeigt." },
  ];
  const fall = pick(rng, faelle);
  return aufgabe(null, [stellen(ziel, false, rng, sonne), ...werHatRecht(rng, fall)], `phasen 3 ${ziel} ${sonne} ${fall.thema}`);
}

/** Mond-Lagebild als Aufgabe: den Mond so stellen, dass die gewünschte Phase zu sehen ist (zeigen = Ansicht von der Erde folgt live) */
function stellen(ziel: number, zeigen: boolean, rng: Rng, sonne: "links" | "rechts" = "links"): Step {
  const start = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i !== ziel));
  const alsBild = zeigen;
  return step(alsBild ? "Zieh den Mond auf der Bahn dorthin, wo du ihn von der Erde aus so siehst wie auf dem Bild. Die helle Seite des Mondes zeigt immer zur Sonne." : `${zielText(ziel)} Zieh den Mond auf der Bahn oder tippe eine Stelle an.`,
    [...(alsBild ? [mondPhase(ziel)] : []), mondGap({ ziel: "phase", phase: ziel, start, sonne, zeigen })],
    zeigen ? "Schau auf die Ansicht von der Erde: So sieht die Erde den Mond. Probiere verschiedene Stellen aus." : "Der Mond ist immer auf der Seite zur Sonne hell. Welche Seite davon zeigt zur Erde?",
    `${ERKLAERUNG[ziel]} ${BAHN_REGEL}`);
}

// ---------------------------------------------------------------------------
// 3.3 optik-finsternis

const FINSTERNIS = 0, MOND_F = 1;
const FINSTER_KARTEN: KorbKarte[] = [
  { text: "Der Mond steht zwischen Sonne und Erde.", korb: FINSTERNIS }, { text: "Der Mond schiebt sich vor die Sonne.", korb: FINSTERNIS }, { text: "Der Schatten des Mondes fällt auf die Erde.", korb: FINSTERNIS },
  { text: "Nur bei Neumond möglich.", korb: FINSTERNIS }, { text: "Am Tag wird es plötzlich dämmrig.", korb: FINSTERNIS }, { text: "Sie ist nur in einem schmalen Gebiet der Erde zu sehen.", korb: FINSTERNIS },
  { text: "Die Erde steht zwischen Sonne und Mond.", korb: MOND_F }, { text: "Der Mond tritt in den Schatten der Erde.", korb: MOND_F }, { text: "Nur bei Vollmond möglich.", korb: MOND_F },
  { text: "Der Mond wird dunkel oder rötlich.", korb: MOND_F }, { text: "Man sieht sie überall, wo gerade Nacht ist.", korb: MOND_F }, { text: "Der Erdschatten fällt auf den Mond.", korb: MOND_F },
];
/** Rückmeldung als Denkanstoß zu einzelnen Karten, wenn sie im falschen Korb liegen */
const FINSTER_FEHLER: Record<string, string> = {
  "Der Mond schiebt sich vor die Sonne.": "Was wird bei dieser Finsternis verdeckt, die Sonne oder der Mond?",
  "Der Schatten des Mondes fällt auf die Erde.": "Wessen Schatten fällt hier auf welchen Körper?",
  "Der Mond tritt in den Schatten der Erde.": "Wessen Schatten fällt hier auf welchen Körper?",
  "Am Tag wird es plötzlich dämmrig.": "Wann ist es sonst dämmrig, am Tag oder in der Nacht?",
  "Man sieht sie überall, wo gerade Nacht ist.": "Wo ist ein kleiner Mondschatten auf der Erde zu sehen, und wo ein großer Erdschatten auf dem Mond?",
  "Sie ist nur in einem schmalen Gebiet der Erde zu sehen.": "Wo fällt der kleine Schatten des Mondes auf die Erde, und wo ist der große Erdschatten auf dem Mond zu sehen?",
  "Der Mond steht zwischen Sonne und Erde.": "Welcher Körper steht in der Mitte, und wessen Licht wird dadurch verdeckt?",
  "Die Erde steht zwischen Sonne und Mond.": "Welcher Körper steht in der Mitte, und wessen Schatten fällt auf wen?",
  "Nur bei Neumond möglich.": "Bei welcher Mondphase steht der Mond zwischen Sonne und Erde, und bei welcher liegt die Erde in der Mitte?",
  "Nur bei Vollmond möglich.": "Bei welcher Mondphase steht der Mond zwischen Sonne und Erde, und bei welcher liegt die Erde in der Mitte?",
  "Der Mond wird dunkel oder rötlich.": "Wann wird der Mond selbst dunkel: wenn er im Schatten steht oder wenn er die Sonne verdeckt?",
  "Der Erdschatten fällt auf den Mond.": "Wessen Schatten fällt hier auf welchen Körper?",
};
const FINSTER_FRAGEN: Frage[] = [
  { frage: "Bei welcher Mondphase kann eine Sonnenfinsternis stattfinden?", richtig: "bei Neumond", falsch: [{ text: "bei Vollmond", grund: "Bei Vollmond steht die Erde zwischen Sonne und Mond. Dann kann es eine Mondfinsternis geben." }, { text: "bei Halbmond", grund: "Beim Halbmond stehen Sonne, Erde und Mond im rechten Winkel zueinander, nicht in einer Reihe." }], hint: "Wo muss der Mond stehen, damit er die Sonne verdecken kann?" },
  { frage: "Bei welcher Mondphase kann eine Mondfinsternis stattfinden?", richtig: "bei Vollmond", falsch: [{ text: "bei Neumond", grund: "Bei Neumond steht der Mond zwischen Sonne und Erde. Dann kann es eine Sonnenfinsternis geben." }, { text: "bei Halbmond", grund: "Beim Halbmond stehen Sonne, Erde und Mond im rechten Winkel zueinander, nicht in einer Reihe." }], hint: "Wessen Schatten kann den Mond treffen, und wo muss dafür die Erde stehen?" },
  { frage: "Es ist Vollmond. Welche Finsternis ist dann möglich?", richtig: "eine Mondfinsternis", falsch: [{ text: "eine Sonnenfinsternis", grund: "Dafür müsste der Mond zwischen Sonne und Erde stehen. Wo steht er bei Vollmond?" }, { text: "gar keine Finsternis", grund: "Bei Vollmond stehen Sonne, Erde und Mond ungefähr in einer Reihe. Was kann dann geschehen?" }], hint: "Wo steht die Erde, wenn wir den ganzen hellen Mond sehen?" },
  { frage: "Es ist Neumond. Welche Finsternis ist dann möglich?", richtig: "eine Sonnenfinsternis", falsch: [{ text: "eine Mondfinsternis", grund: "Dafür müsste die Erde zwischen Sonne und Mond stehen. Wo steht der Mond bei Neumond?" }, { text: "gar keine Finsternis", grund: "Bei Neumond stehen Sonne, Erde und Mond ungefähr in einer Reihe. Was kann dann geschehen?" }], hint: "Wo steht der Mond, wenn wir von der Erde aus seine helle Seite nicht sehen?" },
  { frage: "Bei einem Halbmond: Gibt es eine Finsternis?", richtig: "Nein, Sonne, Erde und Mond stehen nicht in einer Reihe.", falsch: [{ text: "Ja, beim Halbmond gibt es immer eine Sonnenfinsternis.", grund: "Eine Sonnenfinsternis braucht den Mond genau zwischen Sonne und Erde. Steht er beim Halbmond dort?" }, { text: "Ja, beim Halbmond gibt es immer eine Mondfinsternis.", grund: "Eine Mondfinsternis braucht die Erde genau zwischen Sonne und Mond. Steht sie beim Halbmond dort?" }], hint: "Wo müssen Sonne, Erde und Mond stehen, damit es eine Finsternis gibt?", erkl: "Nein, dafür müssen Sonne, Erde und Mond ungefähr in einer Reihe stehen." },
  { frage: "Was ist bei einer Sonnenfinsternis im Schatten?", richtig: "ein Teil der Erde", falsch: [{ text: "der Mond", grund: "Der Mond wirft bei der Sonnenfinsternis den Schatten. Er liegt nicht selbst darin." }, { text: "die Sonne", grund: "Die Sonne erzeugt das Licht. Sie wird nur vom Mond verdeckt." }], hint: "Wer wirft bei einer Sonnenfinsternis den Schatten, und wohin fällt er?" },
  { frage: "Was ist bei einer Mondfinsternis im Schatten?", richtig: "der Mond", falsch: [{ text: "ein Teil der Erde", grund: "Bei der Mondfinsternis wirft die Erde den Schatten. Wohin fällt er?" }, { text: "die Sonne", grund: "Die Sonne erzeugt das Licht. Sie liegt nie im Schatten." }], hint: "Wer wirft bei einer Mondfinsternis den Schatten, und worauf fällt er?" },
];
const FINSTER_WARUM: Frage[] = [
  { frage: "Warum gibt es nicht bei jedem Neumond eine Sonnenfinsternis?", richtig: "Der Mond steht meist knapp über oder unter der Linie von der Sonne zur Erde.", falsch: [{ text: "Der Mond ist bei Neumond meistens zu klein, um die Sonne ganz und gar zu verdecken.", grund: "Der Mond erscheint am Himmel fast so groß wie die Sonne. Die Größe ist nicht das Problem." }, { text: "Die Sonne ist bei manchen Neumonden einfach ausgeschaltet.", grund: "Die Sonne scheint immer. Sie wird nie ausgeschaltet." }], hint: "Liegen Sonne, Erde und Mond bei jedem Neumond genau in einer Reihe?", erkl: "Der Mond steht meistens etwas über oder unter der Linie von der Sonne zur Erde." },
  { frage: "Warum gibt es nicht bei jedem Vollmond eine Mondfinsternis?", richtig: "Der Mond zieht meist über oder unter dem Erdschatten vorbei.", falsch: [{ text: "Die Erde wirft nur im Winter einen Schatten ins Weltall hinaus.", grund: "Die Erde wirft immer einen Schatten, im Sommer wie im Winter." }, { text: "Der Mond ist bei Vollmond zu weit von der Erde weg.", grund: "Der Erdschatten reicht bis über den Mond hinaus. Die Entfernung ist nicht das Problem." }], hint: "Liegt die Bahn des Mondes genau in der Ebene von Erde und Sonne?", erkl: "Der Mond zieht meistens über oder unter dem Erdschatten vorbei." },
  { frage: "Was ist der Grund dafür, dass Finsternisse selten sind?", richtig: "Sonne, Erde und Mond stehen selten genau in einer Reihe.", falsch: [{ text: "Der Mond ist meistens zu klein, um die Sonne zu verdecken.", grund: "Der Mond erscheint am Himmel fast so groß wie die Sonne. Die Größe ist nicht das Problem." }, { text: "Die Sonne ist meistens zu hell, um verdeckt zu werden.", grund: "Auch das hellste Licht lässt sich verdecken. Das zeigt jeder Schatten." }], hint: "Was muss für eine Finsternis genau passen?" },
  { frage: "Die Bahn des Mondes ist ein wenig geneigt. Was bewirkt das?", richtig: "Der Mond steht nur selten genau in der Reihe mit Sonne und Erde.", falsch: [{ text: "Der Mond erscheint dadurch am Himmel heller als sonst.", grund: "Die Helligkeit des Mondes hängt nicht von der Neigung seiner Bahn ab." }, { text: "Der Mond braucht dadurch viel länger für eine Runde um die Erde.", grund: "Die Neigung der Bahn ändert nicht, wie lange der Mond für eine Runde braucht." }], hint: "Passt der Mond bei jedem Voll- und Neumond genau in die Reihe von Sonne und Erde? Was bewirkt die schiefe Bahn?", erkl: "Der Mond trifft den Schatten der Erde und die Linie von der Sonne zur Erde nur selten genau." },
  { frage: "Warum kann es bei Neumond keine Mondfinsternis geben?", richtig: "Der Mond steht dann nicht im Erdschatten.", falsch: [{ text: "Bei Neumond scheint die Sonne nicht auf den Mond.", grund: "Die Sonne beleuchtet den Mond immer. Bei Neumond sehen wir nur seine helle Seite nicht." }, { text: "Bei Neumond ist die Erde zu weit vom Mond entfernt.", grund: "Die Entfernung ist nicht der Grund. Wo steht der Mond: zwischen Sonne und Erde oder hinter der Erde?" }], hint: "Wo steht der Mond bei Neumond, und wo liegt der Schatten der Erde?" },
  { frage: "Warum kann es bei Vollmond keine Sonnenfinsternis geben?", richtig: "Der Mond steht dann nicht zwischen Sonne und Erde.", falsch: [{ text: "Bei Vollmond ist der Mond zu hell, um die Sonne zu verdecken.", grund: "Die Helligkeit hindert den Mond nicht am Verdecken. Entscheidend ist, wo er steht." }, { text: "Bei Vollmond ist der Mond zu klein für die Sonne.", grund: "Die Größe ist nicht der Grund. Der Mond steht bei Vollmond an einer anderen Stelle." }], hint: "Wo steht die Erde, wenn wir den ganzen hellen Mond sehen?" },
  { frage: "Der Mond ist viel kleiner als die Sonne. Warum kann er sie bei einer Sonnenfinsternis trotzdem verdecken?", richtig: "Er ist viel näher an der Erde als die Sonne.", falsch: [{ text: "Der Mond ist in Wirklichkeit größer als die Sonne.", grund: "Die Sonne ist viel größer als der Mond. Sie ist aber auch viel weiter weg." }, { text: "Der Mond leuchtet viel heller als die Sonne.", grund: "Der Mond leuchtet nicht selbst. Es geht um die Entfernung, nicht um Helligkeit." }], hint: "Halte einen Finger nah vor die Lampe. Was verdeckt er?" },
  { frage: "Woran erkennt man, dass es eine Finsternis gibt?", richtig: "Ein Körper liegt im Schatten eines anderen.", falsch: [{ text: "Der Mond ist zur Hälfte beleuchtet.", grund: "Ein halb beleuchteter Mond steht seitlich. Sonne, Erde und Mond stehen dann nicht in einer Reihe." }, { text: "Alle drei Körper leuchten gleich hell.", grund: "Nur die Sonne leuchtet selbst. Erde und Mond werden nur beleuchtet." }], hint: "Was passiert bei Sonne, Erde und Mond in einer Reihe mit dem Licht?" },
];

/** Mond-Lagebild: den Mond so stellen, dass eine Finsternis eintritt (zeigen = Ansicht von der Erde folgt live) */
function finsternisStellen(rng: Rng, zeigen: boolean, sonneFinsternis: boolean, sonne: "links" | "rechts" = "links"): Step {
  const start = pick(rng, [1, 2, 3, 5, 6, 7, sonneFinsternis ? 4 : 0]);
  return step(`Zieh den Mond auf der Bahn so, dass es ${sonneFinsternis ? "eine Sonnenfinsternis" : "eine Mondfinsternis"} gibt.`,
    [mondGap({ ziel: sonneFinsternis ? "sonnenfinsternis" : "mondfinsternis", start, sonne, zeigen })],
    sonneFinsternis ? "Bei einer Sonnenfinsternis schiebt sich der Mond vor die Sonne. Wo muss er dafür stehen?" : "Bei einer Mondfinsternis tritt der Mond in den Schatten der Erde. Wo muss er dafür stehen?",
    sonneFinsternis ? "Der Mond steht genau zwischen Sonne und Erde. Sein Schatten fällt auf die Erde. Das geht nur bei Neumond." : "Die Erde steht genau zwischen Sonne und Mond. Der Mond tritt in den Erdschatten. Das geht nur bei Vollmond.");
}

/** Bildfrage: Der Mond steht auf Stellung pos. Gibt es eine Finsternis? */
function finsternisBild(rng: Rng, pos: number, sonne: "links" | "rechts" = "links"): Step {
  const richtig = pos === 0 ? "eine Sonnenfinsternis" : pos === 4 ? "eine Mondfinsternis" : "keine Finsternis";
  const falsch: Falsch[] = pos === 0 ? [{ text: "eine Mondfinsternis", grund: "Bei einer Mondfinsternis steht die Erde zwischen Sonne und Mond. Hier steht der Mond zwischen Sonne und Erde." }, { text: "keine Finsternis", grund: "Sonne, Erde und Mond stehen hier ungefähr in einer Reihe. Was kann dann geschehen?" }]
    : pos === 4 ? [{ text: "eine Sonnenfinsternis", grund: "Bei einer Sonnenfinsternis steht der Mond zwischen Sonne und Erde. Hier steht die Erde zwischen Sonne und Mond." }, { text: "keine Finsternis", grund: "Sonne, Erde und Mond stehen hier ungefähr in einer Reihe. Was kann dann geschehen?" }]
      : [{ text: "eine Sonnenfinsternis", grund: "Dafür müsste der Mond genau zwischen Sonne und Erde stehen." }, { text: "eine Mondfinsternis", grund: "Dafür müsste die Erde genau zwischen Sonne und Mond stehen." }];
  return step("Der Mond steht an dieser Stelle seiner Bahn. Welche Finsternis ist dann möglich?", [mondBahn(pos, sonne), wahl(rng, richtig, falsch)],
    "Stehen Sonne, Erde und Mond in einer Reihe?", pos === 0 ? "Der Mond steht zwischen Sonne und Erde: Sonnenfinsternis." : pos === 4 ? "Die Erde steht zwischen Sonne und Mond: Mondfinsternis." : "Sonne, Erde und Mond stehen nicht in einer Reihe. Dann gibt es keine Finsternis.");
}

function finsternis(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const sonneF = rng() < 0.5;
    return aufgabe(null, [
      step("Sortiere: Gehört das zur Sonnenfinsternis oder zur Mondfinsternis?", [koerbe(rng, ["Sonnenfinsternis", "Mondfinsternis"], FINSTER_KARTEN, 5, FINSTER_FEHLER)],
        "Wo steht der Mond, wenn er die Sonne verdeckt, und wo, wenn er dunkel wird?", "Sonnenfinsternis: Neumond, der Mondschatten fällt auf die Erde. Mondfinsternis: Vollmond, der Mond tritt in den Erdschatten."),
      finsternisStellen(rng, true, sonneF),
    ], `finsternis 1 ${sonneF}`);
  }
  if (level === 2) {
    const pos = pick(rng, [0, 4, 0, 4, 1, 2, 3, 5, 6, 7]);
    const b = frageSchritt(rng, pick(rng, FINSTER_FRAGEN));
    return aufgabe(null, [finsternisBild(rng, pos), b], `finsternis 2 ${pos} ${b.instruction}`);
  }
  const w = pick(rng, FINSTER_WARUM);
  const sonneF = rng() < 0.5;
  const sonne = rng() < 0.7 ? "links" : "rechts";
  const folge: Frage = sonneF
    ? { frage: "Bei einer Sonnenfinsternis wird es am Tag dämmrig. Wo auf der Erde erlebt man das?", richtig: "nur in einem schmalen Gebiet der Erde", falsch: [{ text: "an allen Orten, an denen gerade Tag ist", grund: "Fällt der Schatten des Mondes auf die ganze Tagseite der Erde?" }, { text: "an allen Orten der Erde zur gleichen Zeit", grund: "Nachts scheint keine Sonne, die verdeckt werden könnte. Kann man dort eine Sonnenfinsternis erleben?" }], erkl: "Der Mondschatten ist klein. Nur in einem schmalen Gebiet der Erde wird die Sonne verdeckt.", hint: "Wie groß ist der Schatten des Mondes im Vergleich zur Erde?" }
    : { frage: "Bei einer Mondfinsternis wird der Mond dunkel. Wer kann sie sehen?", richtig: "alle, bei denen der Mond am Himmel steht", falsch: [{ text: "nur die, die im Schatten des Mondes stehen", grund: "Welcher Körper liegt bei der Mondfinsternis im Schatten, die Erde oder der Mond?" }, { text: "nur ein kleines Gebiet auf der Erde", grund: "Wie groß ist der Erdschatten im Bild im Vergleich zum Mond?" }], hint: "Was liegt bei der Mondfinsternis im Schatten, und wer sieht dorthin?" };
  return aufgabe(null, [frageSchritt(rng, folge, [mondBeides(sonneF ? 0 : 4, sonne, "So steht der Mond bei dieser Finsternis. In Wirklichkeit liegt seine Bahn etwas schräg.")]), frageSchritt(rng, w)], `finsternis 3 ${sonneF} ${sonne} ${w.frage}`);
}

// ---------------------------------------------------------------------------
// 3.4 optik-reflexion-streuung

const GLATT = 0, RAU = 1;
const FLAECHEN_1: KorbKarte[] = [
  { text: "Spiegel", korb: GLATT }, { text: "ruhiger See", korb: GLATT }, { text: "polierte Metallplatte", korb: GLATT }, { text: "glatte Glasscheibe", korb: GLATT }, { text: "Löffel aus blankem Edelstahl", korb: GLATT }, { text: "glänzender Autolack", korb: GLATT },
  { text: "Putzwand", korb: RAU }, { text: "Blatt Papier", korb: RAU }, { text: "Baumrinde", korb: RAU }, { text: "Teppich", korb: RAU }, { text: "Sandstrand", korb: RAU }, { text: "Wollpullover", korb: RAU }, { text: "zerknüllte Alufolie", korb: RAU },
];
const FLAECHEN_FEHLER: Record<string, string> = {
  "zerknüllte Alufolie": "Alufolie ist ein Metall, aber zerknüllt ist sie voller kleiner Knicke. Wohin wird das Licht an den vielen Knicken zurückgeworfen?",
  "Blatt Papier": "Papier sieht glatt aus. Würdest du dich darin spiegeln, und wie sieht es unter einer starken Lupe aus?",
  "ruhiger See": "Kannst du dich in einem ruhigen See spiegeln? Was sagt das über die Oberfläche?",
  "Putzwand": "Putz ist voller kleiner Unebenheiten. Wohin wird das Licht dort zurückgeworfen?",
  "Spiegel": "Kannst du dich in einem Spiegel sehen? Was sagt das über die Oberfläche?",
  "polierte Metallplatte": "Kannst du dich in einer polierten Metallplatte spiegeln? Was sagt das über die Oberfläche?",
  "glatte Glasscheibe": "Kann man sich abends in einer Glasscheibe spiegeln? Was sagt das über die Oberfläche?",
  "Löffel aus blankem Edelstahl": "Siehst du dein Gesicht in einem blanken Löffel? Was sagt das über die Oberfläche?",
  "Baumrinde": "Fühlt sich Baumrinde glatt an? Kannst du dich darin spiegeln?",
  "Teppich": "Kannst du dich in einem Teppich spiegeln? Wie fühlt sich seine Oberfläche an?",
  "Sandstrand": "Fühlt sich Sand glatt an? Wohin wird das Licht von den vielen kleinen Körnern zurückgeworfen?",
  "Wollpullover": "Kannst du dich in einem Wollpullover spiegeln? Wie fühlt sich die Oberfläche an?",
  "glänzender Autolack": "Glänzender Lack spiegelt die Umgebung. Was sagt das über die Oberfläche?",
};
/** je eine Fläche zu jedem der drei Verhalten, damit die Zuordnung eindeutig ist */
const STREU_GLATT = ["Spiegel", "polierter Löffel", "glänzender Autolack", "blanke Metallplatte"];
const STREU_RAU = ["Wand", "Blatt Papier", "Wollpullover", "Sandstrand"];
const STREU_DURCH = ["Fensterscheibe", "Brillenglas", "Klarsichtfolie", "Wasserglas"];
const STREU_RECHTS = ["Das Lichtbündel wird gerichtet zurückgeworfen und bleibt ein Bündel.", "Das Licht wird in alle Richtungen gestreut.", "Das Licht geht größtenteils hindurch."];
/** Stufe 2, Schritt 2: neue Gedanken statt der Sätze aus Schritt 1 (Optionen gleich lang) */
const STREU_FRAGEN: Frage[] = [
  { frage: "Du siehst dein Gesicht in einem polierten Löffel, aber nicht in einem Holzbrett. Warum?", richtig: "Der Löffel wirft das Licht geordnet zurück, das Holz streut es.", falsch: [{ text: "Der Löffel leuchtet selbst, das Holzbrett leuchtet nicht selbst.", grund: "Weder Löffel noch Holzbrett erzeugen Licht. Beide werfen es nur zurück." }, { text: "Das Holz lässt das Licht hindurch, der Löffel lässt es nicht durch.", grund: "Holz lässt kein Licht hindurch. Es wirft das Licht zurück, aber in viele Richtungen." }], hint: "Wohin werfen glatte, wohin raue Flächen das Licht zurück?" },
  { frage: "Du glättest zerknüllte Alufolie mit der Hand. Was ändert sich?", richtig: "Die Folie wirft das Licht jetzt geordnet zurück.", falsch: [{ text: "Die Folie erzeugt jetzt selbst viel helleres Licht.", grund: "Alufolie erzeugt nie Licht, auch nicht glatt." }, { text: "Die Folie lässt jetzt das Licht ganz hindurchgehen.", grund: "Alufolie lässt kein Licht hindurch, weder zerknüllt noch glatt." }], hint: "Was passiert mit den vielen kleinen Knicken, wenn du die Folie glättest?", erkl: "Die Folie wirft das Licht jetzt geordnet zurück, du siehst ein Spiegelbild." },
  { frage: "Eine matte Folie liegt auf einem Spiegel. Du siehst kein Spiegelbild mehr. Warum?", richtig: "Die matte Folie streut das Licht in viele Richtungen.", falsch: [{ text: "Die matte Folie lässt gar kein Licht zum Spiegel durch.", grund: "Die matte Folie ist nicht undurchsichtig. Ein Teil des Lichts kommt hindurch." }, { text: "Der Spiegel erzeugt unter der Folie selbst kein Licht mehr.", grund: "Ein Spiegel erzeugt nie Licht. Er wirft es nur zurück." }], hint: "Ist die Oberfläche der matten Folie glatt oder uneben?" },
  { frage: "Im Wald siehst du dein Spiegelbild im ruhigen Teich, aber nicht auf dem Waldboden. Warum?", richtig: "Das ruhige Wasser ist glatt, der Waldboden ist uneben und streut.", falsch: [{ text: "Der Teich erzeugt selbst Licht, der Waldboden erzeugt keins.", grund: "Ein Teich erzeugt kein Licht. Er wirft nur zurück, was auf ihn fällt." }, { text: "Der Waldboden schluckt das ganze Licht der Sonne, der Teich nicht.", grund: "Der Waldboden wirft Licht zurück, sonst könntest du ihn nicht sehen." }], hint: "Welche der beiden Oberflächen ist glatt?" },
  { frage: "Ein Laserstrahl trifft auf einen Spiegel und auf einen Karton. Wie sieht der Lichtfleck an der Wand aus?", richtig: "Der Spiegel wirft ihn als Strahl zur Wand, der Karton zerstreut ihn.", falsch: [{ text: "Beide werfen den Strahl als genauso scharfes Bündel zur Wand zurück.", grund: "Nur die glatte Fläche wirft das Licht als geordneten Strahl zurück. Karton ist rau." }, { text: "Der Karton wirft ihn als schärferen Strahl zur Wand als der Spiegel.", grund: "Der Karton ist rau und streut das Licht. Der Spiegel ist glatt und wirft es geordnet zurück." }], hint: "Was geschieht mit einem Lichtbündel an einer glatten, was an einer rauen Fläche?" },
  { frage: "Warum erkennst du dein Gesicht auf einer glänzenden Kaffeekanne verzerrt, aber auf einer matten Tasse gar nicht?", richtig: "Die Kanne ist glatt und spiegelt, die matte Tasse streut.", falsch: [{ text: "Die Kanne leuchtet selbst und wirft dein Bild dann zu dir zurück.", grund: "Eine Kanne erzeugt kein Licht. Sie wirft nur zurück, was auf sie fällt." }, { text: "Die Tasse ist viel zu klein, um dein ganzes Gesicht zu zeigen.", grund: "Die Größe ist nicht der Grund. Es kommt auf die Oberfläche an." }], hint: "Was sagt das Wort „matt“ über die Oberfläche?" },
];
const ALLTAGSFAELLE: Frage[] = [
  { frage: "Nachts auf der nassen Straße blenden die Autolichter stärker als auf der trockenen. Warum?", richtig: "Das Wasser glättet die Straße, sodass sie wie ein Spiegel wirkt.", falsch: [{ text: "Das Wasser lässt die Straße im Dunkeln von selbst heller leuchten.", grund: "Auch eine nasse Straße erzeugt kein Licht." }, { text: "Das Wasser macht das Licht der Autos heller und stärker.", grund: "Wasser macht das Licht nicht stärker. Es ändert nur, wohin das Licht zurückgeworfen wird." }], hint: "Was passiert, wenn Wasser die kleinen Löcher und Kanten der Straße füllt?", erkl: "Das Wasser glättet die Straße, das Licht wird geordnet zurückgeworfen." },
  { frage: "Warum bekommt man bei einer matten Tafel keine Spiegelung der Fenster?", richtig: "Die raue Tafel streut das Licht in alle Richtungen.", falsch: [{ text: "Die Tafel schluckt das ganze Licht der großen Fenster.", grund: "Eine Tafel schluckt nicht alles Licht. Sonst könntest du sie gar nicht sehen." }, { text: "Die Fenster sind zu klein für eine richtige Spiegelung.", grund: "Die Größe der Fenster ist nicht der Grund. Es kommt auf die Oberfläche der Tafel an." }], hint: "Glatt: Reflexion, rau: Streuung." },
  { frage: "Warum nutzt man für Leinwände eine raue weiße Fläche?", richtig: "Die raue Fläche streut das Licht zu allen Plätzen im Raum.", falsch: [{ text: "Raue Flächen erzeugen selbst mehr Licht als glatte Flächen.", grund: "Raue Flächen erzeugen kein Licht. Sie werfen es nur anders zurück." }, { text: "Eine glatte Fläche würde das Bild zu allen Plätzen werfen.", grund: "Eine glatte Fläche wirft das Licht nur in eine Richtung. Nur wenige im Raum sähen das Bild." }], hint: "Das Bild soll von allen Plätzen zu sehen sein.", erkl: "Die raue Fläche streut das Licht, sodass alle im Raum das Bild sehen." },
  { frage: "Eine Mattscheibe aus Glas ist auf einer Seite aufgeraut. Wie verhält sich das Licht dort?", richtig: "Das Licht wird gestreut, darum siehst du nicht klar hindurch.", falsch: [{ text: "Das Licht wird geordnet zurückgeworfen wie bei einem Spiegel.", grund: "Ein geordnetes Zurückwerfen gibt es an glatten Flächen. Diese Seite ist aufgeraut." }, { text: "Das Licht wird von der Scheibe verstärkt und wird heller.", grund: "Eine Scheibe kann Licht nicht verstärken." }], hint: "Raue Fläche, wohin geht das Licht?" },
  { frage: "Warum sieht man in einer Pfütze das Spiegelbild der Wolken, wenn das Wasser still ist, aber nicht, wenn es regnet?", richtig: "Auf Wasser mit Wellen wird das Licht in viele Richtungen gestreut.", falsch: [{ text: "Der Regen verfärbt das Wasser, deshalb fehlt das Spiegelbild der Wolken.", grund: "Mit Farbe hat das nichts zu tun. Es kommt auf die Oberfläche des Wassers an." }, { text: "Bei Regen hört das Wasser auf, von selbst zu leuchten.", grund: "Eine Pfütze leuchtet nie selbst, auch bei Sonne nicht." }], hint: "Wie sieht die Wasseroberfläche still aus, wie bei Regen?" },
  { frage: "Warum kann man die Wand im Klassenzimmer von allen Plätzen aus sehen?", richtig: "Die raue Wand streut das Licht in alle Richtungen.", falsch: [{ text: "Die Wand leuchtet von selbst in alle Richtungen zu dir.", grund: "Die Wand erzeugt kein Licht. Sie wirft es nur zurück." }, { text: "Die Wand ist glatt und wirkt wie ein großer Spiegel.", grund: "Eine Wand ist rau. Sonst würdest du dich in ihr spiegeln." }], hint: "Ist die Wand ein Spiegel?" },
  { frage: "Abends ist es draußen dunkel. Warum siehst du dich dann in der Fensterscheibe?", richtig: "Die glatte Scheibe wirft Zimmerlicht geordnet zu dir zurück.", falsch: [{ text: "Die Scheibe streut das Licht des Zimmers in den ganzen Raum.", grund: "Eine glatte Scheibe streut nicht. Sonst gäbe es kein Spiegelbild." }, { text: "Die Scheibe leuchtet im Dunkeln von selbst und zeigt dich.", grund: "Glas erzeugt kein Licht." }], hint: "Welche Flächen können wie ein Spiegel wirken?" },
];

function reflexionStreuung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const korbS1 = koerbe(rng, ["glatt", "rau"], FLAECHEN_1, 6, FLAECHEN_FEHLER);
    return aufgabe(null, [step("Sortiere: Welche Fläche ist glatt, welche ist rau?", [korbS1, optikbild({ motiv: "streuung", regler: true, start: pick(rng, [0, 0.3]), caption: "Zur Hilfe: Schiebe den Regler und schau, was mit den zurückgeworfenen Strahlen passiert, wenn die Fläche rauer wird." })],
    "Fahre in Gedanken mit dem Finger über die Fläche: Fühlt sie sich glatt oder uneben an?", korbWeg(korbS1, ["Diese Flächen sind glatt:", "Diese Flächen sind rau:"]))], `streuung 1`);
  }
  if (level === 2) {
    const paare = [
      { links: pick(rng, STREU_GLATT), rechts: STREU_RECHTS[0]!, grund: "Siehst du dich in dieser Fläche? Was sagt das darüber, wohin sie das Licht wirft?" },
      { links: pick(rng, STREU_RAU), rechts: STREU_RECHTS[1]!, grund: "Siehst du dich in dieser Fläche? Was sagt das darüber, wohin sie das Licht wirft?" },
      { links: pick(rng, STREU_DURCH), rechts: STREU_RECHTS[2]!, grund: "Kannst du durch diese Fläche hindurchsehen? Was sagt das über das Licht?" },
    ];
    const z = step("Was geschieht mit dem Licht? Ordne jeder Fläche den passenden Satz zu.", [zuordnen(rng, paare)], "Überlege: Wirft die Fläche das Licht zurück, und wenn ja, in eine Richtung oder in viele? Oder lässt sie es durch?", paare.map((p) => `${p.links}: ${p.rechts}`).join("\n"));
    const q = pick(rng, STREU_FRAGEN);
    return aufgabe(null, [z, frageSchritt(rng, q)], `streuung 2 ${paare.map((p) => p.links).join()} ${q.frage}`);
  }
  // Stufe 3: ein Bild deuten (glatt oder rau), danach ein Alltagsfall
  const glatt = rng() < 0.5;
  const richtigeFlaeche = pick(rng, glatt ? STREU_GLATT : STREU_RAU);
  const andere = pick(rng, glatt ? STREU_RAU : STREU_GLATT);
  const andere2 = pick(rng, (glatt ? STREU_RAU : STREU_GLATT).filter((x) => x !== andere));
  const deuten = step("Das Bild zeigt, wie Licht an einer Fläche zurückgeworfen wird. Welche Fläche kann es zeigen?",
    [optikbild({ motiv: "streuung", start: glatt ? 0 : 1, caption: "Fünf Lichtstrahlen treffen auf eine Fläche." }), wahl(rng, richtigeFlaeche, [
      { text: andere, grund: glatt ? "Diese Fläche ist rau und wirft die Strahlen in viele Richtungen zurück. Wohin gehen die Strahlen im Bild?" : "Diese Fläche ist glatt und wirft die Strahlen geordnet zurück. Wohin gehen die Strahlen im Bild?" },
      { text: andere2, grund: glatt ? "Auch diese Fläche ist rau und wirft die Strahlen in viele Richtungen zurück. Wohin gehen die Strahlen im Bild?" : "Auch diese Fläche ist glatt und wirft die Strahlen geordnet zurück. Wohin gehen die Strahlen im Bild?" },
    ])],
    "Wohin laufen die Strahlen nach dem Auftreffen: alle in dieselbe Richtung oder in viele Richtungen?",
    `Im Bild laufen die zurückgeworfenen Strahlen ${glatt ? "alle in dieselbe Richtung. Das passiert an glatten Flächen" : "in viele Richtungen. Das passiert an rauen Flächen"}. Passend ist: ${richtigeFlaeche}.`);
  return aufgabe("Alltagsfälle zu Reflexion und Streuung.", [deuten, ...fragen(rng, ALLTAGSFAELLE, 1)], `streuung 3 ${glatt} ${richtigeFlaeche}`);
}

// ---------------------------------------------------------------------------
// 3.4 optik-reflexionsgesetz

const REFLEX_1: Frage[] = [
  { frage: "Das Lot ist die gestrichelte Hilfslinie am Auftreffpunkt. Wie liegt es zum Spiegel?", richtig: "im rechten Winkel (90°)", falsch: [{ text: "parallel zum Spiegel", grund: "Parallel zum Spiegel läge das Lot auf der Spiegelfläche. Es steht aber senkrecht darauf, wie ein Lot am Bau." }, { text: "im Winkel von 45°", grund: "Ein Lot steht nicht schräg. Es steht gerade, im rechten Winkel zum Spiegel." }], hint: "Denke an ein Lot am Bau: Es hängt ganz gerade nach unten." },
  { frage: "Zwischen welchen beiden Linien liegt der Einfallswinkel?", richtig: "zwischen dem einfallenden Strahl und dem Lot", falsch: [{ text: "zwischen dem einfallenden Strahl und dem Spiegel", grund: "Winkel zum Spiegel gehören nicht zum Reflexionsgesetz. Man misst vom Lot aus." }, { text: "zwischen dem Lot und dem Spiegel", grund: "Das ist immer ein rechter Winkel. Der Einfallswinkel gehört zum Strahl." }], hint: "Der Einfallswinkel wird immer zum Lot gemessen." },
  { frage: "Zwischen welchen beiden Linien liegt der Reflexionswinkel?", richtig: "zwischen dem reflektierten Strahl und dem Lot", falsch: [{ text: "zwischen dem reflektierten Strahl und dem Spiegel", grund: "Man misst vom Lot aus, nicht vom Spiegel." }, { text: "zwischen dem einfallenden und dem reflektierten Strahl", grund: "Das sind beide Winkel zusammen. Der Reflexionswinkel wird nur bis zum Lot gemessen." }], hint: "Auch der Reflexionswinkel wird zum Lot gemessen." },
  { frage: "Wie lautet das Reflexionsgesetz?", richtig: "Der Einfallswinkel ist so groß wie der Reflexionswinkel.", falsch: ["Der Einfallswinkel ist doppelt so groß wie der Reflexionswinkel.", "Der Reflexionswinkel ist immer 90°."], hint: "Beide Winkel sind gleich." },
  { frage: "Ein Lichtstrahl trifft genau senkrecht auf den Spiegel. Wie groß ist der Einfallswinkel?", richtig: "0°", erkl: "Der Strahl liegt auf dem Lot. Der Einfallswinkel ist 0°.", falsch: [{ text: "90°", grund: "90° wäre der Winkel zwischen Strahl und Spiegel. Der Einfallswinkel wird vom Lot aus gemessen." }, { text: "45°", grund: "Der Strahl liegt genau auf dem Lot, also ist zwischen beiden kein Winkel." }], hint: "Der Einfallswinkel wird vom Lot aus gemessen. Wo liegt der Strahl?" },
  { frage: "Ein Lichtstrahl trifft genau senkrecht auf den Spiegel. Wohin läuft der reflektierte Strahl?", richtig: "Denselben Weg zurück.", falsch: [{ text: "Er läuft parallel zum Spiegel weiter.", grund: "Das Licht läuft nicht am Spiegel entlang. Es wird mit demselben Winkel zurückgeworfen, hier 0°." }, { text: "Er geht durch den Spiegel hindurch.", grund: "Ein Spiegel wirft das Licht zurück." }], hint: "Beide Winkel sind gleich groß. Wie groß ist dann der Reflexionswinkel?" },
];

const REFLEX_1_OHNE_GESETZ = REFLEX_1.filter((f) => !f.frage.startsWith("Wie lautet") && !f.frage.includes("genau senkrecht"));

/** Fragen für Stufe 3 (kein Aufgabentext aus Stufe 1) */
const REFLEX_3: Frage[] = [
  { frage: "Du machst den Einfallswinkel größer. Was macht der Reflexionswinkel?", richtig: "Er wird genauso viel größer.", falsch: [{ text: "Er wird kleiner.", grund: "Beide Winkel sind immer gleich groß. Wächst der eine, wächst der andere mit." }, { text: "Er bleibt gleich.", grund: "Der Reflexionswinkel folgt dem Einfallswinkel. Er bleibt nicht stehen." }], hint: "Beide Winkel sind immer gleich groß." },
  { frage: "Einfallswinkel und Reflexionswinkel sind zusammen 80° groß. Wie groß ist der Einfallswinkel?", richtig: "40°", falsch: [{ text: "80°", grund: "80° sind beide Winkel zusammen. Jeder einzelne ist kleiner." }, { text: "20°", grund: "Zweimal 20° sind nur 40°, nicht 80°." }], hint: "Beide Winkel sind gleich groß. Wie teilt sich die Summe auf?" },
  { frage: "Ein Lichtstrahl trifft unter 30° zum Lot auf den Spiegel. Wie groß ist der Winkel zwischen einfallendem und reflektiertem Strahl?", richtig: "60°", falsch: [{ text: "30°", grund: "Das ist nur der Winkel zwischen einem Strahl und dem Lot. Der reflektierte Strahl liegt auf der anderen Seite des Lotes." }, { text: "15°", grund: "Beide Strahlen liegen 30° vom Lot entfernt, auf verschiedenen Seiten. Zusammen ist das mehr als 30°." }], hint: "Beide Strahlen sind 30° vom Lot entfernt, auf verschiedenen Seiten." },
];
REFLEX_3.push(...REFLEX_1.filter((f) => f.frage.includes("genau senkrecht")));

/** drei verschiedene Marken-Winkel (Grad zum Lot), einer davon richtig; Abstand mindestens 15°. Gibt die Winkel gemischt und den Index des richtigen */
function markenWinkel(rng: Rng, richtig: number): { winkel: number[]; ok: number } {
  for (let i = 0; i < 500; i++) {
    const a = [richtig, pick(rng, [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75]), pick(rng, [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75])];
    if (Math.abs(a[1]! - a[0]!) < 15 || Math.abs(a[2]! - a[0]!) < 15 || Math.abs(a[1]! - a[2]!) < 15) continue;
    const winkel = shuffled(rng, a);
    return { winkel, ok: winkel.indexOf(richtig) };
  }
  return { winkel: [richtig - 15, richtig, richtig + 15].sort((x, y) => x - y), ok: 1 };
}

/** typischer Fehlwert beim Ablesen: vom Spiegel statt vom Lot gemessen (90° minus Winkel); Denkanstoß als Frage */
const winkelFehler = (alpha: number) => (90 - alpha === alpha ? {} : { fehler: [{ wert: 90 - alpha, frage: "Wo steht auf der Skala die Zahl 0: am Spiegel oder am Lot?", tag: "vom Spiegel gemessen" }] });

function markenFrage(rng: Rng, o: { alpha: number; seite: "links" | "rechts"; zeige: "ein" | "aus"; messen: boolean }, frage: string, hint: string, erkl: string): Step {
  const m = markenWinkel(rng, o.alpha);
  const warum = () => (o.messen ? "Lies den Winkel dieser Marke zum Lot ab. Ist er so groß wie der Winkel des einfallenden Strahls?" : "Vergleiche den Winkel dieser Marke zum Lot mit dem Winkel des einfallenden Strahls. Sind beide gleich groß?");
  return step(frage, [optikbild({ motiv: "spiegel", alpha: o.alpha, seite: o.seite, zeige: o.zeige, messen: o.messen, zielMarken: m.winkel }),
    { t: "choice", options: m.winkel.map((_, i) => `Marke ${String.fromCharCode(65 + i)}`), answer: [m.ok], mistakes: m.winkel.flatMap((_, i) => (i === m.ok ? [] : [{ option: i, message: warum() }])) }], hint, erkl);
}

function reflexionsgesetz(level: Level, rng: Rng): Gen {
  const seite: "links" | "rechts" = rng() < 0.5 ? "links" : "rechts";
  if (level === 1) {
    const alpha = pick(rng, [20, 25, 30, 35, 40, 45, 50, 55, 60]);
    const variante = rng() < 0.5 ? "gleich" : "zahl";
    const w1 = alpha === 45 ? 55 : 90 - alpha;
    const w2 = 2 * alpha === w1 ? 3 * alpha : 2 * alpha;
    const beobachte = variante === "gleich"
      ? step("Ein Lichtstrahl trifft auf einen Spiegel. Lies am Winkelmesser beide Winkel ab, den des einfallenden und den des reflektierten Strahls. Wie verhalten sie sich?",
        [optikbild({ motiv: "spiegel", alpha, seite, zeige: "beide", messen: true }), wahl(rng, "Beide Winkel sind gleich groß.", [{ text: "Der reflektierte Strahl hat den größeren Winkel.", grund: "Lies beide Winkel genau ab. Welche Zahl steht am einfallenden, welche am reflektierten Strahl?" }, { text: "Der reflektierte Strahl hat den kleineren Winkel.", grund: "Vergleiche die beiden Zahlen an der Skala. Ist die eine wirklich kleiner als die andere?" }])],
        "Lies die Skala an beiden Strahlen ab. Die Zahl 0 liegt beim Lot.", "Einfallswinkel und Reflexionswinkel sind gleich groß. Das ist das Reflexionsgesetz.")
      : step("Ein Lichtstrahl trifft auf einen Spiegel. Lies am Winkelmesser den Winkel des reflektierten Strahls ab. Wie groß ist er?",
        [optikbild({ motiv: "spiegel", alpha, seite, zeige: "beide", messen: true }), wahl(rng, `${alpha}°`, [{ text: `${w1}°`, grund: "Du hast vom Spiegel aus gemessen. Auf der Skala liegt die Zahl 0 beim Lot." }, { text: `${w2}°`, grund: "Lies die Zahl an der Skala beim reflektierten Strahl ab. Rechne nichts dazu." }])],
        "Lies die Skala am reflektierten Strahl ab. Die Zahl 0 liegt beim Lot.", `Der reflektierte Strahl liegt bei ${alpha}° auf der Skala. Einfallswinkel und Reflexionswinkel sind gleich groß.`);
    const a = spiegelAufgabe({ alpha, lot: "zeigen", seite });
    const f = sample(rng, REFLEX_1_OHNE_GESETZ, 1)[0]!;
    return aufgabe("Ein Lichtstrahl trifft auf einen ebenen Spiegel. Das Lot steht senkrecht auf dem Spiegel.", [beobachte, frageSchritt(rng, f, [strahlBild(a, "Lichtstrahl, Lot (gestrichelt) und Spiegel")])], `gesetz 1 ${alpha} ${seite} ${variante} ${f.frage}`);
  }
  if (level === 2) {
    const fall = pick(rng, ["ein", "aus"] as const);
    const alpha = pick(rng, [15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70]);
    if (fall === "ein") {
      const lesen = step("Ein Lichtstrahl trifft auf einen ebenen Spiegel. Lies am Winkelmesser ab: Wie groß ist der Einfallswinkel?",
        [optikbild({ motiv: "spiegel", alpha, seite, zeige: "ein", messen: true }), { t: "text", parts: ["Der Einfallswinkel beträgt ", zahlGap(alpha, { unit: "°", ...winkelFehler(alpha) }), "."] }],
        "Der Einfallswinkel liegt zwischen dem Strahl und dem Lot. Lies dort die Zahl auf der Skala ab.", `Der Strahl liegt bei ${alpha}° auf der Skala.`);
      const wohin = markenFrage(rng, { alpha, seite, zeige: "ein", messen: true }, "Der Strahl wird am Spiegel reflektiert. Zu welcher Marke läuft der reflektierte Strahl?",
        "Der Reflexionswinkel ist so groß wie der Einfallswinkel, den du gerade abgelesen hast. Er liegt auf der anderen Seite des Lotes.", `Der reflektierte Strahl hat ebenfalls ${alpha}° zum Lot, auf der anderen Seite.`);
      return aufgabe("Ein Lichtstrahl trifft auf einen ebenen Spiegel. Das Lot (gestrichelt) steht senkrecht auf dem Spiegel.", [lesen, wohin], `gesetz 2 ein ${alpha} ${seite}`);
    }
    const lesen = step("Ein Lichtstrahl wurde an einem ebenen Spiegel reflektiert. Lies am Winkelmesser den Reflexionswinkel ab. Mit welchem Einfallswinkel kam der Strahl an?",
      [optikbild({ motiv: "spiegel", alpha, seite, zeige: "aus", messen: true }), { t: "text", parts: ["Der Einfallswinkel war ", zahlGap(alpha, { unit: "°", ...winkelFehler(alpha) }), "."] }],
      "Der Reflexionswinkel liegt zwischen dem reflektierten Strahl und dem Lot. Wie hängt er mit dem Einfallswinkel zusammen?", `Der reflektierte Strahl liegt bei ${alpha}° auf der Skala. Einfallswinkel und Reflexionswinkel sind gleich groß.`);
    const woher = markenFrage(rng, { alpha, seite, zeige: "aus", messen: true }, "Woher kam das Licht? Welche Marke zeigt die Lampe, die den Spiegel beleuchtet hat?",
      "Der Einfallswinkel ist so groß wie der Reflexionswinkel. Das Licht kam auf der anderen Seite des Lotes.", `Der einfallende Strahl hat ebenfalls ${alpha}° zum Lot, auf der anderen Seite.`);
    return aufgabe("Ein Lichtstrahl wurde an einem ebenen Spiegel reflektiert. Das Lot (gestrichelt) steht senkrecht auf dem Spiegel.", [lesen, woher], `gesetz 2 aus ${alpha} ${seite}`);
  }
  const wahlfall = rng();
  if (wahlfall < 0.4) {
    const alpha = pick(rng, [25, 30, 35, 40, 45, 50, 55, 60, 65]);
    const phi = pick(rng, [0, 0, 0, 10, -10]);
    const lot: "zeichnen" | "zeigen" = rng() < 0.65 ? "zeichnen" : "zeigen";
    const a = spiegelAufgabe({ alpha, lot, spiegelWinkel: phi, seite });
    a.draw.regel = lot === "zeichnen" ? "Steht das Lot senkrecht auf dem Spiegel? Und auf welcher Seite des Lotes liegt der reflektierte Strahl?" : "Auf welcher Seite des Lotes liegt der reflektierte Strahl? Vergleiche seinen Winkel zum Lot mit dem des einfallenden Strahls.";
    a.draw.tolWinkel = 8;
    a.draw.tolPunkt = 0.8;
    const altDraw = { ...a.draw, regel: "Einfallswinkel gleich Reflexionswinkel, beide werden zum Lot gemessen." };
    const zeichne = step(lot === "zeichnen" ? "Zeichne zuerst das Lot am Auftreffpunkt M, dann den reflektierten Strahl. Tippe jeweils Anfang und Ende an." : "Zeichne den reflektierten Strahl. Tippe den Auftreffpunkt M und ein Ende des Strahls an.", [strahlGapKey(a, altDraw)],
      "Das Lot steht senkrecht auf dem Spiegel. Der reflektierte Strahl bildet mit dem Lot denselben Winkel wie der einfallende, aber auf der anderen Seite.", "Das Lot steht senkrecht auf dem Spiegel. Der reflektierte Strahl beginnt im Auftreffpunkt M und folgt dem Reflexionsgesetz.");
    const f3z = pick(rng, REFLEX_3);
    const nach = frageSchritt(rng, f3z);
    return aufgabe("Ein Lichtstrahl trifft im Punkt $M$ auf einen Spiegel.", [zeichne, nach], `gesetz 3 zeichnen ${alpha} ${phi} ${lot} ${a.szene.punkte![0]!.x} ${f3z.frage}`);
  }
  if (wahlfall < 0.8) {
    const alpha = pick(rng, [25, 30, 35, 40, 45]);
    const v = pick(rng, [-14, -10, -8, 8, 10, 14]);
    const ziel = alpha + 2 * v;
    const drehe = step("Drehe den Spiegel mit dem Regler (oder zieh am Spiegel), bis der Lichtstrahl die Zielscheibe trifft. In welche Richtung hast du den Spiegel gedreht?",
      [optikbild({ motiv: "spiegel", alpha, regler: true, neigung: 0, ziel }), wahl(rng, v > 0 ? "rechtsherum, mit dem Uhrzeigersinn" : "linksherum, gegen den Uhrzeigersinn", [{ text: v > 0 ? "linksherum, gegen den Uhrzeigersinn" : "rechtsherum, mit dem Uhrzeigersinn", grund: "Probiere es mit dem Regler aus: In die andere Richtung wandert der Strahl von der Zielscheibe weg." }, { text: "gar nicht, der Spiegel bleibt waagerecht", grund: "Bei waagerechtem Spiegel trifft der Strahl die Zielscheibe nicht. Der Spiegel muss gedreht werden." }])],
      "Probiere mit dem Regler aus, was der Strahl macht, wenn du den Spiegel drehst.", v > 0 ? "Dreht man den Spiegel rechtsherum, wandert der reflektierte Strahl weiter nach rechts." : "Dreht man den Spiegel linksherum, wandert der reflektierte Strahl weiter nach links.");
    const doppelt = step("Du drehst den Spiegel ein Stück. Was macht der reflektierte Strahl dabei?", [optikbild({ motiv: "spiegel", alpha, regler: true, neigung: 0 }), wahl(rng, "Er dreht sich doppelt so weit wie der Spiegel.", [{ text: "Er dreht sich genauso weit wie der Spiegel.", grund: "Schau beim Drehen genau hin: Der Strahl wandert deutlich weiter als der Spiegel." }, { text: "Er bleibt, wo er ist.", grund: "Der Einfallswinkel ändert sich beim Drehen, deshalb wandert auch der reflektierte Strahl." }])],
      "Drehe den Spiegel nur ein kleines Stück und beobachte den Strahl.", "Der reflektierte Strahl dreht sich doppelt so weit wie der Spiegel.");
    return aufgabe("Ein Lichtstrahl trifft einen drehbaren Spiegel. Das Lot dreht sich mit dem Spiegel mit.", [drehe, doppelt], `gesetz 3 drehen ${alpha} ${v}`);
  }
  const alpha = pick(rng, [20, 25, 30, 35, 40, 45, 50, 55, 60, 65]);
  const wohin = markenFrage(rng, { alpha, seite, zeige: "ein", messen: false }, "Welche Marke zeigt, wohin das Licht nach dem Spiegel läuft? Eine Skala gibt es nicht, du vergleichst die Winkel zum Lot mit den Augen.",
    "Der reflektierte Strahl bildet mit dem Lot denselben Winkel wie der einfallende Strahl, auf der anderen Seite.", "Einfallswinkel und Reflexionswinkel sind gleich groß, auf verschiedenen Seiten des Lotes.");
  const f3 = pick(rng, REFLEX_3);
  return aufgabe("Es gibt keine Skala. Vergleiche die Winkel zum Lot nach Augenmaß.", [wohin, frageSchritt(rng, f3)], `gesetz 3 marken ${alpha} ${seite} ${f3.frage}`);
}

// ---------------------------------------------------------------------------
// 3.4 optik-spiegelbild

const BILD_KARTEN: KorbKarte[] = [
  { text: "Das Spiegelbild ist so groß wie der Gegenstand.", korb: 0 }, { text: "Das Bild liegt scheinbar hinter dem Spiegel.", korb: 0 }, { text: "Links und rechts sind im Spiegelbild vertauscht.", korb: 0 },
  { text: "Das Bild ist so weit hinter dem Spiegel, wie der Gegenstand davor steht.", korb: 0 }, { text: "Ein Spiegelbild kann man nicht auf einem Schirm auffangen.", korb: 0 }, { text: "Wer näher an den Spiegel geht, dessen Bild rückt auch näher.", korb: 0 },
  { text: "Das Spiegelbild ist kleiner als der Gegenstand.", korb: 1 }, { text: "Das Spiegelbild steht auf dem Kopf.", korb: 1 }, { text: "Das Bild liegt direkt auf der Spiegeloberfläche.", korb: 1 },
  { text: "Das Bild liegt doppelt so weit hinter dem Spiegel, wie der Gegenstand davor steht.", korb: 1 }, { text: "Man kann das Spiegelbild mit der Hand anfassen.", korb: 1 }, { text: "Das Spiegelbild entfernt sich, wenn man auf den Spiegel zugeht.", korb: 1 },
];
const BILD_FEHLER: Record<string, string> = {
  "Das Spiegelbild ist so groß wie der Gegenstand.": "Stell dich vor einen Spiegel. Ist dein Bild kleiner oder größer als du?",
  "Das Bild liegt scheinbar hinter dem Spiegel.": "Wohin müsstest du greifen, um dein Spiegelbild zu berühren: vor die Spiegelfläche oder dahinter?",
  "Links und rechts sind im Spiegelbild vertauscht.": "Hebe deine rechte Hand. Welche Hand hebt dein Spiegelbild?",
  "Das Bild ist so weit hinter dem Spiegel, wie der Gegenstand davor steht.": "Wie weit steht der Gegenstand vor dem Spiegel, und wie weit liegt das Bild dahinter?",
  "Ein Spiegelbild kann man nicht auf einem Schirm auffangen.": "Hältst du einen Schirm hinter den Spiegel: Wird dein Bild dort aufgefangen?",
  "Wer näher an den Spiegel geht, dessen Bild rückt auch näher.": "Wohin rückt dein Bild, wenn du auf den Spiegel zugehst?",
  "Das Spiegelbild ist kleiner als der Gegenstand.": "Denke an dein Spiegelbild im Bad. Wirkt es kleiner als du?",
  "Das Spiegelbild steht auf dem Kopf.": "Wenn du dich im Spiegel ansiehst: Wo bleibt dein Kopf?",
  "Das Bild liegt direkt auf der Spiegeloberfläche.": "Wo liegt dein Bild, wenn du näher an den Spiegel gehst und es dir entgegenkommt?",
  "Das Bild liegt doppelt so weit hinter dem Spiegel, wie der Gegenstand davor steht.": "Vergleiche: Wie weit steht der Gegenstand vor dem Spiegel, und wie weit liegt das Bild dahinter? Sind beide Strecken verschieden lang?",
  "Man kann das Spiegelbild mit der Hand anfassen.": "Wenn du in den Spiegel greifst, was berührst du dann?",
  "Das Spiegelbild entfernt sich, wenn man auf den Spiegel zugeht.": "Wohin rückt dein Bild, wenn du auf den Spiegel zugehst?",
};
const BILD_VORHERSAGE: Frage[] = [
  { frage: "Du hältst einen Zettel mit dem Wort „AMPEL“ vor einen Spiegel. Wie sieht das Wort im Spiegel aus?", richtig: "Die Buchstaben sind seitenverkehrt.", falsch: [{ text: "Das Wort steht auf dem Kopf.", grund: "Bleibt dein Kopf im Spiegel oben, oder steht dein Bild auf dem Kopf?" }, { text: "Das Wort sieht aus wie auf dem Zettel.", grund: "Du hebst die rechte Hand. Welche Hand hebt dein Spiegelbild? Kann ein Wort dann unverändert aussehen?" }], hint: "Hebe die rechte Hand vor einem Spiegel. Welche Hand hebt dein Bild?" },
  { frage: "Warum steht auf Krankenwagen vorne das Wort „AMBULANZ“ seitenverkehrt?", richtig: "Autofahrer können es im Rückspiegel richtig lesen.", falsch: [{ text: "Im Spiegel steht die Schrift auf dem Kopf.", grund: "Bleibt dein Kopf im Spiegel oben, oder steht dein Bild auf dem Kopf? Wie liest der Fahrer im Rückspiegel?" }, { text: "Der Spiegel macht die Schrift größer.", grund: "Ein ebener Spiegel zeigt alles in derselben Größe." }], hint: "Wie sieht ein Wort im Spiegel aus? Wie liest es der Fahrer im Rückspiegel?" },
  { frage: "Der Zeiger einer Uhr zeigt auf die 3. Wohin zeigt er im Spiegelbild der Uhr?", richtig: "auf die 9", falsch: [{ text: "auf die 3", grund: "Du hebst die rechte Hand. Welche Hand hebt dein Spiegelbild? Was heißt das für einen Zeiger, der nach rechts zeigt?" }, { text: "auf die 6", grund: "Kippt dein Kopf im Spiegel nach unten? Wo bleibt dann ein Zeiger, der nach rechts zeigt?" }], hint: "Hebe die rechte Hand vor einem Spiegel. Welche Hand hebt dein Bild?" },
  { frage: "Der Zeiger einer Uhr zeigt auf die 9. Wohin zeigt er im Spiegelbild der Uhr?", richtig: "auf die 3", falsch: [{ text: "auf die 9", grund: "Du hebst die linke Hand. Welche Hand hebt dein Spiegelbild? Was heißt das für einen Zeiger, der nach links zeigt?" }, { text: "auf die 6", grund: "Kippt dein Kopf im Spiegel nach unten? Wo bleibt dann ein Zeiger, der nach links zeigt?" }], hint: "Der Zeiger zeigt nach links. Welche Hand hebt dein Spiegelbild, wenn du die linke hebst?" },
  { frage: "Wohin schaut dein Spiegelbild, wenn du auf den Spiegel zuschaust?", richtig: "zu dir", falsch: [{ text: "weg von dir", grund: "Das Bild steht dir gegenüber und schaut in deine Richtung." }, { text: "nach oben", grund: "Oben und unten bleiben im Spiegel gleich. Das Bild schaut dich an." }], hint: "Das Bild steht dir gegenüber." },
  { frage: "Du gehst einen Meter auf einen Spiegel zu. Wie ändert sich der Abstand zwischen dir und deinem Spiegelbild?", richtig: "Er wird zwei Meter kleiner.", falsch: [{ text: "Er wird einen Meter kleiner.", grund: "Wie weit bewegst du dich, und wie weit bewegt sich dein Bild?" }, { text: "Er bleibt gleich.", grund: "Wie weit bewegst du dich, und wie weit bewegt sich dein Bild? Was folgt für den Abstand zwischen euch?" }], hint: "Dein Bild bewegt sich auch. Wie weit und in welche Richtung?", erkl: "Du kommst dem Spiegel einen Meter näher, dein Bild auch. Der Abstand zwischen euch wird zwei Meter kleiner." },
  { frage: "Du stehst zwei Meter vor einem Spiegel. Wie weit bist du von deinem Spiegelbild entfernt?", richtig: "vier Meter", falsch: [{ text: "zwei Meter", grund: "Wie weit liegt dein Bild hinter dem Spiegel? Welche Strecken gehören zum Abstand zwischen dir und deinem Bild?" }, { text: "ein Meter", grund: "Auf welcher Seite des Spiegels liegt dein Bild? Kann es dann näher sein als der Spiegel?" }], hint: "Wie weit liegt das Bild hinter dem Spiegel? Wie weit stehst du davor?", erkl: "Du stehst zwei Meter vor dem Spiegel, dein Bild liegt zwei Meter dahinter. Zusammen sind das vier Meter." },
];

/** Szene mit senkrechtem Spiegel bei x = 8, Pfeil G davor (Abstand d) und, wenn bild, dem gestrichelten Bild B dahinter */
function bildSzene(d: number, yb: number, h: number, bild: boolean): StrahlSzene {
  return {
    breite: 16, hoehe: 10, snap: 0.5,
    linien: [{ von: [8, 0.8], bis: [8, 9.2], art: "spiegel", name: "Spiegel" }],
    pfeile: [{ x: 8 - d, y0: yb, h, name: "G" }, ...(bild ? [{ x: 8 + d, y0: yb, h, name: "B", gestrichelt: true, farbe: 2 as const }] : [])],
    anker: [[8 + d, yb + h]],
  };
}
const tippeBild = (d: number, yb: number, h: number, hinweis: string): Content => ({
  t: "strahlengang", szene: bildSzene(d, yb, h, false),
  draw: { gap: "strahlengang", ziele: [], punkte: [{ name: "Spitze des Bildes", x: 8 + d, y: yb + h }], tolPunkt: 0.7, punktHinweis: hinweis, loesung: { pfeile: [{ x: 8 + d, y0: yb, h, name: "B", gestrichelt: true, farbe: 2 }] } },
});
const abstandFrage = (d: number): Frage => ({
  frage: `Der Pfeil G steht ${d} Kästchen vor dem Spiegel. Wie viele Kästchen ist sein Spiegelbild von G entfernt?`,
  richtig: `${2 * d} Kästchen`,
  falsch: [{ text: `${d} Kästchen`, grund: "Wie weit liegt das Bild hinter dem Spiegel? Reicht dein Wert schon bis zum Bild?" }, { text: `${3 * d} Kästchen`, grund: "Wie weit steht G vor dem Spiegel, und wie weit liegt das Bild dahinter? Welche Strecken ergeben den Abstand zwischen G und dem Bild?" }],
  hint: "Wie weit ist es vom Pfeil bis zum Spiegel? Wie weit liegt das Bild hinter dem Spiegel?",
  erkl: `Der Pfeil steht ${d} Kästchen vor dem Spiegel, das Bild ${d} Kästchen dahinter. Zusammen sind das ${2 * d} Kästchen.`,
});

function spiegelbild(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Sortiere: Welche Aussagen über Spiegelbilder stimmen?", [koerbe(rng, ["stimmt", "stimmt nicht"], BILD_KARTEN, 6, BILD_FEHLER)],
      "Wie sieht dein Spiegelbild im Bad aus? Denke an Größe, Seite und Ort.", "Das Bild im ebenen Spiegel ist gleich groß, seitenverkehrt und liegt so weit hinter dem Spiegel, wie der Gegenstand davor steht.")], "spiegelbild 1");
  }
  if (level === 2) {
    const art = pick(rng, ["pfeil", "pfeil", "kerze"] as const);
    let tipp: Content, ctx: string;
    if (art === "pfeil") {
      const d = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 5]), yb = pick(rng, [2, 3, 4, 5]), h = pick(rng, [2, 3, 4]);
      tipp = tippeBild(d, yb, h, "Wie viele Kästchen steht der Pfeil vor dem Spiegel? Wo muss die Spitze des Bildes liegen: auf welcher Seite, wie weit vom Spiegel entfernt, wie hoch?");
      ctx = `pfeil ${d} ${yb} ${h}`;
    } else {
      const d = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4]), q = pick(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12]);
      const K: Punkt2 = [q, 5 + d], Kb: Punkt2 = [q, 5 - d];
      tipp = { t: "strahlengang", szene: { breite: 16, hoehe: 10, snap: 0.5, linien: [{ von: [1.5, 5], bis: [14.5, 5], art: "spiegel", name: "Spiegel" }], punkte: [{ x: K[0], y: K[1], name: "K", art: "lampe" }], anker: [Kb] },
        draw: { gap: "strahlengang", ziele: [], punkte: [{ name: "K′", x: Kb[0], y: Kb[1] }], tolPunkt: 0.7, punktHinweis: "Wie viele Kästchen steht die Kerzenflamme über dem Spiegel? Wo muss ihr Bild liegen: auf welcher Seite, wie weit entfernt, an welcher Stelle entlang des Spiegels?" } };
      ctx = `kerze ${d} ${q}`;
    }
    const setze = step(art === "pfeil" ? "Der Pfeil G steht vor einem senkrechten Spiegel. Tippe die Spitze seines Spiegelbildes an." : "Die Kerzenflamme K steht über einem Spiegel, der auf dem Tisch liegt. Tippe an, wo ihr Spiegelbild liegt.", [tipp],
      "Zähle die Kästchen bis zum Spiegel und dann noch einmal so viele dahinter.", "Das Bild liegt so weit hinter dem Spiegel, wie der Gegenstand davor steht.");
    const d2 = pick(rng, [2, 3, 4, 5]);
    const nach = frageSchritt(rng, abstandFrage(d2), [{ t: "strahlengang", szene: bildSzene(d2, 3, 2, false) }]);
    return aufgabe("Ein Gegenstand steht vor einem ebenen Spiegel.", [setze, nach], `spiegelbild 2 ${ctx} ${nach.instruction} ${d2}`);
  }
  if (rng() < 0.5) {
    const d = pick(rng, [4, 5, 6]), yb = pick(rng, [2, 3, 4]), h = 2;
    const neu = d - 2;
    const bewege = step("Der Pfeil G rückt zwei Kästchen näher an den Spiegel. Tippe die Spitze seines Spiegelbildes an, wenn er dort steht.",
      [{ t: "strahlengang", szene: bildSzene(d, yb, h, false),
        draw: { gap: "strahlengang", ziele: [], punkte: [{ name: "Spitze des Bildes", x: 8 + neu, y: yb + h }], tolPunkt: 0.7, punktHinweis: "Wie viele Kästchen steht der Pfeil danach vom Spiegel entfernt? Wo muss die Spitze des Bildes liegen: wie weit vom Spiegel entfernt und wie hoch?", loesung: { pfeile: [{ x: 8 + neu, y0: yb, h, name: "B", gestrichelt: true, farbe: 2 }, { x: 8 - neu, y0: yb, h, name: "G neu", farbe: 3 }] } } }],
      "Zähle: Wie weit steht der Pfeil danach vom Spiegel? Wie weit liegt dann das Bild hinter dem Spiegel?", "Das Bild kommt dem Spiegel genauso nahe wie der Gegenstand. Beide rücken aufeinander zu.");
    return aufgabe("Ein Pfeil steht vor einem ebenen Spiegel und bewegt sich.", [bewege, ...fragen(rng, BILD_VORHERSAGE, 1)], `spiegelbild 3 bewegen ${d} ${yb}`);
  }
  return aufgabe("Was siehst du im Spiegel?", fragen(rng, BILD_VORHERSAGE, 2), "spiegelbild 3");
}

// ---------------------------------------------------------------------------
// 3.5 Brechung

const BRECHUNG_JA = 0, BRECHUNG_NEIN = 1;
const BRECHUNG_KARTEN: KorbKarte[] = [
  { text: "Ein Löffel im Wasserglas sieht geknickt aus.", korb: BRECHUNG_JA }, { text: "Eine Münze am Boden einer Schüssel scheint höher zu liegen, wenn Wasser darin steht.", korb: BRECHUNG_JA },
  { text: "Der Boden im Schwimmbad wirkt flacher, als er ist.", korb: BRECHUNG_JA }, { text: "Ein Fisch im Aquarium scheint näher am Glas zu sein, als er ist.", korb: BRECHUNG_JA }, { text: "Eine Lupe zeigt Dinge vergrößert.", korb: BRECHUNG_JA }, { text: "Ein Wassertropfen auf einem Blatt wirkt wie eine kleine Lupe.", korb: BRECHUNG_JA },
  { text: "Du siehst dich im Spiegel.", korb: BRECHUNG_NEIN }, { text: "Ein Schatten fällt auf die Wand.", korb: BRECHUNG_NEIN }, { text: "Der Mond leuchtet, weil ihn die Sonne anstrahlt.", korb: BRECHUNG_NEIN },
  { text: "Eine Taschenlampe leuchtet geradeaus durch die Luft.", korb: BRECHUNG_NEIN }, { text: "Ein Blatt Papier streut das Licht.", korb: BRECHUNG_NEIN }, { text: "Ein Rückstrahler wirft Licht zurück.", korb: BRECHUNG_NEIN },
];
const BRECHUNG_FEHLER: Record<string, string> = {
  "Du siehst dich im Spiegel.": "Beim Spiegel wird das Licht zurückgeworfen (Reflexion). Es geht nicht in einen anderen Stoff hinein.",
  "Ein Rückstrahler wirft Licht zurück.": "Das ist Reflexion: Das Licht wird zurückgeworfen und geht nicht in einen anderen Stoff hinein.",
  "Ein Löffel im Wasserglas sieht geknickt aus.": "Das Licht geht vom Wasser in die Luft und ändert dabei die Richtung. Das ist Brechung.",
  "Ein Fisch im Aquarium scheint näher am Glas zu sein, als er ist.": "Das Licht des Fisches geht vom Wasser durch das Glas in die Luft und ändert dabei die Richtung. Das ist Brechung.",
  "Eine Lupe zeigt Dinge vergrößert.": "In der Lupe wird das Licht beim Eintritt und Austritt aus dem Glas gebrochen.",
  "Ein Wassertropfen auf einem Blatt wirkt wie eine kleine Lupe.": "Das Licht geht aus der Luft in den Wassertropfen und wieder heraus und ändert dabei die Richtung. Das ist Brechung.",
  "Eine Münze am Boden einer Schüssel scheint höher zu liegen, wenn Wasser darin steht.": "Das Licht der Münze geht vom Wasser in die Luft und ändert dabei die Richtung. Das ist Brechung.",
};
const STOFF_N: Record<string, number> = { Luft: 1, Glas: 1.5, Wasser: 1.33, Plexiglas: 1.49 };
const BRECHUNG_BESCHREIBEN = [
  { von: "Luft", nach: "Glas", richtig: "zum Lot hin", falsch: "vom Lot weg" },
  { von: "Luft", nach: "Wasser", richtig: "zum Lot hin", falsch: "vom Lot weg" },
  { von: "Luft", nach: "Plexiglas", richtig: "zum Lot hin", falsch: "vom Lot weg" },
  { von: "Glas", nach: "Luft", richtig: "vom Lot weg", falsch: "zum Lot hin" },
  { von: "Wasser", nach: "Luft", richtig: "vom Lot weg", falsch: "zum Lot hin" },
  { von: "Plexiglas", nach: "Luft", richtig: "vom Lot weg", falsch: "zum Lot hin" },
];
const BRECHUNG_ORT: Frage[] = [
  { frage: "Wo ändert Licht beim Brechen seine Richtung?", richtig: "an der Grenze zwischen zwei durchsichtigen Stoffen", falsch: [{ text: "mitten im Glas, wo das Licht entlangläuft", grund: "Im Glas läuft das Licht geradeaus. Es ändert seine Richtung erst an der Grenze zum nächsten Stoff." }, { text: "nur an Spiegeln, die das Licht zurückwerfen", grund: "An Spiegeln wird das Licht zurückgeworfen. Das ist keine Brechung." }], hint: "Zum Beispiel an der Wasseroberfläche." },
  { frage: "Was passiert, wenn ein Lichtstrahl genau senkrecht auf eine Glasscheibe trifft?", richtig: "Er geht ohne Knick weiter.", falsch: [{ text: "Er wird stark gebrochen.", grund: "Wie liegt der Strahl zum Lot, wenn er senkrecht auftrifft? Gibt es dann einen Winkel, der sich ändern kann?" }, { text: "Er wird zum Lot hin gebrochen.", grund: "Wo liegt ein senkrechter Strahl zum Lot? Wie viel näher kann er noch heranrücken?" }], hint: "Senkrecht bedeutet: Der Strahl liegt auf dem Lot." },
  { frage: "Wie heißt die Richtungsänderung des Lichts beim Übergang in einen anderen durchsichtigen Stoff?", richtig: "Brechung", falsch: [{ text: "Reflexion", grund: "Bei der Reflexion wird das Licht zurückgeworfen. Es geht nicht in den anderen Stoff hinein." }, { text: "Streuung", grund: "Bei der Streuung wird das Licht an einer rauen Fläche in viele Richtungen geworfen." }], hint: "Der Strahl geht in den anderen Stoff hinein und knickt ab." },
  { frage: "Was ändert sich, wenn Licht schräg in einen anderen durchsichtigen Stoff übergeht?", richtig: "die Richtung des Lichts", falsch: [{ text: "die Farbe des Lichts", grund: "Die Farbe bleibt gleich. Nur die Richtung ändert sich." }, { text: "die Helligkeit des Lichts", grund: "Gebrochen wird die Richtung. Mit der Helligkeit hat das nichts zu tun." }], hint: "Der Lichtweg bekommt einen Knick." },
];
const BRECHUNG_ALLTAG: Frage[] = [
  { frage: "Ein Schwimmbecken sieht von oben flacher aus, als es ist. Warum?", richtig: "Das Licht vom Boden wird an der Wasseroberfläche gebrochen.", falsch: [{ text: "Das Wasser drückt den Boden des Beckens nach oben.", grund: "Der Boden bleibt, wo er ist. Nur das Licht ändert seine Richtung." }, { text: "Das Licht wird am Wasser wie an einem Spiegel zurückgeworfen.", grund: "Bei einer Spiegelung sähest du nur dich selbst. Du siehst aber den Boden, das Licht geht also durch das Wasser." }], hint: "Das Licht geht vom Wasser in die Luft." },
  { frage: "Ein Löffel im Wasserglas sieht geknickt aus. Was ist der Grund?", richtig: "Das Licht wird an der Wasseroberfläche gebrochen.", falsch: [{ text: "Der Löffel ist unter Wasser wirklich verbogen.", grund: "Zieh den Löffel heraus: Er ist gerade. Nur das Licht ändert seinen Weg." }, { text: "Das Wasser spiegelt den Löffel an der Oberfläche.", grund: "Bei einer Spiegelung entstünde ein Spiegelbild, aber kein Knick am Löffel." }], hint: "Der Löffel selbst ist unverändert." },
  { frage: "Ein Angler will einen Fisch mit dem Speer treffen. Wo muss er hinzielen, wenn der Fisch dort zu sein scheint?", richtig: "etwas tiefer als dort, wo der Fisch zu sehen ist", falsch: [{ text: "genau dorthin, wo er ihn sieht", grund: "Dort sieht er nur das Bild. Der Fisch ist in Wirklichkeit tiefer." }, { text: "etwas höher als dort, wo der Fisch zu sehen ist", grund: "Der Fisch erscheint höher, als er ist. Höher zu zielen würde ihn verfehlen." }], hint: "Das Licht wird gebrochen, der Fisch ist scheinbar höher." },
  { frage: "Ein Strohhalm im Glas sieht an der Wasseroberfläche geknickt aus. Was sagt das über das Licht?", richtig: "Es ändert an der Grenze zwischen Wasser und Luft seine Richtung.", falsch: [{ text: "Das Wasser verbiegt den Strohhalm an der Oberfläche.", grund: "Zieh den Halm heraus: Er ist gerade. Nur das Licht ändert seinen Weg." }, { text: "Das Wasser wirft das Licht des Halms wie ein Spiegel zurück.", grund: "Du siehst den Halm unter Wasser, sein Licht geht also durch das Wasser hindurch zu dir." }], hint: "Dort ändert sich der Stoff." },
  { frage: "Eine Münze liegt am Boden einer leeren Tasse und du siehst sie nicht. Du füllst Wasser ein, nun siehst du sie. Warum?", richtig: "Das Licht der Münze wird an der Wasseroberfläche gebrochen.", falsch: [{ text: "Das Wasser hebt die Münze ein Stück nach oben.", grund: "Die Münze bleibt liegen. Nur das Licht ändert seinen Weg." }, { text: "Das Wasser lässt die Münze selbst hell leuchten.", grund: "Wasser leuchtet nicht. Die Münze wirft nur Licht zurück, und dieses Licht wird gebrochen." }], hint: "Das Licht der Münze geht vom Wasser in die Luft." },
];

function brechungErkennen(level: Level, rng: Rng): Gen {
  if (level === 1) return aufgabe(null, [step("Sortiere: Wobei wird Licht gebrochen, wobei nicht?", [koerbe(rng, ["Licht wird gebrochen", "keine Brechung"], BRECHUNG_KARTEN, 6, BRECHUNG_FEHLER)],
    "Brechung gibt es dort, wo Licht in einen anderen durchsichtigen Stoff übergeht, zum Beispiel von Luft in Wasser.", "Gebrochen wird das Licht beim Übergang zwischen Luft, Wasser und Glas. Spiegelung, Schatten und Streuung sind keine Brechung.")], "brechung 1");
  if (level === 2) {
    const b = pick(rng, BRECHUNG_BESCHREIBEN);
    const winkel = pick(rng, [25, 30, 35]);
    const bild = strahlBild(brechungKind({ n1: STOFF_N[b.von]!, n2: STOFF_N[b.nach]!, alpha: winkel, name1: b.von, name2: b.nach }), "Der Lichtstrahl kommt bei P an. Das Lot ist gestrichelt.");
    const satz = step("Ergänze den Satz.", [bild, { t: "text", parts: [`Licht geht von ${b.von} in ${b.nach} über. Es wird `, selectGap(rng, b.richtig, [{ text: b.falsch, grund: "Läuft der Strahl in den Stoff hinein oder kommt er aus ihm heraus? Vergleiche den Winkel zum Lot vorher und nachher." }, { text: "gar nicht", grund: "Liegt der Strahl im Bild auf dem Lot? Was geschieht mit einem schrägen Strahl an der Grenze der Stoffe?" }]), " gebrochen."] }],
      "Denke an das Lot. Läuft das Licht aus der Luft in einen Stoff hinein, oder kommt es aus dem Stoff heraus?", `Von ${b.von} nach ${b.nach} wird das Licht ${b.richtig} gebrochen.`);
    return aufgabe(null, [satz, ...fragen(rng, BRECHUNG_ORT, 1)], `brechung 2 ${b.von} ${b.nach} ${winkel}`);
  }
  const halm = step("Ein Strohhalm steht im Wasserglas und sieht geknickt aus. Wo wird das Licht gebrochen?", [wahl(rng, "an der Wasseroberfläche", [{ text: "mitten im Wasser, wo das Licht entlangläuft", grund: "Im Wasser läuft das Licht geradeaus. Es ändert seine Richtung erst an der Grenze zur Luft." }, { text: "am Rand des Glases, wo das Wasser anliegt", grund: "Die Glaswand spielt hier kaum eine Rolle. Der Knick liegt an der Wasseroberfläche." }])],
    "Der Knick liegt genau dort, wo Wasser und Luft aneinandergrenzen.", "Das Licht ändert seine Richtung an der Grenze zwischen Wasser und Luft. Dort sieht der Strohhalm geknickt aus.");
  if (rng() < 0.5) return aufgabe(null, fragen(rng, BRECHUNG_ALLTAG, 2), "brechung 3 fragen");
  return aufgabe(null, [halm, ...fragen(rng, BRECHUNG_ALLTAG, 1)], "brechung 3 halm");
}

// ---------------------------------------------------------------------------
// 3.5 optik-brechung-richtung

const STOFFE: { name: string; n: number }[] = [{ name: "Glas", n: 1.5 }, { name: "Wasser", n: 1.33 }, { name: "Plexiglas", n: 1.49 }, { name: "Eis", n: 1.31 }, { name: "Speiseöl", n: 1.47 }];
const BRECH_MESSAGES: Record<string, string> = {
  "ungebrochen": "Dein Strahl geht geradeaus weiter. An der Grenzfläche ändert das Licht seine Richtung: Es wird gebrochen.",
  "reflektiert": "Dein Strahl bleibt oben. So sähe eine Spiegelung aus. Hier geht das Licht in den zweiten Stoff weiter und wird dabei gebrochen.",
  "vom Lot weg": "Wird der Winkel zum Lot im neuen Stoff kleiner oder größer als vorher?",
  "zum Lot hin": "Wird der Winkel zum Lot im neuen Stoff kleiner oder größer als vorher?",
};
const BRECH_MESSAGES_ALT: Record<string, string> = {
  "vom Lot weg": "Dein Strahl wird vom Lot weg gebrochen. Beim Übergang von Luft in Glas oder Wasser wird er zum Lot hin gebrochen.",
  "zum Lot hin": "Dein Strahl wird zum Lot hin gebrochen. Beim Übergang aus Glas oder Wasser in Luft wird er vom Lot weg gebrochen.",
};
function brechungKind(o: { n1: number; n2: number; alpha: number; name1: string; name2: string }): StrahlAufgabe & { alt: StrahlAufgabe["draw"] } {
  const a = brechungAufgabe(o);
  delete a.szene.texte;
  a.draw.tolWinkel = 10;
  a.draw.tolPunkt = 0.9;
  const alt = structuredClone(a.draw);
  alt.regel = o.n2 > o.n1 ? "Geht Licht von Luft in Glas oder Wasser, wird es zum Lot hin gebrochen." : "Geht Licht aus Glas oder Wasser in Luft, wird es vom Lot weg gebrochen.";
  alt.fehler = (a.draw.fehler ?? []).map((f) => ({ ...f, message: (f.tag && (BRECH_MESSAGES_ALT[f.tag] ?? (f.tag === "ungebrochen" || f.tag === "reflektiert" ? BRECH_MESSAGES[f.tag] : undefined))) || f.message }));
  a.draw.regel = "Liegt der Strahl im neuen Stoff näher am Lot oder weiter weg als vorher?";
  a.draw.fehler = (a.draw.fehler ?? []).map((f) => ({ ...f, message: (f.tag && BRECH_MESSAGES[f.tag]) || f.message }));
  return { szene: a.szene, draw: a.draw, alt };
}

const RICHTUNG_FRAGEN: Frage[] = [
  { frage: "Wozu zeichnet man bei der Brechung das Lot ein?", richtig: "Von ihm aus misst man die Winkel.", falsch: [{ text: "Es zeigt, wo das Licht herkommt.", grund: "Das zeigt die Lampe. Das Lot steht immer senkrecht auf der Grenzfläche." }, { text: "Es zeigt den gebrochenen Strahl.", grund: "Den gebrochenen Strahl zeichnest du selbst. Das Lot ist nur eine Hilfslinie." }], hint: "Das Lot steht senkrecht auf der Grenzfläche." },
  { frage: "Wo knickt ein Lichtstrahl ab, der schräg aus der Luft in einen durchsichtigen Stoff läuft?", richtig: "an der Oberfläche des Stoffes", falsch: [{ text: "mitten im Stoff", grund: "Im Stoff läuft das Licht geradeaus. Der Knick liegt dort, wo sich der Stoff ändert." }, { text: "schon in der Luft, kurz vor dem Stoff", grund: "In der Luft läuft das Licht geradeaus, bis es auf den Stoff trifft." }], hint: "Wo ändert sich der Stoff?" },
  { frage: "Der einfallende Strahl liegt genau auf dem Lot. Wie läuft er im neuen Stoff weiter?", richtig: "ohne Knick, auf dem Lot", falsch: [{ text: "Er knickt zum Lot hin ab.", grund: "Wo liegt ein senkrechter Strahl zum Lot? Wie viel näher kann er noch heranrücken?" }, { text: "Er knickt vom Lot weg ab.", grund: "Er liegt auf dem Lot, es gibt keinen Winkel, der wachsen könnte." }], hint: "Wo liegt der Strahl, wenn er auf dem Lot einfällt?" },
];

/** Platte: Luft, Stoff (Dicke), Luft; Strahl trifft bei P1 = (x, 7) auf */
function plattenAufgabe(o: { alpha: number; dicke: number; x: number; stoff: string; n: number }): StrahlAufgabe & { alt: StrahlAufgabe["draw"] } {
  const breite = 14, hoehe = 10, yO = 7, yU = yO - o.dicke;
  const a = (o.alpha * Math.PI) / 180;
  const P1: Punkt2 = [o.x, yO];
  const S = rp([o.x - 3.5 * Math.sin(a), yO + 3.5 * Math.cos(a)]);
  const beta = brechungswinkel(1, o.n, o.alpha)!;
  const b = (beta * Math.PI) / 180;
  const P2 = rp([o.x + o.dicke * Math.tan(b), yU]);
  const d: Punkt2 = [Math.sin(a), -Math.cos(a)];
  const E = rp(bisRand(P2, d, breite, hoehe, 1));
  const w = (v: Punkt2) => richtung(v[0], v[1]);
  const innen: Punkt2 = [P2[0] - P1[0], P2[1] - P1[1]];
  const szene: StrahlSzene = {
    breite, hoehe, snap: 0.5,
    medien: [{ x0: 0, y0: yU, x1: breite, y1: yO, name: o.stoff, farbe: 1 }, { x0: 0, y0: yO, x1: breite, y1: hoehe, name: "Luft" }, { x0: 0, y0: 0, x1: breite, y1: yU, name: "Luft" }],
    linien: [{ von: [0, yO], bis: [breite, yO], art: "grenze" }, { von: [0, yU], bis: [breite, yU], art: "grenze" }, { von: [o.x, yU + 0.4], bis: [o.x, yO + 2.8], art: "lot" }],
    strahlen: [{ pfad: [S, P1] }],
    punkte: [{ x: S[0], y: S[1], name: "S", art: "lampe" }, { x: P1[0], y: P1[1], name: "P", art: "punkt" }],
    anker: [P1],
  };
  const draw: StrahlAufgabe["draw"] = {
      gap: "strahlengang", tolWinkel: 10, tolPunkt: 0.9,
      ziele: [{ name: "Strahl durch die Platte", pfad: [P1, P2, E] }],
      fehler: [
        { winkel: faecher(w(innen), 12), message: "Dein Strahl läuft nach der Platte in derselben Richtung weiter wie in der Platte. Geht das Licht an der Unterseite nicht auch in einen anderen Stoff über?", tag: "Austritt nicht gebrochen" },
      ],
      regel: "Wird der Strahl am Eintritt und am Austritt gleich gebrochen? Vergleiche beide Übergänge.",
      loesung: { strahlen: [{ pfad: [P1, P2, E], farbe: 2 }] },
  };
  const alt = {
    ...draw,
    regel: "Beim Eintritt in die Platte wird das Licht zum Lot hin gebrochen, beim Austritt vom Lot weg. Der Strahl, der die Platte verlässt, ist parallel zum einfallenden Strahl.",
    fehler: [{ winkel: faecher(w(innen), 12), message: "Dein Strahl läuft nach der Platte in derselben Richtung weiter wie in der Platte. Beim Austritt wird das Licht wieder gebrochen, diesmal vom Lot weg.", tag: "Austritt nicht gebrochen" }],
  };
  return { szene, draw, alt };
}

function brechungRichtung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const st = pick(rng, STOFFE), alpha = pick(rng, [47, 50, 53, 56, 59, 62, 65]);
    const a = brechungKind({ n1: 1, n2: st.n, alpha, name1: "Luft", name2: st.name });
    const zeichne = step(`Ein Lichtstrahl geht von Luft in ${st.name} über. Zeichne den weiteren Weg des Strahls ab dem Punkt P. Tippe P und ein Ende des Strahls an.`, [strahlGapKey(a, a.alt)],
      "Das Lot (gestrichelt) hilft dir. Entscheide: Knickt der Strahl im neuen Stoff zum Lot hin oder vom Lot weg ab?", "Der Strahl wird zum Lot hin gebrochen: Er knickt zum Lot hin ab.");
    const f2 = pick(rng, RICHTUNG_FRAGEN);
    return aufgabe(null, [zeichne, frageSchritt(rng, f2)], `richtung 1 ${st.name} ${alpha} ${f2.frage}`);
  }
  if (level === 2) {
    const st = pick(rng, STOFFE), alpha = pick(rng, [22, 25, 28, 31, 34, 37]);
    const a = brechungKind({ n1: st.n, n2: 1, alpha, name1: st.name, name2: "Luft" });
    const zeichne = step(`Ein Lichtstrahl geht von ${st.name} in Luft über. Zeichne den weiteren Weg des Strahls ab dem Punkt P. Tippe P und ein Ende des Strahls an.`, [strahlGapKey(a, a.alt)],
      "Das Lot (gestrichelt) hilft dir. Entscheide: Knickt der Strahl in der Luft zum Lot hin oder vom Lot weg ab?", "Der Strahl wird vom Lot weg gebrochen: Er knickt vom Lot weg ab.");
    const f2 = pick(rng, RICHTUNG_FRAGEN);
    return aufgabe(null, [zeichne, frageSchritt(rng, f2)], `richtung 2 ${st.name} ${alpha} ${f2.frage}`);
  }
  const st = pick(rng, [STOFFE[0]!, STOFFE[2]!, STOFFE[3]!]), alpha = pick(rng, [45, 50, 55, 60]), dicke = pick(rng, [3, 4]), x = pick(rng, [5.5, 6, 6.5]);
  const a = plattenAufgabe({ alpha, dicke, x, stoff: st.name, n: st.n });
  const zeichne = step(`Ein Lichtstrahl geht durch eine Platte aus ${st.name}. Zeichne den Weg des Lichts: Tippe den Eintrittspunkt P, den Austrittspunkt an der Unterseite und ein Ende des Strahls hinter der Platte an.`, [strahlGapKey(a, a.alt)],
    "Der Strahl wird zweimal gebrochen. Überlege bei jedem Übergang: zum Lot hin oder vom Lot weg?", "Am Eintritt wird der Strahl zum Lot hin gebrochen, am Austritt vom Lot weg. In der Platte läuft der Strahl steiler. Nach der Platte läuft er parallel zum einfallenden Strahl, aber seitlich versetzt.");
  const nachher = step("Wie liegt der Strahl nach der Platte zum Strahl vor der Platte?", [wahl(rng, "parallel, aber seitlich versetzt", [{ text: "genau in der gleichen Linie wie vorher", grund: "Der Strahl wird in der Platte zweimal gebrochen und dabei seitlich versetzt." }, { text: "in einem anderen Winkel als vorher", grund: "Eintritt und Austritt heben sich im Winkel auf. Der Strahl ist danach parallel zum ursprünglichen." }])], "Zwei Brechungen in entgegengesetzte Richtungen.", "Hinter der Platte läuft der Strahl parallel zum ursprünglichen Strahl, aber ein Stück zur Seite versetzt.");
  return aufgabe("Licht fällt schräg auf eine Platte aus durchsichtigem Material.", [zeichne, nachher], `richtung 3 ${st.name} ${alpha} ${dicke} ${x}`);
}

// ---------------------------------------------------------------------------
// 3.6 optik-loch-bild

const LOCH_FRAGEN: Frage[] = [
  { frage: "Wie steht das Bild auf dem Schirm der Lochkamera?", richtig: "auf dem Kopf und seitenverkehrt", falsch: [{ text: "aufrecht und seitenrichtig", grund: "Die Strahlen kreuzen sich im Loch. Oben wird deshalb unten und links wird rechts." }, "nur seitenverkehrt, aber aufrecht"], hint: "Die Strahlen kreuzen sich im Loch." },
  { frage: "Warum steht das Bild der Lochkamera auf dem Kopf?", richtig: "Von oben kommende Strahlen gehen durchs Loch nach unten, und umgekehrt.", falsch: [{ text: "Der Schirm ist verkehrt herum aufgestellt, deshalb steht das Bild so.", grund: "Der Schirm ist ein normaler Schirm. Der Grund liegt im Weg der Lichtstrahlen." }, { text: "Das Loch dreht das Bild wie ein Rad um, wenn das Licht hindurchgeht.", grund: "Das Loch dreht nichts. Die Strahlen laufen geradeaus und kreuzen sich nur im Loch." }], hint: "Licht läuft geradlinig, auch durch das Loch." },
  { frage: "Kannst du das Bild einer Lochkamera auf dem Schirm auffangen?", richtig: "Ja, es ist ein wirkliches Bild auf dem Schirm.", falsch: [{ text: "Nein, es ist nur scheinbar da, wie ein Spiegelbild.", grund: "Das Bild entsteht wirklich auf dem Schirm. Du kannst es sehen und mit der Hand abdecken." }, { text: "Nur, wenn der Raum dabei ganz hell erleuchtet ist.", grund: "Die Helligkeit des Raums ändert nichts daran, dass das Bild auf dem Schirm entsteht." }], hint: "Denke an die Leinwand im Kino." },
  { frage: "Was gilt für das Bild der Lochkamera?", richtig: "Es ist umgekehrt und seitenverkehrt.", falsch: ["Es ist aufrecht.", "Es ist immer größer als der Gegenstand."], hint: "Verfolge die Strahlen von oben und von links durch das Loch." },
];
const LOCH_BILD3: Frage[] = [
  { frage: "Ein Pfeil vor der Lochkamera zeigt nach oben. Wohin zeigt er im Bild?", richtig: "nach unten", falsch: ["nach oben", "nach links"], hint: "Verfolge einen Strahl von der Pfeilspitze durch das Loch." },
  { frage: "Ein Pfeil zeigt nach rechts. Wohin zeigt er im Bild der Lochkamera?", richtig: "nach links", falsch: ["nach rechts", "nach oben"], hint: "Links und rechts sind vertauscht." },
  { frage: "Der Buchstabe „F“ steht vor der Lochkamera. Wie sieht das Bild aus?", richtig: "Das F steht auf dem Kopf und ist seitenverkehrt.", falsch: ["Das F sieht genauso aus wie auf dem Zettel.", "Das F ist seitenverkehrt, aber nicht kopfüber."], hint: "Verfolge einen Strahl von der Spitze des F durch das Loch." },
  { frage: "Eine Kerzenflamme brennt oben an der Kerze. Wo liegt sie im Bild?", richtig: "unten", falsch: ["oben", "in der Mitte"], hint: "Verfolge einen Strahl von der Flamme durch das Loch." },
];
const LOCH_VERMUTUNG: { frage: string; vermutungen: string[]; richtig: number; beobachtung: string; erkl: string; falschGrund: Falsch[]; hint: string }[] = [
  { frage: "Du schiebst den Schirm weiter vom Loch weg. Was passiert mit dem Bild?", vermutungen: ["Es wird größer.", "Es bleibt gleich groß.", "Es wird kleiner."], richtig: 0, beobachtung: "Je weiter der Schirm vom Loch entfernt ist, desto größer wird das Bild.", erkl: "Die Strahlen laufen nach dem Loch auseinander, bis zum Schirm immer weiter.", falschGrund: [{ text: "Das Loch lässt immer gleich viel Licht durch, deshalb bleibt das Bild gleich.", grund: "Du hast gesehen, dass sich die Größe ändert." }, { text: "Weiter weg wird das Bild heller, und ein helles Bild sieht größer aus.", grund: "Mit der Helligkeit hat das nichts zu tun." }], hint: "Zeichne die Strahlen durch das Loch bis zum Schirm." },
  { frage: "Du rückst den Gegenstand näher an das Loch heran. Was passiert mit dem Bild?", vermutungen: ["Es wird größer.", "Es bleibt gleich groß.", "Es wird kleiner."], richtig: 0, beobachtung: "Je näher der Gegenstand am Loch steht, desto größer wird das Bild.", erkl: "Vom nahen Gegenstand laufen die Strahlen steiler durchs Loch und weiter auseinander.", falschGrund: [{ text: "Ein naher Gegenstand wirft mehr Licht durchs Loch, deshalb ist das Bild größer.", grund: "Mit der Lichtmenge hat die Bildgröße nichts zu tun." }, { text: "Das Bild bleibt gleich groß, weil das Loch immer gleich groß bleibt.", grund: "Das Loch bleibt gleich, aber die Strahlen verlaufen anders." }], hint: "Die Strahlen von einem nahen Gegenstand sind steiler." },
  { frage: "Du schiebst den Schirm näher an das Loch heran. Was passiert mit dem Bild?", vermutungen: ["Es wird größer.", "Es bleibt gleich groß.", "Es wird kleiner."], richtig: 2, beobachtung: "Je näher der Schirm am Loch ist, desto kleiner wird das Bild.", erkl: "Nach dem Loch haben die Strahlen nur einen kurzen Weg, sie sind noch nah beieinander.", falschGrund: [{ text: "Das Loch bestimmt die Bildgröße allein, deshalb ändert der Schirm nichts daran.", grund: "Du hast gesehen, dass sich die Größe ändert." }, { text: "Ein naher Schirm bekommt mehr Licht und das Bild wird deshalb größer.", grund: "Die Lichtmenge ändert die Größe des Bildes nicht." }], hint: "Zeichne die Strahlen durch das Loch bis zum Schirm." },
  { frage: "Du rückst den Gegenstand weiter vom Loch weg. Was passiert mit dem Bild?", vermutungen: ["Es wird größer.", "Es bleibt gleich groß.", "Es wird kleiner."], richtig: 2, beobachtung: "Je weiter der Gegenstand vom Loch entfernt ist, desto kleiner wird das Bild.", erkl: "Vom fernen Gegenstand laufen die Strahlen flacher durchs Loch, nah beieinander.", falschGrund: [{ text: "Ein ferner Gegenstand sendet weniger Licht, deshalb entsteht ein größeres Bild.", grund: "Mit der Lichtmenge hat die Bildgröße nichts zu tun." }, { text: "Das Bild bleibt gleich groß, weil das Loch immer gleich groß bleibt.", grund: "Du hast gesehen, dass sich das Bild ändert." }], hint: "Die Strahlen von weit entfernten Dingen verlaufen flacher." },
  { frage: "Du machst das Loch kleiner. Was passiert mit dem Bild?", vermutungen: ["Es verändert sich nicht.", "Es wird schärfer, aber dunkler.", "Es wird unschärfer und heller."], richtig: 1, beobachtung: "Ein kleineres Loch gibt ein schärferes, aber dunkleres Bild.", erkl: "Durch ein kleines Loch geht weniger Licht, von jedem Punkt kommt nur ein dünnes Bündel.", falschGrund: [{ text: "Durch ein kleines Loch drängt sich mehr Licht, deshalb wird das Bild heller.", grund: "Wie viel Licht passt durch ein kleines Loch im Vergleich zu einem großen?" }, { text: "Das Loch spielt keine Rolle, nur der Abstand von Gegenstand und Schirm zählt.", grund: "Du hast gesehen, dass sich das Bild ändert." }], hint: "Wie viel Licht geht durch ein kleines Loch?" },
  { frage: "Du machst das Loch größer. Was passiert mit dem Bild?", vermutungen: ["Es wird schärfer und dunkler.", "Es verändert sich nicht.", "Es wird heller, aber unschärfer."], richtig: 2, beobachtung: "Ein größeres Loch gibt ein helleres, aber unschärferes Bild.", erkl: "Durch ein großes Loch geht mehr Licht, aber jeder Punkt wird zu einem Fleck.", falschGrund: [{ text: "Durch ein größeres Loch geht weniger Licht, deshalb ist das Bild dunkler.", grund: "Wie viel Licht passt durch ein großes Loch im Vergleich zu einem kleinen?" }, { text: "Ein großes Loch gibt von jedem Punkt ein dünnes Bündel, deshalb ist das Bild schärfer.", grund: "Wie breit ist das Lichtbündel von einem Punkt, wenn das Loch groß ist? Was wird aus dem Bildpunkt?" }], hint: "Wie viel Licht geht durch ein großes Loch?" },
];

/** Versuch an der Optikbank (Lochkamera) zu LOCH_VERMUTUNG, gleiche Reihenfolge */
const lochSzene = (g: number, s: number, loch = 0.2) => ({ art: "loch" as const, gegenstand: "pfeil" as const, g, s, loch });
const LOCH_VERSUCH: ((rng: Rng) => { situation: Content; versuch: Step })[] = [
  (rng) => { const sz = lochSzene(pick(rng, [5, 6]), pick(rng, [2.5, 3, 3.5])); return { situation: optikbankBild(sz, [], { stumm: true }), versuch: step("Probiere es aus: Schiebe den Schirm so, dass das Bild größer ist als der Pfeil.", [optikbankGap({ szene: sz, ziel: "groesser", regler: ["schirm"] })], "Probiere beide Richtungen am Regler Schirm aus. Was passiert mit der Größe des Bildes?", "Je weiter der Schirm vom Loch weg ist, desto größer ist das Bild.") }; },
  (rng) => { const sz = lochSzene(pick(rng, [7, 8, 9]), pick(rng, [5, 5.5, 6])); return { situation: optikbankBild(sz, [], { stumm: true }), versuch: step("Probiere es aus: Schiebe den Pfeil so, dass das Bild größer ist als er selbst.", [optikbankGap({ szene: sz, ziel: "groesser", regler: ["gegenstand"] })], "Probiere beide Richtungen am Regler Gegenstand aus. Was passiert mit der Größe des Bildes?", "Je näher der Pfeil am Loch steht, desto größer ist das Bild.") }; },
  (rng) => { const sz = lochSzene(pick(rng, [4, 5]), pick(rng, [6.5, 7, 7.5])); return { situation: optikbankBild(sz, [], { stumm: true }), versuch: step("Probiere es aus: Schiebe den Schirm so, dass das Bild kleiner ist als der Pfeil.", [optikbankGap({ szene: sz, ziel: "kleiner", regler: ["schirm"] })], "Probiere beide Richtungen am Regler Schirm aus. Was passiert mit der Größe des Bildes?", "Je näher der Schirm am Loch ist, desto kleiner ist das Bild.") }; },
  (rng) => { const sz = lochSzene(pick(rng, [4, 4.5]), pick(rng, [5, 5.5])); return { situation: optikbankBild(sz, [], { stumm: true }), versuch: step("Probiere es aus: Schiebe den Pfeil so, dass das Bild kleiner ist als er selbst.", [optikbankGap({ szene: sz, ziel: "kleiner", regler: ["gegenstand"] })], "Probiere beide Richtungen am Regler Gegenstand aus. Was passiert mit der Größe des Bildes?", "Je weiter der Pfeil vom Loch weg steht, desto kleiner ist das Bild.") }; },
  (rng) => { const sz = lochSzene(pick(rng, [5, 6]), pick(rng, [3, 4]), pick(rng, [0.7, 0.9, 1])); return { situation: optikbankBild(sz, [], { stumm: true }), versuch: step("Probiere es aus: Stelle das Loch so ein, dass das Bild scharf ist. Beobachte, wie hell das Bild dabei bleibt.", [optikbankGap({ szene: sz, ziel: "scharf", regler: ["loch"] })], "Probiere beide Richtungen am Regler Loch aus. Was passiert mit Schärfe und Helligkeit?", "Ein kleines Loch gibt ein scharfes, aber dunkles Bild.") }; },
  (rng) => { const sz = lochSzene(pick(rng, [5, 6]), pick(rng, [3, 4]), pick(rng, [0.1, 0.15, 0.2])); return { situation: optikbankBild(sz, [], { stumm: true }), versuch: step("Probiere es aus: Stelle das Loch so ein, dass das Bild hell ist. Beobachte, wie scharf das Bild dabei bleibt.", [optikbankGap({ szene: sz, ziel: "hell", regler: ["loch"] })], "Probiere beide Richtungen am Regler Loch aus. Was passiert mit Schärfe und Helligkeit?", "Ein großes Loch gibt ein helles, aber unscharfes Bild.") }; },
];

function lochBild(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const h = pick(rng, [2, 3, 4]), b = pick(rng, [4, 5, 6, 7, 8]);
    const a = lochkameraAufgabe({ h, b });
    const zeichne = step("Zeichne die Strahlen von der Spitze und vom Fußpunkt des Pfeils durch das Loch bis zum Schirm. Tippe für jeden Strahl Anfang, Loch und Ende an.", [strahlGap(a)],
      "Licht läuft geradlinig. Wo trifft ein Strahl von der Pfeilspitze durch das Loch den Schirm: oben oder unten?", "Der Strahl von der Spitze trifft unten auf den Schirm, der Strahl vom Fußpunkt oben. Das Bild steht auf dem Kopf.");
    const f2 = pick(rng, [LOCH_FRAGEN[1]!, LOCH_FRAGEN[2]!, LOCH_BILD3[2]!]);
    return aufgabe("Vor einer Lochkamera steht ein Pfeil.", [zeichne, frageSchritt(rng, f2)], `loch 1 ${h} ${b} ${f2.frage}`);
  }
  if (level === 2) {
    const [g, gabst, schritt] = pick(rng, [[8, 20, 5], [12, 20, 5], [16, 20, 5], [20, 40, 10], [10, 20, 4], [6, 12, 3]]) as number[];
    const gegenstand = pick(rng, ["Kerze", "Pfeil", "Spielzeugbaum", "Blume", "Turm aus Bausteinen"]);
    const b = [1, 2, 3, 4].map((k) => k * schritt!);
    const bild = b.map((x) => (g! * x) / gabst!);
    const tab = tabelle(["Abstand Loch zum Schirm (cm)", "Höhe des Bildes (cm)"], b.map((x, i) => [[String(x)], [de(bild[i]!)]]));
    const k = pick(rng, [5, 6]);
    const xk = k * schritt!, wert = (g! * xk) / gabst!;
    const je = step("Welche Aussage passt zur Messreihe?", [tab, wahl(rng, "Je größer der Abstand des Schirms vom Loch, desto größer das Bild.", [
      { text: "Je größer der Abstand des Schirms vom Loch, desto kleiner das Bild.", grund: "In der Tabelle werden die Bildhöhen mit dem Abstand größer." },
      { text: "Der Abstand des Schirms ändert die Bildgröße nicht.", grund: "Die Bildhöhen in der Tabelle ändern sich mit dem Abstand." },
    ])], "Vergleiche die Zahlen von oben nach unten.", "Je weiter der Schirm vom Loch entfernt ist, desto größer ist das Bild.");
    const lochFehler = [
      { wert: xk, frage: "Das ist ein Abstand. Gefragt ist die Höhe des Bildes: Welche Spalte der Tabelle gehört dazu?", tag: "Abstand statt Höhe" },
      { wert: bild[3]!, frage: "Das ist die letzte Zahl der Tabelle. Wächst das Bild danach weiter oder bleibt es gleich?", tag: "Reihe nicht fortgesetzt" },
      ...(k === 6 ? [{ wert: bild[3]! + (bild[1]! - bild[0]!), frage: `Wie viele Schritte von ${schritt} cm sind es von ${b[3]} cm bis ${xk} cm?`, tag: "ein Schritt zu wenig" }] : []),
    ];
    const lesen = step(`Die Tabelle endet bei ${b[3]} cm. Wie hoch wäre das Bild bei einem Abstand von ${xk} cm?`, [tab, { t: "text", parts: ["Das Bild wäre ", zahlGap(wert, { unit: "cm", ...(Number.isInteger(wert) ? {} : { decimal: true }), fehler: lochFehler }), " hoch."] }], "Wie viel wächst das Bild, wenn der Abstand um einen Schritt größer wird? Mache das weiter.", `Das Bild wird bei jedem Schritt um ${de(bild[1]! - bild[0]!)} cm höher. Bei ${xk} cm ist es ${de(wert)} cm hoch.`);
    return aufgabe(`Eine Lochkamera bildet ${gegenstand === "Kerze" || gegenstand === "Blume" ? "eine" : "einen"} ${gegenstand} (${g} cm hoch) ab. Der Gegenstand bleibt immer am gleichen Platz. Nur der Schirm wird verschoben.`, rng() < 0.5 ? [je, lesen] : [lesen, je], `loch 2 ${g} ${schritt} ${gegenstand} ${k}`);
  }
  const v = pick(rng, LOCH_VERMUTUNG);
  const bank = LOCH_VERSUCH[LOCH_VERMUTUNG.indexOf(v)]!(rng);
  const steps = vorhersageSchritte({
    frage: v.frage, vermutungen: v.vermutungen, richtig: v.richtig, situation: [bank.situation], versuch: bank.versuch,
    beobachtung: v.beobachtung, warum: "Warum ist das so?", erklaerung: wahl(rng, v.erkl, v.falschGrund), hint: v.hint, explanation: v.erkl,
  }, 0);
  return aufgabe("Vor einer Lochkamera steht ein Pfeil.", steps, `loch 3 ${v.frage}`);
}

// ---------------------------------------------------------------------------
// 3.7 optik-linse-arten

const SAMMEL = 0, ZERSTREU = 1;
const LINSEN_KARTEN: KorbKarte[] = [
  { text: "in der Mitte dicker als am Rand", korb: SAMMEL }, { text: "bündelt paralleles Licht in einem Punkt", korb: SAMMEL }, { text: "Lupe", korb: SAMMEL }, { text: "Brennglas", korb: SAMMEL },
  { text: "Brille für Weitsichtige", korb: SAMMEL }, { text: "Linse im Fotoapparat", korb: SAMMEL },
  { text: "in der Mitte dünner als am Rand", korb: ZERSTREU }, { text: "lässt paralleles Licht auseinanderlaufen", korb: ZERSTREU }, { text: "Brille für Kurzsichtige", korb: ZERSTREU },
  { text: "zeigt Dinge immer verkleinert", korb: ZERSTREU }, { text: "kann mit Sonnenlicht kein Papier anzünden", korb: ZERSTREU },
];
const LINSEN_FEHLER: Record<string, string> = {
  "in der Mitte dicker als am Rand": "Denke an eine Lupe. Ist sie in der Mitte dicker oder dünner als am Rand?",
  "bündelt paralleles Licht in einem Punkt": "Welche Linse macht aus parallelem Licht einen heißen Punkt?",
  "Lupe": "Eine Lupe vergrößert. Welche Linse kann das?",
  "Brennglas": "Mit einem Brennglas zündest du Papier an. Muss das Licht dafür gesammelt oder verteilt werden?",
  "Brille für Weitsichtige": "Brillengläser für Weitsichtige sind in der Mitte dick. Welche Linse ist in der Mitte dick?",
  "Linse im Fotoapparat": "Die Linse im Fotoapparat macht ein Bild auf dem Sensor. Muss sie das Licht sammeln oder verteilen?",
  "in der Mitte dünner als am Rand": "Eine Sammellinse ist in der Mitte dick. Wie ist dann die andere Linse?",
  "lässt paralleles Licht auseinanderlaufen": "Eine Linse, die das Licht auseinanderlaufen lässt, sammelt es nicht. Welche Linse ist das?",
  "Brille für Kurzsichtige": "Brillengläser für Kurzsichtige sind in der Mitte dünn. Welche Linse ist in der Mitte dünn?",
  "zeigt Dinge immer verkleinert": "Eine Lupe vergrößert. Welche Linse macht das Gegenteil?",
  "kann mit Sonnenlicht kein Papier anzünden": "Zum Anzünden muss das Licht auf einen Punkt gesammelt werden. Welche Linse kann das nicht?",
};
const LINSEN_STRAHL: Frage[] = [
  { frage: "Paralleles Licht trifft auf eine Linse und läuft dahinter in einem Punkt zusammen. Welche Linse ist das?", richtig: "eine Sammellinse", falsch: [{ text: "eine Zerstreuungslinse", grund: "Hinter einer Zerstreuungslinse laufen die Strahlen auseinander. Hier laufen sie zusammen." }, { text: "ein ebener Spiegel", grund: "Ein Spiegel wirft das Licht zurück. Hier geht das Licht durch die Linse hindurch." }], hint: "Zusammen: sammeln." },
  { frage: "Paralleles Licht trifft auf eine Linse und läuft dahinter auseinander. Welche Linse ist das?", richtig: "eine Zerstreuungslinse", falsch: [{ text: "eine Sammellinse", grund: "Hinter einer Sammellinse laufen die Strahlen zusammen. Hier laufen sie auseinander." }, { text: "eine Glasplatte", grund: "Eine Glasplatte lenkt paralleles Licht nicht ab. Hier laufen die Strahlen auseinander." }], hint: "Auseinander: zerstreuen." },
  { frage: "Wie nennt man den Punkt, in dem paralleles Licht hinter einer Sammellinse zusammenläuft?", richtig: "Brennpunkt", falsch: [{ text: "Lichtpunkt", grund: "Das ist kein Fachwort. Der Punkt hat einen Namen, der mit Brennen zu tun hat." }, { text: "Linsenmitte", grund: "Die Linsenmitte ist die Stelle auf der Linse. Der Punkt, in dem das Licht zusammenläuft, liegt hinter der Linse." }], hint: "Dort wird es heiß, wenn Sonnenlicht gebündelt wird." },
  { frage: "Eine Linse ist in der Mitte dicker als am Rand. Wie wirkt sie auf paralleles Licht?", richtig: "Sie bündelt es.", falsch: [{ text: "Sie lässt es auseinanderlaufen.", grund: "Auseinander laufen lässt das Licht die Linse, die in der Mitte dünn ist." }, { text: "Sie lässt es unverändert.", grund: "Jede Linse lenkt das Licht ab, weil es an ihr gebrochen wird." }], hint: "Welche Linse ist in der Mitte dick?" },
  { frage: "Eine Linse ist in der Mitte dünner als am Rand. Wie wirkt sie auf paralleles Licht?", richtig: "Sie lässt es auseinanderlaufen.", falsch: [{ text: "Sie bündelt es.", grund: "Bündeln kann die Linse, die in der Mitte dick ist." }, { text: "Sie lässt es unverändert.", grund: "Jede Linse lenkt das Licht ab, weil es an ihr gebrochen wird." }], hint: "Welche Linse ist in der Mitte dünn?" },
  { frage: "Wie heißt die Linse, die paralleles Licht zusammenführt?", richtig: "Sammellinse", falsch: [{ text: "Zerstreuungslinse", grund: "Die Zerstreuungslinse lässt das Licht auseinanderlaufen." }, { text: "Prisma", grund: "Ein Prisma ist keine Linse. Es lenkt das Licht ab und zerlegt es in Farben." }], hint: "Zusammen sammeln." },
  { frage: "Durch welche Linse siehst du Dinge immer verkleinert und aufrecht?", richtig: "durch eine Zerstreuungslinse", falsch: [{ text: "durch eine Sammellinse", grund: "Durch eine Sammellinse siehst du Dinge in der Nähe vergrößert, wie mit einer Lupe." }, { text: "durch ein Prisma", grund: "Ein Prisma ist keine Linse. Es zeigt Farben, aber keine verkleinerten Dinge." }], hint: "Welche Linse lässt paralleles Licht auseinanderlaufen?" },
  { frage: "Mit einer Linse zündest du in der Sonne ein Blatt Papier an. Welche Linse brauchst du?", richtig: "eine Sammellinse", falsch: [{ text: "eine Zerstreuungslinse", grund: "Eine Zerstreuungslinse verteilt das Licht, es wird nirgends heiß." }, { text: "ein Prisma", grund: "Ein Prisma zerlegt das Licht in Farben. Es bündelt es nicht auf einen Punkt." }], hint: "Das Licht muss auf einen kleinen Punkt gebündelt werden." },
];
/** Fragen zur Wirkung, ohne die Bildfrage aus Schritt 1 zu wiederholen */
const LINSEN_STRAHL_2 = LINSEN_STRAHL.filter((q) => !q.frage.startsWith("Paralleles Licht trifft") && !q.frage.startsWith("Wie heißt die Linse"));
const LINSEN_ALLTAG: Frage[] = [
  { frage: "Du hältst eine Linse vor einen Zettel und siehst die Schrift vergrößert und aufrecht. Wie ist die Linse geformt?", richtig: "in der Mitte dicker als am Rand", falsch: [{ text: "in der Mitte dünner als am Rand", grund: "Eine Linse, die in der Mitte dünn ist, zeigt Dinge verkleinert." }, { text: "überall gleich dick wie eine Glasplatte", grund: "Eine Glasplatte vergrößert nichts. Wie muss die Linse gebogen sein, damit sie das Licht sammelt?" }], hint: "Denke an eine Lupe. Wie ist ihr Glas geformt?" },
  { frage: "Eine Brille für Weitsichtige hat Gläser, die in der Mitte dicker sind. Welche Linsen sind das?", richtig: "Sammellinsen", falsch: [{ text: "Zerstreuungslinsen", grund: "Zerstreuungslinsen sind in der Mitte dünn, nicht dick." }, { text: "Spiegel", grund: "Ein Brillenglas ist durchsichtig. Ein Spiegel nicht." }], hint: "In der Mitte dick, am Rand dünn." },
  { frage: "Brillengläser für Kurzsichtige sind in der Mitte dünn. Welche Linsen sind das?", richtig: "Zerstreuungslinsen", falsch: [{ text: "Sammellinsen", grund: "Sammellinsen sind in der Mitte dick, nicht dünn." }, { text: "Prismen", grund: "Ein Prisma ist keine Linse. Es hat flache Flächen und keine gewölbte Mitte." }], hint: "In der Mitte dünn, am Rand dick." },
  { frage: "Du schaust durch eine Linse und siehst alles verkleinert und aufrecht. Wie ist die Linse geformt?", richtig: "in der Mitte dünner als am Rand", falsch: [{ text: "in der Mitte dicker als am Rand", grund: "Eine Linse, die in der Mitte dick ist, zeigt Dinge in der Nähe vergrößert." }, { text: "überall gleich dick wie eine Glasplatte", grund: "Durch eine Glasplatte siehst du alles in normaler Größe. Wie muss die Linse gebogen sein, damit sie das Licht verteilt?" }], hint: "Welche Linse lässt paralleles Licht auseinanderlaufen? Wie ist sie geformt?" },
];

/** paralleles Licht trifft auf eine Linse (Brennweite 4 Kästchen) */
function linsenWirkung(art: "sammel" | "zerstreu"): StrahlSzene {
  const f = 4;
  const strahlen = (art === "sammel" ? [-2, -1, 0, 1, 2] : [-2, -1, 1, 2]).map((h) => {
    const P: Punkt2 = [9, 5 + h], d: Punkt2 = art === "sammel" ? [f, -h] : [f, h];
    return { pfad: h === 0 ? [[0.5, 5], [17.5, 5]] as Punkt2[] : [[0.5, 5 + h], P, bisRand(P, d, 18, 10)] as Punkt2[] };
  });
  return { breite: 18, hoehe: 10, snap: 0.5, linien: [{ von: [0.3, 5], bis: [17.7, 5], art: "achse" }], linse: { x: 9, y0: 5, hoehe: 7, art }, strahlen };
}
const LINSE_MESSAGES: Record<string, string> = {
  "nicht gebrochen": "Dein Strahl bleibt hinter der Linse parallel zur Achse. Verändert eine Linse die Richtung des Lichts?",
  "falscher Brennpunkt": "Dein Strahl läuft hinter der Linse zur falschen Seite. Wohin zeigt der Strahl: zur Achse hin oder von ihr weg?",
};
function linseArten(level: Level, rng: Rng): Gen {
  if (level === 1) return aufgabe(null, [step("Sortiere: Was passt zur Sammellinse, was zur Zerstreuungslinse?", [koerbe(rng, ["Sammellinse", "Zerstreuungslinse"], LINSEN_KARTEN, 6, LINSEN_FEHLER)],
    "Sammellinsen sind in der Mitte dicker und bündeln das Licht. Zerstreuungslinsen sind in der Mitte dünner und lassen das Licht auseinanderlaufen.", "Sammellinse: in der Mitte dick, bündelt Licht. Zerstreuungslinse: in der Mitte dünn, streut Licht.")], "linsenarten 1");
  if (level === 2) {
    if (rng() < 0.4) return aufgabe(null, fragen(rng, LINSEN_STRAHL_2, 2), "linsenarten 2 text");
    const art: "sammel" | "zerstreu" = rng() < 0.5 ? "sammel" : "zerstreu";
    const bild = step("Paralleles Licht trifft auf eine Linse. Welche Linse ist das?", [{ t: "strahlengang", szene: linsenWirkung(art) }, wahl(rng, art === "sammel" ? "eine Sammellinse" : "eine Zerstreuungslinse", [art === "sammel" ? { text: "eine Zerstreuungslinse", grund: "Hinter einer Zerstreuungslinse laufen die Strahlen auseinander. Hier laufen sie zusammen." } : { text: "eine Sammellinse", grund: "Hinter einer Sammellinse laufen die Strahlen zusammen. Hier laufen sie auseinander." }, { text: "eine Glasplatte", grund: "Eine Glasplatte lenkt paralleles Licht nicht ab. Hier laufen die Strahlen sichtbar zusammen oder auseinander." }])],
      "Schau, was hinter der Linse mit den Strahlen passiert: Laufen sie zusammen oder auseinander?", art === "sammel" ? "Die Strahlen laufen hinter der Linse zusammen. Das ist eine Sammellinse." : "Die Strahlen laufen hinter der Linse auseinander. Das ist eine Zerstreuungslinse.");
    return aufgabe(null, [bild, ...fragen(rng, LINSEN_STRAHL_2, 1)], `linsenarten 2 ${art}`);
  }
  const art: "sammel" | "zerstreu" = rng() < 0.5 ? "sammel" : "zerstreu";
  const g = pick(rng, [5, 6, 7]), f = pick(rng, [3, 4]), h = pick(rng, [1, 2, 3]);
  const a = linsenAufgabe({ art, g, f, h, strahlen: ["parallel"] });
  const altDraw = structuredClone(a.draw);
  a.draw.regel = "Läuft der Strahl hinter der Linse zur Achse hin oder von ihr weg?";
  a.draw.fehler = (a.draw.fehler ?? []).map((fe) => ({ ...fe, message: (fe.tag && LINSE_MESSAGES[fe.tag]) || fe.message }));
  const draw = step(`Ein Strahl läuft parallel zur Achse auf eine ${art === "sammel" ? "Sammellinse" : "Zerstreuungslinse"} zu. Zeichne seinen Weg: Tippe die Spitze des Pfeils, den Punkt auf der Linse und ein Ende des Strahls hinter der Linse an.`, [strahlGapKey(a, altDraw)],
    art === "sammel" ? "Eine Sammellinse sammelt das Licht. Wohin knickt der Strahl hinter der Linse ab?" : "Eine Zerstreuungslinse lässt das Licht auseinanderlaufen. Wohin knickt der Strahl hinter der Linse ab?", art === "sammel" ? "Der Strahl läuft hinter der Sammellinse durch den Brennpunkt." : "Der Strahl läuft hinter der Zerstreuungslinse von der Achse weg.");
  const a2 = pick(rng, LINSEN_ALLTAG);
  return aufgabe("Eine Linse steht auf der Achse (gestrichelte Linie).", [draw, frageSchritt(rng, a2)], `linsenarten 3 ${art} ${g} ${f} ${h} ${a2.frage}`);
}

// ---------------------------------------------------------------------------
// 3.7 optik-linse-bildeigenschaften

const LINSE_GEG = ["Kerze", "Pfeil"];
const LINSE_VERMUTUNG: { frage: (g: string) => string; vermutungen: string[]; richtig: number; beobachtung: string; erkl: string; falsch: Falsch[]; hint: string }[] = [
  { frage: (g) => `Du schiebst ${g} bei einer Sammellinse näher an die Linse (aber nicht näher als die Brennweite). Was passiert mit dem Bild auf dem Schirm?`, vermutungen: ["Das Bild wird größer.", "Das Bild bleibt gleich groß.", "Das Bild wird kleiner."], richtig: 0,
    beobachtung: "Je näher der Gegenstand an der Linse steht, desto größer ist das Bild. Der Schirm muss dafür weiter weg.", erkl: "Dann liegt das Bild weit hinter der Linse und ist groß.", falsch: [{ text: "Das Bild wird kleiner, weil der Gegenstand näher an der Linse steht.", grund: "Du hast beobachtet, dass es größer wird." }, { text: "Das Bild bleibt gleich groß, weil die Linse immer dieselbe bleibt.", grund: "Die Linse bleibt gleich, der Weg des Lichts nicht." }], hint: "Denke daran, wie ein Beamer ein riesiges Bild macht." },
  { frage: (g) => `Du schiebst ${g} bei einer Sammellinse weiter weg von der Linse. Was passiert mit dem Bild auf dem Schirm?`, vermutungen: ["Das Bild wird größer.", "Das Bild bleibt gleich groß.", "Das Bild wird kleiner."], richtig: 2,
    beobachtung: "Je weiter der Gegenstand von der Linse entfernt ist, desto kleiner ist das Bild.", erkl: "Von weit weg kommen flache Strahlen, das Bild ist klein.", falsch: [{ text: "Das Bild wird größer, weil der Gegenstand weiter weg ist.", grund: "Du hast beobachtet, dass es kleiner wird." }, { text: "Das Bild bleibt gleich, weil der Gegenstand gleich groß bleibt.", grund: "Nicht der Gegenstand, sondern das Bild verändert sich." }], hint: "Denke an ein Foto von etwas sehr weit Entferntem." },
  { frage: (g) => `Du rückst ${g} bei einer Sammellinse näher an die Linse (weiter weg als die Brennweite). Wohin musst du den Schirm schieben, damit das Bild scharf bleibt?`, vermutungen: ["Der Schirm muss näher an die Linse.", "Der Schirm muss weiter von der Linse weg.", "Der Schirm bleibt am gleichen Platz."], richtig: 1,
    beobachtung: "Rückt der Gegenstand näher an die Linse, muss der Schirm weiter weg, damit das Bild scharf ist. Das Bild wird dabei größer.", erkl: "Das scharfe Bild entsteht weiter hinter der Linse.", falsch: [{ text: "Das Bild rückt näher an die Linse, weil der Gegenstand näher rückt.", grund: "Du hast gesehen, dass das scharfe Bild weiter hinten entsteht." }, { text: "Das scharfe Bild entsteht immer an derselben Stelle hinter der Linse.", grund: "Das scharfe Bild entsteht an einer anderen Stelle." }], hint: "Das Bild wird größer, es braucht mehr Platz." },
  { frage: (g) => `${nominativ(g).charAt(0).toUpperCase() + nominativ(g).slice(1)} steht bei einer Sammellinse ganz nah an der Linse, näher als die Brennweite. Kannst du das Bild auf einem Schirm auffangen?`, vermutungen: ["Ja, das Bild ist auf dem Schirm.", "Nein, man sieht es nur durch die Linse.", "Es entsteht gar kein Bild."], richtig: 1,
    beobachtung: "Steht der Gegenstand innerhalb der Brennweite, entsteht kein Bild auf dem Schirm. Man sieht ein vergrößertes, aufrechtes Bild nur durch die Linse. So arbeitet eine Lupe.", erkl: "Hinter der Linse treffen sich die Strahlen nirgends.", falsch: [{ text: "Die Linse sammelt immer alles Licht auf dem Schirm, egal wo der Gegenstand steht.", grund: "Sammelt die Linse auch dann alles Licht auf dem Schirm, wenn der Gegenstand ganz nah an ihr steht? Denke an die Lupe." }, { text: "Die Linse muss dafür größer sein, dann sammelt sie mehr Licht auf dem Schirm.", grund: "Ändert eine größere Linse etwas daran, wo sich die Strahlen treffen? Worauf kommt es dabei an?" }], hint: "Wie benutzt du eine Lupe?" },
  { frage: (g) => `Du betrachtest ${g} mit einer Lupe aus nächster Nähe (innerhalb der Brennweite). Wie sieht das Bild aus?`, vermutungen: ["vergrößert und aufrecht", "verkleinert und auf dem Kopf", "genauso groß wie vorher"], richtig: 0,
    beobachtung: "Eine Lupe zeigt ein vergrößertes, aufrechtes Bild.", erkl: "Die Linse lässt den Gegenstand größer und aufrecht erscheinen.", falsch: [{ text: "Die Lupe wirft das Bild auf einen Schirm, so wie ein Beamer es macht.", grund: "Bei einer Lupe schaust du hindurch. Auf einem Schirm entsteht dabei kein Bild." }, { text: "Die Lupe macht das Licht heller, deshalb sieht der Gegenstand größer aus.", grund: "Die Lupe zeigt den Gegenstand vergrößert, heller macht sie ihn nicht." }], hint: "Lupen werden zum Vergrößern benutzt." },
];
const LINSE_FRAGEN_3: Frage[] = [
  { frage: "Ein Bus fährt auf dich zu und du fotografierst ihn immer wieder. Wie ändert sich sein Bild auf dem Sensor der Kamera?", richtig: "Das Bild wird größer.", falsch: [{ text: "Das Bild wird kleiner.", grund: "Je näher der Gegenstand kommt, desto größer wird sein Bild." }, { text: "Das Bild bleibt gleich groß.", grund: "Der Bus kommt näher, und mit dem Abstand ändert sich auch die Größe des Bildes." }], hint: "Wie groß ist ein Bus im Foto, wenn er weit weg ist, und wie groß, wenn er dicht vor dir steht?" },
  { frage: "Auf dem Schirm ist ein scharfes Bild, genauso groß wie der Gegenstand. Du schiebst den Gegenstand ein Stück weiter weg. Wie ist das Bild dann?", richtig: "kleiner als der Gegenstand", falsch: [{ text: "größer als der Gegenstand", grund: "Je weiter der Gegenstand von der Linse weg ist, desto kleiner wird das Bild." }, { text: "genauso groß wie der Gegenstand", grund: "Die Größe des Bildes ändert sich, wenn der Gegenstand wandert." }], hint: "Wie groß ist das Bild eines Gegenstands, der sehr weit weg ist?" },
  { frage: "Auf dem Schirm ist ein scharfes, aber kleines Bild. Du willst ein größeres Bild. Was tust du mit dem Gegenstand?", richtig: "näher an die Linse, aber nicht in die Brennweite", falsch: [{ text: "weiter von der Linse weg, damit das Bild wächst", grund: "Dann wird das Bild noch kleiner." }, { text: "ganz dicht an die Linse, damit das Bild wächst", grund: "Innerhalb der Brennweite entsteht auf dem Schirm kein Bild." }], hint: "In welche Richtung musst du den Gegenstand schieben? Er darf nicht in die Brennweite." },
  { frage: "Du hältst eine Lupe über einen Text und hebst sie langsam an. Plötzlich steht das Bild auf dem Kopf. Was ist passiert?", richtig: "Der Text ist jetzt weiter weg als die Brennweite.", falsch: [{ text: "Der Text ist jetzt näher als die Brennweite.", grund: "Innerhalb der Brennweite steht das Bild aufrecht." }, { text: "Der Text liegt genau auf dem Glas.", grund: "Dann läge er gar nicht mehr vor der Linse, und du sähest ihn nur normal." }], hint: "Wann steht das Bild einer Lupe aufrecht?" },
];
const LINSE_FAELLE = [
  { name: "Gegenstand weiter weg als die doppelte Brennweite", bild: "verkleinert und umgekehrt" },
  { name: "Gegenstand zwischen einfacher und doppelter Brennweite", bild: "vergrößert und umgekehrt" },
  { name: "Gegenstand innerhalb der Brennweite (Lupe)", bild: "vergrößert und aufrecht, nur durch die Linse zu sehen" },
  { name: "Gegenstand genau in der doppelten Brennweite", bild: "genauso groß und umgekehrt" },
];
const LINSE_FRAGEN: Frage[] = [
  { frage: "Du willst mit einer Sammellinse ein stark vergrößertes Bild einer Kerze auf einem Schirm. Wohin musst du die Kerze stellen?", richtig: "nur wenig weiter weg als die Brennweite", falsch: [{ text: "sehr weit weg von der Linse", grund: "Dann wird das Bild klein." }, { text: "ganz dicht an die Linse, näher als die Brennweite", grund: "Dann entsteht auf dem Schirm kein Bild." }], hint: "Je näher an der Brennweite, desto größer das Bild." },
  { frage: "Mit einer Kamera fotografierst du einen Berg weit weg. Wie ist das Bild auf dem Sensor?", richtig: "klein und umgekehrt", falsch: ["groß und aufrecht", "genauso groß wie der Berg"], hint: "Weit entfernter Gegenstand, kleines Bild." },
  { frage: "Ein Beamer wirft ein großes Bild auf die Leinwand. Wo steht das kleine Dia?", richtig: "knapp hinter der Brennweite der Linse", falsch: ["sehr weit von der Linse entfernt", "direkt an der Linse"], hint: "Großes Bild, Gegenstand nahe an der Brennweite." },
  { frage: "Das Bild einer Lupe steht aufrecht. Wo liegt der Gegenstand?", richtig: "innerhalb der Brennweite", falsch: ["weit außerhalb der Brennweite", "genau in doppelter Brennweite"], hint: "Wie nah hältst du eine Lupe an die Zeitung, damit du die Buchstaben groß und aufrecht siehst?" },
  { frage: "Das Bild auf dem Schirm steht auf dem Kopf. Was weißt du über die Lage des Gegenstands?", richtig: "Er steht außerhalb der Brennweite.", falsch: ["Er steht innerhalb der Brennweite.", "Er steht genau auf der Linse."], hint: "Ein Bild auf dem Schirm gibt es nur außerhalb der Brennweite." },
  { frage: "Du rückst den Gegenstand ganz nah an die Linse (innerhalb der Brennweite). Was passiert mit dem Bild auf dem Schirm?", richtig: "Es verschwindet vom Schirm.", falsch: ["Es wird kleiner.", "Es bleibt gleich."], hint: "Dann entsteht kein Bild auf dem Schirm." },
  { frage: "Was gilt für Bilder an einer Sammellinse, die du auf einem Schirm auffängst?", richtig: "Sie stehen auf dem Kopf.", falsch: ["Sie stehen aufrecht.", "Sie sind immer vergrößert."], hint: "Denke an das Bild der Lochkamera." },
  { frage: "Das Bild einer Sammellinse soll genauso groß sein wie der Gegenstand. Wo muss er stehen?", richtig: "genau in doppelter Brennweite", falsch: ["genau in der Brennweite", "sehr weit weg"], hint: "Denke an die Lage, die du an der Optikbank gefunden hast." },
];

/** Versuch an der Optikbank (Sammellinse, Brennweite 2) zu LINSE_VERMUTUNG, gleiche Reihenfolge */
type LinseVersuch = { situation: Content; versuch: Step };
/** Lupe: nicht ganz an die Linse schieben, sonst ragen Bild und Strahlen aus dem Kasten */
const LUPE_BEREICH: [number, number] = [1.3, 10];
const linseSzene = (geg: string, g: number, s: number) => ({ art: "linse" as const, gegenstand: geg === "Kerze" ? ("kerze" as const) : ("pfeil" as const), f: 2, g, s });
const LINSE_VERSUCH: ((rng: Rng, geg: string) => LinseVersuch)[] = [
  (rng, geg) => { const sz = linseSzene(geg, pick(rng, [6.5, 7, 7.5, 8]), 3); return { situation: optikbankBild(sz, [], { folgt: true, stumm: true }), versuch: step("Probiere es aus: Der Schirm folgt dem scharfen Bild. Schiebe den Gegenstand so, dass das Bild größer ist als der Gegenstand.", [optikbankGap({ szene: sz, ziel: "groesser", regler: ["gegenstand"] })], "Probiere beide Richtungen am Regler Gegenstand aus. Was passiert mit der Größe des Bildes? Bleib dabei außerhalb der Brennweite F.", "Je näher der Gegenstand an der Brennweite steht, desto größer ist das Bild.") }; },
  (rng, geg) => { const sz = linseSzene(geg, pick(rng, [3, 3.2, 3.4]), 6); return { situation: optikbankBild(sz, [], { folgt: true, stumm: true }), versuch: step("Probiere es aus: Der Schirm folgt dem scharfen Bild. Schiebe den Gegenstand so, dass das Bild kleiner ist als der Gegenstand.", [optikbankGap({ szene: sz, ziel: "kleiner", regler: ["gegenstand"] })], "Probiere beide Richtungen am Regler Gegenstand aus. Was passiert mit der Größe des Bildes?", "Je weiter der Gegenstand von der Linse weg ist, desto kleiner ist das Bild.") }; },
  (rng, geg) => { const alt = pick(rng, [6, 8]); const neu = pick(rng, [3, 3.2, 3.4, 3.6]); const sz = linseSzene(geg, neu, (alt * 2) / (alt - 2)); return { situation: optikbankBild(sz, [], { stumm: true }), versuch: step("Probiere es aus: Der Gegenstand ist näher an die Linse gerückt, das Bild auf dem Schirm ist unscharf. Schiebe den Schirm, bis das Bild wieder scharf ist.", [optikbankGap({ szene: sz, ziel: "scharf", regler: ["schirm"] })], "Schiebe den Schirm langsam und schau, wann das Bild scharf wird.", "Das scharfe Bild liegt jetzt weiter hinter der Linse. Der Schirm muss weiter weg.") }; },
  (rng, geg) => { const sz = { ...linseSzene(geg, pick(rng, [4, 5, 6]), 3), gBereich: LUPE_BEREICH }; return { situation: optikbankBild(linseSzene(geg, 1.4, 3), [], { stumm: true }), versuch: step("Probiere es aus: Schiebe den Gegenstand so nah an die Linse, dass auf dem Schirm kein Bild mehr entsteht.", [optikbankGap({ szene: sz, ziel: "lupe", regler: ["gegenstand"] })], "Schiebe den Gegenstand zwischen die Linse und den Brennpunkt F.", "Innerhalb der Brennweite entsteht auf dem Schirm kein Bild mehr. Man sieht es nur durch die Linse.") }; },
  (rng, geg) => { const sz = { ...linseSzene(geg, pick(rng, [4, 5, 6]), 3), gBereich: LUPE_BEREICH }; return { situation: optikbankBild(linseSzene(geg, 1.4, 3), [], { stumm: true }), versuch: step("Probiere es aus: Halte den Gegenstand wie bei einer Lupe ganz nah an die Linse. Schiebe ihn dazu zwischen die Linse und den Brennpunkt F.", [optikbankGap({ szene: sz, ziel: "lupe", regler: ["gegenstand"] })], "Der Gegenstand muss näher an der Linse stehen als der Brennpunkt F.", "Durch die Linse siehst du ein vergrößertes, aufrechtes Bild.") }; },
];

function linseBild(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const geg = pick(rng, LINSE_GEG);
    const v = pick(rng, LINSE_VERMUTUNG);
    const gArt = geg === "Kerze" ? "eine" : "einen";
    const bank = LINSE_VERSUCH[LINSE_VERMUTUNG.indexOf(v)]!(rng, geg);
    const steps = vorhersageSchritte({
      frage: v.frage(`${geg === "Kerze" ? "die" : "den"} ${geg}`), vermutungen: v.vermutungen, richtig: v.richtig, situation: [bank.situation], versuch: bank.versuch,
      beobachtung: v.beobachtung, warum: "Warum ist das so?", erklaerung: wahl(rng, v.erkl, v.falsch), hint: v.hint, explanation: v.erkl,
    });
    return aufgabe(`Eine Sammellinse bildet ${gArt} ${geg} ab.`, steps, `linsebild 1 ${geg} ${v.beobachtung}`);
  }
  if (level === 2) {
    const faelle = sample(rng, LINSE_FAELLE, 3);
    const z = step("Welches Bild gehört zu welcher Lage des Gegenstands?", [zuordnen(rng, faelle.map((f) => ({ links: f.name, rechts: f.bild })))],
      "Je näher der Gegenstand an der Brennweite, desto größer das Bild. Nur innerhalb der Brennweite steht das Bild aufrecht.", faelle.map((f) => `${f.name}: ${f.bild}`).join("\n"));
    return aufgabe("Bilder an einer Sammellinse.", [z, ...fragen(rng, LINSE_FRAGEN, 1)], `linsebild 2 ${faelle.map((f) => f.name).join()}`);
  }
  const geg = pick(rng, LINSE_GEG);
  const ziel = "gleich" as const;
  const g0 = pick(rng, [3, 3.2, 3.4, 6, 7, 8]);
  const sz = linseSzene(geg, g0, (g0 * 2) / (g0 - 2));
  const einstellen = step(`Der Schirm folgt dem scharfen Bild. Schiebe ${geg === "Kerze" ? "die Kerze" : "den Pfeil"} so, dass das Bild genauso groß ist wie ${geg === "Kerze" ? "die Kerze" : "der Pfeil"}.`,
    [optikbankGap({ szene: sz, ziel, regler: ["gegenstand"] })],
    "Es gibt eine ganz bestimmte Stelle. Sie liegt zwischen den Stellen für ein größeres und ein kleineres Bild. Probiere aus, wo Bild und Gegenstand gleich groß aussehen.",
    "Der Gegenstand steht genau doppelt so weit von der Linse weg wie der Brennpunkt F.");
  const f3 = pick(rng, LINSE_FRAGEN_3);
  return aufgabe("Mit einer Sammellinse entsteht ein Bild auf dem Schirm.", [einstellen, frageSchritt(rng, f3)], `linsebild 3 ${geg} ${ziel} ${g0} ${f3.frage}`);
}

// ---------------------------------------------------------------------------
// 3.8 optik-auge-aufbau

const AUGE_TEILE = [
  { links: "Hornhaut", rechts: "durchsichtiger Schutz vorn am Auge" },
  { links: "Pupille", rechts: "Loch, durch das das Licht ins Auge fällt" },
  { links: "Iris", rechts: "macht die Pupille größer oder kleiner" },
  { links: "Linse", rechts: "bündelt das Licht und stellt das Bild scharf" },
  { links: "Netzhaut", rechts: "fängt das Bild auf und enthält die Sinneszellen" },
  { links: "Sehnerv", rechts: "leitet die Signale zum Gehirn" },
];
/** Denkanstoß je Karte, wenn sie einer falschen Aufgabe zugeordnet wird (nennt die richtige Aufgabe nicht) */
const AUGE_GRUND: Record<string, string> = {
  "Hornhaut": "Wo liegt die Hornhaut im Auge, und wozu soll sie dort dienen?",
  "Pupille": "Wie sieht die Pupille aus, wenn du jemandem ins Auge schaust? Denke an den schwarzen Punkt in der Mitte.",
  "Iris": "Wo liegt die Iris, und was kann sie mit dem Teil in ihrer Mitte machen?",
  "Linse": "Welche Aufgabe hat eine Linse im Fotoapparat? Was macht sie dann im Auge?",
  "Netzhaut": "Wo im Auge entsteht das Bild? Welcher Teil liegt ganz hinten?",
  "Sehnerv": "Wohin müssen die Signale vom Auge am Ende gelangen? Welcher Teil führt dorthin?",
};
const AUGE_FRAGEN: Frage[] = [
  { frage: "Wie wirkt die Pupille bei hellem Licht?", richtig: "Sie wird kleiner.", falsch: [{ text: "Sie wird größer.", grund: "Bei hellem Licht käme dann zu viel Licht ins Auge, das würde blenden." }, { text: "Sie verschwindet.", grund: "Die Pupille ist ein Loch im Auge. Sie kann kleiner werden, aber nicht verschwinden." }], hint: "Zu viel Licht würde blenden." },
  { frage: "Was macht die Pupille im dunklen Raum?", richtig: "Sie wird größer, damit mehr Licht ins Auge kommt.", falsch: [{ text: "Sie wird kleiner, damit weniger Licht ins Auge kommt.", grund: "Im Dunkeln ist ohnehin wenig Licht da. Das Auge braucht möglichst viel davon." }, { text: "Sie schließt sich ganz, damit das Auge ruht.", grund: "Dann käme gar kein Licht mehr ins Auge, und du sähest nichts." }], hint: "Im Dunkeln braucht das Auge möglichst viel Licht." },
  { frage: "Wo entsteht im Auge das Bild?", richtig: "auf der Netzhaut", falsch: [{ text: "auf der Hornhaut", grund: "Die Hornhaut ist der durchsichtige Schutz vorn. Das Licht geht hindurch." }, { text: "in der Pupille", grund: "Die Pupille ist nur ein Loch, durch das das Licht ins Auge fällt." }], hint: "Dort sitzen die Sinneszellen." },
  { frage: "Welcher Teil des Auges wirkt wie eine Sammellinse?", richtig: "die Augenlinse", falsch: [{ text: "die Iris", grund: "Die Iris macht die Pupille größer oder kleiner. Sie bündelt kein Licht." }, { text: "der Sehnerv", grund: "Der Sehnerv leitet Signale zum Gehirn. Mit dem Licht hat er nichts zu tun." }], hint: "Sie bündelt das Licht." },
  { frage: "Wie liegt das Bild auf der Netzhaut?", richtig: "umgekehrt und verkleinert", falsch: [{ text: "aufrecht und vergrößert", grund: "Das Bild auf der Netzhaut steht auf dem Kopf, wie bei einer Sammellinse." }, { text: "aufrecht und gleich groß", grund: "Das Auge bildet weit entfernte Dinge klein und umgekehrt ab." }], hint: "Wie bei einer Sammellinse mit weit entferntem Gegenstand." },
];
const AUGE_DINGE: { akk: string; dat: string }[] = [{ akk: "einen Baum", dat: "einem Baum" }, { akk: "eine Kerze", dat: "einer Kerze" }, { akk: "ein Haus", dat: "einem Haus" }, { akk: "einen Ball", dat: "einem Ball" }, { akk: "einen Vogel", dat: "einem Vogel" }, { akk: "eine Blume", dat: "einer Blume" }, { akk: "ein Auto", dat: "einem Auto" }, { akk: "eine Wolke", dat: "einer Wolke" }];

/** Stufe 2: Wirkung ableiten (nicht dieselben Zuordnungen wie in Stufe 1) */
const AUGE_WIRKUNG: { vor: string; richtig: string; nach: string; falsch: Falsch[] }[] = [
  { vor: "Ist die Pupille sehr klein, kommt ", richtig: "wenig Licht", nach: " ins Auge.", falsch: [{ text: "viel Licht", grund: "Wie viel Licht lässt ein kleines Loch durch, verglichen mit einem großen?" }, { text: "gar kein Licht", grund: "Die Pupille ist klein, aber nicht ganz zu. Kommt dann wirklich nichts mehr an?" }] },
  { vor: "Ist der Sehnerv durchtrennt, entsteht auf der Netzhaut noch ein Bild, aber das Gehirn ", richtig: "bekommt keine Signale davon", nach: ".", falsch: [{ text: "sieht das Bild trotzdem", grund: "Wohin leitet der Sehnerv die Signale? Was passiert, wenn dieser Weg unterbrochen ist?" }, { text: "kehrt das Bild wieder um", grund: "Was ist die Aufgabe des Sehnervs: Bilder drehen oder Signale weiterleiten?" }] },
  { vor: "Fehlt dem Auge die Linse, wird das Bild auf der Netzhaut ", richtig: "unscharf", nach: ".", falsch: [{ text: "schärfer", grund: "Was macht die Linse mit dem Licht, damit das Bild scharf wird? Was geschieht, wenn sie fehlt?" }, { text: "viel größer", grund: "Die Linse stellt das Bild scharf. Ändert sie auch seine Größe, wenn sie fehlt?" }] },
  { vor: "Ist die Hornhaut so trüb wie Milchglas, sieht man ", richtig: "nur verschwommene Flecken", nach: ".", falsch: [{ text: "ein ganz scharfes Bild", grund: "Kann das Licht durch Milchglas ungestört hindurchgehen? Wie sieht ein Bild dahinter aus?" }, { text: "alles heller als vorher", grund: "Lässt trübes Glas mehr Licht durch als klares?" }] },
  { vor: "Wird die Iris gelähmt und die Pupille bleibt immer ganz groß, blendet helles Licht ", richtig: "sehr stark", nach: ".", falsch: [{ text: "gar nicht", grund: "Was macht die Iris bei hellem Licht? Was geschieht, wenn sie das nicht mehr kann?" }, { text: "nur ein bisschen", grund: "Wie viel Licht lässt eine große Pupille durch, wenn es draußen sehr hell ist?" }] },
  { vor: "Ist die Netzhaut hinten im Auge beschädigt, kann das Bild dort ", richtig: "nicht richtig aufgefangen werden", nach: ".", falsch: [{ text: "besonders gut aufgefangen werden", grund: "Wo entsteht das Bild im Auge? Was bedeutet ein Schaden an dieser Stelle?" }, { text: "durch die Hornhaut hinausgehen", grund: "Das Licht ist bis zur Netzhaut gekommen. Wofür ist sie da?" }] },
];

function augeAufbau(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const teile = sample(rng, AUGE_TEILE, 4);
    const z = step("Welches Teil des Auges hat welche Aufgabe?", [optikbild({ motiv: "auge", beschriftet: true }), zuordnen(rng, teile.map((t) => ({ ...t, grund: AUGE_GRUND[t.links]! })))], "Überlege, wo das Licht ins Auge fällt und wo das Bild entsteht.", teile.map((t) => `${t.links}: ${t.rechts}`).join("\n"));
    const namen = teile.map((t) => t.links);
    const frei = AUGE_FRAGEN.filter((_, i) => !((i < 2 && namen.includes("Pupille")) || (i === 2 && namen.includes("Netzhaut")) || (i === 3 && namen.includes("Linse"))));
    const f2 = pick(rng, frei);
    return aufgabe(null, [z, frageSchritt(rng, f2)], `auge 1 ${namen.join()} ${f2.frage}`);
  }
  if (level === 2) {
    const faelle = sample(rng, AUGE_WIRKUNG, 3);
    const steps = faelle.map((f) => ({ t: "text" as const, parts: [f.vor, selectGap(rng, f.richtig, f.falsch), f.nach] }));
    return aufgabe("Was folgt daraus? Ergänze die Sätze zum Auge.", [step("Wähle jeweils das passende Wort.", steps, "Denke an den Weg des Lichts durch das Auge. Was fehlt oder ist verändert, und was bewirkt das?", faelle.map((f) => `${f.vor}${f.richtig}${f.nach}`).join("\n"))], `auge 2 ${faelle.map((f) => f.vor).join()}`);
  }
  const ding = pick(rng, AUGE_DINGE);
  const weg = [`Licht von ${ding.dat} trifft auf die Hornhaut.`, "Das Licht geht durch die Pupille.", "Die Linse bündelt das Licht.", "Auf der Netzhaut entsteht ein Bild.", "Der Sehnerv leitet die Signale zum Gehirn."];
  const o = step(`Du schaust ${ding.akk} an. Bringe den Weg des Lichts in die richtige Reihenfolge.`, [ordnen(rng, weg, "vom Gegenstand bis zum Gehirn")],
    "Das Licht muss zuerst vorn ins Auge, das Bild entsteht ganz hinten.", weg.map((w, i) => `${i + 1}. ${w}`).join("\n"));
  const f2 = pick(rng, [AUGE_FRAGEN[0]!, AUGE_FRAGEN[1]!, AUGE_FRAGEN[4]!]);
  return aufgabe(null, [o, frageSchritt(rng, f2)], `auge 3 ${ding.akk} ${f2.frage}`);
}

// ---------------------------------------------------------------------------
// 3.9 optik-spektrum

const SPEKTRUM = ["Rot", "Orange", "Gelb", "Grün", "Blau", "Violett"];
const SPEKTRUM_FRAGEN: Frage[] = [
  { frage: "Welche Farbe liegt im Regenbogen ganz außen, oben?", richtig: "Rot", falsch: ["Violett", "Grün"], hint: "Sag die Farben des Regenbogens von außen nach innen auf." },
  { frage: "Welche Farbe liegt im Regenbogen ganz innen, unten?", richtig: "Violett", falsch: ["Rot", "Gelb"], hint: "Sag die Farben des Regenbogens von außen nach innen auf. Welche kommt zuletzt?" },
  { frage: "Welche Farbe liegt im Spektrum zwischen Gelb und Blau?", richtig: "Grün", falsch: ["Rot", "Violett"], hint: "Sag die Regenbogenfarben der Reihe nach auf: Gelb, ?, Blau." },
  { frage: "Welche Farbe folgt im Spektrum auf Rot?", richtig: "Orange", falsch: ["Violett", "Blau"], hint: "Sag die Regenbogenfarben der Reihe nach auf." },
  { frage: "Was ist ein Spektrum?", richtig: "alle Farben des Lichts, von Rot bis Violett", falsch: [{ text: "ein dunkler Streifen hinter dem Prisma", grund: "Hinter dem Prisma ist es nicht dunkel, dort fällt Licht hin. Was siehst du auf dem Schirm?" }, { text: "ein Bild, das ein Spiegel von dir macht", grund: "Ein Spiegel zeigt dich selbst. Beim Spektrum geht es um Farben im Licht." }], hint: "Was siehst du auf dem Schirm hinter einem Prisma?" },
  { frage: "Welche Farbe liegt im Spektrum direkt neben Violett?", richtig: "Blau", falsch: ["Rot", "Gelb"], hint: "Sag die Regenbogenfarben der Reihe nach auf. Welche steht vor Violett?" },
];
const PRISMA_FRAGEN: Frage[] = [
  { frage: "Weißes Licht fällt auf ein Prisma. Was entsteht dahinter?", richtig: "ein farbiges Band, das Spektrum", falsch: [{ text: "ein weißer Punkt auf dem Schirm", grund: "Das Prisma lenkt die Farben unterschiedlich stark ab, dadurch fächern sie sich auf." }, { text: "ein schwarzer Streifen dahinter", grund: "Das Prisma verschluckt das Licht nicht. Es lenkt es nur ab." }], hint: "Das Prisma zerlegt das Licht." },
  { frage: "Was zeigt der Versuch mit dem Prisma über weißes Licht?", richtig: "Weißes Licht besteht aus verschiedenen Farben.", falsch: [{ text: "Weißes Licht besteht nur aus einer Farbe.", grund: "Dann käme aus dem Prisma auch nur eine Farbe heraus." }, { text: "Das Prisma erzeugt die Farben selbst.", grund: "Das Glas des Prismas ist farblos. Die Farben sind schon im weißen Licht." }], hint: "Überlege: Stecken die Farben schon im Licht, oder entstehen sie erst im Glas?" },
  { frage: "Welche Farbe wird im Prisma am stärksten vom ursprünglichen Weg abgelenkt?", richtig: "Violett", falsch: [{ text: "Rot", grund: "Welche Farbe liegt am anderen Ende des Spektrums?" }, { text: "Gelb", grund: "Gelb liegt in der Mitte des Spektrums. Welche Farben liegen an den Enden?" }], hint: "Rot und Violett liegen an den beiden Enden des Spektrums. Eine der beiden wird am stärksten abgelenkt." },
  { frage: "Welche Farbe wird im Prisma am schwächsten abgelenkt?", richtig: "Rot", falsch: [{ text: "Violett", grund: "Welche Farbe liegt am anderen Ende des Spektrums?" }, { text: "Blau", grund: "Blau liegt nah bei Violett. Welche Farbe liegt am entgegengesetzten Ende?" }], hint: "Rot und Violett liegen an den beiden Enden des Spektrums. Eine der beiden wird am schwächsten abgelenkt." },
  { frage: "Warum entsteht beim Prisma ein farbiges Band?", richtig: "Die Farben im weißen Licht werden verschieden stark gebrochen.", falsch: [{ text: "Das Glas des Prismas ist bunt und färbt das Licht.", grund: "Das Glas ist farblos. Die Farben stecken schon im weißen Licht." }, { text: "Das Licht wird im Prisma wie an einem Spiegel zurückgeworfen.", grund: "Beim Spiegeln wird das Licht zurückgeworfen. Das Prisma lenkt es beim Durchgang ab." }], hint: "Denke an die Farben im weißen Licht und daran, was am Glas mit dem Licht geschieht." },
  { frage: "Du schickst grünes Licht durch ein Prisma. Was siehst du?", richtig: "Es bleibt grün, es wird nur abgelenkt.", falsch: [{ text: "Es wird weiß und heller als vorher.", grund: "Grünes Licht wird beim Prisma nicht heller oder weiß." }, { text: "Es zerfällt in alle Regenbogenfarben.", grund: "Grünes Licht enthält nur grün. Es gibt nichts, was sich weiter zerlegen ließe." }], hint: "Aus wie vielen Farben besteht grünes Licht?" },
  { frage: "Wo kannst du ein Spektrum noch sehen?", richtig: "im Regenbogen bei Sonne und Regen", falsch: [{ text: "im Schatten eines großen Baumes", grund: "Ein Schatten ist nur dunkel. Das Licht wird dort nicht in Farben zerlegt." }, { text: "in jedem Spiegel im Bad", grund: "Ein ebener Spiegel wirft das Licht zurück und zerlegt es nicht." }], hint: "Denke an Regen und Sonne." },
  { frage: "Was passiert, wenn das Licht eines Prismas auf einem Schirm aufgefangen wird?", richtig: "Es entsteht ein Streifen mit den Regenbogenfarben.", falsch: [{ text: "Es entsteht ein heller weißer Fleck, wie ohne Prisma.", grund: "Das Prisma zerlegt das Licht, es bleibt nicht weiß." }, { text: "Es entsteht ein schwarzer Streifen ohne Farben.", grund: "Der Schirm wird beleuchtet, nicht verdunkelt." }], hint: "Was passiert mit den Farben des weißen Lichts im Prisma?" },
];
const REGENBOGEN: { aussage: string; richtig: boolean; frage?: string }[] = [
  { aussage: "Regentropfen zerlegen das Sonnenlicht in Farben.", richtig: true }, { aussage: "Die Sonne steht hinter dir, wenn du einen Regenbogen siehst.", richtig: true },
  { aussage: "Man braucht Sonnenlicht und Regentropfen gleichzeitig.", richtig: true }, { aussage: "Rot liegt im Regenbogen außen.", richtig: true },
  { aussage: "Der Regenbogen ist ein fester Bogen am Himmel, zu dem man hinlaufen kann.", richtig: false, frage: "Wo wäre der Fuß des Regenbogens, wenn du hinläufst? Hängt der Bogen am Himmel fest?" }, { aussage: "Die Tropfen färben das Licht ein.", richtig: false, frage: "Wo kommen die Farben her, wenn schon ein Prisma weißes Licht in Farben zerlegt?" },
  { aussage: "Violett liegt im Regenbogen außen, oben.", richtig: false, frage: "Sag die Farben des Regenbogens von außen nach innen auf. An welcher Stelle steht Violett?" }, { aussage: "Ein Regenbogen entsteht bei jedem Regen, auch ohne Sonne.", richtig: false, frage: "Woher kommt das Licht, das die Tropfen in Farben zerlegen?" },
];
const SPEKTRUM_FAELLE: RechtFall[] = [
  { thema: "Prisma", richtig: "Das Prisma zerlegt das weiße Licht in seine Farben.", falsch: "Das Prisma färbt das weiße Licht ein.", grund: "Die Farben stecken schon im weißen Licht, das Prisma trennt sie.", falscheGruende: [{ text: "Das Glas des Prismas ist bunt und färbt das Licht ein.", grund: "Das Glas ist klar. Wo stecken die Farben, bevor das Licht ins Prisma fällt?" }, { text: "Das Prisma erzeugt neue Farben aus dem Nichts.", grund: "Was sieht man, wenn weißes Licht hineinfällt, und was, wenn ein farbiges Licht hineinfällt?" }], irrtum: "Wie sieht das Licht vor dem Prisma aus und wie danach? Was kann das Prisma damit gemacht haben?" },
  { thema: "Regenbogen", richtig: "Ein Regenbogen entsteht, wenn Sonnenlicht in Regentropfen in Farben zerlegt wird.", falsch: "Ein Regenbogen ist ein farbiges Band, das fest am Himmel hängt.", grund: "Die Tropfen wirken wie kleine Prismen.", falscheGruende: [{ text: "Der Regen bringt Farbe aus den Wolken mit.", grund: "Aus Wolken fällt Wasser ohne Farbe. Woher kommen die Farben des Spektrums?" }, { text: "Die Tropfen leuchten selbst in allen Farben.", grund: "Tropfen leuchten nicht von selbst. Was braucht ein Regenbogen außer dem Regen?" }], irrtum: "Kannst du zu einem Regenbogen hinlaufen und ihn anfassen? Wo wäre sein Ende?" },
  { thema: "Weißes Licht", richtig: "Weißes Licht ist ein Gemisch aus allen Spektralfarben.", falsch: "Weißes Licht besteht nur aus einer weißen Farbe.", grund: "Mit einem Prisma kann man es in viele Farben zerlegen.", falscheGruende: [{ text: "Weißes Licht gibt es gar nicht, weil Licht immer farbig ist.", grund: "Die Sonne scheint weiß. Was zeigt das Prisma darüber?" }, { text: "Weiß ist keine Farbe, sondern eine Sorte Dunkelheit.", grund: "Dunkelheit heißt: kein Licht. Ist weißes Licht hell oder dunkel?" }], irrtum: "Was kommt aus dem Prisma heraus, wenn weißes Licht hineinfällt? Eine Farbe oder mehrere?" },
];

function spektrum(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const n = pick(rng, [4, 5]);
    const start = Math.floor(rng() * (SPEKTRUM.length - n + 1));
    const teil = SPEKTRUM.slice(start, start + n);
    const rueck = rng() < 0.5;
    const folge = rueck ? [...teil].reverse() : teil;
    const o = step(`Bringe die Regenbogenfarben in die richtige Reihenfolge, von ${folge[0]} bis ${folge[n - 1]}.`, [ordnen(rng, folge, `von ${folge[0]} bis ${folge[n - 1]}`)],
      "Sag die Farben des Regenbogens von außen nach innen auf. Welche liegt ganz außen, welche ganz innen?", `${folge.join(", ")}. Im Regenbogen liegt von außen nach innen die Reihenfolge Rot, Orange, Gelb, Grün, Blau, Violett vor.`);
    const f2 = pick(rng, [SPEKTRUM_FRAGEN[4]!, PRISMA_FRAGEN[6]!]);
    return aufgabe(null, [o, frageSchritt(rng, f2)], `spektrum 1 ${start} ${n} ${rueck} ${f2.frage}`);
  }
  if (level === 2) {
    const qs = sample(rng, PRISMA_FRAGEN.filter((q) => !q.frage.startsWith("Wo kannst du")), 2);
    return aufgabe("Weißes Licht fällt durch ein Prisma.", qs.map((q) => frageSchritt(rng, q)), `spektrum 2 ${qs.map((q) => q.frage).join(" ")}`);
  }
  const aussagen = shuffled(rng, [...sample(rng, REGENBOGEN.filter((x) => x.richtig), 2), ...sample(rng, REGENBOGEN.filter((x) => !x.richtig), 2)]);
  const multi = step("Welche Aussagen über den Regenbogen stimmen? Tippe alle richtigen an.", [{ t: "choice", multiple: true, options: aussagen.map((x) => x.aussage), answer: aussagen.flatMap((x, i) => (x.richtig ? [i] : [])), mistakes: aussagen.flatMap((x, i) => (x.frage ? [{ option: i, message: x.frage }] : [])) }],
    "Denke an Regentropfen, Sonne und Prisma.", `Richtig: ${aussagen.filter((x) => x.richtig).map((x) => x.aussage).join(" ")}`);
  const fall = pick(rng, SPEKTRUM_FAELLE);
  return aufgabe(null, [multi, ...werHatRecht(rng, fall)], `spektrum 3 ${aussagen.map((x) => x.aussage).join()} ${fall.thema}`);
}

// ---------------------------------------------------------------------------

export const phy5OptikBlocks: BlockDef[] = [
  ...phy5OptikLichtBlocks,
  ...phy5OptikSpiegelBlocks,
  ...phy5OptikLochBlocks,
  ...phy5OptikLinseBlocks,
  block("optik-lichtquellen", lichtquellen),
  block("optik-sehen", sehen),
  block("optik-schatten-entstehung", schattenEntstehung),
  block("optik-schatten-groesse", schattenGroesse),
  block("optik-kernschatten", kernschatten),
  block("optik-schatten-alltag", schattenAlltag),
  block("optik-mond-phasen", mondPhasen),
  block("optik-finsternis", finsternis),
  block("optik-reflexion-streuung", reflexionStreuung),
  block("optik-reflexionsgesetz", reflexionsgesetz),
  block("optik-spiegelbild", spiegelbild),
  block("optik-brechung-erkennen", brechungErkennen),
  block("optik-brechung-richtung", brechungRichtung),
  block("optik-loch-bild", lochBild),
  block("optik-linse-arten", linseArten),
  block("optik-linse-bildeigenschaften", linseBild),
  block("optik-auge-aufbau", augeAufbau),
  block("optik-spektrum", spektrum),
];
