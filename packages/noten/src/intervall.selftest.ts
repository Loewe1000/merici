import assert from "node:assert/strict";
import {
  INTERVALLE,
  ZAHL_NAMEN,
  gebraeuchlich,
  gleicherName,
  halbtonStelle,
  halbtoeneVon,
  intervallVon,
  istTritonusPaar,
  nachbarOption,
  tonUeber,
  umkehrung,
  zahlVon,
} from "./intervall.ts";
import { STAEMME, grundname, midi, type Ton } from "./tonhoehe.ts";

const t = (stamm: Ton["stamm"], oktave: number, vz: Ton["vz"] = 0): Ton => ({ stamm, oktave, vz });
const name = (x: Ton) => grundname(x.stamm, x.vz) + x.oktave;

assert.equal(INTERVALLE.length, 13);
assert.deepEqual(ZAHL_NAMEN.length, 8);
assert.deepEqual(INTERVALLE.map((x) => x.halbtoene), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

// Zahl und Halbtöne
assert.equal(zahlVon(t("c", 4), t("g", 4)), 5);
assert.equal(zahlVon(t("g", 4), t("c", 4)), 5);
assert.equal(zahlVon(t("c", 4), t("c", 4)), 1);
assert.equal(zahlVon(t("c", 4), t("c", 5)), 8);
assert.equal(halbtoeneVon(t("c", 4), t("g", 4)), 7);
assert.equal(intervallVon(t("c", 4), t("e", 4))?.name, "große Terz");
assert.equal(intervallVon(t("c", 4), t("e", 4, -1))?.name, "kleine Terz");
assert.equal(intervallVon(t("e", 4), t("f", 4))?.name, "kleine Sekunde");
assert.equal(intervallVon(t("c", 4), t("c", 5))?.name, "reine Oktave");
assert.equal(intervallVon(t("c", 4), t("c", 4))?.name, "reine Prime");
assert.equal(intervallVon(t("c", 4), t("c", 4, 1)), null);
assert.equal(intervallVon(t("c", 4), t("d", 4, 1)), null, "übermäßige Sekunde");
assert.equal(intervallVon(t("c", 4), t("f", 4, -1)), null, "verminderte Quarte");

// Tritonus
assert.equal(zahlVon(t("f", 4), t("h", 4)), 4);
assert.equal(intervallVon(t("f", 4), t("h", 4))?.name, "Tritonus");
assert.ok(istTritonusPaar(t("f", 4), t("h", 4)));
assert.ok(istTritonusPaar(t("h", 3), t("f", 4)));
assert.ok(istTritonusPaar(t("h", 4), t("f", 5)));
assert.ok(istTritonusPaar(t("f", 5), t("h", 4)));
assert.ok(istTritonusPaar(t("c", 4), t("g", 4, -1)), "als Quinte geschrieben");
assert.ok(!istTritonusPaar(t("c", 4), t("g", 4)));
assert.equal(intervallVon(t("c", 4), t("g", 4, -1))?.name, "Tritonus");

// Tabelle gegen alle Töne: Rundreise tonUeber / intervallVon
for (const e of INTERVALLE) {
  for (const stamm of STAEMME) {
    for (const vz of [-1, 0, 1] as const) {
      const a = t(stamm, 4, vz);
      for (const r of [1, -1] as const) {
        const b = tonUeber(a, e.art === "tritonus" ? 4 : e.zahl, e.halbtoene, r);
        if (!b) continue;
        assert.equal(Math.abs(midi(b) - midi(a)), e.halbtoene, `${name(a)} ${e.name}`);
        assert.equal(intervallVon(a, b)?.name, e.name, `${name(a)} ${e.name} ${r}`);
      }
    }
  }
}
// ganze Tabelle gegen die Halbtöne: jede Kombination Stamm/Stamm
for (const a of STAEMME) for (const b of STAEMME) {
  const x = t(a, 4);
  const y = t(b, 5);
  const e = intervallVon(x, y);
  if (e) assert.equal(e.halbtoene, halbtoeneVon(x, y));
}
// feste Fälle
assert.equal(name(tonUeber(t("f", 4), 4, 5)!), "b4");
assert.equal(name(tonUeber(t("h", 3), 5, 7)!), "fis4");
assert.equal(name(tonUeber(t("f", 4), 4, 6)!), "h4");
assert.equal(name(tonUeber(t("c", 4), 3, 4, -1)!), "as3");
assert.equal(tonUeber(t("e", 4), 3, 5), null, "Doppelvorzeichen");

// Umkehrung
for (const e of INTERVALLE) {
  const u = umkehrung(e);
  assert.equal(umkehrung(u), e, `${e.name} selbstinvers`);
  assert.equal(u.halbtoene, 12 - e.halbtoene);
  if (e.art === "tritonus") assert.equal(u, e);
  else assert.equal(u.zahl, 9 - e.zahl);
  if (e.art === "gross") assert.equal(u.art, "klein");
  if (e.art === "klein") assert.equal(u.art, "gross");
  if (e.art === "rein") assert.equal(u.art, "rein");
}

// nachbarOption
for (const e of INTERVALLE) {
  for (const delta of [1, -1] as const) {
    const n = nachbarOption(e, delta);
    if (n) {
      assert.notEqual(n.art, "tritonus");
      assert.equal(n.zahl, e.zahl + delta);
    }
  }
}
assert.equal(nachbarOption(INTERVALLE[6], 1), null);
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "große Terz")!, 1)?.name, "reine Quarte");
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "große Terz")!, -1)?.name, "große Sekunde");
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "reine Quarte")!, -1)?.name, "große Terz");
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "kleine Sexte")!, 1)?.name, "kleine Septime");
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "reine Quinte")!, 1)?.name, "kleine Sexte", "nächste Halbtonzahl");
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "reine Quinte")!, -1)?.name, "reine Quarte");
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "große Sekunde")!, -1)?.name, "reine Prime");
assert.equal(nachbarOption(INTERVALLE.find((x) => x.name === "große Septime")!, 1)?.name, "reine Oktave");
assert.equal(nachbarOption(INTERVALLE[12], 1), null);

assert.ok(gleicherName(INTERVALLE[3], INTERVALLE[3]));
assert.ok(!gleicherName(INTERVALLE[3], INTERVALLE[4]));

// Hilfen
assert.equal(halbtonStelle(t("e", 4), t("f", 4)), 1);
assert.equal(halbtonStelle(t("h", 4), t("c", 5)), 1);
assert.equal(halbtonStelle(t("c", 4), t("d", 4)), 2);
assert.equal(halbtonStelle(t("f", 4), t("e", 4)), 1);
assert.equal(halbtonStelle(t("c", 4), t("e", 4)), null);
for (const n of ["ces", "his", "eis", "fes"]) assert.equal(gebraeuchlich(n), false);

console.log("intervall: alles richtig");
