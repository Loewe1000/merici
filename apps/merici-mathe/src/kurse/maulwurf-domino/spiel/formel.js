// Terme als Text lesen, für alle Themen gleich: Baum, Zahlenwert und gesprochene Fassung. Ohne DOM.
//
// Schreibweise:  0,75   0,1(6) (Periode)   75%   −3   (−3)   x   3x   3(x+2)   2·3   6:2   3/4   (x+1)/2   1 1/2 (gemischte Zahl)
//                2^3 oder 2³   2^−3 oder 2⁻³   8^(1/3)   (−2)^3   √18   3√2   √(9·2)   √[3]8
// Klammern um Zähler, Nenner, Hochzahl und Radikand gruppieren nur und werden nicht gesetzt. Vor „/“ steht genau ein Faktor: (3x)/4.

const OBEN = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻",
  UNTEN = "0123456789−",
  ZEICHEN = /\s*(\d+,\(\d+\)|\d+,\d+\(\d+\)|\d+(?:,\d+)?|[a-zA-Z]|[√()[\]^/%+−·:=<>≈≠]|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/y;
const merk = new Map();
/**
 * Baum eines Terms:
 *   { art: "zahl", text, periode }   { art: "variable", name }   { art: "klammer", t }   { art: "prozent", t }
 *   { art: "bruch", z, n }   { art: "gemischt", g, z, n }   { art: "hoch", basis, zahl }   { art: "wurzel", grad, t }
 *   { art: "folge", teile: [{ zeichen, t }] }   zeichen vor dem Teil: "" (nichts dazwischen) + − · : = < > ≈ ≠, vorn auch "vz−" (Vorzeichen)
 */
export function lies(text) {
  if (!merk.has(text)) merk.set(text, parse(text));
  return merk.get(text);
}
function parse(text) {
  const q = text.replace(/-/g, "−").trim(),
    z = [];
  for (ZEICHEN.lastIndex = 0; ZEICHEN.lastIndex < q.length;) {
    const von = ZEICHEN.lastIndex,
      m = ZEICHEN.exec(q);
    if (!m) throw new Error(`Term „${text}“: unbekannt ab „${q.slice(von)}“`);
    z.push({ t: m[1], luft: m[0] !== m[1] });
  }
  let i = 0;
  const jetzt = () => z[i]?.t,
    falsch = (was) => {
      throw new Error(`Term „${text}“: ${was}`);
    },
    nimm = (t) => (jetzt() === t ? i++ : falsch(`„${t}“ fehlt`)),
    folge = (teile) => (teile.length === 1 && !teile[0].zeichen ? teile[0].t : { art: "folge", teile });
  const ganz = () => reihe("=<>≈≠", summe),
    summe = () => reihe("+−", produkt, true),
    ohneKlammer = (t) => (t.art === "klammer" ? t.t : t);
  function reihe(trenner, teil, vorzeichen = false) {
    const teile = [];
    if (vorzeichen && (jetzt() === "−" || jetzt() === "+")) teile.push({ zeichen: "vz" + z[i++].t, t: teil() });
    else teile.push({ zeichen: "", t: teil() });
    while (i < z.length && trenner.includes(jetzt())) teile.push({ zeichen: z[i++].t, t: teil() });
    return folge(teile);
  }
  function produkt() {
    const teile = [{ zeichen: "", t: faktor() }];
    for (;;) {
      if (jetzt() === "·" || jetzt() === ":") teile.push({ zeichen: z[i++].t, t: faktor() });
      else if (i < z.length && /^[\da-zA-Z√(]/.test(jetzt())) {
        if (/^\d/.test(jetzt())) falsch("Zahl ohne Rechenzeichen davor");
        teile.push({ zeichen: "", t: faktor() });
      } else return folge(teile);
    }
  }
  function faktor() {
    const a = potenz();
    if (jetzt() === "/") return i++, { art: "bruch", z: ohneKlammer(a), n: ohneKlammer(potenz()) };
    if (a.art === "zahl" && /^\d+$/.test(a.text) && z[i]?.luft && /^\d+$/.test(jetzt()) && z[i + 1]?.t === "/") {
      const s = z[i].t;
      i += 2;
      if (!/^\d+$/.test(jetzt() ?? "")) falsch("Nenner der gemischten Zahl fehlt");
      return { art: "gemischt", g: a, z: { art: "zahl", text: s }, n: { art: "zahl", text: z[i++].t } };
    }
    return a;
  }
  function potenz() {
    let a = atom();
    if (jetzt() === "^") {
      i++;
      const minus = jetzt() === "−" && ++i,
        h = ohneKlammer(atom());
      a = { art: "hoch", basis: a, zahl: minus ? { art: "folge", teile: [{ zeichen: "vz−", t: h }] } : h };
    } else if (jetzt() && OBEN.includes(jetzt()[0])) {
      a = { art: "hoch", basis: a, zahl: lies([...z[i++].t].map((c) => UNTEN[OBEN.indexOf(c)]).join("")) };
    }
    return a;
  }
  function atom() {
    const t = jetzt();
    if (t === undefined) falsch("bricht ab");
    i++;
    let a;
    if (/^\d/.test(t)) {
      const m = /^([\d,]+)(?:\((\d+)\))?$/.exec(t);
      a = { art: "zahl", text: m[1], ...(m[2] ? { periode: m[2] } : {}) };
    } else if (/^[a-zA-Z]$/.test(t)) a = { art: "variable", name: t };
    else if (t === "(") {
      a = { art: "klammer", t: ganz() };
      nimm(")");
    } else if (t === "√") {
      let grad = null;
      if (jetzt() === "[") {
        i++;
        grad = summe();
        nimm("]");
      }
      a = { art: "wurzel", grad, t: ohneKlammer(atom()) };
    } else falsch(`„${t}“ an dieser Stelle`);
    if (jetzt() === "%") (i++, (a = { art: "prozent", t: a }));
    return a;
  }
  const baum = ganz();
  if (i < z.length) falsch(`„${jetzt()}“ zu viel`);
  return baum;
}

/** feste, krumme Werte für Variablen: Zwei Terme stimmen darin nur überein, wenn sie gleichwertig sind */
const krumm = (name) => 1.1 + ((name.charCodeAt(0) * 0.618034) % 1) * 1.7;
/** Zahl als gekürzter Bruch [Zähler, Nenner], null bei irrationalen Zahlen */
export function alsBruch(x) {
  for (let n = 1; n <= 10000; n++) {
    const z = Math.round(x * n);
    if (Math.abs(x * n - z) < 1e-9 * Math.max(1, Math.abs(x * n))) return [z, n];
  }
  return null;
}
/** Zahlenwert eines Terms, unabhängig von dem, was das Thema ausrechnet. belegung: { x: 3 } */
export function zahlwert(text, belegung = {}) {
  const w = (k) => {
    switch (k.art) {
      case "zahl": {
        const [g, d = ""] = k.text.split(","),
          a = +`${g}.${d || 0}`;
        return k.periode ? a + +k.periode / (10 ** k.periode.length - 1) / 10 ** d.length : a;
      }
      case "variable":
        return belegung[k.name] ?? krumm(k.name);
      case "klammer":
        return w(k.t);
      case "prozent":
        return w(k.t) / 100;
      case "bruch":
        return w(k.z) / w(k.n);
      case "gemischt":
        return w(k.g) + w(k.z) / w(k.n);
      case "hoch":
        return w(k.basis) ** w(k.zahl);
      case "wurzel":
        return k.grad ? w(k.t) ** (1 / w(k.grad)) : Math.sqrt(w(k.t));
      default:
        return k.teile.reduce((s, { zeichen, t }) => {
          const x = w(t);
          return zeichen === "vz−" ? -x : zeichen === "+" ? s + x : zeichen === "−" ? s - x : zeichen === ":" ? s / x : s === null ? x : s * x;
        }, null);
    }
  };
  return w(typeof text === "string" ? lies(text) : text);
}

const ZEICHENWORT = { "+": "plus", "−": "minus", "vz−": "minus", "vz+": "plus", "·": "mal", ":": "geteilt durch", "=": "gleich", "<": "kleiner als",
    ">": "größer als", "≈": "ungefähr", "≠": "ungleich" },
  NENNER = { 2: "Halbe", 3: "Drittel", 7: "Siebtel", 8: "Achtel", 100: "Hundertstel", 1000: "Tausendstel" },
  GRAD = { 3: "dritte", 4: "vierte", 5: "fünfte", 6: "sechste" };
/** Vorlesetext: „Wurzel aus 2 plus Wurzel aus 8“, „3 Viertel“, „2 hoch minus 3“ */
export function gesprochen(text) {
  const s = (k) => {
    switch (k.art) {
      case "zahl":
        return k.text.replace(/,$/, "").replace(",", " Komma ") + (k.periode ? (k.text.endsWith(",") ? " Komma" : "") + " Periode " + k.periode : "");
      case "variable":
        return k.name;
      case "klammer":
        return `Klammer auf ${s(k.t)} Klammer zu`;
      case "prozent":
        return s(k.t) + " Prozent";
      case "bruch":
        return bruch(k);
      case "gemischt":
        return `${s(k.g)} und ${bruch(k)}`;
      case "hoch":
        return `${s(k.basis)} hoch ${s(k.zahl)}`;
      case "wurzel":
        return `${k.grad ? (GRAD[k.grad.text] ?? s(k.grad) + "-te") + " " : ""}Wurzel aus ${s(k.t)}`;
      default:
        return k.teile.map(({ zeichen, t }) => (zeichen ? ZEICHENWORT[zeichen] + " " : "") + s(t)).join(" ");
    }
  };
  function bruch({ z, n }) {
    if (z.art !== "zahl" || n.art !== "zahl" || (z.text + n.text).includes(",")) return `Bruch ${s(z)} durch ${s(n)}`;
    const m = +n.text,
      stamm = { 4: "Vier", 5: "Fünf", 6: "Sechs", 9: "Neun", 10: "Zehn", 11: "Elf", 12: "Zwölf" }[m];
    const wort = NENNER[m] ?? (stamm ? stamm + "tel" : null);
    return wort ? `${z.text} ${m === 2 && z.text === "1" ? "Halb" : wort}` : `${z.text} durch ${n.text}`;
  }
  return s(lies(text));
}

// ---------- Rechnungen in einem Satz finden ----------
const FUND = new RegExp([
  /\d+(?:,\d+)?(?:\(\d+\))?/, // Zahl
  /√(?:\[\d+\])?/,
  / %/,
  /[()^/%⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/,
  /(?<![A-Za-zÄÖÜäöüß]|\b[a-z]\. ?)[a-z](?![A-Za-zÄÖÜäöüß]|\. ?[A-Za-z]\.)/, // einzelner Buchstabe, nicht „z. B.“
  /(?<=[\d)²³])[a-z]{1,2}(?![A-Za-zÄÖÜäöüß])/, // 3x, 2ab
  /(?<= )[+−·:=<>≈≠](?= )/,
  /[−·+](?=[\d√(a-z])/,
  / (?=[+−·:=<>≈≠] )/,
  /(?<= [+−·:=<>≈≠]) (?=[\d√(−a-z])/,
  /(?<=\d) (?=\d+\/\d)/, // gemischte Zahl
].map((x) => `(?:${x.source})`).join("|").replace(/^/, "(?:").replace(/$/, ")+"), "g");
const gueltig = (t) => {
  try {
    return !!lies(t);
  } catch {
    return false;
  }
};
/** Satz in Stücke zerlegen: { text } oder { formel }. Einfache Zahlen und Zahlen mit Einheit bleiben Text */
export function stuecke(satz) {
  const aus = [];
  let ab = 0;
  for (const m of satz.matchAll(FUND)) {
    // von beiden Seiten kürzen, bis es eine Rechnung ist: „(siehe 3)“ endet mit einer Klammer, die nicht dazugehört
    let von = 0,
      bis = m[0].length;
    const t = () => m[0].slice(von, bis);
    while (von < bis && !gueltig(t())) {
      if (/[\s+·:=<>≈≠^/)]/.test(m[0][von]) || (m[0][von] === "(" && !gueltig(m[0].slice(von + 1, bis)) && !m[0].slice(von).includes(")"))) von++;
      else bis--;
    }
    while (von < bis && m[0][von] === " ") von++;
    while (von < bis && m[0][bis - 1] === " ") bis--;
    if (von >= bis || /^\d+$/.test(t())) continue;
    if (m.index + von > ab) aus.push({ text: satz.slice(ab, m.index + von) });
    aus.push({ formel: t() });
    ab = m.index + bis;
  }
  if (ab < satz.length) aus.push({ text: satz.slice(ab) });
  return aus;
}
