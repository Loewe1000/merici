// Selbsttest des Röntgengeräts: Physik gegen bekannte Werte und die Auswertungen mit ehrlichem Ablesefehler der Marke.
import { auswerten } from "../kern/messtabelle";
import { ROENTGEN } from "./def";
import { ANODEN, KRISTALLE, NAT, TH_MAX, braggWinkel, grenzwellenlaenge, normalisiere, rate, spektrum, aktuell } from "./physik";

type Fail = (where: string, message: string) => void;
const fast = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

export function runRoentgenSelftest(fail: Fail) {
  const w = "Röntgen";
  if (!fast(grenzwellenlaenge(35000), 35.424e-12)) fail(w, `Grenzwellenlänge bei 35 kV falsch (${grenzwellenlaenge(35000)})`);
  if (!fast(braggWinkel(ANODEN[0]!.kAlpha, KRISTALLE[0]!.d)!, 10.16, 2e-3)) fail(w, "Mo Kα an LiF falsch");
  if (!fast(braggWinkel(ANODEN[1]!.kAlpha, KRISTALLE[0]!.d)!, 22.5, 2e-3)) fail(w, "Cu Kα an LiF falsch");
  const a = aktuell(normalisiere({}));
  const grenzWinkel = braggWinkel(grenzwellenlaenge(35000), KRISTALLE[0]!.d)!;
  if (rate(a, grenzWinkel - 0.3) > 2) fail(w, "unterhalb der Grenze darf nur Untergrund sein");
  if (rate(a, grenzWinkel + 0.5) < 40) fail(w, "oberhalb der Grenze muss die Rate deutlich steigen");
  if (rate(a, braggWinkel(ANODEN[0]!.kAlpha, KRISTALLE[0]!.d)!) < 1000) fail(w, "Kα-Spitze zu schwach");
  // unter 20 kV keine Mo-Linien
  const b = { ...a, U: 19500 };
  if (rate(b, 10.16) > 300) fail(w, "unter 20 kV darf keine K-Linie erscheinen");
  if (spektrum(a, 0).length !== 0 || spektrum(a, TH_MAX).length !== 326) fail(w, "Spektrum: Zahl der Punkte");

  const reihe = (id: string, zustaende: Record<string, number>[], fehler: number) =>
    auswerten(ROENTGEN.auswertungen.find((x) => x.id === id)!, {
      zeilen: zustaende.map((o, i) => {
        const m = ROENTGEN.messen({ ...normalisiere({ ...o, sU: o.U ?? 35000, sA: o.anode ?? 0, sK: o.kristall ?? 0, sB: TH_MAX }) });
        const werte = m.ok ? { ...m.werte } : {};
        if (werte.th !== undefined) werte.th += (i % 2 ? 1 : -1) * fehler;
        return { werte };
      }),
    }).ergebnis;
  const pruefe = (name: string, e: ReturnType<typeof reihe>, soll: number, rel: number) => {
    if ("fehler" in e || !fast(e.wert, soll, rel)) fail(w, `${name}: ${"fehler" in e ? e.fehler : e.wert} statt ${soll}`);
  };
  const th = (lambda: number, k: number, n = 1) => Math.round(braggWinkel(lambda, KRISTALLE[k]!.d, n)! * 20) / 20;
  const mo = ANODEN[0]!;
  pruefe("λ aus drei Ordnungen", reihe("lambda", [1, 2, 3].map((n) => ({ protokoll: 1, kristall: 1, ordnung: n, marke: th(mo.kAlpha, 1, n) })), 0.1), mo.kAlpha, 0.015);
  pruefe("d von Kristall X", reihe("d", [[1, 0], [1, 1], [2, 0], [2, 1]].map(([n, l]) => ({ protokoll: 2, kristall: 2, ordnung: n!, linie: l!, marke: th(l ? mo.kBeta : mo.kAlpha, 2, n) })), 0.1), KRISTALLE[2]!.d, 0.015);
  const hReihe = reihe("h", [20000, 25000, 30000, 35000].map((U) => ({ protokoll: 3, U, marke: th(grenzwellenlaenge(U), 0) })), 0.15);
  pruefe("h aus der Grenze", hReihe, NAT.h, 0.03);
}
