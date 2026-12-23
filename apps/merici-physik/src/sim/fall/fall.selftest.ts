// Selbsttest des Fallversuchs: Fallzeiten, Luftwiderstand, Unabhängigkeit des Wurfs vom Abschuss, Auswertungen mit Messwerten.
import { auswerten, uebernehmen, leereTabelle } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { FALL } from "./def";
import { bildOrt, dauer, normalisiere, wegNach, wurfOrt, wurfweite, zeitFuer, KOERPER, STUFEN } from "./physik";

type Fail = (where: string, message: string) => void;
const nah = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

export function runFallSelftest(fail: Fail) {
  const w = "Fall";
  if (!nah(dauer(normalisiere({ s: 1.5, luft: 0 })), Math.sqrt(3 / 9.81))) fail(w, "Fallzeit ohne Luft");
  for (const c of KOERPER) if (!nah(wegNach(zeitFuer(1.5, 9.81, c.k), 9.81, c.k), 1.5)) fail(w, `Weg und Zeit passen nicht: ${c.name}`);
  const stahl = dauer(normalisiere({ s: 1.5 })), holz = dauer(normalisiere({ s: 1.5, koerper: 1 })), blatt = dauer(normalisiere({ s: 1.5, koerper: 3 }));
  if (!(holz - stahl < 0.005 && holz > stahl)) fail(w, `Holz gegen Stahl: ${holz - stahl}`);
  if (!(blatt > 2 * stahl)) fail(w, "Papierblatt fällt nicht deutlich langsamer");
  const wu = normalisiere({ versuch: 1, h: 0.8, stufe: 3 });
  if (dauer(wu) !== dauer(normalisiere({ ...wu, stufe: 1 }))) fail(w, "Flugzeit hängt von der Abwurfgeschwindigkeit ab");
  if (!nah(wurfOrt(wu, dauer(wu)).x, STUFEN[3]! * dauer(wu))) fail(w, "Wurfweite");
  if (Math.abs(wurfweite(wu) - STUFEN[3]! * dauer(wu)) > 0.02) fail(w, "Streuung des Abdrucks zu groß");
  if (!nah(bildOrt(wu, 4).y, 0.5 * 9.81 * 0.04, 0.05)) fail(w, "Einzelbild");
  if (FALL.messen(normalisiere({ los: 0 })).ok) fail(w, "Messen ohne Fall");
  if (FALL.messen(normalisiere({ los: 1 }), 0.1).ok) fail(w, "Messen während des Falls");

  const los = normalisiere({ s: 0.4, los: 1 });
  if (!(los.los > 0) || normalisiere(los).los !== los.los) fail(w, "Losgelassen bleibt nicht bestehen");
  if (normalisiere({ ...los, s: 1.6 }).los !== 0) fail(w, "Nach dem Umstellen fällt die Kugel von selbst noch einmal");

  // Messreihe mit ehrlichen Ablesungen auf den Millimeter
  let tab: Messtabelle = leereTabelle();
  [0.4, 0.8, 1.2, 1.6, 2].forEach((s, i) => {
    const z: SimZustand = normalisiere({ s, los: 1, lauf: i + 1, ablesen: 1 });
    const m = FALL.messen(z);
    const soll = m.ok ? Number(m.werte.s!.toFixed(3)) : 0;
    tab = uebernehmen(FALL, z, tab, 30, undefined, { s: soll }).tabelle;
  });
  const g = auswerten(FALL.auswertungen.find((a) => a.id === "s-t2")!, tab).ergebnis;
  if ("fehler" in g || !nah(g.wert, 9.81, 0.015)) fail(w, `g aus der Messreihe: ${JSON.stringify(g)}`);

  // Wurfmessung: v0 aus w² gegen h, Flugzeit steht in keiner Spalte
  let wt: Messtabelle = leereTabelle();
  [0.3, 0.55, 0.8, 1.05, 1.2].forEach((h, i) => {
    const z: SimZustand = normalisiere({ versuch: 1, stufe: 3, h, los: 1, lauf: i + 1 });
    const m = FALL.messen(z);
    wt = uebernehmen(FALL, z, wt, 30, undefined, { w: m.ok ? Number(m.werte.w!.toFixed(3)) : 0 }).tabelle;
  });
  const v = auswerten(FALL.auswertungen.find((a) => a.id === "w2-h")!, wt).ergebnis;
  if ("fehler" in v || !nah(v.wert, STUFEN[3]!, 0.015)) fail(w, `v0 aus w² gegen h: ${JSON.stringify(v)}`);
  if (FALL.spaltenFuer!(normalisiere({ versuch: 1 })).some((s) => s.id !== "h" && s.id !== "w")) fail(w, "Wurftabelle verrät die Flugzeit");
  if (FALL.kennzahlen(normalisiere({ gesehen: 2 })).holzFiel !== "ja") fail(w, "Merker Holzkugel");
}
