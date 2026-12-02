// Datenschutz-Selbsttest für jeden KI-Freitext (Plan: docs/physik/PLAN-FREITEXT-KI.md, „Datenschutz“), läuft in `npm run test:content`:
//  1. Der Vorfilter hält persönliche Angaben zurück (Positivbeispiele) und lässt normale Antworten durch (Negativbeispiele, keine Fehlalarme).
//  2. Er greift in allen drei Aufgaben: „Nenne ein Gerät“ (lokaleBeurteilung), „Sag es in einem Satz“ und „Wo ist die Energie geblieben?“ (satzVorfilter).
//  3. Jeder Knoten mit KI-Freitext (alle Übungen, Stufen, mehrere Seeds) zeigt mit dem echten Baustein den festen Hinweis (Teil Oberfläche in ../ui/freitextDatenschutz.selftest.ts).
// Der Server-Teil (Aufruf an die KI ohne Benutzername und Kennung, Server-Vorfilter) steht in server/tests/ki-satz.test.ts.
import { enthaeltPersoenliches, KI_HINWEIS, TEXT_PERSOENLICH } from "./physik/freitext-datenschutz";
import { lokaleBeurteilung } from "./physik/freitext";
import { satzVorfilter } from "./physik/satz-vorfilter";
import { blockDefs } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import type { FreitextGap } from "./types";

type Fail = (where: string, message: string) => void;

/** Texte mit persönlichen Angaben: müssen zurückgehalten werden */
export const PERSOENLICH: readonly string[] = [
  "Ich heiße Anna.", "ich heisse Tim und der Föhn macht Wärme", "Mein Name ist Lena Müller", "mein name ist max", "Ich wohne in Hannover", "wohne in Braunschweig",
  "Wir wohnen in der Lindenstraße 12", "Hauptstr. 3a", "Bahnhofstraße 5", "Meine Adresse ist Am Markt 5", "anna.mueller@example.de", "Schreib mir: max@schule.de", "max (at) web de",
  "Meine Handynummer ist 0151 23456789", "Ruf an unter 0511/123456", "+49 511 1234567", "Ich bin am 12.03.2013 geboren", "Mein Geburtstag ist am 3.5.", "geboren am 4. 6. 2012",
  "Ich bin 12 Jahre alt", "Ich gehe in die 7b", "Ich bin in der Klasse 7a", "Klasse 7c", "Meine Schule ist die Musterschule", "Meine Mutter heißt Sabine", "Mein Bruder benutzt den Föhn",
  "meine Freundin Mia hat einen Föhn", "Ich bin Jonas", "Ich bin ein Junge", "Unser Lehrer sagt das", "Mein Opa wohnt in Celle",
];

/** normale Antworten und Gerätenamen: dürfen nie als persönlich gelten (keine Fehlalarme) */
export const HARMLOS: readonly string[] = [
  "Föhn", "Wasserkocher", "Haartrockner", "Die Energie geht an die Umgebung.", "Der Föhn nimmt elektrische Energie auf und wandelt sie in thermische Energie und Bewegungsenergie um.",
  "Die Energie ist jetzt Wärme in der Luft und im Boden.", "Der Flummi ist wärmer geworden.", "Die Glühlampe macht aus Strom Licht und nebenbei Wärme.", "Ich glaube, die Energie ist in der Umgebung.",
  "Ich bin mir nicht sicher, aber ich denke an Wärme.", "Ich denke, der Ton verklingt.", "Beim Bremsen werden die Bremsen und die Reifen warm.", "Die Energie kann nicht verschwinden.",
  "Der Ventilator macht Wind und ist laut.", "In der Schule hängt eine Glocke.", "Das Pendel schwingt hin und her und bleibt stehen.", "Der Fahrraddynamo erzeugt Strom aus Bewegung.",
  "Die Kerze auf der Geburtstagstorte brennt.", "Das Handy braucht einen Akku.", "Der Gasherd verbrennt Gas.", "Die Solarzelle liefert 5 Watt.", "Der Wagen rollt 3 Meter weit.",
  "Der Lautsprecher spielt Musik.", "Die Skaterin fährt in der Halfpipe.", "Mit 100 Joule kommt man nicht weit.", "Der Föhn wird warm, weil Strom fließt.", "Die Bewegungsenergie wurde zu thermischer Energie.",
  "Das Licht trifft die Wände.", "Dort wohnt niemand, es ist nur eine Lampe.", "Strom, Wärme", "Der Mixer und der Toaster",
];

export function runFreitextDatenschutzSelftest(fail: Fail) {
  const w = "Datenschutz";
  if (!/^Deine Antwort prüft eine KI\. Schreib keine Namen und nichts über dich oder andere Menschen\.$/.test(KI_HINWEIS)) fail(w, "Wortlaut des Hinweises weicht vom Plan ab");
  if (TEXT_PERSOENLICH !== "Schreib bitte keine persönlichen Angaben.") fail(w, "Wortlaut der Rückmeldung weicht vom Plan ab");
  for (const text of PERSOENLICH) if (!enthaeltPersoenliches(text)) fail(w, `persönliche Angabe nicht erkannt: „${text}“`);
  for (const text of HARMLOS) if (enthaeltPersoenliches(text)) fail(w, `Fehlalarm bei „${text}“`);

  // Satz-Aufgaben (A und B)
  for (const text of PERSOENLICH) {
    const r = satzVorfilter(text);
    if (r.ok || r.hinweis === undefined) fail(w, `satzVorfilter lässt „${text}“ durch`);
    else if (r.code !== "persoenlich" && r.code !== "unsinn" && r.code !== "zu_lang") fail(w, `satzVorfilter: falscher Grund ${r.code} bei „${text}“`);
    else if (r.code === "persoenlich" && r.hinweis !== TEXT_PERSOENLICH) fail(w, "satzVorfilter: falscher Hinweistext");
  }
  // zu kurze Texte („Föhn“, „Strom, Wärme“) hält der Satz-Vorfilter als „unfertig“ zurück: das ist kein Datenschutz-Fehlalarm
  for (const text of HARMLOS) { const r = satzVorfilter(text); if (!r.ok && r.code !== "unfertig") fail(w, `satzVorfilter: Fehlalarm bei „${text}“`); }

  // „Nenne ein Gerät“: der Filter greift vor Liste und Server (Hinweis ohne Versuch), Gerätenamen laufen wie bisher
  const def = blockDefs.find((d) => d.id === "geraet-nennen");
  const node = def ? (generateTask(def, 1, createRng(1001)).steps[0].content.find((c) => c.t === "freitext") as { draw: FreitextGap } | undefined)?.draw : undefined;
  if (!node) fail(w, "„Nenne ein Gerät“ erzeugt keinen Freitext-Knoten");
  else {
    for (const text of PERSOENLICH) {
      const r = lokaleBeurteilung(node, { text });
      if (r.art !== "hinweis") fail(w, `Nenne ein Gerät: „${text}“ geht weiter (${r.art})`);
      else if (r.warned !== undefined) fail(w, `Nenne ein Gerät: „${text}“ merkt sich ein Wort`);
    }
    for (const text of ["Föhn", "Haartrockner", "Wasserkocher", "Toaster", "Akkuschrauber", "Heizlüfter"]) {
      const r = lokaleBeurteilung(node, { text });
      if (r.art !== "urteil") fail(w, `Nenne ein Gerät: Fehlalarm bei „${text}“`);
    }
  }
}

export async function runFreitextDatenschutzUi(fail: Fail) {
  // Oberfläche: eigene Datei neben den Ansichten; der Pfad steht in einer Variablen, damit der Server-Build (ohne DOM) sie nicht mitliest
  const pfad = "../ui/freitextDatenschutz.selftest";
  const modul = (await import(pfad)) as { runDatenschutzUi(fail: Fail, seeds?: number): { knoten: number; bloecke: string[] } };
  const erg = modul.runDatenschutzUi(fail);
  if (erg.knoten < 100) fail("Datenschutz-Hinweis", `nur ${erg.knoten} Knoten mit KI-Freitext geprüft`);
  for (const id of ["geraet-nennen", "satz-wandler", "energie-geblieben"]) if (!erg.bloecke.includes(id)) fail("Datenschutz-Hinweis", `Übung ${id} wurde nicht geprüft`);
  return erg;
}

// Aufruf als eigenes Skript: tsx --import ../../packages/luecken/src/logic/css-stub.mjs src/content/freitext-datenschutz.selftest.ts
const errors: string[] = [];
const fail: Fail = (where, message) => errors.push(`${where}: ${message}`);
runFreitextDatenschutzSelftest(fail);
const erg = await runFreitextDatenschutzUi(fail);
if (errors.length) { console.log(`✗ ${errors.length} Fehler beim Datenschutz:\n  ` + errors.slice(0, 60).join("\n  ")); process.exit(1); }
console.log(`✓ Datenschutz: Vorfilter (${PERSOENLICH.length} Beispiele zurückgehalten, ${HARMLOS.length} ohne Fehlalarm), Hinweis in ${erg.knoten} gerenderten Knoten (${erg.bloecke.join(", ")})`);
