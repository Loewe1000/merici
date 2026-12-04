// Basispfad (kern/server/basis.ts): App unter einem Pfad, alle Fächer in einem Container (apps/merici-alle)
import { test } from "node:test";
import assert from "node:assert/strict";
import { basisPfad, indexMitBasis, mitBasis } from "../basis.ts";

test("basisPfad liest den Pfad aus PUBLIC_URL", () => {
  assert.equal(basisPfad("https://mathe.schule.example"), "");
  assert.equal(basisPfad("https://mathe.schule.example/"), "");
  assert.equal(basisPfad("https://merici.schule.example/mathe"), "/mathe");
  assert.equal(basisPfad("https://merici.schule.example/merici/mathe/"), "/merici/mathe");
  assert.equal(basisPfad("kein url"), "");
  assert.equal(basisPfad("https://x.example/a b"), "", "nur einfache Pfadteile");
});

test("mitBasis setzt den Pfad nur vor eigene absolute Pfade", () => {
  assert.equal(mitBasis("", "/"), "/");
  assert.equal(mitBasis("/mathe", "/"), "/mathe/");
  assert.equal(mitBasis("/mathe", "/?anmeldung=fehler"), "/mathe/?anmeldung=fehler");
  assert.equal(mitBasis("/mathe", "/#/lehrkraft/verwaltung/anmeldung"), "/mathe/#/lehrkraft/verwaltung/anmeldung");
  assert.equal(mitBasis("/mathe", "https://iserv.example/x"), "https://iserv.example/x");
  assert.equal(mitBasis("/mathe", "//fremd.example/x"), "//fremd.example/x");
});

test("indexMitBasis setzt <base> genau einmal", () => {
  const html = "<!doctype html><html><head>\n<meta charset=\"utf-8\" /></head><body></body></html>";
  const mit = indexMitBasis(html, "/physik");
  assert.match(mit, /<head>\n    <base href="\/physik\/" \/>/);
  assert.equal(indexMitBasis(mit, "/physik"), mit);
  assert.match(indexMitBasis(html, ""), /<base href="\/" \/>/);
});
