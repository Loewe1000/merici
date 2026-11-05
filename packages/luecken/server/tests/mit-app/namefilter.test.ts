// Namensfilter (server/workshop-namefilter.ts): Umlaute, Silbentrennung über Zeilen, Trennungen – und keine Fehltreffer in normalem Text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { makeNameFilter } from "../../workshop-namefilter.ts";

function filter() {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE users (name TEXT, account TEXT)");
  for (const name of ["Lina Müller", "Jörg Köhler", "Jürgen Weiß", "Käthe Großmann", "Marlene Ünal", "Jonas Ömer", "Ben Adler", "Łukasz Wójcik", "Søren Berg", "Đorđe Petrović", "Anna-Lena Rot", "Tim Klein"]) db.prepare("INSERT INTO users VALUES (?, NULL)").run(name);
  return makeNameFilter(db as never);
}

test("Namensfilter: Umlaut-Namen mit und ohne Umlaut, Silbentrennung über Zeilen, mehrere Leerzeichen", () => {
  const f = filter();
  for (const text of ["Müller", "MÜLLER", "Mueller", "Muller", "Jörg", "Jorg", "Joerg", "Köhler", "Kohler", "Jürgen", "Jurgen", "Käthe", "Kathe", "Großmann", "Grossmann", "Ünal", "Unal", "Ömer", "Mar-\nlene", "Mar-\r\nlene", "Mar    lene", "JO NAS"]) {
    assert.equal(f(`${text} ist gemein`), "[Name] ist gemein", text);
  }
});

test("Namensfilter: normaler Text bleibt unverändert", () => {
  const f = filter();
  for (const text of ["Die Aufgabe ist zu schwer, das Ergebnis passt nicht.", "Ich habe 3/4 eingegeben, aber es war falsch.", "Im Märchen kommt ein Müll-\nEimer vor.", "Zeile eins\nZeile zwei"]) assert.equal(f(text), text, text);
});

test("Namensfilter: Initial des Nachnamens nach erkanntem Vornamen wird mitgenommen", () => {
  const f = filter();
  assert.equal(f("Ben A. hat mich geärgert"), "[Name] hat mich geärgert");
  assert.equal(f("Lina K. hat mich geärgert"), "[Name] hat mich geärgert");
  assert.equal(f("Das sagt Jonas Ö. immer"), "Das sagt [Name] immer");
  assert.equal(f("Lina Müller sagt es"), "[Name] [Name] sagt es");
  // Satzende, kleiner Buchstabe oder Wort danach: nicht mitnehmen
  assert.equal(f("Ich mag Lina. Aber nicht"), "Ich mag [Name]. Aber nicht");
  assert.equal(f("Lina Am Ende"), "[Name] Am Ende");
  assert.equal(f("Das war Jonas F"), "Das war [Name]");
  assert.equal(f("Jonas F! der war es"), "[Name]! der war es");
  assert.equal(f("Lina\u00a0K. war es"), "[Name] war es");
  assert.equal(f("Ben A.s Heft"), "[Name] Heft");
  assert.equal(f("Lina 3 Punkte"), "[Name] 3 Punkte");
  // Variablen nach einem Namen bleiben stehen
  assert.equal(f("Ole B und C"), "Ole B und C".replace("Ole", f("Ole")));
  assert.equal(f("jonas x = 5"), "[Name] x = 5");
});

test("Namensfilter: Buchstaben, die NFD nicht zerlegt (Ł, Ø, Đ), und zusammengeschriebene Doppelnamen", () => {
  const f = filter();
  for (const text of ["Lukasz", "Łukasz", "Soren", "Sören", "Søren", "Dorde", "Đorđe", "AnnaLena", "Anna-Lena"]) assert.equal(f(`${text} ist gemein`), "[Name] ist gemein", text);
  assert.equal(f("Bergbau und Bruchrechnen"), "Bergbau und Bruchrechnen");
  // Nachname, der ein gewöhnliches Wort ist: klein geschrieben Text, groß geschrieben Name
  assert.equal(f("Die Zahl ist zu klein"), "Die Zahl ist zu klein");
  assert.equal(f("Tim Klein war das"), "[Name] [Name] war das");
});

test("Namensfilter: zusammengeschriebene Namen (Vor- und Nachname, Vorname + Initial)", () => {
  const f = filter();
  for (const text of ["LinaMüller", "linamueller", "MüllerLina", "LinaK", "LINAK", "marlenek"]) assert.equal(f(`${text} war es`), "[Name] war es", text);
  // Vorname + klein angehängter Buchstabe bei kurzem Namen ist ein gewöhnliches Wort („Rene“ + n = rennen, „Can“ + n = kann)
  for (const text of ["linak", "Linak", "kann", "rennen", "Kann"]) assert.equal(f(`${text} war es`), `${text} war es`, text);
  // gewöhnliche Wörter, die mit einem Namen beginnen, bleiben
  assert.equal(f("Benzin und Benutzer"), "Benzin und Benutzer");
});

test("Namensfilter: Initial vor dem Nachnamen, Name mit gewöhnlichem Wort über _ . -", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE users (name TEXT, account TEXT)");
  for (const name of ["Marlene Schneider", "Tim Groß"]) db.prepare("INSERT INTO users VALUES (?, NULL)").run(name);
  const f = makeNameFilter(db as never);
  for (const text of ["MSchneider", "Mschneider", "SchneiderM"]) assert.equal(f(`${text} ist gemein`), "[Name] ist gemein", text);
  for (const text of ["tim_gross", "tim.gross", "Tim-Gross"]) assert.doesNotMatch(f(`${text} ist gemein`), /tim|gross/i, text);
  // allein stehend bleibt das gewöhnliche Wort Text
  assert.equal(f("Die Zahl ist gross"), "Die Zahl ist gross");
  assert.equal(f("sehr_gross"), "sehr_gross");
});

test("Namensfilter: große Zahlen in Rechenaufgaben bleiben, Telefonnummern werden ersetzt", () => {
  const f = filter();
  for (const text of ["Ergebnis 1 000 000 000 falsch", "Es sind 1500000 Euro", "Rechne 25 000 000 : 5", "3 456 789 plus 1", "12 345 678 sind es", "1500000 m", "2·1500000"]) assert.equal(f(text), text, text);
  for (const text of ["Tel 0176 1234567", "ruf +49 171 1234567 an", "Nummer 1234567", "0171 123456"]) assert.match(f(text), /\[Nummer\]/, text);
});

test("Namensfilter: klein geschriebene gewöhnliche Wörter sind keine Namen (kann/Can, Monat/Mona, rennen/Rene …), die Namen selbst schon", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE users (name TEXT, account TEXT)");
  for (const name of ["Can Yilmaz", "Mona Weiss", "Rene Kaya", "Manuel Braun", "Vera Roth"]) db.prepare("INSERT INTO users VALUES (?, NULL)").run(name);
  const f = makeNameFilter(db as never);
  for (const text of ["Das kann man rechnen.", "Im Monat Mai", "Wir rennen, es ist manuell, das verrät, rot und braun, Steine, brauchen, weißt", "ein Satz mit weise und rot"]) assert.equal(f(text), text, text);
  // die Namen selbst (klein oder groß) und Schreibvarianten, die kein Wort sind, bleiben erkannt
  for (const text of ["can ist doof", "Can ist doof", "mona ist doof", "Monaa ist doof", "rene ist doof", "Manuel ist doof", "vera ist doof", "Reneh ist doof"]) assert.match(f(text), /\[Name\]/, text);
});

test("MCP-Eingabewerte: aufgesplitterter Name wird auch in „einfach aussehenden“ Werten gefiltert und markiert", async () => {
  const { deviceValue } = await import("@app/server/mcp/anon.ts");
  const f = filter();
  assert.match(deviceValue("M a r l e n e", f), /\[Name\]/);
  assert.match(deviceValue("Ma rl en e", f), /\[Name\]/);
  assert.equal(deviceValue("3x + 2", f), "3x + 2");
});

test("Namensfilter: Name mit angeklebtem Wort und unsichtbare Zeichen zwischen Name und Initial/Wort", () => {
  const f = filter();
  assert.equal(f("LinaIstDoof"), "[Name]IstDoof");
  assert.equal(f("BenIstBlöd"), "[Name]IstBlöd");
  assert.equal(f("xxLinaxx"), "xx[Name]xx");
  for (const mark of ["​", "⁠", "­"]) {
    assert.equal(f(`Lina${mark}K war es`), "[Name] war es", `U+${mark.codePointAt(0)!.toString(16)}`);
    assert.doesNotMatch(f(`Lina${mark}Kuchen`), /Lina/);
    assert.equal(f(`Lina ${mark}K. war es`), "[Name] war es");
  }
  // normale Wörter und Bezeichner bleiben
  for (const text of ["Linearkombination", "Annahme", "maxTotal", "canCombine", "LinienDiagramm", "Bensheim"]) assert.equal(f(text), text, text);
});

test("Namensfilter: Nummern lassen sich nicht über Rechenzeichen, Einheiten oder Gruppen verstecken", () => {
  const f = filter();
  for (const text of ["Handy-4915112345678", "Handy/4915112345678", "WhatsApp-4915112345678", "Nummer=4915112345678", "15123456789 m", "1511 2345678 g", "(4915112345678)-Lina", "4915112345678-x"]) {
    assert.match(f(text), /\[Nummer\]/, text);
  }
  // echte Rechnungen bleiben
  for (const text of ["12 + 4915112345678", "3·4915112345678", "25000000 : 5", "1500000 Euro", "123456789 m", "2·1500000", "5 · 12345678 = 61728390"]) assert.equal(f(text), text, text);
});

test("Namensfilter: kleingeschriebene und zweibuchstabige Nachnamen direkt nach einem erkannten Vornamen", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE users (name TEXT, account TEXT)");
  for (const name of ["Anna Fuchs", "Kim Li", "Tim Klein", "Müller, Jonas"]) db.prepare("INSERT INTO users VALUES (?, NULL)").run(name);
  const f = makeNameFilter(db as never);
  assert.equal(f("anna fuchs war es"), "[Name] [Name] war es");
  assert.equal(f("Kim li war es"), "[Name] [Name] war es");
  assert.equal(f("tim klein war es"), "[Name] [Name] war es");
  assert.equal(f("jonas mueller war es"), "[Name] [Name] war es");
  // allein stehend oder nicht direkt hinter einem Vornamen: bleibt Text
  assert.equal(f("der fuchs ist klein"), "der fuchs ist klein");
  assert.equal(f("Anna ist klein"), "[Name] ist klein");
  assert.equal(f("Das Li im Wort"), "Das Li im Wort");
});

test("Namensfilter: Look-alikes (Kleinkapitälchen, Armenisch)", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE users (name TEXT, account TEXT)");
  for (const name of ["Lina Müller", "Hugo Boss", "Ron Sun"]) db.prepare("INSERT INTO users VALUES (?, NULL)").run(name);
  const f = makeNameFilter(db as never);
  assert.equal(f("ʟɪɴᴀ ist doof"), "[Name] ist doof");
  assert.equal(f("ʜᴜɢᴏ ist doof"), "[Name] ist doof");
  assert.equal(f("հuցo ist doof"), "[Name] ist doof");
  assert.equal(f("Rօո ist doof"), "[Name] ist doof");
});
