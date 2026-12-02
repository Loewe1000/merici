// Ziffernfeld: Taste im Zahlfeld (Ziffer, Komma, Minus, Löschen, Weiterspringen im Rechenschema).
import { type NumberGap } from "@app/src/content";
import { MAX_DIGITS, type PadKey, applyKey } from "../ui/NumberPad";
import { type Edit, caretAt, deleteAt, insertAt } from "../ui/content/caret";
import { useRoundState } from "./useRoundState";


export function useNumberKeys(s: ReturnType<typeof useRoundState>) {
  const { stepIdx, setRuns, run, gaps, plan, padGaps, active, setActive, revealActive, editing, activeGap, activeSel, writeField } = s;
  const pressKey = (key: PadKey) => {
    if (!editing || !activeGap || active === null) return;
    const index = active;
    const gap = activeGap;
    const oldInput = run.inputs[index];
    const oldText = oldInput?.kind === "number" ? oldInput.text : "";
    let nextText: string;
    if (plan.digitCells.has(index)) {
      // Ziffernkästchen: eine Ziffer ersetzt den Inhalt, dann weiter zum nächsten Kästchen (so rechnet man schriftlich)
      const position = padGaps.indexOf(index);
      if (key === "," || key === "minus") return;
      const nav = plan.rowNav.get(index);
      if (key === "back") {
        const previous = padGaps.slice(0, Math.max(0, position)).reverse().find((item) => !(gaps[item] as NumberGap).free);
        if (oldText === "" && nav?.prev !== undefined) {
          // Notizzeile der Division: leeres Feld → ins Feld links daneben und dort löschen
          const before = nav.prev;
          revealActive.current = true;
          setActive(before);
          setRuns((list) => list.map((item, i) => {
            if (i !== stepIdx) return item;
            const inputs = [...item.inputs];
            inputs[before] = { kind: "number", text: "" };
            return { ...item, inputs };
          }));
          return;
        }
        if (oldText === "" && position > 0 && previous !== undefined && !gap.free) {
          // leeres Kästchen: zurück zum vorigen und die Ziffer dort löschen (wie beim Tippen von Codes); Notizfelder überspringen
          revealActive.current = true;
          setActive(previous);
          setRuns((list) => list.map((item, i) => {
            if (i !== stepIdx) return item;
            const inputs = [...item.inputs];
            inputs[previous] = { kind: "number", text: "" };
            const marks = [...item.marks];
            marks[previous] = null;
            return { ...item, inputs, marks, feedback: item.feedback?.tone === "info" ? null : item.feedback };
          }));
          return;
        }
        nextText = "";
      } else {
        nextText = key;
        // weiter zum nächsten Kästchen – Notizfelder (free, z. B. freiwilliger Übertrag) werden übersprungen, dort bleibt man stehen
        // Notiz im Aufbau-Gitter: weiter zum ersten noch leeren Ergebnisfeld (egal ob davor oder dahinter – nach dem Entbündeln geht es zurück zur Spalte)
        const open = (item: number) => { const g = gaps[item] as NumberGap; const input = run.inputs[item]; return !g.free && !g.blank && !(input?.kind === "number" && input.text !== ""); };
        const following = gap.free && nav?.next !== undefined ? nav.next
          : gap.free && !plan.hop.has(index) ? undefined
          : gap.free ? padGaps.find(open) ?? padGaps.slice(position + 1).find((item) => !(gaps[item] as NumberGap).free)
          : padGaps.slice(position + 1).find((item) => !(gaps[item] as NumberGap).free || plan.stop.has(item));
        if (position >= 0 && following !== undefined) { revealActive.current = true; setActive(following); }
      }
    } else {
      // Komma immer erlaubt (außer in Ziffernkästchen): eine Komma-Taste nur bei Dezimal-Lösungen würde die Lösung verraten.
      // Eingabe an der Cursorstelle; „−“ schaltet wie bisher das Vorzeichen vorn um (der Cursor rückt mit).
      const sel = activeSel ?? caretAt(oldText.length);
      let edit: Edit | null;
      if (key === "back") edit = deleteAt(oldText, sel, -1);
      else if (key === "minus") {
        const next = applyKey(oldText, "minus", true, !!gap.signed);
        const shift = next.length - oldText.length;
        edit = next === oldText ? null : { text: next, sel: { anchor: Math.max(0, sel.anchor + shift), focus: Math.max(0, sel.focus + shift) } };
      } else {
        edit = insertAt(oldText, sel, (before) => applyKey(before, key, true, !!gap.signed),
          (next) => next.split(",").length <= 2 && next.lastIndexOf("-") <= 0 && next.replace(/[-,]/g, "").length <= MAX_DIGITS);
      }
      if (edit) writeField(index, edit);
      return;
    }
    setRuns((list) => list.map((item, i) => {
      if (i !== stepIdx) return item;
      const inputs = [...item.inputs];
      inputs[index] = { kind: "number", text: nextText };
      const marks = [...item.marks];
      marks[index] = null;
      return { ...item, inputs, marks, feedback: item.feedback?.tone === "info" ? null : item.feedback };
    }));
  };
  return { pressKey } as const;
}
