// Hilfe für die Tests der Rückmeldungen: prüft, ob der Name eines Geräts mit richtigem Artikel und Fall im Text steht
// („beim Mixer“, „bei der Bohrmaschine“, „in den Generator“, „in das Handy“). Keine Tests hier, nur die Prüfung.
import type { Genus } from "../../src/content/physik/geraete-wissen.ts";

const DATIV_PRAEP = new Set(["bei", "von", "mit", "zu", "aus", "nach", "seit", "gegenueber"]);

/** Liste der Verstöße gegen Artikel und Fall bei allen Vorkommen von `name` im Text (leer = in Ordnung) */
export function grammatikFehler(text: string, name: string, genus: Genus): string[] {
  const fehler: string[] = [];
  const re = new RegExp(`(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "gu");
  for (const m of text.matchAll(re)) {
    const davor = text.slice(0, m.index).toLowerCase().replace(/ü/g, "ue").split(/[^a-zäöüß]+/).filter(Boolean);
    const p1 = davor[davor.length - 1] ?? "";
    const p2 = davor[davor.length - 2] ?? "";
    const ok =
      genus === "m" ? (p1 === "der" ? !DATIV_PRAEP.has(p2) && p2 !== "in" : p1 === "den" ? !DATIV_PRAEP.has(p2) : p1 === "beim" || p1 === "vom")
        : genus === "f" ? (p1 === "die" ? !DATIV_PRAEP.has(p2) : p1 === "der" && (DATIV_PRAEP.has(p2) || p2 === "in"))
          : (p1 === "das" ? !DATIV_PRAEP.has(p2) : p1 === "beim" || p1 === "vom");
    if (!ok) fehler.push(`„${text}“: „${p2} ${p1} ${name}“`);
  }
  return fehler;
}
