// Physik 5, Kapitel 2, Abschnitt 2.4: Lampenrätsel (Wunsch der Lehrkraft 07.11.2026). Auf einem Brett leuchten 2 bis 5 Lampen, die Leitungen sind
// verdeckt. Das Kind dreht Lampen heraus und beobachtet, welche weiter leuchten; dann wählt es den passenden Schaltplan und beschreibt, welche
// Lampen in Reihe und welche parallel geschaltet sind. Stufe 1: 2 oder 3 Lampen; Stufe 2: 3 oder 4 Lampen, gemischt; Stufe 3: 5 Lampen,
// verschachtelt, ähnliche Pläne zur Auswahl.
import type { BlockDef, Content, LampenNetz, Level, Rng } from "../types";
import { gleich, istLampe, leuchtende, netzText, normal, schluessel, zufallsNetz } from "../physik/lampen";
import { aufgabe, block, pick, shuffled, step, type Gen } from "./phy5-kit";

const brett = (netz: LampenNetz): Content => ({ t: "lampen", netz, ansicht: "brett" });
const plan = (netz: LampenNetz): Content => ({ t: "lampen", netz, ansicht: "plan" });
const BUCHSTABEN = ["A", "B", "C", "D"];

/** Beobachtungen beim Herausdrehen je einer Lampe: Lampe → Menge der leuchtenden */
const einzeln = (netz: LampenNetz, n: number) => Array.from({ length: n }, (_, i) => [...leuchtende(netz, new Set([i + 1]))].sort().join(","));
const unterschiede = (a: LampenNetz, b: LampenNetz, n: number) => { const x = einzeln(a, n), y = einzeln(b, n); return x.filter((v, i) => v !== y[i]).length; };

/** Rückmeldung zu einem falschen Plan: eine Beobachtung, die nicht passt */
function grundFuer(falsch: LampenNetz, richtig: LampenNetz, n: number, start = 0): string {
  for (let j = 0; j < n; j++) {
    const l = ((j + start) % n) + 1;
    const a = leuchtende(falsch, new Set([l])), b = leuchtende(richtig, new Set([l]));
    const anders = Array.from({ length: n }, (_, i) => i + 1).find((k) => k !== l && a.has(k) !== b.has(k));
    if (anders !== undefined) {
      return `Dreh am Brett L${l} heraus. Was passiert mit L${anders}? Und was würde bei diesem Plan mit L${anders} passieren?`;
    }
  }
  const alle = Array.from({ length: n }, (_, i) => i + 1);
  for (let j = 0; j < n; j++) {
    const l1 = ((j + start) % n) + 1;
    for (const l2 of alle.filter((k) => k > l1)) {
      const a = leuchtende(falsch, new Set([l1, l2])), b = leuchtende(richtig, new Set([l1, l2]));
      const anders = alle.find((k) => k !== l1 && k !== l2 && a.has(k) !== b.has(k));
      if (anders !== undefined) return `Dreh am Brett L${l1} und L${l2} zugleich heraus. Was passiert mit L${anders}? Und was würde bei diesem Plan mit L${anders} passieren?`;
    }
  }
  return "Dieser Plan verhält sich anders als das Brett. Dreh auch zwei Lampen gleichzeitig heraus und vergleiche.";
}

/** falsche Pläne: verschieden vom richtigen und untereinander; bei aehnlich die mit den wenigsten Unterschieden */
function falschePlaene(rng: Rng, richtig: LampenNetz, n: number, anzahl: number, aehnlich: boolean): LampenNetz[] {
  const gesehen = new Set([schluessel(normal(richtig))]);
  const kandidaten: LampenNetz[] = [];
  for (let i = 0; i < 300 && kandidaten.length < 40; i++) {
    const k = zufallsNetz(rng, n, { tiefe: n <= 3 ? 2 : 3 });
    const s = schluessel(normal(k));
    if (gesehen.has(s)) continue;
    gesehen.add(s);
    kandidaten.push(k);
  }
  const sortiert = aehnlich ? [...kandidaten].sort((a, b) => unterschiede(a, richtig, n) - unterschiede(b, richtig, n)) : shuffled(rng, kandidaten);
  return sortiert.slice(0, anzahl);
}

/** Paare von Lampen, die direkt in Reihe oder direkt parallel liegen (beide unmittelbar Glieder derselben Schaltung) */
function direktePaare(netz: LampenNetz): { a: number; b: number; art: "reihe" | "parallel" }[] {
  const paare: { a: number; b: number; art: "reihe" | "parallel" }[] = [];
  const gehe = (n: LampenNetz) => {
    if (istLampe(n)) return;
    const art = "reihe" in n ? "reihe" : "parallel";
    const ks = "reihe" in n ? n.reihe : n.parallel;
    const lampen = ks.filter(istLampe).map((k) => k.lampe);
    lampen.forEach((a, i) => lampen.slice(i + 1).forEach((b) => paare.push({ a: Math.min(a, b), b: Math.max(a, b), art })));
    ks.forEach(gehe);
  };
  gehe(normal(netz));
  return paare;
}

function waehlePlan(rng: Rng, netz: LampenNetz, n: number, optionen: number, aehnlich: boolean): Content[] {
  const falsche = falschePlaene(rng, netz, n, optionen - 1, aehnlich);
  const alle = shuffled(rng, [netz, ...falsche]);
  const richtig = alle.findIndex((x) => gleich(x, netz));
  return [{
    t: "choice", options: alle.map((_, i) => `Plan ${BUCHSTABEN[i]}`), answer: [richtig], cards: alle.map(plan),
    mistakes: alle.flatMap((x, i) => (i === richtig ? [] : [{ option: i, message: grundFuer(x, netz, n, i), tag: "Plan passt nicht", code: "lampen.plan" }])),
  }];
}

function beschreiben(rng: Rng, netz: LampenNetz, anzahl: number) {
  const alle = shuffled(rng, direktePaare(netz));
  const reiheP = alle.find((p) => p.art === "reihe"), parP = alle.find((p) => p.art === "parallel");
  const vorn = [reiheP, parP].filter((p): p is NonNullable<typeof p> => !!p);
  const paare = [...vorn, ...alle.filter((p) => !vorn.includes(p))].slice(0, anzahl).sort((x, y) => x.a - y.a || x.b - y.b);
  const OPT = ["in Reihe", "parallel"];
  const content: Content[] = paare.map((p) => ({ t: "text", parts: [`L${p.a} und L${p.b} sind `, { gap: "select", options: OPT, answer: p.art === "reihe" ? 0 : 1, mistakes: [{ option: p.art === "reihe" ? 1 : 0, message: `Dreh am Brett L${p.a} heraus. Was passiert mit L${p.b}?`, code: "lampen.beschreibung" }] }, " geschaltet."] }));
  return { paare, content };
}

const INTROS = [
  "Auf dem Brett sind Lampen und eine Batterie. Die Leitungen sind unter dem Brett versteckt. Alle Lampen leuchten.",
  "Finn hat einen Stromkreis gebaut und die Leitungen unter einem Brett versteckt. Alle Lampen leuchten.",
  "Ein Lampenrätsel: Die Leitungen liegen verdeckt unter dem Brett. Am Anfang leuchten alle Lampen.",
  "Mia stellt dir ein Rätsel. Unter dem Brett liegen die Leitungen, du siehst nur die Lampen. Alle leuchten.",
];

function lampenRaetsel(level: Level, rng: Rng): Gen {
  const n = level === 1 ? pick(rng, [2, 3, 3]) : level === 2 ? pick(rng, [3, 4]) : pick(rng, [5, 5]);
  const netz = level === 1
    ? (n === 2 ? zufallsNetz(rng, 2) : zufallsNetz(rng, 3, { tiefe: 2, gemischt: rng() < 0.6 }))
    : zufallsNetz(rng, n, { tiefe: level === 2 ? 2 : 3, gemischt: true });
  const optionen = level === 1 ? (n === 2 ? 2 : 3) : 4;
  const intro = pick(rng, INTROS);
  const loesung = `Richtig ist: ${netzText(netz)}.`;
  const erster = step("Dreh Lampen heraus und beobachte, welche weiter leuchten. Welcher Schaltplan gehört zum Brett?",
    [brett(netz), ...waehlePlan(rng, netz, n, optionen, level === 3)],
    "Liegen zwei Lampen in Reihe, gehen beide aus, wenn du eine herausdrehst. Liegen sie parallel, leuchtet die andere weiter.",
    loesung, { worked: [{ title: "Schaltplan", text: loesung, show: [plan(netz)] }] });
  if (level === 1) return aufgabe(intro, [erster], `lampen 1 ${schluessel(normal(netz))}`);
  if (level === 2) {
    const frei = Array.from({ length: n }, (_, i) => i + 1).filter((l) => { const b = leuchtende(netz, new Set([l])); return Array.from({ length: n }, (_, i) => i + 1).every((k) => k === l || b.has(k)); });
    if (frei.length >= 1) {
      const zweitens = step("Welche Lampen kannst du herausdrehen, ohne dass eine andere Lampe ausgeht? Wähle alle.", [brett(netz), { t: "choice", multiple: true, options: Array.from({ length: n }, (_, i) => `L${i + 1}`), answer: frei.map((l) => l - 1),
        mistakes: Array.from({ length: n }, (_, i) => i).filter((i) => !frei.includes(i + 1)).map((i) => ({ option: i, message: `Dreh L${i + 1} am Brett heraus: Geht eine andere Lampe aus?` })) }],
        "Dreh nacheinander jede Lampe heraus und beobachte die anderen.", `Ohne Folgen für die anderen kannst du herausdrehen: ${frei.map((l) => `L${l}`).join(", ")}. Bei ihnen geht keine andere Lampe aus.`);
      return aufgabe(intro, [erster, zweitens], `lampen 2 ${schluessel(normal(netz))}`);
    }
  }
  const { paare, content } = beschreiben(rng, netz, level === 2 ? 2 : 3);
  if (!paare.length) return aufgabe(intro, [erster], `lampen ${level} ${schluessel(normal(netz))}`);
  const zweiter = step("Beschreibe die Schaltung.", [brett(netz), ...content],
    "Dreh eine der beiden Lampen heraus. Geht die andere auch aus, liegen sie in Reihe.",
    paare.map((p) => `L${p.a} und L${p.b} sind ${p.art === "reihe" ? "in Reihe" : "parallel"} geschaltet.`).join(" "));
  return aufgabe(intro, [erster, zweiter], `lampen ${level} ${schluessel(normal(netz))}`);
}

export const phy5LampenBlocks: BlockDef[] = [block("stromkreis-lampenraetsel", lampenRaetsel)];

