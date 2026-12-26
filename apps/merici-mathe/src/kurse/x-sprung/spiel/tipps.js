// Tippstufen 2 und 3 aus der jetzigen Partie, ohne Bild und Bedienung. Stufe 1 ist das Feld tipp im Level.
// Der Plan kennt den ganzen Stapel und endet nachweislich mit dem Sieg. Genannt wird daraus nur der nächste Stein und höchstens die Hälfte der
// Karten. Was schon in den Lücken liegt, bewertet kein Tipp.
import { auswahlen, beginne, frei, fuelle, loese, luecken, seite, springe, treffer } from "./regeln.js";
import { formel, op, zahl } from "../../spielwerk/satz.js";

const gleichung = (lage, p, plaetze) => fuelle(lage.form, plaetze.map((i) => p.hand[i]));

/**
 * Verschiedene Züge dieser Partie, gute zuerst: Edelsteine (vorn die, die der Drache bald holt), Freisprünge, freie Steine, dann Züge ohne
 * neuen Stein. Züge mit gleicher Landung und gleichen Restkarten zählen einmal. nurEdel: nur Edelsteine, ohneFrei: keine Freisprünge.
 * Geht es im Level um den Freisprung, kommt er zuerst, und zwar zum weitesten Edelstein, denn der wird sonst schwer.
 */
export function zuege(lage, p, nurEdel, ohneFrei) {
  const da = new Map();
  for (const plaetze of auswahlen(p.hand.length, luecken(lage.form).length)) {
    const g = gleichung(lage, p, plaetze),
      x = loese(g),
      abstand = Math.abs(seite(g.l)[0] - seite(g.r)[0]);
    if (ohneFrei && x.art === "alle") continue;
    for (const wahl of x.art === "alle" ? (nurEdel ? p.edel : frei(lage, p)) : [null]) {
      const ort = wahl ?? (x.art === "zahl" && x.n === 1 ? p.stein + x.z : null),
        edel = p.edel.includes(ort);
      if (nurEdel && !edel) continue;
      const stein = ort !== null && ort !== p.stein && ort >= 0 && ort < lage.steine,
        art = stein ? "stein" : x.art === "keine" ? "keine" : "ohne",
        rest = p.hand.filter((_, i) => !plaetze.includes(i)).sort((a, b) => a - b).join(),
        name = (stein ? ort : art + (ort ?? "")) + "/" + rest,
        alt = da.get(name),
        wert = lage.freisprung && wahl !== null && edel ? -Math.abs(ort - p.stein)
          : (edel ? ort : stein ? 200 + Math.abs(ort - p.stein) : art === "keine" ? 300 : 400) + (wahl === null ? 0 : 100);
      if (!alt || wert < alt.wert || (wert === alt.wert && abstand < alt.abstand))
        da.set(name, { plaetze, wahl, ort, edel, art: wahl === null ? art : "frei", abstand, wert });
    }
  }
  return [...da.values()].sort((a, b) => a.wert - b.wert || a.abstand - b.abstand);
}

/**
 * Kürzester Weg zum Sieg bei bekanntem Stapel: { zug (erster Zug), n (Sprünge) } oder null, wenn es nicht mehr geht.
 * In den festen Leveln vor Level 9 kennt das Kind den Freisprung noch nicht: Dort kommt er nur vor, wenn es anders nicht geht.
 */
export const plane = (lage, p) => (lage.id && !lage.freisprung && planeMit(lage, p, true)) || planeMit(lage, p, false);
function planeMit(lage, p, ohneFrei) {
  if (p.ende) return p.ende.sieg ? { zug: null, n: 0 } : null;
  const uebrig = lage.spruenge - p.spruenge;
  for (let n = Math.max(1, lage.ziel - p.gesammelt); n <= uebrig; n++) {
    const tot = new Set(); // Stände, die in n Sprüngen nicht reichen
    const tief = (q, rest) => {
      const luft = rest - (lage.ziel - q.gesammelt);
      if (luft < 0) return null;
      const name = [q.stein, q.edel.join(), q.zieh, q.drache, [...q.hand].sort((a, b) => a - b).join()].join("|");
      if (tot.has(name)) return null;
      for (const z of zuege(lage, q, !luft, ohneFrei)) {
        const { p: neu } = springe(lage, q, z.plaetze, z.wahl);
        if (neu.ende ? neu.ende.sieg : tief(neu, rest - 1)) return z;
      }
      tot.add(name);
      return null;
    };
    const zug = tief(p, n);
    if (zug) return { zug, n };
  }
  return null;
}

/** Lücken, die Stufe 3 nennt: beide Vorfaktoren, bei drei Lücken nur die feste Zahl, bei zweien nur der Vorfaktor */
export function genannt(form) {
  const l = luecken(form),
    k = l.flatMap(([, t], i) => (t === "k" ? [i] : []));
  return l.length === 3 ? [2] : k;
}
/**
 * Karten zum Stein `ort`, von denen die genannten schon festliegen: am liebsten so, dass jede richtige Ergänzung zum Sieg führt,
 * dann passend zu dem, was schon liegt, dann mit kleinem Abstand der Vorfaktoren
 */
export function halbe(lage, p, zug, belegt = []) {
  const fest = genannt(lage.form),
    teile = new Map();
  for (const plaetze of auswahlen(p.hand.length, luecken(lage.form).length)) {
    const g = gleichung(lage, p, plaetze),
      x = loese(g);
    if (zug.art === "frei" ? x.art !== "alle" : x.art !== "zahl" || x.n !== 1 || p.stein + x.z !== zug.ort) continue;
    const name = fest.map((i) => p.hand[plaetze[i]]).join();
    if (!teile.has(name)) teile.set(name, { alle: [], werte: fest.map((i) => p.hand[plaetze[i]]),
      abstand: Math.abs(seite(g.l)[0] - seite(g.r)[0]), da: fest.filter((i) => belegt[i] != null && p.hand[belegt[i]] === p.hand[plaetze[i]]).length });
    const t = teile.get(name);
    t.alle.push(plaetze);
  }
  let best = null;
  for (const t of [...teile.values()].sort((a, b) => b.da * 4 - b.abstand - (a.da * 4 - a.abstand))) {
    t.gut = t.alle.filter((plaetze) => plane(lage, springe(lage, p, plaetze, zug.wahl).p)).length / t.alle.length;
    if (!best || t.gut > best.gut) best = t;
    if (t.gut === 1) break;
  }
  return best;
}

const gl = (x) => formel(`<i class="v">x</i>${op("=")}${zahl(x)}`),
  karte = (k) => formel(zahl(k)),
  X = formel('<i class="v">x</i>');

/** Tipp zur Stufe 2 oder 3: { text (HTML), stein (gemeinter Stein oder null), hilft: { fest: { Lücke: Kartenwert }, ort, art } (nur Stufe 3) } */
export function rat(lage, p, stufe, belegt = []) {
  const plan = plane(lage, p);
  if (!plan) return { text: stufe === 2 ? "Mit den restlichen Sprüngen ist das Ziel nicht mehr zu schaffen. Tippe auf das Fragezeichen und dann auf „Neu beginnen“."
    : naechstesMal(lage, p), stein: null };
  const { zug } = plan,
    x = zug.ort - p.stein,
    wo = `${Math.abs(x) === 1 ? "direkt" : Math.abs(x) + " Steine"} ${x > 0 ? "vor" : "hinter"} dir`;
  if (zug.art === "keine" || zug.art === "ohne") return tausche(p, zug, stufe);
  if (stufe === 2) {
    if (zug.art === "frei")
      return { text: `Mit deinen Karten geht eine Gleichung, die für jede Zahl stimmt. Dann darfst du den Stein wählen: Nimm ${zug.edel ? "den Edelstein"
        : "den"} ${wo}.`, stein: zug.ort };
    // Den unbekannten Freisprung verschweigt der Tipp, behauptet dann aber auch nicht, es gehe nichts
    if (!zug.edel && treffer(lage, p).some(({ x: y }) => y.art === "alle"))
      return { text: `Spring am besten erst auf den freien Stein ${wo}, also ${gl(x)}. Dann bekommst du Karten für die nächsten Edelsteine.`, stein: zug.ort };
    if (!zug.edel)
      return { text: `${treffer(lage, p).length ? "Hol noch keinen Edelstein, dafür sind bessere Karten nötig." : "Zu deinen Karten passt kein Edelstein."}`
        + ` Spring erst auf den freien Stein ${wo}, also ${gl(x)}.`, stein: zug.ort };
    const bald = p.drache === null ? 99 : zug.ort - p.drache;
    return { stein: zug.ort, text: bald <= 3 && p.edel.length > 1
      ? `Hol zuerst den Edelstein ${wo}, ${bald === 1 ? "nach diesem Sprung" : `nach ${bald} Sprüngen`} ist der Drache dort. Du brauchst ${gl(x)}.`
      : `Hol als Nächstes den Edelstein ${wo}. Du brauchst eine Gleichung mit der Lösung ${gl(x)}.` };
  }
  const h = halbe(lage, p, zug, belegt),
    fest = genannt(lage.form),
    l = luecken(lage.form),
    hilft = { fest: Object.fromEntries(fest.map((i, k) => [i, h.werte[k]])), ort: zug.ort, art: zug.art },
    fertig = (text) => ({ text, stein: zug.ort, hilft });
  if (l.length === 2)
    return fertig(`Lege links die ${karte(h.werte[0])} vor das ${X}. Setze dann auf beiden Seiten ${gl(x)} ein und rechne aus, welche Zahl rechts fehlt.`);
  if (l.length === 3)
    return fertig(zug.art === "frei" ? `Lege rechts als feste Zahl die ${karte(h.werte[0])}. Welche Vorfaktoren machen dann beide Seiten gleich?`
      : `Lege rechts als feste Zahl die ${karte(h.werte[0])}. Welche Vorfaktoren führen dann zu ${gl(x)}?`);
  const [a, c] = h.werte,
    vor = lage.form.l.klammer ? `Lege links die ${karte(a)} vor die Klammer und rechts die ${karte(c)} vor das ${X}.`
      : a === c ? `Lege links und rechts die ${karte(a)} vor das ${X}.` : `Lege links die ${karte(a)} und rechts die ${karte(c)} vor das ${X}.`;
  return fertig(vor + (zug.art === "frei" ? " Welche festen Zahlen machen dann beide Seiten gleich?" : ` Welche festen Zahlen führen dann zu ${gl(x)}?`));
}

const anfang = new WeakMap(); // Lage → erster Zug des Plans vom Start aus
/** Verloren: woran es liegt, und womit der nächste Versuch beginnt (gleicher See, gleiche Karten) */
function naechstesMal(lage, p) {
  if (!anfang.has(lage)) anfang.set(lage, plane(lage, beginne(lage))?.zug ?? null);
  const zug = anfang.get(lage),
    n = lage.ziel - p.gesammelt,
    grund = `Für ${n === 1 ? "den fehlenden Edelstein" : `die fehlenden ${n} Edelsteine`} reichen deine Karten und Sprünge nicht mehr. `;
  if (!zug || zug.ort === null || !zug.edel) return grund + "Hol beim nächsten Versuch zuerst, was nah am Drachen liegt.";
  return grund + (zug.art === "frei" ? "Beginne beim nächsten Versuch mit einem Freisprung zum weitesten Edelstein."
    : `Beginne beim nächsten Versuch mit ${gl(zug.ort - lage.start)}, dort liegt ein Edelstein.`);
}

/** Kein Stein hilft weiter: Karten tauschen */
function tausche(p, zug, stufe) {
  if (stufe === 2) return { text: zug.art === "keine"
    ? "Mit diesen Karten kommst du nicht gut weiter. Bei gleichen Vorfaktoren und verschiedenen festen Zahlen gibt es keinen Sprung, aber neue Karten."
    : "Mit diesen Karten kommst du nicht gut weiter. Auch ein Sprung daneben bringt neue Karten, er kostet nur einen Sprung.", stein: null };
  const weg = zug.plaetze.map((i) => p.hand[i]),
    zwei = weg.slice(0, Math.max(1, weg.length >> 1)).map(karte);
  return { text: `Tausche ${zwei.length > 1 ? `unter anderem die ${zwei[0]} und die ${zwei[1]}` : `die ${zwei[0]}`} aus. `
    + "Behalte Karten, die zu den nächsten Edelsteinen passen.", stein: null, hilft: { weg: weg.slice(0, zwei.length), art: zug.art } };
}
/** Passt eine Legung zu dem, was Stufe 3 gesagt hat? Für Tests und gedachte Kinder */
export function folgt(lage, p, plaetze, hilft) {
  if (hilft.weg) return true;
  const x = loese(gleichung(lage, p, plaetze));
  return Object.entries(hilft.fest).every(([i, k]) => p.hand[plaetze[i]] === k)
    && (hilft.art === "frei" ? x.art === "alle" : x.art === "zahl" && x.n === 1 && p.stein + x.z === hilft.ort);
}
