// Regeln der Zirkusfähre: ohne DOM und three.js. Massen stehen in der kleinen Einheit (kg oder g), immer als ganze Zahl.
import { wuerfel } from "../../spielwerk/zufall.js";

/** gross = 1000 · klein */
export const EINHEIT = { t: { gross: "t", klein: "kg" }, kg: { gross: "kg", klein: "g" } };
export const PLAETZE = 6; // je Seite

/**
 * Tiere mit den Massen, die sie samt Kiste haben können. Die Spannen sind weit und überlappen sich:
 * Das Tier hilft beim Lesen des Zettels (eine Ziege wiegt keine Tonne), ersetzt es aber nicht.
 */
export const TIERE = {
  t: { elefant: [1200, 2400], nilpferd: [900, 1900], giraffe: [600, 1300], kamel: [400, 950], zebra: [250, 600], loewe: [150, 350], affe: [50, 150] },
  kg: { katze: [1500, 2400], hase: [900, 1900], ente: [700, 1300], igel: [500, 950], papagei: [250, 600], maus: [50, 250] },
};

/** „1 t 50 kg“, „0,85 t“, „900 kg“ → Masse in der kleinen Einheit */
export function lies(text, einheit) {
  const { gross, klein } = EINHEIT[einheit];
  let m = 0;
  for (const [, z, e] of text.matchAll(/([\d,]+)\s*([a-z]+)/g)) {
    if (e !== gross && e !== klein) throw new Error("Einheit " + e + " in " + text);
    m += Number(z.replace(",", ".")) * (e === gross ? 1000 : 1);
  }
  return Math.round(m);
}
/** Masse als Frachtzettel. form: "klein" (850 kg), "gemischt" (1 t 50 kg), "komma" (0,85 t) */
export function zettel(m, form, einheit) {
  const { gross, klein } = EINHEIT[einheit],
    g = Math.floor(m / 1000),
    k = m % 1000;
  if (form === "komma") return String(m / 1000).replace(".", ",") + " " + gross;
  if (form === "gemischt" && g) return g + " " + gross + (k ? ` ${k} ${klein}` : "");
  return m + " " + klein;
}
export const kiste = ([tier, text], einheit) => ({ tier, text, m: lies(text, einheit) });

/** Level → Lage. Zufallslevel brauchen eine Saat. */
export function baueLage(level, saat = 1) {
  if (level.zufall) return zufallslage(saat);
  return {
    einheit: level.einheit,
    kisten: level.kisten.map((k) => kiste(k, level.einheit)),
    grenzen: level.grenzen,
    ziel: level.ziel,
    skala: level.skala ?? "zahlen",
  };
}

/** Erlaubter Unterschied, wenn n Tiere an Bord sind */
export function grenze(lage, n) {
  let g = lage.grenzen[0][1];
  for (const [ab, wert] of lage.grenzen) if (n >= ab) g = wert;
  return g;
}
/** Nächste Senkung nach n Tieren: { ab, wert } oder null */
export function naechsteGrenze(lage, n) {
  const g = lage.grenzen.find(([ab]) => ab > n);
  return g ? { ab: g[0], wert: g[1] } : null;
}

/** Was für den nächsten Zug gilt, wenn `dazu` Kisten einsteigen: Es zählen die Tiere, die danach an Bord sind */
export function grenzeDanach(lage, st, dazu = 1) {
  const n = anBord(st) + Math.min(Math.max(1, dazu), st.steg.filter((k) => k !== null).length);
  return { n, wert: grenze(lage, n), sinkt: grenze(lage, n) < grenze(lage, anBord(st)) };
}

const summe = (lage, liste) => liste.reduce((s, i) => s + lage.kisten[i].m, 0);
export function beginn(lage) {
  return { links: [], rechts: [], steg: [0, lage.kisten.length > 1 ? 1 : null], naechste: 2, gekippt: false };
}
export const anBord = (st) => st.links.length + st.rechts.length;
/** Wie viel mehr liegt auf der schwereren Seite? */
export function lagebild(lage, st) {
  const l = summe(lage, st.links),
    r = summe(lage, st.rechts);
  return { l, r, unterschied: Math.abs(l - r), schwerer: l > r ? "links" : r > l ? "rechts" : null, grenze: grenze(lage, anBord(st)) };
}
/** Zug: { links: Platz am Steg oder null, rechts: ebenso }. Gibt den Grund zurück, warum er nicht geht, sonst null. */
export function verboten(lage, st, zug) {
  const w = ["links", "rechts"].filter((s) => zug[s] != null);
  if (st.gekippt || !w.length) return "leer";
  if (zug.links === zug.rechts) return "leer";
  for (const s of w) {
    if (st.steg[zug[s]] == null) return "leer";
    if (st[s].length >= PLAETZE) return "voll";
  }
  return null;
}
/** Führt den Zug aus: neuer Stand (der alte bleibt, wie er ist) mit der Rechnung dazu */
export function einsteigen(lage, st, zug) {
  const vorher = lagebild(lage, st),
    neu = { links: [...st.links], rechts: [...st.rechts], steg: [...st.steg], naechste: st.naechste, gekippt: false },
    dazu = {};
  for (const s of ["links", "rechts"]) {
    if (zug[s] == null) continue;
    dazu[s] = st.steg[zug[s]];
    neu[s].push(dazu[s]);
    neu.steg[zug[s]] = null;
  }
  for (let p = 0; p < 2; p++) if (neu.steg[p] === null && neu.naechste < lage.kisten.length) neu.steg[p] = neu.naechste++;
  const b = lagebild(lage, neu);
  neu.gekippt = b.unterschied > b.grenze;
  return { stand: neu, ...b, gekippt: neu.gekippt, rechnung: rechnung(lage, vorher, dazu, b) };
}
/**
 * Vom alten zum neuen Unterschied: schwerere Seite minus leichtere.
 * { plus: [{ text, m }], minus: [...], unterschied }. Der alte Unterschied zählt auf der Seite mit, die vorher schwerer war.
 */
function rechnung(lage, vorher, dazu, b) {
  const { klein } = EINHEIT[lage.einheit],
    teile = { links: [], rechts: [] };
  const alt = { text: vorher.unterschied + " " + klein, m: vorher.unterschied, alt: true };
  if (vorher.schwerer) teile[vorher.schwerer].push(alt);
  for (const s of ["links", "rechts"]) if (dazu[s] != null) teile[s].push({ text: lage.kisten[dazu[s]].text, m: lage.kisten[dazu[s]].m });
  const oben = b.schwerer ?? (teile.links.length ? "links" : "rechts");
  if (!vorher.schwerer && vorher.l) teile[oben].unshift(alt); // gleich schwer: 0 kg vorher
  return { plus: teile[oben], minus: teile[oben === "links" ? "rechts" : "links"], unterschied: b.unterschied };
}

/** Alle Züge, die es gibt (auch die, bei denen die Fähre kippt) */
export function zuege(lage, st) {
  const l = [];
  for (const z of [{ links: 0 }, { links: 1 }, { rechts: 0 }, { rechts: 1 }, { links: 0, rechts: 1 }, { links: 1, rechts: 0 }])
    if (!verboten(lage, st, z)) l.push(z);
  return l;
}

const haltbar = (lage, st) => zuege(lage, st).filter((z) => !einsteigen(lage, st, z).gekippt);
/** Das Ziel fehlt noch und jeder Zug kippt */
export const festgefahren = (lage, st) => anBord(st) < lage.ziel && !haltbar(lage, st).length;
/** Der Zug, der die Grenze am wenigsten verfehlt (oder am weitesten darunter bleibt), schon ausgeführt */
export function knappsterZug(lage, st) {
  return zuege(lage, st)
    .map((z) => einsteigen(lage, st, z))
    .reduce((a, b) => (a && a.unterschied - a.grenze <= b.unterschied - b.grenze ? a : b), null);
}
/** Mit wie vielen Tieren an Bord war das Ziel zuletzt noch zu schaffen? verlauf: alle Stände der Fahrt der Reihe nach */
export function letzteGelegenheit(lage, verlauf) {
  const st = verlauf.findLast((s) => !s.gekippt && besteFahrt(lage, s).n >= lage.ziel);
  return st ? anBord(st) : 0;
}

/**
 * Meiste Tiere, die heil an Bord kommen können, wenn man die ganze Schlange kennt. Mit Zugfolge.
 * sicht: nur so viele Kisten der Schlange zählen (für den Musterspieler, der nur bis zur nächsten Kiste sieht)
 */
export function besteFahrt(lage, st = beginn(lage), sicht = lage.kisten.length) {
  const sicht2 = { ...lage, kisten: lage.kisten.slice(0, sicht) },
    memo = new Map();
  const suche = (s) => {
    const b = lagebild(sicht2, s),
      k =
        [...s.steg]
          .map((x) => x ?? -1)
          .sort((x, y) => x - y)
          .join() +
        "|" +
        s.naechste +
        "|" +
        (b.l - b.r) +
        "|" +
        s.links.length;
    if (memo.has(k)) return memo.get(k);
    let best = { n: anBord(s), folge: [] };
    for (const z of zuege(sicht2, s)) {
      const e = einsteigen(sicht2, s, z);
      if (e.gekippt) continue;
      const w = suche(e.stand);
      if (w.n > best.n) best = { n: w.n, folge: [z, ...w.folge] };
    }
    memo.set(k, best);
    return best;
  };
  return suche({ ...st, naechste: Math.min(st.naechste, sicht) });
}

/**
 * Ein gutes Kind: rechnet richtig und sieht nur die Kisten am Steg und die nächste. Nimmt den Zug, nach dem am meisten Tiere
 * passen, bei Gleichstand den mit dem kleinsten Unterschied danach.
 * liest: wie es einen Zettel versteht (für Lesefehler), voraus: false = achtet nur auf den nächsten Zug
 */
export function gutesKind(lage, { liest = (k) => k.m, voraus = true } = {}) {
  const gelesen = { ...lage, kisten: lage.kisten.map((k) => ({ ...k, m: liest(k) })) };
  let st = beginn(lage);
  for (;;) {
    const b = lagebild(lage, st),
      sicht = Math.min(lage.kisten.length, st.naechste + 1),
      d = b.l - b.r;
    // Der Unterschied steht an der Skala, also rechnet auch ein Kind mit Lesefehlern vom richtigen Stand aus weiter
    const denk = { ...gelesen, kisten: [...gelesen.kisten.slice(0, sicht), { m: Math.abs(d) }] },
      kopf = {
        links: st.links.map(() => sicht + 1),
        rechts: st.rechts.map(() => sicht + 1),
        steg: st.steg,
        naechste: st.naechste,
        gekippt: false,
      };
    denk.kisten[sicht + 1] = { m: 0 };
    if (d > 0) kopf.links[0] = sicht;
    if (d < 0) kopf.rechts[0] = sicht;
    let best = null;
    for (const z of zuege(denk, kopf)) {
      const e = einsteigen({ ...denk, kisten: denk.kisten }, { ...kopf, naechste: 1e9 }, z);
      if (e.gekippt) continue;
      const nach = { ...e.stand, naechste: st.naechste };
      let n = anBord(nach);
      if (voraus) {
        for (let p = 0; p < 2; p++) if (nach.steg[p] === null && nach.naechste < sicht) nach.steg[p] = nach.naechste++;
        nach.naechste = 1e9;
        n = besteTiefe(denk, nach);
      }
      const w = n * 1e6 - e.unterschied;
      if (!best || w > best.w) best = { z, w };
    }
    if (!best) return { n: anBord(st), gekippt: false, stand: st };
    const e = einsteigen(lage, st, best.z);
    st = e.stand;
    if (e.gekippt) return { n: anBord(st) - 1, gekippt: true, stand: st };
    if (anBord(st) >= (lage.halt ?? 1e9)) return { n: anBord(st), gekippt: false, stand: st };
  }
}
function besteTiefe(lage, st) {
  let n = anBord(st);
  for (const z of zuege(lage, st)) {
    const e = einsteigen(lage, st, z);
    if (!e.gekippt) n = Math.max(n, besteTiefe(lage, e.stand));
  }
  return n;
}

/** Rechnet immer richtig, denkt aber nicht voraus: Anteil der Fahrten bis zum Ziel (0 bis 1) */
export const ohnePlan = (lage, n = 100, saat = 5) => irgendwie(lage, undefined, n, saat).ziel;

/** Schaut nur auf die Neigung: irgendeine Kiste auf die leichtere Seite, am Anfang eine auf jede. Hört am Ziel auf. */
export function nachNeigung(lage, saat, { art = "einzeln" } = {}) {
  const w = wuerfel(saat);
  let st = beginn(lage);
  while (anBord(st) < lage.ziel) {
    const b = lagebild(lage, st),
      da = [0, 1].filter((p) => st.steg[p] !== null);
    if (!da.length) break;
    let z;
    if (da.length === 2 && (!b.schwerer || art === "paare")) z = w.zahl() < 0.5 ? { links: 0, rechts: 1 } : { links: 1, rechts: 0 };
    else {
      const p = w.wahl(da),
        s = b.schwerer === "links" ? "rechts" : b.schwerer === "rechts" ? "links" : "links";
      z = { [s]: p };
      if (verboten(lage, st, z)) break;
    }
    if (verboten(lage, st, z)) break;
    const e = einsteigen(lage, st, z);
    st = e.stand;
    if (e.gekippt) return { n: anBord(st), gekippt: true };
  }
  return { n: anBord(st), gekippt: false };
}

/** Typische Lesefehler: „1 t 50 kg“ als 1,5 t, Nachkommastellen als kg („0,85 t“ → 85 kg, „0,9 t“ → 9 kg wird als 90 kg gelesen) */
export function falschGelesen(k, einheit) {
  const { gross } = EINHEIT[einheit],
    komma = k.text.match(/^(\d+),(\d+)/),
    misch = k.text.match(new RegExp(`^(\\d+) ${gross} (\\d+)`));
  if (misch) return Math.round(Number(misch[1] + "." + misch[2]) * 1000);
  if (komma) return Number(komma[1]) * 1000 + (komma[2].length === 1 ? Number(komma[2]) * 10 : Number(komma[2]));
  return k.m;
}
/** Der andere typische Fehler: Die Null fällt weg. „0,05 t“ und „50 kg“ hinter der Tonne werden zu 500 kg, „0,35 t“ bleibt richtig */
export function ohneNull(k, einheit) {
  const { gross } = EINHEIT[einheit],
    m = k.text.match(new RegExp(`^(\\d+),0*(\\d+)`)) ?? k.text.match(new RegExp(`^(\\d+) ${gross} (\\d+)`));
  return m ? Number(m[1] + "." + m[2]) * 1000 : k.m;
}
/** Wählt irgendeinen Zug, der nach dem Gelesenen hält. Anteile der Fahrten: { ziel, fest, gekippt } */
export function irgendwie(lage, liest = (k) => k.m, n = 200, saat = 5) {
  const w = wuerfel(saat),
    aus = { ziel: 0, fest: 0, gekippt: 0 };
  for (let i = 0; i < n; i++) {
    let st = beginn(lage),
      wie = "ziel";
    while (anBord(st) < lage.ziel) {
      const b = lagebild(lage, st),
        l = zuege(lage, st).filter((z) => {
          const wert = (s) => (z[s] == null ? 0 : liest(lage.kisten[st.steg[z[s]]], lage.einheit)),
            tiere = anBord(st) + (z.links != null) + (z.rechts != null);
          return Math.abs(b.l - b.r + wert("links") - wert("rechts")) <= grenze(lage, tiere);
        });
      if (!l.length) {
        wie = "fest";
        break;
      }
      st = einsteigen(lage, st, w.wahl(l)).stand;
      if (st.gekippt) {
        wie = "gekippt";
        break;
      }
    }
    aus[wie] += 1 / n;
  }
  return aus;
}
/** Zettel mit Tücke: kommt nach dem Komma oder hinter der Tonne eine Null vor? (1 t 50 kg, 0,05 t) */
const tueckisch = (m) => m % 1000 > 0 && m % 1000 < 100;
/** Masse und Zettel für ein Tier */
function beschrifte(w, m, formen, einheit) {
  let form = w.wahl(formen);
  if (form !== "komma" && m >= 1000) form = formen.includes("gemischt") ? "gemischt" : form;
  if (m < 1000 && form === "gemischt") form = formen.includes("klein") ? "klein" : "komma";
  return zettel(m, form, einheit);
}
/**
 * Legt eine Schlange so, dass es einen Weg gibt: Zug für Zug wird gewürfelt (ein leichtes Tier allein oder zwei ähnlich schwere
 * zusammen), dann werden die Kisten so weit vertauscht, dass man eine schwere auch einmal stehen lassen muss.
 * o: { einheit, tiere, formen, schritt, n, grenzen }
 */
export function legeSchlange(w, { einheit, tiere = Object.keys(TIERE[einheit]), formen, schritt = 50, n = 13, grenzen }) {
  const masse = (tier) => {
      const [von, bis] = TIERE[einheit][tier],
        l = [];
      for (let m = Math.ceil(von / schritt) * schritt; m <= bis; m += schritt) l.push(m, ...(tueckisch(m) || m % 1000 === 0 ? [m, m] : []));
      return l;
    },
    alle = tiere.flatMap((t) => masse(t).map((m) => ({ tier: t, m }))),
    aus = [];
  let d = 0; // links minus rechts auf dem gedachten Weg
  while (aus.length < n) {
    const allein = aus.length && w.zahl() < 0.4,
      g = grenze({ grenzen }, aus.length + (allein ? 1 : 2));
    if (allein) {
      const s = d > 0 ? -1 : 1,
        passt = alle.filter((k) => Math.abs(d + s * k.m) <= g && k.tier !== aus.at(-1).tier);
      if (!passt.length) continue;
      const k = w.wahl(passt);
      aus.push(k);
      d += s * k.m;
    } else {
      const schwer = alle.filter((k) => k.m >= 300 && k.tier !== aus.at(-1)?.tier),
        a = w.wahl(schwer),
        passt = alle.filter((k) => k.tier !== a.tier && k.m !== a.m && Math.abs(d + a.m - k.m) <= g);
      if (!passt.length) continue;
      const b = w.wahl(passt);
      d += a.m - b.m;
      aus.push(...(w.zahl() < 0.5 ? [a, b] : [b, a]));
    }
  }
  for (let i = 1; i < n - 1; i++) if (w.zahl() < 0.4) [aus[i], aus[i + 1]] = [aus[i + 1], aus[i]];
  return aus.slice(0, n).map((k) => ({ tier: k.tier, m: k.m, text: beschrifte(w, k.m, formen, einheit) }));
}
export const WELLEN = [
  [0, 400],
  [4, 300],
  [6, 200],
  [8, 150],
];
/** Immer neue Lage, abwechselnd große Fähre (t) und kleines Boot (kg). Schaffbar mit dem, was man am Steg sieht. */
export function zufallslage(saat) {
  const w = wuerfel(saat),
    einheit = Math.abs(saat) % 2 ? "kg" : "t";
  for (;;) {
    const kisten = legeSchlange(w, { einheit, formen: ["klein", "gemischt", "komma", "komma"], grenzen: WELLEN }),
      lage = { einheit, kisten, grenzen: WELLEN, ziel: 8, skala: "zahlen" };
    if (gutesKind(lage).n < 9) continue;
    const falsch = irgendwie(lage, ohneNull, 40);
    if (falsch.ziel > 0.15 || falsch.gekippt < 0.2) continue;
    const leicht = ohnePlan(lage, 60);
    if (leicht > 0.12 && leicht < 0.7) return lage;
  }
}
