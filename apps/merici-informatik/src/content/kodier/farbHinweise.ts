/**
 * Rückmeldungen der Farb-Übungen (Farbkodierung, RG1 bis RG3). Die Prüfung selbst (richtig oder falsch, Fehlercode) bleibt bei
 * `pruefen.ts`; hier wird nur der Hinweis für das Kind genauer: Welcher Kanal stimmt, in welche Richtung muss er sich ändern,
 * was wäre die gewählte Antwort gewesen. Jede Funktion gibt eine richtige oder fremde Prüfung unverändert zurück.
 */
import type { Anzeige, AufgabeE, AufgabeR, AufgabeS, AufgabeT, AufgabeZ, Pruefung } from "./aufgaben";
import { FARBEN } from "./generatoren";
import { zuBasis } from "./zahlen";

const KANAL = ["Rot", "Grün", "Blau"] as const;

const aufzaehlung = (teile: readonly string[]): string =>
  teile.length <= 1 ? (teile[0] ?? "") : `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}`;

const hexVon = (rgb: readonly number[]): string => `#${rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;

/** E · Farbmischer: Welche Kanäle passen schon, welche sind zu klein oder zu groß (ohne Zahlen zu nennen). */
export function farbeEHinweis(a: AufgabeE, rgb: readonly number[], pruefung: Pruefung): Pruefung {
  if (pruefung.richtig || a.geraet !== "farbe" || !a.zielRgb || rgb.length !== 3) return pruefung;
  const toleranz = a.toleranz ?? 0;
  const passt: string[] = [];
  const knapp: string[] = [];
  const zuKlein: string[] = [];
  const zuGross: string[] = [];
  a.zielRgb.forEach((soll, i) => {
    const d = rgb[i] - soll;
    if (Math.abs(d) <= toleranz) passt.push(KANAL[i]);
    else if (toleranz === 0 && Math.abs(d) <= 2) knapp.push(KANAL[i]);
    else (d < 0 ? zuKlein : zuGross).push(KANAL[i]);
  });
  const falsch = [...zuKlein, ...zuGross];
  const teile: string[] = [];
  if (passt.length) teile.push(toleranz > 0 ? `${aufzaehlung(passt)} passt schon.` : `${aufzaehlung(passt)} ${passt.length === 1 ? "stimmt" : "stimmen"}.`);
  if (knapp.length) teile.push(`${aufzaehlung(knapp)} ${knapp.length === 1 ? "ist" : "sind"} fast richtig, aber noch nicht genau.`);
  const richtungen = [
    ...(zuKlein.length ? [`bei ${aufzaehlung(zuKlein)} ist der Wert noch zu klein`] : []),
    ...(zuGross.length ? [`bei ${aufzaehlung(zuGross)} ist der Wert noch zu groß`] : []),
  ];
  if (richtungen.length) {
    const satz = richtungen.join(", ");
    teile.push(`${satz.charAt(0).toUpperCase()}${satz.slice(1)}.`);
  }
  if (toleranz === 0 && (falsch.length || knapp.length)) teile.push("Rechne den Zweierblock dieser Farbe noch einmal um.");
  return teile.length ? { ...pruefung, hinweis: teile.join(" ") } : pruefung;
}

/** S · RG1 bis RG3: Die gewählte Karte erklären, statt nur „falsch“ zu sagen. */
export function farbeSHinweis(a: AufgabeS, gewaehlt: string | undefined, pruefung: Pruefung): Pruefung {
  if (pruefung.richtig || !gewaehlt) return pruefung;
  const option = a.optionen.find((o) => o.id === gewaehlt);
  if (!option) return pruefung;
  if (a.id === "rg1-farbe-waehlen" && option.anzeige.art === "farbe" && a.reiz.art === "text") {
    const ziel = a.reiz.text.split(",").map((x) => Number(x.trim()));
    if (ziel.length !== 3 || !ziel.every(Number.isFinite)) return pruefung;
    const rgb = option.anzeige.rgb;
    let k = 0;
    rgb.forEach((w, i) => {
      if (Math.abs(w - ziel[i]) > Math.abs(rgb[k] - ziel[k])) k = i;
    });
    return {
      ...pruefung,
      hinweis: `${option.text} hat die Werte ${rgb.join(", ")}. Am stärksten fällt der Unterschied bei ${KANAL[k]} auf: ${rgb[k]} statt ${ziel[k]}. Vergleiche die Zahlen der Aufgabe noch einmal.`,
    };
  }
  if (a.id === "rg3-hex-farbe-waehlen" && option.anzeige.art === "farbe" && a.reiz.art === "text") {
    const gewaehltHex = hexVon(option.anzeige.rgb);
    const gesucht = a.reiz.text.trim().toUpperCase();
    const k = [0, 1, 2].find((i) => gewaehltHex.slice(1 + 2 * i, 3 + 2 * i) !== gesucht.slice(1 + 2 * i, 3 + 2 * i)) ?? 0;
    return {
      ...pruefung,
      hinweis: `Die Karte ${option.text} gehört zum Code ${gewaehltHex}, nicht zu ${gesucht}. Sieh dir den Block für ${KANAL[k]} noch einmal an und rechne ihn um.`,
    };
  }
  if (a.id === "rg2-grauton-waehlen") {
    return { ...pruefung, hinweis: `Bei ${option.text} sind die drei Zahlen nicht alle gleich. Ein Grauton hat drei gleiche Zahlen.` };
  }
  return pruefung;
}

const ohneLeer = (text: string): string => text.replace(/\s+/g, "").toUpperCase();

/** T · RG1 bis RG3: Farbname und Hex-Rechnung genauer beantworten. */
export function farbeTHinweis(a: AufgabeT, eingabe: string, pruefung: Pruefung): Pruefung {
  if (pruefung.richtig || pruefung.fehlercode === "leer") return pruefung;
  if (a.id === "rg1-farbe-nennen") {
    const tipp = ohneLeer(eingabe);
    const liste = a.reiz.flatMap((r) => (r.art === "text" ? r.text.replace(/^Namen:\s*/, "").split(",").map((n) => n.trim()) : []));
    const gemeint = FARBEN.find((f) => ohneLeer(f.name) === tipp);
    if (gemeint && liste.includes(gemeint.name))
      return {
        ...pruefung,
        hinweis: `${gemeint.name} hat die Werte ${gemeint.rgb.join(", ")}. Das passt nicht zu den Werten im Farbfeld. Vergleiche, welche Lampen bei dir stark leuchten.`,
      };
    return { ...pruefung, hinweis: "Diesen Namen finde ich nicht in der Liste. Schau unter dem Farbfeld nach und achte auf die Schreibweise." };
  }
  if (a.id === "rg3-hex-als-rgb") {
    const soll = a.erwartet[0].split(",").map((x) => Number(x.trim()));
    const zahlen = (eingabe.match(/\d+/g) ?? []).map(Number);
    if (zahlen.length !== 3) return { ...pruefung, hinweis: "Du brauchst drei Zahlen: erst Rot, dann Grün, dann Blau." };
    if (zahlen.some((w) => w > 255)) return { ...pruefung, hinweis: "Ein Farbwert ist höchstens 255. Rechne jeden Zweierblock noch einmal um." };
    const gleichSortiert = [...zahlen].sort((x, y) => x - y).join() === [...soll].sort((x, y) => x - y).join();
    if (gleichSortiert) return { ...pruefung, hinweis: "Die drei Zahlen sind richtig, aber nicht in der richtigen Reihenfolge. Zuerst kommt Rot, dann Grün, dann Blau." };
    const stimmt = zahlen.flatMap((w, i) => (w === soll[i] ? [KANAL[i]] : []));
    const nicht = KANAL.filter((k) => !stimmt.includes(k));
    return {
      ...pruefung,
      hinweis: stimmt.length
        ? `${aufzaehlung(stimmt)} ${stimmt.length === 1 ? "stimmt" : "stimmen"}. Rechne den Zweierblock für ${aufzaehlung(nicht)} noch einmal um.`
        : "Keiner der drei Werte stimmt schon. Lies den Code in drei Zweierblöcken und rechne jeden einzeln um: Ziffer mal 16 plus zweite Ziffer.",
    };
  }
  if (a.id === "rg2-fehlender-wert") {
    return { ...pruefung, hinweis: "Ein Grauton hat drei gleiche Werte. Sieh dir die beiden Zahlen an, die du kennst." };
  }
  return pruefung;
}

/** R · RGB in Hex: Kanäle einzeln beurteilen, Vertauschung und umgekehrtes Lesen erkennen. */
export function farbeRHinweis(a: AufgabeR, ergebnis: string, pruefung: Pruefung): Pruefung {
  if (pruefung.richtig || pruefung.fehlercode !== "hexcode-falsch" || a.art !== "farben" || !a.rgb) return pruefung;
  const roh = ohneLeer(ergebnis).replace(/^(0X|#)/, "");
  const soll = a.rgb.map((w) => zuBasis(w, 16, 2));
  if (roh.length !== 6) return { ...pruefung, hinweis: "Ein Hex-Farbcode hat sechs Zeichen, für jeden Kanal zwei. Setze die drei Zweierblöcke hintereinander." };
  const bloecke = [roh.slice(0, 2), roh.slice(2, 4), roh.slice(4)];
  if ([...bloecke].sort().join() === [...soll].sort().join())
    return { ...pruefung, hinweis: "Die drei Blöcke sind richtig, aber nicht in der richtigen Reihenfolge. Zuerst kommt Rot, dann Grün, dann Blau." };
  const umgekehrt = bloecke.map((b, i) => (b !== soll[i] && [...b].reverse().join("") === soll[i] ? KANAL[i] : null)).filter((k): k is (typeof KANAL)[number] => !!k);
  const stimmt = bloecke.flatMap((b, i) => (b === soll[i] ? [KANAL[i]] : []));
  const nicht = KANAL.filter((k) => !stimmt.includes(k));
  const teile: string[] = [];
  if (stimmt.length) teile.push(`${aufzaehlung(stimmt)} ${stimmt.length === 1 ? "stimmt" : "stimmen"}.`);
  if (umgekehrt.length) teile.push(`Bei ${aufzaehlung(umgekehrt)} hast du die Reste von oben nach unten gelesen. Lies sie von unten nach oben.`);
  const rest = nicht.filter((k) => !umgekehrt.includes(k));
  if (rest.length) teile.push(`Rechne ${aufzaehlung(rest)} noch einmal durch.`);
  return { ...pruefung, hinweis: teile.join(" ") };
}

/** E · Lampen-Labor: Anzahl der Lampen und Auswahl getrennt rückmelden, ohne die Lösung zu nennen. */
export function lampenHinweis(a: AufgabeE, lampen: readonly number[], pruefung: Pruefung): Pruefung {
  if (pruefung.richtig || a.geraet !== "lampen" || lampen.length !== 3) return pruefung;
  const soll = (a.zielRgb ?? [0, 0, 0]).filter((w) => w > 0).length;
  const ist = lampen.filter((x) => x).length;
  if (soll === 0) return { richtig: false, fehlercode: "lampen-schwarz", hinweis: "Schwarz ist kein Licht. Was leuchtet bei Schwarz?" };
  if (ist > soll) return { richtig: false, fehlercode: "lampen-zu-viel", hinweis: "Bei deiner Mischung leuchtet mindestens eine Lampe zu viel." };
  if (ist < soll) return { richtig: false, fehlercode: "lampen-zu-wenig", hinweis: "Dir fehlt noch Licht. Mindestens eine Lampe muss zusätzlich leuchten." };
  return { richtig: false, fehlercode: "lampen-falsche-auswahl", hinweis: "Die Anzahl der Lampen stimmt. Aber eine davon ist die falsche." };
}

/** Z · Grautreppe: Sind hell und dunkel gedreht zugeordnet, bekommt das Kind den Hinweis zur Richtung. */
export function grauZHinweis(a: AufgabeZ, paare: Readonly<Record<string, string>>, pruefung: Pruefung): Pruefung {
  if (pruefung.richtig || a.id !== "rg3-grautreppe") return pruefung;
  const wert = (karte: { anzeige: Anzeige } | undefined): number => (karte?.anzeige.art === "farbe" ? karte.anzeige.rgb[0] : -1);
  const codeWert = (karte: { anzeige: Anzeige }): number => (karte.anzeige.art === "text" ? parseInt(karte.anzeige.text.slice(1, 3), 16) : -1);
  if (!a.links.every((k) => paare[k.id])) return pruefung;
  const paarListe = a.links.map((k) => [codeWert(k), wert(a.rechts.find((r) => r.id === paare[k.id]))] as const).sort((x, y) => x[0] - y[0]);
  const gedreht = paarListe.every((p, i) => i === 0 || p[1] < paarListe[i - 1][1]);
  if (!gedreht) return pruefung;
  return {
    richtig: false,
    fehlercode: "grau-vertauscht",
    hinweis: "Dunkel hat kleine Zahlen. Wie sieht ein kleiner Hex-Code aus?",
  };
}
