// knobel-flaeche-kaestchen-umfang: eine Figur mit vorgegebener Kästchenzahl und vorgegebenem Rand färben (Stufe 1, 2),
// so viele Kästchen wie möglich mit begrenztem Rand (Stufe 3).
import { knobelAufgabe, teile, umfang, type FaerbenBrett, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt, retry } from "../util-knobel5";

const SEITE = 7;
const gleich = (a: Zelle, b: Zelle) => a[0] === b[0] && a[1] === b[1];

const brettMit = (fest: readonly Zelle[]): FaerbenBrett => ({ art: "faerben", spalten: SEITE, zeilen: SEITE, farben: 1, fest: fest.map(([x, y]) => [x, y, 1]), rand: true });
const standVon = (zellen: readonly Zelle[]) => ({ art: "faerben" as const, farben: Array.from({ length: SEITE * SEITE }, (_, i) => (zellen.some((z) => z[1] * SEITE + z[0] === i) ? 1 : 0)) });

/** Rechteck an zufälliger Stelle, von den Ecken her abgetragen: der Umfang bleibt der des Rechtecks */
function figur(rng: Rng, b: number, h: number, anzahl: number): Zelle[] {
  const x0 = randInt(rng, 0, SEITE - b), y0 = randInt(rng, 0, SEITE - h);
  let zellen: Zelle[] = Array.from({ length: b * h }, (_, i): Zelle => [x0 + (i % b), y0 + Math.floor(i / b)]);
  const rand = 2 * (b + h);
  while (zellen.length > anzahl) {
    const weg = zellen.filter((z) => { const rest = zellen.filter((q) => q !== z); return umfang(rest) === rand && teile(rest) === 1; });
    if (!weg.length) break;
    const z = pick(rng, weg);
    zellen = zellen.filter((q) => q !== z);
  }
  return zellen;
}

const ZUSAMMEN = { r: "zusammenhaengend" };

function vorgabe(level: 1 | 2, rng: Rng): Draft {
  const { b, h, zellen } = retry(() => {
    const b = randInt(rng, 2, 6), h = randInt(rng, 2, 6), voll = b * h, wenigst = b + h - 1;
    const n = randInt(rng, level === 1 ? 6 : 9, level === 1 ? 10 : 16);
    // Stufe 2: dicht am vollen Rechteck, dann gibt es weniger Lösungen
    if (voll - n > (level === 1 ? 5 : 3)) return null;
    // weder die volle Fläche (dann ist es einfach das Rechteck) noch der größte Umfang (dann geht fast jede Schlange)
    if (n >= voll || n <= wenigst) return null;
    const zellen = figur(rng, b, h, n);
    return zellen.length === n ? { b, h, zellen } : null;
  });
  const n = zellen.length, u = umfang(zellen);
  // gegebene Kästchen: eines bzw. zwei möglichst weit auseinander
  const erste = pick(rng, zellen);
  const weit = (z: Zelle) => Math.abs(z[0] - erste[0]) + Math.abs(z[1] - erste[1]);
  const fern = zellen.filter((z) => weit(z) === Math.max(...zellen.map(weit)));
  const fest = level === 1 ? [erste] : [erste, pick(rng, fern)];
  return knobelAufgabe({
    frage: `Färbe eine zusammenhängende Figur aus ${fmt(n)} Kästchen. Ihr Rand soll ${fmt(u)} Kästchenseiten lang sein. ${level === 1 ? "Das markierte Kästchen gehört" : "Die markierten Kästchen gehören"} schon dazu.`,
    brett: brettMit(fest),
    regeln: [
      { r: "soll", wert: { m: "kaestchen" }, ziel: n, satz: "Deine Figur hat {ist} Kästchen, gesucht sind {soll}." },
      ZUSAMMEN,
      { r: "soll", wert: { m: "umfang" }, ziel: u, satz: "Der Rand ist {ist} lang, gesucht ist {soll}." },
    ],
    anzeige: [{ name: "Kästchen", wert: { m: "kaestchen" }, ziel: n }, { name: "Rand", wert: { m: "umfang" }, ziel: u }],
    loesung: standVon(zellen),
    tipps: [
      "Färbe ein Kästchen dazu und schau auf den Rand. Wo wächst er, wo bleibt er gleich?",
      "In einer Ecke bleibt der Rand gleich lang. An einer geraden Seite wächst er um 2. Verschiebe Kästchen, bis beides passt.",
      `Denk dir ein Rechteck aus ${fmt(b)} mal ${fmt(h)} Kästchen. Lass darin an den Ecken Kästchen weg.`,
    ],
    weg: [
      { titel: "Rand beobachten", text: "Fehlt an einer Ecke ein Kästchen, bleibt der Rand gleich lang. Zwei Seiten fallen weg, zwei kommen dazu." },
      { titel: "Rechteck suchen", text: "Dieses Rechteck hat genau den gesuchten Rand.", rechnung: [`2 · ${b} + 2 · ${h} = ${u}`] },
      { titel: "Kästchen weglassen", text: `Im Rechteck sind es zu viele Kästchen. Nimm an den Ecken welche weg, bis ${fmt(n)} übrig sind.`, rechnung: [`${b} · ${h} − ${b * h - n} = ${n}`] },
    ],
    ueberraschung: `Das Rechteck aus ${fmt(b)} mal ${fmt(h)} Kästchen hat denselben Rand, obwohl es ${b * h - n === 1 ? "ein Kästchen" : `${fmt(b * h - n)} Kästchen`} mehr hat.`,
  });
}

/** größte Fläche mit höchstens diesem Rand, wenn ein Rechteck aus b mal h Kästchen darin liegen muss */
export function groesstes(b: number, h: number, rand: number): [number, number] {
  let best: [number, number] = [b, h];
  for (let x = b; x <= SEITE; x++) { const y = Math.min(SEITE, rand / 2 - x); if (y >= h && x * y > best[0] * best[1]) best = [x, y]; }
  return best;
}

function moeglichstViele(rng: Rng): Draft {
  const { fest, rand, b, h, x0, y0 } = retry(() => {
    // Start: gewinkelte Schlange aus 4 bis 6 Kästchen
    const start: Zelle[] = [[randInt(rng, 1, SEITE - 2), randInt(rng, 1, SEITE - 2)]];
    const n = randInt(rng, 4, 6);
    for (let i = 0; i < 60 && start.length < n; i++) {
      const [x, y] = start[start.length - 1], [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]] as Zelle[]);
      const z: Zelle = [x + dx, y + dy];
      if (z[0] < 0 || z[1] < 0 || z[0] >= SEITE || z[1] >= SEITE || start.some((q) => gleich(q, z))) continue;
      if (start.filter((q) => Math.abs(q[0] - z[0]) + Math.abs(q[1] - z[1]) === 1).length === 1) start.push(z);
    }
    if (start.length < n) return null;
    const xs = start.map((z) => z[0]), ys = start.map((z) => z[1]);
    const kb = Math.max(...xs) - Math.min(...xs) + 1, kh = Math.max(...ys) - Math.min(...ys) + 1;
    if (kb < 2 || kh < 2) return null;
    const rand = pick(rng, [umfang(start), umfang(start) + 2, umfang(start) + 4]);
    if (rand < 14 || rand > 24) return null;
    const [b, h] = groesstes(kb, kh, rand);
    // Lage des Rechtecks: über der Startfigur und ganz im Feld
    const x0 = Math.max(0, Math.min(Math.min(...xs), SEITE - b)), y0 = Math.max(0, Math.min(Math.min(...ys), SEITE - h));
    return b * h >= start.length + 4 ? { fest: start, rand, b, h, x0, y0 } : null;
  });
  const zellen = Array.from({ length: b * h }, (_, i): Zelle => [x0 + (i % b), y0 + Math.floor(i / b)]);
  return knobelAufgabe({
    frage: `Färbe so viele Kästchen wie möglich dazu. Der Rand der Figur darf am Ende höchstens ${fmt(rand)} Kästchenseiten lang sein.`,
    brett: brettMit(fest),
    regeln: [
      { r: "hoechstens", wert: { m: "umfang" }, ziel: rand, satz: "Der Rand ist {ist} lang, erlaubt sind höchstens {soll}." },
      ZUSAMMEN,
      { r: "bestes", wert: { m: "kaestchen" }, ziel: b * h, satz: "Deine Figur hat {ist} Kästchen. Es passen noch mehr hinein." },
    ],
    anzeige: [{ name: "Kästchen", wert: { m: "kaestchen" } }, { name: "Rand", wert: { m: "umfang" }, ziel: `bis ${fmt(rand)}` }],
    loesung: standVon(zellen),
    tipps: [
      "Suche Stellen, an denen ein neues Kästchen den Rand nicht länger macht.",
      "Einbuchtungen kosten Rand. Fülle sie auf, bis ein Rechteck entsteht. Vergleiche dann verschiedene Rechtecke.",
      b === h ? "Die beste Figur ist ein Quadrat." : `Die beste Figur ist ein Rechteck. Eine Seite ist ${fmt(Math.min(b, h))} Kästchen lang.`,
    ],
    weg: [
      { titel: "Einbuchtungen füllen", text: "In einer Ecke bleibt der Rand gleich lang. Also lohnt es sich, bis zum Rechteck aufzufüllen." },
      { titel: "Rechtecke vergleichen", text: `Bei einem Rechteck sind Breite und Höhe zusammen halb so lang wie der Rand. Von diesen Rechtecken passt in das mit ${fmt(b)} und ${fmt(h)} am meisten.`, rechnung: [`2 · ${b} + 2 · ${h} = ${2 * (b + h)}`, `${b} · ${h} = ${b * h}`] },
    ],
    ueberraschung: "Bei gleichem Rand passt in ein Rechteck am meisten, wenn seine Seiten möglichst gleich lang sind.",
  });
}

export const kaestchenUmfang = raetselBlock("knobel-flaeche-kaestchen-umfang", (level, rng) => (level === 3 ? moeglichstViele(rng) : vorgabe(level, rng)));
