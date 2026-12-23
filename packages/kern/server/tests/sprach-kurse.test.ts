// Tests: Die Sprach-Apps erkennen ihre Kurse aus IServ (la6, fr6-1, sn6-2) und Klassen, aber keine Kurse anderer Fächer
import { test } from "node:test";
import assert from "node:assert/strict";
import { serverProfil as deutsch } from "../../../../apps/merici-deutsch/server/profil.app.ts";
import { serverProfil as englisch } from "../../../../apps/merici-englisch/server/profil.app.ts";
import { serverProfil as franzoesisch } from "../../../../apps/merici-franzoesisch/server/profil.app.ts";
import { serverProfil as spanisch } from "../../../../apps/merici-spanisch/server/profil.app.ts";
import { serverProfil as latein } from "../../../../apps/merici-latein/server/profil.app.ts";

const jahrgang = (profil: { klassenMuster: string }, name: string) => {
  const treffer = new RegExp(profil.klassenMuster, "i").exec(name);
  return treffer ? Number(treffer.groups!.grade) : null;
};
const KURSE = [
  [deutsch, ["de6", "de6-1", "Deutsch 6a"]],
  [englisch, ["en6", "en6-1", "Englisch 6a"]],
  [franzoesisch, ["fr6-1", "FR6-2", "fr.6.1", "Französisch 6"]],
  [spanisch, ["sn6-1", "sn6-2", "SN6", "Spanisch 06-1"]],
  [latein, ["la6", "la6-1", "la-6", "Latein 6"]],
] as const;

test("Sprachkurse: jede App erkennt ihre Kurse mit Jahrgang, keine fremden", () => {
  for (const [profil] of KURSE) for (const [kursFach, namen] of KURSE) for (const name of namen) {
    assert.equal(jahrgang(profil, name), profil === kursFach ? 6 : null, name);
  }
});

test("Sprachkurse: Klassen bleiben erkannt, andere Gruppen nicht", () => {
  for (const [profil] of KURSE) {
    assert.deepEqual(["6a", "Klasse 6a", "klasse.06b", "10b"].map((n) => jahrgang(profil, n)), [6, 6, 6, 10]);
    for (const n of ["Schüler", "Eltern 6a", "Abitur2025", "ma6-1", "6-1", "6", "la16", "la61-1x", "Fachschaft Latein", "la6-eltern"]) assert.equal(jahrgang(profil, n), null, n);
  }
  assert.deepEqual(["la10", "la11-1", "la13"].map((n) => jahrgang(latein, n)), [10, 11, 13]);
});
