// Prüfung im Build: keine nativen Auswahlfelder (<select>) in src/ – sie passen nicht zum Rest der Oberfläche und können
// keine Formeln zeigen. Stattdessen src/ui/Select.tsx (Auswahlfeld mit Liste) bzw. ein Segment-Schalter bei 2–4 kurzen Optionen.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// Aufruf aus dem App-Ordner (npm run lint:ui): geprüft wird src/ der App sowie src/ der Pakete kern, luecken und kurse
const root = process.cwd();
const kernRoot = fileURLToPath(new URL("..", import.meta.url));
const pattern = /<select[\s>/]|createElement\(\s*["']select["']/;
const hits = [];
const walk = (dir) => {
  const eintraege = readdirSync(dir, { withFileTypes: true });
  if (eintraege.some((e) => e.name === "KOPIE.md")) return; // übernommenes Programm mit eigener Oberfläche, wird nicht hier gepflegt
  for (const entry of eintraege) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== "node_modules") walk(path); continue; }
    if (!/\.(tsx?|jsx?|mts|html)$/.test(entry.name)) continue;
    readFileSync(path, "utf8").split("\n").forEach((line, index) => {
      if (pattern.test(line)) hits.push(`${relative(root, path)}:${index + 1}: ${line.trim()}`);
    });
  }
};
walk(join(root, "src"));
walk(join(kernRoot, "src"));
walk(join(kernRoot, "..", "luecken", "src")); // seit Kern Schritt 3 liegen dort Darstellung, Werkstatt und Eingaben der Lücken-Aufgaben
walk(join(kernRoot, "..", "kurse", "src")); // Kurs-Oberfläche (Merici Informatik)
if (hits.length) {
  console.error("Native Auswahlfelder (<select>) gefunden – bitte <Select> aus src/ui/Select.tsx verwenden:\n" + hits.join("\n"));
  process.exit(1);
}
console.log("kein natives <select> in src/");
