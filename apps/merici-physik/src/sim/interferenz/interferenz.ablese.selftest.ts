// Selbsttest „ablesen“ der Interferenz: k zählen und d_k am Maßband der Lupe ablesen (Sollwert, Toleranz, Rückmeldung), Worst-Case für λ,
// Lupe deckt jedes Maximum ab, Zahlen der Messung fehlen im Text, ohne Ablesen bleibt alles wie bisher.
// Einbinden: `runInterferenzAbleseSelftest(fail)` in sim.selftest.ts aufrufen (neben runFadenSelftest); hängt dort noch nicht.
import { ablesungEintragen, auswerten, leereTabelle, offeneAblesungen, uebernehmen } from "../kern/messtabelle";
import { levelStart, pruefeMessreihe, pruefeLevel } from "../kern/kurs";
import { imFenster } from "../kern/ablese";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { INTERFERENZ, INTERFERENZ_REGLER } from "./def";
import { INTERFERENZ_LEVEL, LASER_X, LASER_X2 } from "./kurs";
import { SKALA, lupeFuer, lupeMoeglich, lupenProfil, lupenVerstaerkung } from "./ablese";
import { intensitaet, sinWinkel } from "../kern/welle";
import { K, START, abstandAblesen, aufbau, ableseSoll, ableseToleranz, hauptmaximumLage, marken, normalisiere } from "./physik";

type Fail = (where: string, message: string) => void;

const NEU = "interferenz-13-ablesen-ueben";
const MIT_ABLESEN = [NEU, "interferenz-8-laser-x", "interferenz-12-einzelspalt-lambda", "interferenz-14-scheibe"];
const level = (id: string) => INTERFERENZ_LEVEL.find((l) => l.id === id)!;
const zustandVon = (id: string, teil: Partial<SimZustand> = {}) => INTERFERENZ.normalisiere({ ...levelStart(INTERFERENZ, level(id)), ...teil });
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

export function runInterferenzAbleseSelftest(fail: Fail) {
  const w = "Interferenz ablesen";
  spaltenTest(fail, w);
  messenTest(fail, w);
  ohneAblesenTest(fail, w);
  worstCaseTest(fail, w);
  einstiegTest(fail, w);
  lupeTest(fail, w);
  abseitsTest(fail, w);
  textTest(fail, w);
}

function spaltenTest(fail: Fail, w: string) {
  const sp = (z: SimZustand, id: string) => (INTERFERENZ.spaltenFuer?.(z) ?? INTERFERENZ.spalten).find((s) => s.id === id)!;
  const std = normalisiere(START as unknown as Record<string, number | boolean>) as unknown as SimZustand;
  if (sp(std, "k").modus === "ablesen" || sp(std, "d").modus === "ablesen") fail(w, "Ohne Ablesen (Standard) sind k oder d schon Ablese-Spalten");
  for (const id of MIT_ABLESEN) {
    const z = zustandVon(id);
    if (sp(z, "k").modus !== "ablesen" || sp(z, "k").ablesart !== "zaehler") fail(w, `Level ${id}: k ist keine Zähl-Spalte`);
    if (sp(z, "d").modus !== "ablesen" || sp(z, "d").ablesart !== "laenge") fail(w, `Level ${id}: d ist keine Ablese-Spalte (Länge)`);
    if (sp(z, "a").modus === "ablesen" || sp(z, "g")?.modus === "ablesen") fail(w, `Level ${id}: a oder g werden abgelesen`);
    if (!(level(id).setup.gesperrt ?? []).includes("ablesen")) fail(w, `Level ${id}: Regler „ablesen“ nicht gesperrt (das Kind könnte auf „werden eingetragen“ umstellen)`);
    if (level(id).setup.werkzeuge?.includes("fehlerquellen")) fail(w, `Level ${id}: Fehlerquellen-Schalter bei echtem Ablesen`);
  }
  for (const l of INTERFERENZ_LEVEL) if (!MIT_ABLESEN.includes(l.id) && zustandVon(l.id).ablesen !== 0) fail(w, `Level ${l.id}: Ablesen ist an`);
  // Der Einzelspalt-Kopf (b statt g) bleibt auch im Ablese-Modus
  if (sp(zustandVon("interferenz-12-einzelspalt-lambda"), "g").symbol !== "b") fail(w, "Einzelspalt im Ablese-Modus: Spalte g heißt nicht b");
  // versteckter Regler: erscheint nur, wo abgelesen wird; im Zustand mit Regler
  const r = INTERFERENZ_REGLER.find((x) => x.id === "ablesen");
  if (!r || r.versteckt !== true) fail(w, "Regler „ablesen“ fehlt oder ist nicht versteckt");
}

function messenTest(fail: Fail, w: string) {
  for (const id of ["interferenz-8-laser-x", "interferenz-12-einzelspalt-lambda"]) {
    const l = level(id);
    const z0 = zustandVon(id, { a: 5 });
    const k = 2;
    const exakt = hauptmaximumLage(normalisiere(z0), k)!;
    // Messpunkt auf dem Maximum, auf dem Rechenraster des Reglers (0,1 mm), leicht daneben
    const z = INTERFERENZ.normalisiere({ ...z0, s: Math.round(exakt * 1e4) / 1e4 });
    const m = INTERFERENZ.messen(z);
    if (!m.ok || !m.ablesen?.k || !m.ablesen.d) { fail(w, `${id}: messen liefert keine Ablese-Sollwerte`); continue; }
    if (m.ablesen.k.soll !== k || m.ablesen.k.tol !== 0) fail(w, `${id}: k ist keine genaue Zähl-Spalte`);
    if (m.ablesen.d.soll !== exakt || m.ablesen.d.tol !== K.ableseTol.ohne || ableseToleranz(normalisiere({ ...z0, ablesen: 1 })) !== K.ableseTol.hilfe) fail(w, `${id}: Sollwert oder Toleranz von d_k`);
    // Übernehmen wartet auf die Ablesung, k und d fehlen in der Zeile
    const e = uebernehmen(INTERFERENZ, z, leereTabelle());
    if (e.fehler || !e.zeile || offeneAblesungen(e.zeile).sort().join() !== "d,k") { fail(w, `${id}: Übernehmen: ${e.fehler ?? "Zeile ohne offene Ablesung"}`); continue; }
    if (e.zeile.werte.k !== undefined || e.zeile.werte.d !== undefined) fail(w, `${id}: Sollwert steht schon in der Zeile`);
    const ein = (sp: string, v: number) => ablesungEintragen(INTERFERENZ, e.tabelle, e.zeile!, sp, v).urteil;
    // k: genau, sonst Zählhinweis
    if (!ein("k", k).ok) fail(w, `${id}: richtiges k gilt nicht`);
    for (const falsch of [k - 1, k + 1]) { const u = ein("k", falsch); if (u.ok || u.fehler !== "zaehler" || !/Zähle/.test(u.hinweis)) fail(w, `${id}: falsches k = ${falsch}: ${u.hinweis}`); }
    // d: innerhalb der Toleranz, außerhalb, Einheit, Vorzeichen, doppelt
    const t = K.ableseTol.ohne;
    if (!ein("d", exakt).ok || !ein("d", exakt + t * 0.99).ok || !ein("d", exakt - t * 0.99).ok) fail(w, `${id}: Ablesung innerhalb der Toleranz gilt nicht`);
    if (ein("d", exakt + 1.5 * t).ok || ein("d", exakt - 1.5 * t).ok) fail(w, `${id}: Ablesung 1,5 Toleranzen daneben gilt`);
    if (ein("d", exakt / 1000).fehler !== "einheit-klein" || ein("d", exakt * 1000).fehler !== "einheit-gross") fail(w, `${id}: falsche Einheit wird nicht erkannt`);
    if (ein("d", -exakt).fehler !== "vorzeichen") fail(w, `${id}: negative Länge wird nicht gemeldet`);
    for (const u of [ein("d", exakt * 1.5), ein("d", exakt * 2)]) if (/\d[.,]\d/.test(u.hinweis) && !u.ok) fail(w, `${id}: Rückmeldung nennt eine Zahl: ${u.hinweis}`);
    // dieselbe Stelle zweimal übernehmen: abgewiesen, auch wenn die Zeile schon abgelesen ist (Toleranz)
    const mit = uebernehmen(INTERFERENZ, z, leereTabelle(), 30, undefined, { k, d: exakt + 0.0009 });
    if (mit.fehler) fail(w, `${id}: erste Ablesung abgewiesen: ${mit.fehler}`);
    const zweimal = uebernehmen(INTERFERENZ, z, mit.tabelle, 30, undefined, { k, d: exakt - 0.0009 });
    if (!zweimal.fehler || !/gerade schon gemessen/.test(zweimal.fehler)) fail(w, `${id}: dieselbe Stelle zweimal übernommen`);
    void l;
  }
  // Messpunkt auf keinem Maximum: Fehlermeldung wie bisher
  const z = zustandVon("interferenz-8-laser-x", { a: 5, s: 0 });
  if (!uebernehmen(INTERFERENZ, z, leereTabelle()).fehler) fail(w, "Mitte als Messpunkt übernommen");
  if (ableseSoll(normalisiere(z)) !== null) fail(w, "ableseSoll liefert in der Mitte etwas");
}

function ohneAblesenTest(fail: Fail, w: string) {
  // Standard: wie vor dem Umbau, auch für Aufgaben außerhalb der Kurse (simMessenWelle.ts nutzt abstandAblesen und messen)
  const z0 = normalisiere({ ...START, licht: 0, blende: 0, N: 2, a: 5 });
  for (const f of [false, true]) for (let k = 1; k <= 4; k++) {
    const z = normalisiere({ ...z0, ablesefehler: f, s: hauptmaximumLage(z0, k)! });
    const m = INTERFERENZ.messen(z);
    if (!m.ok || m.ablesen !== undefined || m.werte.d !== abstandAblesen(z) || m.werte.k !== k) fail(w, `Ohne Ablesen weicht messen ab (k = ${k}, Ablesefehler ${f})`);
    const e = uebernehmen(INTERFERENZ, z, leereTabelle());
    if (e.offen || e.zeile?.werte.k !== k || e.zeile?.werte.d !== abstandAblesen(z)) fail(w, "Ohne Ablesen trägt „Messwert übernehmen“ k und d nicht ein");
  }
  if (START.ablesen !== 0 || normalisiere({}).ablesen !== 0 || normalisiere({ ablesen: 7 }).ablesen !== 2) fail(w, "Zustandsfeld ablesen: Standard 0, Grenze 2");
}

/** Reihe der Messpunkte `ks` bei Schirmabstand a; jede Ablesung um vz · Toleranz daneben (vz: +1, −1, oder 0 = abwechselnd), k genau gezählt */
function reihe(id: string, a: number, ks: number[], vz: number): Messtabelle {
  let t = leereTabelle();
  ks.forEach((k, i) => {
    const z0 = zustandVon(id, { a });
    const exakt = hauptmaximumLage(normalisiere(z0), k)!;
    const z = INTERFERENZ.normalisiere({ ...z0, s: Math.round(exakt * 1e4) / 1e4 });
    const soll = INTERFERENZ.messen(z);
    if (!soll.ok) return;
    const d = soll.ablesen!.d!.soll + (vz === 0 ? (i % 2 ? 1 : -1) : vz) * K.ableseTol.ohne;
    t = uebernehmen(INTERFERENZ, z, t, 30, undefined, { k, d }).tabelle;
  });
  return t;
}

function worstCaseTest(fail: Fail, w: string) {
  for (const [id, soll, ks] of [["interferenz-8-laser-x", LASER_X, [1, 2, 3, 4]], ["interferenz-12-einzelspalt-lambda", LASER_X2, [1, 2, 3, 4, 5]]] as const) {
    const l = level(id);
    const relTol = l.ziel.typ === "ergebnis" ? l.ziel.relTol : 0;
    const a = INTERFERENZ.auswertungen.find((x) => x.id === "sin-k")!;
    // Musterlösung (a = 5 m) und große Schirmabstände
    for (const abst of [5, 4.5, 4]) for (const vz of [1, -1, 0]) {
      const t = reihe(id, abst, [...ks], vz);
      if (t.zeilen.length !== ks.length) { fail(w, `Level ${id}: Worst-Case a = ${abst} m: Zeilen fehlen (${t.zeilen.length})`); continue; }
      const lauf = auswerten(a, t);
      if ("fehler" in lauf.ergebnis) { fail(w, `Level ${id}: Worst-Case-Auswertung: ${lauf.ergebnis.fehler}`); continue; }
      const abw = rel(lauf.ergebnis.wert, soll);
      if (abw > relTol) fail(w, `Level ${id}: Worst-Case (a = ${abst} m, Ablesungen ${vz === 0 ? "abwechselnd" : vz > 0 ? "alle zu groß" : "alle zu klein"}) weicht um ${(abw * 100).toFixed(1)} % ab, erlaubt sind ${relTol * 100} %`);
    }
  }
}

function einstiegTest(fail: Fail, w: string) {
  const l = level(NEU);
  const z0 = zustandVon(NEU);
  if (z0.ablesen !== 1) fail(w, "Einstiegslevel: Ablesen mit Hilfslinie erwartet (ablesen = 1)");
  if (l.ziel.typ !== "messreihe") { fail(w, "Einstiegslevel: Ziel ist keine Messreihe"); return; }
  const lies = (ks: number[], eintragen: boolean): Messtabelle => {
    let t = leereTabelle();
    for (const k of ks) {
      const z = INTERFERENZ.normalisiere({ ...z0, s: Math.round(hauptmaximumLage(normalisiere(z0), k)! * 1e4) / 1e4 });
      const soll = INTERFERENZ.messen(z);
      if (!soll.ok) continue;
      t = uebernehmen(INTERFERENZ, z, t, 30, undefined, eintragen ? { k, d: soll.ablesen!.d!.soll + 0.0014 } : undefined).tabelle;
    }
    return t;
  };
  if (!pruefeMessreihe(l, lies([1, 2, 3], true)).ok) fail(w, "Einstieg: drei abgelesene Maxima gelten nicht");
  if (pruefeMessreihe(l, lies([1, 2, 3], false)).ok) fail(w, "Einstieg: nur übernommene, nicht abgelesene Zeilen zählen");
  if (pruefeMessreihe(l, lies([1, 2], true)).ok) fail(w, "Einstieg: zwei Maxima genügen");
  if (pruefeLevel(l, INTERFERENZ, { tabelle: lies([1, 2, 3], true) }).ok !== true) fail(w, "Einstieg: pruefeLevel");
  // Toleranz mit Hilfslinie: 1,5 mm gilt, 1,6 mm nicht
  const z = INTERFERENZ.normalisiere({ ...z0, s: Math.round(hauptmaximumLage(normalisiere(z0), 1)! * 1e4) / 1e4 });
  const e = uebernehmen(INTERFERENZ, z, leereTabelle());
  const mz = INTERFERENZ.messen(z);
  const d = mz.ok ? mz.ablesen?.d?.soll ?? 0 : 0;
  if (!e.zeile || !ablesungEintragen(INTERFERENZ, e.tabelle, e.zeile, "d", d + 0.0015).urteil.ok || ablesungEintragen(INTERFERENZ, e.tabelle, e.zeile, "d", d + 0.0016).urteil.ok) fail(w, "Einstieg: Toleranz mit Hilfslinie ist nicht 1,5 mm");
}

function lupeTest(fail: Fail, w: string) {
  // Jedes Maximum, auf dem der Messpunkt stehen kann, liegt im Fenster der Lupe und auf dem Maßband
  let n = 0;
  for (const licht of [0, 1, 2, 4]) for (const blende of [0, 1, 2, 3, 4, 5]) for (const N of [2, 5, 100]) for (const a of [0.5, 1, 2, 5]) {
    const z0 = normalisiere({ ...START, licht, blende, N, a, ablesen: 2 });
    if (!lupeMoeglich(z0)) { fail(w, "Laser, aber keine Lupe"); continue; }
    for (const e of marken(z0)) for (const seite of [1, -1]) {
      const z = normalisiere({ ...z0, s: seite * Math.round(e.s * 1e4) / 1e4 });
      const l = lupeFuer(z);
      n++;
      if (l.marke === null) { fail(w, `Lupe: keine Marke bei k = ${e.k} (Licht ${licht}, Blende ${blende}, N ${N}, a ${a})`); continue; }
      if (Math.abs(l.marke - seite * e.s * 1000) > 1e-9) fail(w, "Lupe: Marke stimmt nicht mit der Lage des Maximums überein");
      if (!imFenster(l.marke, l.fenster) || l.fenster.bis - l.fenster.von < SKALA.breite - 1e-9) fail(w, `Lupenfenster enthält das Maximum nicht (k ${e.k}, Licht ${licht}, Blende ${blende}, N ${N}, a ${a})`);
      if (l.fenster.von < SKALA.von - 1e-9 || l.fenster.bis > SKALA.bis + 1e-9) fail(w, "Lupenfenster ragt über das Maßband hinaus");
      // das Maximum ist im Profil als Spitze zu sehen (Minimum beim Einzelspalt: als Tal)
      const p = lupenProfil(z, l.fenster, 240);
      const mitte = Math.min(239, Math.floor(((l.marke - l.fenster.von) / (l.fenster.bis - l.fenster.von)) * 240));
      const nah = p.slice(Math.max(0, mitte - 2), mitte + 3);
      const I0 = intensitaet(aufbau(z).struktur, aufbau(z).lam1, sinWinkel(l.marke / 1000, z.a));
      if (blende !== 5 && Math.max(...nah) < 0.9 * I0) fail(w, `Lupe: Maximum ist im Muster nicht zu sehen (k ${e.k}, Licht ${licht}, Blende ${blende}, N ${N}, a ${a})`);
      if (blende === 5 && Math.min(...nah) > 0.02) fail(w, `Lupe: Minimum ist im Muster nicht dunkel (k ${e.k}, a ${a})`);
    }
  }
  if (n < 100) fail(w, `Lupen-Test: nur ${n} Fälle`);
  // Weißlicht: nichts abzulesen; Messpunkt in der Mitte ohne Marke
  if (lupeMoeglich(normalisiere({ ...START, licht: 3, ablesen: 2 }))) fail(w, "Weißlicht: Lupe angeboten");
  if (lupeFuer(normalisiere({ ...START, ablesen: 2, s: 0 })).marke !== null) fail(w, "Lupe zeigt in der Mitte eine Marke");
  // Das Fenster folgt dem Messpunkt, wenn er auf keinem Maximum steht
  const f = lupeFuer(normalisiere({ ...START, ablesen: 2, s: 0.0123 })).fenster;
  if (!imFenster(12.3, f)) fail(w, "Lupe folgt dem Messpunkt nicht");
  // Maßband: eine Zahl je 5 mm; das Fenster rastet in 10-mm-Schritten ein und springt nicht bei jeder Bewegung des Reglers
  if (SKALA.zahlenJe !== 5 || SKALA.schritt !== 10) fail(w, "Maßband: Zahl je 5 mm und Fensterschritt 10 mm erwartet");
  const z1 = normalisiere({ ...START, ablesen: 2, s: 0.0123 });
  let spruenge = 0, vorher = lupeFuer(z1).fenster.von;
  for (let s = 0.0105; s <= 0.0194; s += 0.0001) {
    const l = lupeFuer(normalisiere({ ...z1, s: Math.round(s * 1e4) / 1e4 }));
    if (l.fenster.von !== vorher) { spruenge++; vorher = l.fenster.von; }
    if (Math.abs(l.fenster.von % 10) > 1e-9 && Math.abs(Math.abs(l.fenster.von % 10) - 10) > 1e-9) fail(w, `Lupenfenster rastet nicht auf 10 mm ein (von ${l.fenster.von})`);
    if (l.messpunkt === null || Math.abs(l.messpunkt - Math.round(s * 1e4) / 10) > 1e-6) fail(w, "Lupe: Messpunkt-Marke fehlt oder stimmt nicht mit s überein");
  }
  if (spruenge > 1) fail(w, `Lupenfenster springt ${spruenge}-mal bei einer Bewegung des Messpunkts über 9 mm`);
  // Ein Messpunkt außerhalb des Fensters (Maximum mit großer Toleranz am Rand) zeigt keine Marke außerhalb
  for (const sg of [1, -1]) {
    const l = lupeFuer(normalisiere({ ...START, ablesen: 2, s: sg * 0.2 }));
    if (l.messpunkt !== null && !imFenster(l.messpunkt, l.fenster)) fail(w, "Lupe: Messpunkt-Marke liegt außerhalb des Fensters");
  }
  // Schwache Maxima werden angehoben, starke nicht verändert; leeres Profil und Dunkelheit bleiben bei 1
  if (lupenVerstaerkung([0.5, 1, 0.2]) !== 1 || lupenVerstaerkung([]) !== 1 || lupenVerstaerkung([0, 0]) !== 1) fail(w, "Verstärkung: helles Muster oder leeres Profil verändert");
  if (Math.abs(lupenVerstaerkung([0.025, 0.001]) - 40) > 1e-9 || Math.abs(lupenVerstaerkung([0.1, 0.01]) - 10) > 1e-9) fail(w, "Verstärkung: schwache Maxima werden nicht angehoben");
  // Maximum der Ordnung 3 im Doppelspalt bei Laser X: das Maximum erreicht in der Lupe volle Helligkeit (mit Verstärkung)
  {
    const z0 = normalisiere({ ...START, licht: 0, blende: 1, N: 2, b: 50e-6, a: 2, ablesen: 2 });
    const e = marken(z0).find((m) => m.k === 3);
    if (e) {
      const z = normalisiere({ ...z0, s: Math.round(e.s * 1e4) / 1e4 });
      const p = lupenProfil(z, lupeFuer(z).fenster, 240);
      if (Math.max(...p) * lupenVerstaerkung(p) < 0.99) fail(w, "Lupe: Maximum 3. Ordnung bleibt trotz Verstärkung dunkel");
    }
  }
}

/** „Messwert übernehmen“ abseits eines Maximums: freundliche Meldung statt leerer Zeile, ohne Zahl */
function abseitsTest(fail: Fail, w: string) {
  for (const id of ["interferenz-8-laser-x", "interferenz-12-einzelspalt-lambda", NEU]) {
    const z0 = zustandVon(id, { a: 2 });
    const exakt = hauptmaximumLage(normalisiere(z0), 1)!;
    const auf = INTERFERENZ.normalisiere({ ...z0, s: Math.round(exakt * 1e4) / 1e4 });
    if (!uebernehmen(INTERFERENZ, auf, leereTabelle()).zeile) fail(w, `${id}: Messpunkt auf dem Maximum wird abgelehnt`);
    // deutlich daneben (ein Viertel der Strecke zum nächsten Maximum): abgelehnt, ohne Zeile, ohne Zahl in der Meldung
    const nachbar = hauptmaximumLage(normalisiere(z0), 2)!;
    for (const vz of [1, -1]) {
      const s = Math.round((exakt + vz * (nachbar - exakt) / 4) * 1e4) / 1e4;
      const daneben = INTERFERENZ.normalisiere({ ...z0, s });
      const e = uebernehmen(INTERFERENZ, daneben, leereTabelle());
      if (e.zeile || !e.fehler) { fail(w, `${id}: Messpunkt abseits des Maximums legt eine Zeile an`); continue; }
      if (/\d/.test(e.fehler)) fail(w, `${id}: Meldung nennt eine Zahl: ${e.fehler}`);
      if (/[—–]/.test(e.fehler) || /"/.test(e.fehler)) fail(w, `${id}: Zeichen in der Meldung: ${e.fehler}`);
    }
  }
}

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  for (const id of MIT_ABLESEN) {
    const l = level(id);
    texte.push(l.titel, l.aufgabe, ...l.tipps, l.lernziel ?? "", l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.kriterien ?? "", l.verstaendnis?.frage ?? "", l.verstaendnis?.erklaerung ?? "", ...(l.verstaendnis?.optionen ?? []));
    if (l.ziel.typ === "messreihe") texte.push(l.ziel.beschreibung);
  }
  const r = INTERFERENZ_REGLER.find((x) => x.id === "ablesen");
  if (r) texte.push(r.name, ...(r.optionen ?? []).map((o) => o.name));
  for (const t of texte) {
    const ohne = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohne)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
  // Level-Ids bleiben (Fortschritt hängt daran); die neue Id ist eindeutig, steht im Kurs vor Laser X
  const ids = INTERFERENZ_LEVEL.map((l) => l.id);
  for (const alt of ["interferenz-1-muster", "interferenz-2-vorhersage-g", "interferenz-3-vorhersage-lambda", "interferenz-4-vorhersage-N", "interferenz-5-gitter", "interferenz-6-zeiger-maximum", "interferenz-7-zeiger-minimum", "interferenz-8-laser-x", "interferenz-9-fehlersuche-gitter", "interferenz-10-weisslicht", "interferenz-11-einzelspalt-breite", "interferenz-12-einzelspalt-lambda", NEU]) if (!ids.includes(alt)) fail(w, `Level-id ${alt} fehlt`);
  if (new Set(ids).size !== ids.length) fail(w, "Level-ids doppelt");
  // Die beiden ersten Level der Liste sind die Messlevel, auf die sim.selftest.ts zugreift (welle.selftest.ts: [l1, l2])
  if (ids[0] !== "interferenz-5-gitter" || ids[1] !== "interferenz-8-laser-x") fail(w, "Reihenfolge der ersten beiden Level in INTERFERENZ_LEVEL geändert");
  void abstandAblesen;
}
