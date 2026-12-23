// Selbsttest des Franck-Hertz-Kurses: unbekanntes Gas, Ablesen am Voltmeter (auch im ungünstigsten Fall innerhalb der Toleranz), Leuchtschicht-Ort,
// Gegenspannung, Level-Ziele gegen falsche Einstellungen. Die allgemeinen Prüfungen stehen in quanten.selftest.ts und kurse.selftest.ts.
import { ablesungEintragen, auswerten, leereTabelle, uebernehmen } from "../kern/messtabelle";
import { levelStart, pruefeErgebnis, pruefeZustand } from "../kern/kurs";
import { E_LADUNG } from "../kern/welle";
import { FRANCK_HERTZ as DEF } from "./def";
import { FH_LEVEL, FH_MAXIMA_X } from "./kurs";
import { GASE, START, auffaengerStrom, maxima, normalisiere, schichtOrt, schichtenZahl } from "./physik";
import { bereichU, toleranzU, voltmeter } from "./ablese";

type Fail = (where: string, message: string) => void;

export function runFranckHertzKursSelftest(fail: Fail) {
  const w = "Franck-Hertz-Kurs";
  const x = (e: Record<string, number> = {}) => normalisiere({ ...START, gas: 2, U2x: 3, ablesen: 1, ...e });
  const m = maxima(x());
  if (m.length < 4) fail(w, `Gas X: nur ${m.length} Maxima`);
  const abst = (m[m.length - 1]! - m[0]!) / (m.length - 1);
  if (Math.abs(abst / GASE[2]!.Ea - 1) > 0.02) fail(w, `Gas X: Abstand ${abst} statt ${GASE[2]!.Ea}`);
  if (maxima(x({ U2x: 0 })).length !== 0) fail(w, "Ohne Gegenspannung darf es keine Maxima geben");
  // Voltmeter: Zeiger im Bereich, Toleranz ein halber Teilstrich
  for (const u of [...FH_MAXIMA_X, 0, 60]) {
    const v = voltmeter(x({ U1x: u }));
    if (v.wert > v.bereiche[0]!.max) fail(w, `Voltmeter: ${u} V außerhalb des Bereichs`);
  }
  if (bereichU(x()).max !== 60 || toleranzU(x()) !== 0.5) fail(w, "Voltmeter beim Gas X: Bereich oder Toleranz");
  // Messauftrag: jede Ablesung um die ganze Toleranz daneben muss noch gelten
  const level = FH_LEVEL.find((l) => l.id === "fh-3-gasx")!;
  if (level.ziel.typ !== "ergebnis") return fail(w, "fh-3-gasx: kein Ergebnis-Level");
  const ziel = level.ziel;
  for (const [a, b] of [[1, 1], [-1, -1], [1, -1], [-1, 1]] as const) {
    let tab = leereTabelle();
    FH_MAXIMA_X.slice(0, 4).forEach((u, i, alle) => {
      const r = uebernehmen(DEF, x({ U1x: u }), tab);
      if (!r.zeile) return fail(w, `Messwert bei ${u} V: ${r.fehler}`);
      if (r.zeile.werte.U !== undefined) fail(w, "U steht ohne Ablesen in der Tabelle");
      const nr = ablesungEintragen(DEF, r.tabelle, r.zeile, "n", i + 1);
      if (!nr.urteil.ok) return fail(w, `Nummer ${i + 1} abgelehnt: ${nr.urteil.hinweis}`);
      const offen = nr.tabelle.zeilen.find((q) => q.werte.U === undefined)!;
      const e = ablesungEintragen(DEF, nr.tabelle, offen, "U", u + (i < alle.length / 2 ? a : b) * toleranzU(x()));
      if (!e.urteil.ok) fail(w, `Ablesung ${u} V mit Toleranz abgelehnt: ${e.urteil.hinweis}`);
      tab = e.tabelle;
    });
    const lauf = auswerten(DEF.auswertungen.find((q) => q.id === "Ea")!, tab, 4);
    if ("fehler" in lauf.ergebnis) return fail(w, lauf.ergebnis.fehler);
    if (!pruefeErgebnis(level, lauf.ergebnis.wert).ok) fail(w, `Messauftrag im ungünstigsten Fall daneben: ${lauf.ergebnis.wert / E_LADUNG} eV`);
  }
  // typischer Fehler: Lage des ersten Maximums oder das Doppelte zählt nicht
  for (const eV of [m[1]!, 2 * GASE[2]!.Ea, GASE[0]!.Ea, GASE[1]!.Ea]) if (pruefeErgebnis(level, eV * E_LADUNG).ok) fail(w, `${eV} eV darf nicht gelten`);
  if (ziel.anzeige?.einheit !== "eV") fail(w, "Eingabe in eV");
  // das erste Maximum allein taugt nicht: es liegt deutlich neben E_a
  if (!(m[0]! > 1.1 * GASE[2]!.Ea)) fail(w, `Gas X: erstes Maximum ${m[0]} zu nah an E_a`);
  if (pruefeErgebnis(level, m[0]! * E_LADUNG).ok) fail(w, "Lage des ersten Maximums darf nicht gelten");
  // Schicht in der Mitte: nur um 39 V, und dort leuchtet genau eine Schicht
  const mitte = FH_LEVEL.find((l) => l.id === "fh-2-mitte")!;
  const bei = (U1: number) => pruefeZustand(mitte, DEF, { ...levelStart(DEF, mitte), U1 }).ok;
  if (!bei(39.3) || !bei(41) || bei(20) || bei(25) || bei(34) || bei(44) || bei(55) || bei(75)) fail(w, "fh-2-mitte: falsche Spannungen gelten");
  const ne = (U1: number) => normalisiere({ ...START, gas: 0, U1 });
  if (schichtOrt(ne(10)) !== 2 || schichtenZahl(ne(39.3)) !== 1) fail(w, "Ort der Leuchtschicht");
  // Vorhersagen: die Gegenspannung senkt den Strom, der Strom bricht bei Neon ein
  const g = (U2: number) => auffaengerStrom(normalisiere({ ...START, gas: 0, U1: 6, U2 }));
  if (!(g(8) < 0.2 * g(0))) fail(w, "Gegenspannung senkt den Strom bei 6 V nicht");
  const i = (U1: number) => auffaengerStrom(normalisiere({ ...START, gas: 0, U1, U2: 6 }));
  if (!(i(24) < 0.3 * i(20) && i(30) > i(24))) fail(w, "Neon: kein Einbruch hinter dem ersten Maximum");
}
