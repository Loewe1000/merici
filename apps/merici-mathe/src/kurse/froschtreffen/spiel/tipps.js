// Tippstufen 2 und 3 aus dem jetzigen Stand, ohne Bild und Bedienung. Stufe 1 ist das Feld tipp im Level.
// Grundlage sind alle Einstellungen, die gewinnen. Genannt wird immer nur ein Treffpunkt oder eine Beere, nie Sprungweite oder Start.
import { feld, laufe, loesungen, spruenge, treffen } from "./regeln.js";
import { NAME, viele } from "./satz.js";

const reihe = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1)),
  namen = (l, wer) => reihe(wer.map((i) => NAME[l.partner[i].art])),
  FRUEH = [3, 5, 8, 12],
  nach = (x) => `nach ${viele(x, "Sprung", "Sprüngen")}`;

/** Felder, auf denen ein Treffen mit dem Partner zählt: [{ x, feld }] */
export const landungen = (l, p) =>
  Array.from({ length: Math.max(0, spruenge(l, p)) }, (_, i) => ({ x: i + 1, feld: feld(p, i + 1) }))
    .filter((q) => p.von === undefined || (q.feld >= p.von && q.feld <= p.bis));

/**
 * Passendste Lösung zum Stand: { loesung, bleibt: [Partner, deren Treffen schon dazugehört], ziel: { x, feld, wer } }.
 * ziel fehlt, wenn alle Treffen schon zur Lösung gehören. Ein Treffen mit mehreren auf einmal kommt zuerst,
 * dann der Partner, der auf den wenigsten Feldern landet, dann das Feld, das die meisten Lösungen offen lässt.
 * Ohne Lauf stehen die Räder oft nur zufällig auf einem Treffen: Dann zählt es nur, wenn alle Treffen zu einer Lösung gehören.
 */
export function vergleiche(l, ein, gelaufen = false) {
  const steht = l.partner.map((p) => treffen(l, ein, p)),
    da = (t, i) => steht[i].art === "treffen" && steht[i].x === t.x,
    alle = loesungen(l).map((a) => {
      const orte = l.partner.map((p) => treffen(l, a, p));
      return { a, orte, bleibt: gelaufen || orte.every(da) ? orte.flatMap((t, i) => (da(t, i) ? [i] : [])) : [] };
    }),
    meist = Math.max(...alle.map((q) => q.bleibt.length)),
    gut = alle.filter((q) => q.bleibt.length === meist);
  const nah = (q) => Math.abs(q.a.m - ein.m) + Math.abs(q.a.b - ein.b);
  if (meist === l.partner.length) {
    const q = gut.reduce((x, y) => (nah(y) < nah(x) ? y : x));
    return { loesung: q.a, bleibt: q.bleibt, orte: q.orte };
  }
  let best = null;
  for (const q of gut)
    for (const [i, t] of q.orte.entries()) {
      if (q.bleibt.includes(i)) continue;
      const wer = q.orte.flatMap((u, k) => (u.x === t.x && !q.bleibt.includes(k) ? [k] : [])),
        offen = gut.filter((u) => u.orte[i].x === t.x).length,
        // was die Räder schon treffen, ist kein Tipp
        schonDa = wer.every((k) => da(t, k)),
        wert = wer.length * 1000 - landungen(l, l.partner[i]).length * 20 + offen * 5 - nah(q) * 0.1 - (schonDa ? 9000 : 0);
      if (!best || wert > best.wert) best = { wert, loesung: q.a, bleibt: q.bleibt, orte: q.orte, ziel: { x: t.x, feld: t.feld, wer } };
    }
  return best;
}

/** Treffen sich alle Partner auch untereinander an einer Stelle, an der ein Treffen zählt, und geht dort trotzdem keine Lösung durch? */
function gemeinsamUmsonst(l) {
  const [p, ...andere] = l.partner;
  return andere.length > 0 && landungen(l, p).some((q) => andere.every((a) => landungen(l, a).some((u) => u.x === q.x && u.feld === q.feld)))
    && !loesungen(l).some((a) => new Set(l.partner.map((q) => treffen(l, a, q).x)).size === 1);
}

/** Wie zwei Kängurus aufeinander zukommen, in Worten */
function abstandssatz(l, wer) {
  const [p, q] = wer.map((i) => l.partner[i]).sort((a, b) => a.b - b.b), // q steht weiter vorn
    um = p.m - q.m,
    d = q.b - p.b,
    felder = (n) => viele(n, "Feld", "Felder");
  return q.m < 0
    ? `Am Anfang sind ${NAME[p.art]} und ${NAME[q.art]} ${felder(d)} auseinander, mit jedem Sprung ${um} weniger.`
    : `${NAME[p.art]} startet ${felder(d)} hinter ${NAME[q.art]} und holt mit jedem Sprung ${felder(um)} auf.`;
}

/**
 * Tipp zur Stufe 2 oder 3: { text, felder: [Feldnummern, die gemeint sind], wer: [Nummern der gemeinten Kängurus, Emu = Zahl der Partner],
 * hilft: { x, feld, wer } | { beere } | { seite } (nur Stufe 3, zum Prüfen),
 * haengt: "b" oder "mb", wenn der Text nur stimmt, solange diese Räder so stehen }.
 * gelaufen: Es gab schon einen Lauf mit dieser Einstellung. Nur dann sagt der Tipp, was daran schon stimmt
 */
export function rat(l, ein, stufe, gelaufen = false) {
  const erg = laufe(l, ein),
    v = vergleiche(l, ein, gelaufen),
    emuNr = l.partner.length;
  if (erg.sieg)
    return stufe === 2
      ? { text: "Rechne deine Einstellung für jedes Känguru nach: Kommt eine ganze Zahl von Sprüngen heraus?", felder: [],
        wer: l.partner.map((_, i) => i), haengt: "mb" }
      : { text: "Diese Einstellung führt zum Ziel. Rechne die Treffen nach und drück dann auf Los.", felder: [], wer: [], hilft: { loesung: ein },
        haengt: "mb" };
  if (!v.ziel) return fertigeTreffen(l, ein, stufe, v, erg, emuNr);
  const { ziel, bleibt } = v,
    wer = namen(l, ziel.wer),
    p = l.partner[ziel.wer[0]],
    schon = gelaufen && bleibt.length ? `${namen(l, bleibt)} triffst du schon. ` : "",
    // getroffen, aber an einer Stelle, durch die keine Lösung geht
    falsch = gelaufen ? erg.treffen.findIndex((t, i) => erg.geschafft[i] && !bleibt.includes(i) && t.x !== v.orte[i].x) : -1,
    weg = falsch >= 0 && !bleibt.length ? `Das Treffen mit ${NAME[l.partner[falsch].art]} auf Feld ${erg.treffen[falsch].feld} hilft nicht weiter. ` : "";
  if (stufe === 3) {
    const dorthin = ziel.wer.length > 1
      ? `${wer} sind ${nach(ziel.x)} ${ziel.wer.length > 2 ? "alle" : "beide"} auf Feld ${ziel.feld}. Triff sie dort.`
      : schon ? `Triff ${wer} ${nach(ziel.x)} auf Feld ${ziel.feld}.`
        : `Triff ${wer} auf Feld ${ziel.feld}. Dafür muss Rot ${nach(ziel.x)} genau dort sein.`;
    return { text: schon + dorthin, felder: [ziel.feld], wer: ziel.wer, hilft: ziel };
  }
  if (ziel.wer.length > 1)
    return { text: `${wer} sind einmal gleichzeitig auf demselben Feld. ${abstandssatz(l, ziel.wer.slice(0, 2))}`, felder: [], wer: ziel.wer };
  if (!schon && !weg && gemeinsamUmsonst(l))
    return { text: `${namen(l, l.partner.map((_, i) => i))} sind einmal gleichzeitig auf demselben Feld, dort klappt es diesmal aber nicht. `
      + `Triff sie nacheinander und rechne zuerst für ${wer}.`, felder: [], wer: ziel.wer };
  const orte = landungen(l, p);
  if (p.von !== undefined && orte.length === p.bis - p.von + 1) {
    // landet überall am Wasserloch: Die Felder aufzuzählen, hilft nicht
    const rand = p.m > 0 ? p.von : p.bis;
    return { text: `${schon || weg}${wer} startet auf Feld ${p.b}. Bis zum Wasserloch sind es ${viele(Math.abs(rand - p.b), "Feld", "Felder")}, `
      + `und jeder Sprung ist ${viele(Math.abs(p.m), "Feld", "Felder")} weit.`, felder: [rand], wer: ziel.wer };
  }
  if (p.von !== undefined) {
    const text = orte.length === 1 ? `Am Wasserloch landet ${wer} nur ein einziges Mal. Rechne aus, nach wie vielen Sprüngen.`
      : `Am Wasserloch landet ${wer} nur auf Feld ${reihe(orte.map((q) => q.feld))}. Rechne aus, nach wie vielen Sprüngen.`;
    return { text: (schon || weg) + text, felder: orte.length === 1 ? [] : orte.map((q) => q.feld), wer: ziel.wer };
  }
  if (l.partner.length > 1) {
    const text = orte.length <= 6
      ? `${wer} landet nur auf Feld ${reihe(orte.map((q) => q.feld))}. Auf einem davon müsst ihr euch treffen.`
      : `Triff ${wer} in den ersten ${FRUEH.find((n) => n >= ziel.x) ?? orte.length} Sprüngen. Rechne aus, wo ${wer} nach jedem davon steht.`;
    return { text: (schon || weg) + text, felder: orte.length <= 6 ? orte.map((q) => q.feld) : [], wer: ziel.wer };
  }
  const d = p.b - ein.b,
    n = viele(Math.abs(d), "Feld", "Felder");
  return { text: weg + (d > 0 ? `${wer} startet ${n} vor dir. Diesen Abstand musst du in ganzen Sprüngen aufholen.`
    : `${wer} startet ${n} hinter dir. Diesen Abstand muss ${wer} in ganzen Sprüngen aufholen.`), felder: [], wer: ziel.wer, haengt: "b" };
}

/** Alle Treffen gehören zu einer Lösung, aber es fehlen Beeren oder der Emu ist im Weg */
function fertigeTreffen(l, ein, stufe, { loesung: a, orte }, erg, emuNr) {
  const wo = [...new Set(orte.map((t) => t.feld))],
    bleib = `Behalte ${wo.length > 1 ? "die Treffen" : "das Treffen"} auf Feld ${reihe(wo)}`;
  if (erg.emu) {
    if (stufe === 2) return { text: "Setze deinen Term auch mit dem Term vom Emu gleich. Dort darf keine ganze Zahl von Sprüngen herauskommen.",
      felder: [], wer: [emuNr] };
    return { text: `${bleib}. ${a.b > ein.b ? "Starte weiter vorn und spring kürzer" : "Starte weiter hinten und spring weiter"},`
      + " damit dir der Emu nicht in die Quere kommt.", felder: wo, wer: [], hilft: { x: orte[0].x, feld: wo[0], wer: [0], seite: Math.sign(a.b - ein.b) } };
  }
  if (stufe === 2) return { text: `Zähl nach, auf welchen Feldern Rot landet. Auf mindestens ${l.ziel} davon müssen Beeren liegen.`,
    felder: [], wer: [] };
  const beere = laufe(l, a).beeren.map((b) => b.feld).find((f) => !erg.beeren.some((b) => b.feld === f));
  return { text: `${bleib}. Nimm auch die Beere auf Feld ${beere} mit.`, felder: [beere], wer: [], hilft: { x: orte[0].x, feld: wo[0], wer: [0], beere } };
}
/** Passt diese Einstellung zu dem, was Stufe 3 gesagt hat? Für Tests und gedachte Kinder */
export function folgt(l, a, hilft, vorher) {
  if (!hilft) return true;
  if (hilft.loesung) return a.m === hilft.loesung.m && a.b === hilft.loesung.b;
  return hilft.wer.every((i) => { const t = treffen(l, a, l.partner[i]); return t.art === "treffen" && t.x === hilft.x; })
    && (hilft.seite === undefined || Math.sign(a.b - vorher.b) === hilft.seite)
    && (hilft.beere === undefined || laufe(l, a).beeren.some((b) => b.feld === hilft.beere));
}
