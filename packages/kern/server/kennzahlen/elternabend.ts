// Klassenblatt für den Elternabend (Paket 18, F2): je Fach nur Zahlen der ganzen Klasse, ohne Namen, Kennungen, Quoten und Aufgabenzahlen. Reine Funktion wie
// zusammenfuehren.ts, mit denselben Bausteinen (Einsatz, 28 Tage, Wochen, Kalender). Das Blatt geht an Eltern: Kleine Zahlen verdeckt deshalb schon der
// Server, die Antwort enthält nirgends den Rohwert. Die Felder werden einzeln gebaut, nie aus den Fach-Antworten durchgereicht.
import { ELTERNABEND_KAPITEL, MIN_ZELLE, type ElternabendAntwort, type ElternabendFach, type ElternabendStufe, type ElternabendZahl } from "../../src/shared/kennzahlen.ts";
import { istSchulwoche, plusTage } from "./regeln.ts";
import { aktivSeit, imEinsatz, uebtenInWoche, verlaufWochen, zeitraumAus, type FachTeil, type KlasseEingabe } from "./zusammenfuehren.ts";

/**
 * Verdeckte Zahl von `n` Kindern: 0 bleibt 0, 1 bis 4 wird „wenige“, 5 bis n minus 5 bleibt eine Zahl, darüber steht „fast-alle“ (höchstens 4 fehlen).
 * Unter 10 Kindern überschneiden oder berühren sich die Grenzen: Dann gibt es keine genaue Zahl mehr, und 1 bis 4 bleibt immer „wenige“. Sonst hieße
 * etwa bei 6 Kindern „wenige“ genau ein Kind.
 */
export function verdecke(wert: number, n: number): ElternabendZahl {
  if (wert <= 0) return 0;
  if (wert < MIN_ZELLE) return "wenige";
  return wert > n - MIN_ZELLE ? "fast-alle" : wert;
}

/** Dieselbe Regel als Stufe für eine Woche im Verlauf: auch die mittlere Stufe nennt keine Zahl */
export function verdeckeAlsStufe(wert: number, n: number): ElternabendStufe {
  const z = verdecke(wert, n);
  return z === 0 ? "keine" : typeof z === "number" ? "mehrere" : z;
}

/** Bis zu 5 Kapitel, an denen mindestens 5 Kinder geübt haben, nach Zahl der Kinder (bei Gleichstand nach Titel); die Zahl selbst bleibt hier */
function kapitelDerKlasse(t: FachTeil): string[] {
  const je = new Map<string, { titel: string; kinder: number }>();
  for (const k of t.kinder) {
    const geuebt = new Map(k.kennzahlen.kapitel.filter((c) => c.geuebt > 0).map((c) => [c.schluessel, c.titel]));
    for (const [schluessel, titel] of geuebt) je.set(schluessel, { titel, kinder: (je.get(schluessel)?.kinder ?? 0) + 1 });
  }
  const geordnet = [...je.values()].filter((c) => c.kinder >= MIN_ZELLE).sort((a, b) => b.kinder - a.kinder || a.titel.localeCompare(b.titel, "de"));
  return [...new Set(geordnet.map((c) => c.titel))].slice(0, ELTERNABEND_KAPITEL);
}

/** Das Klassenblatt: nur Fächer im Einsatz mit mindestens 5 Kindern */
export function fuehreElternabendZusammen(e: Omit<KlasseEingabe, "gruppenKey">): ElternabendAntwort {
  const { heute, kalender } = e;
  const gezeigt = e.teile.filter((t) => imEinsatz(t) && t.kinder.length >= MIN_ZELLE);
  const uebung = gezeigt.map((t): ElternabendFach => {
    const n = t.kinder.length;
    const beginn = t.kinder.map((k) => k.kennzahlen.zeitraum.von).sort()[0];
    return {
      fach: t.fach, kinder: n,
      geuebt28: verdecke(t.kinder.filter((k) => aktivSeit(k.kennzahlen, plusTage(heute, -27))).length, n),
      verlauf: verlaufWochen(beginn, heute).map((ab) => ({ ab, ferien: !istSchulwoche(kalender, ab), stufe: verdeckeAlsStufe(uebtenInWoche(t.kinder, ab), n) })),
      kapitel: kapitelDerKlasse(t),
    };
  });
  return {
    klasse: { name: e.name, jahrgang: e.jahrgang }, heute,
    // ältester Rechenstand der gezeigten Fächer: Mit zwischengespeicherten Zahlen wirkt das Blatt sonst neuer, als es ist
    stand: Math.min(e.stand, ...gezeigt.map((t) => t.stand ?? e.stand)),
    zeitraum: zeitraumAus(gezeigt.flatMap((t) => t.kinder.map((k) => k.kennzahlen.zeitraum))),
    faecher: e.teile.map((t) => ({ fach: t.fach, status: t.status })),
    uebung,
  };
}
