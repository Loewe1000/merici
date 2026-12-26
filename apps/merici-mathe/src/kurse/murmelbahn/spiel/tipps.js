// Tipps in Stufen für die Murmelbahn. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem Bau, der auf dem Brett liegt.
// Stufe 2 sagt, was an der jetzigen Bahn nicht passt und welche Zahl das ändert. Stufe 3 nennt eine Zahl. Fehlt nur noch diese eine,
// zeigt sie stattdessen, woran man sie abliest.
// Ohne DOM: tipp(lage, bau, stufe) gibt { art, text (HTML), ort: [x, y] (Ring am Brett) oder null, los (Ring am Hauptknopf),
// teil (Index in bau.teile, "g" oder null) und zahl (welche Zahl gemeint ist), setz (verratene Werte),
// offen (beim neuen Teil: Werte, die das Kind selbst ausrechnet), rest (so viel fehlt danach), ziel (Bau) }
import { STUFE, uebergaenge, wert } from "./bahn.js";
import { alle, einlegen, erlaubt, lies, quer, rolle, setze, spielraum, suche } from "./loeser.js";
import { betrag, NAMEN, v, X0, zahl } from "./satz.js";

const op = (z) => `<span class="op">${z}</span>`,
  ist = (x, w, als) => `<span class="eng">${v(x)}${op("=")}${zahl(w, als)}</span>`,
  punkt = ([x, y]) => `<span class="eng">(${zahl(x)}${op("|")}${zahl(y)})</span>`,
  stern = (s) => `Stern ${punkt(s)}`,
  gross = (t) => t[0].toUpperCase() + t.slice(1),
  halb = (w) => Math.round(w * 2) / 2,
  ART = { gerade: "Rampe", tangente: "Rampe", parabel: "Parabel", sinus: "Welle", exp: "Kurve" },
  /** So steht die Verschiebung d in der Klammer: x − d */
  klammer = (d) => `<span class="eng">${v("x")}${op(d < 0 ? "+" : "−")}${betrag(d)}</span>`,
  im = (y) => y >= 0 && y <= 9;

/** Wie die Zahl heißt: Wen-Fall */
const WAS = {
  gerade: { m: "die Steigung", b: "die hintere Zahl" },
  parabel: { a: "den Faktor vorn", d: "die Zahl in der Klammer", e: "die letzte Zahl" },
  sinus: { a: "die Zahl vorn", d: "die Zahl in der Klammer", e: "die letzte Zahl" },
  exp: { a: "den Faktor vorn", b: "die Basis", e: "die letzte Zahl" },
  tangente: { x0: `die Stelle ${X0}`, m: "die Steigung" },
};
const ENDEN = { von: "das linke Ende", bis: "das rechte Ende" },
  was = (typ, wer) => ENDEN[wer] ?? WAS[typ][wer],
  werFall = (typ, wer) => was(typ, wer).replace(/^den /, "der "),
  /** In dieser Reihenfolge baut man ein Teil: erst die Lage, dann die Form. Bei der Geraden entscheidet, was mehr bringt */
  ZUERST = { gerade: [], parabel: ["d", "e", "a"], sinus: ["e", "d", "a"], exp: ["e", "a", "b"] };

/** Was die Zahl am Graphen bewirkt */
function wirkung(t, wer, nach) {
  const jetzt = t.p[wer];
  if (t.typ === "gerade") return wer === "m" ? `Die Steigung dreht sie um ihren Punkt auf der ${v("y")}-Achse.` : "Die hintere Zahl schiebt sie hoch oder runter.";
  if (wer === "d") return "Die Zahl in der Klammer schiebt sie zur Seite.";
  if (t.typ === "parabel") {
    if (wer === "e") return "Die letzte Zahl schiebt sie hoch oder runter.";
    return jetzt * nach < 0 ? "Das Vorzeichen vorn sagt, ob sie nach oben oder unten geöffnet ist." : "Der Faktor vorn macht sie enger oder weiter.";
  }
  if (t.typ === "sinus" && wer === "a" && jetzt * nach < 0) return "Das Vorzeichen vorn spiegelt sie an der Mittellinie.";
  if (t.typ === "sinus") return wer === "e" ? "Die letzte Zahl ist die Höhe der Mittellinie." : "Die Zahl vorn bestimmt, wie weit sie ausschlägt.";
  if (wer === "e") return "Die letzte Zahl ist die Höhe der gestrichelten Linie.";
  if (wer === "a") return jetzt * nach < 0 ? "Das Vorzeichen vorn sagt, ob sie über oder unter der gestrichelten Linie liegt." : `Der Faktor vorn ist ihr Abstand zur gestrichelten Linie bei ${ist("x", 0)}.`;
  if ((jetzt - 1) * (nach - 1) < 0)
    return t.p.a > 0 ? "Mit einer Basis über 1 wächst sie nach rechts, unter 1 fällt sie." : "Mit dem Minus vorn fällt sie bei einer Basis über 1 nach rechts, unter 1 steigt sie.";
  return "Die Basis bestimmt, wie schnell sie fällt oder wächst.";
}

let gemerkt = { schluessel: "", weg: null };
/** Der Weg zum Ziel, für denselben Bau nur einmal gerechnet */
export function plane(lage, bau) {
  const schluessel = JSON.stringify([lage.id, lage.sterne, lage.start, bau.teile, bau.tang]);
  if (gemerkt.schluessel !== schluessel) gemerkt = { schluessel, weg: suche(lage, bau) };
  return gemerkt.weg;
}

export function tipp(lage, bau, stufe) {
  const w = plane(lage, bau),
    { ziel, aendern, neu, weg, e, jetzt } = w,
    vor = lage.kurve ? 2 : 0, // so viele Stücke stehen in alle() vor den eigenen Teilen
    allein = alle(lage, bau).length === 1,
    buchstabe = (i) => (i === "g" ? "g" : NAMEN[bau.teile[i].n]),
    typ = (i) => (i === "g" ? "tangente" : bau.teile[i].typ),
    name = (i) => `die ${ART[typ(i)]}${allein ? "" : ` ${v(buchstabe(i))}`}`;
  if (!aendern.length && !neu.length && !weg.length)
    return { art: "fertig", text: "Deine Bahn passt. Lass die Murmel rollen.", ort: null, los: true, teil: null, zahl: null, setz: [], rest: 0, ziel };
  const aus = (t) => ({ ort: null, los: false, teil: null, zahl: null, setz: [], rest: aendern.length + neu.length + weg.length, ziel, ...t });
  if (weg.length) {
    const i = weg[0],
      ort = stelle(bau.teile[i]);
    return aus({ art: "weg", teil: i, ort, rest: aendern.length + neu.length + weg.length - 1, raus: i,
      text: stufe === 2 ? `Hier stört ${name(i)}. Braucht die Murmel sie überhaupt?` : `Nimm ${name(i)} vom Brett. Die Bahn geht ohne sie auf.` });
  }
  // Das erste Teil auf dem Weg der Murmel, an dem noch etwas fehlt
  const stueck = (t) => ziel.teile.indexOf(t),
    erste = (i) => {
      const nr = i === "g" ? 1 : vor + i,
        k = e.weg.findIndex((p) => p[2] === nr);
      return k < 0 ? 1e6 : k;
    },
    offen = [...new Set([...aendern.map((c) => c.i), ...neu])].sort((a, b) => erste(a) - erste(b)),
    i = offen[0],
    fehlen = lage.sterne.filter((_, s) => !jetzt.geholt.some((g) => g.i === s)),
    /** Sterne in der Reihenfolge, in der die Murmel sie im Ziel holt */
    folge = e.geholt.map((g) => ({ s: lage.sterne[g.i], k: Math.round(g.t * 120) }));
  /** Geht die Bahn mit dieser Zahl allein auf? Dann nennt Stufe 3 sie nicht */
  const reicht = (c) => rolle(lage, setze(bau, [c])).alle;
  if (neu.includes(i)) return neuesTeil();
  if (i === "g") return rampe();

  const T = bau.teile[i],
    Z = ziel.teile[i],
    meine = aendern.filter((c) => c.i === i),
    formel = meine.filter((c) => c.wer !== "von" && c.wer !== "bis"),
    S = lage.sterne.filter(([x, y]) => x >= Z.von - 0.3 && x <= Z.bis + 0.3 && quer(Z, x, y) <= 0.5);
  /** Der Stern, an dem man am besten sieht, was die Zahl ändert: { s, d (so weit liegt der Graph jetzt darüber), gut } */
  const zeigt = (c) => {
    const mit = setze(bau, [c]).teile[i];
    let best = null;
    for (const s of S) {
      const d = wert(T, s[0]) - s[1],
        danach = wert(mit, s[0]) - s[1],
        gut = Math.min(4, Math.abs(d)) - Math.min(4, Math.abs(danach)) + (fehlen.includes(s) ? 0.3 : 0) + (Math.abs(danach) < 0.02 ? 1 : 0); // am liebsten einer, der danach genau passt
      if (Math.abs(d) >= 0.1 && Math.abs(d) > Math.abs(danach) + 0.05 && (!best || gut > best.gut)) best = { s, d, danach, gut };
    }
    return best;
  };
  const kandidaten = formel.map((c) => ({ c, z: zeigt(c) }));
  const rang = (q) => (q.wer === "a" && q.nach * T.p.a < 0 ? -1 : ZUERST[T.typ].indexOf(q.wer)); // ein falsches Vorzeichen vorn geht allem vor
  if (ZUERST[T.typ].length) kandidaten.sort((a, b) => rang(a.c) - rang(b.c));
  else kandidaten.sort((a, b) => (b.z?.gut ?? -9) - (a.z?.gut ?? -9));
  // Geht die Bahn mit dieser Zahl allein schon auf (nur nicht schön), kommt sie zuletzt: Sonst wäre mit einem Tipp alles verraten
  if (kandidaten.length > 1) {
    const sofort = new Set(kandidaten.filter((q) => reicht(q.c)));
    kandidaten.sort((a, b) => sofort.has(a) - sofort.has(b));
  }
  const { c, z } = kandidaten[0] ?? { c: meine.find((q) => erlaubt(lage, bau, q)) ?? meine[0], z: null },
    rest = aendern.length + neu.length - 1,
    gemeinsam = { teil: i, zahl: c.wer, rest };
  return stufe === 2 ? blick() : loesung();

  // ---- Stufe 2: Was passt an der jetzigen Bahn nicht? ----
  function blick() {
    if (c.wer === "von" || c.wer === "bis") return ende();
    const satz2 = wirkung(T, c.wer, c.nach);
    if (z) {
      const y = wert(T, z.s[0]),
        genau = Math.abs(z.d * 100 - Math.round(z.d * 100)) < 1e-6,
        um = genau ? betrag(z.d) : `etwa ${betrag(Math.round(z.d * 10) / 10)}`;
      const wo = im(y)
        ? `Am ${stern(z.s)} liegt ${name(i)} um ${um} zu ${z.d < 0 ? "tief" : "hoch"}.`
        : `Am ${stern(z.s)} läuft ${name(i)} weit ${z.d < 0 ? "unten" : "oben"} vorbei.`;
      return aus({ ...gemeinsam, art: "stern", ort: z.s, stern: z, text: `${wo} ${satz2}` });
    }
    const n = naht(),
      f = n ?? verfehlt();
    return aus({ ...gemeinsam, art: n ? "naht" : "lauf", ort: f.ort, text: `${f.text} ${satz2.replace(/\bsie\b/, name(i))}` });
  }
  /** Stoßen zwei Teile aneinander, die nicht zusammenpassen? */
  function naht() {
    const t = alle(lage, bau),
      nr = vor + i,
      n = uebergaenge(t).find((q) => !q.glatt && (q.l === nr || q.r === nr) && t[q.l].typ !== "tangente");
    if (!n) return null;
    const A = v(NAMEN[t[n.l].n]),
      B = v(NAMEN[t[n.r].n]),
      ort = [n.x, wert(t[n.r], n.x)];
    if (Math.abs(n.stufe) > STUFE) return { ort, text: `Bei ${ist("x", n.x)} liegt ${B} um ${betrag(Math.round(n.stufe * 10) / 10)} ${n.stufe > 0 ? "höher" : "tiefer"} als ${A}.` };
    return { ort, text: `Bei ${ist("x", n.x)} haben ${A} und ${B} verschiedene Steigungen, das gibt einen Knick.` };
  }
  /** Der erste Stern, den die Murmel nicht mehr holt */
  function verfehlt() {
    const s = folge.find((q) => fehlen.includes(q.s))?.s ?? fehlen[0];
    let q = null;
    for (const [x, y] of jetzt.weg) if (Math.abs(x - s[0]) < 0.12 && (!q || Math.abs(y - s[1]) < Math.abs(q))) q = y - s[1];
    if (q === null || Math.abs(q) < 0.4 || Math.abs(q) > 3.2) return { ort: s, text: `Den ${stern(s)} erreicht die Murmel noch nicht.` };
    return { ort: s, text: `Am ${stern(s)} kommt die Murmel etwa ${betrag(Math.max(0.5, halb(Math.abs(q))))} zu ${q < 0 ? "tief" : "hoch"} vorbei.` };
  }
  function ende() {
    const rechts = c.wer === "bis",
      seite = rechts ? "rechte" : "linke",
      nr = vor + i,
      laenger = rechts ? c.nach > T.bis : c.nach < T.von,
      f = verfehlt(),
      ort = randort(T, c.wer);
    // Fällt die Murmel neben diesem Ende hinunter, ohne das Teil zu berühren?
    const rand = wert(T, T[c.wer]),
      daran = jetzt.weg.some(([x, y], k) => k && y < rand && jetzt.weg[k - 1][1] >= rand && (rechts ? x > T.bis : x < T.von));
    if (laenger && daran && !jetzt.weg.some((p) => p[2] === nr))
      return aus({ ...gemeinsam, art: "vorbei", ort, text: `Die Murmel fällt an ${v(buchstabe(i))} vorbei. Reicht ${name(i)} weit genug nach ${rechts ? "rechts" : "links"}?` });
    // Im Ziel rollt sie an diesem Ende ab
    const letzte = e.weg.findLastIndex((p) => p[2] === nr);
    if (letzte >= 0 && Math.abs(e.weg[letzte][0] - c.nach) < 0.6 && folge.at(-1).k > letzte)
      return aus({ ...gemeinsam, art: "absprung", ort, text: `${f.text} Das ${seite} Ende ${allein ? `der ${ART[T.typ]}` : `von ${v(buchstabe(i))}`} bestimmt, wo sie abspringt.` });
    return aus({ ...gemeinsam, art: "ende", ort, text: `${f.text} ${rechts ? "Rechts" : "Links"} ist ${name(i)} zu ${laenger ? "kurz" : "lang"}.` });
  }

  // ---- Stufe 3: eine Zahl ----
  function loesung() {
    if (!rest || reicht(c)) return letzte();
    const mit = setze(bau, [c]).teile[i],
      setz = [c],
      // Womit es weitergeht
      dann = meine.filter((q) => q !== c),
      weiter = dann.length === 1 ? ` Danach fehlt ${allein ? "" : `bei ${v(buchstabe(i))} `}noch ${werFall(T.typ, dann[0].wer)}.` : "";
    if (c.wer === "von" || c.wer === "bis") {
      return aus({ ...gemeinsam, art: "wert", setz, ort: randort(Z, c.wer),
        text: `Lass ${name(i)} ${c.wer === "bis" ? "rechts" : "links"} bei ${ist("x", c.nach)} enden.${weiter}` });
    }
    const trifft = S.find((s) => Math.abs(wert(mit, s[0]) - s[1]) < 0.02 && Math.abs(wert(T, s[0]) - s[1]) >= 0.1),
      grund = trifft ? ` Dann geht ${name(i)} durch den ${stern(trifft)}.` : weiter;
    let ort = trifft ?? z?.s ?? stelle(Z),
      text;
    if (T.typ === "parabel" && (c.wer === "d" || c.wer === "e")) {
      if (im(Z.p.e)) ort = [Z.p.d, Z.p.e];
      text = c.wer === "d" ? `Lege den Scheitel ${allein ? "" : `von ${v(buchstabe(i))} `}auf die Stelle ${ist("x", c.nach)}. In der Klammer steht dann ${klammer(c.nach)}.` : `Lege den Scheitel ${allein ? "" : `von ${v(buchstabe(i))} `}auf die Höhe ${zahl(c.nach)}.${weiter}`;
    } else if (c.wer === "d") text = `Stelle die Klammer ${allein ? "" : `von ${v(buchstabe(i))} `}auf ${klammer(c.nach)}.${grund}`;
    else {
      if (T.typ === "gerade" && c.wer === "b" && im(c.nach) && !trifft) ort = [0, c.nach];
      text = `Stelle ${was(T.typ, c.wer)} ${allein ? "" : `von ${v(buchstabe(i))} `}auf ${zahl(c.nach, c.wer === "m" ? "bruch" : "")}.${grund}`;
    }
    return aus({ ...gemeinsam, art: "wert", setz, ort, text });
  }
  /** Nur diese Zahl fehlt noch: zeigen, woran man sie abliest */
  function letzte() {
    const genau = S.filter((s) => Math.abs(wert(Z, s[0]) - s[1]) < 0.02),
      p = Z.p,
      fertig = (text, ort) => aus({ ...gemeinsam, art: "ablesen", text, ort });
    if (T.typ === "gerade" && c.wer === "m") {
      // Zwei Punkte mit genau dieser Steigung: der y-Achsenabschnitt und ein Stern oder zwei Sterne
      const nah = lage.sterne.filter(([x, y]) => x >= Z.von && x <= Z.bis && quer(Z, x, y) <= 0.7),
        paare = [...(im(p.b) ? genau.filter((s) => s[0]).map((s) => [[0, p.b], s]) : []), ...nah.flatMap((a) => nah.filter((b) => b[0] > a[0]).map((b) => [a, b]))],
        [A, B] = paare.filter(([a, b]) => Math.abs((b[1] - a[1]) / (b[0] - a[0]) - p.m) < 1e-6).toSorted((q, w) => (w[1][0] > w[0][0]) - (q[1][0] > q[0][0]))[0] ?? [];
      if (B)
        return fertig(
          `Von ${punkt(A)} zum ${stern(B)} geht es ${betrag(B[0] - A[0])} nach ${B[0] > A[0] ? "rechts" : "links"} und ${betrag(B[1] - A[1])} nach ${B[1] > A[1] ? "oben" : "unten"}. Welche Steigung gehört dazu?`, B);
    }
    if (T.typ === "gerade" && c.wer === "b" && genau.length) {
      const s = genau.toSorted((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0];
      return s[0]
        ? fertig(`Die Steigung passt schon. Geh vom ${stern(s)} mit ihr ${betrag(s[0])} nach ${s[0] > 0 ? "links" : "rechts"}. Auf welcher Höhe triffst du die ${v("y")}-Achse?`, s)
        : fertig(`Die Steigung passt schon. ${gross(name(i))} soll die ${v("y")}-Achse am ${stern(s)} schneiden.`, s);
    }
    if (T.typ === "parabel") {
      const oben = S.find((s) => Math.abs(s[0] - p.d) < 0.01 && Math.abs(s[1] - p.e) <= 0.35);
      if ((c.wer === "d" || c.wer === "e") && oben) return fertig(`Der ${stern(oben)} ist der ${p.a > 0 ? "tiefste" : "höchste"} Punkt der Parabel. Dort muss ihr Scheitel liegen.`, oben);
      if (c.wer === "a") {
        const s = S.filter((q) => Math.abs(q[0] - p.d) >= 1).find((q) => Math.abs(Math.round(((q[1] - p.e) / (q[0] - p.d) ** 2) * 10) / 10 - p.a) < 0.01);
        if (s) {
          const dx = betrag(s[0] - p.d);
          return fertig(`Der ${stern(s)} liegt ${dx} neben und ${betrag(s[1] - p.e)} ${s[1] > p.e ? "über" : "unter"} dem Scheitel. Teile ${betrag(s[1] - p.e)} durch <span class="eng">${dx}<sup>2</sup></span> und runde${p.a < 0 ? ", mit Minus davor" : ""}.`, s);
        }
      }
    }
    if (T.typ === "exp") {
      const achse = S.find((s) => !s[0]),
        flach = S.filter((s) => Math.abs(s[1] - p.e) <= 0.3).toSorted((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0];
      if (c.wer === "a" && achse) return fertig(`Bei ${ist("x", 0)} soll die Kurve durch den ${stern(achse)} gehen. Wie weit liegt er über der gestrichelten Linie?`.replace("über", p.a < 0 ? "unter" : "über"), achse);
      if (c.wer === "e" && flach) return fertig(`Am ${stern(flach)} ist die Kurve schon fast flach. Auf dieser Höhe liegt auch die gestrichelte Linie.`, flach);
    }
    if (T.typ === "sinus" && c.wer === "a" && Math.abs(T.p.a + p.a) < 1e-6)
      return fertig(`Der Ausschlag passt schon. Mit einem Plus vorn steigt die Welle bei ${ist("x", p.d)}, mit einem Minus fällt sie dort. Was passt zu den Sternen?`, stelle(Z));
    if (T.typ === "sinus" && c.wer !== "d")
      return fertig(`Die Welle geht hinauf bis zur Höhe ${zahl(p.e + Math.abs(p.a))} und hinunter bis ${zahl(p.e - Math.abs(p.a))}. ${c.wer === "e" ? "Wo liegt die Mitte?" : "Wie groß ist der Ausschlag?"}`, stelle(Z));
    // Sonst ein Bereich, in dem der Wert liegt. Die Grenzen selbst gehören nur dazu, wenn die Bahn auch dort aufgeht
    const st = { von: 0.5, bis: 0.5 }[c.wer] ?? { a: T.typ === "sinus" ? 0.25 : T.typ === "exp" ? 0.5 : 0.1, b: T.typ === "exp" ? 0.1 : 0.5, m: 0.25 }[c.wer] ?? 0.5,
      r = (x) => Math.round(x * 100) / 100;
    let [lo, hi] = spielraum(lage, ziel, i, c.wer);
    // Passt nur ein Wert, wird der Bereich so weit, dass noch etwas zu probieren bleibt
    if (hi - lo < 1.5 * st) {
      const nachOben = lies(bau, i, c.wer) < lo;
      [lo, hi] = [r(lo - (nachOben ? 1 : 2) * st), r(hi + (nachOben ? 2 : 1) * st)];
    }
    if (T.typ === "exp" && c.wer === "b") hi = p.b < 1 ? Math.min(hi, 1) : hi;
    if (T.typ === "exp" && c.wer === "b") lo = p.b > 1 ? Math.max(lo, 1) : lo;
    if (T.typ !== "sinus" && c.wer === "a") p.a > 0 ? (lo = Math.max(lo, 0)) : (hi = Math.min(hi, 0));
    const art = c.wer === "m" ? "bruch" : "";
    if (c.wer === "von" || c.wer === "bis")
      return fertig(`Nur ${was(T.typ, c.wer)} ${allein ? "" : `von ${v(buchstabe(i))} `}passt noch nicht. Es gehört zwischen ${ist("x", Math.max(-8, lo))} und ${ist("x", Math.min(8, hi))}.`, randort(Z, c.wer));
    if (T.typ === "sinus" && c.wer === "d")
      return fertig(`Nur die Klammer ${allein ? "" : `von ${v(buchstabe(i))} `}passt noch nicht. Sie liegt zwischen ${klammer(hi <= 0 ? hi : lo)} und ${klammer(hi <= 0 ? lo : hi)}.`, z?.s ?? stelle(Z));
    if (T.typ === "parabel" && c.wer !== "a")
      return fertig(`Nur der Scheitel ${allein ? "" : `von ${v(buchstabe(i))} `}passt noch nicht. ${c.wer === "d" ? `Er liegt zwischen ${ist("x", lo)} und ${ist("x", hi)}.` : `Seine Höhe liegt zwischen ${zahl(lo)} und ${zahl(hi)}.`}`, im(p.e) ? [p.d, p.e] : stelle(Z));
    return fertig(`Nur ${werFall(T.typ, c.wer)} ${allein ? "" : `von ${v(buchstabe(i))} `}passt noch nicht. ${c.wer === "a" && T.typ !== "sinus" ? "Er" : "Sie"} liegt zwischen ${zahl(lo, art)} und ${zahl(hi, art)}.`, z?.s ?? stelle(Z));
  }

  // ---- Ein Teil fehlt noch ----
  function neuesTeil() {
    const N = ziel.teile[i],
      nr = vor + i,
      ab = erste(i),
      amTeil = folge.map((q) => q.s).filter(([x, y]) => x >= N.von && x <= N.bis && quer(N, x, y) <= 0.5),
      // der erste Stern auf dem Teil, sonst der erste, den die Murmel danach holt
      s = amTeil.find((q) => fehlen.includes(q)) ?? amTeil[0] ?? (folge.find((q) => q.k >= ab - 6 && fehlen.includes(q.s)) ?? folge.find((q) => fehlen.includes(q.s)))?.s ?? folge.at(-1).s,
      davor = e.weg.slice(0, ab).findLast((p) => p[2] >= 0)?.[2],
      wer = davor === undefined || davor < vor ? (davor === undefined ? null : "g") : davor - vor,
      auf = e.weg[ab] ?? e.weg[0],
      landet = Math.max(N.von, Math.min(N.bis - 0.5, halb(auf[0]))),
      stand = { teil: null, zahl: null, rest: aendern.length + neu.length - 1, neu: i };
    if (stufe === 2) {
      const text =
        wer === null
          ? `${bau.teile.length || lage.kurve ? "Am Anfang fehlt noch ein Bauteil. Es" : "Fange beim Start an. Das erste Bauteil"} soll die Murmel zum ${stern(s)} bringen.`
          : `Hinter ${v(buchstabe2(wer))} fehlt noch ein Bauteil. Es soll die Murmel zum ${stern(s)} bringen.`;
      return aus({ ...stand, art: "fehlt", ort: s, text });
    }
    const S = folge.map((q) => q.s).filter(([x, y]) => x >= N.von && x <= N.bis && Math.abs(wert(N, x) - y) < 0.02),
      werte = (wer) => wer.map((w) => ({ wer: w, nach: N.p[w] })),
      /** Geht die Bahn schon auf, wenn man das Teil aus dem Regal nimmt und nur diese Werte einstellt? Dann verrät der Tipp zu viel */
      zuViel = (wer) => {
        const t = einlegen(lage, bau.teile, N.typ);
        for (const w of wer) t.p[w] = N.p[w];
        return rolle(lage, { ...bau, teile: [...bau.teile, t] }).alle;
      },
      /** setz: verraten, offen: rechnet das Kind selbst aus */
      fest = (setz, offen, text, ort) => aus({ ...stand, art: "neu", ort, setz: werte(setz), offen: werte(offen), text });
    if (N.typ === "gerade") {
      const lehne = `Lege eine Gerade mit der Steigung ${zahl(N.p.m, "bruch")} ein.`,
        richtung = N.p.m ? `, die nach rechts ${N.p.m > 0 ? "steigt" : "fällt"}` : "",
        fang = `Bei ${ist("x", landet)} soll sie die Murmel auffangen.`,
        unter = [landet, wert(N, landet)];
      if (S.length > 1) return fest([], ["m", "b"], `Lege eine Gerade ein, die durch die Sterne ${punkt(S[0])} und ${punkt(S[1])} geht.`, S[0]);
      if (S.length)
        return zuViel(["m"])
          ? fest([], ["m", "b"], `Lege eine Gerade ein${richtung}. Sie soll durch den ${stern(S[0])} gehen.`, S[0])
          : fest(["m"], ["b"], `${lehne} Sie soll durch den ${stern(S[0])} gehen.`, S[0]);
      return zuViel(["m"]) ? fest([], ["m"], `Lege eine Gerade ein${richtung}. ${fang}`, unter) : fest(["m"], [], `${lehne} ${fang}`, unter);
    }
    if (N.typ === "parabel") {
      const { a, d, e: h } = N.p,
        lege = `Lege eine ${a < 0 ? "nach unten geöffnete " : ""}Parabel ein.`,
        amScheitel = S.some((q) => Math.abs(q[0] - d) < 0.01);
      if (!zuViel(["d", "e"])) return fest(["d", "e"], [], `${lege} Ihr Scheitel gehört auf ${punkt([d, h])}.`, im(h) ? [d, h] : s);
      if (!zuViel(["d"]))
        return fest(["d"], ["e"], `${lege} Ihr Scheitel gehört an die Stelle ${ist("x", d)}. ${amScheitel ? "Welcher Stern verrät dir seine Höhe?" : "Wie hoch muss er liegen?"}`, [d, 0]);
      if (!zuViel(["e"])) return fest(["e"], ["d"], `${lege} Ihr Scheitel gehört auf die Höhe ${zahl(h)}. An welcher Stelle liegt er?`, im(h) ? [0, h] : s);
      return fest([], ["d", "e"], `${lege} ${amScheitel ? `Welcher Stern ist ihr ${a > 0 ? "tiefster" : "höchster"} Punkt?` : `Sie soll die Murmel zum ${stern(s)} bringen.`}`, s);
    }
    if (N.typ === "sinus") {
      if (!zuViel(["e"])) return fest(["e"], [], `Lege eine Sinuskurve ein. Ihre Mittellinie gehört auf die Höhe ${zahl(N.p.e)}.`, s);
      const hub = Math.abs(N.p.a);
      return fest([], ["e"], `Lege eine Sinuskurve ein. Sie soll zwischen den Höhen ${zahl(N.p.e - hub)} und ${zahl(N.p.e + hub)} schwingen. Wo liegt dann ihre Mittellinie?`, s);
    }
    if (!zuViel(["e"])) return fest(["e"], [], `Lege eine Exponentialkurve ein. Ihre gestrichelte Linie gehört auf die Höhe ${zahl(N.p.e)}.`, s);
    const drunter = s[1] - N.p.e;
    return fest([], ["e"], `Lege eine Exponentialkurve ein. Ihre gestrichelte Linie gehört ${drunter ? `${betrag(drunter)} ${drunter > 0 ? "unter" : "über"} den` : "auf die Höhe vom"} ${stern(s)}.`, s);
  }
  function buchstabe2(q) {
    return q === "g" ? "g" : NAMEN[ziel.teile[q].n] ?? "h";
  }

  // ---- Rampe an der Kurve ----
  function rampe() {
    const k = lage.kurve,
      g = bau.tang,
      G = ziel.tang,
      hat = (wer) => aendern.find((c) => c.i === "g" && c.wer === wer),
      rest = aendern.length + neu.length - 1,
      y = (x) => k.f(G.x0) + G.m * (x - G.x0),
      S = folge.map((q) => q.s).filter(([x, h]) => x > G.x0 && x <= G.bis + 0.3 && Math.abs(y(x) - h) <= 0.35),
      P = (x) => [x, k.f(x)],
      an = `<span class="eng">${X0}${op("=")}`,
      stelleX = (x) => `${an}${zahl(x)}</span>`,
      st = { teil: "g", rest };
    if (hat("x0")) {
      const knick = Math.abs(k.s(g.x0) - g.m) > 0.01,
        d = S.length ? k.f(g.x0) + g.m * (S[0][0] - g.x0) - S[0][1] : 0;
      if (stufe === 2) {
        // Zwei Sterne, die zeigen, wie steil die Rampe werden muss
        const steil = ([a, b]) => Math.abs((b[1] - a[1]) / (b[0] - a[0]) - G.m),
          paar = S.flatMap((a) => S.filter((b) => b[0] > a[0]).map((b) => [a, b])).toSorted((q, w) => steil(q) - steil(w))[0],
          naechster = S[0] ?? folge.find((q) => q.k > erste("g"))?.s,
          wo = knick ? `Bei ${v("P")} knickt die Bahn.` : S.length && Math.abs(d) >= 0.1 ? `Kein Knick, aber am ${stern(S[0])} ${im(S[0][1] + d) ? `liegt ${v("g")} um ${betrag(Math.round(d * 10) / 10)} zu ${d < 0 ? "tief" : "hoch"}` : `läuft ${v("g")} weit ${d < 0 ? "unten" : "oben"} vorbei`}.` : "Die Rampe passt noch nicht zu den nächsten Sternen.",
          frage = !hat("m")
            ? `Die Steigung ${zahl(g.m, "bruch")} ist gut. Verschiebe ${v("P")} dorthin, wo auch ${v("f")} sie hat.`
            : paar && steil(paar) < 0.12
              ? `Wie steil geht es ${steil(paar) < 0.01 ? "" : "ungefähr "}von ${punkt(paar[0])} nach ${punkt(paar[1])}, und wo ist ${v("f")} genauso steil?`
              : `Die Rampe soll zum ${stern(naechster)} führen. Wo ist ${v("f")} dafür steil genug?`;
        return aus({ ...st, art: "stelle", zahl: hat("m") ? "m" : "x0", ort: knick ? P(g.x0) : (naechster ?? P(g.x0)), text: `${wo} ${frage}` });
      }
      if (rest && !reicht(hat("x0"))) {
        return aus({ ...st, art: "wert", zahl: "x0", ort: P(G.x0), setz: [hat("x0")],
          text: `Setze ${v("P")} an die Stelle ${stelleX(G.x0)}. ${hat("m") ? (lage.ohneAbleitung ? `Leite ${v("f")} ab und berechne dort die Steigung.` : `Berechne dort die Steigung von ${v("f")}.`) : "Dort gibt es keinen Knick."}` });
      }
      return aus({ ...st, art: "ablesen", zahl: "x0", ort: P(g.x0),
        text: `Die Steigung der Rampe passt schon. Löse diese Gleichung, dann hast du die Stelle für ${v("P")}:<br>${k.ab}${op("=")}${zahl(G.m, "bruch")}` });
    }
    if (hat("m")) {
      if (stufe === 2) {
        return aus({ ...st, art: "knick", zahl: "m", ort: P(g.x0),
          text: `${v("P")} liegt gut, aber dort knickt die Bahn. Die Rampe braucht dieselbe Steigung wie ${v("f")} bei ${stelleX(g.x0)}.` });
      }
      return aus({ ...st, art: "ablesen", zahl: "m", ort: P(g.x0),
        text: `${lage.ohneAbleitung ? `Setze ${zahl(g.x0)} in die Ableitung ein` : `Setze ${zahl(g.x0)} in <span class="eng">${v("f")}<sup>′</sup>(${v("x")})</span> ein`}:<br>${v("f")}<sup>′</sup>(${zahl(g.x0)})${op("=")}${eingesetzt(k.ab, g.x0)}` });
    }
    // Nur das rechte Ende der Rampe
    const c = hat("bis"),
      ort = randort({ typ: "tangente", kurve: k, von: g.x0, bis: g.bis, p: g }, "bis"),
      f = verfehlt();
    if (stufe === 2) return aus({ ...st, art: "absprung", zahl: "bis", ort, text: `${f.text} Das rechte Ende von ${v("g")} bestimmt, wo sie abspringt.` });
    const zielort = [G.bis, Math.max(0, Math.min(9, y(G.bis)))];
    if (rest && !reicht(c)) return aus({ ...st, art: "wert", zahl: "bis", ort: zielort, setz: [c], text: `Lass die Rampe ${v("g")} rechts bei ${ist("x", c.nach)} enden.` });
    let [lo, hi] = spielraum(lage, ziel, "g", "bis");
    if (hi - lo < 0.75) [lo, hi] = [Math.max(G.x0, lo - 0.5), Math.min(8, hi + 1)];
    return aus({ ...st, art: "ablesen", zahl: "bis", ort: zielort, text: `Nur das rechte Ende von ${v("g")} passt noch nicht. Es gehört zwischen ${ist("x", lo)} und ${ist("x", hi)}.` });
  }
}

/** x durch eine Zahl ersetzen: ½x wird ½ · 2, (x + 6) wird (−2 + 6) */
export function eingesetzt(html, x) {
  const X = v("x");
  return html.split(X).reduce((links, rechts) => {
    const inKlammer = links.endsWith("("),
      faktor = /(?:\d|<\/span><\/span>)$/.test(links) && !/class="op">[^<]*<\/span>$/.test(links),
      hoch = rechts.startsWith("<sup>"),
      wertX = x < 0 && !inKlammer && (faktor || hoch) ? `(${zahl(x)})` : zahl(x);
    return links + (faktor ? op("·") : "") + wertX + rechts;
  }).replace(/(\d|<\/span><\/span>)\(/g, `$1${op("·")}(`);
}
/** Sichtbarer Punkt in der Mitte eines Teils */
function stelle(t) {
  for (let k = 0; k <= 20; k++)
    for (const s of [1, -1]) {
      const x = (t.von + t.bis) / 2 + (s * k * (t.bis - t.von)) / 40,
        y = wert(t, x);
      if (im(y)) return [x, y];
    }
  return [(t.von + t.bis) / 2, 4.5];
}
/** Das Ende eines Teils, wo man es auf dem Brett sieht */
function randort(t, wer) {
  const y = wert(t, t[wer]);
  return [t[wer], Math.max(0, Math.min(9, y))];
}
