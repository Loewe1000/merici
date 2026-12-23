// Selbsttest des Fadenstrahl-Kurses: Ablesen an der Skala (Sollwert, Toleranz, Lupe), Worst-Case für e/m und m, Kontrollreihe mit abgelesenen Radien,
// Auswertungs-Wächter, Skala deckt alle Kreise ab, Texte der neuen Zielarten ohne Gedankenstriche.
// Einbinden: `runFadenSelftest(fail)` in sim.selftest.ts aufrufen (neben runAbleseSelftest).
import { levelStart, pruefeErgebnisMitMessung, pruefeKontrollreihe, pruefeLevel, pruefeMessreihe } from "../kern/kurs";
import { ablesungEintragen, auswerten, leereTabelle, offeneAblesungen, uebernehmen } from "../kern/messtabelle";
import { imFenster } from "../kern/ablese";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { FADENSTRAHL } from "./def";
import { FADEN_LEVEL } from "./kurs";
import { lupeFuer, SKALA } from "./ablese";
import { K, START, ableseToleranz, bahn, normalisiere, radiusExakt } from "./physik";

type Fail = (where: string, message: string) => void;

const level = (id: string) => FADEN_LEVEL.find((l) => l.id === id)!;
const zustandVon = (id: string, teil: Partial<SimZustand> = {}) => FADENSTRAHL.normalisiere({ ...levelStart(FADENSTRAHL, level(id)), ...teil });

export function runFadenSelftest(fail: Fail) {
  const w = "Fadenstrahl-Kurs";
  spaltenTest(fail, w);
  worstCaseTest(fail, w);
  kontrollreiheTest(fail, w);
  stromReiheTest(fail, w);
  waechterTest(fail, w);
  skalaTest(fail, w);
  textTest(fail, w);
}

function spaltenTest(fail: Fail, w: string) {
  const r = (z: SimZustand) => (FADENSTRAHL.spaltenFuer?.(z) ?? FADENSTRAHL.spalten).find((s) => s.id === "r")!;
  if (r(START as SimZustand).modus === "ablesen") fail(w, "Ohne Ablesen (Standard) ist r schon eine Ablese-Spalte");
  for (const id of ["faden-6-em", "faden-9-messreihe", "faden-10-masse", "faden-13-ablesen-ueben"]) {
    const z = zustandVon(id);
    if (r(z).modus !== "ablesen" || r(z).ablesart !== "radius") fail(w, `Level ${id}: r ist keine Ablese-Spalte`);
    if (!(level(id).setup.gesperrt ?? []).includes("ablesen")) fail(w, `Level ${id}: Regler „ablesen“ nicht gesperrt (das Kind könnte auf „wird eingetragen“ umstellen)`);
  }
  for (const l of FADEN_LEVEL) if (!["faden-6-em", "faden-9-messreihe", "faden-10-masse", "faden-13-ablesen-ueben"].includes(l.id) && zustandVon(l.id).ablesen !== 0) fail(w, `Level ${l.id}: Ablesen ist an`);
  // Marken-Level bleiben ohne Ablesen, die Marken sind Skalenwerte
  for (const id of ["faden-3-marke", "faden-5-marke-strom"]) if (zustandVon(id).ablesen !== 0) fail(w, `Marken-Level ${id} liest ab`);
  for (const d of K.marken) if (d * 100 > K.skala.laenge * 100) fail(w, `Marke ${d} liegt außerhalb der Skala`);
  // Sollwert und Toleranz: der wahre Radius, Toleranz 1,0 mm mit Hilfslinie, sonst 0,75 mm; nicht auf mm gerundet
  const z = zustandVon("faden-13-ablesen-ueben", { U: 150 });
  const m = FADENSTRAHL.messen(z);
  const exakt = radiusExakt(normalisiere(z));
  if (!m.ok || !m.ablesen?.r || exakt === null || m.ablesen.r.soll !== exakt) fail(w, "messen liefert nicht den wahren Radius als Sollwert");
  else if (m.ablesen.r.tol !== K.ableseTol.hilfe || ableseToleranz(normalisiere({ ...z, ablesen: 2 })) !== K.ableseTol.ohne) fail(w, "Toleranzen je Ablese-Stufe");
  // Übernehmen: Zeile wartet auf die Ablesung; Durchmesser statt Radius wird erkannt, ein gutes Ablesen wird eingetragen
  const e = uebernehmen(FADENSTRAHL, z, leereTabelle());
  if (e.fehler || !e.zeile || offeneAblesungen(e.zeile).join() !== "r") { fail(w, `Übernehmen mit Ablesen: ${e.fehler ?? "Zeile ohne offene Ablesung"}`); return; }
  const d = ablesungEintragen(FADENSTRAHL, e.tabelle, e.zeile, "r", 2 * exakt!);
  if (d.urteil.ok || d.urteil.fehler !== "durchmesser" || !/Durchmesser statt des Radius/.test(d.urteil.hinweis)) fail(w, "Durchmesser statt Radius wird nicht als solcher gemeldet");
  const ablesung = Math.round((exakt! + 0.0004) * 1e4) / 1e4;
  if (!ablesungEintragen(FADENSTRAHL, e.tabelle, e.zeile, "r", ablesung).urteil.ok) fail(w, "Ablesung innerhalb der Toleranz gilt nicht");
  if (ablesungEintragen(FADENSTRAHL, e.tabelle, e.zeile, "r", exakt! + 0.0015).urteil.ok) fail(w, "Ablesung 1,5 mm daneben gilt");
  // ohne Ablesen: wie immer, r steht in der Zeile
  const alt = uebernehmen(FADENSTRAHL, normalisiere({ ...START, U: 150, I: 1.5 }), leereTabelle());
  if (alt.offen || typeof alt.zeile?.werte.r !== "number") fail(w, "Ohne Ablesen trägt „Messwert übernehmen“ r nicht ein");
}

/** Reihe aus den Spannungen `us` bei Strom I; jede Ablesung um `vz` · Toleranz daneben (vz: +1, −1, oder 0 = abwechselnd) */
function reihe(I: number, us: number[], vz: number): Messtabelle {
  let t = leereTabelle();
  us.forEach((U, i) => {
    const z = normalisiere({ ...START, U, I, ablesen: 2 });
    const exakt = radiusExakt(z)!;
    const ein = exakt + (vz === 0 ? (i % 2 ? 1 : -1) : vz) * K.ableseTol.ohne;
    const ue = uebernehmen(FADENSTRAHL, z, t, 30, undefined, { r: ein });
    t = ue.tabelle;
  });
  return t;
}

function worstCaseTest(fail: Fail, w: string) {
  for (const [id, aus, soll] of [["faden-6-em", "r2-U", K.e / K.m], ["faden-10-masse", "masse", K.m]] as const) {
    const l = level(id);
    const relTol = l.ziel.typ === "ergebnis" ? l.ziel.relTol : 0;
    const a = FADENSTRAHL.auswertungen.find((x) => x.id === aus)!;
    const I = (zustandVon(id).I as number);
    const us = (l.musterloesung.messreihe ?? []).map((x) => x.U as number);
    for (const vz of [1, -1, 0]) {
      const lauf = auswerten(a, reihe(I, us, vz));
      if ("fehler" in lauf.ergebnis) { fail(w, `Level ${id}: Worst-Case-Auswertung: ${lauf.ergebnis.fehler}`); continue; }
      const abw = Math.abs(lauf.ergebnis.wert / soll - 1);
      if (abw > relTol) fail(w, `Level ${id}: Worst-Case (Ablesungen ${vz === 0 ? "abwechselnd" : vz > 0 ? "alle zu groß" : "alle zu klein"}) weicht um ${(abw * 100).toFixed(1)} % ab, erlaubt sind ${relTol * 100} %`);
    }
  }
  // Reihen von r = 3 cm bis zum größten Radius bei verschiedenen Strömen: bis 6 % auch im schlechtesten Fall (nur wo der Radiusbereich mindestens 1,3 cm breit ist)
  for (const I of [1.1, 1.3, 1.5]) {
    const us: number[] = [];
    for (let U = 300; U >= 40; U -= 1) { const r = bahn(normalisiere({ ...START, U, I })).r!; if (r >= 0.03 && Math.abs(U - 300) % 40 === 0) us.push(U); }
    const t = reihe(I, us, 1);
    const l = auswerten(FADENSTRAHL.auswertungen[0]!, t);
    if ("fehler" in l.ergebnis) { fail(w, `Worst-Case bei ${I} A: ${l.ergebnis.fehler}`); continue; }
    const abw = Math.abs(l.ergebnis.wert / (K.e / K.m) - 1);
    if (abw > 0.06) fail(w, `Worst-Case bei I = ${I} A (r ab 3 cm): e/m weicht um ${(abw * 100).toFixed(1)} % ab`);
  }
}

function kontrollreiheTest(fail: Fail, w: string) {
  const l = level("faden-9-messreihe");
  const z0 = zustandVon("faden-9-messreihe");
  const lies = (zs: Partial<SimZustand>[], eintragen: boolean): Messtabelle => {
    let t = leereTabelle();
    for (const teil of zs) {
      const z = FADENSTRAHL.normalisiere({ ...z0, ...teil });
      const ex = radiusExakt(normalisiere(z));
      t = uebernehmen(FADENSTRAHL, z, t, 30, undefined, eintragen && ex !== null ? { r: Math.round(ex * 1e4) / 1e4 } : undefined).tabelle;
    }
    return t;
  };
  const gut = [100, 150, 200, 250, 300].map((U) => ({ U }));
  if (!pruefeKontrollreihe(l, FADENSTRAHL, lies(gut, true)).ok) fail(w, "Kontrollreihe: richtige abgelesene Reihe gilt nicht");
  // nur übernommen, nicht abgelesen: zählt nicht (die offene Zeile hat noch kein r)
  if (pruefeKontrollreihe(l, FADENSTRAHL, lies(gut, false)).ok) fail(w, "Kontrollreihe: nicht abgelesene Zeilen zählen");
  // Strom wechselt: nur die größte Gruppe zählt, und die Meldung nennt den Strom
  const gemischt = lies([{ U: 100 }, { U: 150 }, { U: 200, I: 1.3 }, { U: 250, I: 1.3 }, { U: 300, I: 1.4 }], true);
  const p = pruefeKontrollreihe(l, FADENSTRAHL, gemischt);
  if (p.ok || !/I/.test(p.meldung)) fail(w, `Kontrollreihe mit wechselndem Strom: ${p.meldung}`);
  // Level „Ablesen üben“: drei abgelesene Radien genügen, nicht abgelesene zählen nicht
  const u = level("faden-13-ablesen-ueben");
  const zu = zustandVon("faden-13-ablesen-ueben");
  let t = leereTabelle(), t2 = leereTabelle();
  for (const U of [100, 150, 200]) {
    const z = FADENSTRAHL.normalisiere({ ...zu, U });
    const ex = radiusExakt(normalisiere(z))!;
    t = uebernehmen(FADENSTRAHL, z, t, 30, undefined, { r: ex }).tabelle;
    t2 = uebernehmen(FADENSTRAHL, z, t2).tabelle;
  }
  if (!pruefeMessreihe(u, t).ok) fail(w, "Ablesen üben: drei abgelesene Radien gelten nicht");
  if (pruefeMessreihe(u, t2).ok) fail(w, "Ablesen üben: nicht abgelesene Zeilen zählen");
  if (pruefeLevel(u, FADENSTRAHL, { tabelle: t }).ok !== true) fail(w, "Ablesen üben: pruefeLevel");
}

/** e/m über den Spulenstrom (1/r gegen B): auch mit dieser Reihe muss das Level lösbar sein, selbst wenn jede Ablesung an der Grenze liegt */
function stromReiheTest(fail: Fail, w: string) {
  const l = level("faden-6-em");
  const aus = FADENSTRAHL.auswertungen.find((a) => a.id === "1r-B")!;
  for (const [U, stroeme] of [[200, [1, 1.3, 1.6, 1.9, 2.2]], [100, [1, 1.1, 1.2, 1.4, 1.6]]] as const) for (const vz of [1, -1]) {
    let t = leereTabelle();
    for (const I of stroeme) {
      const z = normalisiere({ ...START, U, I, ablesen: 2 });
      t = uebernehmen(FADENSTRAHL, z, t, 30, undefined, { r: radiusExakt(z)! + vz * K.ableseTol.ohne }).tabelle;
    }
    const lauf = auswerten(aus, t).ergebnis;
    if ("fehler" in lauf) { fail(w, `Stromreihe bei ${U} V: ${lauf.fehler}`); continue; }
    const p = pruefeErgebnisMitMessung(l, FADENSTRAHL, lauf.wert, t);
    if (!p.ok) fail(w, `Stromreihe bei ${U} V (Ablesungen ${vz > 0 ? "zu groß" : "zu klein"}): ${p.meldung}`);
  }
}

function waechterTest(fail: Fail, w: string) {
  // Strom wechselt zwischen den Zeilen: r²-U und Masse melden es, 1/r-B meldet wechselnde Spannung
  let t = leereTabelle();
  for (const [U, I] of [[100, 1.3], [150, 1.3], [200, 1.5], [250, 1.5]] as const) t = uebernehmen(FADENSTRAHL, normalisiere({ ...START, U, I }), t).tabelle;
  for (const id of ["r2-U", "masse"]) {
    const l = auswerten(FADENSTRAHL.auswertungen.find((a) => a.id === id)!, t);
    if (!("fehler" in l.ergebnis) || !/muss I bei allen Messungen gleich sein/.test(l.ergebnis.fehler) || l.fit !== null) fail(w, `Wächter ${id}: ${JSON.stringify(l.ergebnis)}`);
  }
  let t2 = leereTabelle();
  for (const [U, I] of [[100, 1.3], [100, 1.5], [150, 1.7]] as const) t2 = uebernehmen(FADENSTRAHL, normalisiere({ ...START, U, I }), t2).tabelle;
  const l2 = auswerten(FADENSTRAHL.auswertungen.find((a) => a.id === "1r-B")!, t2);
  if (!("fehler" in l2.ergebnis) || !/muss U bei allen Messungen gleich sein/.test(l2.ergebnis.fehler)) fail(w, `Wächter 1r-B: ${JSON.stringify(l2.ergebnis)}`);
}

function skalaTest(fail: Fail, w: string) {
  // Jeder Kreis, den man ablesen kann, liegt auf der Skala und im Fenster der Lupe
  let n = 0, dMax = 0;
  for (let U = 30; U <= 300; U += 5) for (let I = 0.3; I <= 3; I += 0.05) {
    const z = normalisiere({ ...START, U, I });
    const r = radiusExakt(z);
    const l = lupeFuer(z);
    if (r === null) { if (l.marke !== null) fail(w, `Lupe zeigt eine Marke ohne Kreis (U ${U}, I ${I})`); continue; }
    n++;
    const d = 2 * r * 100;
    dMax = Math.max(dMax, d);
    if (l.marke === null || Math.abs(l.marke - d) > 1e-9) { fail(w, `Lupe: Marke stimmt nicht (U ${U}, I ${I})`); continue; }
    if (d > K.skala.laenge * 100 + 1e-9) fail(w, `Kreis mit d = ${d.toFixed(2)} cm liegt hinter dem Ende des Lineals (U ${U}, I ${I})`);
    if (!imFenster(l.marke, l.fenster) || l.fenster.bis - l.fenster.von < SKALA.lupeBreite - 1e-9) fail(w, `Lupenfenster enthält die Marke nicht (U ${U}, I ${I})`);
    if (l.fenster.von < SKALA.von - 1e-9 || l.fenster.bis > SKALA.bis + 1e-9) fail(w, "Lupenfenster ragt über die Skala hinaus");
  }
  if (n < 100) fail(w, `Skala-Test: nur ${n} ablesbare Kreise`);
  if (dMax > SKALA.bis) fail(w, `Größter Durchmesser ${dMax.toFixed(2)} cm liegt hinter der Lupen-Skala`);
  // ohne Kreis zeigt die Lupe den Anfang der Skala
  const keiner = lupeFuer(normalisiere({ ...START, heizung: false }));
  if (keiner.marke !== null) fail(w, "Lupe zeigt einen Kreis ohne Strahl");
}

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  for (const l of FADEN_LEVEL) {
    const z = l.ziel;
    if (z.typ === "kontrollreihe" || z.typ === "messreihe") texte.push(z.beschreibung);
    if (z.typ === "vorhersage") texte.push(z.vorhersage.erklaerung ?? "", z.begruendung.erklaerung ?? "");
    if (z.typ === "fehlersuche") texte.push(z.ursache.erklaerung ?? "");
    texte.push(...(l.setup.werkzeuge ?? []).map(() => ""));
  }
  for (const r of FADENSTRAHL.regler) texte.push(r.name, ...(r.optionen ?? []).map((o) => o.name));
  for (const t of texte) {
    const ohne = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohne)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
  // Level-Ids bleiben (Fortschritt hängt daran) und die neuen Ids sind eindeutig
  const ids = FADEN_LEVEL.map((l) => l.id);
  for (const alt of ["faden-1-sichtbar", "faden-2-kreis", "faden-3-vorhersage-strom", "faden-4-fehler-kolben", "faden-3-marke", "faden-5-marke-strom", "faden-6-em", "faden-7-vorhersage-spannung", "faden-8-fehler-heizung", "faden-9-messreihe", "faden-10-masse", "faden-11-schraube"]) if (!ids.includes(alt)) fail(w, `Level-id ${alt} fehlt`);
  if (new Set(ids).size !== ids.length) fail(w, "Level-ids doppelt");
}
