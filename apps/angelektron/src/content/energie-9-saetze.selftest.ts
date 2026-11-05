// Selbsttest „Sag es in einem Satz“ (A) und „Wo ist die Energie geblieben?“ (B) (blocks/energie-9-saetze.ts, physik/satz-wissen.ts, physik/kisatz.ts),
// von selftest.ts aufgerufen:
//  Katalog:    A in Abschnitt 1.2, B in Abschnitt 1.5
//  Aufgaben:   ein Satz-Feld je Aufgabe, gültige Aufgabe (der Server baut die Musterlösung daraus), Bausteine mit der Musterlösung darin
//  Rückfall:   Satzbausteine sind lösbar (Musterwahl richtig), falsche Wahl ist falsch, unvollständig ist leer, nie ein Urteil ohne alle Lücken
//  Prüfung:    Urteil richtig/falsch/unklar wird nur gelesen; unklar ist nie ein Fehler (kein Versuch); leer ist leer
//  Texte:      keine verbotenen Wörter, keine Gedankenstriche
import { existsSync } from "node:fs";
import { checkGap, checkStep, collectGaps, solutionInput, stepStatus, type AnyGap } from "./check";
import { blockDefs, books } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { FORBIDDEN } from "./blocks/energie-45-util";
import { WANDLER_1, WANDLER_2, WANDLER_3, SZENEN_STUFEN, BILD_ZU_GERAET } from "./blocks/energie-9-saetze";
import { TEXT_UNKLAR, checkKisatz, kisatzLoesung, wahlEingabe } from "./physik/kisatz";
import { SZENEN, aufgabeGueltig, istWaermeSzene, luckenAnzahl, musterVon, merkmaleAusWahl, musterWahl, ortSatz, satzAusWahl, szeneVonKennung, vergleiche } from "./physik/satz-wissen";
import type { GapInput, KisatzGap, Task } from "./types";

type Fail = (where: string, message: string) => void;
type KisatzInput = Extract<GapInput, { kind: "kisatz" }>;

const nodesOf = (task: Task): KisatzGap[] => task.steps.flatMap((s) => s.content.flatMap((c) => (c.t === "kisatz" ? [c.draw] : [])));
const strings = (node: unknown, out: string[] = []): string[] => {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => strings(item, out));
  else if (node && typeof node === "object") Object.values(node).forEach((item) => strings(item, out));
  return out;
};

export function runSaetzeSelftest(fail: Fail, seeds = 40) {
  const w = "Sätze (A und B)";
  const ids = [["satz-wandler", "1.2"], ["energie-geblieben", "1.5"]] as const;
  for (const [id, nummer] of ids) {
    const def = blockDefs.find((d) => d.id === id);
    if (!def) { fail(w, `${id}: Übung fehlt`); continue; }
    if (def.levels.length !== 3) fail(w, `${id}: nicht alle drei Stufen`);
    const section = books.flatMap((b) => b.chapters.flatMap((c) => c.sections)).find((s) => s.blocks.some((b) => b.id === id));
    if (!section) fail(w, `${id}: steht in keinem Abschnitt des Katalogs`);
    else if (section.number !== nummer) fail(w, `${id}: Katalog-Abschnitt ${section.number} statt ${nummer}`);
    const seen = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let n = 1; n <= seeds; n++) {
        const where = `${w} ${id} Stufe ${level} Seed ${n}`;
        let task: Task;
        try { task = generateTask(def, level, createRng(level * 1000 + n)); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
        seen.add(task.key);
        const nodes = nodesOf(task);
        if (nodes.length !== 1) { fail(where, `${nodes.length} Satz-Felder statt 1`); continue; }
        const node = nodes[0];
        const aufgabe = aufgabeGueltig(node.aufgabe);
        if (!aufgabe || JSON.stringify(aufgabe) !== JSON.stringify(node.aufgabe)) { fail(where, "Aufgabe ist für den Server nicht gültig"); continue; }
        if (aufgabe.art !== (id === "satz-wandler" ? "wandler" : "erhaltung")) fail(where, "falsche Art");
        if (aufgabe.art === "wandler") {
          const liste = level === 1 ? WANDLER_1 : level === 2 ? WANDLER_2 : WANDLER_3;
          if (!(liste as readonly string[]).includes(aufgabe.kennung)) fail(where, "Gerät gehört nicht zur Stufe");
          if ((level === 3) !== !!aufgabe.mitUmgebung) fail(where, "mitUmgebung nur auf Stufe 3");
          const bild = BILD_ZU_GERAET[aufgabe.kennung];
          if (bild !== undefined && !existsSync(new URL(`../../public/bilder/${bild}.webp`, import.meta.url))) fail(where, `Bild ${bild} fehlt unter public/bilder`);
        } else if (!(SZENEN_STUFEN[level] as readonly string[]).includes(aufgabe.kennung)) fail(where, "Szene gehört nicht zur Stufe");
        // Bausteine enthalten die Musterlösung, die Wahl ist lösbar
        const muster = musterVon(aufgabe);
        const b = node.bausteine;
        if (b.art !== aufgabe.art) fail(where, "Bausteine passen nicht zur Art");
        if (b.art === "wandler" && muster.art === "wandler") {
          if (!b.aufnahme.includes(muster.eingang) || b.aufnahme.length !== 4) fail(where, "Baustein Aufnahme: Muster fehlt oder nicht vier Karten");
          if (!muster.ziel.every((z) => b.abgabe.includes(z))) fail(where, "Baustein Abgabe: Muster fehlt");
          if (muster.mitUmgebung && !muster.umgebung.every((u) => (b.umgebung ?? []).includes(u))) fail(where, "Baustein Umgebung: Muster fehlt");
          if (new Set([...b.aufnahme, ...b.abgabe]).size < 4) fail(where, "zu wenige verschiedene Bausteine");
        }
        if (b.art === "erhaltung" && muster.art === "erhaltung") {
          if (!muster.pflicht.every((f) => b.arten.includes(f)) || new Set(b.arten).size !== b.arten.length) fail(where, "Baustein Energieart: Muster fehlt oder doppelt");
          if (!istWaermeSzene(muster)) {
            if (b.orte.length !== 0 || luckenAnzahl(aufgabe) !== 1) fail(where, "Energie bleibt gespeichert: eine Lücke, kein Ortsbaustein erwartet");
          } else if (muster.orte) {
            if (b.orte.length !== 4 || !b.orte.includes("umgebung") || !b.orte.includes("weg") || !b.orte.includes(muster.orte[0])) fail(where, "Baustein Ort (genau): richtiger Ort, Umgebung, nirgends und ein falscher Ort erwartet");
            if (b.orte.some((o) => o !== "umgebung" && o !== "weg" && o !== muster.orte![0] && muster.orte!.includes(o as never))) fail(where, "Baustein Ort: nur ein richtiger Ort darf dabei sein");
          } else if (b.orte.length !== 3 || !b.orte.includes("umgebung")) fail(where, "Baustein Ort: drei Orte mit der Umgebung erwartet");
        }
        const richtig = kisatzLoesung(node);
        if (richtig.ruling?.v !== "richtig" || richtig.ruling.src !== "auswahl") fail(where, "Musterwahl ergibt kein richtiges Urteil");
        const step = task.steps[0];
        const gaps = collectGaps(step) as AnyGap[];
        if (stepStatus(checkStep(step, gaps.map(solutionInput))) !== "ok") fail(where, "Musterlösung nicht richtig");
        if (stepStatus(checkStep(step, [{ kind: "kisatz", text: "  " }])) !== "incomplete") fail(where, "leeres Feld nicht „leer“");
        // jede einzelne falsche Wahl in einer Lücke ist falsch (oder bei mehreren Zielen: höchstens richtig, wenn sie ebenfalls ein Muster ergibt)
        const wahl = musterWahl(aufgabe);
        if (wahl.length !== luckenAnzahl(aufgabe)) fail(where, "Zahl der Lücken stimmt nicht");
        const optionen = (i: number): string[] => (b.art === "erhaltung" ? (i === 0 ? b.arten : b.orte) : i === 0 ? b.aufnahme : muster.art === "wandler" && i <= muster.ziel.length ? b.abgabe : (b.umgebung ?? []));
        let richtigeKombis = 0, kombis = 0;
        const gehe = (i: number, aktuell: string[]) => {
          if (i === wahl.length) {
            kombis++;
            const m = merkmaleAusWahl(aufgabe, aktuell);
            const v = m ? vergleiche(aufgabe, m).v : "leer";
            const status = checkKisatz(node, wahlEingabe(node, aktuell)).status;
            if ((v === "richtig") !== (status === "ok")) fail(where, `Wahl ${aktuell.join("+")}: Urteil und Prüfung widersprechen sich`);
            if (v === "richtig") richtigeKombis++;
            return;
          }
          for (const o of optionen(i)) gehe(i + 1, [...aktuell, o]);
        };
        if (n <= 3) {
          gehe(0, []);
          if (richtigeKombis < 1) fail(where, "Rückfall: keine Wahl ist richtig");
          if (aufgabe.art === "erhaltung" && richtigeKombis !== 1) fail(where, `Rückfall: ${richtigeKombis} richtige Wahlen statt genau einer`);
          if (richtigeKombis === kombis) fail(where, "Rückfall: jede Wahl ist richtig");
        }
        // unvollständige Wahl: leer, nie ein Urteil
        const teil = wahlEingabe(node, wahl.map((x, i) => (i === 0 ? x : null)));
        if (wahl.length > 1 && (teil.ruling || checkKisatz(node, teil).status !== "empty")) fail(where, "unvollständige Wahl ergibt ein Urteil");
        // Texte
        for (const text of strings([task.intro, task.steps])) {
          const hit = FORBIDDEN.exec(text);
          if (hit) fail(where, `verbotenes Wort „${hit[0]}“`);
          if (/—|\s[–-]\s/.test(text)) fail(where, `Gedankenstrich in „${text.slice(0, 60)}“`);
        }
      }
    }
    if (seen.size < 100) fail(w, `${id}: nur ${seen.size} verschiedene Aufgaben in ${seeds * 3} Starts`);
  }

  // Wo ist die Energie geblieben? Stufe 2 und 3 mischen Wärme-Szenen (Ort genau) mit Szenen, in denen die Energie gespeichert bleibt; Stufe 1 bleibt bei der Wärme
  {
    const def = blockDefs.find((d) => d.id === "energie-geblieben")!;
    for (const level of [1, 2, 3] as const) {
      const arten = new Set<string>();
      for (let n = 1; n <= 60; n++) {
        const node = nodesOf(generateTask(def, level, createRng(level * 1000 + n)))[0];
        arten.add(istWaermeSzene(szeneVonKennung(node.aufgabe.kennung)!) ? "waerme" : "bleibt");
      }
      if (level === 1 && arten.has("bleibt")) fail(w, "energie-geblieben Stufe 1: nur Wärme-Szenen erwartet");
      if (level > 1 && arten.size !== 2) fail(w, `energie-geblieben Stufe ${level}: Wärme-Szenen und Szenen ohne Wärme gemischt erwartet`);
    }
  }

  // Szenen: jede hat Muster, Rückmeldungen für falsche Energiearten und kommt in einer Stufe vor
  for (const s of SZENEN) {
    if (!Object.values(SZENEN_STUFEN).some((liste) => (liste as readonly string[]).includes(s.kennung))) fail(w, `Szene ${s.kennung} kommt in keiner Stufe vor`);
    const stufe = ([1, 2, 3] as const).find((l) => (SZENEN_STUFEN[l] as readonly string[]).includes(s.kennung))!;
    if (istWaermeSzene(s)) {
      if (stufe === 1 && s.orte) fail(w, `Szene ${s.kennung}: Stufe 1 braucht keinen genauen Ort`);
      if (stufe > 1 && (!s.orte || s.orte.length < 2 || !s.wo)) fail(w, `Szene ${s.kennung}: Stufe ${stufe} braucht genaue Orte (orte) und wo`);
      if (s.orte && s.orte.includes("umgebung" as never)) fail(w, `Szene ${s.kennung}: „Umgebung“ ist kein genauer Ort`);
    } else {
      if (stufe === 1) fail(w, `Szene ${s.kennung}: ohne Wärme gehört nicht in Stufe 1`);
      if (s.pflicht.length !== 1 || !s.nicht.thermisch) fail(w, `Szene ${s.kennung}: eine Energieart und eine Rückmeldung zur Wärme erwartet`);
      if (s.orte) fail(w, `Szene ${s.kennung}: ohne Wärme braucht keinen Ort`);
    }
    // Satzbausteine: jede Wahl lässt sich als Satz schreiben, ohne Gedankenstrich
    for (const o of s.orte ?? []) if (/—|\s–\s/.test(ortSatz(s, o))) fail(w, `Szene ${s.kennung}: Gedankenstrich im Ort`);
    if (/—|\s–\s/.test(satzAusWahl({ art: "erhaltung", kennung: s.kennung }, [s.pflicht[0], ...(istWaermeSzene(s) ? [s.orte ? s.orte[0] : "umgebung"] : [])]))) fail(w, `Szene ${s.kennung}: Gedankenstrich im Satz`);
    for (const text of Object.values(s.nicht)) if (/—|\s–\s|verbraucht|verloren/.test(text ?? "")) fail(w, `Szene ${s.kennung}: Text „${text}“`);
    if (/—|\s–\s/.test(s.fuehle)) fail(w, `Szene ${s.kennung}: Gedankenstrich`);
  }

  // Prüfung mit festem Urteil
  const def = blockDefs.find((d) => d.id === "satz-wandler")!;
  const node = nodesOf(generateTask(def, 1, createRng(1001)))[0];
  const v = (input: KisatzInput) => checkGap(node, input);
  const eingabe = (ruling: KisatzInput["ruling"]): KisatzInput => ({ kind: "kisatz", text: "Der Föhn macht Wärme.", ruling });
  if (v(eingabe({ v: "richtig", src: "ki" })).status !== "ok") fail(w, "Urteil richtig wird nicht gelesen");
  const f = v(eingabe({ v: "falsch", src: "ki", text: "Was nimmt der Föhn auf?" }));
  if (f.status !== "error" || (f as { message?: string }).message !== "Was nimmt der Föhn auf?") fail(w, "Urteil falsch: Rückmeldung fehlt");
  const u = v(eingabe({ v: "unklar", src: "ki" }));
  if (u.status !== "open" || (u as { message?: string }).message !== TEXT_UNKLAR) fail(w, "unklar ist kein „open“ (kein Versuch)");
  if (v({ kind: "kisatz", text: "" }).status !== "empty") fail(w, "leerer Text nicht „empty“");
}
