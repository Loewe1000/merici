// Oberfläche der fachunabhängigen Verwaltung (Paket 17), reine Teile: Hash-Routen (src/ui/verwaltung/adressen.ts), Erkennung des Verwaltungsmodus
// (nur Pfad /verwaltung/ UND Marke des Verteilers, sonst wie vorher), Zwischenspeicher der Klassenleitung auf der Klassenseite eines Fachs, Anmeldung
// mit Rückkehr.
// cd apps/merici-mathe && npx tsx --test ../../packages/kern/server/tests/mit-app/verwaltung-ui.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { anmeldeHref, fachVerwaltungHref, inVerwaltung, istVerwaltungsAdresse, verwaltungHref, verwaltungsZiel } from "../../../src/ui/verwaltung/adressen.ts";
import { KLASSE_MERKEN_MS, klassenleitungDerKlasse } from "../../../src/ui/verwaltung/KlasseInAllenFaechern.tsx";
import { meineRollen, passt, rollenDerZelle, setzbar } from "../../../src/ui/verwaltung/rollen-logik.ts";
import { rollenMitteilung, type RollenFach, type RollenPerson } from "../../../src/shared/verwaltung-types.ts";

test("Hash-Routen der Verwaltung: alle Menüeinträge, Übersicht mit Pfad-Teilen, Unbekanntes führt zur Startseite", () => {
  assert.deepEqual(verwaltungsZiel(""), { art: "start" });
  assert.deepEqual(verwaltungsZiel("#/"), { art: "start" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.konten()), { art: "konten" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.klassenleitung()), { art: "klassenleitung" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.rollen()), { art: "rollen" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.einstellungen()), { art: "einstellungen" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.einstellungen("kalender")), { art: "einstellungen", teil: "kalender" });
  assert.deepEqual(verwaltungsZiel("#/einstellungen/unbekannt"), { art: "einstellungen" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.zugriffe()), { art: "zugriffe" });
  assert.equal(verwaltungHref.zugriffe(), "#/zugriffe", "die Adresse in Lesezeichen und Hinweisen bleibt");
  assert.equal(verwaltungHref.aenderungen(), "#/zugriffe/aenderungen");
  assert.deepEqual(verwaltungsZiel(verwaltungHref.aenderungen()), { art: "zugriffe", teil: "aenderungen" });
  assert.deepEqual(verwaltungsZiel("#/zugriffe/unbekannt"), { art: "zugriffe" });
  assert.equal(verwaltungHref.schuljahr(), "#/schuljahr");
  assert.deepEqual(verwaltungsZiel(verwaltungHref.schuljahr()), { art: "schuljahr" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.meinZugang()), { art: "mein-zugang" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.version()), { art: "version" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.faecher()), { art: "fach" });
  assert.deepEqual(verwaltungsZiel(verwaltungHref.fach("physik")), { art: "fach", fach: "physik" });
  assert.deepEqual(verwaltungsZiel("#/fach/../x"), { art: "start" });
  assert.deepEqual(verwaltungsZiel("#/fach/physik/zu-viel"), { art: "start" });
  assert.deepEqual(verwaltungsZiel("#/uebersicht"), { art: "uebersicht", teil: [] });
  assert.deepEqual(verwaltungsZiel("#/uebersicht/klasse/uuid%3Ax"), { art: "uebersicht", teil: ["klasse", "uuid:x"] });
  assert.deepEqual(verwaltungsZiel("#/uebersicht/kind/%E0%A4"), { art: "uebersicht", teil: ["kind", "%E0%A4"] }, "nicht dekodierbar bleibt roh");
  assert.deepEqual(verwaltungsZiel("#/unbekannt"), { art: "start" });
  assert.equal(inVerwaltung(), "/verwaltung/#/");
  assert.equal(fachVerwaltungHref("mathe", "rollen"), "/mathe/#/lehrkraft/verwaltung/rollen");
  assert.equal(fachVerwaltungHref("mathe"), "/mathe/#/lehrkraft/verwaltung");
  assert.equal(anmeldeHref(), "/verwaltung/auth/iserv/login?nach=verwaltung", "Anmeldung über das Wurzel-Fach, Ziel aus der festen Liste");
});

test("Verwaltungsmodus nur mit Pfad /verwaltung/ und der Marke des Verteilers: Einzel-Container, Fachseiten und /verwaltung/anmelden bleiben wie vorher", () => {
  const mitMarke = { querySelector: (s: string) => (s.includes("merici-verwaltung") ? ({} as Element) : null) };
  const ohneMarke = { querySelector: () => null };
  assert.equal(istVerwaltungsAdresse({ pathname: "/verwaltung/" }, mitMarke), true);
  assert.equal(istVerwaltungsAdresse({ pathname: "/verwaltung/index.html" }, mitMarke), true);
  assert.equal(istVerwaltungsAdresse({ pathname: "/verwaltung/" }, ohneMarke), false, "ohne Marke (kein Verteiler, Schalter aus)");
  assert.equal(istVerwaltungsAdresse({ pathname: "/verwaltung/anmelden" }, mitMarke), false, "Notfall-Anmeldung bleibt");
  assert.equal(istVerwaltungsAdresse({ pathname: "/mathe/" }, mitMarke), false);
  assert.equal(istVerwaltungsAdresse({ pathname: "/" }, mitMarke), false);
  assert.equal(istVerwaltungsAdresse(null, null), false, "ohne Browser");
});

test("Klassenseite: „Diese Klasse in allen Fächern“ fragt den Server je Klasse und merkt das Ergebnis eine Minute, Fehler nicht", async () => {
  const fragen: string[] = [];
  const holen = async (id: string) => { fragen.push(id); return id === "c7b" ? "uuid:7b" : null; };
  assert.equal(await klassenleitungDerKlasse("c7b", holen, 0), "uuid:7b");
  assert.equal(await klassenleitungDerKlasse("c7b", holen, KLASSE_MERKEN_MS - 1), "uuid:7b", "gemerkt");
  assert.equal(await klassenleitungDerKlasse("c7c", holen, 0), null);
  assert.deepEqual(fragen, ["c7b", "c7c"]);
  assert.equal(await klassenleitungDerKlasse("c7b", holen, KLASSE_MERKEN_MS + 1), "uuid:7b", "nach einer Minute neu gefragt");
  assert.deepEqual(fragen, ["c7b", "c7c", "c7b"]);
  let versuch = 0;
  const wackelig = async () => { versuch++; if (versuch === 1) throw new Error("weg"); return "uuid:9a"; };
  assert.equal(await klassenleitungDerKlasse("c9a", wackelig, 0), null);
  assert.equal(await klassenleitungDerKlasse("c9a", wackelig, 1), "uuid:9a", "ein Fehler wird nicht gemerkt");
});

test("Rollen (Paket 17.2): Marken einer Zelle, setzbare Rollen je Recht, Filter nach Name, Fach und Rolle, Mitteilung in Sie-Form", () => {
  const leer = { admin: false, adminQuelle: null, rechte: [] as string[], mcp: false };
  assert.deepEqual(rollenDerZelle({ admin: true, adminQuelle: "betrieb", rechte: ["author", "review"], mcp: true }, ["review", "author"]), ["admin", "review", "author", "mcp"]);
  assert.deepEqual(rollenDerZelle(leer, ["review"]), []);
  assert.deepEqual(setzbar({ katalog: ["review"], darfAdmin: false }), ["review", "mcp"], "Fach-Admins vergeben nie Fach-Admin");
  assert.deepEqual(setzbar({ katalog: ["review"], darfAdmin: true }), ["admin", "review", "mcp"]);
  const faecher: RollenFach[] = [
    { fach: "mathe", status: "ok", katalog: ["review", "author"], darfAdmin: true, adminZahl: 1, ohnePerson: 0 },
    { fach: "physik", status: "ok", katalog: ["review"], darfAdmin: true, adminZahl: 1, ohnePerson: 0 },
  ];
  const p: RollenPerson = { person: "p1", name: "Frau Özdemir", gesperrt: false, zellen: { mathe: { ...leer, rechte: ["review"] }, physik: { ...leer, mcp: true } } };
  assert.equal(passt(p, { suche: "oezd", fach: "", rolle: "" }, faecher), true, "Umlaute beim Suchen gefaltet");
  assert.equal(passt(p, { suche: "", fach: "physik", rolle: "review" }, faecher), false, "Prüfen nur in Mathe");
  assert.equal(passt(p, { suche: "", fach: "", rolle: "mcp" }, faecher), true);
  assert.equal(passt(p, { suche: "", fach: "informatik", rolle: "" }, faecher), false, "keine Lehrkraft in Informatik");
  assert.deepEqual(meineRollen({ lehrkraft: true, admin: true, rollen: ["admin", "review", "mcp"] }), ["admin", "review", "mcp"]);
  assert.deepEqual(meineRollen({ lehrkraft: true, admin: false, rollen: [] }), []);
  assert.deepEqual(meineRollen({ lehrkraft: false, admin: false }), []);
  assert.equal(meineRollen({ lehrkraft: true, admin: false }), null, "Fach nennt die Rollen nicht");
  assert.equal(rollenMitteilung("Physik", "review", true), "In Physik wurde Ihnen das Recht Prüfen erteilt.");
  assert.equal(rollenMitteilung("Mathe", "admin", false), "In Mathe wurde Ihnen das Recht Fach-Admin entzogen.");
});
