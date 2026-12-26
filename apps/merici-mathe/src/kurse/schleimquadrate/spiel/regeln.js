// Regeln der Schleimquadrate: Kammern, Spalten, Platten, Geräte. Ohne DOM und three.js.
//
// Labor: { gitter: [b, h], ort: [[spalte, zeile] je Kammer], spalten: [{ a, b, breite }],
//          aus: { k, ort, breite }, platten: [{ k, seite }], geraete: [{ k, art }], schleime: [{ k, a }], robo: [spalte, zeile] }
// Breite: Zahl mit höchstens einer Nachkommastelle oder [2, 5] für 2√5. Fläche: Zahl in cm².
// Stand: { f: Fläche je Kammer (0 = leer), an: eingerastete Platten (Bits), leer: benutzte Geräte (Bits), raus: Fläche draußen }

/** Quadrat einer Breite, genau: 5.2 → 27.04, [2, 5] → 20 */
export const quadrat = (b) => (Array.isArray(b) ? b[0] * b[0] * b[1] : Math.round(b * 10) ** 2 / 100);
export const laenge = (b) => Math.sqrt(quadrat(b));
export const seite = (a) => Math.sqrt(a);
/** Ein Schleim passt durch, wenn seine Seite nicht länger ist als der Spalt breit */
export const passt = (a, breite) => a <= quadrat(breite) + 1e-9;
/** Eine Platte rastet ein, wenn der Schleim sie ganz bedeckt */
export const drueckt = (a, s) => a >= quadrat(s) - 1e-9;
export const GERAET = { pumpe: (a) => a * 4, messer: (a) => a / 2 };
export const PLOPPS = 3; // beim dritten ist die Flucht vorbei

export const anfang = (lab) => {
  const f = lab.ort.map(() => 0);
  for (const s of lab.schleime) f[s.k] = s.a;
  return { f, an: 0, leer: 0, raus: 0 };
};
export const offen = (lab, st) => st.an === (1 << lab.platten.length) - 1;
export const DRAUSSEN = -1;
/** Spalten einer Kammer: [{ nach (Kammer oder DRAUSSEN), breite, nr }] */
export function nachbarn(lab, k) {
  const l = [];
  lab.spalten.forEach((s, nr) => {
    if (s.a === k) l.push({ nach: s.b, breite: s.breite, nr });
    if (s.b === k) l.push({ nach: s.a, breite: s.breite, nr });
  });
  if (lab.aus.k === k) l.push({ nach: DRAUSSEN, breite: lab.aus.breite, nr: lab.spalten.length });
  return l;
}

/**
 * Schleim aus Kammer `von` nach `nach` (Kammer oder DRAUSSEN). Ändert den Stand nicht.
 * art: "nichts" (keine Verbindung), "zu" (Ausgang noch verschlossen), "steckt", "zug"
 * Bei "zug": st (neuer Stand), dazu (Fläche, mit der er verschmolz), geraet, platte (Nummer, eben eingerastet), nurFast (Platte nicht bedeckt)
 */
export function zug(lab, st, von, nach, glaube = passt) {
  const a = st.f[von],
    w = a && nachbarn(lab, von).find((x) => x.nach === nach);
  if (!w) return { art: "nichts" };
  const e = { von, nach, a, breite: w.breite, nr: w.nr };
  if (nach === DRAUSSEN && !offen(lab, st)) return { ...e, art: "zu" };
  if (!glaube(a, w.breite, w.nr)) return { ...e, art: "steckt" };
  const f = [...st.f];
  f[von] = 0;
  if (nach === DRAUSSEN) return { ...e, art: "zug", danach: a, st: { ...st, f, raus: a } };
  const dazu = f[nach],
    g = lab.geraete.findIndex((x, i) => x.k === nach && !(st.leer & (1 << i)));
  let neu = a + dazu;
  if (g >= 0) neu = GERAET[lab.geraete[g].art](neu);
  f[nach] = neu;
  const p = lab.platten.findIndex((x, i) => x.k === nach && !(st.an & (1 << i))),
    rastet = p >= 0 && drueckt(neu, lab.platten[p].seite);
  return {
    ...e,
    art: "zug",
    dazu,
    danach: neu,
    geraet: g < 0 ? null : g,
    platte: rastet ? p : null,
    nurFast: p >= 0 && !rastet ? p : null,
    st: { f, an: rastet ? st.an | (1 << p) : st.an, leer: g < 0 ? st.leer : st.leer | (1 << g), raus: 0 },
  };
}
export const zuege = (lab, st) => st.f.flatMap((a, k) => (a ? nachbarn(lab, k).map((n) => [k, n.nach]) : []));
export const schluessel = (st) => st.f.join() + "|" + st.an + "|" + st.leer;

/**
 * Kürzester Weg ins Freie: Liste von [von, nach] oder null. glaube(a, breite, nr): was der Löser für passend hält.
 * zusammen: wie er sich Verschmelzen vorstellt (für Kinder mit Fehlvorstellung). grenze: höchstens so viele Züge
 */
export function loese(lab, st, { glaube = passt, grenze = 24, zusammen = null } = {}) {
  if (st.raus) return [];
  const start = schluessel(st),
    herkunft = new Map([[start, null]]);
  let schicht = [st];
  for (let t = 0; t < grenze && schicht.length; t++) {
    const neu = [];
    for (const s of schicht)
      for (const [von, nach] of zuege(lab, s)) {
        const e = zug(lab, s, von, nach, glaube);
        if (e.art !== "zug") continue;
        if (zusammen && e.dazu) {
          e.st.f[nach] = zusammen(e.a, e.dazu);
          const p = lab.platten.findIndex((x) => x.k === nach);
          if (p >= 0 && drueckt(e.st.f[nach], lab.platten[p].seite)) e.st.an |= 1 << p;
        }
        if (e.st.raus) {
          const weg = [[von, nach]];
          for (let h = herkunft.get(schluessel(s)); h; h = herkunft.get(h.k)) weg.unshift(h.z);
          return weg;
        }
        const k = schluessel(e.st);
        if (herkunft.has(k)) continue;
        herkunft.set(k, { k: schluessel(s), z: [von, nach] });
        neu.push(e.st);
      }
    schicht = neu;
  }
  return null;
}
/** Nichts passt mehr irgendwo durch */
export const festgefahren = (lab, st) => zuege(lab, st).every(([v, n]) => zug(lab, st, v, n).art !== "zug");
export function spiele(lab, weg, st = anfang(lab)) {
  const l = [];
  for (const [v, n] of weg) {
    const e = zug(lab, st, v, n);
    l.push(e);
    if (e.art !== "zug") break;
    st = e.st;
  }
  return l;
}
/** Läuft im Weg ein Schleim ohne Anlass dahin zurück, wo er gerade war? */
export function hinUndHer(lab, weg) {
  let besucht = new Map(); // Kammer → Kammern seit dem letzten Ereignis dieses Schleims
  for (const e of spiele(lab, weg)) {
    const spur = [...(besucht.get(e.von) ?? []), e.von];
    besucht.delete(e.von);
    if (spur.includes(e.nach) && !e.dazu) return true;
    besucht.set(e.nach, e.dazu || e.platte !== null || e.geraet !== null ? [] : spur);
  }
  return false;
}
