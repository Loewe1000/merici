/**
 * Baustein für Generatoren des Formats Z (Zuordnen): aus Paaren werden linke und rechte Karten und die Lösung.
 * Die rechten Karten stehen gemischt, nie in der Reihenfolge der linken (kein Platz hat sein Paar auf gleicher Höhe);
 * die ids sind Positionen („a1“, „b1“), nicht die Paarnummer, und verraten nichts.
 */
import type { Anzeige, Karte } from "./aufgaben";
import type { Zufall } from "./zufall";

export interface PaarEntwurf {
  links: { anzeige: Anzeige; text: string };
  /** `text` steht für Bildschirmleser und Zusammenfassung, bei Bildern eine Beschreibung der Form, nie die Lösung des Paares */
  rechts: { anzeige: Anzeige; text: string };
}

export interface ZuordnungsKarten {
  links: Karte[];
  rechts: Karte[];
  loesung: Record<string, string>;
}

/**
 * @param paare die richtigen Paare in der Reihenfolge der linken Karten (der Generator mischt sie vorher, wenn er will)
 * @param ueberzaehlig rechte Karten ohne Paar (Ablenker); sie stehen mitten unter den anderen
 */
export function bauePaare(rng: Zufall, paare: readonly PaarEntwurf[], ueberzaehlig: readonly PaarEntwurf["rechts"][] = []): ZuordnungsKarten {
  const n = paare.length;
  const rechtsAlle = [...paare.map((p, i) => ({ von: i as number | null, ...p.rechts })), ...ueberzaehlig.map((r) => ({ von: null as number | null, ...r }))];
  let reihenfolge = rng.mischen(rechtsAlle);
  // Kein linkes Paar steht auf gleicher Höhe wie sein rechtes (höchstens 40 Versuche, dann um eins verschoben)
  const festPunkt = (liste: typeof rechtsAlle) => liste.some((r, i) => r.von === i);
  for (let v = 0; v < 40 && festPunkt(reihenfolge); v++) reihenfolge = rng.mischen(rechtsAlle);
  if (festPunkt(reihenfolge)) reihenfolge = [...reihenfolge.slice(1), reihenfolge[0]];
  const links: Karte[] = paare.map((p, i) => ({ id: `a${i + 1}`, anzeige: p.links.anzeige, text: p.links.text }));
  const rechts: Karte[] = reihenfolge.map((r, i) => ({ id: `b${i + 1}`, anzeige: r.anzeige, text: r.text }));
  const loesung: Record<string, string> = {};
  reihenfolge.forEach((r, i) => {
    if (r.von !== null) loesung[links[r.von].id] = rechts[i].id;
  });
  if (Object.keys(loesung).length !== n) throw new Error("bauePaare: Lösung unvollständig");
  return { links, rechts, loesung };
}
