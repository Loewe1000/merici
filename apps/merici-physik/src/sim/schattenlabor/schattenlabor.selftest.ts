// Selbsttest des Schattenlabors: Geometrie gegen Strahlensatz, jede Etappe lösbar und nicht schon erledigt, Ziele breit genug, Texte ohne Gedankenstriche.
import { FIGUR, FLEDERMAUS, HAUS, KETTE, KUGEL_R, LAMPE_MITTE, MAUER, SCHNEEMANN, fledermausPunkte, figurKoerper, figurPunkte, kettenLampen, kettenZahl, uebergang, kugelHoehe, kugelSchatten, kugelZiel, lampeHaus, lichtanteil, mondLicht, mondOrt, platzSuchen, schattenPunkt, trifftQuader, vergroesserung, vergroesserungSchirm, vorDemSchirm, winkelDiff } from "./physik";
import { KAPITEL, SCHATTEN_LEVEL, achsen, passt, startWerte } from "./level";

type Fail = (where: string, message: string) => void;

export function runSchattenlaborSelftest(fail: Fail) {
  const w = "Schattenlabor";
  const nah = (a: number, b: number, was: string) => { if (Math.abs(a - b) > 1e-9) fail(w, `${was}: ${a} statt ${b}`); };
  // Gegenstand in der Mitte zwischen Lampe und Schirm: Schatten doppelt so groß
  nah(schattenPunkt({ x: 1, y: 0, z: 2 }, { x: 0, y: 0, z: 4 }).x, 2, "Schatten in der Mitte");
  nah(vergroesserungSchirm(3, 9, 0), vergroesserung(3, 9), "Schirm in der Ebene 0");
  if (vergroesserungSchirm(5, 9, 4) >= vergroesserungSchirm(5, 9, 0)) fail(w, "Weiter entfernter Schirm muss den größeren Schatten haben");
  const p = schattenPunkt(vorDemSchirm(1.3, 3.1, 5.2, LAMPE_MITTE), LAMPE_MITTE);
  nah(p.x, 1.3, "Umkehrung x"); nah(p.y, 3.1, "Umkehrung y");
  if (!trifftQuader({ x: 0, y: 1, z: 8 }, { x: 0, y: 1, z: 0 }, HAUS)) fail(w, "Strahl durch das Haus nicht erkannt");
  if (trifftQuader({ x: 0, y: 1, z: 8 }, { x: 5, y: 1, z: 0 }, HAUS)) fail(w, "Strahl am Haus vorbei falsch erkannt");
  // Lampe links: Schatten rechts, und umgekehrt
  if (lichtanteil(fledermausPunkte, lampeHaus(-3.2), HAUS) !== 0 || lichtanteil(fledermausPunkte, lampeHaus(3.2), HAUS) !== 1 || FLEDERMAUS.x <= 0) fail(w, "Der Schatten liegt nicht gegenüber der Lampe");
  for (const k of ["bauch", "kopf"] as const) {
    nah(kugelSchatten(kugelZiel(k)), SCHNEEMANN[k].r, `Schatten ${k}`);
    nah(schattenPunkt({ x: 0, y: kugelHoehe(k), z: kugelZiel(k) }, LAMPE_MITTE).y, SCHNEEMANN[k].y, `Höhe ${k}`);
  }
  if (kugelHoehe("kopf") - kugelHoehe("bauch") < 2 * KUGEL_R) fail(w, "Die beiden Kugeln stoßen aneinander");
  nah(winkelDiff(350), -10, "Winkel");
  nah(mondLicht(0), 0, "Neumond"); nah(mondLicht(90), 0.5, "Halbmond"); nah(mondLicht(180), 1, "Vollmond");
  if (mondOrt(0, 1).x >= 0 || mondOrt(180, 1).x <= 0) fail(w, "Bei Neumond steht der Mond auf der Sonnenseite, bei Vollmond gegenüber");
  const frei = platzSuchen(0.1, 3.5, MAUER, []);
  if (frei.x > MAUER.x0 && frei.x < MAUER.x1 && frei.z > MAUER.z0 && frei.z < MAUER.z1) fail(w, "Figur bleibt in der Mauer stecken");

  // Eine Figur steht auch im Schatten einer anderen dunkel, nicht nur hinter der Mauer
  const hinter = (abstand: number) => { const l = lampeHaus(-1.8), z = 5.2 - abstand, x = l.x + ((2.6 - l.x) * (l.z - z)) / (l.z - 5.2); return lichtanteil(figurPunkte("vampir", x, z), l, ...figurKoerper("blume", 2.6, 5.2)); };
  if (hinter(2) > 0.1) fail(w, `Der Vampir steht im Schatten der Blume und bekommt trotzdem Licht (${hinter(2).toFixed(2)})`);
  if (lichtanteil(figurPunkte("vampir", 0, 4), lampeHaus(-1.8), ...figurKoerper("blume", 2.6, 5.2)) !== 1) fail(w, "Die Blume verdunkelt eine Figur, die nicht hinter ihr steht");

  // Lichterkette: 1 bis 32 Lampen, gleichmäßig auf derselben Breite; der Übergang wird zur Leinwand hin schmaler
  if ([0, 1, 5].map(kettenZahl).join() !== "1,2,32") fail(w, "Zahl der Lampen an der Kette");
  const reihe = kettenLampen(32, { x: 0, z: KETTE.z });
  nah(reihe[31]!.x - reihe[0]!.x, KETTE.breite, "Breite der Kette");
  nah(schattenPunkt({ x: 0, y: 1, z: 3 }, reihe[0]!).x - schattenPunkt({ x: 0, y: 1, z: 3 }, reihe[31]!).x, uebergang(3), "Breite des Übergangs");
  if (uebergang(0.8) > 0.2 * uebergang(3.6)) fail(w, "Nah an der Leinwand muss der Übergang viel schmaler sein");

  const ids = new Set<string>();
  for (const l of SCHATTEN_LEVEL) {
    if (ids.has(l.id)) fail(w, `${l.id}: doppelt`);
    ids.add(l.id);
    let vorher = startWerte(l);
    l.etappen.forEach((e, i) => {
      const n = `${l.id}, Etappe ${i + 1}`;
      if (passt(e, vorher)) fail(w, `${n}: schon am Anfang geschafft`);
      vorher = { ...vorher, ...e.loesung };
      if (!passt(e, vorher)) fail(w, `${n}: Lösung erreicht das Ziel nicht (${JSON.stringify(e.passung(vorher))})`);
      for (const a of achsen(l)) {
        const v = vorher[a.key]!;
        if (a.start < a.min || a.start > a.max || v < a.min || v > a.max) fail(w, `${n}: ${a.key} außerhalb seines Bereichs`);
        // verzeihlich: Das Ziel ist mindestens 3 % des Wegs breit und mit der Tastatur zu treffen
        const treffer = Array.from({ length: 1001 }, (_, k) => a.min + ((a.max - a.min) * k) / 1000).filter((x) => passt(e, { ...vorher, [a.key]: x })).length;
        if (treffer < 30) fail(w, `${n}: Ziel für ${a.key} zu eng (${treffer} von 1000)`);
        if ((treffer / 1000) * (a.max - a.min) < a.schritt) fail(w, `${n}: Schrittweite von ${a.key} springt über das Ziel`);
      }
      // Figuren stehen in der Lösung weder in der Mauer noch ineinander
      const figuren = l.griffe.filter((g) => g.art === "flaeche" && g.id !== "lampe").map((g) => ({ x: vorher[`${g.id}X`]!, z: vorher[`${g.id}Z`]! }));
      figuren.forEach((f, k) => {
        const q = platzSuchen(f.x, f.z, MAUER, figuren.filter((_, j) => j !== k));
        if (Math.hypot(q.x - f.x, q.z - f.z) > 0.02) fail(w, `${n}: Figur ${k + 1} steht in der Lösung zu dicht (Abstand mindestens ${FIGUR.abstand})`);
      });
    });
    // Nach dem Erfolg rasten diese Griffe in der letzten Lösung ein, sie muss sie also nennen
    for (const g of l.griffe) if (g.einrasten) for (const a of g.achsen) if (l.etappen.at(-1)!.loesung[a.key] === undefined) fail(w, `${l.id}: ${a.key} rastet ein, fehlt aber in der letzten Lösung`);
    if (l.tipps.length !== 2) fail(w, `${l.id}: zwei Tipps nötig`);
    for (const t of [l.titel, l.jubel, l.einsicht, ...l.tipps, ...l.etappen.map((e) => e.auftrag), ...achsen(l).map((a) => a.name)]) if (/[—–"]/.test(t)) fail(w, `${l.id}: Gedankenstrich oder gerades Anführungszeichen in „${t}“`);
    for (const e of l.etappen) if (e.auftrag.length > 135) fail(w, `${l.id}: Auftrag zu lang (${e.auftrag.length} Zeichen)`);
  }
  if (KAPITEL.some((k) => !k.level.length)) fail(w, "Kapitel ohne Level");
}
