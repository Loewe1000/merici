// Prüfung der gezeichneten Energiekonten (Säulen) und des gefärbten Kästchenstreifens, dazu Rastung, Summen und
// Musterlösungen. Reine Logik ohne React (auch vom Selbsttest und von den Textfassungen genutzt).
import { KONTEN, kaestchenText as komma, rundeZehntel, type KontenWerte, type KontoId } from "./konten";
import type { GapVerdict, KaestchenFarbe, KaestchenGap, KontenGap, KontenStelle } from "../types";

const EPS = 1e-9;

/** Rastung beim Setzen der Säulen (1, 0,5 oder 0,1) */
export const kontenSnap = (gap: KontenGap) => gap.snap ?? 1;

/** Höhe je Konto aus den Eingaben (nicht gesetzt = 0) */
export const kontenOwn = (gap: KontenGap, values: readonly (number | null)[]): number[] => gap.accounts.map((_, i) => values[i] ?? 0);

/** Werte einer Stelle als Konto → Höhe: feste Säulen plus (optional) die gezeichneten */
export function stelleWerte(stelle: KontenStelle, drawn?: readonly (number | null)[] | readonly number[]): KontenWerte {
  const out: KontenWerte = { ...stelle.values };
  if (stelle.draw && drawn) stelle.draw.accounts.forEach((id, i) => { const v = drawn[i]; if (v !== null && v !== undefined) out[id] = v; });
  return out;
}

/** Name mit Buchstabe im Dativ (nach „Bei“): „Höhenenergie (H)“, „thermischer Energie (T)“ */
const kontoName = (id: string): string => { const k = KONTEN[id as KontoId]; return k ? `${k.name.replace(/^(\p{L}+)e Energie$/u, "$1er Energie")} (${id})` : id; };
const aufzaehlung = (items: string[]) => (items.length <= 1 ? items[0] ?? "" : `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`);

/** Summe der gezeichneten Säulen */
const total = (values: readonly number[]) => rundeZehntel(values.reduce((a, b) => a + b, 0));

/** Indizes der Konten, die laut Regel nicht leer sein dürfen, es aber sind */
const leereKonten = (gap: KontenGap, own: readonly number[]): number[] =>
  gap.accounts.flatMap((id, i) => (gap.rule?.nichtLeer?.includes(id) && own[i] <= EPS ? [i] : []));

/** Verstoß gegen die Regel (nur bei Aufgaben mit `rule`): falsche Summe oder Konto nicht größer als vorher; null = Regel erfüllt */
function regelVerstoss(gap: KontenGap, own: readonly number[]): "t-fehlt" | "leer" | "summe" | "nimmt-nicht-zu" | null {
  const rule = gap.rule;
  if (!rule) return null;
  const t = gap.accounts.indexOf(rule.mehr.konto);
  if (t >= 0 && own[t] <= EPS) return "t-fehlt";
  if (leereKonten(gap, own).length) return "leer";
  if (Math.abs(total(own) - rule.summe) > EPS) return "summe";
  if (t >= 0 && own[t] <= rule.mehr.als + EPS) return "nimmt-nicht-zu";
  return null;
}

/** Indizes der Konten, deren Höhe nicht stimmt (mit Regel: die genau ableitbaren; sind die richtig, die Konten, bei denen die Regel verletzt ist) */
export function kontenWrong(gap: KontenGap, values: readonly (number | null)[]): number[] {
  const tolerance = (gap.tolerance ?? 0) + EPS;
  const own = kontenOwn(gap, values);
  if (gap.rule) {
    const rule = gap.rule;
    const exakt = gap.accounts.flatMap((id, i) => (rule.exakt.includes(id) && Math.abs(own[i] - gap.answer[i]) > tolerance ? [i] : []));
    if (exakt.length) return exakt;
    const verstoss = regelVerstoss(gap, own);
    if (!verstoss) return [];
    const t = gap.accounts.indexOf(rule.mehr.konto);
    // Summe falsch: die frei wählbaren Säulen (nicht ableitbar) kommen in Frage; sonst nur das Konto, das zunehmen muss
    if (verstoss === "leer") return leereKonten(gap, own);
    return verstoss === "summe" ? gap.accounts.flatMap((id, i) => (rule.exakt.includes(id) ? [] : [i])) : t >= 0 ? [t] : [];
  }
  return gap.answer.flatMap((want, i) => (Math.abs(own[i] - want) > tolerance ? [i] : []));
}

export function checkKontenGap(gap: KontenGap, values: readonly (number | null)[]): GapVerdict {
  const wantSome = gap.answer.some((v) => v > 0);
  if (values.every((v) => v === null || v === undefined) && wantSome) return { status: "empty" };
  const wrong = kontenWrong(gap, values);
  const tolerance = (gap.tolerance ?? 0) + EPS;
  const own = kontenOwn(gap, values);
  const verstoss = regelVerstoss(gap, own);
  if (wrong.length === 0 && !verstoss) return { status: "ok" };
  // eigene typische Fehler zuerst (alle Höhen innerhalb der Toleranz)
  for (const mistake of gap.mistakes ?? []) {
    if (mistake.values.length === own.length && mistake.values.every((v, i) => Math.abs(v - own[i]) <= tolerance)) {
      const { values: _values, message, remark, ...detail } = mistake;
      return remark ? { status: "remark", message, ...detail } : { status: "error", message, ...detail };
    }
  }
  const at = (id: string) => gap.accounts.indexOf(id as KontoId);
  if (gap.rule && wrong.length > 0 && (verstoss === null || gap.rule.exakt.some((id) => wrong.includes(at(id))))) {
    // ableitbare Säulen (Höhe, Verformung) stimmen nicht: Hinweis nennt nur diese
    const exakt = wrong.filter((i) => gap.rule!.exakt.includes(gap.accounts[i]));
    if (exakt.length > 0) {
      const name = (i: number) => kontoName(gap.accounts[i]);
      const leer = exakt.filter((i) => (values[i] ?? null) === null && gap.answer[i] > 0);
      if (leer.length > 0) return { status: "error", message: `Bei ${aufzaehlung(leer.map(name))} ${leer.length === 1 ? "fehlt noch die Säule" : "fehlen noch die Säulen"}.`, code: "konten.fehlt", tag: "Säule fehlt" };
      return { status: "error", message: `Bei ${aufzaehlung(exakt.map(name))} ${exakt.length === 1 ? "stimmt die Säule" : "stimmen die Säulen"} noch nicht. Die Höhe und die Verformung kannst du an der Stelle ablesen.`, code: "konten.saeule", tag: "Säule falsch" };
    }
  }
  if (gap.rule && verstoss) {
    const rule = gap.rule;
    const konto = kontoName(rule.mehr.konto);
    if (verstoss === "t-fehlt") return { status: "error", message: `Hast du die Säule für die thermische Energie (T) vergessen? Sie ist nie 0: Unterwegs kommt immer thermische Energie dazu. Alle Säulen zusammen bleiben ${komma(rule.summe)} Kästchen.`, code: "konten.t-fehlt", tag: "Konto T vergessen" };
    if (verstoss === "leer") return { status: "error", message: `An dieser Stelle bewegt sich noch etwas. Bei ${aufzaehlung(leereKonten(gap, own).map((i) => kontoName(gap.accounts[i])))} fehlt darum noch die Säule.`, code: "konten.fehlt", tag: "Säule fehlt" };
    if (verstoss === "summe") return { status: "error", message: `Alle Säulen zusammen ergeben bei dir ${komma(total(own))} Kästchen. Es müssen ${komma(rule.summe)} sein. Die Summe aller Säulen bleibt immer gleich.`, code: "konten.summe", tag: "Summe stimmt nicht" };
    return { status: "error", message: `Bei ${konto} stimmt die Säule noch nicht: Thermische Energie wird immer mehr und nie weniger. Zeichne die Säule T höher als im Bild davor${rule.mehr.als > 0 ? ` (dort sind es ${komma(rule.mehr.als)} Kästchen)` : ""}.`, code: "konten.t-nimmt-zu", tag: "T nimmt nicht zu" };
  }
  const missing = wrong.filter((i) => (values[i] ?? null) === null && gap.answer[i] > 0);
  // nur das thermische Konto fehlt: der häufigste Fehler bei Reibung
  const t = at("T");
  if (t >= 0 && wrong.length === 1 && wrong[0] === t && gap.answer[t] > 0 && own[t] === 0) {
    return { status: "error", message: "Hast du die Säule für die thermische Energie (T) vergessen? Rechnet man sie mit, bleibt die Summe aller Säulen gleich.", code: "konten.t-fehlt", tag: "Konto T vergessen" };
  }
  const filledWrong = wrong.filter((i) => (values[i] ?? null) !== null);
  if (missing.length > 0 && filledWrong.length > 0) {
    const name = (i: number) => kontoName(gap.accounts[i]);
    return { status: "error", message: `Bei ${aufzaehlung(filledWrong.map(name))} ${filledWrong.length === 1 ? "stimmt die Säule" : "stimmen die Säulen"} noch nicht. Außerdem fehlt noch etwas.`, code: "konten.fehlt", tag: "Säule falsch und Säule fehlt" };
  }
  if (missing.length > 0) {
    return { status: "error", message: `Bei ${aufzaehlung(missing.map((i) => kontoName(gap.accounts[i])))} ${missing.length === 1 ? "fehlt noch die Säule" : "fehlen noch die Säulen"}.`, code: "konten.fehlt", tag: "Säule fehlt" };
  }
  const h = at("H"), b = at("B");
  if (h >= 0 && b >= 0 && Math.abs(gap.answer[h] - gap.answer[b]) > tolerance && Math.abs(own[h] - gap.answer[b]) <= tolerance && Math.abs(own[b] - gap.answer[h]) <= tolerance) {
    return { status: "error", message: "Höhenenergie und Bewegungsenergie vertauscht? Ganz oben hat ein Körper viel Höhenenergie, ganz unten viel Bewegungsenergie.", code: "konten.vertauscht", tag: "H und B vertauscht" };
  }
  const count = `Bei ${aufzaehlung(wrong.map((i) => kontoName(gap.accounts[i])))} ${wrong.length === 1 ? "stimmt die Säule" : "stimmen die Säulen"} noch nicht.`;
  if (Math.abs(total(own) - total(gap.answer)) > tolerance * own.length + EPS) {
    return { status: "error", message: `${count} Die Summe aller Säulen bleibt immer gleich. Zähle nach.`, code: "konten.summe", tag: "Summe stimmt nicht" };
  }
  return { status: "error", message: count, code: "konten.saeule" };
}

/** Musterlösung als Eingabe */
export const kontenSolution = (gap: KontenGap): number[] => [...gap.answer];

// ---------------------------------------------------------------------------
// Kästchenstreifen

/** 0 leer · 1 gelb (Strahlungsenergie) · 2 rot (thermische Energie an die Umgebung) */
export const KAESTCHEN_FARBEN: readonly (KaestchenFarbe | null)[] = [null, "strahlung", "umgebung"];

export function kaestchenCount(cells: readonly number[]): { strahlung: number; umgebung: number; leer: number } {
  const strahlung = cells.filter((c) => c === 1).length, umgebung = cells.filter((c) => c === 2).length;
  return { strahlung, umgebung, leer: cells.length - strahlung - umgebung };
}

export function checkKaestchenGap(gap: KaestchenGap, cells: readonly number[]): GapVerdict {
  const n = gap.n;
  const own = kaestchenCount(Array.from({ length: n }, (_, i) => cells[i] ?? 0));
  if (own.strahlung + own.umgebung === 0) return { status: "empty" };
  const want = gap.answer;
  if (own.strahlung === want.strahlung && own.umgebung === want.umgebung) return { status: "ok" };
  if (own.strahlung === want.umgebung && own.umgebung === want.strahlung) {
    return { status: "error", message: "Gelb ist die Strahlungsenergie, Rot die thermische Energie an die Umgebung. Hast du die Farben vertauscht?", code: "kaestchen.vertauscht", tag: "Farben vertauscht" };
  }
  if (own.leer > 0 && want.strahlung + want.umgebung === n) {
    return { status: "error", message: "Es sind noch nicht alle Kästchen gefärbt. Die ganze Energie ist entweder Strahlung oder geht an die Umgebung.", code: "kaestchen.unfertig", tag: "Kästchen ungefärbt" };
  }
  const gelb = own.strahlung !== want.strahlung, rot = own.umgebung !== want.umgebung;
  if (gelb && rot) return { status: "error", message: "Die Zahl der gelben und der roten Kästchen stimmt noch nicht.", code: "kaestchen.beide" };
  if (gelb) return { status: "error", message: "Die Zahl der gelben Kästchen stimmt noch nicht.", code: "kaestchen.gelb" };
  return { status: "error", message: "Die Zahl der roten Kästchen stimmt noch nicht.", code: "kaestchen.rot" };
}

/** Musterlösung: erst die gelben, dann die roten Kästchen von links, der Rest bleibt leer */
export function kaestchenSolution(gap: KaestchenGap): number[] {
  return Array.from({ length: gap.n }, (_, i) => (i < gap.answer.strahlung ? 1 : i < gap.answer.strahlung + gap.answer.umgebung ? 2 : 0));
}
