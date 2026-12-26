// Tippstufen 2 und 3 aus dem jetzigen Abend, ohne Bild und Bedienung. Stufe 1 ist das Feld tipp im Level.
// Gerechnet wird mit den Resten in den Töpfen und allen Gästen, die noch kommen. Passt schon etwas in der Schüssel nicht zu Stufe 3,
// sagt sie zuerst, was zurück muss.
import { bewerte, dran, mischungen, reste } from "./regeln.js";
import { zahl } from "../../spielwerk/satz.js";
import { ml, NAMEN, proz, wunsch } from "./worte.js";

const summe = (l) => l.reduce((a, b) => a + b, 0);

/**
 * Was ab diesem Gast geht (Schüssel leer gedacht): { alle: [{ mix, gut, am }], ok }.
 * am: so viele Gäste können dann insgesamt noch zufrieden werden. ok: passende Mischungen, nach denen das Ziel erreichbar bleibt
 */
export function ausblick(s) {
  const r = reste(s).map((x, t) => x + (s.serviert ? 0 : s.mix[t])),
    voll = s.toepfe.map((t) => t.ml / s.kelle),
    merk = new Map(),
    listen = s.gaeste.map((g, i) => {
      if (i < s.i) return null;
      const alle = mischungen(s, g, i === s.i ? r : voll).map((mix) => ({ mix, gut: bewerte(s, mix, g).urteil === "gut" }));
      return { gut: alle.filter((m) => m.gut), sonst: alle.filter((m) => !m.gut) };
    });
  function wert(i, rest) {
    const offen = s.gaeste.length - i;
    if (!offen) return 0;
    const key = i + ":" + rest.join(),
      da = merk.get(key);
    if (da !== undefined) return da;
    let best = -1;
    for (const [liste, plus] of [[listen[i].gut, 1], [listen[i].sonst, 0]]) {
      if (best >= offen - 1 + plus) break;
      for (const { mix } of liste) {
        if (!mix.every((k, t) => k <= rest[t])) continue;
        best = Math.max(best, plus + wert(i + 1, rest.map((x, t) => x - mix[t])));
        if (best === offen - 1 + plus) break;
      }
    }
    merk.set(key, best);
    return best;
  }
  const l = listen[s.i],
    alle = [...l.gut, ...l.sonst].map((m) => {
      const w = wert(s.i + 1, r.map((x, t) => x - m.mix[t]));
      return { ...m, am: w < 0 ? -1 : s.zufrieden + (m.gut ? 1 : 0) + w };
    });
  return { alle, ok: alle.filter((m) => m.gut && m.am >= s.ziel) };
}

const den = (t) => (!t.p ? "Milch" : t.rezept ? "den Topf mit dem Rezept" : `den Topf mit ${proz(t.p)}`),
  aus = (n, t) => `${n === 1 ? "1 Kelle" : n + " Kellen"} ${!t.p ? "Milch" : `aus dem Topf mit ${t.rezept ? "dem Rezept" : proz(t.p)}`}`,
  spanne = (a, b) => (a === b ? ml(zahl(a)) : a <= 0 ? `höchstens ${ml(zahl(b))}` : `${zahl(a)} bis ${ml(zahl(b))}`);

/** Chili, das noch in die Schüssel gehört, in ml: [mindestens, höchstens] */
function bedarf(g) {
  if (g.chili) return [g.chili, g.chili];
  const da = g.drin ? (g.drin.ml * g.drin.p) / 100 : 0;
  return [(g.von * g.ml) / 100 - da, (g.bis * g.ml) / 100 - da];
}
/** Passt eine Mischung zu dem, was Stufe 3 gesagt hat? Für Tests, gedachte Kinder und die Wahl des Tipps */
export const folgt = (mix, hilft) =>
  hilft.nur ? mix.every((k, t) => (k > 0) === hilft.nur.includes(t)) : hilft.einer ? mix.filter(Boolean).length === 1 : mix[hilft.topf] === hilft.kellen;

/**
 * Was Stufe 3 nennt: bis zu zwei Töpfe ohne Kellenzahl, sonst die Kellen aus dem schärfsten. Zuerst so, dass möglichst wenig aus der Schüssel
 * zurück muss, dann so, dass jede passende Mischung, die dem Tipp folgt, auch zum Ziel führt.
 */
function hinweis(s, { alle, ok }) {
  let best = null;
  for (const { mix, am } of ok) {
    const da = mix.flatMap((k, t) => (k ? [t] : [])),
      stark = da.reduce((a, b) => (s.toepfe[b].p > s.toepfe[a].p ? b : a)),
      hilft = da.length === 1 ? { einer: true } : da.length === 2 ? { nur: da } : { topf: stark, kellen: mix[stark] },
      treu = alle.filter((m) => m.gut && folgt(m.mix, hilft)),
      zuviel = summe(s.mix.map((k, t) => Math.max(0, k - mix[t]))),
      wert = (treu.filter((m) => m.am >= s.ziel).length / treu.length) * 100 + am * 10 - Math.abs(da.length - 2) * 3 - zuviel * 1000;
    if (!best || wert > best.wert) best = { ...hilft, mix, wert };
  }
  return best;
}

const und = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l.at(-1));
/** Was von der Schüssel nicht zur Mischung mix passt, als Satz davor. Leer, wenn alles passt */
function zurueckSatz(s, mix) {
  const viel = s.mix.flatMap((k, t) => (k > mix[t] ? [t] : [])),
    falsch = viel.filter((t) => !mix[t]), // aus diesen Töpfen gehört gar nichts hinein, das ist zuerst dran
    ganz = falsch.length > 0,
    weg = ganz ? falsch : viel;
  if (!weg.length) return "";
  const milch = weg.some((t) => !s.toepfe[t].p),
    chili = weg.filter((t) => s.toepfe[t].p).sort((x, y) => !!s.toepfe[x].rezept - !!s.toepfe[y].rezept).map((t) => (s.toepfe[t].rezept ? "dem Rezept" : proz(s.toepfe[t].p))),
    aus = chili.length ? `aus ${chili.length > 1 ? "den Töpfen" : "dem Topf"} mit ${und(chili)}` : "",
    eine = weg.reduce((n, t) => n + (s.toepfe[t].p ? s.mix[t] : 0), 0) === 1,
    teile = [milch ? (ganz ? "die Milch" : "etwas Milch") : "", aus ? `${ganz ? (eine ? "die Kelle" : "die Kellen") : "etwas"} ${aus}` : ""];
  return `Schütte zuerst ${teile.filter(Boolean).join(" und ")} zurück. `;
}
/** Das Ziel ist nicht mehr zu schaffen: Welcher Topf ist zu früh leer geworden? Voll gedacht müsste er allein das Ziel retten */
function fehlt(s) {
  const t = s.toepfe.map((_, i) => i).filter((i) => {
    const voll = { ...s, toepfe: s.toepfe.map((x, j) => (j === i ? { ...x, rest: x.ml - s.mix[j] * s.kelle } : x)) };
    return ausblick(voll).alle.some((m) => m.am >= s.ziel);
  }).sort((a, b) => s.toepfe[a].rest / s.toepfe[a].ml - s.toepfe[b].rest / s.toepfe[b].ml)[0];
  if (t === undefined) return { text: "Für das Ziel fehlt Suppe aus mehreren Töpfen. Rechne beim nächsten Versuch auch für die Gäste, die noch warten.", toepfe: [] };
  const x = s.toepfe[t];
  return { text: `Für das Ziel fehlt ${x.p ? `Suppe aus dem Topf mit ${x.rezept ? "dem Rezept" : proz(x.p)}` : "Milch"}. `
    + `Heb beim nächsten Versuch mehr davon für die späteren Gäste auf.`, toepfe: [t] };
}

/** Tipp zur Stufe 2 oder 3: { text (HTML), toepfe: [gemeinte Töpfe], hilft (nur Stufe 3) } */
export function rat(s, stufe) {
  const g = dran(s),
    blick = ausblick(s),
    { alle, ok } = blick;
  if (!alle.some((m) => m.am >= s.ziel))
    return stufe === 3 ? fehlt(s) : { text: "Mit den Resten in den Töpfen ist das Ziel nicht mehr zu schaffen. Tippe auf das Fragezeichen und dann auf „Neu beginnen“.", toepfe: [] };
  if (!ok.length) {
    // Dieser Gast muss leer ausgehen: füllen, womit am meisten für die anderen bleibt
    const best = Math.max(...alle.map((m) => m.am)),
      { mix } = alle.filter((m) => m.am === best).reduce((a, b) => (Math.max(...b.mix) > Math.max(...a.mix) ? b : a)),
      t = mix.indexOf(Math.max(...mix)),
      vorweg = zurueckSatz(s, mix),
      grund = alle.some((m) => m.gut) ? `${NAMEN[g.art]} braucht zu viel aus den knappen Töpfen.` : `Für ${wunsch(g)} reicht der Rest in den Töpfen nicht mehr.`;
    // Beim letzten Gast gibt es kein Später: Das Ziel ist dann schon erreicht
    if (s.i === s.gaeste.length - 1)
      return stufe === 2 ? { text: `${grund} Dein Ziel hast du aber schon geschafft.`, toepfe: [] }
        : { text: "Dein Ziel hast du schon geschafft. Fülle die Schüssel mit dem, was übrig ist, und serviere.", toepfe: [], hilft: { mix, ohne: true } };
    return stufe === 2 ? { text: `${grund} Nimm Suppe, die spätere Gäste nicht brauchen.`, toepfe: [] }
      : { text: `${vorweg || grund + " "}Nimm ${vorweg ? "dann " : ""}${aus(mix[t], s.toepfe[t])}, das fehlt später am wenigsten.`, toepfe: [t],
        hilft: { topf: t, kellen: mix[t], mix, ohne: true } };
  }
  const [a, b] = bedarf(g);
  if (stufe === 2) {
    // Topf, aus dem zu viel das Ziel kostet, obwohl dieser Gast zufrieden wäre
    const viel = (l, t) => Math.max(...l.map((m) => m.mix[t])),
      schlecht = alle.filter((m) => m.gut && m.am < s.ziel),
      knapp = s.toepfe.map((_, t) => t).filter((t) => schlecht.length && viel(ok, t) < viel(schlecht, t)).sort((x, y) => s.toepfe[y].p - s.toepfe[x].p),
      teil = g.von % 10 ? 5 : 10,
      menge = g.chili ? `${ml(g.chili)} Chili sollen ${proz(g.von)} der Suppe sein. Dann sind ${proz(teil)} der Suppe ${ml(zahl((g.chili * teil) / g.von))}.`
        : g.drin ? `Am Ende sollen ${spanne((g.von * g.ml) / 100, (g.bis * g.ml) / 100)} Chili drin sein, ${ml(zahl((g.drin.ml * g.drin.p) / 100))} sind es schon.`
          : `${proz(g.von)} von ${ml(g.ml)} sind ${ml(zahl(a))} Chili, ${proz(g.bis)} sind ${ml(zahl(b))}.`;
    if (!knapp.length) return { text: menge + (g.chili || g.drin ? "" : " Dazwischen musst du landen."), toepfe: [] };
    const t = s.toepfe[knapp[0]];
    return { text: `${menge} Schone ${t.p ? den(t) : "die Milch"}, spätere Gäste brauchen ${t.p ? "ihn" : "sie"}.`, toepfe: [knapp[0]] };
  }
  const hilft = hinweis(s, blick),
    je = (t) => zahl((s.kelle * s.toepfe[t].p) / 100),
    vorweg = zurueckSatz(s, hilft.mix),
    dann = vorweg ? " dann" : "",
    ganz = g.chili && !vorweg ? `Das Ganze sind ${ml((g.chili * 100) / g.von)} Suppe. ` : "",
    noch = `${g.drin ? "es fehlen noch" : "du brauchst"} ${spanne(a, b)}`;
  if (hilft.einer)
    return { text: ganz || vorweg ? (ganz || vorweg) + "Hier reicht ein einziger Topf." : "Hier reicht ein einziger Topf. Rechne für jeden aus, wie viel Chili dann in der vollen Schüssel ist.", toepfe: [], hilft };
  if (!hilft.nur) {
    const t = s.toepfe[hilft.topf],
      c = (hilft.kellen * s.kelle * t.p) / 100,
      nimm = `${vorweg || ganz}Nimm${dann} genau ${aus(hilft.kellen, t)}`;
    return { toepfe: [hilft.topf], hilft, text: vorweg ? nimm + "." : ganz || t.rezept ? `${nimm}.${ganz ? "" : ` Insgesamt ${g.drin ? "fehlen noch" : "brauchst du"} ${spanne(a, b)} Chili.`}`
      : `${nimm}, das sind ${ml(zahl(c))} Chili. Aus den anderen Töpfen brauchst du dann noch ${spanne(a - c, b - c)}.` };
  }
  // Milch zuerst, das Rezept zuletzt: Der zweite Satz spricht vom letzten Topf
  const [x, y] = [...hilft.nur].sort((i, j) => !!s.toepfe[i].rezept - !!s.toepfe[j].rezept),
    p = s.toepfe[x],
    q = s.toepfe[y],
    nimm = p.p && !q.rezept ? `die Töpfe mit ${proz(p.p)} und ${proz(q.p)}` : `${den(p)} und ${den(q)}`,
    // Muss erst etwas zurück, reicht das als Schritt: Danach rechnet der Tipp neu
    text = vorweg ? vorweg + (s.toepfe.length === 2 ? `Eine Kelle aus dem Topf mit ${proz(q.p)} enthält ${ml(je(y))} Chili.` : `Nimm dann nur ${nimm}.`)
      : ganz ? `${ganz}Nimm dafür nur ${nimm}.`
      : q.rezept ? `Nimm nur ${nimm}. Rechne das Rezept zuerst in Prozent um. ${noch[0].toUpperCase() + noch.slice(1)} Chili.`
        : p.p ? `Nimm nur ${nimm}. Eine Kelle enthält ${je(x)} oder ${ml(je(y))} Chili, ${noch}.`
          : s.toepfe.length === 2 ? `Eine Kelle aus dem Topf mit ${proz(q.p)} enthält ${ml(je(y))} Chili. Wie viele Kellen brauchst du für ${spanne(a, b)}?`
            : `Nimm nur ${nimm}. Eine Kelle davon enthält ${ml(je(y))} Chili, ${noch}.`;
  return { text, toepfe: hilft.nur, hilft };
}
