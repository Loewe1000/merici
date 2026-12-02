// Kurznamen für Listen einer Klasse (Lehrkraft-Ansichten): „Vorname N.“ – nur bei Gleichstand mit mehr Buchstaben des
// Nachnamens („Lea Ko.“ / „Lea Kr.“), bei ganz gleichem Namen mit Ziffer („Lea K. 2“). Der Nachname ist zweitrangig.
// Der volle Name steht im title/aria-label; auf der Seite des einzelnen Kindes und in PDFs bleibt er ganz.

export interface NamedKid { id: string; name: string }

/** Vorname = erstes Wort („Anna-Malou“ bleibt ganz); Nachname = letztes Wort („von Berg“ → „Berg“, „Müller-Wolf“ → „Müller“) */
function parts(name: string): { first: string; sur: string[] } {
  const words = name.normalize("NFC").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { first: "", sur: [] };
  if (words.length === 1) return { first: words[0]!, sur: [] };
  const last = (words[words.length - 1] ?? "").replace(/\.$/, "").split("-")[0] ?? "";
  return { first: words[0]!, sur: Array.from(last) };
}

const fold = (text: string) => text.toLocaleLowerCase("de");

/** je Kind id → Kurzname, eindeutig innerhalb der übergebenen Liste (eine Klasse) */
export function shortNames(kids: readonly NamedKid[]): Map<string, string> {
  const info = kids.map((kid) => ({ kid, ...parts(kid.name) }));
  const out = new Map<string, string>();
  const label = (item: (typeof info)[number], k: number) => {
    if (item.sur.length === 0) return item.first;
    const prefix = item.sur.slice(0, k).join("");
    return `${item.first} ${prefix}.`;
  };
  // Gruppen mit gleichem Vornamen und gleichem Anfangsbuchstaben nehmen reihum mehr Buchstaben, bis sie sich unterscheiden
  const resolve = (group: typeof info, k: number) => {
    const byLabel = new Map<string, typeof info>();
    for (const item of group) {
      const key = fold(label(item, k));
      byLabel.set(key, [...(byLabel.get(key) ?? []), item]);
    }
    for (const same of byLabel.values()) {
      if (same.length === 1) { out.set(same[0]!.kid.id, label(same[0]!, k)); continue; }
      const longest = Math.max(...same.map((item) => item.sur.length));
      if (k < longest) { resolve(same, k + 1); continue; }
      // ganz gleicher Name: Ziffern (nach Reihenfolge der Liste)
      same.forEach((item, index) => out.set(item.kid.id, `${label(item, k)} ${index + 1}`));
    }
  };
  resolve(info, 1);
  return out;
}

/** Kurzname eines Kindes; ohne Liste (z. B. unbekannte Klasse) der einfache „Vorname N.“ */
export function shortNameOf(map: ReadonlyMap<string, string>, kid: NamedKid): string {
  return map.get(kid.id) ?? shortNames([kid]).get(kid.id) ?? kid.name;
}

/** Kurzname nach vollem Namen (für Listen, die vom Server nur Namen liefern); unbekannte Namen werden einzeln gekürzt */
export function shortenBy(kids: readonly NamedKid[]): (fullName: string) => string {
  const map = shortNames(kids);
  const byName = new Map<string, string>();
  for (const kid of kids) if (!byName.has(kid.name)) byName.set(kid.name, map.get(kid.id) ?? kid.name);
  return (fullName) => byName.get(fullName) ?? shortNames([{ id: "x", name: fullName }]).get("x") ?? fullName;
}

/** Lehrkraft für andere Lehrkräfte: „Maria Schulz“ → „M. Schulz“, „Anna von Berg“ → „A. von Berg“ (ein Wort bleibt ganz) */
export function teacherShortName(name: string): string {
  const words = name.normalize("NFC").trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return words[0] ?? "";
  return `${Array.from(words[0]!)[0]!.toLocaleUpperCase("de")}. ${words.slice(1).join(" ")}`;
}
