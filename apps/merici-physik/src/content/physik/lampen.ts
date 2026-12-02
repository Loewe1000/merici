// Lampenrätsel (Format „lampenraetsel“, Klasse 5): Lampen auf einem Brett, die Leitungen sind verdeckt. Das Kind dreht Lampen heraus und
// beobachtet, welche weiter leuchten; daraus erschließt es die Schaltung (Reihe, parallel, gemischt). Die Schaltung ist ein Reihen-Parallel-Netz
// (Baum). Eine Lampe leuchtet, wenn sie drin ist und ein geschlossener Weg durch sie führt: Für jede Reihenschaltung auf dem Weg von der Lampe zur
// Batterie müssen alle anderen Glieder leiten. Rein qualitativ (keine Helligkeit).
import type { LampenNetz, Rng } from "../types";
import { shuffled } from "../blocks/util-common";

export const istLampe = (n: LampenNetz): n is { lampe: number } => "lampe" in n;
const kinder = (n: LampenNetz): LampenNetz[] => ("reihe" in n ? n.reihe : "parallel" in n ? n.parallel : []);

/** alle Lampennummern im Netz */
export const lampenIn = (n: LampenNetz): number[] => (istLampe(n) ? [n.lampe] : kinder(n).flatMap(lampenIn));

/** leitet das Netz, wenn die Lampen in weg herausgedreht sind? */
export function leitet(n: LampenNetz, weg: ReadonlySet<number>): boolean {
  if (istLampe(n)) return !weg.has(n.lampe);
  if ("reihe" in n) return n.reihe.every((k) => leitet(k, weg));
  return n.parallel.some((k) => leitet(k, weg));
}

/** Lampen, die leuchten (Nummern), wenn die Lampen in weg herausgedreht sind */
export function leuchtende(netz: LampenNetz, weg: ReadonlySet<number>): Set<number> {
  const an = new Set<number>();
  // geht: Der Rest des Kreises außerhalb dieses Teilnetzes ist geschlossen
  const gehe = (n: LampenNetz, geht: boolean) => {
    if (!geht) return;
    if (istLampe(n)) { if (!weg.has(n.lampe)) an.add(n.lampe); return; }
    if ("reihe" in n) n.reihe.forEach((k, i) => gehe(k, n.reihe.every((x, j) => j === i || leitet(x, weg))));
    else n.parallel.forEach((k) => gehe(k, true));
  };
  gehe(netz, true);
  return an;
}

/** gleichwertige Netze gleich schreiben: gleiche Art verschachtelt zusammenfassen, Glieder sortieren */
export function normal(n: LampenNetz): LampenNetz {
  if (istLampe(n)) return n;
  const art = "reihe" in n ? "reihe" : "parallel";
  const flach = kinder(n).map(normal).flatMap((k) => (art in k ? kinder(k) : [k]));
  if (flach.length === 1) return flach[0]!;
  const sortiert = [...flach].sort((a, b) => schluessel(a).localeCompare(schluessel(b)));
  return art === "reihe" ? { reihe: sortiert } : { parallel: sortiert };
}
export function schluessel(n: LampenNetz): string {
  if (istLampe(n)) return `L${n.lampe}`;
  const k = kinder(normal(n)).map(schluessel);
  return ("reihe" in n ? "R(" : "P(") + k.join(",") + ")";
}
export const gleich = (a: LampenNetz, b: LampenNetz) => schluessel(normal(a)) === schluessel(normal(b));

/** Art der Verbindung zweier Lampen: tiefster gemeinsamer Knoten ist eine Reihen- oder Parallelschaltung */
export function verbindung(netz: LampenNetz, a: number, b: number): "reihe" | "parallel" {
  let n = normal(netz);
  for (;;) {
    const ks = kinder(n);
    const ka = ks.find((k) => lampenIn(k).includes(a)), kb = ks.find((k) => lampenIn(k).includes(b));
    if (!ka || !kb) throw new Error("Lampenrätsel: Lampe fehlt im Netz");
    if (ka !== kb) return "reihe" in n ? "reihe" : "parallel";
    n = ka;
  }
}

/** zufälliges Netz über die Lampen 1 … anzahl; tiefe = höchstens so viele Ebenen; gemischt = nicht nur Reihe oder nur parallel */
export function zufallsNetz(rng: Rng, anzahl: number, opts: { gemischt?: boolean; tiefe?: number } = {}): LampenNetz {
  const tiefe = opts.tiefe ?? 3;
  const bau = (lampen: number[], art: "reihe" | "parallel", ebene: number): LampenNetz => {
    if (lampen.length === 1) return { lampe: lampen[0]! };
    const maxGruppen = lampen.length;
    // Anzahl der Glieder: 2 bis alle; ganz unten (letzte Ebene) alle einzeln
    const g = ebene >= tiefe ? maxGruppen : 2 + Math.floor(rng() * (maxGruppen - 1));
    const gemischt = shuffled(rng, lampen);
    const gruppen: number[][] = Array.from({ length: g }, (_, i) => [gemischt[i]!]);
    gemischt.slice(g).forEach((l) => gruppen[Math.floor(rng() * g)]!.push(l));
    const andere = art === "reihe" ? "parallel" : "reihe";
    const glieder = gruppen.map((gr) => bau(gr.sort((x, y) => x - y), andere, ebene + 1));
    return art === "reihe" ? { reihe: glieder } : { parallel: glieder };
  };
  for (let versuch = 0; versuch < 200; versuch++) {
    const netz = normal(bau(Array.from({ length: anzahl }, (_, i) => i + 1), rng() < 0.5 ? "reihe" : "parallel", 1));
    const rein = kinder(netz).every(istLampe);
    if (opts.gemischt === undefined || opts.gemischt === !rein) return netz;
  }
  throw new Error("Lampenrätsel: kein passendes Netz gefunden");
}

/** Text des Netzes: „L1 in Reihe mit (L2 parallel zu L3)“ */
export function netzText(n: LampenNetz, oben = true): string {
  if (istLampe(n)) return `L${n.lampe}`;
  const teile = kinder(n).map((k) => netzText(k, false));
  const t = "reihe" in n ? teile.join(" in Reihe mit ") : teile.join(" parallel zu ");
  return oben ? t : `(${t})`;
}
