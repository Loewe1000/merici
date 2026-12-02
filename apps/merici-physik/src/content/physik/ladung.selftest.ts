// Selbsttest des Formats „ladung“ (ladung.ts, blocks/phy7-ladung.ts): Musterlösung richtig, typische falsche Eingaben mit eigener Rückmeldung und
// Kennung, Elektronenübertrag (Gesamtladung bleibt gleich), Eindeutigkeit der Beobachtungsrätsel, Texte ohne Gedankenstriche.
import { checkGap, solutionInput } from "../check";
import { koerper, ladungGap, ladungRaetselBeispiel, ladungReibenBeispiel, ladungWirkungBeispiel } from "../blocks/phy7-ladung";
import { eNach, ladungAufbauFehler, ladungLeer, ladungLoesungen, ladungText, wirkungWahr, zeichenAnzahl } from "./ladung";
import type { Content, GapInput, LadungGap } from "../types";

type Fail = (where: string, message: string) => void;
type LInput = Extract<GapInput, { kind: "ladung" }>;
const lcg = (seed: number) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
const gapVon = (c: Content): LadungGap => (c as Extract<Content, { t: "ladung" }>).draw!;
const dash = /[—–]|\s–\s/;

export function runLadungSelftest(fail: Fail) {
  const code = (g: LadungGap, input: LInput) => { const v = checkGap(g, input); return v.status === "error" || v.status === "remark" ? v.code : v.status; };
  const mit = (leer: LInput, teil: Partial<LInput>): LInput => ({ ...leer, ...teil });

  for (let seed = 1; seed <= 30; seed++) {
    const rng = lcg(seed);
    const wo = `ladung Wurf ${seed}`;
    const inhalte: Content[] = [
      ladungReibenBeispiel(rng, { ziel: true }), ladungReibenBeispiel(rng, { richtungWaehlen: true, ziel: true }), ladungReibenBeispiel(rng),
      ladungWirkungBeispiel(rng), ladungWirkungBeispiel(rng, { mitNeutral: true }), ladungRaetselBeispiel(rng),
    ];
    for (const c of inhalte) {
      const g = gapVon(c);
      const aufbau = ladungAufbauFehler(g);
      if (aufbau) fail(wo, `Aufbau (${g.modus}): ${aufbau}`);
      const leer = ladungLeer(g), sol = solutionInput(g) as LInput;
      if (checkGap(g, leer).status !== "empty") fail(wo, `leere Eingabe nicht leer (${g.modus})`);
      if (checkGap(g, sol).status !== "ok") fail(wo, `Musterlösung nicht richtig (${g.modus})`);
      if (dash.test(ladungText({ draw: g }, (a) => `[[${a}]]`))) fail(wo, "Gedankenstrich im Aufgabentext");
      if (g.modus === "reiben") {
        const ende = eNach(g, sol.striche), anfang = eNach(g, 0);
        if (ende.reduce((s, x) => s + x, 0) !== anfang.reduce((s, x) => s + x, 0)) fail(wo, "Gesamtladung ändert sich beim Reiben");
        // zu wenig, zu viel, falsche Richtung
        if (g.ziel) {
          if (sol.striche > 1 && code(g, mit(sol, { striche: sol.striche - 1 })) !== "ladung.zu-wenig-gerieben") fail(wo, "zu wenig gerieben nicht erkannt");
          if (sol.striche < (g.max ?? 8) && code(g, mit(sol, { striche: sol.striche + 1 })) !== "ladung.zu-viel-gerieben") fail(wo, "zu weit gerieben nicht erkannt");
        }
        if (g.richtungWaehlen && code(g, mit(sol, { richtung: sol.richtung === 1 ? 2 : 1 })) !== "ladung.richtung-vertauscht") fail(wo, "Elektronenrichtung vertauscht nicht erkannt");
        if (g.richtungWaehlen && code(g, mit(leer, { striche: 2 })) !== "ladung.unfertig") fail(wo, "Reiben ohne Vermutung nicht bemerkt");
      }
      if (g.modus === "wirkung") {
        const [a, b] = g.koerper, w = wirkungWahr(a!.e, b!.e);
        const falsch = w === 1 ? 2 : 1;
        const erwartet = w === 2 ? "ladung.gleichnamig-abstossen" : a!.e === 0 || b!.e === 0 ? "ladung.neutral-angezogen" : "ladung.ungleichnamig-anziehen";
        if (code(g, mit(sol, { wirkung: [falsch] })) !== erwartet) fail(wo, `Wirkung verwechselt: erwartet ${erwartet}`);
        if (w !== 3 && code(g, mit(sol, { wirkung: [3] })) !== erwartet) fail(wo, `„keine Kraft“ gewählt: erwartet ${erwartet}`);
        if (g.koerper.length === 2 && code(g, mit(sol, { wirkung: [0] })) !== "empty") fail(wo, "leer nicht leer");
      }
      if (g.modus === "zeichen" && ladungLoesungen(g) !== 1) fail(wo, "Rätsel nicht eindeutig");
    }
  }

  // Elektronenbild: negativ = Überschuss
  const bild: LadungGap = { gap: "ladung", modus: "zeichen", anzeige: "zeichen", koerper: [koerper("ballon", 3), koerper("wolltuch", -3), koerper("glasstab", 0)] };
  if (ladungAufbauFehler(bild)) fail("ladung Bild", ladungAufbauFehler(bild)!);
  const sol = solutionInput(bild) as LInput;
  if (sol.zeichen.join() !== "2,1,3") fail("ladung Bild", `Musterlösung ${sol.zeichen.join()}`);
  if (code(bild, mit(sol, { zeichen: [1, 1, 3] })) !== "ladung.positiv-dazu") fail("ladung Bild", "positiv = Elektronen dazu nicht erkannt");
  if (code(bild, mit(sol, { zeichen: [2, 2, 3] })) !== "ladung.negativ-fehlt") fail("ladung Bild", "negativ = Mangel nicht erkannt");
  if (code(bild, mit(sol, { zeichen: [2, 1, 1] })) !== "ladung.neutral-verwechselt") fail("ladung Bild", "neutral verwechselt nicht erkannt");
  if (code(bild, mit(sol, { zeichen: [2, 1, 0] })) !== "ladung.unfertig") fail("ladung Bild", "unfertig nicht erkannt");

  // Zeichenzahlen: neutral gleich viele, Überschuss mehr Minus, Mangel weniger Minus
  const k = koerper("ballon", 0);
  for (const e of [-3, 0, 4]) {
    const z = zeichenAnzahl({ ...k, e }, e);
    if (z.minus - z.plus !== e) fail("ladung Zeichen", `e = ${e}: Minus − Plus = ${z.minus - z.plus}`);
  }

  // Beobachtungen: ungeladen ist, wer vom positiven und vom negativen Körper angezogen wird
  const r: LadungGap = { gap: "ladung", modus: "zeichen", anzeige: "keine", koerper: [koerper("kugel", 2, { name: "A", fest: true }), koerper("kugel", -2, { name: "B", fest: true }), koerper("kugel", 0, { name: "C" })], beobachtungen: [{ a: 0, b: 2, wirkung: "anziehen" }, { a: 1, b: 2, wirkung: "anziehen" }] };
  if (ladungAufbauFehler(r)) fail("ladung Rätsel", ladungAufbauFehler(r)!);
  const rs = solutionInput(r) as LInput;
  if (rs.zeichen.join() !== "0,0,3") fail("ladung Rätsel", `Musterlösung ${rs.zeichen.join()}`);
  if (checkGap(r, rs).status !== "ok") fail("ladung Rätsel", "Musterlösung nicht richtig");
  if (code(r, mit(rs, { zeichen: [0, 0, 1] })) !== "ladung.ungleichnamig-anziehen") fail("ladung Rätsel", "C positiv nicht erkannt");
  if (code(r, mit(rs, { zeichen: [0, 0, 2] })) !== "ladung.ungleichnamig-anziehen") fail("ladung Rätsel", "C negativ nicht erkannt");
  const abst: LadungGap = { ...r, beobachtungen: [{ a: 0, b: 1, wirkung: "abstossen" }], koerper: [koerper("kugel", 2, { name: "A", fest: true }), koerper("kugel", 1, { name: "B" })] };
  if (ladungAufbauFehler(abst)) fail("ladung Rätsel", ladungAufbauFehler(abst)!);
  if (code(abst, mit(ladungLeer(abst), { zeichen: [0, 3] })) !== "ladung.neutral-angezogen") fail("ladung Rätsel", "Abstoßung eines ungeladenen Körpers nicht erkannt");
  if (code(abst, mit(ladungLeer(abst), { zeichen: [0, 1] })) !== "ladung.gleichnamig-abstossen") fail("ladung Rätsel", "Abstoßung bei verschiedener Ladung nicht erkannt");

  // Wirkung zweier ungeladener Körper
  const beide = gapVon(ladungGap({ modus: "wirkung", koerper: [koerper("papier", 0), koerper("kugel", 0)] }));
  const bs = solutionInput(beide) as LInput;
  if (bs.wirkung.join() !== "3") fail("ladung Wirkung", "zwei ungeladene Körper: Lösung nicht „keine Kraft“");
  if (code(beide, mit(bs, { wirkung: [1] })) !== "ladung.beide-neutral") fail("ladung Wirkung", "beide ungeladen nicht erkannt");
}
