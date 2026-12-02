// Selbsttest der Übung kette-bauen (Lückenart kettenbau), von selftest.ts aufgerufen:
//  alle Stufen:  Die Musterlösung gehört zu den berechneten Lösungen; Ablenker kommen in keiner Lösung vor; die Prüfung erkennt genau die
//                berechneten Lösungen (Zufallsbelegungen: richtig ⇔ in der Lösungsliste); ein Speicher liegt nur als Paar nebeneinander;
//                keine Karte mit zwei Ausgängen (Kerze, Föhn, Fernseher), der Föhn nur im Zieltext; Texte ohne Gedankenstrich und ohne verbotene Wörter
//  Stufe 1:      ein freies Kästchen, drei Karten im Vorrat, genau eine Lösung; jeder Ablenker passt nur auf einer Seite, beide Seiten kommen vor
//  Stufe 2:      zwei freie Kästchen, fünf Karten, ein Speicher als Ablenker, Motor und Generator (Gegenstücke) liegen im Vorrat, genau eine Lösung
//  Stufe 3a:     Doppelplatz in der Mitte, Speicher als Paar in der Musterlösung, genau eine Lösung
//  Stufe 3b:     leere Plätze werden übersprungen (alle Lösungen sind richtig, auch mit verdeckten Pfeilen), höchstens zwei Wandler, ein Speicher zählt als ein Wandler
//  Prüfung:      Fehler je Platz und je Pfeil (Eingang, Ausgang, Pfeil, Speicherart, zu viele Wandler), die erste Meldung verrät nicht die Lösung
import { checkGap, collectGaps, type AnyGap } from "./check";
import { blockDefs } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { ALLE_KARTEN, AKKU, BATTERIE } from "./blocks/energie-7-kettenbau";
import { FORBIDDEN } from "./blocks/energie-45-util";
import {
  checkKettenbauGap, kettenEntfernen, kettenGlieder, kettenLeer, kettenLoesungen, kettenPfeilAuto, kettenPfeile, kettenPfeilSichtbar, kettenPlatzieren, kettenProbleme, kettenVoll,
} from "./physik/kettencheck";
import type { EnergyForm, KettenbauGap, Task } from "./types";

type Fail = (where: string, message: string) => void;

const SEEDS = 60;
const seedOf = (level: number, n: number) => level * 1000 + n;
const same = (a: readonly (string | null)[], b: readonly (string | null)[]) => a.length === b.length && a.every((v, i) => v === b[i]);

function gapOf(task: Task): { gap: KettenbauGap; startText: string; zielText: string }[] {
  const out: { gap: KettenbauGap; startText: string; zielText: string }[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      const n = node as { t?: string; draw?: KettenbauGap; startText?: string; zielText?: string };
      if (n.t === "kettenbau" && n.draw) out.push({ gap: n.draw, startText: n.startText ?? "", zielText: n.zielText ?? "" });
      else Object.values(node).forEach(walk);
    }
  };
  walk(task.steps.map((s) => s.content));
  return out;
}

const strings = (node: unknown, out: string[] = []): string[] => {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => strings(item, out));
  else if (node && typeof node === "object") Object.values(node).forEach((item) => strings(item, out));
  return out;
};

/** Zufällige Belegungen (über die Spielzüge Karte legen) */
function zufallsBelegung(gap: KettenbauGap, rng: () => number): (string | null)[] {
  let slots: (string | null)[] = Array.from({ length: gap.places }, () => null);
  const pool = gap.karten.filter((k) => !gap.fest?.includes(k.id));
  const zuege = 1 + Math.floor(rng() * (gap.places + 2));
  for (let i = 0; i < zuege; i++) {
    const karte = pool[Math.floor(rng() * pool.length)];
    const platz = Math.floor(rng() * gap.places);
    const next = kettenPlatzieren(gap, slots, karte.id, platz);
    if (next) slots = next;
  }
  return slots;
}

/** Kasus in den Vorlagen: „auf der Generator“ (Akkusativ: „auf den Generator“), „von chemische Energie“ (Dativ: „von chemischer Energie“) */
const KASUS_FEHLER: [RegExp, string][] = [
  [/\b(auf|durch|für|gegen|ohne) (der|das) (Akku|Dynamo|Generator|Elektromotor|Ventilator|Lautsprecher|Muskel|Automotor|Wasserturm|Stausee|Hochbehälter|Föhn|Toaster|Wandler|Speicher|Motor)\b/, "Akkusativ: „den“ statt „der/das“"],
  [/\b(auf|durch|für|gegen|ohne) (der) (Glühlampe|LED|Solarzelle|Pumpe|Windkraftanlage|Batterie|Glocke|Herdplatte|Heizplatte)\b/, "Akkusativ: „die“ statt „der“"],
  [/\b(von|aus|mit|zu|nach|bei) (chemische|elektrische|thermische|mechanische) Energie\b/, "Dativ: „-er Energie“"],
];

export function runKettenbauSelftest(fail: Fail, seeds = SEEDS) {
  for (const id of ["kette-bauen", "kette-ordnen", "kette-fehlersuche", "pfeile-beschriften", "abknickende-pfeile", "erwuenscht-oder-umgebung", "wo-ist-die-energie"]) {
    const kasusDef = blockDefs.find((item) => item.id === id);
    if (!kasusDef) continue;
    for (const level of kasusDef.levels) {
      for (let n = 1; n <= seeds; n++) {
        let task: Task;
        try { task = generateTask(kasusDef, level, createRng(seedOf(level, n))); } catch { continue; }
        const texts = strings(JSON.parse(JSON.stringify([task.intro, task.steps], (key, value) => (key === "keyInstruction" ? undefined : value))));
        for (const text of texts) for (const [muster, grund] of KASUS_FEHLER) {
          const treffer = muster.exec(text);
          if (treffer) { fail(`Kasus ${id} L${level} seed ${seedOf(level, n)}`, `„${treffer[0]}“ (${grund})`); break; }
        }
      }
    }
  }
  const def = blockDefs.find((item) => item.id === "kette-bauen");
  if (!def) { fail("kette-bauen", "Block fehlt"); return; }
  const levelsSeen = new Set<string>();
  let mitZwilling = 0, mitPaar3b = 0, mitLeer = 0, mitUmweg = 0;
  for (const level of def.levels) for (let n = 1; n <= seeds; n++) {
    const where = `kette-bauen L${level} seed ${n}`;
    let task: Task;
    try { task = generateTask(def, level, createRng(seedOf(level, n))); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
    const nodes = gapOf(task);
    if (nodes.length !== 1) { fail(where, `${nodes.length} Ketten statt einer`); continue; }
    const { gap, startText, zielText } = nodes[0];
    const rng = createRng(n * 31 + level);

    // Texte
    for (const text of strings([task.intro, task.steps])) {
      if (/—|\s[–-]\s/.test(text)) fail(where, `Gedankenstrich in „${text.slice(0, 70)}“`);
      if (/"/.test(text) && !/^\/bilder\//.test(text)) fail(where, `gerades Anführungszeichen in „${text.slice(0, 70)}“`);
      if (FORBIDDEN.test(text)) fail(where, `verbotenes Wort in „${text.slice(0, 70)}“`);
    }
    for (const [i, step] of task.steps.entries()) {
      if (!/[.?!]$/.test(step.instruction.trim())) fail(`${where} Schritt ${i + 1}`, `Anweisung ohne Schlusszeichen: „${step.instruction}“`);
      if ((step.instruction.match(/[.!?]\s/g) ?? []).length > 0) fail(`${where} Schritt ${i + 1}`, `mehr als ein Auftragssatz: „${step.instruction}“`);
    }
    if (!startText || !zielText) fail(where, "Anfangs- oder Zieltext fehlt");
    if (/Kerze|Föhn|Fernseher/.test(startText)) fail(where, "Gerät mit zwei Ausgängen im Anfangstext");
    if (/Kerze|Fernseher/.test(zielText)) fail(where, "Kerze/Fernseher im Zieltext: nur der Föhn mit genau einer Zielenergie ist vorgesehen");
    if (/Föhn/.test(zielText) && !["thermisch", "bewegung"].includes(gap.ziel)) fail(where, "Föhn-Ziel mit einer anderen Energieart");

    // Karten: ein Ausgang, Speicher als Paar oder Batterie, keine doppelten Kennungen
    if (new Set(gap.karten.map((k) => k.id)).size !== gap.karten.length) fail(where, "Karten-Kennung doppelt");
    for (const karte of gap.karten) {
      if (/Kerze|Föhn|Fernseher/.test(karte.name)) fail(where, `Karte mit zwei Ausgängen: ${karte.name}`);
      if (karte.phasen) {
        const [laden, abgeben] = karte.phasen;
        if (laden.gibt !== abgeben.nimmt) fail(where, `${karte.name}: gespeicherte Energie passt nicht (Laden gibt ${laden.gibt}, Abgeben nimmt ${abgeben.nimmt})`);
        if (laden.nimmt !== abgeben.gibt) fail(where, `${karte.name}: nimmt beim Laden etwas anderes auf, als es abgibt (Modell: dieselbe Art)`);
        if (karte.id === "akku" && laden.gibt !== "chemisch") fail(where, "Akku speichert chemische Energie");
        if (!karte.speicher) fail(where, `${karte.name}: Speicher ohne Doppelrand`);
      } else if (!karte.nimmt || !karte.gibt || karte.nimmt === karte.gibt) fail(where, `${karte.name}: Eingang/Ausgang fehlen oder gleich`);
      if (karte.id === "batterie" && (karte.nimmt !== "chemisch" || !karte.speicher)) fail(where, "Batterie: Speicher chemischer Energie");
    }

    // Lösungen
    const lösungen = kettenLoesungen(gap);
    if (lösungen.length === 0) { fail(where, "keine Lösung"); continue; }
    const answerFull = kettenVoll(gap, gap.answer.slots);
    if (!lösungen.some((s) => same(s, answerFull))) fail(where, "Musterlösung gehört nicht zu den berechneten Lösungen");
    const benutzt = new Set(lösungen.flat().filter((id): id is string => !!id));
    for (const id of gap.ablenker ?? []) if (benutzt.has(id)) fail(where, `Ablenker ${id} kommt in einer Lösung vor`);
    const rest = gap.karten.filter((k) => !benutzt.has(k.id) && !gap.fest?.includes(k.id)).map((k) => k.id).sort();
    if (!same([...(gap.ablenker ?? [])].sort(), rest)) fail(where, "ablenker stimmt nicht mit den unbenutzten Karten überein");
    for (const slots of lösungen) {
      for (const karte of gap.karten.filter((k) => k.phasen)) {
        const at = slots.flatMap((id, i) => (id === karte.id ? [i] : []));
        if (at.length !== 0 && !(at.length === 2 && at[1] === at[0] + 1)) fail(where, `${karte.name} liegt nicht als Paar nebeneinander: ${at.join(",")}`);
      }
      const verdict = checkKettenbauGap(gap, slots.map((id, i) => (id && gap.fest?.[i] === id ? null : id)), kettenPfeile(gap, slots));
      if (verdict.status !== "ok") fail(where, `Lösung ${slots.join("/")} wird nicht erkannt: ${JSON.stringify(verdict)}`);
      const glieder = kettenGlieder(gap, slots);
      if (gap.maxWandler !== undefined && glieder.length > gap.maxWandler) fail(where, "Lösung mit zu vielen Wandlern");
      if (slots.length !== gap.places) fail(where, "Lösung hat die falsche Länge");
      if (slots.filter((id) => !id).length > (gap.leer ?? 0)) fail(where, "Lösung mit zu vielen leeren Plätzen");
    }
    // Zufallsbelegungen: richtig genau dann, wenn in der Lösungsliste
    for (let i = 0; i < 40; i++) {
      const slots = zufallsBelegung(gap, rng);
      const voll = kettenVoll(gap, slots);
      const ok = checkKettenbauGap(gap, slots, kettenPfeile(gap, slots)).status === "ok";
      const inListe = lösungen.some((s) => same(s, voll));
      if (ok !== inListe) fail(where, `Belegung ${voll.join("/")}: Prüfung ${ok ? "richtig" : "falsch"}, Lösungsliste ${inListe ? "enthält sie" : "enthält sie nicht"}`);
    }
    // falsche Pfeile bei richtiger Belegung (nur Stufen mit Beschriftung durch das Kind)
    if (gap.pfeile === "kind") {
      const mine = gap.answer.slots.map((id, i) => (id && gap.fest?.[i] === id ? null : id));
      const sichtbar = gap.answer.arrows.flatMap((form, index) => (form !== null && index > 0 && index < gap.places ? [index] : []));
      for (const index of sichtbar) {
        const leer = [...gap.answer.arrows]; leer[index] = null;
        const v1 = checkKettenbauGap(gap, mine, leer);
        if (v1.status === "ok") fail(where, `unbeschrifteter Pfeil ${index} wird als richtig gewertet`);
        const falsch = [...gap.answer.arrows]; falsch[index] = (["bewegung", "hoehe", "spann", "strahlung", "thermisch", "elektrisch", "chemisch", "schall"] as EnergyForm[]).find((f) => f !== gap.answer.arrows[index])!;
        const v2 = checkKettenbauGap(gap, mine, falsch);
        if (v2.status === "ok") fail(where, `falscher Pfeil ${index} wird als richtig gewertet`);
        const probleme = kettenProbleme(gap, mine, falsch);
        if (!probleme.some((p) => p.pfeil === index)) fail(where, `kein Befund am Pfeil ${index}`);
        // der Befund am Pfeil verrät nicht die richtige Energieart
        const sagt = probleme.filter((p) => p.pfeil === index).map((p) => p.message).join(" ");
        if (new RegExp(gap.answer.arrows[index]!.replace("hoehe", "Höhe"), "i").test(sagt) && !/Speicher|aufbewahrt|bewahrt/.test(sagt)) fail(where, `Pfeil-Befund nennt die Lösung: „${sagt}“`);
      }
      // nichts beschriftet reicht nicht
      const keine = gap.answer.arrows.map((form, index) => (index === 0 || index === gap.places ? form : null));
      if (sichtbar.length > 0 && checkKettenbauGap(gap, mine, keine).status === "ok") fail(where, "ohne Beschriftung wird die Kette als richtig gewertet");
    } else {
      // Stufe 1: Beschriftung der Pfeile spielt keine Rolle, sie beschriften sich selbst
      const schrott = gap.answer.arrows.map(() => "schall" as EnergyForm);
      const mine = gap.answer.slots.map((id, i) => (id && gap.fest?.[i] === id ? null : id));
      if (checkKettenbauGap(gap, mine, schrott).status !== "ok") fail(where, "Stufe 1: eigene Pfeile dürfen die Prüfung nicht beeinflussen");
      for (let index = 0; index <= gap.places; index++) if (kettenPfeilAuto(gap, mine, index) === null) fail(where, `Stufe 1: Pfeil ${index} bleibt unbeschriftet`);
    }

    // Plätze legen und nehmen
    {
      const leer = kettenLeer(gap).slots;
      for (const karte of gap.karten) {
        for (let platz = 0; platz < gap.places; platz++) {
          const gelegt = kettenPlatzieren(gap, leer, karte.id, platz);
          if (gelegt === null) continue;
          const nach = karte.phasen ? gelegt.filter((id) => id === karte.id).length : 1;
          if (karte.phasen && nach !== 2) fail(where, `${karte.name} belegt ${nach} Plätze statt 2`);
          if (!karte.phasen && gelegt[platz] !== karte.id) fail(where, "Karte liegt nicht auf dem Platz");
          const weg = kettenEntfernen(gap, gelegt, gelegt.indexOf(karte.id));
          if (weg === null || weg.some((id, i) => id !== null && !gap.fest?.[i])) fail(where, "Karte lässt sich nicht wieder nehmen");
        }
      }
      // feste Karten bleiben
      gap.fest?.forEach((id, i) => { if (id) { if (kettenEntfernen(gap, kettenVoll(gap, leer), i) !== null) fail(where, "feste Karte lässt sich nehmen"); if (gap.karten.some((k) => kettenPlatzieren(gap, leer, k.id, i) !== null && !k.phasen)) fail(where, "feste Karte lässt sich überlegen"); } });
    }

    // Befunde: eine Ablenker-Karte an jedem Platz meldet einen Befund am Platz, nennt aber nicht die Lösung
    for (const id of gap.ablenker ?? []) {
      for (let platz = 0; platz < gap.places; platz++) {
        const slots = kettenPlatzieren(gap, kettenLeer(gap).slots, id, platz);
        if (!slots) continue;
        const full = kettenProbleme(gap, slots, kettenPfeile(gap, slots));
        if (full.length === 0) { fail(where, `Ablenker ${id} auf Platz ${platz + 1} ergibt keinen Befund`); continue; }
        if (full.some((p) => !p.message || /undefined|NaN|\[object/.test(p.message))) fail(where, "Befund mit kaputtem Text");
      }
    }
    levelsSeen.add(level + (gap.doppel !== undefined ? "a" : gap.leer ? "b" : ""));

    // Stufenregeln
    const frei = gap.places - (gap.fest?.filter(Boolean).length ?? 0);
    const vorrat = gap.karten.filter((k) => !gap.fest?.includes(k.id));
    if (level === 1) {
      if (gap.pfeile !== "auto") fail(where, "Stufe 1: Pfeile beschriften sich selbst");
      if (frei !== 1) fail(where, `Stufe 1: ${frei} freie Plätze statt 1`);
      if (vorrat.length !== 3) fail(where, `Stufe 1: ${vorrat.length} Karten statt 3`);
      if (lösungen.length !== 1) fail(where, `Stufe 1: ${lösungen.length} Lösungen statt 1`);
      if (vorrat.some((k) => k.phasen)) fail(where, "Stufe 1: ohne Speicher auf zwei Plätzen");
      const p = gap.answer.slots.findIndex((id, i) => id && !gap.fest?.[i]);
      const festAt = (i: number) => gap.karten.find((k) => k.id === gap.fest?.[i]);
      const L = p === 0 ? gap.start : festAt(p - 1)?.gibt, R = p === gap.places - 1 ? gap.ziel : festAt(p + 1)?.nimmt;
      const seiten = (gap.ablenker ?? []).map((id) => { const k = gap.karten.find((c) => c.id === id)!; return { links: k.nimmt === L, rechts: k.gibt === R }; });
      if (seiten.length !== 2) fail(where, "Stufe 1: zwei Ablenker erwartet");
      if (seiten.some((s) => s.links === s.rechts)) fail(where, "Stufe 1: ein Ablenker passt auf beide oder auf keine Seite");
      else if (!seiten.some((s) => s.links) || !seiten.some((s) => s.rechts)) fail(where, "Stufe 1: beide Ablenker passen auf dieselbe Seite");
      if (gap.demo !== "zug") fail(where, "Stufe 1: Vorführung fehlt");
    } else if (level === 2) {
      if (gap.pfeile !== "kind") fail(where, "Stufe 2: Pfeile selbst beschriften");
      if (frei !== 2 || gap.places !== 2) fail(where, "Stufe 2: zwei freie Plätze");
      if (vorrat.length !== 5) fail(where, `Stufe 2: ${vorrat.length} Karten statt 5`);
      if (lösungen.length !== 1) fail(where, `Stufe 2: ${lösungen.length} Lösungen statt 1`);
      const abl = (gap.ablenker ?? []).map((id) => gap.karten.find((c) => c.id === id)!);
      if (!abl.some((k) => k.speicher)) fail(where, "Stufe 2: kein Speicher als Ablenker");
      const richtig = vorrat.filter((k) => !(gap.ablenker ?? []).includes(k.id));
      if (!abl.some((k) => !k.phasen && richtig.some((r) => !r.phasen && r.nimmt === k.gibt && r.gibt === k.nimmt))) fail(where, "Stufe 2: kein Gegenstück (Motor und Generator) im Vorrat");
    } else if (gap.doppel !== undefined) {
      if (gap.places !== 4 || gap.doppel !== 1) fail(where, "Stufe 3a: vier Plätze, Doppelplatz an Stelle 2 und 3");
      if (gap.pfeile !== "kind") fail(where, "Stufe 3a: Pfeile selbst beschriften");
      if (lösungen.length !== 1) fail(where, `Stufe 3a: ${lösungen.length} Lösungen statt 1`);
      if (!(gap.answer.slots[1] && gap.answer.slots[1] === gap.answer.slots[2])) fail(where, "Stufe 3a: Speicher fehlt auf dem Doppelplatz");
      if (!gap.karten.some((k) => k.phasen && (gap.ablenker ?? []).includes(k.id))) fail(where, "Stufe 3a: zweiter Speicher als Ablenker erwartet");
      if (gap.demo !== "speicher") fail(where, "Stufe 3a: Vorführung des Speichers fehlt");
      // Doppelplatz gehört dem Speicher
      for (const karte of gap.karten) {
        if (!karte.phasen && (kettenPlatzieren(gap, kettenLeer(gap).slots, karte.id, 1) !== null || kettenPlatzieren(gap, kettenLeer(gap).slots, karte.id, 2) !== null)) fail(where, "Stufe 3a: ein Wandler lässt sich auf den Doppelplatz legen");
        if (karte.phasen && (kettenPlatzieren(gap, kettenLeer(gap).slots, karte.id, 0) !== null || kettenPlatzieren(gap, kettenLeer(gap).slots, karte.id, 3) !== null)) fail(where, "Stufe 3a: ein Speicher lässt sich neben den Doppelplatz legen");
      }
    } else {
      if (gap.places !== 3 || gap.leer !== 1 || gap.maxWandler !== 2) fail(where, "Stufe 3b: drei Plätze, einer darf leer bleiben, höchstens zwei Wandler");
      if (gap.pfeile !== "kind") fail(where, "Stufe 3b: Pfeile selbst beschriften");
      if (lösungen.length < 1) fail(where, "Stufe 3b: keine Lösung");
      // leere Plätze werden ausgelassen: jede Lösung hat genau einen leeren Platz oder einen Speicher auf zwei Plätzen mit einem leeren Platz davor/danach
      for (const slots of lösungen) {
        const glieder = kettenGlieder(gap, slots);
        const leerAt = slots.flatMap((id, i) => (id ? [] : [i]));
        if (leerAt.length > 1) fail(where, "Stufe 3b: mehr als ein leerer Platz");
        if (leerAt.length === 1) mitLeer++;
        // die Pfeile um den leeren Platz verbinden sich: nur einer der beiden wird gezeigt
        if (leerAt.length === 1) {
          const a = leerAt[0], b = leerAt[0] + 1;
          const sichtbar = [a, b].filter((index) => kettenPfeilSichtbar(gap, slots, index));
          if (sichtbar.length !== 1 && !(a === 0 || b === gap.places)) fail(where, `Stufe 3b: ${sichtbar.length} sichtbare Pfeile am leeren Platz ${a + 1}`);
          // ein Beschriftungsrest auf einem verdeckten Pfeil stört nicht
          const arrows = kettenPfeile(gap, slots);
          const verdeckt = [a, b].find((index) => !kettenPfeilSichtbar(gap, slots, index) && index > 0 && index < gap.places);
          if (verdeckt !== undefined) {
            arrows[verdeckt] = "schall";
            if (checkKettenbauGap(gap, slots, arrows).status !== "ok") fail(where, "Stufe 3b: Beschriftung auf einem verdeckten Pfeil stört die Prüfung");
          }
        }
        if (glieder.some((g) => g.paar)) mitPaar3b++;
      }
      const alleKarten = new Set(lösungen.flat().filter(Boolean));
      if (gap.karten.filter((k) => alleKarten.has(k.id) && !k.phasen).length > 3) mitZwilling++;
      // Umweg: drei Wandler ohne Höchstgrenze führen zum Ziel
      const ohneGrenze = kettenLoesungen({ ...gap, maxWandler: undefined });
      if (ohneGrenze.length > lösungen.length) {
        mitUmweg++;
        const zuViele = ohneGrenze.find((s) => !lösungen.some((l) => same(l, s)));
        if (zuViele) {
          const v = kettenProbleme(gap, zuViele, kettenPfeile(gap, zuViele));
          if (!v.some((p) => /Wandler/.test(p.message))) fail(where, "Stufe 3b: Umweg ohne Rückmeldung zu den Wandlern");
          if (v.length !== 1) fail(where, `Stufe 3b: Umweg mit ${v.length} Befunden`);
        }
      }
    }
  }
  for (const key of ["1", "2", "3a", "3b"]) if (!levelsSeen.has(key)) fail("kette-bauen", `Stufe ${key} kommt in ${seeds} Seeds nicht vor`);
  if (mitLeer === 0) fail("kette-bauen", "Stufe 3b: nie ein leerer Platz in einer Lösung");
  if (mitPaar3b === 0) fail("kette-bauen", "Stufe 3b: nie ein Speicher als Paar in einer Lösung");
  if (mitUmweg === 0) fail("kette-bauen", "Stufe 3b: nie ein Umweg mit drei Wandlern");

  // Kleine Prüfungen von Hand: Rückmeldung, Zählung, Doppelplatz
  {
    const akku = AKKU, batterie = BATTERIE;
    const solar = ALLE_KARTEN.find((k) => k.id === "solarzelle")!, motor = ALLE_KARTEN.find((k) => k.id === "motor")!, gen = ALLE_KARTEN.find((k) => k.id === "generator")!;
    const lampe = ALLE_KARTEN.find((k) => k.id === "gluehlampe")!, muskel = ALLE_KARTEN.find((k) => k.id === "muskel")!;
    const zwei: KettenbauGap = { gap: "kettenbau", start: "strahlung", ziel: "bewegung", places: 2, pfeile: "kind", karten: [solar, motor, gen, akku, batterie], answer: { slots: ["solarzelle", "motor"], arrows: ["strahlung", "elektrisch", "bewegung"] } };
    const v = (slots: (string | null)[], arrows: (EnergyForm | null)[]) => checkKettenbauGap(zwei, slots, arrows);
    if (v(["solarzelle", "motor"], ["strahlung", "elektrisch", "bewegung"]).status !== "ok") fail("kette-bauen Hand", "richtige Kette nicht erkannt");
    if (v(["solarzelle", "motor"], ["strahlung", null, "bewegung"]).status !== "error") fail("kette-bauen Hand", "Pfeil leer wird akzeptiert");
    if (v([null, null], ["strahlung", null, "bewegung"]).status !== "empty") fail("kette-bauen Hand", "leere Kette ist nicht leer");
    const msg = (v(["solarzelle", "generator"], ["strahlung", "elektrisch", "bewegung"]) as { message?: string }).message ?? "";
    if (msg !== "Der Generator nimmt Bewegungsenergie auf. Davor liegt aber die Solarzelle, und sie gibt elektrische Energie ab.") fail("kette-bauen Hand", `Meldung zum Eingang: „${msg}“`);
    const anfang = (v(["motor", "generator"], ["strahlung", null, "bewegung"]) as { message?: string }).message ?? "";
    if (!anfang.startsWith("Am Anfang steckt Strahlungsenergie.")) fail("kette-bauen Hand", `Meldung zum Anfang: „${anfang}“`);
    // Kartenmodell: der Elektromotor ist der einzige Wandler von elektrischer Energie zu Bewegungsenergie (kein Ventilator vor einer Pumpe)
    if (ALLE_KARTEN.some((k) => k.id === "ventilator")) fail("kette-bauen Hand", "Ventilator darf keine Karte sein");
    if (ALLE_KARTEN.some((k) => /Dampf-/.test(k.name))) fail("kette-bauen Hand", "„Dampf-Windrädchen“ statt „Windrädchen“");
    // Meldungen beziehen sich auf die Karten: ein Karten-Fehler unterdrückt die Pfeil-Befunde, und kein Befund spricht von „davor kommt … an“
    const gemischt = kettenProbleme(zwei, ["solarzelle", "generator"], ["strahlung", "bewegung", "bewegung"]);
    if (gemischt.some((p) => p.pfeil !== undefined)) fail("kette-bauen Hand", "Pfeil-Befund trotz Kartenfehler");
    if (gemischt.some((p) => /davor kommt/.test(p.message))) fail("kette-bauen Hand", "Meldung spricht von einem Pfeil statt von der Karte davor");
    void lampe; void muskel;
    const halb = kettenProbleme(zwei, ["akku", "motor"], ["strahlung", null, "bewegung"]);
    if (!halb.some((p) => p.code === "kette.speicher-paar")) fail("kette-bauen Hand", "Speicher auf einem Platz wird nicht gemeldet");
    // drei Wandler mit Batterie: eigene Rückmeldung zum Zählen
    const drei: KettenbauGap = { gap: "kettenbau", start: "chemisch", ziel: "strahlung", places: 3, leer: 1, maxWandler: 2, pfeile: "kind", karten: [batterie, lampe, muskel, gen], answer: { slots: ["batterie", "gluehlampe", null], arrows: ["chemisch", "elektrisch", null, "strahlung"] } };
    const zuViel = kettenProbleme(drei, ["muskel", "generator", "gluehlampe"], ["chemisch", "bewegung", "elektrisch", "strahlung"]);
    if (zuViel.length !== 1 || zuViel[0].code !== "kette.zu-viele") fail("kette-bauen Hand", `Drei Wandler: ${JSON.stringify(zuViel)}`);
    if (checkKettenbauGap(drei, ["batterie", "gluehlampe", null], kettenPfeile(drei, ["batterie", "gluehlampe", null])).status !== "ok") fail("kette-bauen Hand", "Batterie und Lampe nicht erkannt");
    if (checkKettenbauGap(drei, [null, "batterie", "gluehlampe"], kettenPfeile(drei, [null, "batterie", "gluehlampe"])).status !== "ok") fail("kette-bauen Hand", "leerer Platz vorn nicht übersprungen");
    if (checkKettenbauGap(drei, ["batterie", null, "gluehlampe"], kettenPfeile(drei, ["batterie", null, "gluehlampe"])).status !== "ok") fail("kette-bauen Hand", "leerer Platz in der Mitte nicht übersprungen");
    const nurEine = checkKettenbauGap(drei, ["gluehlampe", null, null], ["chemisch", null, null, "strahlung"]);
    if (nurEine.status !== "error") fail("kette-bauen Hand", "zu kurze Kette wird akzeptiert");
    // Speicher mit Doppelplatz
    const solarAkku: KettenbauGap = { gap: "kettenbau", start: "strahlung", ziel: "strahlung", places: 4, doppel: 1, pfeile: "kind", karten: [solar, akku, lampe, motor], answer: { slots: ["solarzelle", "akku", "akku", "gluehlampe"], arrows: ["strahlung", "elektrisch", "chemisch", "elektrisch", "strahlung"] } };
    const ok = (arrows: (EnergyForm | null)[]) => checkKettenbauGap(solarAkku, ["solarzelle", "akku", "akku", "gluehlampe"], arrows);
    if (ok(["strahlung", "elektrisch", "chemisch", "elektrisch", "strahlung"]).status !== "ok") fail("kette-bauen Hand", "Kette mit Akku nicht erkannt");
    const speicherart = ok(["strahlung", "elektrisch", "elektrisch", "elektrisch", "strahlung"]);
    if (speicherart.status !== "error" || (speicherart as { code?: string }).code !== "kette.speicherart") fail("kette-bauen Hand", `Akku speichert chemische Energie: ${JSON.stringify(speicherart)}`);
    if ((speicherart as { message?: string }).message?.includes("chemisch")) fail("kette-bauen Hand", "Befund zur Speicherart verrät die Lösung");
    if (kettenLoesungen(solarAkku).length !== 1) fail("kette-bauen Hand", "Lösungen mit Akku: genau eine erwartet");
  }
  // Das Spiel des Prüfers auf der Lücke selbst (checkGap) stimmt mit checkKettenbauGap überein
  const def2 = def;
  const task = generateTask(def2, 2, createRng(seedOf(2, 1)));
  const gap = collectGaps(task.steps[0])[0] as AnyGap;
  if ("gap" in gap && gap.gap === "kettenbau") {
    const own = checkGap(gap, { kind: "kettenbau", ...kettenLeer(gap) });
    if (own.status !== "empty") fail("kette-bauen", "leere Kette ist nicht „leer“");
  } else fail("kette-bauen", "collectGaps findet die Kettenlücke nicht");
}
