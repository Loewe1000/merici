// Simulierte Spieler für den Taktbahnhof (nur für die Tests): Rundenlänge, Raten, Probieren, Zeitgrenzen.
// Zeitmodell: je Waggon kommt 1 s für Animation und Nachrücken dazu. Typen: A „2 s je Waggon“, B „4 s“, C „6 s, nie falsch“,
// D „4 s, 20 Prozent Fehlgriffe“, L „langsames Kind: 12 s je Waggon, nie falsch“, E „rät zufällig“, F „steckt in jedem Zug fest“,
// R „rät, nimmt nach Orakel oder vier Fehlgriffen zurück“.
import {
  ARTEN, LOESUNG_NACH, aktuellerZug, gleisInfo, lagerIds, lege, letzterZurueck, loesungZeigen, pruefe, tick, waggon, weiter, zufall, neuesSpiel,
  type Meldung, type Stand, type Stufe, type Variante,
} from "./taktbahnhof";

export type Typ = "A" | "B" | "C" | "D" | "E" | "F" | "L";

export interface Lauf {
  sekunden: number;
  punkte: number;
  geschafft: boolean;
  leerfahrten: number;
  fehlerfrei: boolean;
  puenktlich: boolean;
  /** Anzahl Waggons, die insgesamt gelegt werden mussten */
  waggons: number;
  stand: Stand;
}

const SEKUNDEN: Partial<Record<Typ, number>> = { A: 2, B: 4, C: 6, D: 4, L: 12 };

export interface Verlauf {
  stand: Stand;
  sekunden: number;
  meldungen: Meldung[];
}

function ergebnisAus(v: Verlauf, waggons: number): Lauf {
  const s = v.stand;
  return {
    sekunden: v.sekunden, punkte: s.punkte, geschafft: s.ergebnis === "geschafft", leerfahrten: s.leerfahrten, fehlerfrei: s.punkte === 0,
    puenktlich: s.konfig.fahrplan && !s.spaet && s.leerfahrten === 0, waggons, stand: s,
  };
}

const gesamtWaggons = (s: Stand) => s.zuege.reduce((x, z) => x + z.waggons.length, 0);

/** Zeit vergehen lassen und das Ergebnis (Leerfahrt in Stufe 3) übernehmen */
function vergeht(v: Verlauf, ms: number) {
  const r = tick(v.stand, ms);
  v.stand = r.stand;
  if (r.meldung) v.meldungen.push(r.meldung);
}

function fuehre(v: Verlauf, r: { stand: Stand; meldung?: Meldung }) {
  v.stand = r.stand;
  if (r.meldung) v.meldungen.push(r.meldung);
}

const fertig = (v: Verlauf) => v.stand.phase === "ende";

/** Spielt die Musterlösung mit gleichmäßigem Tempo (Typen A, B, C, D, L) */
function musterSpieler(typ: Typ, v: Verlauf, rnd: () => number) {
  const t = SEKUNDEN[typ]!;
  while (!fertig(v)) {
    const z = aktuellerZug(v.stand);
    for (let g = 0; g < z.muster.length && !fertig(v); g++) {
      for (const id of z.muster[g]) {
        if (v.stand.phase !== "legen") break;
        if (typ === "D" && rnd() < 0.2) {
          // Fehlgriff: ein Waggon, der hier nicht passt
          const gi = gleisInfo(v.stand, g);
          const falsch = lagerIds(v.stand).find((w) => pruefe(gi.takt, gi.p, gi.pausen, ARTEN[waggon(v.stand, w).art]) !== null);
          vergeht(v, t * 1000);
          v.sekunden += t;
          if (falsch !== undefined && v.stand.phase === "legen") fuehre(v, lege(v.stand, falsch, g));
          if (fertig(v)) return;
        }
        vergeht(v, t * 1000);
        v.sekunden += t + 1;
        if (v.stand.phase !== "legen") break;
        fuehre(v, lege(v.stand, id, g));
        if (fertig(v)) return;
      }
    }
    if (v.stand.phase === "fahrt" || v.stand.phase === "loesung") v.stand = weiter(v.stand);
  }
}

/** Typ F: legt nichts, wartet auf „Lösung zeigen“ */
function festSpieler(v: Verlauf) {
  while (!fertig(v)) {
    vergeht(v, LOESUNG_NACH);
    v.sekunden += LOESUNG_NACH / 1000;
    if (v.stand.phase === "legen") fuehre(v, loesungZeigen(v.stand));
    v.sekunden += 3;
    if (v.stand.phase === "loesung") v.stand = weiter(v.stand);
  }
}

/** Typ E: legt zufällige Waggons auf zufällige Gleise und nimmt hin und wieder zurück */
function ratSpieler(v: Verlauf, rnd: () => number) {
  let schritte = 0;
  while (!fertig(v)) {
    if (v.stand.phase === "fahrt" || v.stand.phase === "loesung") { v.stand = weiter(v.stand); schritte = 0; continue; }
    if (++schritte > 500) {
      vergeht(v, LOESUNG_NACH);
      fuehre(v, loesungZeigen(v.stand));
      schritte = 0;
      continue;
    }
    vergeht(v, 3000);
    v.sekunden += 3;
    if (v.stand.phase !== "legen") continue;
    if (rnd() < 0.12) { fuehre(v, letzterZurueck(v.stand)); continue; }
    const lager = lagerIds(v.stand);
    if (lager.length === 0) { fuehre(v, letzterZurueck(v.stand)); continue; }
    fuehre(v, lege(v.stand, lager[Math.floor(rnd() * lager.length)], Math.floor(rnd() * v.stand.gleise.length)));
  }
}

/** Typ R: rät Waggon und Gleis, nimmt nach der Orakel-Meldung oder nach vier Fehlgriffen in Folge den letzten Waggon zurück */
function raterMitRuecknahme(v: Verlauf, rnd: () => number) {
  let fehl = 0;
  let schritte = 0;
  while (!fertig(v)) {
    if (v.stand.phase === "fahrt" || v.stand.phase === "loesung") { v.stand = weiter(v.stand); fehl = 0; schritte = 0; continue; }
    vergeht(v, 3000);
    v.sekunden += 3;
    if (v.stand.phase !== "legen") continue;
    if (++schritte > 400) { vergeht(v, LOESUNG_NACH); fuehre(v, loesungZeigen(v.stand)); schritte = 0; continue; }
    const lager = lagerIds(v.stand);
    if (lager.length === 0 || fehl >= 4) { fuehre(v, letzterZurueck(v.stand)); fehl = 0; continue; }
    const vorher = v.stand.punkte;
    const r = lege(v.stand, lager[Math.floor(rnd() * lager.length)], Math.floor(rnd() * v.stand.gleise.length));
    fuehre(v, r);
    fehl = v.stand.punkte > vorher ? fehl + 1 : 0;
    if (r.meldung?.text.startsWith("Mit dem Rest") && v.stand.phase === "legen") { fuehre(v, letzterZurueck(v.stand)); fehl = 0; }
  }
}

/** Probierer: legt jeden Waggon der Reihe nach auf das erste offene Gleis, liest den Haken, nimmt bei Sackgasse zurück (Tiefensuche) */
function probierSpieler(v: Verlauf, mitOrakel: boolean) {
  let schutz = 0;
  const versucht = new Set<string>();
  while (!fertig(v) && schutz++ < 4000) {
    if (v.stand.phase === "fahrt" || v.stand.phase === "loesung") { v.stand = weiter(v.stand); versucht.clear(); continue; }
    const s = v.stand;
    const g = s.gleise.findIndex((_, i) => !gleisInfo(s, i).voll);
    if (g < 0) { v.stand = weiter(s); continue; }
    const key = `${s.nr}|${JSON.stringify(s.gleise)}`;
    const lager = lagerIds(s);
    const gesehen = new Set<string>();
    const kandidat = lager.find((id) => {
      const art = waggon(s, id).art;
      if (gesehen.has(art) || versucht.has(`${key}|${art}`)) return false;
      gesehen.add(art);
      return true;
    });
    vergeht(v, 3000);
    v.sekunden += 3;
    if (v.stand.phase !== "legen") continue;
    if (kandidat === undefined) { fuehre(v, letzterZurueck(s)); continue; }
    versucht.add(`${key}|${waggon(s, kandidat).art}`);
    const r = lege(s, kandidat, g);
    fuehre(v, r);
    if (mitOrakel && r.meldung?.text.startsWith("Mit dem Rest")) fuehre(v, letzterZurueck(v.stand));
  }
}

export function simuliere(typ: Typ | "P" | "PO" | "R", variante: Variante, stufe: Stufe, seed: number): Lauf {
  const rnd = zufall(seed * 7919 + 13);
  const stand = neuesSpiel(variante, stufe, zufall(seed));
  const v: Verlauf = { stand, sekunden: 0, meldungen: [] };
  const n = gesamtWaggons(stand);
  if (typ === "F") festSpieler(v);
  else if (typ === "E") ratSpieler(v, rnd);
  else if (typ === "R") raterMitRuecknahme(v, rnd);
  else if (typ === "P") probierSpieler(v, false);
  else if (typ === "PO") probierSpieler(v, true);
  else musterSpieler(typ, v, rnd);
  return ergebnisAus(v, n);
}
