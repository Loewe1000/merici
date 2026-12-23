/** Python-Text einer Lösung als Programm: nur für Tests und die Vorführung der Lehrkraft. */
import { fromCode } from "../course/code.ts";
import type { Program } from "../course/engine.ts";
import { FREIE_AUFGABE } from "./aufgabe.ts";

/** Schreibt „elif“ (gibt es in den Kursen nicht) als „else:“ mit einem neuen „if“ darunter. */
export function ohneElif(code: string): string {
  const zeilen = code.split("\n");
  for (let i = 0; i < zeilen.length; i++) {
    const m = /^( *)elif (.*)$/.exec(zeilen[i]);
    if (!m) continue;
    const tief = m[1].length;
    let ende = i + 1;
    while (ende < zeilen.length && (/^ *$/.test(zeilen[ende]) || /^ */.exec(zeilen[ende])![0].length > tief || (/^ */.exec(zeilen[ende])![0].length === tief && /^ *(elif|else)\b/.test(zeilen[ende])))) ende++;
    const rest = zeilen.slice(i, ende).map((z) => (z.trim() ? `    ${z}` : z));
    rest[0] = `${m[1]}    if ${m[2]}`;
    zeilen.splice(i, ende - i, `${m[1]}else:`, ...rest);
  }
  return zeilen.join("\n");
}
export const lies = (code: string): Program => fromCode(ohneElif(code), "python", FREIE_AUFGABE);
