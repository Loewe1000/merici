// Selbsttest der Tipp-Regel (tippRegel.ts): npm run test:content
import { TIPP_LEER, tippItem, tippTarget, type TippEffect, type TippOps, type TippState } from "./tippRegel";

let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) { failed++; console.error(`FEHLER ${name}\n  ist:   ${JSON.stringify(got)}\n  soll:  ${JSON.stringify(want)}`); }
};

// Modell: Lücken 0 und 1 (Auswahl), 2 (Mehrfach); Wörter a, b passen überall, z nur in Lücke 2, fremd nirgends
const ops: TippOps<string> = { fits: (t, w) => w !== "fremd" && (w !== "z" || t === 2), multi: (t) => t === 2 };
type S = TippState<string>;

/** kleine Welt: spielt Tipps durch und führt die Wirkungen aus */
function welt() {
  let state: S = { ...TIPP_LEER };
  const gaps: (string[])[] = [[], [], []];
  const log: TippEffect<string>[] = [];
  const run = (r: { state: S; effect: TippEffect<string> }) => {
    state = r.state;
    log.push(r.effect);
    const e = r.effect;
    if (e.kind === "place") {
      if (e.target === 2) gaps[2] = gaps[2].includes(e.item) ? gaps[2].filter((w) => w !== e.item) : [...gaps[2], e.item];
      else gaps[e.target] = [e.item];
    } else if (e.kind === "clear") gaps[e.target] = [];
  };
  return {
    get state() { return state; }, gaps, log,
    wort: (w: string) => run(tippItem(state, w, ops)),
    luecke: (t: number) => run(tippTarget(state, t, gaps[t].length > 0, ops)),
  };
}

// 1. Wort-Tipp wählt nur aus, keine Selbstablage
{
  const w = welt();
  w.wort("a");
  eq("wort wählt", w.state, { held: "a", open: null });
  eq("wort legt nichts ab", w.gaps, [[], [], []]);
  w.wort("a");
  eq("zweiter Tipp hebt Wahl auf", w.state, { held: null, open: null });
}
// 2. gewähltes Wort, Tipp auf leere Lücke: legt ab, Wahl und Markierung weg
{
  const w = welt();
  w.wort("a"); w.luecke(1);
  eq("ablegen", w.gaps, [[], ["a"], []]);
  eq("ablegen: Zustand leer", w.state, { held: null, open: null });
}
// 3. Lücke markiert, dann Wort: legt genau dort ab
{
  const w = welt();
  w.luecke(1);
  eq("markiert", w.state, { held: null, open: 1 });
  w.wort("b");
  eq("Wort geht in markierte Lücke", w.gaps, [[], ["b"], []]);
  eq("danach nichts markiert", w.state, { held: null, open: null });
  w.wort("a");
  eq("nächster Wort-Tipp legt NICHT von selbst ab", w.gaps, [[], ["b"], []]);
}
// 4. Markierung durch zweiten Tipp wieder weg; Umschalten auf andere Lücke
{
  const w = welt();
  w.luecke(0); w.luecke(0);
  eq("Markierung weg", w.state, { held: null, open: null });
  w.luecke(0); w.luecke(1);
  eq("Markierung wandert", w.state, { held: null, open: 1 });
}
// 5. Ersetzen: volle Lücke + gewähltes Wort
{
  const w = welt();
  w.wort("a"); w.luecke(0);
  w.wort("b"); w.luecke(0);
  eq("ersetzt", w.gaps[0], ["b"]);
  eq("Ersetzen ist replace", w.log[w.log.length - 1], { kind: "place", target: 0, item: "b", replace: true });
}
// 6. Leeren: volle Lücke ohne Wahl; die geleerte Lücke bleibt markiert, der nächste Wort-Tipp legt dort ab
{
  const w = welt();
  w.wort("a"); w.luecke(0);
  w.luecke(0);
  eq("geleert", w.gaps[0], []);
  eq("geleerte Lücke bleibt markiert", w.state, { held: null, open: 0 });
  w.wort("b");
  eq("Wort-Tipp legt dort ab", { g: w.gaps[0], s: w.state }, { g: ["b"], s: { held: null, open: null } });
  w.luecke(0);
  eq("noch einmal leeren markiert wieder", w.state, { held: null, open: 0 });
  w.luecke(0);
  eq("Tipp auf die markierte leere Lücke nimmt die Markierung weg", w.state, { held: null, open: null });
}
// 7. Wort passt nicht in die getippte Lücke: nichts passiert, nichts wird geleert
{
  const w = welt();
  w.wort("a"); w.luecke(0);
  w.wort("z"); w.luecke(0);
  eq("volle Lücke bleibt", w.gaps[0], ["a"]);
  eq("Wahl und Markierung fallen weg", w.state, { held: null, open: null });
  eq("Rückmeldung", w.log[w.log.length - 1], { kind: "reject", target: 0, item: "z" });
}
// 8. Wort passt nicht in die markierte Lücke: Rückmeldung, nichts gewählt, Markierung weg (die Meldung widerspricht nie einer Auswahl)
{
  const w = welt();
  w.luecke(0); w.wort("z");
  eq("nicht abgelegt", w.gaps, [[], [], []]);
  eq("nichts gewählt, Markierung weg", w.state, { held: null, open: null });
  eq("Rückmeldung bei markierter Lücke", w.log[w.log.length - 1], { kind: "reject", target: 0, item: "z" });
  w.wort("z"); w.luecke(2);
  eq("passende Lücke nimmt es", w.gaps[2], ["z"]);
}
// 9. Mehrfach-Lücke: markiert bleibt sie für weitere Wörter, zweiter Tipp auf dasselbe Wort nimmt es wieder heraus, Tipp auf die markierte volle hebt nur die Markierung auf
{
  const w = welt();
  w.luecke(2); w.wort("a"); w.wort("b");
  eq("zwei Wörter", w.gaps[2], ["a", "b"]);
  eq("bleibt markiert", w.state, { held: null, open: 2 });
  w.wort("a");
  eq("Wort wieder heraus", w.gaps[2], ["b"]);
  w.luecke(2);
  eq("markierte volle Lücke wird nicht geleert", w.gaps[2], ["b"]);
  eq("nur die Markierung fällt weg", w.state, { held: null, open: null });
}
// 10. Mehrfach-Lücke ohne Markierung: gewähltes Wort legt dazu, markiert nicht; volle unmarkierte Lücke ohne Wahl markiert (zum Ergänzen)
{
  const w = welt();
  w.wort("a"); w.luecke(2); w.wort("b"); w.luecke(2);
  eq("beide drin", w.gaps[2], ["a", "b"]);
  eq("nichts markiert", w.state, { held: null, open: null });
  w.luecke(2);
  eq("markiert zum Ergänzen", { g: w.gaps[2], s: w.state }, { g: ["a", "b"], s: { held: null, open: 2 } });
}
// 10b. Wort steht in keiner Lücke (z. B. Gerät, das in den Optionen des Kästchens fehlt): jeder Tipp auf eine Lücke ist ein Reject, nichts ändert sich
{
  const w = welt();
  w.wort("a"); w.luecke(0);
  w.wort("fremd");
  eq("fremdes Wort wird gewählt", w.state, { held: "fremd", open: null });
  for (const t of [0, 1, 2]) {
    if (w.state.held === null) w.wort("fremd");
    w.luecke(t);
    eq("Reject auf Lücke " + t, w.log[w.log.length - 1], { kind: "reject", target: t, item: "fremd" });
  }
  eq("volle Lücke bleibt", w.gaps[0], ["a"]);
  eq("keine Lücke wurde gefüllt", [w.gaps[1], w.gaps[2]], [[], []]);
  eq("Wahl aufgehoben", w.state, { held: null, open: null });
}
// 11. Dauer-Probe: beliebige Tipp-Folgen. Ein Wort-Tipp ohne Markierung legt nie ab; ein Wort-Tipp ändert höchstens die markierte Lücke
{
  let seed = 7;
  const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let run = 0; run < 400; run++) {
    const w = welt();
    for (let step = 0; step < 30; step++) {
      const before = JSON.stringify(w.gaps), open = w.state.open;
      if (rnd(2) === 0) {
        w.wort(["a", "b", "z"][rnd(3)]);
        const placed = w.log[w.log.length - 1].kind === "place";
        if (open === null && (placed || JSON.stringify(w.gaps) !== before)) { failed++; console.error("FEHLER Selbstablage ohne Markierung"); }
      } else w.luecke(rnd(3));
    }
  }
}

if (failed) { console.error(`${failed} Fehler in tippRegel`); process.exit(1); }
console.log("tippRegel: alle Fälle ok");
