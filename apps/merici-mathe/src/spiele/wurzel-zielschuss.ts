// Wurzel-Zielschuss (Klasse 9, Kapitel 1 Quadratwurzeln): Wurzeln ohne Taschenrechner auf dem Zahlenstrahl einschachteln.
// Stufe 1: zwischen welchen ganzen Zahlen liegt √n (Strahl von 0 bis 10). Stufe 2: Zoom auf den Ausschnitt zwischen
// zwei ganzen Zahlen, auf Zehntel genau. Stufe 3: Terme mit Wurzeln (√n + a, a − √n, 2·√n) und größere Radikanden
// (Strahl von 0 bis 15, mit Zoom).
import { ganzZwischen, mische, reihe, werteReihe, zahlText, type Zufall, type ZielRunde } from "./zielschuss";


const istQuadrat = (n: number) => Number.isInteger(Math.sqrt(n));
const frac = (x: number) => x - Math.floor(x);

interface Ziel { wert: number; aufgabe: string; tipp: string; text: string; n: number; term?: Term }
/** Term um √n: Formel, und aus den Grenzen der Wurzel die Grenzen des Terms */
interface Term { formel: string; grenzen: (lo: number, hi: number) => [number, number] }

const grundTipp = (n: number) => {
  const k = Math.floor(Math.sqrt(n));
  return `${k}² = ${k * k} und ${k + 1}² = ${(k + 1) * (k + 1)}.\n$\\sqrt{${n}}$ liegt zwischen ${k} und ${k + 1}.`;
};

function einfach(n: number): Ziel {
  const wert = Math.sqrt(n);
  return { wert, aufgabe: `Wo liegt $\\sqrt{${n}}$?`, tipp: grundTipp(n), text: `√${n}`, n };
}

/** n mit k² < n < (k+1)²; k wird für jede Runde anders gewählt.
 *  `randnah`: so viele Runden liegen mindestens 0,2 neben der Mitte k,5 (sonst gewinnt, wer immer k,5 tippt).
 *  `grenze`: Mindestabstand zur nächsten ganzen Zahl (mit Zoom: sonst öffnet ein knapp verrutschter Tipp das Nachbarfenster). */
function einfacheZiele(rnd: Zufall, kMin: number, randnah: number, grenze = 0): Ziel[] {
  const ks = mische(rnd, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((k) => k >= kMin)).slice(0, 5);
  return ks.map((k, i) => {
    let n = 0;
    do { n = ganzZwischen(rnd, k * k + 1, k * k + 2 * k); } while (
      (i < randnah && Math.abs(frac(Math.sqrt(n)) - 0.5) < 0.2) || Math.min(frac(Math.sqrt(n)), 1 - frac(Math.sqrt(n))) < grenze
    );
    return einfach(n);
  });
}

function termZiele(rnd: Zufall): Ziel[] {
  const formen = mische(rnd, ["A", "B", "C", "D", rnd() < 0.5 ? "A" : "C"]);
  const out: Ziel[] = [];
  for (const f of formen) {
    let z: Ziel;
    let n = 0;
    do {
      if (f === "A") {
        n = ganzZwischen(rnd, 5, 80);
        const a = ganzZwischen(rnd, 1, 5);
        const k = Math.floor(Math.sqrt(n));
        z = { term: { formel: `$\\sqrt{${n}}+${a}$`, grenzen: (lo, hi) => [lo + a, hi + a] }, wert: Math.sqrt(n) + a, aufgabe: `Wo liegt $\\sqrt{${n}}+${a}$?`, n, text: `√${n} + ${a}`, tipp: `${grundTipp(n)}\nAlso liegt $\\sqrt{${n}}+${a}$ zwischen ${k + a} und ${k + 1 + a}.` };
      } else if (f === "B") {
        const a = ganzZwischen(rnd, 8, 12);
        n = ganzZwischen(rnd, 5, (a - 2) * (a - 2));
        const k = Math.floor(Math.sqrt(n));
        z = { term: { formel: `$${a}-\\sqrt{${n}}$`, grenzen: (lo, hi) => [a - hi, a - lo] }, wert: a - Math.sqrt(n), aufgabe: `Wo liegt $${a}-\\sqrt{${n}}$?`, n, text: `${a} − √${n}`, tipp: `${grundTipp(n)}\nAlso liegt $${a}-\\sqrt{${n}}$ zwischen ${a - k - 1} und ${a - k}.` };
      } else if (f === "C") {
        n = ganzZwischen(rnd, 3, 30);
        const k = Math.floor(Math.sqrt(n));
        z = { term: { formel: `$2\\cdot\\sqrt{${n}}$`, grenzen: (lo, hi) => [2 * lo, 2 * hi] }, wert: 2 * Math.sqrt(n), aufgabe: `Wo liegt $2\\cdot\\sqrt{${n}}$?`, n, text: `2 · √${n}`, tipp: `${grundTipp(n)}\nAlso liegt $2\\cdot\\sqrt{${n}}$ zwischen ${2 * k} und ${2 * k + 2}.` };
      } else {
        n = ganzZwischen(rnd, 101, 224);
        z = einfach(n);
      }
    } while (istQuadrat(n) || z.wert < 0.5 || z.wert > 14.5 || frac(z.wert) < 0.1 || frac(z.wert) > 0.9 || out.some((o) => Math.abs(o.wert - z.wert) < 0.5));
    out.push(z);
  }
  return out;
}

export function wurzelRunden(stufe: 1 | 2 | 3, rnd: Zufall = Math.random): ZielRunde[] {
  const ziele = stufe === 3 ? termZiele(rnd) : stufe === 1 ? mische(rnd, einfacheZiele(rnd, 1, 4)) : einfacheZiele(rnd, 2, 0, 0.1);
  const bis = stufe === 3 ? 15 : 10;
  return ziele.map((z): ZielRunde => {
    const gemeinsam = {
      art: "strahl" as const,
      aufgabe: z.aufgabe,
      ziel: z.wert,
      zielText: `${z.text} ≈ ${zahlText(z.wert, 2)}`,
      von: 0,
      bis,
      marken: reihe(0, bis, 1, (w) => zahlText(w)),
      striche: werteReihe(0, bis, 0.5),
      stellen: 2,
      einheit: "",
      tipp: z.tipp,
      quadrate: { k: Math.floor(Math.sqrt(z.n)), n: z.n },
    };
    if (stufe === 1) return { ...gemeinsam, schritt: [0.05, 0.5], toleranz: [0.1, 0.2, 0.3] };
    // Ab Stufe 2: erst die Probe mit der Mitte k,5 (Einschachteln erzwingen), dann das Zehntel. Reine Interpolation reicht nicht für alle Punkte.
    const n = z.n;
    const k = Math.floor(Math.sqrt(n));
    const m2 = (k + 0.5) ** 2;
    const kleiner = Math.sqrt(n) < k + 0.5;
    const lo = Math.floor(Math.sqrt(n) * 10 + 1e-9) / 10;
    // Erklärung in kurzen Zeilen: Probe, Wurzel, bei Termen auch der letzte Schritt
    const zeilen = [
      `${zahlText(lo, 1)}² = ${zahlText(lo * lo, 2)} und ${zahlText(lo + 0.1, 1)}² = ${zahlText((lo + 0.1) ** 2, 2)}.`,
      `$\\sqrt{${n}}$ liegt zwischen ${zahlText(lo, 1)} und ${zahlText(lo + 0.1, 1)}.`,
    ];
    if (z.term) {
      const [u, o] = z.term.grenzen(lo, lo + 0.1);
      zeilen.push(`${z.term.formel} liegt zwischen ${zahlText(u, 1)} und ${zahlText(o, 1)}.`);
    }
    gemeinsam.tipp = zeilen.join("\n");
    // Zündcode: 3,5² selbst rechnen. Alle falschen Werte sehen plausibel aus.
    const loesung = zahlText(m2, 2);
    const falsche = mische(rnd, [...new Set([k * k + 0.25, (k + 1) ** 2 + 0.25, k * (k + 1) + 2.25, k * (k + 1) - 1.75, k * (k + 1) + 0.5])]).filter((w) => w > 0 && w !== m2).slice(0, 3);
    const code = {
      frage: `Rechne ${k},5².`,
      loesung,
      wahl: [m2, ...falsche].sort((a, b) => a - b).map((w) => zahlText(w, 2)),
      hilfe: `Trick für Zahlen mit ,5:\n${k} · ${k + 1} + 0,25`,
    };
    const vorfrage = {
      code,
      frage: `Ist $\\sqrt{${n}}$ kleiner oder größer als ${k},5?`,
      antwort: kleiner ? "kleiner" as const : "groesser" as const,
      richtig: `${k},5² = ${zahlText(m2, 2)}\nDas ist ${m2 > n ? "größer" : "kleiner"} als ${n}. Also ist $\\sqrt{${n}}$ ${kleiner ? "kleiner" : "größer"} als ${k},5.`,
      falsch: `Rechne die Probe.\n${k},5² = ${zahlText(m2, 2)}\nVergleiche das mit ${n}.`,
    };
    const zoom = { breite: 1, markenAbstand: 0.1, strichAbstand: 0.05, text: (w: number) => zahlText(w, 1), schritt: [0.01, 0.05] as [number, number] };
    if (stufe === 2) return { ...gemeinsam, schritt: [0.1, 0.5], toleranz: [0.03, 0.06, 0.12], zoom, vorfrage };
    return { ...gemeinsam, schritt: [0.1, 0.5], toleranz: [0.05, 0.1, 0.2], zoom, vorfrage };
  });
}
