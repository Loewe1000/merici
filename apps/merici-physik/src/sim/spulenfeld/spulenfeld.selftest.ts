// Selbsttest des Magnetfeld-Labors: Felder gegen bekannte Werte, Kompassrichtungen, Nullabgleich, Sonde, Eisenkern, Messreihen mit Ablesefehlern.
import { levelStart, pruefeLevel } from "../kern/kurs";
import { auswerten } from "../kern/messtabelle";
import type { Messtabelle } from "../kern/typen";
import { SPULENFELD } from "./def";
import { SPULENFELD_LEVEL } from "./kurs";
import { K, MU0, TARA0, abgeglichen, anzeige, einstellungsKennung, feldAmOrt, langeSpule, nadel, normalisiere, quellenFeld, spuleB } from "./physik";

type Fail = (where: string, message: string) => void;

export function runSpulenfeldSelftest(fail: Fail) {
  const w = "Magnetfeld-Labor";
  const nah = (ist: number, soll: number, rel: number, was: string) => { if (!(Math.abs(ist - soll) <= rel * Math.abs(soll))) fail(w, `${was}: ${ist} statt ${soll}`); };

  // lange Spule: Mitte fast wie die Näherung, Ende halb
  nah(spuleB(300, 0.4, 1, 0), langeSpule(300, 0.4, 1), 0.01, "Mitte der langen Spule");
  nah(spuleB(300, 0.4, 1, 0.2), spuleB(300, 0.4, 1, 0) / 2, 0.02, "Ende der Spule");
  nah(langeSpule(500, 0.5, 2), 2.5e-3, 0.02, "Rechenbeispiel 500 Windungen");
  // Draht: μ0·I/(2πr), Umlauf gegen den Uhrzeigersinn (von oben): rechts vom Draht nach hinten
  const d = { quelle: 1, strom: true, umgepolt: false };
  const [bx, bz] = quellenFeld(d, 0.05, 0);
  nah(Math.hypot(bx, bz), (MU0 * K.leiter.strom) / (2 * Math.PI * 0.05), 1e-9, "Drahtfeld");
  if (!(bz < 0 && Math.abs(bx) < 1e-12)) fail(w, "Drahtfeld: falsche Richtung");
  if (!(nadel({ ...d, strom: false }, 0.05, 0)[1] < -0.99)) fail(w, "Ohne Strom zeigt die Nadel nicht nach Norden");
  // vorn vor dem Draht zeigt die Nadel mit Strom nach rechts
  if (!(nadel(d, 0, 0.04)[0] > 0.9)) fail(w, "Nadel vor dem Draht nicht quer");
  // Magnet und Spule: außen an der Seite nach links, innen und am Ende nach rechts
  for (const q of [{ quelle: 0, strom: true, umgepolt: false }, { quelle: 2, strom: true, umgepolt: false }]) {
    if (!(nadel(q, 0, 0.07)[0] < -0.7)) fail(w, `Quelle ${q.quelle}: Seite zeigt nicht nach links`);
    if (!(nadel(q, 0.1, 0)[0] > 0.9)) fail(w, `Quelle ${q.quelle}: Ende zeigt nicht nach rechts`);
  }
  if (!(nadel({ quelle: 2, strom: true, umgepolt: false }, 0, 0)[0] > 0.95)) fail(w, "Spule innen zeigt nicht nach rechts");

  // Teslameter: ohne Abgleich Nullpunktfehler, nach Abgleich null, mit Abgleich bei Strom negativ
  const bank = (o: Record<string, number | boolean>) => normalisiere({ versuch: 1, N: 300, l: 0.4, ...o });
  nah(anzeige(bank({ tara: 0 }))!.wert, K.nullpunkt, 0.1, "Nullpunktfehler");
  if (Math.abs(anzeige(bank({ tara: TARA0 }))!.wert) > 2e-5 || !abgeglichen(bank({ tara: TARA0 }))) fail(w, "Nach dem Abgleich nicht null");
  const falsch = anzeige(bank({ I: 2, tara: 0 }))!.wert;
  if (abgeglichen(bank({ tara: falsch })) || !(anzeige(bank({ I: 0, tara: falsch }))!.wert < -1e-3)) fail(w, "Abgleich bei Strom wirkt nicht");
  nah(anzeige(bank({ I: 2 }))!.wert, feldAmOrt(bank({ I: 2 })), 0.02, "Anzeige bei 2 A");
  if (Math.abs(anzeige(bank({ I: 2, winkel: 90 }))!.wert) > 3e-5) fail(w, "Sonde längs zum Feld zeigt nicht null");
  // Anzeige wächst mit dem Strom, auch bei kleinster Windungsdichte
  let vor = -1;
  for (let i = 0; i <= 100; i++) {
    const a = anzeige(bank({ N: 100, l: 0.6, I: i * 0.05 }))!.wert;
    if (a < vor) { fail(w, `Anzeige springt rückwärts bei I = ${i * 0.05}`); break; }
    vor = a;
  }
  // Eisenkern: Vielfaches am Ende, Sonde bleibt außerhalb der Spule
  const ohne = bank({ I: 3, x: 0.21 }), mit = bank({ I: 3, x: 0.21, kern: true });
  if (!(feldAmOrt(mit) > 5 * feldAmOrt(ohne))) fail(w, "Eisenkern verstärkt zu wenig");
  if (bank({ x: 0, kern: true }).x < 0.2) fail(w, "Sonde mit Kern in der Spule");

  // Jede Messreihe mit ehrlich abgelesenen Werten (auf 0,01 mT gerundet, um eine Stelle daneben) landet in der Toleranz
  for (const level of SPULENFELD_LEVEL) {
    if (level.ziel.typ !== "ergebnis") continue;
    const ziel = level.ziel;
    for (const id of level.setup.auswertungen ?? []) {
      const reihe = level.musterloesung.reihen?.[id] ?? level.musterloesung.messreihe!;
      for (const versatz of [-1e-5, 1e-5]) {
        const tab: Messtabelle = { zeilen: reihe.map((t) => {
          const z = SPULENFELD.normalisiere({ ...levelStart(SPULENFELD, level), ...t });
          const m = SPULENFELD.messen(z);
          return { werte: m.ok ? { ...m.werte, B: m.werte.B! + versatz } : {}, einstellung: { ...z } };
        }) };
        const e = auswerten(SPULENFELD.auswertungen.find((a) => a.id === id)!, tab).ergebnis;
        if ("fehler" in e) { fail(w, `${level.id} ${id}: ${e.fehler}`); continue; }
        nah(e.wert, ziel.wert, ziel.relTol, `${level.id} ${id}`);
        if (!pruefeLevel(level, SPULENFELD, { ergebnis: e.wert, tabelle: tab }).ok) fail(w, `${level.id} ${id}: eigene Zahl gilt nicht`);
      }
    }
  }
  // Feld auf Bestellung: passender Strom gilt, grob daneben oder ohne Nachmessen nicht
  const e = SPULENFELD_LEVEL.find((x) => x.id === "spf-11-einstellen")!;
  for (const [I, ok] of [[2.55, false], [2.65, true], [2.7, true], [2.8, false]] as const) {
    const zustand = { ...levelStart(SPULENFELD, e), I, nach: einstellungsKennung({ N: 300, l: 0.4, I }) };
    if (pruefeLevel(e, SPULENFELD, { zustand }).ok !== ok) fail(w, `2,5 mT bei ${I} A: erwartet ${ok}`);
  }
  if (pruefeLevel(e, SPULENFELD, { zustand: { ...levelStart(SPULENFELD, e), I: 2.65 } }).ok) fail(w, "2,5 mT ohne Nachmessen gilt");
  // „genau 3 mT“: Start zu schwach, zu starkes Feld zählt nicht
  const l = SPULENFELD_LEVEL.find((x) => x.id === "spf-7-nach-mass")!;
  if (pruefeLevel(l, SPULENFELD, { zustand: levelStart(SPULENFELD, l) }).ok) fail(w, "3 mT am Start erreicht");
  if (pruefeLevel(l, SPULENFELD, { zustand: { ...levelStart(SPULENFELD, l), N: 300, l: 0.4, I: 3.35 } }).ok) fail(w, "Zu starkes Feld gilt");
}
