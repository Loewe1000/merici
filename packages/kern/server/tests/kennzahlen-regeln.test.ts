// Auffälligkeiten A1 bis A8, Zustände, Klassen-Effekt-Filter, Obergrenze der Hinweise und Zellen unter 5 Kindern (Paket 10b,
// kennzahlen/regeln.ts): reine Funktionen, ohne @app. Kalender: Mo bis Fr sind Schultage, es gibt keine Ferien (Tests setzen eigene).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { FachKennzahlen, FachSchuleKlasse } from "../../src/shared/kennzahlen.ts";
import {
  REGELN, a1, a2, a3, a4, a5, a6, a8, begrenzeFusszeilen, fasseKleineZellen, hinweiseFuerKind, istSchulwoche, letzteSchulwochen, montag, ordneHinweise,
  plusTage, zustandImFach, type Kalender, type KindEingabe, type KindFach,
} from "../kennzahlen/regeln.ts";

const HEUTE = "2026-12-14"; // Montag
const wochentag = (tag: string) => (new Date(tag + "T12:00:00Z").getUTCDay() + 6) % 7;
const kalender = (ferien: ReadonlySet<string> = new Set()): Kalender => {
  const istSchultag = (t: string) => wochentag(t) < 5 && !ferien.has(t);
  return {
    istSchultag,
    schultageZwischen(von, bis) { let n = 0; for (let t = plusTage(von, 1); t <= bis; t = plusTage(t, 1)) if (istSchultag(t)) n++; return n; },
  };
};
const KAL = kalender();

/** Tag, der `n` Schultage vor HEUTE liegt */
const vorSchultagen = (n: number) => { let t = HEUTE; let rest = n; while (rest > 0) { t = plusTage(t, -1); if (KAL.istSchultag(t)) rest--; } return t; };

function kennzahlen(teil: Partial<FachKennzahlen> & { tage?: string[]; uebung?: string[] } = {}): FachKennzahlen {
  const tage = teil.tage ?? [];
  const uebung = teil.uebung ?? tage;
  const wochen = new Set([...tage, ...uebung].map(montag));
  return {
    fach: "mathe", zeitraum: { von: "2026-08-01", bis: HEUTE }, runden: uebung.length, aufgaben: { zugewiesen: 10, frei: 0 }, zugewieseneEinheiten: 1,
    ohneHilfe: 5, richtig: 8, aktiveTage: uebung.length, letzteAktivitaet: uebung.at(-1) ?? null,
    aktivitaet: { tage: tage.length, letzterTag: [...tage].sort().at(-1) ?? null, wochen: [...wochen].sort().map((ab) => ({ ab, tage: tage.filter((t) => montag(t) === ab).length })) },
    wochenziel: { ziel: 2, erreicht: 0, serie: 0 }, themen: { geuebt: 1, sicher: 0, hilfe: 0, offen: 1 }, kapitel: [], staerken: [], luecken: [],
    hausaufgaben: { faellig: 0, puenktlich: 0, spaet: 0, versaeumt: 0, laufend: 0, naechsteFrist: null }, hausaufgaben4Wochen: { faellig: 0, versaeumt: 0 },
    wochen: [...wochen].sort().map((ab) => ({ ab, aufgaben: 0, uebungstage: uebung.filter((t) => montag(t) === ab).length })),
    lob: { gesendet: 0 }, anmeldung: { nieAngemeldet: false, letzteAnmeldung: null }, lerneinheiten: { aufgaben: 10, kursLevel: 0 },
    ...Object.fromEntries(Object.entries(teil).filter(([k]) => k !== "tage" && k !== "uebung")),
  } as FachKennzahlen;
}
const fach = (name: string, teil: Partial<KindFach> & { kz?: Parameters<typeof kennzahlen>[0] | null } = {}): KindFach => ({
  fach: name, imEinsatz: true, verknuepft: true, zugewiesen: true,
  kennzahlen: teil.kz === null ? null : kennzahlen(teil.kz ?? {}),
  ...Object.fromEntries(Object.entries(teil).filter(([k]) => k !== "kz")),
});
const kind = (...faecher: KindFach[]): KindEingabe => ({ kindId: "k1", faecher });
/** Übungstage: jeden Schultag der letzten `wochen` Schulwochen (volle Wochen vor der laufenden) `proWoche` Tage */
const wochenTage = (wochen: readonly string[], proWoche: number) => wochen.flatMap((ab) => Array.from({ length: proWoche }, (_, i) => plusTage(ab, i)));

test("Zustände: aktiv bis 7 Schultage, gelegentlich bis 20, danach ruhig; ohne Zuweisung „nichts zugewiesen“, nie angemeldet, nicht im Einsatz", () => {
  const z = (n: number, extra: Partial<KindFach> = {}) => zustandImFach(fach("mathe", { kz: { tage: [vorSchultagen(n)] }, ...extra }), HEUTE, KAL);
  assert.equal(z(7), "aktiv");
  assert.equal(z(8), "gelegentlich");
  assert.equal(z(20), "gelegentlich");
  assert.equal(z(21), "ruhig");
  assert.equal(z(21, { zugewiesen: false }), "nichts-zugewiesen", "ohne Zuweisung nie „ruhig“");
  assert.equal(zustandImFach(fach("mathe", { imEinsatz: false }), HEUTE, KAL), "nicht-im-einsatz");
  assert.equal(zustandImFach(fach("mathe", { kz: null }), HEUTE, KAL), "nie-angemeldet");
  assert.equal(zustandImFach(fach("mathe", { kz: { anmeldung: { nieAngemeldet: true, letzteAnmeldung: null } } }), HEUTE, KAL), "nie-angemeldet");
  assert.equal(zustandImFach(fach("mathe", { kz: {} }), HEUTE, KAL), "ruhig", "nie geübt, aber zugewiesen");
});

test("A1: 10 Schultage ohne Aktivität in allen eingesetzten Fächern, nur bei vollständiger Verknüpfung und bei Zuweisung", () => {
  const e = (n: number) => kind(fach("mathe", { kz: { tage: [vorSchultagen(n)] } }), fach("physik", { kz: { tage: [vorSchultagen(n + 5)] } }));
  assert.equal(a1(e(9), HEUTE, KAL), null);
  assert.match(a1(e(10), HEUTE, KAL)!.text, /10 Schultagen/);
  // ein Spieltag oder Kurs-Abgabe (aktivitaet, nicht Üben) hält das Kind aktiv
  assert.equal(a1(kind(fach("mathe", { kz: { uebung: [vorSchultagen(15)], tage: [vorSchultagen(15), vorSchultagen(2)] } })), HEUTE, KAL), null);
  // unverknüpft in einem Fach: kein A1 (kein falscher Befund über ein Kind)
  assert.equal(a1(kind(fach("mathe", { kz: { tage: [vorSchultagen(15)] } }), fach("physik", { verknuepft: false })), HEUTE, KAL), null);
  // nichts zugewiesen und nie freiwillig geübt: kein A1
  assert.equal(a1(kind(fach("mathe", { zugewiesen: false, kz: { tage: [vorSchultagen(15)] } })), HEUTE, KAL), null);
  // nicht eingesetztes Fach verschiebt nichts
  assert.ok(a1(kind(fach("mathe", { kz: { tage: [vorSchultagen(15)] } }), fach("musik", { imEinsatz: false, kz: { tage: [vorSchultagen(1)] } })), HEUTE, KAL));
  assert.match(a1(kind(fach("mathe", { kz: {} })), HEUTE, KAL)!.text, /In keinem Fach geübt/);
});

test("A2: ein Fach ruht seit mehr als 20 Schultagen, ein anderes ist aktiv", () => {
  const e = (n: number, andere = 1) => kind(fach("mathe", { kz: { tage: [vorSchultagen(n)] } }), fach("physik", { kz: { tage: [vorSchultagen(andere)] } }));
  assert.equal(a2(e(20), HEUTE, KAL).length, 0);
  const treffer = a2(e(21), HEUTE, KAL);
  assert.equal(treffer.length, 1);
  assert.equal(treffer[0]!.fach, "mathe");
  assert.equal(a2(e(21, 12), HEUTE, KAL).length, 0, "kein anderes Fach aktiv");
  assert.equal(a2(kind(fach("mathe", { kz: { tage: [vorSchultagen(30)] }, zugewiesen: false }), fach("physik", { kz: { tage: [vorSchultagen(1)] } })), HEUTE, KAL).length, 0, "nichts zugewiesen");
  assert.equal(a2(kind(fach("mathe", { kz: { tage: [vorSchultagen(30)] }, verknuepft: false }), fach("physik", { kz: { tage: [vorSchultagen(1)] } })), HEUTE, KAL).length, 0, "Verknüpfung fehlt");
  assert.equal(a2(kind(fach("mathe", { kz: {} }), fach("physik", { kz: { tage: [vorSchultagen(1)] } })), HEUTE, KAL).length, 0, "früher geübt ist Bedingung");
});

test("A3: noch schwierig braucht mindestens 2 Runden", () => {
  assert.equal(a3(kind(fach("mathe", { kz: { luecken: ["Brüche kürzen"], tage: [HEUTE], uebung: [HEUTE] } }))).length, 0);
  const zwei = kind(fach("mathe", { kz: { luecken: ["Brüche kürzen"], runden: 2 } }));
  assert.equal(a3(zwei).length, 1);
  assert.match(a3(zwei)[0]!.text, /Brüche kürzen/);
  assert.equal(a3(kind(fach("mathe", { kz: { luecken: [], runden: 5 } }))).length, 0);
});

test("A4: Hausaufgaben versäumt als Quote über alle Fächer, nicht „spät“", () => {
  const ha = (faellig: number, versaeumt: number, spaet = 0) => ({ hausaufgaben: { faellig, puenktlich: 0, spaet, versaeumt, laufend: 0, naechsteFrist: null }, hausaufgaben4Wochen: { faellig, versaeumt } });
  assert.equal(a4(kind(fach("mathe", { kz: ha(4, 1) }))), null);
  assert.equal(a4(kind(fach("mathe", { kz: ha(3, 3) }))), null, "unter 4 fällige");
  assert.equal(a4(kind(fach("mathe", { kz: ha(4, 2) })))!.regel, "A4");
  assert.equal(a4(kind(fach("mathe", { kz: ha(4, 1, 3) }))), null, "spät allein löst nichts aus");
  // über zwei Fächer zusammen: 2+2 von 4+4 = 50 Prozent
  assert.ok(a4(kind(fach("mathe", { kz: ha(2, 1) }), fach("physik", { kz: ha(6, 3) }))));
  // nur die letzten 4 Wochen: ein schlechter Herbst bleibt nicht das ganze Schuljahr in den Hinweisen
  assert.equal(a4(kind(fach("mathe", { kz: { ...ha(10, 8), hausaufgaben4Wochen: { faellig: 4, versaeumt: 0 } } }))), null);
  assert.equal(a4(kind(fach("mathe", { kz: { ...ha(20, 3), hausaufgaben4Wochen: { faellig: 4, versaeumt: 3 } } })))!.text, "3 von 4 fälligen Hausaufgaben in den letzten 4 Wochen versäumt");
});

test("A5: Rückgang nur über Schulwochen, unter 30 Prozent des Mittels, mindestens 6 aktive Tage davor", () => {
  const wochen = letzteSchulwochen(KAL, HEUTE, 8, true); // neueste zuerst, laufende Woche (Montag HEUTE) eingeschlossen
  const [laufend, vorige, ...davor] = wochen;
  assert.equal(laufend, HEUTE);
  const eingabe = (letzte: number, vorher: number) => kind(fach("mathe", { kz: { tage: [...wochenTage([laufend!, vorige!], letzte), ...wochenTage(davor, vorher)] } }));
  assert.ok(a5(eingabe(0, 2), HEUTE, KAL), "0 gegen 2 je Woche");
  assert.equal(a5(eingabe(1, 2), HEUTE, KAL), null, "1 von 2 ist 50 Prozent");
  assert.ok(a5(eingabe(0, 1), HEUTE, KAL), "6 Tage davor genügen");
  // 29 gegen 30 Prozent: Mittel 10 Tage (davor 6 Wochen, 10 je Woche ist nicht möglich), also über Summen: Mittel 5/Woche, Grenze 1,5
  const grenze = (letzteSumme: number) => kind(fach("mathe", { kz: { tage: [
    ...Array.from({ length: 5 }, (_, i) => plusTage(davor[0]!, i)), ...Array.from({ length: 5 }, (_, i) => plusTage(davor[1]!, i)), ...Array.from({ length: 5 }, (_, i) => plusTage(davor[2]!, i)),
    ...Array.from({ length: 5 }, (_, i) => plusTage(davor[3]!, i)), ...Array.from({ length: 5 }, (_, i) => plusTage(davor[4]!, i)), ...Array.from({ length: 5 }, (_, i) => plusTage(davor[5]!, i)),
    ...Array.from({ length: letzteSumme }, (_, i) => plusTage(i < 5 ? laufend! : vorige!, i % 5)),
  ] } }));
  assert.ok(a5(grenze(2), HEUTE, KAL), "2 Tage in 2 Wochen = 1 je Woche, 20 Prozent von 5");
  assert.equal(a5(grenze(3), HEUTE, KAL), null, "3 Tage in 2 Wochen = 1,5 je Woche, genau 30 Prozent");
  assert.equal(a5(kind(fach("mathe", { kz: { tage: [plusTage(davor[0]!, 0), plusTage(davor[1]!, 0)] } })), HEUTE, KAL), null, "zu wenig Vorgeschichte");
  // Ferienwochen werden übersprungen: eine Ferienwoche in den letzten Wochen verschiebt das Fenster
  const ferien = new Set(Array.from({ length: 7 }, (_, i) => plusTage(vorige!, i)));
  const kalFerien = kalender(ferien);
  assert.equal(istSchulwoche(kalFerien, vorige!), false);
  assert.equal(letzteSchulwochen(kalFerien, HEUTE, 3, true).includes(vorige!), false);
});

test("A6: nicht angemeldet in einem eingesetzten Fach, in einem anderen schon; nur bei vollständiger Verknüpfung", () => {
  const aktiv = fach("mathe", { kz: { tage: [HEUTE] } });
  assert.equal(a6(kind(aktiv, fach("physik", { kz: null }))).length, 1);
  assert.equal(a6(kind(aktiv, fach("physik", { kz: { anmeldung: { nieAngemeldet: true, letzteAnmeldung: null } } }))).length, 1);
  assert.equal(a6(kind(aktiv, fach("physik", { kz: null, verknuepft: false }))).length, 0, "Verknüpfung in Fach B fehlt: kein A6");
  assert.equal(a6(kind(aktiv, fach("physik", { kz: null, imEinsatz: false }))).length, 0, "Fach nicht im Einsatz");
  assert.equal(a6(kind(fach("mathe", { kz: null }), fach("physik", { kz: null }))).length, 0, "in keinem Fach angemeldet ist nicht A6");
  assert.match(a6(kind(aktiv, fach("physik", { kz: null })))[0]!.text, /belegt das Fach evtl\. nicht/);
});

test("A8: mindestens 2 Übungstage in jeder der letzten 6 Schulwochen, positiv, gepoolt über Fächer", () => {
  const wochen = letzteSchulwochen(KAL, HEUTE, 6);
  assert.equal(wochen.length, 6);
  const tage = (proWoche: number, ausser?: string) => wochenTage(wochen.filter((w) => w !== ausser), proWoche);
  const treffer = a8(kind(fach("mathe", { kz: { tage: tage(2) } })), HEUTE, KAL);
  assert.equal(treffer!.positiv, true);
  assert.equal(treffer!.regel, "A8");
  assert.doesNotMatch(treffer!.text, /\d+ (Tage|Übungstage)/, "beschreibt nur, nennt keine Schwelle");
  assert.equal(a8(kind(fach("mathe", { kz: { tage: tage(1) } })), HEUTE, KAL), null);
  assert.equal(a8(kind(fach("mathe", { kz: { tage: tage(2, wochen[3]) } })), HEUTE, KAL), null, "eine Woche fehlt");
  // gepoolt: ein Tag in Mathe plus ein Tag in Physik je Woche
  assert.ok(a8(kind(fach("mathe", { kz: { tage: tage(1) } }), fach("physik", { kz: { tage: wochen.map((ab) => plusTage(ab, 3)) } })), HEUTE, KAL));
  // Spieltage zählen für A8 nicht (nur Übungstage): tage mit aktivitaet, aber ohne uebung
  assert.equal(a8(kind(fach("mathe", { kz: { tage: tage(2), uebung: [] } })), HEUTE, KAL), null);
});

test("hinweiseFuerKind sammelt die Regeln; Ferienwochen zählen für A8 nicht als Lücke", () => {
  const wochen = letzteSchulwochen(KAL, HEUTE, 6);
  const alle = hinweiseFuerKind(kind(fach("mathe", { kz: { tage: wochenTage(wochen, 2) } })), HEUTE, KAL);
  assert.deepEqual(alle.map((h) => h.regel), ["A8"]);
  // mit einer Ferienwoche mitten in den 6 Wochen reicht das Fenster weiter zurück
  const ferienWoche = wochen[2]!;
  const kal = kalender(new Set(Array.from({ length: 7 }, (_, i) => plusTage(ferienWoche, i))));
  const wochenMitFerien = letzteSchulwochen(kal, HEUTE, 6);
  assert.equal(wochenMitFerien.includes(ferienWoche), false);
  assert.equal(a8(kind(fach("mathe", { kz: { tage: wochenTage(wochenMitFerien, 2) } })), HEUTE, kal)!.regel, "A8");
});

test("Klassen-Effekt-Filter: über 40 Prozent einer Regel ergibt einen Klassenhinweis statt der Kindzeilen", () => {
  const h = (regel: "A5" | "A1", kindId: string) => ({ regel, kindId, fach: null, positiv: false, text: `${regel} ${kindId}` });
  // 5 von 10 Kindern (50 Prozent) A5, 4 von 10 (genau 40) A1: A1 bleibt bei den Kindern
  const hinweise = [...["1", "2", "3", "4", "5"].map((id) => h("A5", id)), ...["6", "7", "8", "9"].map((id) => h("A1", id))];
  const { alle } = ordneHinweise(hinweise, 10);
  assert.equal(alle.filter((x) => x.regel === "klasse").length, 1);
  assert.match(alle[0]!.text, /Rückgang in der ganzen Klasse/);
  assert.equal(alle.filter((x) => x.regel === "A5").length, 0);
  assert.equal(alle.filter((x) => x.regel === "A1").length, 4);
});

test("Obergrenze der Hinweise: höchstens 5 sichtbar, Reihenfolge Klasse, A6 und A1, dann die übrigen; höchstens 2 Fußzeilen", () => {
  const viele = [
    { regel: "A4", kindId: "a", fach: null, positiv: false, text: "x" }, { regel: "A1", kindId: "b", fach: null, positiv: false, text: "x" },
    { regel: "A6", kindId: "c", fach: null, positiv: false, text: "x" }, { regel: "A3", kindId: "d", fach: null, positiv: false, text: "x" },
    { regel: "A5", kindId: "e", fach: null, positiv: false, text: "x" }, { regel: "A8", kindId: "f", fach: null, positiv: true, text: "x" },
    { regel: "A2", kindId: "g", fach: null, positiv: false, text: "x" },
  ] as const;
  const { alle, sichtbar } = ordneHinweise(viele, 100);
  assert.equal(alle.length, 7);
  assert.equal(sichtbar.length, REGELN.maxHinweise);
  assert.deepEqual(sichtbar.map((x) => x.regel), ["A6", "A1", "A2", "A3", "A4"]);
  const f = begrenzeFusszeilen(["Nutzung der Plattform", "Datenstand: 24 bekannte Kinder", "vorläufig"], ["nicht Fach gegen Fach"]);
  assert.equal(f.fusszeilen.length, REGELN.maxFusszeilen);
  assert.deepEqual(f.tooltips, ["vorläufig", "nicht Fach gegen Fach"]);
});

test("Zellen unter 5 Kindern werden nach Jahrgang zusammengefasst, Reste ausgelassen, ohne iservKey", () => {
  const zelle = (iservKey: string, jahrgang: number, kinder: number): FachSchuleKlasse => ({
    iservKey, jahrgang, kinder, aktiveKinder: kinder - 1, aufgaben: { zugewiesen: 10, frei: 2 },
    hausaufgaben: { faellig: 2, puenktlich: 1, spaet: 0, versaeumt: 1, laufend: 0, naechsteFrist: "2026-12-20" },
    wochenmaske: Object.fromEntries(Array.from({ length: kinder }, (_, i) => [`${iservKey}-${i}`, [true, false]])), zusammengefasst: false,
  });
  const aus = fasseKleineZellen([zelle("a", 7, 20), zelle("b", 7, 3), zelle("c", 7, 2), zelle("d", 8, 4), zelle("e", 9, 1)]);
  const gross = aus.find((z) => z.iservKey === "a");
  assert.ok(gross && !gross.zusammengefasst);
  const sieben = aus.find((z) => z.jahrgang === 7 && z.zusammengefasst);
  assert.ok(sieben, "3 und 2 Kinder aus Jahrgang 7 ergeben eine Zelle mit 5 Kindern");
  assert.equal(sieben!.kinder, 5);
  assert.equal(sieben!.iservKey, null);
  assert.equal(Object.keys(sieben!.wochenmaske).length, 5);
  assert.equal(sieben!.hausaufgaben.faellig, 4);
  // Jahrgang 8 (4) und 9 (1) ergeben zusammen 5: eine gemischte Zelle ohne Jahrgang
  const gemischt = aus.find((z) => z.jahrgang === null);
  assert.equal(gemischt!.kinder, 5);
  assert.equal(aus.every((z) => z.kinder >= 5), true, "keine Zelle unter 5 Kindern");
  // bleibt der Rest unter 5, entfällt er
  assert.equal(fasseKleineZellen([zelle("x", 7, 2), zelle("y", 8, 1)]).length, 0);
});

test("Klassenhinweis A6 nennt das Fach, wenn fast alle Kinderzeilen dasselbe Fach haben", () => {
  const h = (kindId: string, fach: string) => ({ regel: "A6" as const, kindId, fach, positiv: false, text: "x" });
  const { alle } = ordneHinweise([h("a", "informatik"), h("b", "informatik"), h("c", "informatik"), h("d", "informatik"), h("e", "informatik")], 10);
  assert.equal(alle.length, 1);
  assert.equal(alle[0]!.fach, "informatik");
  assert.equal(alle[0]!.text, "Viele Kinder haben sich noch nicht angemeldet");
  const gemischt = ordneHinweise([h("a", "informatik"), h("b", "musik"), h("c", "informatik"), h("d", "musik"), h("e", "mathe")], 10).alle;
  assert.equal(gemischt[0]!.fach, null);
});
