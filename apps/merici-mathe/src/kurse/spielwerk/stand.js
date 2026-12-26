// Kurzer Spielstand als Text für „Fehler melden“: was gerade zu lesen und eingestellt ist. Liest nur die Seite und kennt kein Spiel.
const BLOCK = new Set(["P", "DIV", "LI", "TR", "SECTION", "H1", "H2", "BUTTON", "LABEL", "OL", "UL", "TABLE", "FOOTER", "INPUT", "SELECT"]);

/** Sichtbarer Text eines Elements: Brüche als 3/4, gedrückte Knöpfe mit [x], Eingaben mit ihrem Wert */
export function lesbar(el) {
  let aus = "";
  const gehe = (k) => {
    if (k.nodeType === 3) return void (aus += k.data);
    if (k.nodeType !== 1 || k.hidden || /^(STYLE|SCRIPT|CANVAS|DEFS)$/i.test(k.tagName)) return;
    if (k.getAttribute("aria-hidden") === "true" && !k.classList.contains("mathe")) return;
    const stil = getComputedStyle(k);
    if (stil.display === "none" || stil.visibility === "hidden") return;
    if (k.classList.contains("br") && k.children.length === 2) {
      const teil = (t) => { const s = lesbar(t); return /[^\d\p{L}]/u.test(s) ? `(${s})` : s; };
      return void (aus += ` ${teil(k.children[0])}/${teil(k.children[1])}`);
    }
    if (k.tagName === "SUP") return void (aus += "^" + lesbar(k));
    const block = BLOCK.has(k.tagName);
    if (block) aus += " | ";
    else if (stil.display !== "inline" && stil.display !== "contents") aus += " "; // Tabellenzellen und Kästchen nicht zusammenziehen
    if (k.getAttribute("aria-pressed") === "true" || k.getAttribute("aria-checked") === "true" || k.checked) aus += "[x] ";
    const name = k.getAttribute("aria-label");
    if (k.tagName === "INPUT" || k.tagName === "SELECT") aus += `${name ? name + ": " : ""}${k.type === "checkbox" || k.type === "radio" ? "" : k.value}`;
    else if (name && !k.textContent.trim()) aus += name;
    else for (const c of k.childNodes) gehe(c);
    if (block) aus += " | ";
  };
  if (el) for (const c of el.childNodes) gehe(c);
  return aus.replace(/\s+/g, " ").replace(/(\s*\|\s*)+/g, " | ").replace(/^[ |]+|[ |]+$/g, "");
}

const kurz = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
/** zeilen: [Name, Text oder Element, höchstens so viele Zeichen]; Leeres fällt weg */
export const standText = (zeilen) =>
  zeilen
    .map(([name, was, n = 300]) => {
      const text = typeof was === "string" ? was : was && !was.hidden ? lesbar(was) : "";
      return text ? `${name}: ${kurz(text, n)}` : "";
    })
    .filter(Boolean)
    .join("\n");
