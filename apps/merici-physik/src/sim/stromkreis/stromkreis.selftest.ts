// Selbsttest des Stromkreis-Labors: alle 512 Schaltungen gegen Knoten- und Maschenregel, bekannte Werte, Kurzschluss, Teilchenbild (gleicher Fluss
// vor und hinter jedem Bauteil), Level (Musterlösung, weitere Lösungen, Start nicht schon gelöst) und Texte.
import { levelStart, pruefeLevel, pruefeMusterloesung } from "../kern/kurs";
import { STROMKREIS, statusText } from "./def";
import { DICHTE, N_STUETZ, dichte, ortVon, summen } from "./gas";
import { STROMKREIS_LEVEL } from "./kurs";
import { baueLauf } from "./lauf";
import { DRAHT, ENDEN, HOEHE, K, LAMPE, LEER, PLAETZE, REAL, START, WIDERSTAND, helligkeit, kennzahlen, loese, normalisiere, stufe, type Knoten, type StromZustand } from "./physik";

type Fail = (where: string, message: string) => void;
const nah = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol;
const zst = (platz: readonly number[], schalter = true): StromZustand => normalisiere({ ...START, schalter, platz1: platz[0]!, platz2: platz[1]!, platz3: platz[2]!, platz4: platz[3]! });
const alle = (): StromZustand[] => Array.from({ length: 512 }, (_, n) => zst([n & 3, (n >> 2) & 3, (n >> 4) & 3, (n >> 6) & 3], n >= 256));

export function runStromkreisSelftest(fail: Fail) {
  const w = "Stromkreis-Labor";
  netz(fail, w); regeln(fail, w); teilchen(fail, w); level(fail, w); texte(fail, w);
}

function netz(fail: Fail, w: string) {
  const pruefe = (name: string, z: StromZustand, iGes: number, u: Partial<Record<1 | 2 | 3 | 4, number>>) => {
    const e = loese(z);
    if (!nah(e.iGesamt, iGes, 1e-4)) fail(w, `${name}: Gesamtstrom ${e.iGesamt} statt ${iGes}`);
    for (const [p, soll] of Object.entries(u)) { const ist = e.platz[Number(p) as 1].u; if (!nah(ist, soll)) fail(w, `${name}: Platz ${p} hat ${ist} V statt ${soll} V`); }
  };
  pruefe("eine Lampe", zst([DRAHT, LAMPE, LEER, LEER]), 0.3, { 2: 6 });
  pruefe("zwei Lampen in Reihe", zst([LAMPE, LAMPE, LEER, LEER]), 0.15, { 1: 3, 2: 3 });
  pruefe("zwei Lampen parallel", zst([DRAHT, LAMPE, DRAHT, LAMPE]), 0.6, { 2: 6, 4: 6 });
  pruefe("Lampe und Widerstand in Reihe", zst([WIDERSTAND, LAMPE, LEER, LEER]), 0.1, { 1: 4, 2: 2 });
  pruefe("drei Lampen in Reihe", zst([LAMPE, LEER, LAMPE, LAMPE]), 0.1, { 1: 2, 3: 2, 4: 2 });
  pruefe("Lampe vor zwei parallelen Lampen", zst([LAMPE, LAMPE, DRAHT, LAMPE]), 0.2, { 1: 4, 2: 2, 4: 2 });
  // offener Schalter: volle Spannung am Schalter, keine an der Lampe
  const offen = loese(zst([DRAHT, LAMPE, LEER, LEER], false));
  if (offen.iGesamt !== 0 || !nah(offen.v.P!, 6) || !nah(offen.v.A!, 0)) fail(w, "offener Schalter: 6 V müssen am Schalter liegen");
  // Lücke hinter der Lampe: Die Lampe liegt ganz am Pluspol, ohne Strom und ohne Spannung
  const luecke = loese(zst([LAMPE, LEER, LEER, LEER]));
  if (luecke.iGesamt !== 0 || !nah(luecke.v.B!, 6) || luecke.v.C !== null) fail(w, "Lücke: B am Pluspol, C ohne Verbindung");
  const kurz = loese(zst([DRAHT, DRAHT, DRAHT, LAMPE]));
  if (!kurz.kurzschluss || kurz.iGesamt !== 0 || !nah(kurz.v.Q!, 6) || !nah(kurz.v.P!, 0)) fail(w, "Kurzschluss: Sicherung muss trennen, die Batterie behält 6 V");
}

function regeln(fail: Fail, w: string) {
  for (const z of alle()) {
    const e = loese(z), name = [z.schalter, z.platz1, z.platz2, z.platz3, z.platz4].join();
    const v = (k: Knoten) => e.v[k];
    if (!nah(v("Q")! - v("M")!, K.U)) fail(w, `${name}: Batterie hält ihre Spannung nicht`);
    // Knotenregel an A, B, C, M
    const i = (p: 1 | 2 | 3 | 4) => e.platz[p].i;
    if (!nah(i(1), e.iGesamt, 1e-6) || !nah(i(1), i(2) + i(3), 1e-6) || !nah(i(3), i(4), 1e-6) || !nah(i(2) + i(4), e.iGesamt, 1e-6)) fail(w, `${name}: Knotenregel verletzt`);
    if (PLAETZE.some((p) => i(p) < -1e-9)) fail(w, `${name}: Strom läuft falsch herum`);
    // Ohmsches Gesetz und Energie: Batterie gibt ab, was die Bauteile umsetzen
    for (const p of PLAETZE) { const t = e.platz[p], r = t.teil === LAMPE ? K.rLampe : t.teil === WIDERSTAND ? K.rWiderstand : null; if (r && !nah(t.u, r * t.i, 1e-6)) fail(w, `${name}: U = R · I verletzt an Platz ${p}`); }
    const p = PLAETZE.reduce((s, q) => s + e.platz[q].p, 0);
    if (!nah(p, K.U * e.iGesamt, 2e-3)) fail(w, `${name}: Leistung ${p} statt ${K.U * e.iGesamt}`);
    if (Math.abs(e.iGesamt) > K.iSicherung) fail(w, `${name}: Strom über der Sicherung`);
    // Die Reihenfolge in einer Reihenschaltung ist egal
    if (z.platz3 === LEER || z.platz4 === LEER) {
      const t = loese(normalisiere({ ...z, platz1: z.platz2, platz2: z.platz1 }));
      if (!nah(t.iGesamt, e.iGesamt, 1e-6)) fail(w, `${name}: Vertauschen ändert den Strom`);
    }
  }
  if (helligkeit(1.8) !== 1 || helligkeit(0) !== 0 || !(helligkeit(0.45) > helligkeit(0.2))) fail(w, "Helligkeit");
  if (stufe(0, 0) !== 1 || stufe(6, 0) !== 0 || stufe(6, 1) !== 1 || stufe(null, 0) !== 0.5) fail(w, "Druck: Minuspol hoch, Pluspol niedrig, Potenzial umgekehrt");
}

function teilchen(fail: Fail, w: string) {
  const su = new Float32Array(N_STUETZ + 1);
  if (!(dichte(1) > dichte(0.5) && dichte(0.5) === DICHTE && dichte(0) > 0)) fail(w, "Dichte wächst nicht mit dem Druck");
  // Rechnet der Fluss (Dichte mal Geschwindigkeit) überall gleich? Lampe: Druck fällt von 1 auf 0, in der Mitte eng
  const n = summen((s) => dichte(1 - s) * (s > 0.3 && s < 0.7 ? 0.35 : 1), 0.18, su);
  if (!Number.isInteger(n) || !nah(su[N_STUETZ]!, n, 1e-3)) fail(w, "Teilchenzahl eines Leiterstücks muss ganz sein");
  for (const c of [0, 1.5, n / 2, n - 0.01]) {
    const s = ortVon(c, su), k = Math.min(N_STUETZ - 1, Math.floor(s * N_STUETZ));
    const zurueck = su[k]! + (su[k + 1]! - su[k]!) * (s * N_STUETZ - k);
    if (!nah(zurueck, c, 1e-2)) fail(w, `Ort und Teilchenzahl passen nicht zusammen (${c}, ${zurueck})`);
  }
  // Zahl der Teilchen, die in fester Zeit eine Stelle überqueren: vorn wie hinten
  const kreuzt = (ort: number) => { let z = 0; for (let i = -40; i < n; i++) { const vor = i >= 0 && ortVon(i + 0.5, su) >= ort, nach = i + 20 + 0.5 >= 0 && (i + 20.5 >= n || ortVon(i + 20.5, su) >= ort); if (!vor && nach) z++; } return z; };
  // Lauf: Vor und hinter jedem Bauteil gleich viel Zufluss wie Abfluss, in jeder Schaltung (alle Darstellungen lesen denselben Lauf)
  for (const z of alle()) {
    const f = baueLauf(z, { loseUnten: false }).fluss.map((x) => x.soll);
    if (!nah(f[0]!, -f[1]!, 1e-6) || !nah(f[1]!, f[2]!, 1e-6) || !nah(f[2]!, f[3]! + f[4]!, 1e-6) || !nah(f[4]!, f[5]!, 1e-6) || !nah(f[7]!, f[0]! * -1, 1e-6) || !nah(f[6]!, f[5]!, 1e-6)) { fail(w, `Fluss der Teilchen passt nicht zusammen: ${f.join()}`); break; }
  }
  if (normalisiere({ design: 9 }).design !== 4 || normalisiere({}).design !== START.design) fail(w, "Entwurf der Darstellung");
  if (kreuzt(0.1) !== kreuzt(0.5) || kreuzt(0.1) !== kreuzt(0.9)) fail(w, `Fluss vor, in und hinter der Lampe: ${kreuzt(0.1)}, ${kreuzt(0.5)}, ${kreuzt(0.9)}`);
}

function level(fail: Fail, w: string) {
  for (const l of STROMKREIS_LEVEL) {
    const start = levelStart(STROMKREIS, l);
    const m = pruefeMusterloesung(l, STROMKREIS);
    if (!m.ok) fail(w, `${l.id}: Musterlösung (${m.meldung})`);
    if (l.ziel.typ === "zustand" && pruefeLevel(l, STROMKREIS, { zustand: start }).ok) fail(w, `${l.id}: Start ist schon gelöst`);
    if (l.ziel.typ === "vorhersage" && pruefeLevel(l, STROMKREIS, { zustand: start, wahl: 1, begruendung: 1 }).ok) fail(w, `${l.id}: ohne Versuch gelöst`);
  }
  // „Es gibt mehrere Lösungen“: zählen, und keine hat einen Kurzschluss
  const l2 = STROMKREIS_LEVEL[1]!;
  const loesungen = alle().filter((z) => pruefeLevel(l2, STROMKREIS, { zustand: { ...levelStart(STROMKREIS, l2), schalter: z.schalter, platz1: z.platz1, platz2: z.platz2, platz3: z.platz3, platz4: z.platz4 } }).ok);
  if (loesungen.length < 4) fail(w, `${l2.id}: nur ${loesungen.length} Lösungen`);
  if (loesungen.some((z) => kennzahlen(z).kurzschluss)) fail(w, `${l2.id}: Lösung mit Kurzschluss`);
  if (normalisiere({ modell: HOEHE, modelle: 3 }).modell !== REAL) fail(w, "gesperrte Ansicht lässt sich wählen");
}

function texte(fail: Fail, w: string) {
  const t: string[] = [...alle().map(statusText), ...STROMKREIS.daten!.absaetze, ...STROMKREIS.erklaerung!.absaetze, ...STROMKREIS.regler.map((r) => r.name)];
  const sammle = (x: unknown): void => { if (typeof x === "string") t.push(x); else if (x && typeof x === "object") Object.values(x).forEach(sammle); };
  sammle(STROMKREIS_LEVEL);
  for (const s of new Set(t)) if (/[—–]| - |"/.test(s)) fail(w, `Zeichen im Text: ${s}`);
  for (const [a, b] of Object.values(ENDEN)) if (a === b) fail(w, "Platz mit gleichen Enden");
}
