// Selbsttest der Energiekonten: Aufzeichnung (Erhaltung, Stellen, Schleife), Übereinstimmung mit `energiesAt` der Übungen, und zu jedem Level,
// dass falsche Lösungen wirklich abgelehnt werden (bei Säulen: alle Kombinationen halber Kästchen durchprobiert).
import { KONTO_IDS, type KontoId } from "../../content/physik/konten";
import { energiesAt } from "../../content/physik/sims";
import { levelStart, pruefeLevel, type Eingabe, type KursLevel } from "../kern/kurs";
import type { SimZustand } from "../kern/typen";
import { ENERGIEKONTEN } from "./def";
import { ENERGIEKONTEN_LEVEL } from "./kurs";
import { MIT_STARTHOEHE, S, SZENEN_LISTE, eigeneSaeulen, fahrt, kontenVon, naechsterHalt, normalisiere, platzInfo, saeulenId, tickAnStelle, type Platz } from "./physik";

type Fail = (where: string, message: string) => void;
const w = "Energiekonten";

export function runEnergiekontenSelftest(fail: Fail) {
  physikTest(fail);
  stellenTest(fail);
  saeulenTest(fail);
  levelTest(fail);
}

function physikTest(fail: Fail) {
  for (let szene = 0; szene < SZENEN_LISTE.length; szene++) for (const umgebung of [false, true]) for (const start of MIT_STARTHOEHE.includes(szene) ? [3, 5, 6.5, 8] : [8]) {
    const z = normalisiere({ szene, umgebung, start });
    const f = fahrt(z), wo = `${SZENEN_LISTE[szene]!.name}, Start ${start}, ${umgebung ? "mit" : "ohne"} Umgebung`;
    let vorherT = 0;
    for (let i = 0; i <= f.ende; i++) {
      const e = f.werte(i);
      const summe = KONTO_IDS.reduce((a, k) => a + e[k], 0);
      if (Math.abs(summe - f.gesamt) > 0.1) { fail(w, `${wo}: Summe ${summe.toFixed(2)} statt ${f.gesamt} bei Schritt ${i}`); break; }
      if (e.T < vorherT - 1e-6) { fail(w, `${wo}: thermische Energie sinkt bei Schritt ${i}`); break; }
      vorherT = e.T;
    }
    if (!z.umgebung && f.absturz === null && (vorherT > 1e-6 || !f.schleife)) fail(w, `${wo}: ohne Umgebung muss sich die Bewegung ohne thermische Energie wiederholen (T = ${vorherT}, Schleife ${f.schleife})`);
    if (z.umgebung && !f.ruht) fail(w, `${wo}: kommt nicht zur Ruhe`);
    // „Nächste Stelle“ kommt immer voran
    for (let i = 0, t = 0; i < f.halte.length; i++) { const n = naechsterHalt(f, t); if (n <= t && !(f.schleife && n === 0)) { if (t < f.ende) fail(w, `${wo}: nächste Stelle bleibt bei ${t}`); break; } t = n; }
  }
  const kaputt = normalisiere({ szene: 99, start: Number.NaN, tick: -5, h1: 3.3 });
  if (kaputt.szene !== 6 || kaputt.start !== 8 || kaputt.tick !== 0 || kaputt.h1 !== 3.5) fail(w, "normalisiere bringt ungültige Werte nicht in den Bereich");
}

/** Die Werte an den Stellen sind dieselben wie in den Übungen (energiesAt) */
function stellenTest(fail: Fail) {
  for (const szene of [S.skatepark, S.pendel, S.flummi, S.trampolin, S.federpendel, S.achterbahn]) for (const umgebung of [false, true]) {
    const z = normalisiere({ szene, umgebung, start: 8 });
    const f = fahrt(z);
    f.stellen.forEach((m, i) => {
      if (i === 0) return;
      const soll = energiesAt(SZENEN_LISTE[szene]!.id, i, { friction: umgebung });
      const tick = tickAnStelle({ szene, umgebung, start: 8 }, i);
      if (!soll) return;
      if (tick < 0) { fail(w, `${SZENEN_LISTE[szene]!.name}: Stelle ${m.name} fehlt in der Aufzeichnung`); return; }
      const ist = f.werte(tick);
      for (const k of KONTO_IDS) if (Math.abs(ist[k] - (soll[k] ?? 0)) > 0.06) fail(w, `${SZENEN_LISTE[szene]!.name}, Stelle ${m.name}, ${k}: ${ist[k].toFixed(2)} statt ${soll[k] ?? 0}`);
    });
  }
}

/** Alle Kombinationen halber Kästchen an einem Platz: Nur die, deren Säulen höchstens ein halbes Kästchen neben der Simulation liegen, dürfen gelten */
function saeulenTest(fail: Fail) {
  for (const level of ENERGIEKONTEN_LEVEL) {
    const loesung = { ...levelStart(ENERGIEKONTEN, level), ...level.musterloesung.zustand };
    const z = normalisiere(loesung);
    for (const p of [1, 2, 3] as Platz[]) {
      const info = platzInfo(z, p);
      if (!info) continue;
      const ids = kontenVon(z), gut: string[] = [];
      // je Konto nur bis 9 Kästchen (mehr kommt an keiner Stelle vor)
      const probiere = (i: number, werte: Partial<SimZustand>) => {
        if (i < ids.length) { for (let v = 0; v <= 9; v += ids.length > 3 ? 1.5 : 0.5) probiere(i + 1, { ...werte, [saeulenId(ids[i]!, p)]: v }); return; }
        const k = ENERGIEKONTEN.kennzahlen({ ...loesung, ...werte } as SimZustand);
        if (k[`saeulen${p}`] === 0) {
          const eigene = eigeneSaeulen(normalisiere({ ...loesung, ...werte } as SimZustand), p);
          gut.push(ids.map((id) => eigene[id]).join("/"));
          if (ids.some((id: KontoId) => Math.abs(eigene[id]! - info.soll[id]) > 0.5)) fail(w, `${level.id}, Platz ${p}: ${gut.at(-1)} gilt, liegt aber mehr als ein halbes Kästchen daneben`);
        }
      };
      probiere(0, {});
      const max = z.umgebung ? 3 : 1;
      if (ids.length <= 3 && (gut.length < 1 || gut.length > max)) fail(w, `${level.id}, Platz ${p}: ${gut.length} Lösungen gelten (${gut.join(", ")}), erwartet 1 bis ${max}`);
    }
  }
}

function levelTest(fail: Fail) {
  const lev = (id: string): KursLevel => ENERGIEKONTEN_LEVEL.find((l) => l.id.startsWith(id))!;
  const loese = (id: string, e: Partial<SimZustand>, mehr: Eingabe = {}) => {
    const l = lev(id);
    return pruefeLevel(l, ENERGIEKONTEN, { zustand: { ...levelStart(ENERGIEKONTEN, l), ...l.musterloesung.zustand, ...e }, wahl: l.musterloesung.vorhersage?.wahl, begruendung: l.musterloesung.vorhersage?.begruendung, ursache: l.musterloesung.ursache, ...mehr });
  };
  const soll = (ok: boolean, was: string, p: { ok: boolean; meldung: string }, text?: string) => {
    if (p.ok !== ok) fail(w, `${was}: sollte ${ok ? "gelten" : "abgelehnt werden"} (${p.meldung})`);
    if (text && !p.meldung.includes(text)) fail(w, `${was}: Meldung „${p.meldung}“ ohne „${text}“`);
  };
  soll(true, "Level 1, Musterlösung", loese("ek-1-", {}));
  soll(false, "Level 1 läuft noch", loese("ek-1-", { laeuft: true }), "Halte die Szene");
  soll(false, "Level 1 bei C", loese("ek-1-", { tick: tickAnStelle({ umgebung: false }, 2) }), "zu viel");
  soll(false, "Level 1 bei B", loese("ek-1-", { tick: tickAnStelle({ umgebung: false }, 1) }), "zu wenig");
  soll(false, "Level 2, zu viele Kästchen", loese("ek-2-", { b2: 8 }), "zu viele");
  soll(false, "Level 2, falsch verteilt", loese("ek-2-", { h3: 8, b3: 0 }), "im falschen Konto");
  soll(false, "Level 3 ganz unten", loese("ek-3-", { tick: tickAnStelle({ szene: S.pendel, start: 5, umgebung: false }, 2) }));
  soll(false, "Level 3 am Start", loese("ek-3-", { tick: 0 }));
  soll(false, "Level 3, Starthöhe verstellt", loese("ek-3-", { start: 8 }));
  soll(true, "Level 3, falsch vorhergesagt", loese("ek-3-", {}, { wahl: 0 }), "anders");
  soll(false, "Level 4 zu hoch", loese("ek-4-", { start: 7 }), "zu viel");
  soll(false, "Level 4 zu niedrig", loese("ek-4-", { start: 2.5 }), "zu wenig");
  soll(false, "Level 5, Spannenergie schon beim Berühren", loese("ek-5-", { b2: 0, s2: 8 }), "im falschen Konto");
  soll(false, "Level 6, Höhe statt Bewegung geändert", loese("ek-6-", { h3: 0, b3: 8 }), "im falschen Konto");
  soll(false, "Level 6, falsche Ursache", loese("ek-6-", {}, { ursache: 1 }));
  soll(false, "Level 7 ohne Bewegungsenergie", loese("ek-7-", { b1: 0, h1: 6 }));
  soll(false, "Level 8 zu hoch", loese("ek-8-", { start: 5.5 }), "niedriger");
  soll(false, "Level 8 zu niedrig", loese("ek-8-", { start: 4.5 }), "fällt");
  soll(false, "Level 8 nicht gefahren", loese("ek-8-", { tick: 0 }), "fahren");
  soll(false, "Level 9 unterwegs", loese("ek-9-", { tick: 500 }), "von selbst steht");
  soll(false, "Level 9, falsche Begründung", loese("ek-9-", {}, { begruendung: 1 }));
  soll(false, "Level 10 ohne thermische Energie", loese("ek-10-", { b1: 8, t1: 0 }), "im falschen Konto");
  soll(false, "Level 10, beide Male gleich", loese("ek-10-", { b2: 7.5, t2: 0.5 }), "3. Mal");
  soll(false, "Level 12 vor dem Aufprall", loese("ek-12-", { tick: 60 }), "noch nicht aufgeprallt");
  soll(false, "Level 12 nach dem zweiten Aufprall", loese("ek-12-", { tick: 700 }), "schon öfter");
  soll(false, "Level 13 mit Batterie", loese("ek-13-", { batterie: true }), "Batterie heraus");
  soll(false, "Level 13 zu früh", loese("ek-13-", { tick: 100 }), "liegen bleibt");
  soll(false, "Level 14 ohne chemische Energie", loese("ek-14-", { c1: 0 }), "zu wenige");
  soll(false, "Level 14, Batterie noch voll", loese("ek-14-", { c1: 9, h1: 5 }), "im falschen Konto");
  // Messreihe: gewechselte Stelle und gewechselte Starthöhe zählen nicht
  const l11 = lev("ek-11-");
  const zeile = (stelle: number, n: number, start = 8) => {
    const z = normalisiere({ ...levelStart(ENERGIEKONTEN, l11), start, tick: tickAnStelle({ umgebung: true, start }, stelle, n) });
    const m = ENERGIEKONTEN.messen(z);
    if (!m.ok) { fail(w, `Messung an Stelle ${stelle}, Durchgang ${n}: ${m.grund}`); return { werte: {}, einstellung: z }; }
    return { werte: m.werte, einstellung: z };
  };
  soll(true, "Level 11, fünfmal bei B", pruefeLevel(l11, ENERGIEKONTEN, { tabelle: { zeilen: [1, 2, 3, 4, 5].map((n) => zeile(1, n)) } }));
  soll(false, "Level 11, Stelle gewechselt", pruefeLevel(l11, ENERGIEKONTEN, { tabelle: { zeilen: [zeile(2, 1), zeile(2, 2), zeile(2, 3), zeile(1, 4), zeile(1, 5)] } }));
  soll(false, "Level 11, Starthöhe gewechselt", pruefeLevel(l11, ENERGIEKONTEN, { tabelle: { zeilen: [zeile(2, 1), zeile(2, 2), zeile(2, 3), zeile(2, 4, 6), zeile(2, 5, 6)] } }));
  soll(false, "Level 11, vier Messwerte", pruefeLevel(l11, ENERGIEKONTEN, { tabelle: { zeilen: [1, 2, 3, 4].map((n) => zeile(2, n)) } }));
  if (ENERGIEKONTEN.messen(normalisiere({ tick: 50 })).ok) fail(w, "Messen zwischen zwei Stellen gilt");
  // Zahlen aus den Aufgabentexten stimmen mit der Simulation überein
  const flummi = normalisiere(lev("ek-12-").setup.start!), ff = fahrt(flummi);
  const oben = ff.werte(lev("ek-12-").musterloesung.zustand!.tick as number);
  if (Math.abs(oben.H - 6.4) > 0.05 || Math.abs(oben.T - 1.6) > 0.05) fail(w, `Level 12: H ${oben.H}, T ${oben.T} statt 6,4 und 1,6`);
  const loop = fahrt(normalisiere(lev("ek-8-").musterloesung.zustand! && { ...lev("ek-8-").setup.start, start: 5 }));
  if (Math.abs(loop.werte(tickAnStelle({ szene: S.achterbahn, start: 5, umgebung: false }, 2)).B - 1) > 0.05) fail(w, "Level 8: oben im Looping ist nicht 1 Kästchen Bewegungsenergie");
  const T = [1, 2, 3, 4, 5, 6].map((n) => fahrt(normalisiere({ umgebung: true })).werte(tickAnStelle({ umgebung: true }, 2, n)).T);
  if (T.slice(2).some((t, i) => t - T[i + 1]! >= T[i + 1]! - T[i]!)) fail(w, `Level 11: Der Zuwachs von T wird nicht kleiner (${T.map((t) => t.toFixed(2)).join(", ")})`);
}
