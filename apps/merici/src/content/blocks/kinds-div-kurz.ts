// Fehlerarten-Texte für die Division in Kurzform (div=kurz): überschreiben einzelne Einträge aus k2-kinds.ts
// (Stichwort, Regel, nächster Handgriff, Lösungsweg-Zeile), wenn das Kind dieses Verfahren gewählt hat.
// Nur Arten eintragen, deren Text sich je Verfahren unterscheidet – jede eingetragene Art macht die Aufgabe
// verfahrensabhängig (util-k2a.ts kindInfo fragt dann useMethod ab). Neue Codes ohne Gegenstück dürfen hier stehen.
//
// Kurzform: Multiplizieren und Subtrahieren in einem Schritt im Kopf („4 in 7 passt 1-mal, 1 · 4 = 4, bis 7 fehlen 3“),
// aufgeschrieben wird nur der Rest mit der heruntergeholten Ziffer – es gibt keine Produktzeile und keinen Strich.
// - sw.div-abziehen: Gegenstück „Nicht abgezogen“ (Langform: „unter den Strich kommt …“) – hier ohne Strich.
// - dk.rest-falsch (neu): Rest im Kopf falsch ergänzt; in der Langform entspricht das einem Fehler in der geschriebenen
//   Subtraktion (sw.div-subtraktion bzw. sw.*), die es in der Kurzform nicht gibt.
// - dk.produkt-statt-rest (neu): das Produkt statt des Rests in die Restzeile geschrieben (nur in der Kurzform möglich).

import type { Kind, KindInfo } from "./k2-kinds";

const k = (tag: string, rule: string | undefined, next: string, short: string): KindInfo => ({ tag, ...(rule ? { rule } : {}), next, short });

/** neue Fehlerarten der Kurzform (ohne Gegenstück in der Langform) */
export const KURZ_KIND = {
  restFalsch: "dk.rest-falsch" as Kind,
  produktStattRest: "dk.produkt-statt-rest" as Kind,
} as const;

export const DIV_KURZ_KINDS: Readonly<Record<string, KindInfo>> = {
  "sw.div-abziehen": k("Nicht abgezogen", "In die Restzeile kommt, was übrig bleibt: die Zahl darüber minus Ziffer mal Divisor.",
    "Rechne Ziffer mal Divisor im Kopf und ergänze bis zur Zahl darüber.", "Hier steht, was übrig bleibt."),
  [KURZ_KIND.restFalsch]: k("Rest falsch", "Ziffer mal Divisor plus Rest ergibt die Zahl darüber; der Rest ist kleiner als der Divisor.",
    "Rechne Ziffer mal Divisor im Kopf und ergänze bis zur Zahl darüber.", "Der Rest stimmt nicht."),
  [KURZ_KIND.produktStattRest]: k("Produkt statt Rest", "In der Kurzform wird das Produkt nicht aufgeschrieben, nur der Rest.",
    "Ergänze vom Produkt bis zur Zahl darüber und schreibe nur diesen Rest hin.", "Hier steht nur der Rest."),
};
