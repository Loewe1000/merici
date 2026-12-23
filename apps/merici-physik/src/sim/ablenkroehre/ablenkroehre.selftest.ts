// Selbsttest der Ablenkröhre: Physik gegen bekannte Werte, Auswertungen mit verrauschten Ablesungen, Kurs-Fallen.
import { auswerten } from "../kern/messtabelle";
import { pruefeZustand } from "../kern/kurs";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { ABLENKROEHRE as S } from "./def";
import { ABLENK_LEVEL } from "./kurs";
import { K, auslenkung, bahn, feldVon, geschwindigkeit, messwert, normalisiere, START } from "./physik";

type Fail = (where: string, message: string) => void;

export function runAblenkroehreSelftest(fail: Fail) {
  const w = "Ablenkröhre";
  const nah = (name: string, ist: number, soll: number, rel = 0.002) => { if (!(Math.abs(ist - soll) <= rel * Math.abs(soll))) fail(w, `${name}: ${ist} statt ${soll}`); };
  nah("v bei 2 kV", geschwindigkeit(2000), 2.652e7);
  const z = normalisiere({ ...START, UB: 2500, UA: 1100 });
  nah("y(5 cm)", auslenkung(feldVon(z), 0.05) * 100, (1.1 / 2.5) * 25 / 21.6);
  nah("y(10) = 4·y(5)", auslenkung(feldVon(z), 0.1), 4 * auslenkung(feldVon(z), 0.05));
  // Bewegung numerisch: a = eU/(md) über die Plattenlänge
  const v = geschwindigkeit(2500), a = (K.e * 1100) / (K.m * K.d);
  nah("Bahn aus Bewegungsgleichung", auslenkung(feldVon(z), 0.08), (a / 2) * (0.08 / v) ** 2);
  // kurze Platten: stetig, Gerade mit Steigung am Ende
  const k = normalisiere({ ...START, UB: 3000, UA: 1500, platten: 1 });
  const f = feldVon(k);
  nah("stetig am Plattenende", auslenkung(f, 0.05 + 1e-9), auslenkung(f, 0.05 - 1e-9), 1e-5);
  nah("Gerade", auslenkung(f, 0.09) - auslenkung(f, 0.07), ((1500 * 0.05) / (2 * K.d * 3000)) * 0.02);
  const platte = bahn(normalisiere({ ...START, UB: 1000, UA: 5000 }));
  if (platte.ende !== "platte" || Math.abs(platte.yEnde - K.d / 2) > 1e-9) fail(w, "starke Ablenkung muss auf der Platte enden");
  if (messwert(normalisiere({ ...START, UB: 1000, UA: 5000 })).ok) fail(w, "hinter dem Plattentreffer darf nicht gemessen werden");
  if (bahn(normalisiere({ ...START, UB: 900 })).sichtbar || bahn(normalisiere({ ...START, heizung: false })).sichtbar) fail(w, "Spur ohne Heizung oder bei kleiner Spannung");
  // unbekannte Größen dürfen weder in Werten noch in Spalten oder Gerätedaten stehen
  const u = { ...START, unbekannt: 1, UB: 3400, UA: 900, ablesen: 2 };
  const m = S.messen(u);
  if (!m.ok || "UB" in m.werte) fail(w, "unbekannte Spannung steht in der Messung");
  if (S.spaltenFuer!(u).some((s) => s.id === "UB")) fail(w, "unbekannte Spannung hat eine Spalte");
  if (JSON.stringify(S.datenFuer!({ ...START, unbekannt: 2 })).includes("4{,}5")) fail(w, "Gerätedaten nennen den unbekannten Abstand");

  // Ergebnis-Level: Ablesungen mit je ±1 mm (abwechselnd) müssen innerhalb der Toleranz landen
  for (const level of ABLENK_LEVEL) {
    if (level.ziel.typ !== "ergebnis") continue;
    const reihen: [string, Partial<SimZustand>[]][] = [[level.ziel.auswertung, level.musterloesung.messreihe!], ...Object.entries(level.musterloesung.reihen ?? {})];
    for (const [id, reihe] of reihen) {
      for (const stoer of [(i: number) => (i % 2 ? 0.001 : -0.001), () => 0.0005, () => -0.0005]) {
        const tab: Messtabelle = { zeilen: [] };
        reihe.forEach((teil, i) => {
          const zs = S.normalisiere({ ...S.start, ...level.setup.start, ...teil });
          const r = S.messen(zs);
          if (!r.ok) { fail(w, `${level.id}: ${r.grund}`); return; }
          tab.zeilen.push({ werte: { ...r.werte, y: r.werte.y! + stoer(i) }, einstellung: { ...zs } });
        });
        const erg = auswerten(S.auswertungen.find((x) => x.id === id)!, tab).ergebnis;
        if ("fehler" in erg) fail(w, `${level.id} ${id}: ${erg.fehler}`);
        else if (Math.abs(erg.wert / level.ziel.wert - 1) > level.ziel.relTol) fail(w, `${level.id} ${id}: ${erg.wert} zu weit von ${level.ziel.wert}`);
      }
    }
  }
  // freies Ablesen: die Streuung bleibt unter 0,4 mm und die Spur springt mit der Spannung nie zurück
  for (const xm of [2, 6, 10]) {
    let vorher = -Infinity;
    for (let ua = 0; ua <= 2000; ua += 100) {
      const zs = normalisiere({ ...START, UB: 3000, UA: ua, ablesen: 2, xm });
      const r = messwert(zs);
      if (!r.ok) continue;
      if (Math.abs(r.y - auslenkung(feldVon(zs), xm / 100)) > 0.0004 || r.y < vorher) fail(w, `Streuung bei x = ${xm} cm, ${ua} V`);
      vorher = r.y;
    }
  }
  // Zielkreuz: nur 1,5 kV trifft
  const ziel = ABLENK_LEVEL.find((l) => l.id === "ablenk-3-treffen")!;
  for (let ua = -5000; ua <= 5000; ua += 100) {
    const ok = pruefeZustand(ziel, S, { ...S.start, ...ziel.setup.start, UA: ua }).ok;
    if (ok !== (ua === 1500)) fail(w, `Zielkreuz bei U_y = ${ua}: ${ok}`);
  }
}
