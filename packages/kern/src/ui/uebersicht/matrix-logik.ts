// Aufbau der Matrix einer Klasse (Paket 11) ohne React: welche Fächer Spalten sind, welche Kinder in der Tabelle, in der Liste ohne Verknüpfung oder unter
// „Vermutlich doppelt“ stehen und welche Zeilen aufeinander verweisen. Für den Bildschirm (Matrix.tsx) und das PDF (server/kennzahlen/druck-daten.ts).
import type { KlasseGesamt, MatrixZeile } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";

const klein = (t: string) => t.trim().toLocaleLowerCase("de");

export function matrixAufbau(klasse: KlasseGesamt, zeilen: readonly MatrixZeile[], ohneKonto: readonly MatrixZeile[], nurAuffaellig = false) {
  // Spalten: Fächer im Einsatz und Fächer, die nicht antworten (damit der Ausfall sichtbar bleibt)
  const spalten = klasse.faecher.map((f, index) => ({ f, index })).filter(({ f }) => f.imEinsatz || f.status === "nicht-erreichbar" || f.status === "wird-gerechnet");
  // Namen, die mehrmals vorkommen (zwei Konten, auch in verschiedenen Fächern): die Zeile nennt dazu ihre Fächer
  const zaehler = new Map<string, number>();
  for (const z of [...zeilen, ...ohneKonto]) zaehler.set(klein(z.name), (zaehler.get(klein(z.name)) ?? 0) + 1);
  const mehrfach = (z: MatrixZeile) => (zaehler.get(klein(z.name)) ?? 0) > 1;
  /** Fächer mit einem Konto des Kindes (als Spaltennummern) */
  const spaltenVon = (z: MatrixZeile) => spalten.filter(({ index }) => { const c = z.zellen[index]; return !!c && c.zustand !== "nicht-im-einsatz"; }).map(({ index }) => index);
  const faecherDerZeile = (z: MatrixZeile): string => (z.nurFach ? fachName(z.nurFach.fach) : spaltenVon(z).map((i) => fachName(klasse.faecher[i]!.fach)).join(", "));
  // Ein Konto steht genau einmal: Gehört ein Konto ohne Verknüpfung (unten) vermutlich zu einer Hauptzeile, verweist diese Zeile darauf
  const passtZu = (oben: MatrixZeile, unten: MatrixZeile) => klein(oben.name) === klein(unten.name) || (!!unten.evtlDasselbe && klein(unten.evtlDasselbe).includes(klein(oben.name)));
  const untenFuer = (oben: MatrixZeile) => ohneKonto.filter((u) => u.nurFach && passtZu(oben, u));
  const obenFuer = (unten: MatrixZeile) => zeilen.filter((o) => passtZu(o, unten));
  /**
   * Zwei Zeilen mit demselben Namen: Die mit den meisten Fächern gilt als erste, die andere nennt sie und ihre Fächer. Teilen beide ein Fach, sind es dort
   * zwei Konten, also vermutlich zwei Kinder; dann nennt jede Zeile nur ihre Fächer.
   */
  const ersteZeile = (z: MatrixZeile): MatrixZeile | null => {
    const gleiche = zeilen.filter((o) => klein(o.name) === klein(z.name));
    const erste = gleiche.reduce((a, b) => (spaltenVon(b).length > spaltenVon(a).length ? b : a), gleiche[0] ?? z);
    return erste === z || spaltenVon(erste).some((i) => spaltenVon(z).includes(i)) ? null : erste;
  };
  const teiltFach = (z: MatrixZeile) => zeilen.some((o) => o !== z && klein(o.name) === klein(z.name) && spaltenVon(o).some((i) => spaltenVon(z).includes(i)));
  /**
   * Vermutlich doppelt: Kinder, deren Name in einem anderen Fach schon mit mehr Fächern in der Tabelle steht. Sie wären dort eine zweite, fast leere Zeile
   * desselben Kindes und stehen deshalb unter der Tabelle.
   */
  const doppelte = zeilen.filter((z) => mehrfach(z) && untenFuer(z).length === 0 && !z.evtlDasselbe && ersteZeile(z) !== null);
  const auffaellig = new Set(klasse.hinweise.filter((h) => !h.positiv).map((h) => h.zeile));
  const gezeigt = zeilen.filter((z) => !doppelte.includes(z) && (!nurAuffaellig || auffaellig.has(z.schluessel)));
  /** Was die Zeile eines Kindes in der Tabelle über seine Konten sagt */
  const angaben = (z: MatrixZeile) => {
    const unten = untenFuer(z);
    const zweite = doppelte.filter((d) => ersteZeile(d) === z);
    // Nenner von „Aktiv in“: Fächer, in denen das Kind ein Konto hat (nicht die Fächer der Klasse)
    const eigene = z.zellen.filter((c) => !!c && c.zustand !== "nicht-im-einsatz").length;
    return {
      /** Fächer, deren Konto unten in einer der Listen steht */
      untenFaecher: new Set([...unten.map((u) => u.nurFach!.fach), ...zweite.flatMap((d) => spaltenVon(d).map((i) => klasse.faecher[i]!.fach))]),
      gleicherName: mehrfach(z) && unten.length === 0 && teiltFach(z),
      aktivText: eigene > 0 ? `${z.aktiveFaecher}\u00a0von\u00a0${eigene}` : "",
    };
  };
  return { spalten, gezeigt, doppelte, angaben, faecherDerZeile, obenFuer, ersteZeile, spaltenVon };
}

export const OHNE_VERKNUEPFUNG_SATZ = "Diese Konten konnten nicht sicher einem Konto in den anderen Fächern zugeordnet werden und stehen deshalb je Fach einzeln.";
export const DOPPELT_SATZ = "Gleicher Name mit eigenem Konto in einem anderen Fach. Sicher ist das nicht. Verbinden können die Plattform-Admins unter „Konten“.";
/** Legende der Zellen (Schwellen wie in regeln.ts: aktiv bis 7 Schultage, gelegentlich bis 20) */
export const MATRIX_LEGENDE = [
  "● aktiv: in den letzten 7 Schultagen geübt. ◐ „vor 12 Schultagen“: gelegentlich, zuletzt vor 8 bis 20 Schultagen. ○ „23 Schultage ruhig“: länger als 20 Schultage nicht geübt.",
  "Die erste Zahl („gesamt“) zählt die Aufgaben des ganzen Schuljahres, „0 in 4 Wo.“ die der letzten vier Wochen. Die vier Balken zeigen die Aufgaben je Woche, die älteste Woche links.",
  "Ein „·“ heißt: Das Kind ist in diesem Fach nicht eingetragen. „offen“ heißt: Das Konto steht unten in der Liste ohne Verknüpfung oder bei „Vermutlich doppelt“.",
] as const;
