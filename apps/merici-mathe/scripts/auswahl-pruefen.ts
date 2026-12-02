// Prüft Auswahlfragen (Inhalt `t: "choice"`) über viele Seeds auf Erratbarkeit:
//   gleich   = Anteil der Seeds, in denen die richtige Option derselbe Text ist wie am häufigsten
//   längste  = Anteil, in dem die richtige Option (allein) die längste ist
//   kürzeste = Anteil, in dem sie (allein) die kürzeste ist
//   Position = Anteil, in dem sie an derselben Stelle steht
// Aufruf: npx tsx scripts/auswahl-pruefen.ts <blockId|Präfix*> … [--seeds 150] [--alle]
//   Auswahl im Text (gap "select"): auffällig, wenn die richtige Option in ≥ 80 % der Seeds dieselbe ist.
//   Ohne --alle nur auffällige Fragen: längste, kürzeste oder Stelle ≥ 80 %, oder gleicher Text (≥ 80 %) und dabei oft längste/kürzeste (≥ 50 %).
import { createRng, generateTask, getBlockDef, blockDefs } from "../src/content/index.ts";
import type { Level } from "../src/content/types.ts";

const args = process.argv.slice(2);
const seeds = args.includes("--seeds") ? Number(args[args.indexOf("--seeds") + 1]) || 150 : 150;
const alle = args.includes("--alle");
const muster = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--seeds");
const ids = blockDefs.map((d) => d.id).filter((id) => muster.some((m) => (m.endsWith("*") ? id.startsWith(m.slice(0, -1)) : id === m)));
if (!ids.length) { console.error("Keine passenden Übungen."); process.exit(1); }

interface Wahl { options: string[]; answer: number[]; select?: boolean }
function sammle(x: unknown, out: Wahl[]): void {
  if (!x || typeof x !== "object") return;
  if (Array.isArray(x)) { for (const y of x) sammle(y, out); return; }
  const o = x as Record<string, unknown>;
  if (o.t === "choice" && Array.isArray(o.options) && Array.isArray(o.answer)) out.push({ options: o.options as string[], answer: o.answer as number[] });
  // Auswahl im Text (Dropdown): hier ist schon „immer dieselbe richtige Option“ verdächtig (z. B. immer „<“, immer „Median“)
  if (o.gap === "select" && Array.isArray(o.options) && typeof o.answer === "number") out.push({ options: o.options as string[], answer: [o.answer], select: true });
  for (const v of Object.values(o)) sammle(v, out);
}
const pct = (n: number, d: number) => Math.round((100 * n) / Math.max(1, d));
let auffaellig = 0;
for (const id of ids) {
  const def = getBlockDef(id)!;
  for (const level of def.levels as Level[]) {
    const stat = new Map<string, { n: number; texte: Map<string, number>; lang: number; langMit: number; kurz: number; pos: Map<number, number>; mehr: boolean; select: boolean }>();
    for (let s = 1; s <= seeds; s++) {
      let task;
      try { task = generateTask(def, level, createRng(s)); } catch { continue; }
      task.steps.forEach((step, si) => {
        const w: Wahl[] = [];
        sammle(step.content, w);
        w.forEach((c, ci) => {
          const key = `Schritt ${si + 1} ${c.select ? "Auswahl im Text" : "Frage"} ${ci + 1}`;
          const e = stat.get(key) ?? { n: 0, texte: new Map(), lang: 0, langMit: 0, kurz: 0, pos: new Map(), mehr: c.answer.length > 1, select: !!c.select };
          e.n++;
          const richtig = c.answer.map((i) => c.options[i]).join(" | ");
          e.texte.set(richtig, (e.texte.get(richtig) ?? 0) + 1);
          if (c.answer.length === 1) {
            const len = c.options.map((t) => String(t).length);
            const r = len[c.answer[0]];
            if (len.every((l, i) => i === c.answer[0] || l < r)) e.lang++;
            if (len.every((l) => l <= r)) e.langMit++;
            if (len.every((l, i) => i === c.answer[0] || l > r)) e.kurz++;
            e.pos.set(c.answer[0], (e.pos.get(c.answer[0]) ?? 0) + 1);
          }
          stat.set(key, e);
        });
      });
    }
    for (const [key, e] of stat) {
      const gleich = pct(Math.max(...e.texte.values()), e.n);
      const langMit = pct(e.langMit, e.n);
      const lang = pct(e.lang, e.n), kurz = pct(e.kurz, e.n), pos = pct(Math.max(0, ...e.pos.values()), e.n);
      // Gleicher richtiger Text ist bei Warum-Fragen normal; erratbar wird es, wenn er dazu auffällig lang/kurz ist oder fest steht
      const schlecht = e.select ? gleich >= 80 && e.n >= 20 : !e.mehr ? lang >= 80 || kurz >= 80 || pos >= 80 || (gleich >= 80 && (lang >= 50 || kurz >= 50 || langMit >= 90)) : gleich >= 80 && e.texte.size === 1 && false;
      if (!schlecht && !alle) continue;
      if (schlecht) auffaellig++;
      const haeufig = [...e.texte.entries()].sort((a, b) => b[1] - a[1])[0][0];
      console.log(`${schlecht ? "!!" : "  "} ${id} St.${level} ${key}: gleich ${gleich} %, längste ${lang} % (mit Gleichstand ${langMit} %), kürzeste ${kurz} %, Stelle ${pos} %  · häufigste richtige: „${haeufig.slice(0, 70)}“`);
    }
  }
}
console.log(auffaellig ? `\n${auffaellig} auffällige Auswahlfragen (≥ 80 %).` : "\nKeine auffälligen Auswahlfragen.");
process.exit(auffaellig ? 1 : 0);
