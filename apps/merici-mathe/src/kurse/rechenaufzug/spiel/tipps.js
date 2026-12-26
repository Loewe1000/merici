// Tipps in Stufen für den Rechenaufzug. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand.
import { formel, op } from "../../spielwerk/satz.js";
import { alleFahrten, fahrt, lies, luecke, neuAb, rechne, sackgasse } from "./regeln.js";

const liste = (z) => (z.length < 2 ? z.join("") : z.slice(0, -1).join(", ") + " und " + z[z.length - 1]);
const anzahl = (m) => (m ? (m & 1) + anzahl(m >>> 1) : 0);

/** Rechnet Schritt b mit dem Ergebnis von Schritt a weiter? */
const kette = (a, b) => Math.abs(a.stelle - b.bei) === 1;
const durchgehend = (text) => rechne(lies(text)).schritte.every((s, i, l) => !i || kette(l[i - 1], s));
/**
 * Gute nächste Fahrt: { term, gaeste (die mitkommen), danach (so viele Fahrten braucht der Rest) } oder null, wenn es nicht mehr reicht.
 * Von allen, nach denen am wenigsten Fahrten fehlen, möglichst ein Term, der von Halt zu Halt weiterrechnet (3 + 2 + 5 findet man leichter
 * als 5 + (3 + 2)), dann die mit den meisten Gästen, dann die mit den wenigsten Karten.
 */
export function guteFahrt(lage, wartend, uebrig) {
  const maske = (l) => l.reduce((m, e) => m | (1 << e), 0),
    G = maske(wartend),
    X = maske(lage.geister),
    teile = new Map(), // Gäste einer Fahrt → einfachster Term
    noetig = new Map([[0, 0]]);
  for (const f of alleFahrten(lage)) {
    const g = f.maske & G;
    if (!g || f.maske & X) continue;
    const da = teile.get(g);
    if (da && (f.zahlen > da.zahlen || (f.zahlen === da.zahlen && (da.glatt || !durchgehend(f.text)) && (da.glatt || f.text.length >= da.text.length)))) continue;
    teile.set(g, { ...f, glatt: durchgehend(f.text) });
  }
  const brauche = (m) => {
    if (noetig.has(m)) return noetig.get(m);
    let n = Infinity;
    for (const g of teile.keys()) if (g & m) n = Math.min(n, 1 + brauche(m & ~g));
    noetig.set(m, n);
    return n;
  };
  let best = null;
  for (const [g, f] of teile) {
    const x = { f, g, danach: brauche(G & ~g) };
    x.rang = [-x.danach, f.glatt ? 1 : 0, anzahl(g), -f.zahlen];
    const i = best ? x.rang.findIndex((q, k) => q !== best.rang[k]) : 0;
    if (i >= 0 && (!best || x.rang[i] > best.rang[i])) best = x;
  }
  if (!best || best.danach + 1 > uebrig) return null;
  return { term: lies(best.f.text), gaeste: wartend.filter((e) => best.g & (1 << e)).sort((a, b) => a - b), danach: best.danach };
}

/**
 * Mit einer Karte weiterrechnen: Schritte { karte, wert, danach (so viele Schritte braucht der Rest) }, nach denen die Fahrt mit den übrigen
 * Karten noch auf allen Etagen in offen halten kann, der kürzeste Weg zuerst. summe: ohne Klammern kommt nach einem Plus kein Mal mehr
 */
function weiter(lage, von, karten, offen, summe) {
  const wege = [];
  for (const karte of karten)
    for (const z of lage.zeichen)
      for (const [a, b] of z === "+" || z === "·" ? [[von, karte]] : [[von, karte], [karte, von]]) {
        if (z === "·" && summe && !lage.klammern) continue;
        const e = rechne([a, z, b], lage.etagen);
        if (e.fehler || lage.geister.includes(e.ergebnis)) continue;
        const wert = e.ergebnis,
          rest = offen.filter((x) => x !== wert),
          mehr = rest.length ? weiter(lage, wert, karten.filter((k) => k !== karte), rest, summe || z === "+")[0] : null;
        if (!rest.length || mehr) wege.push({ karte, wert, danach: mehr ? mehr.danach + 1 : 0 });
      }
  return wege.sort((x, y) => x.danach - y.danach || offen.includes(y.wert) - offen.includes(x.wert));
}
/** Führt nicht jede Karte, mit der man auf diese Etage kommt, auch zum Rest der Gruppe? Dann muss der Tipp die Karte nennen */
function tueckisch(lage, von, karten, wege, etage, summe) {
  const gute = new Set(wege.filter((x) => x.wert === etage).map((x) => x.karte));
  return weiter(lage, von, karten, [etage], summe).some((x) => x.wert === etage && !x.danach && !gute.has(x.karte));
}

/**
 * Tipp der Stufe 2 oder 3 zum Stand: { art, text, gaeste (Etagen), halt (erster Halt), neu (Nummer der Fahrt, ab 0) }.
 * fahrten: je Fahrt die Gäste, die mitkamen. gelegt: der Term, der gerade dasteht
 */
export function tipp(lage, fahrten, stufe, gelegt = []) {
  const wartend = lage.gaeste.filter((g) => !fahrten.some((f) => f.includes(g))),
    uebrig = lage.fahrten - fahrten.length,
    gut = uebrig > 0 ? guteFahrt(lage, wartend, uebrig) : null;
  if (!gut) {
    const ab = neuAb(lage, fahrten),
      warum = uebrig > 0 ? sackgasse(lage, wartend, uebrig) : "Alle Fahrten sind verbraucht.";
    return {
      art: "vorbei",
      neu: ab,
      warum,
      gaeste: wartend,
      text: `${warum} ${stufe === 3 ? `Lege Fahrt ${ab + 1} neu.` : "Eine frühere Fahrt muss anders laufen."}`,
    };
  }
  const f = fahrt({ ...lage, gaeste: wartend }, gut.term),
    karten = gut.term.filter((t) => typeof t === "number"),
    [s, t] = f.schritte;
  if (stufe === 2)
    return {
      art: "gruppe",
      gaeste: gut.gaeste,
      text:
        gut.gaeste.length > 1
          ? `Die Gäste auf den Etagen ${liste(gut.gaeste)} passen in eine Fahrt. Du brauchst dafür ${karten.length} Karten.`
          : `Hole jetzt den Gast auf Etage ${gut.gaeste[0]}. Dafür reichen ${karten.length} Karten.`,
    };
  const ohne = (benutzt) => lage.karten.filter((k) => !benutzt.includes(k));
  // Steht schon ein Term da, der weiterhilft? Dann nicht mehr verraten als nötig
  if (gelegt.length && !luecke(gelegt)) {
    const g = fahrt({ ...lage, gaeste: wartend }, gelegt),
      rest = wartend.filter((e) => !g.gaeste.includes(e)),
      danach = g.gaeste.length ? (rest.length ? (guteFahrt(lage, rest, uebrig - 1)?.danach ?? Infinity) + 1 : 0) : Infinity,
      passt = { art: "passt", gaeste: [], knopf: "los", text: "Dein Term bringt dich weiter. Lass den Aufzug fahren." };
    if (danach <= gut.danach && g.gaeste.length >= gut.gaeste.length) return passt;
    if (!g.fehler && g.geist === null) {
      // Lässt sich der Term verlängern, bis die ganze Gruppe mitfährt?
      const hier = g.halte[g.halte.length - 1],
        karten = ohne(gelegt),
        offen = gut.gaeste.filter((e) => !g.gaeste.includes(e)),
        summe = gelegt.includes("+"),
        wege = weiter(lage, hier, karten, offen, summe),
        plan = f.halte[g.halte.length], // derselbe nächste Halt wie im Tipp davor, wenn er ebenso schnell zum Ziel führt
        w = wege.find((x) => x.wert === plan && x.danach === wege[0].danach) ?? wege[0],
        stimmt = g.halte.length > 1 ? `Bis Etage ${hier} stimmt alles.` : `Der erste Halt auf ${hier} stimmt.`;
      if (w) {
        const mit = tueckisch(lage, hier, karten, wege, w.wert, summe) ? `mit der ${w.karte} ` : "";
        return { art: "anfang", gaeste: [], halt: w.wert, text: `${stimmt} Von dort soll der Aufzug ${mit}weiter auf Etage ${w.wert}.` };
      }
      if (t && !kette(s, t) && hier === s.wert && gelegt.length === 3 && gelegt.includes(s.a) && gelegt.includes(s.b))
        return { art: "anfang", gaeste: [], halt: t.wert, text: `${stimmt} Für den nächsten Halt ${t.wert} nimmst du zwei andere Karten.` };
    }
    if (danach <= gut.danach) return passt;
  }
  if (!t) return { art: "zug", gaeste: gut.gaeste, halt: s.wert, text: `Für Etage ${s.wert} reichen zwei Karten. Eine davon ist die ${Math.max(s.a, s.b)}.` };
  const uebrige = ohne([s.a, s.b]),
    offen = gut.gaeste.filter((e) => e !== s.wert),
    summe = s.z === "+",
    mitKarte = kette(s, t) && f.schritte.length > 2 && tueckisch(lage, s.wert, uebrige, weiter(lage, s.wert, uebrige, offen, summe), t.wert, summe),
    klammer = gut.term[s.bei - 2] === "(" && gut.term[s.bei + 2] === ")",
    wo = klammer ? "Rechne zuerst in einer Klammer:" : "Rechne zuerst:";
  return {
    art: "zug",
    gaeste: [],
    halt: s.wert,
    text: `${wo}<br>${formel(`${s.a}${op(s.z)}${s.b}`)}<br>Halt auf ${s.wert}${
      f.schritte.length === 2
        ? ", danach noch eine Karte."
        : kette(s, t)
          ? `, danach ${mitKarte ? `mit der ${t.bei - 1 === s.stelle ? t.b : t.a} ` : ""}auf ${t.wert}.`
          : `. Für den nächsten Halt ${t.wert} nimmst du zwei andere Karten.`
    }`,
  };
}
