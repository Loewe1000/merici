// Allgemeine Regeltests für jedes Domino-Spiel. Aufruf aus regeln.test.mjs: pruefe({ thema, KAPITEL, kuerzel, soll, … }). Nur für Tests.
import assert from "node:assert/strict";
import { test } from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { gesprochen, stuecke, zahlwert } from "./formel.js";
import { dreiVersuche, partie, quote } from "./kinder.js";
import { haelftenVon, termeVon } from "./leveldaten.js";
import * as R from "./regeln.js";
import { irrtum, kette, setzeThema, wert } from "./thema.js";
import * as W from "./worte.js";

/** Lage der nr-ten Partie im selben Level, ab der zweiten mit anderen Zahlen */
export const naechste = (l) => (nr) => (nr ? R.andereZahlen(l.lage, l.saetze, nr) : l.lage);
const nah = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
/** Anteil der Hälften im Level, bei denen die Fehlvorstellung einen falschen Wert liefert. Trifft sie wenige, rechnet das Kind dort fast richtig */
export function anteil(l, name) {
  const h = l.lage ? haelftenVon(l.lage) : Object.values(l.formen).flat();
  return h.filter((t) => irrtum(t, name) !== wert(t)).length / h.length;
}
/** Text aus dem Spiel: vollständig, ohne Gedankenstriche */
function heil(html, wo) {
  const t = html.replace(/<[^>]*>/g, "");
  assert.ok(t.length > 3 && !/undefined|null|NaN|\[object|[—–]/.test(html), `${wo}: ${t}`);
}

/**
 * kuerzel: Anfang der Level-ids, zum Beispiel „domino“
 * soll: Mindestquoten von „rechnet“ (legt richtig an, ohne Plan) für die festen Level der Reihe nach
 * naiv: höchste Quote in festen Leveln für Kinder ohne Mathematik (rät, sucht gleiche Zeichen, jede Fehlvorstellung
 *   des Themas, die im Level mindestens ein Viertel der Hälften trifft)
 * sprung: So weit darf die Quote von einem Level zum nächsten höchstens fallen
 * fallen: je festem Level die Fehlvorstellungen, auf die es zielt, zum Beispiel ["komma", "komma stelle", …]. Sie müssen dort
 *   ungleiche Hälften für gleich halten oder ein Viertel der Hälften falsch machen
 *   und auch in den Partien 2 bis 7 mit anderen Zahlen meistens verlieren
 * zufall: { rechnet: Mindestquote, naiv: Höchstquote }, saaten: Zahl der geprüften Zufallslagen
 */
export function pruefe({ thema, KAPITEL, kuerzel, soll, fallen, naiv = 0.25, sprung = 0.15, zufall: z = {}, saaten = 60 }) {
  setzeThema(thema);
  const alle = KAPITEL.flatMap((k) => k.level),
    fest = alle.filter((l) => !l.zufall),
    zufall = alle.at(-1),
    namen = Object.keys(thema.irrtuemer),
    ohneMathe = (l) => ["raet", "gleich", ...namen.filter((n) => anteil(l, n) >= 0.25).map((n) => "irrt:" + n)],
    zufallsLagen = Array.from({ length: saaten }, (_, i) => ({ ...R.zufallsLage(zufall, zufall.formen, i + 1), saat: i + 1 }));

  test("Terme: Werte und Umformungen stimmen, kein Glied einer Kette doppelt", () => {
    for (const l of alle) {
      const terme = termeVon(l);
      for (const t of terme) {
        const w = wert(t);
        assert.equal(wert(w), w, `wert(${w}) ist nicht fertig`);
        assert.ok(nah(zahlwert(t), zahlwert(w)), `${l.id}: ${t} ist nicht ${w}`);
        assert.ok(gesprochen(t).length > 0);
        for (const kurz of [false, true]) {
          const k = kette(t, kurz);
          assert.equal(k[0], t);
          assert.equal(k.at(-1), w);
          assert.equal(new Set(k).size, k.length, k.join(" = "));
          for (const g of k) assert.ok(nah(zahlwert(g), zahlwert(t)), `${l.id}: ${k.join(" = ")}`);
        }
        for (const n of Object.keys(thema.irrtuemer)) assert.equal(typeof irrtum(t, n), "string", `${n}(${t})`);
      }
      // Der Tipp zeigt richtige Schritte und nie das Ergebnis, wenn er zum Weiterrechnen auffordert
      for (const t of terme) {
        const { teile, offen } = W.anfang(t);
        for (const g of teile) assert.ok(nah(zahlwert(g), zahlwert(t)), `${l.id}: Tipp ${teile.join(" = ")}`);
        if (offen) assert.ok(!teile.includes(wert(t)), `${l.id}: Tipp ${teile.join(" = ")}`);
      }
      // gleicher Text genau bei gleichem Wert
      for (const a of terme) for (const b of terme) {
        assert.equal(wert(a) === wert(b), nah(zahlwert(a), zahlwert(b)), `${l.id}: ${a} und ${b}`);
        if (wert(a) !== wert(b)) continue;
        for (const kurz of [false, true]) {
          const k = W.verbinde(a, b, kurz);
          assert.equal(k[0], a);
          assert.equal(k.at(-1), b);
          assert.equal(new Set(k).size, k.length, k.join(" = "));
        }
      }
      for (const { formen } of [...(l.saetze ?? []), ...(l.formen ? [{ formen: l.formen }] : [])])
        for (const [v, f] of Object.entries(formen)) {
          assert.equal(wert(v), v, `${l.id}: ${v} ist nicht fertig, sondern ${wert(v)}`);
          assert.ok(f.length > 1 && new Set(f).size === f.length, `${l.id}: zu wenig verschiedene Schreibweisen für ${v}`);
          for (const t of f) assert.equal(wert(t), v, `${l.id}: ${t}`);
        }
    }
  });

  test("Andere Zahlen: dieselben Steine passen aneinander, die Werte sind neu", () => {
    for (const l of fest) {
      assert.ok(l.saetze?.length, `${l.id}: saetze fehlen`);
      const a = haelftenVon(l.lage).map(wert);
      for (const { formen } of l.saetze) assert.ok(Object.keys(formen).length >= new Set(a).size, `${l.id}: zu wenig Werte in saetze`);
      for (let nr = 1; nr < 8; nr++) {
        const b = haelftenVon(naechste(l)(nr)).map(wert);
        a.forEach((x, i) => a.forEach((y, j) => assert.equal(x === y, b[i] === b[j], `${l.id} ${nr}`)));
        if (nr === 1) assert.ok(new Set([...a, ...b]).size > new Set(a).size + 1, `${l.id}: zu wenig neue Werte`);
      }
    }
  });

  test("Feste Level: zu gewinnen, am Anfang eine Wahl, der Maulwurf antwortet immer gleich", () => {
    for (const l of fest) {
      const p = R.neuePartie(l.lage);
      assert.ok(l.lage.rest.length <= 4, `${l.id}: Auf die Karre passen vier Steine`);
      assert.ok(R.baueLoeser(p.steine).lage(p) > 0, `${l.id} ist nicht zu gewinnen`);
      assert.ok(R.zuege(p).length >= 2, `${l.id}: keine Wahl am Anfang`);
      assert.ok(partie(l, l.lage, "plant", 1).sieg, l.id);
      assert.deepEqual(partie(l, l.lage, "plant", 1).p.verlauf, partie(l, l.lage, "plant", 2).p.verlauf);
    }
    const { level } = thema.einfuehrung,
      p = R.neuePartie(fest[0].lage);
    assert.equal(level, fest[0].id);
    assert.ok(R.zuege(p).some((q) => q.seite === "rechts"), "Einführung: Rechts passt am Anfang nichts");
    assert.ok(R.ende(p, "rechts") !== wert(R.ende(p, "rechts")), "Einführung: Rechts gibt es nichts umzuformen");
    heil(thema.einfuehrung.grund(), "Einführung");
  });

  test("Rechnen reicht oft, ohne Mathematik geht es nicht, kein Sprung zwischen Leveln", () => {
    let vorher = 1;
    fest.forEach((l, i) => {
      const q = quote(l, l.lage, "rechnet", 300);
      assert.ok(q >= soll[i], `${l.id}: rechnet gewinnt nur ${q}`);
      assert.ok(q >= vorher - sprung, `Sprung vor ${l.id}: ${vorher} → ${q}`);
      vorher = q;
      for (const k of ohneMathe(l)) {
        const o = quote(l, l.lage, k, 100);
        assert.ok(o <= naiv, `${l.id}: ${k} gewinnt ${o}`);
      }
    });
  });

  test("Fehlvorstellungen: Jede kommt vor, in der Hälfte der festen Level trifft eine mindestens ein Viertel der Hälften", () => {
    for (const n of namen) assert.ok(alle.some((l) => anteil(l, n) > 0), `${n} ändert keinen einzigen Term`);
    const gemessen = fest.filter((l) => ohneMathe(l).length > 2).map((l) => l.id);
    assert.ok(gemessen.length * 2 >= fest.length, `gemessen nur in: ${gemessen.join(", ") || "keinem"}`);
  });

  if (fallen)
    test("Jedes Level stellt seine Falle, auch mit anderen Zahlen", () => {
      assert.equal(fallen.length, fest.length);
      fest.forEach((l, i) => {
        const t = [...new Set(haelftenVon(l.lage))];
        for (const name of fallen[i].split(" ")) {
          const verwechselt = t.some((a) => t.some((b) => wert(a) !== wert(b) && irrtum(a, name) === irrtum(b, name)));
          assert.ok(verwechselt || anteil(l, name) >= 0.25, `${l.id}: ${name} trifft nichts`);
          const q = [1, 2, 3, 4, 5, 6].map((nr) => quote(l, naechste(l)(nr), "irrt:" + name, 100));
          assert.ok(Math.max(...q) <= 0.35 && q.reduce((a, b) => a + b) / 6 <= 0.2, `${l.id}, ${name}: ${q.join(" ")}`);
        }
      });
    });

  test("Gleichheiten merken statt rechnen hilft nicht, auch nicht über drei Partien", () => {
    for (const l of fest)
      for (const umfang of [6, 99]) {
        const [erste, dritte] = dreiVersuche(l, naechste(l), "merkt", 100, umfang);
        assert.ok(erste <= 0.05 && dritte <= 0.25, `${l.id} ${umfang}: ${erste} ${dritte}`);
      }
  });

  if (alle.some((l) => l.verdeckt))
    test("Verdeckte Steine: Aus dem Passen schließen lohnt sich, und zwar früh", () => {
      for (const l of alle.filter((x) => x.verdeckt)) {
        const la = (i) => l.lage ?? zufallsLagen[i % 40],
          s = quote(l, la, "schliesst", 160),
          o = quote(l, la, "ordnet", 160);
        assert.ok(s >= o + 0.15, `${l.id}: schließt ${s}, ordnet ${o}`);
        let frueh = 0;
        for (let i = 0; i < 80; i++) {
          const { verlauf } = partie(l, la(i), "schliesst", i + 1).p,
            k = verlauf.findIndex((v) => v.wer === "er" && v.art === "passen");
          frueh += k >= 0 && verlauf.slice(k).filter((v) => v.wer === "ich" && v.art === "legen").length >= 2;
        }
        assert.ok(frueh >= 64, `${l.id}: nur in ${frueh} von 80 Partien früh genug`);
      }
    });

  test(`Zufallslevel: ${saaten} Saaten zu gewinnen, Rechnen reicht etwa zur Hälfte`, () => {
    for (const [i, l] of zufallsLagen.entries()) {
      const p = R.neuePartie(l);
      assert.ok(R.baueLoeser(p.steine).lage(p) > 0, `Saat ${i + 1}`);
      assert.equal(l.ich.length, zufall.steine);
    }
    const lage = (i) => zufallsLagen[i % saaten],
      q = quote(zufall, lage, "rechnet", 300);
    assert.ok(q >= (z.rechnet ?? 0.5), `rechnet: ${q}`);
    for (const k of ohneMathe(zufall)) {
      const o = quote(zufall, lage, k, 120);
      assert.ok(o <= (z.naiv ?? 0.15), `${k}: ${o}`);
    }
  });

  test("Rückblick nennt die Stelle, nach der nichts mehr zu gewinnen war, und ist als Satz vollständig", () => {
    for (const l of fest) for (const kind of ["uebersieht", "schaetzt", "raet"]) for (let s = 1; s < 25; s++) {
      const { p, sieg } = partie(l, l.lage, kind, s);
      heil(sieg ? W.siegText(p) : W.verlustText(p), l.id);
      if (sieg) continue;
      const e = R.rueckblick(p),
        loeser = R.baueLoeser(p.steine);
      assert.ok(e, l.id);
      heil(W.rueckblickText(e, p.steine), `${l.id} ${kind} ${s}`);
      assert.ok(loeser.lage(e.vor) > 0);
      for (let k = e.k; k < p.verlauf.length; k++) assert.ok(loeser.lage(R.lagen(p, k).nach) <= 0, `${l.id} ${kind} ${s}`);
      if (!e.besser) continue;
      const q = R.kopie(e.vor);
      assert.ok(R.lege(q, e.besser.i, e.besser.seite).ok);
      assert.ok(loeser.lage(q) > 0);
    }
  });

  test("Tipps und Meldungen: Der genannte Grund stimmt, jeder Satz ist vollständig", () => {
    for (const l of alle) for (let s = 1; s < 20; s++) {
      const w = wuerfel(s),
        p = R.neuePartie(l.lage ?? zufallsLagen[s % saaten]);
      while (!p.fertig) {
        const enden = R.SEITEN.map((x) => R.ende(p, x));
        if (p.dran === "ich") {
          const e = R.rat(p, !l.verdeckt);
          heil(W.tippLage(...enden, l.kurz), l.id);
          heil(W.tippZug(e, e.zug && p.steine[e.zug.i]), l.id);
          if (e.zug) {
            const q = R.kopie(p);
            R.lege(q, e.zug.i, e.zug.seite);
            if (e.grund === "nichts") assert.equal(R.zuege(q, "er").length, 0);
            if (e.grund === "wenig") assert.ok(e.er * 2 <= p.hand.er.length);
            if (e.grund === "fehlt") assert.ok(!p.hand.er.some((i) => p.steine[i].some((t) => wert(t) === wert(e.neu))));
          }
          for (const i of p.hand.ich) heil(W.daneben("links", enden[0], p.steine[i], true, l.kurz), l.id);
          const q = w.wahl(R.zuege(p));
          if (q) R.lege(p, q.i, q.seite);
          else R.passe(p);
        } else {
          const q = R.maulwurfZug(p, l.maulwurf, l.saat);
          if (q) {
            const an = R.ende(p, q.seite),
              e = R.lege(p, q.i, q.seite);
            heil(W.erLegt(q.seite, an, p.steine[q.i][e.haelfte], l.kurz), l.id);
          } else {
            heil(W.erPasst(enden), l.id);
            R.passe(p);
          }
        }
      }
    }
  });

  test("Texte und ids: kurz, ohne Gedankenstriche und Sternchen, Rechnungen lesbar", () => {
    assert.deepEqual(alle.map((l) => l.id), [...fest.map((_, i) => `${kuerzel}-${i + 1}`), `${kuerzel}-zufall`]);
    assert.ok(zufall.zufall && zufall.formen && Object.keys(zufall.formen).length >= 6);
    if (zufall.gruppen) assert.deepEqual(new Set(zufall.gruppen.flat()), new Set(Object.keys(zufall.formen)), "Endlos: formen und gruppen");
    assert.equal(KAPITEL.length, 3);
    for (const l of alle) {
      assert.ok(l.name.length <= 16, l.name);
      if (l.karte) heil(W.karte(l.karte), l.id);
      for (const t of [l.text, l.tipp, ...(l.tippUnecht ? [l.tippUnecht] : []), ...(l.saetze ?? []).flatMap((s) => s.text ?? [])]) {
        assert.ok(t.length <= 112, `${l.id}: ${t.length} Zeichen`);
        assert.ok(!/[—–*]/.test(t), t);
        // Rechnungen im Satz stimmen
        for (const { formel } of stuecke(t)) if (formel?.includes(" = ")) {
          const [a, ...rest] = formel.split(" = ").map((x) => zahlwert(x));
          for (const b of rest) assert.ok(nah(a, b), `${l.id}: ${formel}`);
        }
      }
    }
    for (const n of new Set(Array.from({ length: alle.length }, (_, i) => i + 1))) {
      const bild = thema.bild?.(n) ?? [];
      assert.ok(bild.length <= 11 && bild.every((x) => x.length <= 23 && /^[.wz]*$/.test(x)), `Mosaik ${n} ist zu groß`);
    }
  });
}
